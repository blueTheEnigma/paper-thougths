"use client";
import { motion } from 'framer-motion';
import {
  Award, Ticket, Users, Copy, CheckCircle2, ExternalLink,
  ArrowRight, Flame, Sparkles, MessageSquare, Gift, Coins,
  Bookmark, ShieldAlert, Trophy
} from 'lucide-react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import PaperBuddyWidget from '@/components/buddies/PaperBuddyWidget';

export default function OverviewTab({
  profile,
  isKeeper,
  discountPercent,
  copiedCode,
  onCopyDiscountCode,
  milestoneTokens,
  tokenGoal,
  tokenPercent,
  radius,
  circumference,
  strokeDashoffset,
  spendableLeaves,
  lifetimeLeaves,
  onOpenBuyLeaves,
  eventsProgress,
  eventsNeeded,
  referralsProgress,
  referralsNeeded,
  tbrList = [],
  onUpdateTbrStatus,
  copied,
  onCopyRefLink,
  zodiacResult,
  onOpenSettings,
  onOpenCharter,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      {/* Claim Unique @Alias Banner */}
      {!profile.alias && profile.membershipStatus !== 'evicted' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-burgundy via-[#2d0a15] to-[#120308] border border-[#c96a42]/30 shadow-lg relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 relative z-10">
            <div className="w-10 h-10 rounded-2xl bg-[#c96a42]/20 border border-[#c96a42]/40 flex items-center justify-center shrink-0 text-[#F2A98A]">
              <Sparkles size={20} />
            </div>
            <div>
              <h4 className="font-display font-bold text-base sm:text-lg text-cream">
                Consecrate Your Reader Alias
              </h4>
              <p className="text-xs font-serif text-cream/70 max-w-xl leading-relaxed">
                Claim your unique public <span className="font-mono text-[#F2A98A]">@alias</span> to represent your voice across salons, reviews, and debates before someone else claims it.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenSettings}
            className="shrink-0 px-5 py-2.5 rounded-xl bg-[#c96a42] hover:bg-[#F2A98A] text-[#20070e] font-bold text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer whitespace-nowrap"
          >
            Claim Alias Now →
          </button>
        </motion.div>
      )}

      {/* Sealed Sanctuary Exile Gate Banner */}
      {profile.membershipStatus === 'evicted' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 sm:p-8 rounded-[32px] bg-gradient-to-br from-[#1b0610] via-[#120308] to-[#080204] border-2 border-[#c96a42]/40 shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#c96a42]/10 blur-[90px] pointer-events-none" />
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-wider">
                <ShieldAlert size={12} />
                <span>Sanctuary Standing: Dormant / Exiled</span>
              </div>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-cream">
                The Gates of Exile: Sanctuary Sealed
              </h3>
              <p className="text-xs sm:text-sm font-serif text-cream/75 leading-relaxed">
                Your active seat at the clubhouse has been paused due to 3 recorded inactivity strikes or consecutive missed reading cycles. Your past manuscripts and lifetime leaves are completely safe, but you must complete the Three Gates of Return to reclaim full sanctuary privileges.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono text-cream/60">
                <span>Strikes: <strong className="text-red-400">{profile.probationStrikes || 3}/3</strong></span>
                <span>•</span>
                <span>Missed Books: <strong className="text-red-400">{profile.consecutiveBotmMisses || 2}</strong></span>
                {profile.evictedAt && (
                  <>
                    <span>•</span>
                    <span>Exiled on: <strong className="text-cream/80">{new Date(profile.evictedAt).toLocaleDateString()}</strong></span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto">
              <Link
                href="/returners-crossing"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#c96a42] to-burgundy text-cream font-bold text-xs uppercase tracking-widest shadow-xl border border-[#F2A98A]/30 hover:scale-105 transition-all text-center cursor-pointer"
              >
                <span>Walk The Returner&apos;s Crossing</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                href="/dashboard/review"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-cream/80 text-xs font-bold uppercase tracking-wider border border-white/10 transition-all text-center cursor-pointer"
              >
                <span>Fulfill Peer Penance</span>
              </Link>
            </div>
          </div>
        </motion.div>
      )}

      {/* THE ARENA OF LAURELS */}
      <motion.div
        whileHover={{ scale: 1.004 }}
        className="mb-8 p-6 sm:p-8 rounded-[32px] bg-gradient-to-r from-[#20070e] via-[#3d111d] to-[#120308] text-[#FAF7F0] border border-[#c96a42]/40 shadow-xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-[500px] h-full bg-radial from-[#F2A98A]/15 via-transparent to-transparent pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-60 h-60 bg-[#c96a42]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#c96a42] text-white text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1.5">
                <Trophy size={12} className="text-amber-200" /> Council of Ten · Active Laurels
              </span>
              <span className="bg-white/10 text-[#F2A98A] text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider border border-white/10">
                Leaves &amp; Tokens · Living Anthology · Annual Crucible
              </span>
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-white font-normal leading-tight">
              The Arena of Laurels &amp; Scribes&apos; Monument
            </h2>

            <p className="text-xs sm:text-sm text-white/80 font-serif leading-relaxed">
              Celebrate the Monthly Council of Ten: race for Captain of the Paper Ship bounties, earn Living Anthology consecration, unlock your Silver Bullet shield threshold, and immortalize your pen name.
            </p>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2">
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
                <p className="text-[10px] font-mono uppercase text-[#F2A98A] font-bold">Page Pirates</p>
                <p className="text-xs font-bold text-white mt-0.5">Top 3 (300 🍃 • 4.0 🪙)</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
                <p className="text-[10px] font-mono uppercase text-[#F2A98A] font-bold">Living Anthology</p>
                <p className="text-xs font-bold text-white mt-0.5">6 Monthly Inductees</p>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
                <p className="text-[10px] font-mono uppercase text-[#F2A98A] font-bold">Sanctuary Bookie</p>
                <p className="text-xs font-bold text-white mt-0.5">1 Laureate (+50 🍃 • 1.0 🪙)</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col gap-3 w-full lg:w-auto shrink-0">
            <Link
              href="/leaderboard"
              className="inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-[#c96a42] to-[#d8764e] hover:from-[#d8764e] hover:to-[#e0855e] text-white font-bold text-xs uppercase tracking-widest px-8 py-4 rounded-2xl shadow-xl hover:scale-105 transition-all text-center cursor-pointer border border-[#F2A98A]/30"
            >
              <Trophy size={16} className="text-amber-200" />
              <span>Enter The Arena 🏆</span>
            </Link>
            <Link
              href="/anthology"
              className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-white/90 text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl border border-white/15 transition-all text-center cursor-pointer"
            >
              <span>Living Anthology 🌿</span>
            </Link>
          </div>
        </div>
      </motion.div>

      {/* PAPER BUDDIES */}
      <PaperBuddyWidget variant="dashboard" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 items-start">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          {/* 4 KPI Bento Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-6">
            {/* 1. Membership */}
            <div className="parchment-card p-3.5 sm:p-7 relative overflow-hidden flex flex-col justify-between min-h-[145px] sm:min-h-[220px]">
              <div className="absolute top-0 right-0 p-2 sm:p-4 opacity-5 pointer-events-none">
                <Award size={90} className="sm:w-[120px] sm:h-[120px]" />
              </div>
              <div className="relative z-10 space-y-2 sm:space-y-4">
                <div>
                  <h3 className="text-[9px] sm:text-[10px] font-sans font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-ink/40">Membership</h3>
                  <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
                    <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-burgundy leading-none tracking-tight">{profile.tier}</h2>
                    {isKeeper && (
                      <span className="bg-sage/10 text-sage font-bold text-[7px] sm:text-[8px] px-1.5 py-0.5 rounded-full uppercase tracking-wider border border-sage/20">
                        Unlocked
                      </span>
                    )}
                  </div>
                </div>

                {isKeeper ? (
                  <div className="bg-primary/5 border border-primary/15 rounded-lg sm:rounded-xl p-2 sm:p-3.5 space-y-1.5 sm:space-y-2.5">
                    <h4 className="font-bold text-burgundy flex items-center gap-1 text-[10px] sm:text-xs font-sans">
                      <Ticket size={12} className="sm:w-3.5 sm:h-3.5" /> {discountPercent} Discount
                    </h4>
                    <div className="flex items-center gap-1.5 bg-white/70 p-1 sm:p-1.5 pl-2 sm:pl-3 rounded-md sm:rounded-lg border border-sage/15">
                      <span className="font-mono text-xs sm:text-sm font-bold text-ink tracking-wider flex-1 truncate">{profile.lkid}</span>
                      <button
                        onClick={onCopyDiscountCode}
                        className="bg-sage/10 hover:bg-sage/25 text-ink px-2 sm:px-3 py-1 sm:py-1.5 rounded text-[8px] sm:text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {copiedCode ? <CheckCircle2 size={10} className="text-sage" /> : <Copy size={10} />}
                        <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-ink/5 rounded-lg sm:rounded-xl p-2 sm:p-4 border border-sage/10">
                    <p className="text-[10px] sm:text-sm text-ink/85 leading-tight sm:leading-relaxed font-serif line-clamp-2 sm:line-clamp-none">
                      Upgrade to <strong>Keeper</strong> for {discountPercent} off &amp; Archive access.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Milestone Tokens */}
            <div className="parchment-card p-3.5 sm:p-7 flex items-center justify-between relative group min-h-[145px] sm:min-h-[220px]">
              <div className="space-y-1.5 sm:space-y-3">
                <span className="text-[9px] sm:text-[10px] font-sans font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-ink/40">Tokens</span>
                <div className="flex items-baseline gap-1 sm:gap-1.5">
                  <span className="text-2xl sm:text-5xl font-display text-burgundy font-extrabold font-serif leading-none">
                    {milestoneTokens.toFixed(1)}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-ink/40">/ {tokenGoal}</span>
                </div>
                <p className="text-[9px] sm:text-xs text-ink/60 leading-tight sm:leading-relaxed max-w-[160px] font-serif font-medium hidden sm:block">
                  Earned via reviews, submissions, and referrals. 10.0 unlocks Keeper.
                </p>
                <p className="text-[8px] text-ink/50 font-serif sm:hidden leading-none pt-0.5">10.0 unlocks Keeper</p>
              </div>

              <div className="relative w-12 h-12 sm:w-20 sm:h-20 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r={radius} stroke="#E8DFC9" strokeWidth="6" fill="transparent" />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="#5C1A2E"
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute text-[9px] sm:text-xs font-sans font-extrabold text-burgundy">
                  {tokenPercent.toFixed(0)}%
                </div>
              </div>
            </div>

            {/* 3. Spendable Leaves */}
            <div className="parchment-card p-3.5 sm:p-7 relative overflow-hidden flex flex-col justify-between group min-h-[145px] sm:min-h-[220px]">
              <div className="absolute top-0 right-0 p-2 sm:p-4 opacity-5 group-hover:rotate-12 transition-transform pointer-events-none">
                <Coins size={48} className="sm:w-16 sm:h-16 text-burgundy" />
              </div>
              <div className="relative z-10 space-y-2 sm:space-y-4">
                <div className="flex justify-between items-start gap-1">
                  <div>
                    <span className="text-[9px] sm:text-[10px] font-sans font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-ink/40">Leaves</span>
                    <div className="text-2xl sm:text-4xl font-display text-burgundy font-extrabold mt-0.5 leading-none">
                      {spendableLeaves} <span className="text-base sm:text-2xl">🍃</span>
                    </div>
                  </div>
                  <button
                    onClick={onOpenBuyLeaves}
                    className="bg-burgundy text-cream text-[8px] sm:text-[10px] font-sans font-bold px-2 sm:px-3 py-1 sm:py-1.5 rounded-md sm:rounded-lg hover:bg-ink transition-colors uppercase tracking-wider cursor-pointer shadow-xs active:scale-95"
                  >
                    Buy
                  </button>
                </div>

                <div className="border-t border-sage/10 pt-2 sm:pt-3.5">
                  <div className="flex justify-between items-center text-[8px] sm:text-[10px] font-sans font-bold uppercase tracking-wider text-ink/50 mb-1">
                    <span className="flex items-center gap-1 truncate">
                      <Gift size={10} className="text-accent shrink-0" /> Gift
                    </span>
                    <span className="shrink-0">{lifetimeLeaves % 500}/500</span>
                  </div>
                  <div className="w-full bg-[#E8DFC9] rounded-full h-1.5 sm:h-2 relative overflow-hidden border border-sage/5">
                    <div
                      className="bg-accent h-1.5 sm:h-2 rounded-full transition-all duration-1000 shadow-xs"
                      style={{ width: `${((lifetimeLeaves % 500) / 500) * 100}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[7px] sm:text-[9px] text-ink/45 mt-1 font-serif">
                    <span className="truncate">Total: {lifetimeLeaves} 🍃</span>
                    <span className="font-bold text-accent italic hidden sm:inline">🎁 Reward at 500</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Writing Streak */}
            <div className="parchment-card p-3.5 sm:p-7 flex flex-col justify-between min-h-[145px] sm:min-h-[220px] relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2 sm:p-4 opacity-5 group-hover:scale-110 transition-transform pointer-events-none">
                <Flame size={54} className="sm:w-20 sm:h-20 text-burgundy" />
              </div>
              <div className="relative z-10 space-y-1 sm:space-y-3">
                <span className="text-[9px] sm:text-[10px] font-sans font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-ink/40">Writing Streak</span>
                <div className="flex items-baseline gap-1.5 mt-0.5 sm:mt-1">
                  <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-burgundy leading-none tracking-tight">
                    {profile.streak} <span className="text-base sm:text-2xl">🔥</span>
                  </h2>
                </div>
                <p className="text-[9px] sm:text-xs text-ink/60 leading-tight sm:leading-relaxed font-serif font-medium line-clamp-2 sm:line-clamp-none">
                  {profile.streak > 0
                    ? `${profile.streak} consecutive week${profile.streak > 1 ? 's' : ''} active.`
                    : 'Submit weekly to ignite your flame.'}
                </p>
              </div>
              <div className="relative z-10 border-t border-sage/10 pt-1.5 sm:pt-3 flex justify-between items-center text-[8px] sm:text-[10px] font-sans font-bold uppercase tracking-wider text-ink/40">
                <span>Status: {profile.streak > 0 ? 'Active' : 'Dormant'}</span>
                <span className={profile.streak > 0 ? 'text-sage' : 'text-accent'}>
                  {profile.streak > 0 ? 'Keep it up!' : 'Forge awaits'}
                </span>
              </div>
            </div>
          </div>

          {/* Progress Trackers */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
            <div className="parchment-card p-3.5 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3 sm:mb-6">
                  <div>
                    <h3 className="font-bold text-ink flex items-center gap-1.5 text-xs sm:text-sm">
                      <Ticket size={14} className="text-sage sm:w-4 sm:h-4 shrink-0" />
                      <span className="truncate">Event Points</span>
                    </h3>
                    <p className="text-[8px] sm:text-[9px] text-ink/50 mt-0.5 uppercase tracking-wider font-bold">Physical: 2 • Virt: 1</p>
                  </div>
                  <span className="font-display font-extrabold text-xl sm:text-3xl text-burgundy font-serif leading-none">{profile.events}</span>
                </div>
                <div className="w-full bg-sage/10 rounded-full h-1.5 sm:h-2 mb-2 sm:mb-3 overflow-hidden border border-sage/5">
                  <div className="bg-sage h-1.5 sm:h-2 rounded-full transition-all duration-1000 shadow-xs" style={{ width: `${eventsProgress}%` }} />
                </div>
              </div>
              <div className="flex justify-between items-center text-[8px] sm:text-[9px] font-sans font-bold uppercase tracking-widest text-ink/40 pt-1">
                <span>{eventsProgress.toFixed(0)}%</span>
                <span>{profile.events}/{eventsNeeded}</span>
              </div>
            </div>

            <div className="parchment-card p-3.5 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3 sm:mb-6">
                  <div>
                    <h3 className="font-bold text-ink flex items-center gap-1.5 text-xs sm:text-sm">
                      <Users size={14} className="text-accent sm:w-4 sm:h-4 shrink-0" />
                      <span className="truncate">Referrals</span>
                    </h3>
                    <p className="text-[8px] sm:text-[9px] text-ink/50 mt-0.5 uppercase tracking-wider font-bold truncate">Invite collective</p>
                  </div>
                  <span className="font-display font-extrabold text-xl sm:text-3xl text-burgundy font-serif leading-none">{profile.referrals}</span>
                </div>
                <div className="w-full bg-primary/10 rounded-full h-1.5 sm:h-2 mb-2 sm:mb-3 overflow-hidden border border-primary/5">
                  <div className="bg-accent h-1.5 sm:h-2 rounded-full transition-all duration-1000 shadow-xs" style={{ width: `${referralsProgress}%` }} />
                </div>
              </div>
              <div className="flex justify-between items-center text-[8px] sm:text-[9px] font-sans font-bold uppercase tracking-widest text-ink/40 pt-1">
                <span>{referralsProgress.toFixed(0)}%</span>
                <span>{profile.referrals}/{referralsNeeded}</span>
              </div>
            </div>
          </div>

          {/* Personal TBR Shelf */}
          <div className="parchment-card p-5 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-sage/10 pb-3">
              <div className="flex items-center gap-2">
                <Bookmark size={17} className="text-accent" />
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-burgundy">
                  Books I Promised to Read
                </h3>
                <span className="bg-accent/10 text-accent text-[9px] font-bold px-2 py-0.5 rounded-full border border-accent/20">
                  {tbrList.length} Pledged
                </span>
              </div>
              <Link
                href="/convince-me"
                className="text-[11px] font-bold text-accent hover:text-burgundy flex items-center gap-0.5 transition-colors uppercase tracking-wider"
              >
                <span>Pitch Arena</span>
                <ArrowRight size={12} />
              </Link>
            </div>

            {tbrList.length === 0 ? (
              <div className="py-8 text-center bg-cream/35 rounded-2xl border border-dashed border-sage/30 space-y-2 p-4">
                <p className="text-xs text-ink/60 font-serif italic">You haven&apos;t pledged to read any books yet.</p>
                <Link
                  href="/convince-me"
                  className="inline-flex items-center gap-1 text-xs font-bold text-burgundy hover:underline uppercase tracking-wider"
                >
                  <span>Explore Member Pitches in the Salon</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {tbrList.map((item) => (
                  <div
                    key={item.pledgeId}
                    className="bg-white border border-sage/15 p-3.5 sm:p-4 rounded-2xl shadow-sm space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-start gap-1">
                        <h4 className="font-display font-bold text-sm text-burgundy line-clamp-1">{item.bookTitle}</h4>
                      </div>
                      <p className="text-[10px] text-ink/60 font-serif italic">
                        by <span className="font-bold not-italic">{item.bookAuthor}</span> · <span className="text-ink/40">pitched by {item.pitcherName}</span>
                      </p>
                      <p className="text-[11px] text-ink/75 font-serif italic line-clamp-2 leading-relaxed mt-1">
                        &ldquo;{item.hookLine}&rdquo;
                      </p>
                    </div>

                    <div className="border-t border-sage/10 pt-2 flex items-center justify-between gap-1">
                      <span className="text-[9px] font-mono text-ink/40 uppercase">Status:</span>
                      <div className="flex items-center gap-1">
                        {[
                          { id: 'pledged', label: '🍃 Pledged', activeClass: 'bg-accent/20 text-accent border border-accent/30 font-extrabold' },
                          { id: 'reading', label: '📖 Reading', activeClass: 'bg-burgundy text-cream font-extrabold' },
                          { id: 'completed', label: '⭐ Read', activeClass: 'bg-emerald-600 text-cream font-extrabold' },
                        ].map((s) => (
                          <button
                            key={s.id}
                            onClick={() => onUpdateTbrStatus(item.pledgeId, s.id)}
                            className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${
                              item.readingStatus === s.id ? s.activeClass : 'text-ink/40 hover:text-ink'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Archive Economy Guide */}
          <div className="parchment-card p-5 sm:p-8 flex flex-col justify-between min-h-[220px]">
            <div className="relative z-10 space-y-4">
              <h3 className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-ink/40">Archive Economy Guide</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-burgundy uppercase tracking-wider flex items-center gap-1.5 font-sans">
                    <Award size={14} /> Milestone Tokens
                  </h4>
                  <p className="text-xs text-ink/85 leading-relaxed font-serif font-medium">
                    Power your upgrade to the <strong>Keeper</strong> tier. Earn tokens by completing activities:
                  </p>
                  <ul className="text-xs text-ink/80 font-serif list-disc pl-4 space-y-1.5">
                    <li><strong>The Page Pirate</strong>: Leave treasure notes on story islands (<strong>+1.0 Token</strong>, or <strong>+1.5 Tokens</strong> for early-birds).</li>
                    <li><strong>Weekly Submission</strong>: Write weekly prompt responses (<strong>+1.0 Token</strong>).</li>
                    <li><strong>Invite Readers</strong>: Refer friends (<strong>+1.2 Tokens</strong> per referral, up to your first 5).</li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-sage uppercase tracking-wider flex items-center gap-1.5 font-sans">
                    <Coins size={14} className="text-sage" /> Paper Leaves (Save to Buy)
                  </h4>
                  <p className="text-xs text-ink/85 leading-relaxed font-serif font-semibold text-accent font-sans">
                    1 Leaf = ₦10 at checkout. Spend leaves to buy physical books!
                  </p>
                  <p className="text-xs text-ink/85 leading-relaxed font-serif font-medium">
                    Your spendable currency to discount or fully buy physical books. Accumulate leaves by:
                  </p>
                  <ul className="text-xs text-ink/80 font-serif list-disc pl-4 space-y-1.5">
                    <li><strong>The Page Pirate</strong>: Earn <strong>+10 Leaves</strong> (or <strong>+15 Leaves</strong> for early-birds) into your Treasure Chest, capped at 3 rewarded quests per week.</li>
                    <li><strong>Weekly Submission</strong>: Earn <strong>+5 Leaves</strong> for your first prompt submission of the week.</li>
                    <li><strong>Buy Bundles</strong>: Buy leaf bundles (50, 100, 200, or 500 leaves) instantly via Paystack.</li>
                  </ul>
                  <p className="text-[11px] text-ink/70 font-serif italic mt-2">
                    You can also donate leaves to your <strong>Chapter Book Pool</strong> to generate book vouchers for chapter events!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          <div className="bg-burgundy text-cream p-5 sm:p-8 rounded-[24px] shadow-xl relative overflow-hidden group border border-white/5">
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-2xl group-hover:scale-110 transition-transform" />
            <h3 className="font-display font-extrabold text-2xl mb-4 relative z-10">Invite the Collective</h3>
            <p className="text-xs sm:text-sm text-cream/70 mb-8 leading-relaxed relative z-10 font-serif">
              Share your personal link. Earn 1.2 Milestone Tokens for each of your first 5 referrals. (Referrals do not earn leaves).
            </p>
            <button
              onClick={onCopyRefLink}
              className="w-full bg-cream text-burgundy py-3.5 rounded-xl font-bold hover:bg-white transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2 relative z-10 cursor-pointer text-xs"
            >
              {copied ? <CheckCircle2 size={16} className="text-sage" /> : <Copy size={16} />}
              {copied ? 'Link Copied!' : 'Copy Referral Link'}
            </button>
          </div>

          {zodiacResult ? (
            <div
              className="parchment-card p-5 sm:p-8 relative overflow-hidden group flex flex-col justify-between"
              style={{ background: 'radial-gradient(circle at 100% 0%, rgba(92,26,46,0.08) 0%, transparent 60%)' }}
            >
              <div className="absolute top-3 right-3 text-2xl animate-float">✨</div>
              <div className="relative z-10 space-y-4">
                <span className="text-[9px] font-sans font-bold uppercase tracking-[0.25em] text-burgundy bg-burgundy/10 px-2.5 py-1 rounded inline-block">
                  Literary Zodiac
                </span>
                <h3 className="font-display font-extrabold text-2xl text-burgundy mt-1 leading-tight">
                  The {zodiacResult.sunSign.name}
                </h3>
                <div className="space-y-1 font-serif text-xs text-ink/80">
                  <p>☀️ <strong>Sun:</strong> {zodiacResult.sunSign.name} ({zodiacResult.sunSign.title})</p>
                  <p>🌙 <strong>Moon:</strong> {zodiacResult.moonSign.name}</p>
                  <p>⬆️ <strong>Rising:</strong> {zodiacResult.risingSign.name}</p>
                </div>
                <Link
                  href="/zodiac"
                  className="w-full inline-flex items-center justify-center gap-2 bg-burgundy hover:bg-ink text-cream py-3.5 rounded-xl font-bold transition-all shadow-md active:scale-[0.98] text-xs uppercase tracking-wider font-sans cursor-pointer mt-2"
                >
                  <Sparkles size={14} /> View Natal Chart
                </Link>
              </div>
            </div>
          ) : (
            <div
              className="parchment-card p-5 sm:p-8 relative overflow-hidden group flex flex-col justify-between"
              style={{ background: 'radial-gradient(circle at 100% 0%, rgba(92,26,46,0.08) 0%, transparent 60%)' }}
            >
              <div className="absolute top-3 right-3 text-2xl animate-float">🔮</div>
              <div className="relative z-10 space-y-4">
                <span className="text-[9px] font-sans font-bold uppercase tracking-[0.25em] text-burgundy bg-burgundy/10 px-2.5 py-1 rounded inline-block">
                  Literary Zodiac
                </span>
                <h3 className="font-display font-extrabold text-2xl text-burgundy mt-1 leading-tight">
                  Who are you in the literary universe?
                </h3>
                <p className="text-xs text-ink/70 leading-relaxed font-serif">
                  Take the 12-question psychological quiz to reveal your official Sun, Moon, and Rising signs.
                </p>
                <Link
                  href="/zodiac"
                  className="w-full inline-flex items-center justify-center gap-2 bg-burgundy hover:bg-ink text-cream py-3.5 rounded-xl font-bold transition-all shadow-md active:scale-[0.98] text-xs uppercase tracking-wider font-sans cursor-pointer mt-2"
                >
                  <Sparkles size={14} /> Begin Cosmic Journey
                </Link>
              </div>
            </div>
          )}

          <div className="parchment-card p-5 sm:p-8 relative overflow-hidden group flex flex-col justify-between">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform pointer-events-none">
              <MessageSquare size={100} className="text-[#25D366]" />
            </div>
            <div className="relative z-10 space-y-4">
              <span className="text-[9px] font-sans font-bold uppercase tracking-[0.25em] text-[#25D366] bg-[#25D366]/10 px-2.5 py-1 rounded inline-block">
                WhatsApp Community
              </span>
              <h3 className="font-display font-extrabold text-2xl text-burgundy mt-1 leading-tight">Join the Homeland</h3>
              <p className="text-xs text-ink/70 leading-relaxed font-serif">
                Connect with fellow book lovers in the main clubhouse group chat. Chat about literature, meet members, and stay updated.
              </p>
              <a
                href="https://chat.whatsapp.com/DGDfnoZCM2mH6xqC8cK6Ez"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white py-3.5 rounded-xl font-bold transition-all shadow-md active:scale-[0.98] text-xs uppercase tracking-wider font-sans cursor-pointer mt-2"
              >
                <MessageSquare size={14} /> Join WhatsApp Group
              </a>
            </div>
          </div>

          <div className="parchment-card p-5 sm:p-8">
            <h3 className="font-bold text-ink mb-6 uppercase tracking-[0.2em] text-[10px] border-b border-sage/10 pb-3">Quick Navigation</h3>
            <ul className="space-y-4">
              <li>
                <Link href="/patron?tab=chapter" className="group text-ink/75 hover:text-accent font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-colors">
                  <div className="p-2 bg-accent/10 rounded-lg group-hover:bg-accent/20 transition-colors">
                    <Coins size={16} className="text-accent" />
                  </div>
                  Chapter Culture Fund (₦500+)
                </Link>
              </li>
              <li>
                <Link href="/bookstore" className="group text-ink/75 hover:text-accent font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-colors">
                  <div className="p-2 bg-sage/5 rounded-lg group-hover:bg-accent/10 transition-colors">
                    <ExternalLink size={16} className="text-sage" />
                  </div>
                  Browse Bookstore
                </Link>
              </li>
              <li>
                <Link href="/events" className="group text-ink/75 hover:text-accent font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-colors">
                  <div className="p-2 bg-sage/5 rounded-lg group-hover:bg-accent/10 transition-colors">
                    <ExternalLink size={16} className="text-sage" />
                  </div>
                  Upcoming Events
                </Link>
              </li>
              <li>
                <button
                  onClick={onOpenCharter}
                  className="w-full text-left group text-ink/75 hover:text-accent font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-colors cursor-pointer bg-transparent border-0 p-0"
                >
                  <div className="p-2 bg-sage/5 rounded-lg group-hover:bg-accent/10 transition-colors">
                    <Logo className="text-sage" size={16} />
                  </div>
                  Rules &amp; Onboarding Guide
                </button>
              </li>
              <li>
                <Link href="/zodiac" className="group text-ink/75 hover:text-accent font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-colors">
                  <div className="p-2 bg-sage/5 rounded-lg group-hover:bg-accent/10 transition-colors">
                    <Award size={16} className="text-sage" />
                  </div>
                  {zodiacResult ? 'View Book Zodiac & Chart' : 'Book Zodiac Journey'}
                </Link>
              </li>
              <li>
                <a
                  href="https://chat.whatsapp.com/DGDfnoZCM2mH6xqC8cK6Ez"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group text-ink/75 hover:text-[#25D366] font-bold text-xs uppercase tracking-wider flex items-center gap-3 transition-colors"
                >
                  <div className="p-2 bg-[#25D366]/5 rounded-lg group-hover:bg-[#25D366]/10 transition-colors">
                    <MessageSquare size={16} className="text-[#25D366]" />
                  </div>
                  Join WhatsApp Community
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
