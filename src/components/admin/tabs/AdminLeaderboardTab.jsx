"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, RefreshCw, Loader2, Settings } from 'lucide-react';

function getMonthYearString() {
  const d = new Date();
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

export default function AdminLeaderboardTab({ members = [], onError }) {
  const [leaderboardMonthYear, setLeaderboardMonthYear] = useState(getMonthYearString);
  const [isGeneratingLeaderboard, setIsGeneratingLeaderboard] = useState(false);
  const [isPublishingLeaderboard, setIsPublishingLeaderboard] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState(null);

  const handleGenerateLeaderboard = async () => {
    if (!leaderboardMonthYear.trim()) {
      onError?.('Please specify a month/year (e.g. May 2026).');
      return;
    }
    setIsGeneratingLeaderboard(true);
    onError?.(null);
    try {
      const res = await fetch('/api/admin/leaderboard/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthYear: leaderboardMonthYear }),
      });
      const data = await res.json();
      if (data.success) {
        setLeaderboardData({
          generalBookieUserId: data.generalBookie?.id || null,
          generalBookieName: data.generalBookie?.name || '',
          generalBookieBook: data.generalBookie?.bookTitle || '',
          generalBookieText: '',

          abujaBookieUserId: data.abujaBookie?.id || null,
          abujaBookieName: data.abujaBookie?.name || '',
          abujaBookieBook: data.abujaBookie?.bookTitle || '',
          abujaBookieText: '',

          reviewWinnerUserId: data.nominations.reviewOfTheMonth.userId,
          reviewWinnerName: data.nominations.reviewOfTheMonth.name,
          reviewWinnerText: data.nominations.reviewOfTheMonth.text,

          authorWinnerUserId: data.nominations.authorOfTheMonth.userId,
          authorWinnerName: data.nominations.authorOfTheMonth.name,
          authorWinnerText: data.nominations.authorOfTheMonth.text,

          improvedWinnerUserId: data.nominations.mostImprovedAuthor.userId,
          improvedWinnerName: data.nominations.mostImprovedAuthor.name,
          improvedWinnerText: data.nominations.mostImprovedAuthor.text,
        });
      } else {
        onError?.(data.error || 'Failed to generate leaderboard suggestions.');
      }
    } catch {
      onError?.('Connection error occurred while generating leaderboard.');
    } finally {
      setIsGeneratingLeaderboard(false);
    }
  };

  const handlePublishLeaderboard = async () => {
    if (!leaderboardData) return;
    setIsPublishingLeaderboard(true);
    onError?.(null);
    try {
      const res = await fetch('/api/admin/leaderboard/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthYear: leaderboardMonthYear,
          generalBookieUserId: leaderboardData.generalBookieUserId,
          generalBookieText: leaderboardData.generalBookieText,
          abujaBookieUserId: leaderboardData.abujaBookieUserId,
          abujaBookieText: leaderboardData.abujaBookieText,
          reviewOfTheMonthUserId: leaderboardData.reviewWinnerUserId,
          reviewOfTheMonthText: leaderboardData.reviewWinnerText,
          authorOfTheMonthUserId: leaderboardData.authorWinnerUserId,
          authorOfTheMonthText: leaderboardData.authorWinnerText,
          mostImprovedAuthorUserId: leaderboardData.improvedWinnerUserId,
          mostImprovedAuthorText: leaderboardData.improvedWinnerText,
          published: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Leaderboard published successfully to the dashboard!');
      } else {
        onError?.(data.error || 'Failed to publish leaderboard.');
      }
    } catch {
      onError?.('Connection error occurred while publishing leaderboard.');
    } finally {
      setIsPublishingLeaderboard(false);
    }
  };

  const nomineeFields = [
    {
      label: 'Reviewer of the Month',
      userIdKey: 'reviewWinnerUserId',
      nameKey: 'reviewWinnerName',
      textKey: 'reviewWinnerText',
    },
    {
      label: 'Author of the Month',
      userIdKey: 'authorWinnerUserId',
      nameKey: 'authorWinnerName',
      textKey: 'authorWinnerText',
    },
    {
      label: 'Most Consistent Author',
      userIdKey: 'improvedWinnerUserId',
      nameKey: 'improvedWinnerName',
      textKey: 'improvedWinnerText',
    },
  ];

  return (
    <motion.div
      key="leaderboard"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="font-display text-2xl text-burgundy flex items-center gap-2">
            <Award className="text-burgundy" size={24} /> Clubhouse Honors &amp; Leaderboard
          </h3>
          <p className="text-[10px] text-ink/40 uppercase tracking-widest font-bold mt-1">
            Generate, customize, and publish monthly highlights and honors.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 items-stretch">
          <input
            type="text"
            value={leaderboardMonthYear}
            onChange={(e) => setLeaderboardMonthYear(e.target.value)}
            placeholder="e.g. May 2026"
            className="bg-white border border-sage/20 rounded-xl px-4 py-2 text-xs font-bold text-ink placeholder-ink/30"
          />
          <button
            type="button"
            onClick={handleGenerateLeaderboard}
            disabled={isGeneratingLeaderboard}
            className="bg-burgundy text-cream text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-ink transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {isGeneratingLeaderboard ? (
              <>
                <Loader2 size={12} className="animate-spin" />
                <span>Analyzing Stats...</span>
              </>
            ) : (
              <>
                <RefreshCw size={12} />
                <span>Generate with AI</span>
              </>
            )}
          </button>
        </div>
      </div>

      {leaderboardData ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-cream/15 border border-sage/25 p-6 sm:p-8 rounded-3xl space-y-6">
            <h4 className="font-bold text-ink text-sm flex items-center gap-2">
              <Settings size={16} className="text-burgundy" /> Customize Nominees ({leaderboardMonthYear})
            </h4>

            <div className="space-y-5">
              <div className="bg-white/50 p-4 rounded-2xl border border-sage/10">
                <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-burgundy block">
                  Sanctuary Bookie (Dynamic)
                </span>
                <span className="font-sans font-bold text-xs text-ink block mt-0.5">
                  {leaderboardData.generalBookieName || 'No bookie crowned yet.'}
                </span>
                <p className="text-[10px] text-ink/50 font-serif italic mt-1 leading-relaxed">
                  {leaderboardData.generalBookieBook
                    ? `Determined as first to finish and review "${leaderboardData.generalBookieBook}".`
                    : 'No active Book of the Month reviews found.'}
                </p>
              </div>

              {nomineeFields.map((field) => (
                <div key={field.userIdKey} className="bg-white/40 p-4 rounded-2xl border border-sage/10 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-accent">
                      {field.label}
                    </span>
                    <select
                      value={leaderboardData[field.userIdKey] || ''}
                      onChange={(e) => {
                        const id = parseInt(e.target.value, 10);
                        const name = members.find((m) => m.id === id)?.name || 'N/A';
                        setLeaderboardData((prev) => ({
                          ...prev,
                          [field.userIdKey]: id || null,
                          [field.nameKey]: name,
                        }));
                      }}
                      className="bg-white border border-sage/20 rounded-lg px-2 py-1 text-[11px] text-ink font-semibold focus:outline-none focus:border-burgundy"
                    >
                      <option value="">Select User...</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.chapter})
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    value={leaderboardData[field.textKey] || ''}
                    onChange={(e) => setLeaderboardData((prev) => ({ ...prev, [field.textKey]: e.target.value }))}
                    className="w-full bg-white border border-sage/20 rounded-xl p-3 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/30 resize-none font-serif leading-relaxed"
                  />
                </div>
              ))}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handlePublishLeaderboard}
                  disabled={isPublishingLeaderboard}
                  className="flex-1 bg-burgundy hover:bg-ink text-cream hover:text-white font-bold text-xs py-3.5 px-4 rounded-xl transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isPublishingLeaderboard ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Publishing Honors...</span>
                    </>
                  ) : (
                    <span>Save &amp; Publish Leaderboard</span>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h4 className="font-bold text-ink text-sm">Dashboard Widget Preview</h4>

            <div
              className="parchment-card p-6 relative overflow-hidden border border-accent/15 rounded-[24px] shadow-md text-left"
              style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(242,169,138,0.05) 0%, rgba(250,247,242,1) 85%)' }}
            >
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Award size={80} className="text-burgundy" />
              </div>

              <div className="relative z-10 space-y-4">
                <div className="flex justify-between items-center border-b border-sage/10 pb-3">
                  <div>
                    <h3 className="text-[9px] font-sans font-bold uppercase tracking-[0.2em] text-accent">Clubhouse Honors</h3>
                    <h4 className="font-display font-extrabold text-base text-burgundy mt-0.5">
                      🏆 Leaderboard: {leaderboardMonthYear}
                    </h4>
                  </div>
                  <span className="bg-primary/10 text-burgundy text-[8px] font-bold px-2 py-0.5 rounded-full border border-primary/20 uppercase tracking-widest">
                    Honors
                  </span>
                </div>

                <div className="space-y-4">
                  {leaderboardData.generalBookieName && (
                    <div className="bg-white/40 p-3 rounded-xl border border-sage/5 space-y-1">
                      <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-burgundy/85 flex items-center gap-1">
                        📖 Sanctuary Bookie
                      </span>
                      <span className="font-sans font-bold text-xs text-ink block">{leaderboardData.generalBookieName}</span>
                      <p className="text-[11px] text-ink/65 font-serif leading-normal italic">
                        &ldquo;{leaderboardData.generalBookieText || `First to complete '${leaderboardData.generalBookieBook || 'Book of the Month'}' and submit a review.`}&rdquo;
                      </p>
                    </div>
                  )}

                  {leaderboardData.reviewWinnerName && (
                    <div className="bg-white/40 p-3 rounded-xl border border-sage/5 space-y-1">
                      <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-accent block">
                        ✍️ Reviewer of the Month
                      </span>
                      <span className="font-sans font-bold text-xs text-ink block">{leaderboardData.reviewWinnerName}</span>
                      <p className="text-[11px] text-ink/75 font-serif leading-normal italic">
                        &ldquo;{leaderboardData.reviewWinnerText || 'Reasoning text will appear here...'}&rdquo;
                      </p>
                    </div>
                  )}

                  {leaderboardData.authorWinnerName && (
                    <div className="bg-white/40 p-3 rounded-xl border border-sage/5 space-y-1">
                      <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-accent block">
                        🖋️ Author of the Month
                      </span>
                      <span className="font-sans font-bold text-xs text-ink block">{leaderboardData.authorWinnerName}</span>
                      <p className="text-[11px] text-ink/75 font-serif leading-normal italic">
                        &ldquo;{leaderboardData.authorWinnerText || 'Reasoning text will appear here...'}&rdquo;
                      </p>
                    </div>
                  )}

                  {leaderboardData.improvedWinnerName && (
                    <div className="bg-white/40 p-3 rounded-xl border border-sage/5 space-y-1">
                      <span className="text-[9px] font-sans font-bold uppercase tracking-wider text-accent block">
                        🔥 Most Consistent
                      </span>
                      <span className="font-sans font-bold text-xs text-ink block">{leaderboardData.improvedWinnerName}</span>
                      <p className="text-[11px] text-ink/75 font-serif leading-normal italic">
                        &ldquo;{leaderboardData.improvedWinnerText || 'Reasoning text will appear here...'}&rdquo;
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-cream/10 border border-dashed border-sage/35 p-12 rounded-[24px] text-center space-y-4">
          <Award className="mx-auto text-ink/30 animate-pulse-subtle" size={48} />
          <div>
            <p className="text-ink/65 font-serif italic text-sm">No leaderboard draft loaded for {leaderboardMonthYear}.</p>
            <p className="text-[10px] text-ink/40 font-sans mt-1">
              Click the &ldquo;Generate with AI&rdquo; button above to pull user stats and analyze activity.
            </p>
          </div>
        </div>
      )}
    </motion.div>
  );
}
