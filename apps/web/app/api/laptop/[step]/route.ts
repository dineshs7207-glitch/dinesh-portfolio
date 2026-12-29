import { API, visitorOf } from '@/lib/api';
import type { NextRequest } from 'next/server';

const STEPS = ['pair', 'next', 'screen', 'bye'];
const MOST = 4 * 1024 * 1024;

/** The way in for the app on the owner's laptop (apps/laptop). It has a key of its own and no cookie, and the API checks that key. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ step: string }> }) {
  const say = (message: string, status: number) => Response.json({ message }, { status, headers: { 'cache-control': 'no-store' } });
  const { step } = await params;
  if (!STEPS.includes(step)) return say('Not found', 404);
  // A browser always says where it comes from. The app doesn't, so no website can use this.
  if (request.headers.has('origin')) return say('This is only for the app.', 403);
  const key = request.headers.get('authorization');
  if (step !== 'pair' && !key) return say('This laptop is not connected to the admin.', 401);
  if (Number(request.headers.get('content-length') ?? 0) > MOST) return say('That is too large.', 413);
  const body = await request.arrayBuffer();
  if (body.byteLength > MOST) return say('That is too large.', 413);
  try {
    const response = await fetch(`${API}/laptop/${step}`, {
      method: 'POST', cache: 'no-store', body, signal: request.signal,
      headers: { 'content-type': step === 'screen' ? 'image/jpeg' : 'application/json', 'x-visitor': visitorOf(request.headers), ...(key && { authorization: key }) },
    });
    return new Response(response.body, { status: response.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store, no-transform' } });
  } catch {
    return say('The server is not answering. Try again in a minute.', 502);
  }
}
