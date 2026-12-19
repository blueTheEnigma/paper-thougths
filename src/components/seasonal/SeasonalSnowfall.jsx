"use client";
import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight, mobile-friendly HTML5 Canvas snowfall crafted specifically for
 * Paper Thoughts' warm cream & deep burgundy palette:
 * - Soft frosted-pearl halo + bright snow core so flakes read gently over cream AND glow over burgundy.
 * - Automatic mobile particle scaling, 120Hz dt-normalization & DPR cap for silky battery-friendly motion.
 * - Respects prefers-reduced-motion and pauses cleanly when tab is hidden.
 */
export default function SeasonalSnowfall({ active = false }) {
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(Boolean(mq.matches));
    sync();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener?.(sync);
    return () => mq.removeListener?.(sync);
  }, []);

  useEffect(() => {
    if (!active || reducedMotion || typeof window === 'undefined') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    let lastTime = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let paused = document.hidden;

    const setupSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    setupSize();

    const isMobile = width < 768;
    const flakeCount = isMobile ? 28 : 54;

    const makeFlake = (randomY = false) => {
      const layer = Math.random(); // 0 = far/small, 1 = near/bigger
      const radius = isMobile
        ? 1.8 + layer * 2.6
        : 2.0 + layer * 3.2;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12 - Math.random() * 40,
        r: radius,
        speedY: 0.35 + layer * 0.72,
        driftAmp: 0.25 + Math.random() * 0.65,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.008 + Math.random() * 0.014,
        opacity: 0.45 + layer * 0.45,
        isCrystal: layer > 0.68 && Math.random() > 0.45,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.014,
      };
    };

    const flakes = Array.from({ length: flakeCount }, () => makeFlake(true));

    const drawCrystal = (x, y, r, angle, opacity) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.lineCap = 'round';

      // Subtle cool-frosted shadow line so crystal reads softly against warm cream
      ctx.strokeStyle = `rgba(110, 126, 152, ${opacity * 0.32})`;
      ctx.lineWidth = 2.1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 1.4, 0);
        ctx.lineTo(r * 1.4, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }

      // Crisp luminous ivory-white crystal center
      ctx.strokeStyle = `rgba(255, 255, 255, ${opacity * 0.95})`;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 1.35, 0);
        ctx.lineTo(r * 1.35, 0);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    };

    const drawDot = (x, y, r, opacity) => {
      // Soft frosted outer aura (makes snow clearly visible over warm parchment cream)
      ctx.beginPath();
      ctx.arc(x, y, r + 1.1, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(122, 138, 166, ${opacity * 0.30})`;
      ctx.fill();

      // Warm-white luminous snow core
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 253, 249, ${opacity * 0.92})`;
      ctx.fill();
    };

    const tick = (now) => {
      if (paused) {
        animId = null;
        lastTime = null;
        return;
      }

      const rawDt = lastTime != null ? (now - lastTime) / (1000 / 60) : 1;
      const dt = Math.min(Math.max(rawDt, 0.25), 2.5);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.driftPhase += f.driftSpeed * dt;
        f.x += Math.sin(f.driftPhase) * f.driftAmp * dt;
        f.y += f.speedY * dt;
        f.angle += f.spin * dt;

        if (f.y > height + 16) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.x > width + 16) f.x = -12;
        if (f.x < -16) f.x = width + 12;

        if (f.isCrystal) {
          drawCrystal(f.x, f.y, f.r, f.angle, f.opacity);
        } else {
          drawDot(f.x, f.y, f.r, f.opacity);
        }
      }

      animId = window.requestAnimationFrame(tick);
    };

    const handleResize = () => setupSize();
    const handleVisibility = () => {
      paused = document.hidden;
      if (!paused && !animId) {
        lastTime = null;
        animId = window.requestAnimationFrame(tick);
      } else if (paused && animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
        lastTime = null;
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    if (!paused) {
      animId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [active, reducedMotion]);

  if (!active || reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[45]"
    />
  );
}
