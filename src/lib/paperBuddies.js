import { Database } from './db.js';
import { sendPushNotification } from './pushNotifications.js';
import { sendEmail } from './email.js';
import { buildWhatsAppChatUrl } from './whatsapp.js';
import {
  PAPER_BUDDY_COMPLETION_BONUS_LEAVES,
  computePaperBuddyMatches,
  formatMonthLabel,
  getClubCycleMonthKey,
  getNextClubCycleMonthKey,
  getPreviousMonthKey,
} from './paperBuddiesCore.js';

let schemaEnsured = false;

/**
 * Idempotently ensure Paper Buddies tables exist.
 * Checks catalog first to avoid taking DDL locks on hot cold-starts.
 */
export async function ensurePaperBuddiesSchema() {
  if (schemaEnsured) return;
  const check = await Database.queryOne(`
    SELECT
      to_regclass('public.paper_buddy_signups') AS signups_tbl,
      to_regclass('public.paper_buddy_groups') AS groups_tbl,
      to_regclass('public.paper_buddy_group_members') AS members_tbl
  `);
  if (check?.signups_tbl && check?.groups_tbl && check?.members_tbl) {
    schemaEnsured = true;
    return;
  }
  await Database.query(`
    CREATE TABLE IF NOT EXISTS paper_buddy_signups (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_month VARCHAR(7) NOT NULL,
      qualifying_botm_id INT REFERENCES book_of_the_month(id) ON DELETE SET NULL,
      preferred_buddy_id INT REFERENCES users(id) ON DELETE SET NULL,
      status VARCHAR(30) DEFAULT 'pending',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      UNIQUE (user_id, target_month)
    );

    CREATE TABLE IF NOT EXISTS paper_buddy_groups (
      id SERIAL PRIMARY KEY,
      cycle_month VARCHAR(7) NOT NULL,
      match_type VARCHAR(30) NOT NULL,
      chapter_matched BOOLEAN DEFAULT FALSE,
      target_botm_id INT REFERENCES book_of_the_month(id) ON DELETE SET NULL,
      completion_bonus_awarded BOOLEAN DEFAULT FALSE,
      bonus_awarded_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS paper_buddy_group_members (
      id SERIAL PRIMARY KEY,
      group_id INT NOT NULL REFERENCES paper_buddy_groups(id) ON DELETE CASCADE,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cycle_month VARCHAR(7) NOT NULL,
      finished_target_botm BOOLEAN DEFAULT FALSE,
      finished_at TIMESTAMP WITH TIME ZONE,
      UNIQUE (group_id, user_id),
      UNIQUE (user_id, cycle_month)
    );
  `);
  schemaEnsured = true;
}

export function isUserAccountActiveForBuddies(userRow) {
  if (!userRow) return false;
  if (userRow.membership_status === 'evicted') return false;
  if (userRow.sabbatical_until && new Date(userRow.sabbatical_until) > new Date()) return false;
  return (userRow.membership_status || 'active') === 'active';
}

/**
 * Fetch user IDs the member was paired with in the immediately preceding month.
 */
export async function getPreviousCycleBuddyIds(userId, targetMonth) {
  await ensurePaperBuddiesSchema();
  const prevMonth = getPreviousMonthKey(targetMonth);
  const rows = await Database.query(
    `
    SELECT DISTINCT m2.user_id
    FROM paper_buddy_group_members m1
    JOIN paper_buddy_group_members m2
      ON m1.group_id = m2.group_id AND m2.user_id <> m1.user_id
    WHERE m1.user_id = $1 AND m1.cycle_month = $2
    `,
    [userId, prevMonth]
  );
  return rows.map((r) => Number(r.user_id));
}

/**
 * Build full Paper Buddy state for a member's Dashboard & Discussion opt-in UI.
 */
