import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Database } from '@/lib/db';
import {
  checkRateLimit,
  getClientIp,
  validateRegistrationAntiBot,
} from '@/lib/auth/antiBot';

export async function POST(request) {
  try {
    // 1. IP-level sliding-window rate limit (5 registrations / hour per IP)
    const ip = getClientIp(request);
    const rate = checkRateLimit('auth_register', ip, {
      limit: 5,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too many registration attempts from your network. Please try again later.',
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { name, email, password, referral, website, challengeToken } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: 'Name, email, and password are required.' },
        { status: 400 }
      );
    }

    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { success: false, error: 'Password must be between 6 and 128 characters long.' },
        { status: 400 }
      );
    }

    // 2. Multi-layer anti-bot & payload integrity gate
    const botCheck = validateRegistrationAntiBot({
      name,
      email,
      website,
      challengeToken,
    });
    if (!botCheck.ok) {
      console.warn(`[AUTH_REGISTER_BLOCKED] code=${botCheck.code} ip=${ip}`);
      return NextResponse.json(
        { success: false, error: botCheck.error, code: botCheck.code },
        { status: botCheck.status }
      );
    }

    const { cleanEmail, cleanName } = botCheck;

    // 3. Check if user already exists (NEVER allow overwriting password on an existing account!)
    const existingUser = await Database.queryOne(
      `SELECT id, password_hash FROM users WHERE LOWER(email) = $1`,
      [cleanEmail]
    );

    if (existingUser) {
      if (existingUser.password_hash) {
        return NextResponse.json(
          { success: false, error: 'This email is already registered. Please log in instead.' },
          { status: 409 }
        );
      }

      // Existing Google OAuth or legacy migrated user with no password:
      // Direct them through verified email Password Reset or Google Sign-In instead of taking over the account.
      return NextResponse.json(
        {
          success: false,
          code: 'USE_PASSWORD_RESET',
          error:
            'An account with this email already exists. Please sign in with Google or use Forgot Password to set up a credentials password.',
        },
        { status: 409 }
      );
    }

    // 4. Hash the password for the new user
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Create user + LK-ID in a single transaction.
    // Note: Referral milestone tokens are awarded upon onboarding completion (/api/me/onboard)
    // so incomplete or automated sign-ups cannot farm referral tokens.
    const newUser = await Database.transaction(async (client) => {
      let referrerId = null;
      if (referral && typeof referral === 'string') {
        const cleanRef = referral.replace(/^@+/, '').trim();
        if (cleanRef) {
          const refRes = await client.query(
            `SELECT id FROM users
             WHERE UPPER(lk_id) = UPPER($1) OR LOWER(alias) = LOWER($1)
             LIMIT 1`,
            [cleanRef]
          );
          if (refRes.rows.length > 0) {
            referrerId = refRes.rows[0].id;
          }
        }
      }

      const userRes = await client.query(
        `INSERT INTO users (email, full_name, password_hash, onboarded, referred_by_id)
         VALUES ($1, $2, $3, FALSE, $4)
         RETURNING id`,
        [cleanEmail, cleanName, hashedPassword, referrerId]
      );

      const newUserId = userRes.rows[0].id;
      const year = new Date().getFullYear();
      const lkId = `LK-${year}-${1000 + newUserId}`;

      const updatedRes = await client.query(
        `UPDATE users
         SET lk_id = $1
         WHERE id = $2
         RETURNING id, email, lk_id`,
        [lkId, newUserId]
      );

      return updatedRes.rows[0];
    });

    console.log('Created new credential user with LK-ID:', newUser.email, newUser.lk_id);

    return NextResponse.json({
      success: true,
      message: 'Account created successfully! Redirecting to login...',
    });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { success: false, error: 'An error occurred during registration. Please try again.' },
      { status: 500 }
    );
  }
}
