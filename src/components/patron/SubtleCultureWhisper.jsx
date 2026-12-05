"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Feather, ArrowRight, CheckCircle2 } from 'lucide-react';

const WHISPER_COPY = {
  write: {
    unbacked:
      'Crafted with community ink — keep your chapter’s physical meetups warm from ₦500 or 50 🍂.',
    cta: 'Back Chapter',
  },
  review: {
    unbacked:
      'Exploring islands? Put 50 spare Treasure Leaves toward your chapter’s monthly hangouts.',
    cta: 'Use 50 🍂 or ₦500',
  },
  discuss: {
    unbacked:
      'Conversations live offline too — chip in ₦500 or 50 🍂 for your chapter’s monthly meetup circle.',
    cta: 'Chapter Culture Fund',
  },
};

/**
 * Quiet, single-line editorial footer whisper shown while writing, reviewing, or discussing.
 * Automatically softens to a thank-you note if the member already backed their chapter this cycle.
 */
export default function SubtleCultureWhisper({ context = 'write' }) {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/patron', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && data?.chapterFund?.userChapterStatus) {
          setStatus(data.chapterFund.userChapterStatus);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const copy = WHISPER_COPY[context] || WHISPER_COPY.write;

  if (status?.contributedThisMonth) {
    return (
      <div className="pt-3 border-t border-sage/15 flex items-center justify-between gap-2 text-[11px] font-serif italic text-emerald-800/80">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
          Thank you for backing {status.chapterName || 'your chapter'} this cycle.
        </span>
      </div>
    );
  }

  return (
    <div className="pt-3 border-t border-sage/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-ink/60">
      <span className="font-serif italic flex items-start sm:items-center gap-1.5">
        <Feather size={12} className="text-[#c96a42] shrink-0 mt-0.5 sm:mt-0" />
        <span>{copy.unbacked}</span>
      </span>
      <Link
        href="/patron?tab=chapter"
        className="shrink-0 inline-flex items-center gap-1 font-sans font-bold text-[10px] uppercase tracking-wider text-[#c96a42] hover:text-burgundy transition-colors"
      >
        <span>{copy.cta}</span>
        <ArrowRight size={11} />
      </Link>
    </div>
  );
}
