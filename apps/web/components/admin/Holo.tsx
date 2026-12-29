'use client';
import { useEffect, useRef } from 'react';
import { LOGO } from '@/lib/logo';

/** The first five are the door: closed, being tried, and open. The others are how Ziva feels. */
export type Mood = 'asleep' | 'ready' | 'checking' | 'wrong' | 'awake' | 'resting' | 'happy' | 'laughing' | 'cheeky' | 'loving' | 'surprised' | 'thinking' | 'sad' | 'calm';
export type Shape = 'core' | 'torus' | 'helix' | 'bloom' | 'swirl' | 'padlock' | 'heart' | 'globe' | 'logo' | (string & {});
type Point = [x: number, y: number, z: number];
type Color = [number, number, number];
type Face = 'laugh' | 'wink' | 'oh' | 'sad';
/** `felt` are the shapes a strong feeling takes, one after the other. Afterwards she is a hologram again. */
interface Look { shape?: Shape; felt?: [shape: Shape, ms: number][]; tint: Color; glow: number; turn: number }

const MOST = 4200;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TAU = Math.PI * 2;
const ICE: Color = [130, 214, 245];
const looks: Record<Mood, Look> = {
  asleep: { shape: 'padlock', tint: ICE, glow: 0.55, turn: 0 },
  ready: { shape: 'padlock', tint: ICE, glow: 0.85, turn: 0 },
  wrong: { shape: 'padlock', tint: ICE, glow: 1, turn: 0 },
  checking: { shape: 'swirl', tint: ICE, glow: 1, turn: 2.4 },
  awake: { felt: [['logo', 3600]], tint: ICE, glow: 1, turn: 0.4 },
  resting: { shape: 'core', tint: [104, 176, 214], glow: 0.62, turn: 0.12 },
  happy: { tint: [128, 226, 240], glow: 1, turn: 0.38 },
  calm: { tint: [130, 228, 208], glow: 0.92, turn: 0.22 },
  thinking: { shape: 'swirl', tint: ICE, glow: 1, turn: 1.1 },
  laughing: { felt: [['HA', 900], [':laugh', 3000]], tint: [255, 206, 122], glow: 1, turn: 0.5 },
  cheeky: { felt: [[':wink', 3000]], tint: [200, 172, 255], glow: 1, turn: 0.45 },
  loving: { felt: [['heart', 3800]], tint: [255, 150, 184], glow: 1, turn: 0.3 },
  surprised: { felt: [['!', 900], [':oh', 2400]], tint: [190, 240, 255], glow: 1, turn: 0.6 },
  sad: { felt: [[':sad', 4200]], tint: [122, 156, 240], glow: 0.8, turn: 0.14 },
};
/** What she drifts through while nothing special happens, and for how long each. */
const DRIFT: Shape[] = ['core', 'bloom', 'logo', 'core', 'torus', 'logo', 'core', 'helix'];
const DRIFT_FOR = 9000;

