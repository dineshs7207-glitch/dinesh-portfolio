'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { ziva } from '@/lib/ziva';
import { Holo } from './Holo';
import { tapName, useZiva } from './ZivaCorner';

const STATUS = { asleep: 'Asleep. Tap her to wake her up.', quiet: 'Awake. Tap her to talk.', listening: 'Listening. Just talk.', thinking: 'Thinking.', talking: '' };

/** The big Ziva. She is the same one as in the corner: tap her, and she wakes up, listens and answers. */
export function ZivaStage({ children }: { children?: ReactNode }) {
  const { doing, mood, shape, beat, saying, hearing, problem, link } = useZiva();
  const orb = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => ziva.onStage(entry.intersectionRatio > 0.3), { threshold: [0, 0.3, 0.6] });
    watch.observe(orb.current!);
    return () => {
      watch.disconnect();
      ziva.onStage(undefined);
    };
  }, []);
  return (
    <section className="stage" data-doing={doing} aria-label="Ziva">
      {children}
      <button ref={orb} type="button" className="orb" aria-label={tapName(doing)} onClick={() => ziva.tap()}>
        <Holo mood={mood} shape={shape} beat={beat} doing={doing === 'listening' || doing === 'talking' ? doing : undefined} level={ziva.level} />
      </button>
      <p className="said" data-wrong={!!problem} role="status">{problem || saying || hearing || STATUS[doing]}</p>
      {link && <a className="btn" href={link} target="_blank" rel="noreferrer">Open my site</a>}
    </section>
  );
}
