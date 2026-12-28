'use client';
import { useEffect, useRef, useState } from 'react';
import { loadBots, newBody, outfit, paint, wearing } from '@/lib/office/bots';
import { people } from '@/lib/office/scene';

const WEARS = [['phones', 'Headphones'], ['beanie', 'Beanie'], ['scarf', 'Scarf'], ['cap', 'Cap'], ['goggles', 'Goggles'], ['bow', 'Bow'], ['bowtie', 'Bowtie'], ['ears', 'Cat ears'], ['glasses', 'Glasses'], ['jetpack', 'Jetpack'], ['ring', 'Gold ring'], ['meteor', 'Little moon']] as const;
const COLORS = [['', 'Its own'], ['lunar', 'Moon grey'], ['copper', 'Copper'], ['ice', 'Ice blue'], ['brass', 'Brass'], ['violet', 'Violet'], ['mint', 'Mint'], ['rose', 'Rose']] as const;
/** Only one of these fits on a head. */
const HATS = ['beanie', 'cap', 'ears'];
const KEPT = 'office-wear';

/** What they wear is only for fun, so it stays in this browser. */
export function loadWear() {
  try {
    Object.assign(wearing, JSON.parse(localStorage.getItem(KEPT) ?? '{}'));
  } catch {
    /* they dress for the weather */
  }
}

/** The bot with these clothes on, so that nobody has to guess what a word looks like. */
function Look({ bot, acc, shell }: { bot: number; acc: string[]; shell: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wears = acc.join();
  useEffect(() => {
    let gone = false;
    void loadBots().then(() => {
      const pen = canvas.current?.getContext('2d');
      if (gone || !pen) return;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, 180, 180);
      pen.setTransform(0.66, 0, 0, 0.66, 90, 168);
      paint(pen, { ...newBody(bot), s: 0, wear: { acc: wears ? wears.split(',') : [], shell } }, 0, true);
    });
    return () => void (gone = true);
  }, [bot, wears, shell]);
  return <canvas ref={canvas} width={180} height={180} aria-hidden="true" />;
}

export function Dress({ bot }: { bot: number }) {
  const [, again] = useState(0);
  const now = outfit(bot);
  const keep = (change?: { acc?: string[]; shell?: string }) => {
    if (change) wearing[bot] = { ...wearing[bot], ...change };
    else delete wearing[bot];
    localStorage.setItem(KEPT, JSON.stringify(wearing));
    again((n) => n + 1);
  };
  const color = wearing[bot]?.shell ?? '';
  return (
    <section className="panel dress">
      <div className="head"><h2>Dress {people[bot]!.name} up</h2>{wearing[bot] && <button type="button" onClick={() => keep()}>Dress for the weather</button>}</div>
      <div className="wear" role="group" aria-label="Wears">
        {WEARS.map(([id, name]) => {
          const on = now.acc.includes(id);
          return <button key={id} type="button" aria-pressed={on} onClick={() => keep({ acc: on ? now.acc.filter((one) => one !== id) : [...now.acc.filter((one) => !(HATS.includes(id) && HATS.includes(one))), id] })}><Look bot={bot} acc={[id]} shell={color} />{name}</button>;
        })}
      </div>
      <div className="wear" role="group" aria-label="Color">
        {COLORS.map(([id, name]) => <button key={id} type="button" aria-pressed={color === id} onClick={() => keep({ shell: id })}><Look bot={bot} acc={[]} shell={id} />{name}</button>)}
      </div>
    </section>
  );
}