export async function getUserPaperBuddyState(userId, now = new Date()) {
  await ensurePaperBuddiesSchema();

  const currentMonth = getClubCycleMonthKey(now);
  const nextMonth = getNextClubCycleMonthKey(now);

  // 1. User status
  const userRow = await Database.queryOne(
    `SELECT id, full_name, alias, whatsapp, membership_status, sabbatical_until, chapter_id
     FROM users WHERE id = $1`,
    [userId]
  );

  // 2. Current month match (if matched for currentMonth)
  const myGroupRow = await Database.queryOne(
    `
    SELECT g.id, g.cycle_month, g.match_type, g.chapter_matched,
           g.target_botm_id, g.completion_bonus_awarded, g.bonus_awarded_at,
           g.created_at,
           b.title AS target_botm_title
    FROM paper_buddy_group_members gm
    JOIN paper_buddy_groups g ON g.id = gm.group_id
    LEFT JOIN book_of_the_month b ON b.id = g.target_botm_id
    WHERE gm.user_id = $1 AND gm.cycle_month = $2
    LIMIT 1
    `,
    [userId, currentMonth]
  );

  let currentMatch = null;
  if (myGroupRow) {
    const membersRows = await Database.query(
      `
      SELECT u.id, u.full_name, u.alias, u.avatar_url, u.whatsapp,
             u.reader_archetype, u.lifetime_leaves, u.founding_badge,
             c.name AS chapter_name,
             gm.finished_target_botm, gm.finished_at
      FROM paper_buddy_group_members gm
      JOIN users u ON u.id = gm.user_id
      LEFT JOIN chapters c ON c.id = u.chapter_id
      WHERE gm.group_id = $1
      ORDER BY (gm.user_id = $2) DESC, u.full_name ASC
      `,
      [myGroupRow.id, userId]
    );

    const partners = membersRows
      .filter((m) => Number(m.id) !== Number(userId))
      .map((m) => {
        const firstName = (m.full_name || 'Friend').split(' ')[0];
        const introMsg = `Hey ${firstName}! I'm your Paper Buddy for ${formatMonthLabel(currentMonth)} on Paper Thoughts 📚✨ Excited to read and review this month's Book of the Month together!`;
        return {
          id: Number(m.id),
          fullName: m.full_name || 'Reader',
          alias: m.alias || null,
          avatarUrl: m.avatar_url || null,
          chapterName: m.chapter_name || 'Other',
          archetype: m.reader_archetype || null,
          lifetimeLeaves: parseInt(m.lifetime_leaves || 0, 10),
          foundingBadge: m.founding_badge || null,
          hasWhatsapp: Boolean(m.whatsapp && m.whatsapp.replace(/\D/g, '').length >= 7),
          whatsappUrl: buildWhatsAppChatUrl(m.whatsapp, introMsg),
          finishedTargetBotm: Boolean(m.finished_target_botm),
          finishedAt: m.finished_at || null,
        };
      });

    const selfMember = membersRows.find((m) => Number(m.id) === Number(userId));
    const finishedCount = membersRows.filter((m) => m.finished_target_botm).length;

    currentMatch = {
      groupId: myGroupRow.id,
      cycleMonth: myGroupRow.cycle_month,
      cycleLabel: formatMonthLabel(myGroupRow.cycle_month),
      matchType: myGroupRow.match_type,
      chapterMatched: Boolean(myGroupRow.chapter_matched),
      targetBotmTitle: myGroupRow.target_botm_title || null,
      completionBonusAwarded: Boolean(myGroupRow.completion_bonus_awarded),
      bonusLeavesAmount: PAPER_BUDDY_COMPLETION_BONUS_LEAVES,
      selfFinished: Boolean(selfMember?.finished_target_botm),
      selfHasWhatsapp: Boolean(userRow?.whatsapp && userRow.whatsapp.replace(/\D/g, '').length >= 7),
      finishedCount,
      totalMembers: membersRows.length,
      partners,
    };
  }

  // 3. Active BOTM & Eligibility for nextMonth
  const activeBotm = await Database.queryOne(
    `SELECT id, title, author FROM book_of_the_month WHERE active = TRUE ORDER BY id DESC LIMIT 1`
  );

  let hasFinishedActiveBotm = false;
  let qualifyingBotm = null;
  let alreadyUsedActiveBotm = false;

  if (activeBotm) {
    const finishedReview = await Database.queryOne(
      `SELECT id FROM book_of_the_month_reviews
       WHERE book_of_the_month_id = $1 AND user_id = $2 AND is_finished = TRUE
       LIMIT 1`,
      [activeBotm.id, userId]
    );
    hasFinishedActiveBotm = Boolean(finishedReview);

    const priorSignupSameBook = await Database.queryOne(
      `SELECT id FROM paper_buddy_signups
       WHERE user_id = $1 AND qualifying_botm_id = $2 AND target_month < $3 AND status = 'matched'
       LIMIT 1`,
      [userId, activeBotm.id, nextMonth]
    );
    alreadyUsedActiveBotm = Boolean(priorSignupSameBook);

    if (hasFinishedActiveBotm && !alreadyUsedActiveBotm) {
      qualifyingBotm = { id: activeBotm.id, title: activeBotm.title, author: activeBotm.author };
    }
  }

  // 4. Existing signup for nextMonth (or check if nextMonth was already matched early)
  const existingSignup = await Database.queryOne(
    `
    SELECT s.id, s.target_month, s.qualifying_botm_id, s.preferred_buddy_id, s.status,
           u.full_name AS preferred_buddy_name, u.alias AS preferred_buddy_alias
    FROM paper_buddy_signups s
    LEFT JOIN users u ON u.id = s.preferred_buddy_id
    WHERE s.user_id = $1 AND s.target_month = $2
    LIMIT 1
    `,
    [userId, nextMonth]
  );

  const accountActive = isUserAccountActiveForBuddies(userRow);
  const eligibleForNextMonth = accountActive && hasFinishedActiveBotm && !alreadyUsedActiveBotm;

  let eligibilityReason = null;
  if (!accountActive) {
    eligibilityReason = 'Only active members (not on sabbatical or exiled) can join Paper Buddies.';
  } else if (!activeBotm) {
    eligibilityReason = 'No active Book of the Month right now.';
  } else if (alreadyUsedActiveBotm) {
    eligibilityReason = `You already used "${activeBotm.title}" for your current Paper Buddy cycle. Next cycle opens with the upcoming Book of the Month!`;
  } else if (!hasFinishedActiveBotm) {
    eligibilityReason = `Finish reading "${activeBotm.title}" and submit a review with "I have finished reading this book" checked to unlock Paper Buddies.`;
  }

  // 5. Previous buddy IDs for cooldown display in picker
  // Cooldown is against the buddy paired for `currentMonth` (which immediately precedes `nextMonth`)
  const previousBuddyIds = await getPreviousCycleBuddyIds(userId, nextMonth);

  // 6. Candidate list for buddy picker (active members, excluding self)
  let candidates = [];
  if (eligibleForNextMonth || existingSignup) {
    const candidateRows = await Database.query(
      `
      SELECT u.id, u.full_name, u.alias, c.name AS chapter_name
      FROM users u
      LEFT JOIN chapters c ON c.id = u.chapter_id
      WHERE u.id <> $1
        AND COALESCE(u.membership_status, 'active') = 'active'
        AND (u.sabbatical_until IS NULL OR u.sabbatical_until < NOW())
      ORDER BY (u.chapter_id IS NOT DISTINCT FROM $2) DESC, u.full_name ASC
      `,
      [userId, userRow?.chapter_id || null]
    );
    const prevSet = new Set(previousBuddyIds);
    candidates = candidateRows.map((c) => ({
      id: Number(c.id),
      fullName: c.full_name || 'Member',
      alias: c.alias || null,
      chapterName: c.chapter_name || 'Other',
      isLastMonthBuddy: prevSet.has(Number(c.id)),
    }));
  }

  return {
    currentMonth,
    currentMonthLabel: formatMonthLabel(currentMonth),
    nextMonth,
    nextMonthLabel: formatMonthLabel(nextMonth),
    currentMatch,
    signup: existingSignup
      ? {
          id: existingSignup.id,
          targetMonth: existingSignup.target_month,
          status: existingSignup.status,
          preferredBuddyId: existingSignup.preferred_buddy_id
            ? Number(existingSignup.preferred_buddy_id)
            : null,
          preferredBuddyName: existingSignup.preferred_buddy_name || null,
          preferredBuddyAlias: existingSignup.preferred_buddy_alias || null,
        }
      : null,
    eligibility: {
      eligible: eligibleForNextMonth,
      reason: eligibilityReason,
      hasFinishedActiveBotm,
      qualifyingBotm,
      activeBotm: activeBotm ? { id: activeBotm.id, title: activeBotm.title } : null,
      previousBuddyIds,
    },
    candidates,
  };
}

