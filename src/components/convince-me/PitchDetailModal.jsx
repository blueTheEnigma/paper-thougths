"use client";

import { motion } from 'framer-motion';
import { X, Download, MessageSquare, Send } from 'lucide-react';
import Link from 'next/link';

export default function PitchDetailModal({
  pitch,
  currentUser,
  override,
  notes,
  loadingNotes,
  notePenName,
  setNotePenName,
  newNoteText,
  setNewNoteText,
  submittingNote,
  noteError,
  onVote,
  onOpenTip,
  onDownloadCard,
  onPostNote,
  onClose,
}) {
  const userVote =
    override?.userVote !== undefined
      ? override.userVote
      : pitch.userVote || (pitch.userPledged ? 'convinced' : null);
  const convincedCount = override?.convincedCount ?? pitch.convincedCount ?? pitch.pledgeCount ?? 0;
  const confusedCount = override?.confusedCount ?? pitch.confusedCount ?? 0;

  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-[#0c0205]/80 backdrop-blur-md cursor-pointer"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="relative w-full sm:max-w-2xl lg:max-w-3xl bg-[#FAF7F0] border-t sm:border border-[#EADFC9] rounded-t-[32px] sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] sm:max-h-[86vh] text-ink z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1 bg-ink/20 rounded-full mx-auto mt-2.5 mb-1 sm:hidden flex-shrink-0" />

        <div className="px-5 sm:px-7 py-3.5 border-b border-[#EADFC9]/80 flex items-center justify-between bg-white/70 backdrop-blur-md flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="bg-accent/15 text-accent text-[8px] sm:text-[9px] font-bold px-2.5 py-0.5 rounded-full border border-accent/25 uppercase tracking-widest">
              Book Pitch
            </span>
            {pitch.vibeTags && pitch.vibeTags[0] && (
              <span className="bg-burgundy/10 text-burgundy text-[8px] sm:text-[9px] font-bold px-2.5 py-0.5 rounded-full border border-burgundy/15 uppercase tracking-widest">
                {pitch.vibeTags[0]}
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-ink/5 hover:bg-ink/10 text-ink/60 hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 sm:p-8 overflow-y-auto paper-scrollbar space-y-6 text-center">
          <div className="space-y-1.5 max-w-xl mx-auto">
            <span className="text-[9px] font-sans font-bold uppercase tracking-[0.28em] text-ink/40">
              T H E &nbsp; C O N V I N C E - M E &nbsp; S A L O N
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-display font-extrabold text-burgundy tracking-tight">
              {pitch.bookTitle}
            </h2>
            <p className="text-sm sm:text-base font-serif italic text-accent font-bold">
              by {pitch.bookAuthor}
            </p>
            <div className="w-16 h-px bg-accent/40 mx-auto my-3" />
          </div>

          <div className="max-w-xl mx-auto text-left space-y-1 bg-white border border-sage/15 p-4 sm:p-5 rounded-2xl">
            <span className="text-[9px] font-mono font-bold text-burgundy uppercase tracking-widest block">
              ✦ Why Your Soul Needs This
            </span>
            <p className="text-sm sm:text-base leading-7 text-ink/90 font-serif italic">
              &ldquo;{pitch.hookLine}&rdquo;
            </p>
          </div>

          <div className="max-w-xl mx-auto text-left space-y-1 bg-white border border-sage/15 p-4 sm:p-5 rounded-2xl">
            <span className="text-[9px] font-mono font-bold text-accent uppercase tracking-widest block">
              ✦ The Emotional Aftertaste
            </span>
            <p className="text-xs sm:text-sm leading-6 text-ink/80 font-serif">{pitch.aftertaste}</p>
          </div>

          {pitch.killerQuote && (
            <div className="max-w-xl mx-auto text-left space-y-1 bg-cream/70 border border-[#EADFC9] p-4 sm:p-5 rounded-2xl">
              <span className="text-[9px] font-mono font-bold text-[#8B7355] uppercase tracking-widest block">
                ✦ Resonant Excerpt
              </span>
              <p className="text-xs sm:text-sm leading-6 text-burgundy font-serif italic">
                &ldquo;{pitch.killerQuote}&rdquo;
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-[#EADFC9]/80 space-y-1.5 max-w-sm mx-auto">
            <div className="flex items-center justify-center gap-2.5 text-accent text-xs">
              <span className="w-10 h-px bg-accent/35" />
              <span>❦</span>
              <span className="w-10 h-px bg-accent/35" />
            </div>
            <p className="font-display italic text-sm sm:text-base text-burgundy font-bold">
              Pitched by {pitch.authorName}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              onClick={() => onVote(pitch, 'convinced')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                userVote === 'convinced'
                  ? 'bg-[#c96a42] text-cream'
                  : 'bg-white text-ink/75 border border-sage/25 hover:border-[#c96a42]'
              }`}
            >
              <span>🍃</span>
              <span>Convinced ({convincedCount})</span>
            </button>

            <button
              onClick={() => onVote(pitch, 'confused')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                userVote === 'confused'
                  ? 'bg-[#5c1a2e] text-cream'
                  : 'bg-white text-ink/75 border border-sage/25 hover:border-[#5c1a2e]'
              }`}
            >
              <span>🤔</span>
              <span>Confused ({confusedCount})</span>
            </button>

            <button
              onClick={() => onOpenTip(pitch)}
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 border border-amber-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <span>✨</span>
              <span>Tip Leaves</span>
            </button>

            <button
              onClick={() => onDownloadCard(pitch)}
              className="px-4 py-2.5 rounded-xl bg-burgundy hover:bg-ink text-cream text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Download size={13} />
              <span>Download Pitch Card</span>
            </button>
          </div>

          {/* Debate Notes */}
          <div className="border-t border-[#EADFC9]/80 pt-5 space-y-4 text-left max-w-xl mx-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base sm:text-lg text-burgundy flex items-center gap-1.5">
                <MessageSquare size={15} className="text-accent" />
                <span>Pitch Banter &amp; Notes ({notes.length})</span>
              </h3>
              <span className="text-[9px] text-ink/40 font-mono">Reader Debates</span>
            </div>

            {loadingNotes ? (
              <div className="space-y-2">
                <div className="h-10 bg-white/60 rounded-xl animate-pulse" />
                <div className="h-10 bg-white/60 rounded-xl animate-pulse" />
              </div>
            ) : notes.length === 0 ? (
              <p className="text-xs text-ink/50 font-serif italic bg-white/40 border border-dashed border-sage/20 p-3.5 rounded-xl text-center">
                No banter notes on this pitch yet. Did they convince you or do you have doubts?
              </p>
            ) : (
              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div key={n.id} className="bg-white border border-sage/15 p-3 sm:p-3.5 rounded-2xl space-y-1">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-burgundy font-sans">{n.displayName}</span>
                      <span className="text-ink/35 font-mono">
                        {n.createdAt
                          ? new Date(n.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })
                          : ''}
                      </span>
                    </div>
                    <p className="text-xs text-ink/80 font-serif leading-relaxed">{n.content}</p>
                  </div>
                ))}
              </div>
            )}

            {currentUser ? (
              <form onSubmit={onPostNote} className="space-y-2 pt-1">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={notePenName}
                    onChange={(e) => setNotePenName(e.target.value)}
                    placeholder="Your Pen Name (Optional)"
                    className="sm:w-1/3 bg-white border border-sage/25 rounded-xl py-2 px-3 text-xs text-ink placeholder-ink/35 focus:outline-none focus:border-burgundy"
                  />
                  <div className="flex-1 flex gap-1.5">
                    <input
                      type="text"
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Join the pitch debate..."
                      className="flex-1 bg-white border border-sage/25 rounded-xl py-2 px-3 text-xs text-ink placeholder-ink/35 focus:outline-none focus:border-burgundy"
                    />
                    <button
                      type="submit"
                      disabled={submittingNote || !newNoteText.trim()}
                      className="bg-burgundy hover:bg-ink text-cream px-3.5 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40 cursor-pointer flex items-center gap-1 flex-shrink-0"
                    >
                      <Send size={11} />
                      <span>Send</span>
                    </button>
                  </div>
                </div>
                {noteError && <p className="text-[10px] text-burgundy font-bold">{noteError}</p>}
              </form>
            ) : (
              <div className="bg-white/70 border border-sage/20 p-2.5 rounded-xl text-center">
                <Link href="/sign-in?redirect_url=/convince-me" className="text-xs font-bold text-burgundy hover:underline">
                  Sign in to join the pitch debate ✍️
                </Link>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
