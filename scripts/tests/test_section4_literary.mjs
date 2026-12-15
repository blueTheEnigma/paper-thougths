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

console.log('\n📖 Running Section 4 Literary & Reading Experiences Suite...\n');

test('/api/pitches uses pre-aggregated LEFT JOINs instead of 6 correlated subqueries and sanitizes coverUrl', () => {
  const src = read('src/app/api/pitches/route.js');
  assert(src.includes('LEFT JOIN ('), 'Expected pre-aggregated LEFT JOIN for pledges/notes');
  assert(src.includes('COUNT(*) FILTER'), 'Expected single-pass FILTER aggregation');
  assert(!src.includes('(SELECT COUNT(*) FROM book_pitch_pledges'), 'Correlated pledge subqueries must be removed');
  assert(src.includes('sanitizeCoverUrl('), 'coverUrl must be validated against http(s) or relative paths');
});

test('/api/pitches/[id]/tip uses deterministic dual-row FOR UPDATE locks, logs leaf_transactions, and awards vouchers', () => {
  const src = read('src/app/api/pitches/[id]/tip/route.js');
  assert(src.includes('Math.min(dbUser.id, authorId)'), 'Must lock user rows in deterministic ID order');
  assert(src.includes('FOR UPDATE'), 'Must row-lock users inside transaction');
  assert(src.includes("tip_sent") && src.includes("tip_received"), 'Must record both ledger entries in leaf_transactions');
  assert(src.includes('book_vouchers_gifted'), 'Must award milestone vouchers when crossing 500 lifetime leaves');
});

test('/api/read/[id] rate-limits comments and parallelizes piece sub-queries', () => {
  const src = read('src/app/api/read/[id]/route.js');
  assert(src.includes('checkRateLimit('), 'Must rate-limit public/member notes on /read/[id]');
  assert(src.includes('Promise.all('), 'Must parallelize likedRow and comments queries');
});

test('/api/archetype locks user row with FOR UPDATE before first-time leaf award', () => {
  const src = read('src/app/api/archetype/route.js');
  assert(src.includes('FOR UPDATE'), 'Must lock user row before checking isFirstTime');
});

test('/api/book-of-the-month/reviews serializes Bookie crown with FOR UPDATE and exposes userId', () => {
  const src = read('src/app/api/book-of-the-month/reviews/route.js');
  assert(src.includes('Number.isInteger(bookId)'), 'GET must validate integer bookId');
  assert(src.includes('SELECT id FROM book_of_the_month WHERE id = $1 FOR UPDATE'), 'POST must lock BOTM row for atomic Bookie crown');
  assert(src.includes('r.user_id as "userId"'), 'GET must expose userId for reliable client review ownership detection');
});

test('/api/book-of-the-month/votes removes dead isVotingPeriod and parallelizes GET queries', () => {
  const src = read('src/app/api/book-of-the-month/votes/route.js');
  assert(!src.includes('function isVotingPeriod'), 'Dead isVotingPeriod() helper should be removed');
  assert(src.includes('Promise.all('), 'GET should parallelize independent queries');
});

test('Phase 4 UI hygiene: no nested tbody, portaled podcast modal, vendor-prefixed 3D flip styles preserved', () => {
  const annualTab = read('src/components/leaderboard/AnnualCrucibleTab.jsx');
  const tbodyCount = (annualTab.match(/<tbody/g) || []).length;
  assert.equal(tbodyCount, 1, 'AnnualCrucibleTab must have exactly 1 <tbody> (using Fragment for row pairs)');

  const podcastModal = read('src/components/podcasts/PodcastSubmitModal.jsx');
  assert(podcastModal.includes('createPortal(') && podcastModal.includes('document.body'), 'PodcastSubmitModal must be portaled to document.body');
  assert(podcastModal.includes("document.body.style.overflow = 'hidden'"), 'PodcastSubmitModal must lock body scroll');

  const laureate = read('src/components/anthology/ShareableLaureateCard.jsx');
  assert(laureate.includes('WebkitPerspective'), 'ShareableLaureateCard must keep vendor-prefixed perspective');
  assert(laureate.includes('WebkitTransformStyle'), 'ShareableLaureateCard must keep vendor-prefixed preserve-3d');
  assert(laureate.includes('WebkitBackfaceVisibility'), 'ShareableLaureateCard must keep vendor-prefixed backface-visibility');
  assert(!laureate.includes('sm:sm:text-3xl'), 'Typo sm:sm:text-3xl should be fixed');
});

if (!process.exitCode) {
  console.log(`\n🎉 ALL ${passed} SECTION 4 LITERARY & READING TESTS PASSED!\n`);
}
