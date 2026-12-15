import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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

function read(rel) {
  return fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
}

console.log('\n🏛️  Running Section 5 Community, Events, Village & Round Table Suite...\n');

test('Navigation.jsx calls all React hooks before any early return and applies whitespace-nowrap to CTAs', () => {
  const nav = read('src/components/Navigation.jsx');
  const earlyReturnIdx = nav.indexOf('if (isRoundTable) {\n    return null;');
  assert(earlyReturnIdx > 0, 'Expected early return for /round-table');
  const lastHookIdx = Math.max(
    nav.lastIndexOf('useAuth('),
    nav.lastIndexOf('useState('),
    nav.lastIndexOf('useEffect(')
  );
  assert(lastHookIdx < earlyReturnIdx, 'All hooks must be called unconditionally before returning null');
  assert(!nav.includes('superadminEmails'), 'Dead superadminEmails logic should be removed from Navigation');
  assert(nav.includes('Join the Club') && nav.includes('whitespace-nowrap'), 'Right-side CTAs must enforce whitespace-nowrap');
});

test('/api/gatherings and /api/gatherings/[id] strip magicToken & gateCode for non-admins and fix moderator bounty columns', () => {
  const listRoute = read('src/app/api/gatherings/route.js');
  assert(listRoute.includes('canViewSecrets'), 'GET /api/gatherings must check admin capability before exposing secrets');
  assert(listRoute.includes('magicToken: _mt, gateCode: _gc'), 'GET /api/gatherings must strip magicToken & gateCode for non-admins');

  const detailRoute = read('src/app/api/gatherings/[id]/route.js');
  assert(detailRoute.includes('canViewSecrets'), 'GET /api/gatherings/[id] must strip secrets for non-admins');
  assert(!detailRoute.includes('leaves_balance'), 'Broken leaves_balance column reference must be replaced with spendable_leaves & lifetime_leaves');
  assert(detailRoute.includes('spendable_leaves = spendable_leaves + $1'), 'Moderator bounty must update spendable_leaves & lifetime_leaves');

  const checkinRoute = read('src/app/api/gatherings/[id]/checkin/route.js');
  assert(checkinRoute.includes('hasValidMagicToken'), 'Physical check-in must accept valid magicToken or require exact gateCode');
});

test('Orphaned /api/gatherings/[id]/dispute route is thoroughly removed', () => {
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'src/app/api/gatherings/[id]/dispute')),
    false,
    '/api/gatherings/[id]/dispute should be deleted'
  );
});

test('/checkin reads data.profile from /api/me for logged-in auto-fill', () => {
  const checkin = read('src/app/checkin/page.js');
  assert(checkin.includes('data.profile'), '/checkin must read data.profile from /api/me');
  assert(checkin.includes('matchedGatheringId'), '/checkin must resolve magicToken matches server-side');
});

test('Round Table attachments use serverless-safe data URIs, strict MIME allowlist, filename sanitization, and safe DELETE containment', () => {
  const att = read('src/app/api/round-table/tasks/[id]/attachments/route.js');
  assert(att.includes('ALLOWED_ATTACHMENT_MIMES'), 'Must enforce strict MIME allowlist blocking SVG/HTML/executables');
  assert(!att.includes('image/svg+xml'), 'SVG uploads must not be allowed');
  assert(att.includes('sanitizeAttachmentFilename('), 'Must sanitize filenames with path.basename');
  assert(!att.includes('fs.writeFileSync('), 'Must not write uploads to ephemeral Vercel local disk');
  assert(att.includes('resolvedPath.startsWith(uploadRoot + path.sep)'), 'Legacy local DELETE must enforce directory containment');
});

test('src/app/page.js parallelizes queries and serializes nextGathering.eventDate as YYYY-MM-DD', () => {
  const home = read('src/app/page.js');
  assert(home.includes("TO_CHAR(g.event_date, 'YYYY-MM-DD')"), 'Home page must serialize eventDate as YYYY-MM-DD');
  assert(home.includes('Promise.all(['), 'Home page must fetch independent data in parallel');
});

test('GuestRsvpModal is portaled to document.body with body scroll lock', () => {
  const modal = read('src/components/events/GuestRsvpModal.jsx');
  assert(modal.includes('createPortal(') && modal.includes('document.body'), 'GuestRsvpModal must portal to document.body');
  assert(modal.includes("document.body.style.overflow = 'hidden'"), 'GuestRsvpModal must lock body scroll');
});

if (!process.exitCode) {
  console.log(`\n🎉 ALL ${passed} SECTION 5 COMMUNITY & EVENTS TESTS PASSED!\n`);
}
