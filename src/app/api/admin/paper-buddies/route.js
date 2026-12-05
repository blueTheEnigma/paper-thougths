import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { Database } from '@/lib/db';
import { syncOrCreateUser, getUserPermissions } from '@/lib/permissions';
import { ensurePaperBuddiesSchema, runPaperBuddyMatching } from '@/lib/paperBuddies';
import { getClubCycleMonthKey, getNextClubCycleMonthKey } from '@/lib/paperBuddiesCore';

export const dynamic = 'force-dynamic';

const SUPERADMIN_EMAILS = ['umorgan2001@gmail.com', 'paperthoughts01@gmail.com'];

async function authorizeBuddyAdmin(clerkUser, dbUser) {
  const email = (
    dbUser?.email ||
    clerkUser?.primaryEmailAddress?.emailAddress ||
    clerkUser?.emailAddresses?.[0]?.emailAddress ||
    ''
  ).toLowerCase();
  if (SUPERADMIN_EMAILS.includes(email)) return true;

  const permissions = await getUserPermissions(dbUser.id);
  if (permissions.includes('community_manager')) return true;

  const crewRes = await Database.queryOne(
    `SELECT 1 FROM crew_members cm
     LEFT JOIN crew_member_departments cmd ON cmd.crew_member_id = cm.id
     LEFT JOIN crew_departments cd ON cd.id = cmd.department_id
     WHERE cm.user_id = $1 AND cm.is_active = TRUE
       AND (cd.name = 'Events & Community' OR cm.role = 'admin')`,
    [dbUser.id]
  );
  return Boolean(crewRes);
}

export async function GET(request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const dbUser = await syncOrCreateUser(clerkUser);
    if (!dbUser || !(await authorizeBuddyAdmin(clerkUser, dbUser))) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    await ensurePaperBuddiesSchema();

    const { searchParams } = new URL(request.url);
    const currentMonth = getClubCycleMonthKey();
    const nextMonth = getNextClubCycleMonthKey();
    const selectedMonth = searchParams.get('month') || currentMonth;

    const signups = await Database.query(
      `
      SELECT s.id, s.target_month AS "targetMonth", s.status, s.created_at AS "createdAt",
             u.id AS "userId", u.full_name AS "userName", u.alias AS "userAlias",
             c.name AS "chapterName",
             pb.id AS "preferredBuddyId", pb.full_name AS "preferredBuddyName", pb.alias AS "preferredBuddyAlias"
      FROM paper_buddy_signups s
      JOIN users u ON u.id = s.user_id
      LEFT JOIN chapters c ON c.id = u.chapter_id
      LEFT JOIN users pb ON pb.id = s.preferred_buddy_id
      WHERE s.target_month = $1
      ORDER BY s.created_at ASC
      `,
      [selectedMonth]
    );

    const groupsRaw = await Database.query(
      `
      SELECT g.id, g.cycle_month AS "cycleMonth", g.match_type AS "matchType",
             g.chapter_matched AS "chapterMatched",
             g.completion_bonus_awarded AS "completionBonusAwarded",
             g.created_at AS "createdAt"
      FROM paper_buddy_groups g
      WHERE g.cycle_month = $1
      ORDER BY g.id ASC
      `,
      [selectedMonth]
    );

    const groupMembersRaw = groupsRaw.length
      ? await Database.query(
          `
          SELECT gm.group_id AS "groupId", gm.finished_target_botm AS "finishedTargetBotm",
                 u.id AS "userId", u.full_name AS "fullName", u.alias, c.name AS "chapterName"
          FROM paper_buddy_group_members gm
          JOIN users u ON u.id = gm.user_id
          LEFT JOIN chapters c ON c.id = u.chapter_id
          WHERE gm.group_id = ANY($1::int[])
          ORDER BY u.full_name ASC
          `,
          [groupsRaw.map((g) => g.id)]
        )
      : [];

    const membersByGroup = new Map();
    for (const m of groupMembersRaw) {
      if (!membersByGroup.has(m.groupId)) membersByGroup.set(m.groupId, []);
      membersByGroup.get(m.groupId).push(m);
    }

    const groups = groupsRaw.map((g) => ({
      ...g,
      members: membersByGroup.get(g.id) || [],
    }));

    const pendingNextCountRow = await Database.queryOne(
      `SELECT COUNT(*)::int AS cnt FROM paper_buddy_signups WHERE target_month = $1 AND status = 'pending'`,
      [nextMonth]
    );

    return NextResponse.json({
      success: true,
      currentMonth,
      nextMonth,
      selectedMonth,
      pendingNextMonthCount: pendingNextCountRow?.cnt || 0,
      signups,
      groups,
    });
  } catch (error) {
    console.error('GET /api/admin/paper-buddies failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load Paper Buddies admin view.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const dbUser = await syncOrCreateUser(clerkUser);
    if (!dbUser || !(await authorizeBuddyAdmin(clerkUser, dbUser))) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const cycleMonth = body?.cycleMonth || getClubCycleMonthKey();

    if (!/^\d{4}-\d{2}$/.test(cycleMonth)) {
      return NextResponse.json({ success: false, error: 'Invalid cycleMonth format (expected YYYY-MM).' }, { status: 400 });
    }

    const result = await runPaperBuddyMatching(cycleMonth);

    return NextResponse.json({
      success: true,
      message: result.alreadyMatched
        ? `Paper Buddies were already matched for ${cycleMonth}.`
        : result.groupsCreated === 0
        ? `Not enough pending signups to form a pair for ${cycleMonth}.`
        : `Matched ${result.matchedCount} readers into ${result.groupsCreated} Paper Buddy circle(s) for ${cycleMonth}!`,
      ...result,
      notifications: undefined,
    });
  } catch (error) {
    console.error('POST /api/admin/paper-buddies failed:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to run Paper Buddy matching.' },
      { status: 500 }
    );
  }
}
