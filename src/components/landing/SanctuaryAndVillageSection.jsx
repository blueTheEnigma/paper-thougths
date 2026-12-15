"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Feather, Sparkles, BookOpen } from 'lucide-react';

export default function SanctuaryAndVillageSection({
  activeBotm,
  promptText,
  stagger,
  glideUp,
}) {
  return (
    <>
      {/* Block 2: The Sanctuary (BOTM Spotlight) */}
      <section className="py-24 px-6 md:px-8 bg-[#F5EDE0] border-b border-[#20070e]/10 relative">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={glideUp}
          className="max-w-5xl mx-auto space-y-12"
        >
          <div className="text-center space-y-2">
            <span className="text-[#c96a42] uppercase tracking-[0.25em] font-mono font-bold text-xs block">
              Active Synchronous Reading Cycle
            </span>
            <h2 className="text-3xl md:text-5xl font-display text-[#20070e] font-bold tracking-tight">
              The Sanctuary Reading Lounge
            </h2>
          </div>

          <div className="bg-[#FAF5EE] border border-[#20070e]/15 rounded-3xl p-8 md:p-12 shadow-xl relative overflow-hidden flex flex-col md:flex-row gap-8 md:gap-12 items-center">
            <div className="absolute top-0 right-0 w-80 h-80 bg-[#c96a42]/10 rounded-full blur-3xl pointer-events-none -z-10" />

            <div
              className="w-44 sm:w-52 aspect-[2/3] overflow-hidden rounded-2xl shadow-2xl relative flex-shrink-0 border border-[#20070e]/15 group"
              style={{ perspective: '1000px', WebkitPerspective: '1000px' }}
            >
              <img
                src={activeBotm.imageUrl || '/images/red_rising.jpg'}
                alt={activeBotm.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/images/red_rising.jpg';
                }}
                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/40 via-white/10 to-transparent pointer-events-none" />
            </div>

            <div className="flex-1 space-y-5 text-center md:text-left">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c96a42] uppercase tracking-wider bg-[#c96a42]/10 px-3 py-1 rounded-full font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#c96a42] animate-pulse" />
                  Active Book of the Month
                </span>
                <h3 className="text-2xl sm:text-4xl font-display text-[#20070e] font-bold leading-tight">
                  {activeBotm.title}
                </h3>
                <p className="text-sm font-semibold text-[#c96a42] font-serif italic">by {activeBotm.author}</p>
              </div>

              <p className="text-sm md:text-base text-[#120308]/80 font-serif italic leading-relaxed max-w-xl">
                &ldquo;
                {activeBotm.teaser ||
                  'A magnificent masterwork handpicked by the community editors. Available for checkout and discussions across all physical chapters.'}
                &rdquo;
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-4">
                <Link
                  href="/discussion"
                  className="w-full sm:w-auto bg-[#20070e] hover:bg-[#120308] text-[#FBF7EE] px-8 py-3.5 uppercase tracking-widest text-xs font-bold transition-all shadow-md rounded-xl inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 active:scale-95 cursor-pointer font-sans"
                >
                  <span>Enter Discussion &amp; Reviews</span>
                  <ArrowRight size={14} />
                </Link>

                <span className="text-xs text-[#120308]/60 font-serif italic">
                  Read synchronously with members across Northern Nigeria.
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Chapter Divider 3 */}
      <div className="flex items-center justify-center gap-4 py-8 text-[#c96a42]/35 bg-[#120308]">
        <div className="w-16 h-px bg-white/10" />
        <span className="text-sm font-serif text-[#F2A98A]">❦</span>
        <div className="w-16 h-px bg-white/10" />
      </div>

      {/* Block 3: The Scribe's Desk */}
      <section className="py-24 px-6 md:px-8 bg-[#120308] text-[#FBF7EE] border-b border-white/10 relative overflow-hidden">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={stagger}
          className="max-w-7xl mx-auto space-y-14"
        >
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-[#F2A98A] uppercase tracking-[0.25em] font-mono font-bold text-xs block">
              The Peer Review Circle
            </span>
            <h2 className="text-3xl md:text-5xl font-display text-[#FBF7EE] font-bold tracking-tight">
              Writers&apos; Village &amp; Active Prompts
            </h2>
            <p className="text-sm md:text-base text-[#FBF7EE]/70 font-serif leading-relaxed">
              Every week, Northern Nigerian scribes launch anonymous story islands into our single-blind Page Pirate
              quest. Queue your draft before Saturday 8:00 PM WAT.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <motion.div
              variants={glideUp}
              className="lg:col-span-5 bg-gradient-to-br from-[#20070e] via-[#2A0B14] to-[#120308] border border-[#c96a42]/30 p-8 md:p-10 rounded-3xl shadow-xl flex flex-col justify-between space-y-6"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <span className="text-[#F2A98A] text-xs font-mono font-bold uppercase tracking-widest flex items-center gap-2">
                    <Feather size={14} className="text-[#c96a42]" />
                    Weekly Pirate Quest
                  </span>
                  <span className="text-[10px] bg-white/10 border border-white/10 text-[#FBF7EE] px-3 py-1 rounded-full uppercase tracking-wider font-mono">
                    Saturday Drops
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display text-[#FBF7EE] font-bold leading-tight">
                  The Scribe&apos;s Sanctuary
                </h3>

                <p className="text-sm text-[#FBF7EE]/80 font-serif leading-relaxed">
                  Submit prose or verse under a pen name. Our 3-part treasure compass turns peer reading into an
                  adventure, while shareable Broadsheet Cards let you bring friends aboard.
                </p>

                <div className="space-y-2 pt-2 text-xs font-sans text-[#FBF7EE]/75">
                  <div className="flex items-center gap-2">
                    <span className="text-[#c96a42] font-bold">•</span>
                    <span>Anonymous Island Quest (Single-Blind)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#c96a42] font-bold">•</span>
                    <span>Earn 10 Leaves per helpful treasure note</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#c96a42] font-bold">•</span>
                    <span>Top laureates inducted into the permanent Anthology</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <Link
                  href="/village"
                  className="w-full bg-[#c96a42] hover:bg-[#e07a5f] text-[#120308] py-3.5 px-6 rounded-xl uppercase tracking-widest text-xs font-bold transition-all shadow-md inline-flex items-center justify-center gap-3 hover:-translate-y-0.5 active:scale-95 cursor-pointer font-sans"
                >
                  <span>Enter Writers&apos; Village</span>
                  <ArrowRight size={14} />
                </Link>
                <div className="mt-3 text-center">
                  <Link
                    href="/patron"
                    className="text-[11px] font-serif italic text-[#F2A98A]/80 hover:text-[#F2A98A] underline underline-offset-4 transition-colors"
                  >
                    Support emerging voices via the Literary Fund →
                  </Link>
                </div>
              </div>
            </motion.div>

            <div className="lg:col-span-7">
              <motion.div
                variants={glideUp}
                className="bg-gradient-to-br from-[#1E110A] to-[#14060c] border border-[#c96a42]/30 p-7 sm:p-9 rounded-3xl shadow-xl flex flex-col justify-between space-y-6 relative overflow-hidden h-full"
              >
                <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#F2A98A]/10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-[#c96a42]/15 blur-3xl pointer-events-none" />

                <div className="space-y-4 relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                    <span className="text-[10px] font-mono font-bold text-[#F2A98A] bg-[#F2A98A]/10 border border-[#F2A98A]/20 px-3.5 py-1 rounded-full uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles size={11} className="text-[#F2A98A]" />
                      Weekly Writing Prompt
                    </span>
                    <span className="text-xs text-[#FBF7EE]/60 font-serif italic">
                      Stories, Prose &amp; Poetry Welcome
                    </span>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-6 sm:p-7 rounded-2xl relative">
                    <span className="text-4xl sm:text-5xl font-serif text-[#F2A98A]/35 leading-none block -mb-2">
                      &ldquo;
                    </span>
                    <p className="text-base sm:text-xl text-[#FBF7EE] font-serif italic leading-relaxed">
                      {promptText}
                    </p>
                    <div className="w-12 h-0.5 bg-[#c96a42]/40 rounded-full mt-4" />
                  </div>

                  <p className="text-xs text-[#FBF7EE]/75 font-sans leading-relaxed">
                    Write however this prompt moves you. Let the theme guide you into a short story, flash prose, or a
                    poem — then launch your island into The Page Pirate quest &amp; share with friends.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 relative z-10">
                  <Link
                    href={`/village?redirect=${encodeURIComponent('/dashboard/write?type=story')}`}
                    className="w-full bg-[#F2A98A] hover:bg-white text-[#120308] text-center font-sans font-bold text-xs py-3.5 px-4 rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-2 active:scale-95 shadow-sm"
                  >
                    <Feather size={14} />
                    <span>Draft as Story / Prose</span>
                    <ArrowRight size={13} />
                  </Link>

                  <Link
                    href={`/village?redirect=${encodeURIComponent('/dashboard/write?type=poem')}`}
                    className="w-full bg-[#c96a42] hover:bg-white text-[#120308] text-center font-sans font-bold text-xs py-3.5 px-4 rounded-xl uppercase tracking-wider transition-all flex items-center justify-center gap-2 active:scale-95 shadow-sm"
                  >
                    <BookOpen size={14} />
                    <span>Compose as Poem</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>
    </>
  );
}
