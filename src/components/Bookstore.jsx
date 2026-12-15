"use client";

import { useState, useMemo, useEffect } from 'react';
import { ShoppingBag, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import BookstoreFilters, { BookstoreLoadingOverlay } from '@/components/bookstore/BookstoreFilters';
import BookstoreBagDrawer from '@/components/bookstore/BookstoreBagDrawer';
import {
  BookDetailModal,
  OrderSuccessModal,
  RatingDots,
} from '@/components/bookstore/BookDetailModal';

const QUOTES_LIST = [
  '“A room without books is like a body without a soul.” — Marcus Tullius Cicero',
  '“I have always imagined that Paradise will be a kind of a library.” — Jorge Luis Borges',
  '“Books are a uniquely portable magic.” — Stephen King',
  '“There is no friend as loyal as a book.” — Ernest Hemingway',
  '“Reading is a conversation. All books talk. But a good book listens as well.” — Mark Haddon',
  '“To read is to voyage through time and space.”',
  '“We live in the lines.” — Paper Thoughts',
];

export default function Bookstore({ initialBooks = [], paystackPublicKey }) {
  const [activeGenre, setActiveGenre] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedBook, setSelectedBook] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [showSoldOut, setShowSoldOut] = useState(false);
  const [bag, setBag] = useState([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [quote, setQuote] = useState('');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [paymentSuccessOrder, setPaymentSuccessOrder] = useState(null);
  const [paymentSuccessItems, setPaymentSuccessItems] = useState([]);
  const [leavesToUse, setLeavesToUse] = useState(0);

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/me');
      const data = await res.json();
      if (data.success) setProfile(data.profile);
    } catch (e) {
      console.error('Auth check failed', e);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchProfile();
    const savedBag = localStorage.getItem('archive_bag');
    if (savedBag) {
      try {
        setBag(JSON.parse(savedBag));
      } catch (e) {
        console.error('Failed to parse bag', e);
      }
    }

    if (typeof window !== 'undefined' && !document.getElementById('paystack-inline-js')) {
      const script = document.createElement('script');
      script.src = 'https://js.paystack.co/v2/inline.js';
      script.async = true;
      script.id = 'paystack-inline-js';
      document.body.appendChild(script);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('archive_bag', JSON.stringify(bag));
  }, [bag]);

  useEffect(() => {
    if (!imagesLoaded || selectedBook || isBagOpen || paymentSuccessOrder) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [imagesLoaded, selectedBook, isBagOpen, paymentSuccessOrder]);

  useEffect(() => {
    setQuote(QUOTES_LIST[Math.floor(Math.random() * QUOTES_LIST.length)]);

    if (!initialBooks || initialBooks.length === 0) {
      setImagesLoaded(true);
      return;
    }

    const urls = initialBooks.map((b) => b.imageUrl).filter(Boolean);
    if (urls.length === 0) {
      setImagesLoaded(true);
      return;
    }

    let loadedCount = 0;
    const totalCount = urls.length;
    const timer = setTimeout(() => setImagesLoaded(true), 4000);

    urls.forEach((url) => {
      const img = new Image();
      img.src = url;
      const onImageLoadOrError = () => {
        loadedCount++;
        if (loadedCount >= totalCount) {
          clearTimeout(timer);
          setImagesLoaded(true);
        }
      };
      img.onload = onImageLoadOrError;
      img.onerror = onImageLoadOrError;
    });

    return () => clearTimeout(timer);
  }, [initialBooks]);

  const genres = useMemo(() => {
    const counts = { All: initialBooks.length };
    initialBooks.forEach((b) => {
      const g = b.genre || 'Uncategorized';
      counts[g] = (counts[g] || 0) + 1;
    });
    return Object.keys(counts)
      .sort((a, b) => (a === 'All' ? -1 : a.localeCompare(b)))
      .map((name) => ({ name, count: counts[name] }));
  }, [initialBooks]);

  const filteredBooks = useMemo(() => {
    const q = search.toLowerCase();
    return initialBooks.filter((b) => {
      const matchesGenre = activeGenre === 'All' || b.genre === activeGenre;
      const matchesSearch =
        b.title?.toLowerCase().includes(q) || b.author?.toLowerCase().includes(q);
      const isSoldOut = b.status?.toUpperCase() === 'SOLD OUT';
      const matchesSoldOut = showSoldOut ? true : !isSoldOut;
      return matchesGenre && matchesSearch && matchesSoldOut;
    });
  }, [activeGenre, search, initialBooks, showSoldOut]);

  const toggleBag = () => setIsBagOpen((prev) => !prev);

  const addToBag = (book) => {
    if (book.status?.toUpperCase() === 'SOLD OUT') return;
    setBag((prev) => {
      if (prev.find((item) => item.id === book.id)) return prev;
      return [...prev, book];
    });
    setSelectedBook(null);
    setIsBagOpen(true);
  };

  const removeFromBag = (id) => setBag((prev) => prev.filter((item) => item.id !== id));
  const clearBag = () => setBag([]);

  const subtotal = bag.reduce((acc, item) => acc + parseInt(item.price, 10), 0);
  const isMember = !!profile;
  const discountPercent =
    profile?.tier === 'Lore Keeper' ? 0.1 : profile?.tier === 'Keeper' ? 0.05 : 0;
  const discount = Math.round(subtotal * discountPercent);
  const total = subtotal - discount;

  const maxLeavesPossible = useMemo(() => {
    if (!profile) return 0;
    const maxLeavesForCost = Math.floor(total / 10);
    return Math.min(profile.spendableLeaves || 0, maxLeavesForCost);
  }, [profile, total]);

  useEffect(() => {
    setLeavesToUse((prev) => Math.min(prev, maxLeavesPossible));
  }, [maxLeavesPossible]);

  const leavesDiscountValue = leavesToUse * 10;
  const finalTotal = Math.max(0, total - leavesDiscountValue);

  const verifyOrderOnServer = async (reference) => {
    const verifyRes = await fetch('/api/orders/payment-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference,
        lkid: profile?.lkid || 'Guest',
        name: profile?.name || 'Guest Reader',
        email: profile?.email || 'guest@paperthoughts.org',
        items: bag.map((i) => ({ id: i.id, title: i.title, price: i.price })),
        subtotal,
        discount,
        total: finalTotal,
        leavesUsed: leavesToUse,
      }),
    });

    const verifyData = await verifyRes.json();

    if (verifyData.success) {
      setPaymentSuccessItems([...bag]);
      setPaymentSuccessOrder(verifyData.orderId);
      clearBag();
      setLeavesToUse(0);
      setIsBagOpen(false);
      fetchProfile();
    } else {
      alert(verifyData.error || 'Failed to verify transaction. Please contact support.');
    }
  };

  const handleBagCheckout = async () => {
    if (bag.length === 0 || isCheckingOut) return;

    const paystackKey = paystackPublicKey || process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
    if (finalTotal > 0 && !paystackKey) {
      alert('Paystack is not configured. Please contact the site administrator.');
      return;
    }

    setIsCheckingOut(true);

    if (finalTotal === 0) {
      try {
        await verifyOrderOnServer(null);
      } catch (e) {
        console.error('Failed to verify payment', e);
        alert('A connection error occurred during verification. Please contact support.');
      } finally {
        setIsCheckingOut(false);
      }
      return;
    }

    if (typeof window === 'undefined' || !window.PaystackPop) {
      alert('Payment checkout is still loading. Please wait a moment and try again.');
      setIsCheckingOut(false);
      return;
    }

    try {
      const popup = new window.PaystackPop();
      popup.newTransaction({
        key: paystackKey,
        email: profile?.email || 'guest@paperthoughts.org',
        amount: finalTotal * 100,
        currency: 'NGN',
        ref: 'PT-' + Math.floor(Math.random() * 1000000000 + 1),
        onSuccess: async (transaction) => {
          try {
            await verifyOrderOnServer(transaction.reference);
          } catch (e) {
            console.error('Failed to verify payment', e);
            alert(
              'A connection error occurred during verification. Please contact support with reference: ' +
                transaction.reference
            );
          } finally {
            setIsCheckingOut(false);
          }
        },
        onCancel: () => setIsCheckingOut(false),
        onError: (error) => {
          console.error('Paystack transaction error:', error);
          setIsCheckingOut(false);
          alert('An error occurred during payment. Please try again.');
        },
      });
    } catch (err) {
      console.error('Paystack initialization error:', err);
      setIsCheckingOut(false);
      alert('Failed to initialize checkout. Please refresh the page and try again.');
    }
  };

  return (
    <section
      id="bookstore"
      className="bg-[#FFF5EC] py-20 px-6 border-b border-sage/30 relative overflow-hidden min-h-[600px]"
    >
      <BookstoreLoadingOverlay visible={!imagesLoaded} quote={quote} />

      <div className="max-w-7xl mx-auto">
        <div className="mb-12 text-center">
          <h2 className="text-5xl font-display text-burgundy mb-4">Bookstore</h2>
          <p className="text-ink/70 max-w-xl mx-auto mb-6">
            Browse our full catalogue. Everything you see here is physically available, carefully
            curated, and not a PDF.
          </p>
          <button
            onClick={toggleBag}
            className="inline-flex items-center gap-2 bg-white border border-sage/30 px-6 py-2.5 rounded-full text-sm font-bold text-burgundy hover:bg-sage/10 transition-all shadow-sm"
          >
            <ShoppingBag size={18} /> Review Your Bag ({bag.length})
          </button>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start relative">
          <BookstoreFilters
            search={search}
            setSearch={setSearch}
            genres={genres}
            activeGenre={activeGenre}
            setActiveGenre={setActiveGenre}
            showSoldOut={showSoldOut}
            setShowSoldOut={setShowSoldOut}
            showMobileFilters={showMobileFilters}
            setShowMobileFilters={setShowMobileFilters}
          />

          {/* Right Content: Books Grid */}
          <div className="flex-1 w-full grid grid-cols-4 gap-1.5 sm:gap-4 md:gap-8">
            {filteredBooks.map((book) => {
              const isSoldOut = book.status?.toUpperCase() === 'SOLD OUT';
              const isHighInterest =
                !isSoldOut &&
                book.lastInterest &&
                (new Date() - new Date(book.lastInterest)) / (1000 * 60 * 60) < 24;

              return (
                <div
                  key={book.id}
                  onClick={() => setSelectedBook(book)}
                  className="group cursor-pointer flex flex-col"
                >
                  <div className="aspect-[2/3] w-full rounded-xl overflow-hidden shadow-sm border border-sage/20 mb-3 bg-cream relative">
                    <img
                      src={book.imageUrl || 'https://placehold.co/400x600?text=No+Cover'}
                      alt={book.title}
                      className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                        isSoldOut ? 'grayscale opacity-50' : ''
                      }`}
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-[150%] transition-transform duration-1000 ease-in-out pointer-events-none z-10" />

                    {isSoldOut && (
                      <div className="absolute top-1 right-1 bg-burgundy text-cream text-[6px] sm:text-[8px] md:text-[10px] font-bold px-1 sm:px-1.5 py-0.5 rounded uppercase tracking-wider z-20 shadow-lg">
                        Sold Out
                      </div>
                    )}

                    {isHighInterest && (
                      <div className="absolute top-1 left-1 bg-accent text-burgundy text-[6px] sm:text-[8px] md:text-[9px] font-bold px-1 sm:px-1.5 py-0.5 rounded-full uppercase tracking-widest z-20 shadow-lg flex items-center gap-0.5 animate-pulse">
                        <Flame className="w-1.5 h-1.5 sm:w-2 sm:h-2" fill="currentColor" /> High
                        Interest
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-0.5 gap-1">
                      <h4 className="font-bold text-ink leading-tight group-hover:text-accent transition-colors line-clamp-2 text-[10px] sm:text-xs md:text-sm">
                        {book.title}
                      </h4>
                    </div>
                    <p className="text-[8px] sm:text-[10px] md:text-xs text-ink/60 mb-1 sm:mb-1.5 truncate">
                      {book.author}
                      <span className="hidden sm:inline">
                        <span className="opacity-50 mx-1">•</span>
                        <span className="font-mono text-[9px] sm:text-xs opacity-70">
                          #{book.id}
                        </span>
                      </span>
                    </p>
                    <div className="mt-auto flex flex-col sm:flex-row justify-between sm:items-baseline gap-0.5">
                      <span className="font-display font-bold text-xs sm:text-sm md:text-base text-burgundy">
                        ₦{parseInt(book.price, 10).toLocaleString()}
                      </span>
                      <div className="hidden sm:block">
                        <RatingDots rating={book.rating} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating Bag Trigger */}
      <AnimatePresence>
        {bag.length > 0 && imagesLoaded && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={toggleBag}
            className="fixed bottom-8 right-8 z-[60] bg-burgundy text-cream p-5 rounded-full shadow-2xl hover:bg-ink transition-colors flex items-center gap-3 group"
          >
            <div className="relative">
              <ShoppingBag size={24} />
              <span className="absolute -top-2 -right-2 bg-accent text-burgundy text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-burgundy">
                {bag.length}
              </span>
            </div>
            <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 font-bold text-sm whitespace-nowrap">
              Review Bag
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <BookstoreBagDrawer
        mounted={mounted}
        isBagOpen={isBagOpen}
        toggleBag={toggleBag}
        bag={bag}
        removeFromBag={removeFromBag}
        clearBag={clearBag}
        isMember={isMember}
        profile={profile}
        subtotal={subtotal}
        discount={discount}
        discountPercent={discountPercent}
        maxLeavesPossible={maxLeavesPossible}
        leavesToUse={leavesToUse}
        setLeavesToUse={setLeavesToUse}
        leavesDiscountValue={leavesDiscountValue}
        finalTotal={finalTotal}
        isCheckingOut={isCheckingOut}
        handleBagCheckout={handleBagCheckout}
      />

      <BookDetailModal
        mounted={mounted}
        selectedBook={selectedBook}
        onClose={() => setSelectedBook(null)}
        onAddToBag={addToBag}
      />

      <OrderSuccessModal
        mounted={mounted}
        orderId={paymentSuccessOrder}
        items={paymentSuccessItems}
        onClose={() => {
          setPaymentSuccessOrder(null);
          setPaymentSuccessItems([]);
        }}
      />
    </section>
  );
}
