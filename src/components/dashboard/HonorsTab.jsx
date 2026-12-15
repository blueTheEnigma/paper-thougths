"use client";
import { motion } from 'framer-motion';
import { Award, Trophy, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function HonorsTab({ activeLeaderboard }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      <div
        className="parchment-card p-5 sm:p-8 md:p-10 relative overflow-hidden border border-accent/20 rounded-[32px] shadow-md text-center max-w-4xl mx-auto"
        style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(242,169,138,0.08) 0%, rgba(250,247,242,1) 90%)' }}
      >
        <div className="absolute top-0 right-0 p-6 opacity-5 animate-pulse-subtle">
          <Award size={180} className="text-burgundy" />
        </div>
        <div className="relative z-10 max-w-2xl mx-auto space-y-4">
          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.25em] text-accent">Clubhouse Ledger</span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-burgundy">
            {activeLeaderboard ? `🏆 The Clubhouse Honors: ${activeLeaderboard.monthYear}` : '🏆 Clubhouse Honors'}
          </h2>
          <p className="text-xs sm:text-sm text-ink/75 font-serif leading-relaxed">
            Every month, we celebrate the members who read with depth, write with passion, and support the community. Here are the crowned laureates for this cycle.
          </p>
          <div className="pt-2">
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-2 bg-[#20070e] hover:bg-[#3d111d] text-[#FAF7F0] text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer border border-[#c96a42]/30"
            >
              <Trophy size={14} className="text-amber-300" />
              <span>Explore Council of Ten &amp; Leaderboard →</span>
            </Link>
          </div>
        </div>
      </div>

      {!activeLeaderboard ? (
        <div className="py-20 text-center bg-white/50 backdrop-blur-sm border border-dashed border-sage/35 rounded-[32px] max-w-xl mx-auto">
          <Award className="opacity-25 mx-auto mb-4 text-burgundy" size={48} />
          <p className="text-ink/50 font-serif italic">No honors have been published for this cycle yet.</p>
          <p className="text-xs text-ink/40 mt-2 font-sans font-medium">
            As reviews flow in, the editors will elect and publish the leaderboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-5xl mx-auto">
          {(activeLeaderboard.generalBookieName || activeLeaderboard.bookieName) && (
            <div className="bg-white border border-sage/15 p-5 sm:p-8 rounded-[32px] shadow-sm flex flex-col justify-between space-y-6 relative overflow-hidden hover:shadow-md transition-shadow max-w-xl mx-auto col-span-full">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
              <div className="space-y-4 relative z-10">
                <span className="bg-primary/10 text-burgundy text-[9px] font-bold px-3 py-1 rounded-full border border-primary/20 uppercase tracking-widest inline-block">
                  📖 Sanctuary Bookie of the Month
                </span>
                <h3 className="text-2xl font-display font-bold text-burgundy">
                  {activeLeaderboard.generalBookieName || activeLeaderboard.bookieName}
                </h3>
                <p className="text-xs sm:text-sm text-ink/80 font-serif leading-relaxed italic font-medium">
                  &ldquo;{activeLeaderboard.generalBookieText || activeLeaderboard.bookieText || 'First to finish and submit an in-depth review for the Book of the Month!'}&rdquo;
                </p>
              </div>
              <div className="border-t border-sage/10 pt-4 flex justify-between items-center text-[10px] font-sans font-bold uppercase tracking-wider text-ink/40">
                <span>Council of Ten • Crowned 🏆</span>
                <span className="text-accent">+50 Leaves • +1.0 Token</span>
              </div>
            </div>
          )}

          {activeLeaderboard.reviewWinnerName && (
            <div className="bg-[#1E110A] text-cream border border-primary/20 p-5 sm:p-8 rounded-[32px] shadow-md flex flex-col justify-between space-y-6 relative overflow-hidden md:col-span-2">
              <div className="absolute top-0 right-0 w-32 h-32 bg-burgundy/10 rounded-full blur-2xl" />
              <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="bg-primary/10 text-primary text-[9px] font-bold px-3 py-1 rounded-full border border-primary/20 uppercase tracking-widest inline-block">
                    ✍️ Review of the Month
                  </span>
                  <Sparkles className="text-primary animate-pulse" size={16} />
                </div>
                <h3 className="text-2xl font-display font-bold text-cream">{activeLeaderboard.reviewWinnerName}</h3>
                <p className="text-sm text-cream/90 font-serif leading-relaxed italic font-medium">
                  &ldquo;{activeLeaderboard.reviewOfTheMonthText}&rdquo;
                </p>
              </div>
              <div className="border-t border-white/10 pt-4 flex justify-between items-center text-[10px] font-sans font-bold uppercase tracking-wider text-cream/40">
                <span>Awarded by Editors</span>
                <span className="text-primary">Captain of the Paper Ship</span>
              </div>
            </div>
          )}

          {activeLeaderboard.authorWinnerName && (
            <div className="bg-[#160B18] text-cream border border-accent/20 p-5 sm:p-8 rounded-[32px] shadow-md flex flex-col justify-between space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/15 rounded-full blur-2xl" />
              <div className="space-y-4 relative z-10">
                <span className="bg-accent/10 text-accent text-[9px] font-bold px-3 py-1 rounded-full border border-accent/20 uppercase tracking-widest inline-block">
                  🖋️ Author of the Month
                </span>
                <h3 className="text-2xl font-display font-bold text-cream">{activeLeaderboard.authorWinnerName}</h3>
                <p className="text-xs sm:text-sm text-cream/90 font-serif leading-relaxed italic font-medium">
                  &ldquo;{activeLeaderboard.authorOfTheMonthText}&rdquo;
                </p>
              </div>
              <div className="border-t border-white/10 pt-4 flex justify-between items-center text-[10px] font-sans font-bold uppercase tracking-wider text-cream/40">
                <span>Consistent Excellence</span>
                <span className="text-accent">Prime Writer</span>
              </div>
            </div>
          )}

          {activeLeaderboard.improvedWinnerName && (
            <div className="bg-white border border-sage/15 p-5 sm:p-8 rounded-[32px] shadow-sm flex flex-col justify-between space-y-6 relative overflow-hidden">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-sage/5 rounded-full blur-2xl" />
              <div className="space-y-4 relative z-10">
                <span className="bg-sage/10 text-sage text-[9px] font-bold px-3 py-1 rounded-full border border-sage/20 uppercase tracking-widest inline-block">
                  🔥 Most Consistent Author
                </span>
                <h3 className="text-2xl font-display font-bold text-burgundy">{activeLeaderboard.improvedWinnerName}</h3>
                <p className="text-xs sm:text-sm text-ink/80 font-serif leading-relaxed italic font-medium">
                  &ldquo;{activeLeaderboard.mostImprovedAuthorText}&rdquo;
                </p>
              </div>
              <div className="border-t border-sage/10 pt-4 flex justify-between items-center text-[10px] font-sans font-bold uppercase tracking-wider text-ink/40">
                <span>Unbroken Rhythm</span>
                <span className="text-sage">Steadfast Scribe</span>
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
