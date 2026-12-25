'use client';
import { tours, type Step } from '@portfolio/profile';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { appIn, boxOf, findInApp } from '@/lib/app';
import { setSlider } from '@/lib/press';
import { Telling } from './Telling';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Long enough to read the line at an easy pace. */
const reading = (text: string) => 1500 + text.length * 48;

/** He uses the working model himself, with a pointer the visitor can follow, and explains each step as it happens. */
export function Tour({ projectId, stage, onEnd }: { projectId: string; stage: RefObject<HTMLElement | null>; onEnd: () => void }) {
  const steps = tours[projectId];
  const [at, setAt] = useState(0);
  const pointer = useRef<HTMLSpanElement>(null);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });

  useEffect(() => {
    const box = stage.current!;
    let live = true;
    let spot: HTMLElement | null = null;
    const film = steps[0].at !== undefined;

    const find = async (name: string, most = 160) => {
      for (let tries = 0; live && tries < most; tries++) {
        const element = box.querySelector<HTMLElement>(`[data-tour="${name}"]`) ?? findInApp(name, box);
        if (element && !(element as HTMLButtonElement).disabled) return element;
        await pause(100);
      }
      return null;
    };
    const point = (element: HTMLElement, act: Step['act']) => {
      if (spot) delete spot.dataset.spot;
      spot = element;
      element.dataset.spot = act;
      element.scrollIntoView({ block: element.ownerDocument === document ? 'center' : 'nearest', behavior: 'smooth' });
    };
    const follow = () => {
      if (!spot || !pointer.current) return;
      const a = boxOf(spot);
      const b = box.getBoundingClientRect();
      pointer.current.style.transform = `translate(${a.left - b.left + box.scrollLeft + Math.min(a.width * 0.6, a.width - 18)}px, ${a.top - b.top + box.scrollTop + Math.min(a.height * 0.6, 60)}px)`;
    };
    const timer = setInterval(follow, 60);

    const run = async () => {
      await pause(900); // the sheet is still sliding up
      for (let i = 0; live && i < steps.length; i++) {
        const step = steps[i];
        const element = await find(step.target, step.optional ? 12 : undefined);
        if (!live) return;
        if (!element && step.optional) continue;
        if (!element) break;
        appIn(box)?.addEventListener('pointerdown', takeOver, { once: true });
        setAt(i);
        point(element, step.act);
        await pause(1300);
        if (!live) return;
        if (step.act === 'press') {
          pointer.current?.animate([{ scale: 1 }, { scale: 0.7 }, { scale: 1 }], 260);
          element.click();
        }
        if (step.act === 'set') setSlider(element as HTMLInputElement, step.value!);
        await pause(Math.max(1200, reading(step.say) - 1300));
      }
      if (live) end.current();
    };

    /** A recorded walk through a website keeps its own time. */
    const watch = async () => {
      const video = (await find('film')) as HTMLVideoElement | null;
      if (!live || !video) return;
      video.ontimeupdate = () => setAt(Math.max(0, steps.findLastIndex((step) => video.currentTime >= step.at!)));
      video.onended = video.onerror = () => live && end.current();
      video.currentTime = 0;
      await video.play().catch(() => live && end.current());
    };
    // The visitor taking over ends it. What he presses himself is not a real tap.
    const takeOver = (event: Event) => event.isTrusted && !(event.target as HTMLElement).closest?.('.telling') && end.current();
    box.addEventListener('click', takeOver);
    void (film ? watch() : run());
    return () => {
      live = false;
      clearInterval(timer);
      box.removeEventListener('click', takeOver);
      if (spot) delete spot.dataset.spot;
    };
  }, [stage, steps]);

  return (
    <>
      <Telling text={steps[at].say} at={at + 1} of={steps.length} onEnd={onEnd} />
      {steps[0].at === undefined && <span className="pointer" ref={pointer} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8.500-6.200 1.500L9.500 19z" /></svg></span>}
    </>
  );
}
