"use client";

import { motion } from 'framer-motion';
import { MessageSquare, ChevronRight, Award } from 'lucide-react';

export function formatCycleTag(cycle) {
  if (!cycle) return 'Sanctuary';
  const parts = cycle.split('-');
  if (parts.length === 2) {
    const monthIdx = parseInt(parts[1], 10) - 1;
    const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (shortMonths[monthIdx]) {
      return `${shortMonths[monthIdx]} ${parts[0]}`;
    }
  }
  return cycle;
}

export default function GallerySubmissionCard({ sub, likeOverride, onSelect, onToggleLike }) {
  const isLiked = likeOverride?.userLiked !== undefined ? likeOverride.userLiked : sub.userLiked;
  const likeCount = likeOverride?.likeCount !== undefined ? likeOverride.likeCount : sub.likeCount;
  const isPoem =
    (sub.genre || '').toLowerCase().includes('poem') || (sub.genre || '').toLowerCase() === 'poetry';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      onClick={() => onSelect(sub)}
      className="rounded-xl sm:rounded-2xl bg-[#FBF7EE] border border-[#20070e]/12 hover:border-[#c96a42]/40 shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between cursor-pointer group p-2 sm:p-5 space-y-2 sm:space-y-3.5 relative"
    >
      <div className="space-y-1 sm:space-y-2.5">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <span
              className={`text-[7px] sm:text-[9px] font-mono font-bold px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded-full uppercase tracking-wider flex items-center gap-0.5 border ${
                isPoem
                  ? 'bg-[#c96a42]/10 text-[#c96a42] border-[#c96a42]/20'
                  : 'bg-[#20070e]/5 text-[#20070e]/80 border-[#20070e]/10'
              }`}
            >
              <span>{isPoem ? '🪶' : '📖'}</span>
              <span>{isPoem ? 'Poem' : sub.genre || 'Prose'}</span>
            </span>

            {sub.hasLaurel && (
              <span className="text-amber-800 text-[7px] sm:text-[9px] font-bold flex items-center gap-0.5 bg-amber-50 px-1 py-0.2 sm:px-2 sm:py-0.5 rounded-full border border-amber-300 shrink-0">
                <Award size={8} className="text-amber-600 sm:w-2.5 sm:h-2.5" />{' '}
                <span className="hidden sm:inline">Laureate</span>
              </span>
            )}
          </div>

          <span className="text-[7px] sm:text-[10px] font-mono text-[#20070e]/40 shrink-0">
            {formatCycleTag(sub.cycleMonth)}
          </span>
        </div>

        <div>
          <h3 className="font-serif font-bold text-[11px] sm:text-xl text-[#20070e] group-hover:text-[#c96a42] transition-colors leading-tight line-clamp-2">
            &ldquo;{sub.title}&rdquo;
          </h3>
          <p className="text-[8px] sm:text-xs text-[#c96a42] font-serif italic mt-0.5 truncate">
            by{' '}
            <span className="font-bold text-[#20070e] not-italic">
              {sub.displayName || sub.penName || 'Sanctuary Writer'}
            </span>
          </p>
        </div>

        <p className="hidden sm:block font-serif italic text-xs text-[#20070e]/75 line-clamp-2 leading-relaxed pt-1">
          &ldquo;{sub.logline || sub.excerpt || 'Read the full manuscript in the open salon...'}&rdquo;
        </p>
      </div>

      <div className="border-t border-[#20070e]/10 pt-1.5 sm:pt-3 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            onClick={(e) => onToggleLike(sub, e)}
            className={`inline-flex items-center gap-0.5 text-[8px] sm:text-[11px] font-bold px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded transition-all cursor-pointer ${
              isLiked
                ? 'bg-[#c96a42] text-white shadow-xs'
                : 'bg-[#20070e]/5 hover:bg-[#c96a42]/15 text-[#20070e]/70 hover:text-[#c96a42]'
            }`}
            title="Leaf a Like 🍃"
          >
            <span>🍃</span>
            <span>{likeCount}</span>
          </button>

          <div className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-[#20070e]/50">
            <MessageSquare size={11} />
            <span>{sub.commentCount || 0}</span>
          </div>

          {(sub.averageRating > 0 || sub.ratingCount > 0) && (
            <div className="inline-flex items-center gap-0.5 text-[8px] sm:text-[11px] font-mono font-bold text-[#c96a42]">
              <span>★</span>
              <span>{Number(sub.averageRating || 0).toFixed(1)}</span>
            </div>
          )}

          {sub.tipsReceived > 0 && (
            <div
              className="inline-flex items-center gap-0.5 text-[8px] sm:text-[11px] font-mono font-bold bg-amber-500/10 text-amber-900 px-1.5 py-0.2 sm:px-2 sm:py-0.5 rounded border border-amber-500/20"
              title="Total Paper Leaves tipped by readers"
            >
              <span>🍂</span>
              <span>{sub.tipsReceived}</span>
            </div>
          )}
        </div>

        <span className="text-[8px] sm:text-[11px] font-bold text-[#20070e]/50 group-hover:text-[#c96a42] transition-colors flex items-center gap-0.5">
          <span>{sub.tipsReceived > 0 ? 'Read & Tip' : 'Read'}</span>
          <ChevronRight size={10} className="sm:w-3 sm:h-3" />
        </span>
      </div>
    </motion.div>
  );
}
