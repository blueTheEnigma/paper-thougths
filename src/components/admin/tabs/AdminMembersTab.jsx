"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Star, Flame, Gift, Settings } from 'lucide-react';

const ROLE_BADGE_MAP = {
  moderate_submissions: {
    label: 'Moderator',
    colorClass: 'bg-burgundy/10 text-burgundy border-burgundy/20',
  },
  manage_chapter_events: {
    label: 'Planner',
    colorClass: 'bg-sage/25 text-sage-800 border-sage/35',
  },
  view_sales_logs: {
    label: 'Sales Rep',
    colorClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  community_manager: {
    label: 'Community Mgr',
    colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  manage_crucible: {
    label: 'Crucible Officer',
    colorClass: 'bg-red-50 text-red-700 border-red-200',
  },
  manage_treasury: {
    label: 'Treasurer',
    colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export default function AdminMembersTab({ members = [], isSuperadmin, onEditRoles }) {
  const [memberSearch, setMemberSearch] = useState('');
  const [onboardingFilter, setOnboardingFilter] = useState('all'); // 'all' | 'onboarded' | 'legacy' | 'incomplete'

  const onboardedCount = members.filter((m) => m.onboarded).length;
  const legacyCount = members.filter((m) => !m.onboarded && m.hasLegacyProfile).length;
  const incompleteCount = members.filter((m) => !m.onboarded && !m.hasLegacyProfile).length;

  const filteredMembers = members.filter((m) => {
    const q = memberSearch.toLowerCase();
    const matchesSearch =
      (m.name || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q) ||
      (m.lkid || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (onboardingFilter === 'onboarded') return Boolean(m.onboarded);
    if (onboardingFilter === 'legacy') return !m.onboarded && Boolean(m.hasLegacyProfile);
    if (onboardingFilter === 'incomplete') return !m.onboarded && !m.hasLegacyProfile;
    return true;
  });

  return (
    <motion.div
      key="members"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
        <div>
          <h3 className="font-display text-2xl text-burgundy">Members Directory</h3>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {[
              { id: 'all', label: `All (${members.length})` },
              { id: 'onboarded', label: `Onboarded (${onboardedCount})` },
              { id: 'legacy', label: `Legacy · No Alias (${legacyCount})` },
              { id: 'incomplete', label: `Incomplete Signup (${incompleteCount})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setOnboardingFilter(pill.id)}
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                  onboardingFilter === pill.id
                    ? 'bg-burgundy text-cream border-burgundy'
                    : 'bg-cream/40 text-ink/60 border-sage/20 hover:border-burgundy/40'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/30" size={16} />
          <input
            type="text"
            placeholder="Search member, email, LK ID..."
            value={memberSearch}
            onChange={(e) => setMemberSearch(e.target.value)}
            className="w-full bg-cream/30 border border-sage/20 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-burgundy text-xs placeholder-ink/40 text-ink"
          />
        </div>
      </div>

      <div className="overflow-x-auto -mx-6 sm:-mx-8">
        <table className="w-full text-left text-xs min-w-[800px]">
          <thead>
            <tr className="border-b border-sage/10 text-ink/40 uppercase tracking-wider font-bold">
              <th className="py-3 px-6">Name</th>
              <th className="py-3 px-6">Chapter</th>
              <th className="py-3 px-6">Streak</th>
              <th className="py-3 px-6">Tokens</th>
              <th className="py-3 px-6">Spendable</th>
              <th className="py-3 px-6">Lifetime Leaves</th>
              <th className="py-3 px-6">Roles</th>
              <th className="py-3 px-6">Vouchers</th>
              {isSuperadmin && <th className="py-3 px-6 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-sage/5">
            {filteredMembers.map((m) => (
              <tr key={m.id} className="hover:bg-sage/5 transition-colors">
                <td className="py-4 px-6">
                  <div>
                    <div className="font-bold text-ink flex items-center gap-1.5">
                      {m.name}
                      {m.lifetimeLeaves >= 500 && (
                        <span className="text-accent cursor-help" title="500+ Lifetime Leaves Milestone reached!">
                          <Star size={12} fill="currentColor" />
                        </span>
                      )}
                      {!m.onboarded && m.hasLegacyProfile && (
                        <span
                          className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200"
                          title="Profiled pre-ritual member who has not yet claimed an @alias"
                        >
                          Legacy (No Alias)
                        </span>
                      )}
                      {!m.onboarded && !m.hasLegacyProfile && (
                        <span
                          className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200"
                          title="Account created without completing chapter/WhatsApp/@alias onboarding"
                        >
                          Incomplete Signup
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-ink/40 flex items-center gap-2 mt-0.5">
                      <span className="bg-sage/10 px-1.5 py-0.5 rounded font-mono font-bold text-[9px]">{m.lkid}</span>
                      <span>·</span>
                      <span>{m.email}</span>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6 font-medium text-ink/75">{m.chapter || 'Other'}</td>
                <td className="py-4 px-6">
                  <span className={`inline-flex items-center gap-1 font-bold ${m.streak > 0 ? 'text-burgundy' : 'text-ink/40'}`}>
                    <Flame size={12} /> {m.streak}
                  </span>
                </td>
                <td className="py-4 px-6 font-mono font-bold text-burgundy">
                  {parseFloat(m.milestoneTokens || 0).toFixed(1)}
                </td>
                <td className="py-4 px-6 font-medium text-ink/80">{m.spendableLeaves} 🍃</td>
                <td className="py-4 px-6 font-bold text-ink">
                  <div className="flex items-center gap-2">
                    <span>{m.lifetimeLeaves} 🍃</span>
                    {m.lifetimeLeaves >= 500 && (
                      <span className="bg-green-100 text-green-700 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">
                        Milestone Met
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                    {m.permissions && m.permissions.filter((p) => ROLE_BADGE_MAP[p]).length > 0 ? (
                      m.permissions
                        .filter((p) => ROLE_BADGE_MAP[p])
                        .map((p) => {
                          const badge = ROLE_BADGE_MAP[p];
                          return (
                            <span
                              key={p}
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border uppercase tracking-wider ${badge.colorClass}`}
                            >
                              {badge.label}
                            </span>
                          );
                        })
                    ) : (
                      <span className="text-ink/30 italic text-[10px]">Member</span>
                    )}
                  </div>
                </td>
                <td className="py-4 px-6">
                  {m.vouchersGifted > 0 ? (
                    <span className="bg-accent/15 border border-accent/25 text-burgundy font-extrabold px-2.5 py-1 rounded-lg inline-flex items-center gap-1 text-[10px]">
                      <Gift size={11} /> {m.vouchersGifted} Gifted
                    </span>
                  ) : (
                    <span className="text-ink/30 italic font-mono">-</span>
                  )}
                </td>
                {isSuperadmin && (
                  <td className="py-4 px-6 text-right">
                    <button
                      onClick={() => onEditRoles(m)}
                      className="bg-cream hover:bg-sage/10 text-burgundy border border-burgundy/20 text-[10px] font-bold py-1 px-2.5 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Settings size={10} /> Edit Roles
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
}
