import { NextResponse } from 'next/server';
import { issueSignupChallenge } from '@/lib/auth/antiBot';

export const dynamic = 'force-dynamic';

/**
 * Issues a short-lived HMAC-signed timestamp token for the registration form.
 * Blocks raw POST spam bots and sub-second automated submissions without CAPTCHA friction.
 */
export async function GET() {
  const token = issueSignupChallenge();
  return NextResponse.json(
    { success: true, token },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
