'use client';
import { person, tours, type Step } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { StopIcon } from './icons';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Long enough to read the line at an easy pace. */
const reading = (text: string) => 1500 + text.length * 48;

/** React only notices a slider that was moved through the browser's own setter. */
function setSlider(input: HTMLInputElement, value: number) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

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

    const find = async (name: string) => {
      for (let tries = 0; live && tries < 160; tries++) {
        const element = box.querySelector<HTMLElement>(`[data-tour="${name}"]`);
        if (element && !(element as HTMLButtonElement).disabled) return element;
        await pause(100);
      }
      return null;
    };
    const point = (element: HTMLElement, act: Step['act']) => {
      if (spot) delete spot.dataset.spot;
      spot = element;
      element.dataset.spot = act;
      element.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    const follow = () => {
      if (!spot || !pointer.current) return;
      const a = spot.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      pointer.current.style.transform = `translate(${a.left - b.left + box.scrollLeft + Math.min(a.width * 0.6, a.width - 18)}px, ${a.top - b.top + box.scrollTop + Math.min(a.height * 0.6, 60)}px)`;
    };
    const timer = setInterval(follow, 60);

    const run = async () => {
      await pause(900); // the sheet is still sliding up
      for (let i = 0; live && i < steps.length; i++) {
        const step = steps[i];
        const element = await find(step.target);
        if (!live || !element) break;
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
    void (film ? watch() : run());

    // The visitor taking over ends it. What he presses himself is not a real tap.
    const takeOver = (event: Event) => event.isTrusted && !(event.target as HTMLElement).closest('.telling') && end.current();
    box.addEventListener('click', takeOver);
    return () => {
      live = false;
      clearInterval(timer);
      box.removeEventListener('click', takeOver);
      if (spot) delete spot.dataset.spot;
    };
  }, [stage, steps]);

  return (
    <>
      <div className="telling" role="status">
        <Image src="/face.jpg" alt="" width={44} height={44} />
        <p><b>{person.name}, step {at + 1} of {steps.length}</b><span key={at}>{steps[at].say}</span></p>
        <button type="button" className="round" aria-label="Stop showing me" onClick={onEnd}><StopIcon /></button>
      </div>
      {steps[0].at === undefined && <span className="pointer" ref={pointer} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8.500-6.200 1.500L9.500 19z" /></svg></span>}
    </>
  );
}
