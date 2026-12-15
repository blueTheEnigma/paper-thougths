import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { Database } from '@/lib/db';
import { syncOrCreateUser, hasPermission } from '@/lib/permissions';
import {
  DEFAULT_POEM_NOTE,
  DEFAULT_PROSE_NOTE,
  filterUnrewardedLaurelSubmissions,
} from '@/lib/anthologyDefaults';

const SUPERADMIN_EMAILS = ['umorgan2001@gmail.com', 'paperthoughts01@gmail.com'];

/**
 * Reverts anthology_laurel +100 Leaves awards for a cycle and clears submission laurel
 * flags when a submission is no longer inducted in any other published issue.
 */
async function revertCycleLaurelRewards(client, issueId, monthYear) {
  const txRes = await client.query(
    `SELECT id, user_id, amount
     FROM leaf_transactions
     WHERE transaction_type = 'anthology_laurel' AND description LIKE $1`,
    [`%(${monthYear})%`]
  );

  const deductByUser = new Map();
  for (const tx of txRes.rows) {
    deductByUser.set(tx.user_id, (deductByUser.get(tx.user_id) || 0) + Number(tx.amount || 0));
  }

  for (const [userId, amount] of deductByUser.entries()) {
    await client.query(
      `UPDATE users
       SET spendable_leaves = GREATEST(0, spendable_leaves - $2),
           lifetime_leaves = GREATEST(0, lifetime_leaves - $2)
       WHERE id = $1`,
      [userId, amount]
    );
  }

  if (txRes.rows.length > 0) {
    const txIds = txRes.rows.map((r) => r.id);
    await client.query(`DELETE FROM leaf_transactions WHERE id = ANY($1::int[])`, [txIds]);
  }

  const entriesRes = await client.query(
    `SELECT submission_id FROM monthly_anthology_entries WHERE issue_id = $1`,
    [issueId]
  );

  for (const row of entriesRes.rows) {
    const stillPublishedElsewhere = await client.query(
      `SELECT 1 FROM monthly_anthology_entries e
       JOIN monthly_anthology_issues i ON i.id = e.issue_id
       WHERE e.submission_id = $1 AND i.published = TRUE AND i.id <> $2
       LIMIT 1`,
      [row.submission_id, issueId]
    );
    if (stillPublishedElsewhere.rows.length === 0) {
      await client.query(
        `UPDATE submissions SET has_laurel = FALSE, anthology_inducted = FALSE WHERE id = $1`,
        [row.submission_id]
      );
    }
  }

  return txRes.rows.length;
}

