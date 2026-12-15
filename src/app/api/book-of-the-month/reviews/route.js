import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { syncOrCreateUser } from '@/lib/permissions';
import {
  ensurePaperBuddiesSchema,
  isUserAccountActiveForBuddies,
  recordBuddyBotmCompletion,
} from '@/lib/paperBuddies';
import { formatMonthLabel, getNextClubCycleMonthKey } from '@/lib/paperBuddiesCore';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookIdStr = searchParams.get('bookId');

    if (!bookIdStr) {
      return NextResponse.json({ success: false, error: 'Missing bookId parameter.' }, { status: 400 });
    }

    const bookId = parseInt(bookIdStr, 10);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid bookId parameter.' }, { status: 400 });
    }

    const reviews = await Database.query(`
      SELECT r.id, r.user_id as "userId", r.rating, r.review_text as "reviewText", r.is_finished as "isFinished",
             r.is_bookie as "isBookie", r.created_at as "createdAt",
             u.full_name as "reviewerName", c.name as "chapterName",
             u.lifetime_leaves as "lifetimeLeaves", u.avatar_url as "avatarUrl", u.reader_archetype as "archetype"
      FROM book_of_the_month_reviews r
      JOIN users u ON u.id = r.user_id
      LEFT JOIN chapters c ON c.id = u.chapter_id
      WHERE r.book_of_the_month_id = $1
      ORDER BY r.is_bookie DESC, r.created_at DESC
    `, [bookId]);

    return NextResponse.json({ success: true, reviews });
  } catch (error) {
    console.error('Failed to fetch book reviews:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch reviews.' }, { status: 500 });
  }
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

    const body = await request.json();
    const { bookId, rating, reviewText, isFinished } = body;

    const parsedBookId = parseInt(bookId, 10);
    const parsedRating = parseInt(rating, 10);

    if (!parsedBookId || !parsedRating || !reviewText) {
      return NextResponse.json({ success: false, error: 'Missing required review fields.' }, { status: 400 });
    }

    if (parsedRating < 1 || parsedRating > 5) {
      return NextResponse.json({ success: false, error: 'Rating must be between 1 and 5.' }, { status: 400 });
    }

    // 1. Fetch book of the month details to verify stream chapter
    const book = await Database.queryOne(`
      SELECT id, title, chapter_id as "chapterId", active
      FROM book_of_the_month
      WHERE id = $1
    `, [parsedBookId]);

    if (!book) {
      return NextResponse.json({ success: false, error: 'Book of the Month not found.' }, { status: 404 });
    }

    if (isFinished === true) {
      await ensurePaperBuddiesSchema();
    }

    // 2. Insert review and process rewards atomically with row lock on book_of_the_month
    const result = await Database.transaction(async (client) => {
      // Lock the BOTM row to serialize Bookie-of-the-Month crown eligibility & prevent double reviews
      await client.query(
        `SELECT id FROM book_of_the_month WHERE id = $1 FOR UPDATE`,
        [parsedBookId]
      );

      const existingReview = await client.query(
        `SELECT id FROM book_of_the_month_reviews
         WHERE book_of_the_month_id = $1 AND user_id = $2`,
        [parsedBookId, dbUser.id]
      );
      if (existingReview.rows.length > 0) {
        throw new Error('ALREADY_REVIEWED:You have already reviewed this Book of the Month.');
      }

      // Check if there is already a finished review for this book (to determine Bookie eligibility)
      let isFirstBookie = false;
      if (isFinished === true) {
        const hasBookie = await client.query(
          `SELECT 1 FROM book_of_the_month_reviews
           WHERE book_of_the_month_id = $1 AND is_finished = TRUE AND is_bookie = TRUE
           LIMIT 1`,
          [parsedBookId]
        );

        if (hasBookie.rows.length === 0) {
          isFirstBookie = true;
        }
      }

      // Insert review
      const reviewRes = await client.query(`
        INSERT INTO book_of_the_month_reviews (book_of_the_month_id, user_id, rating, review_text, is_finished, is_bookie)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id, rating, review_text as "reviewText", is_finished as "isFinished", is_bookie as "isBookie", created_at as "createdAt"
      `, [parsedBookId, dbUser.id, parsedRating, reviewText, !!isFinished, isFirstBookie]);
      
      const newReview = reviewRes.rows[0];

      // Standard rewards: 10 leaves and 1 milestone token
      let totalLeavesAwarded = 10;
      let totalTokensAwarded = 1.0;

      // Add Bookie bonus (+50 leaves) if eligible
      if (isFirstBookie) {
        totalLeavesAwarded += 50;
      }

      // Update user stats
      await client.query(`
        UPDATE users
        SET spendable_leaves = spendable_leaves + $1,
            lifetime_leaves = lifetime_leaves + $1,
            milestone_tokens = milestone_tokens + $2
        WHERE id = $3
      `, [totalLeavesAwarded, totalTokensAwarded, dbUser.id]);

      // Log transactions
      await client.query(`
        INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
        VALUES ($1, $2, 'review', $3)
      `, [dbUser.id, 10, `Earned 10 leaves for review of Book of the Month: "${book.title}"`]);

      if (isFirstBookie) {
        await client.query(`
          INSERT INTO leaf_transactions (user_id, amount, transaction_type, description)
          VALUES ($1, $2, 'review', $3)
        `, [dbUser.id, 50, `Crowned Bookie of the Month! Bonus 50 leaves for: "${book.title}"`]);
      }

      let buddyCompletion = { inGroup: false, bonusAwarded: false };
      if (isFinished === true) {
        buddyCompletion = await recordBuddyBotmCompletion(client, dbUser.id, parsedBookId);
      }

      return {
        review: newReview,
        isBookie: isFirstBookie,
        leavesEarned: totalLeavesAwarded,
        tokensEarned: totalTokensAwarded,
        buddyCompletion
      };
    });

    const targetBuddyMonth = getNextClubCycleMonthKey();
    const buddyEligible = Boolean(
      isFinished === true &&
      book.active &&
      isUserAccountActiveForBuddies(dbUser)
    );

    return NextResponse.json({
      success: true,
      message: result.isBookie
        ? `Review submitted successfully! 🎉 You are the Bookie of the Month for "${book.title}"! Rewarded ${result.leavesEarned} leaves (including +50 bonus) and ${result.tokensEarned} Milestone Token.`
        : `Review submitted successfully! Rewarded ${result.leavesEarned} leaves and ${result.tokensEarned} Milestone Token.`,
      review: result.review,
      isBookie: result.isBookie,
      leavesEarned: result.leavesEarned,
      tokensEarned: result.tokensEarned,
      buddyEligible,
      targetBuddyMonth,
      targetBuddyMonthLabel: formatMonthLabel(targetBuddyMonth),
      buddyCompletion: result.buddyCompletion
    });

  } catch (error) {
    if (error?.message?.startsWith('ALREADY_REVIEWED:')) {
      return NextResponse.json(
        { success: false, error: error.message.replace('ALREADY_REVIEWED:', '') },
        { status: 400 }
      );
    }
    console.error('Review submission failed:', error);
    return NextResponse.json({ success: false, error: 'Failed to submit review.' }, { status: 500 });
  }
}
