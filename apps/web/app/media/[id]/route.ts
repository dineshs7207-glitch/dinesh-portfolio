import { API } from '@/lib/api';

/** A picture the owner added in the admin. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response('Not found', { status: 404 });
  try {
    const response = await fetch(`${API}/media/${id}`, { cache: 'no-store' });
    if (!response.ok) return new Response('Not found', { status: 404 });
    return new Response(response.body, {
      headers: { 'content-type': response.headers.get('content-type')!, 'cache-control': 'public, max-age=31536000, immutable', 'content-security-policy': "default-src 'none'" },
    });
  } catch {
    return new Response('Try again later', { status: 502 });
  }
}
