import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { ADMIN_PERMISSION_KEYS } from '@/lib/auth/rbac';
import { requireAdminCapability } from '@/lib/auth/adminGuard';

export async function POST(request) {
  try {
    const guard = await requireAdminCapability('superadmin');
    if (!guard.ok) return guard.response;

    const body = await request.json().catch(() => ({}));
    const { userId, permissions } = body;

    const targetUserId = parseInt(userId, 10);
    if (isNaN(targetUserId) || !Array.isArray(permissions)) {
      return NextResponse.json(
        { success: false, error: 'Invalid payload: numeric userId and permissions array are required.' },
        { status: 400 }
      );
    }

    const sanitizedPermissions = Array.from(
      new Set(permissions.filter((p) => ADMIN_PERMISSION_KEYS.includes(p)))
    );

    // Ensure all managed admin permissions exist in the permissions table
    await Database.query(
      `INSERT INTO permissions (permission_key)
       SELECT UNNEST($1::text[])
       ON CONFLICT (permission_key) DO NOTHING`,
      [ADMIN_PERMISSION_KEYS]
    );

    // Update ONLY managed admin permissions inside a transaction
    // Preserves non-admin keys such as 'crew_access' so crew members are never locked out!
    await Database.transaction(async (client) => {
      await client.query(
        `DELETE FROM user_permissions
         WHERE user_id = $1
           AND permission_id IN (
             SELECT id FROM permissions WHERE permission_key = ANY($2::text[])
           )`,
        [targetUserId, ADMIN_PERMISSION_KEYS]
      );

      if (sanitizedPermissions.length > 0) {
        await client.query(
          `INSERT INTO user_permissions (user_id, permission_id)
           SELECT $1, id FROM permissions
           WHERE permission_key = ANY($2::text[])
           ON CONFLICT DO NOTHING`,
          [targetUserId, sanitizedPermissions]
        );
      }
    });

    return NextResponse.json({
      success: true,
      message: 'User permissions updated successfully.',
      permissions: sanitizedPermissions,
    });
  } catch (error) {
    console.error('Failed to update admin permissions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update permissions.' },
      { status: 500 }
    );
  }
}
