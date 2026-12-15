"use client";

import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import PanguinAvatar from '@/components/PanguinAvatar';

export default function HallOfLoreTab({ filteredHall, currentUserId }) {
  return (
    <motion.div
      key="allTime"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="bg-[#20070e] text-[#FAF7F0] p-6 sm:p-8 rounded-3xl border border-[#c96a42]/30 shadow-xl relative overflow-hidden">
        <div className="max-w-3xl space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 bg-[#c96a42]/20 border border-[#c96a42]/40 text-[#F2A98A] text-xs font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            <Crown size={12} />
            <span>The Hall of Lore • Eternal Scribes</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">
            The Clubhouse Hall of Lore
          </h2>
          <p className="text-sm text-white/80 font-serif leading-relaxed">
            Dedicated to the eternal architects of Paper Thoughts. Here stand our Founding Scribes, prolific literary
            mentors, and lifetime leaf masters whose contributions helped build this sanctuary.
          </p>
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-[#20070e]/15 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-[#20070e]/5 border-b border-[#20070e]/10 text-[#20070e] font-mono uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3 px-4 text-center w-12">Rank</th>
                <th className="py-3 px-4">Scribe</th>
                <th className="py-3 px-4 text-center">Accolade / Badge</th>
                <th className="py-3 px-4 text-center">Treasure Notes</th>
                <th className="py-3 px-4 text-center">Works Published</th>
                <th className="py-3 px-4 text-center">Member Since</th>
                <th className="py-3 px-4 text-right">Lifetime Leaves</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#20070e]/10">
              {filteredHall.map((scribe) => {
                const isUser = currentUserId && scribe.id === currentUserId;

                return (
                  <tr
                    key={scribe.id}
                    className={`transition-colors ${isUser ? 'bg-[#c96a42]/10 font-bold' : 'hover:bg-black/5'}`}
                  >
                    <td className="py-3.5 px-4 text-center font-mono font-bold">
                      {scribe.rank === 1
                        ? '👑'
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
                      {scribe.foundingBadge ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-900 border border-amber-500/30">
                          {scribe.foundingBadge === 'founding_poet'
                            ? '🪶 Founding Poet'
                            : scribe.foundingBadge === 'founding_writer'
                              ? '📜 Founding Writer'
                              : '✨ Founding Scribe'}
                        </span>
                      ) : scribe.rank <= 3 ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#c96a42]/15 text-[#c96a42] border border-[#c96a42]/30">
                          🏛️ Lore Pillar
                        </span>
                      ) : (
                        <span className="text-[#120308]/40 text-[10px] font-mono">Fellow Scribe</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono font-semibold">{scribe.totalReviews}</td>
                    <td className="py-3.5 px-4 text-center font-mono font-semibold">{scribe.totalSubmissions}</td>
                    <td className="py-3.5 px-4 text-center font-mono text-[#120308]/60">{scribe.memberSince}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#20070e]">
                      {scribe.lifetimeLeaves || 0} 🍃
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
