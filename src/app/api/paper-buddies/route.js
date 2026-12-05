import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { Database } from '@/lib/db';
import { syncOrCreateUser } from '@/lib/permissions';
import {
  ensurePaperBuddiesSchema,
  getPreviousCycleBuddyIds,
  getUserPaperBuddyState,
  isUserAccountActiveForBuddies,
} from '@/lib/paperBuddies';
import { formatMonthLabel, getNextClubCycleMonthKey } from '@/lib/paperBuddiesCore';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(clerkUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const state = await getUserPaperBuddyState(dbUser.id);
    return NextResponse.json({ success: true, ...state });
  } catch (error) {
    console.error('GET /api/paper-buddies failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load Paper Buddies state.' },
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
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    await ensurePaperBuddiesSchema();

    const body = await request.json();
    const action = body?.action || 'opt_in';
    const targetMonth = getNextClubCycleMonthKey();

    // Prevent modifications if matching has already run for targetMonth
    const alreadyMatched = await Database.queryOne(
      'SELECT 1 FROM paper_buddy_groups WHERE cycle_month = $1 LIMIT 1',
      [targetMonth]
    );
    if (alreadyMatched) {
      return NextResponse.json(
        {
          success: false,
          error: `Matching for ${formatMonthLabel(targetMonth)} has already closed.`,
        },
        { status: 400 }
      );
    }

    if (action === 'opt_out') {
      await Database.query(
        `DELETE FROM paper_buddy_signups
         WHERE user_id = $1 AND target_month = $2 AND status = 'pending'`,
        [dbUser.id, targetMonth]
      );
      const state = await getUserPaperBuddyState(dbUser.id);
      return NextResponse.json({
        success: true,
        message: `You opted out of ${formatMonthLabel(targetMonth)} Paper Buddies.`,
        ...state,
      });
    }

    // Opt-in / update preferred buddy
    if (!isUserAccountActiveForBuddies(dbUser)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Only active members (not on sabbatical or exiled) can join Paper Buddies.',
        },
        { status: 403 }
      );
    }

    const activeBotm = await Database.queryOne(
      'SELECT id, title FROM book_of_the_month WHERE active = TRUE ORDER BY id DESC LIMIT 1'
    );
    if (!activeBotm) {
      return NextResponse.json(
        { success: false, error: 'No active Book of the Month is currently open.' },
        { status: 400 }
      );
    }

    const finishedReview = await Database.queryOne(
      `SELECT id FROM book_of_the_month_reviews
       WHERE book_of_the_month_id = $1 AND user_id = $2 AND is_finished = TRUE
       LIMIT 1`,
      [activeBotm.id, dbUser.id]
    );
    if (!finishedReview) {
      return NextResponse.json(
        {
          success: false,
          error: `Finish reading "${activeBotm.title}" and submit your review with "I have finished reading this book" checked to join Paper Buddies.`,
        },
        { status: 403 }
      );
    }

    const priorUsedSameBook = await Database.queryOne(
      `SELECT id FROM paper_buddy_signups
       WHERE user_id = $1 AND qualifying_botm_id = $2 AND target_month < $3 AND status = 'matched'
       LIMIT 1`,
      [dbUser.id, activeBotm.id, targetMonth]
    );
    if (priorUsedSameBook) {
      return NextResponse.json(
        {
          success: false,
          error: `You already qualified for your current cycle with "${activeBotm.title}". Next cycle opens with the upcoming Book of the Month!`,
        },
        { status: 403 }
      );
    }

    let preferredBuddyId = null;
    if (body?.preferredBuddyId !== null && body?.preferredBuddyId !== undefined && body?.preferredBuddyId !== '') {
      const parsedId = parseInt(body.preferredBuddyId, 10);
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        return NextResponse.json({ success: false, error: 'Invalid buddy selection.' }, { status: 400 });
      }
      if (parsedId === Number(dbUser.id)) {
        return NextResponse.json({ success: false, error: 'You cannot pick yourself as your Paper Buddy.' }, { status: 400 });
      }

      const candidate = await Database.queryOne(
        `SELECT id, full_name, membership_status, sabbatical_until FROM users WHERE id = $1`,
        [parsedId]
      );
      if (!candidate || !isUserAccountActiveForBuddies(candidate)) {
        return NextResponse.json(
          { success: false, error: 'Selected member is not currently active for Paper Buddies.' },
          { status: 400 }
        );
      }

      const prevIds = await getPreviousCycleBuddyIds(dbUser.id, targetMonth);
      if (prevIds.includes(parsedId)) {
        return NextResponse.json(
          {
            success: false,
            error: `1-month cooldown: You were paired with ${candidate.full_name} last month, so you can't pick them twice in a row.`,
          },
          { status: 400 }
        );
      }

      preferredBuddyId = parsedId;
    }

    await Database.query(
      `
      INSERT INTO paper_buddy_signups (user_id, target_month, qualifying_botm_id, preferred_buddy_id, status, updated_at)
      VALUES ($1, $2, $3, $4, 'pending', NOW())
      ON CONFLICT (user_id, target_month) DO UPDATE
      SET qualifying_botm_id = EXCLUDED.qualifying_botm_id,
          preferred_buddy_id = EXCLUDED.preferred_buddy_id,
          status = 'pending',
          updated_at = NOW()
      `,
      [dbUser.id, targetMonth, activeBotm.id, preferredBuddyId]
    );

    const state = await getUserPaperBuddyState(dbUser.id);
    return NextResponse.json({
      success: true,
      message: preferredBuddyId
        ? `You're in for ${formatMonthLabel(targetMonth)} Paper Buddies! Your preference has been sealed.`
        : `You're in for ${formatMonthLabel(targetMonth)} Paper Buddies (Random Match)!`,
      ...state,
    });
  } catch (error) {
    console.error('POST /api/paper-buddies failed:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update Paper Buddies signup.' },
      { status: 500 }
    );
  }
}
