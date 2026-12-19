"use client";
import { useState, useEffect } from 'react';
import { UserButton, SignOutButton } from '@/lib/auth/client';
import { motion } from 'framer-motion';
import {
  Award, ShieldCheck, MapPin, BookOpen, Coins, Settings, Book,
  ShieldAlert, GraduationCap
} from 'lucide-react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import FeedbackDashboard from '@/components/FeedbackDashboard';
import PanguinAvatar from '@/components/PanguinAvatar';
import { getAvatarStage } from '@/lib/avatar';
import PushNotificationBell from '@/components/notifications/PushNotificationBell';
import InstallAppButton from '@/components/InstallAppButton';
import { isSuperadminEmail } from '@/lib/auth/constants';
import { downloadManuscript } from '@/lib/dashboard/manuscriptExport';
import DashboardCelebrations from '@/components/dashboard/DashboardCelebrations';
import OverviewTab from '@/components/dashboard/OverviewTab';
import WorkspacesTab from '@/components/dashboard/WorkspacesTab';
import LedgerPoolTab from '@/components/dashboard/LedgerPoolTab';
import HonorsTab from '@/components/dashboard/HonorsTab';
import { UnreadFounderNoteBanner, FounderNoteModal } from '@/components/dashboard/FounderNoteCard';
import LibraryTab from '@/components/dashboard/LibraryTab';
import SettingsTab from '@/components/dashboard/SettingsTab';
import DashboardModals from '@/components/dashboard/DashboardModals';

const GENRES = [
  'Fiction',
  'Non-Fiction',
  'Poetry',
  'Drama',
  'Sci-Fi',
  'Fantasy',
  'Mystery',
  'Memoir',
  'Other',
];

