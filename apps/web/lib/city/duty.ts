import { POLICE } from './kinds';
import type { Eye } from './life';
import { cities, dice, kindOf, mod, nearX, nearY, PT, sandy, specials, X0, Y0, type City, type Quarters } from './map';

/** What `Life` lends to those on duty. */
export interface Hands {
  free: (name: string, x: number, y: number, z: number, turn: number, size: number, level: number, step?: number, swing?: number, sits?: number, hops?: number) => void;
  level: (off: number, eye: Eye, size?: number) => number;
  thing: (name: string, x: number, y: number, z: number, turn: number, size?: number, tall?: number, tint?: string) => void;
  fine: (name: string, x: number, y: number, z: number, turn: number, size?: number, tip?: number, roll?: number) => void;
}
const smooth = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Where the inspector of a city goes around: along the inside of the streets around its landmarks. */
const ROUND = (city: Quarters): [number, number, number] => (city === 'newyork' ? [0, 0, 17.9] : [cities[city].x, cities[city].y, 50.4]);
const [WALK, CHECK, PACE] = [15, 8, 1.25];
const CHECKS = ['the road and its lines', 'the crossing', 'the lamps and the lights', 'the houses on this side', 'the shops', 'the pavement', 'the screens', 'the trees and the lawns'];
export interface Round { x: number; y: number; state: 'walks' | 'checks' | 'repairs'; about: string; checks: number }

/** Everybody who looks after the world: inspectors and their workers, police, soldiers, those at the ports and on the beach. */
export class Duty {
  readonly rounds = new Map<Quarters, Round>();
  constructor(private readonly hands: Hands) {}
  private salute(x: number, y: number, eye: Eye, far = 4.2) {
    const { me } = eye;
    if (!me || me.riding && me.z > 2) return;
    const [mx, my] = [nearX(me.x, x) - x, nearY(me.y, y) - y];
    return Math.hypot(mx, my) < far ? Math.atan2(mx, -my) : undefined;
  }
  private person(who: string, x: number, y: number, z: number, turn: number, eye: Eye, step = 0, swing = 0.02, size = 1.42) {
    const [nx, ny] = [nearX(x, eye.x), nearY(y, eye.y)];
    const off = Math.hypot(nx - eye.x, ny - eye.y);
    if (off > Math.min(150, eye.far + 30)) return;
    const seen = swing < 0.1 ? this.salute(nx, ny, eye) : undefined;
    this.hands.free(who, nx, ny, z, seen ?? turn, size, this.hands.level(off, eye), step, swing);
  }

  inspect(eye: Eye, time: number) {
    for (const city of ['newyork', ...Object.keys(cities)] as Quarters[]) {
      const [cx, cy, half] = ROUND(city);
      const seed = city.length * 7 + city.charCodeAt(0);
      const beat = (time + seed * 3) / (WALK + CHECK);
      const stop = Math.floor(beat);
      const now = mod(beat, 1) * (WALK + CHECK);
      const leg = WALK * PACE;
      const spot = (s: number): [number, number, number] => {
        s = mod(s, half * 8);
        const edge = Math.floor(s / (half * 2));
        const t = s - edge * half * 2 - half;
        const [dx, dy] = [[t, -half], [half, t], [-t, half], [-half, -t]][edge];
        return [cx + dx, cy + dy, (edge * Math.PI) / 2 + Math.PI / 2];
      };
      const [x, y, turn] = spot((stop + smooth(now / WALK) * 0.12 + Math.min(1, now / WALK) * 0.88) * leg);
      const repairs = (n: number) => dice(n, seed, 640) < 0.4;
      const state = now < WALK ? 'walks' : repairs(stop + 1) ? 'repairs' : 'checks';
      this.rounds.set(city, { x, y, state, about: CHECKS[mod(stop + 1, CHECKS.length)], checks: stop - Math.floor(seed / 8) });
      if (Math.hypot(nearX(x, eye.x) - eye.x, nearY(y, eye.y) - eye.y) > eye.far + 40) continue;
      const seen = this.salute(nearX(x, eye.x), nearY(y, eye.y), eye);
      const walks = state === 'walks' && seen === undefined;
      this.person(city.length % 2 ? 'engineer-in-hard-hat' : 'land-surveyor', x, y, 0.27, walks ? turn : turn - Math.PI / 2 + Math.sin(time * 0.8) * 0.5, eye, time * 7, walks ? 0.6 : 0.03, 1.5);
      // Whoever was called last is still at it when the inspector has already gone on.
      for (const n of [stop, stop + 1]) {
        if (!repairs(n)) continue;
        const grown = n === stop ? smooth((WALK * 0.8 - now) / 2) : smooth((now - WALK + 1) / 1.4);
        if (grown < 0.02) continue;
        const [sx, sy, way] = spot(n * leg);
        const [ax, ay] = [Math.sin(way), -Math.cos(way)];
        const at = (along: number, out: number): [number, number] => [nearX(sx + ax * along + ay * out, eye.x), nearY(sy + ay * along - ax * out, eye.y)];
        const level = this.hands.level(Math.hypot(...at(0, 0).map((v, k) => v - (k ? eye.y : eye.x)) as [number, number]), eye);
        this.hands.free('road-worker-with-jackhammer', ...at(1.6, 0.2), 0.27, way + 1, 1.4 * grown, level, time * 30, 0.03);
        this.hands.free('builder', ...at(2.5, -0.4), 0.27, way - 1.4, 1.3 * grown, level, time * 5, 0.12);
        this.hands.free('low-poly-construction-worker', ...at(2.6, 0.8), 0.27, way + 2.6, 1.3 * grown, level, time * 4, 0.1);
        for (let k = 0; k < 4; k++) this.hands.free('orange-traffic-cone', ...at(1 + k * 0.75, -0.95), 0.25, 0, grown, level);
      }
    }
  }

