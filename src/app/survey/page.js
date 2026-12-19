import { getCurrentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { getSeasonalEventState } from '@/lib/yearEnd/yearEndDb';
import SurveyClient from './SurveyClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: '2026 Check-In & 2027 Reset',
  description:
    'Spend 2 minutes telling us what worked in 2026, what did not, and what you want to see at Paper Thoughts in 2027.',
};

export default async function YearEndSurveyPage() {
  const sessionUser = await getCurrentUser();
  let userProfile = null;

  if (sessionUser?.email) {
    const row = await Database.queryOne(
      `SELECT id, full_name, alias, chapter_id,
              (SELECT name FROM chapters WHERE id = users.chapter_id) AS chapter_name
       FROM users
       WHERE LOWER(email) = $1`,
      [sessionUser.email.trim().toLowerCase()]
    ).catch(() => null);

    if (row) {
      userProfile = {
        id: row.id,
        name: row.full_name || row.alias || sessionUser.name || '',
        chapter: row.chapter_name || '',
      };
    }
  }

  const seasonal = await getSeasonalEventState(userProfile?.id || null);

  return (
    <SurveyClient
      isOpen={seasonal.isSurveyOpen}
      hasAlreadyCompleted={seasonal.hasCompletedSurvey}
      daysLeft={seasonal.daysLeft}
      surveyEndsAt={seasonal.settings.surveyEndsAt}
      rewardLeaves={seasonal.settings.surveyRewardLeaves}
      userProfile={userProfile}
    />
  );
}
