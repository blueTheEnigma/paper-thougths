import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { syncOrCreateUser, getUserPermissions } from '@/lib/permissions';
import { getDwellAnalyticsSummary, recordDwellMetric } from '@/lib/dwellAnalytics';

export const dynamic = 'force-dynamic';

const SUPERADMIN_EMAILS = ['umorgan2001@gmail.com', 'paperthoughts01@gmail.com'];

export async function POST(request) {
  try {
    let isMember = false;
    try {
      const user = await currentUser();
      if (user) isMember = true;
    } catch {
      // Unauthenticated visitor
    }

    let body = {};
    try {
      const text = await request.text();
      if (text) body = JSON.parse(text);
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const { routePath, activeSeconds, maxScrollPct } = body || {};
    if (!routePath || typeof routePath !== 'string') {
      return NextResponse.json({ success: false, error: 'Missing routePath.' }, { status: 400 });
    }

    const res = await recordDwellMetric({
      isMember,
      routePath,
      activeSeconds,
      maxScrollPct,
    });

    return NextResponse.json({ success: true, ...res });
  } catch (error) {
    console.error('POST /api/analytics/dwell failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to record dwell metric.' }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(clerkUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const email = (
      dbUser.email ||
      clerkUser.primaryEmailAddress?.emailAddress ||
      clerkUser.emailAddresses?.[0]?.emailAddress ||
      ''
    ).toLowerCase();

    const isSuperadmin = SUPERADMIN_EMAILS.includes(email);
    const permissions = await getUserPermissions(dbUser.id);
    const canView =
      isSuperadmin ||
      permissions.includes('manage_treasury') ||
      permissions.includes('community_manager');

    if (!canView) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30', 10);
    const summary = await getDwellAnalyticsSummary(days);

    return NextResponse.json({ success: true, ...summary });
  } catch (error) {
    console.error('GET /api/analytics/dwell failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to load dwell analytics.' }, { status: 500 });
  }
}
