"use client";
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Snowflake, BarChart3, Star, Mail, Send, Download, Copy, Check,
  MessageCircle, PenLine, Trash2, Eye, Clock, RefreshCw, Sparkles, AlertCircle
} from 'lucide-react';
import {
  ALL_SURVEY_QUESTIONS,
  DEFAULT_EOY_EMAIL_COPY,
  DEFAULT_WHATSAPP_TOAST,
} from '@/lib/yearEnd/surveyConfig';
import { csvEscape } from '@/lib/yearEnd/csv';
import { BareFounderNoteCard } from '@/components/dashboard/FounderNoteCard';

/**
 * Nigerian WhatsApp wa.me formatter (Workspace Rule: whatsapp-nigerian-formatting).
 */
function buildWhatsAppLink(rawPhone, prefillText = '') {
  if (!rawPhone) return null;
  let digits = String(rawPhone).replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = `234${digits.slice(1)}`;
  }
  const base = `https://wa.me/${digits}`;
  return prefillText ? `${base}?text=${encodeURIComponent(prefillText)}` : base;
}

function toDatetimeLocalValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getLocalTimezoneLabel() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || 'WAT / UTC+1';
  } catch {
    return 'WAT / UTC+1';
  }
}

const SUBTABS = [
  { id: 'controls', label: 'Snow & Timer', icon: Snowflake },
  { id: 'survey', label: 'Survey Results', icon: BarChart3 },
  { id: 'dossier', label: 'Top Members', icon: Star },
  { id: 'notes', label: 'Personal Notes', icon: Mail },
  { id: 'email', label: 'Email & WhatsApp', icon: Send },
];

