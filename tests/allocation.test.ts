import './guard';
// WARNING: wipes enquiry data. Use a throwaway database.
import assert from 'node:assert/strict';
import { pool } from '../src/lib/db';
import { createEnquiry } from '../src/lib/enquiry';

const q = async (sql: string) => (await pool.query(sql)).rows;
const lead = (mobile: number, serviceId: number) =>
  createEnquiry({ name: 'Test User', mobile: String(mobile), city: 'Test City', serviceId, description: 'Test enquiry' });
await q('TRUNCATE enquiries, quota_usage, rotation_state CASCADE');

const dup = await Promise.all(Array.from({ length: 5 }, () => lead(9999999999, 1)));
assert.equal(dup.filter((r) => r.status === 'DUPLICATE').length, 4);
assert.equal((await lead(9999999999, 2)).status, 'ALLOCATED');
console.log('PASS duplicates and cross-service');

const many = await Promise.all(Array.from({ length: 20 }, (_, i) => lead(9000000000 + i, (i % 3) + 1)));
assert.equal((await q(`SELECT 1 FROM enquiries e LEFT JOIN assignments a ON a.enquiry_id=e.id GROUP BY e.id
  HAVING count(a.provider_id) <> CASE e.status WHEN 'ALLOCATED' THEN 3 ELSE 0 END`)).length, 0);
assert.equal((await q('SELECT 1 FROM quota_usage WHERE used > 10')).length, 0);
assert.equal((await q(`SELECT 1 FROM quota_usage u WHERE used <>
  (SELECT count(*) FROM assignments a WHERE a.provider_id=u.provider_id)`)).length, 0);
console.log('PASS 20 concurrent:', many.filter((r) => r.status === 'ALLOCATED').length, 'allocated,',
  many.filter((r) => r.status === 'PENDING').length, 'pending');
console.table(await q('SELECT provider_id, used FROM quota_usage ORDER BY 1'));
await pool.end();
