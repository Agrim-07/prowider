import { randomInt, randomUUID } from 'node:crypto';
import { allocate } from '../../../lib/allocation';
import { pool } from '../../../lib/db';
import { getDashboard } from '../../../lib/dashboard';
import { createEnquiry } from '../../../lib/enquiry';
import { deliver } from '../../../lib/notify';
import { handleWebhook, sign, subscribe } from '../../../lib/payments';

const rows = async (sql: string) => (await pool.query(sql)).rows;
const pendingSql = `SELECT id, service_id, pending_reason FROM enquiries WHERE status='PENDING' ORDER BY id LIMIT 100`;

async function run(action: string, providerId: number) {
  if (action === 'retryNotify') return deliver();
  const failNotify = action === 'failNotify';
  const n = { failNotify: 1, lead1: 1, lead10: 10, lead20: 20 }[action];
  if (n) {
    const results = await Promise.all(Array.from({ length: n }, () => createEnquiry({
      name: 'TEST lead', mobile: `6${randomInt(1e9).toString().padStart(9, '0')}`, city: 'Test City',
      serviceId: randomInt(1, 4), description: 'Synthetic test enquiry' }, failNotify)));
    return { allocated: results.filter((r) => r.status === 'ALLOCATED').length, results };
  }
  if (['success', 'failed', 'duplicate', 'invalid'].includes(action)) {
    const paymentId = await subscribe(providerId);
    const body = JSON.stringify({ eventId: randomUUID(), paymentId, type: action === 'failed' ? 'payment.failed' : 'payment.success' });
    const send = () => handleWebhook(body, action === 'invalid' ? 'wrong' : sign(body));
    const deliveries = action === 'duplicate' ? [await send(), await send()] : [await send()];
    return { paymentId, deliveries, payment: (await pool.query('SELECT status FROM payments WHERE id=$1', [paymentId])).rows[0] };
  }
  if (action === 'quotas') return (await getDashboard({ q: '', service: 0, provider: 0, page: 1 })).providers;
  if (action === 'pending') return rows(pendingSql);
  if (action === 'retry') {
    const results = [];
    for (const p of await rows(pendingSql)) results.push({ id: p.id, ...(await allocate(p.id)) });
    await deliver();
    return results;
  }
  if (action === 'failures') return rows(`SELECT enquiry_id, provider_id, status FROM notifications WHERE status<>'SENT' ORDER BY 1,2 LIMIT 100`);
  throw new Error('Unknown action');
}

export async function POST(req: Request) {
  // JSON only, so another site cannot post here with the browser's saved login
  if (!req.headers.get('content-type')?.startsWith('application/json')) return Response.json({ error: 'JSON required' }, { status: 415 });
  try {
    const { action, providerId } = await req.json();
    return Response.json({ action, result: await run(String(action), Number(providerId) || 1) });
  } catch (e) { console.error(e); return Response.json({ error: 'Operation failed' }, { status: 400 }); }
}
