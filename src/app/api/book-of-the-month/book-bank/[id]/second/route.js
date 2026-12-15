import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { syncOrCreateUser } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

// POST: Toggle "+1 Co-sign" on a Book Bank entry
export async function POST(_request, context) {
  try {
    const sessionUser = await currentUser();
    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: 'Please sign in to co-sign books in the Book Bank.' },
        { status: 401 }
      );
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed.' }, { status: 500 });
    }

    const params = await context.params;
    const entryId = parseInt(params?.id || '', 10);
    if (!entryId) {
      return NextResponse.json({ success: false, error: 'Invalid book entry ID.' }, { status: 400 });
    }

    const result = await Database.transaction(async (client) => {
      const entryRes = await client.query(
        `SELECT id, status FROM book_bank_entries WHERE id = $1`,
        [entryId]
      );
      const entry = entryRes.rows[0];
      if (!entry) {
        const err = new Error('Book Bank entry not found.');
        err.status = 404;
        throw err;
      }
      if (entry.status === 'read') {
        const err = new Error('This book has already been read by the club.');
        err.status = 400;
        throw err;
      }

      const existing = await client.query(
        `SELECT id FROM book_bank_seconds WHERE entry_id = $1 AND user_id = $2`,
        [entryId, dbUser.id]
      );

      let seconded = false;
      if (existing.rows[0]) {
        await client.query(`DELETE FROM book_bank_seconds WHERE id = $1`, [existing.rows[0].id]);
        seconded = false;
      } else {
        await client.query(
          `INSERT INTO book_bank_seconds (entry_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [entryId, dbUser.id]
        );
        seconded = true;
      }

      const countRes = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM book_bank_seconds WHERE entry_id = $1`,
        [entryId]
      );

      return { seconded, secondsCount: countRes.rows[0]?.cnt || 0 };
    });

    return NextResponse.json({
      success: true,
      entryId,
      seconded: result.seconded,
      secondsCount: result.secondsCount,
    });
  } catch (error) {
    if (error?.status) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('[BookBank Second POST] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update co-sign.' },
      { status: 500 }
    );
  }
}