export default function AdminYearEndTab({ members = [] }) {
  const [subtab, setSubtab] = useState('controls');
  const [selectedYear, setSelectedYear] = useState(2026);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [toast, setToast] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Seasonal controls form state
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [snowEndsAt, setSnowEndsAt] = useState('2027-01-10T23:59');
  const [surveyEnabled, setSurveyEnabled] = useState(true);
  const [surveyEndsAt, setSurveyEndsAt] = useState('2026-12-27T23:59');
  const [rewardLeaves, setRewardLeaves] = useState(20);
  const [savingSettings, setSavingSettings] = useState(false);

  // Top members search
  const [dossierSearch, setDossierSearch] = useState('');

  // Personal note composer state
  const [noteRecipientId, setNoteRecipientId] = useState('');
  const [noteSalutation, setNoteSalutation] = useState('Dear Friend,');
  const [noteBody, setNoteBody] = useState('');
  const [noteSignOff, setNoteSignOff] = useState('With warmth and gratitude,');
  const [noteSignature, setNoteSignature] = useState('Founder, Paper Thoughts');
  const [notePublished, setNotePublished] = useState(true);
  const [savingNote, setSavingNote] = useState(false);

  // General EOY Email & WhatsApp state
  const [emailSubject, setEmailSubject] = useState(DEFAULT_EOY_EMAIL_COPY.subject);
  const [emailLead, setEmailLead] = useState(DEFAULT_EOY_EMAIL_COPY.greetingLead);
  const [emailBodyText, setEmailBodyText] = useState(DEFAULT_EOY_EMAIL_COPY.bodyParagraphs.join('\n\n'));
  const [emailSignOff, setEmailSignOff] = useState(DEFAULT_EOY_EMAIL_COPY.signOff);
  const [emailSignature, setEmailSignature] = useState(DEFAULT_EOY_EMAIL_COPY.signature);
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [sendingAll, setSendingAll] = useState(false);
  const [sendProgress, setSendProgress] = useState(null); // { sentRun, failedRun, remaining, totalEligible, pausing }
  const pauseRequestedRef = useRef(false);
  const [whatsappDraft, setWhatsappDraft] = useState(DEFAULT_WHATSAPP_TOAST);
  const [copiedWa, setCopiedWa] = useState(false);
  const [copiedSurveyLink, setCopiedSurveyLink] = useState(false);
  const [localTzLabel, setLocalTzLabel] = useState('WAT / UTC+1');
  const testEmailInitializedRef = useRef(false);

  useEffect(() => {
    setLocalTzLabel(getLocalTimezoneLabel());
  }, []);

  const resetNoteComposer = useCallback((salutation = 'Dear Friend,') => {
    setNoteSalutation(salutation);
    setNoteBody('');
    setNoteSignOff('With warmth and gratitude,');
    setNoteSignature('Founder, Paper Thoughts');
    setNotePublished(true);
  }, []);

  const flashToast = (msg) => {
    setToast(msg);
    setErrorMsg(null);
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async (yr = selectedYear) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/year-end/overview?year=${yr}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Could not load year-end hub.');
      } else {
        setData(json);
        if (json.seasonal?.settings) {
          setSnowEnabled(Boolean(json.seasonal.settings.snowEnabled));
          setSnowEndsAt(toDatetimeLocalValue(json.seasonal.settings.snowEndsAt));
          setSurveyEnabled(Boolean(json.seasonal.settings.surveyEnabled));
          setSurveyEndsAt(toDatetimeLocalValue(json.seasonal.settings.surveyEndsAt));
          setRewardLeaves(Number(json.seasonal.settings.surveyRewardLeaves ?? 20));
        }
        if (json.adminEmail && !testEmailInitializedRef.current) {
          testEmailInitializedRef.current = true;
          setTestEmail(json.adminEmail);
        }
      }
    } catch {
      setErrorMsg('Connection hiccup while loading year-end hub.');
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    loadData(selectedYear);
  }, [selectedYear, loadData]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const snowDate = new Date(snowEndsAt);
    const surveyDate = new Date(surveyEndsAt);
    if (!snowEndsAt || isNaN(snowDate.getTime())) {
      setErrorMsg('Please choose a valid date and time for when snowfall turns off.');
      return;
    }
    if (!surveyEndsAt || isNaN(surveyDate.getTime())) {
      setErrorMsg('Please choose a valid date and time for when the survey closes.');
      return;
    }

    setSavingSettings(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/year-end/overview', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snowEnabled,
          snowEndsAt: snowDate.toISOString(),
          surveyEnabled,
          surveyEndsAt: surveyDate.toISOString(),
          surveyRewardLeaves: Number(rewardLeaves),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Could not save settings.');
      } else {
        setData((prev) => (prev ? { ...prev, seasonal: json.seasonal } : prev));
        window.dispatchEvent(new Event('pt:seasonal-updated'));
        flashToast('Seasonal snow & survey timer saved ✨');
      }
    } catch {
      setErrorMsg('Network error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportCsv = () => {
    const responses = data?.surveyAnalytics?.responses || [];
    if (responses.length === 0) return;

    const headers = [
      'ID',
      'Submitted At',
      'Anonymous',
      'Name / Handle',
      'Location',
      '2026 Activity',
      'Q4 BOTM Blockers',
      'Q4 Other',
      'Q5 Writing Blockers',
      'Q5 Other',
      'Q6 Review Blockers',
      'Q6 Other',
      'Q7 Townhall Take',
      'Q7 Other',
      'Q8 Reminders',
      'Q9 Community Vibe',
      'Q9 Other',
      'Q10 Physical Meetups',
      'Q11 2027 Formats (Max 3)',
      'Q11 Other',
      'Q12 Keep Doing',
      'Q13 Fix for 2027',
    ];

    const lines = [headers.map(csvEscape).join(',')];
    for (const r of responses) {
      const a = r.answers || {};
      lines.push(
        [
          r.id,
          r.createdAt || '',
          r.isAnonymous ? 'Yes' : 'No',
          r.respondentLabel || 'Anonymous',
          r.location || '',
          r.activityLevel || '',
          a.botm_blockers || [],
          a.botm_blockers_other || '',
          a.writing_blockers || [],
          a.writing_blockers_other || '',
          a.review_blockers || [],
          a.review_blockers_other || '',
          a.townhall_take || [],
          a.townhall_take_other || '',
          a.reminders_helpfulness || '',
          a.community_vibe || '',
          a.community_vibe_other || '',
          a.physical_meetups || '',
          a.formats_2027 || [],
          a.formats_2027_other || '',
          a.keep_doing || '',
          a.fix_for_2027 || '',
        ]
          .map((v) => csvEscape(Array.isArray(v) ? v.join('; ') : v))
          .join(',')
      );
    }

    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paper-thoughts-${selectedYear}-survey-${new Date().toISOString().slice(0, 10)}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const openNoteComposerForMember = (member) => {
    const existing = (data?.letters || []).find((l) => Number(l.recipientUserId) === Number(member.id));
    setNoteRecipientId(String(member.id));
    if (existing) {
      setNoteSalutation(existing.salutation);
      setNoteBody(existing.letterBody);
      setNoteSignOff(existing.signOff);
      setNoteSignature(existing.authorSignature);
      setNotePublished(Boolean(existing.isPublished));
    } else {
      const firstName = String(member.fullName || member.name || 'Friend').trim().split(' ')[0];
      setNoteSalutation(`Dear ${firstName},`);
      setNoteBody('');
      setNoteSignOff('With warmth and gratitude,');
      setNoteSignature('Founder, Paper Thoughts');
      setNotePublished(true);
    }
    setSubtab('notes');
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteRecipientId) {
      setErrorMsg('Pick a member to receive this note.');
      return;
    }
    if (!noteBody.trim()) {
      setErrorMsg('Write your personal note first.');
      return;
    }

    setSavingNote(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/year-end/letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: selectedYear,
          recipientUserId: Number(noteRecipientId),
          salutation: noteSalutation,
          letterBody: noteBody,
          signOff: noteSignOff,
          authorSignature: noteSignature,
          isPublished: notePublished,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Could not save personal note.');
      } else {
        flashToast(
          notePublished
            ? `Sealed note published! It will light up on ${json.letter.recipientName}'s dashboard ✨`
            : `Draft note saved for ${json.letter.recipientName}.`
        );
        await loadData(selectedYear);
      }
    } catch {
      setErrorMsg('Connection error while saving note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (letterId) => {
    if (!window.confirm('Delete this personal note? This cannot be undone.')) return;
    try {
      const res = await fetch(`/api/admin/year-end/letters?id=${letterId}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok && json.success) {
        flashToast('Note removed.');
        await loadData(selectedYear);
      } else {
        setErrorMsg(json.error || 'Could not delete note.');
      }
    } catch {
      setErrorMsg('Connection error deleting note.');
    }
  };

  const handleSendTestEmail = async () => {
    setSendingTest(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/year-end/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'test',
          year: selectedYear,
          testEmail,
          subject: emailSubject,
          greetingLead: emailLead,
          bodyText: emailBodyText,
          signOff: emailSignOff,
          signature: emailSignature,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Test email failed.');
      } else {
        flashToast(`Test email sent to ${json.sentTo} via ${json.provider} ✨`);
      }
    } catch {
      setErrorMsg('Connection error sending test email.');
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendAllEmails = async () => {
    const initialRemaining = data?.emailStats?.remainingCount || 0;
    const totalEligible = data?.emailStats?.totalEligible || initialRemaining;
    if (initialRemaining <= 0) {
      flashToast('Every eligible member has already received this email!');
      return;
    }

    const ok = window.confirm(
      `Send your personalized ${selectedYear} Year-End email to all ${initialRemaining} remaining member(s)? Already-sent members are automatically skipped.`
    );
    if (!ok) return;

    pauseRequestedRef.current = false;
    setSendingAll(true);
    setErrorMsg(null);

    let totalSentRun = 0;
    let totalFailedRun = 0;
    const failedIdsThisRun = [];
    let currentRemaining = initialRemaining;

    setSendProgress({
      sentRun: 0,
      failedRun: 0,
      sentTotal: data?.emailStats?.sentCount || 0,
      remaining: initialRemaining,
      totalEligible,
      pausing: false,
    });

    try {
      // Safety ceiling of 25 loops (~625 members) so an unexpected response can never loop forever
      for (let round = 0; round < 25; round++) {
        if (pauseRequestedRef.current) break;

        const res = await fetch('/api/admin/year-end/email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'batch',
            year: selectedYear,
            batchSize: 25,
            excludeUserIds: failedIdsThisRun,
            subject: emailSubject,
            greetingLead: emailLead,
            bodyText: emailBodyText,
            signOff: emailSignOff,
            signature: emailSignature,
          }),
        });
        const json = await res.json();

        if (!res.ok || !json.success) {
          setErrorMsg(json.error || 'Email send paused due to a server error. Tap again to resume safely.');
          break;
        }

        const sentNow = Number(json.sentThisBatch || 0);
        const failedNow = Number(json.failedThisBatch || 0);
        totalSentRun += sentNow;
        totalFailedRun += failedNow;

        if (Array.isArray(json.failedUserIds)) {
          for (const fid of json.failedUserIds) {
            if (!failedIdsThisRun.includes(fid)) failedIdsThisRun.push(fid);
          }
        }

        if (json.emailStats) {
          currentRemaining = Number(json.emailStats.remainingCount || 0);
          setData((prev) => (prev ? { ...prev, emailStats: json.emailStats } : prev));
          setSendProgress({
            sentRun: totalSentRun,
            failedRun: totalFailedRun,
            sentTotal: Number(json.emailStats.sentCount || 0),
            remaining: currentRemaining,
            totalEligible: Number(json.emailStats.totalEligible || totalEligible),
            pausing: pauseRequestedRef.current,
          });
        }

        // Stop once everyone is sent or no new candidates could be processed in this round
        if (currentRemaining <= 0 || (sentNow === 0 && failedNow === 0)) {
          break;
        }
      }

      if (pauseRequestedRef.current) {
        flashToast(
          `Paused safely — ${totalSentRun} delivered this run (${currentRemaining} still remaining). Tap Send to resume anytime.`
        );
      } else if (currentRemaining <= 0) {
        flashToast(`All ${totalEligible} eligible members have been emailed! ✨`);
      } else if (totalFailedRun > 0) {
        flashToast(
          `Delivered ${totalSentRun} email(s); ${totalFailedRun} could not be delivered right now (${currentRemaining} remaining).`
        );
      } else {
        flashToast(`Delivered ${totalSentRun} email(s) ✨`);
      }

      await loadData(selectedYear);
    } catch {
      setErrorMsg('Connection blinked mid-send — nobody will be double-emailed. Just tap Send again to finish the rest!');
      await loadData(selectedYear);
    } finally {
      setSendingAll(false);
      setSendProgress(null);
      pauseRequestedRef.current = false;
    }
  };

  const handlePauseSendAll = () => {
    pauseRequestedRef.current = true;
    setSendProgress((prev) => (prev ? { ...prev, pausing: true } : prev));
  };

  const dossierList = (data?.dossier || []).filter((m) => {
    if (!dossierSearch.trim()) return true;
    const q = dossierSearch.toLowerCase();
    return (
      String(m.fullName || '').toLowerCase().includes(q) ||
      String(m.email || '').toLowerCase().includes(q) ||
      String(m.chapter || '').toLowerCase().includes(q)
    );
  });

  const allMemberChoices = data?.dossier?.length ? data.dossier : members;
  const surveyStats = data?.surveyAnalytics;
  const letters = data?.letters || [];
  const emailStats = data?.emailStats;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage/15 pb-5">
        <div>
          <span className="text-[10px] font-sans font-bold uppercase tracking-[0.22em] text-accent">
            Annual Celebration &amp; Planning
          </span>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-burgundy mt-0.5">
            Year-End Hub ❄️
          </h2>
          <p className="text-xs text-ink/60 mt-1">
            Control the snow &amp; survey timer, read 2027 reset answers, send sealed personal notes, and dispatch your Year-End email.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <select
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value));
              setNoteRecipientId('');
              resetNoteComposer();
            }}
            aria-label="Select year"
            className="rounded-xl border border-sage/25 bg-cream px-3 py-2 text-xs font-bold text-burgundy cursor-pointer"
          >
            {[2026, 2027, 2028].map((yr) => (
              <option key={yr} value={yr}>
                {yr} Season
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadData(selectedYear)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sage/25 bg-white px-3 py-2 text-xs font-bold text-ink/70 hover:text-burgundy cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {SUBTABS.map((t) => {
          const Icon = t.icon;
          const active = subtab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubtab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-sans font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[#20070e] text-[#FAF7F2] shadow-md'
                  : 'bg-cream text-ink/70 hover:text-burgundy border border-sage/20'
              }`}
            >
              <Icon size={15} />
              <span>{t.label}</span>
              {t.id === 'survey' && surveyStats && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-[#C96A42] text-white' : 'bg-burgundy/10 text-burgundy'}`}>
                  {surveyStats.totalResponses}
                </span>
              )}
              {t.id === 'notes' && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-[#C96A42] text-white' : 'bg-burgundy/10 text-burgundy'}`}>
                  {letters.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Feedback Alerts */}
      {toast && (
        <div className="rounded-2xl bg-green-50 border border-green-200 px-4 py-3 text-xs font-bold text-green-800 flex items-center gap-2">
          <Sparkles size={16} />
          <span>{toast}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-2xl bg-burgundy/5 border border-burgundy/20 px-4 py-3 text-xs font-bold text-burgundy flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="py-16 text-center text-sm text-ink/50 font-sans">Loading Year-End Hub...</div>
      ) : (
        <>
          {/* 1. SNOW & TIMER CONTROLS */}
          {subtab === 'controls' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Snowfall Card */}
                <div className="rounded-[24px] bg-cream border border-sage/20 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-10 h-10 rounded-xl bg-[#20070e] text-[#F2A98A] flex items-center justify-center">
                        <Snowflake size={18} />
                      </span>
                      <div>
                        <h3 className="font-display font-bold text-lg text-burgundy">Site Snowfall</h3>
                        <p className="text-[11px] text-ink/60">Soft flakes across the site</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSnowEnabled((v) => !v)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        snowEnabled ? 'bg-green-600 text-white' : 'bg-ink/15 text-ink/60'
                      }`}
                    >
                      {snowEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1.5">
                      Snow turns off automatically on
                    </label>
                    <input
                      type="datetime-local"
                      value={snowEndsAt}
                      onChange={(e) => setSnowEndsAt(e.target.value)}
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-sans text-ink"
                    />
                    <p className="text-[10px] text-ink/50 mt-1">
                      Local time ({localTzLabel})
                    </p>
                  </div>
                </div>

                {/* Survey Window Card */}
                <div className="rounded-[24px] bg-cream border border-sage/20 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-10 h-10 rounded-xl bg-[#C96A42] text-white flex items-center justify-center">
                        <Clock size={18} />
                      </span>
                      <div>
                        <h3 className="font-display font-bold text-lg text-burgundy">Floating Survey Invite</h3>
                        <p className="text-[11px] text-ink/60">Opens /survey + floating pill</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSurveyEnabled((v) => !v)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        surveyEnabled ? 'bg-green-600 text-white' : 'bg-ink/15 text-ink/60'
                      }`}
                    >
                      {surveyEnabled ? 'OPEN' : 'CLOSED'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1.5">
                        Survey closes on
                      </label>
                      <input
                        type="datetime-local"
                        value={surveyEndsAt}
                        onChange={(e) => setSurveyEndsAt(e.target.value)}
                        className="w-full rounded-xl border border-sage/25 bg-white px-3 py-2.5 text-xs font-sans text-ink"
                      />
                      <p className="text-[10px] text-ink/50 mt-1">
                        Local time ({localTzLabel})
                      </p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1.5">
                        Member Leaves Bonus
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={rewardLeaves}
                        onChange={(e) => setRewardLeaves(e.target.value)}
                        className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-bold text-burgundy"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Shareable Survey Link Bar */}
              <div className="rounded-2xl bg-[#20070e] text-[#FAF7F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#F2A98A]">
                    Direct Unlisted Survey Link
                  </div>
                  <div className="text-sm font-mono truncate text-[#FAF7F2]/90 mt-0.5">
                    https://www.paperthoughts.org/survey
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText('https://www.paperthoughts.org/survey');
                      setCopiedSurveyLink(true);
                      setTimeout(() => setCopiedSurveyLink(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                  >
                    {copiedSurveyLink ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedSurveyLink ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                  <a
                    href="/survey"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F2A98A] text-[#20070e] text-xs font-bold hover:brightness-105"
                  >
                    <Eye size={14} />
                    <span>Preview</span>
                  </a>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#5C1A2E] to-[#C96A42] text-white text-xs font-bold uppercase tracking-wider shadow-md hover:brightness-110 disabled:opacity-60 cursor-pointer"
                >
                  {savingSettings ? 'Saving...' : 'Save Snow & Timer Settings'}
                </button>
              </div>
            </form>
          )}

          {/* 2. SURVEY RESULTS & CSV */}
          {subtab === 'survey' && surveyStats && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-cream p-5 rounded-[24px] border border-sage/20">
                <div className="flex flex-wrap gap-6">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-ink/45">Total Responses</div>
                    <div className="text-3xl font-display font-bold text-burgundy">{surveyStats.totalResponses}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-ink/45">Named / Member</div>
                    <div className="text-3xl font-display font-bold text-accent">{surveyStats.identifiedCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-ink/45">Anonymous 🕶️</div>
                    <div className="text-3xl font-display font-bold text-ink/70">{surveyStats.anonymousCount}</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={surveyStats.totalResponses === 0}
                  onClick={handleExportCsv}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#20070e] text-[#FAF7F2] text-xs font-bold uppercase tracking-wider hover:brightness-110 disabled:opacity-40 cursor-pointer"
                >
                  <Download size={15} />
                  <span>Download CSV</span>
                </button>
              </div>

              {surveyStats.totalResponses === 0 ? (
                <div className="py-14 text-center rounded-[24px] border border-dashed border-sage/30 text-sm text-ink/55">
                  No responses yet — once members start filling /survey, live breakdowns will appear right here!
                </div>
              ) : (
                <div className="space-y-5">
                  {ALL_SURVEY_QUESTIONS.filter((q) => q.type === 'single' || q.type === 'multi').map((q) => {
                    const counts = surveyStats.tallies?.[q.id] || {};
                    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
                    const others = surveyStats.otherTexts?.[q.id] || [];

                    return (
                      <div key={q.id} className="rounded-[22px] border border-sage/20 bg-cream/60 p-5 space-y-3">
                        <h4 className="font-display font-bold text-base text-burgundy">
                          Q{q.number}. {q.label}
                        </h4>
                        <div className="space-y-2">
                          {entries.map(([option, count]) => {
                            const pct = Math.round((count / Math.max(1, surveyStats.totalResponses)) * 100);
                            return (
                              <div key={option} className="space-y-1">
                                <div className="flex justify-between gap-3 text-xs font-sans">
                                  <span className="text-ink/85 font-medium">{option}</span>
                                  <span className="text-burgundy font-bold shrink-0">
                                    {count} ({pct}%)
                                  </span>
                                </div>
                                <div className="h-2 rounded-full bg-ink/10 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#5C1A2E] to-[#C96A42]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {others.length > 0 && (
                          <div className="pt-2 border-t border-sage/15 space-y-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                              &ldquo;Other&rdquo; write-ins:
                            </span>
                            {others.map((o, idx) => (
                              <p key={idx} className="text-xs text-ink/75 italic">
                                &ldquo;{o.text}&rdquo; — <span className="not-italic text-ink/45">{o.label}</span>
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Open-Ended Keep / Fix Reflections */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-[22px] border border-sage/25 bg-white p-5 space-y-3">
                      <h4 className="font-display font-bold text-lg text-burgundy">
                        💚 Keep Doing (Q12)
                      </h4>
                      {(surveyStats.openFeedback?.keep_doing || []).length === 0 ? (
                        <p className="text-xs text-ink/45 italic">No notes yet.</p>
                      ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                          {surveyStats.openFeedback.keep_doing.map((item) => (
                            <div key={item.id} className="p-3.5 rounded-xl bg-cream border border-sage/15 text-xs space-y-1">
                              <p className="text-ink/90 leading-relaxed whitespace-pre-wrap">{item.text}</p>
                              <div className="text-[10px] text-ink/45 font-bold">
                                {item.label} · {item.location}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-[22px] border border-accent/30 bg-white p-5 space-y-3">
                      <h4 className="font-display font-bold text-lg text-burgundy">
                        🔧 Fix for 2027 (Q13)
                      </h4>
                      {(surveyStats.openFeedback?.fix_for_2027 || []).length === 0 ? (
                        <p className="text-xs text-ink/45 italic">No notes yet.</p>
                      ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                          {surveyStats.openFeedback.fix_for_2027.map((item) => (
                            <div key={item.id} className="p-3.5 rounded-xl bg-cream border border-accent/20 text-xs space-y-1">
                              <p className="text-ink/90 leading-relaxed whitespace-pre-wrap">{item.text}</p>
                              <div className="text-[10px] text-ink/45 font-bold">
                                {item.label} · {item.location}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. TOP MEMBERS 2026 DOSSIER */}
          {subtab === 'dossier' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-ink/65 max-w-xl">
                  Ranked by {selectedYear} activity (Leaves earned, BOTM reviews, submissions, peer reviews &amp; hangouts) so you have real context when writing personal WhatsApp DMs and permanent dashboard notes.
                </p>
                <input
                  type="text"
                  value={dossierSearch}
                  onChange={(e) => setDossierSearch(e.target.value)}
                  placeholder="Search member or chapter..."
                  className="rounded-xl border border-sage/25 bg-cream px-3.5 py-2 text-xs font-sans text-ink w-full sm:w-64"
                />
              </div>

              <div className="overflow-x-auto rounded-2xl border border-sage/20">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-cream text-[10px] uppercase tracking-wider text-ink/55 border-b border-sage/20">
                      <th className="py-3 px-3">#</th>
                      <th className="py-3 px-3">Member</th>
                      <th className="py-3 px-3">{selectedYear} Highlights</th>
                      <th className="py-3 px-3">Note Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sage/15">
                    {dossierList.slice(0, 60).map((m, idx) => {
                      const waUrl = buildWhatsAppLink(
                        m.whatsapp,
                        `Hey ${String(m.fullName || '').split(' ')[0]}! Thank you so much for being part of Paper Thoughts in ${selectedYear} 🤎`
                      );
                      return (
                        <tr key={m.id} className="hover:bg-cream/60 transition-colors">
                          <td className="py-3 px-3 font-bold text-ink/40">{idx + 1}</td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-burgundy">{m.fullName}</div>
                            <div className="text-[11px] text-ink/50">
                              {m.chapter} · {m.lifetimeLeaves} lifetime leaves
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-cream border border-sage/20 font-bold text-burgundy">
                                {m.leavesYear} leaves
                              </span>
                              {m.botmReviews > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-primary/15 text-burgundy font-medium">
                                  {m.botmReviews} BOTM
                                </span>
                              )}
                              {m.submissions > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-accent/15 text-burgundy font-medium">
                                  {m.submissions} written
                                </span>
                              )}
                              {m.peerReviews > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-sage/15 text-ink font-medium">
                                  {m.peerReviews} reviews
                                </span>
                              )}
                              {m.gatherings > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-burgundy/10 text-burgundy font-medium">
                                  {m.gatherings} hangouts
                                </span>
                              )}
                              {m.anthologyHonors > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                                  🌿 {m.anthologyHonors} Anthology
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            {m.letterId ? (
                              m.letterOpenedAt ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-100 text-green-800 text-[10px] font-bold">
                                  Opened ✓
                                </span>
                              ) : m.letterPublished ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                                  Sealed ✨
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ink/10 text-ink/60 text-[10px] font-bold">
                                  Draft
                                </span>
                              )
                            ) : (
                              <span className="text-[11px] text-ink/35">—</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-green-600 text-white text-[11px] font-bold hover:bg-green-700"
                                >
                                  <MessageCircle size={13} />
                                  <span>WhatsApp</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => openNoteComposerForMember(m)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#20070e] text-[#FAF7F2] text-[11px] font-bold hover:brightness-110 cursor-pointer"
                              >
                                <PenLine size={13} />
                                <span>{m.letterId ? 'Edit Note' : 'Write Note'}</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {dossierList.length > 60 && (
                <p className="text-[11px] text-ink/55 text-right px-1">
                  Showing top 60 of {dossierList.length} members — use search above to find someone specific.
                </p>
              )}
            </div>
          )}

          {/* 4. PERSONAL WAX-SEALED NOTES COMPOSER & ARCHIVE */}
          {subtab === 'notes' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* Composer Form */}
                <form onSubmit={handleSaveNote} className="rounded-[24px] bg-cream border border-sage/20 p-5 sm:p-6 space-y-4">
                  <div>
                    <h3 className="font-display font-bold text-xl text-burgundy">
                      Write a {selectedYear} Personal Note ✉️
                    </h3>
                    <p className="text-xs text-ink/60 mt-0.5">
                      Bare parchment, zero stats — just your genuine words saved permanently on their dashboard.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                      Recipient Member
                    </label>
                    <select
                      value={noteRecipientId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setNoteRecipientId(id);
                        const match = allMemberChoices.find((m) => String(m.id) === String(id));
                        const existing = letters.find((l) => String(l.recipientUserId) === String(id));
                        if (existing) {
                          setNoteSalutation(existing.salutation);
                          setNoteBody(existing.letterBody);
                          setNoteSignOff(existing.signOff);
                          setNoteSignature(existing.authorSignature);
                          setNotePublished(Boolean(existing.isPublished));
                        } else if (match) {
                          const first = String(match.fullName || match.name || 'Friend').trim().split(' ')[0];
                          resetNoteComposer(`Dear ${first},`);
                        } else {
                          resetNoteComposer();
                        }
                      }}
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-sans text-ink"
                    >
                      <option value="">-- Choose a member --</option>
                      {allMemberChoices.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName || m.name} ({m.chapter || 'PT'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                      Greeting Line
                    </label>
                    <input
                      type="text"
                      value={noteSalutation}
                      onChange={(e) => setNoteSalutation(e.target.value)}
                      placeholder="Dear Amaka,"
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-sans text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                      Your Personal Note
                    </label>
                    <textarea
                      rows={7}
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Write straight from the heart — line breaks become clean paragraphs on the card..."
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-3 text-sm font-sans text-ink leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                        Sign-off
                      </label>
                      <input
                        type="text"
                        value={noteSignOff}
                        onChange={(e) => setNoteSignOff(e.target.value)}
                        className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-sans text-ink"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                        Your Name / Signature
                      </label>
                      <input
                        type="text"
                        value={noteSignature}
                        onChange={(e) => setNoteSignature(e.target.value)}
                        className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-sans text-ink"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 text-xs font-bold text-burgundy cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={notePublished}
                      onChange={(e) => setNotePublished(e.target.checked)}
                      className="w-4 h-4 accent-[#5C1A2E]"
                    />
                    <span>Publish immediately (lights up on their dashboard)</span>
                  </label>

                  <button
                    type="submit"
                    disabled={savingNote}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#20070e] via-[#5C1A2E] to-[#C96A42] text-white text-xs font-bold uppercase tracking-wider shadow-lg hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {savingNote ? 'Sealing Note...' : notePublished ? 'Seal & Publish Note ✨' : 'Save as Draft'}
                  </button>
                </form>

                {/* Live Bare Card Preview */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-accent px-1">
                    Live Card Preview (Exactly what they see)
                  </div>
                  <BareFounderNoteCard
                    letter={{
                      year: selectedYear,
                      salutation: noteSalutation || 'Dear Friend,',
                      letterBody:
                        noteBody ||
                        'Your personal note will appear right here on warm archival parchment — clean, timeless, and saved forever on their dashboard.',
                      signOff: noteSignOff || 'With warmth and gratitude,',
                      authorSignature: noteSignature || 'Paper Thoughts',
                    }}
                  />
                </div>
              </div>

              {/* Saved Notes List */}
              <div className="space-y-3">
                <h4 className="font-display font-bold text-lg text-burgundy">
                  Saved {selectedYear} Notes ({letters.length})
                </h4>
                {letters.length === 0 ? (
                  <p className="text-xs text-ink/50 italic">No notes written for {selectedYear} yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {letters.map((l) => (
                      <div
                        key={l.id}
                        className="rounded-2xl border border-sage/20 bg-cream/70 p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-burgundy truncate">{l.recipientName}</span>
                            {l.openedAt ? (
                              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-800">
                                Opened ✓
                              </span>
                            ) : l.isPublished ? (
                              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                                Sealed ✨
                              </span>
                            ) : (
                              <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-ink/10 text-ink/60">
                                Draft
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-ink/65 truncate mt-1">{l.letterBody}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openNoteComposerForMember({ id: l.recipientUserId, fullName: l.recipientName })}
                            className="p-2 rounded-xl bg-white border border-sage/20 text-burgundy hover:bg-burgundy hover:text-white transition-colors cursor-pointer"
                            title="Edit note"
                          >
                            <PenLine size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(l.id)}
                            className="p-2 rounded-xl bg-white border border-sage/20 text-ink/50 hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete note"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. GENERAL END-OF-YEAR EMAIL & WHATSAPP TOAST */}
          {subtab === 'email' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* General EOY Email Sender */}
              <div className="rounded-[24px] bg-cream border border-sage/20 p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-display font-bold text-xl text-burgundy">
                    General {selectedYear} Email (with Personal Stats) 📧
                  </h3>
                  <p className="text-xs text-ink/65 mt-1 leading-relaxed">
                    Each member automatically gets their quiet {selectedYear} PT snapshot inside this email (zeroed stats are cleanly hidden) + a big button to /survey. Already-emailed members are never emailed twice.
                  </p>
                </div>

                {emailStats && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-white border border-sage/15 p-3 text-center">
                      <div className="text-lg font-display font-bold text-burgundy">{emailStats.totalEligible}</div>
                      <div className="text-[10px] font-bold uppercase text-ink/45">Eligible</div>
                    </div>
                    <div className="rounded-xl bg-white border border-sage/15 p-3 text-center">
                      <div className="text-lg font-display font-bold text-green-700">{emailStats.sentCount}</div>
                      <div className="text-[10px] font-bold uppercase text-ink/45">Sent</div>
                    </div>
                    <div className="rounded-xl bg-white border border-sage/15 p-3 text-center">
                      <div className="text-lg font-display font-bold text-accent">{emailStats.remainingCount}</div>
                      <div className="text-[10px] font-bold uppercase text-ink/45">Remaining</div>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                      Subject Line
                    </label>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-sm font-sans text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                      Opening Scene (above their {selectedYear} bookmark card — blank line = new paragraph)
                    </label>
                    <textarea
                      rows={5}
                      value={emailLead}
                      onChange={(e) => setEmailLead(e.target.value)}
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-xs font-sans text-ink leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                      Main Letter Body (blank line = new paragraph)
                    </label>
                    <textarea
                      rows={6}
                      value={emailBodyText}
                      onChange={(e) => setEmailBodyText(e.target.value)}
                      className="w-full rounded-xl border border-sage/25 bg-white px-3.5 py-2.5 text-xs font-sans text-ink leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                        Closing Line
                      </label>
                      <input
                        type="text"
                        value={emailSignOff}
                        onChange={(e) => setEmailSignOff(e.target.value)}
                        className="w-full rounded-xl border border-sage/25 bg-white px-3 py-2 text-xs font-sans text-ink"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-ink/60 mb-1">
                        Signature
                      </label>
                      <input
                        type="text"
                        value={emailSignature}
                        onChange={(e) => setEmailSignature(e.target.value)}
                        className="w-full rounded-xl border border-sage/25 bg-white px-3 py-2 text-xs font-sans text-ink"
                      />
                    </div>
                  </div>
                </div>

                {/* Step A: Test Send */}
                <div className="rounded-2xl bg-white border border-sage/20 p-4 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-burgundy">
                    Step 1: Send a Test Preview First
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="flex-1 rounded-xl border border-sage/25 bg-cream px-3.5 py-2 text-xs font-sans text-ink"
                    />
                    <button
                      type="button"
                      disabled={sendingTest}
                      onClick={handleSendTestEmail}
                      className="px-4 py-2.5 rounded-xl bg-[#20070e] text-[#FAF7F2] text-xs font-bold hover:brightness-110 disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {sendingTest ? 'Sending...' : 'Send Test to Me'}
                    </button>
                  </div>
                </div>

                {/* Step B: One-Click Send to All (auto-batched silently under the hood) */}
                <div className="rounded-2xl bg-[#20070e] text-[#FAF7F2] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#F2A98A]">
                      Step 2: Send to Everyone
                    </div>
                    <span className="text-[10px] text-[#FAF7F2]/65 font-sans">
                      Auto-batches safely behind the scenes · zero duplicates
                    </span>
                  </div>

                  {sendingAll && sendProgress && (
                    <div className="space-y-2 rounded-xl bg-white/8 border border-white/15 p-3">
                      <div className="flex items-center justify-between text-xs font-sans">
                        <span className="text-[#FAF7F2] font-bold">
                          {sendProgress.pausing
                            ? 'Pausing after current chunk...'
                            : `Delivering… ${sendProgress.sentTotal} of ${sendProgress.totalEligible} sent`}
                        </span>
                        <span className="text-[#FFD782] font-bold">
                          {Math.min(
                            100,
                            Math.round(
                              (sendProgress.sentTotal / Math.max(1, sendProgress.totalEligible)) * 100
                            )
                          )}
                          %
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5E946C] via-[#FFD782] to-[#C96A42] transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (sendProgress.sentTotal / Math.max(1, sendProgress.totalEligible)) * 100
                              )
                            )}%`,
                          }}
                        />
                      </div>
                      <p className="text-[10px] text-[#FAF7F2]/65">
                        Keep this tab open for ~30 seconds until it hits 100%.
                      </p>
                    </div>
                  )}

                  {sendingAll ? (
                    <button
                      type="button"
                      disabled={sendProgress?.pausing}
                      onClick={handlePauseSendAll}
                      className="w-full py-3 rounded-xl bg-white/15 hover:bg-white/25 text-[#FAF7F2] text-xs font-extrabold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {sendProgress?.pausing ? 'Pausing...' : 'Pause After Current Chunk'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={(emailStats?.remainingCount || 0) === 0}
                      onClick={handleSendAllEmails}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#C96A42] to-[#F2A98A] text-[#20070e] text-xs font-extrabold uppercase tracking-wider shadow-md hover:brightness-105 disabled:opacity-40 cursor-pointer"
                    >
                      {(emailStats?.remainingCount || 0) === 0
                        ? 'All Eligible Members Emailed ✓'
                        : `Send to All Remaining Members (${emailStats?.remainingCount || 0})`}
                    </button>
                  )}
                </div>
              </div>

              {/* Ready-to-Paste WhatsApp Group Message */}
              <div className="rounded-[24px] bg-cream border border-sage/20 p-5 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-xl text-burgundy">
                      WhatsApp Community Toast 💬
                    </h3>
                    <p className="text-xs text-ink/65 mt-1">
                      Tweak the wording however you like, copy it in one tap, and drop it straight into the WhatsApp group!
                    </p>
                  </div>
                </div>

                <textarea
                  rows={16}
                  value={whatsappDraft}
                  onChange={(e) => setWhatsappDraft(e.target.value)}
                  className="w-full rounded-2xl border border-sage/25 bg-white p-4 text-xs sm:text-sm font-sans text-ink leading-relaxed"
                />

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(whatsappDraft);
                    setCopiedWa(true);
                    setTimeout(() => setCopiedWa(false), 2400);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
                >
                  {copiedWa ? <Check size={16} /> : <Copy size={16} />}
                  <span>{copiedWa ? 'Copied for WhatsApp ✓' : 'Copy WhatsApp Message'}</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
