'use client';
import { diceFrom, mixed, projects, websites, type Project } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const EACH = 3; // on show together
const MOST = 4; // groups in one turn of the banner; the next turn goes on from there
export const GROUP_MS = 3400;
const AD_FROM = 14; // seconds: an advert opens with words, and shows the thing itself later

/** Something to show of a project: one of its screenshots, and the film of it when it has one that is not too heavy. */
interface Piece { id: string; src: string; phone?: boolean; film?: string }
function pieceOf(project: Project, chance: number): Piece | undefined {
  const { id, shots, ad, try: it } = project;
  const film = ('film' in it && it.film) || (ad && !ad.phone ? `${ad.film}#t=${AD_FROM}` : undefined);
  const shot = shots[Math.floor(chance * shots.length)];
  if (shot) return { id, src: shot.src, phone: shot.phone, film: shot.phone ? undefined : film };
  return 'image' in it ? { id, src: it.image, film } : undefined;
}
const everything = () => [...projects, ...websites];
/** How long the banner needs to show them all. */
export const showcaseMs = () => Math.max(2, Math.min(MOST, Math.ceil(everything().length / EACH))) * GROUP_MS;

/** Plays while it is in view, over the picture. */
function Film({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => void video.current!.play().catch(() => undefined), []);
  return <video ref={video} src={src} muted loop playsInline preload="none" tabIndex={-1} />;
}

/** Every project and every sample website, three at a time and in another order on each visit. */
export function Showcase({ seed, running }: { seed: number; running: boolean }) {
  const pieces = useMemo(() => {
    const dice = diceFrom(seed);
    return mixed(everything(), seed).flatMap((project) => pieceOf(project, seed ? dice() : 0) ?? []);
  }, [seed]);
  const [group, setGroup] = useState(0);
  useEffect(() => {
    if (!running || pieces.length <= EACH) return;
    const timer = setInterval(() => setGroup((now) => now + 1), GROUP_MS);
    return () => clearInterval(timer);
  }, [running, pieces.length]);

  // The last group leaves while this one arrives, and the next one is already loading.
  return [group - 1, group, group + 1].filter((n) => n >= 0 && (n === group || pieces.length > EACH)).flatMap((n) => {
    const three = Array.from({ length: Math.min(EACH, pieces.length) }, (_, i) => pieces[(n * EACH + i) % pieces.length]);
    const filmed = three.findIndex(({ film }) => film); // one at a time
    return three.map(({ id, src, phone, film }, i) => (
      <span key={`${n}-${i}`} className="screen" data-id={id} data-slot={i} data-phone={!!phone} data-turn={n < group ? 'past' : n > group ? 'next' : 'now'} style={{ '--i': i } as CSSProperties}>
        <Image src={src} alt="" fill sizes="340px" />
        {film && i === filmed && n === group && running && <Film src={film} />}
      </span>
    ));
  });
}
