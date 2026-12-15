"use client";

import { motion } from 'framer-motion';
import { Trophy, MessageSquare, ChevronRight } from 'lucide-react';

export default function PitchCard({
  pitch,
  idx,
  sortMode,
  override,
  onSelect,
  onVote,
  onOpenTip,
}) {
  const userVote =
    override?.userVote !== undefined
      ? override.userVote
      : pitch.userVote || (pitch.userPledged ? 'convinced' : null);
  const convincedCount =
    override?.convincedCount ?? pitch.convincedCount ?? pitch.pledgeCount ?? 0;
  const confusedCount = override?.confusedCount ?? pitch.confusedCount ?? 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      onClick={() => onSelect(pitch)}
      className="bg-white border border-sage/15 p-4 sm:p-5 rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-3 cursor-pointer group relative overflow-hidden"
    >
      <div className="space-y-2.5">
        {/* Header: Rank & Vibe Badges */}
        <div className="flex justify-between items-center gap-2">
          <div className="flex items-center gap-1.5">
            {idx === 0 && sortMode === 'top' && (
              <span className="bg-amber-500/15 text-amber-700 border border-amber-500/25 text-[8px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
                <Trophy size={9} /> #1 Contender
              </span>
            )}
            {pitch.vibeTags && pitch.vibeTags[0] && (
              <span className="bg-burgundy/5 text-burgundy text-[8px] font-bold px-2 py-0.5 rounded-full border border-burgundy/10 uppercase tracking-widest">
                {pitch.vibeTags[0]}
              </span>
            )}
          </div>

          {/* 2-Way Vote Counters */}
          <div className="flex items-center gap-2 text-[10px] font-mono font-bold">
            <span className="text-[#c96a42] flex items-center gap-0.5" title="Convinced Readers">
              <span>🍃</span>
              <span>{convincedCount}</span>
            </span>
            {confusedCount > 0 && (
              <span
                className="text-burgundy/70 flex items-center gap-0.5"
                title="Confused / Doubting Readers"
              >
                <span>🤔</span>
                <span>{confusedCount}</span>
              </span>
            )}
          </div>
        </div>

        {/* Book Title & Author */}
        <div>
          <h3 className="font-display font-extrabold text-base sm:text-lg text-burgundy group-hover:text-accent transition-colors line-clamp-1">
            {pitch.bookTitle}
          </h3>
          <p className="text-[11px] text-ink/60 font-serif italic mt-0.5">
            by <span className="font-bold text-ink/80 not-italic">{pitch.bookAuthor}</span>
          </p>
        </div>

        {/* Hook Line */}
        <p className="text-xs text-ink/80 font-serif leading-relaxed line-clamp-2 italic">
          &ldquo;{pitch.hookLine}&rdquo;
        </p>

        {/* Emotional Aftertaste */}
        <div className="bg-cream/50 border border-sage/10 p-2.5 rounded-xl space-y-0.5">
          <span className="text-[9px] font-mono uppercase text-accent font-bold block">
            Emotional Aftertaste:
          </span>
          <p className="text-[11px] text-ink/70 font-serif leading-normal line-clamp-2">
            {pitch.aftertaste}
          </p>
        </div>
      </div>

      {/* Footer Action Strip */}
      <div className="border-t border-sage/10 pt-2.5 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={(e) => onVote(pitch, 'convinced', e)}
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
              userVote === 'convinced'
                ? 'bg-[#c96a42] text-cream shadow-sm'
                : 'bg-sage/10 hover:bg-[#c96a42]/15 text-ink/75 hover:text-[#c96a42]'
            }`}
            title="Convinced! Adds to your Personal TBR Shelf"
          >
            <span className="text-xs">🍃</span>
            <span>Convinced</span>
          </button>

          <button
            onClick={(e) => onVote(pitch, 'confused', e)}
            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
              userVote === 'confused'
                ? 'bg-[#5c1a2e] text-cream shadow-sm'
                : 'bg-sage/10 hover:bg-[#5c1a2e]/15 text-ink/70 hover:text-[#5c1a2e]'
            }`}
            title="Confused? Friendly debate signal to pitch harder!"
          >
            <span className="text-xs">🤔</span>
            <span>Confused</span>
          </button>

          <button
            onClick={(e) => {
              if (e?.stopPropagation) e.stopPropagation();
              onOpenTip(pitch);
            }}
            className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 border border-amber-500/25 transition-all cursor-pointer"
            title="Tip spendable leaves to support this pitcher"
          >
            <span>✨ Tip</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 text-[11px] text-ink/40 font-medium">
            <MessageSquare size={12} />
            <span>{pitch.commentCount}</span>
          </div>

          <span className="text-[10px] font-bold text-burgundy group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 uppercase tracking-wider">
            <span>Debate</span>
            <ChevronRight size={13} />
          </span>
        </div>
      </div>
    </motion.div>
  );
}
