"use client";
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Coins, CheckCircle2, GraduationCap } from 'lucide-react';
import OnboardingSequence from '@/components/OnboardingSequence';
import ClubhouseCharterModal from '@/components/modals/ClubhouseCharterModal';
import LiteraryReaderModal from '@/components/common/LiteraryReaderModal';

const LEAF_BUNDLES = [
  { leaves: 50, price: 500, label: 'Starter Bundle' },
  { leaves: 100, price: 1000, label: 'Reader Choice' },
  { leaves: 200, price: 2000, label: 'Bookworm Pack' },
  { leaves: 500, price: 5000, label: 'Ledger Premium' },
];

export default function DashboardModals({
  mounted,
  profile,
  genres = [],
  showOnboarding,
  onCompleteOnboarding,
  showCharterModal,
  onCloseCharterModal,
  showBuyLeavesModal,
  onCloseBuyLeavesModal,
  isBuyingLeaves,
  onPurchaseLeaves,
  selectedSubForRead,
  onCloseReadModal,
  onDownload,
  selectedSubForEdit,
  onCloseEditModal,
  editTitle,
  onChangeEditTitle,
  editPenName,
  onChangeEditPenName,
  editGenre,
  onChangeEditGenre,
  editLogline,
  onChangeEditLogline,
  editBodyText,
  onChangeEditBodyText,
  editSaveMode,
  onChangeEditSaveMode,
  savingLibrarySub,
  librarySuccess,
  libraryError,
  onSaveLibrarySub,
  showSabbaticalModal,
  onCloseSabbaticalModal,
  sabbaticalDays,
  onChangeSabbaticalDays,
  sabbaticalReason,
  onChangeSabbaticalReason,
  submittingSabbatical,
  sabbaticalSuccess,
  sabbaticalError,
  onRequestSabbatical,
}) {
  return (
    <>
      {/* Onboarding & Clubhouse Charter Portals */}
      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence mode="wait">
            {showOnboarding && (
              <OnboardingSequence
                key="onboarding-sequence"
                userName={profile.name.split(' ')[0]}
                lkId={profile.lkid}
                profile={profile}
                onComplete={onCompleteOnboarding}
              />
            )}
            <ClubhouseCharterModal isOpen={showCharterModal} onClose={onCloseCharterModal} />
          </AnimatePresence>,
          document.body
        )}

      {/* Buy Leaves Modal */}
      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showBuyLeavesModal && (
              <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-ink/75 backdrop-blur-sm"
                  onClick={onCloseBuyLeavesModal}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-xl bg-cream rounded-3xl p-8 border border-sage/20 shadow-2xl z-10 max-h-[90vh] overflow-y-auto"
                >
                  <button
                    onClick={onCloseBuyLeavesModal}
                    className="absolute top-4 right-4 bg-white/50 backdrop-blur rounded-full p-2 hover:bg-white transition-colors z-20 cursor-pointer"
                  >
                    <X size={20} className="text-ink" />
                  </button>

                  <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-3">
                      <Coins size={24} className="text-burgundy" />
                    </div>
                    <h3 className="text-2xl font-display text-burgundy font-bold">Purchase Paper Leaves</h3>
                    <p className="text-xs text-ink/70 mt-1 max-w-md mx-auto leading-relaxed font-serif">
                      Instantly buy bundles of Paper Leaves. 1 Leaf is worth ₦10 at checkout to purchase physical books from the bookstore.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    {LEAF_BUNDLES.map((bundle) => (
                      <button
                        key={bundle.leaves}
                        onClick={() => onPurchaseLeaves(bundle.leaves, bundle.price)}
                        disabled={isBuyingLeaves}
                        className="bg-white hover:bg-sage/10 p-6 rounded-2xl border border-sage/20 text-center flex flex-col items-center justify-center gap-1.5 transition-all shadow-sm hover:shadow active:scale-95 group cursor-pointer disabled:opacity-50"
                      >
                        <span className="text-[10px] font-sans font-bold text-accent uppercase tracking-wider">{bundle.label}</span>
                        <span className="text-3xl font-display font-extrabold text-burgundy flex items-center gap-1">
                          {bundle.leaves} <span className="text-lg">🍃</span>
                        </span>
                        <span className="text-xs font-bold text-ink/60 font-mono mt-1">₦{bundle.price.toLocaleString()}</span>
                      </button>
                    ))}
                  </div>

                  {isBuyingLeaves && (
                    <div className="flex items-center justify-center gap-2 text-xs font-bold text-burgundy mb-2 font-serif italic">
                      <div className="w-4 h-4 border-2 border-burgundy/30 border-t-burgundy rounded-full animate-spin" />
                      Processing transaction with Paystack...
                    </div>
                  )}

                  <button
                    onClick={onCloseBuyLeavesModal}
                    className="w-full bg-white hover:bg-sage/10 text-ink border border-sage/30 py-3.5 rounded-xl font-bold transition-all text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Cancel
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Read Manuscript Modal */}
      {selectedSubForRead && (
        <LiteraryReaderModal
          isOpen={!!selectedSubForRead}
          onClose={onCloseReadModal}
          piece={selectedSubForRead}
          onDownloadCard={onDownload}
        />
      )}

      {/* Edit Manuscript Modal */}
      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedSubForEdit && (
              <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 font-sans text-ink">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-ink/75 backdrop-blur-sm"
                  onClick={() => !savingLibrarySub && onCloseEditModal()}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 20 }}
                  className="relative w-full max-w-3xl bg-cream rounded-3xl p-6 sm:p-8 border border-sage/20 shadow-2xl z-10 max-h-[90vh] overflow-y-auto flex flex-col justify-between"
                >
                  <button
                    onClick={() => !savingLibrarySub && onCloseEditModal()}
                    disabled={savingLibrarySub}
                    className="absolute top-4 right-4 bg-white/50 backdrop-blur rounded-full p-2 hover:bg-white transition-colors z-20 disabled:opacity-30 cursor-pointer"
                  >
                    <X size={20} className="text-ink" />
                  </button>

                  <form onSubmit={onSaveLibrarySub} className="space-y-4">
                    <div className="border-b border-sage/15 pb-3 text-left">
                      <h3 className="text-xl font-display font-extrabold text-burgundy">Edit Manuscript</h3>
                      <p className="text-xs text-ink/50 font-serif mt-0.5">
                        {selectedSubForEdit.batchStatus === 'archived'
                          ? 'This manuscript is archived. You can choose to update it inline or submit it as a new revision copy.'
                          : 'Modify your queued manuscript before it sets sail into The Page Pirate.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Title</label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => onChangeEditTitle(e.target.value)}
                          required
                          disabled={savingLibrarySub}
                          className="w-full bg-white border border-sage/25 rounded-xl py-2 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Pen Name (Optional)</label>
                        <input
                          type="text"
                          value={editPenName}
                          onChange={(e) => onChangeEditPenName(e.target.value)}
                          placeholder="Defaults to profile name"
                          disabled={savingLibrarySub}
                          className="w-full bg-white border border-sage/25 rounded-xl py-2 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Genre</label>
                        <select
                          value={editGenre}
                          onChange={(e) => onChangeEditGenre(e.target.value)}
                          disabled={savingLibrarySub}
                          className="w-full bg-white border border-sage/25 rounded-xl py-2 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-burgundy"
                        >
                          {genres.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-left">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Teaser</label>
                        <span className="text-[9px] font-bold text-ink/40">{editLogline.length} / 200 chars</span>
                      </div>
                      <textarea
                        value={editLogline}
                        maxLength={200}
                        onChange={(e) => onChangeEditLogline(e.target.value)}
                        required
                        rows={2}
                        disabled={savingLibrarySub}
                        className="w-full bg-white border border-sage/25 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 resize-none leading-relaxed"
                      />
                    </div>

                    <div className="space-y-1.5 text-left">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Manuscript Body</label>
                        <span className="text-[9px] font-bold text-[#8B7355] bg-[#EADFC9]/40 py-0.5 px-2 rounded-full">
                          {editBodyText.trim() === '' ? 0 : editBodyText.trim().split(/\s+/).filter(Boolean).length} words
                        </span>
                      </div>
                      <textarea
                        value={editBodyText}
                        onChange={(e) => onChangeEditBodyText(e.target.value)}
                        required
                        rows={10}
                        disabled={savingLibrarySub}
                        className="w-full bg-white border border-sage/25 rounded-xl p-4 focus:outline-none focus:border-burgundy text-xs font-serif leading-relaxed text-ink resize-none max-h-[30vh]"
                      />
                    </div>

                    {selectedSubForEdit.batchStatus === 'archived' && (
                      <div className="bg-[#FAF6F0] border border-sage/20 rounded-2xl p-4 space-y-3 text-left">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60 block">Revision Mode</label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => onChangeEditSaveMode('update')}
                            className={`p-3 rounded-xl border flex flex-col items-start gap-1 transition-all text-left cursor-pointer ${
                              editSaveMode === 'update'
                                ? 'bg-burgundy/5 border-burgundy shadow-sm'
                                : 'bg-white border-sage/15 hover:border-sage/40'
                            }`}
                          >
                            <span className="text-[10px] font-bold text-burgundy uppercase tracking-wider">Update Original</span>
                            <span className="text-[9px] text-ink/50 leading-normal font-serif">
                              Saves edits directly in-place. Treasure notes display a &apos;Revised&apos; warning badge.
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onChangeEditSaveMode('revision')}
                            className={`p-3 rounded-xl border flex flex-col items-start gap-1 transition-all text-left cursor-pointer ${
                              editSaveMode === 'revision'
                                ? 'bg-burgundy/5 border-burgundy shadow-sm'
                                : 'bg-white border-sage/15 hover:border-sage/40'
                            }`}
                          >
                            <span className="text-[10px] font-bold text-burgundy uppercase tracking-wider">Submit as New Copy</span>
                            <span className="text-[9px] text-ink/50 leading-normal font-serif">
                              Creates a fresh queued submission for the next Saturday drop to get new feedback.
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                    {librarySuccess && (
                      <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-700 text-xs font-bold rounded-xl flex items-center gap-2">
                        <CheckCircle2 size={16} />
                        <span>{librarySuccess}</span>
                      </div>
                    )}

                    {libraryError && (
                      <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
                        <X size={16} className="bg-red-700 text-white rounded-full p-0.5" />
                        <span>{libraryError}</span>
                      </div>
                    )}

                    <div className="border-t border-sage/15 pt-4 mt-6 flex justify-end gap-3">
                      <button
                        type="button"
                        disabled={savingLibrarySub}
                        onClick={onCloseEditModal}
                        className="bg-white hover:bg-sage/10 text-ink border border-sage/30 px-6 py-2.5 rounded-xl font-bold transition-all text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingLibrarySub}
                        className="bg-burgundy hover:bg-ink text-cream border border-burgundy/15 px-6 py-2.5 rounded-xl font-bold transition-all text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                      >
                        {savingLibrarySub ? 'Saving...' : 'Save Manuscript'}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Academic / Exam Sabbatical Shield Request Modal */}
      {mounted &&
        showSabbaticalModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 bg-ink/75 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-sage/20 rounded-[32px] p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 relative"
            >
              <button
                type="button"
                onClick={onCloseSabbaticalModal}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-sage/10 text-ink/40 hover:text-ink transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-burgundy/10 text-burgundy text-[10px] font-bold uppercase tracking-wider">
                  <GraduationCap size={13} />
                  <span>Academic Policy</span>
                </div>
                <h3 className="text-xl font-display font-extrabold text-burgundy">Request Sabbatical Shield</h3>
                <p className="text-xs text-ink/60 font-serif">
                  Freeze review quotas and strike evaluations for your selected duration.
                </p>
              </div>

              <form onSubmit={onRequestSabbatical} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">Select Shield Duration</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeSabbaticalDays(30)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        sabbaticalDays === 30
                          ? 'bg-burgundy/5 border-burgundy shadow-sm text-burgundy font-bold'
                          : 'bg-white border-sage/20 text-ink/70 hover:border-sage/40'
                      }`}
                    >
                      <div className="text-xs font-bold font-sans">30 Days</div>
                      <div className="text-[10px] font-serif text-ink/50 mt-0.5">Semester Exams</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeSabbaticalDays(60)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        sabbaticalDays === 60
                          ? 'bg-burgundy/5 border-burgundy shadow-sm text-burgundy font-bold'
                          : 'bg-white border-sage/20 text-ink/70 hover:border-sage/40'
                      }`}
                    >
                      <div className="text-xs font-bold font-sans">60 Days</div>
                      <div className="text-[10px] font-serif text-ink/50 mt-0.5">Thesis / Final Project</div>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink/60">Reason / Institution (Optional)</label>
                  <input
                    type="text"
                    value={sabbaticalReason}
                    onChange={(e) => onChangeSabbaticalReason(e.target.value)}
                    placeholder="e.g. UNILAG Semester Finals / Law School Prep"
                    className="w-full bg-cream/20 border border-sage/25 rounded-xl py-2.5 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                  />
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] font-serif text-amber-900 leading-relaxed">
                  <strong>Note:</strong> Academic sabbaticals are limited to once per calendar year. Once granted, review strikes and BOTM reading misses will be waived for {sabbaticalDays} days.
                </div>

                {sabbaticalSuccess && (
                  <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-700 text-xs font-bold rounded-xl flex items-center gap-2">
                    <CheckCircle2 size={16} />
                    <span>{sabbaticalSuccess}</span>
                  </div>
                )}

                {sabbaticalError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
                    <X size={16} className="bg-red-700 text-white rounded-full p-0.5" />
                    <span>{sabbaticalError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onCloseSabbaticalModal}
                    className="px-5 py-2.5 rounded-xl border border-sage/20 text-ink/60 text-xs font-bold hover:bg-sage/5 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingSabbatical}
                    className="bg-burgundy hover:bg-ink text-cream font-bold text-xs py-2.5 px-6 rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    {submittingSabbatical ? 'Activating...' : `Activate ${sabbaticalDays}-Day Shield`}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>,
          document.body
        )}
    </>
  );
}
