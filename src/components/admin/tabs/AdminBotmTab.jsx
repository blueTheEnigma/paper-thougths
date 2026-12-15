"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, Loader2, Star } from 'lucide-react';
import AdminBookBankSection from '@/components/admin/tabs/AdminBookBankSection';

export default function AdminBotmTab({ initialBotm = [], onError }) {
  const activeGen = Array.isArray(initialBotm) ? initialBotm.find((b) => b.chapterId === null) : null;

  const [botmTitle, setBotmTitle] = useState(activeGen?.title || '');
  const [botmAuthor, setBotmAuthor] = useState(activeGen?.author || '');
  const [botmImageUrl, setBotmImageUrl] = useState(activeGen?.imageUrl || '');
  const [botmTeaser, setBotmTeaser] = useState(activeGen?.teaser || '');
  const [isSubmittingBotm, setIsSubmittingBotm] = useState(false);

  const handleUpdateBotm = async (e) => {
    e.preventDefault();
    if (!botmTitle.trim() || !botmAuthor.trim() || !botmImageUrl.trim() || !botmTeaser.trim()) {
      onError?.('Please fill in all required fields (Title, Author, Image URL, Teaser).');
      return;
    }

    setIsSubmittingBotm(true);
    onError?.(null);
    try {
      const res = await fetch('/api/admin/botm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: botmTitle,
          author: botmAuthor,
          imageUrl: botmImageUrl,
          teaser: botmTeaser,
          price: '',
          purchaseLink: '',
          chapterId: null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Book of the Month updated successfully!');
      } else {
        onError?.(data.error || 'Failed to update Book of the Month.');
      }
    } catch {
      onError?.('Connection error occurred while updating Book of the Month.');
    } finally {
      setIsSubmittingBotm(false);
    }
  };

  return (
    <motion.div
      key="botm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-display text-2xl text-burgundy">Book of the Month Showcase</h3>
          <p className="text-[10px] text-ink/40 uppercase tracking-widest font-bold mt-1">
            Manage the active editorial selection for the community.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-cream/15 border border-sage/25 p-6 sm:p-8 rounded-3xl space-y-6">
          <h4 className="font-bold text-ink text-sm flex items-center gap-2">
            <Settings size={16} className="text-burgundy" /> Update Active Showcase
          </h4>

          <form onSubmit={handleUpdateBotm} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Sanctuary Reading Circle *</label>
              <div className="w-full bg-cream/40 border border-sage/25 rounded-xl p-3 text-xs text-burgundy font-bold flex items-center justify-between">
                <span>🔥 Unified Sanctuary Reading (All Chapters: Zaria, Kaduna, Abuja)</span>
                <span className="text-[9px] bg-burgundy/10 text-burgundy px-2 py-0.5 rounded-full uppercase tracking-wider">Universal</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Book Title *</label>
                <input
                  type="text"
                  required
                  value={botmTitle}
                  onChange={(e) => setBotmTitle(e.target.value)}
                  placeholder="e.g. Red Rising"
                  className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Author *</label>
                <input
                  type="text"
                  required
                  value={botmAuthor}
                  onChange={(e) => setBotmAuthor(e.target.value)}
                  placeholder="e.g. Foluso Agbaje"
                  className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 font-medium"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Cover Image URL *</label>
              <input
                type="text"
                required
                value={botmImageUrl}
                onChange={(e) => setBotmImageUrl(e.target.value)}
                placeholder="e.g. /images/the_parlour_wife.png or Cloudinary link"
                className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 font-mono"
              />
              <p className="text-[9px] text-ink/40">
                Provide a local path (e.g. <code>/images/filename.png</code>) or Cloudinary URL.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Teaser / Description *</label>
              <textarea
                required
                rows={5}
                value={botmTeaser}
                onChange={(e) => setBotmTeaser(e.target.value)}
                placeholder="Write a compelling editorial teaser description for the home page spotlight..."
                className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 resize-none leading-relaxed font-serif"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingBotm}
              className="w-full bg-burgundy hover:bg-ink text-cream font-bold text-xs py-3.5 px-4 rounded-xl transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmittingBotm ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Saving Changes...
                </>
              ) : (
                'Update Book of the Month'
              )}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h4 className="font-bold text-ink text-sm">Live Preview</h4>

          <div className="bg-white border border-sage/20 rounded-[32px] shadow-lg p-6 relative overflow-hidden flex flex-col items-center text-center space-y-4">
            <div className="absolute top-0 right-0 w-32 h-32 bg-burgundy/5 rounded-full blur-2xl" />

            <span className="text-accent uppercase tracking-[0.25em] font-bold text-[8px] block">
              🌍 General stream Showcase Preview
            </span>

            <div className="w-[120px] aspect-[2/3] overflow-hidden bg-cream shadow-md rounded-sm flex-shrink-0 border border-sage/10">
              {botmImageUrl ? (
                <img
                  src={botmImageUrl}
                  alt={botmTitle || 'Preview'}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = 'https://placehold.co/400x600?text=Invalid+Link';
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[10px] text-ink/30 italic">No Cover</div>
              )}
            </div>

            <div className="space-y-2">
              <div>
                <h4 className="font-display text-lg text-ink leading-tight">{botmTitle || 'Book Title'}</h4>
                <p className="text-[10px] font-sans italic text-burgundy">by {botmAuthor || 'Author Name'}</p>
              </div>

              <p className="text-[10px] text-ink/75 leading-relaxed font-serif max-h-[100px] overflow-y-auto whitespace-pre-wrap">
                {botmTeaser || 'Editorial description teaser text will appear here...'}
              </p>

              <div className="pt-4 border-t border-sage/10 flex flex-col items-center gap-2 text-xs font-sans font-bold text-ink/65">
                <div className="flex items-center gap-1 text-accent justify-center">
                  <Star size={14} className="fill-accent stroke-accent" />
                  <Star size={14} className="fill-accent stroke-accent" />
                  <Star size={14} className="fill-accent stroke-accent" />
                  <Star size={14} className="fill-accent stroke-accent" />
                  <Star size={14} className="stroke-accent" />
                </div>
                <span>Community pick &amp; discussion active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AdminBookBankSection onError={onError} />
    </motion.div>
  );
}
