"use client";

import { useState, useEffect, useCallback } from 'react';
import { BookMarked, Loader2, ArrowUpRight, CheckCircle2, Trash2, ThumbsUp } from 'lucide-react';

export default function AdminBookBankSection({ onError }) {
  const [entries, setEntries] = useState([]);
  const [targetMonthYear, setTargetMonthYear] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/book-bank', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setEntries(data.entries || []);
        setTargetMonthYear(data.targetMonthYear || '');
      }
    } catch (err) {
      console.error('Failed to fetch admin Book Bank:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const handleStatusChange = async (entryId, nextStatus) => {
    setBusyId(entryId);
    setStatusMessage(null);
    onError?.(null);
    try {
      const res = await fetch('/api/admin/book-bank', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entryId, status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage(data.message);
        await loadEntries();
      } else {
        onError?.(data.error || 'Failed to update status.');
      }
    } catch {
      onError?.('Connection error updating Book Bank status.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePromoteToBallot = async (entry) => {
    setBusyId(entry.id);
    setStatusMessage(null);
    onError?.(null);
    try {
      const res = await fetch('/api/admin/book-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entryId: entry.id }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage(data.message);
        await loadEntries();
      } else {
        onError?.(data.error || 'Could not promote to ballot.');
      }
    } catch {
      onError?.('Connection error promoting to ballot.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (entry) => {
    if (!confirm(`Delete "${entry.title}" by ${entry.author} from the Book Bank?`)) return;
    setBusyId(entry.id);
    setStatusMessage(null);
    onError?.(null);
    try {
      const res = await fetch(`/api/admin/book-bank?id=${entry.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setStatusMessage(data.message);
        await loadEntries();
      } else {
        onError?.(data.error || 'Failed to delete entry.');
      }
    } catch {
      onError?.('Connection error deleting entry.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-cream/15 border border-sage/25 p-6 sm:p-8 rounded-3xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-xl text-burgundy flex items-center gap-2">
            <BookMarked size={18} className="text-[#c96a42]" /> Community Book Bank Curation
          </h4>
          <p className="text-[11px] text-ink/55 mt-0.5">
            Member-banked reading wishes ranked by co-signs. Promote top picks directly onto the{' '}
            <strong>{targetMonthYear || 'next'}</strong> BOTM Ballot or mark books as Shortlisted / Read.
          </p>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-burgundy/10 text-burgundy font-bold self-start sm:self-center">
          {entries.length} {entries.length === 1 ? 'Book' : 'Books'}
        </span>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center text-xs text-ink/45 font-bold">
          <Loader2 size={15} className="animate-spin mr-2 text-burgundy" /> Loading Book Bank...
        </div>
      ) : entries.length === 0 ? (
        <div className="py-8 text-center text-xs text-ink/50 italic font-serif bg-white/50 rounded-2xl border border-dashed border-sage/30">
          No books have been banked yet. Once members drop recommendations in /discussion, they will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="bg-white border border-sage/20 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#20070e] text-[#FBF7EE] text-[10px] font-bold">
                    <ThumbsUp size={10} className="text-[#F2A98A]" /> {entry.secondsCount}
                  </span>
                  <h5 className="font-display font-bold text-sm text-burgundy">
                    &ldquo;{entry.title}&rdquo;
                  </h5>
                  <span className="text-xs font-serif italic text-[#c96a42]">by {entry.author}</span>
                  {entry.genreTag && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cream text-ink/70 border border-sage/20">
                      {entry.genreTag}
                    </span>
                  )}
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      entry.status === 'read'
                        ? 'bg-emerald-100 text-emerald-800'
                        : entry.status === 'shortlisted'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-sage/15 text-ink/60'
                    }`}
                  >
                    {entry.status}
                  </span>
                </div>
                <p className="text-xs text-ink/75 font-serif leading-relaxed">{entry.reason}</p>
                <p className="text-[10px] text-ink/45">
                  Banked by <strong>{entry.suggestedBy}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {entry.status !== 'read' && (
                  <button
                    type="button"
                    disabled={busyId === entry.id}
                    onClick={() => handlePromoteToBallot(entry)}
                    className="px-3 py-1.5 rounded-xl bg-burgundy hover:bg-ink text-cream text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <ArrowUpRight size={12} /> Promote to Ballot
                  </button>
                )}

                <select
                  value={entry.status}
                  disabled={busyId === entry.id}
                  onChange={(e) => handleStatusChange(entry.id, e.target.value)}
                  className="bg-cream/60 border border-sage/25 rounded-xl px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-ink cursor-pointer focus:outline-none focus:border-burgundy"
                >
                  <option value="open">Open</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="read">Read</option>
                </select>

                <button
                  type="button"
                  disabled={busyId === entry.id}
                  onClick={() => handleDelete(entry)}
                  className="p-1.5 rounded-xl text-ink/35 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
                  title="Delete Book Bank entry"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
