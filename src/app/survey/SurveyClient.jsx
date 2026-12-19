"use client";
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import Link from 'next/link';
import {
  Check, ArrowRight, ArrowLeft, Sparkles, ShieldCheck,
  Clock, Snowflake, Heart, Home, LayoutDashboard, AlertCircle
} from 'lucide-react';
import { SURVEY_META, SURVEY_SECTIONS } from '@/lib/yearEnd/surveyConfig';

function mapChapterToLocation(chapter) {
  if (!chapter) return '';
  const lower = chapter.toLowerCase();
  if (lower.includes('zaria')) return 'Zaria';
  if (lower.includes('abuja')) return 'Abuja';
  if (lower.includes('kaduna')) return 'Kaduna';
  return '';
}

function formatDeadline(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-NG', {
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return 'December 27';
  }
}

export default function SurveyClient({
  isOpen = true,
  hasAlreadyCompleted = false,
  daysLeft = 8,
  surveyEndsAt = '2026-12-27T23:59:59+01:00',
  rewardLeaves = 20,
  userProfile = null,
}) {
  const safeUser = userProfile || null;
  const topRef = useRef(null);
  const formTopRef = useRef(null);

  const [stepIndex, setStepIndex] = useState(0);
  const [isAnonymous, setIsAnonymous] = useState(!safeUser);
  const [answers, setAnswers] = useState(() => ({
    respondent_label: safeUser?.name || '',
    location: mapChapterToLocation(safeUser?.chapter) || '',
    activity_level: '',
    botm_blockers: [],
    botm_blockers_other: '',
    writing_blockers: [],
    writing_blockers_other: '',
    review_blockers: [],
    review_blockers_other: '',
    townhall_take: [],
    townhall_take_other: '',
    reminders_helpfulness: '',
    community_vibe: '',
    community_vibe_other: '',
    physical_meetups: '',
    formats_2027: [],
    formats_2027_other: '',
    keep_doing: '',
    fix_for_2027: '',
  }));

  const [errorBanner, setErrorBanner] = useState(null);
  const [missingQuestionId, setMissingQuestionId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedState, setSubmittedState] = useState(
    hasAlreadyCompleted ? { done: true, alreadyCompleted: true, leavesAwarded: 0 } : null
  );

  // Sync guest completion flag if already filled on this device
  useEffect(() => {
    if (hasAlreadyCompleted) {
      try {
        localStorage.setItem('pt_survey_2026_done', 'true');
      } catch {}
    }
  }, [hasAlreadyCompleted]);

  const currentSection = SURVEY_SECTIONS[stepIndex];
  const progressPct = Math.round(((stepIndex + 1) / SURVEY_SECTIONS.length) * 100);
  const deadlineText = formatDeadline(surveyEndsAt);

  const scrollToFormTop = () => {
    if (formTopRef.current) {
      formTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToPageTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setSingle = (qId, val) => {
    const isOtherField = qId.endsWith('_other');
    const baseQId = isOtherField ? qId.slice(0, -6) : qId;
    setAnswers((prev) => {
      const next = { ...prev, [qId]: val };
      if (!isOtherField && val !== 'Other' && Object.prototype.hasOwnProperty.call(prev, `${qId}_other`)) {
        next[`${qId}_other`] = '';
      }
      return next;
    });
    if (missingQuestionId === qId || missingQuestionId === baseQId) {
      setMissingQuestionId(null);
      setErrorBanner(null);
    }
  };

  const toggleMulti = (qId, option, maxSelections = null) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[qId]) ? prev[qId] : [];
      const exists = current.includes(option);
      if (exists) {
        const next = { ...prev, [qId]: current.filter((x) => x !== option) };
        if (option === 'Other' && Object.prototype.hasOwnProperty.call(prev, `${qId}_other`)) {
          next[`${qId}_other`] = '';
        }
        return next;
      }
      if (maxSelections && current.length >= maxSelections) {
        return prev;
      }
      return { ...prev, [qId]: [...current, option] };
    });
    if (missingQuestionId === qId) {
      setMissingQuestionId(null);
      setErrorBanner(null);
    }
  };

  const validateSection = (section) => {
    for (const q of section.questions) {
      if (q.type === 'single') {
        const val = answers[q.id];
        if (q.required && !val) {
          setMissingQuestionId(q.id);
          setErrorBanner(`Quick nudge — Question ${q.number} still needs a tap.`);
          const el = document.getElementById(`survey-q-${q.id}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        }
        if (val === 'Other' && !String(answers[`${q.id}_other`] || '').trim()) {
          setMissingQuestionId(q.id);
          setErrorBanner(`Tell us a quick word in the "Other" box for Question ${q.number}.`);
          const el = document.getElementById(`survey-q-${q.id}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        }
      }

      if (q.type === 'multi') {
        const arr = Array.isArray(answers[q.id]) ? answers[q.id] : [];
        const otherText = String(answers[`${q.id}_other`] || '').trim();
        if (q.required && arr.length === 0 && !otherText) {
          setMissingQuestionId(q.id);
          setErrorBanner(`Pick at least one option for Question ${q.number} before moving on.`);
          const el = document.getElementById(`survey-q-${q.id}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        }
        if (arr.includes('Other') && !otherText) {
          setMissingQuestionId(q.id);
          setErrorBanner(`Tell us a quick word in the "Other" box for Question ${q.number}.`);
          const el = document.getElementById(`survey-q-${q.id}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return false;
        }
      }
    }
    setMissingQuestionId(null);
    setErrorBanner(null);
    return true;
  };

  const handleNext = () => {
    if (!validateSection(currentSection)) return;
    setStepIndex((i) => Math.min(SURVEY_SECTIONS.length - 1, i + 1));
    scrollToFormTop();
  };

  const handleBack = () => {
    setErrorBanner(null);
    setMissingQuestionId(null);
    setStepIndex((i) => Math.max(0, i - 1));
    scrollToFormTop();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateSection(currentSection)) return;

    setIsSubmitting(true);
    setErrorBanner(null);

    const effectiveIsAnonymous = safeUser
      ? isAnonymous
      : !String(answers.respondent_label || '').trim();

    try {
      const res = await fetch('/api/survey/year-end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isAnonymous: effectiveIsAnonymous,
          answers,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorBanner(data.error || 'Could not save your answers right now. Please try again.');
        setIsSubmitting(false);
        return;
      }

      try {
        localStorage.setItem('pt_survey_2026_done', 'true');
        window.dispatchEvent(new Event('pt:survey-completed'));
        window.dispatchEvent(new Event('pt:seasonal-updated'));
      } catch {}

      setSubmittedState({
        done: true,
        alreadyCompleted: Boolean(data.alreadyCompleted),
        leavesAwarded: Number(data.leavesAwarded || 0),
      });

      confetti({
        particleCount: 75,
        spread: 68,
        origin: { y: 0.62 },
        colors: ['#5C1A2E', '#C96A42', '#F2A98A', '#FAF7F2'],
      });
      scrollToPageTop();
    } catch {
      setErrorBanner('Network hiccup — please check your connection and tap submit again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Closed state (after Dec 27 or manually switched off in /admin)
  if (!isOpen && !submittedState) {
    return (
      <main className="min-h-[80vh] px-4 py-10 sm:py-16 flex items-center justify-center">
        <div className="max-w-lg w-full bg-[#FFF5EC] border border-[#C96A42]/25 rounded-[32px] p-7 sm:p-10 text-center shadow-xl">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-[#20070e] text-[#F2A98A] flex items-center justify-center shadow-md">
            <Snowflake size={30} />
          </div>
          <span className="text-[11px] font-sans font-bold uppercase tracking-[0.2em] text-[#C96A42]">
            Check-In Wrapped Up
          </span>
          <h1 className="font-display font-bold text-3xl text-[#5C1A2E] mt-2">
            Thanks for helping us cook 2027 ✨
          </h1>
          <p className="text-sm text-[#2C1A0E]/80 font-sans leading-relaxed mt-4">
            Our 2026 Check-In &amp; 2027 Reset form has closed so we can turn everyone&apos;s honest notes into next year&apos;s game plan. See you in the clubhouse!
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/dashboard"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#20070e] text-[#FAF7F2] font-sans font-bold text-sm hover:brightness-110 transition-all"
            >
              <LayoutDashboard size={16} />
              <span>Go to Dashboard</span>
            </Link>
            <Link
              href="/"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-[#2C1A0E]/20 text-[#2C1A0E] font-sans font-bold text-sm hover:bg-[#2C1A0E]/5 transition-all"
            >
              <Home size={16} />
              <span>Back Home</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Warm, heartfelt Thank-You Celebration Screen
  if (submittedState?.done) {
    return (
      <main ref={topRef} className="min-h-[80vh] px-4 py-8 sm:py-14 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="max-w-xl w-full rounded-[32px] overflow-hidden shadow-2xl border border-[#C96A42]/30 bg-[#FFF5EC]"
        >
          {/* Deep Burgundy Festive Top */}
          <div className="bg-gradient-to-br from-[#20070e] via-[#471122] to-[#20070e] px-6 sm:px-9 py-8 text-center text-[#FAF7F2] relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#C96A42]/25 blur-2xl pointer-events-none" />
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-[#C96A42] to-[#F2A98A] text-[#20070e] flex items-center justify-center shadow-lg">
              <Heart size={30} className="fill-current" />
            </div>
            <span className="inline-block text-[11px] font-sans font-bold uppercase tracking-[0.22em] text-[#F2A98A] bg-white/10 px-3.5 py-1 rounded-full border border-[#F2A98A]/25">
              2027 Officially Shaped ✨
            </span>
            <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#FAF7F2] mt-3 leading-tight">
              {submittedState.alreadyCompleted
                ? 'We already got your note — thank you!'
                : 'Thank you for caring enough to speak up.'}
            </h1>
          </div>

          {/* Warm Heartfelt Thank-You Copy */}
          <div className="p-6 sm:p-9 space-y-5 text-center sm:text-left">
            {submittedState.leavesAwarded > 0 && (
              <div className="flex items-center justify-center sm:justify-start gap-3 bg-[#20070e]/5 border border-[#C96A42]/30 rounded-2xl px-4 py-3.5">
                <span className="w-10 h-10 rounded-xl bg-[#C96A42]/20 text-[#5C1A2E] flex items-center justify-center shrink-0">
                  <Sparkles size={20} />
                </span>
                <div className="text-left">
                  <div className="text-sm font-sans font-bold text-[#5C1A2E]">
                    +{submittedState.leavesAwarded} Leaves added to your shelf! 🌿
                  </div>
                  <div className="text-xs font-sans text-[#2C1A0E]/70">
                    A small thank-you for taking two minutes to help us grow.
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3.5 text-sm sm:text-[15px] font-sans text-[#2C1A0E]/85 leading-relaxed">
              <p>
                Seriously — <strong className="text-[#5C1A2E]">thank you</strong>. Most people just scroll past surveys, so the fact that you paused your day to give us your honest take means you genuinely want Paper Thoughts to win in 2027.
              </p>
              <p>
                Every single answer here goes straight into how we pick books, run Townhalls, plan city hangouts, and make writing and reviewing feel easier next year. No sweeping it under the rug — we&apos;re reading every line.
              </p>
              <p className="font-quote italic text-[#5C1A2E] text-[15px] pt-1">
                Thank you for sticking with this little literary home of ours. Here&apos;s to a louder, warmer, even better 2027 together. 🤎📚
              </p>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row gap-3">
              {safeUser ? (
                <>
                  <Link
                    href="/dashboard"
                    className="flex-1 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5C1A2E] to-[#C96A42] text-[#FAF7F2] font-sans font-bold text-sm px-5 py-3.5 shadow-md hover:brightness-110 transition-all"
                  >
                    <LayoutDashboard size={17} />
                    <span>Head to Your Dashboard</span>
                  </Link>
                  <Link
                    href="/"
                    className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2C1A0E]/20 text-[#2C1A0E] font-sans font-bold text-sm px-5 py-3.5 hover:bg-[#2C1A0E]/5 transition-all"
                  >
                    <Home size={17} />
                    <span>Home</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/"
                    className="flex-1 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5C1A2E] to-[#C96A42] text-[#FAF7F2] font-sans font-bold text-sm px-5 py-3.5 shadow-md hover:brightness-110 transition-all"
                  >
                    <Home size={17} />
                    <span>Back Home</span>
                  </Link>
                  <Link
                    href="/sign-in"
                    className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#2C1A0E]/20 text-[#2C1A0E] font-sans font-bold text-sm px-5 py-3.5 hover:bg-[#2C1A0E]/5 transition-all"
                  >
                    <LayoutDashboard size={17} />
                    <span>Sign In</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main ref={topRef} className="min-h-screen px-3 sm:px-6 pt-3 pb-16 sm:py-8">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Hero Header Card */}
        <div className="rounded-[28px] bg-gradient-to-br from-[#20070e] via-[#3e0f1e] to-[#20070e] text-[#FAF7F2] p-5 sm:p-8 shadow-xl border border-[#F2A98A]/25 relative overflow-hidden">
          <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-[#C96A42]/20 blur-2xl pointer-events-none" />
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-sans font-bold bg-white/10 text-[#F2A98A] border border-[#F2A98A]/30 px-3 py-1 rounded-full">
                <Clock size={12} />
                <span>Closes {deadlineText}{daysLeft > 0 ? ` · ${daysLeft}d left` : ''}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-sans font-bold bg-[#C96A42]/25 text-[#FAF7F2] px-3 py-1 rounded-full">
                <span>⏱ {SURVEY_META.estimatedTime}</span>
              </span>
            </div>

            <h1 className="font-display font-bold text-2xl sm:text-4xl text-[#FAF7F2] leading-tight">
              {SURVEY_META.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#FAF7F2]/80 font-sans leading-relaxed">
              {SURVEY_META.subtitle}
            </p>
          </div>
        </div>

        {/* Logged-in Identity + True Anonymity Toggle */}
        {safeUser ? (
          <div className="rounded-2xl bg-[#FFF5EC] border border-[#C96A42]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#C96A42]/15 text-[#5C1A2E] flex items-center justify-center shrink-0 mt-0.5">
                {isAnonymous ? <ShieldCheck size={18} /> : <Sparkles size={18} />}
              </span>
              <div className="text-xs sm:text-[13px] font-sans text-[#2C1A0E]/85 leading-snug">
                {isAnonymous ? (
                  <>
                    <strong className="text-[#5C1A2E] block">Anonymous mode is ON 🕶️</strong>
                    Your name won&apos;t be attached to your answers — and you still get your{' '}
                    <strong>+{rewardLeaves} Leaves</strong> on submit.
                  </>
                ) : (
                  <>
                    <strong className="text-[#5C1A2E] block">
                      Signed in as {safeUser.name || 'Member'}
                    </strong>
                    You&apos;ll automatically earn <strong>+{rewardLeaves} Leaves</strong> when you finish.
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-pressed={isAnonymous}
              onClick={() => {
                const next = !isAnonymous;
                setIsAnonymous(next);
                if (next) {
                  setAnswers((prev) => ({ ...prev, respondent_label: '' }));
                } else {
                  setAnswers((prev) => ({ ...prev, respondent_label: safeUser.name || '' }));
                }
              }}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-sans font-bold border transition-all shrink-0 cursor-pointer ${
                isAnonymous
                  ? 'bg-[#20070e] text-[#FAF7F2] border-[#20070e]'
                  : 'bg-white text-[#5C1A2E] border-[#5C1A2E]/25 hover:bg-[#5C1A2E]/5'
              }`}
            >
              {isAnonymous ? '✓ Staying Anonymous' : 'Switch to Anonymous'}
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#FFF5EC] border border-[#2C1A0E]/10 px-4 py-3 flex items-center justify-between gap-3 text-xs font-sans text-[#2C1A0E]/75">
            <span>
              Filling as a guest (completely optional name).{' '}
              <Link href="/sign-in?callbackUrl=/survey" className="text-[#5C1A2E] font-bold underline underline-offset-2">
                Sign in
              </Link>{' '}
              if you want the <strong>+{rewardLeaves} Leaves</strong> bonus!
            </span>
          </div>
        )}

        {/* Step Scroll Anchor + Sticky Mobile-Friendly Progress Bar */}
        <div ref={formTopRef} className="scroll-mt-24" />
        <div className="sticky top-[88px] lg:top-[92px] z-30 bg-[#FAF7F2]/92 backdrop-blur-md border border-[#2C1A0E]/10 rounded-2xl px-4 py-3 shadow-sm">
          <div className="flex items-center justify-between text-xs font-sans font-bold text-[#5C1A2E] mb-2">
            <span>
              {currentSection.badge} · {currentSection.title}
            </span>
            <span className="text-[#C96A42]">{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#2C1A0E]/10 overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#5C1A2E] to-[#C96A42]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Friendly Validation Nudge */}
        <AnimatePresence>
          {errorBanner && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-2xl bg-[#5C1A2E] text-[#FAF7F2] px-4 py-3.5 flex items-center gap-3 text-xs sm:text-sm font-sans font-medium shadow-md"
            >
              <AlertCircle size={18} className="text-[#F2A98A] shrink-0" />
              <span>{errorBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Section Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSection.id}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.22 }}
              className="space-y-4 sm:space-y-5"
            >
              <div className="px-1">
                <p className="text-xs sm:text-sm text-[#2C1A0E]/65 font-sans">
                  {currentSection.blurb}
                </p>
              </div>

              {currentSection.questions.map((q) => {
                const isMissing = missingQuestionId === q.id;
                const multiArr = Array.isArray(answers[q.id]) ? answers[q.id] : [];
                const reachedMax = Boolean(q.maxSelections && multiArr.length >= q.maxSelections);

                // Hide Q1 name input gracefully when logged-in user flipped Anonymous ON
                if (q.id === 'respondent_label' && safeUser && isAnonymous) {
                  return (
                    <div
                      key={q.id}
                      className="rounded-[24px] bg-[#FFF5EC]/70 border border-dashed border-[#5C1A2E]/25 p-5 text-xs sm:text-sm font-sans text-[#2C1A0E]/70 flex items-center gap-3"
                    >
                      <ShieldCheck size={18} className="text-[#5C1A2E] shrink-0" />
                      <span>
                        <strong>Q1 skipped automatically</strong> — Anonymous mode is active so your name stays completely blank.
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={q.id}
                    id={`survey-q-${q.id}`}
                    className={`rounded-[24px] bg-[#FFF5EC] border p-5 sm:p-6 shadow-sm transition-colors ${
                      isMissing
                        ? 'border-[#C96A42] ring-2 ring-[#C96A42]/30'
                        : 'border-[#2C1A0E]/12'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-3.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-sans font-bold uppercase tracking-wider text-[#C96A42]">
                            Q{q.number}
                          </span>
                          {q.required ? (
                            <span className="text-[10px] font-sans font-bold uppercase tracking-wider bg-[#5C1A2E]/10 text-[#5C1A2E] px-2 py-0.5 rounded-full">
                              Required
                            </span>
                          ) : (
                            <span className="text-[10px] font-sans font-medium text-[#2C1A0E]/45">
                              Optional
                            </span>
                          )}
                        </div>
                        <h2 className="font-display font-bold text-lg sm:text-xl text-[#20070e] leading-snug">
                          {q.label}
                        </h2>
                        {q.helper && (
                          <p className="text-xs text-[#2C1A0E]/60 font-sans leading-relaxed">
                            {q.helper}
                          </p>
                        )}
                      </div>

                      {q.maxSelections && (
                        <span
                          className={`shrink-0 text-[11px] font-sans font-bold px-2.5 py-1 rounded-full ${
                            reachedMax
                              ? 'bg-[#C96A42] text-[#FAF7F2]'
                              : 'bg-[#2C1A0E]/8 text-[#5C1A2E]'
                          }`}
                        >
                          {multiArr.length}/{q.maxSelections}
                        </span>
                      )}
                    </div>

                    {isMissing && errorBanner && (
                      <div
                        role="alert"
                        className="mb-3.5 rounded-xl bg-[#5C1A2E]/10 border border-[#C96A42]/45 px-3.5 py-2.5 flex items-center gap-2 text-xs font-sans font-bold text-[#5C1A2E]"
                      >
                        <AlertCircle size={15} className="text-[#C96A42] shrink-0" />
                        <span>{errorBanner}</span>
                      </div>
                    )}

                    {q.maxSelections && reachedMax && (
                      <p className="mb-3 text-[11px] font-sans font-bold text-[#C96A42]">
                        Max {q.maxSelections} picked — tap one to swap
                      </p>
                    )}

                    {/* Text Input */}
                    {q.type === 'text' && (
                      <input
                        type="text"
                        value={answers[q.id] || ''}
                        onChange={(e) => setSingle(q.id, e.target.value)}
                        placeholder={q.placeholder || ''}
                        className="w-full min-h-[50px] rounded-2xl bg-white border border-[#2C1A0E]/15 px-4 py-3 text-sm sm:text-base font-sans text-[#2C1A0E] placeholder:text-[#2C1A0E]/35 focus:outline-none focus:border-[#5C1A2E] focus:ring-2 focus:ring-[#5C1A2E]/15"
                      />
                    )}

                    {/* Textarea */}
                    {q.type === 'textarea' && (
                      <textarea
                        rows={4}
                        value={answers[q.id] || ''}
                        onChange={(e) => setSingle(q.id, e.target.value)}
                        placeholder={q.placeholder || ''}
                        className="w-full rounded-2xl bg-white border border-[#2C1A0E]/15 px-4 py-3.5 text-sm sm:text-base font-sans text-[#2C1A0E] placeholder:text-[#2C1A0E]/35 focus:outline-none focus:border-[#5C1A2E] focus:ring-2 focus:ring-[#5C1A2E]/15 resize-y"
                      />
                    )}

                    {/* Single-Choice Radio Cards */}
                    {q.type === 'single' && (
                      <div className="space-y-2.5">
                        {q.options.map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setSingle(q.id, opt)}
                              className={`w-full min-h-[52px] text-left rounded-2xl px-4 py-3.5 border transition-all flex items-center gap-3.5 cursor-pointer active:scale-[0.99] ${
                                selected
                                  ? 'bg-[#20070e] text-[#FAF7F2] border-[#20070e] shadow-md'
                                  : 'bg-white text-[#2C1A0E] border-[#2C1A0E]/12 hover:border-[#C96A42]/60'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                  selected
                                    ? 'border-[#F2A98A] bg-[#C96A42]'
                                    : 'border-[#2C1A0E]/25 bg-transparent'
                                }`}
                              >
                                {selected && <span className="w-2 h-2 rounded-full bg-white" />}
                              </span>
                              <span className="text-sm sm:text-[15px] font-sans font-medium leading-snug">
                                {opt}
                              </span>
                            </button>
                          );
                        })}

                        {q.hasOther && (
                          <div className="space-y-2">
                            <button
                              type="button"
                              aria-pressed={answers[q.id] === 'Other'}
                              onClick={() => setSingle(q.id, 'Other')}
                              className={`w-full min-h-[52px] text-left rounded-2xl px-4 py-3.5 border transition-all flex items-center gap-3.5 cursor-pointer active:scale-[0.99] ${
                                answers[q.id] === 'Other'
                                  ? 'bg-[#20070e] text-[#FAF7F2] border-[#20070e] shadow-md'
                                  : 'bg-white text-[#2C1A0E] border-[#2C1A0E]/12 hover:border-[#C96A42]/60'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                  answers[q.id] === 'Other'
                                    ? 'border-[#F2A98A] bg-[#C96A42]'
                                    : 'border-[#2C1A0E]/25'
                                }`}
                              >
                                {answers[q.id] === 'Other' && <span className="w-2 h-2 rounded-full bg-white" />}
                              </span>
                              <span className="text-sm sm:text-[15px] font-sans font-medium">Other</span>
                            </button>
                            {answers[q.id] === 'Other' && (
                              <input
                                type="text"
                                value={answers[`${q.id}_other`] || ''}
                                onChange={(e) => setSingle(`${q.id}_other`, e.target.value)}
                                placeholder="Tell us in your own words..."
                                className="w-full min-h-[48px] rounded-xl bg-white border border-[#C96A42] px-4 py-2.5 text-sm font-sans text-[#2C1A0E] focus:outline-none focus:ring-2 focus:ring-[#C96A42]/25"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Multi-Choice Checkbox Cards */}
                    {q.type === 'multi' && (
                      <div className="space-y-2.5">
                        {q.options.map((opt) => {
                          const checked = multiArr.includes(opt);
                          const disabled = !checked && reachedMax;
                          return (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={checked}
                              disabled={disabled}
                              onClick={() => toggleMulti(q.id, opt, q.maxSelections)}
                              className={`w-full min-h-[52px] text-left rounded-2xl px-4 py-3.5 border transition-all flex items-center gap-3.5 ${
                                checked
                                  ? 'bg-[#20070e] text-[#FAF7F2] border-[#20070e] shadow-md cursor-pointer'
                                  : disabled
                                  ? 'bg-white/50 text-[#2C1A0E]/35 border-[#2C1A0E]/8 cursor-not-allowed'
                                  : 'bg-white text-[#2C1A0E] border-[#2C1A0E]/12 hover:border-[#C96A42]/60 cursor-pointer active:scale-[0.99]'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                                  checked
                                    ? 'border-[#F2A98A] bg-[#C96A42] text-white'
                                    : 'border-[#2C1A0E]/25 bg-transparent'
                                }`}
                              >
                                {checked && <Check size={13} strokeWidth={3} />}
                              </span>
                              <span className="text-sm sm:text-[15px] font-sans font-medium leading-snug">
                                {opt}
                              </span>
                            </button>
                          );
                        })}

                        {q.hasOther && (
                          <div className="space-y-2">
                            <button
                              type="button"
                              aria-pressed={multiArr.includes('Other')}
                              disabled={!multiArr.includes('Other') && reachedMax}
                              onClick={() => toggleMulti(q.id, 'Other', q.maxSelections)}
                              className={`w-full min-h-[52px] text-left rounded-2xl px-4 py-3.5 border transition-all flex items-center gap-3.5 ${
                                multiArr.includes('Other')
                                  ? 'bg-[#20070e] text-[#FAF7F2] border-[#20070e] shadow-md cursor-pointer'
                                  : reachedMax
                                  ? 'bg-white/50 text-[#2C1A0E]/35 border-[#2C1A0E]/8 cursor-not-allowed'
                                  : 'bg-white text-[#2C1A0E] border-[#2C1A0E]/12 hover:border-[#C96A42]/60 cursor-pointer active:scale-[0.99]'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                                  multiArr.includes('Other')
                                    ? 'border-[#F2A98A] bg-[#C96A42] text-white'
                                    : 'border-[#2C1A0E]/25'
                                }`}
                              >
                                {multiArr.includes('Other') && <Check size={13} strokeWidth={3} />}
                              </span>
                              <span className="text-sm sm:text-[15px] font-sans font-medium">
                                Other (write your own)
                              </span>
                            </button>
                            {multiArr.includes('Other') && (
                              <input
                                type="text"
                                value={answers[`${q.id}_other`] || ''}
                                onChange={(e) => setSingle(`${q.id}_other`, e.target.value)}
                                placeholder="Add your note here..."
                                className="w-full min-h-[48px] rounded-xl bg-white border border-[#C96A42] px-4 py-2.5 text-sm font-sans text-[#2C1A0E] focus:outline-none focus:ring-2 focus:ring-[#C96A42]/25"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>

          {/* Bottom Navigation Bar */}
          <div className="pt-2 flex items-center justify-between gap-3">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-[#2C1A0E]/20 bg-white text-[#2C1A0E] font-sans font-bold text-sm hover:bg-[#2C1A0E]/5 transition-all cursor-pointer"
              >
                <ArrowLeft size={17} />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {stepIndex < SURVEY_SECTIONS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex-1 sm:flex-none sm:min-w-[200px] min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#5C1A2E] to-[#C96A42] text-[#FAF7F2] font-sans font-bold text-sm shadow-lg hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>Next Part</span>
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 sm:flex-none sm:min-w-[230px] min-h-[54px] inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#20070e] via-[#5C1A2E] to-[#C96A42] text-[#FAF7F2] font-sans font-bold text-sm shadow-xl hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
              >
                <Sparkles size={17} className="text-[#F2A98A]" />
                <span>{isSubmitting ? 'Sending your notes...' : 'Send My 2027 Reset'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
