import { adminCookie, API, visitorOf } from '@/lib/api';
import type { NextRequest } from 'next/server';

/** Somebody opened the portfolio, or is still reading it. The owner looking at their own site is not a visitor. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const path = ((await params).path ?? []).join('/');
  if (path && path !== 'beat') return Response.json({ message: 'Not found' }, { status: 404 });
  if (adminCookie(request.headers)) return Response.json({});
  try {
    const response = await fetch(`${API}/visits${path && '/beat'}`, {
      method: 'POST', cache: 'no-store', body: (await request.text()).slice(0, 1500), signal: AbortSignal.timeout(5000),
      headers: { 'content-type': 'application/json', 'x-visitor': visitorOf(request.headers), 'user-agent': request.headers.get('user-agent') ?? '' },
    });
    return new Response(response.status === 204 ? null : response.body, { status: response.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  } catch {
    return Response.json({});
  }
}
