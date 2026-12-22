import { getDashboard } from '../../../lib/dashboard';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const s = new URL(req.url).searchParams;
  const int = (k: string, d: number, max: number) => Math.min(Math.max(Math.trunc(Number(s.get(k))) || d, d), max);
  try {
    return Response.json(await getDashboard({ q: (s.get('q') ?? '').slice(0, 100), service: int('service', 0, 3),
      provider: int('provider', 0, 1000), page: int('page', 1, 10000) }));
  } catch (e) { console.error(e); return Response.json({ error: 'Unavailable' }, { status: 500 }); }
}
