import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { requireAdminCapability } from '@/lib/auth/adminGuard';
import { sendEmail } from '@/lib/email';
import { getYearEndGeneralEmail } from '@/lib/emailTemplates';
import { getUser2026Stats, getUsers2026StatsBatch } from '@/lib/yearEnd/yearEndDb';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const EMAIL_BATCH_CONCURRENCY = 5;

export async function POST(request) {
  const guard = await requireAdminCapability('yearend');
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Invalid email request.' }, { status: 400 });
    }

    const mode = body.mode === 'batch' ? 'batch' : 'test';
    const parsedYear = parseInt(body.year ?? '2026', 10);
    const year = !isNaN(parsedYear) && parsedYear >= 2024 && parsedYear <= 2035 ? parsedYear : 2026;
    const campaignKey = `eoy_${year}_general`;
    const customCopy = {
      subject: String(body.subject || '').trim(),
      greetingLead: String(body.greetingLead || '').trim(),
      bodyParagraphs: String(body.bodyText || '')
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean),
      signOff: String(body.signOff || '').trim(),
      signature: String(body.signature || '').trim(),
    };

    // MODE 1: Send one safe preview email to the admin's inbox using their real yearly stats
    if (mode === 'test') {
      const targetEmail = String(body.testEmail || guard.context.email || '').trim().toLowerCase();
      if (!targetEmail || !targetEmail.includes('@')) {
        return NextResponse.json({ success: false, error: 'Please enter a valid test email.' }, { status: 400 });
      }

      const myStats = (await getUser2026Stats(guard.dbUser.id, year)) || {};
      const emailPayload = getYearEndGeneralEmail({
        userName: guard.dbUser.full_name || 'Founder',
        stats: myStats,
        customCopy,
        hasFounderNote: Boolean(myStats.hasFounderNote),
        year,
      });

      const res = await sendEmail({
        to: targetEmail,
        subject: `[TEST] ${emailPayload.subject}`,
        html: emailPayload.html,
      });

      if (!res) {
        return NextResponse.json(
          {
            success: false,
            error: 'Email provider did not confirm send. Check BREVO_API_KEY or RESEND_API_KEY.',
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        mode: 'test',
        sentTo: targetEmail,
        provider: res.provider,
      });
    }

    // MODE 2: Batched idempotent dispatch to remaining active, subscribed members
    const batchSize = Math.min(50, Math.max(1, parseInt(body.batchSize || '25', 10) || 25));
    const excludeUserIds = Array.isArray(body.excludeUserIds)
      ? body.excludeUserIds
          .map((id) => parseInt(id, 10))
          .filter((id) => Number.isInteger(id) && id > 0)
          .slice(0, 500)
      : [];

    async function fetchCampaignStats() {
      const row = await Database.queryOne(
        `SELECT
           (SELECT COUNT(*)::int FROM users WHERE COALESCE(membership_status, 'active') <> 'evicted' AND COALESCE(unsubscribed_from_reminders, FALSE) = FALSE AND email IS NOT NULL AND TRIM(email) <> '') AS total_eligible,
           (SELECT COUNT(*)::int FROM year_end_email_dispatches WHERE campaign_key = $1 AND status = 'sent') AS sent_count,
           (SELECT COUNT(*)::int FROM year_end_email_dispatches WHERE campaign_key = $1 AND status = 'failed') AS failed_count,
           (SELECT COUNT(*)::int FROM users u
             WHERE COALESCE(u.membership_status, 'active') <> 'evicted'
               AND COALESCE(u.unsubscribed_from_reminders, FALSE) = FALSE
               AND u.email IS NOT NULL AND TRIM(u.email) <> ''
               AND NOT EXISTS (
                 SELECT 1 FROM year_end_email_dispatches d
                 WHERE d.campaign_key = $1 AND d.user_id = u.id AND d.status = 'sent'
               )
           ) AS remaining_count`,
        [campaignKey]
      );
      return {
        campaignKey,
        totalEligible: Number(row?.total_eligible || 0),
        sentCount: Number(row?.sent_count || 0),
        failedCount: Number(row?.failed_count || 0),
        remainingCount: Number(row?.remaining_count || 0),
      };
    }

    const candidates = await Database.query(
      `SELECT u.id, u.full_name, u.email
       FROM users u
       WHERE COALESCE(u.membership_status, 'active') <> 'evicted'
         AND COALESCE(u.unsubscribed_from_reminders, FALSE) = FALSE
         AND u.email IS NOT NULL
         AND TRIM(u.email) <> ''
         AND NOT (u.id = ANY($3::int[]))
         AND NOT EXISTS (
           SELECT 1 FROM year_end_email_dispatches d
           WHERE d.campaign_key = $1
             AND d.user_id = u.id
             AND (d.status = 'sent' OR (d.status = 'sending' AND d.sent_at > NOW() - INTERVAL '5 minutes'))
         )
       ORDER BY u.id ASC
       LIMIT $2`,
      [campaignKey, batchSize, excludeUserIds]
    );

    if (candidates.length === 0) {
      const emailStats = await fetchCampaignStats();
      return NextResponse.json({
        success: true,
        mode: 'batch',
        sentThisBatch: 0,
        failedThisBatch: 0,
        failedUserIds: [],
        emailStats,
        message: 'Everyone eligible has already received this Year-End email!',
      });
    }

    // Atomically claim candidate rows with status = 'sending' BEFORE sending any email
    // so concurrent "Send Next Batch" clicks cannot double-email the same recipients.
    const candidateIds = candidates.map((m) => m.id);
    const claimedRows = await Database.query(
      `INSERT INTO year_end_email_dispatches (campaign_key, user_id, email, status, error_message, sent_at)
       SELECT $1, u.id, TRIM(u.email), 'sending', NULL, NOW()
       FROM users u
       WHERE u.id = ANY($2::int[])
       ORDER BY u.id ASC
       ON CONFLICT (campaign_key, user_id) DO UPDATE SET
         email = EXCLUDED.email,
         status = 'sending',
         error_message = NULL,
         sent_at = NOW()
       WHERE year_end_email_dispatches.status <> 'sent'
         AND NOT (
           year_end_email_dispatches.status = 'sending'
           AND year_end_email_dispatches.sent_at > NOW() - INTERVAL '5 minutes'
         )
       RETURNING user_id`,
      [campaignKey, candidateIds]
    );

    const claimedIdSet = new Set(claimedRows.map((r) => r.user_id));
    const recipients = candidates.filter((m) => claimedIdSet.has(m.id));

    if (recipients.length === 0) {
      const emailStats = await fetchCampaignStats();
      return NextResponse.json({
        success: true,
        mode: 'batch',
        sentThisBatch: 0,
        failedThisBatch: 0,
        failedUserIds: [],
        emailStats,
        message: 'Another batch is currently sending these emails — please check back in a moment.',
      });
    }

    // Fetch all recipient yearly stats in one CTE query instead of N+1 per-user lookups
    const statsByUserId = await getUsers2026StatsBatch(
      recipients.map((m) => m.id),
      year
    );

    let sentThisBatch = 0;
    let failedThisBatch = 0;
    const failedUserIds = [];
    let cursor = 0;

    async function processRecipient(member) {
      try {
        const stats = statsByUserId.get(member.id) || {};
        const emailPayload = getYearEndGeneralEmail({
          userName: member.full_name,
          stats,
          customCopy,
          hasFounderNote: Boolean(stats.hasFounderNote),
          year,
        });

        const res = await sendEmail({
          to: member.email.trim(),
          subject: emailPayload.subject,
          html: emailPayload.html,
        });

        if (res) {
          await Database.query(
            `UPDATE year_end_email_dispatches
             SET provider = $3,
                 message_id = $4,
                 status = 'sent',
                 error_message = NULL,
                 sent_at = NOW()
             WHERE campaign_key = $1 AND user_id = $2`,
            [campaignKey, member.id, res.provider || 'unknown', String(res.id || '')]
          );
          sentThisBatch++;
        } else {
          await Database.query(
            `UPDATE year_end_email_dispatches
             SET status = 'failed',
                 error_message = 'Provider returned null',
                 sent_at = NOW()
             WHERE campaign_key = $1 AND user_id = $2`,
            [campaignKey, member.id]
          );
          failedThisBatch++;
          failedUserIds.push(member.id);
        }
      } catch (memberErr) {
        failedThisBatch++;
        failedUserIds.push(member.id);
        await Database.query(
          `UPDATE year_end_email_dispatches
           SET status = 'failed',
               error_message = $3,
               sent_at = NOW()
           WHERE campaign_key = $1 AND user_id = $2`,
          [campaignKey, member.id, String(memberErr?.message || 'Unknown error').slice(0, 300)]
        ).catch(() => {});
      }
    }

    async function worker() {
      while (cursor < recipients.length) {
        const idx = cursor++;
        await processRecipient(recipients[idx]);
      }
    }

    const workerCount = Math.min(EMAIL_BATCH_CONCURRENCY, recipients.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    const emailStats = await fetchCampaignStats();

    return NextResponse.json({
      success: true,
      mode: 'batch',
      sentThisBatch,
      failedThisBatch,
      failedUserIds,
      emailStats,
    });
  } catch (err) {
    console.error('Admin year-end email send error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to dispatch year-end emails.' },
      { status: 500 }
    );
  }
}
