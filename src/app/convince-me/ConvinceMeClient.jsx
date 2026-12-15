"use client";

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence } from 'framer-motion';
import { Flame, Plus, Search, BookOpen, X, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { VIBE_TAGS, downloadPitchCard } from '@/lib/convince-me/pitchCardExport';
import PitchCard from '@/components/convince-me/PitchCard';
import CreatePitchModal from '@/components/convince-me/CreatePitchModal';
import PitchDetailModal from '@/components/convince-me/PitchDetailModal';
import TipLeavesModal from '@/components/convince-me/TipLeavesModal';

export default function ConvinceMeClient({ currentUser }) {
  const [mounted, setMounted] = useState(false);
  const [pitches, setPitches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedVibe, setSelectedVibe] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('top');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPitchForDetail, setSelectedPitchForDetail] = useState(null);

  // Create Pitch Form State
  const [formBookTitle, setFormBookTitle] = useState('');
  const [formBookAuthor, setFormBookAuthor] = useState('');
  const [formHookLine, setFormHookLine] = useState('');
  const [formAftertaste, setFormAftertaste] = useState('');
  const [formKillerQuote, setFormKillerQuote] = useState('');
  const [formSelectedVibes, setFormSelectedVibes] = useState([]);
  const [submittingPitch, setSubmittingPitch] = useState(false);
  const [pitchError, setPitchError] = useState(null);

  // Detail Modal Notes State
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');
  const [notePenName, setNotePenName] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [noteError, setNoteError] = useState(null);

  // Local Pledge Overrides & Leaf Tipping
  const [pledgeOverrides, setPledgeOverrides] = useState({});
  const [tippingPitch, setTippingPitch] = useState(null);
  const [tipAmount, setTipAmount] = useState(3);
  const [submittingTip, setSubmittingTip] = useState(false);
  const [tipError, setTipError] = useState(null);
  const [userLeavesBalance, setUserLeavesBalance] = useState(currentUser?.spendableLeaves || 0);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock Body Scroll when any Modal is open (Watchdog Pillar 3)
  useEffect(() => {
    const isAnyModalOpen = showCreateModal || selectedPitchForDetail || tippingPitch;
    if (isAnyModalOpen) {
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
    }
  }, [showCreateModal, selectedPitchForDetail, tippingPitch]);

  const fetchPitches = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedVibe !== 'All') params.set('vibe', selectedVibe);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      params.set('sort', sortMode);

      const res = await fetch(`/api/pitches?${params.toString()}`);
      const data = await res.json();
      if (data.success) setPitches(data.pitches || []);
    } catch (err) {
      console.error('Failed to load book pitches:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedVibe, searchQuery, sortMode]);

  useEffect(() => {
    fetchPitches();
  }, [fetchPitches]);

  useEffect(() => {
    if (selectedPitchForDetail) {
      setLoadingNotes(true);
      setNoteError(null);
      fetch(`/api/pitches/${selectedPitchForDetail.id}/notes`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) setNotes(data.notes || []);
        })
        .catch((err) => console.error('Failed to load pitch notes:', err))
        .finally(() => setLoadingNotes(false));
    } else {
      setNotes([]);
    }
  }, [selectedPitchForDetail]);

  const handleVote = async (pitch, voteType, e) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (!currentUser) {
      alert('Please sign in to vote on pitches and add convinced books to your TBR shelf!');
      return;
    }

    const currentVote =
      pledgeOverrides[pitch.id]?.userVote !== undefined
        ? pledgeOverrides[pitch.id].userVote
        : pitch.userVote || (pitch.userPledged ? 'convinced' : null);

    const currentConvinced =
      pledgeOverrides[pitch.id]?.convincedCount !== undefined
        ? pledgeOverrides[pitch.id].convincedCount
        : pitch.convincedCount !== undefined
          ? pitch.convincedCount
          : pitch.pledgeCount || 0;

    const currentConfused =
      pledgeOverrides[pitch.id]?.confusedCount !== undefined
        ? pledgeOverrides[pitch.id].confusedCount
        : pitch.confusedCount || 0;

    let nextVote = null;
    let nextConvinced = currentConvinced;
    let nextConfused = currentConfused;

    if (currentVote === voteType) {
      nextVote = null;
      if (voteType === 'convinced') nextConvinced = Math.max(0, currentConvinced - 1);
      if (voteType === 'confused') nextConfused = Math.max(0, currentConfused - 1);
    } else {
      if (currentVote === 'convinced') nextConvinced = Math.max(0, currentConvinced - 1);
      if (currentVote === 'confused') nextConfused = Math.max(0, currentConfused - 1);
      nextVote = voteType;
      if (voteType === 'convinced') nextConvinced += 1;
      if (voteType === 'confused') nextConfused += 1;
    }

    setPledgeOverrides((prev) => ({
      ...prev,
      [pitch.id]: {
        userVote: nextVote,
        userPledged: nextVote === 'convinced',
        convincedCount: nextConvinced,
        confusedCount: nextConfused,
        pledgeCount: nextConvinced,
      },
    }));

    if (nextVote === 'convinced') {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#c96a42', '#F2A98A', '#20070e'],
      });
    }

    try {
      const res = await fetch(`/api/pitches/${pitch.id}/pledge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voteType }),
      });
      const data = await res.json();
      if (data.success) {
        setPledgeOverrides((prev) => ({
          ...prev,
          [pitch.id]: {
            userVote: data.userVote,
            userPledged: data.userPledged,
            convincedCount: data.convincedCount,
            confusedCount: data.confusedCount,
            pledgeCount: data.pledgeCount,
          },
        }));
      }
    } catch (err) {
      console.error('Vote failed:', err);
      setPledgeOverrides((prev) => ({
        ...prev,
        [pitch.id]: {
          userVote: currentVote,
          userPledged: currentVote === 'convinced',
          convincedCount: currentConvinced,
          confusedCount: currentConfused,
          pledgeCount: currentConvinced,
        },
      }));
    }
  };

  const handleTipLeaves = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please sign in to gift leaves.');
      return;
    }
    if (!tippingPitch) return;
    if (tipAmount <= 0) {
      setTipError('Please enter at least 1 leaf to gift.');
      return;
    }
    if (tipAmount > userLeavesBalance) {
      setTipError(`You only have ${userLeavesBalance} spendable leaves.`);
      return;
    }

    setSubmittingTip(true);
    setTipError(null);

    try {
      const res = await fetch(`/api/pitches/${tippingPitch.id}/tip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: tipAmount }),
      });
      const data = await res.json();
      if (data.success) {
        setUserLeavesBalance(data.newBalance);
        confetti({
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#22c55e', '#c96a42', '#F2A98A'],
        });
        setTippingPitch(null);
      } else {
        setTipError(data.error || 'Failed to gift leaves.');
      }
    } catch (err) {
      setTipError(err.message || 'Network error gifting leaves.');
    } finally {
      setSubmittingTip(false);
    }
  };

  const handleCreatePitch = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please sign in to pitch books.');
      return;
    }
    if (!formBookTitle.trim() || !formBookAuthor.trim() || !formHookLine.trim() || !formAftertaste.trim()) {
      setPitchError('Please fill in the book title, author, hook line, and emotional aftertaste.');
      return;
    }

    setSubmittingPitch(true);
    setPitchError(null);

    try {
      const res = await fetch('/api/pitches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: formBookTitle.trim(),
          bookAuthor: formBookAuthor.trim(),
          hookLine: formHookLine.trim(),
          aftertaste: formAftertaste.trim(),
          killerQuote: formKillerQuote.trim() || null,
          vibeTags: formSelectedVibes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowCreateModal(false);
        setFormBookTitle('');
        setFormBookAuthor('');
        setFormHookLine('');
        setFormAftertaste('');
        setFormKillerQuote('');
        setFormSelectedVibes([]);
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#F2A98A', '#5C1A2E', '#C96A42'],
        });
        fetchPitches();
      } else {
        setPitchError(data.error || 'Failed to publish pitch.');
      }
    } catch {
      setPitchError('Network error while publishing pitch.');
    } finally {
      setSubmittingPitch(false);
    }
  };

  const handlePostNote = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('Please sign in to join the pitch debate.');
      return;
    }
    if (!newNoteText.trim() || !selectedPitchForDetail) return;

    setSubmittingNote(true);
    setNoteError(null);

    try {
      const res = await fetch(`/api/pitches/${selectedPitchForDetail.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newNoteText.trim(),
          penName: notePenName.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNotes((prev) => [...prev, data.note]);
        setNewNoteText('');
        setPitches((prev) =>
          prev.map((p) => (p.id === selectedPitchForDetail.id ? { ...p, commentCount: data.commentCount } : p))
        );
      } else {
        setNoteError(data.error || 'Failed to post note.');
      }
    } catch {
      setNoteError('Network error while posting note.');
    } finally {
      setSubmittingNote(false);
    }
  };

  const toggleFormVibe = (tag) => {
    if (formSelectedVibes.includes(tag)) {
      setFormSelectedVibes((prev) => prev.filter((t) => t !== tag));
    } else if (formSelectedVibes.length < 4) {
      setFormSelectedVibes((prev) => [...prev, tag]);
    }
  };

  const openTipModal = (pitch) => {
    setTippingPitch(pitch);
    setTipAmount(3);
    setTipError(null);
  };

  return (
    <main className="min-h-screen bg-cream pt-20 sm:pt-24 pb-12 sm:pb-16 px-4 sm:px-6 md:px-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-accent/10 rounded-full blur-[110px] pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-burgundy/5 rounded-full blur-[110px] pointer-events-none -z-10" />

      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Navigation & Header */}
        <div className="space-y-3">
          <Link
            href="/village"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-burgundy uppercase tracking-widest hover:text-accent transition-colors"
          >
            <ArrowLeft size={16} /> Writers&rsquo; Village Hub
          </Link>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-3 border-b border-sage/15 pb-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-[10px] font-bold text-accent uppercase tracking-widest">
                <Flame size={12} className="text-accent" />
                <span>The Convince-Me Salon</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-display font-extrabold text-burgundy tracking-tight">
                Book Pitch Arena
              </h1>
              <p className="text-xs sm:text-sm text-ink/70 font-serif leading-relaxed">
                Pitch your literary obsessions. Tap 🍃 <strong>&ldquo;I&rsquo;m Convinced!&rdquo;</strong> to pledge and automatically add books to your personal TBR Shelf. The #1 book each cycle is crowned the Community Book of the Month!
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  if (!currentUser) {
                    alert('Please sign in to pitch a book!');
                    return;
                  }
                  setShowCreateModal(true);
                }}
                className="bg-accent hover:bg-burgundy text-burgundy hover:text-cream px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Plus size={14} />
                <span>Pitch a Book (+10 Leaves)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by book title, author, hook, or pitcher..."
                className="w-full bg-white border border-sage/20 rounded-xl py-2 pl-9 pr-4 text-xs font-medium text-ink placeholder-ink/35 focus:outline-none focus:border-burgundy shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex items-center rounded-xl bg-white/70 border border-sage/15 p-0.5">
              <button
                onClick={() => setSortMode('top')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  sortMode === 'top' ? 'bg-burgundy text-cream shadow-sm' : 'text-ink/60 hover:text-ink'
                }`}
              >
                🔥 Top Convinced
              </button>
              <button
                onClick={() => setSortMode('recent')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  sortMode === 'recent' ? 'bg-burgundy text-cream shadow-sm' : 'text-ink/60 hover:text-ink'
                }`}
              >
                ✨ Newest
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-ink/50 bg-white/70 border border-sage/15 px-3 py-2 rounded-xl">
              <span>{pitches.length} Pitches in Arena</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
            {VIBE_TAGS.map((vibe) => (
              <button
                key={vibe}
                onClick={() => setSelectedVibe(vibe)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  selectedVibe === vibe
                    ? 'bg-accent text-cream shadow-sm'
                    : 'bg-white text-ink/65 border border-sage/15 hover:border-accent/40'
                }`}
              >
                {vibe}
              </button>
            ))}
          </div>
        </div>

        {/* Pitch Arena Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white/50 border border-sage/15 rounded-2xl p-5 h-56 animate-pulse" />
            ))}
          </div>
        ) : pitches.length === 0 ? (
          <div className="py-16 text-center bg-white/40 border border-dashed border-sage/30 rounded-2xl max-w-lg mx-auto p-6 space-y-3">
            <BookOpen className="opacity-20 mx-auto text-accent" size={40} />
            <div className="space-y-1">
              <h3 className="font-display font-bold text-lg text-burgundy">The Arena Awaits Your Passion</h3>
              <p className="text-xs text-ink/60 font-serif leading-relaxed">
                {searchQuery || selectedVibe !== 'All'
                  ? 'No book pitches match your search filters. Try clearing your search.'
                  : 'Be the first to pitch a book and convince the entire clubhouse to read it!'}
              </p>
            </div>
            {!searchQuery && selectedVibe === 'All' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-accent hover:bg-burgundy text-burgundy hover:text-cream px-4 py-2 rounded-xl text-xs font-bold transition-all uppercase tracking-wider cursor-pointer"
              >
                Submit First Pitch (+10 Leaves)
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {pitches.map((pitch, idx) => (
              <PitchCard
                key={pitch.id}
                pitch={pitch}
                idx={idx}
                sortMode={sortMode}
                override={pledgeOverrides[pitch.id]}
                onSelect={setSelectedPitchForDetail}
                onVote={handleVote}
                onOpenTip={openTipModal}
              />
            ))}
          </div>
        )}
      </div>

      {/* Portaled Modals */}
      {mounted && typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showCreateModal && (
            <CreatePitchModal
              formBookTitle={formBookTitle}
              setFormBookTitle={setFormBookTitle}
              formBookAuthor={formBookAuthor}
              setFormBookAuthor={setFormBookAuthor}
              formHookLine={formHookLine}
              setFormHookLine={setFormHookLine}
              formAftertaste={formAftertaste}
              setFormAftertaste={setFormAftertaste}
              formKillerQuote={formKillerQuote}
              setFormKillerQuote={setFormKillerQuote}
              formSelectedVibes={formSelectedVibes}
              toggleFormVibe={toggleFormVibe}
              submittingPitch={submittingPitch}
              pitchError={pitchError}
              onSubmit={handleCreatePitch}
              onClose={() => setShowCreateModal(false)}
            />
          )}
          {selectedPitchForDetail && (
            <PitchDetailModal
              pitch={selectedPitchForDetail}
              currentUser={currentUser}
              override={pledgeOverrides[selectedPitchForDetail.id]}
              notes={notes}
              loadingNotes={loadingNotes}
              notePenName={notePenName}
              setNotePenName={setNotePenName}
              newNoteText={newNoteText}
              setNewNoteText={setNewNoteText}
              submittingNote={submittingNote}
              noteError={noteError}
              onVote={handleVote}
              onOpenTip={openTipModal}
              onDownloadCard={downloadPitchCard}
              onPostNote={handlePostNote}
              onClose={() => setSelectedPitchForDetail(null)}
            />
          )}
          {tippingPitch && (
            <TipLeavesModal
              pitch={tippingPitch}
              userLeavesBalance={userLeavesBalance}
              tipAmount={tipAmount}
              setTipAmount={setTipAmount}
              submittingTip={submittingTip}
              tipError={tipError}
              onSubmit={handleTipLeaves}
              onClose={() => setTippingPitch(null)}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </main>
  );
}
