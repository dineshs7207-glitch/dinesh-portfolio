/** The address that shows a Google Calendar booking page inside this site. Google allows it only with `gv=true`, and other booking pages may not allow it at all, so those open in a new tab. */
export function bookingFrame(link = ''): string | undefined {
  let address: URL;
  try {
    address = new URL(link);
  } catch {
    return;
  }
  const google = address.hostname === 'calendar.app.google' || (address.hostname === 'calendar.google.com' && address.pathname.includes('/appointments/'));
  if (address.protocol !== 'https:' || !google) return;
  address.searchParams.set('gv', 'true');
  return address.href;
}

export interface Free { minutes: number; times: string[] }
export interface Booked { start: string; minutes: number; meet?: string }
/** Somebody else was faster: the visitor has to pick again. */
export class Taken extends Error {}

/** His free times, or nothing when he has not connected his calendar or it does not answer. */
export async function freeTimes(): Promise<Free | undefined> {
  const response = await fetch('/api/booking', { signal: AbortSignal.timeout(12_000) }).catch(() => undefined);
  if (!response?.ok) return;
  const answer = (await response.json().catch(() => ({}))) as Partial<Free> & { connected?: boolean };
  return answer.connected && answer.times ? { minutes: answer.minutes!, times: answer.times } : undefined;
}

export async function book(wish: { id: string; start: string; name: string; email: string; note: string }): Promise<Booked> {
  const response = await fetch('/api/booking', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(wish) }).catch(() => undefined);
  if (!response) throw new Error('No connection. Check your internet and try again.');
  const answer = (await response.json().catch(() => ({}))) as Booked & { message?: string | string[] };
  if (response.ok) return answer;
  const message = [answer.message].flat()[0] ?? 'That did not work. Please try again.';
  throw response.status === 409 ? new Taken(message) : new Error(message);
}

/** The day on the visitor's own clock, as 2027-01-05. */
export const dayOf = (time: Date) => `${time.getFullYear()}-${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`;
export const clockOf = (time: Date) => time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

/** Whole weeks, from the one with the first free day to the one with the last. */
export function weeksOf(first: Date, last: Date): Date[] {
  const day = new Date(first.getFullYear(), first.getMonth(), first.getDate() - first.getDay());
  const days: Date[] = [];
  while (day <= last || days.length % 7) {
    days.push(new Date(day));
    day.setDate(day.getDate() + 1);
  }
  return days;
}
