'use client';
import { useEffect, useRef } from 'react';

/** The first five are the door: closed, being tried, and open. The others are how Ziva feels. */
export type Mood = 'asleep' | 'ready' | 'checking' | 'wrong' | 'awake' | 'resting' | 'happy' | 'laughing' | 'cheeky' | 'loving' | 'surprised' | 'thinking' | 'sad' | 'calm';
export type Shape = 'ball' | 'padlock' | 'heart' | 'orbit' | 'globe' | (string & {});
type Point = [x: number, y: number, z: number];
type Color = [number, number, number];
type Face = 'smile' | 'closed' | 'laugh' | 'wink' | 'hearts' | 'oh' | 'up' | 'sad' | 'soft';
interface Look { shape: Shape; face?: Face; tint: Color; glow: number; turn: number; first?: Shape }

const MOST = 2200;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const ICE: Color = [143, 220, 245];
const looks: Record<Mood, Look> = {
  asleep: { shape: 'padlock', tint: ICE, glow: 0.5, turn: 0 },
  ready: { shape: 'padlock', tint: ICE, glow: 0.8, turn: 0 },
  wrong: { shape: 'padlock', tint: ICE, glow: 1, turn: 0 },
  checking: { shape: 'ball', tint: ICE, glow: 1, turn: 3 },
  awake: { shape: 'ball', face: 'smile', tint: ICE, glow: 1, turn: 0.35 },
  resting: { shape: 'ball', face: 'closed', tint: ICE, glow: 0.5, turn: 0.1 },
  happy: { shape: 'ball', face: 'smile', tint: ICE, glow: 1, turn: 0.35 },
  calm: { shape: 'ball', face: 'soft', tint: [150, 232, 220], glow: 0.9, turn: 0.2 },
  laughing: { shape: 'ball', face: 'laugh', tint: [255, 208, 128], glow: 1, turn: 0.6, first: 'HA' },
  cheeky: { shape: 'ball', face: 'wink', tint: [203, 178, 255], glow: 1, turn: 0.5, first: ';)' },
  loving: { shape: 'heart', face: 'hearts', tint: [255, 164, 190], glow: 1, turn: 0 },
  surprised: { shape: 'ball', face: 'oh', tint: [190, 240, 255], glow: 1, turn: 0.9, first: '!' },
  thinking: { shape: 'orbit', face: 'up', tint: ICE, glow: 0.95, turn: 1.4 },
  sad: { shape: 'ball', face: 'sad', tint: [138, 168, 240], glow: 0.7, turn: 0.08 },
};
const FIRST_FOR = 1500;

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
/** A small ball with a ring around it: thoughts going round. */
const orbit = (i: number, of: number): Point => {
  if (i % 5 < 3) return ball(i, of).map((v) => v * 0.72) as Point;
  const t = any(i, 1) * Math.PI * 2;
  const r = 1.08 + any(i, 2) * 0.12;
  return [Math.cos(t) * r, Math.sin(t) * r * 0.32 + (any(i, 3) - 0.5) * 0.05, Math.sin(t) * r];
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
/** Anything a keyboard can write, as a cloud. */
const written = (text: string): Point[] => {
  const paper = document.createElement('canvas');
  [paper.width, paper.height] = [160, 100];
  const pen = paper.getContext('2d', { willReadFrequently: true })!;
  pen.font = '700 72px system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, 80, 52, 150);
  const { data } = pen.getImageData(0, 0, 160, 100);
  const inked: [number, number][] = [];
  for (let y = 0; y < 100; y++) for (let x = 0; x < 160; x++) if (data[(y * 160 + x) * 4 + 3] > 120) inked.push([x, y]);
  if (!inked.length) return Array.from({ length: MOST }, (_, i) => ball(i, MOST));
  return Array.from({ length: MOST }, (_, i) => {
    const [x, y] = inked[Math.floor(any(i, 4) * inked.length)];
    return [(x + any(i, 5) - 80) / 62, (y + any(i, 6) - 50) / 62, (any(i, 7) - 0.5) * 0.22];
  });
};
const made = new Map<string, Point[]>();
function pointsOf(shape: Shape) {
  let points = made.get(shape);
  if (!points) {
    const known = { ball, padlock, heart, orbit, globe }[shape as 'ball'];
    points = known ? Array.from({ length: MOST }, (_, i) => known(i, MOST)) : written(shape);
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
  /** Fewer points for a small picture. */
  points?: number;
}

/** A cloud of light: a padlock while the admin is closed, a turning ball with a face once it is open. */
export function Holo({ mood, className, doing, level, shape, points = MOST }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef({ mood, doing, level, shape });
  const since = useRef(0);
  const draw = useRef<() => void>(undefined);
  useEffect(() => {
    if (now.current.mood !== mood || !since.current) since.current = performance.now();
    now.current = { mood, doing, level, shape };
    draw.current?.();
  }, [mood, doing, level, shape]);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wide = 0;
    let high = 0;
    let frame = 0;
    let last = performance.now();
    let turn = 0;
    let light = looks[now.current.mood].face ? 1 : 0;
    let loud = 0;
    let faceShown = 0;
    let seen = true;
    const tint = [...looks[now.current.mood].tint] as Color;
    const mouse = { x: 0, y: 0 };
    // Fewer points are spread over the whole shape, not cut off its end.
    const nth = (i: number) => Math.floor((i * MOST) / points);
    const first = pointsOf(looks[now.current.mood].shape);
    const at = Array.from({ length: points }, (_, i) => [...first[nth(i)]] as Point);

    const paint = (time: number) => {
      if (!wide || !high) return;
      const passed = Math.min(60, time - last);
      last = time;
      const { mood: feel, doing: busy, level: how, shape: wish } = now.current;
      const look = looks[feel];
      const age = time - since.current;
      const open = look.shape !== 'padlock';
      const slowly = (ms: number) => (calm ? 1 : 1 - Math.exp(-passed / ms));
      const ease = slowly(feel === 'awake' ? 420 : 260);
      light += (look.glow - light) * slowly(500);
      loud += ((busy === 'talking' ? Math.min(1, how?.() ?? 0) : 0) - loud) * slowly(60);
      for (let k = 0; k < 3; k++) tint[k] += (look.tint[k] - tint[k]) * slowly(350);
      if (!calm) turn += (passed / 1000) * look.turn;
      const color = tint.map(Math.round).join(',');
      const size = Math.min(wide, high) * 0.36;
      const shake = feel === 'wrong' && age < 600 && !calm ? Math.sin(age / 28) * (1 - age / 600) * size * 0.16 : 0;
      const bob = calm ? 0 : feel === 'laughing' ? Math.abs(Math.sin(age / 95)) * size * -0.07 : feel === 'sad' ? size * 0.05 : open ? Math.sin(time / 1300) * size * 0.025 : 0;
      const burst = (feel === 'awake' || feel === 'surprised') && age < 900 && !calm ? Math.sin((age / 900) * Math.PI) * 0.75 : 0;
      const shown = wish ?? (look.first && age < FIRST_FOR && !calm ? look.first : look.shape);
      const flat = shown === 'padlock' || shown === 'heart' || !(shown in { ball, orbit, globe }); // read from the front only
      const sway = flat ? (calm ? 0 : Math.sin(time / 1900) * 0.35 + mouse.x * 0.5) : turn;
      const [sin, cos] = [Math.sin(sway), Math.cos(sway)];
      const middle = [wide / 2 + shake, high / 2 + bob];
      const to = pointsOf(shown);
      const swell = 1 + loud * 0.09 + (feel === 'loving' && !calm ? Math.max(0, Math.sin(time / 240)) * 0.05 : 0);

      pen.clearRect(0, 0, wide, high);
      pen.lineWidth = 1.5;
      const ring = size * 1.3;
      const centre = [wide / 2 + shake, high / 2];
      if (busy === 'listening') {
        // It breathes while she listens.
        for (const late of calm ? [0.3] : [0, 0.5]) {
          const out = calm ? late : (time / 1800 + late) % 1;
          pen.strokeStyle = `rgba(255,196,107,${0.6 * (1 - out)})`;
          pen.beginPath();
          pen.arc(centre[0], centre[1], ring * (0.86 + out * 0.2), 0, 7);
          pen.stroke();
        }
      }
      pen.strokeStyle = `rgba(${color},${0.35 * light})`;
      pen.beginPath();
      pen.arc(centre[0], centre[1], ring, 0, 7);
      pen.stroke();
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const long = ((i % 6 ? 4 : 10) + loud * 9 * any(i, Math.floor(time / 90))) * Math.min(1, size / 90);
        pen.beginPath();
        pen.moveTo(centre[0] + Math.cos(a) * (ring + 3), centre[1] + Math.sin(a) * (ring + 3));
        pen.lineTo(centre[0] + Math.cos(a) * (ring + 3 + long), centre[1] + Math.sin(a) * (ring + 3 + long));
        pen.stroke();
      }
      const sweep = calm ? 0.4 : time / (feel === 'checking' || feel === 'thinking' ? 300 : 2400);
      pen.lineWidth = Math.min(4, size / 22);
      pen.strokeStyle = feel === 'wrong' ? `rgba(255,138,122,${light})` : `rgba(255,196,107,${0.85 * light})`;
      pen.beginPath();
      pen.arc(centre[0], centre[1], ring - Math.min(9, size / 10), sweep, sweep + (open ? 1.9 : 0.7));
      pen.stroke();

      const grain = (size / 130) ** 0.5;
      for (let i = 0; i < at.length; i++) {
        const p = at[i];
        const goal = to[nth(i)];
        const far = (1 + burst * (0.4 + any(i, 5))) * swell;
        for (let k = 0; k < 3; k++) p[k] += (goal[k] * far - p[k]) * ease;
        const x = p[0] * cos + p[2] * sin;
        const z = p[2] * cos - p[0] * sin;
        const deep = 3.4 / (3.4 - z);
        const bright = ((0.35 + 0.65 * ((z + 1) / 2)) * light).toFixed(2);
        pen.fillStyle = i % 9 === 0 ? `rgba(255,196,107,${bright})` : `rgba(${color},${bright})`;
        const dot = (0.8 + deep * 0.75) * grain;
        pen.fillRect(middle[0] + x * size * deep, middle[1] + p[1] * size * deep, dot, dot);
      }

      // Her face, once the cloud is a head again. The first time it waits until the cloud has come together.
      const head = shown === 'ball' || shown === 'orbit' || shown === 'heart';
      const ready = !!look.face && head && (feel !== 'awake' || calm || age > 1000);
      faceShown += ((ready ? 1 : 0) - faceShown) * slowly(ready ? 170 : 60);
      if (look.face && faceShown > 0.02) {
        pen.save();
        pen.globalAlpha = faceShown * (feel === 'resting' ? 0.65 : 1);
        pen.shadowColor = `rgb(${color})`;
        pen.shadowBlur = 16;
        pen.fillStyle = pen.strokeStyle = '#effbff';
        pen.lineCap = pen.lineJoin = 'round';
        const small = shown === 'orbit' ? 0.74 : shown === 'heart' ? 0.8 : 1;
        drawFace(pen, look.face, middle[0] + mouse.x * size * 0.12, middle[1] + mouse.y * size * 0.08 + bob * 0.4, size * small, { loud, talking: busy === 'talking', listening: busy === 'listening', blink: !calm && time % 4200 < 130 });
        pen.restore();
      }
    };
    const loop = (time: number) => {
      paint(time);
      frame = calm || !seen ? 0 : requestAnimationFrame(loop);
    };
    draw.current = () => {
      if (calm) paint(performance.now());
    };
    const fit = new ResizeObserver(() => {
      const box = element.getBoundingClientRect();
      const sharp = Math.min(2, devicePixelRatio);
      [wide, high] = [box.width, box.height];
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

function drawFace(pen: CanvasRenderingContext2D, face: Face, x: number, y: number, size: number, { loud, talking, listening, blink }: { loud: number; talking: boolean; listening: boolean; blink: boolean }) {
  const line = (width: number, path: () => void, fill = false) => {
    pen.lineWidth = size * width;
    pen.beginPath();
    path();
    if (fill) pen.fill();
    else pen.stroke();
  };
  const lift = face === 'up' ? -0.1 : 0;
  for (const side of [-1, 1]) {
    const [ex, ey] = [x + side * size * 0.3 + (face === 'up' ? size * 0.08 : 0), y - size * (0.12 - lift)];
    if (face === 'laugh') line(0.055, () => pen.arc(ex, ey + size * 0.05, size * 0.1, Math.PI + 0.25, -0.25));
    else if (face === 'closed' || (face === 'wink' && side === 1)) line(0.045, () => pen.arc(ex, ey - size * 0.03, size * 0.1, 0.35, Math.PI - 0.35));
    else if (face === 'hearts')
      line(0, () => {
        const s = size * 0.1;
        pen.moveTo(ex, ey + s);
        pen.bezierCurveTo(ex - s * 2, ey - s * 0.4, ex - s * 0.8, ey - s * 1.5, ex, ey - s * 0.5);
        pen.bezierCurveTo(ex + s * 0.8, ey - s * 1.5, ex + s * 2, ey - s * 0.4, ex, ey + s);
      }, true);
    else {
      const big = face === 'oh' ? 1.3 : listening ? 1.15 : face === 'soft' ? 0.85 : 1;
      line(0, () => pen.ellipse(ex, ey, size * 0.075 * big, size * 0.13 * big * (blink ? 0.12 : 1), 0, 0, 7), true);
      if (face === 'sad') line(0.035, () => {
        pen.moveTo(ex + side * size * 0.12, ey - size * 0.17);
        pen.lineTo(ex - side * size * 0.07, ey - size * 0.25);
      });
    }
  }
  const my = y + size * 0.2;
  if (talking && loud > 0.06) return line(0, () => pen.ellipse(x, my + size * 0.06, size * (0.15 - loud * 0.03), size * (0.03 + loud * 0.15), 0, 0, 7), true);
  if (face === 'laugh') return line(0, () => {
    pen.arc(x, my, size * 0.23, 0, Math.PI);
    pen.closePath();
  }, true);
  if (face === 'oh') return line(0.045, () => pen.ellipse(x, my + size * 0.08, size * 0.08, size * 0.11, 0, 0, 7));
  if (face === 'sad') return line(0.045, () => pen.arc(x, my + size * 0.26, size * 0.2, Math.PI + 0.7, -0.7));
  if (face === 'up') return line(0.045, () => {
    pen.moveTo(x - size * 0.04, my + size * 0.04);
    pen.lineTo(x + size * 0.14, my + size * 0.02);
  });
  if (face === 'closed' || face === 'soft') return line(0.04, () => pen.arc(x, my - size * 0.06, size * 0.16, 0.6, Math.PI - 0.6));
  if (face === 'wink') return line(0.045, () => pen.arc(x + size * 0.04, y + size * 0.08, size * 0.25, 0.25, Math.PI - 0.8));
  line(0.045, () => pen.arc(x, y + size * 0.08, size * 0.26, 0.5, Math.PI - 0.5));
}
