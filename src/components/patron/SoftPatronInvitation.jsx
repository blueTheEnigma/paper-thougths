"use client";

import Link from 'next/link';
import { HeartHandshake, ArrowRight, Sparkles } from 'lucide-react';

/**
 * Warm, non-intrusive Patron invitation shown after a reader finishes a story
 * or explores the Living Anthology. Never blocks content or uses pushy modals.
 */
export default function SoftPatronInvitation({
  variant = 'story', // 'story' | 'anthology'
  authorName = null,
}) {
  const isAnthology = variant === 'anthology';

  return (
    <section className="rounded-3xl bg-[#FFF5EC] border border-[#c96a42]/30 p-5 sm:p-7 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#c96a42]">
            <HeartHandshake size={13} />
            <span>Keep African Literary Circles Alive</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#20070e] leading-snug">
            {isAnthology
              ? 'Sponsor the voices behind the Living Anthology'
              : authorName
              ? `Moved by ${authorName}'s words? Keep the ink flowing`
              : 'Moved by these words? Keep the ink flowing'}
          </h3>
          <p className="text-xs sm:text-sm font-serif text-[#120308]/75 leading-relaxed">
            Paper Thoughts stays free to read because kind readers chip in—even{' '}
            <strong className="text-[#20070e]">₦500</strong> buys tea for a chapter meetup, and{' '}
            <strong className="text-[#20070e]">₦2,000</strong> puts a paperback in a student&apos;s hands.
          </p>
        </div>

        <Link
          href="/patron"
          className="shrink-0 w-full sm:w-auto min-h-[46px] px-5 py-3 rounded-2xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] hover:text-[#20070e] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Sparkles size={14} />
          <span>Back Paper Thoughts</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
