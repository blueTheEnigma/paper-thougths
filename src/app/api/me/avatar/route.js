import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { syncOrCreateUser } from '@/lib/permissions';
import fs from 'fs';
import path from 'path';

const PRESET_MASC_LEAVES = {
  '/images/panguin/seedling.png': 0,
  '/images/panguin/page_turner.png': 50,
  '/images/panguin/inkwell.png': 150,
  '/images/panguin/chronicler.png': 500,
  '/images/panguin/archivist.png': 1500,
  '/images/panguin/lore_keeper.png': 4000,
};

/**
 * Verify image binary magic bytes so disguised scripts / SVGs cannot bypass MIME checks.
 */
function detectSafeImageFormat(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return { mime: 'image/gif', ext: '.gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

// POST - Update avatar (custom file upload OR official preset selection)
export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(user);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = await req.json().catch(() => ({}));
      const { presetUrl } = body;

      if (!presetUrl || !(presetUrl in PRESET_MASC_LEAVES)) {
        return NextResponse.json(
          { success: false, error: 'Invalid avatar preset selection.' },
          { status: 400 }
        );
      }

      const requiredLeaves = PRESET_MASC_LEAVES[presetUrl];
      const userLeaves = parseInt(dbUser.lifetime_leaves || 0, 10);
      if (userLeaves < requiredLeaves) {
        return NextResponse.json(
          {
            success: false,
            error: `You need ${requiredLeaves} Lifetime Leaves to unlock this mascot. (Current balance: ${userLeaves})`,
          },
          { status: 403 }
        );
      }

      await Database.query('UPDATE users SET avatar_url = $1 WHERE id = $2', [presetUrl, dbUser.id]);
      return NextResponse.json({ success: true, avatarUrl: presetUrl });
    }

    // Multipart File Upload
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    // Cap at 1.5MB so serverless data-URI fallback stays compact and fast
    const MAX_SIZE = 1.5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: 'Avatar image must be 1.5MB or smaller.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Strictly validate actual binary header (blocks SVG XSS and non-image payloads)
    const format = detectSafeImageFormat(buffer);
    if (!format) {
      return NextResponse.json(
        { success: false, error: 'Only PNG, JPEG, WebP, and GIF images are allowed.' },
        { status: 400 }
      );
    }

    // Store as durable data URI in PostgreSQL (works identically on Vercel Serverless and local dev)
    const avatarDataUri = `data:${format.mime};base64,${buffer.toString('base64')}`;

    await Database.query('UPDATE users SET avatar_url = $1 WHERE id = $2', [
      avatarDataUri,
      dbUser.id,
    ]);

    return NextResponse.json({
      success: true,
      avatarUrl: avatarDataUri,
    });
  } catch (error) {
    console.error('POST /api/me/avatar error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update avatar.' }, { status: 500 });
  }
}

// DELETE - Revert avatar to default (NULL)
export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const dbUser = await syncOrCreateUser(user);
    if (!dbUser) {
      return NextResponse.json({ success: false, error: 'User sync failed' }, { status: 500 });
    }

    // Clean up legacy local disk avatar if running in writable local environment
    const currentAvatar = dbUser.avatar_url;
    if (currentAvatar && currentAvatar.startsWith('/uploads/avatars/') && !process.env.VERCEL) {
      try {
        const safeBasename = path.basename(currentAvatar);
        const filePath = path.join(process.cwd(), 'public', 'uploads', 'avatars', safeBasename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (fileErr) {
        console.error('Failed to delete legacy local avatar file:', fileErr);
      }
    }

    await Database.query('UPDATE users SET avatar_url = NULL WHERE id = $1', [dbUser.id]);

    return NextResponse.json({ success: true, avatarUrl: null });
  } catch (error) {
    console.error('DELETE /api/me/avatar error:', error);
    return NextResponse.json({ success: false, error: 'Failed to reset avatar.' }, { status: 500 });
  }
}
