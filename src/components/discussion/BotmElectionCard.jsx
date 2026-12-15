"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, CheckCircle2, Vote, Feather, BookMarked } from 'lucide-react';
import BookBankPanel from '@/components/discussion/BookBankPanel';

export default function BotmElectionCard({
  activeBook,
  qualifyingBotm,
  profile,
  votingMonthYear,
  suggestions,
  suggestionsLoading,
  userVotedSuggestionId,
  hasReviewedPastBotm,
  botmTab,
  setBotmTab,
  submittingVote,
  onVote,
  suggestTitle,
  setSuggestTitle,
  suggestAuthor,
  setSuggestAuthor,
  suggestTeaser,
  setSuggestTeaser,
  submittingSuggestion,
  suggestError,
  suggestSuccess,
  onSuggestBook,
  onPullFromBookBank,
}) {
  const [bankCount, setBankCount] = useState(null);

  const mySug = profile
    ? suggestions.find(
        (sug) =>
          (profile.id && sug.userId === profile.id) ||
          sug.suggestedBy === profile.name ||
          sug.suggestedBy === profile.fullName
      )
    : null;

  return (
    <div
      id="botm-election-card"
      className="scroll-mt-24 bg-white rounded-3xl p-4 sm:p-7 border border-sage/20 shadow-sm space-y-5"
    >
      <div className="border-b border-sage/10 pb-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#c96a42]">
            {votingMonthYear || 'Next Cycle'} Selection
          </span>
          {suggestions.length > 0 && (
            <span className="text-[9px] font-sans font-bold uppercase tracking-wider bg-burgundy/10 text-burgundy px-2.5 py-0.5 rounded-full border border-burgundy/15">
              {suggestions.length} {suggestions.length === 1 ? 'Nominee' : 'Nominees'}
            </span>
          )}
        </div>
        <h3 className="text-xl font-display font-extrabold text-burgundy leading-snug">
          Shape Our Next Read
        </h3>
        <p className="text-xs text-ink/60 font-serif leading-relaxed mt-1">
          Vote on next month&apos;s ballot after reviewing &ldquo;{qualifyingBotm?.title || activeBook?.title}&rdquo;, or drop any book you love into the open Book Bank anytime.
        </p>

        <div className="grid grid-cols-3 bg-cream/60 p-1 rounded-2xl border border-sage/15 mt-4 gap-1">
          <button
            type="button"
            onClick={() => setBotmTab('ballot')}
            className={`min-h-[42px] py-2 px-1.5 text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-normal sm:tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              botmTab === 'ballot' ? 'bg-burgundy text-cream shadow-sm' : 'text-ink/55 hover:text-ink'
            }`}
          >
            <Vote size={13} className="shrink-0" />
            <span>Ballot</span>
            <span
              className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                botmTab === 'ballot' ? 'bg-white/20 text-cream' : 'bg-black/5 text-ink/60'
              }`}
            >
              {suggestions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBotmTab('suggest')}
            className={`min-h-[42px] py-2 px-1.5 text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-normal sm:tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              botmTab === 'suggest' ? 'bg-burgundy text-cream shadow-sm' : 'text-ink/55 hover:text-ink'
            }`}
          >
            <Feather size={13} className="shrink-0" />
            <span>Nominate</span>
          </button>

          <button
            type="button"
            onClick={() => setBotmTab('bank')}
            className={`min-h-[42px] py-2 px-1.5 text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-normal sm:tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1 ${
              botmTab === 'bank' ? 'bg-burgundy text-cream shadow-sm' : 'text-ink/55 hover:text-ink'
            }`}
          >
            <BookMarked size={13} className="shrink-0" />
            <span>Bank</span>
            {bankCount !== null && (
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                  botmTab === 'bank' ? 'bg-white/20 text-cream' : 'bg-[#c96a42]/15 text-[#c96a42]'
                }`}
              >
                {bankCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab 1: Candidate Ballot */}
      {botmTab === 'ballot' && (
        <div className="space-y-4">
          {!profile ? (
            <div className="bg-cream/40 p-5 rounded-2xl text-center border border-sage/15 space-y-3">
              <p className="text-xs text-ink/75 font-serif">
                Sign in to view candidate books and cast your vote for the next cycle.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
                <Link
                  href="/sign-in?redirect_url=/discussion"
                  className="w-full sm:w-auto min-h-[40px] bg-burgundy text-cream text-[10px] font-sans font-bold uppercase tracking-widest px-5 py-2.5 rounded-xl inline-flex items-center justify-center hover:bg-ink hover:text-white transition-colors cursor-pointer shadow-sm"
                >
                  Sign In to Vote
                </Link>
                <button
                  type="button"
                  onClick={() => setBotmTab('bank')}
                  className="w-full sm:w-auto min-h-[40px] bg-white text-burgundy border border-burgundy/20 text-[10px] font-sans font-bold uppercase tracking-wider px-4 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 hover:bg-burgundy/5 transition-colors cursor-pointer"
                >
                  <BookMarked size={12} className="text-[#c96a42]" />
                  <span>Browse Book Bank</span>
                </button>
              </div>
            </div>
          ) : !hasReviewedPastBotm ? (
            <div className="bg-[#FAF7F0] border border-[#c96a42]/30 p-5 rounded-2xl text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-[#c96a42]/15 text-[#c96a42] flex items-center justify-center mx-auto text-base">
                🔒
              </div>
              <h4 className="font-display text-sm font-bold text-burgundy">Merit Ballot Locked</h4>
              <p className="text-xs text-ink/75 font-serif leading-relaxed max-w-sm mx-auto">
                To cast your vote for next month&apos;s Book of the Month, submit your review for{' '}
                <strong>&ldquo;{qualifyingBotm?.title || activeBook?.title || 'the current Book of the Month'}&rdquo;</strong>{' '}
                above first.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 350, behavior: 'smooth' })}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#c96a42] hover:bg-[#b05832] text-cream text-[11px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  <span>Review &ldquo;{qualifyingBotm?.title || activeBook?.title}&rdquo; to Unlock ✍️</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBotmTab('bank')}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-burgundy/5 text-burgundy border border-burgundy/20 text-[11px] font-bold rounded-xl transition-all cursor-pointer"
                >
                  <BookMarked size={13} className="text-[#c96a42]" />
                  <span>Or browse &amp; suggest in the open Book Bank →</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {suggestionsLoading ? (
                <div className="flex items-center justify-center py-6 text-xs font-bold text-ink/40">
                  <Loader2 size={16} className="animate-spin mr-2 text-burgundy" /> Loading candidate books...
                </div>
              ) : suggestions.length === 0 ? (
                <div className="p-6 bg-cream/30 border border-dashed border-sage/30 rounded-2xl text-center space-y-3">
                  <p className="text-xs text-ink/60 font-serif italic">
                    No candidate books have been nominated yet for {votingMonthYear || 'next month'}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBotmTab('suggest')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy hover:bg-ink text-cream text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    <span>💡 Be the First to Nominate a Book</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {suggestions.map((sug) => {
                    const hasVotedThis = userVotedSuggestionId === sug.id;
                    const hasVotedAny = userVotedSuggestionId !== null;
                    return (
                      <div
                        key={sug.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          hasVotedThis
                            ? 'bg-emerald-50/60 border-emerald-300 shadow-sm ring-1 ring-emerald-300'
                            : 'bg-[#FBF7EE]/80 border-sage/20 hover:border-burgundy/30'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-3">
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-display font-extrabold text-sm text-burgundy leading-tight">
                                &ldquo;{sug.title}&rdquo;
                              </h4>
                              <span className="text-[11px] text-[#c96a42] font-serif italic">by {sug.author}</span>
                            </div>
                            <p className="text-xs text-ink/75 font-serif line-clamp-3 leading-relaxed">{sug.teaser}</p>
                            <div className="text-[10px] text-ink/45 font-sans pt-1">
                              Nominated by <span className="font-semibold text-ink/70">{sug.suggestedBy}</span>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <span className="text-[11px] font-display font-bold text-burgundy bg-burgundy/10 px-2.5 py-1 rounded-xl border border-burgundy/15">
                              {sug.votesCount || 0} {sug.votesCount === 1 ? 'vote' : 'votes'}
                            </span>
                            {hasVotedThis ? (
                              <span className="bg-emerald-600 text-cream font-bold text-[9px] px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm flex items-center gap-1">
                                <CheckCircle2 size={12} /> My Pick ✓
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={hasVotedAny || submittingVote}
                                onClick={() => onVote(sug.id)}
                                className="bg-burgundy hover:bg-ink text-cream disabled:opacity-40 text-[9px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm hover:scale-[1.02] active:scale-[0.98]"
                              >
                                {submittingVote ? 'Voting...' : 'Vote'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Nominate a Candidate */}
      {botmTab === 'suggest' && (
        <div className="space-y-4">
          {!profile ? (
            <div className="bg-cream/40 p-5 rounded-2xl text-center border border-sage/15">
              <p className="text-xs text-ink/75 font-serif mb-3">
                Sign in to nominate a book for the next Book of the Month cycle.
              </p>
              <Link
                href="/sign-in?redirect_url=/discussion"
                className="bg-burgundy text-cream text-[10px] font-sans font-bold uppercase tracking-widest px-5 py-2.5 rounded-xl inline-block hover:bg-ink hover:text-white transition-colors cursor-pointer shadow-sm"
              >
                Sign In
              </Link>
            </div>
          ) : !hasReviewedPastBotm ? (
            <div className="bg-[#FAF7F0] border border-[#c96a42]/30 p-5 rounded-2xl text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-[#c96a42]/15 text-[#c96a42] flex items-center justify-center mx-auto text-base">
                🔒
              </div>
              <h4 className="font-display text-sm font-bold text-burgundy">Nominations Locked</h4>
              <p className="text-xs text-ink/75 font-serif leading-relaxed max-w-sm mx-auto">
                Only active reviewers can nominate candidate books. Submit your review for{' '}
                <strong>&ldquo;{qualifyingBotm?.title || activeBook?.title || 'the current Book of the Month'}&rdquo;</strong>{' '}
                above to unlock.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 350, behavior: 'smooth' })}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#c96a42] hover:bg-[#b05832] text-cream text-[11px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-sm"
                >
                  <span>Review &ldquo;{qualifyingBotm?.title || activeBook?.title}&rdquo; to Unlock ✍️</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBotmTab('bank')}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-white hover:bg-burgundy/5 text-burgundy border border-burgundy/20 text-[11px] font-bold rounded-xl transition-all cursor-pointer"
                >
                  <BookMarked size={13} className="text-[#c96a42]" />
                  <span>Or drop a book in the open Book Bank anytime →</span>
                </button>
              </div>
            </div>
          ) : mySug ? (
            <div className="bg-emerald-50/70 border border-emerald-200 p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0" />
                <span className="text-xs font-sans font-bold uppercase tracking-wider">Candidate Nominated</span>
              </div>
              <div className="bg-white/80 p-3.5 rounded-xl border border-emerald-200 space-y-1">
                <p className="font-display font-bold text-sm text-burgundy">
                  &ldquo;{mySug.title}&rdquo;{' '}
                  <span className="text-xs font-serif text-[#c96a42] italic">by {mySug.author}</span>
                </p>
                <p className="text-xs text-ink/70 font-serif line-clamp-2">{mySug.teaser}</p>
                <div className="text-[10px] text-ink/50 pt-1 font-sans">
                  Current votes: <strong>{mySug.votesCount || 0}</strong>
                </div>
              </div>
              <p className="text-xs text-emerald-900/80 font-serif leading-relaxed">
                You have submitted your candidate for {votingMonthYear || 'the next cycle'}. You can now view the ballot
                and cast your vote!
              </p>
              <button
                type="button"
                onClick={() => setBotmTab('ballot')}
                className="w-full py-2.5 bg-burgundy hover:bg-ink text-cream text-xs font-sans font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                <span>
                  View Ballot &amp; Cast Your Vote ({suggestions.length}{' '}
                  {suggestions.length === 1 ? 'Nominee' : 'Nominees'}) →
                </span>
              </button>
            </div>
          ) : (
            <form onSubmit={onSuggestBook} className="space-y-3.5">
              {suggestError && (
                <div className="bg-red-50 border border-red-200 p-3 rounded-xl text-red-700 text-xs font-sans font-semibold">
                  {suggestError}
                </div>
              )}
              {suggestSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-emerald-800 text-xs font-sans font-semibold">
                  {suggestSuccess}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Book Title</label>
                  <input
                    type="text"
                    required
                    value={suggestTitle}
                    onChange={(e) => setSuggestTitle(e.target.value)}
                    placeholder="e.g. Skin of the Sea"
                    className="w-full min-h-[44px] bg-cream/40 border border-sage/20 rounded-xl px-3.5 py-2.5 text-base sm:text-xs focus:outline-none focus:border-burgundy text-ink font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Author</label>
                  <input
                    type="text"
                    required
                    value={suggestAuthor}
                    onChange={(e) => setSuggestAuthor(e.target.value)}
                    placeholder="e.g. Natasha Bowen"
                    className="w-full min-h-[44px] bg-cream/40 border border-sage/20 rounded-xl px-3.5 py-2.5 text-base sm:text-xs focus:outline-none focus:border-burgundy text-ink font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Teaser / Pitch</label>
                <textarea
                  required
                  rows={3}
                  value={suggestTeaser}
                  onChange={(e) => setSuggestTeaser(e.target.value)}
                  placeholder="Share an evocative excerpt or why our community should read this next..."
                  className="w-full bg-cream/40 border border-sage/20 rounded-xl p-3.5 text-base sm:text-xs focus:outline-none focus:border-burgundy text-ink resize-none leading-relaxed font-serif"
                />
              </div>

              <button
                type="submit"
                disabled={submittingSuggestion}
                className="w-full bg-burgundy hover:bg-ink text-cream hover:text-white py-3 rounded-xl text-xs font-sans font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submittingSuggestion ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Submitting Nomination...</span>
                  </>
                ) : (
                  <span>Submit Nomination</span>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Tab 3: Evergreen Community Book Bank */}
      {botmTab === 'bank' && (
        <BookBankPanel
          profile={profile}
          activeBook={activeBook}
          votingMonthYear={votingMonthYear}
          hasReviewedPastBotm={hasReviewedPastBotm}
          hasUserNominated={Boolean(mySug)}
          onPullToBallot={onPullFromBookBank}
          onCountChange={setBankCount}
        />
      )}
    </div>
  );
}
