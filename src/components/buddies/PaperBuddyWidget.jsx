"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import {
  Users,
  Sparkles,
  CheckCircle2,
  MessageCircle,
  Search,
  Shuffle,
  Clock,
  BookOpen,
  ArrowRight,
  Loader2,
  X,
  Award,
  HeartHandshake,
} from 'lucide-react';
import PanguinAvatar from '@/components/PanguinAvatar';

export default function PaperBuddyWidget({
  variant = 'dashboard', // 'dashboard' | 'discussion'
  refreshTrigger = 0,
  onLeavesUpdated = null,
}) {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Picker states
  const [editingSignup, setEditingSignup] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuddyId, setSelectedBuddyId] = useState(''); // '' = random

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/paper-buddies', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setState(data);
        setSelectedBuddyId(
          data.signup?.preferredBuddyId ? String(data.signup.preferredBuddyId) : ''
        );
      }
    } catch (err) {
      console.error('Failed to load Paper Buddies:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState, refreshTrigger]);

  const filteredCandidates = useMemo(() => {
    const list = state?.candidates || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        (c.fullName || '').toLowerCase().includes(q) ||
        (c.alias || '').toLowerCase().includes(q) ||
        (c.chapterName || '').toLowerCase().includes(q)
    );
  }, [state?.candidates, searchQuery]);

  const handleOptIn = async (e) => {
    if (e) e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/paper-buddies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'opt_in',
          preferredBuddyId: selectedBuddyId ? Number(selectedBuddyId) : null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setState(data);
        setEditingSignup(false);
        setFeedback({ type: 'success', text: data.message });
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.72 },
          colors: ['#c96a42', '#20070e', '#F2A98A', '#FAF7F2'],
        });
        if (onLeavesUpdated) onLeavesUpdated();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not update Paper Buddy signup.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Connection error while saving your Paper Buddy preference.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOptOut = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/paper-buddies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'opt_out' }),
      });
      const data = await res.json();
      if (data.success) {
        setState(data);
        setSelectedBuddyId('');
        setEditingSignup(false);
        setFeedback({ type: 'success', text: data.message });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not opt out.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while opting out.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl bg-white/70 border border-[#c96a42]/20 p-5 sm:p-6 flex items-center gap-3 text-xs text-ink/60">
        <Loader2 size={16} className="animate-spin text-[#c96a42]" />
        <span>Loading your Paper Buddies circle...</span>
      </div>
    );
  }

  if (!state) return null;

  const { currentMatch, signup, eligibility, nextMonthLabel, currentMonthLabel } = state;

  // On /discussion, only show if user is eligible OR already signed up (avoid clutter for unreviewed visitors)
  if (variant === 'discussion' && !eligibility?.eligible && !signup) {
    return null;
  }

  const showOptInForm = (!signup && eligibility?.eligible) || editingSignup;

  return (
    <div className="space-y-4">
      {/* 1. ACTIVE MATCH REVEAL CARD (Dashboard primary view) */}
      {variant === 'dashboard' && currentMatch && (
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#20070e] via-[#340d18] to-[#120308] text-[#FBF7EE] p-5 sm:p-7 border border-[#c96a42]/35 shadow-xl">
          <div className="absolute -top-16 -right-16 w-52 h-52 rounded-full bg-[#c96a42]/20 blur-3xl pointer-events-none" />
          <div className="relative z-10 space-y-5">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c96a42] text-white text-[10px] font-bold uppercase tracking-wider">
                    {currentMatch.matchType === 'mutual' ? (
                      <>
                        <HeartHandshake size={12} /> Mutual Match
                      </>
                    ) : currentMatch.matchType === 'golden_trio' ? (
                      <>
                        <Sparkles size={12} /> Golden Trio
                      </>
                    ) : (
                      <>
                        <Shuffle size={12} /> Serendipity Match
                      </>
                    )}
                  </span>
                  {currentMatch.chapterMatched && (
                    <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold text-[#F2A98A] uppercase tracking-wider">
                      Same Chapter
                    </span>
                  )}
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#FBF7EE] pt-1">
                  Your {currentMonthLabel} Paper {currentMatch.partners.length > 1 ? 'Buddies' : 'Buddy'}
                </h3>
                {currentMatch.targetBotmTitle && (
                  <p className="text-xs font-serif italic text-[#FBF7EE]/75">
                    Reading together: &ldquo;{currentMatch.targetBotmTitle}&rdquo;
                  </p>
                )}
              </div>

              {/* Completion Bonus Pill */}
              <div
                className={`self-start sm:self-center px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                  currentMatch.completionBonusAwarded
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                    : 'bg-white/8 border-white/15 text-[#F2A98A]'
                }`}
              >
                <Award size={15} className="shrink-0" />
                <span>
                  {currentMatch.completionBonusAwarded
                    ? `+${currentMatch.bonusLeavesAmount} 🍂 Bonus Earned!`
                    : `${currentMatch.finishedCount}/${currentMatch.totalMembers} Finished · +${currentMatch.bonusLeavesAmount} 🍂`}
                </span>
              </div>
            </div>

            {/* Partner Cards (Stack nicely on mobile, 2 cols for Trio on sm+) */}
            <div
              className={`grid grid-cols-1 ${
                currentMatch.partners.length > 1 ? 'sm:grid-cols-2' : ''
              } gap-3.5`}
            >
              {currentMatch.partners.map((partner) => (
                <div
                  key={partner.id}
                  className="rounded-2xl bg-white/8 border border-white/12 p-4 flex flex-col justify-between gap-3.5 backdrop-blur-xs"
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0">
                      <PanguinAvatar
                        lifetimeLeaves={partner.lifetimeLeaves || 0}
                        avatarUrl={partner.avatarUrl}
                        variant="icon"
                        archetype={partner.archetype}
                        foundingBadge={partner.foundingBadge}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-base text-[#FBF7EE] truncate">
                          {partner.fullName}
                        </span>
                        {partner.alias && (
                          <span className="text-[11px] font-mono text-[#F2A98A]">
                            @{partner.alias}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-[#FBF7EE]/70 font-sans">
                        <span className="px-2 py-0.5 rounded-full bg-white/10">
                          {partner.chapterName}
                        </span>
                        {partner.archetype && (
                          <span className="px-2 py-0.5 rounded-full bg-[#c96a42]/25 text-[#F2A98A] capitalize">
                            {partner.archetype}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            partner.finishedTargetBotm
                              ? 'bg-emerald-500/20 text-emerald-200'
                              : 'bg-amber-400/15 text-amber-200'
                          }`}
                        >
                          {partner.finishedTargetBotm ? 'Finished BOTM ✓' : 'Reading...'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mobile-Friendly 44px+ WhatsApp Action */}
                  {partner.hasWhatsapp && partner.whatsappUrl ? (
                    <a
                      href={partner.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#c96a42] hover:bg-[#F2A98A] text-[#20070e] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md"
                    >
                      <MessageCircle size={15} />
                      <span>Say Hi on WhatsApp</span>
                    </a>
                  ) : (
                    <div className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[#FBF7EE]/65 text-[11px] flex items-center justify-center text-center">
                      No WhatsApp number listed yet — look for {partner.alias ? `@${partner.alias}` : partner.fullName} in the Salon!
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Accountability Reminder */}
            {!currentMatch.selfHasWhatsapp && (
              <div className="p-3 rounded-2xl bg-amber-400/15 border border-amber-300/30 text-[11px] text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  Tip: Add your WhatsApp number in Settings so your Paper Buddy can reach you in 1 tap!
                </span>
              </div>
            )}
            {!currentMatch.completionBonusAwarded && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs text-[#FBF7EE]/80">
                <span className="font-serif italic">
                  {currentMatch.selfFinished
                    ? 'You finished this month’s BOTM! Nudge your buddy on WhatsApp so you both unlock +25 Leaves.'
                    : 'Finish and review this month’s Book of the Month together—when every member of your circle finishes, you each earn +25 Leaves!'}
                </span>
                {!currentMatch.selfFinished && (
                  <Link
                    href="/discussion"
                    className="shrink-0 min-h-[40px] px-4 py-2 rounded-xl bg-white/12 hover:bg-white/20 text-[#FBF7EE] font-bold text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <BookOpen size={13} />
                    <span>Open BOTM Salon</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. NEXT MONTH OPT-IN / POOL STATUS CARD */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 shadow-sm space-y-4 ${
          variant === 'discussion'
            ? 'bg-gradient-to-br from-[#FAF7F2] to-[#FFF5EC] border-[#c96a42]/35'
            : 'bg-white border-sage/20'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#c96a42]">
              <Users size={13} />
              <span>Paper Buddies · {nextMonthLabel}</span>
            </div>
            <h4 className="font-display text-lg sm:text-xl font-bold text-burgundy leading-snug">
              {signup
                ? `You’re In for ${nextMonthLabel}!`
                : eligibility?.eligible
                ? `Join ${nextMonthLabel} Paper Buddies`
                : `Unlock ${nextMonthLabel} Paper Buddies`}
            </h4>
          </div>
          {signup && !editingSignup && (
            <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
              <CheckCircle2 size={12} /> Opted In
            </span>
          )}
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-medium flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-red-50 border border-red-200 text-red-900'
            }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Case A: Not Eligible yet */}
        {!signup && !eligibility?.eligible && (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm font-serif text-ink/75 leading-relaxed">
              {eligibility?.reason ||
                'Finish and review the current Book of the Month to join next month’s active reading buddy pool.'}
            </p>
            <Link
              href="/discussion"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-burgundy hover:bg-ink text-cream text-xs font-bold uppercase tracking-wider transition-all shadow-sm"
            >
              <BookOpen size={14} />
              <span>Go to BOTM Salon</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        )}

        {/* Case B: Already Signed Up (View Mode) */}
        {signup && !editingSignup && (
          <div className="space-y-3.5">
            <div className="p-3.5 rounded-2xl bg-cream/70 border border-sage/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs text-ink/80">
                <span className="text-ink/50 block text-[10px] uppercase tracking-wider font-bold">
                  Your Pairing Preference
                </span>
                <span className="font-bold text-burgundy">
                  {signup.preferredBuddyId
                    ? `${signup.preferredBuddyName}${
                        signup.preferredBuddyAlias ? ` (@${signup.preferredBuddyAlias})` : ''
                      }`
                    : '🎲 Surprise Me (Chapter-Weighted Random)'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink/60">
                <Clock size={12} className="text-[#c96a42]" />
                Pairs reveal on the 5th of {nextMonthLabel.split(' ')[0]}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingSignup(true);
                  setFeedback(null);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-burgundy/10 hover:bg-burgundy/15 text-burgundy text-xs font-bold transition-colors cursor-pointer"
              >
                Change Preference
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleOptOut}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 hover:border-red-300 hover:text-red-700 text-ink/65 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Opt Out
              </button>
            </div>
          </div>
        )}

        {/* Case C: Opt-In / Edit Form */}
        {showOptInForm && (
          <form onSubmit={handleOptIn} className="space-y-4">
            <p className="text-xs font-serif text-ink/75 leading-relaxed">
              You finished <strong>&ldquo;{eligibility?.qualifyingBotm?.title || 'the BOTM'}&rdquo;</strong>!
              Opt in to get paired for {nextMonthLabel}. Mutual picks lock in first (1-month repeat
              cooldown); one-way or open picks go into our chapter-weighted random pool.
            </p>

            {/* Mobile-Friendly Buddy Picker */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-ink/65">
                  Who would you like to read with? (Optional)
                </label>
                {selectedBuddyId && (
                  <button
                    type="button"
                    onClick={() => setSelectedBuddyId('')}
                    className="text-[11px] font-bold text-[#c96a42] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <X size={12} /> Clear pick
                  </button>
                )}
              </div>

              {/* Random Default Option */}
              <button
                type="button"
                onClick={() => setSelectedBuddyId('')}
                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  !selectedBuddyId
                    ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-sm'
                    : 'bg-white text-ink border-black/10 hover:border-[#c96a42]/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Shuffle
                    size={15}
                    className={!selectedBuddyId ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
                  />
                  <div>
                    <div className="text-xs font-bold">Surprise Me (Random Match)</div>
                    <div
                      className={`text-[10px] ${
                        !selectedBuddyId ? 'text-[#FBF7EE]/70' : 'text-ink/55'
                      }`}
                    >
                      Prioritizes active readers in your chapter
                    </div>
                  </div>
                </div>
                {!selectedBuddyId && <CheckCircle2 size={16} className="text-[#F2A98A] shrink-0" />}
              </button>

              {/* Search Input */}
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Or search a member by name, @alias, or chapter..."
                  className="w-full min-h-[44px] pl-9 pr-3.5 py-2 rounded-xl border border-black/12 bg-white text-xs text-ink focus:outline-none focus:border-[#c96a42]"
                />
              </div>

              {/* Scrollable Candidate List */}
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {filteredCandidates.length === 0 ? (
                  <p className="text-[11px] text-ink/50 italic py-2 text-center">
                    No members match &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  filteredCandidates.map((c) => {
                    const isSelected = String(c.id) === selectedBuddyId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={c.isLastMonthBuddy}
                        onClick={() => setSelectedBuddyId(String(c.id))}
                        className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                          c.isLastMonthBuddy
                            ? 'bg-black/[0.03] border-black/8 opacity-55 cursor-not-allowed'
                            : isSelected
                            ? 'bg-[#c96a42]/12 border-[#c96a42] text-[#20070e] cursor-pointer'
                            : 'bg-white border-black/8 hover:border-[#c96a42]/40 cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ink truncate">
                            {c.fullName}
                            {c.alias && (
                              <span className="ml-1.5 font-mono text-[11px] text-[#c96a42]">
                                @{c.alias}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-ink/55">{c.chapterName}</div>
                        </div>
                        {c.isLastMonthBuddy ? (
                          <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            Cooldown (Last Month)
                          </span>
                        ) : isSelected ? (
                          <CheckCircle2 size={15} className="text-[#c96a42] shrink-0" />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 min-h-[46px] px-5 py-3 rounded-xl bg-burgundy hover:bg-ink text-cream font-bold text-xs uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>{signup ? 'Save Updated Pick' : `Join ${nextMonthLabel} Paper Buddies`}</span>
                  </>
                )}
              </button>
              {editingSignup && (
                <button
                  type="button"
                  onClick={() => setEditingSignup(false)}
                  className="min-h-[46px] px-4 py-3 rounded-xl border border-black/12 text-xs font-bold text-ink/70 hover:bg-black/5 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
