"use client";
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, ArrowRight, Gift, Clock } from 'lucide-react';
import Link from 'next/link';
import FestiveLogoHolly from './FestiveLogoHolly';

const MODAL_SEEN_SESSION_KEY = 'pt_2026_survey_modal_seen';
const PILL_HIDDEN_SESSION_KEY = 'pt_2026_survey_pill_hidden';

function formatCloseLabel(surveyEndsAt, daysLeft) {
  try {
    const d = new Date(surveyEndsAt);
    const shortDate = d.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
    if (daysLeft <= 1) return `Closes ${shortDate} · Last chance`;
    return `Closes ${shortDate} · ${daysLeft}d left`;
  } catch {
    return 'Closes Dec 27';
  }
}

export default function FloatingSurveyInvite({
  pathname = '/',
  isOpen = false,
  hasCompleted = false,
  daysLeft = 8,
  surveyEndsAt = '2026-12-27T23:59:59+01:00',
  rewardLeaves = 20,
}) {
  const [mounted, setMounted] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [pillHidden, setPillHidden] = useState(false);
  const [locallyDone, setLocallyDone] = useState(false);
  const [installPromptActive, setInstallPromptActive] = useState(false);

  // Detect whether SmartInstallPrompt's bottom banner is visible so our mobile pill lifts cleanly above it
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ua = window.navigator.userAgent || '';
    const isStandalone =
      ua.includes('PaperThoughtsNative') ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true ||
      (typeof document !== 'undefined' && document.referrer.includes('android-app://'));

    if (isStandalone) {
      setInstallPromptActive(false);
      return;
    }

    const syncInstallPrompt = () => {
      try {
        const dismissed = localStorage.getItem('pt_install_prompt_dismissed') === 'true';
        setInstallPromptActive(!dismissed);
      } catch {
        setInstallPromptActive(false);
      }
    };

    syncInstallPrompt();

    const handleDocumentClick = () => {
      setTimeout(syncInstallPrompt, 0);
    };
    window.addEventListener('storage', syncInstallPrompt);
    document.addEventListener('click', handleDocumentClick);
    return () => {
      window.removeEventListener('storage', syncInstallPrompt);
      document.removeEventListener('click', handleDocumentClick);
    };
  }, []);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem('pt_survey_2026_done') === 'true') {
        setLocallyDone(true);
        return;
      }
      if (sessionStorage.getItem(PILL_HIDDEN_SESSION_KEY) === 'true') {
        setPillHidden(true);
      }
      const alreadySawModal = sessionStorage.getItem(MODAL_SEEN_SESSION_KEY) === 'true';
      if (isOpen && !hasCompleted && !alreadySawModal) {
        const timer = setTimeout(() => {
          setShowModal(true);
          try {
            sessionStorage.setItem(MODAL_SEEN_SESSION_KEY, 'true');
          } catch {}
        }, 2000);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [isOpen, hasCompleted]);

  // Listen for instant survey completion event fired from /survey
  useEffect(() => {
    const handleCompleted = () => {
      setLocallyDone(true);
      setShowModal(false);
    };
    window.addEventListener('pt:survey-completed', handleCompleted);
    return () => window.removeEventListener('pt:survey-completed', handleCompleted);
  }, []);

  // Scrollbar-compensated body scroll lock while entrance modal is open (Watchdog Pillar 3)
  useEffect(() => {
    if (!showModal) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
    };
  }, [showModal]);

  // Escape key closes the entrance modal cleanly back to the floating pill
  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowModal(false);
        setPillHidden(false);
        try {
          sessionStorage.removeItem(PILL_HIDDEN_SESSION_KEY);
        } catch {}
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  if (!mounted || !isOpen || hasCompleted || locallyDone) {
    return null;
  }

  const closeLabel = formatCloseLabel(surveyEndsAt, daysLeft);
  const isBookstore = String(pathname || '').startsWith('/bookstore');
  const mobileBottomClass = installPromptActive ? 'bottom-[162px]' : 'bottom-[84px]';
  const mobileSideClass = isBookstore ? 'left-3 right-auto' : 'right-3';

  const dismissModalToPill = () => {
    setShowModal(false);
    setPillHidden(false);
    try {
      sessionStorage.removeItem(PILL_HIDDEN_SESSION_KEY);
    } catch {}
  };

  const hidePillForSession = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPillHidden(true);
    try {
      sessionStorage.setItem(PILL_HIDDEN_SESSION_KEY, 'true');
    } catch {}
  };

  return (
    <>
      {/* Stage 2: Floating Timed Pill (zero collision with mobile bottom nav & desktop cart) */}
      <AnimatePresence>
        {!showModal && !pillHidden && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            className={`fixed ${mobileBottomClass} ${mobileSideClass} lg:bottom-6 lg:left-6 lg:right-auto z-[48] max-w-[calc(100vw-24px)]`}
          >
            <div className="relative flex items-center gap-1.5 bg-gradient-to-r from-[#20070e]/95 via-[#380d1b]/95 to-[#20070e]/95 backdrop-blur-md text-[#FAF7F2] pl-3.5 pr-1.5 py-1.5 rounded-full shadow-[0_12px_32px_rgba(32,7,14,0.42)] border border-[#FFD782]/50">
              <Link
                href="/survey"
                className="flex items-center gap-2.5 pr-1 group"
              >
                <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD782] via-[#F2A98A] to-[#C96A42] text-[#20070e] shrink-0 shadow-sm">
                  <Gift size={15} />
                  <FestiveLogoHolly className="w-4 h-3.5 absolute -top-1.5 -right-1.5 pointer-events-none" />
                </span>
                <div className="leading-tight">
                  <div className="text-[12px] sm:text-[13px] font-sans font-bold text-[#FAF7F2] flex items-center gap-1.5 whitespace-nowrap">
                    <span>Unwrap 2027 🎁</span>
                    <ArrowRight size={13} className="text-[#FFD782] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <div className="text-[10px] font-sans font-medium text-[#F2A98A]/95 whitespace-nowrap">
                    2-min check-in · +{rewardLeaves} Leaves
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={hidePillForSession}
                aria-label="Hide survey pill for now"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#FAF7F2]/65 hover:text-[#FAF7F2] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stage 1: Portaled First-Visit Snow-Dusted Invitation Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showModal && (
              <div
                className="fixed inset-0 z-[140] bg-[#120308]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-5"
                onClick={dismissModalToPill}
                role="dialog"
                aria-modal="true"
                aria-labelledby="pt-survey-invite-title"
              >
                <motion.div
                  initial={{ opacity: 0, y: 36, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 24, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-[28px] bg-[#FFF5EC] border border-[#F2A98A]/45 shadow-2xl relative"
                >
                  {/* Festive Burgundy Header */}
                  <div className="relative bg-gradient-to-br from-[#20070e] via-[#451122] to-[#20070e] px-6 pt-6 pb-7 text-[#FAF7F2] overflow-hidden border-b border-[#FFD782]/25">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#5E946C] via-[#FFD782] to-[#C96A42]" />
                    <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-[#FFD782]/20 blur-2xl pointer-events-none" />
                    <div className="absolute bottom-0 left-6 w-28 h-28 rounded-full bg-[#C96A42]/20 blur-2xl pointer-events-none" />

                    <button
                      type="button"
                      onClick={dismissModalToPill}
                      aria-label="Close invitation"
                      className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF7F2]/85 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X size={18} />
                    </button>

                    <div className="inline-flex items-center gap-1.5 bg-white/10 border border-[#FFD782]/35 text-[#FFD782] text-[11px] font-sans font-bold px-3 py-1 rounded-full mb-3">
                      <Clock size={12} />
                      <span>{closeLabel}</span>
                    </div>

                    <div className="flex items-center gap-2 pr-8">
                      <h2
                        id="pt-survey-invite-title"
                        className="font-display font-bold text-2xl sm:text-[28px] leading-tight text-[#FAF7F2]"
                      >
                        Unwrap 2027 with us 🎁
                      </h2>
                      <FestiveLogoHolly className="w-7 h-6 shrink-0" />
                    </div>
                    <p className="text-xs sm:text-sm text-[#FAF7F2]/82 mt-2 font-sans leading-relaxed">
                      Happy holidays from Paper Thoughts ✨ Before we flip the page to next year, tell us what really hit (and what flopped) in 2026.
                    </p>
                  </div>

                  {/* Warm Parchment Body */}
                  <div className="p-6 space-y-5">
                    <p className="text-sm text-[#2C1A0E]/85 font-sans leading-relaxed">
                      What worked, what flopped, and what would actually get you excited to show up in 2027? It takes{' '}
                      <strong className="text-[#5C1A2E]">about 2 minutes</strong>, and you can stay completely anonymous if you want to be extra blunt.
                    </p>

                    <div className="flex items-center gap-3 bg-[#FAF7F2] border border-[#C96A42]/25 rounded-2xl px-4 py-3">
                      <span className="w-9 h-9 rounded-xl bg-[#C96A42]/15 text-[#5C1A2E] flex items-center justify-center shrink-0">
                        <Sparkles size={18} />
                      </span>
                      <div className="text-xs text-[#2C1A0E]/80 font-sans leading-snug">
                        <strong className="text-[#5C1A2E] block">Tiny thank-you bonus</strong>
                        Logged-in members automatically earn <strong>+{rewardLeaves} Leaves</strong> right after submitting.
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 pt-1">
                      <Link
                        href="/survey"
                        onClick={() => setShowModal(false)}
                        className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5C1A2E] via-[#4a1223] to-[#C96A42] text-[#FAF7F2] font-sans font-bold text-sm px-5 py-3.5 shadow-lg hover:brightness-110 active:scale-[0.99] transition-all"
                      >
                        <span>Take the 2-Min Check-In</span>
                        <ArrowRight size={17} />
                      </Link>
                      <button
                        type="button"
                        onClick={dismissModalToPill}
                        className="w-full min-h-[44px] rounded-xl text-xs font-sans font-bold text-[#2C1A0E]/55 hover:text-[#5C1A2E] hover:bg-[#5C1A2E]/5 transition-colors cursor-pointer"
                      >
                        Maybe later
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
