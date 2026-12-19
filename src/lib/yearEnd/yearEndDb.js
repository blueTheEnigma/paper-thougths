import { Database } from '@/lib/db';
import {
  SEASONAL_EVENT_KEY,
  SURVEY_SLUG,
  DEFAULT_SEASONAL_SETTINGS,
  ALL_SURVEY_QUESTIONS,
} from './surveyConfig';

/**
 * Fetch active seasonal settings & compute live active flags.
 * Gracefully falls back to defaults if the table has not been migrated yet.
 */
export async function getSeasonalEventState(userId = null) {
  let row = null;
  try {
    row = await Database.queryOne(
      `SELECT event_key, snow_enabled, snow_ends_at, survey_enabled, survey_ends_at, survey_reward_leaves, updated_at
       FROM seasonal_event_settings
       WHERE event_key = $1`,
      [SEASONAL_EVENT_KEY]
    );
  } catch (err) {
    console.warn('seasonal_event_settings lookup fallback:', err?.message);
  }

  const settings = row
    ? {
        eventKey: row.event_key,
        snowEnabled: Boolean(row.snow_enabled),
        snowEndsAt: new Date(row.snow_ends_at).toISOString(),
        surveyEnabled: Boolean(row.survey_enabled),
        surveyEndsAt: new Date(row.survey_ends_at).toISOString(),
        surveyRewardLeaves: Number(row.survey_reward_leaves ?? 20),
        updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
      }
    : { ...DEFAULT_SEASONAL_SETTINGS, updatedAt: null };

  const nowMs = Date.now();
  const snowEndsMs = new Date(settings.snowEndsAt).getTime();
  const surveyEndsMs = new Date(settings.surveyEndsAt).getTime();

  const isSnowActive = settings.snowEnabled && Number.isFinite(snowEndsMs) && nowMs <= snowEndsMs;
  const isSurveyOpen = settings.surveyEnabled && Number.isFinite(surveyEndsMs) && nowMs <= surveyEndsMs;

  let hasCompletedSurvey = false;
  if (userId) {
    try {
      const done = await Database.queryOne(
        `SELECT id FROM year_end_survey_completions WHERE survey_slug = $1 AND user_id = $2`,
        [SURVEY_SLUG, userId]
      );
      hasCompletedSurvey = Boolean(done);
    } catch {
      hasCompletedSurvey = false;
    }
  }

  const msLeft = Math.max(0, surveyEndsMs - nowMs);
  const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));

  return {
    settings,
    isSnowActive,
    isSurveyOpen,
    hasCompletedSurvey,
    daysLeft,
  };
}

/**
 * Fetch published Wax-Sealed Founder Notes for a member's dashboard.
 */
export async function getFounderLettersForUser(userId) {
  if (!userId) return [];
  try {
    const rows = await Database.query(
      `SELECT id, year, salutation, letter_body as "letterBody", sign_off as "signOff",
              author_signature as "authorSignature", opened_at as "openedAt",
              created_at as "createdAt"
       FROM founder_letters
       WHERE recipient_user_id = $1 AND is_published = TRUE
       ORDER BY year DESC, id DESC`,
      [userId]
    );
    return rows.map((r) => ({
      id: r.id,
      year: r.year,
      salutation: r.salutation,
      letterBody: r.letterBody,
      signOff: r.signOff,
      authorSignature: r.authorSignature,
      openedAt: r.openedAt ? new Date(r.openedAt).toISOString() : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
    }));
  } catch (err) {
    console.warn('getFounderLettersForUser fallback:', err?.message);
    return [];
  }
}

/**
 * Compute quiet, accurate 2026 activity stats for a single user (for the General EOY Email).
 */
