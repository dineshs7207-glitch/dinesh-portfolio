'use client';
import type { Banner } from '@portfolio/profile';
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

/** Four columns, each taller than the one before. */
const steps = along([0, 1, 2, 3].flatMap((n): [Point, Point][] => {
  const [x, y, w, d] = [-0.9 + n * 0.48, 0.72 - (n + 1) * 0.36, 0.34, 0.17];
  const [a, b, c, e]: Point[] = [[x, y, -d], [x + w, y, -d], [x + w, y, d], [x, y, d]];
  const down = ([px, , pz]: Point): Point => [px, 0.72, pz];
  return [[a, b], [b, c], [c, e], [e, a], [a, down(a)], [b, down(b)], [c, down(c)], [e, down(e)], [down(e), down(c)]];
}));
/** A graduation cap: the board, the part that sits on the head, and the tassel. */
const cap = along([
  ...[0, 0.05].flatMap((y): [Point, Point][] => [[[0, y - 0.3, -0.95], [0.95, y - 0.3, 0]], [[0.95, y - 0.3, 0], [0, y - 0.3, 0.95]], [[0, y - 0.3, 0.95], [-0.95, y - 0.3, 0]], [[-0.95, y - 0.3, 0], [0, y - 0.3, -0.95]]]),
  ...[-0.1, 0.12, 0.34].flatMap((y) => Array.from({ length: 16 }, (_, i): [Point, Point] => [i, i + 1].map((n): Point => [Math.cos((n / 16) * TAU) * 0.5, y, Math.sin((n / 16) * TAU) * 0.5]) as [Point, Point])),
  [[0, -0.32, 0], [0.8, -0.28, 0.12]], [[0.8, -0.28, 0.12], [0.84, 0.3, 0.14]], [[0.84, 0.3, 0.14], [0.76, 0.55, 0.14]], [[0.84, 0.3, 0.14], [0.92, 0.55, 0.14]], [[0.76, 0.55, 0.14], [0.92, 0.55, 0.14]],
]);

interface Shape { line: string; at: (i: number) => Point; flat?: boolean; tint: string }
/** One shape for every banner beside it. */
const SHAPES: Record<Banner['id'], Shape> = {
  projects: {
    line: 'Built in India and the US',
    tint: '91,125,240',
    at: (i) => {
      const y = 1 - (2 * (i + 0.5)) / COUNT;
      const r = Math.sqrt(1 - y * y);
      return [Math.cos(i * 2.39996) * r * 0.95, y * 0.95, Math.sin(i * 2.39996) * r * 0.95];
    },
  },
  results: { line: 'AI drafts, a person approves', at: page, flat: true, tint: '35,150,90' },
  experience: { line: 'Five years, one step at a time', at: steps, flat: true, tint: '214,140,30' },
  skills: { line: 'React in front, NestJS behind', at: code, flat: true, tint: '124,92,230' },
  uptime: {
    line: 'Releases with zero downtime',
    tint: '20,150,170',
    flat: true,
    at: (i) => {
      const t = (i / COUNT) * TAU * 3;
      const ring = i % 2 ? 1 : -1;
      return [Math.cos(t) * 0.42 + ring * 0.42, Math.sin(t) * 0.42, Math.sin(t / 1.5) * 0.3 * ring];
    },
  },
  certificates: { line: 'At home in three clouds', at: cloud, flat: true, tint: '60,140,235' },
  education: { line: 'Chennai, then Connecticut', at: cap, tint: '200,140,30' },
};
const ORDER = Object.keys(SHAPES) as Banner['id'][];
const HOLD = 6000;
const clamp = (value: number, most = 1) => Math.max(-most, Math.min(most, value));

/**
 * A cloud of light that belongs to the banners beside it: whenever they turn, it sends a few sparks over and becomes
 * what the new one is about. Left alone it simply turns. When the visitor comes close it follows them: it leans,
 * its points make way for the mouse, and scrolling twists it.
 */
