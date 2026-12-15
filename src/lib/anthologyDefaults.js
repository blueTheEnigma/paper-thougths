/**
 * Shared human-first editorial defaults, month label formatting, and voice rules
 * for The Living Anthology (used by Jury AI prompts, Admin Editorial Desk, and Laureate Cards).
 */

export const DEFAULT_PROSE_NOTE =
  'Caught our attention early and held onto it all the way through—sharp pacing, a distinct voice, and a closing turn that lands cleanly.';

export const DEFAULT_POEM_NOTE =
  'Simple on the first pass, then the closing lines hit harder every time you come back to it.';

export const ANTHOLOGY_BANNED_CLICHES = [
  'pulsates',
  'meticulous',
  'evocative',
  'poignant',
  'masterclass',
  'tapestry',
  'symphony',
  'testament',
  'haunting',
  'unforgettable',
  'elevates',
  'resonates',
  'emotional truth',
  'unfiltered',
  'visceral',
  'tour de force',
  'immediacy',
  'quiet tension',
  'cadence',
  'noir',
];

/**
 * Formats a YYYY-MM cycle key (e.g. "2026-11") into a human month label ("November 2026").
 */
export function formatAnthologyMonthLabel(monthYear) {
  if (!monthYear || typeof monthYear !== 'string') return 'This Month';
  const trimmed = monthYear.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (!match) return trimmed;
  const year = parseInt(match[1], 10);
  const monthIdx = parseInt(match[2], 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return trimmed;
  }
  const date = new Date(year, monthIdx, 1);
  return date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

/**
 * Generates dynamic, month-accurate default issue metadata without hardcoded seasonal slogans.
 */
export function getDefaultAnthologyMeta(monthYear) {
  const monthLabel = formatAnthologyMonthLabel(monthYear);
  return {
    displayTitle: `${monthLabel} Living Anthology`,
    curatorForeword: `Here are the stories and poems that stayed with the room in ${monthLabel}—the pieces members kept bringing back up long after closing the tab.`,
  };
}

/**
 * Checks a block of editorial copy for overused AI literary-critic clichés.
 * Returns any matched banned phrases (case-insensitive).
 */
export function findBannedCliches(text) {
  if (!text || typeof text !== 'string') return [];
  const lower = text.toLowerCase();
  return ANTHOLOGY_BANNED_CLICHES.filter((phrase) => lower.includes(phrase));
}

/**
 * Shared system prompt guidelines ensuring Gemini writes like a human book-club editor,
 * not a formal literary critic or AI blurb generator.
 */
export function buildEditorialVoiceRules() {
  const bannedList = ANTHOLOGY_BANNED_CLICHES.map((w) => `"${w}"`).join(', ');
  return `VOICE & STYLE RULES (CRITICAL — READ CAREFULLY):
- Write like a sharp, warm book-club host talking to friends after finishing the batch—conversational, specific, grounded, never stiff or academic.
- Ground every note in ONE real, concrete detail from the actual piece (a line, scene, prop, time of night, setting, or shift in tone).
- Good example vibe: "Reads like a 2 a.m. voice note from a friend..." or "Hooks you with a dropped Granny Smith apple in the rain..."
- STRICTLY FORBIDDEN WORDS (never use any of these): ${bannedList}, "words of fire", "pulse of courage", "unmistakable pulse", "sentence craft", "rhythmic poise", "thematic arc".
- Keep each entry note to 1-2 short, natural sentences (under ~35 words). Do NOT stack multiple em-dashes or semicolons in a single sentence.`;
}

/**
 * Computes which submissionIds belonging to an author should receive the +100 Leaves laurel
 * reward on publish without double-crediting on re-saves or legacy (pre-tag) issues.
 *
 * @param {Object} params
 * @param {string[]} params.existingDescriptions Existing anthology_laurel transaction descriptions for this user & monthYear
 * @param {number[]} params.targetSubmissionIds Submission IDs for this author in the published issue
 * @returns {number[]} Submission IDs that have NOT yet been credited
 */
export function filterUnrewardedLaurelSubmissions({ existingDescriptions = [], targetSubmissionIds = [] }) {
  const taggedIds = new Set();
  let untaggedCount = 0;

  for (const desc of existingDescriptions) {
    const tagMatch = typeof desc === 'string' ? desc.match(/\[#(\d+)\]/) : null;
    if (tagMatch) {
      taggedIds.add(parseInt(tagMatch[1], 10));
    } else {
      untaggedCount += 1;
    }
  }

  const unrewarded = [];
  for (const rawId of targetSubmissionIds) {
    const subId = parseInt(rawId, 10);
    if (!Number.isFinite(subId) || taggedIds.has(subId)) continue;
    if (untaggedCount > 0) {
      // Legacy transaction already granted for an entry in this cycle before [#id] tags existed
      untaggedCount -= 1;
      continue;
    }
    taggedIds.add(subId);
    unrewarded.push(subId);
  }

  return unrewarded;
}
