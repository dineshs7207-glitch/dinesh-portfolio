'use client';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Point } from './Stage';

const LEAVE_MS = 380;
const stack: HTMLElement[] = [];

/** Only the top layer can be used. A call window is outside all of them, so it always can. */
function sync() {
  document.getElementById('page')!.inert = stack.length > 0;
  stack.forEach((layer, i) => (layer.inert = i < stack.length - 1));
  const bar = window.innerWidth - document.documentElement.clientWidth;
  if (stack.length && !document.body.style.overflow) {
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${bar}px`;
  } else if (!stack.length) {
    document.body.style.overflow = document.body.style.paddingRight = '';
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
  label: string;
  className: string;
  /** Where the visitor tapped. The panel grows out of that point. */
  from?: Point;
  children: ReactNode;
}

/** A panel over the page. Escape and a tap outside close it, and focus goes back to where it was. */
export function Layer({ open, onClose, label, className, from, children }: Props) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  // A shared link opens it at once, but the server has no page to put it on.
  const browser = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setMounted(false), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !from || !panel.current) return;
    const { offsetLeft, offsetTop } = panel.current;
    panel.current.style.transformOrigin = `${from.x - offsetLeft}px ${from.y - offsetTop}px`;
  }, [open, from, browser]);

  useEffect(() => {
    if (!open || !layer.current) return;
    const element = layer.current;
    const before = document.activeElement as HTMLElement | null;
    stack.push(element);
    sync();
    panel.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && stack.at(-1) === element && close.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(element), 1);
      sync();
      before?.focus({ preventScroll: true });
    };
  }, [open, browser]);

  if (!mounted || !browser) return null;
  return createPortal(
    <div ref={layer} className={`layer ${className}`} data-open={open} style={{ '--leave': `${LEAVE_MS}ms` } as CSSProperties}>
      <div className="scrim" onClick={onClose} />
      <div ref={panel} className="panel" role="dialog" aria-label={label} tabIndex={-1}>{children}</div>
    </div>,
    document.body,
  );
}
