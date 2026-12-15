"use client";
import { motion } from 'framer-motion';
import { Book, MessageSquare, Share2, Check, Quote, Download } from 'lucide-react';
import Link from 'next/link';

export default function LibraryTab({
  librarySubmissions = [],
  copiedSubId,
  onSelectReport,
  onSelectRead,
  onSelectEdit,
  onCopyShareLink,
  onCopyQuote,
  onDownload,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8 max-w-6xl mx-auto"
    >
      <div className="parchment-card p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl font-display font-extrabold text-burgundy">My Library</h3>
          <p className="text-xs text-ink/60 font-serif mt-1">
            Manage your story islands, edits, share cards, and reader treasures.
          </p>
        </div>
        <Link href="/dashboard/write" className="bg-burgundy hover:bg-ink text-cream font-bold text-xs py-3 px-6 rounded-xl transition-all shadow-md">
          + Write New Submission
        </Link>
      </div>

      {librarySubmissions && librarySubmissions.length > 0 ? (
        <div
          className={
            librarySubmissions.length === 1
              ? 'grid grid-cols-1 max-w-xl mx-auto gap-4 sm:gap-6'
              : librarySubmissions.length === 2
                ? 'grid grid-cols-2 gap-2.5 sm:gap-6'
                : librarySubmissions.length === 3
                  ? 'grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-6'
                  : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5'
          }
        >
          {librarySubmissions.map((sub) => {
            let statusText = 'Draft';
            let statusClass = 'bg-ink/5 text-ink/60 border border-ink/10';
            if (sub.batchStatus === 'queued') {
              statusText = 'Queued';
              statusClass = 'bg-amber-500/10 text-amber-700 border border-amber-500/20';
            } else if (sub.batchStatus === 'active_batch') {
              statusText = 'Sailing Live';
              statusClass = 'bg-blue-500/10 text-blue-700 border border-blue-500/20 animate-pulse';
            } else if (sub.batchStatus === 'archived') {
              statusText = 'Completed';
              statusClass = 'bg-green-500/10 text-green-700 border border-green-500/20';
            }

            return (
              <div key={sub.id} className="bg-white border border-sage/15 p-3.5 sm:p-6 rounded-2xl sm:rounded-[28px] shadow-sm flex flex-col justify-between space-y-3 sm:space-y-4 hover:shadow-md transition-shadow relative overflow-hidden">
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex justify-between items-center gap-1.5">
                    <span className={`text-[7px] sm:text-[8px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full uppercase tracking-wider ${statusClass}`}>
                      {statusText}
                    </span>
                    <span className="text-[9px] sm:text-[10px] text-ink/30 font-mono">
                      {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
                    </span>
                  </div>

                  <h4 className="text-sm sm:text-base font-display font-bold text-burgundy line-clamp-1">{sub.title}</h4>
                  <p className="text-[9px] sm:text-[11px] text-ink/50 font-serif uppercase tracking-wider font-semibold">{sub.genre}</p>
                  <p className="text-[10px] sm:text-xs text-ink/70 font-serif leading-relaxed line-clamp-2 sm:line-clamp-3 italic">
                    &ldquo;{sub.logline}&rdquo;
                  </p>
                </div>

                <div className="border-t border-sage/10 pt-2.5 sm:pt-4 space-y-2 sm:space-y-2.5">
                  <div className="flex justify-between items-center text-[9px] sm:text-[10px] font-sans">
                    {sub.reviewCount > 0 || sub.hasReport ? (
                      <button
                        onClick={() => onSelectReport(sub.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg bg-burgundy/10 hover:bg-burgundy text-burgundy hover:text-cream font-bold transition-all cursor-pointer border border-burgundy/15 text-[8px] sm:text-[10px]"
                        title="Read all treasure notes and reflections received for this manuscript"
                      >
                        <MessageSquare size={10} className="sm:w-3 sm:h-3" />
                        <span>Read Notes ({sub.reviewCount || 1})</span>
                        <span className="text-[8px] sm:text-[9px]">→</span>
                      </button>
                    ) : (
                      <span className="text-ink/40 font-bold flex items-center gap-1 text-[8px] sm:text-[10px]">
                        <MessageSquare size={10} className="sm:w-3 sm:h-3" /> 0 Notes
                      </span>
                    )}
                    {sub.isRevised && (
                      <span className="text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold">
                        Revised 📝
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 sm:gap-2 pt-1 sm:pt-1.5">
                    <button
                      onClick={() => onSelectRead(sub)}
                      className="flex-1 bg-sage/5 hover:bg-sage/15 text-ink/70 border border-sage/20 rounded-lg sm:rounded-xl py-1.5 sm:py-2 text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Read
                    </button>

                    {sub.batchStatus !== 'active_batch' ? (
                      <button
                        onClick={() => onSelectEdit(sub)}
                        className="flex-1 bg-burgundy/5 hover:bg-burgundy text-burgundy hover:text-cream border border-burgundy/10 rounded-lg sm:rounded-xl py-1.5 sm:py-2 text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        Edit
                      </button>
                    ) : (
                      <button
                        disabled
                        className="flex-1 bg-sage/5 text-ink/20 border border-sage/10 rounded-lg sm:rounded-xl py-1.5 sm:py-2 text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wider cursor-not-allowed"
                        title="Cannot edit while sailing in The Page Pirate."
                      >
                        Locked
                      </button>
                    )}

                    <button
                      onClick={() => onCopyShareLink(sub)}
                      className={`border rounded-lg sm:rounded-xl p-1.5 sm:p-2 flex items-center justify-center transition-all cursor-pointer ${
                        copiedSubId === `share-${sub.id}`
                          ? 'bg-green-500/20 text-green-700 border-green-500/30'
                          : 'bg-white hover:bg-burgundy hover:text-cream text-burgundy border-burgundy/15'
                      }`}
                      title="Copy public share link (/read)"
                    >
                      {copiedSubId === `share-${sub.id}` ? <Check size={11} className="sm:w-3.5 sm:h-3.5" /> : <Share2 size={11} className="sm:w-3.5 sm:h-3.5" />}
                    </button>

                    <button
                      onClick={() => onCopyQuote(sub)}
                      className={`border rounded-lg sm:rounded-xl p-1.5 sm:p-2 flex items-center justify-center transition-all cursor-pointer ${
                        copiedSubId === sub.id
                          ? 'bg-green-500/20 text-green-700 border-green-500/30'
                          : 'bg-accent/10 hover:bg-accent hover:text-cream text-accent border border-accent/20'
                      }`}
                      title="Copy Quote / Logline"
                    >
                      {copiedSubId === sub.id ? <Check size={11} className="sm:w-3.5 sm:h-3.5" /> : <Quote size={11} className="sm:w-3.5 sm:h-3.5" />}
                    </button>

                    <button
                      onClick={() => onDownload(sub)}
                      className="bg-sage/5 hover:bg-burgundy hover:text-cream text-ink/75 border border-sage/20 rounded-lg sm:rounded-xl p-1.5 sm:p-2 flex items-center justify-center transition-all cursor-pointer"
                      title={(sub.genre || '').toLowerCase() === 'poetry' ? 'Download designed poem (JPEG)' : 'Download story (PDF)'}
                    >
                      <Download size={11} className="sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-20 text-center bg-white/40 border border-dashed border-sage/30 rounded-[32px] max-w-xl mx-auto">
          <Book className="opacity-20 mx-auto mb-4 text-burgundy" size={48} />
          <p className="text-ink/60 font-serif italic">Your library is currently empty.</p>
          <p className="text-xs text-ink/40 mt-1 max-w-xs mx-auto leading-relaxed">
            Submit your first manuscript to the Weekly prompt workspace to start building your portfolio!
          </p>
        </div>
      )}
    </motion.div>
  );
}
