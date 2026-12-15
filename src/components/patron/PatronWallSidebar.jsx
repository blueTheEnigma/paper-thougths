"use client";

import { Users, MapPin } from 'lucide-react';

const WALL_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'chapter', label: 'Chapter Culture' },
  { id: 'fund', label: 'Literary Fund' },
];

function getContributionLabel(type) {
  switch (type) {
    case 'chapter_paystack':
      return 'Chapter Cash Gift';
    case 'chapter_leaves':
      return 'Chapter Leaves Gift';
    case 'leaves_donation':
      return 'Paper Leaves Gift';
    case 'leaves_purchase_donation':
      return 'Sponsored Leaves';
    default:
      return 'Literary Fund Gift';
  }
}

export default function PatronWallSidebar({
  loading,
  wallFilter,
  setWallFilter,
  filteredWall = [],
  currentUser,
}) {
  return (
    <div className="lg:col-span-5 space-y-5">
      <div className="bg-white rounded-3xl border border-black/8 shadow-sm p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between border-b border-black/8 pb-3.5">
          <div>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#20070e]">
              Wall of Patrons
            </h3>
            <p className="text-[11px] text-[#120308]/55">
              Honoring chapter backers &amp; patrons (exact gift sizes stay private)
            </p>
          </div>
          <Users size={18} className="text-[#c96a42]" />
        </div>

        <div className="flex items-center gap-1.5 bg-[#FBF7EE] p-1 rounded-xl border border-black/8">
          {WALL_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setWallFilter(f.id)}
              className={`flex-1 min-h-[36px] py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                wallFilter === f.id
                  ? 'bg-[#20070e] text-[#FBF7EE]'
                  : 'text-[#20070e]/65 hover:text-[#20070e]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#120308]/50">
            Loading patronage ledger...
          </div>
        ) : filteredWall.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="font-serif italic text-sm text-[#120308]/65">
              No entries inscribed in this view yet — be the first Patron to light the hearth.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
            {filteredWall.map((patron) => (
              <div
                key={patron.id}
                className="p-3.5 rounded-2xl bg-[#FBF7EE]/75 border border-[#c96a42]/15 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-[#20070e] truncate">
                    {patron.displayName}
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#20070e]/8 border border-[#20070e]/10 text-[10px] font-bold text-[#20070e]">
                    <span>{patron.tierBadge}</span>
                    <span>{patron.tierLabel}</span>
                  </span>
                </div>
                {patron.chapterName && (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#c96a42]/12 text-[#c96a42] text-[10px] font-bold">
                    <MapPin size={10} />
                    <span>
                      {patron.chapterName}
                      {patron.contributionMonthLabel ? ` · ${patron.contributionMonthLabel}` : ''}
                    </span>
                  </div>
                )}
                {patron.note && (
                  <p className="text-xs font-serif italic text-[#120308]/75 leading-relaxed">
                    &ldquo;{patron.note}&rdquo;
                  </p>
                )}
                <div className="flex items-center justify-between text-[10px] text-[#120308]/45 uppercase tracking-wider font-medium">
                  <span>{getContributionLabel(patron.contributionType)}</span>
                  <span>
                    {patron.createdAt
                      ? new Date(patron.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {currentUser?.contributions?.length > 0 && (
        <div className="bg-[#20070e] text-[#FBF7EE] rounded-3xl p-5 sm:p-6 space-y-3 shadow-md">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-base text-[#FBF7EE]">
              Your Patronage History
            </h4>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]">
              Private to You
            </span>
          </div>
          <div className="space-y-2">
            {currentUser.contributions.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs border-b border-white/10 pb-1.5 last:border-none"
              >
                <span className="text-[#FBF7EE]/85 truncate">
                  {item.nairaAmount > 0 ? `₦${item.nairaAmount.toLocaleString()}` : ''}
                  {item.nairaAmount > 0 && item.leavesAmount > 0 ? ' · ' : ''}
                  {item.leavesAmount > 0 ? `${item.leavesAmount} 🍂` : ''}
                  {item.chapterName ? ` (${item.chapterName})` : ''}
                </span>
                <span className="text-[10px] text-[#F2A98A]/70 shrink-0">
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
