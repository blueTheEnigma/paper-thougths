import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeOrderPricing, ORDER_NAIRA_PER_LEAF } from '../../src/lib/commerce/orderPricing.js';
import { isCronAuthorized } from '../../src/lib/cronAuth.js';

const ROOT = process.cwd();
let passed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('Running Section 6 Commerce, Patronage & Automation Tests...');

await test('computeOrderPricing computes authoritative catalog totals & rejects tampered prices', () => {
  const catalog = [
    { id: 'BK-1', title: 'Half of a Yellow Sun', price: '6500', status: 'IN STOCK' },
    { id: 'BK-2', title: 'Stay With Me', price: '4500', status: 'IN STOCK' },
    { id: 'BK-3', title: 'Out of Print Classic', price: '5000', status: 'SOLD OUT' },
  ];

  // Tampered client price (0) must be ignored in favor of catalog 6500
  const guestOrder = computeOrderPricing({
    catalogBooks: catalog,
    requestedItems: [{ id: 'BK-1', title: 'Half of a Yellow Sun', price: 0 }],
    milestoneTokens: 0,
    leavesRequested: 0,
  });
  assert.equal(guestOrder.error, undefined);
  assert.equal(guestOrder.subtotal, 6500);
  assert.equal(guestOrder.discount, 0);
  assert.equal(guestOrder.finalTotal, 6500);

  // Keeper (>=10 tokens) gets 5% tier discount + valid leaves redemption
  const keeperOrder = computeOrderPricing({
    catalogBooks: catalog,
    requestedItems: [{ title: 'Stay With Me', price: 1 }],
    milestoneTokens: 12,
    leavesRequested: 100,
  });
  assert.equal(keeperOrder.error, undefined);
  assert.equal(keeperOrder.subtotal, 4500);
  assert.equal(keeperOrder.discount, Math.round(4500 * 0.05)); // 225
  assert.equal(keeperOrder.leaves, 100);
  assert.equal(keeperOrder.finalTotal, 4500 - 225 - 100 * ORDER_NAIRA_PER_LEAF); // 3275

  // Leaves exceeding after-tier order cost rejected
  const overLeaves = computeOrderPricing({
    catalogBooks: catalog,
    requestedItems: [{ id: 'BK-2' }],
    milestoneTokens: 0,
    leavesRequested: 500, // 5000 > 4500
  });
  assert.match(overLeaves.error, /exceed/i);

  // Sold out book rejected
  const soldOut = computeOrderPricing({
    catalogBooks: catalog,
    requestedItems: [{ id: 'BK-3' }],
  });
  assert.match(soldOut.error, /sold out/i);

  // Unknown item rejected
  const unknown = computeOrderPricing({
    catalogBooks: catalog,
    requestedItems: [{ title: 'Nonexistent Book' }],
  });
  assert.match(unknown.error, /unknown catalog item/i);

  // Empty items rejected
  const empty = computeOrderPricing({
    catalogBooks: catalog,
    requestedItems: [],
  });
  assert.match(empty.error, /at least one book/i);
});

