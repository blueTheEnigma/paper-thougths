"use client";

import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { Shield, Search, Sparkles } from 'lucide-react';
import PanguinAvatar from '@/components/PanguinAvatar';

export default function AnnualCrucibleTab({
  annualYear,
  searchQuery,
  setSearchQuery,
  filteredAnnual,
  currentUserId,
}) {
  return (
    <motion.div
      key="annual"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="bg-gradient-to-br from-[#20070e] via-[#2c0b15] to-[#120308] text-[#FAF7F0] p-6 sm:p-7 rounded-3xl border border-[#c96a42]/30 shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-xs font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            <Shield size={12} />
            <span>The Silver Bullet Veteran Covenant</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
            Annual Crucible ({annualYear || '2026'})
          </h2>
          <p className="text-sm text-white/80 font-serif leading-relaxed">
            Resets every January 1st. Scribes who maintain unwavering dedication and conclude the year in the{' '}
            <strong>Top 10</strong> are bestowed with a sacred <strong>Veteran Silver Bullet</strong>. This talisman
            automatically intercepts an eviction during unexpected life storms.
          </p>
          <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono text-white/70">
            <span>🟢 Good Standing = 0 Strikes</span>
            <span>🟡 Strike 1/3 (Probation)</span>
            <span>🟠 Strike 2/3 (Warning)</span>
            <span>🎓 Sabbatical = Clock Frozen</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#120308]/40" />
          <input
            type="text"
            placeholder="Search scribe or archetype..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/80 border border-[#20070e]/15 rounded-xl pl-9 pr-4 py-2 text-xs font-sans placeholder-[#120308]/40 focus:outline-none focus:border-[#c96a42] transition-colors"
          />
        </div>
        <div className="text-xs font-mono text-[#120308]/60">Showing {filteredAnnual.length} Scribes</div>
      </div>

      <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-[#20070e]/15 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-[#20070e]/5 border-b border-[#20070e]/10 text-[#20070e] font-mono uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3 px-4 text-center w-12">Rank</th>
                <th className="py-3 px-4">Scribe</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Silver Bullets</th>
                <th className="py-3 px-4 text-center">Reviews</th>
                <th className="py-3 px-4 text-center">Submissions</th>
                <th className="py-3 px-4 text-center">BOTM Read</th>
                <th className="py-3 px-4 text-right">Leaves</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20070e]/10">
              {filteredAnnual.map((scribe) => {
                const isSilverBulletThreshold = scribe.rank === 10;
                const isUser = currentUserId && scribe.id === currentUserId;

                return (
                  <Fragment key={scribe.id}>
                    <tr className={`transition-colors ${isUser ? 'bg-[#c96a42]/10 font-bold' : 'hover:bg-black/5'}`}>
                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        {scribe.rank === 1
                          ? '🥇'
                          : scribe.rank === 2
                            ? '🥈'
                            : scribe.rank === 3
                              ? '🥉'
                              : `#${scribe.rank}`}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <PanguinAvatar
                            lifetimeLeaves={scribe.lifetimeLeaves || 0}
                            avatarUrl={scribe.avatarUrl}
                            variant="icon"
                            archetype={scribe.archetype}
                            foundingBadge={scribe.foundingBadge}
                          />
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-[#20070e]">
                              <span>{scribe.name}</span>
                              {isUser && (
                                <span className="text-[9px] bg-[#c96a42] text-white px-1.5 py-0.2 rounded font-mono">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#120308]/60 font-serif italic">
                              {scribe.archetype || 'Sanctuary Scribe'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                            scribe.statusVariant === 'good'
                              ? 'bg-emerald-500/10 text-emerald-800 border border-emerald-500/20'
                              : scribe.statusVariant === 'sabbatical'
                                ? 'bg-blue-500/10 text-blue-800 border border-blue-500/20'
                                : scribe.statusVariant === 'caution'
                                  ? 'bg-amber-500/10 text-amber-800 border border-amber-500/20'
                                  : 'bg-red-500/10 text-red-800 border border-red-500/20'
                          }`}
                        >
                          {scribe.statusBadge}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        {scribe.silverBullets > 0 ? (
                          <span className="text-amber-700 font-bold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                            🛡️ x{scribe.silverBullets}
                          </span>
                        ) : (
                          <span className="text-[#120308]/30">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-semibold">{scribe.annualReviews}</td>
                      <td className="py-3.5 px-4 text-center font-mono font-semibold">{scribe.annualSubmissions}</td>
                      <td className="py-3.5 px-4 text-center font-mono font-semibold">{scribe.annualBotmReviews}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#20070e]">
                        {scribe.lifetimeLeaves || 0} 🍃
                      </td>
                    </tr>

                    {isSilverBulletThreshold && (
                      <tr className="bg-gradient-to-r from-amber-500/15 via-amber-400/25 to-amber-500/15 border-y-2 border-amber-500/40">
                        <td colSpan={8} className="py-2.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2 text-[11px] font-mono font-bold text-amber-900 uppercase tracking-widest animate-pulse">
                            <Sparkles size={13} className="text-amber-600" />
                            <span>✨ TOP 10 SILVER BULLET THRESHOLD — VETERAN SHIELD ZONE FOR NEXT YEAR ✨</span>
                            <Sparkles size={13} className="text-amber-600" />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
