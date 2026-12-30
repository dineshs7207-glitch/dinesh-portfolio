import type { Material, Object3D } from 'three';
import type { Shape } from './files';
import { Duty } from './duty';
import { BIRDS, farOf, HILLS, PEOPLE, PETS, POLICE, rideOf, RIDES, ROBOTS, SIZE, WILD, WORKERS, ZOO } from './kinds';
import type { Looks } from './looks';
import { ashore, bridged, cities, cityAt, dice, GRAND, heightAcross, hillAt, HOME, kindOf, middle, mod, nearX, nearY, NX, NY, PT, repaired, roadAcross, roadUp, specials, styleOf, WX, WY, X0, Y0, type City } from './map';
import type { Models } from './models';
import { colour, Stack } from './stack';
import { at, flight, head, LINES, RUNWAYS, TRAINS } from './transit';

const CLOTHES = ['#ff9450', '#4f6cf0', '#e0506c', '#b4d982', '#fff1dd', '#8f72ee', '#f8c44c', '#72cdd4', '#6d63ee', '#ff9d5c', '#ff94b4'];
const HOUR = (at: number, from: number, till: number) => Math.max(0, Math.min(1, (at - from) / 0.7, (till - at) / 0.7));

interface Car { along: 0 | 1; line: number; way: 1 | -1; s: number; speed: number; pace: number; model: string; long: number; x: number; y: number; turn: number; seen: boolean }
/** The owner: on foot, at the wheel or in the air. */
export interface Me { x: number; y: number; z: number; look: number; speed: number; riding?: string; lean: number; nose: number; convoy: boolean; big?: number }
export interface Eye { x: number; y: number; far: number; hour: number; weekend: boolean; crowd: number; high: number; me?: Me; /** Whether the camera sees this spot; nothing else needs drawing. */ sees: (x: number, y: number, z: number, wide?: number) => boolean }

/** Whatever moves: cars that stop at the lights and behind each other, people on their way, animals, trains, planes and boats. */
/** So near nobody comes to the owner. */
const ROOM = 1.7;
export class Life {
  private readonly stacks = new Map<string, Stack>();
  private readonly cars: Car[] = [];
  private readonly lanes = new Map<string, Car[]>();
  /** How long somebody has stopped to greet the owner. */
  private readonly greeted = new Map<number, number>();
  /** Where the owner came along, for those who follow. */
  private trail: [number, number, number][] = [];
  constructor(private readonly scene: Object3D, private readonly looks: Looks, private readonly city: Record<string, Shape>, private readonly models: Models, private readonly most: { cars: number; people: number; sharp: number }, private readonly cloth: Material) {}
  readonly duty = new Duty({
    free: (...all) => this.free(...all), level: (off, eye, size) => this.level(off, eye, size),
    thing: (name, x, y, z, turn, size = 1, tall = size, tint = '#ffffff') => this.stack(name).add(x, y, z, turn, size, tall, colour(tint)),
    fine: (...all) => this.fine(...all),
  });
  private eye?: Eye;
  /** Something large, wherever it is. */
  private fine(name: string, x: number, y: number, z: number, turn: number, size = 1, tip = 0, roll = 0) {
    const { eye } = this;
    if (!eye) return;
    const nx = nearX(x, eye.x);
    const ny = nearY(y, eye.y);
    const off = Math.hypot(nx - eye.x, ny - eye.y, z - eye.high);
    if (off > 380 || !this.sees(nx, ny, z, 14)) return;
    const level = off < this.most.sharp * 3.4 ? 3 : off < 130 ? 2 : 1;
    this.stack(level > 1 ? this.models.name(name, level) : farOf(name)).add(nx, ny, z, turn, size, size);
    if (tip || roll) this.stack(level > 1 ? this.models.name(name, level) : farOf(name)).lean(tip, roll);
  }

  private stack(name: string) {
    let stack = this.stacks.get(name);
    if (!stack) {
      const free = this.models.shape(name);
      this.stacks.set(name, (stack = new Stack(this.scene, free ?? this.city[name], name === 'cloth' ? this.cloth : free ? this.looks.live : this.looks.plain, 8, !!free, false)));
    }
    return stack;
  }
  dispose() {
    this.stacks.forEach((stack) => stack.dispose());
  }
  private sees: Eye['sees'] = () => true;
  /** How finely something is drawn, by how far it is from the camera. */
  private level(off: number, eye: Eye, size = 1) {
    const away = Math.hypot(off, eye.high) / size;
    return away < this.most.sharp ? 3 : away < this.most.sharp * 3.6 ? 2 : 1;
  }
  private free(name: string, x: number, y: number, z: number, turn: number, size: number, level: number, step = 0, swing = 0, sits = 0, hops = 0) {
    // Whoever stands in the owner's way steps aside.
    const me = this.eye?.me;
    if (swing > 0 && me && !me.riding) {
      const [dx, dy] = [x - nearX(me.x, x), y - nearY(me.y, y)];
      const off = Math.hypot(dx, dy);
      if (off < ROOM) { x += (off ? dx / off : 1) * (ROOM - off); y += (off ? dy / off : 0) * (ROOM - off); }
    }
    if (!this.sees(x, y, z)) return;
    this.stack(level > 1 ? this.models.name(name, level) : farOf(name)).add(x, y, z, turn, size, size, undefined, step, swing, sits, hops);
  }

