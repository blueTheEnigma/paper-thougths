/**
 * Offline Unit & Static Audit Suite for Paper Buddies & Chapter Treasury
 * Run: node scripts/test_buddies_treasury_unit.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PAPER_BUDDY_COMPLETION_BONUS_LEAVES,
  addMonthsToKey,
  computePaperBuddyMatches,
  formatMonthLabel,
  getClubCycleMonthKey,
  getNextClubCycleMonthKey,
  getPreviousMonthKey,
} from '../../src/lib/paperBuddiesCore.js';
import { buildWhatsAppChatUrl, formatNigerianPhone } from '../../src/lib/whatsapp.js';
import { getThursdayGeneralTownhallReminder, getTownhallAlert } from '../../src/lib/heraldLore.js';
import {
  DEFAULT_POEM_NOTE,
  DEFAULT_PROSE_NOTE,
  buildEditorialVoiceRules,
  filterUnrewardedLaurelSubmissions,
  findBannedCliches,
  formatAnthologyMonthLabel,
  getDefaultAnthologyMeta,
} from '../../src/lib/anthologyDefaults.js';

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`  ✓ [PASS] ${name}`);
  passed++;
}

console.log('\n📚 Running Paper Buddies & Chapter Treasury Unit Suite...\n');

test('Month key helpers roll across year boundaries and align to 5th of the month', () => {
  assert.equal(addMonthsToKey('2026-12', 1), '2027-01');
  assert.equal(addMonthsToKey('2027-01', -1), '2026-12');
  assert.equal(getPreviousMonthKey('2027-01'), '2026-12');
  assert.equal(formatMonthLabel('2027-01'), 'January 2027');
  assert.equal(PAPER_BUDDY_COMPLETION_BONUS_LEAVES, 25);

  // 5th-to-4th club cycle boundaries (Africa/Lagos)
  assert.equal(getClubCycleMonthKey(new Date('2026-12-05T12:00:00+01:00')), '2026-12');
  assert.equal(getNextClubCycleMonthKey(new Date('2026-12-05T12:00:00+01:00')), '2027-01');
  assert.equal(getClubCycleMonthKey(new Date('2027-01-04T23:59:00+01:00')), '2026-12');
  assert.equal(getNextClubCycleMonthKey(new Date('2027-01-04T23:59:00+01:00')), '2027-01');
  assert.equal(getClubCycleMonthKey(new Date('2027-01-05T00:10:00+01:00')), '2027-01');
  assert.equal(getNextClubCycleMonthKey(new Date('2027-01-05T00:10:00+01:00')), '2027-02');
});

test('computePaperBuddyMatches handles empty and single-user pools', () => {
  const empty = computePaperBuddyMatches({ signups: [] });
  assert.equal(empty.groups.length, 0);
  assert.equal(empty.unpaired.length, 0);

  const single = computePaperBuddyMatches({
    signups: [{ userId: 1, chapterId: 1, preferredBuddyId: null }],
  });
  assert.equal(single.groups.length, 0);
  assert.equal(single.unpaired.length, 1);
});

test('Mutual match locks in even when others unilaterally pick one of them', () => {
  const signups = [
    { userId: 1, chapterId: 1, preferredBuddyId: 2 },
    { userId: 2, chapterId: 1, preferredBuddyId: 1 },
    { userId: 3, chapterId: 2, preferredBuddyId: 2 }, // unilateral pick of 2
    { userId: 4, chapterId: 2, preferredBuddyId: 2 }, // unilateral pick of 2
  ];
  const { groups, unpaired } = computePaperBuddyMatches({ signups, rng: () => 0.42 });
  assert.equal(unpaired.length, 0);
  assert.equal(groups.length, 2);

  const mutualGroup = groups.find((g) => g.matchType === 'mutual');
  assert(mutualGroup, 'Expected mutual group for 1 & 2');
  assert.deepEqual(
    mutualGroup.members.map((m) => m.userId).sort((a, b) => a - b),
    [1, 2]
  );
  assert.equal(mutualGroup.chapterMatched, true);

  const randomGroup = groups.find((g) => g.matchType === 'random');
  assert(randomGroup, 'Expected random group for 3 & 4');
  assert.deepEqual(
    randomGroup.members.map((m) => m.userId).sort((a, b) => a - b),
    [3, 4]
  );
});

test('Odd number of signups forms a Golden Trio (3 members) with zero leftovers', () => {
  const signups = [
    { userId: 10, chapterId: 1, preferredBuddyId: 11 },
    { userId: 11, chapterId: 1, preferredBuddyId: 10 },
    { userId: 12, chapterId: 2, preferredBuddyId: null },
  ];
  const { groups, unpaired } = computePaperBuddyMatches({ signups, rng: () => 0.1 });
  assert.equal(unpaired.length, 0);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].matchType, 'golden_trio');
  assert.equal(groups[0].members.length, 3);
});

test('5 signups with 1 mutual pair creates 1 mutual pair + 1 Golden Trio', () => {
  const signups = [
    { userId: 1, chapterId: 1, preferredBuddyId: 2 },
    { userId: 2, chapterId: 1, preferredBuddyId: 1 },
    { userId: 3, chapterId: 2, preferredBuddyId: null },
    { userId: 4, chapterId: 2, preferredBuddyId: null },
    { userId: 5, chapterId: 3, preferredBuddyId: null },
  ];
  const { groups, unpaired } = computePaperBuddyMatches({ signups, rng: () => 0.25 });
  assert.equal(unpaired.length, 0);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].matchType, 'mutual');
  assert.equal(groups[0].members.length, 2);
  assert.equal(groups[1].matchType, 'golden_trio');
  assert.equal(groups[1].members.length, 3);
});

test('1-month repeat cooldown blocks consecutive mutual picks and avoids repeat random pairing', () => {
  const previousPairsMap = new Map([
    [1, new Set([2])],
    [2, new Set([1])],
    [3, new Set([4])],
    [4, new Set([3])],
  ]);
  const signups = [
    { userId: 1, chapterId: 1, preferredBuddyId: 2 }, // blocked by cooldown
    { userId: 2, chapterId: 1, preferredBuddyId: 1 }, // blocked by cooldown
    { userId: 3, chapterId: 2, preferredBuddyId: null },
    { userId: 4, chapterId: 2, preferredBuddyId: null },
  ];
  const { groups, unpaired } = computePaperBuddyMatches({
    signups,
    previousPairsMap,
    rng: () => 0.5,
  });
  assert.equal(unpaired.length, 0);
  assert.equal(groups.length, 2);
  for (const g of groups) {
    assert.equal(g.matchType, 'random');
    const ids = g.members.map((m) => m.userId).sort((a, b) => a - b);
    assert.notDeepEqual(ids, [1, 2], '1 & 2 must not be re-paired when other partners exist');
    assert.notDeepEqual(ids, [3, 4], '3 & 4 must not be re-paired when other partners exist');
  }
});

test('Random pool prioritizes same-chapter pairing', () => {
  const signups = [
    { userId: 1, chapterId: 1, preferredBuddyId: null },
    { userId: 2, chapterId: 2, preferredBuddyId: null },
    { userId: 3, chapterId: 1, preferredBuddyId: null },
    { userId: 4, chapterId: 2, preferredBuddyId: null },
  ];
  const { groups } = computePaperBuddyMatches({ signups, rng: () => 0.99 });
  assert.equal(groups.length, 2);
  for (const g of groups) {
    assert.equal(g.chapterMatched, true, 'Same-chapter members should pair together');
  }
});

test('Self-pick and non-opted-in pick fall back safely to random pool', () => {
  const signups = [
    { userId: 1, chapterId: 1, preferredBuddyId: 1 }, // self
    { userId: 2, chapterId: 1, preferredBuddyId: 999 }, // not opted in
  ];
  const { groups, unpaired } = computePaperBuddyMatches({ signups, rng: () => 0.1 });
  assert.equal(unpaired.length, 0);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].matchType, 'random');
});

test('Nigerian WhatsApp formatting & wa.me URL builder', () => {
  assert.equal(formatNigerianPhone('0803 123 4567'), '2348031234567');
  assert.equal(formatNigerianPhone('+234-803-123-4567'), '2348031234567');
  assert.equal(formatNigerianPhone('8031234567'), '2348031234567');
  assert.equal(formatNigerianPhone(''), null);
  assert.equal(formatNigerianPhone('abc'), null);

  const url = buildWhatsAppChatUrl('08031234567', 'Hello Paper Buddy!');
  assert.equal(url, 'https://wa.me/2348031234567?text=Hello%20Paper%20Buddy!');
  assert.equal(buildWhatsAppChatUrl('', 'Hello'), null);
});

test('Admin permission key synchronization for manage_treasury & clean copy', () => {
  const permFiles = [
    'schema.sql',
    'src/lib/auth/rbac.js',
    'src/lib/auth/adminGuard.js',
    'src/components/admin/tabs/AdminRoleModal.jsx',
    'src/components/admin/tabs/AdminMembersTab.jsx',
  ];
  for (const rel of permFiles) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert(content.includes('manage_treasury'), `Expected manage_treasury in ${rel}`);
  }

  for (const rel of [
    'src/app/dashboard/DashboardClient.js',
    'src/app/patron/PatronClient.jsx',
    'src/app/dashboard/review/ReviewClient.js',
    'src/components/patron/SoftPatronInvitation.jsx',
    'src/components/patron/SubtleCultureWhisper.jsx',
  ]) {
    const lines = fs.readFileSync(path.join(process.cwd(), rel), 'utf8').split('\n');
    lines.forEach((line, idx) => {
      if (/\/\/|\{\/\*|import |const |fetch\(|href=|reviewCount|isPoem/.test(line)) return;
      if (/\bcritiques?\b|\bdouble[- ]blind\b|\bInquisitors?\b/i.test(line)) {
        throw new Error(`Forbidden copy in ${rel}:${idx + 1} -> ${line.trim()}`);
      }
    });
  }
});

test('Thursday Townhall & Chapter Culture WhatsApp bot alerts + dwell route whitelist', () => {
  const thuTeaser = getTownhallAlert({ title: 'Book Salon', meetUrl: 'https://meet.google.com/abc-defg-hij', isFinalCall: false });
  assert(thuTeaser.includes('patron?tab=chapter'), 'Thursday Townhall teaser must include gentle Chapter Culture link');

  const thuGeneral = getThursdayGeneralTownhallReminder();
  assert(thuGeneral.includes('Townhall'), 'General Thursday reminder must mention Townhall');
  assert(thuGeneral.includes('patron?tab=chapter'), 'General Thursday reminder must mention Chapter Culture Fund');

  const authCfg = fs.readFileSync(path.join(process.cwd(), 'src/auth.config.js'), 'utf8');
  assert(authCfg.includes("'/api/analytics/dwell'"), 'auth.config.js must whitelist /api/analytics/dwell for non-member beacons');
});

test('Anthology defaults are month-accurate, cliché-free, and award laurels idempotently', () => {
  assert.equal(formatAnthologyMonthLabel('2026-11'), 'November 2026');
  const novMeta = getDefaultAnthologyMeta('2026-11');
  assert.equal(novMeta.displayTitle, 'November 2026 Living Anthology');
  assert(!novMeta.displayTitle.includes('October'));
  assert.deepEqual(findBannedCliches(novMeta.displayTitle), []);
  assert.deepEqual(findBannedCliches(novMeta.curatorForeword), []);
  assert.deepEqual(findBannedCliches(DEFAULT_PROSE_NOTE), []);
  assert.deepEqual(findBannedCliches(DEFAULT_POEM_NOTE), []);
  assert(buildEditorialVoiceRules().includes('STRICTLY FORBIDDEN WORDS'));

  // Idempotent leaf attribution: skips already-tagged [#43] and legacy untagged slot, awards new [#44]
  assert.deepEqual(
    filterUnrewardedLaurelSubmissions({
      existingDescriptions: ['Awarded for Poem Anthology Placement (2026-11) [#43]'],
      targetSubmissionIds: [43, 44],
    }),
    [44]
  );
  // Legacy backward compatibility (1 untagged entry already paid -> skip 1 entry on re-save)
  assert.deepEqual(
    filterUnrewardedLaurelSubmissions({
      existingDescriptions: ['Awarded for Short Story Anthology Placement (2026-10)'],
      targetSubmissionIds: [12],
    }),
    []
  );

  // Verify editorial files no longer embed banned AI fallback copy
  for (const rel of [
    'src/components/admin/AdminEditorialTab.jsx',
    'src/components/anthology/ShareableLaureateCard.jsx',
    'src/app/api/admin/anthology/publish/route.js',
  ]) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert(!/Words of Fire|masterclass|Exquisite cadence|evocative sentence craft|pulse of courage/i.test(content), `Unexpected stale cliché in ${rel}`);
  }
});

console.log(`\n🎉 ALL ${passed} UNIT & AUDIT TESTS PASSED!\n`);
