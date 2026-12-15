import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { isSuperadminEmail } from '@/lib/auth/constants';
import { canAccessAdminCapability } from '@/lib/auth/rbac';
import { getUserPermissions, syncOrCreateUser } from '@/lib/permissions';

/**
 * Resolve full server-side RBAC context for an authenticated session user.
 */
export async function resolveAdminContext(sessionUser) {
  if (!sessionUser) return null;

  const dbUser = await syncOrCreateUser(sessionUser);
  if (!dbUser) return null;

  const email = (
    dbUser.email ||
    sessionUser.email ||
    sessionUser.primaryEmailAddress?.emailAddress ||
    ''
  )
    .trim()
    .toLowerCase();

  const isSuperadmin = isSuperadminEmail(email);

  const [permissions, communityCrewRow] = await Promise.all([
    getUserPermissions(dbUser.id),
    Database.queryOne(
      `SELECT 1 FROM crew_members cm
       LEFT JOIN crew_member_departments cmd ON cmd.crew_member_id = cm.id
       LEFT JOIN crew_departments cd ON cd.id = cmd.department_id
       WHERE cm.user_id = $1
         AND cm.is_active = TRUE
         AND (cd.name = 'Events & Community' OR cm.role = 'admin')`,
      [dbUser.id]
    ),
  ]);

  const isEventsCurator = permissions.includes('manage_chapter_events');
  const isTreasurer = permissions.includes('manage_treasury');
  const isCrucibleManager = permissions.includes('manage_crucible');
  // Strictly scoped: manage_crucible does NOT elevate into full community_manager
  const isCommunityManager = Boolean(communityCrewRow) || permissions.includes('community_manager');

  return {
    dbUser,
    email,
    permissions,
    isSuperadmin,
    isCommunityManager,
    isEventsCurator,
    isTreasurer,
    isCrucibleManager,
  };
}

/**
 * API route guard enforcing authentication + a specific admin capability.
 * Usage:
 *   const guard = await requireAdminCapability('editorial');
 *   if (!guard.ok) return guard.response;
 */
export async function requireAdminCapability(capability) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const context = await resolveAdminContext(sessionUser);
  if (!context) {
    return {
      ok: false,
      response: NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 }),
    };
  }

  if (!canAccessAdminCapability(capability, context)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Forbidden: insufficient administrative permissions.' },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    user: sessionUser,
    dbUser: context.dbUser,
    context,
  };
}
