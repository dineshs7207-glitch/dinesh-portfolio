'use client';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react';
import { addresses, nameOf, ziva, type Page, type Ziva } from '@/lib/ziva';
import { Holo } from './Holo';

export const Face = dynamic(() => import('./Face'), { ssr: false });

const start = ziva.read();
export const useZiva = () => useSyncExternalStore(ziva.subscribe, ziva.read, () => start);

const PLACE = 'ziva-place';
const SIZES = [84, 132, 200];
interface Place { right: number; bottom: number; size: number }
const HOME: Place = { right: 18, bottom: 18, size: 0 };
/** Pages with a big Ziva. Scrolled away from her, the small one takes over. */
const STAGES = [addresses.overview, addresses.ziva];
const NAMES: Record<string, string> = { asleep: 'Wake Ziva', quiet: 'Talk to Ziva', listening: 'Stop listening', thinking: 'Stop Ziva', talking: 'Stop Ziva' };
/** Who hears what is said now. */
export const listener = ({ partner, meeting }: Ziva) => (partner ? `${nameOf(partner)} is listening.` : meeting !== undefined ? 'The whole team is listening.' : 'I am listening.');
export const tapName = (doing: string) => NAMES[doing];

/** Ziva on every page: small, movable, in three sizes. While she shows a page she comes forward to the middle. */
export function ZivaCorner() {
  const { doing, mood, saying, hearing, problem, guiding, shape, link, beat, stage, browse, partner, speaker, near } = useZiva();
  const path = usePathname();
  const router = useRouter();
  const [place, setPlace] = useState<Place>();
  const [view, setView] = useState({ wide: 1200, high: 800 });
  const drag = useRef<{ x: number; y: number; from: Place; moved: boolean }>(undefined);
  const here = (Object.keys(addresses) as Page[]).find((page) => addresses[page] === path);

  useEffect(() => {
    void ziva.load();
    const fit = () => setView({ wide: document.documentElement.clientWidth, high: window.innerHeight });
    // What was kept is only known in the browser, so it comes after the first picture.
    queueMicrotask(() => {
      fit();
      try {
        setPlace({ ...HOME, ...(JSON.parse(localStorage.getItem(PLACE) ?? '{}') as Partial<Place>) });
      } catch {
        setPlace(HOME);
      }
    });
    window.addEventListener('resize', fit);
    const stop = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && ['talking', 'thinking'].includes(ziva.read().doing) && ziva.interrupt();
    window.addEventListener('keydown', stop);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('keydown', stop);
    };
  }, []);
  useEffect(() => {
    ziva.page = () => here;
    ziva.go = (page) => router.push(addresses[page]);
  }, [here, router]);

  // A browser lies over the big Ziva, so then the small one comes too.
  if (!place || (!browse && (stage ?? STAGES.includes(path)))) return null;

  const awake = doing !== 'asleep';
  const size = Math.min(guiding ? 220 : SIZES[place.size], view.wide * 0.5, view.high * 0.34);
  const inside = ({ right, bottom }: Place) => ({ right: Math.max(6, Math.min(view.wide - size - 6, right)), bottom: Math.max(6, Math.min(view.high - size - 6, bottom)) });
  const spot = guiding ? { right: (view.wide - size) / 2, bottom: 24 } : inside(place);
  const keep = (next: Place) => {
    setPlace(next);
    localStorage.setItem(PLACE, JSON.stringify(next));
  };
  const move = (event: PointerEvent) => {
    const { current } = drag;
    if (!current || guiding) return;
    const [dx, dy] = [event.clientX - current.x, event.clientY - current.y];
    if (!current.moved && Math.hypot(dx, dy) < 6) return;
    current.moved = true;
    setPlace({ ...current.from, right: current.from.right - dx, bottom: current.from.bottom - dy });
  };
  const drop = () => {
    if (drag.current?.moved) keep({ ...place, ...inside(place) });
  };
  const nudge = (event: KeyboardEvent) => {
    const step = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] }[event.key];
    if (!step) return;
    event.preventDefault();
    keep({ ...place, ...inside({ ...place, right: spot.right + step[0], bottom: spot.bottom + step[1] }) });
  };
  const words = problem || saying || (doing === 'listening' ? hearing || listener(ziva.read()) : doing === 'thinking' ? 'Hmm, let me think.' : '');
  const bot = saying ? speaker : problem ? undefined : partner;
  /** What she says and her buttons go where there is room. */
  const left = spot.right + size / 2 < view.wide / 2;
  const below = spot.bottom + size > view.high * 0.62;
  const edge = view.wide - spot.right - size;
  const width = Math.min(320, view.wide - 24);
  const from = Math.max(12, Math.min(view.wide - width - 12, guiding ? (view.wide - width) / 2 : left ? edge + size - width : edge));

  return (
    <aside className="ziva" aria-label="Ziva" data-doing={doing} data-guiding={guiding} data-near={near} data-side={left ? 'left' : 'right'} data-below={below} style={{ right: spot.right, bottom: spot.bottom, width: size, height: size }}>
      {(words || link) && (
        <div className="bubble" data-wrong={!!problem} style={{ left: from - edge, width }}>
          {bot && words && <Face bot={bot} />}
          <p role="status">{words}</p>
          {link && <a className="btn" href={link} target="_blank" rel="noreferrer">Open my site</a>}
        </div>
      )}
      <button
        type="button" className="orb" aria-label={tapName(doing)} title={`${tapName(doing)}. Drag to move.`} onKeyDown={nudge}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, from: { ...place, ...spot }, moved: false };
        }}
        onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}
        onClick={() => {
          const moved = drag.current?.moved;
          drag.current = undefined;
          if (!moved) ziva.tap();
        }}
      >
        <Holo mood={mood} shape={shape} beat={beat} doing={doing === 'listening' || doing === 'talking' ? doing : undefined} level={ziva.level} points={1400} />
      </button>
      {awake && !guiding && (
        <div className="orb-tools">
          <button type="button" aria-label={place.size === 2 ? 'Make Ziva small' : 'Make Ziva bigger'} onClick={() => keep({ ...place, size: (place.size + 1) % SIZES.length })}><i data-icon={place.size === 2 ? 'less' : 'more'} /></button>
          <button type="button" aria-label="Put Ziva to sleep" onClick={() => ziva.sleep()}><i data-icon="close" /></button>
        </div>
      )}
    </aside>
  );
}
