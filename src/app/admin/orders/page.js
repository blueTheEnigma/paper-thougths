import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { resolveAdminContext } from '@/lib/auth/adminGuard';
import { canAccessAdminCapability } from '@/lib/auth/rbac';
import AdminOrdersClient from './AdminOrdersClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Archive Orders Ledger - Paper Thoughts',
  description: 'Bookstore sales and order fulfillment ledger.',
};

export default async function AdminOrdersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/sign-in?callbackUrl=/admin/orders');
  }

  const context = await resolveAdminContext(user);
  if (!context || !canAccessAdminCapability('orders', context)) {
    redirect('/dashboard');
  }

  return <AdminOrdersClient />;
}
