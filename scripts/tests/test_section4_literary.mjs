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

test('Retired Convince-Me Arena and /api/pitches routes are cleanly purged', () => {
  assert.equal(fs.existsSync(path.join(process.cwd(), 'src/app/convince-me')), false);
  assert.equal(fs.existsSync(path.join(process.cwd(), 'src/app/api/pitches')), false);
  assert.equal(fs.existsSync(path.join(process.cwd(), 'src/app/api/me/tbr')), false);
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
