"use client";

import { HeartHandshake, Award, CheckCircle2 } from 'lucide-react';

export default function PatronHeroSection({ currentUser, chapterFund, stats, loading }) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#20070e] via-[#2c0b16] to-[#17040a] text-[#FBF7EE] p-6 sm:p-11 shadow-2xl border border-[#c96a42]/25">
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#c96a42]/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#F2A98A]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F2A98A]/10 border border-[#F2A98A]/25 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#F2A98A]">
            <HeartHandshake size={13} />
            Patronage &amp; Chapter Culture Fund
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight leading-tight text-[#FBF7EE]">
            Keep the Lantern Lit Across Every Chapter
          </h1>
          <p className="font-serif italic text-sm sm:text-lg text-[#FBF7EE]/80 leading-relaxed">
            Back your local chapter&apos;s monthly physical hangouts (from ₦500 or 50 Leaves) or
            support the central Paper Thoughts Literary Fund for emerging African writers.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {currentUser?.isPatron && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-200 text-xs font-bold">
                <Award size={14} />
                Honored Literary Patron
              </div>
            )}
            {chapterFund?.userChapterStatus?.contributedThisMonth && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-400/15 border border-emerald-300/35 text-emerald-200 text-xs font-bold">
                <CheckCircle2 size={14} />
                {chapterFund.currentMonthLabel} Chapter Patron
              </div>
            )}
          </div>
        </div>

        {/* Live Aggregate Impact Cards */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mt-7">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-xs">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]/80 mb-1">
              Total Naira Raised
            </div>
            <div className="text-2xl sm:text-3xl font-display font-extrabold text-[#FBF7EE]">
              {loading ? '—' : `₦${stats.totalNaira.toLocaleString()}`}
            </div>
            <p className="text-[11px] text-[#FBF7EE]/60 mt-1">Direct Naira &amp; chapter backing</p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-xs">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]/80 mb-1">
              Paper Leaves Contributed
            </div>
            <div className="text-2xl sm:text-3xl font-display font-extrabold text-[#FBF7EE]">
              {loading ? '—' : `${stats.totalLeaves.toLocaleString()} 🍂`}
            </div>
            <p className="text-[11px] text-[#FBF7EE]/60 mt-1">Redeemed for chapters &amp; writers</p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-xs">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]/80 mb-1">
              Patrons on the Wall
            </div>
            <div className="text-2xl sm:text-3xl font-display font-extrabold text-[#FBF7EE]">
              {loading ? '—' : stats.patronCount.toLocaleString()}
            </div>
            <p className="text-[11px] text-[#FBF7EE]/60 mt-1">
              Members &amp; friends backing the craft
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
