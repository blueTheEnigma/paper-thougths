import { NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cronAuth';
import { runPaperBuddyMatching } from '@/lib/paperBuddies';
import { getClubCycleMonthKey } from '@/lib/paperBuddiesCore';

export const dynamic = 'force-dynamic';

async function handleCron(request) {
  try {
    if (!isCronAuthorized(request)) {
      return NextResponse.json({ success: false, error: 'Unauthorized cron invocation' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const cycleMonth = searchParams.get('month') || getClubCycleMonthKey();

    const result = await runPaperBuddyMatching(cycleMonth);

    return NextResponse.json({
      success: true,
      message: result.alreadyMatched
        ? `Paper Buddies already matched for ${cycleMonth}.`
        : `Matched ${result.matchedCount} readers across ${result.groupsCreated} Paper Buddy group(s) for ${cycleMonth}.`,
      ...result,
      notifications: undefined,
    });
  } catch (error) {
    console.error('CRON paper-buddies failed:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Paper Buddy matching cron failed.' },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  return handleCron(request);
}

export async function POST(request) {
  return handleCron(request);
}
