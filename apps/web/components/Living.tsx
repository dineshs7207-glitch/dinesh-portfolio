'use client';
import { heroFilms, person } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef } from 'react';

/** The big picture on the home page is alive: real films of him, one fading into the next while it is on screen. */
export function Living() {
  const frame = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const videos = [...frame.current!.querySelectorAll('video')];
    let front = 0;
    let next = 0;
    let seen = false;
    const advance = () => {
      const video = videos[1 - front];
      video.src = `/films/${heroFilms[next++ % heroFilms.length]}`;
      video.play().then(() => {
        delete videos[front].dataset.on;
        front = 1 - front;
        video.dataset.on = 'true';
      }).catch(() => undefined); // the photo stays
    };
    videos.forEach((video) => (video.onended = advance));
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (!seen) videos.forEach((video) => video.pause());
      else if (!next) advance();
      else void videos[front].play().catch(() => undefined);
    });
    observer.observe(frame.current!);
    return () => {
      observer.disconnect();
      videos.forEach((video) => {
        video.onended = null;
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
    </span>
  );
}
