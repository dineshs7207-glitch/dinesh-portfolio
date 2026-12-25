'use client';
import { useEffect, useRef, useState } from 'react';

type Point = [x: number, y: number, z: number];
const COUNT = 520;
const TAU = Math.PI * 2;

/** Points along straight lines, spread by their length. */
function along(lines: [Point, Point][]): (i: number) => Point {
  const lengths = lines.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  return (i) => {
    let at = ((i + 0.5) / COUNT) * total;
    let n = 0;
    while (n < lines.length - 1 && at > lengths[n]) at -= lengths[n++];
    const t = at / lengths[n];
    const [a, b] = lines[n];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
}

const page = along([
  [[-0.62, -0.85, 0], [0.3, -0.85, 0]], [[0.3, -0.85, 0], [0.62, -0.53, 0]], [[0.62, -0.53, 0], [0.62, 0.85, 0]], [[0.62, 0.85, 0], [-0.62, 0.85, 0]], [[-0.62, 0.85, 0], [-0.62, -0.85, 0]],
  [[0.3, -0.85, 0], [0.3, -0.53, 0]], [[0.3, -0.53, 0], [0.62, -0.53, 0]],
  [[-0.38, -0.3, 0], [0.38, -0.3, 0]], [[-0.38, -0.05, 0], [0.38, -0.05, 0]], [[-0.38, 0.2, 0], [0.1, 0.2, 0]],
  [[-0.1, 0.52, 0.12], [0.08, 0.68, 0.12]], [[0.08, 0.68, 0.12], [0.42, 0.32, 0.12]],
]);
const code = along([
  [[-0.5, -0.5, 0], [-1, 0, 0]], [[-1, 0, 0], [-0.5, 0.5, 0]], [[0.5, -0.5, 0], [1, 0, 0]], [[1, 0, 0], [0.5, 0.5, 0]], [[0.2, -0.72, 0], [-0.2, 0.72, 0]],
  [[-0.5, -0.5, 0.18], [-1, 0, 0.18]], [[-1, 0, 0.18], [-0.5, 0.5, 0.18]], [[0.5, -0.5, 0.18], [1, 0, 0.18]], [[1, 0, 0.18], [0.5, 0.5, 0.18]], [[0.2, -0.72, 0.18], [-0.2, 0.72, 0.18]],
]);

/** The outline of a cloud, on two sheets: the edge of overlapping circles, and a flat bottom. */
const PUFFS = [[-0.62, 0.16, 0.3], [-0.24, -0.16, 0.42], [0.3, -0.06, 0.36], [0.68, 0.2, 0.26]];
const edge: Point[] = PUFFS.flatMap(([x, y, r], n) =>
  Array.from({ length: 240 }, (_, i): Point => [x + Math.cos((i / 240) * TAU) * r, y + Math.sin((i / 240) * TAU) * r, 0])
    .filter(([px, py]) => py < 0.46 && PUFFS.every(([ox, oy, or], m) => m === n || Math.hypot(px - ox, py - oy) > or) && !(py > 0.1 && Math.abs(px) < 0.6)));
for (let i = 0; i < 90; i++) edge.push([-0.62 + (i / 89) * 1.3, 0.46, 0]);
const cloud = (i: number): Point => {
  const [x, y] = edge[Math.floor((i / COUNT) * edge.length)];
  return [x, y - 0.05, i % 2 ? 0.14 : -0.14];
};

const SHAPES: { line: string; at: (i: number) => Point }[] = [
  {
    line: 'Built in India and the US',
    at: (i) => {
      const y = 1 - (2 * (i + 0.5)) / COUNT;
      const r = Math.sqrt(1 - y * y);
      return [Math.cos(i * 2.39996) * r * 0.95, y * 0.95, Math.sin(i * 2.39996) * r * 0.95];
    },
  },
  { line: 'AI drafts, a person approves', at: page },
  {
    line: 'Events that never get lost',
    at: (i) => {
      const t = (i / COUNT) * TAU * 3;
      const ring = i % 2 ? 1 : -1;
      return [Math.cos(t) * 0.42 + ring * 0.42, Math.sin(t) * 0.42, Math.sin(t / 1.5) * 0.3 * ring];
    },
  },
  { line: 'React in front, NestJS behind', at: code },
  {
    line: '20 million records, in order',
    at: (i) => {
      const layer = i % 5;
      const t = (Math.floor(i / 5) / (COUNT / 5)) * TAU;
      return [Math.cos(t) * 0.72, (layer - 2) * 0.36 + Math.sin(t) * 0.02, Math.sin(t) * 0.72];
    },
  },
  {
    line: 'Releases with zero downtime',
    at: cloud,
  },
];
const HOLD = 5200;

/** A small cloud of light that keeps forming the things he works on. It leans towards the mouse. */
export function Hologram() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shape, setShape] = useState(0);
  const wanted = useRef(0);
  const skip = useRef<() => void>(undefined);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now: Point[] = Array.from({ length: COUNT }, (_, i) => SHAPES[0].at(i));
    let size = 0;
    let high = 0;
    let seen = false;
    let frame = 0;
    let changed = performance.now();
    let lean = { x: 0, y: 0 };
    let turn = 0.4;
    let before = performance.now();

    const fit = () => {
      const { width, height } = element.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio);
      element.width = width * dpr;
      element.height = height * dpr;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      [size, high] = [width, height];
      draw(performance.now(), 0);
    };
    const next = () => {
      wanted.current = (wanted.current + 1) % SHAPES.length;
      changed = performance.now();
      setShape(wanted.current);
      if (calm) {
        now.forEach((_, i) => (now[i] = SHAPES[wanted.current].at(i)));
        draw(0, 0);
      }
    };
    skip.current = next;

    function draw(time: number, dt: number) {
      const target = SHAPES[wanted.current].at;
      const ease = 1 - Math.exp(-dt * 4.2);
      const scale = Math.min(size, high) * 0.4;
      // Flat things sway, round ones turn.
      const flat = wanted.current === 1 || wanted.current === 3 || wanted.current === 5;
      if (!calm) turn += dt * 0.5;
      const yaw = (flat ? Math.sin(turn) * 0.55 : turn) + lean.x * 0.5;
      const pitch = 0.22 + lean.y * 0.4;
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      pen.clearRect(0, 0, size, high);
      for (let i = 0; i < COUNT; i++) {
        const to = target(i);
        const p = now[i];
        const wave = calm ? 0 : Math.sin(time / 900 + i * 0.7) * 0.012;
        for (let axis = 0; axis < 3; axis++) p[axis] += (to[axis] - p[axis]) * ease * (0.55 + (i % 7) * 0.13);
        const x = p[0] * cy + p[2] * sy;
        const z = p[2] * cy - p[0] * sy;
        const y = p[1] * cp - z * sp + wave;
        const depth = z * cp + p[1] * sp;
        const near = 1 / (1.9 - depth * 0.55);
        const light = !calm && (i * 7 + Math.floor(time / 60)) % COUNT < 14; // a glint running through it
        pen.fillStyle = light ? 'rgba(91,125,240,.95)' : `rgba(35,52,110,${0.34 + near * 0.66})`;
        const r = (light ? 3 : 1.9) * near * 1.5;
        pen.beginPath();
        pen.arc(size / 2 + x * scale * near * 1.9, high / 2 + y * scale * near * 1.9, r, 0, TAU);
        pen.fill();
      }
    }
    const step = (time: number) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(50, time - before) / 1000;
      before = time;
      if (!seen) return;
      if (time - changed > HOLD) next();
      draw(time, dt);
    };
    fit();
    if (!calm) frame = requestAnimationFrame(step);
    const sizes = new ResizeObserver(fit);
    sizes.observe(element);
    const views = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    views.observe(element);
    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      lean = { x: (event.clientX - box.left - box.width / 2) / innerWidth, y: (event.clientY - box.top - box.height / 2) / innerHeight };
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <button type="button" className="holo" onClick={() => skip.current?.()} aria-label="A cloud of light that forms the things I work on. Press for the next one">
      <canvas ref={canvas} aria-hidden="true" />
      <span key={shape}>{SHAPES[shape].line}</span>
    </button>
  );
}
