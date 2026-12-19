"use client";
import { useEffect, useRef, useState } from 'react';

/**
 * Upgraded "Christmas Eve Bookshop" holiday snowfall:
 * - Replaces plain muted gray dots with crisp 6-branch miniature snowflakes +
 *   warm golden candlelight glints that read beautifully over BOTH warm cream
 *   parchment (#FAF7F2) and deep burgundy (#20070e).
 * - Mobile-friendly count (~26 on phones, ~44 on desktop), dt-normalized for 120Hz displays,
 *   clean pause/resume on tab visibility, and disabled under prefers-reduced-motion.
 */
export default function SeasonalSnowfall({ active = false }) {
  const canvasRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    if (mq.addEventListener) {
      mq.addEventListener('change', sync);
      return () => mq.removeEventListener('change', sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  useEffect(() => {
    if (!active || reducedMotion || typeof window === 'undefined') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let paused = document.hidden;
    let lastTime = null;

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
    const particleCount = isMobile ? 26 : 46;

    const makeParticle = (randomY = false) => {
      const roll = Math.random();
      // 45% crisp branched snowflakes, 35% warm golden candlelight sparkles, 20% soft pearl snow
      const kind = roll < 0.45 ? 'snowflake' : roll < 0.8 ? 'goldGlint' : 'pearl';
      const depth = Math.random();

      const size =
        kind === 'snowflake'
          ? (isMobile ? 4.4 : 5.2) + depth * 4.2
          : kind === 'goldGlint'
          ? (isMobile ? 2.4 : 2.8) + depth * 2.8
          : (isMobile ? 1.8 : 2.1) + depth * 2.0;

      return {
        kind,
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -18 - Math.random() * 50,
        size,
        speedY: (kind === 'goldGlint' ? 0.24 : 0.34) + depth * 0.56,
        driftAmp: 0.22 + Math.random() * 0.55,
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.007 + Math.random() * 0.012,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.025 + Math.random() * 0.035,
        opacity: 0.52 + depth * 0.42,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.012,
      };
    };

    const particles = Array.from({ length: particleCount }, () => makeParticle(true));

    // Delicate 6-point dendritic snowflake with tiny branch chevrons
    const drawSnowflake = (x, y, size, angle, opacity) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.lineCap = 'round';

      const drawGeometry = (strokeStyle, lineWidth) => {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -size);
          // Delicate side branches near the tip
          const branchStart = -size * 0.58;
          const branchLen = size * 0.28;
          ctx.moveTo(0, branchStart);
          ctx.lineTo(-branchLen * 0.72, branchStart - branchLen * 0.72);
          ctx.moveTo(0, branchStart);
          ctx.lineTo(branchLen * 0.72, branchStart - branchLen * 0.72);
          ctx.stroke();
          ctx.rotate(Math.PI / 3);
        }
      };

      // Warm burgundy-bronze whisper shadow so the snowflake looks embossed over cream parchment
      drawGeometry(`rgba(138, 86, 72, ${opacity * 0.22})`, 2.2);
      // Crisp luminous snow core
      drawGeometry(`rgba(255, 252, 246, ${opacity * 0.94})`, 1.15);

      ctx.restore();
    };

    // Warm golden candlelight 4-point sparkle + soft amber bokeh halo
    const drawGoldGlint = (x, y, size, twinklePhase, opacity) => {
      const pulse = 0.58 + 0.42 * Math.sin(twinklePhase);
      const alpha = opacity * pulse;

      // Soft candlelight amber halo
      const grad = ctx.createRadialGradient(x, y, 0, x, y, size * 2.4);
      grad.addColorStop(0, `rgba(255, 218, 130, ${alpha * 0.65})`);
      grad.addColorStop(0.5, `rgba(201, 106, 66, ${alpha * 0.22})`);
      grad.addColorStop(1, 'rgba(201, 106, 66, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Tiny 4-point star glint
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(255, 232, 168, ${alpha * 0.95})`;
      ctx.beginPath();
      const s = size * 1.15;
      const inner = size * 0.28;
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(inner, -inner, s, 0);
      ctx.quadraticCurveTo(inner, inner, 0, s);
      ctx.quadraticCurveTo(-inner, inner, -s, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Soft ivory pearl flurry
    const drawPearl = (x, y, size, opacity) => {
      ctx.beginPath();
      ctx.arc(x, y, size + 0.9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(176, 126, 104, ${opacity * 0.20})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 253, 248, ${opacity * 0.92})`;
      ctx.fill();
    };

    const tick = (now) => {
      if (paused) {
        animId = null;
        lastTime = null;
        return;
      }

      const rawDt = lastTime === null ? 1 : (now - lastTime) / 16.667;
      const dt = Math.min(Math.max(rawDt, 0.25), 2.5);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.driftPhase += p.driftSpeed * dt;
        p.twinklePhase += p.twinkleSpeed * dt;
        p.x += Math.sin(p.driftPhase) * p.driftAmp * dt;
        p.y += p.speedY * dt;
        p.angle += p.spin * dt;

        if (p.y > height + 22) {
          particles[i] = makeParticle(false);
          continue;
        }
        if (p.x > width + 22) p.x = -16;
        if (p.x < -22) p.x = width + 16;

        if (p.kind === 'snowflake') {
          drawSnowflake(p.x, p.y, p.size, p.angle, p.opacity);
        } else if (p.kind === 'goldGlint') {
          drawGoldGlint(p.x, p.y, p.size, p.twinklePhase, p.opacity);
        } else {
          drawPearl(p.x, p.y, p.size, p.opacity);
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
      animId = null;
      lastTime = null;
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
