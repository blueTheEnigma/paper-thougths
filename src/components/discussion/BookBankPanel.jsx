"use client";

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  Plus,
  Loader2,
  ThumbsUp,
  ArrowUpRight,
  Trash2,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react';
import { BOOK_BANK_GENRES, MAX_OPEN_ENTRIES_PER_USER } from '@/lib/bookBank/validation';

export default function BookBankPanel({
  profile,
  activeBook,
  votingMonthYear,
  hasReviewedPastBotm,
  hasUserNominated,
  onPullToBallot,
}) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('top');
  const [viewFilter, setViewFilter] = useState('active'); // 'active' | 'read'
  const [myOpenCount, setMyOpenCount] = useState(0);
  const [maxOpenEntries, setMaxOpenEntries] = useState(MAX_OPEN_ENTRIES_PER_USER);

  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genreTag, setGenreTag] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [togglingId, setTogglingId] = useState(null);
  const [pullingId, setPullingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadBookBank = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/book-of-the-month/book-bank?sort=${sort}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (data.success) {
        setEntries(data.entries || []);
        setMyOpenCount(data.myOpenCount || 0);
        if (data.maxOpenEntries) setMaxOpenEntries(data.maxOpenEntries);
      }
    } catch (err) {
      console.error('Failed to load Book Bank:', err);
    } finally {
      setLoading(false);
    }
  }, [sort]);

  useEffect(() => {
    loadBookBank();
  }, [loadBookBank]);

  const handleAddBook = async (e) => {
    e.preventDefault();
    if (!profile || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/book-of-the-month/book-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, author, reason, genreTag: genreTag || null }),
      });
      const data = await res.json();
      if (data.success) {
        setTitle('');
        setAuthor('');
        setGenreTag('');
        setReason('');
        setShowAddForm(false);
        setFeedback({ type: 'success', text: data.message });
        await loadBookBank();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not add book.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Connection error while adding your book.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSecond = async (entryId) => {
    if (!profile || togglingId) return;
    setTogglingId(entryId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/book-of-the-month/book-bank/${entryId}/second`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        setEntries((prev) =>
          prev.map((e) =>
            e.id === entryId
              ? { ...e, hasSeconded: data.seconded, secondsCount: data.secondsCount }
              : e
          )
        );
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not update co-sign.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Connection error updating co-sign.' });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteOwn = async (entry) => {
    if (!confirm(`Remove "${entry.title}" from the Book Bank?`)) return;
    setDeletingId(entry.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/book-of-the-month/book-bank?id=${entry.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'success', text: data.message });
        await loadBookBank();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not remove book.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Connection error removing book.' });
    } finally {
      setDeletingId(null);
    }
  };

  const handlePull = async (entry) => {
    if (!onPullToBallot || !activeBook?.id || pullingId) return;
    setPullingId(entry.id);
    setFeedback(null);
    try {
      const result = await onPullToBallot(entry);
      if (result?.error) {
        setFeedback({ type: 'error', text: result.error });
      }
    } finally {
      setPullingId(null);
    }
  };

  const activeEntries = entries.filter((e) => e.status !== 'read');
  const readEntries = entries.filter((e) => e.status === 'read');
  const visibleEntries = viewFilter === 'read' ? readEntries : activeEntries;
  const canAddMore = myOpenCount < maxOpenEntries;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#20070e] via-[#2c0b16] to-[#17040a] text-[#FBF7EE] border border-[#c96a42]/25 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[9px] font-sans font-bold uppercase tracking-[0.2em] text-[#F2A98A] flex items-center gap-1.5">
              <BookMarked size={11} /> Evergreen Reading Wishbook
            </div>
            <p className="text-xs text-[#FBF7EE]/85 font-serif leading-relaxed mt-1">
              Drop any book you think Paper Thoughts should read someday and tell us why. Co-sign
              favorites so the strongest reads rise into future Book of the Month ballots.
            </p>
          </div>
        </div>

        {profile ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[10px] font-mono text-[#F2A98A]/85">
              Your slots: {myOpenCount} / {maxOpenEntries} active
            </span>
            <button
              type="button"
              disabled={!canAddMore && !showAddForm}
              onClick={() => {
                setShowAddForm((v) => !v);
                setFeedback(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#c96a42] hover:bg-[#b55b35] disabled:opacity-45 text-[#FBF7EE] text-[10px] font-sans font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {showAddForm ? (
                <>
                  <X size={12} /> Close Form
                </>
              ) : (
                <>
                  <Plus size={12} /> Add a Book
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="pt-1">
            <Link
              href="/sign-in?redirect_url=/discussion"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#c96a42] hover:bg-[#b55b35] text-[#FBF7EE] text-[10px] font-sans font-bold uppercase tracking-wider transition-colors"
            >
              Sign In to Add or Co-sign Books
            </Link>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-sans font-semibold flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 size={14} className="shrink-0 mt-0.5" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Quick-Add Book Bank Form */}
      {profile && showAddForm && (
        <form
          onSubmit={handleAddBook}
          className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/30 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
                Book Title *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Homegoing"
                className="w-full bg-white border border-sage/25 rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-burgundy"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
                Author *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Yaa Gyasi"
                className="w-full bg-white border border-sage/25 rounded-xl px-3 py-2 text-xs text-ink focus:outline-none focus:border-burgundy"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
              Genre Tag (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BOOK_BANK_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenreTag((prev) => (prev === g ? '' : g))}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${
                    genreTag === g
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e]'
                      : 'bg-white text-ink/70 border-sage/25 hover:border-[#c96a42]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
                Why should we read this? *
              </label>
              <span className="text-[10px] font-mono text-ink/45">{reason.length}/420</span>
            </div>
            <textarea
              required
              minLength={10}
              maxLength={420}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Give 1–2 sentences on the spark, themes, or why this book will light up our salon..."
              className="w-full bg-white border border-sage/25 rounded-xl p-3 text-xs text-ink font-serif leading-relaxed resize-none focus:outline-none focus:border-burgundy"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-burgundy hover:bg-ink text-cream text-xs font-sans font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 size={13} className="animate-spin" /> Banking Book...
              </>
            ) : (
              <>
                <Sparkles size={13} /> Add to Book Bank
              </>
            )}
          </button>
        </form>
      )}

      {/* Filter & Sort Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex bg-cream/60 p-0.5 rounded-xl border border-sage/20">
          <button
            type="button"
            onClick={() => setViewFilter('active')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
              viewFilter === 'active'
                ? 'bg-burgundy text-cream shadow-xs'
                : 'text-ink/55 hover:text-ink'
            }`}
          >
            Wishbook ({activeEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('read')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
              viewFilter === 'read'
                ? 'bg-burgundy text-cream shadow-xs'
                : 'text-ink/55 hover:text-ink'
            }`}
          >
            Read ({readEntries.length})
          </button>
        </div>

        <div className="inline-flex items-center gap-1 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setSort('top')}
            className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
              sort === 'top' ? 'bg-[#c96a42]/15 text-[#c96a42]' : 'text-ink/45 hover:text-ink'
            }`}
          >
            Top Co-signed
          </button>
          <span className="text-ink/25">·</span>
          <button
            type="button"
            onClick={() => setSort('newest')}
            className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
              sort === 'newest' ? 'bg-[#c96a42]/15 text-[#c96a42]' : 'text-ink/45 hover:text-ink'
            }`}
          >
            Newest
          </button>
        </div>
      </div>

      {/* Book Bank Cards */}
      {loading ? (
        <div className="flex items-center justify-center py-8 text-xs font-bold text-ink/40">
          <Loader2 size={16} className="animate-spin mr-2 text-burgundy" /> Loading Book Bank...
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="p-6 bg-cream/30 border border-dashed border-sage/30 rounded-2xl text-center space-y-2">
          <p className="text-xs text-ink/65 font-serif italic">
            {viewFilter === 'read'
              ? 'No Book Bank picks have been marked as read by the club yet.'
              : 'The Book Bank shelves are wide open — drop the first title you think we should read!'}
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
          {visibleEntries.map((entry) => {
            const canPull =
              Boolean(profile) &&
              hasReviewedPastBotm &&
              !hasUserNominated &&
              entry.status !== 'read' &&
              Boolean(activeBook?.id);

            return (
              <div
                key={entry.id}
                className={`p-4 rounded-2xl border transition-all space-y-2 ${
                  entry.status === 'shortlisted'
                    ? 'bg-amber-50/50 border-[#c96a42]/40 shadow-xs'
                    : entry.status === 'read'
                    ? 'bg-emerald-50/40 border-emerald-200/80 opacity-85'
                    : 'bg-[#FBF7EE]/85 border-sage/20 hover:border-burgundy/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-display font-extrabold text-sm text-burgundy leading-tight">
                        &ldquo;{entry.title}&rdquo;
                      </h4>
                      <span className="text-[11px] text-[#c96a42] font-serif italic">
                        by {entry.author}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {entry.genreTag && (
                        <span className="text-[9px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-burgundy/8 text-burgundy border border-burgundy/10">
                          {entry.genreTag}
                        </span>
                      )}
                      {entry.status === 'shortlisted' && (
                        <span className="text-[9px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#c96a42]/15 text-[#c96a42]">
                          ★ Shortlisted
                        </span>
                      )}
                      {entry.status === 'read' && (
                        <span className="text-[9px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          ✓ Read by Club
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Co-sign Button */}
                  {entry.status !== 'read' && (
                    <button
                      type="button"
                      disabled={!profile || togglingId === entry.id}
                      onClick={() => handleToggleSecond(entry.id)}
                      title={profile ? 'Co-sign this book (+1)' : 'Sign in to co-sign'}
                      className={`shrink-0 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 ${
                        entry.hasSeconded
                          ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-xs'
                          : 'bg-white text-burgundy border-burgundy/20 hover:border-[#c96a42] hover:bg-[#c96a42]/10'
                      }`}
                    >
                      <ThumbsUp
                        size={12}
                        className={entry.hasSeconded ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
                      />
                      <span>{entry.secondsCount}</span>
                    </button>
                  )}
                </div>

                <p className="text-xs text-ink/80 font-serif leading-relaxed">
                  &ldquo;{entry.reason}&rdquo;
                </p>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-sage/15 flex-wrap">
                  <span className="text-[10px] text-ink/45 font-sans">
                    Banked by <strong className="text-ink/70">{entry.suggestedBy}</strong>
                  </span>

                  <div className="flex items-center gap-2">
                    {canPull && (
                      <button
                        type="button"
                        disabled={pullingId === entry.id}
                        onClick={() => handlePull(entry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#c96a42]/12 hover:bg-[#c96a42] text-[#c96a42] hover:text-white text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {pullingId === entry.id ? (
                          <Loader2 size={11} className="animate-spin" />
                        ) : (
                          <ArrowUpRight size={11} />
                        )}
                        <span>Pull to {votingMonthYear || 'Ballot'}</span>
                      </button>
                    )}

                    {entry.isOwner && entry.status === 'open' && (
                      <button
                        type="button"
                        disabled={deletingId === entry.id}
                        onClick={() => handleDeleteOwn(entry)}
                        className="p-1 text-ink/35 hover:text-red-500 transition-colors cursor-pointer"
                        title="Remove your suggestion"
                        aria-label={`Remove ${entry.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
