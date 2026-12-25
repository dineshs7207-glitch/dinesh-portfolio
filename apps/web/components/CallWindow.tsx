'use client';
import { person } from '@portfolio/profile';
import Image from 'next/image';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Avatar } from './Avatar';
import { CallButtons, CallCaption, callMode, CallState } from './CallControls';
import { CloseIcon, ResizeIcon } from './icons';
import { useStage } from './Stage';

interface Box { left: number; top: number; width: number; height: number }

const GAP = 12;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

const smallest = () => (innerWidth <= 860 ? { width: 150, height: 200 } : { width: 210, height: 250 });

/** Keeps the window on the screen, whatever was dragged or however the browser was resized. */
function fit({ left, top, width, height }: Box): Box {
  const min = smallest();
  const w = clamp(width, min.width, innerWidth - GAP * 2);
  const h = clamp(height, min.height, innerHeight - GAP * 2);
  return { width: w, height: h, left: clamp(left, GAP, innerWidth - w - GAP), top: clamp(top, GAP, innerHeight - h - GAP) };
}

const EDGES = { n: 'top', s: 'bottom', w: 'left', e: 'right', nw: 'top left', ne: 'top right', sw: 'bottom left', se: 'bottom right' } as const;
type Edge = keyof typeof EDGES;

/** Pulls one side or corner; the opposite one stays where it is. */
function pull(from: Box, edge: Edge, x: number, y: number): Box {
  const min = smallest();
  let { left, top, width, height } = from;
  if (edge.includes('e')) width = clamp(width + x, min.width, innerWidth - left - GAP);
  if (edge.includes('s')) height = clamp(height + y, min.height, innerHeight - top - GAP);
  if (edge.includes('w')) [left, width] = [left + width - clamp(width - x, min.width, left + width - GAP), clamp(width - x, min.width, left + width - GAP)];
  if (edge.includes('n')) [top, height] = [top + height - clamp(height - y, min.height, top + height - GAP), clamp(height - y, min.height, top + height - GAP)];
  return { left, top, width, height };
}

function firstBox(): Box {
  const small = innerWidth <= 860;
  const width = small ? 150 : 320;
  const height = small ? 250 : 420;
  return fit({ width, height, left: innerWidth, top: innerHeight });
}

const STEP: Record<string, [number, number]> = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };

const EASE = 'cubic-bezier(.6,0,.15,1)';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const OVER_MS = 12_000;

/**
 * The call while the visitor looks around: drag it anywhere, and pull any side or corner to resize it.
 * A new call opens out of the button that was pressed, like an eye. A call from the big screen shrinks into its corner.
 */
