"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  Plus,
  Loader2,
  BookmarkCheck,
  BookmarkPlus,
  ArrowUpRight,
  Trash2,
  CheckCircle2,
  Sparkles,
  X,
  Search,
  ChevronDown,
  Flame,
} from 'lucide-react';
import { BOOK_BANK_GENRES, MAX_OPEN_ENTRIES_PER_USER } from '@/lib/bookBank/validation';

const MOBILE_PAGE_SIZE = 5;

export default function BookBankPanel({
  profile,
  activeBook,
  votingMonthYear,
  hasReviewedPastBotm,
  hasUserNominated,
  onPullToBallot,
  onCountChange,
}) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('top');
  const [viewFilter, setViewFilter] = useState('active'); // 'active' | 'read'
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(MOBILE_PAGE_SIZE);
  const [myOpenCount, setMyOpenCount] = useState(0);
  const [maxOpenEntries, setMaxOpenEntries] = useState(MAX_OPEN_ENTRIES_PER_USER);

  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genreTag, setGenreTag] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [highlightedId, setHighlightedId] = useState(null);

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
        const list = data.entries || [];
        setEntries(list);
        setMyOpenCount(data.myOpenCount || 0);
        if (data.maxOpenEntries) setMaxOpenEntries(data.maxOpenEntries);
        onCountChange?.(list.filter((e) => e.status !== 'read').length);
      }
    } catch (err) {
      console.error('Failed to load Book Bank:', err);
    } finally {
      setLoading(false);
    }
  }, [sort, onCountChange]);

  useEffect(() => {
    loadBookBank();
  }, [loadBookBank]);

  useEffect(() => {
    setVisibleCount(MOBILE_PAGE_SIZE);
  }, [viewFilter, searchQuery, sort]);

  const handleAddBook = async (e) => {
    e.preventDefault();
    if (!profile || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    setHighlightedId(null);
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
        setViewFilter('active');
        setFeedback({ type: 'success', text: data.message });
        await loadBookBank();
      } else {
        if (res.status === 409 && data.existingEntryId) {
          setShowAddForm(false);
          setViewFilter('active');
          setSearchQuery('');
          setVisibleCount(100);
          setHighlightedId(data.existingEntryId);
          setFeedback({ type: 'info', text: data.error });
        } else {
          setFeedback({ type: 'error', text: data.error || 'Could not add book.' });
        }
      }
    } catch {
      setFeedback({ type: 'error', text: 'Connection error while adding your book.' });
    } finally {
      setSubmitting(false);
    }
  };

  // Optimistic toggle for zero-latency mobile feel, with automatic rollback on failure
  const handleToggleSecond = async (entryId) => {
    if (!profile || togglingId) return;
    const prevEntries = entries;
    setTogglingId(entryId);
    setFeedback(null);

    setEntries((prev) =>
      prev.map((e) =>
        e.id === entryId
          ? {
              ...e,
              hasSeconded: !e.hasSeconded,
              secondsCount: Math.max(0, (e.secondsCount || 0) + (e.hasSeconded ? -1 : 1)),
            }
          : e
      )
    );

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
        setEntries(prevEntries);
        setFeedback({ type: 'error', text: data.error || 'Could not update co-sign.' });
      }
    } catch {
      setEntries(prevEntries);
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

  const activeEntries = useMemo(() => entries.filter((e) => e.status !== 'read'), [entries]);
  const readEntries = useMemo(() => entries.filter((e) => e.status === 'read'), [entries]);

  const filteredEntries = useMemo(() => {
    const base = viewFilter === 'read' ? readEntries : activeEntries;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (e) =>
        e.title?.toLowerCase().includes(q) ||
        e.author?.toLowerCase().includes(q) ||
        e.genreTag?.toLowerCase().includes(q)
    );
  }, [viewFilter, readEntries, activeEntries, searchQuery]);

  const displayedEntries = filteredEntries.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredEntries.length - displayedEntries.length);
  const canAddMore = myOpenCount < maxOpenEntries;

  return (
    <div className="space-y-4">
      {/* Velvet Obsidian Wishbook Banner */}
      <div className="relative overflow-hidden p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#20070e] via-[#2c0b16] to-[#120308] text-[#FBF7EE] border border-[#c96a42]/30 shadow-sm space-y-3">
        <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[#c96a42]/18 blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-1.5">
          <div className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-[#F2A98A] flex items-center gap-1.5">
            <BookMarked size={12} /> Evergreen Reading Wishbook
          </div>
          <p className="text-[13px] sm:text-xs text-[#FBF7EE]/85 font-serif leading-relaxed">
            Suggest any book you believe our circle should read someday and tell us why. Co-sign
            fellow readers&apos; picks so the strongest titles rise into future Book of the Month
            ballots.
          </p>
        </div>

        {profile ? (
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: maxOpenEntries }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      idx < myOpenCount ? 'bg-[#F2A98A]' : 'bg-white/20'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-mono text-[#F2A98A]/90">
                {myOpenCount}/{maxOpenEntries} active {myOpenCount === 1 ? 'slot' : 'slots'} used
              </span>
            </div>

            <button
              type="button"
              disabled={!canAddMore && !showAddForm}
              onClick={() => {
                setShowAddForm((v) => !v);
                setFeedback(null);
              }}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#c96a42] hover:bg-[#b55b35] active:scale-[0.98] disabled:opacity-45 text-[#FBF7EE] text-xs font-sans font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              {showAddForm ? (
                <>
                  <X size={14} /> Close Form
                </>
              ) : (
                <>
                  <Plus size={14} /> Suggest a Book
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="relative z-10 pt-1">
            <Link
              href="/sign-in?redirect_url=/discussion"
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#c96a42] hover:bg-[#b55b35] text-[#FBF7EE] text-xs font-sans font-bold uppercase tracking-wider transition-colors shadow-sm"
            >
              Sign In to Suggest or Co-sign Books
            </Link>
          </div>
        )}
      </div>

      {/* Inline Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-sans font-semibold flex items-start gap-2 leading-relaxed ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : feedback.type === 'info'
              ? 'bg-amber-50 border border-[#c96a42]/40 text-[#20070e]'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 size={15} className="shrink-0 mt-0.5" />}
          {feedback.type === 'info' && (
            <Sparkles size={15} className="shrink-0 mt-0.5 text-[#c96a42]" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Quick-Add Book Bank Form (16px inputs on mobile to prevent iOS Safari zoom) */}
      {profile && showAddForm && (
        <form
          onSubmit={handleAddBook}
          className="p-4 sm:p-5 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/35 shadow-sm space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                className="w-full min-h-[44px] bg-white border border-sage/25 rounded-xl px-3.5 py-2.5 text-base sm:text-xs text-ink focus:outline-none focus:border-burgundy"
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
                className="w-full min-h-[44px] bg-white border border-sage/25 rounded-xl px-3.5 py-2.5 text-base sm:text-xs text-ink focus:outline-none focus:border-burgundy"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
              Genre Tag (Optional)
            </label>
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible -mx-0.5 px-0.5">
              {BOOK_BANK_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenreTag((prev) => (prev === g ? '' : g))}
                  className={`shrink-0 min-h-[36px] px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer active:scale-95 ${
                    genreTag === g
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-xs'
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
              className="w-full bg-white border border-sage/25 rounded-xl p-3.5 text-base sm:text-xs text-ink font-serif leading-relaxed resize-none focus:outline-none focus:border-burgundy"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] py-3 rounded-xl bg-[#20070e] hover:bg-[#380d19] active:scale-[0.99] text-[#FBF7EE] text-xs font-sans font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Banking Book...
              </>
            ) : (
              <>
                <Sparkles size={14} className="text-[#F2A98A]" /> Add to Book Bank
              </>
            )}
          </button>
        </form>
      )}

      {/* Filter, Search & Sort Controls */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex bg-cream/70 p-1 rounded-xl border border-sage/20">
            <button
              type="button"
              onClick={() => setViewFilter('active')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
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
              className={`min-h-[34px] px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                viewFilter === 'read'
                  ? 'bg-burgundy text-cream shadow-xs'
                  : 'text-ink/55 hover:text-ink'
              }`}
            >
              Read ({readEntries.length})
            </button>
          </div>

          <div className="inline-flex items-center gap-1 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setSort('top')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                sort === 'top' ? 'bg-[#c96a42]/15 text-[#c96a42]' : 'text-ink/45 hover:text-ink'
              }`}
            >
              Most Backed
            </button>
            <span className="text-ink/25">·</span>
            <button
              type="button"
              onClick={() => setSort('newest')}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                sort === 'newest' ? 'bg-[#c96a42]/15 text-[#c96a42]' : 'text-ink/45 hover:text-ink'
              }`}
            >
              Newest
            </button>
          </div>
        </div>

        {entries.length >= 4 && (
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter banked titles, authors, or genres..."
              className="w-full min-h-[40px] bg-cream/40 border border-sage/25 rounded-xl pl-9 pr-8 py-2 text-base sm:text-xs text-ink placeholder-ink/40 focus:outline-none focus:border-[#c96a42]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink/40 hover:text-ink cursor-pointer"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Book-Spine Wishbook Cards (natural flow on mobile; scrollable pane on desktop) */}
      {loading ? (
        <div className="flex items-center justify-center py-8 text-xs font-bold text-ink/40">
          <Loader2 size={16} className="animate-spin mr-2 text-burgundy" /> Loading Book Bank...
        </div>
      ) : displayedEntries.length === 0 ? (
        <div className="p-6 bg-[#FBF7EE]/70 border border-dashed border-[#c96a42]/30 rounded-2xl text-center space-y-2.5">
          <p className="text-xs text-ink/70 font-serif italic leading-relaxed">
            {searchQuery
              ? `No banked books match "${searchQuery}". Tap "Suggest a Book" above to drop it on the shelf!`
              : viewFilter === 'read'
              ? 'No Book Bank picks have been marked as read by the club yet.'
              : 'The Book Bank shelves are wide open — drop the first title you think our circle should read!'}
          </p>
        </div>
      ) : (
        <div className="space-y-3 lg:max-h-[540px] lg:overflow-y-auto lg:pr-1">
          {displayedEntries.map((entry, idx) => {
            const isTopSpotlight =
              viewFilter === 'active' &&
              sort === 'top' &&
              idx === 0 &&
              !searchQuery &&
              (entry.secondsCount || 0) >= 2;
            const isHighlighted = highlightedId === entry.id;
            const canPull =
              Boolean(profile) &&
              hasReviewedPastBotm &&
              !hasUserNominated &&
              entry.status !== 'read' &&
              Boolean(activeBook?.id);

            const spineClass =
              entry.status === 'read'
                ? 'border-l-[3px] border-l-emerald-500 bg-emerald-50/35 border-emerald-200/80'
                : entry.status === 'shortlisted' || isTopSpotlight
                ? 'border-l-[3px] border-l-[#c96a42] bg-[#FBF7EE] border-[#c96a42]/35 shadow-xs'
                : 'border-l-[3px] border-l-[#20070e]/30 bg-[#FBF7EE]/80 border-sage/25 hover:border-burgundy/35';

            return (
              <div
                key={entry.id}
                className={`p-4 rounded-2xl border transition-all space-y-2.5 ${spineClass} ${
                  isHighlighted ? 'ring-2 ring-[#c96a42] ring-offset-1' : ''
                }`}
              >
                <div className="space-y-1.5">
                  {/* Status & Genre Metadata Pills */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isTopSpotlight && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#20070e] text-[#F2A98A]">
                        <Flame size={10} /> Most Backed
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
                    {entry.genreTag && (
                      <span className="text-[9px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-burgundy/8 text-burgundy border border-burgundy/10">
                        {entry.genreTag}
                      </span>
                    )}
                  </div>

                  {/* Book Title & Author */}
                  <div>
                    <h4 className="font-display font-extrabold text-[15px] sm:text-sm text-[#20070e] leading-snug">
                      {entry.title}
                    </h4>
                    <p className="text-xs text-[#c96a42] font-serif italic">by {entry.author}</p>
                  </div>
                </div>

                {/* Editorial Pull-Quote Reason */}
                <p className="text-[13px] sm:text-xs text-ink/80 font-serif italic leading-relaxed border-l-2 border-[#c96a42]/35 pl-3">
                  {entry.reason}
                </p>

                {/* Card Footer: Attribution + Thumb-Friendly Co-sign & Actions */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-sage/15 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] sm:text-[10px] text-ink/50 font-sans truncate">
                      Banked by <strong className="text-ink/75">{entry.suggestedBy}</strong>
                    </span>
                    {entry.isOwner && entry.status === 'open' && (
                      <button
                        type="button"
                        disabled={deletingId === entry.id}
                        onClick={() => handleDeleteOwn(entry)}
                        className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg text-ink/35 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Remove your suggestion"
                        aria-label={`Remove ${entry.title}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    {canPull && (
                      <button
                        type="button"
                        disabled={pullingId === entry.id}
                        onClick={() => handlePull(entry)}
                        className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#c96a42]/12 hover:bg-[#c96a42] active:scale-95 text-[#c96a42] hover:text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
                      >
                        {pullingId === entry.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <ArrowUpRight size={12} />
                        )}
                        <span>Pull to Ballot</span>
                      </button>
                    )}

                    {entry.status !== 'read' && (
                      <button
                        type="button"
                        disabled={!profile || togglingId === entry.id}
                        onClick={() => handleToggleSecond(entry.id)}
                        title={
                          profile
                            ? entry.hasSeconded
                              ? 'Remove your co-sign'
                              : 'Co-sign this book (+1)'
                            : 'Sign in to co-sign'
                        }
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
                          entry.hasSeconded
                            ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-xs'
                            : 'bg-white text-[#20070e] border-[#c96a42]/35 hover:border-[#c96a42] hover:bg-[#c96a42]/10'
                        }`}
                      >
                        {entry.hasSeconded ? (
                          <BookmarkCheck size={13} className="text-[#F2A98A]" />
                        ) : (
                          <BookmarkPlus size={13} className="text-[#c96a42]" />
                        )}
                        <span>{entry.hasSeconded ? 'Co-signed' : 'Co-sign'}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                            entry.hasSeconded
                              ? 'bg-white/15 text-[#F2A98A]'
                              : 'bg-[#20070e]/8 text-[#20070e]'
                          }`}
                        >
                          {entry.secondsCount}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {remainingCount > 0 && (
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + MOBILE_PAGE_SIZE)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-cream/70 hover:bg-cream border border-sage/25 text-xs font-sans font-bold text-burgundy flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ChevronDown size={14} />
              <span>
                Show more ({remainingCount} {remainingCount === 1 ? 'book' : 'books'} remaining)
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
