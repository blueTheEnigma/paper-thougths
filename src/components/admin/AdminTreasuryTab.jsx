"use client";

import { useState, useEffect, useCallback } from 'react';
import {
  Coins,
  MapPin,
  CheckCircle2,
  Loader2,
  Download,
  RefreshCw,
  Receipt,
  X,
  ArrowUpRight,
  Banknote,
  Feather,
  ShieldCheck,
  QrCode,
  Clock,
} from 'lucide-react';
import { formatMonthLabel } from '@/lib/paperBuddiesCore';
import { exportChapterGuestQrCard } from '@/lib/broadsheetCard';

export default function AdminTreasuryTab() {
  const [report, setReport] = useState(null);
  const [dwellStats, setDwellStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedChapterFilter, setSelectedChapterFilter] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Redemption modal state
  const [redeemTarget, setRedeemTarget] = useState(null);
  const [accountantName, setAccountantName] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('bank_transfer');
  const [payoutReference, setPayoutReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submittingRedeem, setSubmittingRedeem] = useState(false);

  const loadTreasury = useCallback(async (monthParam = '', chapterParam = '') => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (monthParam) qs.set('month', monthParam);
      if (chapterParam) qs.set('chapterId', chapterParam);
      const queryStr = qs.toString() ? `?${qs.toString()}` : '';
      const [res, dwellRes] = await Promise.all([
        fetch(`/api/admin/treasury${queryStr}`, { cache: 'no-store' }),
        fetch('/api/analytics/dwell?days=30', { cache: 'no-store' }).catch(() => null),
      ]);
      const data = await res.json();
      if (data.success) {
        setReport(data);
        if (!monthParam) {
          setSelectedMonth(data.cycleMonth);
        }
      }
      if (dwellRes && dwellRes.ok) {
        const dwellJson = await dwellRes.json();
        if (dwellJson.success) {
          setDwellStats(dwellJson);
        }
      }
    } catch (err) {
      console.error('Failed to load Chapter Treasury:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTreasury();
  }, [loadTreasury]);

  const handleMonthChange = (m) => {
    setSelectedMonth(m);
    setFeedback(null);
    loadTreasury(m, selectedChapterFilter);
  };

  const handleChapterFilterChange = (cId) => {
    setSelectedChapterFilter(cId);
    loadTreasury(selectedMonth, cId);
  };

  const handleRedeemSubmit = async (e) => {
    e.preventDefault();
    if (!redeemTarget) return;
    setSubmittingRedeem(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/admin/treasury', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterId: redeemTarget.chapterId,
          cycleMonth: report?.cycleMonth || selectedMonth,
          accountantName,
          payoutMethod,
          payoutReference,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setReport(data);
        setRedeemTarget(null);
        setAccountantName('');
        setPayoutReference('');
        setNotes('');
        setFeedback({ type: 'success', text: data.message });
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to redeem Leaves.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error while logging settlement.' });
    } finally {
      setSubmittingRedeem(false);
    }
  };

  const handleExportCsv = () => {
    if (!report?.ledger?.length) return;
    const headers = [
      'ID',
      'Date',
      'Month',
      'Chapter',
      'Contributor',
      'Member LK-ID',
      'Method',
      'Naira (NGN)',
      'Leaves',
      'Cash Value (NGN)',
      'Anonymous',
      'Paystack Ref',
      'Settlement Status',
    ];
    const rows = report.ledger.map((row) => [
      row.id,
      row.createdAt ? new Date(row.createdAt).toISOString() : '',
      row.contributionMonth || '',
      row.chapterName || '',
      row.memberName || row.donorName || '',
      row.memberLkId || 'Guest',
      row.contributionType === 'chapter_leaves' ? 'Leaves' : 'Paystack',
      row.nairaAmount || 0,
      row.leavesAmount || 0,
      row.cashEquivalentNaira || 0,
      row.isAnonymous ? 'Yes' : 'No',
      row.paystackReference || '',
      row.contributionType === 'chapter_leaves'
        ? row.leavesSettlementId
          ? `Redeemed (#${row.leavesSettlementId})`
          : 'Unredeemed'
        : 'Direct Cash (Paystack)',
    ]);

    const csv = [headers, ...rows]
      .map((line) =>
        line.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pt-chapter-treasury-${report.cycleMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const totals = report?.totals || {};
  const chapters = report?.chapters || [];
  const ledger = report?.ledger || [];
  const settlements = report?.settlements || [];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-sage/15 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#c96a42]">
            <ShieldCheck size={12} /> Treasurer &amp; Superadmin Audit Vault
          </div>
          <h3 className="font-display text-2xl text-burgundy">Chapter Treasury &amp; Leaves Redemption</h3>
          <p className="text-xs text-ink/60 mt-0.5">
            Track monthly chapter contributions (Paystack + Leaves at ₦{report?.nairaPerLeaf || 10}/Leaf) and settle Leaves into cash with Chapter Accountants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-sage/25 bg-white text-xs font-bold text-burgundy focus:outline-none focus:border-burgundy"
          >
            {(report?.availableMonths || []).map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)} ({m})
              </option>
            ))}
          </select>

          <select
            value={selectedChapterFilter}
            onChange={(e) => handleChapterFilterChange(e.target.value)}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-sage/25 bg-white text-xs font-bold text-ink focus:outline-none focus:border-burgundy"
          >
            <option value="">All Chapters</option>
            {chapters.map((ch) => (
              <option key={ch.chapterId} value={ch.chapterId}>
                {ch.chapterName}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!ledger.length}
            onClick={handleExportCsv}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-burgundy/10 hover:bg-burgundy/15 text-burgundy text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Download size={14} />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => loadTreasury(selectedMonth, selectedChapterFilter)}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-cream/60 border border-sage/20 text-ink/70 hover:text-burgundy cursor-pointer"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-red-50 border border-red-200 text-red-900'
          }`}
        >
          {feedback.type === 'success' && <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-xs text-ink/50 flex items-center justify-center gap-2">
          <Loader2 size={16} className="animate-spin text-burgundy" /> Loading Chapter Treasury...
        </div>
      ) : (
        <>
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-[#20070e] text-[#FBF7EE] p-4 sm:p-5 shadow-md">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#F2A98A]">
                Total Culture Fund
              </div>
              <div className="text-xl sm:text-2xl font-display font-bold mt-1">
                ₦{(totals.combinedCultureFundNaira || 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-[#FBF7EE]/65 mt-1">
                {totals.totalContributions || 0} contributions in {report?.cycleLabel}
              </div>
            </div>

            <div className="rounded-2xl bg-cream/40 border border-sage/20 p-4 sm:p-5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink/55">
                Paystack Cash
              </div>
              <div className="text-xl sm:text-2xl font-display font-bold text-burgundy mt-1">
                ₦{(totals.totalPaystackNaira || 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-ink/55 mt-1">Direct Naira inflow</div>
            </div>

            <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 sm:p-5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-900/75">
                Unredeemed Leaves
              </div>
              <div className="text-xl sm:text-2xl font-display font-bold text-amber-900 mt-1">
                {(totals.unredeemedLeaves || 0).toLocaleString()} 🍂
              </div>
              <div className="text-[10px] font-bold text-[#c96a42] mt-1">
                ₦{(totals.unredeemedLeavesNaira || 0).toLocaleString()} cash owed to chapters
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 sm:p-5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-900/75">
                Leaves Redeemed
              </div>
              <div className="text-xl sm:text-2xl font-display font-bold text-emerald-800 mt-1">
                ₦{(totals.redeemedLeavesNaira || 0).toLocaleString()}
              </div>
              <div className="text-[10px] text-emerald-800/75 mt-1">
                {(totals.redeemedLeaves || 0).toLocaleString()} 🍂 settled with accountants
              </div>
            </div>
          </div>

          {/* Per-Chapter Breakdown & Leaves Redemption */}
          <div className="space-y-3">
            <h4 className="font-display text-lg text-burgundy">
              Per-Chapter Breakdown ({report?.cycleLabel})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chapters.map((ch) => (
                <div
                  key={ch.chapterId}
                  className="rounded-3xl bg-white border border-sage/20 p-5 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="font-display text-lg font-bold text-burgundy flex items-center gap-1.5">
                        <MapPin size={16} className="text-[#c96a42]" />
                        {ch.chapterName}
                      </h5>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-cream text-ink/75 border border-sage/20">
                        {ch.contributorCount} {ch.contributorCount === 1 ? 'patron' : 'patrons'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-cream/45 border border-sage/15">
                        <div className="text-[9px] uppercase font-bold text-ink/50">Paystack</div>
                        <div className="text-xs sm:text-sm font-bold text-ink mt-0.5">
                          ₦{ch.paystackNaira.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/60">
                        <div className="text-[9px] uppercase font-bold text-amber-900/70">
                          Unredeemed
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5">
                          {ch.unredeemedLeaves} 🍂
                        </div>
                        <div className="text-[10px] font-bold text-[#c96a42]">
                          ₦{ch.unredeemedNaira.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/60">
                        <div className="text-[9px] uppercase font-bold text-emerald-900/70">
                          Redeemed
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-emerald-800 mt-0.5">
                          {ch.redeemedLeaves} 🍂
                        </div>
                        <div className="text-[10px] font-bold text-emerald-700">
                          ₦{ch.redeemedNaira.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sage/15">
                    <div className="text-xs font-bold text-burgundy">
                      Total: ₦{ch.combinedValueNaira.toLocaleString()}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          exportChapterGuestQrCard({
                            chapterName: ch.chapterName,
                            targetUrl: 'https://paperthoughts.org/patron?tab=chapter',
                          })
                        }
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-cream hover:bg-burgundy/10 text-burgundy border border-sage/25 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        title="Download printable physical meetup QR card"
                      >
                        <QrCode size={13} />
                        <span>Meetup QR</span>
                      </button>
                      {ch.unredeemedLeaves > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRedeemTarget(ch);
                            setFeedback(null);
                          }}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] hover:text-[#20070e] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Banknote size={14} />
                          <span>Redeem {ch.unredeemedLeaves} 🍂 (₦{ch.unredeemedNaira.toLocaleString()})</span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 size={13} /> All Leaves Settled
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Contributor Ledger (Mobile cards + Desktop table) */}
          <div className="space-y-3">
            <h4 className="font-display text-lg text-burgundy flex items-center gap-2">
              <Receipt size={18} className="text-[#c96a42]" />
              <span>Contributor Ledger ({ledger.length})</span>
            </h4>

            {ledger.length === 0 ? (
              <div className="p-8 rounded-2xl bg-cream/30 border border-dashed border-sage/30 text-center text-xs text-ink/55 font-serif italic">
                No chapter contributions logged for this filter yet.
              </div>
            ) : (
              <>
                {/* Mobile Card Stack */}
                <div className="space-y-2.5 md:hidden">
                  {ledger.map((row) => (
                    <div
                      key={row.id}
                      className="p-4 rounded-2xl bg-white border border-sage/20 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-ink">
                            {row.memberName || row.donorName}
                            {row.isAnonymous && (
                              <span className="ml-1.5 text-[10px] font-normal text-ink/50">
                                (Anon publicly)
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-ink/55">
                            {row.chapterName} · {row.memberLkId || 'Guest'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-burgundy">
                            ₦{row.cashEquivalentNaira.toLocaleString()}
                          </div>
                          {row.leavesAmount > 0 && (
                            <div className="text-[10px] text-[#c96a42] font-bold">
                              {row.leavesAmount} 🍂
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] pt-1 border-t border-sage/10">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            row.contributionType === 'chapter_leaves'
                              ? row.leavesSettlementId
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-800'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {row.contributionType === 'chapter_leaves'
                            ? row.leavesSettlementId
                              ? `Leaves Redeemed (#${row.leavesSettlementId})`
                              : 'Leaves Unredeemed'
                            : 'Paystack Paid'}
                        </span>
                        <span className="text-ink/50">
                          {row.createdAt ? new Date(row.createdAt).toLocaleDateString() : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto rounded-2xl border border-sage/20 bg-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-sage/15 bg-cream/40 text-[10px] uppercase tracking-wider text-ink/60">
                        <th className="py-3 px-4">Contributor</th>
                        <th className="py-3 px-4">Chapter</th>
                        <th className="py-3 px-4">Method</th>
                        <th className="py-3 px-4">Cash Value</th>
                        <th className="py-3 px-4">Ref / Status</th>
                        <th className="py-3 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sage/10">
                      {ledger.map((row) => (
                        <tr key={row.id} className="hover:bg-cream/20">
                          <td className="py-3 px-4">
                            <div className="font-bold text-ink">
                              {row.memberName || row.donorName}
                              {row.isAnonymous && (
                                <span className="ml-1.5 text-[10px] font-normal text-ink/45">
                                  (Anon)
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-ink/50">
                              {row.memberLkId || row.donorEmail || 'Guest'}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium">{row.chapterName}</td>
                          <td className="py-3 px-4">
                            {row.contributionType === 'chapter_leaves' ? (
                              <span className="inline-flex items-center gap-1 font-bold text-[#c96a42]">
                                <Feather size={12} /> {row.leavesAmount} 🍂
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold text-burgundy">
                                <Coins size={12} /> Paystack
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-bold text-ink">
                            ₦{row.cashEquivalentNaira.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            {row.contributionType === 'chapter_leaves' ? (
                              row.leavesSettlementId ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  Redeemed (#{row.leavesSettlementId})
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                  Pending Redemption
                                </span>
                              )
                            ) : (
                              <span className="font-mono text-[10px] text-ink/60">
                                {row.paystackReference || 'Verified'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-ink/60">
                            {row.createdAt ? new Date(row.createdAt).toLocaleDateString() : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Settlement Audit History */}
          <div className="space-y-3">
            <h4 className="font-display text-lg text-burgundy">
              Accountant Leaves Redemption Audit Log ({settlements.length})
            </h4>
            {settlements.length === 0 ? (
              <div className="p-6 rounded-2xl bg-cream/25 border border-dashed border-sage/25 text-xs text-ink/55 italic text-center">
                No Leaves redemptions settled yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {settlements.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-white border border-emerald-200/70 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-burgundy">
                        #{s.id} · {s.chapterName} ({formatMonthLabel(s.cycleMonth)})
                      </span>
                      <span className="text-xs font-extrabold text-emerald-700">
                        ₦{Number(s.cashEquivalentNaira).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-ink/75">
                      Redeemed <strong>{s.leavesRedeemed} 🍂</strong> to Chapter Accountant{' '}
                      <strong>{s.accountantName}</strong> via{' '}
                      <span className="uppercase font-mono text-[10px]">{s.payoutMethod}</span>
                      {s.payoutReference ? ` (Ref: ${s.payoutReference})` : ''}
                    </div>
                    {s.notes && (
                      <p className="text-[11px] font-serif italic text-ink/60">&ldquo;{s.notes}&rdquo;</p>
                    )}
                    <div className="text-[10px] text-ink/45 flex justify-between pt-1 border-t border-sage/10">
                      <span>Settled by {s.settledByName || 'Admin'}</span>
                      <span>{s.createdAt ? new Date(s.createdAt).toLocaleDateString() : ''}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Non-Member Dwell & Scroll Telemetry (Empirical Patron Timing Baseline) */}
          {dwellStats && (
            <div className="rounded-3xl bg-white border border-sage/20 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-sage/15 pb-3">
                <div>
                  <h4 className="font-display text-lg text-burgundy flex items-center gap-2">
                    <Clock size={17} className="text-[#c96a42]" />
                    <span>Non-Member Dwell &amp; Scroll Baseline ({dwellStats.windowDays}d)</span>
                  </h4>
                  <p className="text-[11px] text-ink/60">
                    Silent telemetry measuring real active reading time &amp; scroll depth before calibrating timed Patron nudges.
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-cream text-ink/70 border border-sage/20 self-start sm:self-center">
                  {dwellStats.nonMember?.samples || 0} Non-Member · {dwellStats.member?.samples || 0} Member samples
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-2xl bg-cream/40 border border-sage/15">
                  <div className="text-[10px] uppercase font-bold text-ink/50">Non-Member Mean</div>
                  <div className="text-lg font-display font-bold text-burgundy mt-0.5">
                    {dwellStats.nonMember?.meanSeconds || 0}s
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-cream/40 border border-sage/15">
                  <div className="text-[10px] uppercase font-bold text-ink/50">Median (p50)</div>
                  <div className="text-lg font-display font-bold text-burgundy mt-0.5">
                    {dwellStats.nonMember?.medianSeconds || 0}s
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-cream/40 border border-sage/15">
                  <div className="text-[10px] uppercase font-bold text-ink/50">Engaged (p75)</div>
                  <div className="text-lg font-display font-bold text-[#c96a42] mt-0.5">
                    {dwellStats.nonMember?.p75Seconds || 0}s
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-cream/40 border border-sage/15">
                  <div className="text-[10px] uppercase font-bold text-ink/50">Avg Scroll Depth</div>
                  <div className="text-lg font-display font-bold text-emerald-700 mt-0.5">
                    {dwellStats.nonMember?.meanScrollPct || 0}%
                  </div>
                </div>
              </div>

              {dwellStats.nonMemberByRoute?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {dwellStats.nonMemberByRoute.map((r) => (
                    <div
                      key={r.routeGroup}
                      className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-sage/15 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-burgundy">{r.routeGroup}</div>
                        <div className="text-[10px] text-ink/50">{r.samples} visits · {r.meanScrollPct}% scroll</div>
                      </div>
                      <div className="text-right font-mono text-[11px] font-bold text-ink">
                        <div>mean {r.meanSeconds}s</div>
                        <div className="text-[10px] text-[#c96a42]">p50 {r.medianSeconds}s</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Leaves Redemption Settlement Modal */}
      {redeemTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FAF7F2] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-sage/20 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#c96a42]">
                  Monthly Accountant Settlement
                </span>
                <h4 className="font-display text-xl font-bold text-burgundy">
                  Redeem {redeemTarget.chapterName} Leaves
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setRedeemTarget(null)}
                className="p-2 rounded-xl hover:bg-black/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#20070e] text-[#FBF7EE] flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#F2A98A]">
                  Leaves to Redeem ({report?.cycleLabel})
                </div>
                <div className="text-lg font-bold">{redeemTarget.unredeemedLeaves} 🍂</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-[#F2A98A]">
                  Cash Payout Due
                </div>
                <div className="text-xl font-display font-extrabold text-emerald-300">
                  ₦{redeemTarget.unredeemedNaira.toLocaleString()}
                </div>
              </div>
            </div>

            <form onSubmit={handleRedeemSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/70 mb-1">
                  Chapter Accountant Name *
                </label>
                <input
                  type="text"
                  required
                  value={accountantName}
                  onChange={(e) => setAccountantName(e.target.value)}
                  placeholder="e.g. Musa Abdullahi"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-sage/30 bg-white text-sm focus:outline-none focus:border-burgundy"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/70 mb-1">
                    Payout Method
                  </label>
                  <select
                    value={payoutMethod}
                    onChange={(e) => setPayoutMethod(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-sage/30 bg-white text-xs font-bold focus:outline-none focus:border-burgundy"
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cash">Cash Handoff</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/70 mb-1">
                    Transfer Ref (Optional)
                  </label>
                  <input
                    type="text"
                    value={payoutReference}
                    onChange={(e) => setPayoutReference(e.target.value)}
                    placeholder="e.g. NIP-99382"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-sage/30 bg-white text-xs focus:outline-none focus:border-burgundy"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/70 mb-1">
                  Audit Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="For physical meetup venue & refreshments..."
                  className="w-full px-3.5 py-2 rounded-xl border border-sage/30 bg-white text-xs focus:outline-none focus:border-burgundy"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRedeemTarget(null)}
                  className="flex-1 min-h-[46px] rounded-xl border border-sage/30 text-xs font-bold text-ink/75 hover:bg-black/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRedeem || !accountantName.trim()}
                  className="flex-1 min-h-[46px] rounded-xl bg-burgundy hover:bg-ink text-cream text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {submittingRedeem ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <>
                      <span>Confirm Settlement</span>
                      <ArrowUpRight size={14} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