export function Hologram() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shape, setShape] = useState<Banner['id']>('projects');
  const skip = useRef<() => void>(undefined);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wanted: Banner['id'] = 'projects';
    const now: Point[] = Array.from({ length: COUNT }, (_, i) => SHAPES[wanted].at(i));
    const pushed = Array.from({ length: COUNT }, () => [0, 0]);
    let size = 0;
    let high = 0;
    let seen = false;
    let frame = 0;
    let linked = false; // the banners are on the screen and set the pace
    let changed = performance.now();
    let turn = 0.4;
    let before = changed;
    /** Where the mouse is over the picture, how close that is from 0 to 1, and the same smoothed. */
    const mouse = { x: 0, y: 0, near: 0 };
    const eased = { x: 0, y: 0, near: 0, twist: 0 };
    let twist = 0;
    let top = scrollY;

    const fit = () => {
      const { clientWidth, clientHeight } = element;
      const dpr = Math.min(2, devicePixelRatio);
      element.width = clientWidth * dpr;
      element.height = clientHeight * dpr;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      [size, high] = [clientWidth, clientHeight];
      draw(performance.now(), 0);
    };
    const become = (id: Banner['id']) => {
      if (id === wanted) return;
      wanted = id;
      changed = performance.now();
      setShape(id);
      if (calm) {
        now.forEach((_, i) => (now[i] = SHAPES[id].at(i)));
        draw(0, 0);
      }
    };
    const next = () => become(ORDER[(ORDER.indexOf(wanted) + 1) % ORDER.length]);
    skip.current = () => (linked ? window.dispatchEvent(new Event('banner-next')) : next());

    function draw(time: number, dt: number) {
      const { at, flat, tint } = SHAPES[wanted];
      const ease = 1 - Math.exp(-dt * 4.2);
      const follow = 1 - Math.exp(-dt * 7);
      for (const key of ['x', 'y', 'near'] as const) eased[key] += (mouse[key] - eased[key]) * follow;
      eased.twist += (twist * mouse.near - eased.twist) * follow;
      twist *= Math.exp(-dt * 2.5);
      const { near: close } = eased;
      const scale = Math.min(size - 40, high) * 0.4 * (1 + close * 0.08);
      if (!calm) turn += dt * 0.5 * (1 - close * 0.8);
      const lean = [(eased.x - size / 2) / size, (eased.y - high / 2) / high];
      const yaw = (flat ? Math.sin(turn) * 0.55 * (1 - close) : turn) + clamp(lean[0]) * 1.7 * close;
      const pitch = 0.22 + clamp(lean[1]) * 1.1 * close;
      const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
      const since = (time - changed) / 1000;
      const reach = Math.min(size, high) * 0.2;
      pen.clearRect(0, 0, size, high);
      for (let i = 0; i < COUNT; i++) {
        const to = at(i);
        const p = now[i];
        const wave = calm ? 0 : Math.sin(time / 900 + i * 0.7) * 0.012;
        for (let axis = 0; axis < 3; axis++) p[axis] += (to[axis] - p[axis]) * ease * (0.55 + (i % 7) * 0.13);
        const angle = yaw + p[1] * eased.twist;
        const [cy, sy] = [Math.cos(angle), Math.sin(angle)];
        const x = p[0] * cy + p[2] * sy;
        const z = p[2] * cy - p[0] * sy;
        const y = p[1] * cp - z * sp + wave;
        const near = 1 / (1.9 - (z * cp + p[1] * sp) * 0.55);
        let px = size / 2 + x * scale * near * 1.9;
        let py = high / 2 + y * scale * near * 1.9;
        // The points make way for the mouse, and close again behind it.
        const [dx, dy] = [px - eased.x, py - eased.y];
        const gap = Math.hypot(dx, dy) || 1;
        const push = close > 0.02 && gap < reach ? ((1 - gap / reach) ** 2) * reach * 0.6 * close : 0;
        pushed[i][0] += ((dx / gap) * push - pushed[i][0]) * (follow || 1);
        pushed[i][1] += ((dy / gap) * push - pushed[i][1]) * (follow || 1);
        px += pushed[i][0];
        py += pushed[i][1];
        // Sparks fly over to the banner as it turns.
        const late = (i % 13) * 0.03;
        const flight = linked && !calm && i % 6 === 0 ? (since - late) / 0.6 : 2;
        const flies = flight > 0 && flight < 1;
        if (flies) px += (size - px) * flight * flight;
        const light = flies || push > 5 || (!calm && (i * 7 + Math.floor(time / 60)) % COUNT < 14); // a glint running through it
        pen.fillStyle = light ? `rgba(${tint},.95)` : `rgba(35,52,110,${0.34 + near * 0.66})`;
        pen.beginPath();
        pen.arc(px, py, (light ? 3 : 1.9) * near * 1.5, 0, TAU);
        pen.fill();
      }
    }
    const step = (time: number) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(50, time - before) / 1000;
      before = time;
      if (!seen) return;
      if (!linked && time - changed > HOLD) next();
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
      mouse.x = event.clientX - box.left;
      mouse.y = event.clientY - box.top;
      const away = Math.hypot(Math.max(0, Math.abs(mouse.x - box.width / 2) - box.width / 2), Math.max(0, Math.abs(mouse.y - box.height / 2) - box.height / 2));
      mouse.near = calm ? 0 : Math.max(0, 1 - away / 90);
    };
    const onLeave = () => (mouse.near = 0);
    const onLift = (event: PointerEvent) => event.pointerType !== 'mouse' && onLeave();
    const onScroll = () => {
      twist = clamp(twist + (scrollY - top) / 220, 2.4);
      top = scrollY;
    };
    const onBanner = (event: Event) => {
      const { detail } = event as CustomEvent<Banner['id']>;
      // On a phone the banners are at the other end of the page, and it keeps its own time.
      linked = !!document.querySelector<HTMLElement>('.hero .billboard')?.offsetParent;
      if (linked) become(detail);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onLift);
    window.addEventListener('pointercancel', onLift);
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('banner', onBanner);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onLift);
      window.removeEventListener('pointercancel', onLift);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('banner', onBanner);
    };
  }, []);

  return (
    <button type="button" className="holo" data-shape={shape} onClick={() => skip.current?.()} aria-label="A cloud of light that forms what the banner is about. Press for the next one">
      <canvas ref={canvas} aria-hidden="true" />
      <span key={shape}>{SHAPES[shape].line}</span>
    </button>
  );
}