  /** On the blocks of the police and of the army of each country. */
  block(model: string, city: Quarters, i: number, j: number, bx: number, by: number, eye: Eye, time: number) {
    const { cops, soldier } = POLICE[city];
    if (model === 'police') {
      for (let n = 0; n < 5; n++) this.person(cops[n % 2], bx - 3.6 + n * 1.8, by - 4.75, 0.3, Math.sin(time * 0.3 + n * 2) * 0.6, eye, time + n);
      return;
    }
    const s = mod(time * 0.9 + dice(i, j, 650) * 40, 36);
    for (let n = 0; n < 6; n++) {
      const u = mod(s - n * 1.05, 36);
      const edge = Math.floor(u / 9);
      const t = u - edge * 9 - 4.5;
      const [dx, dy] = [[t, -4.75], [4.75, t], [-t, 4.75], [-4.75, -t]][edge];
      this.person(soldier, bx + dx, by + dy, 0.3, (edge * Math.PI) / 2 + Math.PI / 2, eye, time * 6, 0.62);
    }
    for (const side of [-1, 1]) this.person(soldier, bx + side * 1.1, by - 3.2, 0.3, 0, eye, time);
  }

  /** The owner's own army. */
  base(eye: Eye, time: number) {
    const { fine } = this.hands;
    const [x0, y0] = [X0 + 26 * PT, Y0 + 22 * PT];
    // The fleet lies on both sides.
    const sway = Math.sin(time * 0.7) * 0.04;
    fine('aircraft-carrier', x0 - 13.5, y0 + 6, -1.5 + sway, Math.PI / 2, 1);
    for (const [n, name] of ['modern-fighter-jet', 'stealth-fighter-jet', 'modern-fighter-jet'].entries()) fine(name, x0 - 13.5 + (n % 2 ? 1 : -1.4), y0 - 2 + n * 4, 1.55 + sway, 2, 0.34);
    fine('black-military-submarine', X0 + 41.2 * PT, y0 + 15, -1.75 + sway, Math.PI / 2, 1);
    fine('coast-guard-cutter', X0 + 40.7 * PT, y0 - 1, -1.4 - sway, -Math.PI / 2, 1);
    fine('coast-guard-cutter', X0 + 41.5 * PT, y0 + 1, -1.4 + sway, Math.PI / 2, 0.9);
    if (Math.hypot(nearX(6.5, eye.x) - eye.x, nearY(y0 + 13, eye.y) - eye.y) < eye.far + 90) {
      // Parade: they march up, turn round, march back.
      const [px, py] = [x0 + 7 * PT, y0 + 13];
      const lap = mod(time * 0.05, 1);
      const there = lap < 0.5 ? smooth(lap * 2) : 1 - smooth(lap * 2 - 1);
      const goes = Math.abs(mod(lap * 2, 1) - 0.5) < 0.42;
      for (let n = 0; n < 36; n++) this.person(n % 6 < 3 ? 'special-forces-soldier' : 'soldier-green', px - 5 + (n % 6) * 2, py - 9 + there * 9 + Math.floor(n / 6) * 1.7, 0.24, lap < 0.5 ? Math.PI : 0, eye, time * 7, goes ? 0.62 : 0.02);
      this.person('military-officer-in-dress-uniform', px + 8, py, 0.24, -Math.PI / 2, eye, time, 0.02, 1.5);
      for (let n = 0; n < 4; n++) this.person('robot-soldier', px + 10.4, py - 6 + n * 4, 0.24, -Math.PI / 2, eye, time, 0.02, 1.8);
      for (let n = 0; n < 6; n++) this.person(['navy-sailor-character', 'fighter-jet-pilot'][n % 2], x0 + 8.5 * PT + n * 9, y0 + 20.4, 0.24, Math.sin(n + time * 0.2), eye, time + n);
      for (const n of [-1, 1]) this.person('special-forces-soldier', x0 + 6.5 + n * 2.4, y0 + 24.2, 0.24, Math.PI, eye, time);
      for (let n = 0; n < 3; n++) { const s = mod(time * 2.2 + n * 34, 104); const back = s > 52; this.hands.fine(['military-utility-4x4', 'wheeled-armored-personnel-carrier', 'military-cargo-truck'][n], x0 + 20 + (back ? 104 - s : s), y0 + 13 + (back ? 0.9 : -0.9), 0.24, back ? Math.PI : 0, 1); }
    }
    // One takes off, three fly past together, the large ones go round high above.
    const t = mod(time * 0.028, 1);
    if (t < 0.6) { const s = t / 0.6; const far = s ** 2 * 330; const up = Math.max(0, far - 44); fine('modern-fighter-jet', x0 + 8 * PT + 6 + far, y0 + 3.1, 0.35 + up ** 1.3 * 0.09, 0, 0.95, up ? 0.22 : 0); }
    const round = -time * 0.11;
    for (let n = 0; n < 5; n++) { const lag = round + Math.abs(n - 2) * 0.05; const r = 120 + (n - 2) * 5; fine(n % 2 ? 'modern-fighter-jet' : 'stealth-fighter-jet', 6 + Math.cos(lag) * r, 70 + Math.sin(lag) * r * 0.8, 52, lag - Math.PI / 2, 1, 0, -0.4); }
    const slow = time * 0.04;
    fine('stealth-bomber-flying-wing', 6 + Math.cos(slow) * 170, 120 + Math.sin(slow) * 120, 66, slow + Math.PI / 2, 1.3);
    fine('military-cargo-plane', 6 + Math.cos(slow + 2) * 190, 120 + Math.sin(slow + 2) * 140, 60, slow + 2 + Math.PI / 2, 1.3);
    fine('radar-dome-surveillance-plane', 6 + Math.cos(slow + 4) * 180, 120 + Math.sin(slow + 4) * 130, 72, slow + 4 + Math.PI / 2, 1.3);
    const near = time * 0.17;
    fine('military-surveillance-drone', 6 + Math.cos(near) * 60, 165 + Math.sin(near) * 40, 30, near + Math.PI / 2, 1);
  }

