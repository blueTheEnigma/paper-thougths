"use client";
import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Snowflake } from 'lucide-react';
import SeasonalSnowfall from './SeasonalSnowfall';
import FloatingSurveyInvite from './FloatingSurveyInvite';

const EXCLUDED_INVITE_PREFIXES = ['/survey', '/admin', '/sign-in', '/sign-up', '/returners-crossing', '/round-table'];
const EXCLUDED_SNOW_PREFIXES = ['/admin', '/round-table'];
const EXCLUDED_SNOW_TOGGLE_PREFIXES = ['/admin', '/round-table', '/survey'];

export default function SeasonalExperience() {
  const pathname = usePathname() || '/';
  const [state, setState] = useState(null);
  const [snowPausedByUser, setSnowPausedByUser] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(Boolean(mq.matches));
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener?.(sync);
    return () => mq.removeListener?.(sync);
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem('pt_snow_paused') === 'true') {
        setSnowPausedByUser(true);
      }
    } catch {}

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

  const hideSnowOnRoute = EXCLUDED_SNOW_PREFIXES.some((p) => pathname.startsWith(p));
  const hideSnowToggleOnRoute = EXCLUDED_SNOW_TOGGLE_PREFIXES.some((p) => pathname.startsWith(p));
  const hideInviteOnRoute = EXCLUDED_INVITE_PREFIXES.some((p) => pathname.startsWith(p));

  const showSnow = Boolean(state?.isSnowActive) && !hideSnowOnRoute && !snowPausedByUser && !prefersReducedMotion;
  const showSnowToggle = Boolean(state?.isSnowActive) && !hideSnowToggleOnRoute && !prefersReducedMotion;

  const toggleSnow = () => {
    const next = !snowPausedByUser;
    setSnowPausedByUser(next);
    try {
      if (next) localStorage.setItem('pt_snow_paused', 'true');
      else localStorage.removeItem('pt_snow_paused');
    } catch {}
  };

  return (
    <>
      <SeasonalSnowfall active={showSnow} />

      {showSnowToggle && (
        <button
          type="button"
          onClick={toggleSnow}
          title={snowPausedByUser ? 'Turn snow back on' : 'Pause snow'}
          aria-label={snowPausedByUser ? 'Turn snow back on' : 'Pause snow'}
          aria-pressed={!snowPausedByUser}
          className={`fixed top-[90px] right-3 lg:top-[100px] lg:right-5 z-[46] min-h-[40px] min-w-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full text-[11px] font-sans font-bold transition-all cursor-pointer backdrop-blur-md border shadow-sm ${
            snowPausedByUser
              ? 'bg-[#FFF5EC]/85 text-[#2C1A0E]/60 border-[#2C1A0E]/15 hover:text-[#5C1A2E]'
              : 'bg-[#20070e]/85 text-[#FAF7F2] border-[#F2A98A]/35 hover:bg-[#20070e]'
          }`}
        >
          <Snowflake size={14} className={snowPausedByUser ? 'opacity-50' : 'text-[#F2A98A]'} />
          <span className="hidden sm:inline">{snowPausedByUser ? 'Snow off' : 'Snow on'}</span>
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
