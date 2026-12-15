"use client";
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowRight, MapPin } from 'lucide-react';
import Link from 'next/link';

export default function LedgerPoolTab({
  profile,
  recommendations = [],
  transactions = [],
  transactionsLoading,
  orders = [],
  chapterFundStatus,
  poolLoading,
  chapterPool,
  poolBalance,
  poolLimit,
  poolPercent,
  spendableLeaves,
  donationAmount,
  onChangeDonationAmount,
  donateLoading,
  donateMessage,
  onDonate,
}) {
  const paidOrdersCount = orders.filter((o) => o.status === 'Paid').length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 sm:space-y-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 items-start">
        <div className="lg:col-span-2 space-y-6 sm:space-y-8">
          {/* Curated Bookstore Recommendations */}
          {recommendations && recommendations.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h3 className="text-xl font-display font-extrabold text-burgundy">Curated for Your Archive</h3>
                <Link href="/bookstore" className="text-xs font-bold text-accent hover:text-burgundy flex items-center gap-1 transition-colors">
                  Explore Full Store <ArrowRight size={14} />
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-2 px-2">
                {recommendations.map((book) => (
                  <Link key={book.id} href={`/bookstore?search=${encodeURIComponent(book.title)}`} className="min-w-[140px] w-[140px] group block flex-shrink-0">
                    <div className="aspect-[2/3] w-full rounded-xl overflow-hidden shadow-md border border-sage/10 mb-2.5 bg-white relative">
                      <img src={book.imageUrl || 'https://placehold.co/400x600?text=No+Cover'} alt={book.title} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                      <div className="absolute inset-0 bg-ink/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="bg-cream text-burgundy p-2 rounded-full shadow-lg">
                          <ShoppingBag size={18} />
                        </div>
                      </div>
                    </div>
                    <h4 className="font-bold text-ink text-xs leading-tight line-clamp-2 group-hover:text-accent transition-colors">{book.title}</h4>
                    <p className="text-[10px] text-ink/50 mt-1">{book.genre}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Leaves Ledger */}
          <div className="parchment-card p-5 sm:p-8 md:p-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl sm:text-2xl font-display font-extrabold text-burgundy">Leaves Ledger</h3>
              <span className="text-[10px] font-sans font-bold text-ink/40 uppercase tracking-widest">Transaction History</span>
            </div>

            {transactionsLoading ? (
              <div className="py-8 text-center text-xs text-ink/40 font-medium font-serif italic">Loading transactions...</div>
            ) : transactions.length > 0 ? (
              <div className="space-y-4">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex justify-between items-center p-4 bg-sage/5 rounded-2xl border border-sage/10 group hover:border-burgundy/25 transition-all">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-sm ${
                          tx.amount > 0 ? 'bg-green-50 text-green-700' : 'bg-burgundy/5 text-burgundy'
                        }`}
                      >
                        {tx.amount > 0 ? '🍃' : '💸'}
                      </div>
                      <div>
                        <div className="text-[9px] font-mono text-ink/45 uppercase tracking-wider mb-0.5">
                          {new Date(tx.date).toLocaleDateString()} · {tx.type.replace('_', ' ')}
                        </div>
                        <p className="text-xs text-ink/85 leading-relaxed font-serif">{tx.description}</p>
                      </div>
                    </div>
                    <span className={`font-mono text-xs font-bold ${tx.amount > 0 ? 'text-green-700' : 'text-burgundy'}`}>
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount} 🍃
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center bg-cream/35 rounded-2xl border border-dashed border-sage/30">
                <p className="text-ink/40 font-serif italic">No leaf transactions recorded yet.</p>
                <p className="text-[10px] text-ink/50 mt-1 max-w-sm mx-auto font-serif">
                  Earn Treasure Chest leaves by exploring islands in The Page Pirate.
                </p>
              </div>
            )}
          </div>

          {/* Bookstore Orders History */}
          <div className="parchment-card p-5 sm:p-8 md:p-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl sm:text-2xl font-display font-extrabold text-burgundy">My Archive Orders</h3>
            </div>

            {orders.length > 0 ? (
              <div className="space-y-4">
                {orders.map((order, idx) => (
                  <div key={order.orderId || idx} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-5 bg-sage/5 rounded-2xl border border-sage/10 group hover:border-burgundy/25 transition-all">
                    <div>
                      <div className="text-[9px] font-bold text-ink/40 uppercase tracking-widest mb-1">
                        {order.orderId} · {new Date(order.date).toLocaleDateString()}
                      </div>
                      <h4 className="font-bold text-ink text-sm mb-1">{order.items}</h4>
                      <p className="text-xs text-burgundy font-bold">₦{order.total}</p>
                    </div>
                    <div className="mt-4 sm:mt-0">
                      <span
                        className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest ${
                          order.status === 'Paid'
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-burgundy/10 text-burgundy border border-burgundy/15'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center bg-cream/35 rounded-2xl border border-dashed border-sage/30">
                <p className="text-ink/40 font-serif italic">Your personal archive history is currently empty.</p>
                <Link href="/bookstore" className="inline-block mt-4 text-[10px] font-sans font-bold text-burgundy underline uppercase tracking-widest">
                  Browse Bookstore
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="p-5 sm:p-7 rounded-[24px] bg-gradient-to-br from-[#20070e] to-[#340d18] text-[#FBF7EE] shadow-xl border border-[#c96a42]/30 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F2A98A]">
                Chapter Culture · {chapterFundStatus?.currentMonthLabel || 'Monthly'}
              </span>
              {chapterFundStatus?.userChapterStatus?.contributedThisMonth && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[10px] font-bold">
                  Backed ✓
                </span>
              )}
            </div>
            <div>
              <h4 className="font-display font-extrabold text-xl text-[#FBF7EE]">
                Fuel {profile.chapter || 'Your Chapter'}&apos;s Meetups
              </h4>
              <p className="text-xs font-serif text-[#FBF7EE]/75 mt-1 leading-relaxed">
                Voluntary ₦500+ (or 50 Leaves) monthly to support physical hangouts and activities. Leaves are redeemed into cash monthly with your Chapter Accountant.
              </p>
            </div>
            <Link
              href="/patron?tab=chapter"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#c96a42] hover:bg-[#F2A98A] text-[#20070e] font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md"
            >
              <MapPin size={14} />
              <span>
                {chapterFundStatus?.userChapterStatus?.contributedThisMonth
                  ? 'Add Another Contribution'
                  : 'Contribute ₦500 or 50 🍂'}
              </span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="glass-counter p-5 sm:p-8 rounded-[24px] shadow-lg relative overflow-hidden">
            <h3 className="font-bold text-ink mb-2 uppercase tracking-[0.2em] text-[10px]">Pay It Forward</h3>
            <h4 className="font-display font-extrabold text-xl text-burgundy mb-4">Chapter Book Pool</h4>

            {poolLoading ? (
              <div className="py-8 text-center text-xs text-ink/40 font-medium">Loading chapter pool data...</div>
            ) : !chapterPool ? (
              <div className="bg-sage/5 border border-sage/10 rounded-xl p-4 text-xs text-ink/60 leading-relaxed italic font-serif">
                To contribute to a chapter pool, please ensure you are registered to a specific chapter (Zaria, Kaduna, or Abuja).
              </div>
            ) : (
              <div className="space-y-5">
                <div className="bg-white/40 border border-sage/10 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between items-center text-xs font-bold text-ink/75">
                    <span className="flex items-center gap-1.5">
                      <MapPin size={12} className="text-sage" /> {chapterPool.chapter_name}
                    </span>
                    <span>{poolBalance} / {poolLimit} Leaves</span>
                  </div>

                  <div className="w-full bg-sage/10 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="bg-sage h-2 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${poolPercent}%` }}
                      transition={{ duration: 1 }}
                    />
                  </div>
                  <p className="text-[9px] text-ink/50 leading-relaxed font-serif">
                    At {poolLimit} leaves, the system auto-generates a book voucher to sponsor books for local chapter members.
                  </p>
                </div>

                <form onSubmit={onDonate} className="space-y-3">
                  <div className="flex items-stretch gap-2">
                    <input
                      type="number"
                      placeholder="Leaves..."
                      value={donationAmount}
                      onChange={(e) => onChangeDonationAmount(e.target.value)}
                      min="1"
                      max={spendableLeaves}
                      disabled={donateLoading}
                      className="flex-1 bg-cream/70 border border-sage/20 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-sage placeholder-ink/30 font-medium text-ink"
                    />
                    <button
                      type="submit"
                      disabled={donateLoading || !donationAmount}
                      className="bg-sage hover:bg-ink hover:text-cream text-ink px-4 rounded-xl text-xs font-sans font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      Donate
                    </button>
                  </div>

                  {donateMessage && (
                    <p className={`text-[10px] font-bold ${donateMessage.type === 'success' ? 'text-green-700' : 'text-burgundy'}`}>
                      {donateMessage.text}
                    </p>
                  )}
                </form>
              </div>
            )}
          </div>

          <div className="bg-ink text-cream p-5 sm:p-8 rounded-[24px] shadow-xl relative overflow-hidden group border border-white/5">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform pointer-events-none">
              <ShoppingBag size={120} />
            </div>
            <div className="relative z-10 h-full flex flex-col justify-between min-h-[160px]">
              <div>
                <h3 className="text-[10px] font-sans font-bold uppercase tracking-[0.2em] text-cream/40 mb-2">The Archive Blackbox</h3>
                <div className="flex items-baseline gap-2 mb-6">
                  <span className="text-5xl font-display font-extrabold font-serif">{paidOrdersCount}</span>
                  <span className="text-lg text-cream/40 font-display">/ 10</span>
                </div>
                <div className="w-full bg-white/10 rounded-full h-1.5 mb-4 overflow-hidden">
                  <div
                    className="bg-accent h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(231,111,81,0.4)]"
                    style={{ width: `${Math.min(100, (paidOrdersCount / 10) * 100)}%` }}
                  />
                </div>
              </div>
              <p className="text-[9px] font-bold text-cream/60 leading-relaxed uppercase tracking-wider">
                {paidOrdersCount >= 10
                  ? 'Blackbox Unlocked. Consult the Lore Keeper.'
                  : `${10 - paidOrdersCount} more paid orders until Blackbox.`}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-4 text-right">
          <Link href="/patron" className="inline-flex items-center gap-1.5 text-xs font-serif italic text-burgundy/75 hover:text-accent transition-colors">
            <span>Also sponsor the central Paper Thoughts Literary Fund or buy &amp; gift Leaves</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
