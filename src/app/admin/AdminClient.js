"use client";
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, BookOpen, ShoppingBag, MapPin, ShieldAlert,
  ArrowLeft, Gift, AlertCircle, TrendingUp, FileText,
  Book, Cake, Award, Quote, Calendar, Feather, Coins, Snowflake
} from 'lucide-react';
import Link from 'next/link';
import { canAccessAdminTab } from '@/lib/auth/rbac';
import AdminQuotesTab from '@/components/admin/AdminQuotesTab';
import AdminCrucibleTab from '@/components/admin/AdminCrucibleTab';
import AdminGatheringsTab from '@/components/admin/AdminGatheringsTab';
import AdminEditorialTab from '@/components/admin/AdminEditorialTab';
import AdminTreasuryTab from '@/components/admin/AdminTreasuryTab';
import AdminPaperBuddiesTab from '@/components/admin/AdminPaperBuddiesTab';
import AdminYearEndTab from '@/components/admin/AdminYearEndTab';
import AdminMembersTab from '@/components/admin/tabs/AdminMembersTab';
import AdminSubmissionsTab from '@/components/admin/tabs/AdminSubmissionsTab';
import AdminOrdersTab from '@/components/admin/tabs/AdminOrdersTab';
import AdminPoolsTab from '@/components/admin/tabs/AdminPoolsTab';
import AdminPromptsTab from '@/components/admin/tabs/AdminPromptsTab';
import AdminBotmTab from '@/components/admin/tabs/AdminBotmTab';
import AdminLeaderboardTab from '@/components/admin/tabs/AdminLeaderboardTab';
import AdminBirthdaysTab from '@/components/admin/tabs/AdminBirthdaysTab';
import AdminRoleModal from '@/components/admin/tabs/AdminRoleModal';

const ALL_ADMIN_TABS = [
  { id: 'yearend', label: 'Year-End Hub ❄️', icon: Snowflake },
  { id: 'gatherings', label: 'Events & Rituals 🏛️', icon: Calendar },
  { id: 'treasury', label: 'Chapter Treasury 💰', icon: Coins },
  { id: 'buddies', label: 'Paper Buddies 🤝', icon: Users },
  { id: 'editorial', label: "Editor's Desk 🌿", icon: Feather },
  { id: 'members', label: 'Members Ledger', icon: Users },
  { id: 'crucible', label: 'Crucible & Evictions ⚖️', icon: ShieldAlert },
  { id: 'submissions', label: 'Submissions Moderation', icon: BookOpen },
  { id: 'quotes', label: 'Quotes & Sparks ✨', icon: Quote },
  { id: 'orders', label: 'Bookstore Orders', icon: ShoppingBag },
  { id: 'pools', label: 'Chapter Pools', icon: MapPin },
  { id: 'prompts', label: 'Weekly Prompts', icon: FileText },
  { id: 'botm', label: 'Book of the Month', icon: Book },
  { id: 'leaderboard', label: 'Monthly Honors 🏆', icon: Award },
  { id: 'birthdays', label: 'Birthdays 🎂', icon: Cake },
];

