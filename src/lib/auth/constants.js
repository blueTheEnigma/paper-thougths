/**
 * Canonical authentication & identity constants for Paper Thoughts.
 */

export const RESERVED_ALIASES = new Set([
  'admin',
  'administrator',
  'paperthoughts',
  'pt',
  'moderator',
  'system',
  'sanctuary',
  'crucible',
  'herald',
  'bookie',
  'official',
  'support',
  'bot',
  'root',
  'help',
  'api',
  'dashboard',
  'archive',
  'roundtable',
]);

const DEFAULT_SUPERADMIN_EMAILS = [
  'umorgan2001@gmail.com',
  'paperthoughts01@gmail.com',
];

export function getSuperadminEmails() {
  const envEmail = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
  const list = new Set(DEFAULT_SUPERADMIN_EMAILS);
  if (envEmail) list.add(envEmail);
  return Array.from(list);
}

export function isSuperadminEmail(email) {
  if (!email) return false;
  return getSuperadminEmails().includes(String(email).trim().toLowerCase());
}
