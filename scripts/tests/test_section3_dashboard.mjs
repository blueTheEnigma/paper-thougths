import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  signUnsubscribeToken,
  verifyUnsubscribeToken,
  escapeHtml,
} from '../../src/lib/auth/unsubscribeToken.js';
import {
  getLastSaturdayStart,
  buildBookRecommendations,
} from '../../src/lib/dashboard/recommendations.js';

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

console.log('\n📚 Running Section 3 Member Sanctuary & Dashboard Hardening Suite...\n');

test('Unsubscribe HMAC tokens verify case-insensitively and reject tampering', () => {
  const tok = signUnsubscribeToken('Reader@PaperThoughts.org');
  assert(tok.length >= 32, 'Token should be a non-empty base64url HMAC digest');
  assert.equal(verifyUnsubscribeToken('reader@paperthoughts.org', tok), true);
  assert.equal(verifyUnsubscribeToken('  READER@PAPERTHOUGHTS.ORG  ', tok), true);
  assert.equal(verifyUnsubscribeToken('other@paperthoughts.org', tok), false);
  assert.equal(verifyUnsubscribeToken('reader@paperthoughts.org', tok.slice(0, -2) + 'xx'), false);
  assert.equal(verifyUnsubscribeToken('reader@paperthoughts.org', ''), false);
  assert.equal(verifyUnsubscribeToken('', tok), false);
});

test('escapeHtml neutralizes reflected XSS payloads in emails and unsubscribe responses', () => {
  const payload = `<img src=x onerror="alert('xss')">&`;
  const escaped = escapeHtml(payload);
  assert.equal(escaped.includes('<'), false);
  assert.equal(escaped.includes('>'), false);
  assert.equal(escaped.includes('"'), false);
  assert.equal(escaped.includes("'"), false);
  assert.equal(escaped, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;');
});

test('getLastSaturdayStart always lands on Saturday 00:00:00.000 UTC', () => {
  const wednesday = new Date('2026-12-16T15:30:00.000Z'); // Wed
  const satFromWed = getLastSaturdayStart(wednesday);
  assert.equal(satFromWed.getUTCDay(), 6);
  assert.equal(satFromWed.toISOString(), '2026-12-12T00:00:00.000Z');

  const saturday = new Date('2026-12-12T23:59:59.000Z'); // Sat
  const satFromSat = getLastSaturdayStart(saturday);
  assert.equal(satFromSat.toISOString(), '2026-12-12T00:00:00.000Z');
});

test('buildBookRecommendations excludes already bought books and ranks preferred genres first', () => {
  const books = [
    { id: 1, title: 'Half of a Yellow Sun', genre: 'Historical Fiction', rating: '4.9', featured: true },
    { id: 2, title: 'Dune', genre: 'Sci-Fi', rating: '4.8', featured: true },
    { id: 3, title: 'Parable of the Sower', genre: 'Sci-Fi', rating: '4.7', featured: false },
    { id: 4, title: 'Freshwater', genre: 'Literary Fiction', rating: '4.6', featured: true },
    { id: 5, title: 'Stay With Me', genre: 'Literary Fiction', rating: '4.5', featured: true },
    { id: 6, title: 'Under the Udala Trees', genre: 'Historical Fiction', rating: '4.4', featured: false },
  ];
  const orders = [{ items: 'Dune' }];
  const recs = buildBookRecommendations(books, orders, ['Sci-Fi']);
  assert.equal(recs.length, 4);
  assert.equal(recs.some((b) => b.title === 'Dune'), false, 'Bought book must be excluded');
  assert.equal(recs[0].title, 'Parable of the Sower', 'Preferred genre unbought book must rank #1');
});

test('Leaves purchase route enforces Paystack reference idempotency, FOR UPDATE row lock, and NGN check', () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), 'src/app/api/leaves/purchase/route.js'),
    'utf8'
  );
  assert(src.includes('paystack_reference'), 'Must track unique paystack_reference');
  assert(src.includes('FOR UPDATE'), 'Must lock user row with FOR UPDATE during credit');
  assert(src.includes("toUpperCase() !== 'NGN'"), 'Must verify Paystack currency is NGN');

  const schema = fs.readFileSync(path.join(process.cwd(), 'schema.sql'), 'utf8');
  assert(
    schema.includes('paystack_reference VARCHAR(120) UNIQUE'),
    'schema.sql must declare paystack_reference UNIQUE on leaf_transactions'
  );
});

