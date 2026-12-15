"use client";
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Loader2, Download } from 'lucide-react';
import ShareablePromptCard, { exportPromptCardPNG } from '@/components/admin/ShareablePromptCard';

function formatDate(dateVal) {
  if (!dateVal) return 'N/A';
  if (typeof dateVal === 'string') {
    const cleanDate = dateVal.split('T')[0];
    if (cleanDate.split('-').length === 3) return cleanDate;
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return 'N/A';
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function AdminPromptsTab({ prompts = [], onPromptCreated, onError }) {
  const [newPromptText, setNewPromptText] = useState('');
  const [newPromptDate, setNewPromptDate] = useState('');
  const [newPromptType, setNewPromptType] = useState('writing');
  const [isPromptBank, setIsPromptBank] = useState(false);
  const [isSubmittingPrompt, setIsSubmittingPrompt] = useState(false);
  const [modalPrompt, setModalPrompt] = useState(null);
  const [exportingHistoryId, setExportingHistoryId] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!modalPrompt) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
    };
  }, [modalPrompt]);

  const activePrompt = prompts.find((p) => p.activeDate) || prompts[0];

  const handleDownloadHistoryCard = async (pr) => {
    setExportingHistoryId(pr.id);
    try {
      await exportPromptCardPNG({
        promptText: pr.promptText,
        promptType: pr.promptType || 'writing',
        activeDate: pr.activeDate,
        promptId: pr.id,
        theme: 'parchment',
      });
    } catch (e) {
      console.error('Failed to export history prompt card:', e);
    } finally {
      setExportingHistoryId(null);
    }
  };

  const handleCreatePrompt = async (e) => {
    e.preventDefault();
    if (!newPromptText.trim()) return;

    setIsSubmittingPrompt(true);
    onError?.(null);
    try {
      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptText: newPromptText,
          activeDate: isPromptBank ? undefined : newPromptDate || undefined,
          promptType: newPromptType,
          isBank: isPromptBank,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onPromptCreated?.(data.prompt);
        setNewPromptText('');
        setNewPromptDate('');
        setNewPromptType('writing');
        setIsPromptBank(false);
      } else {
        onError?.(data.error || 'Failed to create weekly prompt.');
      }
    } catch {
      onError?.('Connection error occurred.');
    } finally {
      setIsSubmittingPrompt(false);
    }
  };

  return (
    <motion.div
      key="prompts"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-sage/15 pb-4">
        <div>
          <h3 className="font-display text-2xl text-burgundy">Weekly Writing Prompts</h3>
          <p className="text-xs text-ink/60 mt-0.5">
            Manage weekly Salon writing prompts and export square 1080×1080 social media cards for Instagram &amp; WhatsApp.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-ink/50 bg-cream/30 border border-sage/20 px-2.5 py-1 rounded-full">
            {prompts.length} Total Prompts Recorded
          </span>
        </div>
      </div>

      {/* Social Suite */}
      <div className="bg-cream/15 border border-sage/25 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-sage/15 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border border-accent/30 bg-accent/5 text-accent text-[10px] font-bold uppercase tracking-widest mb-1.5">
              <Sparkles size={11} /> Community &amp; Social Cards Suite
            </div>
            <h4 className="font-display text-xl text-burgundy">Active Weekly Writing Prompt Card (Square 1080×1080)</h4>
            <p className="text-xs text-ink/65">
              Unified writing prompt for both short stories and poems. High-resolution 1080×1080 graphics ready for Instagram feeds and WhatsApp broadcasts.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center max-w-xl mx-auto space-y-3">
          <div className="flex items-center justify-between w-full max-w-sm sm:max-w-md">
            <span className="text-xs font-bold uppercase tracking-wider text-ink/75 flex items-center gap-1.5">
              <Sparkles size={14} className="text-accent" /> Active Writing Prompt (Stories &amp; Poems)
            </span>
            {activePrompt?.id && <span className="text-[10px] font-mono text-ink/40">#{activePrompt.id}</span>}
          </div>
          {activePrompt ? (
            <ShareablePromptCard
              promptText={activePrompt.promptText || ''}
              promptType={activePrompt.promptType || 'writing'}
              activeDate={activePrompt.activeDate}
              promptId={activePrompt.id}
            />
          ) : (
            <div className="w-full max-w-sm sm:max-w-md aspect-square bg-cream/10 border border-dashed border-sage/25 rounded-3xl flex flex-col items-center justify-center p-6 text-center text-ink/40 text-xs">
              <Sparkles size={32} className="mb-2 opacity-30 text-burgundy" />
              <p className="font-bold">No active writing prompt found.</p>
              <p className="text-[10px] mt-1">Publish one below or activate from bank.</p>
            </div>
          )}
        </div>
      </div>

      {/* Form & Prompt History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-cream/15 border border-sage/25 p-6 rounded-3xl space-y-4 h-fit">
          <h4 className="font-bold text-ink text-sm">Add Weekly Prompt</h4>

          <form onSubmit={handleCreatePrompt} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Prompt Category</label>
              <select
                value={newPromptType}
                onChange={(e) => setNewPromptType(e.target.value)}
                className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink font-bold"
              >
                <option value="writing">Writing Prompt (Stories, Prose &amp; Poetry)</option>
                <option value="story">Prose / Story Focus (Legacy)</option>
                <option value="poem">Poetry Focus (Legacy)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Prompt Text</label>
              <textarea
                required
                rows={4}
                value={newPromptText}
                onChange={(e) => setNewPromptText(e.target.value)}
                placeholder="Enter prompt instructions, guidelines, theme..."
                className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 resize-none leading-relaxed"
              />
            </div>

            <div className="flex items-center space-x-2 py-1">
              <input
                type="checkbox"
                id="isPromptBank"
                checked={isPromptBank}
                onChange={(e) => setIsPromptBank(e.target.checked)}
                className="rounded border-sage/25 text-burgundy focus:ring-burgundy w-4 h-4 cursor-pointer"
              />
              <label htmlFor="isPromptBank" className="text-[10px] font-bold uppercase tracking-wider text-ink/50 cursor-pointer select-none">
                Save to Prompt Bank (Unpublished)
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Active Date (Optional)</label>
              <input
                type="date"
                value={newPromptDate}
                disabled={isPromptBank}
                onChange={(e) => setNewPromptDate(e.target.value)}
                className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-burgundy disabled:opacity-50"
              />
              <p className="text-[9px] text-ink/40 mt-1">
                {isPromptBank ? 'Scheduled automatically by Saturday rotation.' : 'Leave empty to activate immediately.'}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmittingPrompt}
              className="w-full bg-burgundy hover:bg-ink text-cream font-bold text-xs py-3 px-4 rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer"
            >
              {isSubmittingPrompt ? 'Adding...' : 'Publish Weekly Prompt'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-ink text-sm">Prompt History</h4>
            <span className="text-[10px] font-mono text-ink/40">Tap &ldquo;Card&rdquo; to preview or export any past prompt</span>
          </div>

          {prompts.length === 0 ? (
            <div className="bg-sage/5 border border-dashed border-sage/20 p-8 rounded-3xl text-center text-ink/40 text-xs italic">
              No writing prompts added yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {prompts.map((pr) => (
                <div key={pr.id} className="bg-cream/10 border border-sage/10 p-5 rounded-2xl space-y-2.5 hover:bg-cream/20 transition-all">
                  <div className="flex flex-wrap justify-between items-center gap-2 text-[10px] text-ink/40 font-mono">
                    <div className="flex items-center gap-2">
                      <span className="bg-burgundy/10 text-burgundy font-bold px-2 py-0.5 rounded">Prompt #{pr.id}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          pr.promptType === 'poem'
                            ? 'bg-accent/15 text-burgundy border border-accent/20'
                            : pr.promptType === 'story'
                              ? 'bg-sage/15 text-sage-800 border border-sage/20'
                              : 'bg-burgundy/10 text-burgundy border border-burgundy/20'
                        }`}
                      >
                        {pr.promptType === 'poem' ? 'Poetry' : pr.promptType === 'story' ? 'Story' : 'Writing'}
                      </span>
                      {pr.activeDate && <span className="text-ink/60">Active: {formatDate(pr.activeDate)}</span>}
                      {!pr.activeDate && (
                        <span className="bg-amber-100 text-amber-800 text-[9px] font-bold px-1.5 py-0.5 rounded">Prompt Bank</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setModalPrompt(pr)}
                        className="inline-flex items-center gap-1 bg-white hover:bg-stone-50 text-burgundy border border-sage/20 text-[10px] font-bold py-1 px-2 rounded-lg transition-colors shadow-2xs cursor-pointer"
                        title="Open Square Card Preview & Captions"
                      >
                        <span>🎴</span> Card
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadHistoryCard(pr)}
                        disabled={exportingHistoryId === pr.id}
                        className="inline-flex items-center gap-1 bg-burgundy hover:bg-ink text-cream text-[10px] font-bold py-1 px-2 rounded-lg transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                        title="Download 1080x1080 Square Graphic"
                      >
                        {exportingHistoryId === pr.id ? <Loader2 size={10} className="animate-spin" /> : <Download size={10} />}
                        <span>PNG</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-ink leading-relaxed whitespace-pre-wrap">{pr.promptText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Portaled Prompt Card Preview Modal */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {modalPrompt && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-cream/95 text-ink border border-sage/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-4 shadow-2xl relative"
                >
                  <div className="flex items-center justify-between border-b border-sage/15 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="bg-burgundy/10 text-burgundy font-bold text-xs px-2.5 py-1 rounded-lg">
                        Prompt #{modalPrompt.id}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-wider text-ink/70">
                        {modalPrompt.promptType === 'poem'
                          ? 'Poetry & Verses'
                          : modalPrompt.promptType === 'story'
                            ? 'Fiction & Prose'
                            : 'Writing Prompt'}
                      </span>
                    </div>
                    <button
                      onClick={() => setModalPrompt(null)}
                      className="w-8 h-8 rounded-full bg-ink/5 hover:bg-ink/10 flex items-center justify-center text-ink/60 font-bold transition-colors cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  <ShareablePromptCard
                    promptText={modalPrompt.promptText || ''}
                    promptType={modalPrompt.promptType}
                    activeDate={modalPrompt.activeDate}
                    promptId={modalPrompt.id}
                  />
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </motion.div>
  );
}
