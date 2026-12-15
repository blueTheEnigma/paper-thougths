"use client";

import { motion } from 'framer-motion';
import { X } from 'lucide-react';

export default function TipLeavesModal({
  pitch,
  userLeavesBalance,
  tipAmount,
  setTipAmount,
  submittingTip,
  tipError,
  onSubmit,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-[#0c0205]/80 backdrop-blur-md cursor-pointer"
        onClick={() => !submittingTip && onClose()}
      />
      <motion.div
        initial={{ opacity: 0, y: 25, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
        className="relative w-full max-w-md bg-[#FAF7F0] border-2 border-[#C5A059]/40 rounded-3xl shadow-2xl p-6 sm:p-7 text-ink z-10 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#EADFC9] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-sm">
              🍃
            </span>
            <div>
              <h3 className="font-display font-extrabold text-base text-burgundy">Tip Paper Leaves</h3>
              <p className="text-[10px] font-mono text-ink/50 uppercase tracking-wider">
                Support Clubhouse Pitcher
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={submittingTip}
            className="w-8 h-8 rounded-full bg-ink/5 hover:bg-ink/10 text-ink/60 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        <div className="bg-white/80 border border-sage/15 p-4 rounded-2xl space-y-2 text-center">
          <span className="text-[9px] font-mono uppercase text-accent font-bold block">
            Gifting Leaves for Pitch:
          </span>
          <h4 className="font-serif font-bold text-base text-burgundy line-clamp-1">
            &ldquo;{pitch.bookTitle}&rdquo;
          </h4>
          <p className="text-xs text-ink/65 italic font-serif">
            by {pitch.bookAuthor} • Pitched by <span className="font-bold text-ink/85">{pitch.authorName}</span>
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-ink/75">Your Spendable Balance:</span>
            <span className="font-mono font-bold text-[#c96a42] bg-[#c96a42]/10 px-2 py-0.5 rounded-full border border-[#c96a42]/20">
              {userLeavesBalance} Leaves 🍃
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[1, 3, 5, 10].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTipAmount(preset)}
                className={`py-2 rounded-xl text-xs font-bold font-mono transition-all border cursor-pointer ${
                  tipAmount === preset
                    ? 'bg-gradient-to-r from-[#5c1a2e] to-[#c96a42] text-cream border-[#F2A98A]/40 shadow-sm'
                    : 'bg-white hover:bg-cream text-ink/70 border-sage/20'
                }`}
              >
                +{preset} 🍃
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-ink/60 uppercase tracking-wider block">
              Custom Leaf Amount:
            </label>
            <input
              type="number"
              min={1}
              max={userLeavesBalance}
              value={tipAmount}
              onChange={(e) => setTipAmount(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full bg-white border border-sage/25 rounded-xl py-2 px-3 text-sm font-mono font-bold text-ink focus:outline-none focus:border-burgundy"
            />
          </div>

          {tipError && (
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">{tipError}</p>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={submittingTip}
            className="px-4 py-2 rounded-xl text-xs font-bold text-ink/60 hover:text-ink cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={submittingTip || userLeavesBalance < tipAmount}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5c1a2e] to-[#c96a42] hover:from-[#7a2040] hover:to-[#e07a5f] text-cream text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-40 shadow-md cursor-pointer flex items-center gap-1.5"
          >
            <span>🍃</span>
            <span>{submittingTip ? 'Transferring Leaves...' : `Gift ${tipAmount} Leaves`}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
