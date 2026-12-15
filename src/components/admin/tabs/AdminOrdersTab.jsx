"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, ExternalLink } from 'lucide-react';
import Link from 'next/link';

export default function AdminOrdersTab({ orders = [] }) {
  const [orderSearch, setOrderSearch] = useState('');

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.toLowerCase();
    return (
      (o.orderId || '').toLowerCase().includes(q) ||
      (o.customerName || o.guestName || '').toLowerCase().includes(q) ||
      (o.items || '').toLowerCase().includes(q)
    );
  });

  return (
    <motion.div
      key="orders"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-2xl text-burgundy">Bookstore Sales Logs</h3>
          <p className="text-[10px] text-ink/40 uppercase tracking-widest font-bold">Live PostgreSQL Ledger</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" size={14} />
            <input
              type="text"
              placeholder="Search orders..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              className="bg-cream/30 border border-sage/20 rounded-xl py-2 pl-9 pr-4 focus:outline-none focus:border-burgundy text-xs text-ink placeholder-ink/40 w-44"
            />
          </div>

          <Link
            href="/admin/orders"
            className="bg-burgundy text-cream text-xs font-bold py-2 px-4 rounded-xl hover:bg-ink transition-colors flex items-center gap-1 text-center justify-center shrink-0"
          >
            Full Orders Console <ExternalLink size={12} />
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto -mx-6 sm:-mx-8">
        <table className="w-full text-left text-xs min-w-[800px]">
          <thead>
            <tr className="border-b border-sage/10 text-ink/40 uppercase tracking-wider font-bold">
              <th className="py-3 px-6">Order ID</th>
              <th className="py-3 px-6">Customer</th>
              <th className="py-3 px-6">Items</th>
              <th className="py-3 px-6">Total</th>
              <th className="py-3 px-6">Status</th>
              <th className="py-3 px-6">Sales Rep</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sage/5">
            {filteredOrders.slice(0, 15).map((o, idx) => (
              <tr key={o.orderId || idx} className="hover:bg-sage/5 transition-colors">
                <td className="py-4 px-6 font-mono font-bold text-ink">{o.orderId}</td>
                <td className="py-4 px-6">
                  <div>
                    <div className="font-bold text-ink">{o.customerName || o.guestName}</div>
                    {o.lkid && <div className="text-[10px] text-burgundy font-bold mt-0.5">{o.lkid}</div>}
                  </div>
                </td>
                <td className="py-4 px-6 italic text-ink/65 line-clamp-1 max-w-[250px]">{o.items}</td>
                <td className="py-4 px-6 font-bold text-ink">₦{parseFloat(o.total || 0).toLocaleString()}</td>
                <td className="py-4 px-6">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                      o.status === 'Paid' ? 'bg-green-100 text-green-700' : 'bg-burgundy/10 text-burgundy'
                    }`}
                  >
                    {o.status}
                  </span>
                </td>
                <td className="py-4 px-6 text-ink/50 font-medium">{o.salesRep}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