  /** Ships come in, the cranes unload them and load them again, trucks take it away. */
  ports(eye: Eye, time: number) {
    const { fine, thing, free, level } = this.hands;
    const quayX = X0 + 26 * PT;
    const mid = Y0 + 5.5 * PT;
    const round = 170;
    let docked = false;
    for (const [n, name] of ['cargo-container-ship', 'bulk-carrier-ship'].entries()) {
      const t = mod(time / round + n * 0.5, 1);
      const out = t < 0.3 ? 0 : smooth((t - 0.3) / 0.7);
      if (!out) docked = true;
      const angle = Math.PI + out * Math.PI * 2;
      const [x, y] = [quayX + 5.4 + 28 + Math.cos(angle) * 28, mid - 2 + Math.sin(angle) * 22];
      fine(name, x, y, -1.7 + Math.sin(time * 0.6 + n) * 0.05, Math.atan2(Math.cos(angle) * 22, -Math.sin(angle) * 28), 1);
      if (out > 0.02 && out < 0.98) fine('harbor-tugboat', x + Math.cos(angle) * 5.5, y + Math.sin(angle) * 5.5, -1.4, Math.atan2(Math.cos(angle) * 22, -Math.sin(angle) * 28), 0.9);
    }
    const east = X0 + 40 * PT;
    fine('oil-tanker-ship', east - 5, mid, -1.7 + Math.sin(time * 0.5) * 0.05, Math.PI / 2, 0.86);
    const [vx, vy] = [nearX(quayX, eye.x), nearY(mid, eye.y)];
    if (Math.hypot(vx - eye.x, vy - eye.y) > eye.far + 60) return;
    const boxes = ['#7fa8ee', '#f2a08e', '#f6cf86', '#8fd3b6'];
    for (let n = 0; n < 3; n++) {
      const y = nearY(Y0 + (4.5 + n) * PT, eye.y);
      const t = mod(time / 14 + n * 0.33, 1);
      const go = smooth((t - 0.22) / 0.42);
      const up = t < 0.22 ? smooth(t / 0.22) : t < 0.64 ? 1 : 1 - smooth((t - 0.64) / 0.22);
      const [from, to] = Math.floor(time / 14 + n * 0.33) % 2 ? [5.2, -5.6] : [-5.6, 5.2];
      if (docked && t < 0.9) {
        const x = vx + from + (to - from) * go;
        const low = (go < 0.5 ? from : to) > 0 ? 1.5 : 0.24;
        thing('crate', x, y, low + (6.2 - low) * up, Math.PI / 2, 1, 1, boxes[(Math.floor(time / 14 + n * 0.33) + n) % 4]);
        thing('stick', x, y, low + (6.2 - low) * up + 1.1, 0, 0.6, Math.max(0.05, (8.2 - (low + (6.2 - low) * up)) / 2.3), '#8d84b8');
      }
      const lap = mod(time * 2.1 + n * 23, 70);
      const back = lap > 35;
      const ty = Y0 + 4.2 * PT + (back ? 70 - lap : lap);
      free('container-truck', nearX(quayX - PT + (back ? 0.9 : -0.9), eye.x), nearY(ty, eye.y), 0.24, back ? -Math.PI / 2 : Math.PI / 2, 0.9, level(Math.hypot(vx - eye.x, vy - eye.y), eye, 1.4));
    }
    for (let n = 0; n < 9; n++) this.person(['warehouse-worker-character', 'navy-sailor-character', 'warehouse-worker-character'][n % 3], quayX - 5.6 + Math.sin(time * 0.23 + n * 2) * 1.2, Y0 + 4 * PT + 3 + n * 4.1, 0.24, Math.sin(time * 0.3 + n) * 2, eye, time * 5 + n, 0.25);
  }