await test('isCronAuthorized fails closed in production and rejects dev_secret fallback', () => {
  const origEnv = process.env.NODE_ENV;
  const origSecret = process.env.CRON_SECRET;

  try {
    process.env.NODE_ENV = 'production';
    delete process.env.CRON_SECRET;

    const reqDevSecret = new Request('https://paperthoughts.org/api/cron/reading-reminders?secret=dev_secret');
    assert.equal(isCronAuthorized(reqDevSecret), false, 'must fail closed when CRON_SECRET is unset');

    process.env.CRON_SECRET = 'super_secure_cron_secret_123';
    assert.equal(isCronAuthorized(reqDevSecret), false, 'must reject wrong secret');

    const reqBearerOk = new Request('https://paperthoughts.org/api/cron/reading-reminders', {
      headers: { authorization: 'Bearer super_secure_cron_secret_123' },
    });
    assert.equal(isCronAuthorized(reqBearerOk), true, 'must accept exact Bearer CRON_SECRET');

    const reqQueryOk = new Request('https://paperthoughts.org/api/cron/reading-reminders?secret=super_secure_cron_secret_123');
    assert.equal(isCronAuthorized(reqQueryOk), true, 'must accept exact query CRON_SECRET');
  } finally {
    process.env.NODE_ENV = origEnv;
    if (origSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = origSecret;
  }
});

await test('Orders payment-verify enforces server pricing, replay guard, FOR UPDATE lock & HTML escaping', () => {
  const code = fs.readFileSync(
    path.join(ROOT, 'src/app/api/orders/payment-verify/route.js'),
    'utf8'
  );
  assert.match(code, /computeOrderPricing/, 'must price orders from server catalog');
  assert.match(code, /paystack_reference/, 'must persist and deduplicate paystack_reference');
  assert.match(code, /currency\.toUpperCase\(\)\s*!==\s*'NGN'/, 'must validate NGN currency');
  assert.match(code, /FOR UPDATE/, 'must row-lock user balance inside transaction');
  assert.match(code, /escapeHtml/, 'must HTML-escape confirmation email fields');
  assert.doesNotMatch(code, /Failed to log order to database, continuing/, 'must never swallow DB failure');
});

await test('Herald webhook enforces timing-safe HERALD_API_KEY with zero hardcoded fallback', () => {
  const code = fs.readFileSync(
    path.join(ROOT, 'src/app/api/whatsapp/herald/webhook/route.js'),
    'utf8'
  );
  assert.doesNotMatch(code, /pt_herald_516c41028a10df20546b9082726c9814/, 'must not contain hardcoded Herald secret');
  assert.match(code, /timingSafeEqual/, 'must use crypto.timingSafeEqual');
  assert.match(code, /status:\s*503/, 'must fail closed with 503 when HERALD_API_KEY is missing');
  assert.doesNotMatch(code, /if\s*\(\s*secret\s*&&\s*providedKey\s*&&/, 'must not allow missing key bypass');
});

await test('Image proxy enforces strict Drive ID allowlist and image/* Content-Type', () => {
  const code = fs.readFileSync(path.join(ROOT, 'src/app/api/image/route.js'), 'utf8');
  assert.match(code, /VALID_DRIVE_ID_RE/, 'must validate Drive ID regex');
  assert.match(code, /encodeURIComponent\(id\)/, 'must encode Drive ID');
  assert.match(code, /startsWith\(['"]image\/['"]\)/, 'must verify upstream image/* content type');
});

await test('Patron Paystack verification checks NGN currency', () => {
  const code = fs.readFileSync(path.join(ROOT, 'src/app/api/patron/route.js'), 'utf8');
  assert.match(code, /toUpperCase\(\)\s*!==\s*'NGN'/, 'must verify Paystack NGN currency');
});

await test('Cron routes have 1-to-1 parity with vercel.json and unscheduled anthology-announcements is gone', () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, 'src/app/api/cron/anthology-announcements/route.js')),
    false,
    'anthology-announcements cron should be removed'
  );

  const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const scheduledPaths = new Set((vercelConfig.crons || []).map((c) => c.path.split('?')[0]));

  const cronDir = path.join(ROOT, 'src/app/api/cron');
  const routeDirs = fs
    .readdirSync(cronDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(cronDir, d.name, 'route.js')))
    .map((d) => `/api/cron/${d.name}`);

  for (const routePath of routeDirs) {
    assert.ok(
      scheduledPaths.has(routePath),
      `Unscheduled cron route found: ${routePath} is missing from vercel.json`
    );
  }
  for (const scheduledPath of scheduledPaths) {
    const filePath = path.join(ROOT, 'src/app', scheduledPath, 'route.js');
    assert.ok(fs.existsSync(filePath), `Scheduled cron ${scheduledPath} is missing route file`);
  }
});

await test('Bookstore and Patron UIs are modularized and slim', () => {
  const bookstore = fs.readFileSync(path.join(ROOT, 'src/components/Bookstore.jsx'), 'utf8');
  const patron = fs.readFileSync(path.join(ROOT, 'src/app/patron/PatronClient.jsx'), 'utf8');

  assert.ok(bookstore.split('\n').length < 480, `Bookstore.jsx should be <480 lines, got ${bookstore.split('\n').length}`);
  assert.ok(patron.split('\n').length < 520, `PatronClient.jsx should be <520 lines, got ${patron.split('\n').length}`);
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/bookstore/BookstoreFilters.jsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/bookstore/BookstoreBagDrawer.jsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/bookstore/BookDetailModal.jsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/patron/PatronHeroSection.jsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/patron/PatronAmountSelectors.jsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src/components/patron/PatronWallSidebar.jsx')));
});

if (!process.exitCode) {
  console.log(`Section 6 passed: ${passed}/${passed} tests.`);
}
