"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Archive } from 'lucide-react';

export default function AdminSubmissionsTab({ submissions = [], onUpdateSubmission, onError }) {
  const [subFilter, setSubFilter] = useState('All');
  const [subSearch, setSubSearch] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const handleUpdateSubStatus = async (submissionId, newStatus) => {
    setActionLoadingId(submissionId);
    onError?.(null);
    try {
      const res = await fetch('/api/admin/submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        onUpdateSubmission?.(submissionId, newStatus);
      } else {
        onError?.(data.error || 'Failed to update submission status.');
      }
    } catch {
      onError?.('Connection error occurred.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredSubmissions = submissions.filter((s) => {
    const q = subSearch.toLowerCase();
    const matchesSearch =
      (s.title || '').toLowerCase().includes(q) || (s.author || '').toLowerCase().includes(q);
    const matchesFilter = subFilter === 'All' || s.status === subFilter;
    return matchesSearch && matchesFilter;
  });

  return (
    <motion.div
      key="submissions"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <h3 className="font-display text-2xl text-burgundy">Manuscript Submission Ledger</h3>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" size={14} />
            <input
              type="text"
              placeholder="Search title, author..."
              value={subSearch}
              onChange={(e) => setSubSearch(e.target.value)}
              className="bg-cream/30 border border-sage/20 rounded-xl py-2 pl-9 pr-4 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/40 w-44"
            />
          </div>

          <select
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
            className="bg-white border border-sage/20 rounded-xl py-2 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-burgundy"
          >
            <option value="All">All Batches</option>
            <option value="queued">Queued (Saturday drop)</option>
            <option value="active_batch">Active Batch</option>
            <option value="archived">Archived</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto -mx-6 sm:-mx-8">
        <table className="w-full text-left text-xs min-w-[800px]">
          <thead>
            <tr className="border-b border-sage/10 text-ink/40 uppercase tracking-wider font-bold">
              <th className="py-3 px-6">Manuscript Info</th>
              <th className="py-3 px-6">Author</th>
              <th className="py-3 px-6">Date Uploaded</th>
              <th className="py-3 px-6">Status</th>
              <th className="py-3 px-6 text-right">Moderation Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sage/5">
            {filteredSubmissions.map((s) => (
              <tr key={s.id} className="hover:bg-sage/5 transition-colors">
                <td className="py-4 px-6">
                  <div>
                    <div className="font-bold text-ink flex items-center gap-1.5">
                      {s.title}
                      {s.laurel && (
                        <span className="text-[10px] bg-accent/20 border border-accent/25 text-burgundy px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider scale-95 origin-left">
                          Weekly Laurel
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-ink/40 mt-1 flex items-center gap-2">
                      <span className="bg-sage/10 px-1.5 py-0.5 rounded font-bold">{s.genre}</span>
                      <span>·</span>
                      <span className="italic line-clamp-1 max-w-[300px]">&ldquo;{s.logline}&rdquo;</span>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6 font-medium text-ink/80">{s.author}</td>
                <td className="py-4 px-6 text-ink/60">{new Date(s.date).toLocaleDateString()}</td>
                <td className="py-4 px-6">
                  <span
                    className={`px-2 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                      s.status === 'active_batch'
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : s.status === 'queued'
                          ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                          : s.status === 'archived'
                            ? 'bg-sage/10 text-sage/80 border border-sage/15'
                            : 'bg-ink/5 text-ink/50'
                    }`}
                  >
                    {s.status}
                  </span>
                </td>
                <td className="py-4 px-6 text-right space-x-2">
                  {actionLoadingId === s.id ? (
                    <span className="text-[10px] text-ink/40 font-mono">Applying...</span>
                  ) : (
                    <>
                      {s.status !== 'active_batch' && (
                        <button
                          onClick={() => handleUpdateSubStatus(s.id, 'active_batch')}
                          className="bg-green-100 hover:bg-green-200 text-green-800 text-[10px] font-bold py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                        >
                          Promote to Active
                        </button>
                      )}
                      {s.status === 'active_batch' && (
                        <button
                          onClick={() => handleUpdateSubStatus(s.id, 'archived')}
                          className="bg-sage/10 hover:bg-sage/20 text-ink/80 text-[10px] font-bold py-1.5 px-3 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Archive size={11} /> Archive
                        </button>
                      )}
                      {s.status === 'active_batch' && (
                        <button
                          onClick={() => handleUpdateSubStatus(s.id, 'queued')}
                          className="bg-yellow-100 hover:bg-yellow-200 text-yellow-800 text-[10px] font-bold py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                        >
                          Queue Batch
                        </button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
