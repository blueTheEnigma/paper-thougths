"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Download,
  Share2,
  Check,
  MessageSquare,
  Send,
  Compass,
  Award,
  Sparkles,
  Loader2,
  Heart,
} from 'lucide-react';
import { exportBroadsheetCard } from '@/lib/broadsheetCard';
import SoftPatronInvitation from '@/components/patron/SoftPatronInvitation';

export default function ReadPieceClient({ submissionId, currentUser = null }) {
  const [piece, setPiece] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [guestName, setGuestName] = useState(currentUser?.name || '');
  const [noteText, setNoteText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/read/${submissionId}`, { cache: 'no-store' });
        const data = await res.json();
        if (!active) return;
        if (data.success && data.piece) {
          setPiece(data.piece);
        } else {
          setError(data.error || 'This island could not be found.');
        }
      } catch {
        if (active) setError('Could not connect to Paper Thoughts.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (submissionId) load();
    return () => {
      active = false;
    };
  }, [submissionId]);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/read/${submissionId}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleDownloadCard = () => {
    if (!piece) return;
    exportBroadsheetCard({
      id: piece.id,
      title: piece.title,
      genre: piece.genre,
      logline: piece.logline,
      bodyText: piece.bodyText,
      authorName: piece.authorName,
      coverImageUrl: piece.coverImageUrl,
    });
  };

  const handleToggleLike = async () => {
    if (!currentUser) {
      setFeedback({
        type: 'info',
        text: 'Drop a quick note below with your name—no sign-in needed! (Or sign in to leave Leaf applause.)',
      });
      return;
    }

    try {
      const res = await fetch(`/api/read/${submissionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like' }),
      });
      const data = await res.json();
      if (data.success && data.piece) {
        setPiece(data.piece);
        if (data.piece.userLiked) {
          confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
        }
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleSubmitNote = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/read/${submissionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'comment',
          guestName,
          content: noteText,
        }),
      });
      const data = await res.json();
      if (data.success && data.piece) {
        setPiece(data.piece);
        setNoteText('');
        confetti({ particleCount: 40, spread: 60, origin: { y: 0.75 } });
        setFeedback({ type: 'success', text: data.message || 'Your note was delivered!' });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not post note.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while posting note.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FBF7EE] px-4 py-16 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-[#c96a42] mx-auto" />
          <p className="text-sm font-serif italic text-[#20070e]/70">Charting this story island...</p>
        </div>
      </main>
    );
  }

  if (error || !piece) {
    return (
      <main className="min-h-screen bg-[#FBF7EE] px-4 py-16 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-3xl border border-black/10 p-8 text-center space-y-4 shadow-sm">
          <Compass className="w-10 h-10 text-[#c96a42] mx-auto" />
          <h1 className="text-2xl font-display font-bold text-[#20070e]">Island Not Found</h1>
          <p className="text-sm text-[#120308]/65">{error || 'This manuscript may have moved or been archived.'}</p>
          <Link
            href="/village/gallery"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#20070e] text-[#FBF7EE] text-xs font-bold uppercase tracking-wider"
          >
            <ArrowLeft size={14} /> Explore The Living Salon
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FBF7EE] text-[#120308] pb-20 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto pt-4 sm:pt-6 space-y-6">
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/village/gallery"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#20070e]/75 hover:text-[#c96a42] py-2 transition-colors"
          >
            <ArrowLeft size={15} />
            <span>The Living Salon</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-black/10 hover:border-[#c96a42] text-xs font-bold text-[#20070e] shadow-2xs cursor-pointer transition-colors"
            >
              <Download size={14} className="text-[#c96a42]" />
              <span>Card</span>
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] text-xs font-bold shadow-2xs cursor-pointer transition-colors"
            >
              {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
              <span>{copiedLink ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>

        {/* Story Article Card */}
        <article className="bg-white rounded-3xl border border-black/8 shadow-md overflow-hidden">
          {piece.coverImageUrl && (
            <div className="w-full max-h-[340px] sm:max-h-[420px] overflow-hidden bg-[#20070e]/5 relative">
              <img
                src={piece.coverImageUrl}
                alt={piece.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-6 sm:p-10 space-y-6">
            <header className="space-y-3 border-b border-black/8 pb-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#c96a42]/12 border border-[#c96a42]/25 text-[#c96a42] text-[10px] font-mono font-bold uppercase tracking-wider">
                  {piece.genre}
                </span>
                {piece.hasLaurel && (
                  <span className="px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold inline-flex items-center gap-1">
                    <Award size={11} /> Weekly Laurel
                  </span>
                )}
                {piece.tipsReceived > 0 && (
                  <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-mono font-bold">
                    🍂 {piece.tipsReceived} Leaves Tipped
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-display font-bold text-[#20070e] leading-tight">
                {piece.title}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#120308]/65">
                <span className="font-serif italic text-sm text-[#20070e]">
                  by <strong>{piece.authorName}</strong>
                  {piece.authorArchetype ? ` · ${piece.authorArchetype}` : ''}
                </span>
                <button
                  type="button"
                  onClick={handleToggleLike}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    piece.userLiked
                      ? 'bg-[#c96a42] text-white border-[#c96a42]'
                      : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                  }`}
                >
                  <Heart size={13} className={piece.userLiked ? 'fill-current' : ''} />
                  <span>🍃 {piece.likeCount || 0}</span>
                </button>
              </div>

              {piece.logline && (
                <p className="text-sm font-serif italic text-[#120308]/70 bg-[#FBF7EE] border-l-2 border-[#c96a42] px-4 py-3 rounded-r-xl">
                  {piece.logline}
                </p>
              )}
            </header>

            {/* Full Manuscript Body */}
            <div className="font-serif text-base sm:text-lg leading-8 text-[#120308]/90 whitespace-pre-wrap break-words">
              {piece.bodyText}
            </div>
          </div>
        </article>

        {/* Smooth Dual Experience: Light Guest Note Box */}
        <section className="bg-white rounded-3xl border border-black/8 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#20070e] flex items-center gap-2">
              <MessageSquare size={18} className="text-[#c96a42]" />
              <span>Leave a Thought for {piece.authorName}</span>
            </h2>
            <p className="text-xs text-[#120308]/60">
              No sign-up needed — share what line stayed with you or how the piece made you feel.
            </p>
          </div>

          <form onSubmit={handleSubmitNote} className="space-y-3">
            {!currentUser && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/60 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Tunde"
                  className="w-full px-4 py-3 rounded-xl border border-black/12 bg-[#FBF7EE]/50 text-sm focus:outline-none focus:border-[#c96a42]"
                />
              </div>
            )}

            <div>
              <textarea
                rows={3}
                required
                minLength={2}
                maxLength={800}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write a quick encouragement note or reaction..."
                className="w-full px-4 py-3 rounded-xl border border-black/12 bg-[#FBF7EE]/50 text-sm font-serif focus:outline-none focus:border-[#c96a42]"
              />
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-xl text-xs font-medium ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : feedback.type === 'info'
                    ? 'bg-amber-50 text-amber-900 border border-amber-200'
                    : 'bg-red-50 text-red-900 border border-red-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              <span>Send Note</span>
            </button>
          </form>

          {/* Existing Reader Notes */}
          <div className="pt-4 border-t border-black/8 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#120308]/50">
              Reader Notes ({piece.comments?.length || 0})
            </div>
            {(!piece.comments || piece.comments.length === 0) ? (
              <p className="text-xs font-serif italic text-[#120308]/55">
                Be the first reader to leave a note on this island!
              </p>
            ) : (
              <div className="space-y-2.5">
                {piece.comments.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-2xl bg-[#FBF7EE] border border-black/5 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <strong className="text-[#20070e]">{c.displayName}</strong>
                      <span className="text-[#120308]/40">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-serif text-[#120308]/85 leading-relaxed">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Soft Non-Member Patron Invitation */}
        <SoftPatronInvitation variant="story" authorName={piece.authorName} />

        {/* Soft Membership Adventure Invitation */}
        <section className="bg-gradient-to-br from-[#20070e] to-[#2e0b16] text-[#FBF7EE] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg border border-[#c96a42]/25">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-[#F2A98A]">
              <Sparkles size={12} /> The Page Pirate &amp; Paper Thoughts
            </div>
            <h3 className="text-xl sm:text-2xl font-display font-bold">
              Ready to sail the literary seas?
            </h3>
            <p className="text-xs text-[#FBF7EE]/75 font-serif max-w-md">
              Join Paper Thoughts to explore hidden story islands, collect Treasure Chest Leaves, tip writers, and share your own stories.
            </p>
          </div>
          <Link
            href={currentUser ? '/dashboard/review' : '/sign-up'}
            className="shrink-0 w-full sm:w-auto text-center px-6 py-3.5 rounded-xl bg-[#c96a42] hover:bg-[#e07a5f] text-[#120308] text-xs font-bold uppercase tracking-widest transition-colors"
          >
            {currentUser ? 'Enter The Page Pirate →' : 'Join Paper Thoughts →'}
          </Link>
        </section>
      </div>
    </main>
  );
}