  /** A street that goes on from here, in this direction. */
  private open(along: 0 | 1, line: number, block: number) {
    return (along ? roadUp(line, block) : roadAcross(block, line)) && !repaired(along, line, block);
  }
  private place(car: Car, eye: Eye, first: boolean) {
    for (let tries = 0; tries < 12; tries++) {
      const angle = Math.random() * Math.PI * 2;
      const far = eye.far * (first ? Math.sqrt(Math.random()) : 0.8 + Math.random() * 0.2);
      const x = eye.x + Math.cos(angle) * far;
      const y = eye.y + Math.sin(angle) * far;
      const along = Math.random() < 0.5 ? 0 : 1;
      const line = Math.round((along ? x - X0 : y - Y0) / PT);
      const at = along ? y - Y0 : x - X0;
      if (!this.open(along, line, Math.floor(at / PT))) continue;
      Object.assign(car, { along, line, way: Math.random() < 0.5 ? 1 : -1, s: at, speed: 0, seen: false });
      // Another car now, one that fits the place.
      const block = Math.floor(at / PT);
      const { city } = cityAt(along ? line : block, along ? block : line);
      car.model = rideOf(styleOf(city).people, Math.random());
      if (car.model === 'c-police-car' && city) car.model = POLICE[city].car;
      car.long = RIDES[car.model].long;
      car.pace = RIDES[car.model].pace * (0.85 + Math.random() * 0.3);
      return;
    }
  }
  private drive(dt: number, eye: Eye, time: number) {
    const wanted = Math.round(this.most.cars * (0.22 + 0.78 * Math.max(HOUR(eye.hour, 7, 23), 0)) * (eye.weekend ? 0.8 : 1));
    while (this.cars.length < wanted) {
      const car: Car = { along: 0, line: 0, way: 1, s: 0, speed: 0, pace: 5, model: 'c-taxi', long: 1.7, x: 0, y: 0, turn: 0, seen: false };
      this.place(car, eye, true);
      this.cars.push(car);
    }
    this.cars.length = Math.min(this.cars.length, wanted);
    this.lanes.forEach((lane) => (lane.length = 0));
    for (const car of this.cars) {
      const key = `${car.along}${car.way}${mod(car.line, car.along ? NX : NY)}`;
      const lane = this.lanes.get(key);
      if (lane) lane.push(car); else this.lanes.set(key, [car]);
    }
    const round = [WX, WY];
    this.lanes.forEach((lane) => {
      if (!lane.length) return;
      const whole = round[lane[0].along ? 1 : 0];
      lane.sort((a, b) => mod(a.s, whole) - mod(b.s, whole));
      for (const [n, car] of lane.entries()) {
        const next = lane[(n + car.way + lane.length) % lane.length];
        const gap = next === car ? 99 : mod((next.s - car.s) * car.way, whole) - (next.long + car.long) / 2;
        const crossing = car.way > 0 ? Math.floor(car.s / PT + 1e-6) + 1 : Math.ceil(car.s / PT - 1e-6) - 1;
        const left = (crossing * PT - car.s) * car.way;
        const odd = mod(crossing, 2) ^ mod(car.line, 2);
        const green = Math.floor(time / 7 + odd) % 2 === car.along && (time / 7 + odd) % 1 < 0.86;
        const stop = !green && left > 1.6 + car.long / 2 ? left - 1.8 - car.long / 2 : 99;
        // Everybody stops for the owner.
        let polite = 99;
        if (eye.me && eye.me.z < 2) {
          const [dx, dy] = [nearX(eye.me.x, car.x) - car.x, nearY(eye.me.y, car.y) - car.y];
          const ahead = car.along ? dy * car.way : dx * car.way;
          if (ahead > -0.4 && ahead < 7 && Math.abs(car.along ? dx : dy) < 1.15) polite = ahead - car.long / 2 - 0.4;
        }
        const free = Math.max(0, Math.min(gap - 0.7, stop, polite));
        const speed = Math.min(car.pace, free * 1.7);
        car.speed += Math.max(-14 * dt, Math.min(5 * dt, speed - car.speed));
        const step = Math.max(0, car.speed) * dt;
        car.s += step * car.way;
        if (step >= left) this.cross(car, crossing);
      }
    });
    for (const car of this.cars) {
      const side = 0.95;
      const x = car.along ? X0 + car.line * PT + side * car.way : X0 + car.s;
      const y = car.along ? Y0 + car.s : Y0 + car.line * PT - side * car.way;
      const turn = car.along ? (Math.PI / 2) * car.way : car.way > 0 ? 0 : Math.PI;
      const nx = nearX(x, eye.x);
      const ny = nearY(y, eye.y);
      const jump = !car.seen || Math.hypot(nx - car.x, ny - car.y) > 9;
      const ease = jump ? 1 : 1 - Math.exp(-dt * 7);
      car.x += (nx - car.x) * ease;
      car.y += (ny - car.y) * ease;
      const spin = mod(turn - car.turn + Math.PI, Math.PI * 2) - Math.PI;
      car.turn += spin * ease;
      car.seen = true;
      const off = Math.hypot(nx - eye.x, ny - eye.y);
      if (off > eye.far * 1.05) this.place(car, eye, false);
      const z = 0.22 + (car.along ? 0 : heightAcross(car.x, car.line));
      this.vehicle(car.model, car.x, car.y, z, car.turn, off, eye, Math.round(car.pace * 100));
    }
  }
  private vehicle(model: string, x: number, y: number, z: number, turn: number, off: number, eye: Eye, n = 0) {
    const level = this.level(off, eye, 1.35);
    this.free(model, x, y, z, turn, 1, level);
    const rider = RIDES[model]?.rider;
    if (rider && level > 1) this.free(rider[n % rider.length], x - Math.cos(turn) * 0.12, y - Math.sin(turn) * 0.12, z + 0.17, turn + Math.PI / 2, 0.94, level, 0, 0, 1);
  }
  private cross(car: Car, crossing: number) {
    const ahead = car.way > 0 ? crossing : crossing - 1;
    const choices: [0 | 1, 1 | -1][] = [];
    if (this.open(car.along, car.line, ahead)) choices.push([car.along, car.way], [car.along, car.way], [car.along, car.way]);
    const other = car.along ? 0 : 1;
    if (this.open(other, crossing, car.line)) choices.push([other, 1]);
    if (this.open(other, crossing, car.line - 1)) choices.push([other, -1]);
    const choice = choices[Math.floor(Math.random() * choices.length)];
    if (!choice) return void (car.way = -car.way as 1 | -1);
    if (choice[0] === car.along) return;
    const over = car.s - crossing * PT;
    const { line } = car;
    car.line = crossing;
    car.along = choice[0];
    car.way = choice[1];
    car.s = line * PT + Math.abs(over) * car.way;
  }