export async function getUser2026Stats(userId, year = 2026) {
  const yearStart = `${year}-01-01T00:00:00Z`;
  const nextYearStart = `${year + 1}-01-01T00:00:00Z`;

  const row = await Database.queryOne(
    `SELECT
       u.id,
       u.full_name,
       u.alias,
       u.email,
       u.lifetime_leaves,
       u.panguin_stage,
       u.writing_streak,
       c.name AS chapter_name,
       COALESCE((SELECT SUM(amount)::int FROM leaf_transactions WHERE user_id = u.id AND amount > 0 AND created_at >= $2 AND created_at < $3), 0) AS leaves_earned_year,
       (SELECT COUNT(*)::int FROM book_of_the_month_reviews WHERE user_id = u.id AND created_at >= $2 AND created_at < $3) AS botm_reviews_year,
       (SELECT COUNT(*)::int FROM submissions WHERE author_id = u.id AND batch_status <> 'draft' AND created_at >= $2 AND created_at < $3) AS submissions_year,
       (SELECT COUNT(*)::int FROM peer_reviews WHERE reviewer_id = u.id AND created_at >= $2 AND created_at < $3) AS peer_reviews_year,
       (SELECT COUNT(DISTINCT gathering_id)::int FROM gathering_attendances WHERE user_id = u.id AND status = 'verified' AND checkin_time >= $2 AND checkin_time < $3) AS gatherings_year,
       (SELECT COUNT(*)::int FROM book_pitches WHERE user_id = u.id AND created_at >= $2 AND created_at < $3) AS pitches_year,
       EXISTS(SELECT 1 FROM founder_letters WHERE recipient_user_id = u.id AND year = $4 AND is_published = TRUE) AS has_founder_note
     FROM users u
     LEFT JOIN chapters c ON c.id = u.chapter_id
     WHERE u.id = $1`,
    [userId, yearStart, nextYearStart, year]
  );

  if (!row) return null;

  return {
    userId: row.id,
    fullName: row.full_name || row.alias || 'Friend',
    email: row.email,
    chapter: row.chapter_name || 'Paper Thoughts',
    lifetimeLeaves: Number(row.lifetime_leaves || 0),
    leavesEarnedYear: Number(row.leaves_earned_year || 0),
    botmReviewsYear: Number(row.botm_reviews_year || 0),
    submissionsYear: Number(row.submissions_year || 0),
    peerReviewsYear: Number(row.peer_reviews_year || 0),
    gatheringsYear: Number(row.gatherings_year || 0),
    pitchesYear: Number(row.pitches_year || 0),
    writingStreak: Number(row.writing_streak || 0),
    hasFounderNote: Boolean(row.has_founder_note),
  };
}

/**
 * Batch-compute quiet, accurate activity stats for a list of users in a single CTE query.
 * Returns a Map<userId, stats>.
 */