export function CallWindow() {
  const { call } = useStage();
  const { status, lasted, dismiss } = call;
  const ended = status === 'ended';
  const [box, setBox] = useState(firstBox);
  const element = useRef<HTMLElement>(null);
  const picture = useRef<HTMLDivElement>(null);

  const calling = status === 'calling';
  useLayoutEffect(() => {
    if (calm() || ended) return;
    const { left, top, width, height } = element.current!.getBoundingClientRect();
    if (calling) {
      const pressed = document.activeElement?.closest('button')?.getBoundingClientRect() ?? new DOMRect(innerWidth / 2, innerHeight / 2);
      const x = pressed.x + pressed.width / 2 - (left + width / 2);
      const y = pressed.y + pressed.height / 2 - (top + height / 2);
      element.current!.animate([
        { transform: `translate(${x}px,${y}px) scale(.12)`, borderRadius: '50%', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: 'translateY(-10px) scale(1.03)', borderRadius: '34px', offset: 0.8 },
        { transform: 'none' },
      ], { duration: 820, easing: 'cubic-bezier(.3,.1,.2,1)' });
      return;
    }
    const scale = Math.max(innerWidth / width, innerHeight / height);
    const x = innerWidth / 2 - (left + width / 2);
    const y = innerHeight / 2 - (top + height / 2);
    element.current!.animate([{ transform: `translate(${x}px,${y}px) scale(${scale})` }, { transform: 'none' }], { duration: 750, easing: EASE });
  }, []);

  // He answers: the picture opens from the ring. He hangs up: it closes into it.
  const before = useRef(status);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = status;
    if (calm() || from === status) return;
    const [open, ring] = ['circle(75% at 50% 42%)', 'circle(44px at 50% 42%)'];
    if (from === 'calling' && !ended) picture.current!.animate([{ clipPath: ring }, { clipPath: open }], { duration: 700, easing: EASE });
    if (ended) picture.current!.animate([{ clipPath: open }, { clipPath: ring }], { duration: 600, easing: EASE });
  }, [status, ended]);

  const leave = useCallback(async () => {
    if (!calm()) await element.current?.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(24px) scale(.6)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => undefined);
    dismiss();
  }, [dismiss]);
  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(() => element.current && !element.current.matches(':hover,:focus-within') && void leave(), OVER_MS);
    return () => clearTimeout(timer);
  }, [ended, leave]);

  /** "Make it bigger." */
  useEffect(() => {
    const onSize = ({ detail }: Event & { detail?: number }) => setBox(({ left, top, width, height }) => {
      const by = detail ?? 1;
      return fit({ width: width * by, height: height * by, left: left + width * (1 - by) / 2, top: top + height * (1 - by) / 2 });
    });
    window.addEventListener('call-size', onSize);
    return () => window.removeEventListener('call-size', onSize);
  }, []);

  useEffect(() => {
    const onResize = () => setBox(fit);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const change = (edge: Edge | 'move', from: Box, x: number, y: number) =>
    setBox(edge === 'move' ? fit({ ...from, left: from.left + x, top: from.top + y }) : pull(from, edge, x, y));

  const drag = (edge: Edge | 'move') => (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const handle = event.currentTarget;
    const from = box;
    const { clientX, clientY, pointerId } = event;
    handle.setPointerCapture(pointerId);
    const onMove = (e: globalThis.PointerEvent) => e.pointerId === pointerId && change(edge, from, e.clientX - clientX, e.clientY - clientY);
    const onUp = () => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  };

  const keys = (edge: Edge | 'move') => (event: KeyboardEvent) => {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    change(edge, box, ...step);
  };

  const mode = callMode(status);
  const time = `${Math.floor(lasted / 60)}:${String(lasted % 60).padStart(2, '0')}`;
  return (
    <aside id="call" ref={element} aria-label={`Call with ${person.name}`} data-mode={mode} data-status={status} style={box}>
      <div className="view" ref={picture}><Avatar sizes="700px" /></div>
      <button type="button" className="grab" aria-label="Move the call window. Use the arrow keys." onPointerDown={drag('move')} onKeyDown={keys('move')} />
      {(calling || ended) && (
        <div className="ring" data-ended={ended}>
          <span><Image src="/face.jpg" alt="" width={88} height={88} /></span>
          <b>{person.name}</b>
          {ended && <small role="status">{lasted ? `Call ended, ${time}` : 'Call ended'}</small>}
        </div>
      )}
      {!ended && <CallState />}
      {ended && <button type="button" className="round" aria-label="Close call window" onClick={() => void leave()}><CloseIcon /></button>}
      <div className="foot">
        <CallCaption />
        <div className="discs"><CallButtons /></div>
      </div>
      {(Object.keys(EDGES) as Edge[]).map((edge) => (
        <button key={edge} type="button" className={`edge ${edge}`} tabIndex={edge === 'se' ? 0 : -1} aria-hidden={edge !== 'se' || undefined}
          aria-label={edge === 'se' ? 'Resize the call window. Use the arrow keys.' : undefined} title={`Pull the ${EDGES[edge]}`} onPointerDown={drag(edge)} onKeyDown={keys(edge)}>
          {edge === 'se' && <ResizeIcon />}
        </button>
      ))}
    </aside>
  );
}
