import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { syncOrCreateUser } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

const BUNDLE_MAPPING = {
  50: 500,
  100: 1000,
  200: 2000,
  500: 5000,
};

let refColumnEnsured = false;
async function ensurePaystackRefColumn() {
  if (refColumnEnsured) return;
  await Database.query(
    `ALTER TABLE leaf_transactions ADD COLUMN IF NOT EXISTS paystack_reference VARCHAR(120) UNIQUE`
  );
  refColumnEnsured = true;
}

export async function POST(req) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const { reference, bundleAmount, price } = body;

    const cleanReference = typeof reference === 'string' ? reference.trim() : '';
    if (!cleanReference || cleanReference.length > 120 || !bundleAmount || !price) {
      return NextResponse.json({ success: false, error: 'Missing required parameters.' }, { status: 400 });
    }

    const leaves = parseInt(bundleAmount, 10);
    const cost = parseInt(price, 10);

    // Strictly validate bundle mapping against server-side table
    if (!BUNDLE_MAPPING[leaves] || BUNDLE_MAPPING[leaves] !== cost) {
      return NextResponse.json({ success: false, error: 'Invalid bundle amount or price.' }, { status: 400 });
    }

    await ensurePaystackRefColumn();

    // Fast pre-check before contacting Paystack
    const existingTx = await Database.queryOne(
      `SELECT id FROM leaf_transactions WHERE paystack_reference = $1`,
      [cleanReference]
    );
    if (existingTx) {
      return NextResponse.json(
        { success: false, error: 'This payment reference has already been redeemed.' },
        { status: 409 }
      );
    }

    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return NextResponse.json({ success: false, error: 'Paystack is not configured on the server.' }, { status: 500 });
    }

    // 1. Verify transaction with Paystack API
    const paystackRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(cleanReference)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!paystackRes.ok) {
      const errText = await paystackRes.text();
      console.error('Paystack verification request failed for leaves:', errText);
      return NextResponse.json({ success: false, error: 'Failed to contact Paystack.' }, { status: 400 });
    }

    const paystackData = await paystackRes.json();

    if (!paystackData.status || paystackData.data?.status !== 'success') {
      return NextResponse.json({ success: false, error: 'Payment was not successful.' }, { status: 400 });
    }

    if (paystackData.data.currency && paystackData.data.currency.toUpperCase() !== 'NGN') {
      return NextResponse.json({ success: false, error: 'Invalid payment currency.' }, { status: 400 });
    }

    const expectedKobo = cost * 100;
    const actualKobo = paystackData.data.amount;
    if (Math.abs(actualKobo - expectedKobo) > 100) {
      return NextResponse.json({ success: false, error: 'Payment amount mismatch.' }, { status: 400 });
    }

    // 2. Atomic, replay-proof DB credit inside a row-locked transaction
    const result = await Database.transaction(async (client) => {
      // Lock user row to prevent concurrent balance races
      const userStatsRes = await client.query(
        `SELECT spendable_leaves, lifetime_leaves, book_vouchers_gifted
         FROM users
         WHERE id = $1
         FOR UPDATE`,
        [dbUser.id]
      );
      const userStats = userStatsRes.rows[0];
      if (!userStats) {
        throw new Error('User record not found.');
      }

      // Insert leaf transaction FIRST with UNIQUE paystack_reference so any concurrent replay aborts atomically
      await client.query(
        `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description, paystack_reference)
         VALUES ($1, $2, 'purchase', $3, $4)`,
        [dbUser.id, leaves, `Purchased ${leaves} leaves bundle`, cleanReference]
      );

      const newSpendableLeaves = (userStats.spendable_leaves || 0) + leaves;
      const newLifetimeLeaves = (userStats.lifetime_leaves || 0) + leaves;

      const totalMilestonesEarned = Math.floor(newLifetimeLeaves / 500);
      const originalMilestonesEarned = userStats.book_vouchers_gifted || 0;
      const vouchersEarned = Math.max(originalMilestonesEarned, totalMilestonesEarned);
      const milestoneTriggered = totalMilestonesEarned > originalMilestonesEarned;

      await client.query(
        `UPDATE users
         SET spendable_leaves = $1,
             lifetime_leaves = $2,
             book_vouchers_gifted = $3
         WHERE id = $4`,
        [newSpendableLeaves, newLifetimeLeaves, vouchersEarned, dbUser.id]
      );

      return {
        spendableLeaves: newSpendableLeaves,
        milestoneTriggered,
      };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully purchased ${leaves} Paper Leaves!`,
      spendableLeaves: result.spendableLeaves,
      milestoneTriggered: result.milestoneTriggered,
    });
  } catch (error) {
    if (error?.code === '23505') {
      return NextResponse.json(
        { success: false, error: 'This payment reference has already been redeemed.' },
        { status: 409 }
      );
    }
    console.error('Leaves bundle purchase verification failed:', error);
    return NextResponse.json({ success: false, error: 'Verification failed' }, { status: 500 });
  }
}
