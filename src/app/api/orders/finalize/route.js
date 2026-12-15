import { NextResponse } from 'next/server';
import { Database } from '@/lib/db';
import { requireAdminCapability } from '@/lib/auth/adminGuard';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const guard = await requireAdminCapability('orders');
    if (!guard.ok) return guard.response;

    const body = await req.json().catch(() => ({}));
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ success: false, error: 'Order ID is required' }, { status: 400 });
    }

    const updated = await Database.queryOne(
      `UPDATE orders
       SET status = 'Paid'
       WHERE order_id = $1 OR id::text = $1
       RETURNING id, order_id, status`,
      [String(orderId)]
    );

    if (!updated) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Order marked as Paid successfully.' });
  } catch (error) {
    console.error('Failed to finalize order in PostgreSQL:', error);
    return NextResponse.json({ success: false, error: 'Failed to finalize order' }, { status: 500 });
  }
}