test('Unsubscribe route escapes HTML, validates HMAC tokens, and authenticates POST', () => {
  const unsub = fs.readFileSync(
    path.join(process.cwd(), 'src/app/api/unsubscribe/route.js'),
    'utf8'
  );
  assert(unsub.includes('escapeHtml('), 'Must escape rendered email in HTML responses');
  assert(unsub.includes('verifyUnsubscribeToken('), 'Must verify signed unsubscribe tokens');
  assert(unsub.includes('getCurrentUser('), 'POST must support/verify authenticated session');

  const templates = fs.readFileSync(path.join(process.cwd(), 'src/lib/emailTemplates.js'), 'utf8');
  assert(templates.includes('signUnsubscribeToken('), 'Email templates must sign unsubscribe URLs');
});

test('Crossing route enforces completion threshold and removes hardcoded WhatsApp invite fallback', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'src/app/api/crossing/route.js'), 'utf8');
  assert(!src.includes('chat.whatsapp.com/'), 'Must never hardcode private WhatsApp invite URL in source');
  assert(src.includes('MIN_PASSAGE_POINTS'), 'Must enforce minimum passage points before granting invite');
  assert(src.includes('escapeHtml('), 'Must escape HTML in relic email');
});

test('Push unsubscribe requires authenticated session and scopes deletion by user_id', () => {
  const route = fs.readFileSync(
    path.join(process.cwd(), 'src/app/api/notifications/push/unsubscribe/route.js'),
    'utf8'
  );
  assert(route.includes('getCurrentUser('), 'Must require authenticated user');
  assert(route.includes('dbUser.id'), 'Must scope deletion to dbUser.id');

  const lib = fs.readFileSync(path.join(process.cwd(), 'src/lib/pushNotifications.js'), 'utf8');
  assert(lib.includes('AND user_id = $2'), 'deletePushSubscription must scope SQL DELETE by user_id');
});

test('Reminders cron preserves legacy profiled members and DashboardClient fixes setShowPortal crash', () => {
  const reminders = fs.readFileSync(
    path.join(process.cwd(), 'src/app/api/cron/reminders/route.js'),
    'utf8'
  );
  assert(
    reminders.includes('chapter_id IS NOT NULL'),
    'Weekly reminders must still reach legacy profiled members without onboarded=true'
  );

  const dash = fs.readFileSync(
    path.join(process.cwd(), 'src/app/dashboard/DashboardClient.js'),
    'utf8'
  );
  assert(!dash.includes('setShowPortal'), 'Dead undefined setShowPortal crash must remain removed');
  assert(!dash.includes('setBookVouchersGifted'), 'Dead setBookVouchersGifted state must remain removed');

  const modals = fs.readFileSync(
    path.join(process.cwd(), 'src/components/dashboard/DashboardModals.jsx'),
    'utf8'
  );
  assert(modals.includes('createPortal('), 'Dashboard modals must be portaled to document.body');

  const celebrations = fs.readFileSync(
    path.join(process.cwd(), 'src/components/dashboard/DashboardCelebrations.jsx'),
    'utf8'
  );
  assert(celebrations.includes('createPortal('), 'Dashboard celebration modals must be portaled to document.body');
});

if (!process.exitCode) {
  console.log(`\n🎉 ALL ${passed} SECTION 3 DASHBOARD & SANCTUARY TESTS PASSED!\n`);
}
