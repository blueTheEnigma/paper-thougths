"use client";

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Sparkles, Loader2, X } from 'lucide-react';

export default function GuestRsvpModal({
  modalGathering,
  guestFormData,
  setGuestFormData,
  rsvpLoadingId,
  onSubmit,
  onClose,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!modalGathering) return;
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
  }, [modalGathering]);

  if (!mounted || typeof document === 'undefined' || !modalGathering) return null;

  const modalHosts = [
    ...(modalGathering.moderatorName
      ? [
          {
            name: modalGathering.moderatorName,
            avatarUrl: modalGathering.moderatorAvatarUrl,
            lkid: modalGathering.moderatorLkid,
            bio: modalGathering.moderatorBio,
          },
        ]
      : []),
    ...(Array.isArray(modalGathering.coHosts) ? modalGathering.coHosts : []),
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl p-5 sm:p-7 max-w-md w-full border border-[#20070e]/10 shadow-2xl relative max-h-[90vh] overflow-y-auto"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#120308]/40 hover:text-[#20070e] cursor-pointer"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-[#c96a42] mb-1.5">
          <Sparkles size={13} /> Pledge Attendance
        </div>
        <h3 className="text-xl sm:text-2xl font-display text-[#20070e] mb-1">Reserve Your Seat</h3>
        <p className="text-[11px] sm:text-xs text-[#120308]/60 mb-4 font-serif leading-relaxed">
          Enter your details or Lore Keeper ID to claim your seat for{' '}
          <span className="font-bold text-[#20070e]">{modalGathering.title}</span>.
        </p>

        {modalHosts.length > 0 && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FBF7EE] border border-[#c96a42]/25 space-y-3">
            <div className="flex items-center justify-between border-b border-[#20070e]/10 pb-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#c96a42] flex items-center gap-1.5">
                <span>🎙️</span> {modalHosts.length > 1 ? 'Unified Host Circle' : 'Session Anchor'}
              </span>
              <span className="text-[9px] text-[#120308]/50 font-serif italic">
                {modalHosts.length > 1 ? `${modalHosts.length} Co-Moderators` : 'Ritual Moderator'}
              </span>
            </div>

            <div className="space-y-2.5">
              {modalHosts.map((host, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  {host.avatarUrl ? (
                    <img
                      src={host.avatarUrl}
                      alt={host.name}
                      className="w-8 h-8 rounded-full object-cover border-2 border-[#c96a42]/30 shrink-0 mt-0.5"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#20070e] text-[#FBF7EE] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {host.name?.charAt(0) || 'H'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-[#20070e]">{host.name}</span>
                      {host.lkid && (
                        <span className="text-[9px] font-mono text-[#c96a42] bg-[#c96a42]/10 px-1.5 py-0.5 rounded font-bold">
                          {host.lkid}
                        </span>
                      )}
                    </div>
                    {host.bio && (
                      <p className="text-[10px] text-[#120308]/70 italic mt-0.5 font-serif leading-relaxed">
                        &ldquo;{host.bio}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(modalGathering);
          }}
          className="space-y-3.5 text-xs font-bold uppercase tracking-wider"
        >
          <div>
            <label className="block mb-1 text-[#120308]/70">Full Name</label>
            <input
              type="text"
              required
              value={guestFormData.name}
              onChange={(e) => setGuestFormData({ ...guestFormData, name: e.target.value })}
              placeholder="e.g. Zainab Aliyu"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 focus:border-[#c96a42] focus:outline-none text-xs normal-case"
            />
          </div>

          <div>
            <label className="block mb-1 text-[#120308]/70">Email Address</label>
            <input
              type="email"
              required
              value={guestFormData.email}
              onChange={(e) => setGuestFormData({ ...guestFormData, email: e.target.value })}
              placeholder="zainab@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 focus:border-[#c96a42] focus:outline-none text-xs normal-case"
            />
          </div>

          <div>
            <label className="block mb-1 text-[#120308]/70">WhatsApp / Phone Number</label>
            <input
              type="tel"
              required
              value={guestFormData.whatsapp}
              onChange={(e) => setGuestFormData({ ...guestFormData, whatsapp: e.target.value })}
              placeholder="e.g. 0803 123 4567"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 focus:border-[#c96a42] focus:outline-none text-xs normal-case"
            />
          </div>

          <div>
            <label className="block mb-1 text-[#120308]/70">Lore Keeper ID (Optional)</label>
            <input
              type="text"
              value={guestFormData.lkId}
              onChange={(e) => setGuestFormData({ ...guestFormData, lkId: e.target.value })}
              placeholder="LK-2026-..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 focus:border-[#c96a42] focus:outline-none text-xs uppercase font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={rsvpLoadingId === modalGathering.id}
            className="w-full py-3 rounded-xl bg-[#20070e] text-[#FBF7EE] font-bold text-xs uppercase tracking-widest hover:bg-[#120308] transition-colors shadow-md flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            {rsvpLoadingId === modalGathering.id ? <Loader2 size={15} className="animate-spin" /> : <>✦ Inscribe My Name</>}
          </button>
        </form>
      </motion.div>
    </div>,
    document.body
  );
}
