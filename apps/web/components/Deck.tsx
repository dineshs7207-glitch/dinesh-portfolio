'use client';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { LeftIcon, RightIcon } from './icons';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Cards that turn like pages from side to side. The scrolling is the browser's own, so a swipe or a trackpad feels
 * right; each card only gets `--d`, how far it is from the middle, and the stylesheet turns it from that.
 */
export function Deck({ label, names, children }: { label: string; names: string[]; children: ReactNode[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const drag = useRef<{ x: number; left: number; moved: boolean; at: number } | null>(null);

  const cards = () => [...track.current!.children] as HTMLElement[];
  const middle = (card: HTMLElement) => card.offsetLeft + card.offsetWidth / 2 - track.current!.clientWidth / 2;

  const turn = useCallback(() => {
    const list = track.current;
    if (!list) return;
    const all = cards();
    const pitch = all.length > 1 ? all[1].offsetLeft - all[0].offsetLeft : list.clientWidth;
    let nearest = 0;
    let best = Infinity;
    all.forEach((card, i) => {
      const d = (middle(card) - list.scrollLeft) / pitch;
      card.style.setProperty('--d', Math.max(-1.6, Math.min(1.6, d)).toFixed(4));
      card.style.setProperty('--a', Math.min(1.6, Math.abs(d)).toFixed(4));
      if (Math.abs(d) < best) [best, nearest] = [Math.abs(d), i];
    });
    setActive(nearest);
  }, []);

  useEffect(() => {
    const list = track.current!;
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(turn);
    };
    turn();
    list.addEventListener('scroll', later, { passive: true });
    const observer = new ResizeObserver(later);
    observer.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener('scroll', later);
      observer.disconnect();
    };
  }, [turn]);

  const goTo = (i: number) => {
    const all = cards();
    track.current!.scrollTo({ left: middle(all[Math.max(0, Math.min(all.length - 1, i))]), behavior: calm() ? 'auto' : 'smooth' });
  };

  // Over the cards a mouse wheel turns them, one at a time. After the last one (or before the first) the page scrolls on.
  const wheel = useRef<(event: WheelEvent) => void>(undefined);
  const turned = useRef({ at: 0, to: 0, sum: 0 });
  useEffect(() => {
    wheel.current = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const box = track.current!.getBoundingClientRect();
      const by = Math.sign(event.deltaY);
      // Turn only when the middle of the card is around the middle of the screen, so that it can be seen turning.
      const centre = box.top + box.height / 2;
      if (centre < innerHeight * 0.2 || centre > innerHeight * 0.85) return;
      const last = turned.current;
      const moving = event.timeStamp - last.at < 650;
      const from = moving ? last.to : active;
      if (!moving && !names[from + by]) return void (last.sum = 0);
      event.preventDefault();
      if (moving) return;
      last.sum = Math.sign(last.sum) === by ? last.sum + event.deltaY : event.deltaY;
      if (Math.abs(last.sum) < 30) return;
      turned.current = { at: event.timeStamp, to: from + by, sum: 0 };
      goTo(from + by);
    };
  });
  useEffect(() => {
    const list = track.current!;
    const onWheel = (event: WheelEvent) => wheel.current!(event);
    list.addEventListener('wheel', onWheel, { passive: false });
    return () => list.removeEventListener('wheel', onWheel);
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    event.preventDefault();
    goTo(active + by);
  };

  // A mouse can drag the cards too. Touch already scrolls them.
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button === 0) drag.current = { x: event.clientX, left: track.current!.scrollLeft, moved: false, at: active };
  };
  const onMove = (event: PointerEvent) => {
    const now = drag.current;
    if (!now) return;
    const by = event.clientX - now.x;
    if (!now.moved && Math.abs(by) < 6) return;
    if (!now.moved) track.current!.setPointerCapture(event.pointerId);
    now.moved = true;
    track.current!.dataset.drag = 'true';
    track.current!.scrollLeft = now.left - by;
  };
  const onUp = (event: PointerEvent) => {
    const now = drag.current;
    if (!now?.moved) return void (drag.current = null);
    const by = event.clientX - now.x;
    goTo(Math.abs(by) > 60 ? now.at - Math.sign(by) * Math.max(1, Math.round(Math.abs(by) / track.current!.clientWidth)) : now.at);
    setTimeout(() => {
      drag.current = null;
      if (track.current) delete track.current.dataset.drag; // snapping comes back once the card has settled
    }, 450);
  };

  return (
    <div className="deck" role="group" aria-roledescription="carousel" aria-label={label} onKeyDown={onKeyDown}>
      <ul ref={track} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => drag.current?.moved && (event.preventDefault(), event.stopPropagation())}>
        {children.map((child, i) => (
          <li key={names[i]} data-active={i === active} onFocus={() => i !== active && !drag.current && goTo(i)}>{child}</li>
        ))}
      </ul>
      <div className="deck-nav">
        <button type="button" className="round" aria-label="Previous card" disabled={active === 0} onClick={() => goTo(active - 1)}><LeftIcon /></button>
        <div className="dots-nav">
          {names.map((name, i) => <button type="button" key={name} aria-label={`Card ${i + 1} of ${names.length}: ${name}`} aria-current={i === active} onClick={() => goTo(i)} />)}
        </div>
        <button type="button" className="round" aria-label="Next card" disabled={active === names.length - 1} onClick={() => goTo(active + 1)}><RightIcon /></button>
      </div>
    </div>
  );
}
