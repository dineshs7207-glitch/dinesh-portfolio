'use client';
import { useEffect, useRef, useState } from 'react';
import { land } from '@/lib/land';
import type { Report } from '@/lib/admin';

type Place = Report['places'][number];
const ALL = 24_000;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const RAD = Math.PI / 180;
const HOME = { lat: 22, lon: -60 };

/** Everywhere they came from. A chosen place turns to the front; the globe can be dragged too. */
export function Globe({ places, chosen }: { places: Place[]; chosen?: Place }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const now = useRef({ places, chosen, zoom });
  const kick = useRef<() => void>(undefined);
  const aim = useRef<{ lat: number; lon: number }>(HOME);
  useEffect(() => {
    now.current = { places, chosen, zoom };
    kick.current?.();
  }, [places, chosen, zoom]);
  useEffect(() => {
    if (!chosen) return;
    aim.current = chosen;
    canvas.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setZoom((old) => Math.max(old, 1.6));
  }, [chosen]);

  useEffect(() => {
    const element = canvas.current!;
    const pen = element.getContext('2d')!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const points: [number, number, number][] = [];
    for (let i = 0; i < ALL; i++) {
      if (!((parseInt(land[i >> 2], 16) >> (i & 3)) & 1)) continue;
      const y = 1 - (2 * (i + 0.5)) / ALL;
      const r = Math.sqrt(1 - y * y);
      points.push([Math.cos(i * GOLDEN) * r, y, Math.sin(i * GOLDEN) * r]);
    }
    let [wide, high, frame, last, near] = [0, 0, 0, performance.now(), 1];
    const at = { ...aim.current };
    let drag: { x: number; y: number; lat: number; lon: number } | undefined;
    let seen = true;

    const paint = (time: number) => {
      if (!wide || !high) return;
      const passed = Math.min(60, time - last);
      last = time;
      const ease = calm ? 1 : 1 - Math.exp(-passed / 420);
      const { places, chosen, zoom } = now.current;
      if (!calm && !chosen && !drag && zoom === 1) aim.current = { lat: aim.current.lat, lon: aim.current.lon + passed * 0.004 };
      near += (zoom - near) * ease;
      at.lat += (aim.current.lat - at.lat) * (drag ? 1 : ease);
      const round = ((aim.current.lon - at.lon + 540) % 360 + 360) % 360 - 180; // the short way
      at.lon += round * (drag ? 1 : ease);
      const size = Math.min(wide, high) * 0.42 * near;
      const [cx, cy] = [wide / 2, high / 2];
      const [sinLat, cosLat] = [Math.sin(at.lat * RAD), Math.cos(at.lat * RAD)];
      const [sinLon, cosLon] = [Math.sin(at.lon * RAD), Math.cos(at.lon * RAD)];
      /** Turned so that the place in the middle faces the viewer. */
      const turn = (x: number, y: number, z: number): [number, number, number] => {
        const front = x * cosLon + z * sinLon;
        return [z * cosLon - x * sinLon, y * cosLat - front * sinLat, y * sinLat + front * cosLat];
      };
      pen.clearRect(0, 0, wide, high);
      const sea = pen.createRadialGradient(cx, cy, size * 0.2, cx, cy, size * 1.02);
      sea.addColorStop(0, '#08222c');
      sea.addColorStop(1, '#0b2e3b');
      // Zoomed in, it is seen through a round window.
      pen.save();
      pen.beginPath();
      pen.arc(cx, cy, Math.min(wide, high) / 2 - 2, 0, 7);
      pen.clip();
      pen.fillStyle = sea;
      pen.beginPath();
      pen.arc(cx, cy, size * 1.02, 0, 7);
      pen.fill();
      pen.lineWidth = 1.5;
      pen.strokeStyle = 'rgba(143,220,245,.6)';
      pen.stroke();
      const dot = Math.max(1.1, (size / 260) * 1.6);
      points.forEach(([x, y, z], i) => {
        const [px, py, pz] = turn(x, y, z);
        if (pz < 0) return;
        pen.fillStyle = i % 9 === 0 ? `rgba(255,196,107,${0.3 + pz * 0.5})` : `rgba(143,220,245,${0.25 + pz * 0.6})`;
        pen.fillRect(cx + px * size, cy - py * size, dot, dot);
      });
      pen.restore();
      const most = Math.max(1, ...places.map(({ visits }) => visits));
      for (const place of [...places].sort((a, b) => Number(a === chosen) - Number(b === chosen))) {
        const flat = Math.cos(place.lat * RAD);
        const [px, py, pz] = turn(flat * Math.cos(place.lon * RAD), Math.sin(place.lat * RAD), flat * Math.sin(place.lon * RAD));
        if (pz < 0.02) continue;
        const [x, y] = [cx + px * size, cy - py * size];
        if (Math.hypot(x - cx, y - cy) > Math.min(wide, high) / 2 - 8) continue;
        const on = place === chosen;
        const color = place.here || on ? '255,196,107' : '143,220,245';
        const radius = 4 + 5 * Math.sqrt(place.visits / most);
        pen.fillStyle = `rgb(${color})`;
        pen.strokeStyle = '#04141a';
        pen.lineWidth = 2;
        pen.beginPath();
        pen.arc(x, y, radius, 0, 7);
        pen.fill();
        pen.stroke();
        if (place.here && !calm) {
          const wave = (time / 1100) % 1;
          pen.strokeStyle = `rgba(${color},${1 - wave})`;
          pen.beginPath();
          pen.arc(x, y, radius + wave * 20, 0, 7);
          pen.stroke();
        }
        if (on) {
          pen.font = "600 16px 'Chakra Petch', sans-serif";
          const long = Math.min(pen.measureText(place.place).width, wide - 40);
          const left = Math.max(8, Math.min(wide - long - 24, x - long / 2 - 8));
          pen.fillStyle = 'rgba(4,20,26,.9)';
          pen.fillRect(left, y + radius + 8, long + 16, 28);
          pen.fillStyle = '#e4f7fc';
          pen.fillText(place.place, left + 8, y + radius + 28, long);
        }
      }
    };
    const loop = (time: number) => {
      paint(time);
      frame = calm || !seen ? 0 : requestAnimationFrame(loop);
    };
    kick.current = () => calm && paint(performance.now());
    const fit = new ResizeObserver(() => {
      const sharp = Math.min(2, devicePixelRatio);
      [wide, high] = [element.clientWidth, element.clientHeight];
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

    const down = (event: PointerEvent) => {
      drag = { x: event.clientX, y: event.clientY, ...at };
      element.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag) return;
      const by = 130 / (Math.min(wide, high) * now.current.zoom);
      aim.current = { lat: Math.max(-80, Math.min(80, drag.lat + (event.clientY - drag.y) * by)), lon: drag.lon - (event.clientX - drag.x) * by };
      kick.current?.();
    };
    const up = () => (drag = undefined);
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(frame);
      fit.disconnect();
      watch.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <div className="globe">
      <canvas ref={canvas} role="img" aria-label={places.length ? `Visitors came from ${places.map(({ place }) => place).join('; ')}` : 'A globe, still without visitors'} />
      <div className="row" role="group" aria-label="Globe">
        <button type="button" onClick={() => setZoom((old) => Math.min(4, old * 1.6))}>Zoom in</button>
        <button type="button" onClick={() => setZoom((old) => Math.max(1, old / 1.6))}>Zoom out</button>
      </div>
    </div>
  );
}
