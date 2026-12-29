'use client';
import { useEffect, useRef } from 'react';
import { loadBots, newBody, outfit, paint } from '@/lib/office/bots';
import { people } from '@/lib/office/scene';
import type { Bot } from '@/lib/ziva';

/** A bot, so that everybody can see who is talking. */
export default function Face({ bot }: { bot: Bot }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const i = people.findIndex(({ name }) => name.toLowerCase() === bot);
  useEffect(() => {
    let gone = false;
    void loadBots().then(() => {
      const pen = canvas.current?.getContext('2d');
      if (gone || !pen) return;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, 180, 180);
      pen.setTransform(0.72, 0, 0, 0.72, 90, 170);
      paint(pen, { ...newBody(i), s: 0, m: 'happy', wear: outfit(i) }, 0, true);
    });
    return () => void (gone = true);
  }, [i]);
  return <span className="face" style={{ color: people[i]!.color }}><canvas ref={canvas} width={180} height={180} aria-hidden="true" /><b>{people[i]!.name}</b></span>;
}
