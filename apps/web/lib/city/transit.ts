import { mod, NX, NY, PT, WX, WY, X0, Y0 } from './grid';

/** Lines on pillars above the streets, once around the whole world. `along` 0: from west to east, 1: from south to north. */
export interface Line { along: 0 | 1; line: number; high: number; kind: 'rail' | 'road' }
export const LINES: Line[] = [
  { along: 0, line: 0, high: 5.4, kind: 'rail' }, { along: 0, line: 24, high: 5.4, kind: 'rail' }, { along: 0, line: 36, high: 5.4, kind: 'road' },
  { along: 1, line: 12, high: 9, kind: 'rail' }, { along: 1, line: 42, high: 9, kind: 'rail' }, { along: 1, line: 54, high: 9, kind: 'road' },
];
export const at = ({ along, line }: Line) => (along ? X0 + line * PT : Y0 + line * PT);
export const whole = ({ along }: Line) => (along ? WY : WX);
/** Every so many blocks there is a station. */
export const STOPS = [11, 12];
export const stops = ({ along, line }: Line, block: number) => mod(block, along ? NY : NX) % STOPS[along] === 5 && line !== 36 && line !== 54;

/** Which wagons, how long each of them is, how fast they go, and in which direction. */
export interface Train { line: number; way: 1 | -1; leg: number; from: number; parts: [string, number][] }
const many = (head: [string, number], wagon: [string, number], n: number, tail = head): [string, number][] => [head, ...Array.from({ length: n }, () => wagon), tail];
const coach: [string, number] = ['modern-passenger-train-coach', 5.6];
export const TRAINS: Train[] = [
  { line: 0, way: 1, leg: 22, from: 0, parts: many(['green-steam-locomotive', 4.4], coach, 3, coach) },
  { line: 0, way: -1, leg: 19, from: 0.4, parts: many(['indian-passenger-train', 9], coach, 2, coach) },
  { line: 0, way: 1, leg: 17, from: 0.55, parts: many(['commuter-electric-train', 6], ['commuter-electric-train', 6], 1) },
  { line: 1, way: 1, leg: 13, from: 0, parts: many(['blue-metro-train-car', 4.6], ['blue-metro-train-car', 4.6], 3) },
  { line: 1, way: -1, leg: 13, from: 0.3, parts: many(['silver-subway-train-car', 5], ['silver-subway-train-car', 5], 2) },
  { line: 1, way: 1, leg: 14, from: 0.5, parts: many(['vintage-subway-car', 4.6], ['vintage-subway-car', 4.6], 2) },
  { line: 1, way: -1, leg: 13, from: 0.75, parts: many(['commuter-electric-train', 6], ['commuter-electric-train', 6], 1) },
  { line: 3, way: 1, leg: 8, from: 0, parts: many(['high-speed-bullet-train', 9], coach, 4) },
  { line: 3, way: -1, leg: 8, from: 0.5, parts: many(['red-high-speed-train', 9], coach, 3) },
  { line: 4, way: 1, leg: 8, from: 0.2, parts: many(['electric-bullet-train', 7], coach, 4) },
  { line: 4, way: -1, leg: 8, from: 0.7, parts: many(['high-speed-bullet-train', 9], coach, 4) },
];
const ease = (t: number) => t * t * (3 - 2 * t);
/** Where the head of a train is: it waits at every station for a while. */
export function head({ line, way, leg, from }: Train, time: number) {
  const { along } = LINES[line];
  const step = STOPS[along] * PT;
  const legs = whole(LINES[line]) / step;
  const beat = time / leg + from * legs;
  const gone = Math.floor(beat) + ease(Math.min(1, mod(beat, 1) / 0.78));
  return 5.5 * PT + way * gone * step;
}

/** Runways: the middle, which way they lie, how long they are. */
export const RUNWAYS: { x: number; y: number; along: 0 | 1; long: number; name: string }[] = [
  { x: 82, y: -112, along: 0, long: 74, name: 'Airport New York' },
  { x: X0 + 25.5 * PT, y: Y0 + 30 * PT, along: 1, long: 110, name: 'Airport West' },
  { x: X0 + 40.5 * PT, y: Y0 + 30 * PT, along: 1, long: 110, name: 'Airport East' },
];
/** Along, up and how steep, for one plane that lands, turns around and leaves again. `t` from 0 to 1. */
export function flight(t: number, long: number) {
  const s = (t - 0.5) * 2;
  const far = Math.sign(s) * Math.abs(s) ** 1.7 * 330;
  const up = Math.max(0, Math.abs(far) - long * 0.36);
  const height = up ** 1.45 * 0.075;
  return { far, height: Math.min(64, height), tip: height > 63 || !up ? 0 : Math.sign(far) * Math.min(0.32, up * 0.012) };
}
