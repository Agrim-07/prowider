import { subscribe } from '../../../lib/payments';
export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return Response.json({ error: 'JSON required' }, { status: 415 });
  const id = (await req.json().catch(() => null))?.providerId;
  if (!Number.isInteger(id) || id < 1 || id > 8) return Response.json({ error: 'providerId must be 1-8' }, { status: 400 });
  try { return Response.json({ paymentId: await subscribe(id), status: 'PENDING' }, { status: 201 }); }
  catch (e) { console.error(e); return Response.json({ error: 'Failed' }, { status: 500 }); }
}
