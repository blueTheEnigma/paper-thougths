"use client";

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Coins, BookMarked, Vote, MessageSquare } from 'lucide-react';
import confetti from 'canvas-confetti';
import BotmReviewFormCard from '@/components/discussion/BotmReviewFormCard';
import BotmElectionCard from '@/components/discussion/BotmElectionCard';
import BotmReviewsFeed from '@/components/discussion/BotmReviewsFeed';

export default function DiscussionClient({ activeBook: propActiveBook, generalBotm }) {
  const [profile, setProfile] = useState(null);
  const activeBook = propActiveBook || generalBotm || null;

  // Review states
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [isFinished, setIsFinished] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewSuccess, setReviewSuccess] = useState(null);
  const [buddyRefreshKey, setBuddyRefreshKey] = useState(0);

  // Suggestions & Voting states
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [userVotedSuggestionId, setUserVotedSuggestionId] = useState(null);
  const [votingMonthYear, setVotingMonthYear] = useState('');
  const [suggestTitle, setSuggestTitle] = useState('');
  const [suggestAuthor, setSuggestAuthor] = useState('');
  const [suggestTeaser, setSuggestTeaser] = useState('');
  const [submittingSuggestion, setSubmittingSuggestion] = useState(false);
  const [suggestSuccess, setSuggestSuccess] = useState(null);
  const [suggestError, setSuggestError] = useState(null);
  const [submittingVote, setSubmittingVote] = useState(false);
  const [hasReviewedPastBotm, setHasReviewedPastBotm] = useState(false);
  const [qualifyingBotm, setQualifyingBotm] = useState(null);
  const [botmTab, setBotmTab] = useState('ballot');

  // Comments / Replies states
  const [expandedComments, setExpandedComments] = useState({});
  const [comments, setComments] = useState({});
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [submittingComment, setSubmittingComment] = useState({});

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/me');
      const data = await res.json();
      if (data.success) setProfile(data.profile);
    } catch (e) {
      console.error('Auth check failed', e);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'bank' || tabParam === 'ballot' || tabParam === 'suggest') {
      setBotmTab(tabParam);
      setTimeout(() => {
        document.getElementById('botm-election-card')?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
    }
  }, []);

  const fetchReviews = useCallback(async (bookId) => {
    setReviewsLoading(true);
    try {
      const res = await fetch(`/api/book-of-the-month/reviews?bookId=${bookId}`);
      const data = await res.json();
      if (data.success) setReviews(data.reviews || []);
    } catch (err) {
      console.error('Failed to load reviews', err);
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  const fetchSuggestions = useCallback(async () => {
    if (!activeBook?.id) return;
    setSuggestionsLoading(true);
    try {
      const chParam = activeBook?.chapterId ?? 'null';
      const res = await fetch(`/api/book-of-the-month/votes?chapterId=${chParam}`);
      const data = await res.json();
      if (data.success) {
        setSuggestions(data.suggestions || []);
        setUserVotedSuggestionId(data.userVotedSuggestionId || null);
        setVotingMonthYear(data.targetMonthYear || '');
        setHasReviewedPastBotm(Boolean(data.hasReviewedPastBotm));
        setQualifyingBotm(data.qualifyingBotm || null);
      }
    } catch (err) {
      console.error('Failed to load suggestions/votes', err);
    } finally {
      setSuggestionsLoading(false);
    }
  }, [activeBook]);

  useEffect(() => {
    if (activeBook?.id) {
      fetchReviews(activeBook.id);
      fetchSuggestions();
    }
  }, [activeBook, fetchReviews, fetchSuggestions]);

  const handleSuggestBook = async (e) => {
    e.preventDefault();
    if (!profile || !activeBook?.id) return;
    setSubmittingSuggestion(true);
    setSuggestError(null);
    setSuggestSuccess(null);
    try {
      const res = await fetch('/api/book-of-the-month/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: activeBook.id,
          title: suggestTitle,
          author: suggestAuthor,
          teaser: suggestTeaser,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuggestSuccess(data.message);
        setSuggestTitle('');
        setSuggestAuthor('');
        setSuggestTeaser('');
        await fetchSuggestions();
        setBotmTab('ballot');
      } else {
        setSuggestError(data.error || 'Failed to submit suggestion.');
      }
    } catch {
      setSuggestError('Connection error occurred.');
    } finally {
      setSubmittingSuggestion(false);
    }
  };

  const handlePullFromBookBank = async (entry) => {
    if (!profile || !activeBook?.id) return { error: 'Please sign in first.' };
    try {
      const res = await fetch('/api/book-of-the-month/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: activeBook.id,
          title: entry.title,
          author: entry.author,
          teaser: entry.reason,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuggestSuccess(data.message);
        await fetchSuggestions();
        setBotmTab('ballot');
        return { success: true };
      }
      return { error: data.error || 'Could not pull book onto ballot.' };
    } catch {
      return { error: 'Connection error pulling book onto ballot.' };
    }
  };

  const handleVote = async (suggestionId) => {
    if (!profile || submittingVote) return;
    setSubmittingVote(true);
    try {
      const res = await fetch('/api/book-of-the-month/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ suggestionId }),
      });
      const data = await res.json();
      if (data.success) {
        setUserVotedSuggestionId(suggestionId);
        await fetchSuggestions();
      } else {
        alert(data.error || 'Failed to submit vote.');
      }
    } catch {
      alert('Connection error occurred.');
    } finally {
      setSubmittingVote(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!profile || !activeBook?.id) return;
    setSubmittingReview(true);
    setReviewError(null);
    setReviewSuccess(null);

    try {
      const res = await fetch('/api/book-of-the-month/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: activeBook.id,
          rating,
          reviewText,
          isFinished,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setReviewSuccess(
          data.buddyCompletion?.bonusAwarded
            ? `${data.message} 🎉 Paper Buddy Goal Complete: +${data.buddyCompletion.bonusLeaves} bonus Leaves credited!`
            : data.message
        );
        setReviewText('');
        setIsFinished(false);
        setRating(5);
        setBuddyRefreshKey((k) => k + 1);
        fetchReviews(activeBook.id);
        fetchSuggestions();
        fetchProfile();
        confetti({ particleCount: 150, spread: 85, origin: { y: 0.6 } });
      } else {
        setReviewError(data.error || 'Failed to submit review.');
      }
    } catch {
      setReviewError('An unexpected connection error occurred.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleComments = async (reviewId) => {
    const isExpanded = !expandedComments[reviewId];
    setExpandedComments((prev) => ({ ...prev, [reviewId]: isExpanded }));

    if (isExpanded) {
      setCommentsLoading((prev) => ({ ...prev, [reviewId]: true }));
      try {
        const res = await fetch(`/api/book-of-the-month/reviews/comments?reviewId=${reviewId}`);
        const data = await res.json();
        if (data.success) {
          setComments((prev) => ({ ...prev, [reviewId]: data.comments || [] }));
        }
      } catch (err) {
        console.error('Failed to fetch replies:', err);
      } finally {
        setCommentsLoading((prev) => ({ ...prev, [reviewId]: false }));
      }
    }
  };

  const handleSubmitComment = async (e, reviewId) => {
    e.preventDefault();
    const commentText = commentInputs[reviewId]?.trim();
    if (!commentText) return;

    setSubmittingComment((prev) => ({ ...prev, [reviewId]: true }));
    try {
      const res = await fetch('/api/book-of-the-month/reviews/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, commentText }),
      });
      const data = await res.json();
      if (data.success) {
        setCommentInputs((prev) => ({ ...prev, [reviewId]: '' }));
        const commRes = await fetch(`/api/book-of-the-month/reviews/comments?reviewId=${reviewId}`);
        const commData = await commRes.json();
        if (commData.success) {
          setComments((prev) => ({ ...prev, [reviewId]: commData.comments || [] }));
        }
      } else {
        alert(data.error || 'Failed to post reply.');
      }
    } catch {
      alert('A connection error occurred while posting your reply.');
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [reviewId]: false }));
    }
  };

  return (
    <main className="min-h-screen bg-cream text-ink pb-16 pt-24 px-4 sm:px-6 md:px-8 font-sans selection:bg-accent/20">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-sage/10 pb-6 gap-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-burgundy hover:text-ink transition-colors uppercase tracking-wider mb-2 group"
            >
              <ArrowLeft size={12} className="transform group-hover:-translate-x-0.5 transition-transform" />
              Back to Archive
            </Link>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-burgundy">
              Book of the Month Discussions
            </h1>
            <p className="text-xs sm:text-sm text-ink/60 font-serif mt-1">
              Read community reflections, share your reviews, and debate themes across our unified sanctuary reading circle.
            </p>
          </div>

          {profile && (
            <div className="flex gap-4 items-center bg-white/60 p-3 rounded-2xl border border-sage/15 shadow-sm self-start sm:self-center">
              <div className="text-center px-1">
                <span className="text-[9px] font-bold text-ink/40 uppercase tracking-wider block">
                  Spendable Leaves
                </span>
                <span className="text-sm font-bold text-burgundy flex items-center justify-center gap-1 font-serif mt-0.5">
                  {profile.spendableLeaves} 🍃
                </span>
              </div>
              <div className="h-6 w-px bg-sage/20" />
              <div className="text-center px-1">
                <span className="text-[9px] font-bold text-ink/40 uppercase tracking-wider block">
                  Tokens Progress
                </span>
                <span className="text-sm font-bold text-accent flex items-center justify-center gap-1 font-serif mt-0.5">
                  <Coins size={12} className="text-burgundy" /> {parseFloat(profile.milestoneTokens || 0).toFixed(1)} / 10
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#20070e] via-[#330A17] to-[#20070e] border border-[#c96a42]/40 shadow-sm text-xs font-serif text-[#FBF7EE]">
            <span className="text-amber-400 text-sm">🔥</span>
            <span className="font-bold tracking-wide">Unified Sanctuary Reading Lounge</span>
            <span className="text-[#F2A98A]/60 hidden sm:inline">•</span>
            <span className="text-[#F2A98A] text-[11px] hidden sm:inline">
              All Chapters United (Zaria, Kaduna, Abuja)
            </span>
          </div>

          {/* 1-Tap Mobile & Desktop Quick-Jump Pills */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setBotmTab('bank');
                document.getElementById('botm-election-card')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#20070e] text-[#FBF7EE] border border-[#c96a42]/40 hover:bg-[#330a17] active:scale-95 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <BookMarked size={13} className="text-[#F2A98A]" />
              <span>Book Bank</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBotmTab('ballot');
                document.getElementById('botm-election-card')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white text-burgundy border border-sage/30 hover:border-burgundy/40 active:scale-95 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Vote size={13} className="text-[#c96a42]" />
              <span>Monthly Ballot</span>
            </button>
            <button
              type="button"
              onClick={() => {
                document.getElementById('botm-reviews-feed')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white text-burgundy border border-sage/30 hover:border-burgundy/40 active:scale-95 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer lg:hidden"
            >
              <MessageSquare size={13} className="text-[#c96a42]" />
              <span>Reviews ({reviews.length})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <BotmReviewFormCard
              activeBook={activeBook}
              profile={profile}
              reviews={reviews}
              rating={rating}
              setRating={setRating}
              reviewText={reviewText}
              setReviewText={setReviewText}
              isFinished={isFinished}
              setIsFinished={setIsFinished}
              submittingReview={submittingReview}
              reviewError={reviewError}
              reviewSuccess={reviewSuccess}
              buddyRefreshKey={buddyRefreshKey}
              onSubmitReview={handleSubmitReview}
            />

            <BotmElectionCard
              activeBook={activeBook}
              qualifyingBotm={qualifyingBotm}
              profile={profile}
              votingMonthYear={votingMonthYear}
              suggestions={suggestions}
              suggestionsLoading={suggestionsLoading}
              userVotedSuggestionId={userVotedSuggestionId}
              hasReviewedPastBotm={hasReviewedPastBotm}
              botmTab={botmTab}
              setBotmTab={setBotmTab}
              submittingVote={submittingVote}
              onVote={handleVote}
              suggestTitle={suggestTitle}
              setSuggestTitle={setSuggestTitle}
              suggestAuthor={suggestAuthor}
              setSuggestAuthor={setSuggestAuthor}
              suggestTeaser={suggestTeaser}
              setSuggestTeaser={setSuggestTeaser}
              submittingSuggestion={submittingSuggestion}
              suggestError={suggestError}
              suggestSuccess={suggestSuccess}
              onSuggestBook={handleSuggestBook}
              onPullFromBookBank={handlePullFromBookBank}
            />
          </div>

          <BotmReviewsFeed
            profile={profile}
            reviews={reviews}
            reviewsLoading={reviewsLoading}
            expandedComments={expandedComments}
            comments={comments}
            commentsLoading={commentsLoading}
            commentInputs={commentInputs}
            setCommentInputs={setCommentInputs}
            submittingComment={submittingComment}
            onToggleComments={toggleComments}
            onSubmitComment={handleSubmitComment}
          />
        </div>
      </div>
    </main>
  );
}
