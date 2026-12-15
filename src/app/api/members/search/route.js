import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { checkRateLimit, getClientIp, maskEmail } from '@/lib/auth/antiBot';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit('members_search', ip, {
      limit: 30,
      windowMs: 5 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many search requests. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();

    if (!q || q.length < 2 || q.length > 80) {
      return NextResponse.json({ success: true, members: [] });
    }

    const cleanQ = q.replace(/^@+/, '').trim();
    const searchPattern = `%${cleanQ}%`;

    const members = await Database.query(
      `SELECT
         u.id,
         u.full_name as "fullName",
         u.lk_id as "lkId",
         u.email,
         c.name as "chapterName"
       FROM users u
       LEFT JOIN chapters c ON c.id = u.chapter_id
       WHERE u.full_name ILIKE $1
          OR u.lk_id ILIKE $1
          OR (u.alias IS NOT NULL AND u.alias ILIKE $1)
          OR (u.instagram IS NOT NULL AND u.instagram ILIKE $1)
          OR LOWER(u.email) = LOWER($2)
       ORDER BY
         CASE
           WHEN UPPER(COALESCE(u.lk_id, '')) = UPPER($2) THEN 1
           WHEN LOWER(TRIM(COALESCE(u.full_name, ''))) = LOWER(TRIM($2)) THEN 2
           WHEN u.full_name ILIKE $3 THEN 3
           ELSE 4
         END,
         u.full_name ASC
       LIMIT 8`,
      [searchPattern, cleanQ, `${cleanQ}%`]
    );

    return NextResponse.json({
      success: true,
      members: members.map((m) => ({
        id: m.id,
        fullName: m.fullName || 'Anonymous Kin',
        lkId: m.lkId || null,
        chapter: m.chapterName || null,
        emailHint: maskEmail(m.email),
      })),
    });
  } catch (error) {
    console.error('Member search error:', error);
    return NextResponse.json({ success: false, error: 'Failed to search members' }, { status: 500 });
  }
}