const ball = (i: number, of: number): Point => {
  const y = 1 - (2 * (i + 0.5)) / of;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * GOLDEN) * r, y, Math.sin(i * GOLDEN) * r];
};
/** Always the same "random" numbers, so that a point keeps its place. */
const any = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const padlock = (i: number): Point => {
  const [a, b, c] = [any(i, 1), any(i, 2), any(i, 3)];
  const z = (c - 0.5) * 0.3;
  if (i % 10 < 3) {
    const t = a * 1.5; // the shackle: up, over and down
    const w = 0.42 + (b - 0.5) * 0.1;
    if (t < 0.25) return [-w, -0.05 - t * 1.4, z * 0.5];
    if (t > 1.25) return [w, -0.05 - (1.5 - t) * 1.4, z * 0.5];
    const turn = (t - 0.25) * Math.PI;
    return [-Math.cos(turn) * w, -0.4 - Math.sin(turn) * w, z * 0.5];
  }
  if (i % 10 < 6) {
    const side = Math.floor(a * 4); // the edges of the body
    const along = b * 2 - 1;
    return side === 0 ? [along * 0.68, -0.05, z] : side === 1 ? [along * 0.68, 0.85, z] : [side === 2 ? -0.68 : 0.68, 0.4 + along * 0.45, z];
  }
  if (i % 10 === 6) {
    const turn = a * Math.PI * 2; // the keyhole
    return b < 0.6 ? [Math.cos(turn) * 0.12, 0.32 + Math.sin(turn) * 0.12, 0.16] : [(c - 0.5) * 0.08, 0.42 + a * 0.22, 0.16];
  }
  return [(a * 2 - 1) * 0.66, 0.4 + (b * 2 - 1) * 0.43, z];
};
const heart = (i: number): Point => {
  const t = any(i, 1) * Math.PI * 2;
  const full = i % 3 ? 1 : Math.sqrt(any(i, 2));
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [(x / 17) * full, (-(y + 2.5) / 15) * full, (any(i, 3) - 0.5) * 0.5 * (1.1 - full * 0.8)];
};
/** Lines around a ball, with the points on them evenly spread. */
const lines: Point[] = Array.from({ length: 25 }, (_, n) => ((n + 1) / 26) * Math.PI).flatMap((down, n) => {
  const count = Math.round(Math.sin(down) * 190);
  return Array.from({ length: count }, (_, k): Point => {
    const t = (k / count) * TAU + n * 0.4;
    return [Math.cos(t) * Math.sin(down), -Math.cos(down), Math.sin(t) * Math.sin(down)];
  });
});
/** Her resting form: a ball drawn in fine lines, with a bright heart and two rings around it. */
const core = (i: number): Point => {
  if (i % 12 === 0) return ball(i, MOST).map((v) => v * 0.2) as Point;
  if (i % 12 === 1) {
    const t = (i / MOST) * TAU * 5 + any(i, 1) * 0.02;
    const lean = i % 24 === 1 ? 0.42 : -0.62;
    return [Math.cos(t) * 1.2, Math.sin(t) * 1.2 * Math.sin(lean), Math.sin(t) * 1.2 * Math.cos(lean)];
  }
  // Every point of the lines once, but in no order, so that she comes together everywhere at the same time.
  return lines[(i * 1009) % lines.length];
};
const bloom = (i: number): Point => {
  const p = ball(i, MOST);
  const t = Math.atan2(p[2], p[0]);
  const r = 0.72 + 0.36 * Math.sin(5 * t + p[1] * 3) * (1 - p[1] * p[1]) * 0.9;
  return [p[0] * r * 1.1, p[1] * 0.95, p[2] * r * 1.1];
};
const torus = (i: number): Point => {
  const line = i % 14;
  const t = any(i, 1) * TAU;
  const a = (line / 14) * TAU + t * 3;
  const r = 0.78 + Math.cos(a) * 0.3;
  const [y, z] = [Math.sin(a) * 0.3, Math.sin(t) * r];
  return [Math.cos(t) * r, y * 0.5 - z * 0.87, z * 0.5 + y * 0.87]; // half upright, so that it opens and closes as it turns
};
const helix = (i: number): Point => {
  const y = any(i, 1) * 2 - 1;
  const t = y * 4.4;
  if (i % 4 === 0) {
    const rung = (Math.round((y * 4.4) / 0.42) * 0.42) / 4.4;
    const w = (any(i, 2) * 2 - 1) * 0.58;
    return [Math.cos(rung * 4.4) * w, rung * 1.12, Math.sin(rung * 4.4) * w];
  }
  const side = i % 2 ? 0 : Math.PI;
  const wide = 0.6 + (any(i, 3) - 0.5) * 0.09;
  return [Math.cos(t + side) * wide, y * 1.12, Math.sin(t + side) * wide];
};
/** Thoughts going round: a small galaxy. */
const swirl = (i: number): Point => {
  if (i % 7 === 0) return ball(i, MOST).map((v) => v * 0.24) as Point;
  const out = Math.sqrt(any(i, 1));
  const t = out * 4.6 + ((i % 3) / 3) * TAU + (any(i, 2) - 0.5) * 0.7;
  const r = 0.24 + out * 0.98;
  return [Math.cos(t) * r, Math.sin(t) * r * 0.42 + (any(i, 3) - 0.5) * 0.12 * (1.2 - out), Math.sin(t) * r];
};
const globe = (i: number, of: number): Point => {
  if (i % 4 === 0) return ball(i, of);
  const t = any(i, 1) * Math.PI * 2;
  if (i % 4 === 1) {
    const high = ((i >> 2) % 5) / 3 - 2 / 3;
    const r = Math.sqrt(1 - high * high);
    return [Math.cos(t) * r, high, Math.sin(t) * r];
  }
  const side = (((i >> 2) % 6) / 6) * Math.PI;
  return [Math.cos(t) * Math.cos(side), Math.sin(t), Math.cos(t) * Math.sin(side)];
};
/** Whatever is drawn on a sheet of 200 by 200, as a cloud. */
const drawn = (draw: (pen: CanvasRenderingContext2D) => void, some: (i: number) => Point | undefined = () => undefined): Point[] => {
  const paper = document.createElement('canvas');
  paper.width = paper.height = 200;
  const pen = paper.getContext('2d', { willReadFrequently: true })!;
  draw(pen);
  const { data } = pen.getImageData(0, 0, 200, 200);
  const inked: [number, number][] = [];
  for (let y = 0; y < 200; y++) for (let x = 0; x < 200; x++) if (data[(y * 200 + x) * 4 + 3] > 120) inked.push([x, y]);
  if (!inked.length) return Array.from({ length: MOST }, (_, i) => ball(i, MOST));
  return Array.from({ length: MOST }, (_, i) => {
    const other = some(i);
    if (other) return other;
    const [x, y] = inked[Math.floor(any(i, 4) * inked.length)];
    return [(x + any(i, 5) - 100) / 80, (y + any(i, 6) - 100) / 80, (any(i, 7) - 0.5) * 0.16];
  });
};
/** Anything a keyboard can write. */
const written = (text: string) =>
  drawn((pen) => {
    pen.font = '700 92px system-ui, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(text, 100, 104, 190);
  });
