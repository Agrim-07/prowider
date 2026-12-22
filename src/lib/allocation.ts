import { transaction } from './db';

export type Result = { status: 'ALLOCATED'; providers: number[] } | { status: 'PENDING'; reason: string };
type Row = { id: number; mandatory: boolean; eligible: boolean };

/** Safe to call again for the same enquiry (used for retries). */
export function allocate(enquiryId: number): Promise<Result> {
  return transaction(async (c) => {
    // One global lock: quotas are shared across services, so per-service locks are not enough.
    // Released on COMMIT/ROLLBACK. Anything that changes quota_usage must take it too.
    await c.query('SELECT pg_advisory_xact_lock(1)');
    const enquiry = (await c.query('SELECT service_id, status FROM enquiries WHERE id=$1', [enquiryId])).rows[0];
    if (!enquiry) throw new Error('Enquiry not found');
    if (enquiry.status === 'ALLOCATED') {
      const a = await c.query('SELECT provider_id FROM assignments WHERE enquiry_id=$1 ORDER BY 1', [enquiryId]);
      return { status: 'ALLOCATED', providers: a.rows.map((r) => r.provider_id) };
    }
    const period = new Date().toISOString().slice(0, 7); // calendar month, UTC
    const { rows } = await c.query<Row>(
      `SELECT p.id, ps.mandatory, (p.active AND COALESCE(q.used,0) < p.monthly_quota) AS eligible
         FROM provider_services ps JOIN providers p ON p.id = ps.provider_id
         LEFT JOIN quota_usage q ON q.provider_id = p.id AND q.period = $2
        WHERE ps.service_id = $1 ORDER BY p.id`, [enquiry.service_id, period]);

    const pending = async (reason: string): Promise<Result> => {
      await c.query('UPDATE enquiries SET pending_reason=$2 WHERE id=$1', [enquiryId, reason]);
      return { status: 'PENDING', reason };
    };
    const mandatory = rows.filter((r) => r.mandatory);
    const blocked = mandatory.filter((r) => !r.eligible);
    if (blocked.length) return pending(`Mandatory provider unavailable: ${blocked.map((r) => r.id).join(', ')}`);

    const last: number = (await c.query('SELECT last_provider_id FROM rotation_state WHERE service_id=$1',
      [enquiry.service_id])).rows[0]?.last_provider_id ?? 0;
    const candidates = rows.filter((r) => !r.mandatory && r.eligible);
    const rotated = [...candidates.filter((r) => r.id > last), ...candidates.filter((r) => r.id <= last)];
    const need = 3 - mandatory.length;
    if (rotated.length < need) return pending('Not enough eligible providers');
    const picked = rotated.slice(0, need);
    const providers = [...mandatory, ...picked].map((r) => r.id);

    for (const id of providers) {
      await c.query('INSERT INTO assignments (enquiry_id, provider_id) VALUES ($1,$2)', [enquiryId, id]);
      await c.query(`INSERT INTO quota_usage VALUES ($1,$2,1)
        ON CONFLICT (provider_id, period) DO UPDATE SET used = quota_usage.used + 1`, [id, period]);
    }
    await c.query(`INSERT INTO rotation_state VALUES ($1,$2)
      ON CONFLICT (service_id) DO UPDATE SET last_provider_id = $2`, [enquiry.service_id, picked[picked.length - 1].id]);
    await c.query(`UPDATE enquiries SET status='ALLOCATED', pending_reason=NULL WHERE id=$1`, [enquiryId]);
    return { status: 'ALLOCATED', providers };
  });
}
