"use client";

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Volume2, Sparkles, ExternalLink, Music, Share2 } from 'lucide-react';
import { FaSpotify, FaYoutube } from 'react-icons/fa6';
import { PODCAST_SHOW, ARCHETYPE_TAG_COLORS } from '@/lib/podcastsData';

export default function PodcastHeroSpotlight({ activeEpisode, copiedLink, onShare }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.3 }}
      className="relative bg-gradient-to-b from-[#1c060d]/95 via-[#120308]/95 to-[#080104]/95 border border-[#F2A98A]/25 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.7)] backdrop-blur-2xl overflow-hidden group"
    >
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-[#c96a42]/15 rounded-full blur-3xl pointer-events-none group-hover:bg-[#c96a42]/25 transition-all duration-700" />
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-[#5c1a2e]/30 rounded-full blur-3xl pointer-events-none" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5c1a2e]/60 border border-[#F2A98A]/30 text-[#F2A98A] text-xs font-mono font-bold uppercase tracking-wider">
              <Sparkles size={13} />
              <span>Featured Show</span>
            </span>
            <span className="text-xs font-mono text-cream/50">
              • {activeEpisode.duration} • {activeEpisode.releaseDate}
            </span>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-cream leading-tight">
              {activeEpisode.title}
            </h2>
            <p className="text-sm sm:text-base font-serif italic text-[#F2A98A]/90">
              {activeEpisode.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#050002]/60 border border-white/5 max-w-md">
            <img
              src={PODCAST_SHOW.coverImage}
              alt={PODCAST_SHOW.host}
              className="w-12 h-12 rounded-xl object-cover border border-[#F2A98A]/30 shadow-md"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-serif font-bold text-cream text-sm">{PODCAST_SHOW.host}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#c96a42]/30 text-[#F2A98A] font-mono font-bold">
                  Host
                </span>
              </div>
              <p className="text-[11px] text-cream/60 font-sans">{PODCAST_SHOW.hostRole}</p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-cream/80 leading-relaxed font-serif">
            &ldquo;{activeEpisode.description}&rdquo;
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            {activeEpisode.archetypes?.map((arch) => (
              <span
                key={arch}
                className={`text-xs font-mono font-bold px-3 py-1 rounded-full border ${
                  ARCHETYPE_TAG_COLORS[arch] || 'bg-white/5 border-white/10 text-cream/80'
                }`}
              >
                ✦ {arch}
              </span>
            ))}

            {activeEpisode.soundscapePairing && (
              <Link
                href={`/soundscapes#${activeEpisode.soundscapePairing.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#c96a42]/20 hover:bg-[#c96a42]/35 border border-[#c96a42]/40 text-[#F2A98A] transition-colors"
                title="Listen with ambient soundscape"
              >
                <Music size={12} />
                <span>
                  Ambient: {activeEpisode.soundscapePairing.title} {activeEpisode.soundscapePairing.emoji}
                </span>
              </Link>
            )}
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <a
              href={activeEpisode.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-black font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <FaSpotify size={16} />
              <span>Listen on Spotify</span>
            </a>

            <a
              href={PODCAST_SHOW.socials.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-cream text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
            >
              <FaYoutube size={15} className="text-[#FF0000]" />
              <span>YouTube</span>
            </a>

            <button
              onClick={onShare}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-cream text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
              title="Copy share link"
            >
              <Share2 size={14} />
              <span>{copiedLink ? 'Link Copied!' : 'Share'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-[#050002]/80 p-2.5 rounded-2xl border border-[#F2A98A]/25 shadow-2xl overflow-hidden relative">
            <div className="flex items-center justify-between px-3 py-2 text-xs font-mono text-cream/60 border-b border-white/5 mb-2">
              <span className="flex items-center gap-1.5 text-[#F2A98A] font-bold">
                <Volume2 size={14} className="animate-pulse" />
                <span>Now Streaming</span>
              </span>
              <span className="text-[10px] uppercase tracking-wider text-cream/40">Official Player</span>
            </div>

            <iframe
              key={activeEpisode.id}
              src={activeEpisode.spotifyEmbedUrl || PODCAST_SHOW.spotifyEmbedUrl}
              width="100%"
              height="352"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              loading="lazy"
              className="rounded-xl w-full bg-[#120308]"
              style={{ borderRadius: '12px', minHeight: '352px' }}
              title={activeEpisode.title}
            />

            <div className="pt-2.5 flex items-center justify-between text-[10px] text-cream/50 font-mono">
              <span>Powered by Spotify</span>
              <div className="flex items-center gap-2">
                <a
                  href={activeEpisode.spotifyUrl || PODCAST_SHOW.socials.spotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#1DB954] flex items-center gap-1 transition-colors underline"
                >
                  Open on App <ExternalLink size={10} />
                </a>
                <span>•</span>
                <a
                  href={PODCAST_SHOW.socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-red-400 flex items-center gap-1 transition-colors underline"
                >
                  YouTube <ExternalLink size={10} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
