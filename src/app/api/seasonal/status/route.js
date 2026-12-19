import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { getSeasonalEventState } from '@/lib/yearEnd/yearEndDb';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, private' };

export async function GET() {
  try {
    const sessionUser = await getCurrentUser();
    let userId = null;

    if (sessionUser?.email) {
      const userRow = await Database.queryOne(
        `SELECT id FROM users WHERE LOWER(email) = $1`,
        [sessionUser.email.trim().toLowerCase()]
      ).catch(() => null);
      userId = userRow?.id || null;
    }

    const state = await getSeasonalEventState(userId);

    return NextResponse.json(
      {
        success: true,
        isSignedIn: Boolean(userId),
        isSnowActive: state.isSnowActive,
        isSurveyOpen: state.isSurveyOpen,
        hasCompletedSurvey: state.hasCompletedSurvey,
        daysLeft: state.daysLeft,
        surveyEndsAt: state.settings.surveyEndsAt,
        snowEndsAt: state.settings.snowEndsAt,
        surveyRewardLeaves: state.settings.surveyRewardLeaves,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('Seasonal status API error:', err);
    return NextResponse.json(
      {
        success: false,
        isSignedIn: false,
        isSnowActive: false,
        isSurveyOpen: false,
        hasCompletedSurvey: false,
        daysLeft: 0,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }
}
