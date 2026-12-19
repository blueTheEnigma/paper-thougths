import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { requireAdminCapability } from '@/lib/auth/adminGuard';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const guard = await requireAdminCapability('yearend');
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Invalid note payload.' }, { status: 400 });
    }

    const rawYear = String(body.year ?? '2026').trim();
    const rawRecipientId = String(body.recipientUserId ?? '').trim();
    const year = /^\d+$/.test(rawYear) ? Number(rawYear) : NaN;
    const recipientUserId = /^\d+$/.test(rawRecipientId) ? Number(rawRecipientId) : NaN;
    const salutation = String(body.salutation || 'Dear Friend,').trim().slice(0, 150);
    const letterBody = String(body.letterBody || '').trim().slice(0, 8000);
    const signOff = String(body.signOff || 'With warmth and gratitude,').trim().slice(0, 150);
    const authorSignature = String(body.authorSignature || 'Paper Thoughts').trim().slice(0, 150);
    const isPublished = body.isPublished !== false;

    if (!Number.isSafeInteger(year) || year < 2024 || year > 2035) {
      return NextResponse.json({ success: false, error: 'Invalid year.' }, { status: 400 });
    }
    if (!Number.isSafeInteger(recipientUserId) || recipientUserId <= 0) {
      return NextResponse.json({ success: false, error: 'Please pick a member.' }, { status: 400 });
    }
    if (!letterBody) {
      return NextResponse.json({ success: false, error: 'Please write your personal note first.' }, { status: 400 });
    }

    const recipient = await Database.queryOne(
      `SELECT id, full_name, email, whatsapp FROM users WHERE id = $1`,
      [recipientUserId]
    );
    if (!recipient) {
      return NextResponse.json({ success: false, error: 'Member not found.' }, { status: 404 });
    }

    const saved = await Database.queryOne(
      `INSERT INTO founder_letters
         (year, recipient_user_id, salutation, letter_body, sign_off, author_signature, is_published, created_by_user_id, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (year, recipient_user_id) DO UPDATE SET
         salutation = EXCLUDED.salutation,
         letter_body = EXCLUDED.letter_body,
         sign_off = EXCLUDED.sign_off,
         author_signature = EXCLUDED.author_signature,
         is_published = EXCLUDED.is_published,
         updated_at = NOW()
       RETURNING id, year, recipient_user_id AS "recipientUserId", salutation, letter_body AS "letterBody",
                 sign_off AS "signOff", author_signature AS "authorSignature", is_published AS "isPublished",
                 opened_at AS "openedAt", updated_at AS "updatedAt"`,
      [
        year,
        recipientUserId,
        salutation || 'Dear Friend,',
        letterBody,
        signOff || 'With warmth and gratitude,',
        authorSignature || 'Paper Thoughts',
        isPublished,
        guard.dbUser.id,
      ]
    );

    return NextResponse.json({
      success: true,
      letter: {
        ...saved,
        recipientName: recipient.full_name,
        recipientEmail: recipient.email,
        recipientWhatsapp: recipient.whatsapp || '',
        isPublished: Boolean(saved.isPublished),
        openedAt: saved.openedAt ? new Date(saved.openedAt).toISOString() : null,
        updatedAt: saved.updatedAt ? new Date(saved.updatedAt).toISOString() : null,
      },
    });
  } catch (err) {
    console.error('Save founder letter error:', err);
    return NextResponse.json({ success: false, error: 'Failed to save personal note.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const guard = await requireAdminCapability('yearend');
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const rawId = String(searchParams.get('id') || '').trim();
    if (!/^\d+$/.test(rawId)) {
      return NextResponse.json({ success: false, error: 'Invalid note ID.' }, { status: 400 });
    }
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid note ID.' }, { status: 400 });
    }

    const deleted = await Database.queryOne(
      `DELETE FROM founder_letters WHERE id = $1 RETURNING id`,
      [id]
    );
    if (!deleted) {
      return NextResponse.json({ success: false, error: 'Note not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, deletedId: deleted.id });
  } catch (err) {
    console.error('Delete founder letter error:', err);
    return NextResponse.json({ success: false, error: 'Failed to delete note.' }, { status: 500 });
  }
}
