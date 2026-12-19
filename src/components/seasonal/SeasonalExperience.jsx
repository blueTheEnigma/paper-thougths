"use client";
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import SeasonalSnowfall from './SeasonalSnowfall';
import FestiveGarland from './FestiveGarland';
import FloatingSurveyInvite from './FloatingSurveyInvite';

const EXCLUDED_INVITE_PREFIXES = ['/survey', '/admin', '/sign-in', '/sign-up', '/returners-crossing', '/round-table'];
const EXCLUDED_FESTIVE_PREFIXES = ['/admin', '/round-table'];

export default function SeasonalExperience() {
  const pathname = usePathname() || '/';
  const [state, setState] = useState(null);
  const [festivePausedByUser, setFestivePausedByUser] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem('pt_snow_paused') === 'true') {
        setFestivePausedByUser(true);
      }
    } catch {}

    let mq = null;
    const syncMotion = () => {
      if (mq) setPrefersReducedMotion(mq.matches);
    };
    if (typeof window !== 'undefined' && window.matchMedia) {
      mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      syncMotion();
      if (mq.addEventListener) mq.addEventListener('change', syncMotion);
      else mq.addListener(syncMotion);
    }

    let cancelled = false;
    fetch('/api/seasonal/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.success) {
          setState(data);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (mq) {
        if (mq.removeEventListener) mq.removeEventListener('change', syncMotion);
        else mq.removeListener(syncMotion);
      }
    };
  }, []);

  // Re-sync instantly when admin toggles seasonal controls or user completes survey
  useEffect(() => {
    const refresh = () => {
      fetch('/api/seasonal/status', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.success) setState(data);
        })
        .catch(() => {});
    };
    window.addEventListener('pt:seasonal-updated', refresh);
    return () => window.removeEventListener('pt:seasonal-updated', refresh);
  }, []);

  const hideFestiveOnRoute = EXCLUDED_FESTIVE_PREFIXES.some((p) => pathname.startsWith(p));
  const hideInviteOnRoute = EXCLUDED_INVITE_PREFIXES.some((p) => pathname.startsWith(p));
  const isSurveyRoute = pathname.startsWith('/survey');

  const isFestiveLive = Boolean(state?.isSnowActive) && !hideFestiveOnRoute && !festivePausedByUser;
  const showFestiveToggle = Boolean(state?.isSnowActive) && !hideFestiveOnRoute && !isSurveyRoute;

  // Broadcast live festive flag so Navigation logo holly stays effortlessly in sync
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.ptFestive = isFestiveLive ? 'on' : 'off';
    window.dispatchEvent(new CustomEvent('pt:festive-changed', { detail: { active: isFestiveLive } }));
  }, [isFestiveLive]);

  const toggleFestive = () => {
    const next = !festivePausedByUser;
    setFestivePausedByUser(next);
    try {
      if (next) localStorage.setItem('pt_snow_paused', 'true');
      else localStorage.removeItem('pt_snow_paused');
    } catch {}
  };

  return (
    <>
      <FestiveGarland active={isFestiveLive} />
      <SeasonalSnowfall active={isFestiveLive && !prefersReducedMotion} />

      {showFestiveToggle && (
        <button
          type="button"
          onClick={toggleFestive}
          title={festivePausedByUser ? 'Turn holiday lights & snow back on' : 'Pause holiday lights & snow'}
          aria-label={festivePausedByUser ? 'Turn holiday lights and snow back on' : 'Pause holiday lights and snow'}
          aria-pressed={!festivePausedByUser}
          className={`fixed top-[90px] right-3 lg:top-[100px] lg:right-5 z-[46] min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full text-[11px] font-sans font-bold transition-all cursor-pointer backdrop-blur-md border shadow-sm ${
            festivePausedByUser
              ? 'bg-[#FFF5EC]/90 text-[#2C1A0E]/65 border-[#2C1A0E]/15 hover:text-[#5C1A2E]'
              : 'bg-[#20070e]/90 text-[#FAF7F2] border-[#F2A98A]/45 hover:bg-[#20070e]'
          }`}
        >
          <Sparkles size={14} className={festivePausedByUser ? 'opacity-50' : 'text-[#FFD782]'} />
          <span className="hidden sm:inline">{festivePausedByUser ? 'Festive off' : 'Festive on'}</span>
        </button>
      )}

      {!hideInviteOnRoute && state && (
        <FloatingSurveyInvite
          pathname={pathname}
          isOpen={Boolean(state.isSurveyOpen)}
          hasCompleted={Boolean(state.hasCompletedSurvey)}
          daysLeft={Number(state.daysLeft || 0)}
          surveyEndsAt={state.surveyEndsAt}
          rewardLeaves={Number(state.surveyRewardLeaves ?? 20)}
        />
      )}
    </>
  );
}