export async function getUsers2026StatsBatch(userIds = [], year = 2026) {
  const ids = [...new Set((userIds || []).map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];
  const statsMap = new Map();
  if (ids.length === 0) return statsMap;

  const yearStart = `${year}-01-01T00:00:00Z`;
  const nextYearStart = `${year + 1}-01-01T00:00:00Z`;

  const rows = await Database.query(
    `WITH
       leaves_agg AS (
         SELECT user_id, SUM(amount)::int AS leaves_earned_year
         FROM leaf_transactions
         WHERE user_id = ANY($1::int[]) AND amount > 0 AND created_at >= $2 AND created_at < $3
         GROUP BY user_id
       ),
       botm_agg AS (
         SELECT user_id, COUNT(*)::int AS botm_reviews_year
         FROM book_of_the_month_reviews
         WHERE user_id = ANY($1::int[]) AND created_at >= $2 AND created_at < $3
         GROUP BY user_id
       ),
       sub_agg AS (
         SELECT author_id AS user_id, COUNT(*)::int AS submissions_year
         FROM submissions
         WHERE author_id = ANY($1::int[]) AND batch_status <> 'draft' AND created_at >= $2 AND created_at < $3
         GROUP BY author_id
       ),
       pr_agg AS (
         SELECT reviewer_id AS user_id, COUNT(*)::int AS peer_reviews_year
         FROM peer_reviews
         WHERE reviewer_id = ANY($1::int[]) AND created_at >= $2 AND created_at < $3
         GROUP BY reviewer_id
       ),
       gath_agg AS (
         SELECT user_id, COUNT(DISTINCT gathering_id)::int AS gatherings_year
         FROM gathering_attendances
         WHERE user_id = ANY($1::int[]) AND status = 'verified' AND checkin_time >= $2 AND checkin_time < $3
         GROUP BY user_id
       ),
       pitch_agg AS (
         SELECT user_id, COUNT(*)::int AS pitches_year
         FROM book_pitches
         WHERE user_id = ANY($1::int[]) AND created_at >= $2 AND created_at < $3
         GROUP BY user_id
       ),
       note_agg AS (
         SELECT DISTINCT recipient_user_id AS user_id
         FROM founder_letters
         WHERE recipient_user_id = ANY($1::int[]) AND year = $4 AND is_published = TRUE
       )
     SELECT
       u.id,
       u.full_name,
       u.alias,
       u.email,
       u.lifetime_leaves,
       u.panguin_stage,
       u.writing_streak,
       c.name AS chapter_name,
       COALESCE(la.leaves_earned_year, 0) AS leaves_earned_year,
       COALESCE(ba.botm_reviews_year, 0) AS botm_reviews_year,
       COALESCE(sa.submissions_year, 0) AS submissions_year,
       COALESCE(pa.peer_reviews_year, 0) AS peer_reviews_year,
       COALESCE(ga.gatherings_year, 0) AS gatherings_year,
       COALESCE(pi.pitches_year, 0) AS pitches_year,
       (na.user_id IS NOT NULL) AS has_founder_note
     FROM users u
     LEFT JOIN chapters c ON c.id = u.chapter_id
     LEFT JOIN leaves_agg la ON la.user_id = u.id
     LEFT JOIN botm_agg ba ON ba.user_id = u.id
     LEFT JOIN sub_agg sa ON sa.user_id = u.id
     LEFT JOIN pr_agg pa ON pa.user_id = u.id
     LEFT JOIN gath_agg ga ON ga.user_id = u.id
     LEFT JOIN pitch_agg pi ON pi.user_id = u.id
     LEFT JOIN note_agg na ON na.user_id = u.id
     WHERE u.id = ANY($1::int[])`,
    [ids, yearStart, nextYearStart, year]
  );

  for (const row of rows) {
    statsMap.set(row.id, {
      userId: row.id,
      fullName: row.full_name || row.alias || 'Friend',
      email: row.email,
      chapter: row.chapter_name || 'Paper Thoughts',
      lifetimeLeaves: Number(row.lifetime_leaves || 0),
      leavesEarnedYear: Number(row.leaves_earned_year || 0),
      botmReviewsYear: Number(row.botm_reviews_year || 0),
      submissionsYear: Number(row.submissions_year || 0),
      peerReviewsYear: Number(row.peer_reviews_year || 0),
      gatheringsYear: Number(row.gatherings_year || 0),
      pitchesYear: Number(row.pitches_year || 0),
      writingStreak: Number(row.writing_streak || 0),
      hasFounderNote: Boolean(row.has_founder_note),
    });
  }

  return statsMap;
}

/**
 * Top Members Activity Dossier for /admin Year-End tab.
 * Pre-aggregates yearly contributions once in CTEs and joins onto users.
 */
export async function getTopMembers2026Dossier(year = 2026) {
  const yearStart = `${year}-01-01T00:00:00Z`;
  const nextYearStart = `${year + 1}-01-01T00:00:00Z`;

  const rows = await Database.query(
    `WITH
       leaves_agg AS (
         SELECT user_id, SUM(amount)::int AS leaves_year
         FROM leaf_transactions
         WHERE amount > 0 AND created_at >= $1 AND created_at < $2
         GROUP BY user_id
       ),
       botm_agg AS (
         SELECT user_id, COUNT(*)::int AS botm_reviews
         FROM book_of_the_month_reviews
         WHERE created_at >= $1 AND created_at < $2
         GROUP BY user_id
       ),
       sub_agg AS (
         SELECT author_id AS user_id, COUNT(*)::int AS submissions
         FROM submissions
         WHERE batch_status <> 'draft' AND created_at >= $1 AND created_at < $2
         GROUP BY author_id
       ),
       pr_agg AS (
         SELECT reviewer_id AS user_id, COUNT(*)::int AS peer_reviews
         FROM peer_reviews
         WHERE created_at >= $1 AND created_at < $2
         GROUP BY reviewer_id
       ),
       gath_agg AS (
         SELECT user_id, COUNT(DISTINCT gathering_id)::int AS gatherings
         FROM gathering_attendances
         WHERE status = 'verified' AND checkin_time >= $1 AND checkin_time < $2
         GROUP BY user_id
       ),
       pitch_agg AS (
         SELECT user_id, COUNT(*)::int AS pitches
         FROM book_pitches
         WHERE created_at >= $1 AND created_at < $2
         GROUP BY user_id
       ),
       anthology_agg AS (
         SELECT s2.author_id AS user_id, COUNT(*)::int AS anthology_honors
         FROM monthly_anthology_entries mae
         JOIN submissions s2 ON s2.id = mae.submission_id
         WHERE mae.created_at >= $1 AND mae.created_at < $2
         GROUP BY s2.author_id
       )
     SELECT
       u.id,
       u.full_name AS "fullName",
       u.alias,
       u.email,
       u.whatsapp,
       u.lk_id AS "lkId",
       u.membership_status AS "membershipStatus",
       u.lifetime_leaves AS "lifetimeLeaves",
       u.writing_streak AS "writingStreak",
       u.created_at AS "joinedAt",
       COALESCE(c.name, 'Other') AS chapter,
       COALESCE(la.leaves_year, 0) AS "leavesYear",
       COALESCE(ba.botm_reviews, 0) AS "botmReviews",
       COALESCE(sa.submissions, 0) AS submissions,
       COALESCE(pa.peer_reviews, 0) AS "peerReviews",
       COALESCE(ga.gatherings, 0) AS gatherings,
       COALESCE(pi.pitches, 0) AS pitches,
       COALESCE(aa.anthology_honors, 0) AS "anthologyHonors",
       fl.id AS "letterId",
       fl.is_published AS "letterPublished",
       fl.opened_at AS "letterOpenedAt"
     FROM users u
     LEFT JOIN chapters c ON c.id = u.chapter_id
     LEFT JOIN founder_letters fl ON fl.recipient_user_id = u.id AND fl.year = $3
     LEFT JOIN leaves_agg la ON la.user_id = u.id
     LEFT JOIN botm_agg ba ON ba.user_id = u.id
     LEFT JOIN sub_agg sa ON sa.user_id = u.id
     LEFT JOIN pr_agg pa ON pa.user_id = u.id
     LEFT JOIN gath_agg ga ON ga.user_id = u.id
     LEFT JOIN pitch_agg pi ON pi.user_id = u.id
     LEFT JOIN anthology_agg aa ON aa.user_id = u.id
     WHERE COALESCE(u.membership_status, 'active') <> 'evicted'
     ORDER BY
       (
         COALESCE(la.leaves_year, 0)
         + COALESCE(ba.botm_reviews, 0) * 35
         + COALESCE(sa.submissions, 0) * 40
         + COALESCE(pa.peer_reviews, 0) * 20
         + COALESCE(ga.gatherings, 0) * 30
       ) DESC,
       u.lifetime_leaves DESC,
       u.id ASC`,
    [yearStart, nextYearStart, year]
  );

  return rows.map((r) => ({
    id: r.id,
    fullName: r.fullName || r.alias || 'Unnamed Member',
    alias: r.alias || null,
    email: r.email,
    whatsapp: r.whatsapp || '',
    lkId: r.lkId || '',
    chapter: r.chapter,
    membershipStatus: r.membershipStatus || 'active',
    lifetimeLeaves: Number(r.lifetimeLeaves || 0),
    leavesYear: Number(r.leavesYear || 0),
    botmReviews: Number(r.botmReviews || 0),
    submissions: Number(r.submissions || 0),
    peerReviews: Number(r.peerReviews || 0),
    gatherings: Number(r.gatherings || 0),
    pitches: Number(r.pitches || 0),
    anthologyHonors: Number(r.anthologyHonors || 0),
    writingStreak: Number(r.writingStreak || 0),
    joinedAt: r.joinedAt ? new Date(r.joinedAt).toISOString() : null,
    letterId: r.letterId || null,
    letterPublished: Boolean(r.letterPublished),
    letterOpenedAt: r.letterOpenedAt ? new Date(r.letterOpenedAt).toISOString() : null,
  }));
}

/**
 * Aggregate survey responses for the /admin insights view + CSV export.
 */
export async function getSurveyAnalytics(slug = SURVEY_SLUG) {
  const rows = await Database.query(
    `SELECT r.id, r.user_id AS "userId", r.is_anonymous AS "isAnonymous",
            r.respondent_label AS "respondentLabel", r.location, r.activity_level AS "activityLevel",
            r.answers, r.created_at AS "createdAt",
            u.full_name AS "memberName", u.email AS "memberEmail"
     FROM year_end_survey_responses r
     LEFT JOIN users u ON u.id = r.user_id AND r.is_anonymous = FALSE
     WHERE r.survey_slug = $1
     ORDER BY r.created_at DESC`,
    [slug]
  );

  const totalResponses = rows.length;
  const isRowAnonymous = (r) => Boolean(r.isAnonymous) || (!r.userId && !r.respondentLabel);
  const anonymousCount = rows.filter(isRowAnonymous).length;
  const identifiedCount = totalResponses - anonymousCount;

  const tallies = {};
  const otherTexts = {};
  const openFeedback = {
    keep_doing: [],
    fix_for_2027: [],
  };

  for (const q of ALL_SURVEY_QUESTIONS) {
    if (q.type === 'single' || q.type === 'multi') {
      tallies[q.id] = {};
      for (const opt of q.options || []) {
        tallies[q.id][opt] = 0;
      }
      if (q.hasOther) {
        tallies[q.id]['Other'] = 0;
        otherTexts[q.id] = [];
      }
    }
  }

  for (const row of rows) {
    const ans = row.answers || {};
    const label = isRowAnonymous(row)
      ? 'Anonymous'
      : row.respondentLabel || row.memberName || 'Anonymous';

    // Q2 location & Q3 activity_level live on top-level columns as well
    if (row.location) {
      tallies.location[row.location] = (tallies.location[row.location] || 0) + 1;
    }
    if (row.activityLevel) {
      tallies.activity_level[row.activityLevel] = (tallies.activity_level[row.activityLevel] || 0) + 1;
    }

    for (const q of ALL_SURVEY_QUESTIONS) {
      if (q.id === 'location' || q.id === 'activity_level' || q.id === 'respondent_label') continue;

      if (q.type === 'single') {
        const val = ans[q.id];
        if (val) {
          tallies[q.id][val] = (tallies[q.id][val] || 0) + 1;
        }
        const otherVal = ans[`${q.id}_other`];
        if (otherVal && typeof otherVal === 'string' && otherVal.trim()) {
          otherTexts[q.id]?.push({ text: otherVal.trim(), label, createdAt: row.createdAt });
        }
      } else if (q.type === 'multi') {
        const arr = Array.isArray(ans[q.id]) ? ans[q.id] : [];
        for (const item of arr) {
          tallies[q.id][item] = (tallies[q.id][item] || 0) + 1;
        }
        const otherVal = ans[`${q.id}_other`];
        if (otherVal && typeof otherVal === 'string' && otherVal.trim()) {
          otherTexts[q.id]?.push({ text: otherVal.trim(), label, createdAt: row.createdAt });
        }
      } else if (q.type === 'textarea') {
        const textVal = ans[q.id];
        if (textVal && typeof textVal === 'string' && textVal.trim()) {
          openFeedback[q.id]?.push({
            id: row.id,
            text: textVal.trim(),
            label,
            location: row.location,
            createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
          });
        }
      }
    }
  }

  return {
    totalResponses,
    anonymousCount,
    identifiedCount,
    tallies,
    otherTexts,
    openFeedback,
    responses: rows.map((r) => {
      const anon = isRowAnonymous(r);
      return {
        id: r.id,
        isAnonymous: anon,
        respondentLabel: anon ? 'Anonymous' : r.respondentLabel || r.memberName || 'Anonymous',
        location: r.location,
        activityLevel: r.activityLevel,
        answers: r.answers || {},
        createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : null,
      };
    }),
  };
}
