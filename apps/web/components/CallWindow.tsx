'use client';
import { person } from '@portfolio/profile';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Avatar } from './Avatar';
import { CallButtons, CallCaption, callMode, CallState } from './CallControls';
import { CloseIcon, ResizeIcon } from './icons';
import { useStage } from './Stage';

interface Box { left: number; top: number; width: number; height: number }

const GAP = 12;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, Math.max(min, max)));

/** Keeps the window on the screen, whatever was dragged or however the browser was resized. */
function fit({ left, top, width, height }: Box): Box {
  const w = clamp(width, 150, innerWidth - GAP * 2);
  const h = clamp(height, 200, innerHeight - GAP * 2);
  return { width: w, height: h, left: clamp(left, GAP, innerWidth - w - GAP), top: clamp(top, GAP, innerHeight - h - GAP) };
}

function firstBox(): Box {
  const small = innerWidth <= 860;
  const width = small ? 150 : 320;
  const height = small ? 205 : 400;
  return fit({ width, height, left: innerWidth, top: innerHeight });
}

const STEP: Record<string, [number, number]> = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] };

/** The call while the visitor looks around: drag it anywhere, and pull the corner to resize it. */
export function CallWindow() {
  const { call } = useStage();
  const [box, setBox] = useState(firstBox);
  const element = useRef<HTMLElement>(null);

  // Shrinks from the full screen into its corner.
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { left, top, width, height } = element.current!.getBoundingClientRect();
    const scale = Math.max(innerWidth / width, innerHeight / height);
    const x = innerWidth / 2 - (left + width / 2);
    const y = innerHeight / 2 - (top + height / 2);
    element.current!.animate([{ transform: `translate(${x}px,${y}px) scale(${scale})` }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.6,0,.15,1)' });
  }, []);

  useEffect(() => {
    const onResize = () => setBox(fit);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const change = (kind: 'move' | 'size', from: Box, x: number, y: number) =>
    setBox(kind === 'move'
      ? fit({ ...from, left: from.left + x, top: from.top + y })
      : fit({ ...from, width: Math.min(from.width + x, innerWidth - from.left - GAP), height: Math.min(from.height + y, innerHeight - from.top - GAP) }));

  const drag = (kind: 'move' | 'size') => (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const handle = event.currentTarget;
    const from = box;
    const { clientX, clientY, pointerId } = event;
    handle.setPointerCapture(pointerId);
    const onMove = (e: globalThis.PointerEvent) => e.pointerId === pointerId && change(kind, from, e.clientX - clientX, e.clientY - clientY);
    const onUp = () => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onUp);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  };

  const keys = (kind: 'move' | 'size') => (event: KeyboardEvent) => {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    change(kind, box, ...step);
  };

  const mode = callMode(call.status);
  return (
    <aside id="call" ref={element} aria-label={`Call with ${person.name}`} data-mode={mode} data-ended={call.status === 'ended'} style={box}>
      <Avatar mode={mode} sizes="700px" />
      <button type="button" className="grab" aria-label="Move the call window. Use the arrow keys." onPointerDown={drag('move')} onKeyDown={keys('move')} />
      <CallState />
      {call.status === 'ended' && <button type="button" className="round" aria-label="Close call window" onClick={call.dismiss}><CloseIcon /></button>}
      <div className="foot">
        <CallCaption />
        <div className="discs"><CallButtons /></div>
      </div>
      <button type="button" className="resize" aria-label="Resize the call window. Use the arrow keys." onPointerDown={drag('size')} onKeyDown={keys('size')}><ResizeIcon /></button>
    </aside>
  );
}
