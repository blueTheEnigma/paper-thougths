"use client";

import { createPortal } from 'react-dom';
import { X, MessageCircle, ShoppingBag, Award, Trash2, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BookstoreBagDrawer({
  mounted,
  isBagOpen,
  toggleBag,
  bag = [],
  removeFromBag,
  clearBag,
  isMember,
  profile,
  subtotal,
  discount,
  discountPercent,
  maxLeavesPossible,
  leavesToUse,
  setLeavesToUse,
  leavesDiscountValue,
  finalTotal,
  isCheckingOut,
  handleBagCheckout,
}) {
  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isBagOpen && (
        <div className="fixed inset-0 z-[110] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={toggleBag}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-md bg-cream h-full shadow-2xl flex flex-col border-l border-sage/20"
          >
            <div className="p-6 border-b border-sage/20 flex items-center justify-between bg-white/50">
              <div className="flex items-center gap-3">
                <ShoppingBag className="text-burgundy" size={24} />
                <h2 className="text-2xl font-display text-burgundy">Your Archive Bag</h2>
              </div>
              <button
                onClick={toggleBag}
                className="p-2 hover:bg-sage/10 rounded-full transition-colors"
                aria-label="Close bag"
              >
                <X size={24} className="text-ink" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {bag.length > 0 && (
                <div className="mb-6 p-4 bg-accent/5 border border-accent/20 rounded-2xl flex items-start gap-3">
                  <div className="bg-accent text-burgundy p-2 rounded-lg shrink-0">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-burgundy">
                      Logistics Update
                    </p>
                    <p className="text-xs text-ink/70 leading-relaxed mt-1">
                      Deliveries are currently restricted to <strong>Saturdays</strong> at the{' '}
                      <strong>Zaria Meeting</strong>.
                    </p>
                  </div>
                </div>
              )}
              {bag.length > 0 ? (
                bag.map((item) => (
                  <div
                    key={`bag-${item.id}`}
                    className="flex gap-4 bg-white p-4 rounded-2xl border border-sage/10 shadow-sm group"
                  >
                    <div className="w-16 h-20 bg-sage/5 rounded-lg overflow-hidden flex-shrink-0">
                      <img
                        src={item.imageUrl || 'https://placehold.co/400x600?text=No+Cover'}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-ink text-sm truncate">{item.title}</h4>
                      <p className="text-xs text-ink/50 mb-2 truncate">{item.author}</p>
                      <div className="font-display font-bold text-burgundy">
                        ₦{parseInt(item.price, 10).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromBag(item.id)}
                      className="self-center p-2 text-ink/20 hover:text-red-400 transition-colors"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 py-20">
                  <MessageCircle size={64} className="mb-4" />
                  <p className="font-quote italic">Your bag is as empty as a forgotten shelf.</p>
                </div>
              )}
            </div>

            {bag.length > 0 && (
              <div className="p-8 bg-white border-t border-sage/20 space-y-4">
                {discount > 0 && (
                  <div className="bg-primary/5 border border-primary/20 p-4 rounded-xl flex items-center gap-3 mb-2">
                    <div className="bg-burgundy text-cream p-2 rounded-lg">
                      <Award size={16} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-burgundy">
                        Member Benefit
                      </p>
                      <p className="text-xs text-ink/70">
                        {Math.round(discountPercent * 100)}% discount automatically applied.
                      </p>
                    </div>
                  </div>
                )}

                {isMember && (
                  <div className="bg-[#FAF7F2] border border-[#C96A42]/30 p-4 rounded-2xl space-y-2 mb-2">
                    <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-burgundy">
                      <span className="flex items-center gap-1.5">🍃 Save to Buy (Leaves)</span>
                      <span>{profile?.spendableLeaves || 0} Available</span>
                    </div>
                    <p className="text-[11px] text-ink/70 font-serif leading-relaxed">
                      Apply leaves to cover the book cost (1 leaf = ₦10).
                    </p>
                    <div className="flex items-stretch gap-2">
                      <input
                        type="number"
                        min="0"
                        max={maxLeavesPossible}
                        value={leavesToUse || ''}
                        disabled={(profile?.spendableLeaves || 0) === 0}
                        onChange={(e) => {
                          const val = Math.min(
                            maxLeavesPossible,
                            Math.max(0, parseInt(e.target.value, 10) || 0)
                          );
                          setLeavesToUse(val);
                        }}
                        className={`w-full bg-cream border border-sage/30 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-accent font-medium text-ink font-mono ${
                          (profile?.spendableLeaves || 0) === 0
                            ? 'opacity-50 cursor-not-allowed'
                            : ''
                        }`}
                        placeholder={
                          (profile?.spendableLeaves || 0) === 0
                            ? 'You have 0 leaves'
                            : 'Leaves to apply...'
                        }
                      />
                      <button
                        onClick={() => setLeavesToUse(maxLeavesPossible)}
                        disabled={(profile?.spendableLeaves || 0) === 0}
                        className="bg-burgundy text-cream px-3.5 rounded-xl text-[10px] font-sans font-bold hover:bg-ink transition-colors uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Apply Max
                      </button>
                    </div>
                    {(profile?.spendableLeaves || 0) === 0 && (
                      <p className="text-[10px] text-burgundy/85 font-serif leading-relaxed italic">
                        You have 0 leaves. Earn leaves from warm treasure notes (+10 each) or prompt
                        submissions (+5/first weekly submission), or buy bundles instantly on your{' '}
                        <a href="/dashboard" className="underline font-bold hover:text-burgundy">
                          Member Dashboard
                        </a>
                        .
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink/60">Subtotal</span>
                    <span className="font-bold text-ink font-mono">
                      ₦{subtotal.toLocaleString()}
                    </span>
                  </div>
                  {isMember && discount > 0 && (
                    <div className="flex justify-between text-sm text-sage font-bold">
                      <span>Archive Discount</span>
                      <span className="font-mono">-₦{discount.toLocaleString()}</span>
                    </div>
                  )}
                  {leavesToUse > 0 && (
                    <div className="flex justify-between text-sm text-green-700 font-bold">
                      <span>Leaves Redeemed ({leavesToUse} 🍃)</span>
                      <span className="font-mono">-₦{leavesDiscountValue.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-sage/20 flex justify-between items-baseline">
                    <span className="text-lg font-display text-ink">Total</span>
                    <span className="text-2xl font-display text-burgundy">
                      ₦{finalTotal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  <button
                    onClick={handleBagCheckout}
                    disabled={isCheckingOut}
                    className="w-full bg-burgundy text-cream py-4 rounded-xl font-bold hover:bg-ink transition-colors shadow-lg shadow-burgundy/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCheckingOut ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={20} />{' '}
                        {finalTotal === 0 ? 'Checkout with Leaves' : 'Pay Online with Paystack'}
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      clearBag();
                      setLeavesToUse(0);
                    }}
                    className="w-full text-ink/40 text-xs font-bold uppercase tracking-widest hover:text-ink transition-colors py-2"
                  >
                    Empty Bag
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
