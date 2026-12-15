"use client";

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BookstoreShowcaseSection from '@/components/landing/BookstoreShowcaseSection';
import SanctuaryAndVillageSection from '@/components/landing/SanctuaryAndVillageSection';
import AssemblyAndDispatchSection from '@/components/landing/AssemblyAndDispatchSection';

const FALLBACK_FEATURED_BOOKS = [
  {
    id: '1',
    title: 'The Death of Vivek Oji',
    author: 'Akwaeke Emezi',
    genre: 'Fiction',
    price: '6500',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=400&h=600&fit=crop',
  },
  {
    id: '2',
    title: 'Stay With Me',
    author: 'Ayobami Adebayo',
    genre: 'Fiction',
    price: '5500',
    imageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=400&h=600&fit=crop',
  },
  {
    id: '3',
    title: 'Akata Witch',
    author: 'Nnedi Okorafor',
    genre: 'Fantasy',
    price: '6000',
    imageUrl: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=400&h=600&fit=crop',
  },
  {
    id: '4',
    title: 'Chronicles from the Happiest People',
    author: 'Wole Soyinka',
    genre: 'Satire',
    price: '8500',
    imageUrl: 'https://images.unsplash.com/photo-1495640388908-05fa85288e61?q=80&w=400&h=600&fit=crop',
  },
];

const FALLBACK_BOTM = {
  id: 17,
  title: 'Red Rising',
  author: 'Pierce Brown',
  imageUrl: '/images/red_rising.jpg',
  teaser: `“I would have lived in peace, but my enemies brought me war.”\n\nDarrow is a Red, a member of the lowest caste in the color-coded society of the future. Fueled by grief and a burning desire for justice, Darrow sacrifices everything to infiltrate the legendary Institute, a brutal proving ground where the dominant caste’s best and brightest vie for power.`,
};

const GLIDE_UP = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
};

const STAGGER = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
};

export default function Landing({
  images,
  books = [],
  weeklyPrompt,
  storyPrompt,
  poemPrompt,
  botmBook,
  generalBotm,
  nextGathering = null,
}) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState(null);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    setNewsletterLoading(true);
    setNewsletterStatus(null);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (data.success) {
        setNewsletterStatus({ type: 'success', message: data.message });
        setNewsletterEmail('');
      } else {
        setNewsletterStatus({ type: 'error', message: data.error || 'Subscription failed.' });
      }
    } catch (err) {
      console.error(err);
      setNewsletterStatus({ type: 'error', message: 'Failed to connect. Please try again.' });
    } finally {
      setNewsletterLoading(false);
    }
  };

  const slideImages = [...(images?.community || []), ...(images?.art || [])].filter(Boolean);
  const heroImage =
    slideImages[0] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=1200';
  const bookstoreList = books && books.length > 0 ? books.slice(0, 4) : FALLBACK_FEATURED_BOOKS;
  const activeBotm = botmBook || generalBotm || FALLBACK_BOTM;

  return (
    <div className="w-full bg-[#FBF7EE] text-[#120308] selection:bg-[#c96a42]/30 overflow-x-hidden font-sans">
      {/* 1. Editorial Hero */}
      <section className="relative w-full min-h-[92vh] flex items-center justify-center bg-[#120308] overflow-hidden text-[#FBF7EE] -mt-20 md:-mt-32">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <motion.div
            initial={{ scale: 1.05, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.75 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            className="w-full h-full"
          >
            <img
              src={heroImage}
              className="w-full h-full object-cover filter contrast-[1.08] brightness-[0.88]"
              alt="Paper Thoughts Community Gathering"
            />
          </motion.div>

          <div className="absolute inset-0 bg-gradient-to-t from-[#120308] via-[#120308]/50 to-[#120308]/25" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(201,106,66,0.18)_0%,transparent_68%)]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-6 md:px-8 text-center space-y-7 pt-28 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6 }}
          >
            <span className="inline-block text-[#F2A98A] uppercase tracking-[0.3em] font-mono text-[11px] bg-black/40 border border-[#c96a42]/30 px-4 py-1.5 rounded-full backdrop-blur-md">
              EST. 2024 · VOL. I · KADUNA / ZARIA / ABUJA
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="text-4xl sm:text-6xl md:text-7xl font-display leading-[1.06] tracking-tight font-extrabold text-[#FBF7EE]"
          >
            We came for <span className="italic text-[#c96a42]">the books.</span>
            <br />
            We stayed for <span className="text-[#F2A98A] italic">the chaos.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="text-base sm:text-lg text-[#FBF7EE]/90 max-w-2xl mx-auto font-serif leading-relaxed"
          >
            An opinionated reading community spanning Northern Nigeria. We read heavily, debate fiercely, and never use
            PDFs.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.7 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3"
          >
            <Link
              href="/bookstore"
              className="w-full sm:w-auto bg-[#c96a42] hover:bg-[#e07a5f] text-[#120308] px-9 py-4 uppercase tracking-widest text-xs font-bold transition-all shadow-xl rounded-xl flex items-center justify-center gap-3 hover:-translate-y-0.5 active:scale-95 cursor-pointer font-sans"
            >
              <span>Browse Physical Hardcopies</span>
              <ArrowRight size={16} />
            </Link>

            <Link
              href="/village"
              className="text-xs uppercase tracking-widest font-bold text-[#FBF7EE]/90 hover:text-[#F2A98A] transition-colors py-3 px-4 inline-flex items-center gap-2 group font-sans"
            >
              <span>or sail into The Page Pirate</span>
              <span className="transform group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </motion.div>
        </div>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 opacity-50 text-[#FBF7EE] pointer-events-none">
          <span className="text-[9px] uppercase tracking-[0.25em] font-mono">Scroll</span>
          <div className="w-[1px] h-4 bg-gradient-to-b from-[#FBF7EE] to-transparent" />
        </div>
      </section>

      <div className="flex items-center justify-center gap-4 py-8 text-[#c96a42]/35 bg-[#FBF7EE]">
        <div className="w-16 h-px bg-[#20070e]/10" />
        <span className="text-sm font-serif">❦</span>
        <div className="w-16 h-px bg-[#20070e]/10" />
      </div>

      <BookstoreShowcaseSection bookstoreList={bookstoreList} stagger={STAGGER} glideUp={GLIDE_UP} />

      <div className="flex items-center justify-center gap-4 py-8 text-[#c96a42]/35 bg-[#F5EDE0]">
        <div className="w-16 h-px bg-[#20070e]/10" />
        <span className="text-sm font-serif">❦</span>
        <div className="w-16 h-px bg-[#20070e]/10" />
      </div>

      <SanctuaryAndVillageSection
        activeBotm={activeBotm}
        promptText={weeklyPrompt || storyPrompt || poemPrompt}
        stagger={STAGGER}
        glideUp={GLIDE_UP}
      />

      <div className="flex items-center justify-center gap-4 py-8 text-[#c96a42]/35 bg-[#FBF7EE]">
        <div className="w-16 h-px bg-[#20070e]/10" />
        <span className="text-sm font-serif">❦</span>
        <div className="w-16 h-px bg-[#20070e]/10" />
      </div>

      <AssemblyAndDispatchSection
        nextGathering={nextGathering}
        glideUp={GLIDE_UP}
        newsletterEmail={newsletterEmail}
        setNewsletterEmail={setNewsletterEmail}
        newsletterLoading={newsletterLoading}
        newsletterStatus={newsletterStatus}
        onNewsletterSubmit={handleNewsletterSubmit}
      />
    </div>
  );
}
