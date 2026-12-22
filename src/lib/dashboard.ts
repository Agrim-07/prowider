import { transaction } from './db';

export const PAGE_SIZE = 10;
export type Provider = { id: number; name: string; active: boolean; quota: number; used: number; total: number; services: number[] };
export type Lead = { id: number; name: string; mobile: string; city: string; service: number; description: string; date: string; providers: number[] };
export type Dashboard = { providers: Provider[]; leads: Lead[]; count: number; enquiries: number; distributed: number };

export function getDashboard(f: { q: string; service: number; provider: number; page: number }): Promise<Dashboard> {
  return transaction(async (c) => {
    // One snapshot, so quotas and lead list always agree
    await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const providers = await c.query<Provider>(`SELECT p.id, p.name, p.active, p.monthly_quota AS quota,
      COALESCE(u.used,0) AS used,
      (SELECT count(*)::int FROM assignments a WHERE a.provider_id=p.id) AS total,
      ARRAY(SELECT service_id FROM provider_services s WHERE s.provider_id=p.id ORDER BY 1) AS services
      FROM providers p LEFT JOIN quota_usage u ON u.provider_id=p.id AND u.period=$1 ORDER BY p.id`,
      [new Date().toISOString().slice(0, 7)]);
    const where = `WHERE ($1='' OR strpos(lower(concat_ws(' ',e.name,e.mobile,e.city,e.description)), lower($1))>0)
      AND ($2=0 OR e.service_id=$2)
      AND EXISTS (SELECT 1 FROM assignments a WHERE a.enquiry_id=e.id AND ($3=0 OR a.provider_id=$3))`;
    const args = [f.q, f.service, f.provider];
    const count = await c.query(`SELECT count(*)::int AS n FROM enquiries e ${where}`, args);
    const leads = await c.query<Lead>(`SELECT e.id, e.name, e.mobile, e.city, e.service_id AS service, e.description,
      e.created_at AS date, ARRAY(SELECT provider_id FROM assignments a WHERE a.enquiry_id=e.id ORDER BY 1) AS providers
      FROM enquiries e ${where} ORDER BY e.id DESC LIMIT ${PAGE_SIZE} OFFSET $4`, [...args, (f.page - 1) * PAGE_SIZE]);
    const all = (await c.query(`SELECT count(*)::int AS enquiries, count(*) FILTER (WHERE status='ALLOCATED')::int AS distributed FROM enquiries`)).rows[0];
    return { ...all, providers: providers.rows, leads: leads.rows, count: count.rows[0].n };
  });
}
