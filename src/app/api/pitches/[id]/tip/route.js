import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';
import Database from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(request, { params }) {
  try {
    const sessionUser = await currentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User synchronization failed' }, { status: 500 });
    }

    const resolvedParams = await params;
    const pitchId = parseInt(resolvedParams.id, 10);
    if (!Number.isInteger(pitchId) || pitchId <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid pitch ID' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const tipAmount = parseInt(body.amount, 10);
    if (!Number.isInteger(tipAmount) || tipAmount <= 0) {
      return NextResponse.json({ success: false, error: 'Tip amount must be at least 1 leaf' }, { status: 400 });
    }

    const result = await Database.transaction(async (client) => {
      const pitchRes = await client.query(
        'SELECT user_id, book_title FROM book_pitches WHERE id = $1',
        [pitchId]
      );
      if (pitchRes.rows.length === 0) {
        throw new Error('NOT_FOUND:Pitch not found');
      }
      const authorId = pitchRes.rows[0].user_id;
      const bookTitle = pitchRes.rows[0].book_title;

      if (authorId === dbUser.id) {
        throw new Error('SELF_TIP:You cannot tip leaves to your own book pitch!');
      }

      // Deterministic dual-row lock prevents deadlocks on concurrent tips
      const firstId = Math.min(dbUser.id, authorId);
      const secondId = Math.max(dbUser.id, authorId);
      const lockedUsersRes = await client.query(
        `SELECT id, spendable_leaves, lifetime_leaves, book_vouchers_gifted
         FROM users
         WHERE id IN ($1, $2)
         ORDER BY id ASC
         FOR UPDATE`,
        [firstId, secondId]
      );

      const sender = lockedUsersRes.rows.find((u) => u.id === dbUser.id);
      const author = lockedUsersRes.rows.find((u) => u.id === authorId);
      if (!sender || !author) {
        throw new Error('NOT_FOUND:Author or reader account could not be resolved.');
      }

      const currentSpendable = parseInt(sender.spendable_leaves || 0, 10);
      if (currentSpendable < tipAmount) {
        throw new Error(
          `INSUFFICIENT:Insufficient balance: You have ${currentSpendable} Paper Leaves, but tried to tip ${tipAmount}.`
        );
      }

      const oldAuthorLifetime = parseInt(author.lifetime_leaves || 0, 10);
      const newAuthorLifetime = oldAuthorLifetime + tipAmount;
      const vouchersAwarded = Math.max(
        0,
        Math.floor(newAuthorLifetime / 500) - Math.floor(oldAuthorLifetime / 500)
      );

      await client.query(
        'UPDATE users SET spendable_leaves = spendable_leaves - $1 WHERE id = $2',
        [tipAmount, dbUser.id]
      );
      await client.query(
        `UPDATE users
         SET spendable_leaves = spendable_leaves + $1,
             lifetime_leaves = lifetime_leaves + $1,
             book_vouchers_gifted = COALESCE(book_vouchers_gifted, 0) + $2
         WHERE id = $3`,
        [tipAmount, vouchersAwarded, authorId]
      );

      await client.query(
        `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
         VALUES ($1, $2, 'tip_sent', $3)`,
        [dbUser.id, -tipAmount, `Tipped ${tipAmount} Leaves on pitch "${bookTitle}"`]
      );
      await client.query(
        `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
         VALUES ($1, $2, 'tip_received', $3)`,
        [authorId, tipAmount, `Received ${tipAmount} Leaves tip on pitch "${bookTitle}"`]
      );

      return {
        tippedAmount: tipAmount,
        newBalance: currentSpendable - tipAmount,
        bookTitle,
      };
    });

    return NextResponse.json({
      success: true,
      tippedAmount: result.tippedAmount,
      newBalance: result.newBalance,
      message: `Gifted ${result.tippedAmount} Paper Leaves 🍃 for "${result.bookTitle}"!`,
    });
  } catch (error) {
    const rawMsg = error.message || 'Failed to tip leaves';
    if (rawMsg.startsWith('NOT_FOUND:')) {
      return NextResponse.json({ success: false, error: rawMsg.replace('NOT_FOUND:', '') }, { status: 404 });
    }
    if (rawMsg.startsWith('SELF_TIP:') || rawMsg.startsWith('INSUFFICIENT:')) {
      return NextResponse.json(
        { success: false, error: rawMsg.split(':').slice(1).join(':') },
        { status: 400 }
      );
    }
    console.error('Error tipping leaves on pitch:', error);
    return NextResponse.json({ success: false, error: 'Failed to tip leaves' }, { status: 500 });
  }
}
