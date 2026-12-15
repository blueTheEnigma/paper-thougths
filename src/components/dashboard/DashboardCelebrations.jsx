"use client";
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Gift } from 'lucide-react';
import Link from 'next/link';

export default function DashboardCelebrations({
  mounted,
  firstName,
  isBday,
  bdayDismissed,
  onDismissBirthday,
  showMilestoneModal,
  onCloseMilestone,
  lifetimeLeaves,
  bookVouchersGifted,
  showEvolutionModal,
  evolvedStage,
  onCloseEvolution,
}) {
  return (
    <>
      {/* Birthday Celebration Greeting Banner */}
      {isBday && !bdayDismissed && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-6xl mx-auto mb-8 bg-gradient-to-r from-primary/30 via-accent/35 to-primary/20 backdrop-blur-lg text-ink p-6 rounded-[24px] flex items-center justify-between shadow-md border border-accent/20 relative overflow-hidden animate-pulse-subtle"
        >
          <div className="flex items-center gap-4">
            <span className="text-3xl animate-float">🎂📚</span>
            <div>
              <h4 className="font-display font-bold text-base sm:text-lg text-burgundy">
                Happy Birthday, {firstName}!
              </h4>
              <p className="text-xs sm:text-sm text-ink/80 mt-1 leading-relaxed font-sans font-medium">
                Your chapter loves you. ✨ Keep reading, keep writing — we&apos;re glad you&apos;re one of us. Wishing you a year of grand stories and rich adventures!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="animate-pulse hidden md:block text-accent/80" size={24} />
            <button
              onClick={onDismissBirthday}
              className="p-2 hover:bg-ink/10 rounded-full transition-colors text-ink/60 hover:text-ink cursor-pointer ml-4"
              aria-label="Dismiss"
            >
              <X size={18} />
            </button>
          </div>
        </motion.div>
      )}

      {/* Living Anthology Monthly Laureates Announcement Banner */}
      <div className="max-w-6xl mx-auto mb-8">
        <Link
          href="/anthology"
          className="block p-5 sm:p-6 rounded-[24px] bg-gradient-to-r from-[#20070e] via-[#3d0f1c] to-[#20070e] text-[#FBF7EE] border border-[#c96a42]/40 shadow-lg hover:border-[#c96a42] transition-all group relative overflow-hidden"
        >
          <div className="absolute -right-16 -bottom-16 w-48 h-48 bg-[#c96a42]/20 rounded-full blur-2xl pointer-events-none" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <span className="w-12 h-12 rounded-2xl bg-[#c96a42]/25 border border-[#c96a42]/40 text-[#F2A98A] flex items-center justify-center text-2xl shrink-0">
                🌿
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono tracking-widest uppercase font-bold text-[#F2A98A] bg-[#F2A98A]/10 px-2.5 py-0.5 rounded-full">
                    The Living Anthology
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#c96a42] animate-ping" />
                </div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#FBF7EE] mt-1">
                  Monthly Laureates Revealed ✨
                </h3>
                <p className="text-xs sm:text-sm text-[#FBF7EE]/80 mt-0.5 font-medium leading-relaxed">
                  The Chief Editorial Desk has crowned the top Short Stories and Poems for this cycle. Read the inducted manuscripts and celebrate our writers.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F2A98A] group-hover:translate-x-1 transition-transform self-end sm:self-center shrink-0 bg-[#c96a42]/20 px-4 py-2.5 rounded-xl border border-[#c96a42]/30">
              Read The Laureates →
            </span>
          </div>
        </Link>
      </div>

      {/* Portaled Celebration Modals */}
      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <AnimatePresence>
              {showMilestoneModal && (
                <div className="fixed inset-0 bg-ink/75 backdrop-blur-sm z-[130] flex items-center justify-center p-4">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-white max-w-lg w-full p-8 rounded-[32px] border border-sage/20 shadow-2xl text-center relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-accent via-burgundy to-accent" />

                    <div className="w-20 h-20 bg-accent/15 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Gift className="text-burgundy animate-float" size={40} />
                    </div>

                    <h2 className="text-3xl font-display text-burgundy font-bold mb-2">Milestone Unlocked!</h2>
                    <h3 className="text-lg font-bold text-accent mb-4">500 Lifetime Paper Leaves</h3>

                    <p className="text-sm text-ink/70 leading-relaxed mb-6 font-serif">
                      Exceptional work! You have generated <strong>{lifetimeLeaves}</strong> lifetime leaves in your Treasure Chest through active Pirate reading and writing.
                      <br />
                      <br />
                      As a token of our appreciation, the Archive has gifted you <strong>{bookVouchersGifted} Free Book Voucher(s)</strong>! Contact an administrator or visit the bookstore desk at your chapter event to redeem your reward.
                    </p>

                    <div className="bg-sage/5 border border-sage/20 rounded-2xl p-4 mb-8">
                      <div className="text-xs uppercase tracking-widest text-ink/50 font-bold mb-1">Vouchers Earned</div>
                      <div className="text-3xl font-display text-burgundy font-extrabold">{bookVouchersGifted} 📚</div>
                    </div>

                    <button
                      onClick={onCloseMilestone}
                      className="w-full bg-burgundy hover:bg-ink text-cream py-4 rounded-2xl font-bold transition-all shadow-lg active:scale-95 cursor-pointer"
                    >
                      Hooray, thanks!
                    </button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showEvolutionModal && evolvedStage && (
                <div className="fixed inset-0 bg-ink/75 backdrop-blur-sm z-[130] flex items-center justify-center p-4">
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-white max-w-lg w-full p-8 rounded-[32px] border border-sage/20 shadow-2xl text-center relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-accent via-burgundy to-accent" />

                    <div className="mx-auto mb-6 flex justify-center">
                      <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-sage/30 shadow-lg relative animate-float">
                        <img src={evolvedStage.image} alt={evolvedStage.name} className="w-full h-full object-cover" />
                      </div>
                    </div>

                    <h2 className="text-3xl font-display text-burgundy font-bold mb-2">Panguin Evolved!</h2>
                    <h3 className="text-lg font-bold text-accent mb-4">You are now a {evolvedStage.name}</h3>

                    <p className="text-sm text-ink/70 leading-relaxed mb-6 font-serif">
                      {evolvedStage.description}.
                      <br />
                      <br />
                      Your continued contributions to the Archive have caused your panguin to grow! Keep writing, reviewing, and participating to discover its next form.
                    </p>

                    <button
                      onClick={onCloseEvolution}
                      className="w-full bg-burgundy hover:bg-ink text-cream py-4 rounded-2xl font-bold transition-all shadow-lg active:scale-95 cursor-pointer"
                    >
                      Amazing!
                    </button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </>,
          document.body
        )}
    </>
  );
}
