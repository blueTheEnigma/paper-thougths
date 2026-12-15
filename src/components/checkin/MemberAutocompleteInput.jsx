"use client";

import { motion, AnimatePresence } from 'framer-motion';
import { Users, Loader2, CheckCircle2, X } from 'lucide-react';

export default function MemberAutocompleteInput({
  searchContainerRef,
  nameOrId,
  selectedMember,
  suggestions,
  isLoadingSuggestions,
  isDropdownOpen,
  setIsDropdownOpen,
  onInputChange,
  onClearInput,
  onSelectMember,
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-[#120308]/80 flex items-center gap-2">
          <Users size={14} className="text-[#c96a42]" /> Your Name or Lore Keeper ID
        </label>
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#c96a42] bg-[#c96a42]/10 px-2 py-0.5 rounded-full border border-[#c96a42]/20">
          Sign In With Name
        </span>
      </div>
      <p className="text-[11px] text-[#120308]/60 font-serif leading-tight">
        Just enter your registered name. We will auto-match and align your Lore Keeper ID.
      </p>

      <div ref={searchContainerRef} className="relative mt-1">
        <div className="relative">
          <input
            type="text"
            required
            value={nameOrId}
            onChange={onInputChange}
            onFocus={() => {
              if (suggestions.length > 0) setIsDropdownOpen(true);
            }}
            placeholder="Type your name (e.g. Mary Okon, Ahmadu, or LK-ID)"
            className="w-full px-4 py-3.5 pr-16 rounded-2xl border border-black/10 focus:border-[#c96a42] focus:outline-none text-sm font-sans text-[#20070e] placeholder:text-[#120308]/30 transition-all bg-[#FBF7EE]/40"
          />
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {isLoadingSuggestions && <Loader2 size={16} className="animate-spin text-[#c96a42]" />}
            {nameOrId && (
              <button
                type="button"
                onClick={onClearInput}
                className="p-1 rounded-full text-[#120308]/40 hover:text-[#20070e] hover:bg-black/5 transition-colors text-xs font-bold cursor-pointer"
                title="Clear"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {isDropdownOpen && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute z-30 left-0 right-0 mt-2 bg-white border border-[#c96a42]/30 rounded-2xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto divide-y divide-black/5"
            >
              <div className="px-3.5 py-2 bg-[#FBF7EE] text-[10px] font-bold uppercase tracking-wider text-[#120308]/60 flex items-center justify-between border-b border-black/5">
                <span>Matching Registered Kin</span>
                <span className="text-[#c96a42]">Tap your profile to align</span>
              </div>
              {suggestions.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onSelectMember(member)}
                  className="w-full text-left px-4 py-3 hover:bg-[#FBF7EE] flex items-center justify-between transition-colors group cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <div className="text-sm font-bold text-[#20070e] group-hover:text-[#c96a42] transition-colors truncate">
                      {member.fullName}
                    </div>
                    <div className="text-[11px] text-[#120308]/50 flex items-center gap-2">
                      {member.chapter && <span>{member.chapter}</span>}
                      {member.emailHint && <span>• {member.emailHint}</span>}
                    </div>
                  </div>
                  {member.lkId && (
                    <span className="shrink-0 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-[#20070e]/8 text-[#20070e] border border-[#20070e]/15 group-hover:bg-[#c96a42] group-hover:text-white group-hover:border-[#c96a42] transition-all">
                      {member.lkId}
                    </span>
                  )}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {selectedMember && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2.5 p-3 rounded-2xl bg-gradient-to-r from-[#20070e]/5 via-[#c96a42]/10 to-[#F2A98A]/10 border border-[#c96a42]/30 flex items-center justify-between"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 size={16} className="text-[#c96a42] shrink-0" />
              <div className="text-xs text-[#20070e] truncate">
                <span className="font-bold">{selectedMember.fullName}</span>
                <span className="text-[#120308]/60 ml-1.5 font-serif">matched to account</span>
              </div>
            </div>
            {selectedMember.lkId && (
              <span className="shrink-0 text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg bg-[#20070e] text-[#FBF7EE] shadow-sm">
                {selectedMember.lkId}
              </span>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