const DASHBOARD_TABS = [
  { id: 'overview', label: 'Overview', icon: null },
  { id: 'workspaces', label: 'Workspaces', icon: BookOpen },
  { id: 'ledger', label: 'Ledger & Pool', icon: Coins },
  { id: 'honors', label: 'Clubhouse Honors', icon: Award },
  { id: 'library', label: 'My Library', icon: Book },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function DashboardClient({
  profile: rawProfile,
  initialOrders = [],
  submissions = [],
  recommendations = [],
  userEmail = '',
  paystackPublicKey = '',
  activeLeaderboard = null,
  founderLetters: initialFounderLetters = [],
}) {
  // Defensive fallback object (Watchdog Pillar 4)
  const profile = rawProfile || {
    name: 'Reader',
    lkid: 'Guest',
    tier: 'Reader',
    milestoneTokens: 0,
    spendableLeaves: 0,
    lifetimeLeaves: 0,
    panguinStage: 0,
    streak: 0,
    events: 0,
    referrals: 0,
    preferredGenres: [],
    permissions: [],
    weeklyReviews: 0,
    anchoredEvents: 0,
    onboarded: false,
  };

  const orders = initialOrders || [];
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [zodiacResult, setZodiacResult] = useState(null);

  // Profile Form States
  const [fullName, setFullName] = useState(profile?.name || '');
  const [alias, setAlias] = useState(profile?.alias || '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp || '');
  const [instagram, setInstagram] = useState(profile?.instagram || '');
  const [chapter, setChapter] = useState(profile?.chapter || 'Other');
  const [birthday, setBirthday] = useState(profile?.birthday || '');
  const [selectedGenres, setSelectedGenres] = useState(profile?.preferredGenres || []);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(null);
  const [profileError, setProfileError] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [chaptersList, setChaptersList] = useState([]);

  // Library / Manuscript States
  const [librarySubmissions, setLibrarySubmissions] = useState(submissions || []);
  const [selectedSubForRead, setSelectedSubForRead] = useState(null);
  const [selectedSubForEdit, setSelectedSubForEdit] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPenName, setEditPenName] = useState('');
  const [editGenre, setEditGenre] = useState('Fiction');
  const [editLogline, setEditLogline] = useState('');
  const [editBodyText, setEditBodyText] = useState('');
  const [editSaveMode, setEditSaveMode] = useState('update');
  const [savingLibrarySub, setSavingLibrarySub] = useState(false);
  const [librarySuccess, setLibrarySuccess] = useState(null);
  const [libraryError, setLibraryError] = useState(null);
  const [copiedSubId, setCopiedSubId] = useState(null);

  // Bi-token Economy & Pool States
  const [spendableLeaves, setSpendableLeaves] = useState(profile?.spendableLeaves || 0);
  const [milestoneTokens, setMilestoneTokens] = useState(profile?.milestoneTokens || 0);
  const [lifetimeLeaves, setLifetimeLeaves] = useState(profile?.lifetimeLeaves || 0);
  const bookVouchersGifted = profile?.bookVouchersGifted || 0;

  const [showBuyLeavesModal, setShowBuyLeavesModal] = useState(false);
  const [isBuyingLeaves, setIsBuyingLeaves] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);

  const [chapterPool, setChapterPool] = useState(null);
  const [chapterFundStatus, setChapterFundStatus] = useState(null);
  const [donationAmount, setDonationAmount] = useState('');
  const [donateLoading, setDonateLoading] = useState(false);
  const [donateMessage, setDonateMessage] = useState(null);
  const [poolLoading, setPoolLoading] = useState(true);

  // Academic Sabbatical Shield States
  const [sabbaticalUntil, setSabbaticalUntil] = useState(profile?.sabbaticalUntil || null);
  const [showSabbaticalModal, setShowSabbaticalModal] = useState(false);
  const [sabbaticalDays, setSabbaticalDays] = useState(30);
  const [sabbaticalReason, setSabbaticalReason] = useState('');
  const [submittingSabbatical, setSubmittingSabbatical] = useState(false);
  const [sabbaticalSuccess, setSabbaticalSuccess] = useState(null);
  const [sabbaticalError, setSabbaticalError] = useState(null);

  // Celebrations & Modals
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [showEvolutionModal, setShowEvolutionModal] = useState(false);
  const [evolvedStage, setEvolvedStage] = useState(null);
  const [bdayDismissed, setBdayDismissed] = useState(true);
  const [showCharterModal, setShowCharterModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [founderLetters, setFounderLetters] = useState(
    Array.isArray(initialFounderLetters) ? initialFounderLetters : []
  );
  const [activeFounderLetter, setActiveFounderLetter] = useState(null);

  const unreadFounderLetters = founderLetters.filter((l) => !l.openedAt);

  const handleOpenFounderLetter = async (letter) => {
    if (!letter) return;
    setActiveFounderLetter(letter);

    if (!letter.openedAt) {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.55 },
        colors: ['#5C1A2E', '#C96A42', '#F2A98A', '#FAF7F2'],
      });
      const optimisticOpened = new Date().toISOString();
      setFounderLetters((prev) =>
        prev.map((item) => (item.id === letter.id ? { ...item, openedAt: optimisticOpened } : item))
      );
      try {
        const res = await fetch(`/api/dashboard/founder-letters/${letter.id}/open`, {
          method: 'POST',
        });
        const data = await res.json();
        if (data?.success && data.openedAt) {
          setFounderLetters((prev) =>
            prev.map((item) => (item.id === letter.id ? { ...item, openedAt: data.openedAt } : item))
          );
        }
      } catch {}
    }
  };

  const isBirthdayToday = () => {
    if (!profile?.birthday) return false;
    const parts = profile.birthday.split('-');
    if (parts.length < 3) return false;
    const today = new Date();
    return today.getMonth() === parseInt(parts[1], 10) - 1 && today.getDate() === parseInt(parts[2], 10);
  };
  const isBday = isBirthdayToday();

  // Body scroll lock with scrollbar compensation
  useEffect(() => {
    const isAnyModalOpen =
      selectedSubForEdit ||
      showBuyLeavesModal ||
      showSabbaticalModal ||
      showMilestoneModal ||
      showEvolutionModal ||
      Boolean(activeFounderLetter);
    if (isAnyModalOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      const originalOverflow = document.body.style.overflow;
      const originalPadding = document.body.style.paddingRight;
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
      return () => {
        document.body.style.overflow = originalOverflow === 'hidden' ? '' : originalOverflow;
        document.body.style.paddingRight = originalPadding;
      };
    } else if (!selectedSubForRead && !activeFounderLetter) {
      document.body.style.overflow = '';
    }
  }, [
    selectedSubForRead,
    selectedSubForEdit,
    showBuyLeavesModal,
    showSabbaticalModal,
    showMilestoneModal,
    showEvolutionModal,
    activeFounderLetter,
  ]);

  // Sync saved Book Zodiac from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('pt_zodiac_result');
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      setZodiacResult(parsed);
      if (!profile?.archetype) {
        const primaryArchetype = parsed?.sunSign?.archetypeMatches?.[0] || parsed?.sunSign?.name?.toLowerCase();
        if (primaryArchetype) {
          fetch('/api/archetype', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              archetype: primaryArchetype,
              zodiacSign: parsed?.sunSign?.name,
              scores: parsed?.scores,
            }),
          }).catch(() => {});
        }
      }
    } catch (e) {
      console.error('Failed to parse saved zodiac', e);
    }
  }, [profile?.archetype]);

  // Fetch chapters dropdown list
  useEffect(() => {
    fetch('/api/chapters')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setChaptersList(data.chapters);
      })
      .catch((err) => console.error('Failed to load chapters:', err));
  }, []);

  const fetchTransactions = async () => {
    try {
      setTransactionsLoading(true);
      const res = await fetch('/api/leaves/transactions');
      const data = await res.json();
      if (data.success) setTransactions(data.transactions);
    } catch (e) {
      console.error('Failed to fetch transactions:', e);
    } finally {
      setTransactionsLoading(false);
    }
  };

  useEffect(() => {
    if (mounted) fetchTransactions();
  }, [mounted]);

  // Mount lifecycle: Paystack script, birthday dismissal, onboarding gate
  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      setBdayDismissed(sessionStorage.getItem('dismissed_birthday') === 'true');
      if (profile && profile.onboarded === false) setShowOnboarding(true);
      if (!document.getElementById('paystack-inline-js')) {
        const script = document.createElement('script');
        script.src = 'https://js.paystack.co/v2/inline.js';
        script.async = true;
        script.id = 'paystack-inline-js';
        document.body.appendChild(script);
      }
    }
  }, [profile]);

  // Load Chapter Pool, Chapter Culture status & trigger celebrations
  useEffect(() => {
    if (!profile?.id) return;

    fetch('/api/chapter-pools')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pool) setChapterPool(data.pool);
      })
      .catch((err) => console.error('Failed to load chapter pool:', err))
      .finally(() => setPoolLoading(false));

    fetch('/api/patron', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.chapterFund) setChapterFundStatus(data.chapterFund);
      })
      .catch((err) => console.error('Failed to load chapter culture status:', err));

    if (isBday) {
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      setTimeout(() => {
        confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0 } });
        confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1 } });
      }, 500);
    }

    if (bookVouchersGifted > 0) {
      const key = `seen_voucher_${profile.id}_${bookVouchersGifted}`;
      if (!localStorage.getItem(key)) {
        setTimeout(() => {
          setShowMilestoneModal(true);
          confetti({ particleCount: 200, spread: 90, origin: { y: 0.5 } });
        }, 1500);
        localStorage.setItem(key, 'true');
      }
    }

    if (profile?.lifetimeLeaves >= 0) {
      const currentStageObj = getAvatarStage(profile.lifetimeLeaves);
      const dbStage = profile.panguinStage || 0;
      const sessionSuppressionKey = `panguin_celebrated_${profile.id}_${currentStageObj.stageIndex}`;
      if (currentStageObj.stageIndex > dbStage && !sessionStorage.getItem(sessionSuppressionKey)) {
        sessionStorage.setItem(sessionSuppressionKey, 'true');
        setTimeout(() => {
          setEvolvedStage(currentStageObj);
          setShowEvolutionModal(true);
          confetti({
            particleCount: 150,
            spread: 80,
            origin: { y: 0.6 },
            colors: ['#F2A98A', '#5C1A2E', '#8F9B82'],
          });
          fetch('/api/me/panguin-stage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stage: currentStageObj.stageIndex }),
          }).catch((err) => console.error('Failed to sync panguin stage:', err));
        }, 2000);
      }
    }
  }, [profile, bookVouchersGifted, isBday]);

  const handleRequestSabbatical = async (e) => {
    e.preventDefault();
    setSubmittingSabbatical(true);
    setSabbaticalError(null);
    setSabbaticalSuccess(null);
    try {
      const res = await fetch('/api/me/sabbatical', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days: sabbaticalDays, reason: sabbaticalReason }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to request sabbatical');
      setSabbaticalUntil(data.sabbaticalUntil);
      if (profile) profile.sabbaticalUntil = data.sabbaticalUntil;
      setSabbaticalSuccess(data.message);
      setTimeout(() => {
        setShowSabbaticalModal(false);
        setSabbaticalSuccess(null);
      }, 2500);
    } catch (err) {
      setSabbaticalError(err.message || 'Failed to request sabbatical');
    } finally {
      setSubmittingSabbatical(false);
    }
  };

  const handleCopySubmissionQuote = (sub) => {
    const quoteText = sub.logline || (sub.bodyText ? sub.bodyText.slice(0, 200).trim() + '...' : sub.title);
    const author = profile?.name || 'Paper Thoughts Writer';
    const textToCopy = `“${quoteText.replace(/^["“]|["”]$/g, '').trim()}”\n\n— ${author}\nFrom '${sub.title}' (${sub.genre || 'Literature'})\n\nPaper Thoughts • We live in the lines: paperthoughts.org`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedSubId(sub.id);
    confetti({ particleCount: 45, spread: 60, origin: { y: 0.75 }, colors: ['#F2A98A', '#5C1A2E', '#C96A42'] });
    setTimeout(() => setCopiedSubId(null), 2200);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccess(null);
    setProfileError(null);
    try {
      const cleanAlias = alias ? alias.replace(/^@+/, '').trim().toLowerCase() : null;
      const res = await fetch('/api/me/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, alias: cleanAlias, whatsapp, instagram, chapter, birthday, preferredGenres: selectedGenres }),
      });
      const data = await res.json();
      if (data.success) {
        setProfileSuccess(data.message);
        profile.name = fullName;
        profile.alias = cleanAlias;
        profile.whatsapp = whatsapp;
        profile.instagram = instagram;
        profile.chapter = chapter;
        profile.birthday = birthday;
        profile.preferredGenres = selectedGenres;
      } else {
        setProfileError(data.error || 'Failed to update profile.');
      }
    } catch {
      setProfileError('A connection error occurred while saving.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setProfileError(null);
    setProfileSuccess(null);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/me/avatar', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        setAvatarUrl(data.avatarUrl);
        profile.avatarUrl = data.avatarUrl;
        setProfileSuccess('Avatar uploaded successfully!');
      } else {
        setProfileError(data.error || 'Failed to upload avatar.');
      }
    } catch {
      setProfileError('Connection error during avatar upload.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePresetSelect = async (presetPath) => {
    setUploadingAvatar(true);
    setProfileError(null);
    setProfileSuccess(null);
    try {
      const res = await fetch('/api/me/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ presetUrl: presetPath }),
      });
      const data = await res.json();
      if (data.success) {
        setAvatarUrl(presetPath);
        profile.avatarUrl = presetPath;
        setProfileSuccess('Preset avatar applied successfully!');
      } else {
        setProfileError(data.error || 'Failed to set preset avatar.');
      }
    } catch {
      setProfileError('Connection error during avatar update.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setUploadingAvatar(true);
    setProfileError(null);
    setProfileSuccess(null);
    try {
      const res = await fetch('/api/me/avatar', { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setAvatarUrl(null);
        profile.avatarUrl = null;
        setProfileSuccess('Avatar removed. Evolving Panguin restored.');
      }
    } catch {
      setProfileError('Failed to remove avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveLibrarySub = async (e) => {
    e.preventDefault();
    if (!selectedSubForEdit) return;
    setSavingLibrarySub(true);
    setLibrarySuccess(null);
    setLibraryError(null);

    const wordCount = editBodyText.trim() === '' ? 0 : editBodyText.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount < 30) {
      setLibraryError(`Manuscript rejected: Manuscripts must contain at least 30 words. Your text currently has ${wordCount} words.`);
      setSavingLibrarySub(false);
      return;
    }

    try {
      const res = await fetch('/api/submissions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedSubForEdit.id,
          title: editTitle,
          penName: editPenName.trim(),
          genre: editGenre,
          logline: editLogline,
          bodyText: editBodyText,
          saveMode: editSaveMode,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setLibrarySuccess(data.message);
        if (selectedSubForEdit.batchStatus === 'archived' && editSaveMode === 'revision') {
          const newSub = {
            id: data.submission.id,
            title: data.submission.title,
            penName: data.submission.penName || editPenName.trim() || null,
            genre: data.submission.genre,
            logline: editLogline,
            bodyText: editBodyText,
            batchStatus: data.submission.batchStatus,
            isRevised: false,
            createdAt: new Date().toISOString(),
            hasReport: false,
            reviewCount: 0,
          };
          setLibrarySubmissions((prev) => [newSub, ...prev]);
          if (data.rewarded) {
            confetti({ particleCount: 100, spread: 60, origin: { y: 0.6 } });
            setSpendableLeaves((prev) => prev + (data.leavesEarned || 0));
            setLifetimeLeaves((prev) => prev + (data.leavesEarned || 0));
            setMilestoneTokens((prev) => prev + (data.tokensEarned || 0));
          }
        } else {
          setLibrarySubmissions((prev) =>
            prev.map((sub) =>
              sub.id === selectedSubForEdit.id
                ? { ...sub, title: editTitle, genre: editGenre, logline: editLogline, bodyText: editBodyText, isRevised: data.submission.isRevised || sub.isRevised }
                : sub
            )
          );
        }
        setTimeout(() => {
          setSelectedSubForEdit(null);
          setLibrarySuccess(null);
        }, 1200);
      } else {
        setLibraryError(data.error || 'Failed to save changes.');
      }
    } catch {
      setLibraryError('Connection error occurred while saving.');
    } finally {
      setSavingLibrarySub(false);
    }
  };

  const handlePurchaseLeaves = async (leavesAmount, priceAmount) => {
    if (isBuyingLeaves) return;
    const paystackKey = paystackPublicKey || process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!paystackKey) {
      alert('Paystack is not configured on the client.');
      return;
    }
    if (typeof window === 'undefined' || !window.PaystackPop) {
      alert('Paystack script is still loading. Please try again in a few seconds.');
      return;
    }
    setIsBuyingLeaves(true);
    try {
      const popup = new window.PaystackPop();
      popup.newTransaction({
        key: paystackKey,
        email: userEmail || profile?.email || 'member@paperthoughts.org',
        amount: priceAmount * 100,
        currency: 'NGN',
        ref: 'PL-' + Date.now() + '-' + Math.floor(Math.random() * 1000000),
        onSuccess: async (transaction) => {
          try {
            const verifyRes = await fetch('/api/leaves/purchase', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reference: transaction.reference, bundleAmount: leavesAmount, price: priceAmount }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              setSpendableLeaves(verifyData.spendableLeaves);
              setLifetimeLeaves((prev) => prev + leavesAmount);
              confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
              alert(`Success! You have purchased ${leavesAmount} leaves.`);
              setShowBuyLeavesModal(false);
              fetchTransactions();
            } else {
              alert(verifyData.error || 'Failed to verify transaction. Please contact support.');
            }
          } catch {
            alert('A connection error occurred during verification. Reference: ' + transaction.reference);
          } finally {
            setIsBuyingLeaves(false);
          }
        },
        onCancel: () => setIsBuyingLeaves(false),
        onError: () => {
          setIsBuyingLeaves(false);
          alert('An error occurred during payment. Please try again.');
        },
      });
    } catch {
      setIsBuyingLeaves(false);
      alert('Failed to initialize checkout. Please try again.');
    }
  };

  const handleDonate = async (e) => {
    e.preventDefault();
    const amount = parseInt(donationAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      setDonateMessage({ type: 'error', text: 'Please enter a valid positive donation amount.' });
      return;
    }
    if (spendableLeaves < amount) {
      setDonateMessage({ type: 'error', text: `Insufficient leaves: You only have ${spendableLeaves} Paper Leaves.` });
      return;
    }
    setDonateLoading(true);
    setDonateMessage(null);
    try {
      const res = await fetch('/api/chapter-pools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donationAmount: amount }),
      });
      const data = await res.json();
      if (data.success) {
        setSpendableLeaves((prev) => prev - amount);
        setChapterPool((prev) => ({ ...prev, current_leaves_balance: data.data.remainingBalance }));
        setDonationAmount('');
        fetchTransactions();
        if (data.data.vouchersGenerated > 0) {
          setDonateMessage({
            type: 'success',
            text: `Donated ${amount} Leaves! You crossed 500 leaves and generated ${data.data.vouchersGenerated} book voucher(s) for the chapter!`,
          });
          confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        } else {
          setDonateMessage({ type: 'success', text: `Donated ${amount} Leaves to your chapter pool. Thank you for paying it forward!` });
        }
      } else {
        setDonateMessage({ type: 'error', text: data.error || 'Failed to process donation.' });
      }
    } catch {
      setDonateMessage({ type: 'error', text: 'An unexpected connection error occurred.' });
    } finally {
      setDonateLoading(false);
    }
  };

  if (!rawProfile || !rawProfile.id) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center py-12 px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg w-full bg-white p-10 rounded-3xl border border-sage/20 shadow-xl text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="text-red-400" size={32} />
          </div>
          <h2 className="text-3xl font-display text-burgundy mb-4 font-bold">Account Not Linked</h2>
          <p className="text-ink/70 mb-8 leading-relaxed">
            We couldn&apos;t find an Archive profile associated with your email address.
            <br /><br />
            Did you register using a different email address? If you haven&apos;t joined the Archive yet, you need to register first.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/sign-up" className="bg-burgundy text-cream py-3 rounded-xl font-bold hover:bg-ink transition-colors">
              Join the Archive
            </Link>
            <SignOutButton>
              <button className="bg-sage/10 text-ink/60 py-3 rounded-xl font-bold hover:bg-sage/20 transition-colors cursor-pointer">
                Sign out and try another email
              </button>
            </SignOutButton>
          </div>
        </motion.div>
      </main>
    );
  }

  const eventsNeeded = 6;
  const eventsProgress = Math.min(100, (profile.events / eventsNeeded) * 100);
  const referralsNeeded = 5;
  const referralsProgress = Math.min(100, (profile.referrals / referralsNeeded) * 100);
  const isKeeper = profile.tier === 'Keeper' || profile.tier === 'Lore Keeper';
  const discountPercent = profile.tier === 'Lore Keeper' ? '10%' : '5%';

  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const tokenGoal = 10.0;
  const tokenPercent = Math.min(100, (milestoneTokens / tokenGoal) * 100);
  const strokeDashoffset = circumference - (tokenPercent / 100) * circumference;

  const poolLimit = chapterPool?.target_leaves_limit || 500;
  const poolBalance = chapterPool?.current_leaves_balance || 0;
  const poolPercent = Math.min(100, (poolBalance / poolLimit) * 100);

  const isSuperadmin = isSuperadminEmail(userEmail) || isSuperadminEmail(profile?.email);
  const isAdmin = (profile.permissions && profile.permissions.length > 0) || isSuperadmin;

  const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };
  const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 100 } } };

  return (
    <main className="min-h-screen bg-cream pt-2 md:pt-4 pb-20 px-4 md:px-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-burgundy/5 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-sage/5 rounded-full blur-[120px] -z-10" />

      <UnreadFounderNoteBanner
        unreadLetters={unreadFounderLetters}
        onOpenLetter={handleOpenFounderLetter}
      />

      <DashboardCelebrations
        mounted={mounted}
        firstName={profile.name.split(' ')[0]}
        isBday={isBday}
        bdayDismissed={bdayDismissed}
        onDismissBirthday={() => {
          sessionStorage.setItem('dismissed_birthday', 'true');
          setBdayDismissed(true);
        }}
        showMilestoneModal={showMilestoneModal}
        onCloseMilestone={() => setShowMilestoneModal(false)}
        lifetimeLeaves={lifetimeLeaves}
        bookVouchersGifted={bookVouchersGifted}
        showEvolutionModal={showEvolutionModal}
        evolvedStage={evolvedStage}
        onCloseEvolution={() => setShowEvolutionModal(false)}
      />

      <motion.div className="max-w-6xl mx-auto space-y-6 md:space-y-10" initial="hidden" animate="visible" variants={containerVariants}>
        <InstallAppButton variant="card" />

        {/* Header */}
        <motion.div variants={itemVariants} className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 md:gap-8 pb-4 md:pb-8 border-b border-sage/10">
          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-8">
            <PanguinAvatar lifetimeLeaves={lifetimeLeaves} avatarUrl={avatarUrl} variant="full" archetype={profile.archetype} foundingBadge={profile.foundingBadge} />
            <div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-display text-burgundy leading-none tracking-tight font-extrabold mb-2 md:mb-3">
                Welcome back, <br className="sm:hidden" />
                <span className="text-burgundy/90">{profile.name.split(' ')[0]}</span>
              </h1>
              <div className="flex flex-wrap items-center gap-2 md:gap-3 font-mono text-[10px] sm:text-xs">
                <span className="bg-white px-2.5 py-1 border border-sage/20 rounded shadow-sm text-burgundy font-bold">{profile.lkid}</span>
                {profile.alias && (
                  <span className="bg-[#c96a42]/10 border border-[#c96a42]/20 px-2.5 py-1 rounded shadow-xs text-burgundy font-sans font-bold">
                    @{profile.alias}
                  </span>
                )}
                {profile.foundingBadge && (
                  <span className="bg-amber-500/15 border border-amber-500/30 text-amber-900 font-sans font-bold px-2.5 py-1 rounded shadow-xs uppercase tracking-wider text-[9px] sm:text-[10px]">
                    {profile.foundingBadge === 'founding_poet' ? '🪶 Founding Poet' : profile.foundingBadge === 'founding_writer' ? '📜 Founding Writer' : '✨ Founding Scribe'}
                  </span>
                )}
                {profile.membershipStatus === 'evicted' ? (
                  <Link href="/returners-crossing" className="bg-red-500/15 border border-red-500/30 text-red-800 hover:text-red-900 font-sans font-bold px-2.5 py-1 rounded shadow-xs uppercase tracking-wider text-[9px] sm:text-[10px] flex items-center gap-1 hover:bg-red-500/25 transition-all">
                    <ShieldAlert size={11} className="text-red-600" />
                    <span>Dormant / Exiled (Walk Gates →)</span>
                  </Link>
                ) : sabbaticalUntil && new Date(sabbaticalUntil) > new Date() ? (
                  <span className="bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 font-sans font-bold px-2.5 py-1 rounded shadow-xs uppercase tracking-wider text-[9px] sm:text-[10px] flex items-center gap-1">
                    <GraduationCap size={11} className="text-emerald-700" />
                    <span>Sabbatical Active</span>
                  </span>
                ) : profile.probationStrikes > 0 ? (
                  <span className="bg-amber-500/15 border border-amber-500/30 text-amber-900 font-sans font-bold px-2.5 py-1 rounded shadow-xs text-[9px] sm:text-[10px]">
                    ⚠️ {profile.probationStrikes}/3 Strikes
                  </span>
                ) : null}
                {profile.isPatron && (
                  <Link href="/patron" className="bg-amber-400/15 border border-amber-500/35 text-amber-900 hover:bg-amber-400/25 font-sans font-bold px-2.5 py-1 rounded shadow-xs uppercase tracking-wider text-[9px] sm:text-[10px] flex items-center gap-1 transition-colors">
                    <span>🌿</span> Literary Patron
                  </Link>
                )}
                {profile.anchoredEvents > 0 && (
                  <span className="bg-[#20070e]/10 border border-[#c96a42]/30 text-[#20070e] font-sans font-bold px-2.5 py-1 rounded shadow-xs uppercase tracking-wider text-[9px] sm:text-[10px] flex items-center gap-1">
                    <span className="text-[#c96a42]">🎙️</span> {profile.anchoredEvents} {profile.anchoredEvents === 1 ? 'Ritual' : 'Rituals'} Anchored
                  </span>
                )}
                <span className="text-ink/30">•</span>
                <span className="flex items-center gap-1.5 text-ink/60 font-bold"><MapPin size={12} className="text-sage" /> {profile.chapter}</span>
                <span className="text-ink/30">•</span>
                <button
                  onClick={() => setActiveTab('settings')}
                  className="flex items-center gap-1.5 text-ink/50 hover:text-burgundy font-bold cursor-pointer transition-colors border border-sage/15 bg-white/40 px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs"
                >
                  <Settings size={12} /> Edit Profile
                </button>
                <span className="text-ink/30">•</span>
                <button
                  onClick={() => setShowCharterModal(true)}
                  className="bg-accent/15 hover:bg-accent hover:text-cream text-accent font-bold text-xs px-3.5 py-1.5 rounded-lg border border-accent/30 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all duration-200"
                >
                  <BookOpen size={13} /> Rules &amp; Guide
                </button>
              </div>
            </div>
          </div>

          <div className="w-full lg:w-auto flex flex-wrap items-center justify-start sm:justify-between lg:justify-end gap-2.5">
            {isAdmin && (
              <Link href="/admin" className="bg-[#5C1A2E]/10 hover:bg-[#5C1A2E]/15 text-[#5C1A2E] px-4 py-2.5 rounded-2xl border border-[#5C1A2E]/20 transition-all flex items-center gap-2 text-xs font-bold shadow-sm cursor-pointer">
                <ShieldCheck size={14} />
                <span>Admin Panel</span>
              </Link>
            )}
            <PushNotificationBell />
            <div className="bg-white/50 backdrop-blur-sm border border-sage/15 py-2 px-4 rounded-2xl flex items-center justify-between gap-3 shadow-sm">
              <span className="text-xs font-bold text-ink/70 truncate max-w-[140px] sm:max-w-none">{userEmail}</span>
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </motion.div>

        {selectedReportId ? (
          <FeedbackDashboard submissionId={selectedReportId} onClose={() => setSelectedReportId(null)} />
        ) : (
          <div className="space-y-8">
            {/* Tab Navigation */}
            <div className="flex border-b border-sage/15 gap-4 sm:gap-8 overflow-x-auto scrollbar-hide flex-nowrap pb-px">
              {DASHBOARD_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-3 text-xs sm:text-sm font-sans font-bold uppercase tracking-wider relative transition-colors cursor-pointer flex-shrink-0 flex items-center gap-1.5 ${
                      isActive ? 'text-burgundy' : 'text-ink/40 hover:text-ink/75'
                    }`}
                  >
                    {Icon && <Icon size={16} className={isActive ? 'text-burgundy' : 'text-ink/40'} />}
                    {tab.label}
                    {isActive && (
                      <motion.div layoutId="dashboard-tab-indicator" className="absolute bottom-0 left-0 right-0 h-[2px] bg-burgundy" />
                    )}
                  </button>
                );
              })}
            </div>

            {activeTab === 'overview' && (
              <OverviewTab
                profile={profile}
                isKeeper={isKeeper}
                discountPercent={discountPercent}
                copiedCode={copiedCode}
                onCopyDiscountCode={() => {
                  navigator.clipboard.writeText(profile.lkid);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                milestoneTokens={milestoneTokens}
                tokenGoal={tokenGoal}
                tokenPercent={tokenPercent}
                radius={radius}
                circumference={circumference}
                strokeDashoffset={strokeDashoffset}
                spendableLeaves={spendableLeaves}
                lifetimeLeaves={lifetimeLeaves}
                onOpenBuyLeaves={() => setShowBuyLeavesModal(true)}
                eventsProgress={eventsProgress}
                eventsNeeded={eventsNeeded}
                referralsProgress={referralsProgress}
                referralsNeeded={referralsNeeded}
                copied={copied}
                onCopyRefLink={() => {
                  navigator.clipboard.writeText(`https://paperthoughts.org/crossing?ref=${profile.lkid}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                zodiacResult={zodiacResult}
                onOpenSettings={() => setActiveTab('settings')}
                onOpenCharter={() => setShowCharterModal(true)}
              />
            )}

            {activeTab === 'workspaces' && (
              <WorkspacesTab profile={profile} submissions={submissions} onSelectReport={setSelectedReportId} />
            )}

            {activeTab === 'ledger' && (
              <LedgerPoolTab
                profile={profile}
                recommendations={recommendations}
                transactions={transactions}
                transactionsLoading={transactionsLoading}
                orders={orders}
                chapterFundStatus={chapterFundStatus}
                poolLoading={poolLoading}
                chapterPool={chapterPool}
                poolBalance={poolBalance}
                poolLimit={poolLimit}
                poolPercent={poolPercent}
                spendableLeaves={spendableLeaves}
                donationAmount={donationAmount}
                onChangeDonationAmount={setDonationAmount}
                donateLoading={donateLoading}
                donateMessage={donateMessage}
                onDonate={handleDonate}
              />
            )}

            {activeTab === 'honors' && (
              <HonorsTab
                activeLeaderboard={activeLeaderboard}
                founderLetters={founderLetters}
                onOpenFounderLetter={handleOpenFounderLetter}
              />
            )}

            {activeTab === 'library' && (
              <LibraryTab
                librarySubmissions={librarySubmissions}
                copiedSubId={copiedSubId}
                onSelectReport={setSelectedReportId}
                onSelectRead={setSelectedSubForRead}
                onSelectEdit={(sub) => {
                  setSelectedSubForEdit(sub);
                  setEditTitle(sub.title);
                  setEditPenName(sub.penName || '');
                  setEditGenre(sub.genre);
                  setEditLogline(sub.logline);
                  setEditBodyText(sub.bodyText || '');
                  setEditSaveMode(sub.batchStatus === 'archived' ? 'revision' : 'update');
                  setLibraryError(null);
                  setLibrarySuccess(null);
                }}
                onCopyShareLink={async (sub) => {
                  await navigator.clipboard.writeText(`${window.location.origin}/read/${sub.id}`);
                  setCopiedSubId(`share-${sub.id}`);
                  setTimeout(() => setCopiedSubId(null), 2000);
                }}
                onCopyQuote={handleCopySubmissionQuote}
                onDownload={(sub) => downloadManuscript(sub, profile?.name)}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsTab
                genres={GENRES}
                chaptersList={chaptersList}
                fullName={fullName}
                onChangeFullName={setFullName}
                alias={alias}
                onChangeAlias={setAlias}
                chapter={chapter}
                onChangeChapter={setChapter}
                whatsapp={whatsapp}
                onChangeWhatsapp={setWhatsapp}
                instagram={instagram}
                onChangeInstagram={setInstagram}
                birthday={birthday}
                onChangeBirthday={setBirthday}
                selectedGenres={selectedGenres}
                onToggleGenre={(genre) =>
                  setSelectedGenres((prev) => (prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]))
                }
                savingProfile={savingProfile}
                profileSuccess={profileSuccess}
                profileError={profileError}
                onSaveProfile={handleSaveProfile}
                sabbaticalUntil={sabbaticalUntil}
                onOpenSabbaticalModal={() => setShowSabbaticalModal(true)}
                lifetimeLeaves={lifetimeLeaves}
                avatarUrl={avatarUrl}
                archetype={profile.archetype}
                uploadingAvatar={uploadingAvatar}
                onAvatarUpload={handleAvatarUpload}
                onPresetSelect={handlePresetSelect}
                onRemoveAvatar={handleRemoveAvatar}
              />
            )}
          </div>
        )}
      </motion.div>

      <DashboardModals
        mounted={mounted}
        profile={profile}
        genres={GENRES}
        showOnboarding={showOnboarding}
        onCompleteOnboarding={() => setShowOnboarding(false)}
        showCharterModal={showCharterModal}
        onCloseCharterModal={() => setShowCharterModal(false)}
        showBuyLeavesModal={showBuyLeavesModal}
        onCloseBuyLeavesModal={() => setShowBuyLeavesModal(false)}
        isBuyingLeaves={isBuyingLeaves}
        onPurchaseLeaves={handlePurchaseLeaves}
        selectedSubForRead={selectedSubForRead}
        onCloseReadModal={() => setSelectedSubForRead(null)}
        onDownload={(sub) => downloadManuscript(sub, profile?.name)}
        selectedSubForEdit={selectedSubForEdit}
        onCloseEditModal={() => setSelectedSubForEdit(null)}
        editTitle={editTitle}
        onChangeEditTitle={setEditTitle}
        editPenName={editPenName}
        onChangeEditPenName={setEditPenName}
        editGenre={editGenre}
        onChangeEditGenre={setEditGenre}
        editLogline={editLogline}
        onChangeEditLogline={setEditLogline}
        editBodyText={editBodyText}
        onChangeEditBodyText={setEditBodyText}
        editSaveMode={editSaveMode}
        onChangeEditSaveMode={setEditSaveMode}
        savingLibrarySub={savingLibrarySub}
        librarySuccess={librarySuccess}
        libraryError={libraryError}
        onSaveLibrarySub={handleSaveLibrarySub}
        showSabbaticalModal={showSabbaticalModal}
        onCloseSabbaticalModal={() => setShowSabbaticalModal(false)}
        sabbaticalDays={sabbaticalDays}
        onChangeSabbaticalDays={setSabbaticalDays}
        sabbaticalReason={sabbaticalReason}
        onChangeSabbaticalReason={setSabbaticalReason}
        submittingSabbatical={submittingSabbatical}
        sabbaticalSuccess={sabbaticalSuccess}
        sabbaticalError={sabbaticalError}
        onRequestSabbatical={handleRequestSabbatical}
      />
      <FounderNoteModal
        letter={activeFounderLetter}
        onClose={() => setActiveFounderLetter(null)}
      />
    </main>
  );
}
