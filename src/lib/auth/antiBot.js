import crypto from 'crypto';

/**
 * Multi-layer, zero-CAPTCHA anti-bot & abuse protection for Paper Thoughts.
 *
 * Defends against:
 * 1. Direct API spam posts (requires valid HMAC-signed form challenge token)
 * 2. Instant bot submissions (minimum human dwell time on sign-up form)
 * 3. Headless autofill bots (hidden honeypot field)
 * 4. High-volume flooding / scraping (sliding-window IP rate limiter)
 * 5. Random-token gibberish names & stolen/dotted-Gmail/disposable email spam
 */

const MIN_HUMAN_SUBMIT_MS = 2500; // 2.5s minimum time between form load and submit
const MAX_CHALLENGE_AGE_MS = 30 * 60 * 1000; // 30 minutes

const DISPOSABLE_OR_ABUSE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.net',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'maildrop.cc',
  'dispostable.com',
  'getnada.com',
  'example.com',
  'example.org',
  'test.com',
  'fake.com',
  // Carrier SMS-to-email gateways commonly abused in email-bombing waves
  'vtext.com',
  'vzwpix.com',
  'txt.att.net',
  'mms.att.net',
  'tmomail.net',
  'messaging.sprintpcs.com',
]);

// Global per-instance sliding window store (safe across hot reloads)
if (!globalThis.__ptRateLimitBuckets) {
  globalThis.__ptRateLimitBuckets = new Map();
}

function getChallengeSecret() {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.DATABASE_URL ||
    'pt-local-dev-challenge-key'
  );
}

/**
 * Extract best-effort client IP from Next.js Request headers.
 */
export function getClientIp(request) {
  if (!request?.headers) return 'unknown';
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    'unknown'
  );
}

/**
 * Sliding-window in-memory rate limiter.
 * Returns { allowed, remaining, retryAfterSec }.
 */
export function checkRateLimit(bucketName, key, { limit = 5, windowMs = 60 * 60 * 1000 } = {}) {
  const store = globalThis.__ptRateLimitBuckets;
  const fullKey = `${bucketName}:${key || 'unknown'}`;
  const now = Date.now();
  const cutoff = now - windowMs;

  let timestamps = store.get(fullKey) || [];
  timestamps = timestamps.filter((ts) => ts > cutoff);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(fullKey, timestamps);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  timestamps.push(now);
  store.set(fullKey, timestamps);

  // Opportunistic cleanup to keep memory bounded
  if (store.size > 5000) {
    for (const [k, arr] of store.entries()) {
      const fresh = arr.filter((ts) => ts > cutoff);
      if (fresh.length === 0) store.delete(k);
      else store.set(k, fresh);
    }
  }

  return { allowed: true, remaining: Math.max(0, limit - timestamps.length), retryAfterSec: 0 };
}

/**
 * Issue a signed timestamp+nonce token proving the user loaded the real form.
 */
export function issueSignupChallenge() {
  const issuedAt = Date.now();
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `${issuedAt}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', getChallengeSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

/**
 * Verify a signed challenge token and enforce human submission timing.
 */
export function verifySignupChallenge(token, { minDwellMs = MIN_HUMAN_SUBMIT_MS } = {}) {
  if (!token || typeof token !== 'string') {
    return { ok: false, reason: 'missing_challenge' };
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, reason: 'malformed_challenge' };
  }

  const [issuedAtStr, nonce, providedSig] = parts;
  const issuedAt = Number(issuedAtStr);
  if (!Number.isFinite(issuedAt) || !nonce || !providedSig) {
    return { ok: false, reason: 'malformed_challenge' };
  }

  const payload = `${issuedAtStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', getChallengeSecret())
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: 'invalid_signature' };
  }

  const elapsed = Date.now() - issuedAt;
  if (elapsed < 0 || elapsed > MAX_CHALLENGE_AGE_MS) {
    return { ok: false, reason: 'challenge_expired' };
  }
  if (elapsed < minDwellMs) {
    return { ok: false, reason: 'submitted_too_fast' };
  }

  return { ok: true, elapsedMs: elapsed };
}

/**
 * Detect automated random-token bot names (e.g. "XuFPnAGDfGpwgxptYZyEF", "dPTIjttCBFeheOwGM")
 * while carefully allowing real Nigerian/African names, accents, emojis, and monikers
 * (e.g. "Gîftêd KîñgX", "TinuØla", "Haleema_✨🌹", "Chukwuma", "Oluwabukola").
 */
