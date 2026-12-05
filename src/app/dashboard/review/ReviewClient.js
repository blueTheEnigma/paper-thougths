"use client";
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, MessageSquare, Flame, CheckCircle2, AlertCircle, 
  HelpCircle, Sparkles, BookOpen, Clock, PenTool, Check, Gift 
} from 'lucide-react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import SubtleCultureWhisper from '@/components/patron/SubtleCultureWhisper';

export default function ReviewClient() {
  // Navigation / Loading States
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState([]);
  const [error, setError] = useState(null);

  // Intent Intercept States
  const [mounted, setMounted] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [surveyReason, setSurveyReason] = useState(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (showSurveyModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [showSurveyModal]);
  
  // Manuscript Workspace States
  const [fetchingSubmission, setFetchingSubmission] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  
  // Critique Form States
  const [pacingRating, setPacingRating] = useState('');
  const [strengthsArray, setStrengthsArray] = useState([]);
  const [mirrorResponse, setMirrorResponse] = useState('');
  const [highwaterResponse, setHighwaterResponse] = useState('');
  const [pivotResponse, setPivotResponse] = useState('');
  const [tipAmount, setTipAmount] = useState(0);
  const [profile, setProfile] = useState(null);
  
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewResult, setReviewResult] = useState(null);

  // Differentiated Rubrics for Stories vs. Poetry
  const storyStrengthOptions = [
    { id: 'voice', label: 'Narrative Voice' },
    { id: 'dialogue', label: 'Dialogue & Subtext' },
    { id: 'world_building', label: 'World-Building' },
    { id: 'pacing', label: 'Narrative Pacing' },
    { id: 'emotional_impact', label: 'Emotional Resonance' },
    { id: 'character_dev', label: 'Character Arc' },
    { id: 'prose', label: 'Sentence Prose' },
    { id: 'theme', label: 'Theme & Moral Depth' }
  ];

  const poemStrengthOptions = [
    { id: 'musicality', label: 'Musicality & Meter' },
    { id: 'imagery', label: 'Sensory Imagery & Metaphor' },
    { id: 'line_breaks', label: 'Line Breaks & Enjambment' },
    { id: 'volta', label: 'The Volta (The Turn)' },
    { id: 'diction', label: 'Diction & Economy' },
    { id: 'stanza', label: 'Stanza Architecture' },
    { id: 'emotional_impact', label: 'Emotional Resonance' },
    { id: 'theme', label: 'Theme & Emotional Core' }
  ];

  const storyPacingOptions = [
    { id: 'rushed', label: 'Rushed' },
    { id: 'balanced', label: 'Balanced' },
    { id: 'dragging', label: 'Dragging' }
  ];

  const poemCadenceOptions = [
    { id: 'melodic', label: 'Lyrical / Melodic' },
    { id: 'staccato', label: 'Sharp / Staccato' },
    { id: 'measured', label: 'Measured / Slow' },
    { id: 'conversational', label: 'Freeform / Conversational' }
  ];

  // Load Queue of 3 blind cards
  const fetchQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/submissions');
      const data = await res.json();
      if (data.success) {
        setQueue(data.queue || []);
      } else {
        setError(data.error || 'Failed to fetch queue.');
      }
    } catch (err) {
      setError('A connection error occurred while loading the queue.');
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/me');
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
      }
    } catch (err) {
      console.error("Failed to fetch reviewer profile:", err);
    }
  };

  useEffect(() => {
    fetchQueue();
    fetchProfile();
  }, []);

  // Handle Card Click (Opens Click Survey Intercept Modal)
  const handleCardSelectionInitiated = (card) => {
    setSelectedCard(card);
    setShowSurveyModal(true);
    setSurveyReason(null);
  };

  // Submit Selection Intent Survey & Fetch Full Submission
  const handleSurveySubmit = async (reason) => {
    setSurveyReason(reason);
    setShowSurveyModal(false);
    setFetchingSubmission(true);

    try {
      // 1. Send PATCH to record intent
      await fetch('/api/submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId: selectedCard.id, reason })
      });

      // 2. Fetch full body of the submission
      const res = await fetch(`/api/submissions?id=${selectedCard.id}`);
      const data = await res.json();
      if (data.success && data.submission) {
        setSelectedSubmission(data.submission);
        setPacingRating('');
        setStrengthsArray([]);
        setMirrorResponse('');
        setHighwaterResponse('');
        setPivotResponse('');
      } else {
        setError(data.error || 'Failed to retrieve manuscript body.');
      }
    } catch (err) {
      setError('An error occurred while loading the manuscript.');
    } finally {
      setFetchingSubmission(false);
    }
  };

  // Toggle Strengths checkboxes
  const handleStrengthToggle = (id) => {
    if (strengthsArray.includes(id)) {
      setStrengthsArray(prev => prev.filter(item => item !== id));
    } else {
      setStrengthsArray(prev => [...prev, id]);
    }
  };

  // Word counter helper
  const countWords = (text) => {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  const mirrorWordCount = countWords(mirrorResponse);
  const highwaterWordCount = countWords(highwaterResponse);
  const pivotWordCount = countWords(pivotResponse);

  // Submit completed Peer Review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    
    const isPoem = (selectedSubmission?.genre || '').toLowerCase().includes('poem') || 
                   (selectedSubmission?.genre || '').toLowerCase() === 'poetry';

    // Explicit Validation Warnings for Users
    if (!pacingRating) {
      setError(isPoem ? "Please select a Cadence & Rhythm rating." : "Please select a Narrative Pacing rating.");
      return;
    }
    if (strengthsArray.length === 0) {
      setError("Please select at least one Standout Element.");
      return;
    }
    if (!mirrorResponse.trim()) {
      setError(isPoem ? "Please provide a Theme & Emotional Truth reflection." : "Please provide a Perception (Theme & Message) analysis.");
      return;
    }
    if (mirrorWordCount < 10) {
      setError(`${isPoem ? "The Theme reflection" : "The Perception (Theme) analysis"} must be at least 10 words (currently ${mirrorWordCount}/10 words).`);
      return;
    }
    if (!highwaterResponse.trim()) {
      setError(isPoem ? "Please quote a standout line or stanza (Highwater Mark)." : "Please provide a Climax (Standout Moment) analysis.");
      return;
    }
    if (highwaterWordCount < 10) {
      setError(`${isPoem ? "The Standout Line / Volta reflection" : "The Climax (Standout Moment) analysis"} must be at least 10 words (currently ${highwaterWordCount}/10 words).`);
      return;
    }
    if (!pivotResponse.trim()) {
      setError(isPoem ? "Please offer poetic craft feedback." : "Please provide Constructive Feedback.");
      return;
    }
    if (pivotWordCount < 10) {
      setError(`${isPoem ? "The Poetic Craft feedback" : "The Constructive Feedback"} must be at least 10 words (currently ${pivotWordCount}/10 words).`);
      return;
    }
    const totalWords = mirrorWordCount + highwaterWordCount + pivotWordCount;
    if (totalWords < 30) {
      setError(`Total treasure note length must be at least 30 words across the three sections (currently ${totalWords}/30 words).`);
      return;
    }
    if (profile && tipAmount > profile.spendableLeaves) {
      setError(`Insufficient leaves: You tried to tip ${tipAmount} leaves, but only have ${profile.spendableLeaves} spendable leaves.`);
      return;
    }

    setSubmittingReview(true);
    setError(null);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: selectedSubmission.id,
          pacingRating,
          strengthsArray,
          mirrorResponse,
          highwaterResponse,
          pivotResponse,
          tipAmount
        })
      });

      const data = await res.json();
      if (data.success) {
        setReviewResult(data);
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });
      } else {
        setError(data.error || 'Review submission rejected by system.');
      }
    } catch (err) {
      setError('Failed to log treasure note.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReset = () => {
    setSelectedCard(null);
    setSelectedSubmission(null);
    setPacingRating('');
    setStrengthsArray([]);
    setMirrorResponse('');
    setHighwaterResponse('');
    setPivotResponse('');
    setTipAmount(0);
    setReviewResult(null);
    fetchQueue();
    fetchProfile();
  };

  // 1. Success Screen
  if (reviewResult) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center py-16 px-6">
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }} 
          animate={{ scale: 1, opacity: 1 }} 
          className="max-w-xl w-full bg-white p-10 rounded-[36px] border border-sage/20 shadow-2xl text-center"
        >
          <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8 text-green-600">
            <CheckCircle2 size={48} />
          </div>

          <h2 className="text-3xl font-display text-burgundy mb-2">Treasure Chest Logged! 🏴‍☠️</h2>
          <p className="text-xs font-mono text-ink/40 mb-6">TREASURE ID: {reviewResult.review?.id}</p>

          <div className="bg-sage/5 border border-sage/10 rounded-2xl p-6 mb-8 text-left space-y-4">
            <h4 className="font-bold text-sm text-ink/80 flex items-center gap-1.5"><Sparkles size={16} className="text-accent" /> Rewards Distributed:</h4>
            
            {reviewResult.rewarded ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-sage/10">
                  <div className="text-[10px] uppercase tracking-widest text-ink/40 font-bold">Milestone Tokens</div>
                  <div className="text-2xl font-display text-burgundy mt-1">+{reviewResult.tokensEarned.toFixed(1)}</div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-sage/10">
                  <div className="text-[10px] uppercase tracking-widest text-ink/40 font-bold">Treasure Chest</div>
                  <div className="text-2xl font-display text-burgundy mt-1">+{reviewResult.leavesEarned} 🍃</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink/60 leading-relaxed italic">
                You have completed more than 3 treasure notes in this Saturday cycle. This note was delivered to support your fellow writer, and every extra quest still counts toward Captain of the Paper Ship!
              </p>
            )}

            {reviewResult.earlyBird && reviewResult.rewarded && (
              <div className="bg-burgundy/5 border border-burgundy/15 rounded-xl p-3 text-[11px] font-bold text-burgundy flex items-center gap-1.5">
                <Clock size={14} /> Early-Bird Window active (+1.5x payout rate applied)
              </div>
            )}

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3.5 text-[11px] font-medium text-burgundy flex items-start gap-2 text-left">
              <span className="text-base leading-none">⏳</span>
              <div>
                <strong className="block text-xs font-bold font-sans">Author Evaluation Pending:</strong>
                When the author confirms your treasure note was genuinely helpful, you will automatically receive an additional <strong>+10 Leaves</strong> in your Treasure Chest and climb the <strong>Captain of the Paper Ship</strong> rankings!
              </div>
            </div>
            
            {reviewResult.milestoneTriggered && (
              <div className="bg-accent/10 border border-accent/25 rounded-xl p-3 text-[11px] font-bold text-burgundy flex items-center gap-1.5">
                <Gift size={14} className="text-accent" /> 500 Lifetime Leaves milestone reached! A book voucher has been gifted!
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button 
              onClick={handleReset} 
              className="flex-1 bg-burgundy hover:bg-ink text-cream py-4 rounded-xl font-bold transition-all shadow-md"
            >
              Explore Another Island
            </button>
            <Link 
              href="/dashboard" 
              className="flex-1 bg-sage/10 hover:bg-sage/20 text-ink py-4 rounded-xl font-bold transition-all flex items-center justify-center"
            >
              Return to Dashboard
            </Link>
          </div>
        </motion.div>
      </main>
    );
  }

  // 2. Main Workspace (Manuscript + Critique Ledger Form)
  if (selectedSubmission) {
    return (
      <main className="min-h-screen bg-cream pt-24 pb-20 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Top Bar */}
          <div className="flex justify-between items-center mb-8">
            <button 
              onClick={() => setSelectedSubmission(null)}
              className="flex items-center gap-1.5 text-xs font-bold text-burgundy uppercase tracking-widest hover:text-accent transition-colors"
            >
              <ArrowLeft size={16} /> Exit Workspace
            </button>
            <div className="bg-white/60 border border-sage/20 rounded-full px-4 py-1.5 text-xs text-ink/50 font-mono">
              MANUSCRIPT #{selectedSubmission.id} (BLIND DRAFT)
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: The Manuscript Body */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-10 rounded-[32px] border border-sage/20 shadow-xl space-y-6">
              <div>
                <span className="bg-sage/10 text-sage text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border border-sage/15">
                  {selectedSubmission.genre}
                </span>
                <h1 className="text-3xl font-display text-burgundy mt-3">{selectedSubmission.title}</h1>
                <div className="mt-4 p-4 bg-cream/40 rounded-xl border border-sage/10">
                  <div className="text-[10px] uppercase tracking-widest font-bold text-ink/40 mb-1">Teaser / Premise</div>
                  <p className="text-xs text-ink/75 italic">&quot;{selectedSubmission.logline}&quot;</p>
                </div>
              </div>

              <hr className="border-sage/10" />

              {/* Manuscript text styled in elegant Georgia font */}
              <div 
                className="text-ink/90 text-base sm:text-lg leading-relaxed whitespace-pre-wrap font-serif tracking-normal max-h-[60vh] overflow-y-auto pr-3 scrollbar-thin"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                {selectedSubmission.bodyText}
              </div>
            </div>

            {/* Right Column: Treasure Chest Ledger Form */}
            <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-[32px] border border-sage/20 shadow-xl">
              <div className="border-b border-sage/10 pb-4 mb-6">
                <h3 className="font-display text-xl text-burgundy flex items-center gap-2"><PenTool size={20}/> The Treasure Ledger</h3>
                <p className="text-[10px] text-ink/40 uppercase tracking-widest font-bold mt-1">Fill your Treasure Chest with Leaves</p>
                <div className="mt-2.5 p-2.5 bg-accent/10 border border-accent/20 rounded-xl text-[11px] text-burgundy font-medium leading-relaxed">
                  ✨ <strong>Unlimited Quests Active:</strong> Earn <strong>5 🍃</strong> instantly upon logging a treasure note, plus <strong>+10 🍃</strong> more when the author confirms it was genuinely helpful!
                </div>
              </div>

              {(() => {
                const isPoem = (selectedSubmission?.genre || '').toLowerCase().includes('poem') || 
                               (selectedSubmission?.genre || '').toLowerCase() === 'poetry';
                const currentStrengthOptions = isPoem ? poemStrengthOptions : storyStrengthOptions;

                return (
                  <form onSubmit={handleSubmitReview} className="space-y-6">
                    {/* 1. Cadence / Pacing */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-ink uppercase tracking-wider block">
                        {isPoem ? '1. Cadence & Rhythm' : '1. Narrative Pacing'}
                      </label>
                      <div className={isPoem ? "grid grid-cols-2 sm:grid-cols-4 gap-2" : "grid grid-cols-3 gap-2"}>
                        {(isPoem ? poemCadenceOptions : storyPacingOptions).map((option) => (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => setPacingRating(option.id)}
                            className={`py-2 px-1 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all text-center ${
                              pacingRating === option.id
                                ? 'bg-burgundy border-burgundy text-cream shadow-sm'
                                : 'bg-cream/40 border-sage/20 text-ink/60 hover:bg-sage/5'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. Standout Elements */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-ink uppercase tracking-wider block">2. Standout Elements (Select 1+)</label>
                      <div className="grid grid-cols-2 gap-2">
                        {currentStrengthOptions.map((opt) => {
                          const active = strengthsArray.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleStrengthToggle(opt.id)}
                              className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between ${
                                active
                                  ? 'bg-sage/15 border-sage text-sage font-bold'
                                  : 'bg-cream/20 border-sage/10 text-ink/70 hover:bg-sage/5'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {active && <Check size={12} className="text-sage" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. Perception / Theme */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-baseline">
                        <label className="text-xs font-bold text-ink uppercase tracking-wider">
                          {isPoem ? '3. Theme & Emotional Truth (The Mirror)' : '3. Perception (Theme & Message)'}
                        </label>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                          mirrorWordCount >= 10 ? 'bg-accent/20 text-burgundy' : 'bg-cream border border-sage/10 text-ink/40'
                        }`}>
                          {mirrorWordCount >= 10 ? `✅ ${mirrorWordCount} words` : `${mirrorWordCount} / 10 words min`}
                        </span>
                      </div>
                      <p className="text-[10px] text-ink/50 leading-relaxed italic">
                        {isPoem 
                          ? 'What central emotion, truth, or message did this poem illuminate for you?' 
                          : 'How did you interpret the central theme, moral tension, or message of this manuscript?'}
                      </p>
                      <textarea
                        rows="3"
                        value={mirrorResponse}
                        onChange={(e) => setMirrorResponse(e.target.value)}
                        placeholder={isPoem 
                          ? "Describe the core emotional truth, philosophy, or message of this poem..." 
                          : "Provide a detailed assessment of your perception of the piece's themes and message..."}
                        className="w-full bg-cream/20 border border-sage/20 rounded-xl p-3 text-xs focus:outline-none focus:border-burgundy placeholder-ink/30 text-ink leading-relaxed"
                      />
                    </div>

                    {/* 4. Standout Moment / Volta */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-baseline">
                        <label className="text-xs font-bold text-ink uppercase tracking-wider">
                          {isPoem ? '4. Standout Stanza / Volta (Highwater Mark)' : '4. Climax & Standout Moment (Highwater Mark)'}
                        </label>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                          highwaterWordCount >= 10 ? 'bg-accent/20 text-burgundy' : 'bg-cream border border-sage/10 text-ink/40'
                        }`}>
                          {highwaterWordCount >= 10 ? `✅ ${highwaterWordCount} words` : `${highwaterWordCount} / 10 words min`}
                        </span>
                      </div>
                      <p className="text-[10px] text-ink/50 leading-relaxed italic">
                        {isPoem 
                          ? 'Quote the exact line, stanza, or volta (turn) that resonated deepest, and why.' 
                          : 'Quote the exact line, stanza, or climax moment that had the highest impact, and why.'}
                      </p>
                      <textarea
                        rows="3"
                        value={highwaterResponse}
                        onChange={(e) => setHighwaterResponse(e.target.value)}
                        placeholder={isPoem 
                          ? "Quote specific phrases or stanzas and describe their poetic resonance..." 
                          : "Highlight specific phrases or climax moments and describe their resonance..."}
                        className="w-full bg-cream/20 border border-sage/20 rounded-xl p-3 text-xs focus:outline-none focus:border-burgundy placeholder-ink/30 text-ink leading-relaxed"
                      />
                    </div>

                    {/* 5. Constructive Feedback */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-baseline">
                        <label className="text-xs font-bold text-ink uppercase tracking-wider">
                          {isPoem ? '5. Poetic Craft Polish (Constructive Pivot)' : '5. Constructive Revision (Constructive Pivot)'}
                        </label>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                          pivotWordCount >= 10 ? 'bg-accent/20 text-burgundy' : 'bg-cream border border-sage/10 text-ink/40'
                        }`}>
                          {pivotWordCount >= 10 ? `✅ ${pivotWordCount} words` : `${pivotWordCount} / 10 words min`}
                        </span>
                      </div>
                      <p className="text-[10px] text-ink/50 leading-relaxed italic">
                        {isPoem 
                          ? 'Identify one specific line break, rhythm irregularity, or metaphor to sharpen or polish.' 
                          : 'Identify one specific structural or phrasing revision that would elevate this draft.'}
                      </p>
                      <textarea
                        rows="3"
                        value={pivotResponse}
                        onChange={(e) => setPivotResponse(e.target.value)}
                        placeholder={isPoem 
                          ? "Offer constructive feedback on lineation, cadence, or imagery to elevate the poem..." 
                          : "Offer constructive feedback on what to target for revision..."}
                        className="w-full bg-cream/20 border border-sage/20 rounded-xl p-3 text-xs focus:outline-none focus:border-burgundy placeholder-ink/30 text-ink leading-relaxed"
                      />
                    </div>

                    {/* Total Word Count Ticker */}
                    <div className="flex justify-between items-center text-[10px] px-1 font-mono pt-1">
                      <span className="text-ink/50 uppercase tracking-widest font-bold">Total Treasure Note Length</span>
                      <span className={`font-bold ${
                        (mirrorWordCount + highwaterWordCount + pivotWordCount) >= 30 
                          ? 'text-burgundy' 
                          : 'text-ink/40'
                      }`}>
                        {(mirrorWordCount + highwaterWordCount + pivotWordCount) >= 30 ? '✅ ' : ''}
                        {mirrorWordCount + highwaterWordCount + pivotWordCount} / 30 words min
                      </span>
                    </div>

                    {/* 6. Support the Author with Leaves (Tipping) */}
                {profile && (
                  <div className="bg-[#FAF6F0] border border-sage/20 rounded-2xl p-5 space-y-3">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-ink uppercase tracking-wider block">
                        Support the Author (Optional Tip)
                      </label>
                      <span className="text-[10px] font-sans font-bold text-ink/50 uppercase tracking-widest">
                        Balance: {profile.spendableLeaves} 🍃
                      </span>
                    </div>
                    <p className="text-[10px] text-ink/50 leading-relaxed italic">
                      Author identity is completely anonymous, but you can tip them leaves if you loved their work!
                    </p>
                    
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {[0, 5, 10, 20, 50].map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          disabled={amount > profile.spendableLeaves}
                          onClick={() => setTipAmount(amount)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer disabled:opacity-40 ${
                            tipAmount === amount
                              ? 'bg-burgundy border-burgundy text-cream shadow-sm'
                              : 'bg-white border-sage/15 text-ink/75 hover:bg-sage/10'
                          }`}
                        >
                          {amount === 0 ? 'No Tip' : `${amount} 🍃`}
                        </button>
                      ))}
                      
                      {/* Custom tip input */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink/55">Custom:</span>
                        <input
                          type="number"
                          min="0"
                          max={Math.max(profile.spendableLeaves, 0)}
                          disabled={profile.spendableLeaves <= 0}
                          value={tipAmount}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 0;
                            setTipAmount(Math.min(profile.spendableLeaves, Math.max(0, val)));
                          }}
                          placeholder="0"
                          className="w-20 bg-white border border-sage/15 rounded-xl px-2 py-2 text-xs text-center focus:outline-none focus:border-burgundy font-bold text-ink disabled:opacity-50"
                        />
                      </div>
                    </div>
                    {profile.spendableLeaves <= 0 && (
                      <p className="text-[11px] text-amber-800/90 font-medium pt-1">
                        You have 0 Leaves right now — logging this treasure note earns <strong>+10 🍃</strong> (or you can get bundles on your Dashboard).
                      </p>
                    )}
                  </div>
                )}

                {error && (
                  <div className="bg-burgundy/5 border border-burgundy/15 p-3.5 rounded-xl flex items-center gap-2 text-xs text-burgundy font-medium">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full bg-burgundy hover:bg-ink text-cream py-4 rounded-xl font-bold transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wider text-xs cursor-pointer"
                >
                  {submittingReview ? 'Sending Treasure Note...' : 'Send Treasure Note 🏴‍☠️'}
                </button>
              </form>
            );
          })()}
            </div>
          </div>
        </div>
      </main>
    );
  }

  // 3. Selection Queue Landing (Double-Blind 3 cards view)
  return (
    <main className="min-h-screen bg-cream pt-24 pb-20 px-4 md:px-8 relative">
      {/* Click Survey Intercept Modal */}
      {mounted && typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showSurveyModal && selectedCard && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 overflow-hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-[#0c0205]/80 backdrop-blur-md cursor-pointer"
                onClick={() => {
                  setShowSurveyModal(false);
                  setSelectedCard(null);
                }}
              />
              <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 15 }} 
                animate={{ scale: 1, opacity: 1, y: 0 }} 
                exit={{ scale: 0.95, opacity: 0, y: 10 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="relative bg-[#FAF7F0] max-w-md w-full p-6 sm:p-8 rounded-[32px] border border-[#EADFC9] shadow-2xl text-center z-10 text-ink"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-12 h-12 bg-burgundy/10 rounded-full flex items-center justify-center mx-auto mb-3 text-burgundy">
                  <HelpCircle size={22} />
                </div>
                
                <h3 className="font-display text-2xl font-bold text-burgundy mb-1">A Moment of Intent</h3>
                <p className="text-[10px] text-ink/40 uppercase tracking-widest font-mono mb-4">Manuscript Selection Hook</p>
                
                <p className="text-xs sm:text-sm text-ink/75 leading-relaxed mb-5 font-serif">
                  Before opening the manuscript ledger, what specific hook drew you to review this piece?
                </p>

                <div className="space-y-2">
                  {[
                    { key: 'title', label: 'The title sounds intriguing.' },
                    { key: 'genre', label: 'I am a fan of this genre.' },
                    { key: 'logline', label: 'The teaser hooks me immediately.' },
                    { key: 'outside_comfort', label: 'I want to step outside my comfort zone.' }
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => handleSurveySubmit(opt.key)}
                      className="w-full bg-white hover:bg-burgundy hover:text-cream border border-sage/20 rounded-xl p-3 text-xs font-bold text-ink/80 text-left transition-all cursor-pointer shadow-sm"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button 
                  onClick={() => {
                    setShowSurveyModal(false);
                    setSelectedCard(null);
                  }}
                  className="mt-5 text-xs text-ink/40 font-bold uppercase tracking-wider hover:text-burgundy transition-colors cursor-pointer"
                >
                  Cancel Selection
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb / Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-12">
          <div>
            <Link 
              href="/dashboard"
              className="flex items-center gap-1 text-xs font-bold text-burgundy uppercase tracking-widest hover:text-accent transition-colors mb-2"
            >
              <ArrowLeft size={14} /> Back to Dashboard
            </Link>
            <h1 className="text-3xl sm:text-5xl font-display text-burgundy leading-none">The Page Pirate 🏴‍☠️</h1>
            <p className="text-xs sm:text-sm text-ink/65 mt-2 font-serif italic">
              Ahoy, matey! Ready for an adventure? Every story is an island, every thoughtful note a treasure for your Treasure Chest.
            </p>
          </div>

          <button 
            onClick={fetchQueue}
            className="bg-white/80 hover:bg-white text-ink border border-sage/25 py-2.5 px-5 rounded-2xl text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            Chart New Islands
          </button>
        </div>

        {error && (
          <div className="bg-burgundy/5 border border-burgundy/15 p-4 rounded-2xl flex items-center gap-3 text-sm text-burgundy font-medium mb-8">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-24 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-burgundy/20 border-t-burgundy rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-mono text-ink/40 uppercase tracking-widest">Charting anonymous story islands...</p>
          </div>
        ) : queue.length === 0 ? (
          <div className="bg-white p-10 sm:p-12 rounded-[32px] border border-sage/20 text-center shadow-md max-w-lg mx-auto">
            <BookOpen className="text-sage/40 mx-auto mb-4" size={48} />
            <h3 className="font-display text-xl text-burgundy mb-2">All Islands Explored!</h3>
            <p className="text-xs text-ink/60 leading-relaxed mb-6">
              Every active island in this batch has been charted, matey. Check back on Saturday after the new batch drop, or launch your own island!
            </p>
            <Link 
              href="/dashboard/write"
              className="inline-block bg-burgundy hover:bg-ink text-cream py-3 px-6 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-md"
            >
              Compose a Submission
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 text-xs text-burgundy font-medium leading-relaxed max-w-2xl">
              <strong>🧭 Anonymous Island Quest (Single-Blind):</strong> Author identities are hidden inside The Page Pirate so every island gets unbiased attention, while writers can share their direct public story link &amp; Broadsheet Card with friends!
            </div>

            {/* 3 Blind Cards Grid (3-Across In-Frame on Mobile) */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-6">
              {queue.map((card, idx) => (
                <motion.div 
                  key={card.id}
                  whileHover={{ y: -4 }}
                  className="bg-white rounded-2xl sm:rounded-[32px] border border-sage/20 shadow-md p-2.5 sm:p-8 flex flex-col justify-between min-h-[190px] sm:h-[360px] relative overflow-hidden group hover:border-burgundy/40 transition-all duration-300"
                >
                  <div className="absolute top-0 right-0 p-2 sm:p-6 font-mono text-2xl sm:text-6xl text-ink/10 font-bold group-hover:text-burgundy/5 transition-colors">
                    0{idx + 1}
                  </div>

                  <div className="space-y-1.5 sm:space-y-4 relative z-10">
                    <span className="bg-sage/10 text-sage text-[7px] sm:text-[9px] font-bold px-1.5 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase tracking-wider border border-sage/15 inline-block">
                      {card.genre}
                    </span>
                    <h3 className="text-xs sm:text-xl font-display font-bold text-burgundy group-hover:text-accent transition-colors line-clamp-2 leading-tight">
                      {card.title}
                    </h3>
                    <p className="text-[8px] sm:text-xs text-ink/60 leading-snug sm:leading-relaxed italic line-clamp-2 sm:line-clamp-4">
                      &quot;{card.logline}&quot;
                    </p>
                  </div>

                  <button 
                    onClick={() => handleCardSelectionInitiated(card)}
                    className="w-full bg-cream/50 hover:bg-burgundy text-ink/75 hover:text-cream border border-sage/20 hover:border-burgundy py-1.5 sm:py-3 px-1 sm:px-4 rounded-lg sm:rounded-xl text-[9px] sm:text-xs font-bold uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-1 cursor-pointer relative z-10 mt-2"
                  >
                    <span>Explore</span>
                  </button>
                </motion.div>
              ))}
            </div>
            <div className="bg-white/75 rounded-2xl px-4 pb-3 border border-sage/15">
              <SubtleCultureWhisper context="review" />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
