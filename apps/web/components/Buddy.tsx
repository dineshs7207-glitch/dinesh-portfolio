'use client';
import Image from 'next/image';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { bringToLife } from '@/lib/puppet';
import { StopIcon } from './icons';

const KEY = 'buddy-place';
const HIDING_PLACES = '.hero>*, .nums, .deck li[data-active=true]>*, .exp, .companies, .see-card, .end';
const STEP: Record<string, [number, number]> = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));
const between = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
/** Its size on the screen; it is a little taller than wide. */
const sizeOf = () => (innerWidth <= 860 ? 50 : 58);
const TALL = 1.125;

const PIECES = ['leg-right', 'leg-left', 'torso', 'arm-right', 'head', 'arm-left'];
/** Cut into pieces, so that each can move. Its eyes are drawn on its screen, so that they can look, blink and smile. */
function Robot() {
  const body = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const puppet = bringToLife(body.current!);
    const onFeel = ({ detail }: Event & { detail?: string }) => puppet.feel(detail ?? '');
    window.addEventListener('feel', onFeel);
    return () => {
      window.removeEventListener('feel', onFeel);
      puppet.stop();
    };
  }, []);
  return (
    <span className="robot">
      <span className="r-body" ref={body} data-eyes="open">
        {PIECES.map((name) => (
          <span key={name} className={`r-${name}`}>
            <Image src={`/buddy/${name}.webp`} alt="" width={288} height={324} draggable={false} unoptimized />
            {name === 'head' && (
              <svg viewBox="0 0 1080 1215">
                <g className="r-look">
                  <g className="r-open">
                    <g transform="rotate(-13 236 592)"><ellipse className="r-lid" cx="236" cy="592" rx="76" ry="146" /></g>
                    <g transform="rotate(-15 545 617)"><ellipse className="r-lid" cx="545" cy="617" rx="100" ry="146" /></g>
                  </g>
                  <g className="r-happy"><path d="M158 660q34-150 88-132 62 20 72 150" /><path d="M440 690q22-168 108-160 88 10 116 178" /></g>
                  <g className="r-love"><path d="M236 720c-120-100-118-214-52-218 34-2 48 26 54 48 8-20 26-44 58-38 66 12 48 120-60 208z" /><path d="M548 746c-148-108-150-236-66-242 42-2 62 28 68 52 8-24 32-50 74-42 84 16 62 136-76 232z" /></g>
                  <g className="r-low"><rect x="210" y="500" width="400" height="190" rx="44" transform="rotate(4 410 595)" /><path d="M640 566l2 86" /><path className="charge" d="M268 552l-6 78" /></g>
                </g>
              </svg>
            )}
          </span>
        ))}
      </span>
    </span>
  );
}

type Side = 'top' | 'left' | 'right';
interface Turn {
  kind: 'peek' | 'walk' | 'chase';
  place: Element | null; // null is the bottom of the screen
  side: Side;
  along: number;
  dir: number;
  until: number;
  /** Comes to the mouse instead of running from it. */
  friendly: boolean;
}

/**
 * The game. The robot is drawn in a window that ends at the edge of a card, so it seems to come out from behind it.
 * It runs from the mouse most of the time, sometimes comes along with it, and reacts to how fast the page is scrolled.
 */
