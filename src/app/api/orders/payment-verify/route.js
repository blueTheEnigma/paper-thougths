import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { getBooks } from '@/lib/data';
import { syncOrCreateUser } from '@/lib/permissions';
import { sendEmail } from '@/lib/email';
import { escapeHtml } from '@/lib/auth/unsubscribeToken';
import { computeOrderPricing } from '@/lib/commerce/orderPricing';

export const dynamic = 'force-dynamic';

let ordersPaystackColEnsured = false;
async function ensureOrdersPaystackRefColumn() {
  if (ordersPaystackColEnsured) return;
  await Database.query(
    `ALTER TABLE orders ADD COLUMN IF NOT EXISTS paystack_reference VARCHAR(120) UNIQUE`
  );
  ordersPaystackColEnsured = true;
}

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { reference, name, email, items, leavesUsed } = body;

    const cleanReference = typeof reference === 'string' ? reference.trim().slice(0, 120) : '';
    const cleanEmail = typeof email === 'string' ? email.trim().slice(0, 180) : '';

    // 1. Resolve authenticated user (if signed in)
    let dbUser = null;
    let dbUserId = null;
    let guestName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : 'Guest Reader';
    try {
      const sessionUser = await currentUser();
      if (sessionUser) {
        dbUser = await syncOrCreateUser(sessionUser);
        if (dbUser) {
          dbUserId = dbUser.id;
          guestName = null;
        }
      }
    } catch (e) {
      console.warn('Authentication check failed or user is not logged in:', e.message);
    }

    // 2. Authoritative server-side pricing calculation from live catalog
    const catalogBooks = await getBooks();
    const pricing = computeOrderPricing({
      catalogBooks,
      requestedItems: items,
      milestoneTokens: dbUser?.milestone_tokens || 0,
      leavesRequested: leavesUsed,
    });
    if (pricing.error) {
      return NextResponse.json({ success: false, error: pricing.error }, { status: 400 });
    }

    const { itemsText, subtotal, discount, leaves, finalTotal } = pricing;
    const isLeafOnly = finalTotal === 0;

    if (leaves > 0 && !dbUser) {
      return NextResponse.json(
        { success: false, error: 'You must be signed in to purchase with Paper Leaves.' },
        { status: 401 }
      );
    }

    if (isLeafOnly && leaves <= 0) {
      return NextResponse.json(
        { success: false, error: 'Orders cannot be completed with zero payment.' },
        { status: 400 }
      );
    }

    await ensureOrdersPaystackRefColumn();

    // 3. Verify Paystack payment if cash portion > 0
    let transactionFees = 0.0;
    const vatApplied = 0.0; // Physical books are VAT-exempt

    if (!isLeafOnly) {
      if (!cleanReference) {
        return NextResponse.json({ success: false, error: 'Missing transaction reference.' }, { status: 400 });
      }

      const existingOrder = await Database.queryOne(
        `SELECT order_id FROM orders WHERE paystack_reference = $1`,
        [cleanReference]
      );
      if (existingOrder) {
        return NextResponse.json(
          { success: false, error: 'This payment reference has already been fulfilled.' },
          { status: 409 }
        );
      }

      const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
      if (!paystackSecret) {
        return NextResponse.json({ success: false, error: 'Paystack is not configured on the server.' }, { status: 500 });
      }

      const paystackRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(cleanReference)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        }
      );

      if (!paystackRes.ok) {
        const errText = await paystackRes.text();
        console.error('Paystack verification request failed:', errText);
        return NextResponse.json({ success: false, error: 'Failed to contact Paystack.' }, { status: 400 });
      }

      const paystackData = await paystackRes.json();

      if (!paystackData.status || paystackData.data?.status !== 'success') {
        return NextResponse.json({ success: false, error: 'Payment was not successful.' }, { status: 400 });
      }

      if (paystackData.data.currency && paystackData.data.currency.toUpperCase() !== 'NGN') {
        return NextResponse.json({ success: false, error: 'Invalid payment currency.' }, { status: 400 });
      }

      const expectedKobo = finalTotal * 100;
      const actualKobo = Number(paystackData.data.amount || 0);
      if (Math.abs(actualKobo - expectedKobo) > 100) {
        return NextResponse.json({ success: false, error: 'Payment amount mismatch.' }, { status: 400 });
      }

      transactionFees = Number(paystackData.data.fees || 0) / 100;
    }

    const netAmount = Math.max(0, finalTotal - transactionFees);
    const salesRep = isLeafOnly ? 'Leaves' : leaves > 0 ? 'Paystack + Leaves' : 'Paystack';
    const orderId = `ORD-${crypto.randomInt(100000, 999999)}`;

    // 4. Atomic DB transaction: lock & guard leaves balance, insert order with UNIQUE paystack_reference
    await Database.transaction(async (client) => {
      if (leaves > 0) {
        const userRow = await client.query(
          `SELECT spendable_leaves FROM users WHERE id = $1 FOR UPDATE`,
          [dbUserId]
        );
        const balance = parseInt(userRow.rows[0]?.spendable_leaves || 0, 10);
        if (balance < leaves) {
          throw new Error(`INSUFFICIENT:Insufficient leaves balance: You only have ${balance} Paper Leaves.`);
        }

        await client.query(
          `UPDATE users SET spendable_leaves = spendable_leaves - $1 WHERE id = $2`,
          [leaves, dbUserId]
        );

        await client.query(
          `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
           VALUES ($1, $2, 'checkout_spend', $3)`,
          [dbUserId, -leaves, `Spent ${leaves} leaves on order ${orderId}`]
        );
      }

      await client.query(
        `INSERT INTO orders (
           order_id, user_id, guest_name, items, subtotal, discount, total, status, sales_rep,
           leaves_spent, transaction_fees, vat_applied, net_amount, paystack_reference
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          orderId,
          dbUserId,
          guestName,
          itemsText,
          subtotal,
          discount,
          finalTotal,
          'Paid',
          salesRep,
          leaves,
          transactionFees,
          vatApplied,
          netAmount,
          isLeafOnly ? null : cleanReference,
        ]
      );
    });

    // 5. Notify sales admins & buyer ONLY after DB transaction succeeded
    const safeBuyerName = escapeHtml(dbUser?.full_name || guestName || 'Guest Reader');
    const safeBuyerEmail = escapeHtml(cleanEmail || dbUser?.email || 'No email provided');
    const safeItemsText = escapeHtml(itemsText);

    try {
      const admins = await Database.query(`
        SELECT u.email FROM users u
        JOIN user_permissions up ON u.id = up.user_id
        JOIN permissions p ON p.id = up.permission_id
        WHERE p.permission_key = 'view_sales_logs'
      `);
      const adminEmails = admins.map((a) => a.email).filter(Boolean);

      if (adminEmails.length > 0) {
        await sendEmail({
          to: adminEmails,
          subject: `🚨 [New Sale Logged] Order ID: ${orderId}`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #1e1e1e; line-height: 1.6;">
              <h2 style="color: #800020;">New Sale Confirmed (${escapeHtml(salesRep)})</h2>
              <p><strong>Order ID:</strong> ${escapeHtml(orderId)}</p>
              <p><strong>Customer Name:</strong> ${safeBuyerName}</p>
              <p><strong>Customer Email:</strong> ${safeBuyerEmail}</p>
              <p><strong>Items:</strong> ${safeItemsText}</p>
              <p><strong>Total Paid:</strong> ₦${finalTotal.toLocaleString()}${leaves > 0 ? ` (+ ${leaves} Leaves)` : ''}</p>
              <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;"/>
              <p style="font-size: 12px; color: #777;">This is an automated notification from the Paper Thoughts Archive.</p>
            </div>
          `,
        });
      }

      const recipientEmail = cleanEmail || dbUser?.email;
      if (recipientEmail && recipientEmail !== 'guest@paperthoughts.org') {
        await sendEmail({
          to: recipientEmail,
          subject: `📚 Order Confirmed! ID: ${orderId} - Paper Thoughts Archive`,
          html: `
            <div style="font-family: sans-serif; padding: 20px; color: #1e1e1e; line-height: 1.6;">
              <h2 style="color: #800020;">Thank you for your purchase!</h2>
              <p>Hi ${safeBuyerName}, your payment has been successfully processed and verified.</p>
              <p><strong>Order ID:</strong> ${escapeHtml(orderId)}</p>
              <p><strong>Items:</strong> ${safeItemsText}</p>
              <p><strong>Total Paid:</strong> ₦${finalTotal.toLocaleString()}${leaves > 0 ? ` (+ ${leaves} Leaves)` : ''}</p>
              <p>Your books have been set aside. You can pick them up at our next <strong>Saturday meeting in Zaria</strong>.</p>
              <br/>
              <p>Warm regards,<br/>The Paper Thoughts Team</p>
            </div>
          `,
        });
      }
    } catch (e) {
      console.error('Failed to send sales/buyer email notifications:', e);
    }

    return NextResponse.json({ success: true, orderId, total: finalTotal, leavesUsed: leaves });
  } catch (error) {
    if (error?.code === '23505') {
      return NextResponse.json(
        { success: false, error: 'This payment reference has already been fulfilled.' },
        { status: 409 }
      );
    }
    if (error?.message?.startsWith('INSUFFICIENT:')) {
      return NextResponse.json(
        { success: false, error: error.message.replace('INSUFFICIENT:', '') },
        { status: 400 }
      );
    }
    console.error('Paystack verification route error:', error);
    return NextResponse.json({ success: false, error: 'Order verification failed.' }, { status: 500 });
  }
}
