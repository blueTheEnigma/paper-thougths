"use client";

import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  ArrowRight,
  Download,
} from 'lucide-react';
import { exportPatronBroadsheetCard } from '@/lib/broadsheetCard';
import { LEAVE_BUNDLES } from '@/components/patron/patronConstants';

export default function PatronCheckoutFooter({
  pillar,
  mode,
  donorName,
  setDonorName,
  donorEmail,
  setDonorEmail,
  note,
  setNote,
  isAnonymous,
  setIsAnonymous,
  feedback,
  lastPatronCard,
  loading,
  submitting,
  currentUser,
  spendableLeaves,
  activeChapter,
  nairaPerLeaf,
  chapterNaira,
  chapterLeaves,
  activeNaira,
  activeLeaves,
  selectedBundle,
}) {
  const isLeavesOnly = mode === 'leaves_donation' || mode === 'chapter_leaves';

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-black/8">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/65 mb-1">
            Your Name {isAnonymous && '(Shown privately only)'}
          </label>
          <input
            type="text"
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            placeholder="e.g. Amina Bello"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/12 bg-[#FBF7EE]/40 text-sm focus:outline-none focus:border-[#c96a42]"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/65 mb-1">
            Email {!isLeavesOnly ? '(Required for Paystack receipt)' : '(Optional)'}
          </label>
          <input
            type="email"
            required={!isLeavesOnly}
            value={donorEmail}
            onChange={(e) => setDonorEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-black/12 bg-[#FBF7EE]/40 text-sm focus:outline-none focus:border-[#c96a42]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#120308]/65 mb-1">
          {pillar === 'chapter'
            ? 'Note for Your Chapter (Optional)'
            : 'Word of Encouragement for Writers (Optional)'}
        </label>
        <textarea
          rows={2}
          maxLength={280}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            pillar === 'chapter'
              ? 'For tea, chairs, and good book talk this month...'
              : 'Keep telling honest stories...'
          }
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/12 bg-[#FBF7EE]/40 text-sm font-serif italic focus:outline-none focus:border-[#c96a42]"
        />
      </div>

      <label className="flex items-center gap-2.5 min-h-[44px] text-xs text-[#20070e]/85 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(e) => setIsAnonymous(e.target.checked)}
          className="w-4 h-4 accent-[#c96a42] rounded shrink-0"
        />
        <span>
          <strong>Contribute Anonymously</strong> — appear as <em>Anonymous Patron</em> on the Wall
          of Patrons
        </span>
      </label>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-xs sm:text-sm space-y-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-red-50 border border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === 'success' && (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
          {feedback.type === 'success' && lastPatronCard && (
            <button
              type="button"
              onClick={() =>
                exportPatronBroadsheetCard({
                  displayName: lastPatronCard.displayName,
                  chapterName: lastPatronCard.chapterName,
                  tierLabel: lastPatronCard.tierLabel,
                  tierBadge: lastPatronCard.tierBadge,
                  note: lastPatronCard.note,
                  monthLabel: lastPatronCard.contributionMonthLabel,
                })
              }
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] hover:text-[#20070e] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download size={14} />
              <span>Download Shareable Patron Card</span>
            </button>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={
          loading ||
          submitting ||
          (isLeavesOnly &&
            (!currentUser || spendableLeaves < (mode === 'chapter_leaves' ? 50 : 1)))
        }
        className="w-full min-h-[50px] py-3.5 px-6 rounded-2xl bg-[#20070e] hover:bg-[#3a0d19] text-[#FBF7EE] font-bold text-xs sm:text-sm uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Processing...
          </>
        ) : mode === 'chapter_paystack' ? (
          <>
            Back {activeChapter?.name || 'Chapter'} · ₦{chapterNaira.toLocaleString()}{' '}
            <ArrowRight size={15} />
          </>
        ) : mode === 'chapter_leaves' ? (
          <>
            Back {activeChapter?.name || 'Chapter'} · {chapterLeaves} 🍂 (₦
            {(chapterLeaves * nairaPerLeaf).toLocaleString()}) <Sparkles size={15} />
          </>
        ) : mode === 'cash_paystack' ? (
          <>
            Gift ₦{activeNaira.toLocaleString()} with Paystack <ArrowRight size={15} />
          </>
        ) : mode === 'leaves_purchase_donation' ? (
          <>
            Sponsor {selectedBundle} 🍂 Leaves (₦
            {(
              LEAVE_BUNDLES.find((b) => b.leaves === selectedBundle)?.naira || 1000
            ).toLocaleString()}
            ) <ArrowRight size={15} />
          </>
        ) : (
          <>
            Gift {activeLeaves} 🍂 Leaves Now <Sparkles size={15} />
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-2 text-[11px] text-[#120308]/50">
        <ShieldCheck size={13} className="text-[#c96a42]" />
        <span>Verified cleanly &amp; logged immediately for Treasurer transparency.</span>
      </div>
    </>
  );
}

export function PatronSalonCrossLink() {
  return (
    <div className="pt-4 border-t border-black/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#120308]/65">
      <span>Prefer supporting individual manuscripts directly?</span>
      <Link
        href="/village/gallery"
        className="font-bold text-[#c96a42] hover:text-[#20070e] flex items-center gap-1"
      >
        <BookOpen size={13} /> Tip Writers in the Living Salon →
      </Link>
    </div>
  );
}
