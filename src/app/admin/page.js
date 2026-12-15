import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { resolveAdminContext } from '@/lib/auth/adminGuard';
import { hasAnyAdminAccess } from '@/lib/auth/rbac';
import { loadAdminDashboard } from '@/lib/admin/loadAdminDashboard';
import AdminClient from './AdminClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Control Center - Paper Thoughts',
  description: 'Administrative console for managing literary batches, bookstore ledger, and chapter members.',
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/sign-in?callbackUrl=/admin');
  }

  const context = await resolveAdminContext(user);
  if (!context || !hasAnyAdminAccess(context)) {
    redirect('/dashboard');
  }

  const data = await loadAdminDashboard(context);

  return (
    <AdminClient
      initialMembers={data.members}
      initialSubmissions={data.submissions}
      initialOrders={data.orders}
      initialPools={data.chapterPools}
      initialPrompts={data.prompts}
      initialBotm={data.currentBotm}
      initialBirthdays={data.upcomingBirthdays}
      initialCrucibleData={data.crucibleData}
      initialGatherings={data.gatheringsRaw}
      userPermissions={context.permissions}
      isSuperadmin={context.isSuperadmin}
      isCommunityManager={context.isCommunityManager}
      isEventsCurator={context.isEventsCurator}
      isTreasurer={context.isTreasurer}
      isCrucibleManager={context.isCrucibleManager}
    />
  );
}