  private walk(eye: Eye, time: number, dt: number) {
    const party = (eye.weekend && (eye.hour > 18 || eye.hour < 2)) || (eye.hour > 17 && eye.hour < 23);
    const busy = eye.crowd * Math.max(0.1, HOUR(eye.hour, 6.5, 23.5) * (0.75 + 0.5 * Math.max(HOUR(eye.hour, 8, 10), HOUR(eye.hour, 17, 19.5))));
    const reach = Math.min(eye.far, 125);
    const ci = Math.floor((eye.x - X0) / PT);
    const cj = Math.floor((eye.y - Y0) / PT);
    const ring = Math.ceil(reach / PT);
    const me = eye.me && !eye.me.riding ? eye.me : undefined;
    let left = this.most.people;
    for (let ringNow = 0; ringNow <= ring && left > 0; ringNow++) for (let di = -ringNow; di <= ringNow; di++) for (let dj = -ringNow; dj <= ringNow; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== ringNow || left <= 0) continue;
      const i = mod(ci + di, NX);
      const j = mod(cj + dj, NY);
      const kind = kindOf(i, j);
      const [bx, by] = [X0 + PT * (ci + di + 0.5), Y0 + PT * (cj + dj + 0.5)];
      const off = Math.hypot(bx - eye.x, by - eye.y);
      if (off > reach) continue;
      const crowd = styleOf(cityAt(i, j).city).people;
      if (kind === 'wild' || kind === 'park') this.animals(i, j, bx, by, kind === 'wild' ? HILLS : WILD[crowd], kind === 'wild' ? 3 : 2, eye, time);
      const own = specials().get(`${i},${j}`)?.model;
      if (own === 'zoo') this.zoo(i, j, bx, by, eye, time);
      const { city: here } = cityAt(i, j);
      if (here && (own === 'police' || own === 'base')) this.duty.block(own, here, i, j, bx, by, eye, time);
      if (kind === 'water' && off < 80) this.duty.beach(i, j, bx, by, eye, time);
      if (own === 'forest') this.animals(i, j, bx, by, WILD[crowd], 4, eye, time);
      if ((kind === 'park' || kind === 'pad' || dice(i, j, 65) < 0.3) && off < 60) this.birds(i, j, bx, by, BIRDS[crowd], eye, time);
      if (kind !== 'street' && kind !== 'park' && kind !== 'newyork') continue;
      if (i === HOME.i && j === HOME.j) this.guards(bx, by, eye, time);
      const people = PEOPLE[crowd];
      const many = Math.round((kind === 'park' ? 7 : kind === 'newyork' ? 14 : 9) * busy + dice(i, j, 40) * 1.4);
      for (let n = 0; n < many && left > 0; n++, left--) {
        const luck = (c: number) => dice(i * 31 + n, j, 300 + c);
        // One in nine is a robot on an errand.
        const robot = luck(11) < 0.11;
        // And one in ten works on the street.
        const who = robot ? ROBOTS[Math.floor(luck(12) * ROBOTS.length)] : here && luck(14) < 0.05 ? POLICE[here].cops[n % 2] : luck(13) < 0.11 ? WORKERS[Math.floor(luck(12) * WORKERS.length)] : people[Math.floor(luck(1) * people.length)];
        const size = (1.17 + luck(3) * 0.14) * (robot ? 0.95 : SIZE[who] ?? 1);
        // Two or three talk with each other, some dance in the park in the evening, the rest is on the way.
        if (kind === 'park' && n < 4) {
          const angle = (n * Math.PI) / 2 + dice(i, j, 41) * 6;
          const x = bx + (dice(i, j, 42) - 0.5) * 4 + Math.cos(angle) * 0.75;
          const y = by + (dice(i, j, 43) - 0.5) * 4 + Math.sin(angle) * 0.75;
          const turn = angle - Math.PI / 2 + (party ? Math.sin(time * 2 + n) * 0.7 : 0);
          this.free(who, x, y, 0.36, turn, size, this.level(Math.hypot(x - eye.x, y - eye.y), eye), time * (party ? 7 : 1.2) + n, party ? 0.5 : 0.06, 0, party ? 0.09 : 0);
          continue;
        }
        const half = 4.72 + luck(4) * 0.36;
        const round = half * 8;
        const way = luck(5) < 0.5 ? 1 : -1;
        const pace = 0.75 + luck(6) * 0.5;
        const key = (i * NY + j) * 32 + n;
        // Now and then somebody stops to look at a window.
        const beat = time * pace + luck(7) * 90 - (this.greeted.get(key) ?? 0);
        const rest = 26;
        const walked = Math.floor(beat / rest) * 20 + Math.min(mod(beat, rest), 20);
        const stands = mod(beat, rest) > 20;
        const s = mod(luck(8) * round + walked * way, round);
        const edge = Math.floor(s / (half * 2));
        const along = s - edge * half * 2 - half;
        const [dx, dy] = [[along, -half], [half, along], [-along, half], [-half, -along]][edge];
        const [x, y] = ashore(bx + dx, by + dy);
        let turn = stands ? (edge * Math.PI) / 2 + Math.PI : (edge * Math.PI) / 2 + (way > 0 ? Math.PI / 2 : -Math.PI / 2);
        const level = this.level(Math.hypot(x - eye.x, y - eye.y), eye);
        let hops = 0;
        let halt = stands;
        if (me && level > 1) {
          // Whoever meets the owner stops, looks up and greets.
          const [mx, my] = [nearX(me.x, x) - x, nearY(me.y, y) - y];
          const near = Math.hypot(mx, my);
          const known = this.greeted.get(key) ?? 0;
          if (near < 3.4 && (known < 6 || near < 1)) {
            this.greeted.set(key, known + dt * pace);
            turn = Math.atan2(mx, -my);
            halt = true;
            hops = known < 1.4 ? 0.07 : 0;
          }
        }
        this.free(who, x, y, 0.27, turn, size, level, hops ? time * 9 : halt ? time * 1.4 + n : walked * 7.2, halt ? 0.03 : 0.62, 0, hops);
        if (level > 1 && luck(9) < 0.2 && !robot) {
          const back = way > 0 ? -1 : 1;
          const [px, py] = [[back * 0.8, -0.2], [0.2, back * 0.8], [-back * 0.8, 0.2], [-0.2, -back * 0.8]][edge];
          this.free(PETS[Math.floor(luck(10) * PETS.length)], x + px, y + py, 0.27, turn, 1, level, walked * 13, halt ? 0 : 0.6);
        }
      }
    }
    if (this.greeted.size > 900) this.greeted.clear();
    // The visitors of the landmarks.
    for (const city of Object.keys(cities) as City[]) {
      const x = nearX(cities[city].x, eye.x);
      const y = nearY(cities[city].y, eye.y);
      if (Math.hypot(x - eye.x, y - eye.y) > reach + 40) continue;
      const people = PEOPLE[cities[city].people];
      for (const [n, [dx, dy, z, turn]] of (this.spots[city] ?? []).entries()) {
        if (n > 30 * busy + 4) break;
        const [px, py] = [x + dx * GRAND, y + dy * GRAND];
        const who = people[(n * 5) % people.length];
        this.free(who, px, py, z * GRAND, turn + Math.sin(time * 1.4 + n * 1.7) * 0.25, 1.24 * (SIZE[who] ?? 1), this.level(Math.hypot(px - eye.x, py - eye.y), eye), time * 1.6 + n, 0.05, 0, n % 9 === 4 ? 0.02 : 0);
      }
    }
  }
  /** Those who live in the open: they graze, look around and move on a little. */
  private animals(i: number, j: number, bx: number, by: number, kinds: string[], many: number, eye: Eye, time: number) {
    if (dice(i, j, 60) > 0.62) return;
    const kind = kinds[Math.floor(dice(i, j, 61) * kinds.length)];
    for (let n = 0; n < many; n++) {
      const beat = time * 0.09 + dice(i, j, 62 + n) * 20;
      const leg = Math.floor(beat);
      const go = Math.min(1, mod(beat, 1) * 2.6);
      const spot = (k: number): [number, number] => [(dice(i * 3 + n, j, 1000 + mod(k, 50)) - 0.5) * 8, (dice(i, j * 3 + n, 1100 + mod(k, 50)) - 0.5) * 8];
      const [a, b] = [spot(leg), spot(leg + 1)];
      const [x, y] = [bx + a[0] + (b[0] - a[0]) * go, by + a[1] + (b[1] - a[1]) * go];
      const land = kindOf(i, j) === 'wild' ? hillAt(mod(x - X0, WX) + X0, mod(y - Y0, WY) + Y0) : 0.12;
      if (land < 0 || land > 17) continue;
      this.free(kind, x, y, land + 0.18, Math.atan2(b[0] - a[0], -(b[1] - a[1])), 1.1, this.level(Math.hypot(x - eye.x, y - eye.y), eye), time * 8 + n, go < 1 ? 0.5 : 0);
    }
  }
  private zoo(i: number, j: number, bx: number, by: number, eye: Eye, time: number) {
    for (const [n, kind] of ZOO[Math.floor(dice(i, j, 66) * ZOO.length)].entries()) for (let m = 0; m < 2; m++) {
      const angle = time * (0.16 + 0.05 * n) + m * Math.PI + n;
      const x = bx + (n % 2 ? 2.4 : -2.4) + Math.cos(angle) * 0.95;
      const y = by + (n < 2 ? -2.4 : 2.4) + Math.sin(angle) * 0.95;
      this.free(kind, x, y, 0.32, angle + Math.PI, 0.9, this.level(Math.hypot(x - eye.x, y - eye.y), eye), time * 5 + m, 0.35);
    }
  }
  /** A few birds together. They pick at the ground, hop, and fly up when somebody comes. */
  private birds(i: number, j: number, bx: number, by: number, kinds: string[], eye: Eye, time: number) {
    const kind = kinds[Math.floor(dice(i, j, 67) * kinds.length)];
    const [cx, cy] = [bx + (dice(i, j, 68) - 0.5) * 6, by - 4.7];
    const near = eye.me ? Math.hypot(nearX(eye.me.x, cx) - cx, nearY(eye.me.y, cy) - cy) : 99;
    const up = near < 5 ? (1 - near / 5) * 5 : 0;
    for (let n = 0; n < 5; n++) {
      const beat = Math.floor(time * 0.5 + n * 0.37);
      const x = cx + (dice(n, beat, 69) - 0.5) * 0.35 + (n - 2) * 0.6 * (1 + up * 0.5);
      const y = cy + (n % 2) * 0.35 + up * 0.3 * (n - 2);
      this.free(kind, x, y, 0.27 + up * (1 + n * 0.2), dice(n, beat, 70) * 6.3, 1.15, this.level(Math.hypot(x - eye.x, y - eye.y), eye), time * 9 + n * 2, 0.2, 0, up ? 0.05 : 0.02);
    }
  }
  /** In front of the owner's home. */
  private guards(bx: number, by: number, eye: Eye, time: number) {
    for (let n = 0; n < 6; n++) {
      const x = bx - 3.6 + n * 1.45;
      const y = by - 5.05;
      this.free(['bodyguard', 'bouncer', 'guard'][n % 3], x, y, 0.27, Math.sin(time * 0.3 + n * 2) * 0.5, n % 3 === 2 ? 1.25 : 1.5, this.level(Math.hypot(x - eye.x, y - eye.y), eye), time + n, 0.02);
    }
    for (const [n, model] of ['red-sports-car', 'black-suv', 'supercar', 'luxury-convertible'].entries()) {
      const x = bx - 4.4 + n * 2.9;
      this.vehicle(model, x, by - 3.9, 0.45, 0.5, Math.hypot(x - eye.x, by - 3.9 - eye.y), eye);
    }
    const [hx, hy] = [bx - 6.1 * HOME.size, by - 0.6 * HOME.size];
    if (eye.me?.riding !== HELI) this.free(HELI, hx, hy, this.deck, 0.6, 1, this.level(Math.hypot(hx - eye.x, hy - eye.y), eye, 2));
  }
  /** How high the landing deck of the home lies. */
  deck = 30;

  /** The owner, and whoever goes with them: guards on foot, a police car and dark cars on the road. */
  private court(eye: Eye, time: number) {
    const { me } = eye;
    if (!me) { this.trail = []; return; }
    const [last] = this.trail;
    const jump = last && Math.hypot(me.x - last[0], me.y - last[1]) > 6;
    if (jump) this.trail = [];
    if (!this.trail.length) for (let n = 0; n < 90; n++) this.trail.push([me.x - Math.sin(me.look) * n * 0.2, me.y - Math.cos(me.look) * n * 0.2, me.look]);
    else if (Math.hypot(me.x - last[0], me.y - last[1]) > 0.2) { this.trail.unshift([me.x, me.y, me.look]); this.trail.length = Math.min(this.trail.length, 90); }
    const behind = (far: number) => this.trail[Math.min(this.trail.length - 1, Math.round(far / 0.2))];
    if (me.riding) {
      const turn = Math.PI / 2 - me.look;
      const model = this.models.name(me.riding, 3);
      this.stack(model).add(me.x, me.y, me.z, turn, me.big ?? 1, me.big ?? 1);
      this.stack(model).lean(me.nose, me.lean);
      if (me.riding === HELI) this.stack('rotor').add(me.x, me.y, me.z + 1.18, time * 24, 0.8, 0.8);
      const rider = RIDES[me.riding]?.rider;
      if (rider) this.free(rider[0], me.x - Math.cos(turn) * 0.12, me.y - Math.sin(turn) * 0.12, me.z + 0.17, turn + Math.PI / 2, 0.94, 3, 0, 0, 1);
      if (me.convoy && me.z < 2) for (const [n, name] of ['black-suv', 'black-suv', 'black-and-white-police-car'].entries()) { const [x, y, look] = behind(5.4 + n * 2.7); this.vehicle(name, x, y, 0.22, Math.PI / 2 - look, Math.hypot(x - eye.x, y - eye.y), eye); }
      return;
    }
    if (!me.convoy) return;
    const moves = me.speed > 0.3;
    for (let n = 0; n < 4; n++) {
      const [x, y, look] = behind(n < 2 ? 1.1 : 2.1);
      const side = n % 2 ? 1.05 : -1.05;
      this.free(n < 2 ? 'bodyguard' : 'bouncer', x + Math.cos(look) * side, y - Math.sin(look) * side, 0.24, Math.PI - look + (moves ? 0 : Math.sin(time * 0.4 + n * 2) * 0.9), 1.5, 3, time * 9 + n, moves ? 0.62 : 0.02);
    }
  }
  spots: Partial<Record<City, number[][]>> = {};

  /** Trains on their pillars. They wait at every station. */
  private roll(eye: Eye, time: number) {
    for (const train of TRAINS) {
      const line = LINES[train.line];
      const middleOf = at(line);
      const front = head(train, time);
      const side = train.way * (line.along ? 0.7 : -0.7);
      let back = 0;
      for (const [n, [name, long]] of train.parts.entries()) {
        const s = front - train.way * (back + long / 2);
        back += long + 0.12;
        const x = nearX(line.along ? middleOf + side : X0 + s, eye.x);
        const y = nearY(line.along ? Y0 + s : middleOf + side, eye.y);
        const off = Math.hypot(x - eye.x, y - eye.y);
        if (off > 300) continue;
        const tail = n > 0 && n === train.parts.length - 1 && name === train.parts[0][0];
        const turn = (line.along ? Math.PI / 2 : 0) + (train.way < 0 !== tail ? Math.PI : 0);
        this.free(name, x, y, line.high + 0.42, turn, 1, this.level(off, eye, 2.6));
      }
    }
    // The fast road next to it: everybody at the same speed.
    for (const line of LINES) if (line.kind === 'road') for (const way of [1, -1] as const) {
      const round = line.along ? WY : WX;
      const step = round / Math.floor(round / 9.5);
      const here = line.along ? eye.y - Y0 : eye.x - X0;
      const shift = time * 11 * way;
      const first = Math.floor((here - 150 - shift) / step);
      for (let n = first; n < first + 300 / step; n++) {
        const k = mod(n, Math.round(round / step));
        if (dice(k, line.line + way, 70) < 0.3) continue;
        const s = n * step + shift;
        const x = nearX(line.along ? at(line) + way * 0.95 : X0 + s, eye.x);
        const y = nearY(line.along ? Y0 + s : at(line) - way * 0.95, eye.y);
        this.vehicle(rideOf('world', dice(k, line.line + way, 71)), x, y, line.high + 0.32, line.along ? (Math.PI / 2) * way : way > 0 ? 0 : Math.PI, Math.hypot(x - eye.x, y - eye.y), eye);
      }
    }
  }
  private fly(eye: Eye, time: number, grey: number) {
    const day = HOUR(eye.hour, 6, 19.5);
    const put = (name: string, x: number, y: number, z: number, turn: number, size = 1, tall = size, tint = '#ffffff') => {
      const nx = nearX(x, eye.x);
      const ny = nearY(y, eye.y);
      if (Math.hypot(nx - eye.x, ny - eye.y) < 420) this.stack(name).add(nx, ny, z, turn, size, tall, colour(tint));
    };
    const fine = this.fine.bind(this);
    // They pull a long cloth with letters on it through the sky.
    for (let n = 0; n < 7; n++) {
      const angle = time * (0.075 + n * 0.004) * (n % 2 ? 1 : -1) + n * 2.3;
      const way = n % 2 ? 1 : -1;
      const [cx, cy, wide, z] = [n < 2 ? 6 : mod(n * 156 - 200, WX), n < 2 ? 20 : mod(n * 137, WY), 46 + n * 9, 30 + n * 2.5];
      const turn = angle + (Math.PI / 2) * way;
      const [x, y] = [cx + Math.cos(angle) * wide, cy + Math.sin(angle) * wide * 0.8];
      fine('cartoon-biplane', x, y, z, turn, 1.3);
      put('cloth', x - Math.cos(turn) * 8.4, y - Math.sin(turn) * 8.4, z - 0.4, turn, 12, 2);
    }
    // Parcels on their way above the streets.
    if (eye.high < 90) for (let n = 0; n < 9; n++) {
      const along = n % 2;
      const line = Math.round((along ? eye.x - X0 : eye.y - Y0) / PT) + (n % 5) - 2;
      const s = mod(time * (3 + n * 0.3) * (n % 3 ? 1 : -1) + n * 37, 120) - 60;
      const here = along ? eye.y : eye.x;
      const s2 = here + mod(s - here + 60, 120) - 60;
      fine('package-delivery-drone', along ? X0 + line * PT : s2, along ? s2 : Y0 + line * PT, 7.5 + (n % 3) * 1.6 + Math.sin(time * 2 + n) * 0.12, (along ? Math.PI / 2 : 0) + (n % 3 ? 0 : Math.PI), 1);
    }
    // Every minute and a half a rocket leaves the space centre.
    {
      const t = mod(time, 90) - 62;
      const [px, py] = [X0 + 26.5 * PT, Y0 + 33.5 * PT];
      const up = t < 0 ? 0 : t * t * 0.55;
      const name = Math.floor(time / 90) % 2 ? 'rocket-with-side-boosters' : 'multistage-launch-rocket';
      if (up < 330) fine(name, px, py, 0.9 + up, 0);
      if (t > -3 && up < 330) {
        put('lamp', px, py, 0.4 + up - 1.6, time * 9, 4.5, 6 + Math.sin(time * 40), '#ffb45e');
        for (let n = 0; n < 16; n++) { const age = mod(time * 0.9 + n / 16, 1); put('cloud', px + Math.sin(n * 2.4) * (1 + age * 6), py + Math.cos(n * 2.4) * (1 + age * 6), Math.max(0.6, up - 2 - age * 26 + (up < 26 ? age * 8 : 0)), n, 0.5 + age * 1.5, 0.45 + age); }
      }
    }
    // High above, from one end of the world to the other.
    for (const [n, name] of ['commercial-passenger-airliner', 'cartoon-passenger-airplane', 'double-deck-superjumbo-airliner', 'red-passenger-airliner', 'private-business-jet'].entries()) {
      const way = n % 2 ? -1 : 1;
      fine(name, mod(time * (15 + n * 2) * way + n * 190, WX), n * 128 + 40 * Math.sin(time * 0.05 + n), 58 + n * 6, way > 0 ? 0 : Math.PI, 1.9);
    }
    for (const [n, name] of ['cartoon-biplane', 'seaplane-with-floats', 'white-glider-sailplane'].entries()) {
      const angle = time * (0.09 + n * 0.02) + n * 2;
      const wide = 60 + n * 38;
      fine(name, 6 + Math.cos(angle) * wide, 30 + n * 90 + Math.sin(angle) * wide * 0.8, 44 + n * 5, angle + Math.PI / 2, 1.7);
    }
    // Every airport has its own coming and going.
    for (const [n, port] of RUNWAYS.entries()) for (let m = 0; m < 2; m++) {
      const t = mod(time * 0.021 + m * 0.5 + n * 0.21, 1);
      const { far, height, tip } = flight(t, port.long);
      const name = [['commercial-passenger-airliner', 'private-business-jet'], ['red-passenger-airliner', 'cartoon-passenger-airplane'], ['double-deck-superjumbo-airliner', 'commercial-passenger-airliner']][n][m];
      fine(name, port.x + (port.along ? 0 : -far), port.y + (port.along ? far : 0), 0.35 + height, port.along ? Math.PI / 2 : Math.PI, 1.7, tip);
    }
    for (const [n, name] of ['police-helicopter', 'air-ambulance-helicopter', 'civilian-utility-helicopter'].entries()) {
      const angle = time * 0.16 + n * 2.1;
      const [x, y, z] = [6 + Math.cos(angle) * (48 + n * 70), 50 + Math.sin(angle) * (40 + n * 45), 39 + n * 5];
      fine(name, x, y, z, angle + Math.PI / 2, 1.5);
      put('rotor', x, y, z + 1.75, time * 22, 1.1);
    }
    for (let n = 0; n < 14; n++) fine(n % 5 === 4 ? 'cartoon-blimp' : 'rainbow-hot-air-balloon', dice(n, 3) * WX + Math.sin(time * 0.03 + n) * 12, dice(n, 4) * WY + time * 0.4, 32 + dice(n, 5) * 20 + Math.sin(time * 0.3 + n) * 1.6, n, 1.9 + dice(n, 6) * 0.8);
    for (let n = 0; n < 26 + grey * 30; n++) put('cloud', dice(n, 7) * WX + time * 0.9, dice(n, 8) * WY, 66 + dice(n, 9) * 26, 0, 3 + dice(n, 10) * 4, 2 + dice(n, 11) * 2.4);
    for (let n = 0; n < 6 * day; n++) {
      const fall = mod(time * 0.02 + n / 6, 1);
      fine('ram-air-skydiving-parachute', 10 + n * 4 + Math.sin(time * 0.4 + n) * 6, -58 + n * 5 + fall * 10, 74 * (1 - fall), time * 0.2 + n, 1.5);
    }
    this.duty.base(eye, time);
    this.duty.ports(eye, time);
    const ships: [string, number][] = [['cartoon-sailboat', 1.5], ['red-sailboat', 1.4], ['luxury-motor-yacht', 1.4], ['red-speedboat', 1.2], ['passenger-car-ferry', 1.5], ['cartoon-sailboat', 1.3], ['red-sailboat', 1.2], ['cartoon-cruise-ship', 1.6], ['luxury-motor-yacht', 1.2]];
    for (const [n, [name, size]] of ships.entries()) {
      const way = n % 2 ? 1 : -1;
      const angle = time * (0.035 + n * 0.004) * way + n * 1.3;
      fine(name, -9.5 + Math.cos(angle) * (14 + n * 2.6), -84 + Math.sin(angle) * (9 + n * 2.4), -1.3 + Math.sin(time + n) * 0.05, angle + (Math.PI / 2) * way, size);
    }
    for (let n = 0; n < 5; n++) { const angle = time * 0.03 + n * 1.25; fine(ships[n % 4][0], 6.5 + Math.cos(angle) * 26, 421.5 + Math.sin(angle) * 12, 9.5, angle + Math.PI / 2, 1.2); }
    for (let n = 0; n < 3; n++) { const leap = mod(time * 0.35 + n * 0.33, 1); const up = Math.sin(leap * Math.PI * 2) * 1.7; if (up > -0.6) fine(n ? 'dolphin' : 'whale', -30 + n * 22 + leap * 7, -84 + n * 7, -1.9 + up, Math.PI / 2, 1.3); }
    for (let n = 0; n < 5; n++) { const angle = time * (0.2 + n * 0.02) + n * 1.3; fine('flying-bald-eagle', eye.x + Math.cos(angle) * (16 + n * 7), eye.y + Math.sin(angle) * (16 + n * 7), 17 + n * 3, angle + Math.PI, 2.2); }
    if (day > 0.1) for (let flock = 0; flock < 7; flock++) {
      const angle = time * (0.05 + flock * 0.006) + flock * 1.9;
      const wide = 34 + flock * 16;
      for (let n = 0; n < 13; n++) {
        const row = Math.ceil(n / 2) * (n % 2 ? 1 : -1);
        const lag = angle - Math.abs(row) * (1.5 / wide);
        const r = wide + row * 1.25;
        put('bird', eye.x + Math.cos(lag) * r, eye.y + Math.sin(lag) * r, 22 + flock * 5 + Math.sin(time * 1.1 + n) * 0.6, lag + Math.PI / 2, 1.25, 1.25 + 1.6 * Math.sin(time * 9 + n * 1.3), flock % 3 === 1 ? '#ffb4c8' : flock % 3 === 2 ? '#a9c4ff' : '#ffffff');
      }
    }
    // The lights at the crossings: the ones the cars obey.
    const [ci, cj] = [Math.round((eye.x - X0) / PT), Math.round((eye.y - Y0) / PT)];
    if (eye.high < 40) for (let di = -3; di <= 3; di++) for (let dj = -3; dj <= 3; dj++) {
      const [i, j] = [ci + di, cj + dj];
      if (kindOf(i, j) !== 'street') continue;
      const odd = mod(i, 2) ^ mod(j, 2);
      const beat = time / 7 + odd;
      const go = Math.floor(beat) % 2 === 1;
      const [x, y] = [X0 + i * PT + 1.55, Y0 + j * PT + 1.55];
      this.stack('lamp').add(x, y, 2.35, 0, 1, 1, colour(beat % 1 > 0.86 ? '#ffc94d' : go ? '#5fe08a' : '#ff6b6b'));
    }
  }
  move(dt: number, time: number, eye: Eye, grey: number) {
    this.stacks.forEach((stack) => stack.clear());
    this.sees = eye.sees;
    this.eye = eye;
    this.drive(dt, eye, time);
    this.walk(eye, time, dt);
    this.court(eye, time);
    this.duty.inspect(eye, time);
    this.roll(eye, time);
    this.fly(eye, time, grey);
    this.stacks.forEach((stack) => stack.done());
  }
}
export const HELI = 'sightseeing-tour-helicopter';
export const canWalk = (x: number, y: number, walls: Partial<Record<string, (x: number, y: number) => boolean>>) => {
  const i = Math.floor((x - X0) / PT);
  const j = Math.floor((y - Y0) / PT);
  const kind = kindOf(i, j);
  const [cx, cy] = middle(mod(i, NX), mod(j, NY));
  const [mx, my] = [nearX(x, cx), nearY(y, cy)];
  const inside = Math.max(Math.abs(mx - cx), Math.abs(my - cy));
  if (kind === 'newyork' && ashore(mx, my)[0] !== mx) return false;
  if (kind === 'newyork') return walls.newyork ? !walls.newyork(mx, my) : inside > 4.6;
  if (kind === 'water') return Math.round((my - Y0) / PT) !== undefined && [j, j + 1].some((line) => bridged(i, line) && Math.abs(my - Y0 - mod(line, NY) * PT) < 2) || inside > 3.6;
  if (kind === 'street') return inside > 4.45 || !!specials().get(`${mod(i, NX)},${mod(j, NY)}`) && inside > 4.1;
  if (kind === 'field') return true;
  if (kind === 'pad') {
    const { city } = cityAt(i, j);
    if (!city || city === 'newyork') return true;
    const wall = walls[city];
    return !wall || !wall((mx - nearX(cities[city].x, mx)) / GRAND, (my - nearY(cities[city].y, my)) / GRAND);
  }
  return true;
};
