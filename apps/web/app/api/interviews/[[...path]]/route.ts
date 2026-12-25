import type { NextRequest } from 'next/server';

/** The browser only talks to this route. The NestJS API stays on the private network. */
const API = process.env.API_URL ?? 'http://localhost:4000';
const ALLOWED: Record<string, RegExp> = { GET: /^((speech\/)?[0-9a-f-]{36}|speech\/thinking|speech\/line\/[a-z0-9-]{2,40}\.\d{1,2})$/, POST: /^([0-9a-f-]{36}\/questions)?$/ };

type Context = { params: Promise<{ path?: string[] }> };

async function forward(request: NextRequest, { params }: Context) {
  const path = ((await params).path ?? []).join('/');
  if (!ALLOWED[request.method].test(path)) return Response.json({ message: 'Not found' }, { status: 404 });

  // The last address is the one our own proxy added; earlier ones can be made up by the caller.
  const visitor = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
  try {
    const response = await fetch(`${API}/api/v1/interviews${path && `/${path}`}`, {
      method: request.method,
      headers: { 'content-type': 'application/json', 'x-visitor': visitor },
      body: request.method === 'POST' ? (await request.text()).slice(0, 5000) || undefined : undefined,
      signal: request.signal,
      cache: 'no-store',
    });
    return new Response(response.body, {
      status: response.status,
      headers: {
        'content-type': response.headers.get('content-type') ?? 'application/json',
        'cache-control': 'no-store, no-transform',
        'x-accel-buffering': 'no',
      },
    });
  } catch {
    return Response.json({ message: "I can't answer right now. Please try again in a minute." }, { status: 502 });
  }
}

export { forward as GET, forward as POST };
