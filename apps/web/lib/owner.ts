import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { State } from './admin';
import { adminCookie, API } from './api';

export async function signInState(): Promise<State | undefined> {
  try {
    const response = await fetch(`${API}/admin/state`, { cache: 'no-store', headers: { cookie: adminCookie(await headers()) ?? '' }, signal: AbortSignal.timeout(4000) });
    return response.ok ? ((await response.json()) as State) : undefined;
  } catch {
    return undefined;
  }
}

/** Nobody else gets to see even the empty pages. What is in them is guarded by the API. */
export async function ownerOnly() {
  const state = await signInState();
  if (!state?.signedIn) redirect('/adminlogin');
  return state;
}
