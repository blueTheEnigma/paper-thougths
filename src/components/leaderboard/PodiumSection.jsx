"use client";

import Link from 'next/link';
import PanguinAvatar from '@/components/PanguinAvatar';

export function EditorialCard({ title, name, blurb, badge }) {
  return (
    <div className="bg-white/80 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-[#20070e]/15 shadow-xs flex flex-col justify-between space-y-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase font-bold text-[#c96a42]">{title}</span>
          <span className="bg-[#20070e]/5 text-[#20070e] text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border border-[#20070e]/10">
            {badge}
          </span>
        </div>
        <h4 className="font-display font-bold text-base text-[#20070e]">{name}</h4>
      </div>
      <p className="text-xs text-[#120308]/70 font-serif italic leading-relaxed line-clamp-3">
        &ldquo;{blurb}&rdquo;
      </p>
    </div>
  );
}

export default function PodiumSection({
  title,
  subtitle,
  icon: Icon,
  iconColor,
  badgeIcon,
  items,
  metricLabel,
  isReviewer = false,
  currentUserId,
}) {
  const top3 = items.slice(0, 3);
  const runnersUp = items.slice(3, 8);

  const podiumOrder = [];
  if (top3[1]) podiumOrder.push({ ...top3[1], podiumSlot: 'second' });
  if (top3[0]) podiumOrder.push({ ...top3[0], podiumSlot: 'first' });
  if (top3[2]) podiumOrder.push({ ...top3[2], podiumSlot: 'third' });

  return (
    <div className="space-y-4 bg-white/60 backdrop-blur-md p-6 rounded-3xl border border-[#20070e]/10 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#20070e]/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-[#20070e]/5 rounded-xl border border-[#20070e]/10">
            <Icon size={18} className={iconColor} />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#20070e]">{title}</h3>
            <p className="text-xs text-[#120308]/60 font-serif italic">{subtitle}</p>
          </div>
        </div>

        <div className="text-xs font-mono font-bold text-emerald-800 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 self-start sm:self-auto flex items-center gap-1.5">
          <span>🏴‍☠️ Treasure Bounties</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-12 px-4 text-center bg-white/40 rounded-2xl border border-dashed border-[#20070e]/15">
          <Icon size={32} className={`mx-auto mb-3 opacity-30 ${iconColor}`} />
          <h4 className="font-display font-bold text-sm text-[#20070e]">The Laurels Await Your Quill</h4>
          <p className="text-xs text-[#120308]/60 font-serif italic max-w-md mx-auto mt-1">
            {isReviewer
              ? 'No islands have been charted yet in this cycle. Sail into The Page Pirate to fill your Treasure Chest and claim Captain of the Paper Ship!'
              : 'No manuscripts have been submitted yet for this stream. Respond to the weekly prompt to lead the podium!'}
          </p>
          <div className="mt-4">
            <Link
              href={isReviewer ? '/dashboard/review' : '/dashboard/write'}
              className="inline-flex items-center gap-1.5 text-xs font-mono font-bold bg-[#20070e] text-[#FAF7F0] px-4 py-2 rounded-xl hover:bg-[#3d111d] transition-colors"
            >
              <span>{isReviewer ? 'Sail to The Page Pirate →' : 'Write Manuscript →'}</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {podiumOrder.map((scribe) => {
            const isFirst = scribe.podiumSlot === 'first';
            const isSecond = scribe.podiumSlot === 'second';
            const isUser = currentUserId && scribe.id === currentUserId;

            return (
              <div
                key={scribe.id}
                className={`relative rounded-2xl p-5 flex flex-col justify-between transition-all ${
                  isFirst
                    ? 'bg-gradient-to-b from-amber-500/15 via-white to-amber-500/5 border-2 border-amber-500/40 shadow-md md:-translate-y-2'
                    : isSecond
                      ? 'bg-white/80 border border-[#c96a42]/30 shadow-xs'
                      : 'bg-white/80 border border-[#20070e]/15 shadow-xs'
                } ${isUser ? 'ring-2 ring-[#c96a42]' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/5">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                    <span>
                      {isFirst ? '👑 Captain of the Paper Ship' : isSecond ? '🥈 First Mate' : '🥉 Master Navigator'}
                    </span>
                  </div>
                  <div className="bg-[#20070e] text-[#F2A98A] font-mono font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-xs border border-[#F2A98A]/30">
                    {scribe.laurelPrize ||
                      (isFirst ? '+150 🍃 • +2.0 🪙' : isSecond ? '+100 🍃 • +1.2 🪙' : '+50 🍃 • +0.8 🪙')}
                  </div>
                </div>

                <div className="py-4 flex items-center gap-3.5">
                  <PanguinAvatar
                    lifetimeLeaves={scribe.lifetimeLeaves || 0}
                    avatarUrl={scribe.avatarUrl}
                    variant="compact"
                    archetype={scribe.archetype}
                    foundingBadge={scribe.foundingBadge}
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#20070e] truncate flex items-center gap-1.5">
                      <span>{scribe.name}</span>
                      {isUser && (
                        <span className="text-[9px] bg-[#c96a42] text-white px-1.5 py-0.2 rounded font-mono flex-shrink-0">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#120308]/60 font-serif italic truncate">
                      {scribe.archetype || 'Sanctuary Scribe'}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-black/5 flex items-center justify-between text-xs font-mono">
                  {isReviewer ? (
                    <div className="space-y-0.5">
                      <div className="text-[#20070e] font-bold">
                        {scribe.helpfulCount} {metricLabel}
                      </div>
                      <div className="text-[10px] text-[#120308]/50">{scribe.totalReviews} total notes</div>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      <div className="text-[#20070e] font-bold">
                        {scribe.submissionsCount} {metricLabel}
                      </div>
                      <div className="text-[10px] text-[#120308]/50">Submitted in cycle</div>
                    </div>
                  )}

                  {!isReviewer && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        scribe.hasFullStreak
                          ? 'bg-amber-500/15 text-amber-900 border border-amber-500/30'
                          : 'bg-black/5 text-[#120308]/60'
                      }`}
                    >
                      {badgeIcon} {scribe.streak}/4 Streak
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {runnersUp.length > 0 && (
        <div className="pt-2">
          <div className="text-[11px] font-mono text-[#120308]/50 uppercase tracking-wider mb-2 font-bold">
            Chasing the Laurels (#4 – #{3 + runnersUp.length}):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
            {runnersUp.map((runner) => (
              <div
                key={runner.id}
                className="bg-white/60 p-2.5 rounded-xl border border-black/5 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="font-mono text-[#120308]/40 text-[11px] font-bold">#{runner.rank}</span>
                  <span className="font-bold text-[#20070e] truncate">
                    {(runner.name || 'Scribe').split(' ')[0]}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#120308]/70 flex-shrink-0">
                  {isReviewer ? `${runner.helpfulCount} helpful` : `${runner.submissionsCount} works`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
