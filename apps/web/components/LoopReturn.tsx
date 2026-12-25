'use client';
import { useEffect, useRef } from 'react';

const KEYS = new Set(['Tab', 'Home', 'End', 'PageDown', 'PageUp', ' ', 'ArrowDown', 'ArrowUp']);
const TOP = ['.hero', '.nums', '#work']; // enough to fill any screen

/**
 * Past the end the page begins again. After the footer comes a picture of the top of the page, copied from what is
 * there. When it has reached the place the real top would have, the page jumps there, which nobody can see.
 * Off for reduced motion, and for good once a visitor scrolls with the keyboard, so that End means the end.
 */
export function LoopReturn() {
  const box = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = box.current!;
    const holder = slot.current!;
    const main = document.querySelector('main')!;
    let copied = false;
    wrap.hidden = false;

    const copy = () => {
      copied = true;
      const real = TOP.map((name) => main.querySelector<HTMLElement>(name)!);
      const copies = real.map((element) => element.cloneNode(true) as HTMLElement);
      holder.replaceChildren(...copies);
      real.forEach((element, i) => {
        // Films stay behind as the picture they were showing.
        const films = [...element.querySelectorAll('video')];
        copies[i].querySelectorAll('video').forEach((video, n) => {
          const film = films[n];
          if (film.dataset.on && film.videoWidth) {
            const still = document.createElement('canvas');
            still.width = film.videoWidth;
            still.height = film.videoHeight;
            still.getContext('2d')!.drawImage(film, 0, 0);
            video.replaceWith(still);
          } else video.remove();
        });
        const deck = element.querySelector('.deck>ul');
        if (deck) copies[i].querySelector('.deck>ul')!.scrollLeft = deck.scrollLeft;
      });
      holder.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    };

    const onScroll = () => {
      const { top } = holder.getBoundingClientRect();
      if (top > innerHeight * 1.5) return void (copied = false);
      if (!copied) copy();
      const target = main.getBoundingClientRect().top + scrollY; // where the real top sits
      if (top > target) return;
      scrollTo({ top: Math.max(0, target - top), behavior: 'instant' });
    };
    const off = () => {
      wrap.hidden = true; // at once, before the key scrolls
      window.removeEventListener('scroll', onScroll);
    };
    const onKey = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest?.('input,textarea,[role=dialog]');
      if (KEYS.has(event.key) && !typing) off();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey, true);
      holder.replaceChildren();
    };
  }, []);

  return (
    <div className="again" ref={box} hidden inert aria-hidden="true">
      <p>Keep scrolling, it starts again</p>
      <div ref={slot} />
    </div>
  );
}
