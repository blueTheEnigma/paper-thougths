"use client";

/**
 * Cozy Christmas Eve fairy-light garland draped cleanly across the very top of the viewport.
 * Pure SVG wire + CSS-animated teardrop bulbs — zero JS frame loop, zero battery drain,
 * pointer-events-none so it never blocks navigation or taps.
 */

const BULB_PALETTE = [
  { core: '#FFE299', rim: '#F4B956', glow: 'rgba(255, 206, 107, 0.72)' }, // Warm candle gold
  { core: '#F5B596', rim: '#D9774C', glow: 'rgba(242, 169, 138, 0.68)' }, // Burnt copper amber
  { core: '#D44262', rim: '#8C1D3A', glow: 'rgba(196, 43, 75, 0.56)' },   // Mulled wine berry
  { core: '#FFF3CF', rim: '#E8BC66', glow: 'rgba(255, 226, 153, 0.72)' }, // Soft champagne
  { core: '#7BB686', rim: '#487B54', glow: 'rgba(122, 158, 126, 0.55)' }, // Cozy pine emerald
];

const BULB_POSITIONS_MOBILE = [6, 17, 28, 39, 50, 61, 72, 83, 94];
const BULB_POSITIONS_DESKTOP = [3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69, 75, 81, 87, 93, 97];

// Gentle scalloped droop matching the SVG catenary waves
function getDroopPx(pct, scallops) {
  const phase = ((pct / 100) * scallops) % 1;
  const arc = Math.sin(phase * Math.PI);
  return Math.round(4 + arc * 10);
}

function FairyBulb({ leftPct, topPx, idx }) {
  const color = BULB_PALETTE[idx % BULB_PALETTE.length];
  const duration = (2.6 + (idx % 5) * 0.45).toFixed(2);
  const delay = ((idx * 0.37) % 2.4).toFixed(2);
  const tilt = idx % 2 === 0 ? '-6deg' : '6deg';

  return (
    <span
      className="absolute flex flex-col items-center"
      style={{
        left: `${leftPct}%`,
        top: `${topPx}px`,
        transform: `translateX(-50%) rotate(${tilt})`,
      }}
    >
      {/* Tiny metallic socket */}
      <span className="w-[5px] h-[4px] rounded-t-[2px] bg-[#2D1A12] shadow-xs" />

      {/* Glowing teardrop bulb */}
      <span
        className="pt-fairy-bulb relative block w-[9px] h-[13px] sm:w-[10px] sm:h-[14px] rounded-full"
        style={{
          '--twinkle-dur': `${duration}s`,
          '--twinkle-delay': `${delay}s`,
          background: `radial-gradient(circle at 38% 32%, #FFFFFF 0%, ${color.core} 42%, ${color.rim} 100%)`,
          boxShadow: `0 0 10px 3px ${color.glow}, 0 2px 6px ${color.glow}`,
        }}
      />
    </span>
  );
}

export default function FestiveGarland({ active = false }) {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[34px] pointer-events-none z-[52] overflow-hidden select-none"
    >
      {/* Subtle warm top holiday aura */}
      <div
        className="absolute inset-x-0 top-0 h-6"
        style={{
          background:
            'linear-gradient(180deg, rgba(32, 7, 14, 0.14) 0%, rgba(242, 169, 138, 0.06) 55%, rgba(242, 169, 138, 0) 100%)',
        }}
      />

      {/* Mobile Scalloped Wire (3 gentle swags) + 9 Bulbs */}
      <div className="relative w-full h-full lg:hidden">
        <svg
          viewBox="0 0 300 26"
          preserveAspectRatio="none"
          className="w-full h-[22px] block"
        >
          <path
            d="M0 4 Q50 22 100 5 Q150 22 200 5 Q250 22 300 4"
            fill="none"
            stroke="#2E4735"
            strokeWidth="1.7"
            strokeOpacity="0.65"
          />
        </svg>
        {BULB_POSITIONS_MOBILE.map((pct, idx) => (
          <FairyBulb key={`m-${pct}`} leftPct={pct} topPx={getDroopPx(pct, 3)} idx={idx} />
        ))}
      </div>

      {/* Desktop Scalloped Wire (5 gentle swags) + 17 Bulbs */}
      <div className="relative w-full h-full hidden lg:block">
        <svg
          viewBox="0 0 500 26"
          preserveAspectRatio="none"
          className="w-full h-[22px] block"
        >
          <path
            d="M0 4 Q50 22 100 5 Q150 22 200 5 Q250 22 300 5 Q350 22 400 5 Q450 22 500 4"
            fill="none"
            stroke="#2E4735"
            strokeWidth="1.6"
            strokeOpacity="0.6"
          />
        </svg>
        {BULB_POSITIONS_DESKTOP.map((pct, idx) => (
          <FairyBulb key={`d-${pct}`} leftPct={pct} topPx={getDroopPx(pct, 5)} idx={idx} />
        ))}
      </div>
    </div>
  );
}
