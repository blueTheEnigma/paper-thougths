import { NextResponse } from 'next/server';
import { requireAdminCapability } from '@/lib/auth/adminGuard';
import { broadcastPushNotification, sendPushNotification } from '@/lib/pushNotifications';

export async function POST(request) {
  try {
    const guard = await requireAdminCapability('crucible');
    if (!guard.ok) return guard.response;
    const { dbUser } = guard;

    const body = await request.json();
    const { title, body: pushBody, link, userId, broadcast } = body;

    let result;
    if (broadcast) {
      result = await broadcastPushNotification({
        title: title || 'Paper Thoughts Test Broadcast 📣',
        body: pushBody || 'This is a test notification from the Sanctuary Control Room.',
        link: link || 'https://www.paperthoughts.org/village'
      });
    } else {
      const targetUserId = userId || dbUser.id;
      result = await sendPushNotification(targetUserId, {
        title: title || 'Paper Thoughts Test Notification 🔔',
        body: pushBody || 'Testing native lock-screen delivery for your device.',
        link: link || 'https://www.paperthoughts.org/dashboard'
      });
    }

    return NextResponse.json({
      success: true,
      result
    });
  } catch (err) {
    console.error('POST /api/admin/notifications/push/test error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
