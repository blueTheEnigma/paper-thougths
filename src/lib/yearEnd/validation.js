import { ALL_SURVEY_QUESTIONS } from './surveyConfig.js';

export function cleanStr(val, maxLen = 1500) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function cleanArray(val, allowedOptions, allowOther = false) {
  if (!Array.isArray(val)) return [];
  const allowed = new Set(allowedOptions || []);
  if (allowOther) allowed.add('Other');
  const seen = new Set();
  const out = [];
  for (const item of val) {
    if (typeof item === 'string' && allowed.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

/**
 * Strict positive integer parser for route IDs & numeric params.
 * Rejects partial numbers ("12abc"), floats, zero, and negatives.
 */
export function parsePositiveInt(val) {
  const str = String(val ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

/**
 * Resolve stored identity & anonymity flag for both logged-in members and guests:
 * - Logged-in member (`dbUser`): honors `body.isAnonymous`; when true, strips both
 *   `storedUserId` and `respondentLabel` strictly to null.
 * - Guest (`!dbUser`): preserves optional Q1 `respondent_label`; marks `isAnonymous = true`
 *   only when the guest left Q1 blank. `storedUserId` is always null.
 */
export function resolveSurveyIdentity({ body, dbUser }) {
  const rawAnswers = body?.answers && typeof body.answers === 'object' ? body.answers : {};
  const label = cleanStr(rawAnswers.respondent_label, 180) || null;

  if (dbUser && dbUser.id) {
    const isAnonymous = Boolean(body?.isAnonymous);
    return {
      isAnonymous,
      storedUserId: isAnonymous ? null : dbUser.id,
      respondentLabel: isAnonymous ? null : label,
    };
  }

  return {
    isAnonymous: !label,
    storedUserId: null,
    respondentLabel: label,
  };
}

/**
 * Pure validator & sanitizer for the Year-End Check-In & 2027 Reset survey payload.
 */
export function validateYearEndSurveySubmission({ body, dbUser = null }) {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 400, error: 'Invalid survey payload.' };
  }

  const rawAnswers = body.answers && typeof body.answers === 'object' ? body.answers : {};
  const qById = Object.fromEntries(ALL_SURVEY_QUESTIONS.map((q) => [q.id, q]));

  // Q2: location (required single)
  const location = cleanStr(rawAnswers.location, 80);
  if (!qById.location.options.includes(location)) {
    return {
      ok: false,
      status: 400,
      error: 'Please let us know where you are based right now (Q2).',
    };
  }

  // Q3: activity_level (required single)
  const activityLevel = cleanStr(rawAnswers.activity_level, 80);
  if (!qById.activity_level.options.includes(activityLevel)) {
    return {
      ok: false,
      status: 400,
      error: 'Please tell us how active you were in 2026 (Q3).',
    };
  }

  const sanitized = {};

  // Q4 - Q7: required multi-select with optional 'Other'
  for (const qId of ['botm_blockers', 'writing_blockers', 'review_blockers', 'townhall_take']) {
    const q = qById[qId];
    const picks = cleanArray(rawAnswers[qId], q.options, q.hasOther);
    const otherText = cleanStr(rawAnswers[`${qId}_other`], 400);

    if (picks.length === 0) {
      return {
        ok: false,
        status: 400,
        error: `Please pick at least one option for Question ${q.number}.`,
      };
    }

    if (picks.includes('Other') && !otherText) {
      return {
        ok: false,
        status: 400,
        error: `Please tell us a quick word in the "Other" box for Question ${q.number}.`,
      };
    }

    sanitized[qId] = picks;
    if (picks.includes('Other') && otherText) {
      sanitized[`${qId}_other`] = otherText;
    }
  }

  // Q8: reminders_helpfulness (required single)
  const reminders = cleanStr(rawAnswers.reminders_helpfulness, 120);
  if (!qById.reminders_helpfulness.options.includes(reminders)) {
    return {
      ok: false,
      status: 400,
      error: 'Please answer Question 8 about reminders.',
    };
  }
  sanitized.reminders_helpfulness = reminders;

  // Q9: community_vibe (required single + optional Other)
  const vibe = cleanStr(rawAnswers.community_vibe, 120);
  const vibeOther = cleanStr(rawAnswers.community_vibe_other, 400);
  const vibeAllowed = [...qById.community_vibe.options, 'Other'];
  if (!vibeAllowed.includes(vibe)) {
    return {
      ok: false,
      status: 400,
      error: 'Please answer Question 9 about the community vibe.',
    };
  }
  if (vibe === 'Other' && !vibeOther) {
    return {
      ok: false,
      status: 400,
      error: 'Please tell us a quick word in the "Other" box for Question 9.',
    };
  }
  sanitized.community_vibe = vibe;
  if (vibe === 'Other' && vibeOther) {
    sanitized.community_vibe_other = vibeOther;
  }

  // Q10: physical_meetups (required single)
  const meetups = cleanStr(rawAnswers.physical_meetups, 120);
  if (!qById.physical_meetups.options.includes(meetups)) {
    return {
      ok: false,
      status: 400,
      error: 'Please answer Question 10 about physical meetups.',
    };
  }
  sanitized.physical_meetups = meetups;

  // Q11: formats_2027 (optional multi, max 3; never auto-push 'Other' from stale text)
  const q11 = qById.formats_2027;
  const formatsPicks = cleanArray(rawAnswers.formats_2027, q11.options, true);
  const formatsOther = cleanStr(rawAnswers.formats_2027_other, 400);
  if (formatsPicks.length > 3) {
    return {
      ok: false,
      status: 400,
      error: 'Please pick up to 3 formats for Question 11.',
    };
  }
  sanitized.formats_2027 = formatsPicks;
  if (formatsPicks.includes('Other') && formatsOther) {
    sanitized.formats_2027_other = formatsOther;
  }

  // Q12 & Q13: optional free-text reflections
  const keepDoing = cleanStr(rawAnswers.keep_doing, 2500);
  const fixFor2027 = cleanStr(rawAnswers.fix_for_2027, 2500);
  if (keepDoing) sanitized.keep_doing = keepDoing;
  if (fixFor2027) sanitized.fix_for_2027 = fixFor2027;

  const { isAnonymous, storedUserId, respondentLabel } = resolveSurveyIdentity({ body, dbUser });

  return {
    ok: true,
    location,
    activityLevel,
    sanitized,
    isAnonymous,
    storedUserId,
    respondentLabel,
  };
}
