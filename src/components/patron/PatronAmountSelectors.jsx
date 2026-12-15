"use client";

import Link from 'next/link';
import { HeartHandshake, Feather, Coins, Lock, Gift, MapPin } from 'lucide-react';
import {
  NAIRA_PRESETS,
  CHAPTER_NAIRA_PRESETS,
  CHAPTER_LEAVES_PRESETS,
  LEAVE_BUNDLES,
  LEAF_GIFTS,
} from '@/components/patron/patronConstants';

export function PatronPillarControls({
  pillar,
  onPillarSwitch,
  mode,
  setMode,
  setFeedback,
  chapterFund,
  chapters = [],
  activeChapter,
  setSelectedChapterId,
  activeChapterProgress,
  currentUser,
  spendableLeaves,
}) {
  return (
    <>
      {/* Top-level Pillar Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#FBF7EE] border border-black/8">
        <button
          type="button"
          onClick={() => onPillarSwitch('chapter')}
          className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            pillar === 'chapter'
              ? 'bg-[#20070e] text-[#FBF7EE] shadow-md'
              : 'text-[#20070e]/70 hover:text-[#20070e]'
          }`}
        >
          <MapPin size={15} className={pillar === 'chapter' ? 'text-[#F2A98A]' : 'text-[#c96a42]'} />
          <span>Chapter Culture</span>
        </button>
        <button
          type="button"
          onClick={() => onPillarSwitch('fund')}
          className={`min-h-[48px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            pillar === 'fund'
              ? 'bg-[#20070e] text-[#FBF7EE] shadow-md'
              : 'text-[#20070e]/70 hover:text-[#20070e]'
          }`}
        >
          <HeartHandshake
            size={15}
            className={pillar === 'fund' ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
          />
          <span>Literary Fund</span>
        </button>
      </div>

      {pillar === 'chapter' ? (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#20070e]">
              Monthly Chapter Culture Fund
            </h2>
            <p className="text-xs sm:text-sm text-[#120308]/65 mt-1 leading-relaxed">
              Voluntary ₦500+ (or 50+ Paper Leaves) each month to power physical hangouts, tea
              circles, and chapter events. Leaves are redeemed 1:10 (50 🍂 = ₦500) with your Chapter
              Accountant.
            </p>
          </div>

          {/* Chapter Picker Pills */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#20070e]/70">
              Select Chapter ({chapterFund?.currentMonthLabel || 'This Month'})
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {chapters.map((ch) => {
                const active = String(ch.id) === String(activeChapter?.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterId(String(ch.id))}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer truncate ${
                      active
                        ? 'bg-[#c96a42] text-white border-[#c96a42] shadow-xs'
                        : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                    }`}
                  >
                    {ch.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Chapter Monthly Progress Bar */}
          {activeChapter && (
            <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/20 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#20070e]">
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#c96a42]" />
                  {activeChapter.name} · {chapterFund?.currentMonthLabel}
                </span>
                <span className="text-[#c96a42]">
                  ₦{activeChapter.totalValueNaira.toLocaleString()} raised
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-black/8 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#c96a42] to-[#20070e] transition-all duration-500"
                  style={{ width: `${activeChapterProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#120308]/60">
                <span>
                  {activeChapter.contributorCount}{' '}
                  {activeChapter.contributorCount === 1 ? 'chapter patron' : 'chapter patrons'} this
                  month
                </span>
                <span>
                  Monthly target: ₦{(activeChapter.monthlyGoalNaira || 15000).toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Chapter Payment Mode Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('chapter_paystack');
                setFeedback(null);
              }}
              className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                mode === 'chapter_paystack'
                  ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                  : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs mb-1">
                <Gift
                  size={14}
                  className={mode === 'chapter_paystack' ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
                />
                Pay with Naira (Paystack)
              </div>
              <p
                className={`text-[11px] leading-snug ${
                  mode === 'chapter_paystack' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'
                }`}
              >
                Minimum ₦500 · Instant verification
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('chapter_leaves');
                setFeedback(null);
              }}
              className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                mode === 'chapter_leaves'
                  ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                  : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs mb-1">
                <Feather
                  size={14}
                  className={mode === 'chapter_leaves' ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
                />
                Pay with Paper Leaves
              </div>
              <p
                className={`text-[11px] leading-snug ${
                  mode === 'chapter_leaves' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'
                }`}
              >
                50 🍂 = ₦500 · {currentUser ? `${spendableLeaves} 🍂 available` : 'Sign in required'}
              </p>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#20070e]">
              Support the Literary Fund
            </h2>
            <p className="text-xs sm:text-sm text-[#120308]/65 mt-1">
              Open to both kindred guests and clubhouse Lore Keepers. Choose how you wish to nourish
              the community.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setMode('cash_paystack');
                setFeedback(null);
              }}
              className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                mode === 'cash_paystack'
                  ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                  : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs mb-1">
                <Gift
                  size={14}
                  className={mode === 'cash_paystack' ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
                />
                Direct Cash Gift
              </div>
              <p
                className={`text-[11px] leading-snug ${
                  mode === 'cash_paystack' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'
                }`}
              >
                Gift Naira via Paystack
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('leaves_purchase_donation');
                setFeedback(null);
              }}
              className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                mode === 'leaves_purchase_donation'
                  ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                  : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs mb-1">
                <Coins
                  size={14}
                  className={
                    mode === 'leaves_purchase_donation' ? 'text-[#F2A98A]' : 'text-[#c96a42]'
                  }
                />
                Sponsor Leaves
              </div>
              <p
                className={`text-[11px] leading-snug ${
                  mode === 'leaves_purchase_donation' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'
                }`}
              >
                Buy Leaves into the Fund
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('leaves_donation');
                setFeedback(null);
              }}
              className={`min-h-[60px] text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                mode === 'leaves_donation'
                  ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-md'
                  : 'bg-[#FBF7EE]/60 text-[#20070e] border-black/10 hover:border-[#c96a42]/40'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs mb-1">
                <Feather
                  size={14}
                  className={mode === 'leaves_donation' ? 'text-[#F2A98A]' : 'text-[#c96a42]'}
                />
                Gift Your Leaves
              </div>
              <p
                className={`text-[11px] leading-snug ${
                  mode === 'leaves_donation' ? 'text-[#FBF7EE]/75' : 'text-[#120308]/60'
                }`}
              >
                {currentUser ? `${spendableLeaves} 🍂 available` : 'For signed-in members'}
              </p>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function PatronAmountFields({
  mode,
  currentUser,
  spendableLeaves,
  nairaPerLeaf,
  selectedChapterNaira,
  setSelectedChapterNaira,
  customChapterNaira,
  setCustomChapterNaira,
  selectedChapterLeaves,
  setSelectedChapterLeaves,
  customChapterLeaves,
  setCustomChapterLeaves,
  resolvedChapterLeaves,
  selectedNaira,
  setSelectedNaira,
  customNaira,
  setCustomNaira,
  selectedBundle,
  setSelectedBundle,
  selectedLeaves,
  setSelectedLeaves,
  customLeaves,
  setCustomLeaves,
}) {
  if (mode === 'chapter_paystack') {
    return (
      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
          Contribution Amount (Min ₦500)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CHAPTER_NAIRA_PRESETS.map((preset) => (
            <button
              key={preset.amount}
              type="button"
              onClick={() => {
                setSelectedChapterNaira(preset.amount);
                setCustomChapterNaira('');
              }}
              className={`min-h-[54px] py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center justify-center ${
                !customChapterNaira && selectedChapterNaira === preset.amount
                  ? 'bg-[#c96a42] text-white border-[#c96a42] shadow-xs'
                  : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
              }`}
            >
              <span>₦{preset.amount.toLocaleString()}</span>
              <span
                className={`text-[10px] font-normal mt-0.5 ${
                  !customChapterNaira && selectedChapterNaira === preset.amount
                    ? 'text-white/85'
                    : 'text-[#120308]/55'
                }`}
              >
                {preset.impact}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#120308]/60">Custom (₦):</span>
          <input
            type="number"
            min="500"
            step="100"
            placeholder="e.g. 1500"
            value={customChapterNaira}
            onChange={(e) => setCustomChapterNaira(e.target.value)}
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-sm font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
          />
        </div>
      </div>
    );
  }

  if (mode === 'chapter_leaves') {
    return (
      <div className="space-y-3">
        {!currentUser ? (
          <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#20070e]/80">
              <Lock size={16} className="text-[#c96a42] shrink-0 mt-0.5" />
              <span>Sign in to contribute from your Paper Leaves wallet (50 🍂 = ₦500).</span>
            </div>
            <Link
              href="/sign-in?redirect_url=/patron?tab=chapter"
              className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#20070e] text-[#FBF7EE] text-xs font-bold uppercase tracking-wider hover:bg-[#c96a42] transition-colors flex items-center justify-center"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
                Leaves to Contribute (Min 50 🍂)
              </label>
              <span className="text-xs font-bold text-[#c96a42]">
                Balance: {spendableLeaves} 🍂 (₦{(spendableLeaves * nairaPerLeaf).toLocaleString()})
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CHAPTER_LEAVES_PRESETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  disabled={spendableLeaves < amt}
                  onClick={() => {
                    setSelectedChapterLeaves(amt);
                    setCustomChapterLeaves('');
                  }}
                  className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                    !customChapterLeaves && selectedChapterLeaves === amt
                      ? 'bg-[#c96a42] text-white border-[#c96a42]'
                      : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                  }`}
                >
                  <div>{amt} 🍂</div>
                  <div
                    className={`text-[10px] ${
                      !customChapterLeaves && selectedChapterLeaves === amt
                        ? 'text-white/85'
                        : 'text-[#120308]/55'
                    }`}
                  >
                    = ₦{(amt * nairaPerLeaf).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#120308]/60">Custom (🍂):</span>
              <input
                type="number"
                min="50"
                max={Math.max(spendableLeaves, 50)}
                placeholder="Min 50 🍂"
                value={customChapterLeaves}
                onChange={(e) => setCustomChapterLeaves(e.target.value)}
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-sm font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
              />
              <span className="text-xs font-bold text-[#c96a42] shrink-0">
                = ₦{(resolvedChapterLeaves * nairaPerLeaf).toLocaleString()}
              </span>
            </div>
          </>
        )}
      </div>
    );
  }

  if (mode === 'cash_paystack') {
    return (
      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
          Select Gift Amount (NGN)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {NAIRA_PRESETS.map((preset) => (
            <button
              key={preset.amount}
              type="button"
              onClick={() => {
                setSelectedNaira(preset.amount);
                setCustomNaira('');
              }}
              className={`min-h-[54px] py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center justify-center ${
                !customNaira && selectedNaira === preset.amount
                  ? 'bg-[#c96a42] text-white border-[#c96a42] shadow-xs'
                  : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
              }`}
            >
              <span>₦{preset.amount.toLocaleString()}</span>
              <span
                className={`text-[10px] font-normal mt-0.5 ${
                  !customNaira && selectedNaira === preset.amount
                    ? 'text-white/85'
                    : 'text-[#120308]/55'
                }`}
              >
                {preset.impact}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[#120308]/60">Or custom (₦):</span>
          <input
            type="number"
            min="500"
            step="100"
            placeholder="e.g. 15000"
            value={customNaira}
            onChange={(e) => setCustomNaira(e.target.value)}
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-sm font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
          />
        </div>
      </div>
    );
  }

  if (mode === 'leaves_purchase_donation') {
    return (
      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
          Choose a Paper Leaves Bundle to Sponsor
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {LEAVE_BUNDLES.map((b) => (
            <button
              key={b.leaves}
              type="button"
              onClick={() => setSelectedBundle(b.leaves)}
              className={`min-h-[56px] flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                selectedBundle === b.leaves
                  ? 'bg-[#c96a42]/12 border-[#c96a42] text-[#20070e] shadow-xs'
                  : 'bg-[#FBF7EE]/60 border-black/10 text-[#20070e] hover:border-[#c96a42]/50'
              }`}
            >
              <div className="text-left">
                <div className="text-sm font-bold">{b.leaves} 🍂 Leaves</div>
                <div className="text-[11px] text-[#120308]/60">{b.label}</div>
              </div>
              <div className="text-sm font-display font-bold text-[#c96a42]">
                ₦{b.naira.toLocaleString()}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // leaves_donation
  return (
    <div className="space-y-3">
      {!currentUser ? (
        <div className="p-4 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#20070e]/80">
            <Lock size={16} className="text-[#c96a42] shrink-0 mt-0.5" />
            <span>
              Sign in to your Lore Keeper account to gift Paper Leaves straight from your balance.
            </span>
          </div>
          <Link
            href="/sign-in?redirect_url=/patron"
            className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#20070e] text-[#FBF7EE] text-xs font-bold uppercase tracking-wider hover:bg-[#c96a42] transition-colors flex items-center justify-center"
          >
            Sign In
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[#20070e]/70">
              Leaves to Gift from Balance
            </label>
            <span className="text-xs font-bold text-[#c96a42]">Available: {spendableLeaves} 🍂</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {LEAF_GIFTS.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={spendableLeaves < amt}
                onClick={() => {
                  setSelectedLeaves(amt);
                  setCustomLeaves('');
                }}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-40 ${
                  !customLeaves && selectedLeaves === amt
                    ? 'bg-[#c96a42] text-white border-[#c96a42]'
                    : 'bg-[#FBF7EE] text-[#20070e] border-black/10 hover:border-[#c96a42]'
                }`}
              >
                {amt} 🍂
              </button>
            ))}
            <input
              type="number"
              min="1"
              max={Math.max(spendableLeaves, 1)}
              placeholder="Custom 🍂"
              value={customLeaves}
              onChange={(e) => setCustomLeaves(e.target.value)}
              className="w-28 min-h-[44px] px-3 py-2 rounded-xl border border-black/15 bg-[#FBF7EE]/50 text-xs font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
            />
          </div>
        </>
      )}
    </div>
  );
}
