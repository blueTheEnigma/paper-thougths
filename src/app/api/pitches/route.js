import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';
import Database from '@/lib/db';

export const dynamic = 'force-dynamic';

function sanitizeCoverUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|\/)/i.test(trimmed)) {
    return trimmed.slice(0, 1000);
  }
  return null;
}

export async function GET(request) {
  try {
    const sessionUser = await currentUser();
    let currentUserId = null;
    if (sessionUser) {
      const dbUser = await syncOrCreateUser(sessionUser);
      currentUserId = dbUser ? dbUser.id : null;
    }

    const { searchParams } = new URL(request.url);
    const vibe = searchParams.get('vibe');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'top';

    let queryText = `
      SELECT
        p.id,
        p.book_title AS "bookTitle",
        p.book_author AS "bookAuthor",
        p.hook_line AS "hookLine",
        p.aftertaste,
        p.killer_quote AS "killerQuote",
        p.cover_url AS "coverUrl",
        p.vibe_tags AS "vibeTags",
        p.status,
        p.created_at AS "createdAt",
        u.id AS "authorId",
        u.full_name AS "authorName",
        u.avatar_url AS "authorAvatar",
        u.reader_archetype AS "authorArchetype",
        COALESCE(ps.convinced_count, 0)::int AS "convincedCount",
        COALESCE(ps.confused_count, 0)::int AS "confusedCount",
        COALESCE(ps.convinced_count, 0)::int AS "pledgeCount",
        COALESCE(ns.comment_count, 0)::int AS "commentCount",
        ps.user_vote AS "userVote",
        COALESCE(ps.user_pledged, FALSE) AS "userPledged"
      FROM book_pitches p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN (
        SELECT
          pitch_id,
          COUNT(*) FILTER (WHERE reading_status != 'confused')::int AS convinced_count,
          COUNT(*) FILTER (WHERE reading_status = 'confused')::int AS confused_count,
          MAX(CASE
            WHEN user_id = $1 AND reading_status = 'confused' THEN 'confused'
            WHEN user_id = $1 THEN 'convinced'
            ELSE NULL
          END) AS user_vote,
          BOOL_OR(user_id = $1 AND reading_status != 'confused') AS user_pledged
        FROM book_pitch_pledges
        GROUP BY pitch_id
      ) ps ON ps.pitch_id = p.id
      LEFT JOIN (
        SELECT pitch_id, COUNT(*)::int AS comment_count
        FROM book_pitch_notes
        GROUP BY pitch_id
      ) ns ON ns.pitch_id = p.id
      WHERE p.status = 'active'
    `;

    const queryParams = [currentUserId];

    if (vibe && vibe !== 'All') {
      queryParams.push(vibe);
      queryText += ` AND $${queryParams.length} = ANY(p.vibe_tags)`;
    }

    if (search && search.trim()) {
      queryParams.push(`%${search.trim().toLowerCase()}%`);
      queryText += ` AND (
        LOWER(p.book_title) LIKE $${queryParams.length}
        OR LOWER(p.book_author) LIKE $${queryParams.length}
        OR LOWER(p.hook_line) LIKE $${queryParams.length}
        OR LOWER(u.full_name) LIKE $${queryParams.length}
      )`;
    }

    if (sort === 'recent') {
      queryText += ` ORDER BY p.created_at DESC LIMIT 60`;
    } else {
      queryText += ` ORDER BY "pledgeCount" DESC, p.created_at DESC LIMIT 60`;
    }

    const result = await Database.query(queryText, queryParams);

    return NextResponse.json({
      success: true,
      pitches: result || [],
    });
  } catch (error) {
    console.error('Error fetching book pitches:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch pitches' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const sessionUser = await currentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User synchronization failed' }, { status: 500 });
    }

    const body = await request.json().catch(() => ({}));
    const { bookTitle, bookAuthor, hookLine, aftertaste, killerQuote, coverUrl, vibeTags } = body;

    if (!bookTitle?.trim() || !bookAuthor?.trim() || !hookLine?.trim() || !aftertaste?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Book title, author, 1-line hook, and emotional aftertaste are required.',
        },
        { status: 400 }
      );
    }

    const cleanTitle = bookTitle.trim().slice(0, 200);
    const cleanAuthor = bookAuthor.trim().slice(0, 150);
    const cleanHook = hookLine.trim().slice(0, 500);
    const cleanAftertaste = aftertaste.trim().slice(0, 300);
    const cleanQuote = typeof killerQuote === 'string' && killerQuote.trim() ? killerQuote.trim().slice(0, 500) : null;
    const cleanCoverUrl = sanitizeCoverUrl(coverUrl);
    const cleanVibeTags = Array.isArray(vibeTags)
      ? vibeTags.map((t) => String(t).trim().slice(0, 40)).filter(Boolean).slice(0, 5)
      : [];

    const result = await Database.transaction(async (client) => {
      const pitchRes = await client.query(
        `INSERT INTO book_pitches (
          user_id, book_title, book_author, hook_line, aftertaste, killer_quote, cover_url, vibe_tags, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
        RETURNING id, book_title AS "bookTitle", book_author AS "bookAuthor", hook_line AS "hookLine",
                  aftertaste, killer_quote AS "killerQuote", cover_url AS "coverUrl",
                  vibe_tags AS "vibeTags", created_at AS "createdAt"`,
        [
          dbUser.id,
          cleanTitle,
          cleanAuthor,
          cleanHook,
          cleanAftertaste,
          cleanQuote,
          cleanCoverUrl,
          cleanVibeTags,
        ]
      );

      const newPitch = pitchRes.rows[0];

      await client.query(
        `UPDATE users
         SET spendable_leaves = spendable_leaves + 10,
             lifetime_leaves = lifetime_leaves + 10
         WHERE id = $1`,
        [dbUser.id]
      );

      try {
        await client.query(
          `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
           VALUES ($1, 10, 'earn_pitch', $2)`,
          [dbUser.id, `Created Book Pitch: "${cleanTitle}"`]
        );
      } catch (err) {
        console.error('Failed to log pitch leaf transaction:', err);
      }

      return newPitch;
    });

    return NextResponse.json({
      success: true,
      message: 'Book pitch published to The Salon! Earned +10 Leaves 🍃',
      pitch: result,
    });
  } catch (error) {
    console.error('Error creating book pitch:', error);
    return NextResponse.json({ success: false, error: 'Failed to create pitch' }, { status: 500 });
  }
}
