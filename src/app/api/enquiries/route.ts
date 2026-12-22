import { createEnquiry, enquirySchema } from '../../../lib/enquiry';

export async function POST(req: Request) {
  const parsed = enquirySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ errors: parsed.error.flatten() }, { status: 400 });
  try {
    const result = await createEnquiry(parsed.data);
    if (result.status === 'DUPLICATE')
      return Response.json({ error: 'You already sent an enquiry for this service.' }, { status: 409 });
    // Do not expose provider assignments or internal reasons to the public
    return Response.json({ status: result.status }, { status: result.status === 'ALLOCATED' ? 201 : 202 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Something went wrong.' }, { status: 500 });
  }
}
