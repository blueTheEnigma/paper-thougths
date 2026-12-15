import { getBooks } from '@/lib/data';
import { Database } from '@/lib/db';
import { syncOrCreateUser, isCrewMember } from '@/lib/permissions';
import { getLastSaturdayStart, buildBookRecommendations } from './recommendations';

export { getLastSaturdayStart, buildBookRecommendations };

/**
 * Parallelized server-side loader for /dashboard.
 * Collapses 11 sequential DB roundtrips into 2 parallel hops.
 */
export async function loadDashboardData(sessionUser) {
  if (!sessionUser) {
    return {
      profile: null,
      orders: [],
      submissions: [],
      tbrItems: [],
      recommendations: [],
      activeLeaderboard: null,
    };
  }

  try {
    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return {
        profile: null,
        orders: [],
        submissions: [],
        tbrItems: [],
        recommendations: [],
        activeLeaderboard: null,
      };
    }

    const lastSaturday = getLastSaturdayStart();

    const [
      profileRow,
      ordersRaw,
      metricsRow,
      permissionsRows,
      crewFlag,
      submissionsRaw,
      tbrRaw,
      activeLeaderboardRaw,
      allBooks,
    ] = await Promise.all([
      Database.queryOne(
        `SELECT u.*, c.name as chapter_name
         FROM users u
         LEFT JOIN chapters c ON c.id = u.chapter_id
         WHERE u.id = $1`,
        [dbUser.id]
      ),

      Database.query(
        `SELECT order_id as "orderId", created_at as date, items, total, status
         FROM orders
         WHERE user_id = $1
         ORDER BY created_at DESC`,
        [dbUser.id]
      ),

      Database.queryOne(
        `SELECT
           (SELECT COUNT(*)::int FROM users WHERE referred_by_id = $1) AS referrals,
           (SELECT COUNT(*)::int FROM gatherings WHERE moderator_user_id = $1) AS anchored_events,
           (SELECT COUNT(*)::int FROM peer_reviews WHERE reviewer_id = $1 AND created_at >= $2) AS weekly_reviews,
           (SELECT COUNT(DISTINCT gathering_id)::int FROM gathering_attendances WHERE user_id = $1) AS attended_events`,
        [dbUser.id, lastSaturday]
      ),

      Database.query(
        `SELECT p.permission_key
         FROM user_permissions up
         JOIN permissions p ON p.id = up.permission_id
         WHERE up.user_id = $1`,
        [dbUser.id]
      ),

      isCrewMember(dbUser.id),

      Database.query(
        `SELECT s.id, s.title, s.genre, s.logline, s.body_text as "bodyText",
                s.pen_name as "penName", s.batch_status as "batchStatus",
                s.is_revised as "isRevised", s.created_at as "createdAt",
                (SELECT COUNT(*) FROM submission_ai_reports r WHERE r.submission_id = s.id) > 0 as "hasReport",
                (SELECT COUNT(*) FROM peer_reviews r WHERE r.submission_id = s.id) as "reviewCount"
         FROM submissions s
         WHERE s.author_id = $1
         ORDER BY s.created_at DESC`,
        [dbUser.id]
      ),

      Database.query(
        `SELECT
           bpp.id as "pledgeId",
           bpp.reading_status as "readingStatus",
           bpp.created_at as "pledgedAt",
           p.id as "pitchId",
           p.book_title as "bookTitle",
           p.book_author as "bookAuthor",
           p.hook_line as "hookLine",
           p.aftertaste,
           p.killer_quote as "killerQuote",
           p.cover_url as "coverUrl",
           p.vibe_tags as "vibeTags",
           u.full_name as "pitcherName"
         FROM book_pitch_pledges bpp
         JOIN book_pitches p ON p.id = bpp.pitch_id
         JOIN users u ON u.id = p.user_id
         WHERE bpp.user_id = $1
         ORDER BY bpp.created_at DESC`,
        [dbUser.id]
      ),

      Database.queryOne(`
        SELECT
          l.id,
          l.month_year as "monthYear",
          l.general_bookie_user_id as "generalBookieUserId",
          l.general_bookie_text as "generalBookieText",
          l.abuja_bookie_user_id as "abujaBookieUserId",
          l.abuja_bookie_text as "abujaBookieText",
          l.review_of_the_month_user_id as "reviewOfTheMonthUserId",
          l.review_of_the_month_text as "reviewOfTheMonthText",
          l.author_of_the_month_user_id as "authorOfTheMonthUserId",
          l.author_of_the_month_text as "authorOfTheMonthText",
          l.most_improved_author_user_id as "mostImprovedAuthorUserId",
          l.most_improved_author_text as "mostImprovedAuthorText",
          l.created_at as "createdAt",
          ug.full_name as "generalBookieName",
          ua.full_name as "abujaBookieName",
          ur.full_name as "reviewWinnerName",
          uw.full_name as "authorWinnerName",
          ui.full_name as "improvedWinnerName"
        FROM monthly_leaderboard l
        LEFT JOIN users ug ON ug.id = l.general_bookie_user_id
        LEFT JOIN users ua ON ua.id = l.abuja_bookie_user_id
        LEFT JOIN users ur ON ur.id = l.review_of_the_month_user_id
        LEFT JOIN users uw ON uw.id = l.author_of_the_month_user_id
        LEFT JOIN users ui ON ui.id = l.most_improved_author_user_id
        WHERE l.published = TRUE
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT 1
      `).catch((err) => {
        console.error('Failed to fetch active leaderboard:', err);
        return null;
      }),

      getBooks().catch(() => []),
    ]);

    if (!profileRow) {
      return {
        profile: null,
        orders: [],
        submissions: [],
        tbrItems: [],
        recommendations: [],
        activeLeaderboard: null,
      };
    }

    const orders = ordersRaw.map((o) => ({
      orderId: o.orderId,
      date: o.date ? new Date(o.date).toISOString() : new Date().toISOString(),
      items: o.items,
      total: parseFloat(o.total || 0).toLocaleString(),
      status: o.status,
    }));

    const profile = {
      id: profileRow.id,
      lkid: profileRow.lk_id || 'Guest',
      name: profileRow.full_name || 'Anonymous',
      alias: profileRow.alias || null,
      email: profileRow.email,
      avatarUrl: profileRow.avatar_url || null,
      instagram: profileRow.instagram || '',
      whatsapp: profileRow.whatsapp || '',
      birthday: profileRow.birthday ? new Date(profileRow.birthday).toISOString().split('T')[0] : null,
      chapter: profileRow.chapter_name || 'Other',
      tier: parseFloat(profileRow.milestone_tokens || 0.0) >= 10.0 ? 'Keeper' : 'Reader',
      milestoneTokens: parseFloat(profileRow.milestone_tokens || 0.0),
      spendableLeaves: parseInt(profileRow.spendable_leaves || 0, 10),
      lifetimeLeaves: parseInt(profileRow.lifetime_leaves || 0, 10),
      panguinStage:
        profileRow.panguin_stage !== null && profileRow.panguin_stage !== undefined
          ? parseInt(profileRow.panguin_stage, 10)
          : 0,
      bookVouchersGifted: parseInt(profileRow.book_vouchers_gifted || 0, 10),
      streak: parseInt(profileRow.writing_streak || 0, 10),
      lastSubmissionDate: profileRow.last_submission_date
        ? new Date(profileRow.last_submission_date).toISOString().split('T')[0]
        : null,
      events: parseInt(metricsRow?.attended_events || 0, 10),
      referrals: parseInt(metricsRow?.referrals || 0, 10),
      anchoredEvents: parseInt(metricsRow?.anchored_events || 0, 10),
      permissions: permissionsRows.map((p) => p.permission_key),
      weeklyReviews: parseInt(metricsRow?.weekly_reviews || 0, 10),
      preferredGenres: profileRow.preferred_genres || [],
      onboarded: Boolean(profileRow.onboarded),
      archetype: profileRow.reader_archetype || null,
      foundingBadge: profileRow.founding_badge || null,
      membershipStatus: profileRow.membership_status || 'active',
      probationStrikes: parseInt(profileRow.probation_strikes_this_year || 0, 10),
      consecutiveBotmMisses: parseInt(profileRow.consecutive_botm_misses || 0, 10),
      silverBullets: parseInt(profileRow.silver_bullets || 0, 10),
      sabbaticalUntil: profileRow.sabbatical_until
        ? new Date(profileRow.sabbatical_until).toISOString().split('T')[0]
        : null,
      sabbaticalType: profileRow.sabbatical_type || null,
      evictedAt: profileRow.evicted_at ? new Date(profileRow.evicted_at).toISOString() : null,
      isPatron: Boolean(profileRow.is_patron),
      isCrewMember: Boolean(crewFlag),
    };

    const submissions = submissionsRaw.map((s) => ({
      id: s.id,
      title: s.title,
      genre: s.genre,
      logline: s.logline,
      bodyText: s.bodyText,
      penName: s.penName || null,
      batchStatus: s.batchStatus,
      isRevised: Boolean(s.isRevised),
      createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
      hasReport: s.hasReport,
      reviewCount: parseInt(s.reviewCount || 0, 10),
    }));

    const tbrItems = (Array.isArray(tbrRaw) ? tbrRaw : []).map((item) => ({
      ...item,
      pledgedAt: item.pledgedAt ? new Date(item.pledgedAt).toISOString() : null,
      vibeTags: Array.isArray(item.vibeTags) ? item.vibeTags : item.vibeTags ? [item.vibeTags] : [],
    }));

    const activeLeaderboard = activeLeaderboardRaw
      ? {
          ...activeLeaderboardRaw,
          createdAt: activeLeaderboardRaw.createdAt
            ? new Date(activeLeaderboardRaw.createdAt).toISOString()
            : null,
        }
      : null;

    const recommendations = buildBookRecommendations(allBooks, orders, profile.preferredGenres);

    return {
      profile,
      orders,
      submissions,
      tbrItems,
      recommendations,
      activeLeaderboard,
    };
  } catch (err) {
    console.error('Dashboard database fetch failed:', err);
    return {
      profile: null,
      orders: [],
      submissions: [],
      tbrItems: [],
      recommendations: [],
      activeLeaderboard: null,
    };
  }
}
