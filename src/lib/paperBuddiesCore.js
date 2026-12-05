/**
 * Pure Paper Buddies Matching Engine & Cycle Month Helpers
 * Zero database/network dependencies so matching & edge cases can be unit-tested deterministically.
 */

export const PAPER_BUDDY_COMPLETION_BONUS_LEAVES = 25;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Return current calendar YYYY-MM in Africa/Lagos timezone.
 */
export function getMonthKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  return `${year}-${month}`;
}

/**
 * Return Paper Thoughts reading/club cycle YYYY-MM aligned to the 5th of each month
 * (Africa/Lagos timezone). Days 1–4 belong to the previous month's cycle until the
 * 5th when new BOTM, Monthly Honors, and Paper Buddies roll over.
 */
export function getClubCycleMonthKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
  const calKey = `${year}-${month}`;

  return day <= 4 ? addMonthsToKey(calKey, -1) : calKey;
}

/**
 * Return the next upcoming club cycle YYYY-MM (aligned to the 5th rollover).
 */
export function getNextClubCycleMonthKey(date = new Date()) {
  return addMonthsToKey(getClubCycleMonthKey(date), 1);
}

/**
 * Shift a YYYY-MM month key by `delta` months (e.g. +1 or -1).
 */
export function addMonthsToKey(monthKey, delta) {
  const [yStr, mStr] = String(monthKey).split('-');
  const year = parseInt(yStr, 10);
  const month = parseInt(mStr, 10);
  if (!Number.isInteger(year) || !Number.isInteger(month)) {
    throw new Error(`Invalid monthKey: ${monthKey}`);
  }
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  const newYear = d.getUTCFullYear();
  const newMonth = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${newYear}-${newMonth}`;
}

export function getNextMonthKey(date = new Date()) {
  return addMonthsToKey(getMonthKey(date), 1);
}

export function getPreviousMonthKey(monthKey) {
  return addMonthsToKey(monthKey, -1);
}

/**
 * Format '2027-01' -> 'January 2027'
 */
export function formatMonthLabel(monthKey) {
  const [yStr, mStr] = String(monthKey || '').split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;
  if (!Number.isInteger(year) || monthIdx < 0 || monthIdx > 11) {
    return monthKey || '';
  }
  return `${MONTH_NAMES[monthIdx]} ${year}`;
}

/**
 * Fisher-Yates shuffle returning a new array.
 */
function shuffleArray(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Compute Paper Buddy pairs and any Golden Trio from opted-in signups.
 *
 * Rules:
 * 1. Mutual Consent First: If A picked B and B picked A (and neither was paired
 *    with the other in the immediately preceding month), lock them in as 'mutual',
 *    even if other members unilaterally picked A or B.
 * 2. Serendipity Pool: All remaining members (including one-way/contested picks)
 *    are shuffled and paired randomly with same-chapter preference (+10) and
 *    immediate-repeat avoidance (-20).
 * 3. Golden Trio Fallback: If an odd number of readers remain, the leftover
 *    reader joins the last random pair (or last mutual pair if no random pair
 *    exists) as a 'golden_trio'.
 */
export function computePaperBuddyMatches({
  signups = [],
  previousPairsMap = new Map(),
  rng = Math.random,
}) {
  const signupMap = new Map();
  for (const s of signups) {
    if (!s || !s.userId) continue;
    if (!signupMap.has(s.userId)) {
      signupMap.set(s.userId, {
        ...s,
        chapterId: s.chapterId ? Number(s.chapterId) : null,
        preferredBuddyId: s.preferredBuddyId ? Number(s.preferredBuddyId) : null,
      });
    }
  }

  const uniqueSignups = Array.from(signupMap.values());
  if (uniqueSignups.length === 0) {
    return { groups: [], unpaired: [] };
  }
  if (uniqueSignups.length === 1) {
    return { groups: [], unpaired: uniqueSignups };
  }

  const wasPairedLastMonth = (u1, u2) => {
    const prevSet = previousPairsMap.get(u1);
    return Boolean(prevSet && prevSet.has(u2));
  };

  for (const s of uniqueSignups) {
    const pick = s.preferredBuddyId;
    const isValid =
      pick &&
      pick !== s.userId &&
      signupMap.has(pick) &&
      !wasPairedLastMonth(s.userId, pick);
    s.validPick = isValid ? pick : null;
  }

  const matchedIds = new Set();
  const groups = [];

  // Phase 1: Lock in mutual picks first
  for (const s of uniqueSignups) {
    if (matchedIds.has(s.userId) || !s.validPick) continue;
    const partner = signupMap.get(s.validPick);
    if (!partner || matchedIds.has(partner.userId)) continue;
    if (partner.validPick === s.userId) {
      matchedIds.add(s.userId);
      matchedIds.add(partner.userId);
      groups.push({
        matchType: 'mutual',
        members: [s, partner],
        chapterMatched: Boolean(s.chapterId && s.chapterId === partner.chapterId),
      });
    }
  }

  // Phase 2: Shuffle remaining members into chapter-weighted random pool
  const remaining = shuffleArray(
    uniqueSignups.filter((s) => !matchedIds.has(s.userId)),
    rng
  );

  while (remaining.length >= 2) {
    const first = remaining.shift();
    let bestIdx = 0;
    let bestScore = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      let score = 0;
      if (first.chapterId && candidate.chapterId && first.chapterId === candidate.chapterId) {
        score += 10;
      }
      if (wasPairedLastMonth(first.userId, candidate.userId)) {
        score -= 20;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const [partner] = remaining.splice(bestIdx, 1);
    groups.push({
      matchType: 'random',
      members: [first, partner],
      chapterMatched: Boolean(first.chapterId && first.chapterId === partner.chapterId),
    });
  }

  // Phase 3: Golden Trio fallback if 1 reader remains
  if (remaining.length === 1 && groups.length > 0) {
    const leftover = remaining.pop();
    let targetGroup = null;
    for (let i = groups.length - 1; i >= 0; i--) {
      if (groups[i].matchType === 'random') {
        targetGroup = groups[i];
        break;
      }
    }
    if (!targetGroup) {
      targetGroup = groups[groups.length - 1];
    }
    targetGroup.members.push(leftover);
    targetGroup.matchType = 'golden_trio';
    const firstChapter = targetGroup.members[0]?.chapterId;
    targetGroup.chapterMatched = Boolean(
      firstChapter && targetGroup.members.every((m) => m.chapterId === firstChapter)
    );
  }

  return { groups, unpaired: remaining };
}
