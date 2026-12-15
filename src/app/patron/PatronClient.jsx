"use client";

import { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { LEAVE_BUNDLES } from '@/components/patron/patronConstants';
import PatronHeroSection from '@/components/patron/PatronHeroSection';
import {
  PatronPillarControls,
  PatronAmountFields,
} from '@/components/patron/PatronAmountSelectors';
import PatronCheckoutFooter, {
  PatronSalonCrossLink,
} from '@/components/patron/PatronCheckoutFooter';
import PatronWallSidebar from '@/components/patron/PatronWallSidebar';

export default function PatronClient({
  paystackPublicKey = '',
  initialUser = null,
  initialPillar = 'fund',
}) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const [pillar, setPillar] = useState(initialPillar === 'chapter' ? 'chapter' : 'fund');
  const [mode, setMode] = useState(
    initialPillar === 'chapter' ? 'chapter_paystack' : 'cash_paystack'
  );

  // Chapter Culture Fund state
  const [selectedChapterId, setSelectedChapterId] = useState(
    initialUser?.chapterId ? String(initialUser.chapterId) : ''
  );
  const [selectedChapterNaira, setSelectedChapterNaira] = useState(500);
  const [customChapterNaira, setCustomChapterNaira] = useState('');
  const [selectedChapterLeaves, setSelectedChapterLeaves] = useState(50);
  const [customChapterLeaves, setCustomChapterLeaves] = useState('');

  // Central Literary Fund state
  const [selectedNaira, setSelectedNaira] = useState(5000);
  const [customNaira, setCustomNaira] = useState('');
  const [selectedBundle, setSelectedBundle] = useState(100);
  const [selectedLeaves, setSelectedLeaves] = useState(10);
  const [customLeaves, setCustomLeaves] = useState('');

  const [donorName, setDonorName] = useState(initialUser?.name || '');
  const [donorEmail, setDonorEmail] = useState(initialUser?.email || '');
  const [note, setNote] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [wallFilter, setWallFilter] = useState('all');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [lastPatronCard, setLastPatronCard] = useState(null);

  const applySummaryPayload = (data) => {
    setSummary({
      stats: data.stats,
      wallOfPatrons: data.wallOfPatrons,
      user: data.user,
      chapterFund: data.chapterFund,
    });
    if (data.user) {
      if (!donorName) setDonorName(data.user.name || '');
      if (!donorEmail) setDonorEmail(data.user.email || '');
    }
    if (!selectedChapterId && data.chapterFund?.chapters?.length) {
      const preferred =
        data.user?.chapterId ||
        data.chapterFund.userChapterStatus?.chapterId ||
        data.chapterFund.chapters[0].id;
      if (preferred) setSelectedChapterId(String(preferred));
    }
  };

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const res = await fetch('/api/patron', { cache: 'no-store' });
        const data = await res.json();
        if (data.success) applySummaryPayload(data);
      } catch (err) {
        console.error('Failed to load patronage data:', err);
      } finally {
        setLoading(false);
      }
    };
    loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && !document.getElementById('paystack-inline-js')) {
      const script = document.createElement('script');
      script.src = 'https://js.paystack.co/v2/inline.js';
      script.async = true;
      script.id = 'paystack-inline-js';
      document.body.appendChild(script);
    }
  }, []);

  const currentUser = summary?.user || initialUser;
  const spendableLeaves = currentUser?.spendableLeaves ?? 0;
  const chapterFund = summary?.chapterFund || null;
  const chapters = chapterFund?.chapters || [];
  const activeChapter =
    chapters.find((c) => String(c.id) === String(selectedChapterId)) || chapters[0] || null;
  const nairaPerLeaf = chapterFund?.nairaPerLeaf || 10;

  const handlePillarSwitch = (nextPillar) => {
    setPillar(nextPillar);
    setFeedback(null);
    setMode(nextPillar === 'chapter' ? 'chapter_paystack' : 'cash_paystack');
  };

  const firePatronConfetti = () => {
    confetti({
      particleCount: 65,
      spread: 70,
      origin: { y: 0.7 },
      colors: ['#c96a42', '#20070e', '#F2A98A', '#e6c594'],
    });
  };

  const resolveActiveNaira = () => {
    const custom = parseInt(customNaira, 10);
    return !Number.isNaN(custom) && custom > 0 ? custom : selectedNaira;
  };

  const resolveActiveLeaves = () => {
    const custom = parseInt(customLeaves, 10);
    return !Number.isNaN(custom) && custom > 0 ? custom : selectedLeaves;
  };

  const resolveChapterNaira = () => {
    const custom = parseInt(customChapterNaira, 10);
    return !Number.isNaN(custom) && custom > 0 ? custom : selectedChapterNaira;
  };

  const resolveChapterLeaves = () => {
    const custom = parseInt(customChapterLeaves, 10);
    return !Number.isNaN(custom) && custom > 0 ? custom : selectedChapterLeaves;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const isLeavesOnlyMode = mode === 'leaves_donation' || mode === 'chapter_leaves';

    if (isLeavesOnlyMode) {
      if (!currentUser) {
        setFeedback({ type: 'error', text: 'Please sign in to contribute from your Leaves balance.' });
        return;
      }
      const amount = mode === 'chapter_leaves' ? resolveChapterLeaves() : resolveActiveLeaves();
      const minRequired = mode === 'chapter_leaves' ? 50 : 1;

      if (!amount || amount < minRequired) {
        setFeedback({
          type: 'error',
          text:
            mode === 'chapter_leaves'
              ? 'Minimum monthly Chapter contribution in Leaves is 50 🍂 (₦500 equivalent).'
              : 'Enter at least 1 Leave to gift.',
        });
        return;
      }
      if (amount > spendableLeaves) {
        setFeedback({
          type: 'error',
          text: `You currently have ${spendableLeaves} spendable Leaves.`,
        });
        return;
      }
      if (mode === 'chapter_leaves' && !activeChapter?.id) {
        setFeedback({ type: 'error', text: 'Please select a Chapter to support.' });
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/api/patron', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            leavesAmount: amount,
            chapterId: mode === 'chapter_leaves' ? activeChapter.id : undefined,
            donorName: donorName.trim() || currentUser.name,
            donorEmail: donorEmail.trim() || currentUser.email,
            note,
            isAnonymous,
          }),
        });
        const data = await res.json();
        if (data.success) {
          applySummaryPayload(data);
          setNote('');
          setCustomLeaves('');
          setCustomChapterLeaves('');
          firePatronConfetti();
          setLastPatronCard(data.wallOfPatrons?.[0] || null);
          setFeedback({ type: 'success', text: data.message });
        } else {
          setFeedback({ type: 'error', text: data.error || 'Could not process Leaves contribution.' });
        }
      } catch {
        setFeedback({ type: 'error', text: 'Network error while recording your contribution.' });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'chapter_paystack' && !activeChapter?.id) {
      setFeedback({ type: 'error', text: 'Please select a Chapter to support.' });
      return;
    }

    const paystackKey = paystackPublicKey || process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (!paystackKey) {
      setFeedback({ type: 'error', text: 'Paystack checkout is not configured yet.' });
      return;
    }
    if (typeof window === 'undefined' || !window.PaystackPop) {
      setFeedback({
        type: 'error',
        text: 'Payment script is still loading. Please try again in a moment.',
      });
      return;
    }

    const emailToUse = (donorEmail || currentUser?.email || '').trim();
    if (!emailToUse || !emailToUse.includes('@')) {
      setFeedback({
        type: 'error',
        text: 'Please enter a valid email address for your Paystack receipt.',
      });
      return;
    }

    const bundleObj = LEAVE_BUNDLES.find((b) => b.leaves === selectedBundle) || LEAVE_BUNDLES[1];
    const nairaTotal =
      mode === 'leaves_purchase_donation'
        ? bundleObj.naira
        : mode === 'chapter_paystack'
        ? resolveChapterNaira()
        : resolveActiveNaira();

    if (!nairaTotal || nairaTotal < 500) {
      setFeedback({ type: 'error', text: 'Minimum Paystack contribution is ₦500.' });
      return;
    }

    setSubmitting(true);
    try {
      const popup = new window.PaystackPop();
      popup.newTransaction({
        key: paystackKey,
        email: emailToUse,
        amount: nairaTotal * 100,
        currency: 'NGN',
        ref: `PT-${mode === 'chapter_paystack' ? 'CH' : 'PATRON'}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        onSuccess: async (transaction) => {
          try {
            const res = await fetch('/api/patron', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                mode,
                reference: transaction.reference,
                bundleAmount: mode === 'leaves_purchase_donation' ? bundleObj.leaves : undefined,
                chapterId: mode === 'chapter_paystack' ? activeChapter?.id : undefined,
                donorName: donorName.trim() || 'Kindred Patron',
                donorEmail: emailToUse,
                note,
                isAnonymous,
              }),
            });
            const data = await res.json();
            if (data.success) {
              applySummaryPayload(data);
              setNote('');
              setCustomNaira('');
              setCustomChapterNaira('');
              firePatronConfetti();
              setLastPatronCard(data.wallOfPatrons?.[0] || null);
              setFeedback({ type: 'success', text: data.message });
            } else {
              setFeedback({
                type: 'error',
                text: data.error || 'Could not verify Paystack contribution.',
              });
            }
          } catch {
            setFeedback({
              type: 'error',
              text: `Connection issue verifying payment. Keep reference: ${transaction.reference}`,
            });
          } finally {
            setSubmitting(false);
          }
        },
        onCancel: () => setSubmitting(false),
        onError: () => {
          setSubmitting(false);
          setFeedback({
            type: 'error',
            text: 'An error occurred in Paystack checkout. Please try again.',
          });
        },
      });
    } catch {
      setSubmitting(false);
      setFeedback({
        type: 'error',
        text: 'Unable to open Paystack checkout. Please refresh and retry.',
      });
    }
  };

  const stats = summary?.stats || {
    totalNaira: 0,
    totalLeaves: 0,
    totalContributions: 0,
    patronCount: 0,
  };
  const wall = summary?.wallOfPatrons || [];
  const filteredWall = wall.filter((entry) => {
    const isChap =
      entry.contributionType === 'chapter_paystack' ||
      entry.contributionType === 'chapter_leaves';
    if (wallFilter === 'chapter') return isChap;
    if (wallFilter === 'fund') return !isChap;
    return true;
  });

  const activeChapterProgress = activeChapter
    ? Math.min(
        100,
        Math.round((activeChapter.totalValueNaira / (activeChapter.monthlyGoalNaira || 15000)) * 100)
      )
    : 0;

  return (
    <div className="min-h-screen bg-[#FBF7EE] text-[#120308] pb-24 selection:bg-[#F2A98A]/30">
      <PatronHeroSection
        currentUser={currentUser}
        chapterFund={chapterFund}
        stats={stats}
        loading={loading}
      />

      <section className="max-w-6xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-black/8 shadow-sm p-5 sm:p-8 space-y-6">
          <PatronPillarControls
            pillar={pillar}
            onPillarSwitch={handlePillarSwitch}
            mode={mode}
            setMode={setMode}
            setFeedback={setFeedback}
            chapterFund={chapterFund}
            chapters={chapters}
            activeChapter={activeChapter}
            setSelectedChapterId={setSelectedChapterId}
            activeChapterProgress={activeChapterProgress}
            currentUser={currentUser}
            spendableLeaves={spendableLeaves}
          />

          <form onSubmit={handleSubmit} className="space-y-5">
            <PatronAmountFields
              mode={mode}
              currentUser={currentUser}
              spendableLeaves={spendableLeaves}
              nairaPerLeaf={nairaPerLeaf}
              selectedChapterNaira={selectedChapterNaira}
              setSelectedChapterNaira={setSelectedChapterNaira}
              customChapterNaira={customChapterNaira}
              setCustomChapterNaira={setCustomChapterNaira}
              selectedChapterLeaves={selectedChapterLeaves}
              setSelectedChapterLeaves={setSelectedChapterLeaves}
              customChapterLeaves={customChapterLeaves}
              setCustomChapterLeaves={setCustomChapterLeaves}
              resolvedChapterLeaves={resolveChapterLeaves()}
              selectedNaira={selectedNaira}
              setSelectedNaira={setSelectedNaira}
              customNaira={customNaira}
              setCustomNaira={setCustomNaira}
              selectedBundle={selectedBundle}
              setSelectedBundle={setSelectedBundle}
              selectedLeaves={selectedLeaves}
              setSelectedLeaves={setSelectedLeaves}
              customLeaves={customLeaves}
              setCustomLeaves={setCustomLeaves}
            />

            <PatronCheckoutFooter
              pillar={pillar}
              mode={mode}
              donorName={donorName}
              setDonorName={setDonorName}
              donorEmail={donorEmail}
              setDonorEmail={setDonorEmail}
              note={note}
              setNote={setNote}
              isAnonymous={isAnonymous}
              setIsAnonymous={setIsAnonymous}
              feedback={feedback}
              lastPatronCard={lastPatronCard}
              loading={loading}
              submitting={submitting}
              currentUser={currentUser}
              spendableLeaves={spendableLeaves}
              activeChapter={activeChapter}
              nairaPerLeaf={nairaPerLeaf}
              chapterNaira={resolveChapterNaira()}
              chapterLeaves={resolveChapterLeaves()}
              activeNaira={resolveActiveNaira()}
              activeLeaves={resolveActiveLeaves()}
              selectedBundle={selectedBundle}
            />
          </form>

          <PatronSalonCrossLink />
        </div>

        <PatronWallSidebar
          loading={loading}
          wallFilter={wallFilter}
          setWallFilter={setWallFilter}
          filteredWall={filteredWall}
          currentUser={currentUser}
        />
      </section>
    </div>
  );
}
