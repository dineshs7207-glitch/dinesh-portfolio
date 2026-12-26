'use client';
import { useEffect, useRef } from 'react';

export type Mood = 'asleep' | 'ready' | 'checking' | 'wrong' | 'awake';
type Point = [x: number, y: number, z: number];
const POINTS = 2200;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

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

const balls = Array.from({ length: POINTS }, (_, i) => ball(i, POINTS));
const locks = Array.from({ length: POINTS }, (_, i) => padlock(i));

/** A cloud of light: a padlock while the admin is closed, a turning ball with a face once it is open. */
export function Holo({ mood, className }: { mood: Mood; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef(mood);
  const since = useRef(0);
  const draw = useRef<() => void>(undefined);
  useEffect(() => {
    now.current = mood;
    since.current = performance.now();
    draw.current?.();
  }, [mood]);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wide = 0;
    let high = 0;
    let frame = 0;
    let last = performance.now();
    let turn = 0;
    let light = now.current === 'awake' ? 1 : 0;
    let seen = true;
    const mouse = { x: 0, y: 0 };
    const at = (now.current === 'awake' ? balls : locks).map(([x, y, z]) => [x, y, z] as Point);

    const paint = (time: number) => {
      if (!wide || !high) return;
      const passed = Math.min(60, time - last);
      last = time;
      const feel = now.current;
      const age = time - since.current;
      const open = feel === 'awake' || feel === 'checking';
      const ease = calm ? 1 : 1 - Math.exp(-passed / (feel === 'awake' ? 420 : 260));
      const glow = feel === 'asleep' ? 0.5 : feel === 'ready' ? 0.8 : 1;
      light += (glow - light) * (calm ? 1 : 1 - Math.exp(-passed / 500));
      if (!calm) turn += (passed / 1000) * (feel === 'checking' ? 3 : feel === 'awake' ? 0.35 : 0);
      const size = Math.min(wide, high) * 0.36;
      const shake = feel === 'wrong' && age < 600 && !calm ? Math.sin(age / 28) * (1 - age / 600) * size * 0.16 : 0;
      const burst = feel === 'awake' && age < 900 && !calm ? Math.sin((age / 900) * Math.PI) * 0.75 : 0;
      const sway = open ? turn : calm ? 0 : Math.sin(time / 1900) * 0.35 + mouse.x * 0.5;
      const [sin, cos] = [Math.sin(sway), Math.cos(sway)];
      const middle = [wide / 2 + shake, high / 2];
      const to = open ? balls : locks;

      pen.clearRect(0, 0, wide, high);
      pen.lineWidth = 1.5;
      const ring = size * 1.3;
      pen.strokeStyle = `rgba(143,220,245,${0.35 * light})`;
      pen.beginPath();
      pen.arc(middle[0], middle[1], ring, 0, 7);
      pen.stroke();
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const long = i % 6 ? 4 : 10;
        pen.beginPath();
        pen.moveTo(middle[0] + Math.cos(a) * (ring + 3), middle[1] + Math.sin(a) * (ring + 3));
        pen.lineTo(middle[0] + Math.cos(a) * (ring + 3 + long), middle[1] + Math.sin(a) * (ring + 3 + long));
        pen.stroke();
      }
      const sweep = calm ? 0.4 : time / (feel === 'checking' ? 300 : 2400);
      pen.lineWidth = 4;
      pen.strokeStyle = feel === 'wrong' ? `rgba(255,138,122,${light})` : `rgba(255,196,107,${0.85 * light})`;
      pen.beginPath();
      pen.arc(middle[0], middle[1], ring - 9, sweep, sweep + (open ? 1.9 : 0.7));
      pen.stroke();

      for (let i = 0; i < POINTS; i++) {
        const p = at[i];
        const far = 1 + burst * (0.4 + any(i, 5));
        for (let k = 0; k < 3; k++) p[k] += (to[i][k] * far - p[k]) * ease;
        const x = p[0] * cos + p[2] * sin;
        const z = p[2] * cos - p[0] * sin;
        const deep = 3.4 / (3.4 - z);
        const bright = (0.35 + 0.65 * ((z + 1) / 2)) * light;
        pen.fillStyle = i % 9 === 0 ? `rgba(255,196,107,${bright})` : `rgba(143,220,245,${bright})`;
        const dot = (0.8 + deep * 0.75) * (size / 130) ** 0.5;
        pen.fillRect(middle[0] + x * size * deep, middle[1] + p[1] * size * deep, dot, dot);
      }
      if (feel === 'awake' && (calm || age > 1000)) {
        const shown = calm ? 1 : Math.min(1, (age - 1000) / 500);
        const blink = !calm && time % 4200 < 130 ? 0.12 : 1;
        const [dx, dy] = [mouse.x * size * 0.12, mouse.y * size * 0.08];
        pen.save();
        pen.globalAlpha = shown;
        pen.shadowColor = '#8fdcf5';
        pen.shadowBlur = 16;
        pen.fillStyle = pen.strokeStyle = '#e4f7fc';
        for (const side of [-1, 1]) {
          pen.beginPath();
          pen.ellipse(middle[0] + side * size * 0.3 + dx, middle[1] - size * 0.12 + dy, size * 0.075, size * 0.13 * blink, 0, 0, 7);
          pen.fill();
        }
        pen.lineWidth = size * 0.045;
        pen.lineCap = 'round';
        pen.beginPath();
        pen.arc(middle[0] + dx, middle[1] + size * 0.08 + dy, size * 0.26, 0.5, Math.PI - 0.5);
        pen.stroke();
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
      mouse.x = Math.max(-1, Math.min(1, (clientX - box.left - box.width / 2) / innerWidth * 2));
      mouse.y = Math.max(-1, Math.min(1, (clientY - box.top - box.height / 2) / innerHeight * 2));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
      watch.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);
  return <canvas ref={canvas} className={className} data-mood={mood} aria-hidden="true" />;
}
