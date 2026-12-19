"use client";
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Mail, Sparkles } from 'lucide-react';
import FestiveLogoHolly from '@/components/seasonal/FestiveLogoHolly';

/**
 * Render the bare, timeless parchment note card to a crisp downloadable PNG
 * using HTML5 Canvas (zero external libraries, works cleanly on mobile & desktop).
 */
function wrapCanvasText(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split(/\r?\n/);
  const lines = [];

  const splitLongWord = (word) => {
    const chunks = [];
    let part = '';
    for (const ch of Array.from(word)) {
      const next = part + ch;
      if (ctx.measureText(next).width > maxWidth && part) {
        chunks.push(part);
        part = ch;
      } else {
        part = next;
      }
    }
    if (part) chunks.push(part);
    return chunks;
  };

  for (let p = 0; p < paragraphs.length; p++) {
    const para = paragraphs[p].trim();
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (ctx.measureText(word).width > maxWidth) {
        if (current) {
          lines.push(current);
          current = '';
        }
        const chunks = splitLongWord(word);
        for (let c = 0; c < chunks.length - 1; c++) {
          lines.push(chunks[c]);
        }
        current = chunks[chunks.length - 1] || '';
        continue;
      }
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export function downloadFounderNotePng(letter) {
  if (typeof document === 'undefined' || !letter) return;

  const width = 1080;
  const padX = 110;
  const contentWidth = width - padX * 2;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return;

  const salutationFont = 'bold 38px Georgia, "Times New Roman", serif';
  const bodyFont = '32px Georgia, "Times New Roman", serif';
  const signOffFont = 'italic 28px Georgia, "Times New Roman", serif';
  const signatureFont = 'bold 34px Georgia, "Times New Roman", serif';

  const salutationLineHeight = 48;
  const bodyLineHeight = 52;
  const signOffLineHeight = 40;
  const signatureLineHeight = 44;

  mCtx.font = salutationFont;
  const salutationLines = wrapCanvasText(mCtx, letter.salutation || 'Dear Friend,', contentWidth);

  mCtx.font = bodyFont;
  const bodyLines = wrapCanvasText(mCtx, letter.letterBody, contentWidth);

  mCtx.font = signOffFont;
  const signOffLines = wrapCanvasText(mCtx, letter.signOff || 'With warmth and gratitude,', contentWidth);

  mCtx.font = signatureFont;
  const signatureLines = wrapCanvasText(mCtx, letter.authorSignature || 'Paper Thoughts', contentWidth);

  // Measure exact final vertical cursor so bottom padding never clips on long notes
  let calcY = 320;
  for (let i = 0; i < salutationLines.length; i++) {
    if (i > 0) calcY += salutationLineHeight;
  }
  calcY += 66;

  for (const line of bodyLines) {
    if (line === '') {
      calcY += bodyLineHeight * 0.55;
    } else {
      calcY += bodyLineHeight;
    }
  }

  calcY += 44;
  for (let i = 0; i < signOffLines.length; i++) {
    if (i > 0) calcY += signOffLineHeight;
  }

  calcY += 48;
  for (let i = 0; i < signatureLines.length; i++) {
    if (i > 0) calcY += signatureLineHeight;
  }

  const height = Math.max(1200, Math.ceil(calcY + 110));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm parchment background
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#FBF7EE');
  bg.addColorStop(1, '#F3E9D8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner hairline burgundy borders
  ctx.strokeStyle = 'rgba(92, 26, 46, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  ctx.strokeStyle = 'rgba(201, 106, 66, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 52, width - 104, height - 104);

  // Subtle top brand line
  ctx.fillStyle = '#C96A42';
  ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAPER THOUGHTS', width / 2, 118);

  // Wax seal circle
  const sealY = 198;
  ctx.beginPath();
  ctx.arc(width / 2, sealY, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#5C1A2E';
  ctx.fill();
  ctx.strokeStyle = '#C96A42';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(width / 2, sealY, 37, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(242, 169, 138, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#FAF7F2';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(String(letter.year || 2026), width / 2, sealY + 8);

  // Salutation (wrapped)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5C1A2E';
  ctx.font = salutationFont;
  let y = 320;
  for (let i = 0; i < salutationLines.length; i++) {
    if (i > 0) y += salutationLineHeight;
    ctx.fillText(salutationLines[i], padX, y);
  }
  y += 66;

  // Body lines
  ctx.fillStyle = '#2C1A0E';
  ctx.font = bodyFont;
  for (const line of bodyLines) {
    if (line === '') {
      y += bodyLineHeight * 0.55;
    } else {
      ctx.fillText(line, padX, y);
      y += bodyLineHeight;
    }
  }

  // Sign-off & Signature (wrapped)
  y += 44;
  ctx.fillStyle = 'rgba(44, 26, 14, 0.72)';
  ctx.font = signOffFont;
  for (let i = 0; i < signOffLines.length; i++) {
    if (i > 0) y += signOffLineHeight;
    ctx.fillText(signOffLines[i], padX, y);
  }

  y += 48;
  ctx.fillStyle = '#5C1A2E';
  ctx.font = signatureFont;
  for (let i = 0; i < signatureLines.length; i++) {
    if (i > 0) y += signatureLineHeight;
    ctx.fillText(signatureLines[i], padX, y);
  }

  const filename = `Paper-Thoughts-Note-${letter.year || 2026}.png`;

  const triggerLink = (href, revokeLater = false) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = href;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (revokeLater) {
      setTimeout(() => URL.revokeObjectURL(href), 10000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        triggerLink(url, true);
      } else {
        triggerLink(canvas.toDataURL('image/png'), false);
      }
    }, 'image/png');
  } else {
    triggerLink(canvas.toDataURL('image/png'), false);
  }
}

/**
 * Pure, bare archival parchment note card (no stats, no archetypes — just the personal note).
 */
export function BareFounderNoteCard({ letter }) {
  if (!letter) return null;
  const paragraphs = String(letter.letterBody || '')
    .split(/\r?\n/)
    .map((p) => p.trim());

  return (
    <div
      className="relative rounded-[24px] p-6 sm:p-10 shadow-xl border border-[#5C1A2E]/20 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #FBF7EE 0%, #F4EBDC 100%)',
      }}
    >
      {/* Delicate inner double frame */}
      <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-[#C96A42]/25" />

      <div className="relative z-10 space-y-6">
        {/* Top Crest + Wax Seal */}
        <div className="flex flex-col items-center text-center space-y-3 pt-1">
          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.28em] text-[#C96A42]">
            Paper Thoughts
          </span>
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#6d1f36] via-[#5C1A2E] to-[#340c18] text-[#FAF7F2] flex items-center justify-center shadow-[0_6px_18px_rgba(92,26,46,0.35)] border-2 border-[#C96A42]/70 ring-4 ring-[#C96A42]/15">
            <span className="font-display font-bold text-base tracking-wider">
              {letter.year || 2026}
            </span>
          </div>
        </div>

        {/* Salutation */}
        <h3 className="font-display font-bold text-2xl sm:text-[28px] text-[#5C1A2E] leading-snug">
          {letter.salutation || 'Dear Friend,'}
        </h3>

        {/* Pure Note Prose */}
        <div className="space-y-4 font-quote text-[15px] sm:text-[17px] text-[#2C1A0E]/90 leading-[1.8]">
          {paragraphs.map((para, idx) =>
            para ? (
              <p key={idx}>{para}</p>
            ) : (
              <div key={idx} className="h-1" />
            )
          )}
        </div>

        {/* Signature */}
        <div className="pt-4 border-t border-[#5C1A2E]/10 space-y-1">
          <p className="font-quote italic text-sm sm:text-base text-[#2C1A0E]/70">
            {letter.signOff || 'With warmth and gratitude,'}
          </p>
          <p className="font-display font-bold text-xl sm:text-2xl text-[#5C1A2E]">
            {letter.authorSignature || 'Paper Thoughts'}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Glowing unread banner that lights up at the top of /dashboard whenever a member has an unopened note.
 */
export function UnreadFounderNoteBanner({ unreadLetters = [], onOpenLetter }) {
  if (!Array.isArray(unreadLetters) || unreadLetters.length === 0) return null;
  const latest = unreadLetters[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto mb-6"
    >
      <button
        type="button"
        onClick={() => onOpenLetter?.(latest)}
        className="w-full text-left p-5 sm:p-6 rounded-[26px] bg-gradient-to-r from-[#20070e] via-[#4a1224] to-[#20070e] text-[#FAF7F2] border-2 border-[#F2A98A]/60 shadow-[0_12px_36px_rgba(201,106,66,0.3)] hover:border-[#F2A98A] transition-all group relative overflow-hidden cursor-pointer"
      >
        {/* Warm ambient glow */}
        <div className="absolute -right-12 -top-12 w-48 h-48 bg-[#F2A98A]/25 rounded-full blur-3xl animate-pulse pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-36 h-36 bg-[#C96A42]/25 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFD782] via-[#F2A98A] to-[#C96A42] text-[#20070e] flex items-center justify-center shrink-0 shadow-lg">
              <Mail size={26} />
              <FestiveLogoHolly className="w-6 h-5 absolute -top-2.5 -left-2 pointer-events-none drop-shadow-sm" />
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#FAF7F2] flex items-center justify-center shadow">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C96A42] animate-ping" />
              </span>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-sans font-bold uppercase tracking-wider text-[#F2A98A]">
                <Sparkles size={12} />
                <span>Sealed Note · {latest.year}</span>
              </div>
              <h3 className="font-display font-bold text-xl sm:text-2xl text-[#FAF7F2] mt-0.5 leading-snug">
                Psst — there&apos;s a personal note waiting for you ✨
              </h3>
              <p className="text-xs sm:text-sm text-[#FAF7F2]/80 font-sans mt-1 leading-relaxed">
                A thank-you written just for you, saved permanently on your shelf. Tap to pop the wax seal.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#F2A98A] text-[#20070e] font-sans font-bold text-xs sm:text-sm uppercase tracking-wider shadow-md group-hover:scale-[1.03] transition-transform shrink-0">
            Pop the Seal →
          </span>
        </div>
      </button>
    </motion.div>
  );
}

/**
 * Portaled Seal-Breaking Reveal Modal (Watchdog Pillar 3: createPortal + scrollbar-compensated scroll lock).
 */
export function FounderNoteModal({ letter, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!letter) return;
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
  }, [letter]);

  useEffect(() => {
    if (!letter) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [letter, onClose]);

  if (!mounted || typeof document === 'undefined') return null;

  const handleDownload = () => {
    if (!letter) return;
    downloadFounderNotePng(letter);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  return createPortal(
    <AnimatePresence>
      {letter && (
        <motion.div
          key={letter.id || `founder-note-${letter.year || 2026}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[150] bg-[#120308]/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={`Personal note from ${letter.year}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl my-auto space-y-4"
          >
            {/* Close bar */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close note"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-[#FAF7F2] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Pure Bare Parchment Card */}
            <div className="max-h-[75dvh] overflow-y-auto paper-scrollbar rounded-[24px]">
              <BareFounderNoteCard letter={letter} />
            </div>

            {/* Discreet action bar tucked OUTSIDE the bare card */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-1">
              <span className="text-[11px] font-sans text-[#FAF7F2]/65">
                Saved permanently under your Honors tab ✨
              </span>
              <button
                type="button"
                onClick={handleDownload}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F2A98A] text-[#20070e] font-sans font-bold text-xs shadow-md hover:brightness-105 transition-all cursor-pointer"
              >
                <Download size={15} />
                <span>{savedToast ? 'Saved to your device ✓' : 'Save as Image'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
