'use client';
import { player } from '@/lib/player';
import { person } from '@portfolio/profile';
import Image from 'next/image';
import { Comic } from './Comic';
import { useStage } from './Stage';
import { useEffect, useRef, useSyncExternalStore } from 'react';

export type Mode = 'ready' | 'listening' | 'thinking' | 'speaking';

/** Dinesh on the sofa: the photo, with his films playing over it. */
export function Avatar({ sizes = '(max-width: 860px) 400vw, 100vw' }: { sizes?: string }) {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => player.mount(slot.current!), []);
  return (
    <div className="photo" ref={slot}>
      <Image src="/still.jpg" alt={`${person.name} in a navy shirt, seated on a white sofa and facing you`} fill priority sizes={sizes} draggable={false} />
      <Comic />
    </div>
  );
}

/** Answers to typed messages are silent; this lets the visitor hear one. */
export function HearButton() {
  const silent = useSyncExternalStore(player.subscribe, player.isSilent, () => false);
  const { call } = useStage();
  return silent && !call.live && <button type="button" className="text hear" onClick={() => player.hear()}>Hear me say it</button>;
}
