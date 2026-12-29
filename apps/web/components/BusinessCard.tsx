'use client';
import { jobs, person } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, type PointerEvent } from 'react';
import { calm } from '@/lib/calm';
import { SIGNATURE } from './signature';

/** As it is on his card. */
const NAME = ['Dinesh', 'Revanth'];
type Turn = { x: number; y: number; z: number };
const STIFF = 26;
const DAMP = 5.6;
const nearest = (angle: number, step: number) => Math.round(angle / step) * step;
/** Dots that grow towards the corner, like print. */
const DOTS = Array.from({ length: 16 * 26 }, (_, i) => ({ x: i % 26, y: Math.floor(i / 26) })).map(({ x, y }) => ({ x: 100 - x * 3.9, y: 62 - y * 3.9, r: 2.15 - Math.hypot(x * 0.62, y) * 0.17 })).filter(({ r }) => r > 0.2);

/** His business card. It tumbles in, can be thrown around with a finger or the mouse, and turns over when it is tapped. */
export function BusinessCard() {
  const card = useRef<HTMLButtonElement>(null);
  const api = useRef<{ down(event: PointerEvent): void; move(event: PointerEvent): void; up(): void; leave(): void; flip(): void }>(null);

  useEffect(() => {
    const element = card.current!;
    const body = element.firstElementChild as HTMLElement;
    const still = calm();
    const now: Turn = { x: 0, y: 0, z: 0 };
    const speed: Turn = { x: 0, y: 0, z: 0 };
    const goal: Turn = { x: 0, y: 0, z: 0 };
    /** Leaning towards the mouse. */
    const lean = { x: 0, y: 0 };
    let held: { x: number; y: number; at: number; far: number } | undefined;
    let dragged = false;
    let frame = 0;
    let before = 0;
    const draw = () => {
      body.style.transform = `rotateZ(${now.z.toFixed(2)}deg) rotateX(${now.x.toFixed(2)}deg) rotateY(${now.y.toFixed(2)}deg)`;
      const facing = Math.cos((now.x * Math.PI) / 180) * Math.cos((now.y * Math.PI) / 180);
      body.style.setProperty('--light', (Math.abs(facing) * 0.25 + 0.75).toFixed(3));
      body.style.setProperty('--sheen', `${(50 + Math.sin((now.y * Math.PI) / 180) * 90 + Math.sin((now.x * Math.PI) / 180) * 40).toFixed(1)}%`);
      element.dataset.side = facing < 0 ? 'back' : 'front';
    };
    const tick = (time: number) => {
      const step = Math.min(0.032, (time - before) / 1000);
      before = time;
      let moving = !!held;
      if (!held) {
        for (const axis of ['x', 'y', 'z'] as const) {
          const to = goal[axis] + (axis === 'z' ? 0 : lean[axis]);
          speed[axis] += ((to - now[axis]) * STIFF - speed[axis] * DAMP) * step;
          now[axis] += speed[axis] * step;
          moving ||= Math.abs(to - now[axis]) > 0.05 || Math.abs(speed[axis]) > 0.5;
        }
      }
      draw();
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (still) {
        Object.assign(now, goal);
        return draw();
      }
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(tick);
    };

    api.current = {
      down(event) {
        dragged = false;
        if (still || event.button) return;
        held = { x: event.clientX, y: event.clientY, at: event.timeStamp, far: 0 };
        Object.assign(speed, { x: 0, y: 0, z: 0 });
      },
      move(event) {
        if (still) return;
        const box = element.getBoundingClientRect();
        if (!held) {
          if (event.pointerType !== 'mouse') return;
          lean.y = ((event.clientX - box.left) / box.width - 0.5) * 22;
          lean.x = ((event.clientY - box.top) / box.height - 0.5) * -18;
          return wake();
        }
        const dx = event.clientX - held.x;
        const dy = event.clientY - held.y;
        const time = Math.max(8, event.timeStamp - held.at) / 1000;
        held = { x: event.clientX, y: event.clientY, at: event.timeStamp, far: held.far + Math.hypot(dx, dy) };
        if (held.far < 6) return;
        if (!dragged) element.setPointerCapture(event.pointerId);
        dragged = true;
        // Pulled at its edge, it also turns in its own plane.
        const twist = (((event.clientX - box.left) / box.width - 0.5) * dy - ((event.clientY - box.top) / box.height - 0.5) * dx) * 0.35;
        const by: Turn = { x: -dy * 0.7, y: dx * 0.7, z: twist };
        for (const axis of ['x', 'y', 'z'] as const) {
          now[axis] += by[axis];
          speed[axis] = speed[axis] * 0.6 + (by[axis] / time) * 0.4;
        }
        wake();
      },
      up() {
        if (!held) return;
        held = undefined;
        if (!dragged) return;
        // It lands where the throw would have taken it, on one of its two sides.
        const thrown = (axis: 'x' | 'y' | 'z') => now[axis] + Math.max(-1000, Math.min(1000, speed[axis])) * 0.42;
        goal.y = nearest(thrown('y'), 180);
        goal.x = nearest(thrown('x'), 360);
        goal.z = nearest(thrown('z'), 360);
        wake();
      },
      leave() {
        lean.x = lean.y = 0;
        wake();
      },
      flip() {
        if (dragged) return void (dragged = false);
        goal.y += still ? 180 : 540;
        if (!still) {
          goal.x += 360;
          speed.z += 260; // a wobble on the way
        }
        wake();
      },
    };

    draw();
    if (still) return;
    // The first time it is seen, it is thrown onto the page.
    now.y = -540;
    now.x = -360;
    now.z = -40;
    draw();
    const watch = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      watch.disconnect();
      element.dataset.seen = '';
      wake();
    }, { threshold: 0.35 });
    watch.observe(element);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <button type="button" ref={card} className="biz" aria-label={`Business card of ${person.name}, ${person.role}. Turn it over`}
      onPointerDown={(event) => api.current?.down(event)} onPointerMove={(event) => api.current?.move(event)} onPointerUp={() => api.current?.up()} onPointerCancel={() => api.current?.up()} onPointerLeave={() => api.current?.leave()} onClick={() => api.current?.flip()}>
      <span className="biz-body">
        <span className="biz-side front">
          <svg className="biz-dots" viewBox="0 0 100 62" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">{DOTS.map(({ x, y, r }) => <circle key={`${x},${y}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(2)} />)}</svg>
          <span className="biz-name">{NAME.map((word) => <b key={word}>{word}</b>)}</span>
          <span className="biz-role">{person.role}<br />{jobs[0].company.split(/[,(]/)[0].trim()}</span>
          <span className="biz-photo"><Image src="/card/photo.jpg" alt="" width={430} height={440} draggable={false} /></span>
        </span>
        <span className="biz-side reverse"><svg viewBox="0 0 300 220" aria-hidden="true"><path d={SIGNATURE} /></svg></span>
      </span>
    </button>
  );
}
