import { NextResponse } from 'next/server';
import { requireAdminCapability } from '@/lib/auth/adminGuard';
import { 
  getCrucibleData, 
  evictMember, 
  pardonMember, 
  grantSabbatical, 
  endSabbatical, 
  adjudicateReturnerPetition, 
  runMonthlyGovernanceAudit 
} from '@/lib/crucible';

export async function GET() {
  try {
    const guard = await requireAdminCapability('crucible');
    if (!guard.ok) return guard.response;

    const data = await getCrucibleData();
    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error('GET /api/admin/crucible error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const guard = await requireAdminCapability('crucible');
    if (!guard.ok) return guard.response;
    const actorId = guard.dbUser.id;

    const body = await request.json();
    const { action, userId, reason, resetStrikes, grantSilverBullet, durationMonths, sabbaticalType, subAction } = body;

    let result = null;

    switch (action) {
      case 'evict':
        if (!userId) return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
        result = await evictMember(userId, actorId, reason || 'Accumulated 3 probation strikes');
        break;

      case 'pardon':
        if (!userId) return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
        result = await pardonMember(userId, resetStrikes ?? true, grantSilverBullet ?? false);
        break;

      case 'sabbatical':
        if (!userId) return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
        result = await grantSabbatical(userId, durationMonths || 1, sabbaticalType || 'general');
        break;

      case 'end_sabbatical':
        if (!userId) return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
        result = await endSabbatical(userId);
        break;

      case 'adjudicate_returner':
        if (!userId) return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 });
        result = await adjudicateReturnerPetition(userId, subAction || 'approve');
        break;

      case 'audit':
        result = await runMonthlyGovernanceAudit();
        break;

      default:
        return NextResponse.json({ success: false, error: `Unknown action: ${action}` }, { status: 400 });
    }

    // Return updated crucible state so client UI can seamlessly sync
    const refreshedData = await getCrucibleData();

    return NextResponse.json({
      success: true,
      result,
      data: refreshedData
    });
  } catch (err) {
    console.error('POST /api/admin/crucible error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
