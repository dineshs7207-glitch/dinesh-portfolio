'use client';
import { useEffect, useRef } from 'react';

type Point = [x: number, y: number, z: number];
const TAU = Math.PI * 2;
const LOOKS = {
  masters: { board: [52, 66, 118], side: [27, 36, 72], gold: '#f4c55c', spark: ['#f4c55c', '#9fb4ff', '#ffffff'] },
  bachelors: { board: [44, 104, 134], side: [18, 56, 80], gold: '#ffffff', spark: ['#ffffff', '#7fe0e6', '#f4c55c'] },
};
/** Seconds: a short crouch, the flight, and the landing. */
const [CROUCH, FLIGHT, SETTLE] = [0.28, 1.5, 0.7];

/**
 * A graduation cap in the light of this site, thrown into the air. It turns over once, lands softly with sparks coming
 * down around it, and then follows the mouse. Pressing it throws it again.
 */
export function Graduation({ degree }: { degree: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const toss = useRef<() => void>(undefined);

  useEffect(() => {
    const look = LOOKS[degree === 'bachelors' ? degree : 'masters'];
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let wide = 0;
    let high = 0;
    let frame = 0;
    let thrown = performance.now() + 350;
    let before = thrown;
    let burst = false;
    const lean = { x: 0, y: 0, tx: 0, ty: 0 };
    /** The tassel swings behind the board. */
    const swing = { x: 0, vx: 0, y: 0, vy: 0 };
    let last = { x: 0, y: 0 };
    let sparks: { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; colour: string; turn: number }[] = [];

    const draw = (time: number, dt: number) => {
      const t = calm ? 99 : (time - thrown) / 1000;
      const flight = (t - CROUCH) / FLIGHT;
      const landed = (t - CROUCH - FLIGHT) / SETTLE;
      let up = 0;
      let flip = 0;
      let squash = 0;
      if (t > 0 && flight < 0) squash = Math.sin((t / CROUCH) * Math.PI * 0.5);
      else if (flight >= 0 && flight < 1) {
        up = 4 * flight * (1 - flight);
        const eased = flight * flight * (3 - 2 * flight);
        flip = eased * TAU;
      } else if (landed >= 0 && landed < 1) squash = Math.sin(landed * Math.PI * 2.5) * Math.exp(-landed * 4) * 0.7;
      if (!calm && flight > 0.42 && !burst) {
        burst = true;
        for (let i = 0; i < 110; i++) {
          const way = Math.random() * TAU;
          const speed = 60 + Math.random() * 230;
          sparks.push({ x: 0, y: 0, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed * 0.8 - 90, age: 0, life: 1.8 + Math.random() * 1.8, size: 1.2 + Math.random() * 2.6, colour: look.spark[i % 3], turn: Math.random() * TAU });
        }
      }
      lean.x += (lean.tx - lean.x) * Math.min(1, dt * 6);
      lean.y += (lean.ty - lean.y) * Math.min(1, dt * 6);

      const scale = Math.min(wide * 0.3, high * 0.36);
      const cx = wide / 2;
      const cy = high * 0.46 - up * high * 0.17 + squash * high * 0.035 + (calm ? 0 : Math.sin(time / 1100) * 4);
      const yaw = 0.66 + lean.x * 0.8 + (calm ? 0 : Math.sin(time / 2300) * 0.12) + flip * 0.5;
      const pitch = -0.3 + lean.y * 0.4 - flip;
      const roll = -0.12 + lean.x * 0.1 + Math.sin(flip) * 0.25;
      const [sa, ca, sb, cb, sc, cc] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
      const place = ([x, y, z]: Point): Point => {
        y *= 1 - squash * 0.12;
        const [x1, z1] = [x * ca + z * sa, z * ca - x * sa];
        const [y2, z2] = [y * cb - z1 * sb, z1 * cb + y * sb];
        const [x3, y3] = [x1 * cc - y2 * sc, x1 * sc + y2 * cc];
        const near = 5 / (5 - z2);
        return [cx + x3 * scale * near, cy + y3 * scale * near, z2];
      };

      pen.clearRect(0, 0, wide, high);
      // Its shadow, smaller and fainter the higher it is.
      const shade = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, `rgba(4,8,24,${0.5 - up * 0.36})`);
      shade.addColorStop(1, 'rgba(4,8,24,0)');
      pen.save();
      pen.translate(cx, high * 0.88);
      pen.scale(scale * (1.15 - up * 0.45), scale * 0.17);
      pen.fillStyle = shade;
      pen.fillRect(-1, -1, 2, 2);
      pen.restore();

      const fill = (points: Point[], colour: string | CanvasGradient, line?: string) => {
        pen.beginPath();
        points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
        pen.closePath();
        pen.fillStyle = colour;
        pen.fill();
        pen.strokeStyle = line ?? (colour as string);
        pen.lineWidth = line ? 1.5 : 1;
        pen.lineJoin = 'round';
        pen.stroke();
      };
      const shaded = ([r, g, b]: number[], light: number) => `rgb(${[r, g, b].map((part) => Math.round(Math.min(255, part * light))).join(',')})`;
      const parts: { z: number; draw: () => void }[] = [];
      const part = (points: Point[], colour: (placed: Point[]) => string | CanvasGradient, line?: string, nudge = 0) => {
        const placed = points.map(place);
        parts.push({ z: placed.reduce((sum, [, , z]) => sum + z, 0) / placed.length + nudge, draw: () => fill(placed, colour(placed), line) });
      };
      // The part that sits on the head.
      const N = 28;
      const rim = (n: number, y: number, r: number): Point => [Math.cos((n / N) * TAU) * r, y, Math.sin((n / N) * TAU) * r];
      for (let n = 0; n < N; n++) {
        const light = 0.95 + 1.1 * Math.max(0, Math.cos(((n + 0.5) / N) * TAU - yaw - 2.2));
        part([rim(n, -0.02, 0.56), rim(n + 1, -0.02, 0.56), rim(n + 1, 0.62, 0.62), rim(n, 0.62, 0.62)], () => shaded(look.side, light));
        part([rim(n, 0.54, 0.614), rim(n + 1, 0.54, 0.614), rim(n + 1, 0.62, 0.622), rim(n, 0.62, 0.622)], () => look.gold, undefined, 0.08);
      }
      part(Array.from({ length: N }, (_, n) => rim(n, 0.61, 0.6)), () => shaded(look.side, 0.5), undefined, sb < 0 ? -5 : 5);
      // The board, a thin slab.
      const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const slab = (y: number) => corners.map(([x, z]): Point => [x * 0.98, y, z * 0.98]);
      const [above, below] = [slab(-0.14), slab(-0.05)];
      const shine = (placed: Point[], bright: number) => {
        const sheen = pen.createLinearGradient(placed[0][0], placed[0][1], placed[2][0], placed[2][1]);
        sheen.addColorStop(0, shaded(look.board, bright * 0.8));
        sheen.addColorStop(0.46, shaded(look.board, bright * 1.25));
        sheen.addColorStop(0.52, shaded(look.board, bright * 1.75));
        sheen.addColorStop(0.58, shaded(look.board, bright * 1.2));
        sheen.addColorStop(1, shaded(look.board, bright * 0.7));
        return sheen;
      };
      const facing = sb < 0; // we see the top of it, so the board covers the rest
      part(below, (placed) => shine(placed, 0.7), 'rgba(255,255,255,.12)', facing ? 8 : -8);
      corners.forEach((_, n) => part([above[n], above[(n + 1) % 4], below[(n + 1) % 4], below[n]], () => shaded(look.side, 1.5 + (n % 2) * 0.5), undefined, facing ? 9 : -9));
      part(above, (placed) => shine(placed, 1.15), 'rgba(255,255,255,.35)', facing ? 10 : -10);
      parts.sort((a, b) => a.z - b.z).forEach((each) => each.draw());

      // The tassel: from the button in the middle to a corner, and down from there.
      const button = place([0, -0.17, 0]);
      const corner = place([0.96, -0.15, 0.96]);
      if (dt) {
        const [ax, ay] = [(corner[0] - last.x) / dt, (corner[1] - last.y) / dt];
        swing.vx += (-ax * 1.6 - swing.x * 60 - swing.vx * 4) * dt;
        swing.vy += (-ay * 1.2 - swing.y * 60 - swing.vy * 5) * dt;
        swing.x = Math.max(-scale, Math.min(scale, swing.x + swing.vx * dt));
        swing.y = Math.max(-scale, Math.min(scale * 0.2, swing.y + swing.vy * dt));
      }
      last = { x: corner[0], y: corner[1] };
      const end = [corner[0] + swing.x * 0.8, corner[1] + scale * 0.62 + swing.y * 0.9];
      pen.strokeStyle = pen.fillStyle = look.gold;
      pen.lineCap = 'round';
      pen.lineWidth = Math.max(2.5, scale * 0.032);
      pen.beginPath();
      if (facing) {
        pen.moveTo(button[0], button[1]);
        pen.lineTo(corner[0], corner[1]);
      } else pen.moveTo(corner[0], corner[1]);
      pen.quadraticCurveTo(corner[0], corner[1] + scale * 0.25, end[0], end[1]);
      pen.stroke();
      if (facing) {
        pen.beginPath();
        pen.ellipse(button[0], button[1], scale * 0.065, scale * 0.045, 0, 0, TAU);
        pen.fill();
      }
      const hang = Math.atan2(end[1] - corner[1] - scale * 0.2, end[0] - corner[0]) - Math.PI / 2;
      pen.save();
      pen.translate(end[0], end[1]);
      pen.rotate(hang);
      pen.beginPath();
      pen.roundRect(-scale * 0.045, -scale * 0.03, scale * 0.09, scale * 0.08, 3);
      pen.fill();
      pen.lineWidth = Math.max(1.4, scale * 0.014);
      for (let n = -3; n <= 3; n++) {
        pen.beginPath();
        pen.moveTo(n * scale * 0.011, scale * 0.04);
        pen.lineTo(n * scale * 0.024, scale * 0.27);
        pen.stroke();
      }
      pen.restore();

      // Light coming down like confetti.
      sparks = sparks.filter((spark) => (spark.age += dt) < spark.life);
      for (const spark of sparks) {
        spark.vy += 150 * dt;
        spark.vx *= 1 - 1.1 * dt;
        spark.vy *= 1 - 0.9 * dt;
        spark.x += (spark.vx + Math.sin(time / 260 + spark.turn) * 16) * dt;
        spark.y += spark.vy * dt;
        pen.globalAlpha = Math.min(1, (spark.life - spark.age) * 1.4) * (0.65 + 0.35 * Math.sin(time / 90 + spark.turn));
        pen.fillStyle = spark.colour;
        pen.beginPath();
        pen.arc(cx + spark.x, high * 0.3 + spark.y, spark.size, 0, TAU);
        pen.fill();
      }
      pen.globalAlpha = 1;
    };
    const step = (time: number) => {
      const dt = Math.min(40, Math.max(0, time - before)) / 1000;
      before = time;
      draw(time, dt);
      frame = requestAnimationFrame(step);
    };
    const fit = () => {
      const dpr = Math.min(2, devicePixelRatio);
      [wide, high] = [element.clientWidth, element.clientHeight];
      element.width = wide * dpr;
      element.height = high * dpr;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now(), 0);
    };
    toss.current = () => {
      if (performance.now() - thrown < (CROUCH + FLIGHT) * 1000) return; // still in the air
      thrown = performance.now();
      burst = false;
    };
    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      lean.tx = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width - 0.5) * 2));
      lean.ty = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height - 0.5) * 2));
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(element);
    fit();
    if (!calm) {
      frame = requestAnimationFrame(step);
      window.addEventListener('pointermove', onMove, { passive: true });
    }
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [degree]);

  return (
    <div className="ceremony" data-degree={degree}>
      <canvas ref={canvas} role="img" aria-label="A graduation cap flying up and landing among sparks of light" onClick={() => toss.current?.()} />
      <button type="button" className="btn" onClick={() => toss.current?.()}>Throw it again</button>
    </div>
  );
}
