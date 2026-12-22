import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { pool, transaction } from './db';

const event = z.object({ eventId: z.string().min(1).max(100), paymentId: z.number().int().positive().max(2147483647),
  type: z.enum(['payment.success', 'payment.failed']) });

export function sign(body: string) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) throw new Error('WEBHOOK_SECRET is not set');
  return createHmac('sha256', secret).update(body).digest('hex');
}

export async function subscribe(providerId: number): Promise<number> {
  const r = await pool.query('INSERT INTO payments (provider_id) VALUES ($1) RETURNING id', [providerId]);
  return r.rows[0].id;
}

export async function handleWebhook(body: string, signature: string): Promise<{ code: number; outcome: string }> {
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { code: 401, outcome: 'INVALID_SIGNATURE' };
  let json: unknown;
  try { json = JSON.parse(body); } catch { return { code: 400, outcome: 'BAD_PAYLOAD' }; }
  const parsed = event.safeParse(json);
  if (!parsed.success) return { code: 400, outcome: 'BAD_PAYLOAD' };
  const e = parsed.data;
  return transaction(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(1)'); // same lock as allocation: we change quota_usage
    const p = (await c.query('SELECT provider_id, status FROM payments WHERE id=$1', [e.paymentId])).rows[0];
    if (!p) return { code: 404, outcome: 'UNKNOWN_PAYMENT' };
    const fresh = await c.query(`INSERT INTO webhook_events (event_id, payment_id, type) VALUES ($1,$2,$3)
      ON CONFLICT DO NOTHING`, [e.eventId, e.paymentId, e.type]);
    if (!fresh.rowCount) return { code: 200, outcome: 'DUPLICATE' };
    let outcome = 'IGNORED'; // payment already settled
    if (p.status === 'PENDING') {
      const ok = e.type === 'payment.success';
      outcome = ok ? 'ACTIVATED' : 'FAILED';
      await c.query('UPDATE payments SET status=$2 WHERE id=$1', [e.paymentId, ok ? 'SUCCESS' : 'FAILED']);
      if (ok) {
        await c.query('UPDATE providers SET subscribed=true WHERE id=$1', [p.provider_id]);
        await c.query('UPDATE quota_usage SET used=0 WHERE provider_id=$1 AND period=$2',
          [p.provider_id, new Date().toISOString().slice(0, 7)]);
      }
    }
    await c.query('UPDATE webhook_events SET outcome=$2 WHERE event_id=$1', [e.eventId, outcome]);
    return { code: 200, outcome };
  });
}