/** The owner's logo as a solid piece of light: a front, a back, and edges between them that catch the light. */
const logo = () => {
  const sheet = 200;
  const size = 0.5;
  const strokes = LOGO.map((path) => new Path2D(path));
  const onSheet = (pen: CanvasRenderingContext2D) => pen.setTransform(size, 0, 0, size, (sheet - 290 * size) / 2, (sheet - 320 * size) / 2);
  const face = drawn((pen) => {
    onSheet(pen);
    for (const stroke of strokes) pen.fill(stroke);
  });
  const edge = drawn((pen) => {
    onSheet(pen);
    pen.lineWidth = 2.4;
    for (const stroke of strokes) pen.stroke(stroke);
  });
  const deep = 0.09;
  return face.map(([x, y], i): Point => {
    if (i % 5 < 2) return [edge[i][0], edge[i][1], deep];
    if (i % 5 === 2) return [edge[i][0], edge[i][1], i % 2 ? -deep : (any(i, 8) * 2 - 1) * deep];
    return [x, y, deep];
  });
};
/** Her own light gathers into an expression: two eyes, a mouth and the outline of a face. */
const faceOf = (face: Face) =>
  drawn(
    (pen) => {
      pen.lineCap = 'round';
      pen.lineWidth = 9;
      const line = (path: () => void, fill = false) => {
        pen.beginPath();
        path();
        if (fill) pen.fill();
        else pen.stroke();
      };
      for (const side of [-1, 1]) {
        const x = 100 + side * 27;
        if (face === 'laugh') line(() => pen.arc(x, 88, 13, Math.PI + 0.2, -0.2));
        else if (face === 'wink' && side === 1) line(() => pen.arc(x, 76, 13, 0.3, Math.PI - 0.3));
        else line(() => pen.ellipse(x, 82, face === 'oh' ? 10 : 8, face === 'oh' ? 15 : 12, 0, 0, 7), true);
        if (face === 'sad') line(() => {
          pen.moveTo(x + side * 14, 66);
          pen.lineTo(x - side * 8, 57);
        });
      }
      if (face === 'laugh') line(() => {
        pen.arc(100, 108, 30, 0, Math.PI);
        pen.closePath();
      }, true);
      else if (face === 'oh') line(() => pen.ellipse(100, 130, 11, 15, 0, 0, 7));
      else if (face === 'sad') line(() => pen.arc(100, 148, 24, Math.PI + 0.55, -0.55));
      else line(() => pen.arc(102, 96, 34, 0.35, Math.PI - 0.7));
    },
    (i) => {
      if (i % 5 > 1) return;
      const t = any(i, 1) * TAU;
      const r = i % 5 ? 1.06 + any(i, 2) * 0.03 : Math.sqrt(any(i, 2)) * 1.02;
      return [Math.cos(t) * r, Math.sin(t) * r, i % 5 ? 0 : -0.35];
    },
  );
