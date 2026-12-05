"use client";

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Sparkles,
  HeartHandshake,
  Shuffle,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
} from 'lucide-react';
import { formatMonthLabel } from '@/lib/paperBuddiesCore';

export default function AdminPaperBuddiesTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [runningMatch, setRunningMatch] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadBuddies = useCallback(async (monthParam = '') => {
    setLoading(true);
    try {
      const qs = monthParam ? `?month=${encodeURIComponent(monthParam)}` : '';
      const res = await fetch(`/api/admin/paper-buddies${qs}`, { cache: 'no-store' });
      const json = await res.json();
      if (json.success) {
        setData(json);
        if (!monthParam) {
          setSelectedMonth(json.selectedMonth || json.nextMonth);
        }
      }
    } catch (err) {
      console.error('Failed to load Paper Buddies admin data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuddies();
  }, [loadBuddies]);

  const handleMonthSwitch = (m) => {
    setSelectedMonth(m);
    setFeedback(null);
    loadBuddies(m);
  };

  const handleRunMatching = async () => {
    if (!selectedMonth) return;
    if (
      !window.confirm(
        `Run Paper Buddy matching for ${formatMonthLabel(selectedMonth)}? Matched members will receive in-app, push, and email notifications.`
      )
    ) {
      return;
    }

    setRunningMatch(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/paper-buddies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cycleMonth: selectedMonth }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback({ type: 'success', text: json.message });
        await loadBuddies(selectedMonth);
      } else {
        setFeedback({ type: 'error', text: json.error || 'Matching failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while running matching.' });
    } finally {
      setRunningMatch(false);
    }
  };

  const signups = data?.signups || [];
  const groups = data?.groups || [];
  const pendingSignups = signups.filter((s) => s.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Header + Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage/15 pb-4">
        <div>
          <h3 className="font-display text-2xl text-burgundy">Paper Buddies Control</h3>
          <p className="text-xs text-ink/60 mt-0.5">
            Inspect opted-in BOTM reviewers, review pairing circles, or trigger monthly matching manually.
          </p>
        </div>

        {data && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleMonthSwitch(data.currentMonth)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedMonth === data.currentMonth
                  ? 'bg-burgundy text-cream border-burgundy'
                  : 'bg-white text-ink/70 border-sage/20 hover:border-burgundy/40'
              }`}
            >
              {formatMonthLabel(data.currentMonth)} (Current)
            </button>
            <button
              type="button"
              onClick={() => handleMonthSwitch(data.nextMonth)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                selectedMonth === data.nextMonth
                  ? 'bg-burgundy text-cream border-burgundy'
                  : 'bg-white text-ink/70 border-sage/20 hover:border-burgundy/40'
              }`}
            >
              {formatMonthLabel(data.nextMonth)} ({data.pendingNextMonthCount || 0} Pending)
            </button>
            <button
              type="button"
              onClick={() => loadBuddies(selectedMonth)}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-cream/60 border border-sage/20 text-ink/70 hover:text-burgundy cursor-pointer"
              title="Refresh"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-red-50 border border-red-200 text-red-900'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-ink/50 flex items-center justify-center gap-2">
          <Loader2 size={16} className="animate-spin text-burgundy" /> Loading Paper Buddies...
        </div>
      ) : (
        <>
          {/* Summary Stats + Manual Trigger */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-cream/30 border border-sage/20 rounded-2xl p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink/50">
                Total Signups
              </div>
              <div className="text-2xl font-display font-bold text-burgundy mt-1">
                {signups.length}
              </div>
            </div>
            <div className="bg-cream/30 border border-sage/20 rounded-2xl p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink/50">
                Pending Queue
              </div>
              <div className="text-2xl font-display font-bold text-[#c96a42] mt-1">
                {pendingSignups.length}
              </div>
            </div>
            <div className="bg-cream/30 border border-sage/20 rounded-2xl p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink/50">
                Matched Circles
              </div>
              <div className="text-2xl font-display font-bold text-emerald-700 mt-1">
                {groups.length}
              </div>
            </div>
            <div className="bg-cream/30 border border-sage/20 rounded-2xl p-4 flex items-center justify-center">
              <button
                type="button"
                disabled={runningMatch || groups.length > 0 || pendingSignups.length < 2}
                onClick={handleRunMatching}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-burgundy hover:bg-ink text-cream text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                {runningMatch ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Play size={14} />
                )}
                <span>{groups.length > 0 ? 'Already Matched' : 'Run Matching'}</span>
              </button>
            </div>
          </div>

          {/* Matched Circles */}
          {groups.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-display text-lg text-burgundy">
                Matched Circles ({groups.length})
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {groups.map((g) => (
                  <div
                    key={g.id}
                    className="p-4 rounded-2xl bg-white border border-sage/20 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-burgundy/10 text-burgundy text-[10px] font-bold uppercase tracking-wider">
                        {g.matchType === 'mutual' ? (
                          <>
                            <HeartHandshake size={11} /> Mutual
                          </>
                        ) : g.matchType === 'golden_trio' ? (
                          <>
                            <Sparkles size={11} /> Golden Trio
                          </>
                        ) : (
                          <>
                            <Shuffle size={11} /> Random
                          </>
                        )}
                      </span>
                      <span className="text-[10px] font-bold text-ink/55">
                        {g.completionBonusAwarded ? '🎉 +25 🍂 Awarded' : 'In Progress'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {g.members.map((m) => (
                        <div
                          key={m.userId}
                          className="flex items-center justify-between text-xs bg-cream/40 px-3 py-2 rounded-xl"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-ink">{m.fullName}</span>
                            {m.alias && (
                              <span className="ml-1.5 font-mono text-[10px] text-[#c96a42]">
                                @{m.alias}
                              </span>
                            )}
                            <span className="ml-2 text-[10px] text-ink/50">
                              ({m.chapterName || 'Other'})
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-bold ${
                              m.finishedTargetBotm ? 'text-emerald-700' : 'text-ink/40'
                            }`}
                          >
                            {m.finishedTargetBotm ? 'Finished ✓' : 'Reading'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Opt-in Roster */}
          <div className="space-y-3">
            <h4 className="font-display text-lg text-burgundy flex items-center gap-2">
              <Users size={18} className="text-[#c96a42]" />
              <span>Opt-In Roster for {formatMonthLabel(selectedMonth)} ({signups.length})</span>
            </h4>
            {signups.length === 0 ? (
              <div className="p-8 rounded-2xl bg-cream/30 border border-dashed border-sage/30 text-center text-xs text-ink/55 font-serif italic">
                No Paper Buddy signups recorded yet for {formatMonthLabel(selectedMonth)}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {signups.map((s) => (
                  <div
                    key={s.id}
                    className="p-3.5 rounded-2xl bg-white border border-sage/20 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ink truncate">
                        {s.userName}
                        {s.userAlias && (
                          <span className="ml-1.5 font-mono text-[10px] text-[#c96a42]">
                            @{s.userAlias}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-ink/55 mt-0.5">
                        {s.chapterName || 'Other'} · Pick:{' '}
                        <strong>
                          {s.preferredBuddyId
                            ? `${s.preferredBuddyName}${
                                s.preferredBuddyAlias ? ` (@${s.preferredBuddyAlias})` : ''
                              }`
                            : 'Random Pool'}
                        </strong>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        s.status === 'matched'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
