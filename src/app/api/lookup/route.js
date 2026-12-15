import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { checkRateLimit, getClientIp, maskEmail } from '@/lib/auth/antiBot';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    // Sliding-window rate limit to prevent directory harvesting (15 lookups / 5 min per IP)
    const ip = getClientIp(request);
    const rate = checkRateLimit('member_lookup', ip, {
      limit: 15,
      windowMs: 5 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many lookup requests. Please wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const query = String(body.query || '').trim();

    if (query.length < 3 || query.length > 120) {
      return NextResponse.json(
        { success: false, error: 'Please enter at least 3 characters (your full name, email, LK-ID, or @handle).' },
        { status: 400 }
      );
    }

    const cleanQ = query.replace(/^@+/, '').trim();
    // Only allow substring name search when query is >= 4 chars (blocks 1-3 char scraping)
    const nameLikePattern = cleanQ.length >= 4 ? `%${cleanQ}%` : null;

    const dbUser = await Database.queryOne(
      `SELECT u.id, u.full_name as name, u.lk_id as lkid, u.email, c.name as chapter
       FROM users u
       LEFT JOIN chapters c ON c.id = u.chapter_id
       WHERE UPPER(u.lk_id) = UPPER($1)
          OR LOWER(u.email) = LOWER($1)
          OR LOWER(TRIM(u.full_name)) = LOWER(TRIM($1))
          OR (u.instagram IS NOT NULL AND LOWER(u.instagram) = LOWER($2))
          OR (u.alias IS NOT NULL AND LOWER(u.alias) = LOWER($2))
          OR ($3::text IS NOT NULL AND u.full_name ILIKE $3)
       ORDER BY
         CASE
           WHEN UPPER(COALESCE(u.lk_id, '')) = UPPER($1) THEN 1
           WHEN LOWER(TRIM(COALESCE(u.full_name, ''))) = LOWER(TRIM($1)) THEN 2
           WHEN LOWER(COALESCE(u.email, '')) = LOWER($1) THEN 3
           ELSE 4
         END
       LIMIT 1`,
      [query, cleanQ, nameLikePattern]
    );

    if (dbUser && dbUser.lkid) {
      return NextResponse.json({
        success: true,
        name: dbUser.name,
        lkid: dbUser.lkid,
        maskedEmail: maskEmail(dbUser.email),
        chapter: dbUser.chapter || 'Other',
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Member not found in Sanctuary Ledger. Please check spelling or join the club.',
      },
      { status: 404 }
    );
  } catch (error) {
    console.error('Lookup processing failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process lookup' },
      { status: 500 }
    );
  }
}
