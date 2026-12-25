'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** One row that drifts past by itself. It waits under the mouse, a finger or the keyboard, and can be pushed along. */
export function Strip({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = row.current!;
    box.dataset.moving = 'true'; // shows the second copy, which makes it endless
    let held = false;
    let resumeAt = 0;
    let at = box.scrollLeft;
    let before = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      frame = requestAnimationFrame(step);
      const dt = Math.min(50, now - before);
      before = now;
      const half = (box.children[1] as HTMLElement).offsetLeft - (box.children[0] as HTMLElement).offsetLeft;
      if (Math.abs(box.scrollLeft - at) > 2) [at, resumeAt] = [box.scrollLeft, now + 1500]; // pushed by hand
      if (at >= half) box.scrollLeft = at -= half;
      if (held || now < resumeAt || document.getElementById('page')!.inert) return;
      box.scrollLeft = at += dt * 0.032;
    });
    const hold = () => void (held = true);
    const release = () => void (held = false);
    const hovering = matchMedia('(hover: hover)').matches;
    if (hovering) box.addEventListener('pointerenter', hold);
    if (hovering) box.addEventListener('pointerleave', release);
    box.addEventListener('focusin', hold);
    box.addEventListener('focusout', release);
    const touched = () => void (resumeAt = performance.now() + 3000);
    box.addEventListener('touchstart', touched, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener('pointerenter', hold);
      box.removeEventListener('pointerleave', release);
      box.removeEventListener('focusin', hold);
      box.removeEventListener('focusout', release);
      box.removeEventListener('touchstart', touched);
    };
  }, []);
  return (
    <div className="strip" ref={row} role="group" aria-label={label}>
      <div>{children}</div>
      <div aria-hidden="true" inert>{children}</div>
    </div>
  );
}