/**
 * Run monthly Paper Buddy matching for a given `cycleMonth` ('YYYY-MM').
 * Idempotent: refuses to re-create groups if `cycleMonth` already has groups.
 */
export async function runPaperBuddyMatching(cycleMonth = getClubCycleMonthKey()) {
  await ensurePaperBuddiesSchema();
  const prevMonth = getPreviousMonthKey(cycleMonth);

  const txResult = await Database.transaction(async (client) => {
    const existing = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM paper_buddy_groups WHERE cycle_month = $1',
      [cycleMonth]
    );
    if (existing.rows[0].cnt > 0) {
      return {
        alreadyMatched: true,
        cycleMonth,
        groupsCreated: 0,
        matchedCount: 0,
        unpairedCount: 0,
        notifications: [],
      };
    }

    const signupsRes = await client.query(
      `
      SELECT s.id AS signup_id, s.user_id, s.preferred_buddy_id,
             u.chapter_id, u.full_name, u.alias, u.email, u.whatsapp
      FROM paper_buddy_signups s
      JOIN users u ON u.id = s.user_id
      WHERE s.target_month = $1
        AND s.status = 'pending'
        AND COALESCE(u.membership_status, 'active') = 'active'
        AND (u.sabbatical_until IS NULL OR u.sabbatical_until < NOW())
      ORDER BY s.created_at ASC
      `,
      [cycleMonth]
    );

    const signups = signupsRes.rows.map((r) => ({
      signupId: r.signup_id,
      userId: Number(r.user_id),
      preferredBuddyId: r.preferred_buddy_id ? Number(r.preferred_buddy_id) : null,
      chapterId: r.chapter_id ? Number(r.chapter_id) : null,
      fullName: r.full_name || 'Reader',
      alias: r.alias || null,
      email: r.email || null,
    }));

    if (signups.length === 0) {
      return {
        alreadyMatched: false,
        cycleMonth,
        groupsCreated: 0,
        matchedCount: 0,
        unpairedCount: 0,
        notifications: [],
      };
    }

    // Build previous month's pair adjacency map for cooldown enforcement
    const prevEdgesRes = await client.query(
      `
      SELECT m1.user_id AS u1, m2.user_id AS u2
      FROM paper_buddy_group_members m1
      JOIN paper_buddy_group_members m2
        ON m1.group_id = m2.group_id AND m2.user_id <> m1.user_id
      WHERE m1.cycle_month = $1
      `,
      [prevMonth]
    );
    const previousPairsMap = new Map();
    for (const edge of prevEdgesRes.rows) {
      const a = Number(edge.u1);
      const b = Number(edge.u2);
      if (!previousPairsMap.has(a)) previousPairsMap.set(a, new Set());
      previousPairsMap.get(a).add(b);
    }

    const { groups, unpaired } = computePaperBuddyMatches({ signups, previousPairsMap });

    const activeBotmRes = await client.query(
      'SELECT id FROM book_of_the_month WHERE active = TRUE ORDER BY id DESC LIMIT 1'
    );
    const targetBotmId = activeBotmRes.rows[0]?.id || null;

    const notifications = [];

    for (const group of groups) {
      const grpRes = await client.query(
        `
        INSERT INTO paper_buddy_groups (cycle_month, match_type, chapter_matched, target_botm_id)
        VALUES ($1, $2, $3, $4)
        RETURNING id
        `,
        [cycleMonth, group.matchType, group.chapterMatched, targetBotmId]
      );
      const groupId = grpRes.rows[0].id;

      for (const member of group.members) {
        await client.query(
          `
          INSERT INTO paper_buddy_group_members (group_id, user_id, cycle_month)
          VALUES ($1, $2, $3)
          `,
          [groupId, member.userId, cycleMonth]
        );
        await client.query(
          `UPDATE paper_buddy_signups SET status = 'matched', updated_at = NOW() WHERE id = $1`,
          [member.signupId]
        );

        const partnerNames = group.members
          .filter((m) => m.userId !== member.userId)
          .map((m) => (m.alias ? `${m.fullName} (@${m.alias})` : m.fullName))
          .join(' & ');

        const label = formatMonthLabel(cycleMonth);
        const matchLabel =
          group.matchType === 'mutual'
            ? 'Mutual Match'
            : group.matchType === 'golden_trio'
            ? 'Golden Trio'
            : 'Serendipity Match';

        const notifTitle = `Your ${label} Paper Buddy is here!`;
        const notifBody = `You've been paired with ${partnerNames} (${matchLabel}). Open your Dashboard to say hello on WhatsApp and read this month's BOTM together for +${PAPER_BUDDY_COMPLETION_BONUS_LEAVES} bonus Leaves!`;

        await client.query(
          `INSERT INTO user_notifications (user_id, type, title, body, link)
           VALUES ($1, 'paper_buddy', $2, $3, '/dashboard')`,
          [member.userId, notifTitle, notifBody]
        );

        notifications.push({
          userId: member.userId,
          email: member.email,
          fullName: member.fullName,
          partnerNames,
          matchLabel,
          notifTitle,
          notifBody,
        });
      }
    }

    return {
      alreadyMatched: false,
      cycleMonth,
      groupsCreated: groups.length,
      matchedCount: groups.reduce((acc, g) => acc + g.members.length, 0),
      unpairedCount: unpaired.length,
      notifications,
    };
  });

  // Fire-and-forget Web Push & Email notifications outside DB transaction
  for (const n of txResult.notifications || []) {
    sendPushNotification(n.userId, {
      title: n.notifTitle,
      body: n.notifBody,
      link: '/dashboard',
      tag: `paper-buddy-${cycleMonth}`,
    }).catch((err) => console.error('Paper Buddy push error:', err));

    if (n.email) {
      sendEmail({
        to: n.email,
        subject: `📚 ${n.notifTitle}`,
        html: `
          <div style="font-family: Georgia, serif; color: #20070e; background: #FBF7EE; padding: 24px; border-radius: 16px;">
            <h2 style="margin-top:0; color:#20070e;">Paper Buddies · ${formatMonthLabel(cycleMonth)}</h2>
            <p>Hi ${n.fullName},</p>
            <p>Your <strong>${n.matchLabel}</strong> for ${formatMonthLabel(cycleMonth)} has arrived: <strong>${n.partnerNames}</strong>.</p>
            <p>Open your Dashboard to tap the 1-click WhatsApp intro button. When all buddies in your circle finish &amp; review this month's Book of the Month, you each earn <strong>+${PAPER_BUDDY_COMPLETION_BONUS_LEAVES} Paper Leaves</strong>!</p>
            <p style="margin-top:20px;">
              <a href="https://paperthoughts.org/dashboard" style="background:#20070e;color:#FBF7EE;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold;">Meet Your Paper Buddy →</a>
            </p>
          </div>
        `,
      }).catch((err) => console.error('Paper Buddy email error:', err));
    }
  }

  return txResult;
}

