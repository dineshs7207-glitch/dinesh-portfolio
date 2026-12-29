'use client';
import type { Project } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CloseIcon, LeftIcon, PlayIcon, RightIcon } from './icons';
import { Layer } from './Layer';
import type { Point } from './Stage';
import { centre, useStage } from './Stage';

type Shot = Project['shots'][number];
type Ad = NonNullable<Project['ad']>;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The advert in the row plays without sound while it is in view, like an app preview. */
function Preview({ ad }: { ad: Ad }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const film = video.current!;
    if (calm()) return;
    const watch = new IntersectionObserver(([{ isIntersecting }]) => (isIntersecting ? void film.play().catch(() => undefined) : film.pause()), { threshold: 0.5 });
    watch.observe(film);
    return () => watch.disconnect();
  }, []);
  return (
    <>
      <video ref={video} src={ad.film} poster={ad.src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" />
      <span className="play"><PlayIcon /> Watch the ad</span>
    </>
  );
}

/** The advert, large, with its controls. On a call it starts without sound, so that it doesn't talk into the microphone. */
function Film({ ad, on, quiet }: { ad: Ad; on: boolean; quiet: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const muted = useRef(quiet);
  useEffect(() => {
    const film = video.current!;
    if (!on) return film.pause();
    film.muted = muted.current;
    film.play().catch(() => undefined); // it has a play button too
  }, [on]);
  return <video ref={video} src={ad.film} poster={ad.src} controls playsInline preload="metadata" aria-label={`${ad.title}. ${ad.text}`} />;
}

function Card({ shot, sizes }: { shot: Shot; sizes: string }) {
  return (
    <>
      <span className="say"><b>{shot.title}</b>{shot.text}</span>
      <span className="device"><Image src={shot.src} alt="" width={shot.phone ? 780 : 1280} height={shot.phone ? 1560 : 800} sizes={sizes} draggable={false} /></span>
    </>
  );
}

/** Screenshots the way an app store shows them: a row to swipe through, and each one large when it is pressed. */
export function Shots({ project, active }: { project: Project; active: boolean }) {
  const { shots, ad, id } = project;
  const { call } = useStage();
  /** The advert comes first, then the screenshots. */
  const skip = ad ? 1 : 0;
  const count = shots.length + skip;
  const [open, setOpen] = useState<number | null>(null);
  const [from, setFrom] = useState<Point>();
  const row = useRef<HTMLUListElement>(null);
  const large = useRef<HTMLUListElement>(null);
  const at = open ?? 0;

  // "Show me the screenshots", "play the ad", said or typed.
  useEffect(() => {
    if (!active) return;
    const show = ({ type }: Event) => setOpen(type === 'shots' ? skip : 0);
    window.addEventListener('shots', show);
    window.addEventListener('ad', show);
    return () => (window.removeEventListener('shots', show), window.removeEventListener('ad', show));
  }, [active, skip]);

  useEffect(() => {
    if (open === null) return;
    const turn = ({ key, target }: KeyboardEvent) => {
      if (target instanceof HTMLVideoElement) return; // the arrows wind the film
      const step = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
      if (step) go(Math.min(count - 1, Math.max(0, open + step)));
    };
    window.addEventListener('keydown', turn);
    return () => window.removeEventListener('keydown', turn);
  }, [open, count]);

  const slideTo = (list: HTMLUListElement | null, i: number, smooth = true) => {
    const card = list?.children[i] as HTMLElement | undefined;
    if (card) list!.scrollTo({ left: card.offsetLeft - (list!.clientWidth - card.offsetWidth) / 2, behavior: smooth && !calm() ? 'smooth' : 'instant' });
  };
  // A swipe in the large view moves the count along with it.
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const swiping = useRef(false);
  const swipes = () => void (swiping.current = true);
  /** The buttons and arrow keys. A slide that stutters on the way there is no swipe back. */
  const go = (to: number) => {
    swiping.current = false;
    clearTimeout(settle.current);
    setOpen(to);
  };
  const onScroll = () => {
    clearTimeout(settle.current);
    if (!swiping.current) return;
    settle.current = setTimeout(() => {
      const list = large.current;
      if (!list) return;
      const middle = list.scrollLeft + list.clientWidth / 2;
      const near = [...list.children].map((card) => Math.abs((card as HTMLElement).offsetLeft + (card as HTMLElement).offsetWidth / 2 - middle));
      setOpen((now) => (now === null ? null : near.indexOf(Math.min(...near))));
    }, 140);
  };
  const first = useRef(true);
  useEffect(() => {
    if (open === null) return void (first.current = true);
    slideTo(large.current, open, !first.current);
    first.current = false;
  }, [open]);

  const by = (step: number) => row.current?.scrollBy({ left: step * row.current.clientWidth * 0.8, behavior: calm() ? 'auto' : 'smooth' });
  return (
    <section className="shots" aria-label="Screenshots" data-look={id}>
      <div className="shots-head">
        <h3>{ad ? 'Ad and screenshots' : 'Screenshots'}</h3>
        <button type="button" className="round" aria-label="Scroll the screenshots back" onClick={() => by(-1)}><LeftIcon /></button>
        <button type="button" className="round" aria-label="Scroll the screenshots on" onClick={() => by(1)}><RightIcon /></button>
      </div>
      <ul ref={row}>
        {ad && (
          <li className="ad-film" data-wide={ad.width > ad.height} data-phone={!!ad.phone}>
            <button type="button" className="shot-card" aria-label={`Watch the ad: ${ad.title}`} onClick={(event) => { setFrom(centre(event)); setOpen(0); }}><Preview ad={ad} /></button>
          </li>
        )}
        {shots.map((shot, i) => (
          <li key={shot.src} data-phone={!!shot.phone}>
            <button type="button" className="shot-card" aria-label={`Enlarge: ${shot.title}`} onClick={(event) => { setFrom(centre(event)); setOpen(i + skip); }}>
              <Card shot={shot} sizes={shot.phone ? '200px' : '460px'} />
            </button>
          </li>
        ))}
      </ul>
      <Layer open={active && open !== null} onClose={() => setOpen(null)} from={from} label={`Screenshots of ${project.company}`} className="gallery">
        <header>
          <span>{at + 1} of {count}</span>
          <button type="button" className="round" aria-label="Previous screenshot" disabled={at === 0} onClick={() => go(at - 1)}><LeftIcon /></button>
          <button type="button" className="round" aria-label="Next screenshot" disabled={at === count - 1} onClick={() => go(at + 1)}><RightIcon /></button>
          <button type="button" className="round" aria-label="Close screenshots" onClick={() => setOpen(null)}><CloseIcon /></button>
        </header>
        <ul ref={large} data-look={id} onScroll={onScroll} onPointerDown={swipes} onWheel={swipes}>
          {ad && <li className="ad-film" style={{ '--ratio': ad.width / ad.height } as CSSProperties}><Film ad={ad} on={at === 0 && open !== null} quiet={call.live} /></li>}
          {shots.map((shot) => <li key={shot.src} data-phone={!!shot.phone}><div className="shot-card"><Card shot={shot} sizes="(max-width: 860px) 92vw, 1000px" /></div></li>)}
        </ul>
      </Layer>
    </section>
  );
}
