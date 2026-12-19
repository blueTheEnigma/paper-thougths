import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { loadDashboardData } from '@/lib/dashboard/loadDashboardData';
import DashboardClient from './DashboardClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Dashboard',
  description: 'Your personal Archive profile and literary journey.',
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const email = user?.email || user?.emailAddresses?.[0]?.emailAddress || user?.primaryEmailAddress?.emailAddress;

  if (!user || !email) {
    redirect('/sign-in?callbackUrl=/dashboard');
  }

  const { profile, orders, submissions, recommendations, activeLeaderboard, founderLetters } =
    await loadDashboardData(user);

  if (profile?.membershipStatus === 'evicted') {
    redirect('/returners-crossing');
  }

  const paystackPublicKey = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY || '';

  return (
    <DashboardClient
      profile={profile}
      initialOrders={orders}
      submissions={submissions}
      recommendations={recommendations}
      userEmail={email}
      paystackPublicKey={paystackPublicKey}
      activeLeaderboard={activeLeaderboard}
      founderLetters={founderLetters}
    />
  );
}
