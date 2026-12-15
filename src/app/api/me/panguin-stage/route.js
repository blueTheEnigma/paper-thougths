import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const emailAddress = (user.email || '').trim().toLowerCase();
    const numericId = parseInt(user.id, 10);

    if (!emailAddress && isNaN(numericId)) {
      return NextResponse.json({ success: false, error: 'Invalid user session' }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const { stage } = body;

    if (stage === undefined || stage === null) {
      return NextResponse.json({ success: false, error: 'Stage parameter is required' }, { status: 400 });
    }

    const parsedStage = parseInt(stage, 10);
    if (isNaN(parsedStage) || parsedStage < 0 || parsedStage > 5) {
      return NextResponse.json({ success: false, error: 'Invalid stage value' }, { status: 400 });
    }

    if (!isNaN(numericId)) {
      await Database.query(
        `UPDATE users SET panguin_stage = $1 WHERE id = $2`,
        [parsedStage, numericId]
      );
    } else {
      await Database.query(
        `UPDATE users SET panguin_stage = $1 WHERE LOWER(email) = $2`,
        [parsedStage, emailAddress]
      );
    }

    return NextResponse.json({ success: true, message: `Panguin stage updated to ${parsedStage}` });
  } catch (error) {
    console.error('Error in /api/me/panguin-stage POST:', error);
    return NextResponse.json({ success: false, error: 'Failed to update panguin stage' }, { status: 500 });
  }
}