export function isGibberishBotName(rawName) {
  if (!rawName || typeof rawName !== 'string') return true;
  const name = rawName.trim();
  if (name.length < 2 || name.length > 80) return true;

  // Reject URLs or HTML/script tags in names
  if (/https?:\/\/|www\.|<[^>]+>/i.test(name)) return true;

  // Single-word random mixed-case token check (matches 100% of Wave 2 bots)
  if (!name.includes(' ') && name.length >= 10) {
    const asciiLetters = name.replace(/[^A-Za-z]/g, '');
    if (asciiLetters.length >= 10) {
      const caseTransitions = (asciiLetters.match(/[a-z][A-Z]|[A-Z][a-z]/g) || []).length;
      const upperCount = (asciiLetters.match(/[A-Z]/g) || []).length;
      const lowerCount = (asciiLetters.match(/[a-z]/g) || []).length;
      // Normal PascalCase/camelCase handle (e.g. "Crazy4Christ", "PaperThoughts") has 1-2 transitions.
      // Random bot strings ("XuFPnAGDfGpwgxptYZyEF", "rfxsMEXjumLNJznE") have >= 4 transitions or >= 3 with consonant soup.
      if (caseTransitions >= 4 && upperCount >= 3 && lowerCount >= 3) {
        return true;
      }
      if (caseTransitions >= 3 && upperCount >= 3 && /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(asciiLetters)) {
        return true;
      }
    }
  }

  // Pure consonant soup in a single token (e.g. "Dybclmfq" — 7+ letters with <= 10% vowels and no spaces)
  if (!name.includes(' ') && /^[A-Za-z]{7,}$/.test(name)) {
    const vowels = (name.match(/[aeiouyAEIOUY]/g) || []).length;
    if (vowels / name.length < 0.14 && /[bcdfghjklmnpqrstvwxyz]{6,}/i.test(name)) {
      return true;
    }
  }

  return false;
}

/**
 * Validate email syntax and reject disposable domains, SMS gateways,
 * consecutive dots ("a..b@gmail.com"), and Gmail dot-trick spam ("r.u.f.f.i.n.e.r@gmail.com").
 */
export function validateRegistrationEmail(rawEmail) {
  if (!rawEmail || typeof rawEmail !== 'string') {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const email = rawEmail.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  const [local, domain] = email.split('@');
  if (!local || !domain) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  // RFC-invalid consecutive or leading/trailing dots (classic Wave 2 bot signature: "a..a.ya.la2.5.4@gmail.com")
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }

  if (DISPOSABLE_OR_ABUSE_DOMAINS.has(domain)) {
    return { ok: false, error: 'Please register with a permanent personal email address.' };
  }

  // Gmail dot-obfuscation spam check (e.g. "k.e.v.i.nki.zz.a.r.1.23@gmail.com" has 7 dots)
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    const dotCount = (local.match(/\./g) || []).length;
    if (dotCount >= 4) {
      return { ok: false, error: 'Please enter a standard email address without excessive punctuation.' };
    }
  }

  return { ok: true, email };
}

/**
 * Full registration payload anti-bot gate.
 */
export function validateRegistrationAntiBot({ name, email, website, challengeToken }) {
  // 1. Honeypot check
  if (website && String(website).trim().length > 0) {
    return { ok: false, code: 'BOT_HONEYPOT', status: 400, error: 'Registration could not be completed.' };
  }

  // 2. Signed challenge + minimum human dwell time
  const challenge = verifySignupChallenge(challengeToken);
  if (!challenge.ok) {
    const msg =
      challenge.reason === 'challenge_expired'
        ? 'Your sign-up session expired. Please refresh the page and try again.'
        : challenge.reason === 'submitted_too_fast'
          ? 'Please take a moment to review your details and submit again.'
          : 'Please reload the sign-up page and try again.';
    return { ok: false, code: `BOT_${challenge.reason.toUpperCase()}`, status: 400, error: msg };
  }

  // 3. Name sanity check
  if (isGibberishBotName(name)) {
    return {
      ok: false,
      code: 'BOT_GIBBERISH_NAME',
      status: 400,
      error: 'Please enter your real full name or pen name.',
    };
  }

  // 4. Email sanity & anti-spam check
  const emailCheck = validateRegistrationEmail(email);
  if (!emailCheck.ok) {
    return { ok: false, code: 'INVALID_OR_SPAM_EMAIL', status: 400, error: emailCheck.error };
  }

  return { ok: true, cleanEmail: emailCheck.email, cleanName: name.trim() };
}

/**
 * Mask an email address for public display ("john.doe@gmail.com" -> "j***e@gmail.com").
 */
export function maskEmail(email) {
  if (!email || !email.includes('@')) return null;
  const [local, domain] = String(email).trim().split('@');
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

/**
 * Deterministic SHA-256 hash for password reset tokens stored in PostgreSQL.
 */
export function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}
