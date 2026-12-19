import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function POST(_request, { params }) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    const { id } = await params;
    const rawId = String(id ?? '').trim();
    if (!/^\d+$/.test(rawId)) {
      return NextResponse.json({ success: false, error: 'Invalid note ID' }, { status: 400 });
    }
    const letterId = Number(rawId);
    if (!Number.isSafeInteger(letterId) || letterId <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid note ID' }, { status: 400 });
    }

    const updated = await Database.queryOne(
      `UPDATE founder_letters
       SET opened_at = COALESCE(opened_at, NOW())
       WHERE id = $1 AND recipient_user_id = $2 AND is_published = TRUE
       RETURNING id, opened_at AS "openedAt"`,
      [letterId, dbUser.id]
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      id: updated.id,
      openedAt: updated.openedAt ? new Date(updated.openedAt).toISOString() : new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to open founder letter:', err);
    return NextResponse.json({ success: false, error: 'Could not open note right now.' }, { status: 500 });
  }
}
