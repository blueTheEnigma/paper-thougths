"use client";
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';

export default function AdminPoolsTab({ pools = [] }) {
  return (
    <motion.div
      key="pools"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <h3 className="font-display text-2xl text-burgundy">Pay It Forward Chapter Pools</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pools.map((p) => {
          const percent = p.limit > 0 ? Math.min(100, (p.balance / p.limit) * 100) : 0;
          return (
            <div key={p.id} className="bg-cream/20 border border-sage/20 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="font-display text-lg text-burgundy flex items-center gap-1.5">
                  <MapPin size={16} className="text-sage" /> {p.chapterName}
                </h4>
                <span className="font-mono text-xs font-bold text-ink/60">
                  {p.balance} / {p.limit} Leaves
                </span>
              </div>

              <div className="w-full bg-sage/10 rounded-full h-3 overflow-hidden">
                <div className="bg-sage h-3 rounded-full" style={{ width: `${percent}%` }} />
              </div>

              <div className="flex justify-between items-center text-[10px] font-bold text-ink/40 uppercase tracking-widest">
                <span>{percent.toFixed(0)}% Complete</span>
                <span>Voucher threshold: {p.limit} Leaves</span>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
