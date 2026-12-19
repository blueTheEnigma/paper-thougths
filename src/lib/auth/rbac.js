/**
 * Canonical Role-Based Access Control (RBAC) policy for Paper Thoughts Admin Console.
 * Pure, client-safe module shared across Server Components, Client Components, and API routes
 * so tab visibility, server bounces, and API authorization NEVER drift out of sync.
 */

export const ADMIN_PERMISSION_KEYS = [
  'moderate_submissions',
  'manage_chapter_events',
  'view_sales_logs',
  'community_manager',
  'manage_crucible',
  'manage_treasury',
];

export const ADMIN_TAB_CAPABILITY_MAP = {
  gatherings: 'gatherings',
  treasury: 'treasury',
  buddies: 'buddies',
  editorial: 'editorial',
  members: 'members',
  crucible: 'crucible',
  submissions: 'editorial',
  quotes: 'editorial',
  orders: 'orders',
  pools: 'pools',
  prompts: 'editorial',
  botm: 'editorial',
  leaderboard: 'editorial',
  birthdays: 'birthdays',
  yearend: 'yearend',
};

/**
 * Check whether an access context grants a given admin capability or tab ID.
 */
export function canAccessAdminCapability(capabilityOrTab, ctx = {}) {
  if (!ctx) return false;
  if (ctx.isSuperadmin) return true;

  const perms = Array.isArray(ctx.permissions) ? ctx.permissions : [];
  const capability = ADMIN_TAB_CAPABILITY_MAP[capabilityOrTab] || capabilityOrTab;

  const isCommunityMgr = Boolean(ctx.isCommunityManager) || perms.includes('community_manager');
  const isEventsCurator = Boolean(ctx.isEventsCurator) || perms.includes('manage_chapter_events');
  const isTreasurer = Boolean(ctx.isTreasurer) || perms.includes('manage_treasury');
  const isCrucibleMgr = Boolean(ctx.isCrucibleManager) || perms.includes('manage_crucible');
  const isModerator = perms.includes('moderate_submissions');
  const isSalesViewer = perms.includes('view_sales_logs');

  switch (capability) {
    case 'superadmin':
      return false;
    case 'gatherings':
      return isEventsCurator || isCommunityMgr;
    case 'treasury':
      return isTreasurer;
    case 'buddies':
    case 'members':
    case 'pools':
    case 'birthdays':
    case 'yearend':
      return isCommunityMgr;
    case 'crucible':
      return isCrucibleMgr || isCommunityMgr || isEventsCurator;
    case 'editorial':
      return isModerator || isCommunityMgr;
    case 'orders':
      return isSalesViewer;
    default:
      return false;
  }
}

export function canAccessAdminTab(tabId, ctx) {
  return canAccessAdminCapability(tabId, ctx);
}

export function hasAnyAdminAccess(ctx = {}) {
  if (!ctx) return false;
  if (ctx.isSuperadmin) return true;
  const perms = Array.isArray(ctx.permissions) ? ctx.permissions : [];
  return (
    perms.some((k) => ADMIN_PERMISSION_KEYS.includes(k)) ||
    Boolean(ctx.isCommunityManager) ||
    Boolean(ctx.isEventsCurator) ||
    Boolean(ctx.isTreasurer) ||
    Boolean(ctx.isCrucibleManager)
  );
}
