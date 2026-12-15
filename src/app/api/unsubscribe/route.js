import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { syncOrCreateUser } from '@/lib/permissions';
import { checkRateLimit, getClientIp } from '@/lib/auth/antiBot';
import { escapeHtml, verifyUnsubscribeToken } from '@/lib/auth/unsubscribeToken';

function renderHtmlPage({ title, heading, bodyHtml }) {
  return new Response(
    `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title>${escapeHtml(title)}</title>
      </head>
      <body style="margin: 0; padding: 40px 20px; background-color: #120308; font-family: 'Georgia', serif; color: #FAF7F2; text-align: center;">
        <div style="max-width: 500px; margin: 40px auto; background-color: #20070e; border: 1px solid rgba(201, 106, 66, 0.4); border-radius: 24px; padding: 40px 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
          <div style="font-size: 32px; margin-bottom: 12px;">🕯️</div>
          <h1 style="font-size: 24px; margin: 0 0 12px 0; color: #FBF7EE;">${escapeHtml(heading)}</h1>
          ${bodyHtml}
          <a href="https://www.paperthoughts.org/dashboard" style="display: inline-block; padding: 12px 28px; background: #c96a42; color: #FAF7F2; text-decoration: none; font-size: 13px; font-weight: bold; border-radius: 12px; text-transform: uppercase; letter-spacing: 1px;">
            Return to Dashboard →
          </a>
        </div>
      </body>
    </html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    }
  );
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const rawEmail = (searchParams.get('email') || '').trim().toLowerCase();
  const token = searchParams.get('token');

  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail)) {
    return renderHtmlPage({
      title: 'Unsubscribe Error - Paper Thoughts',
      heading: 'Invalid Unsubscribe Link',
      bodyHtml: `<p style="font-size: 14px; line-height: 1.6; color: #F2A98A; margin-bottom: 25px;">No valid email address was specified. Please manage notifications from your dashboard.</p>`,
    });
  }

  // If a signed token is supplied, enforce strict HMAC verification
  if (token) {
    if (!verifyUnsubscribeToken(rawEmail, token)) {
      return renderHtmlPage({
        title: 'Invalid Link - Paper Thoughts',
        heading: 'Invalid Unsubscribe Token',
        bodyHtml: `<p style="font-size: 14px; line-height: 1.6; color: #F2A98A; margin-bottom: 25px;">This unsubscribe link could not be verified. Please manage your preferences directly from your Sanctuary Dashboard.</p>`,
      });
    }
  } else {
    // Legacy unsigned email link fallback: strictly rate-limit by IP to prevent mass unsubscribing
    const ip = getClientIp(request);
    const rate = checkRateLimit('legacy_unsub_get', ip, {
      limit: 10,
      windowMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return new Response('Too many requests. Please try again later.', { status: 429 });
    }
  }

  await Database.query(
    `UPDATE users
     SET unsubscribed_from_reminders = TRUE
     WHERE LOWER(email) = LOWER($1)`,
    [rawEmail]
  );

  const safeEmail = escapeHtml(rawEmail);
  return renderHtmlPage({
    title: 'Unsubscribed - Paper Thoughts Sanctuary',
    heading: 'You Have Been Unsubscribed',
    bodyHtml: `<p style="font-size: 14px; line-height: 1.6; color: #F2A98A; margin-bottom: 25px;">
      You will no longer receive automated reminder or marketing calls at <strong>${safeEmail}</strong>.
      Your writing, milestone tokens, and Sanctuary standing remain intact.
    </p>`,
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { email, token } = body;

    // Path A: Signed one-click token (no session required)
    if (email && token) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (!verifyUnsubscribeToken(cleanEmail, token)) {
        return NextResponse.json({ success: false, error: 'Invalid unsubscribe token.' }, { status: 403 });
      }
      await Database.query(
        `UPDATE users SET unsubscribed_from_reminders = TRUE WHERE LOWER(email) = LOWER($1)`,
        [cleanEmail]
      );
      return NextResponse.json({
        success: true,
        message: 'Successfully unsubscribed from automated reminders',
      });
    }

    // Path B: Authenticated member toggling their own reminder preference
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(sessionUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    await Database.query(
      `UPDATE users SET unsubscribed_from_reminders = TRUE WHERE id = $1`,
      [dbUser.id]
    );

    return NextResponse.json({
      success: true,
      message: 'Successfully unsubscribed from automated reminders',
    });
  } catch (err) {
    console.error('POST /api/unsubscribe error:', err);
    return NextResponse.json({ success: false, error: 'Unable to update preference' }, { status: 500 });
  }
}