export default function AdminClient({
  initialMembers = [],
  initialSubmissions = [],
  initialOrders = [],
  initialPools = [],
  initialPrompts = [],
  initialBotm = [],
  initialBirthdays = [],
  initialCrucibleData = null,
  initialGatherings = [],
  userPermissions = [],
  isSuperadmin = false,
  isCommunityManager = false,
  isEventsCurator = false,
  isTreasurer = false,
  isCrucibleManager = false,
}) {
  const accessContext = {
    permissions: userPermissions,
    isSuperadmin,
    isCommunityManager,
    isEventsCurator,
    isTreasurer,
    isCrucibleManager,
  };

  const visibleTabs = ALL_ADMIN_TABS.filter((tab) => canAccessAdminTab(tab.id, accessContext));

  const [activeTab, setActiveTab] = useState(() =>
    visibleTabs.length > 0 ? visibleTabs[0].id : 'members'
  );
  const [members, setMembers] = useState(initialMembers || []);
  const [submissions, setSubmissions] = useState(initialSubmissions || []);
  const [orders] = useState(initialOrders || []);
  const [pools] = useState(initialPools || []);
  const [prompts, setPrompts] = useState(initialPrompts || []);
  const [birthdays] = useState(initialBirthdays || []);
  const [errorMessage, setErrorMessage] = useState(null);

  // Superadmin role assignment modal state
  const [selectedMemberForRoles, setSelectedMemberForRoles] = useState(null);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [isSavingRoles, setIsSavingRoles] = useState(false);

  const handleToggleRole = (roleKey) => {
    setSelectedRoles((prev) =>
      prev.includes(roleKey) ? prev.filter((r) => r !== roleKey) : [...prev, roleKey]
    );
  };

  const handleSaveRoles = async () => {
    if (!selectedMemberForRoles) return;
    setIsSavingRoles(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedMemberForRoles.id,
          permissions: selectedRoles,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === selectedMemberForRoles.id ? { ...m, permissions: data.permissions } : m
          )
        );
        setSelectedMemberForRoles(null);
      } else {
        setErrorMessage(data.error || 'Failed to update user roles.');
      }
    } catch {
      setErrorMessage('Connection error occurred while updating roles.');
    } finally {
      setIsSavingRoles(false);
    }
  };

  const totalRevenue = orders
    .filter((o) => o.status === 'Paid')
    .reduce((sum, o) => sum + parseFloat(o.total || 0), 0);
  const totalVouchersGifted = members.reduce((sum, m) => sum + (m.vouchersGifted || 0), 0);

  return (
    <main className="min-h-screen bg-cream pt-24 pb-20 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header & Breadcrumb */}
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 text-xs font-bold text-burgundy uppercase tracking-widest hover:text-accent transition-colors"
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mt-4 gap-4">
            <div>
              <h1 className="text-3xl sm:text-5xl font-display text-burgundy">Admin Control Center</h1>
              <p className="text-xs text-ink/50 mt-1">
                Manage the bi-token economy, weekly submission cycles, and Bookstore ledger.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="bg-burgundy text-cream text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-sm">
                📁 PostgreSQL Active
              </span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-[24px] border border-sage/20 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-ink/40">Total Members</span>
              <div className="text-3xl font-display text-burgundy mt-1">{members.length}</div>
            </div>
            <div className="bg-sage/10 p-3 rounded-2xl text-sage">
              <Users size={20} />
            </div>
          </div>

          <div className="bg-white p-5 rounded-[24px] border border-sage/20 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-ink/40">Active Submissions</span>
              <div className="text-3xl font-display text-burgundy mt-1">
                {submissions.filter((s) => s.status === 'active_batch').length}
              </div>
            </div>
            <div className="bg-primary/10 p-3 rounded-2xl text-burgundy">
              <BookOpen size={20} />
            </div>
          </div>

          <div className="bg-white p-5 rounded-[24px] border border-sage/20 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-ink/40">Total Revenue</span>
              <div className="text-3xl font-display text-burgundy mt-1">₦{totalRevenue.toLocaleString()}</div>
            </div>
            <div className="bg-green-50 p-3 rounded-2xl text-green-700">
              <TrendingUp size={20} />
            </div>
          </div>

          <div className="bg-white p-5 rounded-[24px] border border-sage/20 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-ink/40">Vouchers Gifted</span>
              <div className="text-3xl font-display text-burgundy mt-1">{totalVouchersGifted} 📚</div>
            </div>
            <div className="bg-accent/15 p-3 rounded-2xl text-burgundy">
              <Gift size={20} />
            </div>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-sage/20 mb-8 overflow-x-auto scrollbar-hide gap-6">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMessage(null);
                }}
                className={`flex items-center gap-2 pb-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all shrink-0 cursor-pointer ${
                  active
                    ? 'border-burgundy text-burgundy font-extrabold'
                    : 'border-transparent text-ink/40 hover:text-ink/60'
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div className="bg-burgundy/5 border border-burgundy/15 p-4 rounded-2xl flex items-center gap-3 text-xs text-burgundy font-medium mb-6">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Active Tab Viewport */}
        <div className="bg-white p-6 sm:p-8 rounded-[32px] border border-sage/20 shadow-xl overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === 'members' && (
              <AdminMembersTab
                members={members}
                isSuperadmin={isSuperadmin}
                onEditRoles={(member) => {
                  setSelectedMemberForRoles(member);
                  setSelectedRoles(member.permissions || []);
                }}
              />
            )}

            {activeTab === 'editorial' && (
              <motion.div key="editorial" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminEditorialTab isSuperadmin={isSuperadmin} />
              </motion.div>
            )}

            {activeTab === 'submissions' && (
              <AdminSubmissionsTab
                submissions={submissions}
                onUpdateSubmission={(id, status) =>
                  setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)))
                }
                onError={setErrorMessage}
              />
            )}

            {activeTab === 'crucible' && (
              <motion.div key="crucible" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminCrucibleTab initialData={initialCrucibleData} allMembers={members} />
              </motion.div>
            )}

            {activeTab === 'quotes' && (
              <motion.div key="quotes" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminQuotesTab submissions={submissions} />
              </motion.div>
            )}

            {activeTab === 'orders' && <AdminOrdersTab orders={orders} />}

            {activeTab === 'pools' && <AdminPoolsTab pools={pools} />}

            {activeTab === 'prompts' && (
              <AdminPromptsTab
                prompts={prompts}
                onPromptCreated={(prompt) => setPrompts((prev) => [prompt, ...prev])}
                onError={setErrorMessage}
              />
            )}

            {activeTab === 'botm' && <AdminBotmTab initialBotm={initialBotm} onError={setErrorMessage} />}

            {activeTab === 'leaderboard' && <AdminLeaderboardTab members={members} onError={setErrorMessage} />}

            {activeTab === 'birthdays' && <AdminBirthdaysTab birthdays={birthdays} />}

            {activeTab === 'gatherings' && (
              <motion.div key="gatherings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminGatheringsTab initialGatherings={initialGatherings} members={members} />
              </motion.div>
            )}

            {activeTab === 'treasury' && (
              <motion.div key="treasury" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminTreasuryTab />
              </motion.div>
            )}

            {activeTab === 'buddies' && (
              <motion.div key="buddies" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminPaperBuddiesTab />
              </motion.div>
            )}

            {activeTab === 'yearend' && (
              <motion.div key="yearend" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AdminYearEndTab members={members} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AdminRoleModal
        member={selectedMemberForRoles}
        selectedRoles={selectedRoles}
        isSaving={isSavingRoles}
        onToggleRole={handleToggleRole}
        onSave={handleSaveRoles}
        onClose={() => setSelectedMemberForRoles(null)}
      />
    </main>
  );
}
