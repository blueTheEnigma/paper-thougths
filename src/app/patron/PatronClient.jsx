"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import {
  HeartHandshake,
  Sparkles,
  Award,
  BookOpen,
  Feather,
  Coins,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  ArrowRight,
  Gift,
  Users,
  MapPin,
  Download,
} from 'lucide-react';
import { exportPatronBroadsheetCard } from '@/lib/broadsheetCard';

const NAIRA_PRESETS = [
  { amount: 2000, impact: '1 paperback' },
  { amount: 5000, impact: 'Salon circle' },
  { amount: 10000, impact: 'Anthology fund' },
  { amount: 25000, impact: 'Chapter grant' },
  { amount: 50000, impact: 'Benefactor' },
];
const CHAPTER_NAIRA_PRESETS = [
  { amount: 500, impact: 'Tea & snacks' },
  { amount: 1000, impact: 'Circle treats' },
  { amount: 2000, impact: '1 paperback' },
  { amount: 5000, impact: 'Host a meetup' },
];
const CHAPTER_LEAVES_PRESETS = [50, 100, 200, 500];
const LEAVE_BUNDLES = [
  { leaves: 50, naira: 500, label: 'Sprout Gift' },
  { leaves: 100, naira: 1000, label: 'Chapter Boost' },
  { leaves: 200, naira: 2000, label: 'Salon Circle' },
  { leaves: 500, naira: 5000, label: 'Press Patron' },
  { leaves: 1000, naira: 10000, label: 'Anthology Anchor' },
];
const LEAF_GIFTS = [5, 10, 25, 50];

