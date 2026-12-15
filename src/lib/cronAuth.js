import crypto from 'crypto';

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Shared authentication and batch-cycle utilities for Vercel/external cron endpoints.
 * Fails closed in production if CRON_SECRET is missing (no hardcoded fallback).
 */
export function isCronAuthorized(request) {
  const isDev = process.env.NODE_ENV === 'development';
  if (isDev) return true;

  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    console.error('[CronAuth] CRON_SECRET is not set in production; denying cron invocation.');
    return false;
  }

  const { searchParams } = new URL(request.url);
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const querySecret = (searchParams.get('secret') || searchParams.get('key') || '').trim();

  return safeEqual(bearerToken, cronSecret) || safeEqual(querySecret, cronSecret);
}

export function getLastSaturdayStart(now = new Date()) {
  const currentDay = now.getUTCDay();
  let daysSinceSaturday = currentDay - 6;
  if (daysSinceSaturday < 0) {
    daysSinceSaturday += 7;
  }
  const lastSaturday = new Date(now);
  lastSaturday.setUTCDate(now.getUTCDate() - daysSinceSaturday);
  lastSaturday.setUTCHours(0, 0, 0, 0);
  return lastSaturday;
}
