import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { requireAdminCapability } from '@/lib/auth/adminGuard';
import {
  getActiveSelectionMonthYear,
  validateBookBankStatus,
} from '@/lib/bookBank/validation';

export const dynamic = 'force-dynamic';

// GET: Admin view of all Book Bank entries sorted by co-signs
export async function GET() {
  try {
    const guard = await requireAdminCapability('editorial');
    if (!guard.ok) return guard.response;

    const entries = await Database.query(`
      SELECT
        e.id,
        e.user_id AS "userId",
        e.title,
        e.author,
        e.reason,
        e.genre_tag AS "genreTag",
        e.status,
        e.created_at AS "createdAt",
        COALESCE(NULLIF(TRIM(u.full_name), ''), 'Kindred Reader') AS "suggestedBy",
        COUNT(s.id)::int AS "secondsCount"
      FROM book_bank_entries e
      JOIN users u ON u.id = e.user_id
      LEFT JOIN book_bank_seconds s ON s.entry_id = e.id
      GROUP BY e.id, u.full_name
      ORDER BY
        CASE WHEN e.status = 'shortlisted' THEN 0 WHEN e.status = 'open' THEN 1 ELSE 2 END ASC,
        COUNT(s.id) DESC,
        e.created_at DESC
    `);

    return NextResponse.json({
      success: true,
      entries,
      targetMonthYear: getActiveSelectionMonthYear(),
    });
  } catch (error) {
    console.error('[Admin BookBank GET] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch Book Bank entries.' },
      { status: 500 }
    );
  }
}

// PATCH: Update Book Bank entry status ('open' | 'shortlisted' | 'read')
export async function PATCH(request) {
  try {
    const guard = await requireAdminCapability('editorial');
    if (!guard.ok) return guard.response;

    const body = await request.json().catch(() => ({}));
    const entryId = parseInt(body?.entryId, 10);
    const nextStatus = validateBookBankStatus(body?.status);

    if (!entryId || !nextStatus) {
      return NextResponse.json(
        { success: false, error: 'Valid entryId and status (open, shortlisted, read) are required.' },
        { status: 400 }
      );
    }

    const updated = await Database.queryOne(
      `
      UPDATE book_bank_entries
      SET status = $1
      WHERE id = $2
      RETURNING id, title, status
      `,
      [nextStatus, entryId]
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Book Bank entry not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      entry: updated,
      message: `Marked "${updated.title}" as ${updated.status}.`,
    });
  } catch (error) {
    console.error('[Admin BookBank PATCH] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update Book Bank status.' },
      { status: 500 }
    );
  }
}

// POST: Promote a Book Bank entry directly onto next month's BOTM Ballot
export async function POST(request) {
  try {
    const guard = await requireAdminCapability('editorial');
    if (!guard.ok) return guard.response;

    const body = await request.json().catch(() => ({}));
    const entryId = parseInt(body?.entryId, 10);
    if (!entryId) {
      return NextResponse.json({ success: false, error: 'Missing entryId.' }, { status: 400 });
    }

    const targetMonthYear = getActiveSelectionMonthYear();

    const result = await Database.transaction(async (client) => {
      const entryRes = await client.query(
        `SELECT id, user_id, title, author, reason, status FROM book_bank_entries WHERE id = $1`,
        [entryId]
      );
      const entry = entryRes.rows[0];
      if (!entry) {
        const err = new Error('Book Bank entry not found.');
        err.status = 404;
        throw err;
      }

      // Prevent duplicate title on the active ballot
      const dupBallot = await client.query(
        `
        SELECT id FROM botm_suggestions
        WHERE month_year = $1 AND chapter_id IS NULL
          AND LOWER(TRIM(title)) = LOWER(TRIM($2))
        LIMIT 1
        `,
        [targetMonthYear, entry.title]
      );
      if (dupBallot.rows[0]) {
        const err = new Error(`"${entry.title}" is already on the ${targetMonthYear} ballot.`);
        err.status = 409;
        throw err;
      }

      const activeBotmRes = await client.query(
        `SELECT id FROM book_of_the_month WHERE chapter_id IS NULL ORDER BY active DESC, id DESC LIMIT 1`
      );
      const activeBotmId = activeBotmRes.rows[0]?.id || null;

      // Attribute to original suggester if they don't already have a ballot slot this cycle; else attribute to admin curator
      const suggesterUsed = await client.query(
        `SELECT id FROM botm_suggestions WHERE user_id = $1 AND month_year = $2 AND chapter_id IS NULL LIMIT 1`,
        [entry.user_id, targetMonthYear]
      );
      const ballotUserId = suggesterUsed.rows[0] ? guard.dbUser.id : entry.user_id;

      const adminUsed =
        ballotUserId === guard.dbUser.id
          ? await client.query(
              `SELECT id FROM botm_suggestions WHERE user_id = $1 AND month_year = $2 AND chapter_id IS NULL LIMIT 1`,
              [guard.dbUser.id, targetMonthYear]
            )
          : { rows: [] };

      if (adminUsed.rows[0]) {
        const err = new Error(
          `Both the original proposer and your curator account already hold a nomination slot for ${targetMonthYear}.`
        );
        err.status = 409;
        throw err;
      }

      const inserted = await client.query(
        `
        INSERT INTO botm_suggestions (user_id, book_of_the_month_id, title, author, teaser, chapter_id, month_year)
        VALUES ($1, $2, $3, $4, $5, NULL, $6)
        RETURNING id, title, author, month_year AS "monthYear"
        `,
        [ballotUserId, activeBotmId, entry.title, entry.author, entry.reason, targetMonthYear]
      );

      if (entry.status === 'open') {
        await client.query(`UPDATE book_bank_entries SET status = 'shortlisted' WHERE id = $1`, [
          entry.id,
        ]);
      }

      return inserted.rows[0];
    });

    return NextResponse.json({
      success: true,
      suggestion: result,
      message: `Promoted "${result.title}" onto the ${targetMonthYear} BOTM Ballot!`,
    });
  } catch (error) {
    if (error?.status) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('[Admin BookBank POST] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to promote Book Bank entry to ballot.' },
      { status: 500 }
    );
  }
}

// DELETE: Admin remove spam/off-topic Book Bank entry
export async function DELETE(request) {
  try {
    const guard = await requireAdminCapability('editorial');
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(request.url);
    const entryId = parseInt(searchParams.get('id') || '', 10);
    if (!entryId) {
      return NextResponse.json({ success: false, error: 'Missing entry id.' }, { status: 400 });
    }

    const deleted = await Database.queryOne(
      `DELETE FROM book_bank_entries WHERE id = $1 RETURNING id, title`,
      [entryId]
    );
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Entry not found.' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Deleted "${deleted.title}" from the Book Bank.`,
    });
  } catch (error) {
    console.error('[Admin BookBank DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete Book Bank entry.' },
      { status: 500 }
    );
  }
}
