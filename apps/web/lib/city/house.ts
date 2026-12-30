import type { RoomPlan } from './files';
import { GARAGE } from './kinds';

export interface Prop { name: string; x: number; y: number; z: number; turn: number; size: number }
/** x, y, height above the ground, width, depth, height, colour, whether it glows. */
type Box = [number, number, number, number, number, number, string, boolean?];
const [WIDE, DEEP] = [54, 36];

/** The owner's home from the inside: the garage in front, the laboratory with the server hall behind it, the living rooms on the right. */
export function house() {
  const boxes: Box[] = [];
  const props: Prop[] = [];
  const hard: [number, number, number, number][] = [];
  const pins: RoomPlan['pins'] = {};
  const block = (...one: Box) => { boxes.push(one); if (one[2] < 1.2 && one[5] > 0.45) hard.push([one[0], one[1], one[3] / 2 + 0.25, one[4] / 2 + 0.25]); };
  const put = (name: string, x: number, y: number, turn = 0, size = 1, half = 0.7, z = 0.12) => { props.push({ name, x, y, z, turn, size }); if (half) hard.push([x, y, half, half]); };
  const name = (key: string, x: number, y: number, text: string) => (pins[key] = [x, y, 3.4, text]);
  const floor = (x: number, y: number, w: number, d: number, tint: string) => boxes.push([x, y, 0.02, w, d, 0.1, tint]);
  boxes.push([0, 0, -0.5, WIDE + 1, DEEP + 1, 0.52, '#f1ebf7']);
  // Walls, low enough to look over, with a rail of light on top.
  const wall = (x: number, y: number, w: number, d: number) => { block(x, y, 0, w, d, 2.3, '#fbf8ff'); boxes.push([x, y, 2.3, w, d, 0.07, '#a9e6ff', true]); };
  const glass = (x: number, y: number, w: number, d: number) => { block(x, y, 0, w, d, 0.5, '#d9d2f6'); for (let n = 0; n <= Math.max(w, d) / 2; n++) { const u = -Math.max(w, d) / 2 + n * 2; block(w > d ? x + u : x, w > d ? y : y + u, 0.5, 0.1, 0.1, 1.7, '#ffffff'); } boxes.push([x, y, 2.2, w, d, 0.08, '#ffffff']); };
  wall(0, DEEP / 2, WIDE, 0.4); wall(-WIDE / 2, 0, 0.4, DEEP); wall(WIDE / 2, 0, 0.4, DEEP);
  glass(-23, -DEEP / 2, 8, 0.24); glass(21, -DEEP / 2, 12, 0.24);
  // The garage: everything stands on a plate of light.
  floor(-7.5, -10.4, 39, 14.6, '#dcd7ef');
  for (const [n, [car, label]] of GARAGE.entries()) {
    const [x, y] = [-24.6 + (n % 9) * 4.25, n < 9 ? -6.6 : -13.6];
    boxes.push([x, y, 0.12, 3.3, 4.6, 0.07, '#ffffff'], [x, y - 2.36, 0.12, 3.3, 0.07, 0.1, '#8fe3ff', true], [x, y + 2.36, 0.12, 3.3, 0.07, 0.1, '#8fe3ff', true]);
    put(car, x, y, Math.PI / 2 + 0.35, 1.7, 1.25, 0.2);
    pins[`car${n}`] = [x, y, 2.1, label];
  }
  put('two-post-car-lift', 14, -6.6, 0, 1, 1.2);
  put('wooden-workbench', 14.2, -12, Math.PI / 2, 1.1);
  name('garage', -7, -10, 'Garage: tap a car to drive it');
  // The laboratory.
  wall(-18.6, -2, 17, 0.3); wall(-1.2, -2, 9, 0.3); wall(5.6, 6.2, 0.3, 8.4); wall(5.6, 16.6, 0.3, 2.6);
  floor(-3.4, 8, 17.6, 19.4, '#d5dcf6');
  boxes.push([-3.4, 9.5, 0.12, 5.4, 5.4, 0.16, '#ffffff'], [-3.4, 9.5, 0.28, 4.4, 4.4, 0.05, '#7fdcff', true], [-3.4, 9.5, 0.33, 3.9, 3.9, 0.03, '#eef4ff']);
  put('sci-fi-reactor-core', -3.4, 9.5, 0, 1.15, 1.9, 0.36);
  for (const [n, x] of [-10.4, -7.8, 1.2, 3.8].entries()) { boxes.push([x, 16, 0.12, 2, 1.8, 0.2, '#ffffff'], [x, 15.1, 0.12, 2, 0.06, 0.22, '#7fdcff', true]); put(n % 2 ? 'powered-exosuit-mech' : 'heavy-power-armor-suit', x, 16.1, 0, n % 2 ? 0.8 : 1.1, 0.9, 0.32); }
  put('sci-fi-hologram-projector', -9, 4, 0, 1.2, 0.9); put('sci-fi-hologram-projector', 2.6, 4, 0, 1.2, 0.9);
  put('sci-fi-robotic-arm', -9.4, 10.2, 1.2); put('yellow-industrial-robot-arm', 2.8, 10.2, -1.6);
  put('wooden-workbench', -4.4, 1, 0, 1.2); put('gaming-desk', 0.4, 1, 0, 1.1, 0.9);
  name('lab', -3.4, 9.5, 'Laboratory'); name('suits', -9, 16, 'Suits');
  // The server hall.
  wall(-12.6, 9.6, 0.3, 16.6);
  floor(-19.8, 8, 13.8, 19.4, '#c9c8ea');
  for (let row = 0; row < 4; row++) { const y = 2.6 + row * 4.2; boxes.push([-20, y - 0.95, 0.12, 11, 0.08, 0.04, '#7ff0d8', true]); for (let n = 0; n < 9; n++) put(n % 3 ? 'data-center-server-rack' : 'sci-fi-server-rack', -24.6 + n * 1.14, y, 0, 1, 0.62); }
  name('servers', -20, 9, 'Server hall');
  // The living rooms.
  floor(16.4, 9.4, 20.6, 16.6, '#f7e8df'); floor(12.4, 11.4, 9, 7.6, '#e7dcfa');
  put('l-shaped-sectional-sofa', 11.6, 12.4, 0, 1.15, 2); put('home-theater-room', 23, 13.4, Math.PI, 0.95, 2.3); put('grand-piano', 18, 6.4, 0.6, 1.1, 1.1); put('crystal-chandelier', 12, 9.6, 0, 1.2, 0, 3);
  put('marble-dining-table', 11.6, 4.2, 0, 1.1, 1.6); put('wooden-kitchen-island', 16.6, 1.6, 0, 1.1, 1.3); put('billiard-pool-table', 23.4, 7.6, Math.PI / 2, 1, 1.5);
  put('wooden-bookshelf', 9, 16.8, 0, 1.1); put('wooden-bookshelf', 11.3, 16.8, 0, 1.1); put('wooden-bookshelf', 13.6, 16.8, 0, 1.1); put('brass-refracting-telescope', 18.6, 16, 0.6, 1.1);
  name('living', 12, 12, 'Living room'); name('cinema', 23, 13.4, 'Cinema'); name('dining', 11.6, 4.2, 'Dining');
  // Bedroom, gym and pool.
  wall(21.2, -0.4, 11.4, 0.3); glass(16, -9, 0.24, 10);
  floor(21.6, -9.2, 10.4, 16.6, '#dfeef0');
  boxes.push([22.4, -13, 0.12, 6.8, 6.6, 0.12, '#ffffff'], [22.4, -13, 0.24, 6, 5.8, 0.03, '#86d8f5', true]); hard.push([22.4, -13, 3.2, 3]);
  put('king-size-bed', 23.6, -4, -Math.PI / 2, 1.1, 1.6); put('gym-treadmill', 18, -3.4, Math.PI, 1.1); put('dumbbell-rack', 18, -7, Math.PI / 2, 1.1);
  name('pool', 22.4, -13, 'Pool'); name('bed', 23.6, -4, 'Bedroom'); name('gym', 18, -5, 'Gym');
  for (const [x, y] of [[7.2, 16.4], [25.4, 3.2], [7.2, 0], [-26, -16.8], [12.2, -16.8], [19, 10.4]] as const) put('potted-areca-palm', x, y, x, 1.1, 0.5);
  const wallAt = (x: number, y: number) => Math.abs(x) > WIDE / 2 - 0.5 || Math.abs(y) > DEEP / 2 - 0.5 || hard.some(([hx, hy, w, d]) => Math.abs(x - hx) < w && Math.abs(y - hy) < d);
  const plan: RoomPlan = { shapes: {}, pins, spots: [], box: [-WIDE / 2, -DEEP / 2, WIDE / 2, DEEP / 2], size: [WIDE, DEEP, 3], up: null, theme: { sk: '#e6defa' }, aisle: [-7, -10.2] };
  return { boxes, props, plan, wall: wallAt };
}
