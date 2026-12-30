import type { Plan, Put } from './files';
import { mod, NX, NY, PT, WX, WY, X0, Y0 } from './grid';
import { CARTS, CIVIC, EVERYWHERE, EXTRA, FUN, NATURE, SHOPS, SITES, TRADES, VILLAS, type Crowd, POLICE, STANDS } from './kinds';
import { LINES, RUNWAYS, stops } from './transit';

export { mod, NX, NY, PT, WX, WY, X0, Y0 };
/** The landmarks of a city are drawn this much larger than its people. */
export const GRAND = 1.6;
/** A square of three by three blocks is shown or hidden as one. */
export const CHUNK = 3;

/** The nearest copy of `a` to `to`. */
export const nearX = (a: number, to: number) => a + Math.round((to - a) / WX) * WX;
export const nearY = (a: number, to: number) => a + Math.round((to - a) / WY) * WY;
export const middle = (i: number, j: number): [number, number] => [X0 + PT * (i + 0.5), Y0 + PT * (j + 0.5)];
/** Always the same chance for the same place. */
export function dice(a: number, b: number, c = 0) {
  let h = Math.imul(a + 374761, 668265263) ^ Math.imul(b + 1274126, 2147483647) ^ Math.imul(c + 97, 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export type Kind = 'newyork' | 'water' | 'pad' | 'street' | 'park' | 'wild' | 'field';
/** How the streets around the landmarks of a city look. `rise`: low, middle and tall houses. */
interface Style { name: string; country: string; x: number; y: number; rise: [number, number, number]; tall: number; paint: string[]; leaves: string[]; people: Crowd }
const GREEN = ['#9bdcb0', '#b6e6b8', '#84cfa6', '#c9ecbd'];
const BLOSSOM = ['#ffc4de', '#ffd6e8', '#f7abd0', '#b6e6b8'];
const AUTUMN = ['#ffbe8c', '#ffdc93', '#f7a08c', '#a9dcae'];
const PALM = ['#93d8b0', '#aee3b4', '#7fcda6', '#c1e8ae'];
export const cities = {
  hyderabad: { name: 'Hyderabad', country: 'India', x: 357.5, y: 97.5, rise: [5, 3, 2], tall: 1.05, paint: ['#faca97', '#fab29a', '#70cbcc', '#faa0bb', '#fadba2', '#98b2f4'], leaves: PALM, people: 'india' },
  london: { name: 'London', country: 'United Kingdom', x: 201.5, y: 253.5, rise: [6, 3, 1], tall: 0.9, paint: ['#e99a91', '#da8988', '#f1caa4', '#8eaae2', '#f3e6dc', '#edb09b'], leaves: GREEN, people: 'west' },
  amsterdam: { name: 'Amsterdam', country: 'Netherlands', x: 201.5, y: 409.5, rise: [9, 1, 0], tall: 0.85, paint: ['#f1988a', '#fab58f', '#7da0e5', '#fadb9c', '#ce8681', '#81c9c7'], leaves: GREEN, people: 'west' },
  sanfrancisco: { name: 'San Francisco', country: 'United States', x: -188.5, y: 253.5, rise: [5, 3, 2], tall: 1, paint: ['#faa79a', '#fadba2', '#91d3f9', '#fabcda', '#aae0ce', '#b7a7fd'], leaves: GREEN, people: 'west' },
  india: { name: 'India', country: 'Delhi, Agra, Amritsar, Mumbai', x: 357.5, y: 409.5, rise: [7, 3, 0], tall: 0.9, paint: ['#fab089', '#fa95ba', '#fad688', '#76ccc8', '#ec95ab', '#a2a7fd'], leaves: PALM, people: 'india' },
  berlin: { name: 'Berlin', country: 'Germany', x: 201.5, y: 97.5, rise: [6, 4, 1], tall: 0.9, paint: ['#fada91', '#84c1e9', '#f1a69a', '#98d3b9', '#b4a7f4', '#f4e5d8'], leaves: GREEN, people: 'west' },
  barcelona: { name: 'Barcelona', country: 'Spain', x: 201.5, y: -58.5, rise: [7, 3, 0], tall: 0.9, paint: ['#fabd8e', '#fa9e91', '#fadc9d', '#7dcadd', '#f4b3ce', '#f3e0c8'], leaves: PALM, people: 'west' },
  toronto: { name: 'Toronto', country: 'Canada', x: -188.5, y: 409.5, rise: [3, 4, 4], tall: 1.05, paint: ['#ed8d94', '#8ec2f1', '#9adad9', '#fac791', '#b6adfd', '#e7e9fd'], leaves: AUTUMN, people: 'west' },
  tokyo: { name: 'Tokyo', country: 'Japan', x: -188.5, y: 97.5, rise: [4, 5, 3], tall: 1, paint: ['#fa8dad', '#b495fd', '#76d1ee', '#fadc8a', '#faa7d8', '#9aa8fd'], leaves: BLOSSOM, people: 'east' },
  singapore: { name: 'Singapore', country: 'Singapore', x: 357.5, y: -58.5, rise: [3, 4, 4], tall: 1.1, paint: ['#7cd5c8', '#93cdfd', '#ade4b1', '#fad08f', '#bea7fd', '#fab0a8'], leaves: PALM, people: 'east' },
  hongkong: { name: 'Hong Kong', country: 'China', x: -344.5, y: -58.5, rise: [1, 4, 6], tall: 1.2, paint: ['#fa9e99', '#fac888', '#7dcce5', '#f4b3d2', '#a1b2fd', '#8edbc4'], leaves: GREEN, people: 'east' },
  sydney: { name: 'Sydney', country: 'Australia', x: -188.5, y: -58.5, rise: [4, 4, 2], tall: 0.95, paint: ['#87cbf4', '#fadd9d', '#fab09b', '#94dbce', '#f5eee8', '#adb2fd'], leaves: GREEN, people: 'west' },
  dubai: { name: 'Dubai', country: 'United Arab Emirates', x: 357.5, y: 253.5, rise: [2, 3, 6], tall: 1.3, paint: ['#fad3a5', '#85cdf0', '#fae4c6', '#7ed6d3', '#f4bd9a', '#b7cafd'], leaves: PALM, people: 'gulf' },
  shanghai: { name: 'Shanghai', country: 'China', x: -344.5, y: 253.5, rise: [2, 4, 5], tall: 1.2, paint: ['#fa97a6', '#be9efd', '#87d2f3', '#fad089', '#fab3ce', '#91decf'], leaves: BLOSSOM, people: 'east' },
  seoul: { name: 'Seoul', country: 'South Korea', x: -344.5, y: 409.5, rise: [3, 5, 3], tall: 1.05, paint: ['#faa9c9', '#9acbfd', '#abe4d8', '#fadb9a', '#c5b1fd', '#fabba4'], leaves: BLOSSOM, people: 'east' },
  shenzhen: { name: 'Shenzhen', country: 'China', x: -344.5, y: 97.5, rise: [2, 3, 6], tall: 1.25, paint: ['#7ddad1', '#91b2fd', '#cb9efd', '#fab193', '#fadf94', '#83d1f4'], leaves: PALM, people: 'east' },
  wonders: { name: 'World wonders', country: 'Paris, Rome, Giza, Rio, the Great Wall', x: 6.5, y: 253.5, rise: [7, 3, 0], tall: 0.85, paint: ['#f5e0c9', '#fabca5', '#adc8fd', '#fad699', '#f2c2d9', '#b7ded1'], leaves: GREEN, people: 'world' },
} satisfies Record<string, Style>;
export type City = keyof typeof cities;
export type Quarters = City | 'newyork';
export const cityNames = Object.keys(cities) as City[];
export const placeName = (id: Quarters) => (id === 'newyork' ? 'New York' : cities[id].name);
const newYork: Omit<Style, 'x' | 'y' | 'name' | 'country'> = { rise: [1, 1, 1], tall: 1, paint: ['#a49cf0', '#9cbcf2', '#eab39e', '#ecd0a0', '#a5cfe0', '#bda8f2', '#f0b3c4', '#8f98ee'], leaves: ['#9bdcb0', '#b6e6b8', '#d9c6f7', '#ffc4de'], people: 'world' };
export const styleOf = (city?: Quarters) => (city && city !== 'newyork' ? cities[city] : newYork);

/** As on the real globe, with New York in the middle. Eastwards: Europe, the Gulf and India, then around the edge East Asia, the Pacific and the west coast. From south to north. */
const COLUMNS: (City[] | undefined)[] = [
  ['hongkong', 'shenzhen', 'shanghai', 'seoul'], ['sydney', 'tokyo', 'sanfrancisco', 'toronto'], undefined, ['barcelona', 'berlin', 'london', 'amsterdam'], ['singapore', 'hyderabad', 'dubai', 'india'],
];
/** Which city a block belongs to, and how far it is from the corner of that city. */
export function cityAt(i: number, j: number): { city?: Quarters; a: number; b: number } {
  i = mod(i, NX);
  j = mod(j, NY);
  const row = Math.floor(j / 12);
  if (i >= 24 && i < 42) return { city: j < 24 ? 'newyork' : j < 36 ? 'wonders' : undefined, a: i - 27, b: j - row * 12 };
  const column = i < 12 ? 0 : i < 24 ? 1 : i < 54 ? 3 : 4;
  return { city: COLUMNS[column]![row], a: i - [0, 12, 0, 42, 54][column], b: j - row * 12 };
}
export const isBase = (i: number, j: number) => (j === 22 || j === 23) && i >= 26 && i < 40;
export const harbour = (i: number, j: number) => (j >= 4 && j < 7 ? (i === 24 || i === 25 ? 'west' : i === 40 || i === 41 ? 'east' : undefined) : undefined);
export function kindOf(i: number, j: number): Kind {
  i = mod(i, NX);
  j = mod(j, NY);
  if (i >= 24 && i < 42) {
    if (j >= 25 && j < 35 && (i === 24 || i === 25 || i === 26 || i >= 39)) return 'field';
    // The owner's base in the north, the two harbours on either side of the bay.
    if (j < 24 && (isBase(i, j) || harbour(i, j))) return 'field';
    if (j < 24) return i >= 26 && i < 40 && j >= 8 && j < 21 ? 'newyork' : i >= 36 && j < 4 ? 'field' : 'water';
    if (j >= 36) return 'wild';
  }
  if (i === 11 || i === 12) return 'water'; // The Pacific.
  const { a, b } = cityAt(i, j);
  if (a >= 2 && a < 10 && b >= 2 && b < 10) return 'pad';
  // Lakes and reservoirs lie in the corners, where four cities meet.
  const corner = (a < 2 || a >= 10) && (b < 2 || b >= 10);
  if (corner && (i < 24 || i >= 42) && (i < 9 || i > 14)) {
    const cx = i < 24 ? Math.floor((i + 2) / 12) : i >= 64 ? 0 : 10 + Math.floor((i - 40) / 12);
    if (dice(cx, Math.floor(mod(j + 2, NY) / 12), 5) < 0.62) return 'water';
  }
  if (a < 0 || a > 11) return dice(i, j, 9) < 0.45 ? 'water' : 'park';
  return dice(i, j, 2) < 0.24 ? 'park' : 'street';
}
const paved = (kind: Kind) => kind === 'street' || kind === 'park' || kind === 'newyork';
/** The streets over the water: two over each river next to New York, four over the Pacific. */
export const SPANS: { x: number; lines: number[] }[] = [{ x: 25, lines: [14, 20] }, { x: 41, lines: [14, 20] }, { x: 12, lines: [1, 13, 25, 37] }];
const spanOf = (line: number, at: number) => SPANS.find(({ x, lines }) => Math.abs(at - x) < 1.7 && lines.includes(mod(line, NY)));
export const bridged = (i: number, line: number) => { const at = mod(i, NX); return SPANS.some(({ x, lines }) => (at === x || at === x - 1) && lines.includes(mod(line, NY))); };
/** Whether there is a street along the left side of a block, or along its lower side. */
/** The lake in the park of New York: a path along its shore for whoever would walk into it. */
export function ashore(x: number, y: number): [number, number] {
  const [dx, dy] = [nearX(x, 41) - 41, nearY(y, 70.2) - 70.2];
  const off = (Math.abs(dx / 8.3) ** 4 + Math.abs(dy / 14.8) ** 4) ** 0.25;
  return off >= 1 ? [x, y] : off < 0.01 ? [x + 8.3, y] : [x + dx / off - dx, y + dy / off - dy];
}
/** The big park of New York, from its first to its last block. No street runs through it. */
const PARK = { i: 34, j: 12, wide: 3, deep: 7 };
export const inPark = (i: number, j: number) => { const [a, b] = [mod(i, NX) - PARK.i, mod(j, NY) - PARK.j]; return a >= 0 && a < PARK.wide && b >= 0 && b < PARK.deep; };
export const roadUp = (line: number, j: number) => !(inPark(line, j) && inPark(line - 1, j)) && (paved(kindOf(line, j)) || paved(kindOf(line - 1, j)));
export const roadAcross = (i: number, line: number) => !(inPark(i, line) && inPark(i, line - 1)) && (paved(kindOf(i, line)) || paved(kindOf(i, line - 1)) || bridged(i, line));
/** How high the street is: over a river it climbs onto the bridge. */
export function heightAcross(x: number, line: number) {
  const at = mod(x - X0, WX) / PT;
  const span = spanOf(line, at);
  if (!span) return 0;
  const t = Math.min(1, (1.6 - Math.abs(at - span.x)) / 0.8);
  return t <= 0 ? 0 : t * t * (3 - 2 * t) * 2;
}

/** Something that stands: what, where, how it is turned, its size and its colour. */
export interface Item { shape: string; x: number; y: number; z: number; turn: number; size: number; tall: number; paint?: string; /** Stands at this height, whatever the hills do. */ firm?: boolean }
export interface Own { id: string; name: string; kind: string; quarter: Quarters; slot: number }

/** The owner's home, in the middle of everything. */
export const HOME = { i: 32, j: 12, x: 0, y: 26, size: 0.8, tall: 1.12 };
/** Which block has something of its own on it: a mall, a station, a house of prayer, a villa behind its gate. */
export interface Special { model: string; city: Quarters; villa?: boolean }
let special: Map<string, Special> | undefined;
export function specials() {
  if (special) return special;
  const found = new Map<string, Special>();
  for (const city of ['newyork', ...cityNames] as Quarters[]) {
    const all = blocksOf(city);
    const wanted = [...EVERYWHERE.filter((name) => name !== 'base' || city !== 'newyork'), ...EXTRA[city]].sort((a, b) => Number(EVERYWHERE.includes(a)) - Number(EVERYWHERE.includes(b)));
    const step = Math.max(1, Math.min(2, (all.length - 20) / wanted.length));
    for (const [n, model] of wanted.entries()) { const spot = all[1 + Math.floor(n * step)]; if (spot) found.set(spot.join(), { model, city }); }
    if (city !== 'newyork') for (let n = 0; n < 7; n++) { const spot = all[all.length - 2 - n]; if (spot && !found.has(spot.join())) found.set(spot.join(), { model: VILLAS[(n + city.length) % VILLAS.length], city, villa: true }); }
  }
  return (special = found);
}
/** Streets that are being repaired, so nobody drives there. */
export const repaired = (along: 0 | 1, line: number, block: number) => dice(mod(line, along ? NX : NY) + along * 500, mod(block, along ? NY : NX), 55) < 0.022 && kindOf(along ? line : block, along ? block : line) === 'street';
/** The blocks of a city on which somebody can still build. The ones next to its landmarks come first. */
export const lots = (city: Quarters) => blocksOf(city).filter((spot) => !specials().has(spot.join()));
function blocksOf(city: Quarters): [number, number][] {
  const found: [number, number, number][] = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const at = cityAt(i, j);
    if (at.city !== city) continue;
    if (city === 'newyork' ? kindOf(i, j) !== 'newyork' || Math.abs(i - 32) < 4 && Math.abs(j - 10) < 4 || i === HOME.i && j === HOME.j || inPark(i, j) : kindOf(i, j) !== 'street') continue;
    found.push([i, j, city === 'newyork' ? Math.hypot(i - 32, j - 10) : Math.hypot(at.a - 5.5, at.b - 1)]);
  }
  return found.sort((a, b) => a[2] - b[2]).map(([i, j]) => [i, j]);
}
export function lotOf(own: Own): [number, number] {
  const all = lots(own.quarter);
  return all[own.slot % all.length];
}

type Plant = (dx: number, dy: number, size: number, n: number) => void;
/** Small houses and trees on the open grass between the landmarks. */
function green(plan: Plan, city: City, i: number, j: number, x: number, y: number, put: (shape: string, dx: number, dy: number, z?: number, size?: number, tall?: number, turn?: number, paint?: string) => void, tree: Plant) {
  const home = cities[city];
  for (const [n, [lx, ly, kind]] of plan.quarters[city].lawn.entries()) {
    const [dx, dy] = [home.x + lx * GRAND - x, home.y + ly * GRAND - y];
    if (Math.abs(dx) > PT / 2 || Math.abs(dy) > PT / 2) continue;
    if (!kind) { tree(dx, dy, 1.35, 400 + n * 5); continue; }
    const luck = dice(n, i * 7 + j, 77);
    const low = home.rise[0] >= 6;
    const shape = low ? ['T14', 'T15', 'T17', 'T18', 'T20', 'T21'][Math.floor(luck * 6)] : ['T08', 'T09', 'T19', 'T23', 'T24', 'T26', 'T27', 'T22'][Math.floor(luck * 8)];
    put(shape, dx, dy, 0.58, 1.12, 1.05 * home.tall, luck > 0.5 ? Math.PI / 2 : 0, home.paint[Math.floor(dice(n, i, 78) * home.paint.length)]);
  }
}
export interface Block { i: number; j: number; kind: Kind; city?: Quarters; items: Item[] }
type Put3 = (shape: string, dx: number, dy: number, z?: number, size?: number, tall?: number, turn?: number, paint?: string) => void;
/** The owner's own base, larger than all the others together: barracks, armour, a parade ground, an airfield, and the fleet in front of it. */
function base(i: number, j: number, put: Put3) {
  const [n, back] = [i - 26, j === 23];
  const up = Math.PI / 2;
  put('slab', 0, 0, 0.05, 1, 1, 0, n < 8 ? '#cfcadf' : '#c5c1dc');
  if (back) for (const s of [-3.9, 0, 3.9]) put('fence', s, 4.6, 0.2, 1.05, 1.4, up);
  if (!n || n === 13) for (const s of [-3.9, 0, 3.9]) put('fence', n ? 6.3 : -6.3, s, 0.2, 1.05, 1.4);
  if (!n) { put(back ? 'military-checkpoint' : 'low-poly-wooden-watchtower', back ? 0 : -3.6, back ? 0 : -3.6, 0.2, 1); if (!back) { put('concrete-bunker', 1.6, 2.4, 0.2); put('sandbag-wall-barricade', 1.6, -1.6, 0.2); put('sandbag-wall-barricade', 4, -1.6, 0.2); } }
  else if (n < 3) { put('military-barracks-building', 0, 3, 0.2, 1.2, 1.3); put('military-barracks-building', 0, -3, 0.2, 1.2, 1.3); }
  else if (n < 6) for (let row = 0; row < 3; row++) for (let k = 0; k < 3; k++) put([['low-poly-tank', 'wheeled-armored-personnel-carrier'], ['wheeled-armored-personnel-carrier', 'military-cargo-truck'], ['military-cargo-truck', 'military-utility-4x4']][n - 3][back ? 0 : 1], -4.2 + k * 4.2, -4 + row * 4, 0.24, 1.15, 1.15, up);
  else if (n < 8) { put('slab', 0, 0, 0.09, 0.92, 1, 0, '#e6ddf2'); if (n === 6 && back) { put('stick', -5.2, 5, 0.2, 2, 3.4); put('screen', -3.7, 5, 6.4, 3, 1.5); } }
  else if (back) { put('aircraft-hangar', 0, 1.6, 0.2, 1.05); put(['modern-fighter-jet', 'stealth-fighter-jet', 'modern-fighter-jet', 'stealth-fighter-jet', 'military-surveillance-drone', 'modern-fighter-jet'][n - 8], 0, -4, 0.3, 0.95, 0.95, -up); }
  else { put('strip', 0, -3.4, 0.14, 1, 1, 0, '#a59ddb'); for (const s of [-4, 0, 4]) put('mark', s, -3.4, 0.25, 1.7, 1, 0, '#ffffff'); put(['military-transport-helicopter', 'stealth-bomber-flying-wing', 'military-cargo-plane', 'radar-dome-surveillance-plane', 'tandem-rotor-cargo-helicopter', 'military-transport-helicopter'][n - 8], 0, 3.1, 0.24, 0.98, 0.98, n % 2 ? 0 : Math.PI); }
}
const LOADS = ['#7fa8ee', '#f2a08e', '#f6cf86', '#8fd3b6', '#c3a4f1', '#f3b4cf'];
/** A quay: cranes at the water, containers in rows, sheds behind them. */
function quay(i: number, j: number, side: 'west' | 'east', put: Put3) {
  const sea = side === 'west' ? 1 : -1;
  const front = side === 'west' ? i === 25 : i === 40;
  const up = Math.PI / 2;
  put('slab', 0, 0, 0.05, 1, 1, 0, '#cbc5e2');
  if (front) {
    put('port-container-crane', sea * 3.6, 0, 0.2, 1.05, 1.05, side === 'west' ? CRANE : CRANE + Math.PI);
    for (const s of [-5, 5]) put('post', sea * 6, s, 0.2, 0.5, 0.5, 0, '#ffc94d');
    for (let n = 0; n < 6; n++) { const high = Math.floor(dice(i * 9 + n, j, 510) * 3); for (let z = 0; z <= high; z++) put('crate', sea * -3.4, -5 + n * 2, 0.2 + z * 1.12, 1, 1, 0, LOADS[Math.floor(dice(i + n, j * 7 + z, 511) * LOADS.length)]); }
  } else {
    if (j === 5) { put('aircraft-hangar', 0, 0, 0.2, 1, 0.9, up); return; }
    for (let row = 0; row < 3; row++) for (let n = 0; n < 6; n++) { const high = Math.floor(dice(i * 9 + n, j * 5 + row, 512) * 4); for (let z = 0; z < high; z++) put('crate', -3.5 + row * 3.4, -5 + n * 2, 0.2 + z * 1.12, 1, 1, 0, LOADS[Math.floor(dice(i * 3 + n, j * 7 + z + row, 513) * LOADS.length)]); }
  }
}
/** The boom of the crane reaches over the water. */
const CRANE = 0;
/** Sand, or a green bank? */
export const sandy = (i: number, j: number) => { i = mod(i, NX); j = mod(j, NY); return i === 11 || i === 12 || i >= 24 && i < 42 && j < 8 || dice(Math.floor(i / 4), Math.floor(j / 4), 600) < 0.5; };
/** Where land meets the sea: a slope of sand or grass, with whatever belongs on a beach. */
function shore(i: number, j: number, put: Put3) {
  if (i >= 26 && i < 40 && j > 3 && j < 24) return;
  const wet = (a: number, b: number) => kindOf(a, b) === 'water';
  const dry = (a: number, b: number) => !wet(a, b) && !isBase(mod(a, NX), mod(b, NY)) && !harbour(mod(a, NX), mod(b, NY));
  const sand = sandy(i, j);
  const tone = sand ? '#fbe8c3' : '#b5e2ba';
  const sides: [number, number, number][] = [[0, -1, 0], [1, 0, Math.PI / 2], [0, 1, Math.PI], [-1, 0, -Math.PI / 2]];
  for (const [n, [di, dj, turn]] of sides.entries()) {
    if (!dry(i + di, j + dj)) {
      // Two banks that meet at a corner are rounded off.
      const [ei, ej] = [sides[(n + 1) % 4][0], sides[(n + 1) % 4][1]];
      if (!dry(i + ei, j + ej) && dry(i + di + ei, j + dj + ej)) put('cape', (di + ei) * 6.5, (dj + ej) * 6.5, 0, 1, 1, turn, tone);
      continue;
    }
    if (bridged(i, dj > 0 ? j + 1 : j) && dj) continue;
    put('beach', di * 6.5, dj * 6.5, 0, 1, 1, turn, tone);
    if (!sand) continue;
    const spot = (along: number, out: number): [number, number] => [di * (6.5 - out) - dj * along, dj * (6.5 - out) + di * along];
    const face = turn;
    for (let k = 0; k < 3; k++) {
      const [x, y] = spot(-4 + k * 4 + dice(i * 5 + k, j * 5 + n, 601), 3.1);
      const kind = Math.floor(dice(i * 7 + k, j * 7 + n, 602) * 6);
      if (kind < 3) { put('parasol', x, y, -0.05, 1, 1, 0, ['#ff9d8a', '#ffd98c', '#8fc7f7', '#f3b4cf', '#9ddcc0'][Math.floor(dice(i + k, j + n, 603) * 5)]); const [u, v] = spot(-3.4 + k * 4 + dice(i * 5 + k, j * 5 + n, 601), 3.2); put('wooden-sun-lounger', u, v, 0.02, 0.9, 0.9, face); }
      else if (kind === 3) put('low-poly-palm-tree', x, y, -0.05, 1, 1, k * 2);
      else if (kind === 4) put('beach-sand-castle', x, y, -0.04, 0.8);
      else put('colorful-beach-hut', ...spot(-4 + k * 4, 2.6), 0, 0.72, 0.72, face + Math.PI);
    }
    if (dice(i, j, 604 + n) < 0.16) put('lifeguard-tower', ...spot(0, 3.7), -0.35, 0.8, 0.8, face + Math.PI);
    if (dice(i, j, 608 + n) < 0.06) put('red-lighthouse', ...spot(5.4, 3.4), -0.2, 0.9);
  }
}
const isTower = (name: string) => name > 'T01' && name < 'T28';
const isHouse = (name: string) => name >= 'T28' && name < 'T33';
const isTree = (name: string) => name >= 'T33' && name < 'T37';

/** Everything that stands still, block by block. */
export function build(plan: Plan, own: Own[]): Block[] {
  const heightOf = (put: Put) => (isTower(put[0]) || isHouse(put[0]) ? (plan.city.shapes[put[0]].mid[1] + plan.city.shapes[put[0]].k) * put[6] : 0);
  const levels: Put[][][] = [[], [], []];
  for (const recipe of plan.recipes) {
    const top = Math.max(...recipe.map(heightOf));
    levels[top < 9 ? 0 : top < 14.5 ? 1 : 2].push(recipe);
  }
  const taken = new Map(own.map((office) => [lotOf(office).join(), office]));
  const blocks: Block[] = [];
  const byBlock = new Map<string, Put[]>();
  for (const put of plan.city.puts) {
    const key = `${Math.floor((put[1] - X0) / PT)},${Math.floor((put[2] - Y0) / PT)}`;
    byBlock.set(key, [...(byBlock.get(key) ?? []), put]);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const kind = kindOf(i, j);
    const { city } = cityAt(i, j);
    const [x, y] = middle(i, j);
    const style = styleOf(city);
    const pick = <T,>(list: T[], n: number) => list[Math.floor(dice(i, j, n) * list.length)];
    const items: Item[] = [];
    const put = (shape: string, dx: number, dy: number, z = 0.26, size = 1, tall = size, turn = 0, paint?: string) => items.push({ shape, x: x + dx, y: y + dy, z, turn, size, tall, paint });
    const tree = (dx: number, dy: number, size: number, n: number) => put(`T${33 + Math.floor(dice(i, j, n) * 4)}`, dx, dy, 0.26, size * (0.8 + dice(i, j, n + 1) * 0.5), undefined, dice(i, j, n + 2) * 6, pick(style.leaves, n + 3));
    const office = taken.get(`${i},${j}`);
    const extra = specials().get(`${i},${j}`);
    if (office) {
      put('T00', 0, 0, 0);
      put('T05', 0, 0, 0.3, 2, 1.55, 0, pick(style.paint, 1));
      for (const [n, [dx, dy]] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6], [0, -4.7], [0, 4.7]].entries()) tree(dx, dy, 0.9, 20 + n * 5);
    } else if (i === HOME.i && j === HOME.j) {
      put('home', 0, 0, 0.24, HOME.size, HOME.tall);
    } else if (extra?.villa) {
      put('T01', 0, 0, 0);
      put(extra.model, 0, 0.7, 0.3, 0.72, 0.72);
      put('house-main-gate', 0, -4.2, 0.3, 0.8);
      for (let n = 0; n < 10; n++) { const u = -4.3 + n * 0.955; tree(-4.4, u, 0.55, 20 + n * 5); tree(4.4, u, 0.55, 80 + n * 5); if (Math.abs(u) > 2.3) tree(u, -4.4, 0.5, 130 + n * 5); tree(u, 4.5, 0.55, 190 + n * 5); }
    } else if (extra?.model === 'shops') {
      put('T00', 0, 0, 0);
      for (const [n, [dx, dy, turn]] of [[-2.3, -2.3, 0], [2.3, -2.3, 0], [2.3, 2.3, Math.PI], [-2.3, 2.3, Math.PI]].entries()) put(SHOPS[style.people][Math.floor(dice(i, j, 5) * 40 + n) % SHOPS[style.people].length], dx, dy, 0.3, 0.98, 0.98, turn);
      for (const [n, [dx, dy]] of [[-4.7, -4.7], [4.7, -4.7], [-4.7, 4.7], [4.7, 4.7], [0, -4.7], [0, 4.7]].entries()) tree(dx, dy, 0.6, 20 + n * 5);
    } else if (extra?.model === 'civic' || extra?.model === 'trades') {
      put('T00', 0, 0, 0);
      for (const [n, [model, size]] of (extra.model === 'civic' ? CIVIC : TRADES).entries()) put(model, n % 2 ? 2.4 : -2.4, n < 2 ? -2.3 : 2.3, 0.3, size, size, n < 2 ? 0 : Math.PI);
      if (extra.model === 'civic') put('curbside-collection-mailbox', 0.1, -4.6, 0.27, 1.1);
      for (const [n, [dx, dy]] of [[-4.8, -4.8], [4.8, -4.8], [-4.8, 4.8], [4.8, 4.8]].entries()) tree(dx, dy, 0.6, 20 + n * 5);
    } else if (extra?.model === 'site') {
      put('T00', 0, 0, 0);
      put(pick(SITES, 6), -0.4, 0.6, 0.3, 0.98);
      put(pick(['yellow-excavator', 'wheel-loader', 'backhoe-loader'], 7), 3.3, -3.3, 0.3, 0.8, 0.8, 2.2);
      put('steel-scaffolding-section', -4, -3.6, 0.3); put('green-metal-dumpster', 0.4, -4.3, 0.3);
      for (const [n, [dx, dy]] of [[-1.7, -3.6], [1.6, -3.7], [4, -1], [-4.2, 0.6]].entries()) put('builder', dx, dy, 0.3, 1.25, 1.25, n * 1.7);
    } else if (extra?.model === 'tirumala') {
      // Seven green hills in steps, and the temple on top.
      put('T01', 0, 0, 0);
      for (const [dx, dy, wide, tall] of [[0, 0, 4.9, 2.4], [-2.6, -2.2, 2.6, 1.5], [2.8, -2, 2.5, 1.3], [-2.8, 2.3, 2.5, 1.9], [2.7, 2.5, 2.6, 1.7], [0, 3.2, 2.3, 1.5], [0, -3.3, 2.2, 0.9]]) put('mound', dx, dy, 0.1, wide, tall, 0, '#8fd0a4');
      put('tirupati-balaji-temple', 0, 0, 2.35, 0.5);
      for (let n = 0; n < 22; n++) { const angle = n * 2.4; const r = 3.4 + dice(i, j, 300 + n) * 1.9; tree(Math.cos(angle) * r, Math.sin(angle) * r, 0.7, 160 + n * 5); }
    } else if (extra?.model === 'zoo') {
      put('T01', 0, 0, 0);
      for (const [dx, dy] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) {
        for (const side of [-1, 1]) { put('fence', dx + side * 1.9, dy, 0.3); put('fence', dx, dy + side * 1.9, 0.3, 1, 1, Math.PI / 2); }
        tree(dx + 1.3, dy + 1.3, 0.55, 20 + Math.round(dx * 3 + dy * 7) + 30);
      }
      put('stone-garden-fountain', 0, 0, 0.3, 0.35);
      put('house-main-gate', 0, -4.9, 0.3, 0.62);
    } else if (extra?.model === 'police') {
      put('T00', 0, 0, 0);
      put('police-station-building', 0, 1, 0.3, 0.72, 0.8);
      for (const [n, dx] of [-3.4, -1.2, 1.2, 3.4].entries()) put(n === 3 ? 'police-motorcycle' : POLICE[city ?? 'newyork'].car, dx, -3.6, 0.3, 1, 1, Math.PI / 2);
      for (const [n, [dx, dy]] of [[-4.7, 4.6], [4.7, 4.6]].entries()) tree(dx, dy, 0.6, 20 + n * 5);
    } else if (extra?.model === 'base') {
      put('T00', 0, 0, 0);
      put('military-base-diorama', 0, 0.6, 0.28, 0.84);
      put('low-poly-tank', -3, -4, 0.3, 0.8, 0.8, 0.2); put('military-cargo-truck', 0.6, -4.2, 0.3, 0.8, 0.8, 0); put('military-utility-4x4', 3.6, -4.1, 0.3, 0.8, 0.8, 0.1);
    } else if (extra?.model === 'forest') {
      put('T01', 0, 0, 0);
      for (let n = 0; n < 26; n++) tree((dice(i, j, 100 + n) - 0.5) * 10, (dice(i, j, 130 + n) - 0.5) * 10, 1.3, 160 + n * 5);
      put('a-frame-cabin', 0, 0, 0.3, 0.55); put('dome-camping-tent', 2.6, -2.6, 0.3, 0.7, 0.7, 1);
    } else if (extra?.model === 'moai') {
      put('T01', 0, 0, 0);
      for (const n of [-3, -1, 1, 3]) put('moai-stone-statue', n * 1.15, 0.6, 0.3, 1.1 + 0.1 * Math.abs(n), undefined, n * 0.06);
    } else if (extra) {
      put('T00', 0, 0, 0);
      put(extra.model, 0, 0.2, 0.3, 0.86, 0.95);
      for (const [n, [dx, dy]] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]].entries()) tree(dx, dy, 0.8, 20 + n * 5);
    } else if (kind === 'newyork') {
      for (const [n, [shape, px, py, z, turn, size, tall]] of (byBlock.get(`${i},${j}`) ?? []).entries()) items.push({ shape, x: px, y: py, z, turn, size: isTree(shape) ? size * 1.25 : size, tall: isTree(shape) ? tall * 1.25 : tall, paint: isTree(shape) ? pick(style.leaves, n + 40) : isTower(shape) ? pick(style.paint, n + 10) : undefined });
    } else if (kind === 'street') {
      const [low, mid, high] = style.rise;
      const roll = dice(i, j, 3) * (low + mid + high);
      const recipe = pick(levels[roll < low ? 0 : roll < low + mid ? 1 : 2], 4);
      for (const [n, [shape, dx, dy, z, turn, size, tall]] of recipe.entries()) {
        if (isTree(shape)) tree(dx, dy, 0.95, 60 + n * 5);
        else put(shape, dx, dy, z, size, isTower(shape) ? tall * style.tall : tall, turn, isTower(shape) || isHouse(shape) ? pick(style.paint, 10 + n) : undefined);
      }
    } else if (kind === 'park') {
      put('T01', 0, 0, 0);
      const fun = dice(i, j, 90) < 0.55 ? pick(FUN, 91) : undefined;
      if (fun) put(fun, 0, 0, 0.32, fun === 'ferris-wheel' ? 0.8 : 1);
      if (dice(i, j, 86) < 0.5) put('subway-station-entrance', -3.4, -3.6, 0.27, 0.55, 0.55, 0);
      for (let n = 0; n < (fun ? 0 : 13); n++) tree((dice(i, j, 100 + n) - 0.5) * 9, (dice(i, j, 130 + n) - 0.5) * 9, 1.05, 160 + n * 5);
    } else if (kind === 'wild' && j === 37) {
      const spot = NATURE.find(([shape, , , column]) => column === i && STANDS.includes(shape));
      if (spot) items.push({ shape: spot[0], x: x - PT / 2, y, z: spot[4] > 1.2 ? 0.3 : 1.1, turn: 0, size: 1, tall: spot[4], firm: true });
    } else if (kind === 'wild' && j === 36) {
      for (let n = 0; n < 3; n++) if (i > 31) tree((dice(i, j, 100 + n) - 0.5) * 11, (dice(i, j, 130 + n) - 0.3) * 5, 1.6, 160 + n * 5); else items.push({ shape: 'desert-saguaro-cactus', x: x + (dice(i, j, 100 + n) - 0.5) * 11, y: y + (dice(i, j, 130 + n) - 0.3) * 5, z: 0, turn: n, size: 0.8 + dice(i, j, n) * 0.5, tall: 1 });
    } else if (kind === 'wild') {
      const [cx, cy] = [x - 6.5, y - 409.5];
      if (soilAt(x, y)[1] > 0.3) { /* Nothing grows on sand, lava or snow. */ }
      else if (cy > 14 || cy < -26 || Math.abs(cx) > 74) for (let n = 0; n < 9; n++) tree((dice(i, j, 100 + n) - 0.5) * 12, (dice(i, j, 130 + n) - 0.5) * 12, 1.5, 160 + n * 5);
    }
    if (kind === 'park') for (let n = 0; n < 12; n++) { const angle = (n / 12) * Math.PI * 2; if (dice(i, j, 90) < 0.55) tree(Math.cos(angle) * 4.6, Math.sin(angle) * 4.6, 0.95, 260 + n * 5); }
    // What belongs to the streets: shelters for the bus, the way down to the metro, lights at the crossings, works.
    if (kind === 'street' || kind === 'newyork' && !inPark(i, j)) {
      const luck = dice(i, j, 92);
      if (luck < 0.3) put('metal-bus-stop-shelter', (dice(i, j, 93) - 0.5) * 5, -4.95, 0.27, 0.62);
      if (luck > 0.3 && luck < 0.62) put(pick(CARTS[style.people], 95), 4.95, (dice(i, j, 96) - 0.5) * 6, 0.27, 0.9, 0.9, Math.PI / 2);
      if (luck > 0.5 && luck < 0.8) for (let n = 0; n < 2; n++) put('wheeled-trash-bin', 4.95, 4 - n * 0.55, 0.27, 1, 1, Math.PI / 2);
    }
    if (kind === 'street') {
      put('street-traffic-light', -4.95, -4.95, 0.27, 0.8);
      put('street-traffic-light', 4.95, 4.95, 0.27, 0.8, 0.8, Math.PI);
    }
    for (const along of [0, 1] as const) if (kind !== 'water' && kind !== 'wild' && (along ? roadUp(i, j) : roadAcross(i, j)) && repaired(along, along ? i : j, along ? j : i)) {
      const here = (shape: string, s: number, t: number, turn = 0, size = 1) => (along ? put(shape, -6.5 + t, s, 0.2, size, size, turn + Math.PI / 2) : put(shape, s, -6.5 + t, 0.2, size, size, turn));
      for (const end of [-1, 1]) for (const t of [-0.9, 0.1, 1.1]) here('road-barricade', end * 3.7, t, Math.PI / 2, 0.95);
      for (let n = 0; n < 7; n++) here('orange-traffic-cone', -3 + n, n % 2 ? 1.5 : -1.5);
      here(['yellow-excavator', 'backhoe-loader', 'dump-truck', 'wheel-loader'][Math.floor(dice(i, j, 94) * 4)], 0.6, 0, 0, 0.8);
      here('builder', -1.7, 0.6, 1, 1.25); here('builder', -2.2, -0.8, 2.4, 1.25); here('builder', 2.7, 0.8, -1, 1.25);
    }
    // Screens: on the roofs, on posts at the corners, over the fast roads.
    if (kind === 'street' && !extra && !office || kind === 'newyork' && !(i === HOME.i && j === HOME.j)) {
      const roofs = items.filter(({ shape }) => isTower(shape)).map((item) => ({ item, top: item.z + (plan.city.shapes[item.shape].mid[1] + plan.city.shapes[item.shape].k) * item.tall })).sort((a, b) => b.top - a.top);
      if (roofs[0] && dice(i, j, 97) < (kind === 'newyork' ? 0.4 : 0.26)) {
        const { item, top } = roofs[roofs.length > 1 && dice(i, j, 98) < 0.5 ? 1 : 0];
        items.push({ shape: 'screen', x: item.x, y: item.y, z: top - 0.1, turn: dice(i, j, 99) < 0.5 ? 0 : Math.PI / 2, size: 3.6, tall: 1.8 });
      }
      if (dice(i, j, 81) < 0.24) { put('stick', 4.9, -4.9, 0.27, 1.6, 1); put('screen', 4.9, -5, 2.4, 2.2, 1.1); put('screen', 4.9, -4.86, 2.4, 2.2, 1.1, Math.PI); }
    }
    // Advertisements of light: above the crossings, over the parks, on the large squares.
    if ((kind === 'street' || kind === 'newyork' && !(i === HOME.i && j === HOME.j)) && !(i % 3) && !(j % 3) || kind === 'street' && dice(i, j, 83) < 0.07) put('emitter', -5, 5, 0.27, 1), put('holo', -5, 5, 3.4 + dice(i, j, 84) * 2.4, 3.6, 2.7);
    if (kind === 'park' && dice(i, j, 85) < 0.3) { put('emitter', 0, -4.4, 0.27, 1.6); put('holo', 0, -4.4, 3.2, 5, 3.8); }
    if (kind === 'pad' && city && city !== 'newyork') { const { a, b } = cityAt(i, j); if ((a === 2 || a === 9) && (b === 2 || b === 9)) put('holo', a === 2 ? -4 : 4, b === 2 ? -4 : 4, 13, 9, 6.6); }
    if (kind === 'water') shore(i, j, put);
    // The lines on pillars, with their stations.
    for (const line of LINES) {
      if (line.line !== (line.along ? i : j)) continue;
      const block = line.along ? j : i;
      const side = (shape: string, s: number, t: number, z: number, size = 1, tall = 1, tint?: string) => { if (line.along) put(shape, -6.5 - t, s, z, size, tall, Math.PI / 2, tint); else put(shape, s, -6.5 + t, z, size, tall, 0, tint); items[items.length - 1].firm = true; };
      side(line.kind === 'rail' ? 'rail' : 'lanes', 0, 0, line.high);
      if (line.kind === 'rail') for (const t of [-1.02, -0.38, 0.38, 1.02]) side('track', 0, t, line.high + 0.36);
      if (line.kind === 'road' && block % 3 === 1) for (const t of [-1, 1]) { side('stick', -1.6, t * 2.15, line.high); side('stick', 1.6, t * 2.15, line.high); side('screen', 0, t * 2.2, line.high + 1.3, 4.6, 2.3); }
      side('pier', -6.5, 0, -1.6, 1, line.high + 1.6);
      side('pier', 0, 0, -1.6, 1, line.high + 1.6);
      if (line.kind === 'rail' && stops(line, block)) for (const t of [-1, 1]) {
        side('platform', 0, t * 2.15, line.high + 0.1);
        side('roof', 0, t * 2.3, line.high + 2.7, 1, 1, line.along ? '#8fb4f2' : '#f2a99a');
        for (let n = 0; n < 5; n++) side('stick', -5.2 + n * 2.6, t * 2.3, line.high + 0.5);
      }
    }
    if (kind === 'field' && isBase(i, j)) base(i, j, put);
    if (kind === 'field' && harbour(i, j)) quay(i, j, harbour(i, j)!, put);
    // The space centre, away from the houses.
    if (kind === 'field' && j === 33 && (i === 26 || i === 39)) {
      put(i === 26 ? 'rocket-launch-pad' : 'astronomical-observatory-dome', 0, 0, 0.2);
      if (i === 26) { put('six-wheeled-mars-rover', 6.6, -5, 0.2); put('cartoon-astronaut-character', 5.2, -5.6, 0.2, 1.3); put('cartoon-astronaut', 4, -5.8, 0.2, 1.3); }
      else put('radio-telescope-dish', 0, -8.5, 0.2);
    }
    if (kind === 'field' && j === 31 && i === 26) put('space-shuttle-launch-stack', 0, 0, 0.2);
    if (kind === 'field') for (const [n, port] of RUNWAYS.entries()) {
      if (!n) {
        if (j === 2 && i > 36) put(['double-deck-superjumbo-airliner', 'private-business-jet', 'commercial-passenger-airliner', 'seaplane-with-floats', 'red-passenger-airliner'][i - 37], 0, -2.4, 0.2, 1.7, 1.7, Math.PI / 2);
        continue;
      }
      const west = port.x < 0;
      // The runway, and concrete where the planes stand.
      if (i === (west ? 25 : 40) && j >= 26 && j < 34) { put('strip', 0, 0, 0.12, 1, 1, Math.PI / 2, '#a59ddb'); for (const t of [-4.3, 0, 4.3]) put('mark', 0, t, 0.24, 1.7, 1, Math.PI / 2, '#ffffff'); }
      if (i === (west ? 24 : 41) && j >= 26 && j < 33) put('slab', 0, 0, 0.045, 1, 1, 0, '#d6cfec');
      if (i !== (west ? 24 : 41)) continue;
      if (j === 27 || j === 31) put('airport-terminal-building', west ? 1.4 : -1.4, 0, 0.2, 0.86, 0.9, west ? Math.PI / 2 : -Math.PI / 2);
      if (j === 29) put('airport-control-tower', 0, 0, 0.2, 0.8);
      if (j === 26 || j === 28 || j === 30 || j === 32) put(['double-deck-superjumbo-airliner', 'commercial-passenger-airliner', 'red-passenger-airliner', 'private-business-jet'][(j / 2) % 4], west ? 4.4 : -4.4, 0, 0.2, 1.7, 1.7, west ? 0 : Math.PI);
    }
    if (kind === 'pad' && city && city !== 'newyork') green(plan, city, i, j, x, y, put, tree);
    blocks.push({ i, j, kind, city, items });
  }
  return blocks;
}
const ease = (from: number, to: number, x: number) => { const t = Math.max(0, Math.min(1, (x - from) / (to - from))); return t * t * (3 - 2 * t); };
/** Rock that lies in layers: flat steps with steep edges in between. */
const steps = (t: number, many: number) => { const at = t * many; return (Math.floor(at) + ease(0.5, 1, at - Math.floor(at))) / many; };
/** Always the same hills and hollows. From 0 to 1. */
function rough(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(0, 1, x - i), ease(0, 1, y - j)];
  return (dice(i, j, 700) * (1 - u) + dice(i + 1, j, 700) * u) * (1 - v) + (dice(i, j + 1, 700) * (1 - u) + dice(i + 1, j + 1, 700) * u) * v;
}
/** Sharp ridges, large and small. */
const ridges = (x: number, y: number) => { let sum = 0; let part = 0.55; let wide = 9; for (let n = 0; n < 4; n++) { sum += part * (1 - Math.abs(rough(x / wide + n * 7, y / wide) * 2 - 1)); part *= 0.5; wide *= 0.5; } return sum; };
export type Soil = 'grass' | 'red' | 'sand' | 'lava' | 'spring' | 'peak';
/** The great landscapes: from where to where, seen from the middle of the wild part. */
const LANDS: [Soil, number, number, number][] = [['red', -104, 13, 16], ['red', -78, 14, 15], ['sand', -52, 13, 15], ['red', -27, 11, 12], ['spring', 27, 11, 13], ['lava', 52, 13, 16], ['peak', 78, 17, 19], ['peak', 103, 17, 19]];
/** What the ground is made of here, and how much of it. */
export function soilAt(x: number, y: number): [Soil, number, number] {
  const [dx, dy] = [nearX(x, 6.5) - 6.5, nearY(y, 409.5) - 409.5 + 57.5];
  let best: [Soil, number, number] = ['grass', 0, 0];
  if (dy > 22) return best;
  for (const [n, [soil, at, wide, deep]] of LANDS.entries()) { const m = 1 - ease(0.55, 1.12, Math.hypot((dx - at) / wide, dy / deep) + (rough(dx / 4, dy / 4) - 0.5) * 0.22); if (m > best[1]) best = [soil, m, n]; }
  return best;
}
/** How high one of them rises. */
function landAt(n: number, u: number, v: number, m: number) {
  const edge = ease(0, 0.75, m);
  if (n === 0) { // A canyon: a high plain, and a river that has cut its way down through the layers.
    const cut = Math.abs(u - 3.4 * Math.sin(v * 0.27) - 0.8 * Math.sin(v * 0.9));
    return cut < 0.9 && m > 0.12 ? 0.05 : 9.5 * steps(edge, 3) * (0.1 + 0.9 * steps(ease(0.9, 6.4, cut), 4)) + rough(u, v) * 0.3 * edge;
  }
  if (n === 1) { // Red towers on an open plain.
    let top = 0.35 * edge;
    for (const [cx, cy, r, h] of [[-6, 3, 2.9, 10], [4.5, -3.5, 2.4, 8.5], [5.5, 7, 3.2, 11], [-2, -8, 1.5, 6]]) { const off = Math.hypot(u - cx, v - cy) + (rough(u * 1.3, v * 1.3) - 0.5) * 0.7; top = Math.max(top, h * 0.32 * (1 - ease(r * 0.8, r * 2.3, off)) + h * 0.68 * (1 - ease(r * 0.72, r * 1.08, off))); }
    return top * edge;
  }
  if (n === 2) { const wave = (v * 0.42 + Math.sin(u * 0.23) * 1.9 + rough(u / 6, v / 6) * 3) % 1; const s = wave < 0 ? wave + 1 : wave; return edge * (0.5 + 2.7 * rough(u / 7 + 3, v / 7) + 1.5 * (s < 0.72 ? ease(0, 0.72, s) : 1 - ease(0.72, 1, s))); }
  if (n === 3) return 0.25 * edge + 0.5 * rough(u / 3, v / 3) * edge;
  if (n === 4) return (0.9 + 0.12 * Math.sin(Math.hypot(u + 4, v - 5) * 3)) * edge;
  if (n === 5) { const r = Math.hypot(u, v); const cone = 19 * Math.max(0, 1 - r / 15.5) ** 1.5; return (r < 2.6 ? 10.6 - 1.6 * (1 - r / 2.6) : cone) * ease(0, 0.4, m) + rough(u / 2, v / 2) * 0.9 * edge; }
  const high = n === 6 ? 25 : 34;
  return high * ease(0, 1, m) ** 1.25 * (0.25 + 0.95 * ridges(u + n * 31, v)) * 0.86;
}
/** The ground of the wild part, one landscape without a break: deserts in the west, the river from the dam, springs, a volcano, and the high mountains in the east. */
export function hillAt(x: number, y: number) {
  const dx = nearX(x, 6.5) - 6.5;
  const dy = nearY(y, 409.5) - 409.5;
  if (Math.abs(dx) > 114 || Math.abs(dy) > 75) return 0;
  // Down to the streets around it, slowly.
  const edge = ease(0, 1, Math.min((114 - Math.abs(dx)) / 15, (75 - Math.abs(dy)) / 11));
  const bump = (cx: number, cy: number, r: number, h: number) => h * Math.exp(-((dx - cx) ** 2 + (dy - cy) ** 2) / (r * r));
  const hills = bump(-78, 20, 34, 34) + bump(-52, 52, 26, 26) + bump(80, 24, 34, 38) + bump(56, 54, 28, 24) + bump(0, 66, 30, 20) + bump(-66, -30, 16, 8) + bump(80, -24, 24, 20) + bump(-96, -10, 16, 10) + bump(98, -14, 18, 18);
  const wave = 1 + 0.16 * Math.sin(dx * 0.31 + dy * 0.17) + 0.1 * Math.sin(dy * 0.43 - dx * 0.12);
  const [, m, n] = soilAt(x, y);
  const calm = ease(-52, -30, dy);
  const land = Math.max(0, hills * wave * (0.62 + 0.62 * ridges(dx * 0.62, dy * 0.62)) - 1.2) * edge * (dx > 60 ? Math.max(calm, 0.6) : calm);
  const river = Math.abs(dx - 1.6 * Math.sin(dy * 0.09)) - (5.5 + 13 * Math.exp(-(((dy + 44) / 9) ** 2)));
  if (dy < RESERVOIR.dam) {
    if (river < 0) return -3 * ease(0, 1.6, -river);
    const own = m ? landAt(n, dx - LANDS[n][1], dy + 57.5, m) * edge : 0;
    return Math.max(own, land * (1 - m * (n < 5 ? 1 : 0)));
  }
  const off = Math.hypot(dx / RESERVOIR.wide, (dy - RESERVOIR.y) / RESERVOIR.deep);
  if (off < 1) return 4;
  const bank = RESERVOIR.level + 1.6;
  return off < 1.3 ? Math.max(land, bank) : off < 1.75 ? Math.max(land, bank * (1.75 - off) / 0.45) : land;
}
/** The lake behind the dam, measured from the middle of the wild part. */
export const RESERVOIR = { y: 12, wide: 52, deep: 28, level: 9.6, dam: -2 };
