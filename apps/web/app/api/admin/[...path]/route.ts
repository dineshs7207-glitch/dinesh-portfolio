import { adminCookie, API, visitorOf } from '@/lib/api';
import type { NextRequest } from 'next/server';

const MOST = 6 * 1024 * 1024;
const ID = '[\\w-]{1,1400}';
const ALLOWED: Record<string, RegExp> = {
  GET: new RegExp(`^(state|content|security|booking|ziva|ziva/jobs|city|office|office/weather|vault|computers|computers/screen|computers/browser/screen|visits(/[0-9a-f-]{36})?)$`),
  POST: /^(setup|sign-in|sign-out|sign-out-others|passcode|passkey|passkey\/options|passkeys|passkeys\/options|content\/restore|media|ziva\/(wake|say|speak|report)|office\/ask|city\/(offices|ads)|office\/needs\/\d{1,18}|computers\/(code|open|open\/passkey|close|do|browser\/(do|close|wipe))|vault(\/(open|close|start-over|faces?|faces?\/options))?)$/,
  PUT: /^(content\/[a-z]+|ziva|mailer|booking|vault\/(items|passcode))$/,
  DELETE: new RegExp(`^(content/[a-z]+|mailer|booking|(vault/items|computers/laptops|city/offices|city/ads)/[0-9a-f-]{36}|passkeys/${ID}|ziva/messages|ziva/notes/\\d{1,18})$`),
};

/** Besides JSON: her voice, her answers as she gives them, and the screen of a computer. */
const PASSED = ['audio/wav', 'application/x-ndjson', 'image/jpeg'];

/** The owner's way to the API. The API itself checks who they are; this only lets through what the admin uses, and only from this site. */
async function forward(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const say = (message: string, status: number) => Response.json({ message }, { status, headers: { 'cache-control': 'no-store' } });
  const path = (await params).path.join('/');
  if (!ALLOWED[request.method].test(path)) return say('Not found', 404);

  if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) return say('This has to come from the site itself.', 403);
  }
  if (Number(request.headers.get('content-length') ?? 0) > MOST) return say('That picture is too large. Up to 6 MB is fine.', 413);
  const body = request.method === 'POST' || request.method === 'PUT' ? await request.arrayBuffer() : undefined;
  if (body && body.byteLength > MOST) return say('That picture is too large. Up to 6 MB is fine.', 413);
  try {
    const response = await fetch(`${API}/admin/${path}${request.nextUrl.search}`, {
      method: request.method, cache: 'no-store', body: body?.byteLength ? body : undefined, signal: request.signal,
      headers: {
        ...(body?.byteLength && { 'content-type': request.headers.get('content-type') ?? 'application/json' }),
        'x-visitor': visitorOf(request.headers), 'user-agent': request.headers.get('user-agent') ?? '', cookie: adminCookie(request.headers) ?? '',
      },
    });
    const type = response.headers.get('content-type')?.split(';')[0] ?? '';
    const headers = new Headers({ 'content-type': PASSED.includes(type) ? type : 'application/json', 'cache-control': 'no-store, no-transform' });
    for (const cookie of response.headers.getSetCookie()) headers.append('set-cookie', cookie);
    const picture = response.headers.get('x-picture');
    if (picture) headers.set('x-picture', picture);
    if (response.status === 204) return new Response(null, { status: 204, headers });
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return say('The server is not answering. Try again in a minute.', 502);
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as DELETE };
