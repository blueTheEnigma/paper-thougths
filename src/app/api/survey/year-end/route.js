import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';
import { checkRateLimit, getClientIp } from '@/lib/auth/antiBot';
import { getSeasonalEventState } from '@/lib/yearEnd/yearEndDb';
import { SURVEY_SLUG } from '@/lib/yearEnd/surveyConfig';
import { validateYearEndSurveySubmission } from '@/lib/yearEnd/validation';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const seasonal = await getSeasonalEventState();
    if (!seasonal.isSurveyOpen) {
      return NextResponse.json(
        {
          success: false,
          error: 'This year-end check-in has wrapped up! Thank you for being part of Paper Thoughts.',
        },
        { status: 410 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Invalid survey payload.' }, { status: 400 });
    }

    const sessionUser = await getCurrentUser();
    const dbUser = sessionUser ? await syncOrCreateUser(sessionUser) : null;

    // Rate-limit unauthenticated guest submissions (5/hr per IP to allow shared campus Wi-Fi)
    if (!dbUser) {
      const clientIp = getClientIp(request);
      const rateLimit = checkRateLimit('year_end_survey_guest', clientIp, {
        limit: 5,
        windowMs: 60 * 60 * 1000,
      });
      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            success: false,
            error: 'Too many check-ins from this network right now. Please try again in a little while.',
          },
          {
            status: 429,
            headers: { 'Retry-After': String(rateLimit.retryAfterSec) },
          }
        );
      }
    }

    const validated = validateYearEndSurveySubmission({ body, dbUser });
    if (!validated.ok) {
      return NextResponse.json(
        { success: false, error: validated.error },
        { status: validated.status || 400 }
      );
    }

    const { location, activityLevel, sanitized, isAnonymous, storedUserId, respondentLabel } = validated;
    const rewardLeaves = Math.max(0, Number(seasonal.settings.surveyRewardLeaves ?? 20));

    const result = await Database.transaction(async (client) => {
      let leavesAwarded = 0;

      // 1. For logged-in members, atomically claim completion FIRST so concurrent
      //    submits (e.g. double-taps) cannot insert duplicate response rows or double-credit Leaves.
      if (dbUser) {
        const compRes = await client.query(
          `INSERT INTO year_end_survey_completions (survey_slug, user_id, leaves_awarded)
           VALUES ($1, $2, $3)
           ON CONFLICT (survey_slug, user_id) DO NOTHING
           RETURNING id`,
          [SURVEY_SLUG, dbUser.id, rewardLeaves]
        );

        if (compRes.rows.length === 0) {
          return {
            alreadyCompleted: true,
            leavesAwarded: 0,
          };
        }

        if (rewardLeaves > 0) {
          await client.query(`SELECT id FROM users WHERE id = $1 FOR UPDATE`, [dbUser.id]);

          await client.query(
            `UPDATE users
             SET spendable_leaves = COALESCE(spendable_leaves, 0) + $1,
                 lifetime_leaves = COALESCE(lifetime_leaves, 0) + $1
             WHERE id = $2`,
            [rewardLeaves, dbUser.id]
          );

          await client.query(
            `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
             VALUES ($1, $2, 'survey_reward', '2026 Check-In & 2027 Reset Survey Thank-You')`,
            [dbUser.id, rewardLeaves]
          );
          leavesAwarded = rewardLeaves;
        }
      }

      // 2. Insert the survey response (strictly decoupled if logged-in user chose Anonymous)
      await client.query(
        `INSERT INTO year_end_survey_responses
           (survey_slug, user_id, is_anonymous, respondent_label, location, activity_level, answers)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          SURVEY_SLUG,
          storedUserId,
          isAnonymous,
          respondentLabel,
          location,
          activityLevel,
          JSON.stringify(sanitized),
        ]
      );

      return {
        alreadyCompleted: false,
        leavesAwarded,
      };
    });

    if (result.alreadyCompleted) {
      return NextResponse.json({
        success: true,
        alreadyCompleted: true,
        leavesAwarded: 0,
        message: 'We already have your 2026 check-in on file — thank you so much!',
      });
    }

    return NextResponse.json({
      success: true,
      alreadyCompleted: false,
      leavesAwarded: result.leavesAwarded,
    });
  } catch (err) {
    console.error('Year-end survey submission error:', err);
    return NextResponse.json(
      { success: false, error: 'Something hiccuped while saving your answers. Please try once more.' },
      { status: 500 }
    );
  }
}
