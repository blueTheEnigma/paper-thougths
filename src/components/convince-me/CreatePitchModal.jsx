"use client";

import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { VIBE_TAGS } from '@/lib/convince-me/pitchCardExport';

export default function CreatePitchModal({
  formBookTitle,
  setFormBookTitle,
  formBookAuthor,
  setFormBookAuthor,
  formHookLine,
  setFormHookLine,
  formAftertaste,
  setFormAftertaste,
  formKillerQuote,
  setFormKillerQuote,
  formSelectedVibes,
  toggleFormVibe,
  submittingPitch,
  pitchError,
  onSubmit,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-[#0c0205]/80 backdrop-blur-md cursor-pointer"
        onClick={() => !submittingPitch && onClose()}
      />
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="relative w-full sm:max-w-2xl bg-[#FAF7F0] border-t sm:border border-[#EADFC9] rounded-t-[32px] sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] sm:max-h-[86vh] text-ink z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1 bg-ink/20 rounded-full mx-auto mt-2.5 mb-1 sm:hidden flex-shrink-0" />

        <div className="px-5 sm:px-7 py-3.5 border-b border-[#EADFC9]/80 flex items-center justify-between bg-white/70 backdrop-blur-md flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <h3 className="font-display font-extrabold text-lg text-burgundy">The Pitch Forge</h3>
          </div>
          <button
            onClick={() => !submittingPitch && onClose()}
            className="w-8 h-8 rounded-full bg-ink/5 hover:bg-ink/10 text-ink/60 hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-5 sm:p-7 overflow-y-auto paper-scrollbar space-y-4 text-left">
          <div className="bg-accent/10 border border-accent/20 rounded-2xl p-3.5 space-y-1">
            <p className="text-xs font-bold text-accent uppercase tracking-wider">
              ✨ Challenge the Clubhouse (+10 Leaves Reward)
            </p>
            <p className="text-[11px] text-ink/75 font-serif leading-relaxed">
              Give us your most passionate 3-part pitch for a book you love. The #1 highest-convinced book is fast-tracked as the Community Book of the Month!
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">Book Title *</label>
              <input
                type="text"
                value={formBookTitle}
                onChange={(e) => setFormBookTitle(e.target.value)}
                placeholder="e.g. The Secret History"
                required
                className="w-full bg-white border border-sage/25 rounded-xl py-2 px-3 text-xs font-bold text-ink focus:outline-none focus:border-burgundy"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">Book Author *</label>
              <input
                type="text"
                value={formBookAuthor}
                onChange={(e) => setFormBookAuthor(e.target.value)}
                placeholder="e.g. Donna Tartt"
                required
                className="w-full bg-white border border-sage/25 rounded-xl py-2 px-3 text-xs font-bold text-ink focus:outline-none focus:border-burgundy"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
              1. The 1-Line Hook (&ldquo;Why Your Soul Needs This&rdquo;) *
            </label>
            <textarea
              value={formHookLine}
              onChange={(e) => setFormHookLine(e.target.value)}
              placeholder="Why should we drop everything and read this? 1-2 sentence knockout punch."
              rows={2}
              required
              className="w-full bg-white border border-sage/25 rounded-xl p-3 text-xs text-ink focus:outline-none focus:border-burgundy leading-relaxed resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
              2. The Emotional Aftertaste *
            </label>
            <textarea
              value={formAftertaste}
              onChange={(e) => setFormAftertaste(e.target.value)}
              placeholder="How will we feel after turning the final page? (e.g. 'You will stare at the ceiling at 3 AM questioning fate.')"
              rows={2}
              required
              className="w-full bg-white border border-sage/25 rounded-xl p-3 text-xs text-ink focus:outline-none focus:border-burgundy leading-relaxed resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
              3. Resonant Excerpt / Killer Quote (Optional)
            </label>
            <textarea
              value={formKillerQuote}
              onChange={(e) => setFormKillerQuote(e.target.value)}
              placeholder="Your favorite line or passage that captures the book's genius."
              rows={2}
              className="w-full bg-white border border-sage/25 rounded-xl p-3 text-xs text-ink focus:outline-none focus:border-burgundy leading-relaxed resize-none font-serif italic"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">
              Vibe Tags (Select up to 3)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {VIBE_TAGS.filter((t) => t !== 'All').map((tag) => {
                const selected = formSelectedVibes.includes(tag);
                return (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => toggleFormVibe(tag)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      selected
                        ? 'bg-burgundy text-cream shadow-sm'
                        : 'bg-white text-ink/65 border border-sage/20 hover:border-burgundy'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {pitchError && (
            <p className="text-xs text-burgundy font-bold bg-burgundy/10 p-2.5 rounded-xl">{pitchError}</p>
          )}

          <div className="border-t border-[#EADFC9]/80 pt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submittingPitch}
              className="px-4 py-2 rounded-xl bg-white border border-sage/25 text-xs font-bold text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingPitch}
              className="px-5 py-2 rounded-xl bg-accent hover:bg-burgundy text-burgundy hover:text-cream text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-40 shadow-sm cursor-pointer"
            >
              {submittingPitch ? 'Publishing Pitch...' : 'Publish Pitch (+10 Leaves) 🍃'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
