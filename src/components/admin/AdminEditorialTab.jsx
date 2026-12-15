"use client";

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, BookOpen, Feather, MessageSquare, Heart, 
  Award, CheckCircle2, AlertCircle, Copy, Check, Download, 
  ExternalLink, ChevronRight, User, ShieldCheck, RefreshCw, Send,
  Save, EyeOff, Globe
} from 'lucide-react';
import confetti from 'canvas-confetti';
import ShareableLaureateCard, { exportLaureateCardPNG } from '@/components/anthology/ShareableLaureateCard';
import {
  DEFAULT_POEM_NOTE,
  DEFAULT_PROSE_NOTE,
  formatAnthologyMonthLabel,
  getDefaultAnthologyMeta,
} from '@/lib/anthologyDefaults';

export default function AdminEditorialTab({ isSuperadmin }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('curate'); // 'curate' | 'honors' | 'media'
  const [selectedCategory, setSelectedCategory] = useState('story'); // 'story' | 'poem'
  
  // Date & Scope
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [monthYear, setMonthYear] = useState(defaultMonth);
  const [allEligible, setAllEligible] = useState(true);
  const [allIssues, setAllIssues] = useState([]);
  const [submissionCycles, setSubmissionCycles] = useState([]);
  const [inductedEntries, setInductedEntries] = useState([]);
  const [hasInitializedCycle, setHasInitializedCycle] = useState(false);

  // Media Suite Controls
  const [cardViewMode, setCardViewMode] = useState('flip'); // 'flip' | 'side-by-side'
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportProgress, setExportProgress] = useState(null);

  // Data from API
  const [candidates, setCandidates] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  // Issue Metadata & Publish Lifecycle
  const initialDefaults = getDefaultAnthologyMeta(defaultMonth);
  const [displayTitle, setDisplayTitle] = useState(initialDefaults.displayTitle);
  const [curatorForeword, setCuratorForeword] = useState(initialDefaults.curatorForeword);
  const [isPublished, setIsPublished] = useState(false);
  const [hasEditedMeta, setHasEditedMeta] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [unpublishConfirmOpen, setUnpublishConfirmOpen] = useState(false);

  // Placement Selections: { [submissionId]: { rank: 1 | 2 | 3, citation: '' } }
  const [storyPlacements, setStoryPlacements] = useState({ 1: null, 2: null, 3: null });
  const [poemPlacements, setPoemPlacements] = useState({ 1: null, 2: null, 3: null });
  const [citations, setCitations] = useState({});

  // Honors
  const [bookieUserId, setBookieUserId] = useState('');
  const [bookieText, setBookieText] = useState('For unmatched reading zeal and sanctuary devotion.');
  const [reviewOfTheMonthUserId, setReviewOfTheMonthUserId] = useState('');
  const [reviewOfTheMonthText, setReviewOfTheMonthText] = useState('Crafted critiques that gave authors wings instead of wounds.');

  // Feedback notifications & AI Jury Shortlist
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [copiedType, setCopiedType] = useState(null);
  const [shortlisting, setShortlisting] = useState(false);
  const [juryRationale, setJuryRationale] = useState(null);

  const handleAiShortlist = async () => {
    setShortlisting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/anthology/shortlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthYear, allEligible }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.storyPlacements) {
          setStoryPlacements({
            1: data.storyPlacements[1] || null,
            2: data.storyPlacements[2] || null,
            3: data.storyPlacements[3] || null,
          });
        }
        if (data.poemPlacements) {
          setPoemPlacements({
            1: data.poemPlacements[1] || null,
            2: data.poemPlacements[2] || null,
            3: data.poemPlacements[3] || null,
          });
        }
        if (data.citations) {
          setCitations((prev) => ({ ...prev, ...data.citations }));
        }
        if (!isPublished && !hasEditedMeta) {
          if (data.suggestedTitle) setDisplayTitle(data.suggestedTitle);
          if (data.suggestedForeword) setCuratorForeword(data.suggestedForeword);
        }
        setJuryRationale(data.rationale || null);
        setSuccessMsg(
          `Draft shortlist prepared from ${data.evaluatedCount || candidates.length} works (${data.aiPowered ? 'Gemini Jury + Community Signal' : 'Community Signal Ranking'}). Edit notes or click Save Draft—nothing is published yet.`
        );
      } else {
        setErrorMsg(data.error || 'Could not generate AI Jury Shortlist.');
      }
    } catch {
      setErrorMsg('Connection error while generating AI Jury Shortlist.');
    } finally {
      setShortlisting(false);
    }
  };

  // Fetch candidates and current state
  const fetchEditorialData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/anthology/candidates?monthYear=${monthYear}&allEligible=${allEligible}`);
      const data = await res.json();
      if (data.success) {
        setCandidates(data.submissions || []);
        setReviewers(data.reviewers || []);
        setInductedEntries(data.inductedEntries || []);
        if (data.submissionCycles) {
          setSubmissionCycles(data.submissionCycles);
        }

        if (data.allIssues) {
          setAllIssues(data.allIssues);

          // Auto-default on initial load: If current month has 0 laureates, but there is a published issue with laurels (like 2026-10), auto-switch so the editor isn't left staring at a blank screen!
          if (!hasInitializedCycle && (!data.inductedEntries || data.inductedEntries.length === 0)) {
            const latestIssueWithLaurels = data.allIssues.find(i => (i.inducted_count || 0) > 0);
            if (latestIssueWithLaurels && latestIssueWithLaurels.month_year !== monthYear) {
              setHasInitializedCycle(true);
              setMonthYear(latestIssueWithLaurels.month_year);
              return;
            }
          }
          setHasInitializedCycle(true);
        }

        // Load existing issue metadata if already saved, or reset to month-accurate defaults
        const monthDefaults = getDefaultAnthologyMeta(monthYear);
        if (data.anthologyIssue) {
          setDisplayTitle(data.anthologyIssue.display_title || monthDefaults.displayTitle);
          setCuratorForeword(data.anthologyIssue.curator_foreword || monthDefaults.curatorForeword);
          setIsPublished(Boolean(data.anthologyIssue.published));
        } else {
          setDisplayTitle(monthDefaults.displayTitle);
          setCuratorForeword(monthDefaults.curatorForeword);
          setIsPublished(false);
        }
        setHasEditedMeta(false);

        // Load existing placements or clear stale cycle selections
        if (data.inductedEntries && data.inductedEntries.length > 0) {
          const sp = { 1: null, 2: null, 3: null };
          const pp = { 1: null, 2: null, 3: null };
          const cits = {};

          data.inductedEntries.forEach(entry => {
            cits[entry.submission_id] = entry.editor_citation;
            if (entry.category === 'story') {
              sp[entry.placement_rank] = entry.submission_id;
            } else if (entry.category === 'poem') {
              pp[entry.placement_rank] = entry.submission_id;
            }
          });

          setStoryPlacements(sp);
          setPoemPlacements(pp);
          setCitations(prev => ({ ...prev, ...cits }));
        } else {
          setStoryPlacements({ 1: null, 2: null, 3: null });
          setPoemPlacements({ 1: null, 2: null, 3: null });
        }

        // Load existing honors
        if (data.leaderboardHonors) {
          const h = data.leaderboardHonors;
          if (h.general_bookie_user_id || h.bookie_user_id) setBookieUserId(String(h.general_bookie_user_id || h.bookie_user_id));
          if (h.general_bookie_text || h.bookie_text) setBookieText(h.general_bookie_text || h.bookie_text);
          if (h.review_of_the_month_user_id) setReviewOfTheMonthUserId(String(h.review_of_the_month_user_id));
          if (h.review_of_the_month_text) setReviewOfTheMonthText(h.review_of_the_month_text);
        }

        // Select first candidate by default
        if (data.submissions?.length > 0 && !selectedSubmission) {
          setSelectedSubmission(data.submissions[0]);
        }
      } else {
        setErrorMsg(data.error || 'Failed to fetch candidate submissions.');
      }
    } catch (err) {
      console.error('Error fetching editorial candidates:', err);
      setErrorMsg('Failed to connect to editorial server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEditorialData();
  }, [monthYear, allEligible]);

  const stories = candidates.filter(c => !c.isPoem);
  const poems = candidates.filter(c => c.isPoem);
  const currentList = selectedCategory === 'story' ? stories : poems;

  // Handle assigning rank
  const handleAssignRank = (submissionId, rankNumber) => {
    const isPoetry = selectedCategory === 'poem';
    const targetPlacements = isPoetry ? { ...poemPlacements } : { ...storyPlacements };
    const setTarget = isPoetry ? setPoemPlacements : setStoryPlacements;

    // If already assigned to this rank, unassign
    if (targetPlacements[rankNumber] === submissionId) {
      targetPlacements[rankNumber] = null;
    } else {
      // Clear submission from other ranks if previously assigned
      [1, 2, 3].forEach(r => {
        if (targetPlacements[r] === submissionId) targetPlacements[r] = null;
      });
      targetPlacements[rankNumber] = submissionId;
    }

    setTarget(targetPlacements);
  };

  const getAssignedRank = (submissionId) => {
    const isPoetry = selectedCategory === 'poem';
    const target = isPoetry ? poemPlacements : storyPlacements;
    for (const [rank, subId] of Object.entries(target)) {
      if (subId === submissionId) return parseInt(rank, 10);
    }
    return null;
  };

  // Robust laureate resolution helper (merges current UI placements with database inducted entries)
  const getLaureateData = (category, rank) => {
    const isPoem = category === 'poem' || category === 'Poetry';
    const catKey = isPoem ? 'poem' : 'story';
    const placements = isPoem ? poemPlacements : storyPlacements;
    const subId = placements[rank];

    // Find in candidates list
    const sub = subId ? candidates.find(c => c.id === subId) : null;

    // Find in inducted entries (from database)
    const entry = inductedEntries.find(e => e.category === catKey && Number(e.placement_rank) === Number(rank));

    if (!sub && !entry) return null;

    return {
      id: sub?.id || entry?.submission_id,
      title: sub?.title || entry?.submission_title || 'Untitled Manuscript',
      category: isPoem ? 'Poetry' : 'Short Story',
      genre: sub?.genre || entry?.submission_genre || (isPoem ? 'Poetry' : 'Fiction'),
      penName: sub?.penName || entry?.pen_name || sub?.authorName || entry?.author_name || 'Sanctuary Author',
      authorArchetype: sub?.authorArchetype || entry?.author_archetype || null,
      chapterName: sub?.chapterName || entry?.chapter_name || 'Sanctuary',
      editorCitation: citations[sub?.id || entry?.submission_id] || entry?.editor_citation || (isPoem ? DEFAULT_POEM_NOTE : DEFAULT_PROSE_NOTE)
    };
  };

  const storyCount = [1, 2, 3].filter(r => !!getLaureateData('story', r)).length;
  const poemCount = [1, 2, 3].filter(r => !!getLaureateData('poem', r)).length;
  const totalLaureatesCount = storyCount + poemCount;

  // Batch download handler: Exports all 6 cards for a category or all 12 for the entire issue
  const handleBatchDownload = async (targetCategory = null) => {
    setIsExportingAll(true);
    try {
      const categoriesToExport = targetCategory ? [targetCategory] : ['story', 'poem'];
      const ranks = [1, 2, 3];
      let exportedCards = 0;
      let totalToExport = 0;

      categoriesToExport.forEach(cat => {
        ranks.forEach(r => {
          if (getLaureateData(cat, r)) totalToExport += 2;
        });
      });

      if (totalToExport === 0) {
        setErrorMsg('No laureates available to export.');
        return;
      }

      for (const cat of categoriesToExport) {
        const catLabel = cat === 'story' ? 'Short Story' : 'Poetry';
        for (const rank of ranks) {
          const data = getLaureateData(cat, rank);
          if (!data) continue;

          // 1. Export Winner Card (Front)
          exportedCards++;
          setExportProgress(`Exporting (${exportedCards}/${totalToExport}): "${data.title}" Winner Card...`);
          await exportLaureateCardPNG({
            face: 'front',
            category: catLabel,
            rank,
            title: data.title,
            authorName: data.penName,
            authorArchetype: data.authorArchetype,
            chapterName: data.chapterName,
            monthYear,
            editorCitation: data.editorCitation,
            editorName: 'Ufuoma Morgan'
          });
          await new Promise(r => setTimeout(r, 320));

          // 2. Export Editor's Remark (Back)
          exportedCards++;
          setExportProgress(`Exporting (${exportedCards}/${totalToExport}): "${data.title}" Editor's Remark...`);
          await exportLaureateCardPNG({
            face: 'back',
            category: catLabel,
            rank,
            title: data.title,
            authorName: data.penName,
            authorArchetype: data.authorArchetype,
            chapterName: data.chapterName,
            monthYear,
            editorCitation: data.editorCitation,
            editorName: 'Ufuoma Morgan'
          });
          await new Promise(r => setTimeout(r, 320));
        }
      }

      confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
      setSuccessMsg(`Successfully exported ${exportedCards} Instagram-ready PNG cards to your Downloads!`);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err) {
      console.error('Batch export error:', err);
      setErrorMsg('Failed during batch card export.');
    } finally {
      setIsExportingAll(false);
      setExportProgress(null);
    }
  };

  // Submit Draft, Official Publish, or Unpublish action
  const submitAnthologyAction = async (actionType = 'save_draft') => {
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      if (actionType === 'unpublish') {
        const res = await fetch('/api/admin/anthology/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ monthYear, action: 'unpublish', revertRewards: true }),
        });
        const json = await res.json();
        if (json.success) {
          setIsPublished(false);
          setUnpublishConfirmOpen(false);
          setSuccessMsg(`Moved ${formatAnthologyMonthLabel(monthYear)} back to Draft. Your shortlisted picks and edited notes are still saved here.`);
          fetchEditorialData();
        } else {
          setErrorMsg(json.error || 'Failed to unpublish issue.');
        }
        return;
      }

      const storyEntries = [];
      [1, 2, 3].forEach(rank => {
        const subId = storyPlacements[rank];
        if (subId) {
          storyEntries.push({
            submissionId: subId,
            rank,
            editorCitation: citations[subId] || DEFAULT_PROSE_NOTE,
            prizeAmount: 2000
          });
        }
      });

      const poemEntries = [];
      [1, 2, 3].forEach(rank => {
        const subId = poemPlacements[rank];
        if (subId) {
          poemEntries.push({
            submissionId: subId,
            rank,
            editorCitation: citations[subId] || DEFAULT_POEM_NOTE,
            prizeAmount: 2000
          });
        }
      });

      const payload = {
        action: actionType,
        monthYear,
        displayTitle,
        curatorForeword,
        stories: storyEntries,
        poems: poemEntries,
        generalBookieUserId: bookieUserId ? parseInt(bookieUserId, 10) : null,
        generalBookieText: bookieText,
        abujaBookieUserId: null,
        abujaBookieText: null,
        bookieUserId: bookieUserId ? parseInt(bookieUserId, 10) : null,
        bookieText: bookieText,
        reviewOfTheMonthUserId: reviewOfTheMonthUserId ? parseInt(reviewOfTheMonthUserId, 10) : null,
        reviewOfTheMonthText,
        published: actionType === 'publish'
      };

      const res = await fetch('/api/admin/anthology/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const json = await res.json();
      if (json.success) {
        if (actionType === 'publish') {
          setIsPublished(true);
          setPublishConfirmOpen(false);
          setSuccessMsg(`Laureates published! "${displayTitle}" is live on /anthology.`);
          confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.6 }
          });
        } else {
          setIsPublished(false);
          setSuccessMsg(`Draft saved for ${formatAnthologyMonthLabel(monthYear)}. Hidden from members until you publish.`);
        }
        fetchEditorialData();
      } else {
        setErrorMsg(json.error || 'Failed to save anthology issue.');
      }
    } catch (err) {
      console.error('Anthology save failed:', err);
      setErrorMsg('Failed to connect while saving anthology issue.');
    } finally {
      setSaving(false);
    }
  };

  // Generate Master WhatsApp Broadcast
  const getMasterWhatsAppBroadcast = () => {
    let text = `🌿 *THE LIVING ANTHOLOGY · ${monthYear} LAUREATES REVEAL* 🌿\n\n`;
    text += `*"${displayTitle}"*\n\n`;
    text += `_${curatorForeword}_\n\n`;
    text += `━━━━━━━━━━━━━━━━━━━━\n`;
    text += `🏆 *TOP 3 FICTION & PROSE:*\n`;
    [1, 2, 3].forEach(rank => {
      const sub = candidates.find(c => c.id === storyPlacements[rank]);
      if (sub) {
        text += `• *${rank === 1 ? '1st' : rank === 2 ? '2nd' : '3rd'} Place:* "${sub.title}" by ${sub.penName} (${sub.chapterName})\n`;
        text += `  _Editor's Note:_ "${citations[sub.id] || DEFAULT_PROSE_NOTE}"\n\n`;
      }
    });

    text += `━━━━━━━━━━━━━━━━━━━━\n`;
    text += `🖋️ *TOP 3 POETRY & VERSES:*\n`;
    [1, 2, 3].forEach(rank => {
      const sub = candidates.find(c => c.id === poemPlacements[rank]);
      if (sub) {
        text += `• *${rank === 1 ? '1st' : rank === 2 ? '2nd' : '3rd'} Place:* "${sub.title}" by ${sub.penName} (${sub.chapterName})\n`;
        text += `  _Editor's Note:_ "${citations[sub.id] || DEFAULT_POEM_NOTE}"\n\n`;
      }
    });

    if (reviewOfTheMonthUserId) {
      const rev = reviewers.find(r => r.id === parseInt(reviewOfTheMonthUserId, 10));
      if (rev) {
        text += `━━━━━━━━━━━━━━━━━━━━\n`;
        text += `🔍 *REVIEWER OF THE MONTH:* ${rev.name} (${rev.completionPercentage}% Village Completion)\n`;
        text += `_${reviewOfTheMonthText}_\n\n`;
      }
    }

    text += `━━━━━━━━━━━━━━━━━━━━\n`;
    text += `📖 Read all winning manuscripts freely on the Living Anthology:\n`;
    text += `https://paperthoughts.org/anthology\n\n`;
    text += `_Conferred with Leaves, Milestone Tokens, and permanent Living Anthology Consecration. Join us in celebrating our literary warriors!_ 🥂`;

    return text;
  };

  // Generate Master Instagram Carousel Text
  const getMasterInstagramText = () => {
    let text = `✦ THE LIVING ANTHOLOGY · LAUREATES REVEAL ✦\n\n`;
    text += `Issue: "${displayTitle}"\n\n`;
    text += `Our ${formatAnthologyMonthLabel(monthYear)} Living Anthology picks are in—here are the stories and poems that stayed with the room.\n\n`;
    text += `🌿 SHORT STORIES:\n`;
    [1, 2, 3].forEach(rank => {
      const sub = candidates.find(c => c.id === storyPlacements[rank]);
      if (sub) {
        text += `${rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'} "${sub.title}" — ${sub.penName}\n`;
      }
    });
    text += `\n🌿 POETRY:\n`;
    [1, 2, 3].forEach(rank => {
      const sub = candidates.find(c => c.id === poemPlacements[rank]);
      if (sub) {
        text += `${rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'} "${sub.title}" — ${sub.penName}\n`;
      }
    });
    text += `\nRead all winning stories and poems freely at paperthoughts.org/anthology (Link in bio)\n\n`;
    text += `#PaperThoughts #LiteraryMagazine #AfricanLiterature #Anthology #WritingCommunity #Poetry`;
    return text;
  };

  return (
    <div className="space-y-8">
      
      {/* Top Banner & Mode Switcher */}
      <div className="bg-white border border-[#20070e]/15 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c96a42]/10 text-[#c96a42] text-xs font-bold uppercase tracking-wider">
              <Feather size={13} /> The Chief Editor's Desk
            </div>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                isPublished
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {isPublished ? <Globe size={12} /> : <EyeOff size={12} />}
              <span>{isPublished ? 'Live on /anthology' : 'Draft — Hidden'}</span>
            </div>
          </div>
          <h2 className="font-serif text-2xl sm:text-4xl text-[#20070e]">Anthology Adjudication Suite</h2>
          <p className="text-xs text-[#20070e]/60 mt-1 max-w-xl">
            Evaluate manuscripts alongside Salon reader love and Critique Corner feedback. Award 1st, 2nd, and 3rd place laurels, write citations, and publish to the Living Anthology.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#FBF7EE] border border-[#20070e]/15 px-3 py-1.5 rounded-xl text-xs shadow-2xs">
            <span className="font-mono text-[#20070e]/60 uppercase font-bold text-[10px]">Cycle:</span>
            {(allIssues.length > 0 || submissionCycles.length > 0) ? (
              <select
                value={monthYear}
                onChange={(e) => {
                  setHasInitializedCycle(true);
                  setMonthYear(e.target.value);
                }}
                className="bg-transparent font-bold text-[#20070e] focus:outline-none cursor-pointer pr-1"
              >
                {allIssues.map(issue => (
                  <option key={issue.id} value={issue.month_year}>
                    {issue.month_year} · {issue.display_title ? (issue.display_title.length > 24 ? issue.display_title.slice(0, 24) + '...' : issue.display_title) : 'Issue'} {issue.published ? `· Live (${issue.inducted_count || 0})` : `· Draft (${issue.inducted_count || 0})`}
                  </option>
                ))}
                {submissionCycles
                  .filter(sc => sc.month_year && !allIssues.some(i => i.month_year === sc.month_year))
                  .map(sc => (
                    <option key={sc.month_year} value={sc.month_year}>
                      {sc.month_year} · Unpublished Cycle ({sc.submission_count} {sc.submission_count === 1 ? 'work' : 'works'})
                    </option>
                  ))}
                {!allIssues.some(i => i.month_year === defaultMonth) &&
                  !submissionCycles.some(sc => sc.month_year === defaultMonth) && (
                  <option value={defaultMonth}>
                    {defaultMonth} · Active Cycle (New)
                  </option>
                )}
              </select>
            ) : (
              <input
                type="text"
                value={monthYear}
                onChange={(e) => {
                  setHasInitializedCycle(true);
                  setMonthYear(e.target.value);
                }}
                className="bg-transparent font-bold text-[#20070e] w-20 focus:outline-none"
                placeholder="YYYY-MM"
              />
            )}
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-[#20070e]/80 cursor-pointer bg-[#FBF7EE] px-3 py-2 rounded-xl border border-[#20070e]/10">
            <input
              type="checkbox"
              checked={allEligible}
              onChange={(e) => setAllEligible(e.target.checked)}
              className="rounded text-[#c96a42] focus:ring-[#c96a42]"
            />
            <span>All Prior Active Works</span>
          </label>

          <button
            onClick={fetchEditorialData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-[#20070e]/5 hover:bg-[#20070e]/10 text-[#20070e] transition-colors"
            title="Refresh candidate data"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={handleAiShortlist}
            disabled={shortlisting || loading}
            className="bg-[#c96a42]/15 hover:bg-[#c96a42] text-[#c96a42] hover:text-white border border-[#c96a42]/30 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Pre-fill editable Top 3 Stories, Top 3 Poems & draft citations using Gemini Jury + Community Signal"
          >
            <Sparkles size={14} className={shortlisting ? 'animate-pulse' : ''} />
            <span>{shortlisting ? 'Deliberating...' : 'AI Jury Shortlist'}</span>
          </button>

          {!isPublished ? (
            <>
              <button
                type="button"
                onClick={() => submitAnthologyAction('save_draft')}
                disabled={saving || loading}
                className="min-h-[44px] bg-[#FBF7EE] hover:bg-[#20070e]/5 text-[#20070e] border border-[#20070e]/20 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Save shortlist, title, foreword and notes privately as a Draft"
              >
                <Save size={14} />
                <span>{saving ? 'Saving...' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPublishConfirmOpen(true)}
                disabled={saving || loading}
                className="min-h-[44px] bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles size={14} />
                <span>Publish Laurels ✨</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setUnpublishConfirmOpen(true)}
                disabled={saving || loading}
                className="min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Hide this issue from /anthology and revert its +100 Leaves laurel awards"
              >
                <EyeOff size={14} />
                <span>Unpublish to Draft</span>
              </button>

              <button
                type="button"
                onClick={() => submitAnthologyAction('publish')}
                disabled={saving || loading}
                className="min-h-[44px] bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                title="Save edits to this live issue without duplicating Leaves"
              >
                <Save size={14} />
                <span>{saving ? 'Updating...' : 'Save Live Edits'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {juryRationale && (
        <div className="bg-amber-50/90 border border-[#c96a42]/30 text-[#20070e] text-xs p-4 rounded-2xl space-y-1 shadow-xs">
          <div className="font-bold uppercase tracking-wider text-[10px] text-[#c96a42]">
            ✦ AI Jury Deliberation Draft (Editable — Not Yet Published)
          </div>
          <p className="font-serif italic text-[#20070e]/80 leading-relaxed">{juryRationale}</p>
        </div>
      )}

      {/* Status Notifications */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-4 rounded-2xl flex items-center gap-2 shadow-xs">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-bold p-4 rounded-2xl flex items-center gap-2 shadow-xs">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Issue Metadata Customizer Bar */}
      <div className="bg-white border border-[#20070e]/10 rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#20070e]/60">Issue Display Title</label>
            <input
              type="text"
              value={displayTitle}
              onChange={(e) => {
                setHasEditedMeta(true);
                setDisplayTitle(e.target.value);
              }}
              className="w-full bg-[#FBF7EE] border border-[#20070e]/15 rounded-xl px-3 py-2 text-xs font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
              placeholder="e.g. November 2026 Living Anthology"
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#20070e]/60">Chief Editor's Foreword / Curatorial Note</label>
            <input
              type="text"
              value={curatorForeword}
              onChange={(e) => {
                setHasEditedMeta(true);
                setCuratorForeword(e.target.value);
              }}
              className="w-full bg-[#FBF7EE] border border-[#20070e]/15 rounded-xl px-3 py-2 text-xs font-medium text-[#20070e] focus:outline-none focus:border-[#c96a42]"
              placeholder="Intro note for this month's anthology issue..."
            />
          </div>
        </div>
      </div>

      {/* Editorial Sub-Tabs */}
      <div className="flex border-b border-[#20070e]/10 gap-6 text-xs font-bold uppercase tracking-wider">
        <button
          onClick={() => setActiveSubTab('curate')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeSubTab === 'curate'
              ? 'border-[#c96a42] text-[#c96a42]'
              : 'border-transparent text-[#20070e]/50 hover:text-[#20070e]'
          }`}
        >
          <BookOpen size={14} /> Manuscript Curation & Village Voice ({candidates.length})
        </button>

        <button
          onClick={() => setActiveSubTab('honors')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeSubTab === 'honors'
              ? 'border-[#c96a42] text-[#c96a42]'
              : 'border-transparent text-[#20070e]/50 hover:text-[#20070e]'
          }`}
        >
          <Award size={14} /> Reviewers & Bookies (90% Completion Gate)
        </button>

        <button
          onClick={() => setActiveSubTab('media')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-colors ${
            activeSubTab === 'media'
              ? 'border-[#c96a42] text-[#c96a42]'
              : 'border-transparent text-[#20070e]/50 hover:text-[#20070e]'
          }`}
        >
          <Sparkles size={14} /> Media Pack & Social Broadcasts
        </button>
      </div>

      {/* ================= MODE 1: CURATE ================= */}
      {activeSubTab === 'curate' && (
        <div className="space-y-6">
          
          {/* Category Toggle */}
          <div className="flex items-center justify-between">
            <div className="inline-flex bg-white p-1 rounded-xl border border-[#20070e]/10 shadow-2xs">
              <button
                onClick={() => {
                  setSelectedCategory('story');
                  const firstStory = stories[0];
                  if (firstStory) setSelectedSubmission(firstStory);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedCategory === 'story'
                    ? 'bg-[#20070e] text-[#FBF7EE]'
                    : 'text-[#20070e]/60 hover:text-[#20070e]'
                }`}
              >
                Fiction & Stories ({stories.length})
              </button>
              <button
                onClick={() => {
                  setSelectedCategory('poem');
                  const firstPoem = poems[0];
                  if (firstPoem) setSelectedSubmission(firstPoem);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  selectedCategory === 'poem'
                    ? 'bg-[#20070e] text-[#FBF7EE]'
                    : 'text-[#20070e]/60 hover:text-[#20070e]'
                }`}
              >
                Poetry & Verses ({poems.length})
              </button>
            </div>

            {/* Current Placements Summary Pill */}
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-[#20070e]/60">Selected Laureates:</span>
              {[1, 2, 3].map(rank => {
                const subId = selectedCategory === 'story' ? storyPlacements[rank] : poemPlacements[rank];
                const sub = candidates.find(c => c.id === subId);
                return (
                  <span
                    key={rank}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                      sub
                        ? 'bg-amber-50 text-amber-900 border-amber-300'
                        : 'bg-stone-50 text-stone-400 border-stone-200'
                    }`}
                  >
                    {rank === 1 ? '1st' : rank === 2 ? '2nd' : '3rd'}: {sub ? sub.title.slice(0, 16) + '...' : 'Empty'}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Dual-Pane Manuscript Evaluation Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Candidate List (4 cols) */}
            <div className="lg:col-span-4 bg-white border border-[#20070e]/10 rounded-2xl p-4 max-h-[800px] overflow-y-auto space-y-2.5 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#20070e]/50 px-2 block">
                {currentList.length} Submissions Ready for Evaluation
              </span>

              {currentList.map((sub) => {
                const rank = getAssignedRank(sub.id);
                const isSelected = selectedSubmission?.id === sub.id;

                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubmission(sub)}
                    className={`p-3.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#20070e] text-[#FBF7EE] border-[#20070e] shadow-sm'
                        : 'bg-[#FBF7EE]/60 hover:bg-[#FBF7EE] text-[#20070e] border-[#20070e]/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-sm leading-snug line-clamp-1">
                        "{sub.title}"
                      </div>
                      {rank && (
                        <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] shrink-0 ${
                          isSelected ? 'bg-[#c96a42] text-white' : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}>
                          {rank === 1 ? '🥇 1st' : rank === 2 ? '🥈 2nd' : '🥉 3rd'}
                        </span>
                      )}
                    </div>

                    <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-[#FBF7EE]/70' : 'text-[#20070e]/60'}`}>
                      By {sub.penName} · {sub.chapterName}
                    </p>

                    <div className={`flex items-center gap-3 mt-2 text-[10px] font-mono ${
                      isSelected ? 'text-[#FBF7EE]/60' : 'text-[#20070e]/40'
                    }`}>
                      <span className="flex items-center gap-1"><Heart size={10} /> {sub.likesCount}</span>
                      {sub.averageRating > 0 && <span>★ {Number(sub.averageRating).toFixed(1)}</span>}
                      {sub.tipsAmount > 0 && <span>🍂 {sub.tipsAmount}</span>}
                      {sub.communityScore > 0 && <span className="text-[#c96a42] font-bold">⚡ {sub.communityScore}</span>}
                      <span className="flex items-center gap-1"><MessageSquare size={10} /> {sub.comments.length} salon</span>
                      <span className="flex items-center gap-1"><ShieldCheck size={10} /> {sub.reviews.length} reviews</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: Manuscript Reader + Voice of the Village (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              {selectedSubmission ? (
                <div className="space-y-6">
                  
                  {/* Manuscript Focus Card */}
                  <div className="bg-white border border-[#20070e]/15 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
                    
                    {/* Header & Placement Awarding Bar */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#20070e]/10">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#c96a42] font-bold">
                          {selectedSubmission.genre} · Uploaded {new Date(selectedSubmission.createdAt).toLocaleDateString()}
                        </span>
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#20070e] font-bold mt-1">
                          "{selectedSubmission.title}"
                        </h3>
                        <p className="text-xs text-[#20070e]/60 mt-0.5">
                          By <span className="font-bold text-[#20070e]">{selectedSubmission.penName}</span> ({selectedSubmission.authorName}) · {selectedSubmission.chapterName} Chapter
                        </p>
                      </div>

                      {/* Rank Award Buttons */}
                      <div className="flex items-center gap-1.5 bg-[#FBF7EE] p-1.5 rounded-2xl border border-[#20070e]/10">
                        {[1, 2, 3].map(rank => {
                          const currentRank = getAssignedRank(selectedSubmission.id);
                          const isRank = currentRank === rank;
                          return (
                            <button
                              key={rank}
                              onClick={() => handleAssignRank(selectedSubmission.id, rank)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                                isRank
                                  ? 'bg-[#c96a42] text-white shadow-xs'
                                  : 'text-[#20070e]/60 hover:text-[#20070e] hover:bg-white'
                              }`}
                            >
                              {rank === 1 ? '🥇 1st' : rank === 2 ? '🥈 2nd' : '🥉 3rd'}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Chief Editor Citation Box */}
                    <div className="bg-[#20070e] text-[#FBF7EE] rounded-2xl p-5 space-y-2 border border-[#c96a42]/30">
                      <div className="flex items-center justify-between text-xs text-[#F2A98A] font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-1.5">
                          <span>❦</span> Chief Editor's Citation (Displayed on 3D Card & Anthology)
                        </span>
                        <span className="text-[10px] text-[#FBF7EE]/40 font-mono">Ufuoma Morgan</span>
                      </div>
                      <textarea
                        rows={2}
                        value={citations[selectedSubmission.id] || ''}
                        onChange={(e) => setCitations({ ...citations, [selectedSubmission.id]: e.target.value })}
                        placeholder="Write 1-2 conversational sentences noting what stood out (a scene, a line, or how it landed)..."
                        className="w-full bg-[#20070e]/80 border border-[#c96a42]/30 rounded-xl p-3 text-xs text-[#FBF7EE] placeholder-[#FBF7EE]/30 focus:outline-none focus:border-[#F2A98A]"
                      />
                    </div>

                    {/* Manuscript Logline & Full Text */}
                    <div className="space-y-4">
                      <div className="bg-[#FBF7EE] p-4 rounded-xl border border-[#20070e]/10 text-xs italic text-[#20070e]/80">
                        <span className="font-bold uppercase not-italic text-[10px] text-[#c96a42] block mb-1">Logline:</span>
                        "{selectedSubmission.logline}"
                      </div>

                      <div className="max-h-96 overflow-y-auto p-5 rounded-2xl bg-[#FBF7EE]/30 border border-[#20070e]/10 font-serif text-sm sm:text-base leading-relaxed text-[#20070e]/90 whitespace-pre-line">
                        {selectedSubmission.bodyText}
                      </div>
                    </div>

                  </div>

                  {/* VOICE OF THE VILLAGE: Salon Comments & Critique Corner Reviews */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Salon Reader Comments */}
                    <div className="bg-white border border-[#20070e]/10 rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-[#20070e] flex items-center gap-1.5">
                          <MessageSquare size={13} className="text-[#c96a42]" /> Living Salon Love ({selectedSubmission.comments.length})
                        </h4>
                        <span className="text-[10px] font-mono text-[#20070e]/40">Community Impressions</span>
                      </div>

                      <div className="max-h-64 overflow-y-auto space-y-2">
                        {selectedSubmission.comments.length === 0 ? (
                          <p className="text-xs italic text-[#20070e]/40 py-4 text-center">No salon comments left yet.</p>
                        ) : (
                          selectedSubmission.comments.map(c => (
                            <div key={c.id} className="p-3 bg-[#FBF7EE] rounded-xl text-xs space-y-1 border border-[#20070e]/5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold text-[#20070e]">{c.author}</span>
                                <span className="text-[#20070e]/40 font-mono">{new Date(c.createdAt).toLocaleDateString()}</span>
                              </div>
                              <p className="text-[#20070e]/80">{c.content}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Critique Corner Peer Reviews */}
                    <div className="bg-white border border-[#20070e]/10 rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-xs uppercase tracking-wider text-[#20070e] flex items-center gap-1.5">
                          <ShieldCheck size={13} className="text-[#c96a42]" /> The Page Pirate ({selectedSubmission.reviews.length})
                        </h4>
                        <span className="text-[10px] font-mono text-[#20070e]/40">Structured Rubrics</span>
                      </div>

                      <div className="max-h-64 overflow-y-auto space-y-2">
                        {selectedSubmission.reviews.length === 0 ? (
                          <p className="text-xs italic text-[#20070e]/40 py-4 text-center">No peer reviews recorded.</p>
                        ) : (
                          selectedSubmission.reviews.map(r => (
                            <div key={r.id} className="p-3 bg-[#FBF7EE] rounded-xl text-xs space-y-1.5 border border-[#20070e]/5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-bold text-[#20070e]">{r.reviewerName}</span>
                                <span className="text-[#c96a42] font-mono font-bold capitalize">Pacing: {r.pacingRating}</span>
                              </div>
                              <p className="text-[11px] text-[#20070e]/70"><strong className="text-[#20070e]">Highwater:</strong> {r.highwater}</p>
                              <p className="text-[11px] text-[#20070e]/70"><strong className="text-[#20070e]">Pivot:</strong> {r.pivot}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                  </div>

                </div>
              ) : (
                <div className="bg-white border border-[#20070e]/10 rounded-3xl p-16 text-center text-[#20070e]/50">
                  Select a manuscript from the ledger to begin editorial evaluation.
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      {/* ================= MODE 2: HONORS & 90% REVIEWER GATE ================= */}
      {activeSubTab === 'honors' && (
        <div className="space-y-8">
          
          {/* 90% Reviewer Completion Gate Leaderboard */}
          <div className="bg-white border border-[#20070e]/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase tracking-wider mb-2">
                <ShieldCheck size={13} className="text-emerald-600" /> The Master Pirate 90% Completion Gate
              </div>
              <h3 className="font-serif text-2xl text-[#20070e]">Captain of the Paper Ship Eligibility (90%+ Gate)</h3>
              <p className="text-xs text-[#20070e]/60 mt-1">
                To unlock the Captain of the Paper Ship podium laurels (+150 🍃 / +2.0 🪙), members must explore ≥ 90% of eligible village islands. Members below 90% still earn standard Treasure Chest leaves.
              </p>
            </div>

            <div className="overflow-x-auto -mx-6 sm:-mx-8">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead>
                  <tr className="border-b border-[#20070e]/10 text-[#20070e]/40 uppercase tracking-wider font-bold">
                    <th className="py-3 px-6">Reviewer</th>
                    <th className="py-3 px-6">Total Reviews</th>
                    <th className="py-3 px-6">Helpful Votes</th>
                    <th className="py-3 px-6">Completion %</th>
                    <th className="py-3 px-6">Pirate Status</th>
                    <th className="py-3 px-6 text-right">Award Honor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#20070e]/5">
                  {reviewers.map(r => (
                    <tr key={r.id} className="hover:bg-[#FBF7EE]/40 transition-colors">
                      <td className="py-4 px-6 font-bold text-[#20070e] flex items-center gap-2">
                        {r.name}
                        {r.archetype && <span className="text-[10px] text-[#c96a42] font-normal italic">({r.archetype})</span>}
                      </td>
                      <td className="py-4 px-6 font-mono">{r.totalReviews} / {r.eligibleSubmissions}</td>
                      <td className="py-4 px-6 font-mono text-emerald-700 font-bold">{r.helpfulReviews}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-[#20070e]/10 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${r.qualifiesForCash ? 'bg-emerald-600' : 'bg-[#c96a42]'}`} 
                              style={{ width: `${Math.min(100, r.completionPercentage)}%` }} 
                            />
                          </div>
                          <span className="font-mono text-[10px] font-bold">{r.completionPercentage}%</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          r.qualifiesForCash
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-stone-100 text-stone-600'
                        }`}>
                          {r.cashPrizeLabel}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => setReviewOfTheMonthUserId(String(r.id))}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all ${
                            reviewOfTheMonthUserId === String(r.id)
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'bg-[#20070e]/5 hover:bg-[#20070e]/10 text-[#20070e]'
                          }`}
                        >
                          {reviewOfTheMonthUserId === String(r.id) ? 'Selected MVP' : 'Select as MVP'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {reviewers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs italic text-[#20070e]/40">
                        No peer reviews submitted for this evaluation window yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Unified Sanctuary Bookie Honors Configuration */}
          <div className="bg-white border border-[#20070e]/10 rounded-2xl p-6 sm:p-7 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#20070e]/10 pb-3">
              <div className="flex items-center gap-2">
                <Award size={18} className="text-[#c96a42]" />
                <div>
                  <h4 className="font-bold text-sm text-[#20070e] uppercase tracking-wider">
                    Sanctuary Bookie of the Month
                  </h4>
                  <p className="text-[11px] text-[#20070e]/60 font-serif">
                    Unified discussion leader crowned for the Book of the Month (+50 🍃 • +1.0 🪙). Part of the Council of Ten.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-[#c96a42]/10 text-[#c96a42] border border-[#c96a42]/20 shrink-0 self-start sm:self-auto">
                Council of Ten • BOTM
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
              <div className="space-y-1 md:col-span-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#20070e]/50">Winner User ID</label>
                <input
                  type="text"
                  value={bookieUserId}
                  onChange={(e) => setBookieUserId(e.target.value)}
                  className="w-full bg-[#FBF7EE] border border-[#20070e]/15 rounded-xl px-3 py-2 text-xs font-bold text-[#20070e] focus:outline-none focus:border-[#c96a42]"
                  placeholder="e.g. 1"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[#20070e]/50">Citation / Praise</label>
                <textarea
                  rows={2}
                  value={bookieText}
                  onChange={(e) => setBookieText(e.target.value)}
                  className="w-full bg-[#FBF7EE] border border-[#20070e]/15 rounded-xl px-3 py-2 text-xs text-[#20070e] focus:outline-none focus:border-[#c96a42]"
                  placeholder="For unmatched reading zeal and sanctuary devotion."
                />
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ================= MODE 3: MEDIA PACK & SOCIAL BROADCASTS ================= */}
      {activeSubTab === 'media' && (
        <div className="space-y-8">
          
          {/* Copy-Paste Master Announcement Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* WhatsApp Community Broadcast */}
            <div className="bg-white border border-[#20070e]/10 rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Send size={13} className="text-emerald-600" /> WhatsApp Community Broadcast
                </h4>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(getMasterWhatsAppBroadcast());
                    setCopiedType('master_wa');
                    setTimeout(() => setCopiedType(null), 2500);
                  }}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 transition-colors"
                >
                  {copiedType === 'master_wa' ? <Check size={11} className="text-emerald-700" /> : <Copy size={11} />}
                  {copiedType === 'master_wa' ? 'Copied Broadcast!' : 'Copy WhatsApp Announcement'}
                </button>
              </div>

              <textarea
                readOnly
                rows={10}
                value={getMasterWhatsAppBroadcast()}
                className="w-full bg-[#FBF7EE] border border-[#20070e]/10 rounded-xl p-3 text-xs font-mono text-[#20070e]/80 leading-relaxed focus:outline-none"
              />
            </div>

            {/* Instagram Post & Carousel Caption */}
            <div className="bg-white border border-[#20070e]/10 rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#20070e] flex items-center gap-1.5">
                  <Sparkles size={13} className="text-[#c96a42]" /> Instagram Carousel & Bio Caption
                </h4>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(getMasterInstagramText());
                    setCopiedType('master_ig');
                    setTimeout(() => setCopiedType(null), 2500);
                  }}
                  className="bg-[#20070e]/5 hover:bg-[#20070e]/10 text-[#20070e] border border-[#20070e]/15 text-[10px] font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 transition-colors"
                >
                  {copiedType === 'master_ig' ? <Check size={11} className="text-emerald-700" /> : <Copy size={11} />}
                  {copiedType === 'master_ig' ? 'Copied IG Post!' : 'Copy Instagram Caption'}
                </button>
              </div>

              <textarea
                readOnly
                rows={10}
                value={getMasterInstagramText()}
                className="w-full bg-[#FBF7EE] border border-[#20070e]/10 rounded-xl p-3 text-xs font-mono text-[#20070e]/80 leading-relaxed focus:outline-none"
              />
            </div>

          </div>

          {/* Live Generated Instagram Laureate Cards Suite (6 per category · 1080x1350 PNG) */}
          <div className="space-y-8 pt-2">
            
            {/* Top Toolbar: Heading, Explainer, View Mode, Master Export Pack */}
            <div className="bg-white border border-[#20070e]/10 rounded-3xl p-6 sm:p-7 space-y-4 shadow-2xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#20070e]/10 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles size={18} className="text-[#c96a42]" />
                    <h3 className="font-serif text-2xl text-[#20070e] font-bold">
                      Laureate Instagram Cards Suite (1080×1350 PNG)
                    </h3>
                  </div>
                  <p className="text-xs text-[#20070e]/70 mt-1 max-w-2xl">
                    6 cards per category (3 Winner Cards + 3 Chief Editor Remarks). Formatted to exact 4:5 Instagram carousel &amp; WhatsApp status dimensions with Paper Thoughts luxury borders and typography.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* View Mode Switcher */}
                  <div className="flex items-center bg-[#FBF7EE] p-1 rounded-xl border border-[#20070e]/10 text-xs font-bold">
                    <button
                      onClick={() => setCardViewMode('flip')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        cardViewMode === 'flip'
                          ? 'bg-[#20070e] text-[#FBF7EE] shadow-xs'
                          : 'text-[#20070e]/60 hover:text-[#20070e]'
                      }`}
                    >
                      🎴 3D Flip
                    </button>
                    <button
                      onClick={() => setCardViewMode('side-by-side')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        cardViewMode === 'side-by-side'
                          ? 'bg-[#20070e] text-[#FBF7EE] shadow-xs'
                          : 'text-[#20070e]/60 hover:text-[#20070e]'
                      }`}
                    >
                      📄 Side-by-Side
                    </button>
                  </div>

                  {/* Master Export All Button */}
                  <button
                    onClick={() => handleBatchDownload(null)}
                    disabled={isExportingAll || totalLaureatesCount === 0}
                    className="bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] font-bold text-xs uppercase tracking-wider py-2.5 px-4 rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Download size={14} className="text-[#F2A98A]" />
                    {isExportingAll ? (exportProgress || 'Exporting Pack...') : `Download All ${totalLaureatesCount * 2} Cards (Complete Pack)`}
                  </button>
                </div>
              </div>

              {/* Progress or active status banner if downloading */}
              {isExportingAll && (
                <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs flex items-center gap-2 animate-pulse">
                  <RefreshCw size={13} className="animate-spin text-[#c96a42]" />
                  <span className="font-bold">{exportProgress || 'Generating high-resolution 1080x1350 PNG cards...'}</span>
                </div>
              )}
            </div>

            {/* Empty State Banner if no laureates are assigned for this cycle */}
            {totalLaureatesCount === 0 && (
              <div className="bg-[#FBF7EE] border border-[#c96a42]/30 rounded-3xl p-8 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 rounded-full bg-[#c96a42]/10 flex items-center justify-center mx-auto text-[#c96a42]">
                  <Award size={28} />
                </div>
                <h4 className="font-serif text-2xl text-[#20070e] font-bold">
                  No Laureates Selected for Cycle {monthYear} Yet
                </h4>
                <p className="text-xs text-[#20070e]/70 max-w-lg mx-auto">
                  To view and download Instagram cards, you can award 1st, 2nd, and 3rd place laurels in the <strong>Manuscript Curation</strong> tab, or view the published laureates from a previous cycle below.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    onClick={() => setActiveSubTab('curate')}
                    className="bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] text-xs font-bold py-2.5 px-5 rounded-xl transition-colors cursor-pointer"
                  >
                    Go to Manuscript Curation →
                  </button>
                  {allIssues.filter(i => (i.inducted_count || 0) > 0).map(issue => (
                    <button
                      key={issue.id}
                      onClick={() => {
                        setHasInitializedCycle(true);
                        setMonthYear(issue.month_year);
                      }}
                      className="bg-white hover:bg-[#FBF7EE] text-[#20070e] border border-[#20070e]/20 text-xs font-bold py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
                    >
                      View {issue.display_title || issue.month_year} Cards ({issue.inducted_count} Laureates)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Category 1: Fiction & Short Story Laureates */}
            {storyCount > 0 && (
              <div className="bg-white border border-[#20070e]/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#20070e]/10 pb-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🌿</span>
                      <h4 className="font-serif text-xl sm:text-2xl text-[#20070e] font-bold">
                        Short Story &amp; Fiction Laureates
                      </h4>
                      <span className="text-[10px] font-mono font-bold bg-[#c96a42]/10 text-[#c96a42] px-2.5 py-0.5 rounded-full border border-[#c96a42]/20">
                        {storyCount} Winners · {storyCount * 2} Instagram Cards
                      </span>
                    </div>
                    <p className="text-xs text-[#20070e]/60">
                      Download 1080×1350 PNGs for each winner's card and editor's remark.
                    </p>
                  </div>

                  <button
                    onClick={() => handleBatchDownload('story')}
                    disabled={isExportingAll}
                    className="bg-[#c96a42] hover:bg-[#b55832] text-white font-bold text-xs uppercase tracking-wider py-2 px-4 rounded-xl transition-all shadow-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    <Download size={13} />
                    <span>Download All 6 Short Story Cards</span>
                  </button>
                </div>

                <div className={cardViewMode === 'side-by-side' ? "space-y-10 pt-2" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-2"}>
                  {[1, 2, 3].map(rank => {
                    const data = getLaureateData('story', rank);
                    if (!data) return null;

                    return (
                      <div key={`story-${rank}`} className="space-y-2">
                        <ShareableLaureateCard
                          category="Short Story"
                          rank={rank}
                          title={data.title}
                          authorName={data.penName}
                          authorArchetype={data.authorArchetype}
                          chapterName={data.chapterName}
                          monthYear={monthYear}
                          editorCitation={data.editorCitation}
                          viewMode={cardViewMode}
                          isEditor={true}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Category 2: Poetry & Verses Laureates */}
            {poemCount > 0 && (
              <div className="bg-white border border-[#20070e]/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#20070e]/10 pb-4">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">✍️</span>
                      <h4 className="font-serif text-xl sm:text-2xl text-[#20070e] font-bold">
                        Poetry &amp; Verses Laureates
                      </h4>
                      <span className="text-[10px] font-mono font-bold bg-[#c96a42]/10 text-[#c96a42] px-2.5 py-0.5 rounded-full border border-[#c96a42]/20">
                        {poemCount} Winners · {poemCount * 2} Instagram Cards
                      </span>
                    </div>
                    <p className="text-xs text-[#20070e]/60">
                      Download 1080×1350 PNGs for each winner's card and editor's remark.
                    </p>
                  </div>

                  <button
                    onClick={() => handleBatchDownload('poem')}
                    disabled={isExportingAll}
                    className="bg-[#20070e] hover:bg-[#340c17] text-[#F2A98A] border border-[#c96a42]/30 font-bold text-xs uppercase tracking-wider py-2 px-4 rounded-xl transition-all shadow-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    <Download size={13} />
                    <span>Download All 6 Poetry Cards</span>
                  </button>
                </div>

                <div className={cardViewMode === 'side-by-side' ? "space-y-10 pt-2" : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-2"}>
                  {[1, 2, 3].map(rank => {
                    const data = getLaureateData('poem', rank);
                    if (!data) return null;

                    return (
                      <div key={`poem-${rank}`} className="space-y-2">
                        <ShareableLaureateCard
                          category="Poetry"
                          rank={rank}
                          title={data.title}
                          authorName={data.penName}
                          authorArchetype={data.authorArchetype}
                          chapterName={data.chapterName}
                          monthYear={monthYear}
                          editorCitation={data.editorCitation}
                          viewMode={cardViewMode}
                          isEditor={true}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>

        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#120308]/70 backdrop-blur-xs">
          <div className="bg-[#FBF7EE] border border-[#20070e]/15 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#c96a42]">
                Confirm Anthology Publication
              </div>
              <h3 className="font-serif text-2xl text-[#20070e]">
                Publish {formatAnthologyMonthLabel(monthYear)}?
              </h3>
            </div>
            <div className="bg-white border border-[#20070e]/10 rounded-2xl p-4 text-xs text-[#20070e]/80 space-y-2">
              <div><span className="font-bold text-[#20070e]">Title:</span> {displayTitle}</div>
              <div><span className="font-bold text-[#20070e]">Shortlist:</span> {storyCount} Short {storyCount === 1 ? 'Story' : 'Stories'}, {poemCount} {poemCount === 1 ? 'Poem' : 'Poems'}</div>
              <p className="text-[#20070e]/65 leading-relaxed pt-1 border-t border-[#20070e]/10">
                Making this live reveals the issue on <code className="font-mono">/anthology</code> and credits <span className="font-bold text-[#20070e]">+100 Leaves</span> to each winning submission (once per work).
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPublishConfirmOpen(false)}
                disabled={saving}
                className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl border border-[#20070e]/20 text-xs font-bold text-[#20070e] hover:bg-[#20070e]/5 cursor-pointer"
              >
                Keep Editing Draft
              </button>
              <button
                type="button"
                onClick={() => submitAnthologyAction('publish')}
                disabled={saving}
                className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#20070e] hover:bg-[#c96a42] text-[#FBF7EE] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Publishing...' : 'Yes, Publish Live'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unpublish Confirmation Modal */}
      {unpublishConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#120308]/70 backdrop-blur-xs">
          <div className="bg-[#FBF7EE] border border-[#20070e]/15 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Revert to Draft
              </div>
              <h3 className="font-serif text-2xl text-[#20070e]">
                Unpublish {formatAnthologyMonthLabel(monthYear)}?
              </h3>
            </div>
            <p className="text-xs text-[#20070e]/75 leading-relaxed">
              This hides <span className="font-bold text-[#20070e]">{displayTitle}</span> from public readers on <code className="font-mono">/anthology</code>, keeps your 6 picks and notes saved in Draft, and safely reverts the +100 Leaves awarded for this cycle.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setUnpublishConfirmOpen(false)}
                disabled={saving}
                className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl border border-[#20070e]/20 text-xs font-bold text-[#20070e] hover:bg-[#20070e]/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => submitAnthologyAction('unpublish')}
                disabled={saving}
                className="min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Reverting...' : 'Move Back to Draft'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

