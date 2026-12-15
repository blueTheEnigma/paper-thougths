import crypto from 'crypto';

function getUnsubscribeSecret() {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.CRON_SECRET ||
    'pt-local-unsub-secret'
  );
}

/**
 * Generate a deterministic HMAC-SHA256 token authorizing one-click unsubscribe for `email`.
 */
export function signUnsubscribeToken(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return '';
  return crypto
    .createHmac('sha256', getUnsubscribeSecret())
    .update(`pt-unsub:${clean}`)
    .digest('base64url');
}

/**
 * Timing-safe verification of a signed unsubscribe token.
 */
export function verifyUnsubscribeToken(email, token) {
  if (!email || !token || typeof token !== 'string') return false;
  const expected = signUnsubscribeToken(email);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Strict HTML entity escaper to eliminate reflected XSS in HTML responses and emails.
 */
export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
