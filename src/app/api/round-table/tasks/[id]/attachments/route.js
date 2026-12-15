import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth/session';
import { Database } from '@/lib/db';
import { getCrewMember, logActivity } from '@/lib/round-table';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

// Safe allowlist of non-executable, non-SVG document & image MIME types
const ALLOWED_ATTACHMENT_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024; // 4MB Vercel serverless safe limit

function sanitizeAttachmentFilename(rawName) {
  const base = path.basename(String(rawName || 'attachment').replace(/\\/g, '/'));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '');
  return (cleaned || 'attachment').slice(0, 120);
}

// POST - Upload file attachment (serverless-safe base64 data URI stored in Postgres)
export async function POST(req, { params }) {
  try {
    const { id } = await params;
    const taskId = parseInt(id, 10);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return NextResponse.json({ success: false, error: 'Invalid task ID' }, { status: 400 });
    }

    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const caller = await getCrewMember(user.id);
    if (!caller) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    const mimeType = String(file.type || '').toLowerCase();
    if (!ALLOWED_ATTACHMENT_MIMES.has(mimeType)) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Unsupported file type. Allowed: PNG, JPG, WebP, GIF, PDF, TXT, CSV, and Office documents (SVG/HTML/executables are blocked).',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_ATTACHMENT_BYTES) {
      return NextResponse.json({ success: false, error: 'File size exceeds 4MB limit' }, { status: 400 });
    }

    const safeFileName = sanitizeAttachmentFilename(file.name);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const dataUri = `data:${mimeType};base64,${buffer.toString('base64')}`;

    const attachmentRes = await Database.queryOne(
      `INSERT INTO crew_attachments (task_id, uploaded_by, file_name, file_path, file_size, mime_type)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, created_at`,
      [taskId, caller.id, safeFileName, dataUri, buffer.length, mimeType]
    );

    const task = await Database.queryOne('SELECT title FROM crew_tasks WHERE id = $1', [taskId]);
    await logActivity(caller.id, 'attachment_uploaded', 'task', taskId, { taskTitle: task?.title });

    return NextResponse.json({
      success: true,
      attachment: {
        id: attachmentRes.id,
        file_name: safeFileName,
        file_path: dataUri,
        file_size: buffer.length,
        mime_type: mimeType,
        created_at: attachmentRes.created_at,
        uploader_name: caller.fullName,
      },
    });
  } catch (error) {
    console.error('POST /api/round-table/tasks/[id]/attachments error:', error);
    return NextResponse.json({ success: false, error: 'Failed to upload attachment' }, { status: 500 });
  }
}

// DELETE - Remove file attachment
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    const taskId = parseInt(id, 10);
    const { searchParams } = new URL(req.url);
    const attachmentId = parseInt(searchParams.get('attachmentId'), 10);
    if (!Number.isInteger(taskId) || !Number.isInteger(attachmentId)) {
      return NextResponse.json({ success: false, error: 'Valid task ID and attachment ID are required' }, { status: 400 });
    }

    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const caller = await getCrewMember(user.id);
    if (!caller) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const attachment = await Database.queryOne(
      'SELECT * FROM crew_attachments WHERE id = $1 AND task_id = $2',
      [attachmentId, taskId]
    );
    if (!attachment) {
      return NextResponse.json({ success: false, error: 'Attachment not found' }, { status: 404 });
    }

    if (
      attachment.uploaded_by !== caller.id &&
      caller.role !== 'admin' &&
      caller.role !== 'lead' &&
      !caller.isSuperadmin
    ) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    // Legacy local file cleanup only when path is strictly contained within public/uploads/crew
    if (typeof attachment.file_path === 'string' && attachment.file_path.startsWith('/uploads/crew/')) {
      const uploadRoot = path.resolve(process.cwd(), 'public', 'uploads', 'crew');
      const resolvedPath = path.resolve(process.cwd(), 'public', attachment.file_path.replace(/^\/+/, ''));
      if (resolvedPath.startsWith(uploadRoot + path.sep) && fs.existsSync(resolvedPath)) {
        try {
          fs.unlinkSync(resolvedPath);
        } catch (unlinkErr) {
          console.warn('Could not unlink legacy local attachment:', unlinkErr.message);
        }
      }
    }

    await Database.query('DELETE FROM crew_attachments WHERE id = $1 AND task_id = $2', [attachmentId, taskId]);

    const task = await Database.queryOne('SELECT title FROM crew_tasks WHERE id = $1', [taskId]);
    await logActivity(caller.id, 'attachment_deleted', 'task', taskId, { taskTitle: task?.title });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/round-table/tasks/[id]/attachments error:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete attachment' }, { status: 500 });
  }
}