function play(hole: HTMLElement, pet: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let turn: Turn | null = null;
  let wait = performance.now() + 900;
  let raise = 0;
  let leaving = false;
  let x = 0;
  let y = 0;
  let tilt = 0;
  let lastY = scrollY;
  let speed = 0;
  let before = performance.now();
  const mouse = { x: -999, y: -999, at: -9999 };
  const onMove = (event: globalThis.PointerEvent) => Object.assign(mouse, { x: event.clientX, y: event.clientY, at: performance.now() });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });

  const say = (mood: string) => (pet.dataset.mood = mood);
  const leave = (mood = '') => {
    if (leaving) return;
    leaving = true;
    say(mood);
  };

  function choose(now: number): Turn {
    const size = sizeOf();
    const spots: Omit<Turn, 'kind' | 'until' | 'friendly' | 'dir'>[] = [];
    for (const place of document.querySelectorAll('main ' + HIDING_PLACES.replaceAll(', ', ', main '))) {
      const box = place.getBoundingClientRect();
      if (box.width < size * 2) continue;
      if (box.top > size + 60 && box.top < innerHeight - 40) spots.push({ place, side: 'top', along: between(10, box.width - size - 10) });
      const low = Math.max(box.top, 90);
      const high = Math.min(box.bottom, innerHeight) - size * TALL;
      if (high <= low) continue;
      const along = between(low, high) - box.top;
      if (box.right + size * 0.6 < innerWidth) spots.push({ place, side: 'right', along });
      if (box.left - size * 0.6 > 0) spots.push({ place, side: 'left', along });
    }
    spots.push({ place: null, side: 'top', along: between(20, innerWidth - size - 20) });
    // Somewhere away from the mouse, if there is a choice.
    const away = spots.filter(({ place, side, along }) => {
      const box = place?.getBoundingClientRect();
      const px = side === 'top' ? (box?.left ?? 0) + along : side === 'left' ? box!.left : box!.right;
      return Math.abs(px - mouse.x) > 200;
    });
    const spot = pick(away.length ? away : spots);
    const kind = spot.side === 'top' && !calm && Math.random() < 0.45 ? 'walk' : 'peek';
    return { ...spot, kind, dir: Math.random() < 0.5 ? -1 : 1, until: now + between(2600, kind === 'walk' ? 6000 : 4200), friendly: !calm && Math.random() < 0.3 };
  }

  let frame = requestAnimationFrame(function step(now) {
    frame = requestAnimationFrame(step);
    const dt = Math.min(50, now - before) / 1000;
    before = now;
    const moved = scrollY - lastY;
    lastY = scrollY;
    // The jump back to the top is not the visitor scrolling.
    speed += ((Math.abs(moved) > innerHeight ? 0 : moved) - speed) * 0.25;
    const size = sizeOf();
    const busy = document.getElementById('page')!.inert; // something is open over the page

    if (!turn) {
      hole.hidden = true;
      if (Math.abs(speed) > 12) wait = Math.min(wait, now + 450); // comes to look once the page has moved
      if (busy || now < wait || Math.abs(speed) > 4) return;
      turn = choose(now);
      raise = 0;
      leaving = false;
      say(turn.friendly ? 'love' : '');
      pet.dataset.kind = turn.kind;
    }

    const box = turn.place?.getBoundingClientRect() ?? new DOMRect(0, innerHeight, innerWidth, 0);
    if (busy || (turn.place && !turn.place.isConnected)) leave();
    if (now > turn.until) {
      if (turn.kind === 'chase') pet.dataset.kind = 'gone';
      leave();
    }

    const full = turn.kind === 'peek' ? 0.64 : 0.94;
    const rate = leaving ? (pet.dataset.mood === 'fright' ? 6 : 3) : turn.kind === 'peek' ? 2.6 : 3.4;
    raise = clamp(raise + (leaving ? -rate : rate) * dt, 0, 1);
    if (leaving && raise === 0) {
      const scared = pet.dataset.mood === 'fright';
      turn = null;
      wait = now + (scared ? between(500, 1200) : between(1400, 3800));
      return;
    }
    const out = 1 - (1 - raise) ** 3;

    let left = 0, top = 0, width = innerWidth, height = innerHeight;
    if (turn.kind === 'chase') {
      const gx = clamp(mouse.x + (mouse.x > x + size / 2 ? -size * 1.15 : size * 0.25), 0, innerWidth - size);
      const gy = clamp(mouse.y - size * 0.5, 70, innerHeight - size * TALL);
      x += (gx - x) * Math.min(1, dt * 2.6);
      y += (gy - y) * Math.min(1, dt * 2.6) - speed * 0.35;
      pet.style.setProperty('--face', mouse.x > x + size / 2 ? '-1' : '1');
    } else if (turn.side === 'top') {
      if (turn.kind === 'walk' && !leaving) {
        turn.along += turn.dir * size * 1.05 * dt;
        if (turn.along < 6 || turn.along > box.width - size - 6) turn.dir *= -1;
        turn.along = clamp(turn.along, 6, box.width - size - 6);
      }
      pet.style.setProperty('--face', turn.dir > 0 ? '-1' : '1');
      height = size * TALL * 1.35;
      top = box.top - height;
      x = box.left + turn.along;
      y = box.top - size * TALL * full * out;
    } else {
      width = size * 1.2;
      left = turn.side === 'right' ? box.right : box.left - width;
      x = turn.side === 'right' ? box.right - size * (1 - 0.62 * out) : box.left - size * 0.62 * out;
      y = box.top + turn.along;
      pet.style.setProperty('--face', turn.side === 'right' ? '-1' : '1');
    }

    // Hangs on while the page flies past, and lets go when it is too fast.
    tilt += ((turn.side === 'top' || turn.kind === 'chase' ? clamp(speed * 0.7, -24, 24) : turn.side === 'right' ? 16 : -16) - tilt) * 0.2;
    if (Math.abs(speed) > 55) leave('fright');

    const cx = x + size / 2;
    const cy = y + size * 0.4;
    const near = now - mouse.at < 1500 && Math.hypot(mouse.x - cx, mouse.y - cy) < size * 1.9;
    if (near && !leaving && turn.kind !== 'chase') {
      if (turn.friendly) {
        turn = { ...turn, kind: 'chase', until: now + 5000 };
        pet.dataset.kind = 'chase';
        say('love');
      } else leave('fright');
    }

    hole.hidden = false;
    hole.style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px;opacity:${turn.kind === 'chase' && leaving ? raise : 1}`;
    pet.style.transform = `translate(${x - left}px,${y - top}px) rotate(${tilt}deg)`;
  });

  return {
    /** Caught it! */
    tickle: () => leave('fright'),
    stop: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
    },
  };
}

/** A little robot to put anywhere on the screen. Press it, then Start, and it plays hide and seek until Stop. */
export function Buddy() {
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [menu, setMenu] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const onGame = ({ detail }: Event & { detail?: boolean }) => {
      setMenu(false);
      setPlaying(!!detail);
    };
    window.addEventListener('robot', onGame);
    return () => window.removeEventListener('robot', onGame);
  }, []);
  const hole = useRef<HTMLDivElement>(null);
  const pet = useRef<HTMLButtonElement>(null);
  const game = useRef<ReturnType<typeof play>>(undefined);
  const dragged = useRef(false);

  const keep = (x: number, y: number) => ({ x: clamp(x, 4, innerWidth - sizeOf() - 4), y: clamp(y, 76, innerHeight - sizeOf() * TALL - 4) });
  useEffect(() => {
    let saved: { x: number; y: number } | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    } catch {
      /* private mode, or something else's value */
    }
    // Kept as a share of the screen, so that it fits the next one too.
    setSpot(saved ? keep(saved.x * innerWidth, saved.y * innerHeight) : keep(18, innerHeight));
    const onResize = () => setSpot((now) => now && keep(now.x, now.y));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const now = (game.current = play(hole.current!, pet.current!));
    return () => now.stop();
  }, [playing]);

  const place = (x: number, y: number) => {
    const next = keep(x, y);
    setSpot(next);
    try {
      localStorage.setItem(KEY, JSON.stringify({ x: next.x / innerWidth, y: next.y / innerHeight }));
    } catch {
      /* private mode: it goes back to its corner next time */
    }
  };

  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    dragged.current = false;
    if (event.button !== 0 || !spot) return;
    const handle = event.currentTarget;
    const { clientX, clientY, pointerId } = event;
    handle.setPointerCapture(pointerId);
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId || (!dragged.current && Math.hypot(e.clientX - clientX, e.clientY - clientY) < 6)) return;
      dragged.current = true;
      setMenu(false);
      handle.dataset.kind = 'held';
      place(spot.x + e.clientX - clientX, spot.y + e.clientY - clientY);
    };
    const up = () => {
      delete handle.dataset.kind;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setMenu(false);
    const step = STEP[event.key];
    if (!step || !spot) return;
    event.preventDefault();
    place(spot.x + step[0], spot.y + step[1]);
  };

  if (!spot) return null;
  if (playing) {
    return (
      <>
        <div key="game" className="hole" ref={hole} hidden>
          <button type="button" className="buddy" ref={pet} tabIndex={-1} aria-hidden="true" onClick={() => game.current?.tickle()}><Robot /></button>
        </div>
        <button type="button" className="btn buddy-stop" onClick={() => setPlaying(false)}><StopIcon /> Stop the robot</button>
      </>
    );
  }
  return (
    <div key="home" className="buddy-home" style={{ left: spot.x, top: spot.y }} data-right={spot.x > innerWidth / 2}>
      <button type="button" className="buddy" aria-label="Robot. Drag it anywhere, or press it to play" aria-expanded={menu}
        onPointerDown={onDown} onKeyDown={onKeyDown} onClick={() => !dragged.current && setMenu(!menu)}><Robot /></button>
      {menu && (
        <div className="buddy-menu">
          <p>Hide and seek?</p>
          <button type="button" className="btn dark" onClick={() => { setMenu(false); setPlaying(true); }}>Start</button>
        </div>
      )}
    </div>
  );
}
