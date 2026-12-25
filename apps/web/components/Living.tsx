'use client';
import { certifications, education, headlineNumbers, heroMoments, person, type Moment } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const SHOW_MS = 5200;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Something he has done, in his place for a moment. */
function Shown({ what }: { what: NonNullable<Moment['show']> }) {
  if (what === 'badges') {
    return (
      <span className="shown">
        <span className="three">{certifications.map(({ id }) => <Image key={id} src={`/badges/${id}.webp`} alt="" width={120} height={120} />)}</span>
        <b>Certified on all three clouds</b>
      </span>
    );
  }
  if (what === 'cafe') {
    return (
      <span className="shown full">
        <video src="/projects/betwen-us.mp4" muted autoPlay playsInline />
        <b>A café site I built, being scrolled</b>
      </span>
    );
  }
  if (what === 'degrees') {
    return <span className="shown">{education.map(({ id, title, years }) => <span className="line" key={id}><i>{years}</i>{title}</span>)}<b>Chennai, then Connecticut</b></span>;
  }
  return <span className="shown"><span className="grid">{headlineNumbers.map(([value, label]) => <span key={label}><i>{value}</i>{label}</span>)}</span><b>What it added up to</b></span>;
}

/**
 * The big picture on the home page is alive, and never talks, because nobody could hear it. A quiet moment of him,
 * then something he has done, then another expression, and round again only after all of them.
 */
export function Living() {
  const frame = useRef<HTMLSpanElement>(null);
  const [show, setShow] = useState<Moment['show']>();
  useEffect(() => {
    if (calm()) return;
    const videos = [...frame.current!.querySelectorAll<HTMLVideoElement>(':scope>video')];
    let front = 0;
    let next = 0;
    let seen = false;
    let started = false;
    let timer: ReturnType<typeof setTimeout>;
    const advance = () => {
      const moment = heroMoments[next++ % heroMoments.length];
      if (!moment.film) {
        setShow(moment.show);
        timer = setTimeout(function over() {
          if (seen) advance();
          else timer = setTimeout(over, 1000);
        }, SHOW_MS);
        return;
      }
      const { film, from = 0, to = Infinity, rate = 1 } = moment;
      const video = videos[1 - front];
      video.src = `/films/${film}`;
      video.currentTime = from;
      video.ontimeupdate = () => {
        if (video.currentTime < to) return;
        video.ontimeupdate = null;
        advance();
      };
      video.play().then(() => {
        if (video.currentTime < from - 0.2) video.currentTime = from;
        video.playbackRate = rate;
        setShow(undefined);
        delete videos[front].dataset.on;
        videos[front].ontimeupdate = null;
        front = 1 - front;
        video.dataset.on = 'true';
      }).catch(() => undefined); // the photo stays
    };
    videos.forEach((video) => (video.onended = () => {
      if (video.ontimeupdate) advance();
    }));
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (!seen) videos.forEach((video) => video.pause());
      else if (!started) {
        started = true;
        advance();
      } else if (videos[front].dataset.on && !videos[front].ended && videos[front].ontimeupdate) void videos[front].play().catch(() => undefined);
    });
    observer.observe(frame.current!);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      videos.forEach((video) => {
        video.onended = video.ontimeupdate = null;
        video.pause();
        video.removeAttribute('src');
      });
    };
  }, []);
  return (
    <span className="living" ref={frame}>
      <Image src="/still.jpg" alt={`${person.name} on a white sofa`} fill priority sizes="(max-width: 860px) 170vw, 900px" />
      <video muted playsInline preload="none" aria-hidden="true" />
      <video muted playsInline preload="none" aria-hidden="true" />
      {show && <span key={show} aria-hidden="true"><Shown what={show} /></span>}
    </span>
  );
}
