import { currentUser } from '@clerk/nextjs/server';
import { syncOrCreateUser } from '@/lib/permissions';
import { Database } from '@/lib/db';
import ReadPieceClient from './ReadPieceClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const resolved = await params;
  const submissionId = parseInt(resolved?.id, 10);
  if (!Number.isInteger(submissionId) || submissionId <= 0) {
    return { title: 'Read Manuscript - Paper Thoughts' };
  }

  const piece = await Database.queryOne(
    `SELECT s.title, s.logline, COALESCE(NULLIF(TRIM(s.pen_name), ''), u.full_name, 'Sanctuary Writer') AS author
     FROM submissions s
     JOIN users u ON u.id = s.author_id
     WHERE s.id = $1 AND s.batch_status IN ('active_batch', 'archived', 'queued')`,
    [submissionId]
  ).catch(() => null);

  if (!piece) {
    return { title: 'Manuscript Not Found - Paper Thoughts' };
  }

  return {
    title: `${piece.title} by ${piece.author} | Paper Thoughts`,
    description: piece.logline || `Read "${piece.title}" by ${piece.author} on Paper Thoughts.`,
  };
}

export default async function ReadPiecePage({ params }) {
  const resolved = await params;
  const submissionId = parseInt(resolved?.id, 10);

  let dbUser = null;
  try {
    const user = await currentUser();
    if (user) dbUser = await syncOrCreateUser(user);
  } catch {
    // Public guest access
  }

  return (
    <ReadPieceClient
      submissionId={submissionId}
      currentUser={
        dbUser
          ? {
              id: dbUser.id,
              name: dbUser.full_name || 'Member',
              spendableLeaves: parseInt(dbUser.spendable_leaves || 0, 10),
            }
          : null
      }
    />
  );
}
