"use client";

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Silent active-dwell & scroll-depth telemetry beacon.
 * Measures real visitor reading time (pausing when backgrounded or idle > 30s)
 * without displaying any UI or interrupting the reading experience.
 */
export default function DwellTimeTracker() {
  const pathname = usePathname();
  const stateRef = useRef({
    path: null,
    activeSeconds: 0,
    maxScrollPct: 0,
    lastActivityAt: Date.now(),
    flushed: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !pathname) return;

    const flush = (targetState) => {
      if (!targetState || !targetState.path || targetState.flushed) return;
      if (targetState.activeSeconds < 2) return;
      if (targetState.path.startsWith('/admin') || targetState.path.startsWith('/round-table')) {
        return;
      }

      targetState.flushed = true;
      const payload = JSON.stringify({
        routePath: targetState.path,
        activeSeconds: targetState.activeSeconds,
        maxScrollPct: targetState.maxScrollPct,
      });

      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon('/api/analytics/dwell', blob);
        } else {
          fetch('/api/analytics/dwell', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
            keepalive: true,
          }).catch(() => {});
        }
      } catch {
        // Silent best-effort telemetry
      }
    };

    // Reset state for new route
    stateRef.current = {
      path: pathname,
      activeSeconds: 0,
      maxScrollPct: 0,
      lastActivityAt: Date.now(),
      flushed: false,
    };

    const markActivity = () => {
      stateRef.current.lastActivityAt = Date.now();
    };

    const updateScroll = () => {
      markActivity();
      const docHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
      if (pct > stateRef.current.maxScrollPct) {
        stateRef.current.maxScrollPct = pct;
      }
    };

    const interval = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const idleMs = Date.now() - stateRef.current.lastActivityAt;
      if (idleMs <= 30000) {
        stateRef.current.activeSeconds += 1;
      }
    }, 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flush(stateRef.current);
      } else {
        // Allow resuming if user returns to same tab without route change
        stateRef.current.lastActivityAt = Date.now();
      }
    };

    const handlePageHide = () => {
      flush(stateRef.current);
    };

    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(interval);
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      flush(stateRef.current);
    };
  }, [pathname]);

  return null;
}
