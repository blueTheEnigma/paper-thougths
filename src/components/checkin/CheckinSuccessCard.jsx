"use client";

import { motion } from 'framer-motion';
import { Crown, CheckCircle2, Award } from 'lucide-react';

export default function CheckinSuccessCard({
  successData,
  selectedGathering,
  selectedMember,
  nameOrId,
  onReset,
}) {
  const isPhysical = selectedGathering?.gatheringType === 'physical';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-xl mx-auto text-center py-8 px-4 sm:px-6"
    >
      <div className="w-20 h-20 bg-[#20070e]/8 border border-[#c96a42]/30 rounded-full flex items-center justify-center mx-auto mb-6 shadow-md">
        {successData.isCoronaMuralis ? (
          <Crown size={40} className="text-[#c96a42]" />
        ) : (
          <CheckCircle2 size={42} className="text-[#c96a42]" />
        )}
      </div>

      <h2 className="text-4xl sm:text-5xl font-display text-[#20070e] mb-2">
        {successData.isCoronaMuralis ? 'Corona Muralis Claimed!' : 'Inscribed in the Lines!'}
      </h2>

      <p className="text-sm sm:text-base text-[#120308]/75 mb-6 font-serif italic max-w-md mx-auto">
        {successData.honorTitle} — {selectedGathering?.title}
      </p>

      <div className="bg-white border border-[#20070e]/10 rounded-3xl p-6 sm:p-8 shadow-xl mb-6 text-left">
        <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/20 mb-5 flex items-center justify-between">
          <div className="min-w-0 pr-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#120308]/40 block">
              Inscribed Kin
            </span>
            <span className="text-xl font-bold font-display text-[#20070e] truncate block">
              {successData.attendeeName || selectedMember?.fullName || nameOrId}
            </span>
            {(successData.attendeeLkId || successData.alignedUser?.lkId || selectedMember?.lkId) && (
              <div className="flex items-center gap-1.5 mt-0.5">
                <CheckCircle2 size={12} className="text-[#c96a42]" />
                <span className="text-[11px] font-mono font-bold text-[#c96a42]">
                  LK-ID: {successData.attendeeLkId || successData.alignedUser?.lkId || selectedMember?.lkId}
                </span>
              </div>
            )}
          </div>
          <div className="text-right shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#120308]/40 block">
              Arrival Sequence
            </span>
            <span className="text-2xl font-bold font-display text-[#20070e]">Rank #{successData.arrivalOrder}</span>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-black/5 pb-4 mb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#120308]/40 block">Honorific</span>
            <span className="text-sm font-bold text-[#20070e]">{successData.honorTitle}</span>
          </div>
          {successData.leavesAwarded > 0 && (
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#c96a42] block">
                Laurel Bestowed
              </span>
              <span className="text-xl font-bold text-[#c96a42]">+{successData.leavesAwarded} Leaves</span>
            </div>
          )}
        </div>

        {isPhysical && successData.isCoronaMuralis && (successData.gateCode || selectedGathering?.gateCode) && (
          <div className="mt-4 p-5 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/30 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#20070e] block mb-2">
              🏛️ You Hold the Rampart
            </span>
            <p className="text-xs text-[#120308]/70 mb-4 font-serif">
              Display this gate code to kindred spirits arriving after you:
            </p>
            <div className="inline-block p-4 bg-white rounded-2xl border-2 border-[#c96a42] shadow-sm mb-2">
              <span className="text-4xl font-mono font-bold tracking-widest text-[#20070e]">
                {successData.gateCode || selectedGathering?.gateCode}
              </span>
            </div>
            <p className="text-[11px] text-[#120308]/50 block">
              Venue Gate Code: {successData.gateCode || selectedGathering?.gateCode}
            </p>
          </div>
        )}

        {successData.topVanguard && successData.topVanguard.length > 0 && (
          <div className="mt-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#20070e] mb-2.5 flex items-center gap-1.5">
              <Award size={14} className="text-[#c96a42]" /> Punctual Vanguard of this Gathering
            </span>
            <div className="space-y-1.5">
              {successData.topVanguard.map((vg, i) => (
                <div key={i} className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-black/3">
                  <span className="font-semibold text-[#120308]/80">
                    {vg.arrivalOrder}. {vg.name} {vg.isCoronaMuralis && '👑'} {vg.isCoVanguard && '🤝'}
                  </span>
                  <span className="font-mono text-[10px] text-[#c96a42] font-bold">
                    {vg.leavesAwarded > 0 ? `+${vg.leavesAwarded} Leaves` : 'Verified'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <button
        onClick={onReset}
        className="text-[#120308]/50 font-bold uppercase tracking-widest text-xs hover:text-[#20070e] transition-colors cursor-pointer"
      >
        ← Check In Another Member
      </button>
    </motion.div>
  );
}
