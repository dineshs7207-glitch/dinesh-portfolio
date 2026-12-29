import { API, visitorOf } from '@/lib/api';
import type { NextRequest } from 'next/server';

const say = (message: string, status: number) => Response.json({ message }, { status, headers: { 'cache-control': 'no-store' } });

async function forward(request: NextRequest) {
  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) return say('This has to come from the site itself.', 403);
  }
  try {
    const response = await fetch(`${API}/booking`, {
      method: request.method, cache: 'no-store', body: request.method === 'POST' ? (await request.text()).slice(0, 8000) : undefined, signal: AbortSignal.timeout(30_000),
      headers: { ...(request.method === 'POST' && { 'content-type': 'application/json' }), 'x-visitor': visitorOf(request.headers) },
    });
    return new Response(response.body, { status: response.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  } catch {
    return say('The calendar did not answer. Please try again.', 502);
  }
}

/** The times that are free, and booking one of them. */
export { forward as GET, forward as POST };
