import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';
import { deletePushSubscription } from '@/lib/pushNotifications';

export async function POST(request) {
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
    const { endpoint } = body;

    if (!endpoint || typeof endpoint !== 'string') {
      return NextResponse.json({ success: false, error: 'Endpoint is required' }, { status: 400 });
    }

    await deletePushSubscription(endpoint, dbUser.id);

    return NextResponse.json({
      success: true,
      message: 'Push subscription successfully removed',
    });
  } catch (err) {
    console.error('POST /api/notifications/push/unsubscribe error:', err);
    return NextResponse.json({ success: false, error: 'Unable to remove push subscription' }, { status: 500 });
  }
}