/** These turn all the way round. Everything else is read from the front, and only sways. */
const SOLID: Partial<Record<Shape, (i: number, of: number) => Point>> = { core, bloom, torus, helix, swirl, globe };
const made = new Map<string, Point[]>();
function pointsOf(shape: Shape) {
  let points = made.get(shape);
  if (!points) {
    const known = SOLID[shape as 'core'] ?? { padlock, heart }[shape as 'heart'];
    points = known ? Array.from({ length: MOST }, (_, i) => known(i, MOST)) : shape === 'logo' ? logo() : shape.startsWith(':') ? faceOf(shape.slice(1) as Face) : written(shape);
    made.set(shape, points);
  }
  return points;
}

interface Props {
  mood: Mood;
  className?: string;
  /** Ziva only: whether she hears or speaks. */
  doing?: 'listening' | 'talking';
  /** How loud she is this moment, from 0 to 1. */
  level?: () => number;
  /** A shape to take instead of the one of her mood. */
  shape?: Shape;
  /** Goes up every time she feels something, also when it is the same thing again. */
  beat?: number;
  /** Fewer points for a small picture. */
  points?: number;
}

/** A hologram: a padlock while the admin is closed, and a living form of light once it is open. Her face only shows for a moment, when she feels something. */
export function Holo({ mood, className, doing, level, shape, beat = 0, points = MOST }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ mood, doing, level, shape, beat });
  const since = useRef(0);
  const draw = useRef<() => void>(undefined);
  useEffect(() => {
    if (now.current.mood !== mood || now.current.beat !== beat || !since.current) since.current = performance.now();
    now.current = { mood, doing, level, shape, beat };
    draw.current?.();
  }, [mood, doing, level, shape, beat]);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wide = 0;
    let high = 0;
    let frame = 0;
    let last = performance.now();
    const born = last;
    let turn = 0;
    let light = 0;
    let loud = 0;
    let flow = 1;
    let sway = 0;
    let seen = true;
    let before: Shape | undefined;
    let changed = 0;
    const tint = [...looks[now.current.mood].tint] as Color;
    const mouse = { x: 0, y: 0 };
    // Fewer points are spread over the whole shape, not cut off its end.
    const nth = Array.from({ length: points }, (_, i) => Math.floor((i * MOST) / points));
    const at = nth.map((i) => ball(i, MOST).map((v) => v * 0.1) as Point);
    if (calm) light = 1;

    const paint = (time: number) => {
      if (!wide || !high) return;
      const passed = Math.min(60, Math.max(0, time - last));
      last = time;
      const { mood: feel, doing: busy, level: how, shape: wish } = now.current;
      const look = looks[feel];
      const age = time - since.current;
      const slowly = (ms: number) => (calm ? 1 : 1 - Math.exp(-passed / ms));

      let shown = wish ?? look.shape;
      if (!shown) {
        let left = age;
        for (const [felt, ms] of look.felt ?? []) {
          if (left < ms || calm) {
            shown = felt;
            if (!calm || felt.startsWith(':')) break;
          }
          left -= ms;
        }
        shown ??= calm ? 'core' : DRIFT[Math.floor((time - born) / DRIFT_FOR) % DRIFT.length];
      }
      if (shown !== before) [before, changed] = [shown, time];
      const solid = shown in SOLID;
      const face = shown.startsWith(':');
      const felt = !solid && shown !== 'padlock' && (!wish || shown === 'logo');

      light += (look.glow - light) * slowly(500);
      loud += ((busy === 'talking' ? Math.min(1, how?.() ?? 0) : 0) - loud) * slowly(60);
      flow += ((solid && shown !== 'globe' ? 1 : 0) - flow) * slowly(300);
      // A feeling colours her while it lasts. After it only a breath of the colour stays.
      const warm = felt || !look.felt ? 1 : 0.3;
      for (let k = 0; k < 3; k++) tint[k] += (ICE[k] + (look.tint[k] - ICE[k]) * warm - tint[k]) * slowly(420);
      const seconds = time / 1000;
      if (!calm) turn += (passed / 1000) * (look.felt && !felt ? 0.35 : look.turn) * (busy === 'talking' ? 1.5 : 1);
      // Whatever has to be read turns to the front the short way, and sways there.
      const front = calm ? 0 : Math.sin(time / 1900) * (shown === 'logo' ? 0.42 : 0.22) + mouse.x * (shown === 'logo' ? 0.12 : 0.4);
      if (solid) sway = turn;
      else {
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        turn += (front - turn) * slowly(260);
        sway = turn;
      }
      const [sin, cos] = [Math.sin(sway), Math.cos(sway)];
      const lean = solid ? 0.2 + mouse.y * 0.16 : mouse.y * 0.1;
      const [sinX, cosX] = [Math.sin(lean), Math.cos(lean)];

      const big = Math.min(wide, high);
      const size = big * 0.335;
      const stand = big > 150; // room for the light she stands in
      const shake = feel === 'wrong' && age < 600 && !calm ? Math.sin(age / 28) * (1 - age / 600) * size * 0.16 : 0;
      const bob = calm ? 0 : shown === ':laugh' || shown === 'HA' ? Math.abs(Math.sin(time / 95)) * size * -0.07 : Math.sin(time / 1500) * size * 0.03;
      const mx = wide / 2 + shake;
      const cy = high / 2 - (stand ? big * 0.035 : 0);
      const my = cy + bob;
      const burst = (feel === 'awake' && age < 1100 && !calm ? Math.sin((age / 1100) * Math.PI) * 0.7 : 0) + (time - changed < 700 && !calm ? Math.sin(((time - changed) / 700) * Math.PI) * 0.12 : 0);
      const beatNow = calm ? 0 : shown === 'heart' ? Math.max(0, Math.sin(time / 210)) * 0.07 : 0;
      const swell = 1 + loud * 0.1 + beatNow;
      const color = tint.map(Math.round).join(',');

      pen.clearRect(0, 0, wide, high);
      pen.globalCompositeOperation = 'lighter';

      // The glow around her, and the beam she stands in.
      const halo = pen.createRadialGradient(mx, my, 0, mx, my, size * 1.45);
      halo.addColorStop(0, `rgba(${color},${(0.15 + loud * 0.12) * light})`);
      halo.addColorStop(0.55, `rgba(${color},${0.06 * light})`);
      halo.addColorStop(1, `rgba(${color},0)`);
      pen.fillStyle = halo;
      pen.fillRect(mx - size * 1.45, my - size * 1.45, size * 2.9, size * 2.9);
      if (stand) {
        const floor = cy + size * 1.36;
        const top = cy - size * 0.5;
        const beam = pen.createLinearGradient(0, floor, 0, top);
        beam.addColorStop(0, `rgba(${color},${(0.055 + loud * 0.03) * light})`);
        beam.addColorStop(1, `rgba(${color},0)`);
        pen.fillStyle = beam;
        // Thin layers, one inside the other, so that it has no edge.
        for (let n = 1; n <= 7; n++) {
          pen.beginPath();
          pen.moveTo(mx - size * 0.06 * n, floor);
          pen.lineTo(mx - size * 0.17 * n, top);
          pen.lineTo(mx + size * 0.17 * n, top);
          pen.lineTo(mx + size * 0.06 * n, floor);
          pen.fill();
        }
        for (const [r, a] of [[0.42, 0.75], [0.62, 0.34], [0.84, 0.16]]) {
          pen.strokeStyle = `rgba(${color},${a * light})`;
          pen.lineWidth = r < 0.5 ? 2 : 1;
          pen.beginPath();
          pen.ellipse(mx, floor, size * r, size * r * 0.15, 0, 0, 7);
          pen.stroke();
        }
      }

      // Three thin broken rings, each at its own pace.
      const ring = size * 1.3;
      const quick = busy === 'talking' ? 1.8 : feel === 'thinking' || feel === 'checking' ? 3 : 1;
      pen.lineWidth = Math.max(1, size / 110);
      for (const [r, long, pace, a] of [[1, 1.1, 0.22, 0.5], [1.045, 0.5, -0.34, 0.34], [0.955, 0.28, 0.5, 0.4]]) {
        const from = calm ? r * 9 : seconds * pace * quick;
        for (let n = 0; n < 3; n++) {
          pen.strokeStyle = `rgba(${color},${a * light})`;
          pen.beginPath();
          pen.arc(mx, cy, ring * r, from + (n * TAU) / 3, from + (n * TAU) / 3 + long);
          pen.stroke();
        }
      }
      if (feel === 'wrong') {
        pen.strokeStyle = `rgba(255,138,122,${light})`;
        pen.beginPath();
        pen.arc(mx, cy, ring, 0, 7);
        pen.stroke();
      }
      if (busy === 'listening') {
        // Sound comes in from all around while she listens.
        for (const late of calm ? [0.4] : [0, 0.33, 0.66]) {
          const into = calm ? late : 1 - ((seconds / 2.4 + late) % 1);
          pen.strokeStyle = `rgba(255,196,107,${0.55 * Math.sin(into * Math.PI)})`;
          pen.beginPath();
          pen.arc(mx, cy, size * (1.02 + into * 0.4), 0, 7);
          pen.stroke();
        }
      }

      const to = pointsOf(shown);
      const grain = Math.max(0.62, (size / 130) ** 0.5);
      const scan = calm ? 9 : ((seconds * 0.42) % 1.5) * 2.4 - 1.5; // a line of light runs down her, then rests
      const wave = flow * (0.022 + loud * 0.075);
      const colors = shadesOf(color);
      for (let i = 0; i < at.length; i++) {
        const p = at[i];
        const n = nth[i];
        const goal = to[n];
        const own = any(n, 9);
        const ease = slowly(120 + own * 260);
        const far = (1 + burst * (0.4 + own)) * swell;
        for (let k = 0; k < 3; k++) p[k] += (goal[k] * far - p[k]) * ease;
        let [x0, y0, z0] = p;
        if (wave > 0.001 && !calm) {
          // Her surface is never still: slow waves on her own, and her voice while she speaks.
          const out = 1 + wave * (Math.sin(y0 * 5 + seconds * 1.9) + Math.sin(x0 * 4 - seconds * 1.4 + z0 * 3));
          x0 *= out;
          y0 *= out;
          z0 *= out;
        }
        if (face && loud > 0.02 && y0 > 0.12 && y0 < 0.75 && Math.abs(x0) < 0.5) y0 = 0.3 + (y0 - 0.3) * (1 + loud * 0.6);
        let fade = 1;
        if (shown === ':sad' && !calm && n % 23 === 0) {
          const fall = (seconds * 0.55 + own) % 1;
          x0 = (n % 2 ? 1 : -1) * (0.36 + Math.sin(fall * 5 + own * 6) * 0.02);
          y0 = -0.05 + fall * 1.05;
          fade = 1.4 - fall;
        }
        const x = x0 * cos + z0 * sin;
        const z1 = z0 * cos - x0 * sin;
        const y = y0 * cosX - z1 * sinX;
        const z = z1 * cosX + y0 * sinX;
        const deep = 3.6 / (3.6 - z);
        const lit = Math.max(0, 1 - Math.abs(y - scan) * 11);
        const twinkle = calm ? 1 : 0.82 + 0.18 * Math.sin(seconds * 3 + own * 40);
        const bright = Math.min(1, ((0.24 + 0.62 * Math.max(0, Math.min(1, (z + 1) / 2)) + (felt ? 0.3 : 0)) * twinkle + lit * 0.7) * light * fade);
        pen.fillStyle = colors[(n % 17 === 0 && !felt ? 16 : lit > 0.35 || (n % 9 === 0 && flow > 0.5) ? 32 : 0) + Math.round(bright * 15)];
        const dot = (0.75 + deep * 0.7 + lit * 0.7) * grain;
        pen.fillRect(mx + x * size * deep - dot / 2, my + y * size * deep - dot / 2, dot, dot);
      }
      if (solid && shown !== 'globe' && shown !== 'helix' && shown !== 'torus') {
        const beatHeart = (0.3 + (calm ? 0 : Math.sin(seconds * 2.1) * 0.05) + loud * 0.3) * size;
        const heartLight = pen.createRadialGradient(mx, my, 0, mx, my, beatHeart);
        heartLight.addColorStop(0, `rgba(240,252,255,${(0.6 + loud * 0.3) * light * flow})`);
        heartLight.addColorStop(0.3, `rgba(${color},${0.38 * light * flow})`);
        heartLight.addColorStop(1, `rgba(${color},0)`);
        pen.fillStyle = heartLight;
        pen.fillRect(mx - beatHeart, my - beatHeart, beatHeart * 2, beatHeart * 2);
      }
      pen.globalCompositeOperation = 'source-over';
      if (element.dataset.shape !== shown) element.dataset.shape = shown;
    };
    const loop = (time: number) => {
      paint(time);
      frame = calm || !seen ? 0 : requestAnimationFrame(loop);
    };
    draw.current = () => {
      if (calm) paint(performance.now());
    };
    const fit = new ResizeObserver(() => {
      const [w, h] = [element.clientWidth, element.clientHeight];
      const sharp = Math.min(2, devicePixelRatio);
      [wide, high] = [w, h];
      element.width = wide * sharp;
      element.height = high * sharp;
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      paint(performance.now());
    });
    fit.observe(element);
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !frame && !calm) frame = requestAnimationFrame(loop);
    });
    watch.observe(element);
    const onMove = ({ clientX, clientY }: PointerEvent) => {
      const box = element.getBoundingClientRect();
      mouse.x = Math.max(-1, Math.min(1, ((clientX - box.left - box.width / 2) / innerWidth) * 2));
      mouse.y = Math.max(-1, Math.min(1, ((clientY - box.top - box.height / 2) / innerHeight) * 2));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
      watch.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [points]);
  return <canvas ref={canvas} className={className} data-mood={mood} aria-hidden="true" />;
}

/** Sixteen strengths of her colour, of gold and of white, so that no text is made for every point. */
let shades: { color: string; list: string[] } = { color: '', list: [] };
function shadesOf(color: string) {
  if (shades.color !== color) shades = { color, list: [color, '255,196,107', '236,251,255'].flatMap((one) => Array.from({ length: 16 }, (_, i) => `rgba(${one},${(i / 15).toFixed(2)})`)) };
  return shades.list;
}