export async function POST(request) {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(clerkUser);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const email = (clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '').toLowerCase();
    const isSuperadmin = SUPERADMIN_EMAILS.includes(email);
    const canModerate = await hasPermission(clerkUser.id, 'moderate_submissions');

    if (!isSuperadmin && !canModerate) {
      return NextResponse.json({ success: false, error: 'Access denied: Insufficient privileges.' }, { status: 403 });
    }

    const body = await request.json();
    const {
      monthYear,
      displayTitle,
      curatorForeword,
      stories = [],
      poems = [],
      generalBookieUserId,
      generalBookieText,
      abujaBookieUserId,
      reviewOfTheMonthUserId,
      reviewOfTheMonthText,
      published,
      action: rawAction,
      revertRewards = true,
    } = body;

    const action = rawAction || (published === false ? 'save_draft' : 'publish');
    if (!['save_draft', 'publish', 'unpublish'].includes(action)) {
      return NextResponse.json({ success: false, error: `Unsupported action: ${action}` }, { status: 400 });
    }

    if (!monthYear) {
      return NextResponse.json({ success: false, error: 'Missing monthYear.' }, { status: 400 });
    }

    if (action === 'unpublish') {
      const result = await Database.transaction(async (client) => {
        const issueRes = await client.query(
          `UPDATE monthly_anthology_issues
           SET published = FALSE, published_at = NULL
           WHERE month_year = $1
           RETURNING id`,
          [monthYear]
        );
        if (issueRes.rows.length === 0) {
          throw new Error(`No anthology issue found for ${monthYear}.`);
        }
        const issueId = issueRes.rows[0].id;

        await client.query(
          `UPDATE monthly_leaderboard SET published = FALSE WHERE month_year = $1`,
          [monthYear]
        );

        let revertedTransactions = 0;
        if (revertRewards) {
          revertedTransactions = await revertCycleLaurelRewards(client, issueId, monthYear);
        }

        return { issueId, monthYear, published: false, revertedTransactions };
      });

      return NextResponse.json({
        success: true,
        message: `Anthology issue for ${monthYear} moved back to Draft.`,
        data: result,
      });
    }

    if (!displayTitle || !displayTitle.trim()) {
      return NextResponse.json({ success: false, error: 'Missing displayTitle.' }, { status: 400 });
    }

    const isPublishing = action === 'publish';

    const result = await Database.transaction(async (client) => {
      // 1. Upsert Monthly Anthology Issue (published = TRUE only on official publish)
      const issueRes = await client.query(
        `INSERT INTO monthly_anthology_issues (month_year, display_title, curator_foreword, published, published_at)
         VALUES ($1, $2, $3, $4, CASE WHEN $4 THEN NOW() ELSE NULL END)
         ON CONFLICT (month_year) DO UPDATE SET
           display_title = EXCLUDED.display_title,
           curator_foreword = EXCLUDED.curator_foreword,
           published = EXCLUDED.published,
           published_at = CASE
             WHEN EXCLUDED.published = FALSE THEN NULL
             WHEN monthly_anthology_issues.published = TRUE AND monthly_anthology_issues.published_at IS NOT NULL THEN monthly_anthology_issues.published_at
             ELSE NOW()
           END
         RETURNING id, published`,
        [monthYear, displayTitle.trim(), curatorForeword || '', isPublishing]
      );

      const issueId = issueRes.rows[0].id;

      // 2. Replace saved entries cleanly
      await client.query(`DELETE FROM monthly_anthology_entries WHERE issue_id = $1`, [issueId]);

      const entriesToInsert = [
        ...stories.map((s) => ({ ...s, category: 'story' })),
        ...poems.map((p) => ({ ...p, category: 'poem' })),
      ].filter((e) => e.submissionId && e.rank);

      const authorEntryGroups = new Map();

      for (const entry of entriesToInsert) {
        const subId = parseInt(entry.submissionId, 10);
        const rank = parseInt(entry.rank, 10);
        const defaultNote = entry.category === 'poem' ? DEFAULT_POEM_NOTE : DEFAULT_PROSE_NOTE;

        await client.query(
          `INSERT INTO monthly_anthology_entries (
             issue_id, submission_id, category, placement_rank, editor_citation, prize_amount
           ) VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            issueId,
            subId,
            entry.category,
            rank,
            entry.editorCitation || defaultNote,
            parseInt(entry.prizeAmount || 2000, 10),
          ]
        );

        if (isPublishing) {
          const subRes = await client.query(
            `UPDATE submissions
             SET has_laurel = TRUE, anthology_inducted = TRUE
             WHERE id = $1
             RETURNING id, author_id`,
            [subId]
          );

          const authorId = subRes.rows[0]?.author_id;
          if (authorId) {
            if (!authorEntryGroups.has(authorId)) {
              authorEntryGroups.set(authorId, []);
            }
            authorEntryGroups.get(authorId).push({ subId, category: entry.category });
          }
        }
      }

      // 3. Idempotent +100 Leaves award ONLY on official publish (never on Save Draft or repeated re-saves)
      let leavesAwardedCount = 0;
      if (isPublishing && authorEntryGroups.size > 0) {
        for (const [authorId, authorEntries] of authorEntryGroups.entries()) {
          const existingTxRes = await client.query(
            `SELECT description FROM leaf_transactions
             WHERE user_id = $1 AND transaction_type = 'anthology_laurel' AND description LIKE $2`,
            [authorId, `%(${monthYear})%`]
          );

          const unrewardedIds = filterUnrewardedLaurelSubmissions({
            existingDescriptions: existingTxRes.rows.map((r) => r.description),
            targetSubmissionIds: authorEntries.map((e) => e.subId),
          });

          const categoryBySubId = new Map(authorEntries.map((e) => [e.subId, e.category]));
          for (const subId of unrewardedIds) {
            const catLabel = categoryBySubId.get(subId) === 'poem' ? 'Poem' : 'Short Story';
            await client.query(
              `UPDATE users
               SET spendable_leaves = spendable_leaves + 100,
                   lifetime_leaves = lifetime_leaves + 100
               WHERE id = $1`,
              [authorId]
            );
            await client.query(
              `INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
               VALUES ($1, 100, 'anthology_laurel', $2)`,
              [authorId, `Awarded for ${catLabel} Anthology Placement (${monthYear}) [#${subId}]`]
            );
            leavesAwardedCount += 1;
          }
        }
      }

      // 4. Sync monthly_leaderboard (published flag mirrors anthology state)
      const cleanGeneralBookieId = (body.bookieUserId || generalBookieUserId)
        ? parseInt(body.bookieUserId || generalBookieUserId, 10)
        : null;
      const cleanAbujaBookieId = abujaBookieUserId ? parseInt(abujaBookieUserId, 10) : null;
      const cleanReviewerId = reviewOfTheMonthUserId ? parseInt(reviewOfTheMonthUserId, 10) : null;

      await client.query(
        `INSERT INTO monthly_leaderboard (
           month_year,
           general_bookie_user_id, general_bookie_text,
           abuja_bookie_user_id, abuja_bookie_text,
           review_of_the_month_user_id, review_of_the_month_text,
           published
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (month_year) DO UPDATE SET
           general_bookie_user_id = EXCLUDED.general_bookie_user_id,
           general_bookie_text = EXCLUDED.general_bookie_text,
           abuja_bookie_user_id = EXCLUDED.abuja_bookie_user_id,
           abuja_bookie_text = EXCLUDED.abuja_bookie_text,
           review_of_the_month_user_id = EXCLUDED.review_of_the_month_user_id,
           review_of_the_month_text = EXCLUDED.review_of_the_month_text,
           published = EXCLUDED.published,
           created_at = NOW()`,
        [
          monthYear,
          cleanGeneralBookieId,
          (body.bookieText || generalBookieText) || null,
          cleanAbujaBookieId,
          null,
          cleanReviewerId,
          reviewOfTheMonthText || null,
          isPublishing,
        ]
      );

      return { issueId, monthYear, published: isPublishing, leavesAwardedCount };
    });

    return NextResponse.json({
      success: true,
      message: isPublishing
        ? `Anthology issue for ${monthYear} published successfully.`
        : `Draft saved for ${monthYear} (hidden from members).`,
      data: result,
    });
  } catch (error) {
    console.error('Failed to process monthly anthology action:', error);
    return NextResponse.json({ success: false, error: error.message || 'Anthology update failed' }, { status: 500 });
  }
}
