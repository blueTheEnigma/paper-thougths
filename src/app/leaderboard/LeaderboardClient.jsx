"use client";

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trophy,
  Award,
  Shield,
  Sparkles,
  BookOpen,
  ChevronRight,
  Calendar,
  Crown,
  Share2,
  Check,
} from 'lucide-react';
import PanguinAvatar from '@/components/PanguinAvatar';
import PodiumSection, { EditorialCard } from '@/components/leaderboard/PodiumSection';
import AnnualCrucibleTab from '@/components/leaderboard/AnnualCrucibleTab';
import HallOfLoreTab from '@/components/leaderboard/HallOfLoreTab';

export default function LeaderboardClient({ initialData, currentUserId }) {
  const [data] = useState(initialData || {});
  const [activeTab, setActiveTab] = useState('monthly');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const monthly = data.monthly || {};
  const annual = data.annual || {};
  const allTime = data.allTime || {};
  const userStanding = data.userStanding || null;

  const reviewerPodium = monthly.reviewerPodium || [];
  const editorialHonors = monthly.editorialHonors || null;
  const annualRoster = annual.roster || [];
  const hallOfLore = allTime.hallOfLore || [];

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const q = searchQuery.toLowerCase();
  const filteredAnnual = annualRoster.filter(
    (m) => m.name?.toLowerCase().includes(q) || m.archetype?.toLowerCase().includes(q)
  );
  const filteredHall = hallOfLore.filter(
    (m) => m.name?.toLowerCase().includes(q) || m.archetype?.toLowerCase().includes(q)
  );

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#120308] pb-24 pt-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] bg-[#20070e]/8 rounded-full blur-[140px]" />
        <div className="absolute top-20 right-1/4 w-[450px] h-[450px] bg-[#c96a42]/10 rounded-full blur-[120px]" />
        <div className="absolute top-60 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#F2A98A]/12 rounded-full blur-[150px]" />
      </div>

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Hero Header */}
        <div className="text-center space-y-4 pt-4 sm:pt-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#20070e]/5 border border-[#20070e]/15 text-[#20070e] text-xs font-mono uppercase tracking-widest font-bold">
            <Trophy size={13} className="text-[#c96a42]" />
            <span>The Scribes&apos; Monument • 3-Tier Arena</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-display font-extrabold text-[#20070e] tracking-tight leading-tight">
            The Arena of Laurels
          </h1>
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-[#120308]/70 font-serif italic">
            Where ink turns to laurel, literary fellowship is rewarded, and endurance is inscribed into the permanent
            lore of Paper Thoughts.
          </p>

          <div className="pt-2 flex flex-wrap justify-center items-center gap-3 sm:gap-6 text-xs font-mono">
            <div className="flex items-center gap-2 bg-white/70 backdrop-blur-md px-4 py-2 rounded-xl border border-[#20070e]/10 shadow-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-[#c96a42] animate-pulse" />
              <span className="text-[#20070e] font-bold">Council of Ten</span>
              <span className="text-[#120308]/50">10 Monthly Laureates</span>
            </div>
            <div className="flex items-center gap-2 bg-white/70 backdrop-blur-md px-4 py-2 rounded-xl border border-[#20070e]/10 shadow-xs">
              <Shield size={13} className="text-amber-600" />
              <span className="text-[#20070e] font-bold">Top 10</span>
              <span className="text-[#120308]/50">Veteran Silver Bullet Zone</span>
            </div>
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 bg-[#20070e]/5 hover:bg-[#20070e]/10 px-3 py-2 rounded-xl border border-[#20070e]/10 text-[#20070e] font-bold transition-all cursor-pointer"
            >
              {copiedLink ? <Check size={13} className="text-emerald-600" /> : <Share2 size={13} />}
              <span>{copiedLink ? 'Link Copied!' : 'Share Arena'}</span>
            </button>
          </div>
        </div>

        {/* User Standing Banner */}
        {userStanding && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-[#20070e] via-[#3a0d1a] to-[#20070e] text-[#FAF7F0] p-4 sm:p-5 rounded-2xl shadow-xl border border-[#c96a42]/30 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-full bg-radial from-[#F2A98A]/20 to-transparent pointer-events-none" />
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3.5">
                <div className="p-0.5 rounded-full border border-[#F2A98A]/40 bg-white/10">
                  <PanguinAvatar
                    lifetimeLeaves={userStanding.lifetimeLeaves || 0}
                    avatarUrl={userStanding.avatarUrl}
                    variant="icon"
                    archetype={userStanding.archetype}
                    foundingBadge={userStanding.foundingBadge}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base sm:text-lg text-white">
                      {userStanding.name}
                    </span>
                    {userStanding.isInsideSilverBulletZone && (
                      <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                        🛡️ Top 10 Shielded
                      </span>
                    )}
                    {userStanding.isWinningMonthlyLaurel && (
                      <span className="bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                        👑 Monthly Laureate Track
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/70 font-sans mt-0.5">
                    {userStanding.proseRank ? `Prose: #${userStanding.proseRank} • ` : ''}
                    {userStanding.poetryRank ? `Poetry: #${userStanding.poetryRank} • ` : ''}
                    {userStanding.reviewRank ? `Reviews: #${userStanding.reviewRank} • ` : ''}
                    Annual Crucible: #{userStanding.annualRank || 'Unranked'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  onClick={() => setActiveTab('monthly')}
                  className="bg-[#c96a42] hover:bg-[#d8764e] text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <span>View Your Standing</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* 3-Tier Tab Switcher */}
        <div className="flex justify-center">
          <div className="bg-white/80 backdrop-blur-md p-1.5 rounded-2xl border border-[#20070e]/15 shadow-sm inline-flex gap-1 sm:gap-2 max-w-full overflow-x-auto">
            <button
              onClick={() => setActiveTab('monthly')}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl font-sans font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'monthly'
                  ? 'bg-[#20070e] text-[#FAF7F0] shadow-md'
                  : 'text-[#120308]/60 hover:text-[#20070e] hover:bg-black/5'
              }`}
            >
              <Calendar size={15} className={activeTab === 'monthly' ? 'text-[#F2A98A]' : ''} />
              <span>Monthly Laurels (Council of Ten)</span>
            </button>

            <button
              onClick={() => setActiveTab('annual')}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl font-sans font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'annual'
                  ? 'bg-[#20070e] text-[#FAF7F0] shadow-md'
                  : 'text-[#120308]/60 hover:text-[#20070e] hover:bg-black/5'
              }`}
            >
              <Shield size={15} className={activeTab === 'annual' ? 'text-amber-400' : ''} />
              <span>Annual Crucible (Jan 1 Reset)</span>
            </button>

            <button
              onClick={() => setActiveTab('allTime')}
              className={`flex items-center gap-2 px-4 sm:px-6 py-2.5 rounded-xl font-sans font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'allTime'
                  ? 'bg-[#20070e] text-[#FAF7F0] shadow-md'
                  : 'text-[#120308]/60 hover:text-[#20070e] hover:bg-black/5'
              }`}
            >
              <Crown size={15} className={activeTab === 'allTime' ? 'text-[#c96a42]' : ''} />
              <span>Hall of Lore (Eternal Scribes)</span>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'monthly' && (
            <motion.div
              key="monthly"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-10"
            >
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 border border-[#20070e]/10 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-lg text-[#20070e]">
                      {monthly.cycleName || 'Active Cycle'} • The Council of Ten
                    </span>
                    <span className="bg-emerald-500/10 text-emerald-800 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border border-emerald-500/20">
                      Active
                    </span>
                  </div>
                  <p className="text-xs text-[#120308]/70 leading-relaxed font-sans max-w-2xl">
                    Ten distinct monthly laureates are celebrated at month&apos;s end: our{' '}
                    <strong>3 Captains of the Paper Ship</strong> (live Page Pirate race),{' '}
                    <strong>6 Living Anthology Inductees</strong> (3 Fiction &amp; 3 Poetry), and our{' '}
                    <strong>Sanctuary Bookie</strong>, rewarded with Treasure Chest Leaves, Milestone Tokens, and Lore
                    badges.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-[#FAF7F0] px-4 py-2.5 rounded-xl border border-[#20070e]/10 flex-shrink-0 text-xs font-mono">
                  <Sparkles size={14} className="text-[#c96a42]" />
                  <span className="text-[#120308]/70">Pirate Bounties:</span>
                  <span className="font-bold text-[#20070e]">Up to 150 🍃 • 2.0 🪙</span>
                </div>
              </div>

              <PodiumSection
                title="Captains of the Paper Ship (The Page Pirate)"
                subtitle="Top 3 Page Pirates ranked live by author-confirmed helpful treasures and thoughtful notes."
                icon={Award}
                iconColor="text-amber-600"
                badgeIcon="🏴‍☠️"
                items={reviewerPodium}
                metricLabel="Treasures"
                isReviewer={true}
                currentUserId={currentUserId}
              />

              <div className="bg-gradient-to-br from-[#20070e] via-[#330a17] to-[#120308] text-[#FAF7F0] p-6 sm:p-8 rounded-3xl border border-[#c96a42]/30 shadow-xl relative overflow-hidden space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#c96a42]/20 border border-[#c96a42]/40 text-[#F2A98A] text-xs font-mono uppercase tracking-widest font-bold">
                      <BookOpen size={12} />
                      <span>The Living Anthology • 6 Monthly Inductees</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
                      Authors &amp; Poets of the Month
                    </h3>
                    <p className="text-xs sm:text-sm text-white/75 font-serif italic max-w-2xl leading-relaxed">
                      Our authors and poets are not ranked by a word-count sprint. Instead, every month on the final
                      Thursday, the Chief Editorial Board and peer reviewer consensus consecrate the Top 3 Short Stories
                      and Top 3 Poems into the permanent Living Anthology.
                    </p>
                  </div>
                  <Link
                    href="/anthology"
                    className="self-start md:self-center px-5 py-2.5 bg-[#c96a42] hover:bg-[#b05832] text-cream text-xs font-sans font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-2 shrink-0 cursor-pointer"
                  >
                    <span>Read Anthology Manuscripts →</span>
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#F2A98A] font-bold block">
                      🥇 1st Place Laureates (Prose &amp; Poetry)
                    </span>
                    <p className="text-sm font-display font-bold text-white">+100 Leaves • +1.5 Tokens</p>
                    <p className="text-[11px] text-white/60 font-serif leading-relaxed">
                      Living Anthology induction, official social media laureate card, and permanent year-end compendium
                      print inclusion.
                    </p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-white/60 font-bold block">
                      🥈 2nd Place Laureates
                    </span>
                    <p className="text-sm font-display font-bold text-white">+60 Leaves • +1.0 Tokens</p>
                    <p className="text-[11px] text-white/60 font-serif leading-relaxed">
                      Living Anthology induction, editorial citation, and official social media feature card.
                    </p>
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-white/60 font-bold block">
                      🥉 3rd Place Laureates
                    </span>
                    <p className="text-sm font-display font-bold text-white">+40 Leaves • +0.5 Tokens</p>
                    <p className="text-[11px] text-white/60 font-serif leading-relaxed">
                      Living Anthology induction and official editorial commendation.
                    </p>
                  </div>
                </div>
              </div>

              {monthly.topTippedAuthors?.length > 0 && (
                <div className="bg-white/85 backdrop-blur-md p-6 sm:p-7 rounded-3xl border border-[#c96a42]/20 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#20070e]/10 pb-3.5">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#c96a42] font-bold block">
                        🍂 Community Appreciation • Patronage &amp; Craft
                      </span>
                      <h3 className="font-display font-bold text-xl text-[#20070e]">
                        Most Tipped Laureates This Month
                      </h3>
                    </div>
                    <Link
                      href="/village/gallery?sort=most_tipped"
                      className="text-xs font-bold text-[#c96a42] hover:text-[#20070e] transition-colors flex items-center gap-1"
                    >
                      <span>Tip in The Living Salon</span>
                      <ChevronRight size={13} />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {monthly.topTippedAuthors.map((scribe) => (
                      <div
                        key={scribe.id}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FAF7F0] border border-[#20070e]/10"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono font-bold text-sm text-[#c96a42] shrink-0">
                            {scribe.rank === 1
                              ? '🥇'
                              : scribe.rank === 2
                                ? '🥈'
                                : scribe.rank === 3
                                  ? '🥉'
                                  : `#${scribe.rank}`}
                          </span>
                          <PanguinAvatar
                            lifetimeLeaves={0}
                            avatarUrl={scribe.avatarUrl}
                            variant="icon"
                            archetype={scribe.archetype}
                            foundingBadge={scribe.foundingBadge}
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-[#20070e] truncate">{scribe.name}</div>
                            <div className="text-[10px] text-[#120308]/55 truncate">
                              {scribe.tipCount} {scribe.tipCount === 1 ? 'tip' : 'tips'} received
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 font-mono font-bold text-sm text-[#c96a42]">
                          {scribe.totalTips} 🍂
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {editorialHonors && (
                <div className="space-y-4 pt-6 border-t border-[#20070e]/15">
                  <div className="flex items-center gap-2">
                    <Crown size={18} className="text-[#c96a42]" />
                    <h3 className="font-display font-bold text-xl text-[#20070e]">
                      Official Editorial Laureates • {editorialHonors.monthYear}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(editorialHonors.bookie || editorialHonors.generalBookie) && (
                      <EditorialCard
                        title="Sanctuary Bookie of the Month"
                        name={(editorialHonors.bookie || editorialHonors.generalBookie).name}
                        blurb={(editorialHonors.bookie || editorialHonors.generalBookie).text}
                        badge="Council of Ten • BOTM"
                      />
                    )}
                    {editorialHonors.reviewOfTheMonth && (
                      <EditorialCard
                        title="Review of the Month"
                        name={editorialHonors.reviewOfTheMonth.name}
                        blurb={editorialHonors.reviewOfTheMonth.text}
                        badge="Golden Note"
                      />
                    )}
                    {editorialHonors.authorOfTheMonth && (
                      <EditorialCard
                        title="Author of the Month"
                        name={editorialHonors.authorOfTheMonth.name}
                        blurb={editorialHonors.authorOfTheMonth.text}
                        badge="Master Storyteller"
                      />
                    )}
                    {editorialHonors.poetOfTheMonth && (
                      <EditorialCard
                        title="Poet of the Month"
                        name={editorialHonors.poetOfTheMonth.name}
                        blurb={editorialHonors.poetOfTheMonth.text}
                        badge="Master of Verses"
                      />
                    )}
                    {editorialHonors.mostImprovedAuthor && (
                      <EditorialCard
                        title="Most Consistent Author"
                        name={editorialHonors.mostImprovedAuthor.name}
                        blurb={editorialHonors.mostImprovedAuthor.text}
                        badge="Steadfast Scribe"
                      />
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'annual' && (
            <AnnualCrucibleTab
              annualYear={annual.year}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filteredAnnual={filteredAnnual}
              currentUserId={currentUserId}
            />
          )}

          {activeTab === 'allTime' && (
            <HallOfLoreTab filteredHall={filteredHall} currentUserId={currentUserId} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
