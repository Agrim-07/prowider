import './guard';
// Wipes enquiry data and toggles providers. Throwaway database only.
import assert from 'node:assert/strict';
import { pool } from '../src/lib/db';
import { createEnquiry } from '../src/lib/enquiry';

let n = 0;
const lead = (serviceId: number) => createEnquiry({ name: 'Test', mobile: String(8100000000 + n++), city: 'Test', serviceId, description: 'Rule test' });
const reset = () => pool.query('TRUNCATE enquiries, quota_usage, rotation_state CASCADE; UPDATE providers SET active=true');
const picks = async (service: number, times: number) => {
  const out: string[] = [];
  for (let i = 0; i < times; i++) { const r = await lead(service); out.push(r.status === 'ALLOCATED' ? r.providers.join() : r.status); }
  return out;
};

await reset();
assert.deepEqual(await picks(1, 4), ['1,2,3', '1,4,2', '1,3,4', '1,2,3']);
await reset();
assert.deepEqual(await picks(2, 3), ['5,6,7', '5,8,6', '5,7,8']);
await reset();
assert.deepEqual(await picks(3, 7), ['1,4,2', '1,4,3', '1,4,5', '1,4,6', '1,4,7', '1,4,8', '1,4,2']);
console.log('PASS rotation order for all services');

await reset();
await pool.query('UPDATE providers SET active=false WHERE id=3');
assert.deepEqual(await picks(1, 2), ['1,2,4', '1,2,4']);
await pool.query('UPDATE providers SET active=false WHERE id=1');
assert.deepEqual(await picks(1, 1), ['PENDING']);
const { rows } = await pool.query(`SELECT pending_reason, (SELECT count(*)::int FROM assignments a WHERE a.enquiry_id=e.id) n
  FROM enquiries e WHERE status='PENDING'`);
assert.equal(rows[0].n, 0);
assert.match(rows[0].pending_reason, /Mandatory provider unavailable: 1/);
await reset();
console.log('PASS inactive providers skipped; inactive mandatory gives pending');
await pool.end();
