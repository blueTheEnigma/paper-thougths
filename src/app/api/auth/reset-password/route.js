import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Database } from '@/lib/db';
import { sendEmail } from '@/lib/email';
import { checkRateLimit, getClientIp, hashResetToken } from '@/lib/auth/antiBot';

function getCanonicalOrigin(request) {
  const configured =
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL;
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return request.nextUrl.origin;
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit('auth_reset_password', ip, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many password reset attempts. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email, token, password } = body;

    // 1. Request Reset Flow (email only)
    if (email && !token && !password) {
      const targetEmail = String(email).trim().toLowerCase();

      const user = await Database.queryOne(
        `SELECT id, email, full_name FROM users WHERE LOWER(email) = $1`,
        [targetEmail]
      );

      if (!user) {
        // Generic success response prevents email enumeration
        return NextResponse.json({
          success: true,
          message: 'If this email is registered, a password setup link has been sent.',
        });
      }

      // Generate secure random token and store only its SHA-256 hash in PostgreSQL
      const rawResetToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = hashResetToken(rawResetToken);
      const resetTokenExpires = new Date(Date.now() + 3600000); // 1 hour

      await Database.query(
        `UPDATE users
         SET reset_token = $1, reset_token_expires = $2
         WHERE id = $3`,
        [hashedToken, resetTokenExpires, user.id]
      );

      const origin = getCanonicalOrigin(request);
      const resetUrl = `${origin}/auth/reset-password?token=${rawResetToken}`;

      const safeName = String(user.full_name || 'Member').replace(/[<>&"]/g, '');
      const emailHtml = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #4A0E0E;">Set Up Your Password</h2>
          <p>Hello ${safeName},</p>
          <p>We received a request to set up or reset the credentials password for your Paper Thoughts account. Use the button below to choose a new password:</p>
          <div style="margin: 24px 0;">
            <a href="${resetUrl}" style="background-color: #4A0E0E; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; font-weight: bold;">Set Up Password</a>
          </div>
          <p style="font-size: 12px; color: #666;">This link is valid for 1 hour. If you did not request this, you can safely ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #999;">Paper Thoughts - Zaria • Kaduna • Abuja</p>
        </div>
      `;

      await sendEmail({
        to: user.email,
        subject: 'Paper Thoughts - Password Setup / Reset Request',
        html: emailHtml,
      });

      return NextResponse.json({
        success: true,
        message: 'If this email is registered, a password setup link has been sent.',
      });
    }

    // 2. Perform Password Reset Flow (token + password)
    if (token && password) {
      if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
        return NextResponse.json(
          { success: false, error: 'Password must be between 6 and 128 characters long.' },
          { status: 400 }
        );
      }

      const hashedToken = hashResetToken(token);

      // Check hashed token first (with transitional plaintext fallback for any link issued right before deploy)
      const user = await Database.queryOne(
        `SELECT id FROM users
         WHERE (reset_token = $1 OR reset_token = $2)
           AND reset_token_expires > NOW()`,
        [hashedToken, String(token)]
      );

      if (!user) {
        return NextResponse.json(
          { success: false, error: 'Password reset link is invalid or has expired.' },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);

      await Database.query(
        `UPDATE users
         SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL
         WHERE id = $2`,
        [passwordHash, user.id]
      );

      return NextResponse.json({
        success: true,
        message: 'Password has been set successfully. You can now log in.',
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid parameters.' }, { status: 400 });
  } catch (error) {
    console.error('Password reset endpoint failure:', error);
    return NextResponse.json(
      { success: false, error: 'Unable to process password reset request.' },
      { status: 500 }
    );
  }
}
