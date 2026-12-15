"use client";
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, X, CheckCircle, Loader2 } from 'lucide-react';

const ROLE_OPTIONS = [
  {
    key: 'moderate_submissions',
    title: 'Moderator',
    desc: 'Grants access to approve/archive submissions, anthology curation, BOTM, honors, and weekly prompts.',
    color: 'border-burgundy',
  },
  {
    key: 'manage_chapter_events',
    title: 'Events Curator',
    desc: 'Grants access to create & curate event cards, assign session anchors, and corroborate Corona Muralis.',
    color: 'border-sage',
  },
  {
    key: 'view_sales_logs',
    title: 'Sales Representative',
    desc: 'Grants access to view bookstore orders, sales ledgers, and order fulfillment.',
    color: 'border-blue-300',
  },
  {
    key: 'community_manager',
    title: 'Community Manager',
    desc: 'Grants access to member directory, Paper Buddies, chapter pools, editorial, gatherings, and birthdays.',
    color: 'border-emerald-300',
  },
  {
    key: 'manage_crucible',
    title: 'Crucible Officer',
    desc: 'Grants access to adjudicate probation strikes, sabbaticals, returner petitions, and evictions.',
    color: 'border-red-400',
  },
  {
    key: 'manage_treasury',
    title: 'Chapter Treasurer',
    desc: 'Grants access to Chapter Treasury monthly records, Paystack/Leaves breakdowns, and Accountant Leaves redemption settlements.',
    color: 'border-amber-400',
  },
];

export default function AdminRoleModal({
  member,
  selectedRoles = [],
  isSaving,
  onToggleRole,
  onSave,
  onClose,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!member) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevPadding = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPadding;
    };
  }, [member]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {member && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/40 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className="relative w-full max-w-md bg-white rounded-[32px] p-6 sm:p-8 border border-sage/20 shadow-2xl z-10 space-y-6 max-h-[90vh] overflow-y-auto"
          >
            <button
              onClick={onClose}
              className="absolute top-6 right-6 text-ink/40 hover:text-ink/80 transition-colors p-1.5 hover:bg-cream rounded-full cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3">
              <div className="bg-burgundy/10 p-3 rounded-2xl text-burgundy">
                <Shield size={24} />
              </div>
              <div>
                <h3 className="font-display text-xl text-burgundy">Access Control</h3>
                <p className="text-[10px] text-ink/40 uppercase tracking-widest font-semibold mt-0.5">
                  Admin Permissions Portal
                </p>
              </div>
            </div>

            <div className="bg-cream/30 border border-sage/10 p-4 rounded-2xl">
              <div className="text-xs font-bold text-ink flex items-center gap-1.5">
                {member.name}
                <span className="bg-sage/15 text-[8px] font-mono px-1.5 py-0.5 rounded text-ink/65 uppercase tracking-wide">
                  {member.lkid}
                </span>
              </div>
              <div className="text-[10px] text-ink/50 mt-1">{member.email}</div>
              <div className="text-[9px] text-burgundy/60 font-medium mt-1 uppercase tracking-wider">
                Chapter: {member.chapter || 'Other'}
              </div>
            </div>

            <div className="space-y-3">
              {ROLE_OPTIONS.map((role) => {
                const checked = selectedRoles.includes(role.key);
                return (
                  <div
                    key={role.key}
                    onClick={() => onToggleRole(role.key)}
                    className={`flex items-start gap-3 p-4 rounded-2xl border-2 transition-all cursor-pointer select-none ${
                      checked ? `${role.color} bg-cream/40 shadow-sm` : 'border-sage/15 bg-white hover:border-sage/40'
                    }`}
                  >
                    <div className="mt-0.5">
                      <div
                        className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                          checked ? 'bg-burgundy border-burgundy text-cream' : 'border-sage/35 bg-white'
                        }`}
                      >
                        {checked && <CheckCircle size={10} className="stroke-[3]" />}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-ink">{role.title}</div>
                      <div className="text-[10px] text-ink/40 mt-0.5 leading-relaxed">{role.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-cream hover:bg-sage/10 text-ink font-bold text-xs py-3 px-4 rounded-xl transition-all border border-sage/20 text-center cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={onSave}
                className="flex-1 bg-burgundy hover:bg-ink text-cream font-bold text-xs py-3 px-4 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Saving...
                  </>
                ) : (
                  'Save Permissions'
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
