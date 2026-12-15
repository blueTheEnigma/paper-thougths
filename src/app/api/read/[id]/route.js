import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';
import { checkRateLimit, getClientIp } from '@/lib/auth/antiBot';
import { Database } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Fetch public-safe submission payload, comments, and engagement counts for /read/[id].
 */
async function loadSharedPiece(submissionId, currentUserId = null) {
  const row = await Database.queryOne(
    `SELECT
       s.id,
       s.title,
       s.genre,
       s.logline,
       s.body_text AS "bodyText",
       s.pen_name AS "penName",
       s.cover_image_url AS "coverImageUrl",
       s.batch_status AS "batchStatus",
       s.cycle_month AS "cycleMonth",
       s.has_laurel AS "hasLaurel",
       s.anthology_inducted AS "anthologyInducted",
       s.created_at AS "createdAt",
       COALESCE(NULLIF(TRIM(s.pen_name), ''), u.full_name, 'Sanctuary Writer') AS "authorName",
       u.avatar_url AS "authorAvatarUrl",
       u.reader_archetype AS "authorArchetype",
       (SELECT COUNT(*)::int FROM submission_likes sl WHERE sl.submission_id = s.id) AS "likeCount",
       (SELECT COUNT(*)::int FROM submission_comments sc WHERE sc.submission_id = s.id) AS "commentCount",
       COALESCE((SELECT SUM(st.amount)::int FROM submission_tips st WHERE st.submission_id = s.id), 0) AS "tipsReceived"
     FROM submissions s
     JOIN users u ON u.id = s.author_id
     WHERE s.id = $1
       AND s.batch_status IN ('active_batch', 'archived', 'queued')`,
    [submissionId]
  );

  if (!row) return null;

  const [likedRow, comments] = await Promise.all([
    currentUserId
      ? Database.queryOne(
          'SELECT 1 FROM submission_likes WHERE submission_id = $1 AND user_id = $2',
          [submissionId, currentUserId]
        ).catch(() => null)
      : Promise.resolve(null),
    Database.query(
      `SELECT
         sc.id,
         sc.user_id AS "userId",
         COALESCE(NULLIF(TRIM(sc.pen_name), ''), u.full_name, 'Kindred Reader') AS "displayName",
         sc.content,
         sc.created_at AS "createdAt"
       FROM submission_comments sc
       LEFT JOIN users u ON u.id = sc.user_id
       WHERE sc.submission_id = $1
       ORDER BY sc.created_at DESC
       LIMIT 60`,
      [submissionId]
    ),
  ]);

  return {
    ...row,
    userLiked: Boolean(likedRow),
    comments,
  };
}

export async function GET(req, context) {
  try {
    const resolved = await context.params;
    const submissionId = parseInt(resolved?.id, 10);
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid story ID.' }, { status: 400 });
    }

    let dbUser = null;
    try {
      const user = await currentUser();
      if (user) dbUser = await syncOrCreateUser(user);
    } catch {
      // Public endpoint remains accessible without login
    }

    const piece = await loadSharedPiece(submissionId, dbUser?.id || null);
    if (!piece) {
      return NextResponse.json({ success: false, error: 'Manuscript not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, piece });
  } catch (error) {
    console.error('Error loading shared manuscript:', error);
    return NextResponse.json({ success: false, error: 'Could not load manuscript.' }, { status: 500 });
  }
}

export async function POST(req, context) {
  try {
    const resolved = await context.params;
    const submissionId = parseInt(resolved?.id, 10);
    if (!Number.isInteger(submissionId) || submissionId <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid story ID.' }, { status: 400 });
    }

    let dbUser = null;
    try {
      const user = await currentUser();
      if (user) dbUser = await syncOrCreateUser(user);
    } catch {
      // Guest notes allowed on /read/[id]
    }

    const body = await req.json().catch(() => ({}));
    const action = body?.action || 'comment';

    const target = await Database.queryOne(
      `SELECT id FROM submissions WHERE id = $1 AND batch_status IN ('active_batch', 'archived', 'queued')`,
      [submissionId]
    );
    if (!target) {
      return NextResponse.json({ success: false, error: 'Manuscript not found.' }, { status: 404 });
    }

    if (action === 'like') {
      if (!dbUser) {
        return NextResponse.json(
          {
            success: false,
            requiresAuth: true,
            error: 'Sign in quickly to leave an official Leaf applause — or drop a note below as a guest!',
          },
          { status: 401 }
        );
      }

      const existing = await Database.queryOne(
        'SELECT 1 FROM submission_likes WHERE submission_id = $1 AND user_id = $2',
        [submissionId, dbUser.id]
      );
      if (existing) {
        await Database.query(
          'DELETE FROM submission_likes WHERE submission_id = $1 AND user_id = $2',
          [submissionId, dbUser.id]
        );
      } else {
        await Database.query(
          'INSERT INTO submission_likes (submission_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [submissionId, dbUser.id]
        );
      }
      const updated = await loadSharedPiece(submissionId, dbUser.id);
      return NextResponse.json({ success: true, piece: updated });
    }

    // Rate-limit public/member notes per IP (8 notes / 10 minutes)
    const ip = getClientIp(req);
    const rate = checkRateLimit(`read-note:${ip}`, 8, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many notes in a short time. Please pause a moment before posting again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const rawContent = typeof body?.content === 'string' ? body.content.trim() : '';
    const rawGuestName = typeof body?.guestName === 'string' ? body.guestName.trim() : '';

    if (rawContent.length < 2 || rawContent.length > 800) {
      return NextResponse.json(
        { success: false, error: 'Please write a note between 2 and 800 characters.' },
        { status: 400 }
      );
    }

    const displayName = dbUser
      ? rawGuestName || dbUser.alias || dbUser.full_name || 'Member'
      : rawGuestName;

    if (!displayName || displayName.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Please enter your name so the author knows who stopped by.' },
        { status: 400 }
      );
    }

    const recentDup = await Database.queryOne(
      `SELECT id FROM submission_comments
       WHERE submission_id = $1 AND content = $2 AND created_at > NOW() - INTERVAL '2 minutes'
       LIMIT 1`,
      [submissionId, rawContent]
    );
    if (recentDup) {
      return NextResponse.json(
        { success: false, error: 'That note was already delivered a moment ago.' },
        { status: 429 }
      );
    }

    await Database.query(
      `INSERT INTO submission_comments (submission_id, user_id, pen_name, content)
       VALUES ($1, $2, $3, $4)`,
      [submissionId, dbUser?.id || null, displayName.slice(0, 80), rawContent]
    );

    const updated = await loadSharedPiece(submissionId, dbUser?.id || null);
    return NextResponse.json({
      success: true,
      message: 'Your note was delivered to the author!',
      piece: updated,
    });
  } catch (error) {
    console.error('Error posting on shared manuscript:', error);
    return NextResponse.json({ success: false, error: 'Could not save your note.' }, { status: 500 });
  }
}
