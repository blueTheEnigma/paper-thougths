"use client";
import { motion } from 'framer-motion';
import { Flame, ArrowRight, MessageSquare } from 'lucide-react';
import Link from 'next/link';

export default function WorkspacesTab({ profile, submissions = [], onSelectReport }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 items-start">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <Link href="/dashboard/write" className="group">
              <div className="parchment-card p-5 sm:p-8 flex flex-col justify-between h-56 relative group transition-all duration-300">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all" />

                <div className="flex justify-between items-start">
                  <div className="bg-primary/5 text-burgundy p-3.5 rounded-2xl border border-primary/10 group-hover:bg-primary/10 transition-colors">
                    <Flame size={24} className={profile.streak > 0 ? 'animate-pulse text-burgundy' : ''} />
                  </div>
                  {profile.streak > 0 && (
                    <span className="bg-primary/10 text-burgundy text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-primary/20">
                      🔥 {profile.streak} Week Streak
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-xl font-display font-extrabold text-burgundy group-hover:text-accent transition-colors flex items-center gap-1.5">
                    Writing Workspace <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-xs sm:text-sm text-ink/60 mt-2 leading-relaxed">
                    Compose and save offline-capable draft submissions for the weekly prompt. Syncs seamlessly online.
                  </p>
                </div>
              </div>
            </Link>

            <Link href="/dashboard/review" className="group">
              <div className="parchment-card p-5 sm:p-8 flex flex-col justify-between h-56 relative group transition-all duration-300">
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-sage/5 rounded-full blur-2xl group-hover:bg-sage/10 transition-all" />

                <div className="flex justify-between items-start">
                  <div className="bg-sage/5 text-sage p-3.5 rounded-2xl border border-sage/10 group-hover:bg-sage/10 transition-colors">
                    <MessageSquare size={24} />
                  </div>
                  <span className="bg-sage/10 text-sage text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-sage/20">
                    📚 {profile.weeklyReviews} / 3 Rewarded Notes
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-display font-extrabold text-burgundy group-hover:text-accent transition-colors flex items-center gap-1.5">
                    The Page Pirate 🏴‍☠️ <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-xs sm:text-sm text-ink/60 mt-2 leading-relaxed">
                    Ahoy, matey! Sail through anonymous story islands, leave thoughtful treasures, and fill your Treasure Chest with Leaves &amp; Tokens.
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        <div className="space-y-6">
          <div className="parchment-card p-5 sm:p-8">
            <h3 className="font-bold text-ink mb-4 uppercase tracking-[0.2em] text-[10px] border-b border-sage/10 pb-3">
              My Manuscript Reports
            </h3>
            {submissions && submissions.length > 0 ? (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {submissions.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => {
                      if (sub.hasReport) onSelectReport(sub.id);
                    }}
                    disabled={!sub.hasReport}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all text-xs flex flex-col gap-1 ${
                      sub.hasReport
                        ? 'border-sage/15 bg-white/40 hover:border-burgundy/25 hover:bg-white cursor-pointer'
                        : 'border-sage/5 bg-sage/5 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="font-bold text-ink truncate">{sub.title}</div>
                    <div className="flex justify-between items-center text-[10px] text-ink/40 font-mono">
                      <span className="capitalize">{sub.genre}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[8px] uppercase tracking-wider ${
                          sub.hasReport
                            ? 'bg-green-50 text-green-700 border border-green-150'
                            : 'bg-ink/5 text-ink/45 border border-ink/10'
                        }`}
                      >
                        {sub.hasReport ? 'Report Ready' : 'Pending Synthesis'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center bg-cream/35 rounded-2xl border border-dashed border-sage/30">
                <p className="text-xs text-ink/40 font-serif italic">No submissions or feedback reports yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
