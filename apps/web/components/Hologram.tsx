'use client';
import { projects, type Banner } from '@portfolio/profile';
import { useEffect, useRef, useState } from 'react';

interface Theme { line: string; words: string[]; tint: string }
/** What it says beside every banner, and in which colour. */
const THEMES: Record<Banner['id'], Theme> = {
  projects: { line: 'Built in India and the US', words: ['REACT', 'NESTJS', 'AI', 'AZURE'], tint: '91,125,240' },
  results: { line: 'AI drafts, a person approves', words: ['DRAFT', 'CHECK', 'APPROVE', 'SEND'], tint: '35,150,90' },
  experience: { line: 'Five years, one step at a time', words: ['FINTECH', 'WEALTH', 'PUBLIC', 'HEALTH'], tint: '204,125,20' },
  skills: { line: 'React in front, NestJS behind', words: ['REACT', 'ANGULAR', 'NODE', 'NESTJS'], tint: '124,92,230' },
  uptime: { line: 'Releases with zero downtime', words: ['BUILD', 'TEST', 'SHIP', '24/7'], tint: '20,140,165' },
  certificates: { line: 'At home in three clouds', words: ['AZURE', 'AWS', 'GCP', 'CLOUD'], tint: '60,130,230' },
  education: { line: 'Chennai, then Connecticut', words: ['BE', 'MS', 'CODE', 'DATA'], tint: '190,125,30' },
};
const ORDER = Object.keys(THEMES) as Banner['id'][];
const HOLD = 6000;
const FRAME_MS = 1000 / 34;
const STEP = 6;
const clamp = (value: number, most = 1) => Math.max(-most, Math.min(most, value));
/** Always the same "random" number for the same n. */
const dice = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5;
  return s - Math.floor(s);
};
const load = (src: string) => new Promise<HTMLImageElement | undefined>((resolve) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(undefined);
  image.src = src;
});

/** A point of light: where it is from -0.5 to 0.5, how near, how strong, and whether it is on his outline. */
interface Dot { x: number; y: number; z: number; ink: number; rim: boolean; seed: number }
/** His photo as points: the darker the photo, the larger the point. */
function dotsOf(photo: HTMLImageElement): Dot[] {
  const canvas = document.createElement('canvas');
  const [w, h] = [(canvas.width = photo.width), (canvas.height = photo.height)];
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(photo, 0, 0);
  const { data } = pen.getImageData(0, 0, w, h);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[((y | 0) * w + (x | 0)) * 4 + 3] > 130;
  const dots: Dot[] = [];
  for (let y = 2, row = 0; y < h; y += STEP * 0.87, row++) {
    for (let x = ((row % 2) * STEP) / 2; x < w; x += STEP) {
      if (!solid(x, y)) continue;
      const i = ((y | 0) * w + (x | 0)) * 4;
      const light = (data[i] * 0.35 + data[i + 1] * 0.5 + data[i + 2] * 0.15) / 255;
      const rim = !solid(x - STEP, y) || !solid(x + STEP, y) || !solid(x, y - STEP);
      const [a, b] = [(x / w - 0.5) / 0.33, (y / h - 0.38) / 0.45];
      dots.push({ x: x / w - 0.5, y: y / h - 0.5, z: Math.sqrt(Math.max(0, 1 - a * a * 0.8 - b * b * 0.6)) - 0.5, ink: (1 - light) ** 1.2 * 0.62 + 0.1 + (rim ? 0.3 : 0), rim, seed: dice(x * 3.7 + y) });
    }
  }
  return dots;
}

/**
 * His head in points of light. Through a clear band across his eyes one sees his photo, with his projects drifting past.
 * It belongs to the banners beside it: when they turn, it flickers, sends sparks over and takes their colour and words.
 * It turns its head to the mouse or a finger, and its points make way for it. Dragging spins it, and scrolling the page
 * sends a wave through it and hurries the projects along.
 */
