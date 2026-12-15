'use client';

import { useState } from 'react';
import Link from 'next/link';
import ZodiacShareModal from './ZodiacShareModal';
import { SOUNDSCAPES } from '../../lib/soundscapesData';
import { ARCHETYPES } from '../../lib/archetypesData';
import { exportNatalChartPoster } from '../../lib/zodiac/natalChartPoster';

export default function NatalChartCard({ chartResult, onRetake }) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeMobileTriadTab, setActiveMobileTriadTab] = useState('sun');

  const {
    sunSign,
    moonSign,
    risingSign,
    isCusp,
    cuspSignName,
    chosenElement,
    chosenRealm,
    chosenHouse,
    chosenMedium,
  } = chartResult;

  const matchingSoundscape = SOUNDSCAPES.find((s) => sunSign.soundscapes?.includes(s.id)) || SOUNDSCAPES[0];
  const matchingArchetypeKeys = sunSign.archetypeMatches || ['marathon', 'mood'];
  const matchedArchetypes = matchingArchetypeKeys.map((k) => ARCHETYPES[k]).filter(Boolean);

  const handleDownloadChart = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await exportNatalChartPoster(chartResult);
    } catch (err) {
      console.error('Zodiac poster generation failed:', err);
      alert('Failed to download chart poster. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-10 animate-fade-in pb-16">

      {/* Share Modal */}
      {isShareModalOpen && (
        <ZodiacShareModal chartResult={chartResult} onClose={() => setIsShareModalOpen(false)} />
      )}

      {/* MAIN NATAL CHART CARD */}
      <div 
        className="bg-gradient-to-b from-[#1c060e] via-[#100206] to-[#080103] rounded-3xl p-6 sm:p-10 border-2 border-[#F2A98A]/35 shadow-2xl space-y-10 relative overflow-hidden"
      >
        
        {/* Top Decorative Celestial Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#c96a42]/15 blur-3xl rounded-full pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-4 relative">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#5c1a2e]/40 border border-[#F2A98A]/25 text-[#F2A98A] text-xs font-bold uppercase tracking-wider">
            ✨ Official Literary Natal Chart
          </div>

          <h2 className="text-3xl sm:text-5xl font-serif font-bold text-cream tracking-tight leading-tight">
            {isCusp ? cuspSignName : `The ${sunSign.name}`}
          </h2>

          <p className="text-lg italic text-[#F2A98A]/90 max-w-xl mx-auto font-serif">
            "{sunSign.tagline}"
          </p>
        </div>

        {/* CELESTIAL TRINITY AT-A-GLANCE BAR */}
        <div className="bg-black/50 border border-[#F2A98A]/25 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-[#F2A98A] text-sm">✦</span>
            <span className="text-[#F2A98A] font-bold uppercase tracking-wider">Celestial Trinity:</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-6 flex-wrap">
            <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-xl border border-white/5">
              <span>☀️</span>
              <span className="text-cream font-bold">Sun: The {sunSign.name}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-xl border border-white/5">
              <span>🌙</span>
              <span className="text-cream/90">Moon: The {moonSign.name}</span>
            </div>
            <div className="flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-xl border border-white/5">
              <span>⬆️</span>
              <span className="text-cream/90">Rising: The {risingSign.name}</span>
            </div>
          </div>
        </div>

        {/* MOBILE SEGMENTED TAB SWITCHER (< md) */}
        <div className="flex md:hidden items-center justify-center p-1.5 bg-black/60 border border-white/10 rounded-2xl gap-1">
          <button
            onClick={() => setActiveMobileTriadTab('sun')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeMobileTriadTab === 'sun'
                ? 'bg-gradient-to-r from-[#5C1A2E] to-[#7A2040] text-cream shadow-md border border-[#F2A98A]/40'
                : 'text-cream/60 hover:text-cream'
            }`}
          >
            <span>☀️</span>
            <span>Sun</span>
          </button>
          <button
            onClick={() => setActiveMobileTriadTab('moon')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeMobileTriadTab === 'moon'
                ? 'bg-[#2C1A0E] text-[#F2A98A] shadow-md border border-[#F2A98A]/40'
                : 'text-cream/60 hover:text-cream'
            }`}
          >
            <span>🌙</span>
            <span>Moon</span>
          </button>
          <button
            onClick={() => setActiveMobileTriadTab('rising')}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeMobileTriadTab === 'rising'
                ? 'bg-[#2C1A0E] text-[#F2A98A] shadow-md border border-[#F2A98A]/40'
                : 'text-cream/60 hover:text-cream'
            }`}
          >
            <span>⬆️</span>
            <span>Rising</span>
          </button>
        </div>

        {/* ASTROLOGICAL TRIAD (Sun, Moon, Rising) - Tight, Gorgeous Tarot Proportions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          
          {/* SUN SIGN (Primary Essence) */}
          <div className={`${activeMobileTriadTab === 'sun' ? 'flex' : 'hidden md:flex'} bg-[#FFF5EC] rounded-2xl border-2 border-[#C5A059] text-[#2C1A0E] overflow-hidden shadow-2xl flex-col justify-between transform md:-translate-y-2 relative`}>
            <div className="p-4 bg-gradient-to-r from-[#5C1A2E] to-[#7A2040] text-cream flex items-center justify-between">
              <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-amber-200">
                ☀️ Book Sun (Primary)
              </span>
              <span className="text-xl">{sunSign.emoji}</span>
            </div>

            {/* Visual Artwork */}
            {sunSign.image && (
              <div className="w-full aspect-[4/3] overflow-hidden bg-black relative border-b border-[#2C1A0E]/15">
                <img
                  src={sunSign.image}
                  alt={sunSign.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            
            <div className="p-6 space-y-3 flex-grow flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="text-2xl font-serif font-bold text-[#5C1A2E]">
                  The {sunSign.name}
                </h3>
                <p className="text-[11px] text-[#2C1A0E]/60 font-mono font-bold uppercase tracking-wider">
                  Primary Essence • Official Identity
                </p>
                <p className="text-sm text-[#2C1A0E]/85 leading-relaxed font-serif pt-1">
                  {sunSign.description}
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-[#2C1A0E]/10 flex items-center justify-between text-xs font-mono text-[#5C1A2E]">
                <span className="font-bold">✨ Core Power:</span>
                <span className="italic font-serif truncate max-w-[170px]">{sunSign.superpower}</span>
              </div>
            </div>
          </div>

          {/* MOON SIGN (Inner Driver) */}
          <div className={`${activeMobileTriadTab === 'moon' ? 'flex' : 'hidden md:flex'} bg-[#FFF5EC] rounded-2xl border border-[#2C1A0E]/15 text-[#2C1A0E] overflow-hidden shadow-xl flex-col justify-between`}>
            <div className="p-4 bg-[#2C1A0E] text-cream flex items-center justify-between">
              <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#F2A98A]">
                🌙 Book Moon
              </span>
              <span className="text-xl">{moonSign.emoji}</span>
            </div>

            {/* Visual Artwork */}
            {moonSign.image && (
              <div className="w-full aspect-[4/3] overflow-hidden bg-black relative border-b border-[#2C1A0E]/15">
                <img
                  src={moonSign.image}
                  alt={moonSign.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            
            <div className="p-6 space-y-3 flex-grow flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="text-2xl font-serif font-bold text-[#5C1A2E]">
                  The {moonSign.name}
                </h3>
                <p className="text-[11px] text-[#2C1A0E]/60 font-mono font-bold uppercase tracking-wider">
                  Inner Driver • {chosenElement} Driven
                </p>
                <p className="text-sm text-[#2C1A0E]/85 leading-relaxed font-serif pt-1">
                  {moonSign.description}
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-[#2C1A0E]/10 flex items-center justify-between text-xs font-mono text-[#2C1A0E]/70">
                <span className="font-bold">Element:</span>
                <span className="font-serif italic font-bold text-[#C96A42]">{chosenElement}</span>
              </div>
            </div>
          </div>

          {/* RISING SIGN (Reading Persona) */}
          <div className={`${activeMobileTriadTab === 'rising' ? 'flex' : 'hidden md:flex'} bg-[#FFF5EC] rounded-2xl border border-[#2C1A0E]/15 text-[#2C1A0E] overflow-hidden shadow-xl flex-col justify-between`}>
            <div className="p-4 bg-[#2C1A0E] text-cream flex items-center justify-between">
              <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-[#F2A98A]">
                ⬆️ Book Rising
              </span>
              <span className="text-xl">{risingSign.emoji}</span>
            </div>

            {/* Visual Artwork */}
            {risingSign.image && (
              <div className="w-full aspect-[4/3] overflow-hidden bg-black relative border-b border-[#2C1A0E]/15">
                <img
                  src={risingSign.image}
                  alt={risingSign.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            
            <div className="p-6 space-y-3 flex-grow flex flex-col justify-between">
              <div className="space-y-2">
                <h3 className="text-2xl font-serif font-bold text-[#5C1A2E]">
                  The {risingSign.name}
                </h3>
                <p className="text-[11px] text-[#2C1A0E]/60 font-mono font-bold uppercase tracking-wider">
                  Reading Persona • Inhabits {chosenRealm}
                </p>
                <p className="text-sm text-[#2C1A0E]/85 leading-relaxed font-serif pt-1">
                  {risingSign.description}
                </p>
              </div>

              <div className="pt-4 mt-2 border-t border-[#2C1A0E]/10 flex items-center justify-between text-xs font-mono text-[#2C1A0E]/70">
                <span className="font-bold">Realm:</span>
                <span className="font-serif italic font-bold text-[#C96A42]">{chosenRealm}</span>
              </div>
            </div>
          </div>

        </div>

        {/* TRINITY INTERPLAY SYNTHESIS */}
        <div className="bg-gradient-to-r from-[#5c1a2e]/30 via-black/40 to-[#c96a42]/20 border border-[#F2A98A]/25 rounded-2xl p-5 text-center sm:text-left space-y-2">
          <div className="text-xs font-mono font-bold text-[#F2A98A] uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1.5">
            <span>✨</span>
            <span>Trinity Interplay Synthesis</span>
          </div>
          <p className="font-serif italic text-sm text-cream/90 leading-relaxed">
            Your literary core burns as <strong>The {sunSign.name}</strong>, navigating stories through {chosenElement} emotion as <strong>The {moonSign.name}</strong>, while greeting new literary horizons in {chosenRealm} as <strong>The {risingSign.name}</strong>. A rare, poetic harmony of devotion and curiosity.
          </p>
        </div>

        {/* CHART DETAILS TALISMAN BADGES */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 bg-black/40 rounded-2xl border border-[#F2A98A]/20 text-center text-xs font-mono">
          <div className="space-y-1 p-2 rounded-xl bg-white/5 border border-white/5">
            <span className="text-cream/55 uppercase tracking-wider text-[10px] block">Book Element</span>
            <p className="text-sm font-bold text-[#F2A98A]">{chosenElement}</p>
          </div>
          <div className="space-y-1 p-2 rounded-xl bg-white/5 border border-white/5">
            <span className="text-cream/55 uppercase tracking-wider text-[10px] block">Book Realm</span>
            <p className="text-sm font-bold text-[#F2A98A]">{chosenRealm}</p>
          </div>
          <div className="space-y-1 p-2 rounded-xl bg-white/5 border border-white/5">
            <span className="text-cream/55 uppercase tracking-wider text-[10px] block">Story House</span>
            <p className="text-sm font-bold text-[#F2A98A]">{chosenHouse}</p>
          </div>
          <div className="space-y-1 p-2 rounded-xl bg-white/5 border border-white/5">
            <span className="text-cream/55 uppercase tracking-wider text-[10px] block">Story Medium</span>
            <p className="text-sm font-bold text-[#F2A98A]">{chosenMedium}</p>
          </div>
        </div>

        {/* SUPERPOWER & KRYPTONITE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl bg-[#FFF5EC] border border-[#2C1A0E]/15 text-[#2C1A0E] space-y-2 shadow-md">
            <span className="text-xs font-mono font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
              ⚡ Literary Superpower
            </span>
            <p className="text-sm leading-relaxed font-serif italic font-medium">
              "{sunSign.superpower}"
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#FFF5EC] border border-[#2C1A0E]/15 text-[#2C1A0E] space-y-2 shadow-md">
            <span className="text-xs font-mono font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
              🥀 Literary Kryptonite
            </span>
            <p className="text-sm leading-relaxed font-serif italic font-medium">
              "{sunSign.kryptonite}"
            </p>
          </div>
        </div>

        {/* MATCHING SOUNDSCAPE BRIDGE */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#5c1a2e]/40 via-[#c96a42]/15 to-[#120308] border border-[#F2A98A]/25 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-xs font-mono font-bold text-[#F2A98A] uppercase tracking-wider">
              🎧 Curated Reading Soundscape Match
            </div>
            <h4 className="text-xl font-serif font-bold text-cream flex items-center justify-center sm:justify-start gap-2">
              <span>{matchingSoundscape.emoji}</span>
              <span>{matchingSoundscape.title}</span>
            </h4>
            <p className="text-xs text-cream/70 font-serif italic">{matchingSoundscape.vibe}</p>
          </div>

          <Link
            href={`/soundscapes#${matchingSoundscape.id}`}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#5c1a2e] to-[#c96a42] hover:from-[#7a2040] hover:to-[#e07a5f] text-cream font-bold text-sm shadow-md transition-all hover:scale-105 active:scale-95 shrink-0"
          >
            Press Play on Spotify 🎵
          </Link>
        </div>

        {/* MATCHING ARCHETYPES */}
        {matchedArchetypes.length > 0 && (
          <div className="space-y-4">
            <h4 className="text-xs font-mono font-bold text-[#F2A98A] uppercase tracking-wider">
              🎭 Your Matching Reader Archetypes
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {matchedArchetypes.slice(0, 2).map((arch) => (
                <Link
                  key={arch.id}
                  href={`/archetype#${arch.id}`}
                  className="p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-white/10 hover:border-[#F2A98A]/50 transition-all flex items-center gap-4 group"
                >
                  <div className="w-14 h-18 rounded-xl overflow-hidden bg-black shrink-0 border border-white/10">
                    <img
                      src={arch.image}
                      alt={arch.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <div>
                    <h5 className="text-base font-serif font-bold text-cream group-hover:text-[#F2A98A] transition-colors flex items-center gap-1.5">
                      <span>{arch.emoji}</span>
                      <span>{arch.name}</span>
                    </h5>
                    <p className="text-xs text-cream/70 italic font-serif mt-0.5 line-clamp-1">
                      "{arch.tagline}"
                    </p>
                    <span className="text-[11px] font-mono text-[#F2A98A]/80 mt-1 inline-block">
                      View Archetype Poster →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6 border-t border-white/10">
          <button
            type="button"
            onClick={handleDownloadChart}
            disabled={isDownloading}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-[#5c1a2e] to-[#c96a42] hover:from-[#7a2040] hover:to-[#e07a5f] text-cream font-bold text-base shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <span>{isDownloading ? 'Composing High-Res Poster...' : 'Download Chart Poster'}</span>
            <span>📥</span>
          </button>

          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-900 border border-white/10 hover:bg-slate-800 text-cream/90 hover:text-cream text-base font-semibold transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
          >
            <span>Share Results</span>
            <span>📲</span>
          </button>

          <button
            type="button"
            onClick={onRetake}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-950 border border-white/10 hover:bg-slate-900 text-cream/70 hover:text-cream text-sm font-semibold transition-all cursor-pointer"
          >
            Retake Quiz 🔄
          </button>
        </div>

      </div>
    </div>
  );
}
