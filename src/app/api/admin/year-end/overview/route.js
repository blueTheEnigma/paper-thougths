import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { requireAdminCapability } from '@/lib/auth/adminGuard';
import {
  getSeasonalEventState,
  getSurveyAnalytics,
  getTopMembers2026Dossier,
} from '@/lib/yearEnd/yearEndDb';
import { SEASONAL_EVENT_KEY, SURVEY_SLUG } from '@/lib/yearEnd/surveyConfig';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const guard = await requireAdminCapability('yearend');
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const yearParam = parseInt(searchParams.get('year') || '2026', 10);
    const year = !isNaN(yearParam) && yearParam >= 2024 && yearParam <= 2035 ? yearParam : 2026;
    const campaignKey = `eoy_${year}_general`;
    const surveySlug = year === 2026 ? SURVEY_SLUG : `${year}-reset`;

    const [seasonal, surveyAnalytics, dossier, lettersRaw, emailStatsRow] = await Promise.all([
      getSeasonalEventState(),
      getSurveyAnalytics(surveySlug),
      getTopMembers2026Dossier(year),
      Database.query(
        `SELECT fl.id, fl.year, fl.recipient_user_id AS "recipientUserId",
                fl.salutation, fl.letter_body AS "letterBody", fl.sign_off AS "signOff",
                fl.author_signature AS "authorSignature", fl.is_published AS "isPublished",
                fl.opened_at AS "openedAt", fl.updated_at AS "updatedAt",
                u.full_name AS "recipientName", u.email AS "recipientEmail", u.whatsapp AS "recipientWhatsapp"
         FROM founder_letters fl
         JOIN users u ON u.id = fl.recipient_user_id
         WHERE fl.year = $1
         ORDER BY fl.updated_at DESC, fl.id DESC`,
        [year]
      ),
      Database.queryOne(
        `SELECT
           (SELECT COUNT(*)::int FROM users WHERE COALESCE(membership_status, 'active') <> 'evicted' AND COALESCE(unsubscribed_from_reminders, FALSE) = FALSE AND email IS NOT NULL AND TRIM(email) <> '') AS total_eligible,
           (SELECT COUNT(*)::int FROM year_end_email_dispatches WHERE campaign_key = $1 AND status = 'sent') AS sent_count,
           (SELECT COUNT(*)::int FROM year_end_email_dispatches WHERE campaign_key = $1 AND status = 'failed') AS failed_count,
           (SELECT COUNT(*)::int FROM users u
            WHERE COALESCE(u.membership_status, 'active') <> 'evicted'
              AND COALESCE(u.unsubscribed_from_reminders, FALSE) = FALSE
              AND u.email IS NOT NULL AND TRIM(u.email) <> ''
              AND NOT EXISTS (
                SELECT 1 FROM year_end_email_dispatches d
                WHERE d.campaign_key = $1
                  AND d.user_id = u.id
                  AND (d.status = 'sent' OR (d.status = 'sending' AND d.sent_at > NOW() - INTERVAL '5 minutes'))
              )) AS remaining_count`,
        [campaignKey]
      ),
    ]);

    const totalEligible = Number(emailStatsRow?.total_eligible || 0);
    const sentCount = Number(emailStatsRow?.sent_count || 0);
    const failedCount = Number(emailStatsRow?.failed_count || 0);
    const remainingCount = Number(emailStatsRow?.remaining_count || 0);

    return NextResponse.json({
      success: true,
      year,
      adminEmail: guard.context.email,
      seasonal,
      surveyAnalytics,
      dossier,
      letters: lettersRaw.map((l) => ({
        ...l,
        isPublished: Boolean(l.isPublished),
        openedAt: l.openedAt ? new Date(l.openedAt).toISOString() : null,
        updatedAt: l.updatedAt ? new Date(l.updatedAt).toISOString() : null,
      })),
      emailStats: {
        campaignKey,
        totalEligible,
        sentCount,
        failedCount,
        remainingCount,
      },
    });
  } catch (err) {
    console.error('Admin year-end overview error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to load year-end hub data.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  const guard = await requireAdminCapability('yearend');
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Invalid settings payload.' }, { status: 400 });
    }

    const snowEnabled = Boolean(body.snowEnabled);
    const surveyEnabled = Boolean(body.surveyEnabled);
    const snowEndsAt = new Date(body.snowEndsAt);
    const surveyEndsAt = new Date(body.surveyEndsAt);

    let rewardLeaves = 20;
    if (body.surveyRewardLeaves !== undefined && body.surveyRewardLeaves !== null) {
      const rawLeavesStr = String(body.surveyRewardLeaves).trim();
      if (!/^\d+$/.test(rawLeavesStr)) {
        return NextResponse.json(
          { success: false, error: 'Survey reward leaves must be a whole number between 0 and 200.' },
          { status: 400 }
        );
      }
      rewardLeaves = Math.min(200, Math.max(0, Number(rawLeavesStr)));
    }

    if (isNaN(snowEndsAt.getTime()) || isNaN(surveyEndsAt.getTime())) {
      return NextResponse.json({ success: false, error: 'Invalid date format provided.' }, { status: 400 });
    }

    await Database.query(
      `INSERT INTO seasonal_event_settings
         (event_key, snow_enabled, snow_ends_at, survey_enabled, survey_ends_at, survey_reward_leaves, updated_by_user_id, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (event_key) DO UPDATE SET
         snow_enabled = EXCLUDED.snow_enabled,
         snow_ends_at = EXCLUDED.snow_ends_at,
         survey_enabled = EXCLUDED.survey_enabled,
         survey_ends_at = EXCLUDED.survey_ends_at,
         survey_reward_leaves = EXCLUDED.survey_reward_leaves,
         updated_by_user_id = EXCLUDED.updated_by_user_id,
         updated_at = NOW()`,
      [
        SEASONAL_EVENT_KEY,
        snowEnabled,
        snowEndsAt.toISOString(),
        surveyEnabled,
        surveyEndsAt.toISOString(),
        rewardLeaves,
        guard.dbUser.id,
      ]
    );

    const updated = await getSeasonalEventState();
    return NextResponse.json({ success: true, seasonal: updated });
  } catch (err) {
    console.error('Admin seasonal settings update error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to update seasonal controls.' },
      { status: 500 }
    );
  }
}
