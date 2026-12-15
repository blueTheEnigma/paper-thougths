import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADMIN_PERMISSION_KEYS,
  canAccessAdminCapability,
  canAccessAdminTab,
  hasAnyAdminAccess,
} from '../../src/lib/auth/rbac.js';

let passed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}:`, err.message);
    process.exitCode = 1;
  }
}

console.log('\n🏛️  Running Section 2 Admin RBAC, Security & Repo Hygiene Suite...\n');

test('RBAC prevents manage_crucible privilege leak into unrelated admin tabs', () => {
  const crucibleOnly = {
    permissions: ['manage_crucible'],
    isSuperadmin: false,
    isCommunityManager: false,
    isEventsCurator: false,
    isTreasurer: false,
    isCrucibleManager: true,
  };
  assert.equal(canAccessAdminTab('crucible', crucibleOnly), true);
  assert.equal(canAccessAdminTab('members', crucibleOnly), false);
  assert.equal(canAccessAdminTab('buddies', crucibleOnly), false);
  assert.equal(canAccessAdminTab('editorial', crucibleOnly), false);
  assert.equal(canAccessAdminTab('orders', crucibleOnly), false);
  assert.equal(canAccessAdminTab('treasury', crucibleOnly), false);
  assert.equal(hasAnyAdminAccess(crucibleOnly), true);
});

test('RBAC aligns community_manager, moderate_submissions, events_curator, treasurer, and sales roles', () => {
  const cm = { permissions: ['community_manager'], isCommunityManager: true };
  assert.equal(canAccessAdminTab('members', cm), true);
  assert.equal(canAccessAdminTab('editorial', cm), true);
  assert.equal(canAccessAdminTab('submissions', cm), true);
  assert.equal(canAccessAdminTab('buddies', cm), true);
  assert.equal(canAccessAdminTab('orders', cm), false);
  assert.equal(canAccessAdminTab('treasury', cm), false);

  const events = { permissions: ['manage_chapter_events'], isEventsCurator: true };
  assert.equal(canAccessAdminTab('gatherings', events), true);
  assert.equal(canAccessAdminTab('crucible', events), true);
  assert.equal(canAccessAdminTab('editorial', events), false);

  const treasurer = { permissions: ['manage_treasury'], isTreasurer: true };
  assert.equal(canAccessAdminTab('treasury', treasurer), true);
  assert.equal(canAccessAdminTab('members', treasurer), false);

  const sales = { permissions: ['view_sales_logs'] };
  assert.equal(canAccessAdminTab('orders', sales), true);
  assert.equal(canAccessAdminTab('members', sales), false);

  const nobody = { permissions: [] };
  assert.equal(hasAnyAdminAccess(nobody), false);
  assert.equal(canAccessAdminCapability('superadmin', cm), false);
  assert.equal(canAccessAdminCapability('superadmin', { isSuperadmin: true }), true);
});

test('Every /api/admin/* and /api/orders/{list,finalize,delete} route uses requireAdminCapability', () => {
  function walk(dir, acc = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, acc);
      else if (entry.name === 'route.js') acc.push(full);
    }
    return acc;
  }

  const adminRoutes = walk(path.join(process.cwd(), 'src/app/api/admin'));
  const orderAdminRoutes = [
    'src/app/api/orders/list/route.js',
    'src/app/api/orders/finalize/route.js',
    'src/app/api/orders/delete/route.js',
  ].map((p) => path.join(process.cwd(), p));

  for (const file of [...adminRoutes, ...orderAdminRoutes]) {
    const content = fs.readFileSync(file, 'utf8');
    assert(
      content.includes('requireAdminCapability('),
      `Expected requireAdminCapability guard in ${path.relative(process.cwd(), file)}`
    );
    assert(
      !content.includes('umorgan2001@gmail.com'),
      `Found hardcoded superadmin email drift in ${path.relative(process.cwd(), file)}`
    );
  }

  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'src/app/api/admin/reminders')),
    false,
    'Unauthenticated /api/admin/reminders/test should be removed'
  );
});

test('Permissions route preserves non-admin permissions such as crew_access', () => {
  const permRoute = fs.readFileSync(
    path.join(process.cwd(), 'src/app/api/admin/permissions/route.js'),
    'utf8'
  );
  assert(
    permRoute.includes('WHERE permission_key = ANY($2::text[])'),
    'DELETE in permissions route must be scoped to ADMIN_PERMISSION_KEYS to avoid wiping crew_access'
  );
  assert.equal(ADMIN_PERMISSION_KEYS.length, 6);
});

test('Tier 1 legacy bloat is purged and herald tables are merged into schema.sql', () => {
  const purgedPaths = [
    'paper-thoughts',
    'bookstore',
    'scratch',
    'GOOGLE_SHEET_SETUP.md',
    'image',
    'round_table_schema.sql',
    'herald_schema.sql',
    'public/vercel.svg',
    'public/next.svg',
  ];
  for (const rel of purgedPaths) {
    assert.equal(
      fs.existsSync(path.join(process.cwd(), rel)),
      false,
      `Expected Tier 1 legacy path to be purged: ${rel}`
    );
  }

  const schema = fs.readFileSync(path.join(process.cwd(), 'schema.sql'), 'utf8');
  assert(schema.includes('CREATE TABLE IF NOT EXISTS herald_dispatches'));
  assert(schema.includes('CREATE TABLE IF NOT EXISTS herald_newcomers'));
});

if (!process.exitCode) {
  console.log(`\n🎉 ALL ${passed} SECTION 2 ADMIN & REPO HYGIENE TESTS PASSED!\n`);
}