/**
 * Record BOTM completion for an active Paper Buddy group member inside an existing transaction.
 * Awards +25 bonus Leaves to all group members once every member finishes & reviews a new BOTM.
 */
export async function recordBuddyBotmCompletion(client, userId, bookId, now = new Date()) {
  const currentMonth = getClubCycleMonthKey(now);

  // Check if user is in an active group for currentMonth
  const memberRes = await client.query(
    `
    SELECT gm.id AS member_row_id, gm.group_id, gm.finished_target_botm,
           g.completion_bonus_awarded, g.target_botm_id,
           s.qualifying_botm_id
    FROM paper_buddy_group_members gm
    JOIN paper_buddy_groups g ON g.id = gm.group_id
    LEFT JOIN paper_buddy_signups s
      ON s.user_id = gm.user_id AND s.target_month = gm.cycle_month
    WHERE gm.user_id = $1 AND gm.cycle_month = $2
    FOR UPDATE OF g
    `,
    [userId, currentMonth]
  );

  if (memberRes.rows.length === 0) {
    return { inGroup: false, bonusAwarded: false };
  }

  const row = memberRes.rows[0];
  // Do not count the exact same book they used to qualify for this buddy month
  if (row.qualifying_botm_id && Number(row.qualifying_botm_id) === Number(bookId)) {
    return { inGroup: true, skippedSameBook: true, bonusAwarded: false };
  }

  if (!row.finished_target_botm) {
    await client.query(
      `UPDATE paper_buddy_group_members
       SET finished_target_botm = TRUE, finished_at = NOW()
       WHERE id = $1`,
      [row.member_row_id]
    );
  }

  if (!row.target_botm_id || Number(row.target_botm_id) !== Number(bookId)) {
    await client.query(
      `UPDATE paper_buddy_groups SET target_botm_id = COALESCE(target_botm_id, $1) WHERE id = $2`,
      [bookId, row.group_id]
    );
  }

  if (row.completion_bonus_awarded) {
    return { inGroup: true, bonusAwarded: false };
  }

  const allMembersRes = await client.query(
    `SELECT user_id, finished_target_botm FROM paper_buddy_group_members WHERE group_id = $1`,
    [row.group_id]
  );

  const allFinished =
    allMembersRes.rows.length >= 2 &&
    allMembersRes.rows.every((m) => Boolean(m.finished_target_botm));

  if (!allFinished) {
    return { inGroup: true, bonusAwarded: false };
  }

  // Everyone finished! Award +25 Paper Leaves to each member
  const bonus = PAPER_BUDDY_COMPLETION_BONUS_LEAVES;
  const label = formatMonthLabel(currentMonth);

  for (const m of allMembersRes.rows) {
    await client.query(
      `UPDATE users
       SET spendable_leaves = spendable_leaves + $1,
           lifetime_leaves = lifetime_leaves + $1
       WHERE id = $2`,
      [bonus, m.user_id]
    );
    await client.query(
      `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
       VALUES ($1, $2, 'paper_buddy_bonus', $3)`,
      [m.userId || m.user_id, bonus, `Paper Buddy reading circle completed for ${label}`]
    );
    await client.query(
      `INSERT INTO user_notifications (user_id, type, title, body, link)
       VALUES ($1, 'paper_buddy_bonus', $2, $3, '/dashboard')`,
      [
        m.user_id,
        `+${bonus} Leaves · Paper Buddy Goal Complete!`,
        `You and your ${label} Paper Buddy both finished & reviewed the Book of the Month! +${bonus} Paper Leaves have been credited.`,
      ]
    );
  }

  await client.query(
    `UPDATE paper_buddy_groups
     SET completion_bonus_awarded = TRUE, bonus_awarded_at = NOW()
     WHERE id = $1`,
    [row.group_id]
  );

  return { inGroup: true, bonusAwarded: true, bonusLeaves: bonus };
}
