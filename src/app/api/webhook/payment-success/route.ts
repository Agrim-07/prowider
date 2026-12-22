import { handleWebhook } from '../../../../lib/payments';
// Also receives payment.failed events. Public; trust comes from the signature.
export async function POST(req: Request) {
  try {
    const { code, outcome } = await handleWebhook(await req.text(), req.headers.get('x-signature') ?? '');
    return Response.json({ outcome }, { status: code });
  } catch (e) { console.error(e); return Response.json({ error: 'Failed' }, { status: 500 }); }
}
