import { derive, refill } from './derive';
import { headlineNumbers, jobs } from './facts';

/** Chance that can be repeated: the server and the browser draw the same with the same seed. */
export function diceFrom(seed: number) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** The same things in another order for every seed. 0 leaves them as they are. */
export function mixed<T>(list: readonly T[], seed: number): T[] {
  const out = [...list];
  if (!seed) return out;
  const dice = diceFrom(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(dice() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The big numbers, and the results of every job that are not among them yet. The home page shows four of these. */
export const numbersToShow: [value: string, label: string][] = [];
derive(() => {
  const all = [...headlineNumbers];
  for (const [value, label] of jobs.flatMap(({ metrics }) => metrics)) {
    if (value.length < 7 && !all.some(([known]) => known === value)) all.push([value, label]); // a longer one does not fit when it is this big
  }
  refill(numbersToShow, all);
});
