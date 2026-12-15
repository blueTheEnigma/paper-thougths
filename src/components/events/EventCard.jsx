"use client";

import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  Award,
  Users,
  CheckCircle2,
  Loader2,
  Radio,
  QrCode,
} from 'lucide-react';

function getDefaultCover(type) {
  if (type === 'townhall') return '/images/gatherings/townhall.jpg';
  if (type === 'book_banter') return '/images/gatherings/book_banter.jpg';
  if (type === 'botm_review') return '/images/gatherings/botm_review.jpg';
  return '/images/gatherings/townhall.jpg';
}

function formatEventDate(dateStr) {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr + 'T00:00:00');
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

function formatEventTime(timeStr) {
  if (!timeStr) return '8:15 PM';
  try {
    const parts = timeStr.split(':');
    if (parts.length >= 2) {
      let hour = parseInt(parts[0], 10);
      const minute = parts[1];
      const ampm = hour >= 12 ? 'PM' : 'AM';
      hour = hour % 12 || 12;
      return `${hour}:${minute} ${ampm}`;
    }
  } catch {
    // Fallback
  }
  return timeStr;
}

export default function EventCard({
  gathering,
  index,
  rsvpLoadingId,
  onSelectModal,
  onRsvp,
}) {
  const isLive = gathering.status === 'live';
  const isTownhall = gathering.gatheringType === 'townhall';
  const isXSpaces = gathering.gatheringType === 'book_banter';
  const isBotm = gathering.gatheringType === 'botm_review';
  const coverImg = gathering.coverUrl || getDefaultCover(gathering.gatheringType);

  const hosts = [
    ...(gathering.moderatorName
      ? [
          {
            name: gathering.moderatorName,
            avatarUrl: gathering.moderatorAvatarUrl,
            lkid: gathering.moderatorLkid,
            bio: gathering.moderatorBio,
          },
        ]
      : []),
    ...(Array.isArray(gathering.coHosts) ? gathering.coHosts : []),
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.35 }}
      className={`group relative rounded-2xl sm:rounded-3xl flex flex-col bg-white overflow-hidden transition-all duration-300 shadow-xs hover:shadow-xl ${
        isLive
          ? 'border-2 border-[#c96a42] ring-3 ring-[#F2A98A]/30'
          : 'border border-black/8 hover:border-[#c96a42]/35'
      }`}
    >
      <div className="aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden relative bg-[#20070e]/5 border-b border-black/5">
        <img
          src={coverImg}
          alt={gathering.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider bg-[#20070e]/85 text-[#FBF7EE] backdrop-blur-xs shadow-xs border border-white/10">
          {isTownhall ? '🏛️ Townhall' : isXSpaces ? '🎙️ X Spaces' : isBotm ? '📖 BOTM' : '📍 Chapter'}
        </div>

        {isLive && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[8px] sm:text-[10px] font-bold uppercase tracking-widest bg-red-600 text-white shadow-md animate-pulse flex items-center gap-1">
            <Radio size={10} className="animate-spin" /> LIVE
          </div>
        )}

        {!isLive && gathering.firstHeraldName && (
          <div className="absolute top-2 right-2 sm:top-3 sm:right-3 px-2 py-0.5 rounded-full text-[8px] sm:text-[10px] font-bold bg-[#c96a42] text-white shadow-xs flex items-center gap-1">
            <span>📯</span> Herald
          </div>
        )}
      </div>

      <div className="p-3 sm:p-5 flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#c96a42] mb-1">
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              {formatEventDate(gathering.eventDate)}
            </span>
            <span className="text-black/20">•</span>
            <span className="flex items-center gap-1">
              <Clock size={11} />
              {formatEventTime(gathering.startTime)} WAT
            </span>
          </div>

          {hosts.length > 0 && (
            <div
              onClick={() => onSelectModal(gathering)}
              className="flex items-center gap-1.5 mb-1.5 py-0.5 px-2 rounded-lg bg-[#20070e]/5 hover:bg-[#20070e]/10 border border-[#c96a42]/15 w-fit max-w-full cursor-pointer transition-colors"
              title="Click to view Host Circle profile"
            >
              {hosts.length > 1 ? (
                <div className="flex -space-x-1.5 overflow-hidden shrink-0">
                  {hosts.slice(0, 3).map((h, idx) =>
                    h.avatarUrl ? (
                      <img
                        key={idx}
                        src={h.avatarUrl}
                        alt={h.name}
                        className="inline-block w-3.5 h-3.5 rounded-full ring-1 ring-[#FBF7EE] object-cover"
                      />
                    ) : (
                      <div
                        key={idx}
                        className="inline-block w-3.5 h-3.5 rounded-full bg-[#20070e] text-[#FBF7EE] ring-1 ring-[#FBF7EE] text-[6px] font-bold flex items-center justify-center"
                      >
                        {h.name?.charAt(0) || 'H'}
                      </div>
                    )
                  )}
                </div>
              ) : hosts[0].avatarUrl ? (
                <img
                  src={hosts[0].avatarUrl}
                  alt={hosts[0].name}
                  className="w-3.5 h-3.5 rounded-full object-cover border border-[#c96a42]/40 shrink-0"
                />
              ) : (
                <div className="w-3.5 h-3.5 rounded-full bg-[#20070e] text-[#FBF7EE] flex items-center justify-center text-[7px] font-bold shrink-0">
                  {hosts[0].name?.charAt(0) || 'H'}
                </div>
              )}
              <span className="text-[9px] sm:text-[10px] font-bold text-[#20070e] truncate">
                <span className="text-[#c96a42]">🎙️</span>{' '}
                {hosts.length > 1 ? `Host Circle (${hosts.length})` : hosts[0].name}
              </span>
              {hosts.length === 1 && hosts[0].lkid && (
                <span className="text-[8px] font-mono font-bold text-[#c96a42] bg-[#c96a42]/10 px-1 rounded shrink-0 hidden xs:inline">
                  {hosts[0].lkid}
                </span>
              )}
            </div>
          )}

          <h2
            onClick={() => onSelectModal(gathering)}
            className="text-xs sm:text-base md:text-lg font-display text-[#20070e] leading-snug line-clamp-2 mb-1 group-hover:text-[#c96a42] transition-colors cursor-pointer"
          >
            {gathering.title}
          </h2>

          <div className="flex items-center gap-1 text-[10px] sm:text-xs font-semibold text-[#120308]/60 mb-2 truncate">
            <MapPin size={11} className="text-[#c96a42] shrink-0" />
            <span className="truncate">{gathering.venueName || (isXSpaces ? 'X Spaces' : 'Google Meet')}</span>
            {gathering.chapterName && <span className="text-[#c96a42] font-bold">({gathering.chapterName})</span>}
          </div>

          {gathering.description && (
            <p className="text-[10px] sm:text-xs text-[#120308]/70 leading-relaxed font-serif line-clamp-2 mb-3 hidden sm:block">
              {gathering.description}
            </p>
          )}

          {gathering.firstHeraldName && (
            <div className="mb-3 p-2 sm:p-2.5 rounded-xl bg-[#FBF7EE] border border-[#c96a42]/20 flex items-center justify-between gap-1 text-[9px] sm:text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs shrink-0">📯</span>
                <div className="truncate">
                  <span className="font-bold text-[#20070e] block truncate">Herald: {gathering.firstHeraldName}</span>
                </div>
              </div>
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-[#c96a42]/10 text-[#c96a42] shrink-0">
                +15L
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 sm:pt-3 border-t border-black/5 flex items-center justify-between gap-1.5 sm:gap-2 mt-auto">
          <div className="text-[9px] sm:text-xs font-bold text-[#120308]/50 flex items-center gap-1 shrink-0">
            <Users size={11} className="text-[#c96a42]" />
            <span>{gathering.rsvpCount || 0}</span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            {isLive ? (
              <a
                href={`/checkin?gatheringId=${gathering.id}`}
                className="px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-[#c96a42] text-white font-bold text-[10px] sm:text-xs flex items-center gap-1 hover:bg-[#20070e] transition-colors shadow-xs"
              >
                <QrCode size={12} /> <span className="hidden xs:inline">Check In</span>
              </a>
            ) : gathering.hasRsvped ? (
              <div className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl bg-[#20070e]/8 text-[#20070e] font-bold text-[10px] sm:text-xs flex items-center gap-1 border border-[#20070e]/15">
                <CheckCircle2 size={11} className="text-[#c96a42]" /> Pledged
              </div>
            ) : (
              <button
                onClick={() => onRsvp(gathering)}
                disabled={rsvpLoadingId === gathering.id}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-[#20070e] text-[#FBF7EE] font-bold text-[10px] sm:text-xs flex items-center gap-1 hover:bg-[#120308] transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {rsvpLoadingId === gathering.id ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <>
                    <Award size={12} className="text-[#F2A98A]" />
                    <span>RSVP</span>
                  </>
                )}
              </button>
            )}

            {gathering.meetUrl && (
              <a
                href={gathering.meetUrl}
                target="_blank"
                rel="noreferrer"
                title="Open Link"
                className="p-1.5 sm:p-2 rounded-xl border border-black/10 hover:border-[#c96a42] text-[#120308]/60 hover:text-[#20070e] transition-colors shrink-0"
              >
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
