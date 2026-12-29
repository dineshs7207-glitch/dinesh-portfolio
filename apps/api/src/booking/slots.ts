export interface Hours {
  /** 0 is Sunday. */
  days: number[];
  /** Minutes after midnight, on the owner's clock. */
  opens: number;
  closes: number;
  minutes: number;
  zone: string;
}
export type Busy = [from: number, to: number][];

/** How far ahead somebody can book, and how much warning the owner gets. */
export const DAYS_AHEAD = 21;
export const NOTICE = 4 * 3_600_000;
const DAY = 86_400_000;

/** What a clock in that zone shows, written as if it were UTC. */
function clock(time: number, zone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(time);
  const get = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
}

/** The moment at which a clock in that zone shows this. Asked twice, because the clock may change between the guess and the answer. */
function moment(shown: number, zone: string) {
  const guess = shown - (clock(shown, zone) - shown);
  return shown - (clock(guess, zone) - guess);
}

/** Every start that is inside the owner's hours, far enough away, and free. */
export function freeTimes({ days, opens, closes, minutes, zone }: Hours, busy: Busy, now = Date.now()): number[] {
  const today = Math.floor(clock(now, zone) / DAY) * DAY;
  const length = minutes * 60_000;
  const times: number[] = [];
  for (let day = 0; day <= DAYS_AHEAD; day++) {
    const date = today + day * DAY;
    if (!days.includes(new Date(date).getUTCDay())) continue;
    for (let at = opens; at + minutes <= closes; at += minutes) {
      const start = moment(date + at * 60_000, zone);
      if (start >= now + NOTICE && !busy.some(([from, to]) => start < to && start + length > from)) times.push(start);
    }
  }
  return times;
}
