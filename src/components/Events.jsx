"use client";

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import EventCard from '@/components/events/EventCard';
import GuestRsvpModal from '@/components/events/GuestRsvpModal';

export default function Events() {
  const [gatherings, setGatherings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('upcoming');
  const [rsvpLoadingId, setRsvpLoadingId] = useState(null);
  const [modalGathering, setModalGathering] = useState(null);
  const [guestFormData, setGuestFormData] = useState({ name: '', email: '', whatsapp: '', lkId: '' });
  const [toastMessage, setToastMessage] = useState(null);

  const fetchGatherings = useCallback(async (filterMode = 'upcoming', allowFallback = false) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/gatherings?filter=${filterMode}`);
      const data = await res.json();
      if (data.success && data.gatherings) {
        if (allowFallback && filterMode === 'upcoming' && data.gatherings.length === 0) {
          const pastRes = await fetch('/api/gatherings?filter=past');
          const pastData = await pastRes.json();
          if (pastData.success && pastData.gatherings?.length > 0) {
            setTimeFilter('past');
            setGatherings(pastData.gatherings);
            return;
          }
        }
        setGatherings(data.gatherings);
      }
    } catch (err) {
      console.error('Failed to fetch gatherings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGatherings('upcoming', true);
  }, [fetchGatherings]);

  const triggerLaurelConfetti = () => {
    const end = Date.now() + 3000;
    const colors = ['#c96a42', '#20070e', '#F2A98A', '#e6c594'];
    (function frame() {
      confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0 }, colors });
      confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1 }, colors });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  };

  const handleRsvp = async (gathering) => {
    setRsvpLoadingId(gathering.id);
    try {
      const res = await fetch(`/api/gatherings/${gathering.id}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(guestFormData),
      });
      const data = await res.json();

      if (data.success) {
        if (data.isFirstHerald) {
          triggerLaurelConfetti();
          setToastMessage({
            title: '📯 THE FIRST HERALD!',
            description: 'You were the first to pledge attendance! +15 Leaves have been inscribed into your ledger.',
            type: 'herald',
          });
        } else {
          setToastMessage({
            title: '✦ Attendance Pledged',
            description: data.message || 'Your seat at the table is reserved.',
            type: 'success',
          });
        }
        setModalGathering(null);
        setGuestFormData({ name: '', email: '', whatsapp: '', lkId: '' });
        await fetchGatherings(timeFilter, false);
      } else if (data.error && data.error.includes('Unauthorized')) {
        setModalGathering(gathering);
      } else {
        setToastMessage({
          title: 'RSVP Notice',
          description: data.error || 'Unable to complete RSVP',
          type: 'error',
        });
      }
    } catch {
      setToastMessage({
        title: 'Connection Error',
        description: 'Could not reach the Sanctuary servers',
        type: 'error',
      });
    } finally {
      setRsvpLoadingId(null);
    }
  };

  const filteredGatherings = gatherings.filter((g) => {
    if (activeFilter === 'all') return true;
    return g.gatheringType === activeFilter;
  });

  return (
    <section
      id="events"
      className="w-full px-3 sm:px-6 pb-20 md:pb-28 bg-[#FBF7EE] min-h-[75vh] overflow-x-hidden selection:bg-[#F2A98A]/30"
    >
      <div className="max-w-5xl mx-auto flex flex-col items-center">
        {/* Page Header */}
        <div className="w-full text-center mt-4 sm:mt-6 mb-6 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#20070e]/5 border border-[#20070e]/10 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#c96a42] mb-2 sm:mb-3">
            <Sparkles size={12} className="text-[#c96a42]" />
            Sanctuary Gatherings &amp; Townhalls
          </div>
          <h1 className="text-2xl sm:text-5xl md:text-6xl font-display text-[#20070e] mb-2 sm:mb-3 leading-tight tracking-tight">
            Upcoming Gatherings
          </h1>
          <p className="text-xs sm:text-base md:text-lg text-[#120308]/75 font-serif italic max-w-2xl mx-auto leading-relaxed px-2">
            Every Thursday at 8:15 PM WAT on Google Meet. Twice-monthly Sunday Book Banter on X Spaces at 3:00 PM. The
            first to scale the wall claims the <span className="font-semibold text-[#c96a42]">Corona Muralis</span>.
          </p>

          <div className="inline-flex items-center gap-1 bg-white/80 p-1 rounded-full border border-black/5 mt-4 shadow-2xs">
            {[
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Past Gatherings' },
            ].map((tf) => (
              <button
                key={tf.id}
                onClick={() => {
                  setTimeFilter(tf.id);
                  fetchGatherings(tf.id, false);
                }}
                className={`text-[10px] sm:text-xs font-bold px-3.5 py-1 rounded-full transition-all cursor-pointer ${
                  timeFilter === tf.id ? 'bg-[#c96a42] text-white shadow-xs' : 'text-[#120308]/60 hover:text-[#20070e]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-center flex-wrap gap-1.5 sm:gap-2 mt-5 sm:mt-7">
            {[
              { id: 'all', label: 'All' },
              { id: 'townhall', label: 'Townhall (Thu 8:15 PM)' },
              { id: 'book_banter', label: 'Book Banter (Sun 3 PM)' },
              { id: 'botm_review', label: 'BOTM Review' },
              { id: 'physical', label: 'Chapters' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id)}
                className={`text-[10px] sm:text-xs font-bold px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-[#20070e] text-[#FBF7EE] shadow-sm'
                    : 'bg-white/80 text-[#120308]/60 hover:text-[#20070e] border border-black/5 hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Responsive Grid */}
        <div className="w-full grid grid-cols-2 gap-3 sm:gap-6 md:gap-7">
          {loading ? (
            [...Array(4)].map((_, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl sm:rounded-3xl border border-black/5 overflow-hidden flex flex-col animate-pulse shadow-xs"
              >
                <div className="w-full aspect-[16/9] bg-black/5" />
                <div className="p-3 sm:p-5 space-y-2">
                  <div className="w-20 h-3 bg-black/5 rounded" />
                  <div className="w-3/4 h-5 bg-[#20070e]/10 rounded" />
                  <div className="w-1/2 h-3 bg-black/5 rounded" />
                  <div className="w-full h-8 bg-black/5 rounded-xl mt-3" />
                </div>
              </div>
            ))
          ) : filteredGatherings.length > 0 ? (
            filteredGatherings.map((gathering, index) => (
              <EventCard
                key={gathering.id}
                gathering={gathering}
                index={index}
                rsvpLoadingId={rsvpLoadingId}
                onSelectModal={setModalGathering}
                onRsvp={handleRsvp}
              />
            ))
          ) : (
            <div className="col-span-full text-center py-16 bg-white/70 rounded-3xl border border-dashed border-black/10 p-6">
              <span className="text-3xl block mb-2">📖</span>
              <p className="text-[#120308]/50 font-serif italic text-sm">No gatherings found for this category.</p>
            </div>
          )}
        </div>

        {/* Portaled Guest RSVP Modal */}
        <GuestRsvpModal
          modalGathering={modalGathering}
          guestFormData={guestFormData}
          setGuestFormData={setGuestFormData}
          rsvpLoadingId={rsvpLoadingId}
          onSubmit={handleRsvp}
          onClose={() => setModalGathering(null)}
        />

        {/* Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#20070e] text-[#FBF7EE] p-4 rounded-2xl shadow-2xl border border-[#c96a42]/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-[#F2A98A]">{toastMessage.title}</h4>
                  <p className="text-[11px] sm:text-xs text-[#FBF7EE]/80 mt-1 leading-relaxed font-serif">
                    {toastMessage.description}
                  </p>
                </div>
                <button
                  onClick={() => setToastMessage(null)}
                  className="text-[#FBF7EE]/40 hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-10 pt-6 border-t border-black/8 w-full text-center">
          <a
            href="/patron"
            className="inline-flex items-center gap-1.5 text-xs font-serif italic text-[#20070e]/70 hover:text-[#c96a42] transition-colors"
          >
            Want to sponsor upcoming readings or the community book fund?{' '}
            <span className="underline underline-offset-4 font-semibold">Visit Literary Patronage →</span>
          </a>
        </div>
      </div>
    </section>
  );
}