  /** On the sand. */
  beach(i: number, j: number, bx: number, by: number, eye: Eye, time: number) {
    if (!sandy(i, j) || eye.hour < 7 || eye.hour > 20) return;
    const who = ['low-poly-beach-character', 'female-surfer', 'kid', 'boy', 'girl', 'mia', 'leo', 'low-poly-beach-character'];
    for (const [n, [di, dj]] of ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).entries()) {
      if (['water', 'field'].includes(kindOf(i + di, j + dj))) continue;
      for (let k = 0; k < 3; k++) {
        const along = (dice(i * 3 + k, j * 5 + n, 660) - 0.5) * 11 + Math.sin(time * 0.1 + k * 3) * 0.8;
        const out = 2.5 + dice(i * 5 + k, j * 3 + n, 661) * 1.5;
        const x = bx + di * (6.5 - out) - dj * along;
        const y = by + dj * (6.5 - out) + di * along;
        this.person(who[Math.floor(dice(i + k * 7, j + n, 662) * who.length)], x, y, 0.1 - 2.3 * Math.max(0, (out - 1.4) / 5) ** 1.8, (n * Math.PI) / 2 + Math.sin(time * 0.2 + k * 2) * 1.2, eye, time * 2 + k, 0.1, 1.25);
      }
      if (dice(i, j, 604 + n) < 0.16) this.person('lifeguard-character', bx + di * 3.6 - dj * 1.6, by + dj * 3.6 + di * 1.6, -0.25, (n * Math.PI) / 2, eye, time);
    }
  }
}
export { specials, type City };
