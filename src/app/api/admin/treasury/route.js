import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { syncOrCreateUser, getUserPermissions } from '@/lib/permissions';
import { getClubCycleMonthKey } from '@/lib/paperBuddiesCore';
import { getAdminTreasuryReport, redeemChapterLeaves } from '@/lib/treasury';

export const dynamic = 'force-dynamic';

const SUPERADMIN_EMAILS = ['umorgan2001@gmail.com', 'paperthoughts01@gmail.com'];

async function authorizeTreasury(clerkUser, dbUser) {
  const email = (
    dbUser?.email ||
    clerkUser?.primaryEmailAddress?.emailAddress ||
    clerkUser?.emailAddresses?.[0]?.emailAddress ||
    ''
  ).toLowerCase();

  if (SUPERADMIN_EMAILS.includes(email)) return true;

  const permissions = await getUserPermissions(dbUser.id);
  return permissions.includes('manage_treasury');
}

export async function GET(request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(clerkUser);
    if (!dbUser || !(await authorizeTreasury(clerkUser, dbUser))) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Treasurer or Superadmin access required.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const cycleMonth = searchParams.get('month') || getClubCycleMonthKey();
    const chapterIdParam = searchParams.get('chapterId');
    const chapterId = chapterIdParam ? parseInt(chapterIdParam, 10) : null;

    if (!/^\d{4}-\d{2}$/.test(cycleMonth)) {
      return NextResponse.json({ success: false, error: 'Invalid month format.' }, { status: 400 });
    }

    const report = await getAdminTreasuryReport({ cycleMonth, chapterId });
    return NextResponse.json({ success: true, ...report });
  } catch (error) {
    console.error('GET /api/admin/treasury failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load Chapter Treasury ledger.' },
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
    if (!dbUser || !(await authorizeTreasury(clerkUser, dbUser))) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Treasurer or Superadmin access required.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      chapterId,
      cycleMonth,
      accountantName,
      payoutMethod,
      payoutReference,
      notes,
    } = body || {};

    const settlement = await redeemChapterLeaves({
      chapterId,
      cycleMonth,
      accountantName,
      payoutMethod,
      payoutReference,
      notes,
      settledByUserId: dbUser.id,
    });

    const report = await getAdminTreasuryReport({ cycleMonth });
    return NextResponse.json({
      success: true,
      message: `Redeemed ${settlement.leavesRedeemed} Leaves (₦${settlement.cashEquivalentNaira.toLocaleString()}) and logged payout to ${accountantName.trim()}.`,
      settlement,
      ...report,
    });
  } catch (error) {
    console.error('POST /api/admin/treasury failed:', error);
    const status =
      error.message?.includes('required') || error.message?.includes('No unredeemed') ? 400 : 500;
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to redeem chapter Leaves.' },
      { status }
    );
  }
}
