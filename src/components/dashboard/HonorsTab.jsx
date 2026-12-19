"use client";
import { motion } from 'framer-motion';
import { Award, Trophy, Sparkles, Mail } from 'lucide-react';
import Link from 'next/link';

export default function HonorsTab({
  activeLeaderboard,
  founderLetters = [],
  onOpenFounderLetter,
}) {
  const safeLetters = Array.isArray(founderLetters) ? founderLetters : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      {/* Permanent Multi-Year Personal Notes Shelf */}
      {safeLetters.length > 0 && (
        <div className="max-w-4xl mx-auto rounded-[28px] bg-gradient-to-br from-[#20070e] via-[#370d1a] to-[#20070e] p-5 sm:p-8 text-[#FAF7F2] border border-[#F2A98A]/30 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-sans font-bold uppercase tracking-[0.22em] text-[#F2A98A]">
                Saved Forever on Your Shelf
              </span>
              <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#FAF7F2] mt-0.5">
                Personal Notes for You ✉️
              </h3>
              <p className="text-xs sm:text-sm text-[#FAF7F2]/75 font-sans mt-1">
                Every year-end thank-you note written for you lives right here — safe even if chats vanish.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {safeLetters.map((letter) => {
              const isUnread = !letter.openedAt;
              return (
                <button
                  key={letter.id}
                  type="button"
                  onClick={() => onOpenFounderLetter?.(letter)}
                  className={`text-left p-4 sm:p-5 rounded-2xl border transition-all flex items-center gap-4 cursor-pointer group ${
                    isUnread
                      ? 'bg-[#C96A42]/20 border-[#F2A98A] shadow-[0_0_24px_rgba(242,169,138,0.25)] hover:bg-[#C96A42]/30'
                      : 'bg-white/8 border-white/15 hover:border-[#F2A98A]/50 hover:bg-white/12'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#6d1f36] to-[#3c0f1d] border-2 border-[#C96A42] text-[#FAF7F2] flex items-center justify-center shrink-0 font-display font-bold text-sm shadow">
                    {letter.year}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-sans font-bold text-[#F2A98A]">
                        {letter.year} Year-End Note
                      </span>
                      {isUnread && (
                        <span className="text-[10px] font-sans font-bold uppercase bg-[#F2A98A] text-[#20070e] px-2 py-0.5 rounded-full">
                          Sealed ✨
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-display font-bold text-[#FAF7F2] truncate mt-0.5">
                      {letter.salutation || 'Dear Friend,'}
                    </p>
                    <span className="text-[11px] font-sans text-[#FAF7F2]/65 inline-flex items-center gap-1 mt-1 group-hover:text-[#F2A98A] transition-colors">
                      <Mail size={12} />
                      <span>{isUnread ? 'Tap to pop the seal →' : 'Read note again →'}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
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
