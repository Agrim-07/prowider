import { NextResponse, type NextRequest } from 'next/server';
// Lead data holds phone numbers. Basic auth, any username; closed if no password is set.
export const config = { matcher: ['/dashboard/:path*', '/api/dashboard', '/test-tools', '/api/test-tools', '/api/subscribe'] };
export function proxy(req: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  let given = '';
  try { given = atob(req.headers.get('authorization')?.split(' ')[1] ?? '').split(':').slice(1).join(':'); } catch {}
  if (password && given === password) return NextResponse.next();
  return new NextResponse('Sign in required', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Prowider"' } });
}
