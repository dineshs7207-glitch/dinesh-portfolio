/** Asks the server something as the owner. Signed out in the meantime: back to the login. */
export async function ask<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', body?: object | Blob): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      body: body instanceof Blob ? body : body && JSON.stringify(body),
      headers: body instanceof Blob ? { 'content-type': body.type } : body && { 'content-type': 'application/json' },
    });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  const answer = (await response.json().catch(() => ({}))) as T & { message?: string | string[] };
  // From the guard: the session is over. Any other 401 is a wrong passcode, and that is said on the page.
  if (response.status === 401 && answer.message === 'Please sign in again.' && location.pathname !== '/adminlogin') {
    location.assign('/adminlogin');
    return new Promise<T>(() => undefined);
  }
  if (!response.ok) throw new Error([answer.message].flat()[0] ?? 'That did not work. Please try again.');
  return answer;
}
export const problem = (error: unknown) => (error instanceof Error ? error.message : 'That did not work. Please try again.');

export interface State { ready: boolean; signedIn: boolean; passkeys: number }
export interface Visitor {
  id: string; at: string; seconds: number; source: string; label: string | null; device: string; browser: string; place: string; lat: number | null; lon: number | null; here: boolean; projects: string[];
}
type Count = { name: string; visits: number };
export interface Report {
  days: number; visits: number; people: number; seconds: number; today: number; here: number; before: number;
  perDay: { day: string; visits: number }[]; projects: Count[]; sources: Count[]; reached: Count[]; latest: Visitor[];
  places: { place: string; lat: number; lon: number; visits: number; here: boolean }[];
}
export interface Security {
  mailer: { address: string; to: string } | null;
  sessions: { device: string; place: string; since: string; seen: string; here: boolean }[];
  passkeys: { id: string; device: string; since: string; used: string | null }[];
  signIns: { id: number; ok: boolean; way: string; device: string; place: string; at: string }[];
}
export const report = (days: number) => ask<Report>(`visits?days=${days}&zone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`);

export const stay = (seconds: number) => (seconds < 60 ? `${seconds} s` : seconds < 3600 ? `${Math.floor(seconds / 60)} min ${seconds % 60} s` : `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`);
export const when = (at: string) => {
  const date = new Date(at);
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return date.toDateString() === new Date().toDateString() ? `today, ${time}` : `${date.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`;
};
/** "acme-recruiter", from a link, as somebody would write it. */
export const nameOf = (label: string) => label.replace(/-+/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
/** A name as it can stand in an address. */
export const slug = (name: string, most = 40) => name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, most).replace(/^-|-$/g, '');
