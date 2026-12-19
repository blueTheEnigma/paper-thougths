import { Database } from '@/lib/db';
import { getCrucibleData } from '@/lib/crucible';
import { canAccessAdminCapability } from '@/lib/auth/rbac';

function computeUpcomingBirthdays(rows) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return rows
    .map((member) => {
      let bMonth = 0;
      let bDay = 1;
      let birthdayStr = null;

      if (member.birthday) {
        if (typeof member.birthday === 'string') {
          birthdayStr = member.birthday.split('T')[0];
        } else if (member.birthday instanceof Date) {
          birthdayStr = member.birthday.toISOString().split('T')[0];
        } else {
          birthdayStr = String(member.birthday).split('T')[0];
        }
        const parts = birthdayStr.split('-').map(Number);
        if (parts.length === 3 && !isNaN(parts[1]) && !isNaN(parts[2])) {
          bMonth = parts[1] - 1;
          bDay = parts[2];
        }
      }

      const nextBday = new Date(today.getFullYear(), bMonth, bDay);
      if (nextBday < today) {
        nextBday.setFullYear(today.getFullYear() + 1);
      }
      const daysUntil = Math.ceil((nextBday - today) / (1000 * 60 * 60 * 24));
      return {
        ...member,
        birthday: birthdayStr,
        daysUntil,
      };
    })
    .filter((member) => member.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

/**
 * Capability-scoped parallel data loader for /admin.
 * Executes all permitted queries concurrently via Promise.all and returns empty
 * arrays/null for domains the viewer does not have permission to access.
 */
export async function loadAdminDashboard(accessContext) {
  const needsMembers =
    canAccessAdminCapability('members', accessContext) ||
    canAccessAdminCapability('crucible', accessContext) ||
    canAccessAdminCapability('gatherings', accessContext) ||
    canAccessAdminCapability('editorial', accessContext) ||
    canAccessAdminCapability('buddies', accessContext) ||
    canAccessAdminCapability('yearend', accessContext);

  const canEditorial = canAccessAdminCapability('editorial', accessContext);
  const canOrders = canAccessAdminCapability('orders', accessContext);
  const canPools = canAccessAdminCapability('pools', accessContext);
  const canBirthdays = canAccessAdminCapability('birthdays', accessContext);
  const canCrucible = canAccessAdminCapability('crucible', accessContext);
  const canGatherings = canAccessAdminCapability('gatherings', accessContext);

  const [
    membersRaw,
    submissions,
    orders,
    chapterPools,
    promptsRaw,
    currentBotm,
    birthdayUsers,
    crucibleData,
    gatheringsRaw,
  ] = await Promise.all([
    needsMembers
      ? Database.query(`
          SELECT u.id, u.full_name as name, u.email, u.lk_id as lkid, u.avatar_url as "avatarUrl",
                 u.onboarded,
                 (u.chapter_id IS NOT NULL OR u.whatsapp IS NOT NULL) as "hasLegacyProfile",
                 u.milestone_tokens as "milestoneTokens", u.spendable_leaves as "spendableLeaves",
                 u.lifetime_leaves as "lifetimeLeaves", u.book_vouchers_gifted as "vouchersGifted",
                 u.writing_streak as streak, c.name as chapter,
                 COALESCE(
                   (SELECT json_agg(p.permission_key)
                    FROM user_permissions up
                    JOIN permissions p ON p.id = up.permission_id
                    WHERE up.user_id = u.id),
                   '[]'::json
                 ) as permissions
          FROM users u
          LEFT JOIN chapters c ON c.id = u.chapter_id
          ORDER BY u.lifetime_leaves DESC, u.created_at ASC
        `)
      : Promise.resolve([]),

    canEditorial
      ? Database.query(`
          SELECT s.id, s.title, s.genre, s.logline, s.body_text as "bodyText", s.batch_status as status,
                 u.full_name as author, u.instagram as "authorInstagram", u.email as "authorEmail",
                 c.name as chapter, s.has_laurel as laurel, s.created_at as date
          FROM submissions s
          JOIN users u ON u.id = s.author_id
          LEFT JOIN chapters c ON c.id = u.chapter_id
          ORDER BY s.created_at DESC
          LIMIT 250
        `)
      : Promise.resolve([]),

    canOrders
      ? Database.query(`
          SELECT o.order_id as "orderId", o.created_at as date, o.items, o.total,
                 o.status, o.guest_name as "guestName", u.full_name as "customerName",
                 u.lk_id as lkid, o.subtotal, o.discount, o.sales_rep as "salesRep"
          FROM orders o
          LEFT JOIN users u ON u.id = o.user_id
          ORDER BY o.created_at DESC
          LIMIT 50
        `)
      : Promise.resolve([]),

    canPools
      ? Database.query(`
          SELECT cp.id, cp.current_leaves_balance as balance, cp.target_leaves_limit as limit,
                 c.name as "chapterName"
          FROM chapter_pools cp
          JOIN chapters c ON c.id = cp.chapter_id
          ORDER BY c.name ASC
        `)
      : Promise.resolve([]),

    canEditorial
      ? Database.query(`
          SELECT id, prompt_text as "promptText", prompt_type as "promptType",
                 active_date as "activeDate", created_at as "date"
          FROM prompts
          ORDER BY active_date DESC, created_at DESC
          LIMIT 150
        `)
      : Promise.resolve([]),

    canEditorial
      ? Database.query(`
          SELECT id, title, author, image_url as "imageUrl", teaser, price,
                 purchase_link as "purchaseLink", chapter_id as "chapterId"
          FROM book_of_the_month
          WHERE active = TRUE
          ORDER BY created_at DESC
        `)
      : Promise.resolve([]),

    canBirthdays
      ? Database.query(`
          SELECT u.id, u.full_name as name, u.email, u.whatsapp, u.birthday, c.name as chapter
          FROM users u
          LEFT JOIN chapters c ON c.id = u.chapter_id
          WHERE u.birthday IS NOT NULL
        `)
      : Promise.resolve([]),

    canCrucible ? getCrucibleData() : Promise.resolve(null),

    canGatherings
      ? Database.query(`
          SELECT
            g.id,
            g.title,
            g.gathering_type as "gatheringType",
            g.chapter_id as "chapterId",
            c.name as "chapterName",
            TO_CHAR(g.event_date, 'YYYY-MM-DD') as "eventDate",
            g.start_time as "startTime",
            g.meet_url as "meetUrl",
            g.venue_name as "venueName",
            g.description,
            g.status,
            g.magic_token as "magicToken",
            g.gate_code as "gateCode",
            g.cover_url as "coverUrl",
            g.moderator_user_id as "moderatorUserId",
            g.moderator_name as "moderatorName",
            g.moderator_avatar_url as "moderatorAvatarUrl",
            g.moderator_lkid as "moderatorLkid",
            g.moderator_bio as "moderatorBio",
            g.moderator_leaves_bounty as "moderatorLeavesBounty",
            g.moderator_bounty_awarded as "moderatorBountyAwarded",
            g.first_herald_user_id as "firstHeraldUserId",
            fh.full_name as "firstHeraldName",
            fh.lk_id as "firstHeraldLkId",
            COUNT(DISTINCT r.id)::int as "rsvpCount",
            COUNT(DISTINCT a.id)::int as "attendanceCount"
          FROM gatherings g
          LEFT JOIN chapters c ON c.id = g.chapter_id
          LEFT JOIN users fh ON fh.id = g.first_herald_user_id
          LEFT JOIN gathering_rsvps r ON r.gathering_id = g.id
          LEFT JOIN gathering_attendances a ON a.gathering_id = g.id
          GROUP BY g.id, c.name, fh.full_name, fh.lk_id
          ORDER BY g.event_date DESC, g.start_time DESC
          LIMIT 100
        `)
      : Promise.resolve([]),
  ]);

  const members = membersRaw.map((m) => ({
    ...m,
    onboarded: Boolean(m.onboarded),
    hasLegacyProfile: Boolean(m.hasLegacyProfile),
    milestoneTokens: parseFloat(m.milestoneTokens || 0),
    spendableLeaves: parseInt(m.spendableLeaves || 0, 10),
    lifetimeLeaves: parseInt(m.lifetimeLeaves || 0, 10),
    vouchersGifted: parseInt(m.vouchersGifted || 0, 10),
    streak: parseInt(m.streak || 0, 10),
  }));

  const prompts = promptsRaw.map((p) => ({
    ...p,
    activeDate: p.activeDate
      ? p.activeDate instanceof Date
        ? p.activeDate.toISOString().split('T')[0]
        : String(p.activeDate)
      : null,
    date: p.date ? (p.date instanceof Date ? p.date.toISOString() : String(p.date)) : null,
  }));

  const upcomingBirthdays = canBirthdays ? computeUpcomingBirthdays(birthdayUsers) : [];

  return {
    members,
    submissions,
    orders,
    chapterPools,
    prompts,
    currentBotm,
    upcomingBirthdays,
    crucibleData,
    gatheringsRaw,
  };
}
