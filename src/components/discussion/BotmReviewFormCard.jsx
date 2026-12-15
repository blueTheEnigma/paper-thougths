"use client";

import Link from 'next/link';
import { Star, Loader2, CheckCircle2 } from 'lucide-react';
import PaperBuddyWidget from '@/components/buddies/PaperBuddyWidget';
import SubtleCultureWhisper from '@/components/patron/SubtleCultureWhisper';

export default function BotmReviewFormCard({
  activeBook,
  profile,
  reviews,
  rating,
  setRating,
  reviewText,
  setReviewText,
  isFinished,
  setIsFinished,
  submittingReview,
  reviewError,
  reviewSuccess,
  buddyRefreshKey,
  onSubmitReview,
}) {
  const hasReviewed = Boolean(
    profile &&
      reviews.some(
        (r) =>
          (r.userId && profile.id && r.userId === profile.id) ||
          r.reviewerName === profile.name
      )
  );
  const bookieReview = reviews.find((r) => r.isBookie);

  return (
    <>
      {/* Book Detail Card */}
      <div className="bg-[#FAF6F0] rounded-3xl p-5 sm:p-8 border border-sage/20 shadow-sm space-y-6">
        {activeBook ? (
          <>
            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left">
              <div className="w-36 sm:w-40 aspect-[2/3] overflow-hidden bg-black shadow-xl rounded-2xl border border-[#c96a42]/30 flex-shrink-0 relative group">
                <img
                  src={activeBook.imageUrl || '/images/red_rising.jpg'}
                  alt={activeBook.title || 'Book of the Month'}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/images/red_rising.jpg';
                  }}
                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
              </div>
              <div className="space-y-2 flex-1">
                <span className="bg-burgundy/10 text-burgundy border border-burgundy/20 font-bold text-[9px] uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-block">
                  🔥 Sanctuary Book of the Month
                </span>
                <h2 className="text-2xl sm:text-3xl font-display font-bold text-ink leading-tight">
                  {activeBook.title}
                </h2>
                <p className="text-xs sm:text-sm text-burgundy font-sans italic">— by {activeBook.author}</p>
              </div>
            </div>

            <div className="border-t border-sage/10 pt-4 space-y-2">
              <h4 className="text-[10px] font-sans font-bold text-accent uppercase tracking-wider">
                Book Synopsis &amp; Themes
              </h4>
              <div className="text-xs sm:text-sm text-ink/70 font-serif leading-relaxed whitespace-pre-wrap">
                {activeBook.teaser}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6 space-y-2">
            <h2 className="text-xl font-display font-bold text-burgundy">Next Selection Coming Soon</h2>
            <p className="text-xs text-ink/60 font-serif">
              The sanctuary is preparing the next collective Book of the Month.
            </p>
          </div>
        )}

        {/* Bookie Badge */}
        <div className="bg-white border border-sage/15 rounded-2xl p-4 text-center sm:text-left">
          <h5 className="text-[10px] font-sans font-bold text-accent uppercase tracking-widest mb-2">
            Bookie of the Month
          </h5>
          {bookieReview ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="bg-primary/20 text-burgundy text-xs font-sans font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 self-start">
                🏆 {bookieReview.reviewerName}
              </span>
              <p className="text-[10px] text-ink/50 font-serif italic">
                Earned Bookie title &amp; +50 leaves bonus!
              </p>
            </div>
          ) : (
            <div>
              <span className="bg-sage/10 text-ink/50 text-[10px] font-sans font-semibold uppercase tracking-wider px-3 py-1 rounded-full inline-block">
                Crown is up for grabs!
              </span>
              <p className="text-[10px] text-ink/50 font-serif italic mt-2 leading-relaxed">
                Be the first to finish reading this book and submit your review to earn the 🏆 Bookie title and{' '}
                <strong>+50 Leaves bonus</strong>!
              </p>
            </div>
          )}
        </div>

        <SubtleCultureWhisper context="discuss" />
      </div>

      {/* Submission Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sage/20 shadow-sm space-y-4">
        {!activeBook ? (
          <div className="bg-cream/40 p-6 rounded-2xl text-center border border-sage/15 space-y-2">
            <p className="text-xs sm:text-sm text-ink/70 font-serif">
              Review submission is paused until the next collective Book of the Month is crowned.
            </p>
          </div>
        ) : !profile ? (
          <div className="bg-cream/40 p-6 rounded-2xl text-center border border-sage/15 space-y-3">
            <p className="text-xs sm:text-sm text-ink/70 font-serif">
              You must be signed in to submit a Book of the Month review and earn rewards.
            </p>
            <Link
              href="/sign-in?redirect_url=/discussion"
              className="bg-burgundy text-cream text-[10px] font-sans font-bold uppercase tracking-widest px-6 py-3 rounded-xl inline-block hover:bg-ink hover:text-white transition-colors cursor-pointer"
            >
              Sign In
            </Link>
          </div>
        ) : hasReviewed ? (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200/50 p-4 rounded-2xl flex items-start gap-2.5 text-emerald-800">
              <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="text-xs font-sans font-bold block uppercase tracking-wider">Review Submitted</span>
                <p className="text-[11px] text-emerald-700/80 font-serif leading-relaxed">
                  {reviewSuccess ||
                    "You've submitted your review for this Book of the Month! Your leaves and token rewards have been successfully credited to your ledger."}
                </p>
              </div>
            </div>
            <PaperBuddyWidget variant="discussion" refreshTrigger={buddyRefreshKey} />
          </div>
        ) : (
          <form onSubmit={onSubmitReview} className="space-y-4">
            <h3 className="text-lg font-display font-bold text-burgundy">Submit Your Review</h3>
            <p className="text-[10px] text-ink/50 font-serif leading-relaxed">
              Write a review to earn <strong>+10 Leaves</strong> and <strong>+1.0 Milestone Token</strong>. If you are
              the first to finish, you get crowned Bookie and earn <strong>+50 Leaves</strong>!
            </p>

            {reviewError && (
              <div className="bg-red-50 border border-red-200 p-3 rounded-xl text-red-600 text-xs font-sans font-semibold">
                {reviewError}
              </div>
            )}

            {reviewSuccess && (
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-emerald-700 text-xs font-sans font-semibold">
                {reviewSuccess}
              </div>
            )}

            <div className="flex items-center gap-3">
              <span className="text-xs font-sans font-bold text-ink/75 uppercase tracking-wide">Rating:</span>
              <div className="flex gap-1 text-accent">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="hover:scale-120 transition-transform cursor-pointer"
                  >
                    <Star
                      size={16}
                      className={star <= rating ? 'fill-accent stroke-accent' : 'stroke-accent'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <textarea
                required
                rows={4}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your thoughts on the narrative pacing, tropes, character defiances, and general impressions..."
                className="w-full bg-cream/40 border border-sage/20 rounded-2xl p-4 text-xs font-serif focus:outline-none focus:border-burgundy text-ink placeholder-ink/35 transition-all resize-none font-medium"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <label className="flex items-center gap-2.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-cream/60 border border-sage/20 text-xs font-sans font-medium text-ink/80 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isFinished}
                  onChange={(e) => setIsFinished(e.target.checked)}
                  className="w-4 h-4 rounded border-sage/35 accent-burgundy shrink-0"
                />
                <span>
                  I have finished reading this book
                  <span className="block text-[10px] text-[#c96a42] font-semibold">
                    Unlocks Paper Buddies for next month
                  </span>
                </span>
              </label>

              <button
                type="submit"
                disabled={submittingReview}
                className="min-h-[44px] bg-burgundy hover:bg-ink text-cream hover:text-white px-6 py-3 rounded-xl text-[10px] font-sans font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
              >
                {submittingReview ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <span>Submit Review</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
