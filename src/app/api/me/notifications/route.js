import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const notifications = await Database.query(
      `SELECT id, type, title, body, link, is_read, created_at
       FROM user_notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [dbUser.id]
    );

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return NextResponse.json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error('GET /api/me/notifications error:', error);
    return NextResponse.json({ success: false, error: 'Failed to load notifications' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const body = await request.json().catch(() => ({}));
    const { notificationId, markAll } = body;

    if (markAll) {
      await Database.query(
        `UPDATE user_notifications
         SET is_read = TRUE
         WHERE user_id = $1`,
        [dbUser.id]
      );
    } else if (notificationId) {
      const parsedId = parseInt(notificationId, 10);
      if (isNaN(parsedId)) {
        return NextResponse.json({ success: false, error: 'Invalid notification ID' }, { status: 400 });
      }
      await Database.query(
        `UPDATE user_notifications
         SET is_read = TRUE
         WHERE id = $1 AND user_id = $2`,
        [parsedId, dbUser.id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH /api/me/notifications error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update notifications' }, { status: 500 });
  }
}
