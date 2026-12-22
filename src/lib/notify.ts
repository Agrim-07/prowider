import { transaction } from './db';

// Simulated sender: no real email leaves the system. Replace this to integrate a provider.
async function send(providerId: number, fail: boolean) {
  if (fail) throw new Error(`Simulated delivery failure for provider ${providerId}`);
}

/** Sends everything not yet SENT (up to 50). SKIP LOCKED stops parallel retries sending twice. */
export function deliver(fail = false, enquiryId: number | null = null) {
  return transaction(async (c) => {
    const { rows } = await c.query(`SELECT enquiry_id, provider_id FROM notifications
      WHERE status <> 'SENT' AND ($1::int IS NULL OR enquiry_id=$1)
      ORDER BY 1,2 LIMIT 50 FOR UPDATE SKIP LOCKED`, [enquiryId]);
    let sent = 0;
    for (const n of rows) {
      let error: string | null = null;
      try { await send(n.provider_id, fail); sent++; } catch (e) { error = (e as Error).message; }
      await c.query('INSERT INTO notification_attempts (enquiry_id, provider_id, error) VALUES ($1,$2,$3)', [n.enquiry_id, n.provider_id, error]);
      await c.query('UPDATE notifications SET status=$3 WHERE enquiry_id=$1 AND provider_id=$2', [n.enquiry_id, n.provider_id, error ? 'FAILED' : 'SENT']);
    }
    return { sent, failed: rows.length - sent };
  });
}
