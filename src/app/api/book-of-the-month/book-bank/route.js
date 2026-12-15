import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { syncOrCreateUser } from '@/lib/permissions';
import {
  MAX_OPEN_ENTRIES_PER_USER,
  validateBookBankSubmission,
} from '@/lib/bookBank/validation';

export const dynamic = 'force-dynamic';

// GET: Publicly readable Evergreen Book Bank list with co-sign counts & user state
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sort = searchParams.get('sort') === 'newest' ? 'newest' : 'top';

    let dbUserId = null;
    try {
      const sessionUser = await currentUser();
      if (sessionUser) {
        const dbUser = await syncOrCreateUser(sessionUser);
        dbUserId = dbUser?.id || null;
      }
    } catch {
      // Unauthenticated visitor — continue publicly
    }

    const orderClause =
      sort === 'newest'
        ? 'e.created_at DESC, COUNT(s.id) DESC'
        : "CASE WHEN e.status = 'shortlisted' THEN 0 WHEN e.status = 'open' THEN 1 ELSE 2 END ASC, COUNT(s.id) DESC, e.created_at DESC";

    const entries = await Database.query(
      `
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
        COUNT(s.id)::int AS "secondsCount",
        BOOL_OR(s.user_id = $1) AS "hasSeconded"
      FROM book_bank_entries e
      JOIN users u ON u.id = e.user_id
      LEFT JOIN book_bank_seconds s ON s.entry_id = e.id
      GROUP BY e.id, u.full_name
      ORDER BY ${orderClause}
      LIMIT 120
      `,
      [dbUserId]
    );

    const formatted = entries.map((row) => ({
      ...row,
      hasSeconded: Boolean(row.hasSeconded),
      isOwner: Boolean(dbUserId && row.userId === dbUserId),
    }));

    const myOpenCount = dbUserId
      ? formatted.filter((r) => r.userId === dbUserId && r.status !== 'read').length
      : 0;

    return NextResponse.json({
      success: true,
      entries: formatted,
      myOpenCount,
      maxOpenEntries: MAX_OPEN_ENTRIES_PER_USER,
    });
  } catch (error) {
    console.error('[BookBank GET] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load Book Bank.' },
      { status: 500 }
    );
  }
}

// POST: Any signed-in member can add up to 3 open books (zero merit gate)
export async function POST(request) {
  try {
    const sessionUser = await currentUser();
    if (!sessionUser) {
      return NextResponse.json(
        { success: false, error: 'Please sign in to suggest a book to the Book Bank.' },
        { status: 401 }
      );
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed.' }, { status: 500 });
    }

    const body = await request.json().catch(() => ({}));
    const validated = validateBookBankSubmission(body);
    if (validated.error) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const { title, author, reason, genreTag } = validated;

    const created = await Database.transaction(async (client) => {
      // 1. Check for existing duplicate title + author
      const dupRes = await client.query(
        `
        SELECT id, title, author, status
        FROM book_bank_entries
        WHERE LOWER(TRIM(title)) = LOWER(TRIM($1))
          AND LOWER(TRIM(author)) = LOWER(TRIM($2))
        LIMIT 1
        `,
        [title, author]
      );
      if (dupRes.rows[0]) {
        const dup = dupRes.rows[0];
        const err = new Error(
          dup.status === 'read'
            ? `"${dup.title}" by ${dup.author} is already logged as read by the club.`
            : `"${dup.title}" by ${dup.author} is already in the Book Bank — tap Co-sign (+1) to boost it!`
        );
        err.code = 'DUPLICATE_BOOK';
        err.existingEntryId = dup.id;
        throw err;
      }

      // 2. Enforce gentle 3-open-suggestions cap per member
      const countRes = await client.query(
        `
        SELECT COUNT(*)::int AS open_count
        FROM book_bank_entries
        WHERE user_id = $1 AND status IN ('open', 'shortlisted')
        `,
        [dbUser.id]
      );
      const openCount = countRes.rows[0]?.open_count || 0;
      if (openCount >= MAX_OPEN_ENTRIES_PER_USER) {
        const err = new Error(
          `You already have ${MAX_OPEN_ENTRIES_PER_USER} active books in the Bank. Remove one of your picks or Co-sign other members' books!`
        );
        err.code = 'CAP_REACHED';
        throw err;
      }

      // 3. Insert entry + auto co-sign by proposer
      const insertRes = await client.query(
        `
        INSERT INTO book_bank_entries (user_id, title, author, reason, genre_tag, status)
        VALUES ($1, $2, $3, $4, $5, 'open')
        RETURNING id, user_id AS "userId", title, author, reason, genre_tag AS "genreTag", status, created_at AS "createdAt"
        `,
        [dbUser.id, title, author, reason, genreTag]
      );
      const entry = insertRes.rows[0];

      await client.query(
        `INSERT INTO book_bank_seconds (entry_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [entry.id, dbUser.id]
      );

      return {
        ...entry,
        suggestedBy: dbUser.full_name || 'Kindred Reader',
        secondsCount: 1,
        hasSeconded: true,
        isOwner: true,
      };
    });

    return NextResponse.json({
      success: true,
      message: `"${created.title}" has been added to the Book Bank!`,
      entry: created,
    });
  } catch (error) {
    if (error?.code === 'DUPLICATE_BOOK' || error?.code === '23505') {
      return NextResponse.json(
        {
          success: false,
          error: error.message || 'This book is already in the Book Bank.',
          existingEntryId: error.existingEntryId || null,
        },
        { status: 409 }
      );
    }
    if (error?.code === 'CAP_REACHED') {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('[BookBank POST] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to add book to the Book Bank.' },
      { status: 500 }
    );
  }
}

// DELETE: Member can remove their own open suggestion to free up a slot
export async function DELETE(request) {
  try {
    const sessionUser = await currentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed.' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const entryId = parseInt(searchParams.get('id') || '', 10);
    if (!entryId) {
      return NextResponse.json({ success: false, error: 'Missing entry ID.' }, { status: 400 });
    }

    const deleted = await Database.queryOne(
      `
      DELETE FROM book_bank_entries
      WHERE id = $1 AND user_id = $2 AND status = 'open'
      RETURNING id, title
      `,
      [entryId, dbUser.id]
    );

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Open Book Bank entry not found or you do not own it.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Removed "${deleted.title}" from the Book Bank.`,
    });
  } catch (error) {
    console.error('[BookBank DELETE] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to remove entry.' },
      { status: 500 }
    );
  }
}
