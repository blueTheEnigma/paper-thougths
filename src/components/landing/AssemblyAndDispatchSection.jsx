"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, Send, Loader2, Calendar, MapPin, HeartHandshake } from 'lucide-react';

function formatGatheringDate(dateVal) {
  if (!dateVal) return 'This Weekend';
  const str = typeof dateVal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateVal) ? `${dateVal}T00:00:00` : dateVal;
  const d = new Date(str);
  if (isNaN(d.getTime())) return String(dateVal);
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function AssemblyAndDispatchSection({
  nextGathering,
  glideUp,
  newsletterEmail,
  setNewsletterEmail,
  newsletterLoading,
  newsletterStatus,
  onNewsletterSubmit,
}) {
  return (
    <section className="py-24 px-6 md:px-8 bg-[#FBF7EE] relative">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={glideUp}
        className="max-w-6xl mx-auto space-y-12"
      >
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <span className="text-[#c96a42] uppercase tracking-[0.25em] font-mono font-bold text-xs block">
            Physical &amp; Virtual Fellowship
          </span>
          <h2 className="text-3xl md:text-5xl font-display text-[#20070e] font-bold tracking-tight">
            The Assembly
          </h2>
        </div>

        {nextGathering ? (
          <div className="bg-[#FAF5EE] border border-[#20070e]/15 rounded-3xl p-6 sm:p-10 shadow-xl overflow-hidden flex flex-col md:flex-row gap-8 items-center">
            <div className="w-full md:w-80 aspect-[16/10] md:aspect-[4/3] rounded-2xl overflow-hidden shadow-md border border-[#20070e]/15 shrink-0 bg-black/5 relative">
              <img
                src={nextGathering.coverUrl || '/images/gatherings/townhall.jpg'}
                alt={nextGathering.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 bg-[#20070e]/85 backdrop-blur-md text-[#FBF7EE] text-[9px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                Upcoming Gathering
              </div>
            </div>

            <div className="flex-1 space-y-4 text-center md:text-left">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs font-mono text-[#c96a42] font-semibold">
                  <span className="flex items-center gap-1">
                    <Calendar size={13} />
                    {formatGatheringDate(nextGathering.eventDate)}
                  </span>
                  <span>•</span>
                  <span>{nextGathering.startTime ? nextGathering.startTime.slice(0, 5) : '20:15'} WAT</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={13} />
                    {nextGathering.venueName || 'Google Meet'}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display text-[#20070e] font-bold leading-tight">
                  {nextGathering.title}
                </h3>
              </div>

              {nextGathering.description && (
                <p className="text-xs sm:text-sm text-[#120308]/75 font-serif leading-relaxed line-clamp-2 max-w-xl">
                  {nextGathering.description}
                </p>
              )}

              {(nextGathering.moderatorName || (nextGathering.coHosts && nextGathering.coHosts.length > 0)) && (
                <div className="pt-1 flex items-center justify-center md:justify-start gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#120308]/50">Host Circle:</span>
                  <div className="flex items-center -space-x-1.5">
                    {nextGathering.moderatorAvatarUrl ? (
                      <img
                        src={nextGathering.moderatorAvatarUrl}
                        alt={nextGathering.moderatorName}
                        className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-xs"
                        title={`Lead Host: ${nextGathering.moderatorName}`}
                      />
                    ) : (
                      <span className="w-6 h-6 rounded-full bg-[#c96a42] text-[#FBF7EE] text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-xs">
                        {nextGathering.moderatorName?.charAt(0) || 'H'}
                      </span>
                    )}
                    {(nextGathering.coHosts || []).map((ch, i) =>
                      ch.avatarUrl ? (
                        <img
                          key={i}
                          src={ch.avatarUrl}
                          alt={ch.name}
                          className="w-6 h-6 rounded-full object-cover border-2 border-white shadow-xs"
                          title={`Co-Host: ${ch.name}`}
                        />
                      ) : (
                        <span
                          key={i}
                          className="w-6 h-6 rounded-full bg-[#20070e] text-[#FBF7EE] text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-xs"
                        >
                          {ch.name?.charAt(0) || 'C'}
                        </span>
                      )
                    )}
                  </div>
                  <span className="text-xs font-serif italic text-[#20070e]/80 pl-1">
                    {nextGathering.moderatorName}
                    {(nextGathering.coHosts || []).length > 0 &&
                      ` & ${nextGathering.coHosts.length} co-host${nextGathering.coHosts.length > 1 ? 's' : ''}`}
                  </span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-4">
                <Link
                  href="/events"
                  className="bg-[#20070e] hover:bg-[#120308] text-[#FBF7EE] px-8 py-3.5 uppercase tracking-widest text-xs font-bold transition-all shadow-md rounded-xl inline-flex items-center gap-3 hover:-translate-y-0.5 active:scale-95 font-sans"
                >
                  <span>RSVP &amp; Join Table</span>
                  <ArrowRight size={14} />
                </Link>

                <span className="text-xs font-mono text-[#120308]/50">
                  {nextGathering.rsvpCount || 0} RSVPs logged
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#FAF5EE] border border-[#20070e]/15 rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4">
            <Calendar size={28} className="mx-auto text-[#c96a42]" />
            <h3 className="text-xl font-display font-bold text-[#20070e]">Next Gathering Inscribing</h3>
            <p className="text-xs text-[#120308]/70 font-serif leading-relaxed">
              The chapter moderators are finalising this weekend&apos;s session agenda. Check the calendar for updates.
            </p>
            <Link
              href="/events"
              className="inline-block bg-[#20070e] text-[#FBF7EE] px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              View Full Calendar
            </Link>
          </div>
        )}

        {/* Literary Patronage Strip */}
        <div className="bg-gradient-to-r from-[#20070e] via-[#2f0a15] to-[#20070e] text-[#FBF7EE] rounded-3xl p-6 sm:p-9 border border-[#c96a42]/30 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#c96a42]/15 blur-3xl pointer-events-none" />
          <div className="space-y-2 max-w-2xl relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2A98A]/10 border border-[#F2A98A]/25 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#F2A98A]">
              <HeartHandshake size={12} />
              <span>The Paper Thoughts Literary Fund</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-display font-bold text-[#FBF7EE] leading-snug">
              Back Emerging African Writers — No Account Needed
            </h3>
            <p className="text-xs sm:text-sm text-[#FBF7EE]/75 font-serif leading-relaxed">
              Visiting as a friend of the craft? You can gift Naira directly via Paystack or sponsor Paper Leaves
              bundles toward community prizes, printed anthologies, and book vouchers—anonymously or inscribed on the
              Wall of Patrons.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2.5 shrink-0 relative z-10 w-full md:w-auto">
            <Link
              href="/patron"
              className="bg-[#c96a42] hover:bg-[#e07a5f] text-[#120308] px-7 py-3.5 rounded-xl text-xs font-sans font-bold uppercase tracking-widest transition-all shadow-md inline-flex items-center justify-center gap-2.5 hover:-translate-y-0.5 active:scale-95"
            >
              <span>Support as a Patron</span>
              <ArrowRight size={14} />
            </Link>
            <Link
              href="/village/gallery"
              className="text-[11px] font-serif italic text-[#F2A98A]/85 hover:text-[#FBF7EE] underline underline-offset-4 text-center transition-colors"
            >
              Or read &amp; tip writers in the Living Salon →
            </Link>
          </div>
        </div>

        {/* The Weekly Dispatch */}
        <div className="max-w-2xl mx-auto text-center space-y-6 pt-10 border-t border-[#20070e]/10">
          <div className="space-y-1.5">
            <span className="text-[#c96a42] uppercase tracking-[0.25em] font-mono font-bold text-xs block">
              Stay in the Loop
            </span>
            <h3 className="text-2xl sm:text-3xl font-display text-[#20070e] font-bold">Join The Weekly Dispatch</h3>
            <p className="text-xs sm:text-sm text-[#120308]/70 max-w-md mx-auto font-serif leading-relaxed">
              Weekly prompt releases, curated book arrivals, and city meetup alerts. No spam. Ever.
            </p>
          </div>

          <form onSubmit={onNewsletterSubmit} className="max-w-md mx-auto space-y-2">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                disabled={newsletterLoading}
                placeholder="Enter your email address..."
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="flex-1 bg-white border border-[#20070e]/20 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-[#c96a42] text-[#20070e] placeholder-[#20070e]/40 font-serif"
              />
              <button
                type="submit"
                disabled={newsletterLoading}
                className="bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] font-sans font-bold text-xs uppercase tracking-widest px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-md active:scale-95 shrink-0"
              >
                {newsletterLoading ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Inking...</span>
                  </>
                ) : (
                  <>
                    <span>Subscribe</span>
                    <Send size={12} />
                  </>
                )}
              </button>
            </div>

            {newsletterStatus && (
              <p
                className={`text-xs font-bold pt-1 ${
                  newsletterStatus.type === 'success' ? 'text-[#c96a42]' : 'text-red-600'
                }`}
              >
                {newsletterStatus.message}
              </p>
            )}
          </form>
        </div>
      </motion.div>
    </section>
  );
}
