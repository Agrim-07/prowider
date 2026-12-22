import './guard';
import assert from 'node:assert/strict';
import { pool } from '../src/lib/db';
import { createEnquiry } from '../src/lib/enquiry';
import { deliver } from '../src/lib/notify';

const count = async (t: string) => (await pool.query(`SELECT count(*)::int n FROM ${t}`)).rows[0].n;
await pool.query('TRUNCATE enquiries, quota_usage, rotation_state CASCADE');
const r = await createEnquiry({ name: 'Test', mobile: '7000000000', city: 'Test', serviceId: 1, description: 'Notify test' }, true);
assert.equal(r.status, 'ALLOCATED');
assert.equal(await count("notifications WHERE status='FAILED'"), 3);
const [a, b] = await Promise.all([deliver(), deliver()]);
assert.equal(a.sent + b.sent, 3);
assert.equal(await count('assignments'), 3);
assert.equal(await count('notification_attempts'), 6);
console.log('PASS failure recorded, retried once, no duplicate assignments');
await pool.end();