export function Hologram() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shape, setShape] = useState<Banner['id']>('projects');
  const skip = useRef<() => void>(undefined);
  const dragged = useRef(false);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wanted: Banner['id'] = 'projects';
    let photo: HTMLImageElement | undefined;
    let dots: Dot[] = [];
    let screens: HTMLImageElement[] = [];
    let gone = false;
    let size = 0;
    let high = 0;
    let seen = false;
    let frame = 0;
    let linked = false; // the banners are on the screen and set the pace
    let changed = performance.now();
    let before = changed;
    let ready = 0; // when his picture arrived: he builds up from there
    const mouse = { x: 0, y: 0, near: 0 };
    const eased = { x: 0, y: 0, near: 0 };
    let top = scrollY;
    let wave = 0; // how hard the page was scrolled
    let waving = 0;
    let spin = 0; // how far it was turned by dragging, and how fast it still turns
    let speed = 0;
    let slide = 0; // how far the projects have come
    let held: { id: number; x: number; far: number } | undefined;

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
      if (calm) draw(changed, 0);
    };
    const next = () => become(ORDER[(ORDER.indexOf(wanted) + 1) % ORDER.length]);
    skip.current = () => (linked ? window.dispatchEvent(new Event('banner-next')) : next());

    function draw(now: number, dt: number) {
      pen.clearRect(0, 0, size, high);
      if (!photo) return;
      const { tint, words } = THEMES[wanted];
      const t = calm ? 3.3 : now / 1000;
      const follow = 1 - Math.exp(-dt * 7);
      for (const key of ['x', 'y', 'near'] as const) eased[key] += (mouse[key] - eased[key]) * follow;
      wave *= Math.exp(-dt * 3.2);
      waving += (wave - waving) * follow;
      if (!held) {
        spin = (spin + speed * dt) * Math.exp(-dt * 1.6);
        speed *= Math.exp(-dt * 3);
      }
      slide += dt * (22 + Math.abs(waving) * 190) * (waving < -0.05 ? -1 : 1);
      const S = Math.min(size * 0.9, high * 1.02);
      const [cx, cy] = [size / 2, high * 0.51];
      const built = calm ? 1 : Math.min(1, (now - ready) / 1100);
      const since = (now - changed) / 1000;
      const yaw = Math.sin(t * 0.7) * 0.32 * (1 - eased.near) + (held ? 0 : clamp((eased.x - cx) / size) * 1.1 * eased.near) + clamp(spin, 1.5);
      const [turned, depth] = [Math.cos(yaw * 0.5), Math.sin(yaw) * 0.2];
      const top = cy - 0.232 * S;
      const band = 0.185 * S;
      const tall = (S * photo.height) / photo.width;

      const glow = pen.createRadialGradient(cx, cy, 10, cx, cy, S * 0.6);
      glow.addColorStop(0, `rgba(${tint},.2)`);
      glow.addColorStop(1, `rgba(${tint},0)`);
      pen.fillStyle = glow;
      pen.fillRect(0, 0, size, high);

      // The points, gathered by colour so that every colour is filled once.
      const beat = Math.floor(t * 7);
      const torn = !calm && (dice(beat) > 0.8 || Math.abs(waving) > 0.5 || since < 0.35);
      const sweep = calm ? 2 : ((t * 0.22) % 1.3) - 0.65;
      const reach = S * 0.16;
      const body = [new Path2D(), new Path2D(), new Path2D()];
      const edge = new Path2D();
      const lit = new Path2D();
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i];
        if (dot.y + 0.5 > built * 1.15 - dot.seed * 0.15) continue;
        const fade = dot.y > 0.3 ? 1 - (dot.y - 0.3) / 0.2 : 1;
        if (dot.seed > fade + 0.1) continue;
        let y = cy + dot.y * tall;
        if (y > top && y < top + band) continue;
        let x = cx + (dot.x * turned + dot.z * depth) * S;
        if (waving) x += Math.sin(dot.y * 9 + t * 5) * waving * S * 0.07;
        const row = Math.floor((dot.y + 0.5) * 26);
        if (torn && dice(row + beat * 31) > 0.86) x += (dice(row) - 0.5) * 26;
        const push = eased.near > 0.02 ? Math.hypot(x - eased.x, y - eased.y) : reach;
        if (push < reach) {
          const by = ((1 - push / reach) ** 2 * reach * 0.5 * eased.near) / (push || 1);
          x += (x - eased.x) * by;
          y += (y - eased.y) * by;
        }
        const flight = !calm && linked && i % 40 === 0 && since < 0.9 ? since / 0.9 : 0; // sparks for the banner beside it
        if (flight) x += (size - x) * flight * flight;
        const near = flight > 0 || Math.abs(dot.y - sweep) < 0.014;
        const wide = S * 0.0091 * Math.min(1.1, dot.ink) + (near ? 0.5 : 0);
        (near ? lit : dot.rim ? edge : body[fade > 0.8 ? 0 : fade > 0.4 ? 1 : 2]).rect(x - wide / 2, y - wide / 2, wide, wide);
      }
      body.forEach((path, i) => {
        pen.fillStyle = `rgba(35,52,110,${[0.78, 0.55, 0.32][i]})`;
        pen.fill(path);
      });
      pen.fillStyle = 'rgba(74,104,214,.9)';
      pen.fill(edge);
      pen.fillStyle = `rgb(${tint})`;
      pen.fill(lit);

      // The clear band
      const open = calm ? 1 : clamp((now - ready - 500) / 600);
      if (open > 0) {
        const wide = 0.8 * S * (1 - (1 - open) ** 3);
        const left = cx - wide / 2;
        const outline = new Path2D();
        outline.moveTo(left, top + 4);
        outline.quadraticCurveTo(cx, top - 10, left + wide, top + 4);
        outline.lineTo(left + wide, top + band - 4);
        outline.quadraticCurveTo(cx, top + band + 12, left, top + band - 4);
        outline.closePath();
        pen.save();
        pen.shadowColor = `rgba(${tint},.6)`;
        pen.shadowBlur = 24;
        pen.fillStyle = '#e8ecfb';
        pen.fill(outline);
        pen.shadowBlur = 0;
        pen.clip(outline);
        const count = screens.length;
        const step = 0.25 * S;
        for (let i = 0; count && i < 6; i++) {
          const x = cx - 0.4 * S - step + ((((i * step + slide) % (step * 6)) + step * 6) % (step * 6));
          pen.drawImage(screens[i % count], x, top - 6, step - 4, band * 0.62);
          pen.drawImage(screens[(i + 3) % count], x - step * 0.3, top + band * 0.62, step - 4, band * 0.52);
        }
        pen.fillStyle = 'rgba(23,33,63,.26)';
        pen.fillRect(left, top - 14, wide, band + 30);
        pen.drawImage(photo, cx - 0.5 * S + depth * 0.3 * S, cy - tall / 2, S, tall);
        pen.fillStyle = `rgba(${tint},.09)`;
        for (let y = top - 12; y < top + band + 12; y += 3) pen.fillRect(left, y, wide, 1);
        pen.restore();
        pen.strokeStyle = `rgba(${tint},.95)`;
        pen.lineWidth = 1.4;
        pen.stroke(outline);
      }

      // Pixels, bars and words around him
      const flick = Math.floor(t * 2.2);
      const unit = S * 0.016;
      for (let k = 0; k < 7 * built; k++) {
        const x = cx + (k % 2 ? 1 : -1) * (0.4 + dice(k + flick * (k % 3 ? 0 : 1)) * 0.08) * S;
        const y = cy + (-0.46 + dice(k * 7 + (k % 2 ? flick : 0)) * 0.8) * S;
        for (let i = 0; i < 20; i++) {
          if (dice(k * 50 + i + flick) < 0.56) continue;
          pen.fillStyle = dice(i + k) > 0.82 ? `rgba(${tint},.95)` : 'rgba(23,33,63,.82)';
          pen.fillRect(x + ((i % 5) - 2.5) * unit, y + Math.floor(i / 5) * unit, unit, unit);
        }
      }
      pen.fillStyle = 'rgba(23,33,63,.8)';
      for (let i = 0; i < 13; i++) pen.fillRect(cx + 0.36 * S + i * S * 0.0085, cy - 0.46 * S, dice(i + 3) * S * 0.007 + 0.8, S * 0.052);
      pen.font = `700 ${Math.max(9, S * 0.03)}px "Hanken Grotesk Variable", sans-serif`;
      words.forEach((word, i) => {
        pen.textAlign = i % 2 ? 'right' : 'left';
        pen.fillText(word.slice(0, Math.ceil(clamp(since * 3) * word.length)), cx + (i % 2 ? 0.53 : -0.53) * S, cy + (-0.34 + i * 0.15) * S);
      });
    }
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      if (now - before < FRAME_MS - 4) return;
      const dt = Math.min(50, now - before) / 1000;
      before = now;
      if (!seen) return;
      if (!linked && now - changed > HOLD) next();
      draw(now, dt);
    };
    fit();
    if (!calm) frame = requestAnimationFrame(step);
    const sizes = new ResizeObserver(fit);
    sizes.observe(element);
    const views = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
    views.observe(element);

    void load('/channel/me.webp').then((image) => {
      if (!image || gone) return;
      dots = dotsOf(image);
      photo = image;
      ready = performance.now();
      if (calm) draw(ready, 0);
    });
    const sources = projects.flatMap(({ shots }) => shots?.slice(0, 1) ?? []).slice(0, 6);
    void Promise.all(sources.map(({ src }) => load(`/_next/image?url=${encodeURIComponent(src)}&w=256&q=75`))).then((images) => {
      if (gone) return;
      screens = images.filter((image) => image !== undefined);
      if (calm) draw(performance.now(), 0);
    });

    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      mouse.x = event.clientX - box.left;
      mouse.y = event.clientY - box.top;
      const away = Math.hypot(Math.max(0, Math.abs(mouse.x - box.width / 2) - box.width / 2), Math.max(0, Math.abs(mouse.y - box.height / 2) - box.height / 2));
      mouse.near = calm ? 0 : Math.max(0, 1 - away / 90);
      if (held?.id !== event.pointerId) return;
      const by = event.clientX - held.x;
      held.x = event.clientX;
      held.far += Math.abs(by);
      spin = clamp(spin + (by / size) * 2.6, 1.5);
      speed = clamp((by / size) * 60, 7);
      slide += by;
    };
    const onLeave = () => (mouse.near = 0);
    const onDown = (event: PointerEvent) => {
      onMove(event);
      dragged.current = false;
      if (!calm) held = { id: event.pointerId, x: event.clientX, far: 0 };
    };
    const onLift = (event: PointerEvent) => {
      if (held?.id === event.pointerId) {
        dragged.current = held.far > 8;
        held = undefined;
      }
      if (event.pointerType !== 'mouse') onLeave();
    };
    /** Once a finger scrolls the page, only these still tell where it is. */
    const onTouch = ({ touches: [finger] }: TouchEvent) => {
      const box = element.getBoundingClientRect();
      [mouse.x, mouse.y] = [finger.clientX - box.left, finger.clientY - box.top];
      mouse.near = calm ? 0 : 1;
    };
    const onScroll = () => {
      wave = calm ? 0 : clamp(wave + (scrollY - top) / 260, 1.6);
      top = scrollY;
    };
    const button = element.parentElement!;
    button.addEventListener('pointerdown', onDown);
    button.addEventListener('touchmove', onTouch, { passive: true });
    button.addEventListener('touchend', onLeave);
    button.addEventListener('touchcancel', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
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
    window.addEventListener('banner', onBanner);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onLift);
      window.removeEventListener('pointercancel', onLift);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('banner', onBanner);
      button.removeEventListener('pointerdown', onDown);
      button.removeEventListener('touchmove', onTouch);
      button.removeEventListener('touchend', onLeave);
      button.removeEventListener('touchcancel', onLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <button type="button" className="holo" data-shape={shape} onClick={() => (dragged.current ? (dragged.current = false) : skip.current?.())} aria-label="A hologram of me, with my projects drifting past. Press for the next banner">
      <canvas ref={canvas} aria-hidden="true" />
      <span key={shape}>{THEMES[shape].line}</span>
    </button>
  );
}