export default function PatronClient({
  paystackPublicKey = '',
  initialUser = null,
  initialPillar = 'fund', // 'fund' | 'chapter'
}) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Top-level Pillar: 'chapter' | 'fund'
  const [pillar, setPillar] = useState(initialPillar === 'chapter' ? 'chapter' : 'fund');

  // Modes:
  // - Central Literary Fund: 'cash_paystack' | 'leaves_purchase_donation' | 'leaves_donation'
  // - Chapter Culture Fund: 'chapter_paystack' | 'chapter_leaves'
  const [mode, setMode] = useState(
    initialPillar === 'chapter' ? 'chapter_paystack' : 'cash_paystack'
  );

  // Chapter Culture Fund state
  const [selectedChapterId, setSelectedChapterId] = useState(
    initialUser?.chapterId ? String(initialUser.chapterId) : ''
  );
  const [selectedChapterNaira, setSelectedChapterNaira] = useState(500);
  const [customChapterNaira, setCustomChapterNaira] = useState('');
  const [selectedChapterLeaves, setSelectedChapterLeaves] = useState(50);
  const [customChapterLeaves, setCustomChapterLeaves] = useState('');

  // Central Literary Fund state
  const [selectedNaira, setSelectedNaira] = useState(5000);
  const [customNaira, setCustomNaira] = useState('');
  const [selectedBundle, setSelectedBundle] = useState(100);
  const [selectedLeaves, setSelectedLeaves] = useState(10);
  const [customLeaves, setCustomLeaves] = useState('');

  const [donorName, setDonorName] = useState(initialUser?.name || '');
  const [donorEmail, setDonorEmail] = useState(initialUser?.email || '');
  const [note, setNote] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Wall filter: 'all' | 'chapter' | 'fund'
  const [wallFilter, setWallFilter] = useState('all');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [lastPatronCard, setLastPatronCard] = useState(null);

  const applySummaryPayload = (data) => {
    setSummary({
      stats: data.stats,
      wallOfPatrons: data.wallOfPatrons,
      user: data.user,
      chapterFund: data.chapterFund,
    });
    if (data.user) {
      if (!donorName) setDonorName(data.user.name || '');
      if (!donorEmail) setDonorEmail(data.user.email || '');
    }
    if (!selectedChapterId && data.chapterFund?.chapters?.length) {
      const preferred =
        data.user?.chapterId ||
        data.chapterFund.userChapterStatus?.chapterId ||
        data.chapterFund.chapters[0].id;
      if (preferred) setSelectedChapterId(String(preferred));
    }
  };

  const loadSummary = async () => {
    try {
      const res = await fetch('/api/patron', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        applySummaryPayload(data);
      }
    } catch (err) {
      console.error('Failed to load patronage data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load Paystack Inline V2 dynamically
  useEffect(() => {
    if (typeof window !== 'undefined' && !document.getElementById('paystack-inline-js')) {
      const script = document.createElement('script');
      script.src = 'https://js.paystack.co/v2/inline.js';
      script.async = true;
      script.id = 'paystack-inline-js';
      document.body.appendChild(script);
    }
  }, []);

  const currentUser = summary?.user || initialUser;
  const spendableLeaves = currentUser?.spendableLeaves ?? 0;
  const chapterFund = summary?.chapterFund || null;
  const chapters = chapterFund?.chapters || [];
  const activeChapter =
    chapters.find((c) => String(c.id) === String(selectedChapterId)) || chapters[0] || null;
  const nairaPerLeaf = chapterFund?.nairaPerLeaf || 10;

  const handlePillarSwitch = (nextPillar) => {
    setPillar(nextPillar);
    setFeedback(null);
    if (nextPillar === 'chapter') {
      setMode('chapter_paystack');
    } else {
      setMode('cash_paystack');
    }
  };

  const firePatronConfetti = () => {
    confetti({
      particleCount: 65,
      spread: 70,
      origin: { y: 0.7 },
      colors: ['#c96a42', '#20070e', '#F2A98A', '#e6c594'],
    });
  };

  const resolveActiveNaira = () => {
    const custom = parseInt(customNaira, 10);
    if (!Number.isNaN(custom) && custom > 0) return custom;
    return selectedNaira;
  };

  const resolveActiveLeaves = () => {
    const custom = parseInt(customLeaves, 10);
    if (!Number.isNaN(custom) && custom > 0) return custom;
    return selectedLeaves;
  };

  const resolveChapterNaira = () => {
    const custom = parseInt(customChapterNaira, 10);
    if (!Number.isNaN(custom) && custom > 0) return custom;
    return selectedChapterNaira;
  };

  const resolveChapterLeaves = () => {
    const custom = parseInt(customChapterLeaves, 10);
    if (!Number.isNaN(custom) && custom > 0) return custom;
    return selectedChapterLeaves;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const isLeavesOnlyMode = mode === 'leaves_donation' || mode === 'chapter_leaves';

    if (isLeavesOnlyMode) {
      if (!currentUser) {
        setFeedback({ type: 'error', text: 'Please sign in to contribute from your Leaves balance.' });
        return;
      }
      const amount = mode === 'chapter_leaves' ? resolveChapterLeaves() : resolveActiveLeaves();
      const minRequired = mode === 'chapter_leaves' ? 50 : 1;

      if (!amount || amount < minRequired) {
        setFeedback({
          type: 'error',
          text:
            mode === 'chapter_leaves'
              ? 'Minimum monthly Chapter contribution in Leaves is 50 🍂 (₦500 equivalent).'
              : 'Enter at least 1 Leave to gift.',
        });
        return;
      }
      if (amount > spendableLeaves) {
        setFeedback({
          type: 'error',
          text: `You currently have ${spendableLeaves} spendable Leaves.`,
        });
        return;
      }
      if (mode === 'chapter_leaves' && !activeChapter?.id) {
        setFeedback({ type: 'error', text: 'Please select a Chapter to support.' });
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/api/patron', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            leavesAmount: amount,
            chapterId: mode === 'chapter_leaves' ? activeChapter.id : undefined,
            donorName: donorName.trim() || currentUser.name,
            donorEmail: donorEmail.trim() || currentUser.email,
            note,
            isAnonymous,
          }),
        });
        const data = await res.json();
        if (data.success) {
          applySummaryPayload(data);
          setNote('');
          setCustomLeaves('');
          setCustomChapterLeaves('');
          firePatronConfetti();
          setLastPatronCard(data.wallOfPatrons?.[0] || null);
          setFeedback({ type: 'success', text: data.message });
        } else {
          setFeedback({ type: 'error', text: data.error || 'Could not process Leaves contribution.' });
        }
      } catch {
        setFeedback({ type: 'error', text: 'Network error while recording your contribution.' });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Paystack flows
    if (mode === 'chapter_paystack' && !activeChapter?.id) {
      setFeedback({ type: 'error', text: 'Please select a Chapter to support.' });
      return;
    }

    const paystackKey = paystackPublicKey || process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!paystackKey) {
      setFeedback({ type: 'error', text: 'Paystack checkout is not configured yet.' });
      return;
    }
    if (typeof window === 'undefined' || !window.PaystackPop) {
      setFeedback({
        type: 'error',
        text: 'Payment script is still loading. Please try again in a moment.',
      });
      return;
    }

    const emailToUse = (donorEmail || currentUser?.email || '').trim();
    if (!emailToUse || !emailToUse.includes('@')) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid email address for your Paystack receipt.',
      });
      return;
    }

    const bundleObj = LEAVE_BUNDLES.find((b) => b.leaves === selectedBundle) || LEAVE_BUNDLES[1];
    const nairaTotal =
      mode === 'leaves_purchase_donation'
        ? bundleObj.naira
        : mode === 'chapter_paystack'
        ? resolveChapterNaira()
        : resolveActiveNaira();

    if (!nairaTotal || nairaTotal < 500) {
      setFeedback({ type: 'error', text: 'Minimum Paystack contribution is ₦500.' });
      return;
    }

    setSubmitting(true);
    try {
      const popup = new window.PaystackPop();
      popup.newTransaction({
        key: paystackKey,
        email: emailToUse,
        amount: nairaTotal * 100,
        currency: 'NGN',
        ref: `PT-${mode === 'chapter_paystack' ? 'CH' : 'PATRON'}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        onSuccess: async (transaction) => {
          try {
            const res = await fetch('/api/patron', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                mode,
                reference: transaction.reference,
                bundleAmount: mode === 'leaves_purchase_donation' ? bundleObj.leaves : undefined,
                chapterId: mode === 'chapter_paystack' ? activeChapter?.id : undefined,
                donorName: donorName.trim() || 'Kindred Patron',
                donorEmail: emailToUse,
                note,
                isAnonymous,
              }),
            });
            const data = await res.json();
            if (data.success) {
              applySummaryPayload(data);
              setNote('');
              setCustomNaira('');
              setCustomChapterNaira('');
              firePatronConfetti();
              setLastPatronCard(data.wallOfPatrons?.[0] || null);
              setFeedback({ type: 'success', text: data.message });
            } else {
              setFeedback({
                type: 'error',
                text: data.error || 'Could not verify Paystack contribution.',
              });
            }
          } catch {
            setFeedback({
              type: 'error',
              text: `Connection issue verifying payment. Keep reference: ${transaction.reference}`,
            });
          } finally {
            setSubmitting(false);
          }
        },
        onCancel: () => {
          setSubmitting(false);
        },
        onError: () => {
          setSubmitting(false);
          setFeedback({
            type: 'error',
            text: 'An error occurred in Paystack checkout. Please try again.',
          });
        },
      });
    } catch {
      setSubmitting(false);
      setFeedback({
        type: 'error',
        text: 'Unable to open Paystack checkout. Please refresh and retry.',
      });
    }
  };

  const stats = summary?.stats || {
    totalNaira: 0,
    totalLeaves: 0,
    totalContributions: 0,
    patronCount: 0,
  };
  const wall = summary?.wallOfPatrons || [];
  const filteredWall = wall.filter((entry) => {
    const isChap =
      entry.contributionType === 'chapter_paystack' ||
      entry.contributionType === 'chapter_leaves';
    if (wallFilter === 'chapter') return isChap;
    if (wallFilter === 'fund') return !isChap;
    return true;
  });

  const activeChapterProgress = activeChapter
    ? Math.min(100, Math.round((activeChapter.totalValueNaira / (activeChapter.monthlyGoalNaira || 15000)) * 100))
    : 0;

  return (
    <div className="min-h-screen bg-[#FBF7EE] text-[#120308] pb-24 selection:bg-[#F2A98A]/30">
      {/* Sanctuary Patron Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#20070e] via-[#2c0b16] to-[#17040a] text-[#FBF7EE] p-6 sm:p-11 shadow-2xl border border-[#c96a42]/25">
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#c96a42]/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#F2A98A]/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F2A98A]/10 border border-[#F2A98A]/25 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#F2A98A]">
              <HeartHandshake size={13} />
              Patronage &amp; Chapter Culture Fund
            </div>
            <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight leading-tight text-[#FBF7EE]">
              Keep the Lantern Lit Across Every Chapter
            </h1>
            <p className="font-serif italic text-sm sm:text-lg text-[#FBF7EE]/80 leading-relaxed">
              Back your local chapter&apos;s monthly physical hangouts (from ₦500 or 50 Leaves) or
              support the central Paper Thoughts Literary Fund for emerging African writers.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {currentUser?.isPatron && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-200 text-xs font-bold">
                  <Award size={14} />
                  Honored Literary Patron
                </div>
              )}
              {chapterFund?.userChapterStatus?.contributedThisMonth && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-400/15 border border-emerald-300/35 text-emerald-200 text-xs font-bold">
                  <CheckCircle2 size={14} />
                  {chapterFund.currentMonthLabel} Chapter Patron
                </div>
              )}
            </div>
          </div>

          {/* Live Aggregate Impact Cards */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-7">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-xs">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]/80 mb-1">
                Total Naira Raised
              </div>
              <div className="text-2xl sm:text-3xl font-display font-extrabold text-[#FBF7EE]">
                {loading ? '—' : `₦${stats.totalNaira.toLocaleString()}`}
              </div>
              <p className="text-[11px] text-[#FBF7EE]/60 mt-1">Direct Naira &amp; chapter backing</p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-xs">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]/80 mb-1">
                Paper Leaves Contributed
              </div>
              <div className="text-2xl sm:text-3xl font-display font-extrabold text-[#FBF7EE]">
                {loading ? '—' : `${stats.totalLeaves.toLocaleString()} 🍂`}
              </div>
              <p className="text-[11px] text-[#FBF7EE]/60 mt-1">Redeemed for chapters &amp; writers</p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-xs">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]/80 mb-1">
                Patrons on the Wall
              </div>
              <div className="text-2xl sm:text-3xl font-display font-extrabold text-[#FBF7EE]">
                {loading ? '—' : stats.patronCount.toLocaleString()}
              </div>
              <p className="text-[11px] text-[#FBF7EE]/60 mt-1">Members &amp; friends backing the craft</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace: Contribution Studio + Wall of Patrons */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Contribution Studio */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-black/8 shadow-sm p-5 sm:p-8 space-y-6">
          {/* Top-level Pillar Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#FBF7EE] border border-black/8">
            <button
              type="button"
              onClick={() => handlePillarSwitch('chapter')}
              className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                pillar === 'chapter'
                  ? 'bg-[#20070e] text-[#FBF7EE] shadow-md'
                  : 'text-[#20070e]/70 hover:text-[#20070e]'
              }`}
            >
              <MapPin size={15} className={pillar === 'chapter' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
              <span>Chapter Culture</span>
            </button>
            <button
              type="button"
              onClick={() => handlePillarSwitch('fund')}
              className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                pillar === 'fund'
                  ? 'bg-[#20070e] text-[#FBF7EE] shadow-md'
                  : 'text-[#20070e]/70 hover:text-[#20070e]'
              }`}
            >
              <HeartHandshake size={15} className={pillar === 'fund' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
              <span>Literary Fund</span>
            </button>
          </div>

          {pillar === 'chapter' ? (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#20070e]">
                  Monthly Chapter Culture Fund
                </h2>
                <p className="text-xs sm:text-sm text-[#120308]/65 mt-1 leading-relaxed">
                  Voluntary ₦500+ (or 50+ Paper Leaves) each month to power physical hangouts,
                  tea circles, and chapter events. Leaves are redeemed 1:10 (50 🍂 = ₦500) with
                  your Chapter Accountant.
                </p>
              </div>

              {/* Chapter Picker Pills */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#20070e]/70">
                  Select Chapter ({chapterFund?.currentMonthLabel || 'This Month'})
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {chapters.map((ch) => {
                    const active = String(ch.id) === String(activeChapter?.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setSelectedChapterId(String(ch.id))}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer truncate ${
                          active
                            ? 'bg-[#c96a42] text-white border-[#c96a42] shadow-xs'
                            : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                        }`}
                      >
                        {ch.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Chapter Monthly Progress Bar */}
              {activeChapter && (
                <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/20 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#20070e]">
                    <span className="flex items-center gap-1.5">
                      <MapPin size={14} className="text-[#c96a42]" />
                      {activeChapter.name} · {chapterFund?.currentMonthLabel}
                    </span>
                    <span className="text-[#c96a42]">
                      ₦{activeChapter.totalValueNaira.toLocaleString()} raised
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-black/8 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#c96a42] to-[#20070e] transition-all duration-500"
                      style={{ width: `${activeChapterProgress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#120308]/60">
                    <span>
                      {activeChapter.contributorCount}{' '}
                      {activeChapter.contributorCount === 1 ? 'chapter patron' : 'chapter patrons'} this month
                    </span>
                    <span>
                      Monthly target: ₦{(activeChapter.monthlyGoalNaira || 15000).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              {/* Chapter Payment Mode Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('chapter_paystack');
                    setFeedback(null);
                  }}
                  className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    mode === 'chapter_paystack'
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                      : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs mb-1">
                    <Gift size={14} className={mode === 'chapter_paystack' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
                    Pay with Naira (Paystack)
                  </div>
                  <p className={`text-[11px] leading-snug ${mode === 'chapter_paystack' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'}`}>
                    Minimum ₦500 · Instant verification
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('chapter_leaves');
                    setFeedback(null);
                  }}
                  className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    mode === 'chapter_leaves'
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                      : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs mb-1">
                    <Feather size={14} className={mode === 'chapter_leaves' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
                    Pay with Paper Leaves
                  </div>
                  <p className={`text-[11px] leading-snug ${mode === 'chapter_leaves' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'}`}>
                    50 🍂 = ₦500 · {currentUser ? `${spendableLeaves} 🍂 available` : 'Sign in required'}
                  </p>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#20070e]">
                  Support the Literary Fund
                </h2>
                <p className="text-xs sm:text-sm text-[#120308]/65 mt-1">
                  Open to both kindred guests and clubhouse Lore Keepers. Choose how you wish to nourish the community.
                </p>
              </div>

              {/* 3-Path Mode Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => { setMode('cash_paystack'); setFeedback(null); }}
                  className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    mode === 'cash_paystack'
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                      : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs mb-1">
                    <Gift size={14} className={mode === 'cash_paystack' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
                    Direct Cash Gift
                  </div>
                  <p className={`text-[11px] leading-snug ${mode === 'cash_paystack' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'}`}>
                    Gift Naira via Paystack
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => { setMode('leaves_purchase_donation'); setFeedback(null); }}
                  className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    mode === 'leaves_purchase_donation'
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                      : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs mb-1">
                    <Coins size={14} className={mode === 'leaves_purchase_donation' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
                    Sponsor Leaves
                  </div>
                  <p className={`text-[11px] leading-snug ${mode === 'leaves_purchase_donation' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'}`}>
                    Buy Leaves into the Fund
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => { setMode('leaves_donation'); setFeedback(null); }}
                  className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    mode === 'leaves_donation'
                      ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                      : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs mb-1">
                    <Feather size={14} className={mode === 'leaves_donation' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
                    Gift Your Leaves
                  </div>
                  <p className={`text-[11px] leading-snug ${mode === 'leaves_donation' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'}`}>
                    {currentUser ? `${spendableLeaves} 🍂 available` : 'For signed-in members'}
                  </p>
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Chapter Paystack Amount Controls */}
            {mode === 'chapter_paystack' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
                  Contribution Amount (Min ₦500)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CHAPTER_NAIRA_PRESETS.map((preset) => (
                    <button
                      key={preset.amount}
                      type="button"
                      onClick={() => {
                        setSelectedChapterNaira(preset.amount);
                        setCustomChapterNaira('');
                      }}
                      className={`min-h-[54px] py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center justify-center ${
                        !customChapterNaira && selectedChapterNaira === preset.amount
                          ? 'bg-[#c96a42] text-white border-[#c96a42] shadow-xs'
                          : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                      }`}
                    >
                      <span>₦{preset.amount.toLocaleString()}</span>
                      <span
                        className={`text-[10px] font-normal mt-0.5 ${
                          !customChapterNaira && selectedChapterNaira === preset.amount
                            ? 'text-white/85'
                            : 'text-[#120308]/55'
                        }`}
                      >
                        {preset.impact}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#120308]/60">Custom (₦):</span>
                  <input
                    type="number"
                    min="500"
                    step="100"
                    placeholder="e.g. 1500"
                    value={customChapterNaira}
                    onChange={(e) => setCustomChapterNaira(e.target.value)}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-sm font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
                  />
                </div>
              </div>
            )}

            {/* Chapter Leaves Amount Controls */}
            {mode === 'chapter_leaves' && (
              <div className="space-y-3">
                {!currentUser ? (
                  <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-[#20070e]/80">
                      <Lock size={16} className="text-[#c96a42] shrink-0 mt-0.5" />
                      <span>Sign in to contribute from your Paper Leaves wallet (50 🍂 = ₦500).</span>
                    </div>
                    <Link
                      href="/sign-in?redirect_url=/patron?tab=chapter"
                      className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#20070e] text-[#FBF7EE] text-xs font-bold uppercase tracking-wider hover:bg-[#c96a42] transition-colors flex items-center justify-center"
                    >
                      Sign In
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
                        Leaves to Contribute (Min 50 🍂)
                      </label>
                      <span className="text-xs font-bold text-[#c96a42]">
                        Balance: {spendableLeaves} 🍂 (₦{(spendableLeaves * nairaPerLeaf).toLocaleString()})
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {CHAPTER_LEAVES_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={spendableLeaves < amt}
                          onClick={() => {
                            setSelectedChapterLeaves(amt);
                            setCustomChapterLeaves('');
                          }}
                          className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                            !customChapterLeaves && selectedChapterLeaves === amt
                              ? 'bg-[#c96a42] text-white border-[#c96a42]'
                              : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                          }`}
                        >
                          <div>{amt} 🍂</div>
                          <div className={`text-[10px] ${!customChapterLeaves && selectedChapterLeaves === amt ? 'text-white/85' : 'text-[#120308]/55'}`}>
                            = ₦{(amt * nairaPerLeaf).toLocaleString()}
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#120308]/60">Custom (🍂):</span>
                      <input
                        type="number"
                        min="50"
                        max={Math.max(spendableLeaves, 50)}
                        placeholder="Min 50 🍂"
                        value={customChapterLeaves}
                        onChange={(e) => setCustomChapterLeaves(e.target.value)}
                        className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-sm font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
                      />
                      <span className="text-xs font-bold text-[#c96a42] shrink-0">
                        = ₦{(resolveChapterLeaves() * nairaPerLeaf).toLocaleString()}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Central Literary Fund: Cash Paystack */}
            {mode === 'cash_paystack' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
                  Select Gift Amount (NGN)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {NAIRA_PRESETS.map((preset) => (
                    <button
                      key={preset.amount}
                      type="button"
                      onClick={() => { setSelectedNaira(preset.amount); setCustomNaira(''); }}
                      className={`min-h-[54px] py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center justify-center ${
                        !customNaira && selectedNaira === preset.amount
                          ? 'bg-[#c96a42] text-white border-[#c96a42] shadow-xs'
                          : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                      }`}
                    >
                      <span>₦{preset.amount.toLocaleString()}</span>
                      <span
                        className={`text-[10px] font-normal mt-0.5 ${
                          !customNaira && selectedNaira === preset.amount
                            ? 'text-white/85'
                            : 'text-[#120308]/55'
                        }`}
                      >
                        {preset.impact}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#120308]/60">Or custom (₦):</span>
                  <input
                    type="number"
                    min="500"
                    step="100"
                    placeholder="e.g. 15000"
                    value={customNaira}
                    onChange={(e) => setCustomNaira(e.target.value)}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-sm font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
                  />
                </div>
              </div>
            )}

            {/* Central Literary Fund: Sponsor Leaves Bundle */}
            {mode === 'leaves_purchase_donation' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
                  Choose a Paper Leaves Bundle to Sponsor
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LEAVE_BUNDLES.map((b) => (
                    <button
                      key={b.leaves}
                      type="button"
                      onClick={() => setSelectedBundle(b.leaves)}
                      className={`min-h-[56px] flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        selectedBundle === b.leaves
                          ? 'bg-[#c96a42]/12 border-[#c96a42] text-[#20070e] shadow-xs'
                          : 'bg-[#FBF7EE]/60 border-black/10 text-[#20070e] hover:border-[#c96a42]/50'
                      }`}
                    >
                      <div className="text-left">
                        <div className="text-sm font-bold">{b.leaves} 🍂 Leaves</div>
                        <div className="text-[11px] text-[#120308]/60">{b.label}</div>
                      </div>
                      <div className="text-sm font-display font-bold text-[#c96a42]">
                        ₦{b.naira.toLocaleString()}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Central Literary Fund: Gift Leaves from Balance */}
            {mode === 'leaves_donation' && (
              <div className="space-y-3">
                {!currentUser ? (
                  <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-[#20070e]/80">
                      <Lock size={16} className="text-[#c96a42] shrink-0 mt-0.5" />
                      <span>Sign in to your Lore Keeper account to gift Paper Leaves straight from your balance.</span>
                    </div>
                    <Link
                      href="/sign-in?redirect_url=/patron"
                      className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#20070e] text-[#FBF7EE] text-xs font-bold uppercase tracking-wider hover:bg-[#c96a42] transition-colors flex items-center justify-center"
                    >
                      Sign In
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
                        Leaves to Gift from Balance
                      </label>
                      <span className="text-xs font-bold text-[#c96a42]">
                        Available: {spendableLeaves} 🍂
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {LEAF_GIFTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          disabled={spendableLeaves < amt}
                          onClick={() => { setSelectedLeaves(amt); setCustomLeaves(''); }}
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                            !customLeaves && selectedLeaves === amt
                              ? 'bg-[#c96a42] text-white border-[#c96a42]'
                              : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                          }`}
                        >
                          {amt} 🍂
                        </button>
                      ))}
                      <input
                        type="number"
                        min="1"
                        max={Math.max(spendableLeaves, 1)}
                        placeholder="Custom 🍂"
                        value={customLeaves}
                        onChange={(e) => setCustomLeaves(e.target.value)}
                        className="w-28 min-h-[44px] px-3 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-xs font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Identity & Anonymity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-black/8">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/65 mb-1">
                  Your Name {isAnonymous && '(Shown privately only)'}
                </label>
                <input
                  type="text"
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="e.g. Amina Bello"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/12 bg-[#FBF7EE]/40 text-sm focus:outline-none focus:border-[#c96a42]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/65 mb-1">
                  Email {mode !== 'leaves_donation' && mode !== 'chapter_leaves' ? '(Required for Paystack receipt)' : '(Optional)'}
                </label>
                <input
                  type="email"
                  required={mode !== 'leaves_donation' && mode !== 'chapter_leaves'}
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/12 bg-[#FBF7EE]/40 text-sm focus:outline-none focus:border-[#c96a42]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/65 mb-1">
                {pillar === 'chapter'
                  ? 'Note for Your Chapter (Optional)'
                  : 'Word of Encouragement for Writers (Optional)'}
              </label>
              <textarea
                rows={2}
                maxLength={280}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  pillar === 'chapter'
                    ? 'For tea, chairs, and good book talk this month...'
                    : 'Keep telling honest stories...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/12 bg-[#FBF7EE]/40 text-sm font-serif italic focus:outline-none focus:border-[#c96a42]"
              />
            </div>

            <label className="flex items-center gap-2.5 min-h-[44px] text-xs text-[#20070e]/85 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="w-4 h-4 accent-[#c96a42] rounded shrink-0"
              />
              <span>
                <strong>Contribute Anonymously</strong> — appear as <em>Anonymous Patron</em> on the Wall of Patrons
              </span>
            </label>

            {feedback && (
              <div
                className={`p-3.5 rounded-2xl text-xs sm:text-sm space-y-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {feedback.type === 'success' && <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />}
                  <span>{feedback.text}</span>
                </div>
                {feedback.type === 'success' && lastPatronCard && (
                  <button
                    type="button"
                    onClick={() =>
                      exportPatronBroadsheetCard({
                        displayName: lastPatronCard.displayName,
                        chapterName: lastPatronCard.chapterName,
                        tierLabel: lastPatronCard.tierLabel,
                        tierBadge: lastPatronCard.tierBadge,
                        note: lastPatronCard.note,
                        monthLabel: lastPatronCard.contributionMonthLabel,
                      })
                    }
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] hover:text-[#20070e] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download size={14} />
                    <span>Download Shareable Patron Card</span>
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={
                loading ||
                submitting ||
                ((mode === 'leaves_donation' || mode === 'chapter_leaves') &&
                  (!currentUser || spendableLeaves < (mode === 'chapter_leaves' ? 50 : 1)))
              }
              className="w-full min-h-[50px] py-3.5 px-6 rounded-2xl bg-[#20070e] hover:bg-[#3a0d19] text-[#FBF7EE] font-bold text-xs sm:text-sm uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Processing...
                </>
              ) : mode === 'chapter_paystack' ? (
                <>
                  Back {activeChapter?.name || 'Chapter'} · ₦{resolveChapterNaira().toLocaleString()} <ArrowRight size={15} />
                </>
              ) : mode === 'chapter_leaves' ? (
                <>
                  Back {activeChapter?.name || 'Chapter'} · {resolveChapterLeaves()} 🍂 (₦{(resolveChapterLeaves() * nairaPerLeaf).toLocaleString()}) <Sparkles size={15} />
                </>
              ) : mode === 'cash_paystack' ? (
                <>
                  Gift ₦{resolveActiveNaira().toLocaleString()} with Paystack <ArrowRight size={15} />
                </>
              ) : mode === 'leaves_purchase_donation' ? (
                <>
                  Sponsor {selectedBundle} 🍂 Leaves (₦{(LEAVE_BUNDLES.find((b) => b.leaves === selectedBundle)?.naira || 1000).toLocaleString()}) <ArrowRight size={15} />
                </>
              ) : (
                <>
                  Gift {resolveActiveLeaves()} 🍂 Leaves Now <Sparkles size={15} />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[#120308]/50">
              <ShieldCheck size={13} className="text-[#c96a42]" />
              <span>Verified cleanly &amp; logged immediately for Treasurer transparency.</span>
            </div>
          </form>

          {/* Subtle cross-links for members */}
          <div className="pt-4 border-t border-black/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#120308]/65">
            <span>Prefer supporting individual manuscripts directly?</span>
            <Link href="/village/gallery" className="font-bold text-[#c96a42] hover:text-[#20070e] flex items-center gap-1">
              <BookOpen size={13} /> Tip Writers in the Living Salon →
            </Link>
          </div>
        </div>

        {/* Right: Warm Wall of Patrons */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-black/8 shadow-sm p-5 sm:p-7 space-y-4">
            <div className="flex items-center justify-between border-b border-black/8 pb-3.5">
              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#20070e]">
                  Wall of Patrons
                </h3>
                <p className="text-[11px] text-[#120308]/55">
                  Honoring chapter backers &amp; patrons (exact gift sizes stay private)
                </p>
              </div>
              <Users size={18} className="text-[#c96a42]" />
            </div>

            {/* Wall Filter Pills */}
            <div className="flex items-center gap-1.5 bg-[#FBF7EE] p-1 rounded-xl border border-black/8">
              {[
                { id: 'all', label: 'All' },
                { id: 'chapter', label: 'Chapter Culture' },
                { id: 'fund', label: 'Literary Fund' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setWallFilter(f.id)}
                  className={`flex-1 min-h-[36px] py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    wallFilter === f.id
                      ? 'bg-[#20070e] text-[#FBF7EE]'
                      : 'text-[#20070e]/65 hover:text-[#20070e]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-[#120308]/50">Loading patronage ledger...</div>
            ) : filteredWall.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="font-serif italic text-sm text-[#120308]/65">
                  No entries inscribed in this view yet — be the first Patron to light the hearth.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                {filteredWall.map((patron) => (
                  <div
                    key={patron.id}
                    className="p-3.5 rounded-2xl bg-[#FBF7EE]/75 border border-[#c96a42]/15 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm text-[#20070e] truncate">
                        {patron.displayName}
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#20070e]/8 border border-[#20070e]/10 text-[10px] font-bold text-[#20070e]">
                        <span>{patron.tierBadge}</span>
                        <span>{patron.tierLabel}</span>
                      </span>
                    </div>
                    {patron.chapterName && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#c96a42]/12 text-[#c96a42] text-[10px] font-bold">
                        <MapPin size={10} />
                        <span>
                          {patron.chapterName}
                          {patron.contributionMonthLabel ? ` · ${patron.contributionMonthLabel}` : ''}
                        </span>
                      </div>
                    )}
                    {patron.note && (
                      <p className="text-xs font-serif italic text-[#120308]/75 leading-relaxed">
                        &ldquo;{patron.note}&rdquo;
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-[#120308]/45 uppercase tracking-wider font-medium">
                      <span>
                        {patron.contributionType === 'chapter_paystack'
                          ? 'Chapter Cash Gift'
                          : patron.contributionType === 'chapter_leaves'
                          ? 'Chapter Leaves Gift'
                          : patron.contributionType === 'leaves_donation'
                          ? 'Paper Leaves Gift'
                          : patron.contributionType === 'leaves_purchase_donation'
                          ? 'Sponsored Leaves'
                          : 'Literary Fund Gift'}
                      </span>
                      <span>
                        {patron.createdAt
                          ? new Date(patron.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {currentUser?.contributions?.length > 0 && (
            <div className="bg-[#20070e] text-[#FBF7EE] rounded-3xl p-5 sm:p-6 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-base text-[#FBF7EE]">Your Patronage History</h4>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]">
                  Private to You
                </span>
              </div>
              <div className="space-y-2">
                {currentUser.contributions.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs border-b border-white/10 pb-1.5 last:border-none"
                  >
                    <span className="text-[#FBF7EE]/85 truncate">
                      {item.nairaAmount > 0 ? `₦${item.nairaAmount.toLocaleString()}` : ''}
                      {item.nairaAmount > 0 && item.leavesAmount > 0 ? ' · ' : ''}
                      {item.leavesAmount > 0 ? `${item.leavesAmount} 🍂` : ''}
                      {item.chapterName ? ` (${item.chapterName})` : ''}
                    </span>
                    <span className="text-[10px] text-[#F2A98A]/70 shrink-0">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
