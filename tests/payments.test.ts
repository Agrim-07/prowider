import './guard';
import assert from 'node:assert/strict';
import { pool } from '../src/lib/db';
import { handleWebhook, sign, subscribe } from '../src/lib/payments';

const used = async () => (await pool.query('SELECT used FROM quota_usage WHERE provider_id=1')).rows[0].used;
const make = (paymentId: number, type = 'payment.success') => JSON.stringify({ eventId: `${type}-${paymentId}`, paymentId, type });
const send = (b: string) => handleWebhook(b, sign(b));

const before = await used();
assert.equal((await handleWebhook(make(await subscribe(1)), 'bad')).code, 401);
assert.equal((await send(make(await subscribe(1), 'payment.failed'))).outcome, 'FAILED');
assert.equal(await used(), before);
const body = make(await subscribe(1));
const results = await Promise.all(Array.from({ length: 5 }, () => send(body)));
assert.equal(results.filter((r) => r.outcome === 'ACTIVATED').length, 1);
assert.equal(await used(), 0);
await pool.query('UPDATE quota_usage SET used=3 WHERE provider_id=1');
assert.equal((await send(body)).outcome, 'DUPLICATE');
assert.equal(await used(), 3);
console.log('PASS signature, failure, duplicate and single quota reset');
await pool.end();
