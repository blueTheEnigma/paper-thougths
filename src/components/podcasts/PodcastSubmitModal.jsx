"use client";

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, CheckCircle2, X } from 'lucide-react';

export default function PodcastSubmitModal({
  isOpen,
  formData,
  setFormData,
  isSubmitting,
  submissionSuccess,
  onSubmit,
  onClose,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollBarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [isOpen]);

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#140409] border border-[#F2A98A]/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative overflow-hidden"
          >
            <button
              onClick={onClose}
              className="absolute top-5 right-5 text-cream/40 hover:text-cream p-1.5 rounded-full hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            {submissionSuccess ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#1DB954]/20 border border-[#1DB954]/40 flex items-center justify-center mx-auto text-[#1DB954]">
                  <CheckCircle2 size={32} />
                </div>
                <div className="space-y-1">
                  <h4 className="text-2xl font-serif font-bold text-cream">Tale Received</h4>
                  <p className="text-xs font-serif text-cream/70 max-w-sm mx-auto leading-relaxed">
                    Thank you for sharing your spoken lore with Paper Thoughts. Our editorial guild will review your
                    submission and connect with you.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#5c1a2e] to-[#c96a42] text-cream font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Return to Sanctuary
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#F2A98A] font-bold">
                    The Storyteller&apos;s Portal
                  </span>
                  <h4 className="text-2xl font-serif font-bold text-cream">Submit Your Spoken Lore</h4>
                  <p className="text-xs text-cream/60">
                    Share your podcast or literary audio show to be featured on Paper Thoughts.
                  </p>
                </div>

                <div className="space-y-3.5 text-left">
                  <div>
                    <label className="block text-[11px] font-mono text-cream/70 mb-1">
                      Podcast / Show Title *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. LIFELORE or Midnight Pages"
                      value={formData.podcastName}
                      onChange={(e) => setFormData({ ...formData, podcastName: e.target.value })}
                      className="w-full bg-[#080104] border border-[#F2A98A]/20 focus:border-[#F2A98A]/60 rounded-xl px-3.5 py-2.5 text-xs text-cream placeholder-cream/30 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-mono text-cream/70 mb-1">
                        Creator / Host Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={formData.creatorName}
                        onChange={(e) => setFormData({ ...formData, creatorName: e.target.value })}
                        className="w-full bg-[#080104] border border-[#F2A98A]/20 focus:border-[#F2A98A]/60 rounded-xl px-3.5 py-2.5 text-xs text-cream placeholder-cream/30 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono text-cream/70 mb-1">Contact Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="you@email.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-[#080104] border border-[#F2A98A]/20 focus:border-[#F2A98A]/60 rounded-xl px-3.5 py-2.5 text-xs text-cream placeholder-cream/30 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-cream/70 mb-1">
                      Spotify Show or Episode Link *
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://open.spotify.com/show/..."
                      value={formData.spotifyLink}
                      onChange={(e) => setFormData({ ...formData, spotifyLink: e.target.value })}
                      className="w-full bg-[#080104] border border-[#F2A98A]/20 focus:border-[#F2A98A]/60 rounded-xl px-3.5 py-2.5 text-xs text-cream placeholder-cream/30 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-cream/70 mb-1">
                      Synopsis &amp; Literary Theme *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Tell us what stories you tell, the vibe, and what makes your lore special..."
                      value={formData.synopsis}
                      onChange={(e) => setFormData({ ...formData, synopsis: e.target.value })}
                      className="w-full bg-[#080104] border border-[#F2A98A]/20 focus:border-[#F2A98A]/60 rounded-xl px-3.5 py-2.5 text-xs text-cream placeholder-cream/30 focus:outline-none resize-none"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#5c1a2e] to-[#c96a42] hover:from-[#7a2040] hover:to-[#e07a5f] text-cream font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <span>Transmitting Lore...</span>
                    ) : (
                      <>
                        <span>Submit for Curation</span>
                        <Send size={13} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
