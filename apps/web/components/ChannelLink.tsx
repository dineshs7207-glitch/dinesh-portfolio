'use client';
import { person } from '@portfolio/profile';
import type { MouseEvent, ReactNode } from 'react';
import { calm } from '@/lib/calm';
import { YouTubeMark } from './icons';

const OPEN_MS = 640;
/** It opens in a tab of its own, so the site stays, and so does a call. */
const leave = (url: string) => {
  const tab = window.open(url, '_blank');
  if (tab) tab.opener = null;
  else window.location.assign(url); // the browser keeps new tabs closed
};

/** The way to his channel. Its play button jumps to the middle and fills the screen, and YouTube opens behind it. */
export function ChannelLink({ url = person.youtube, className = 'btn tube-btn', children = 'Visit my YouTube channel' }: { url?: string; className?: string; children?: ReactNode }) {
  const fly = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || calm()) return;
    event.preventDefault();
    const mark = event.currentTarget.querySelector('svg')!;
    const box = mark.getBoundingClientRect();
    const stage = document.createElement('div');
    stage.className = 'to-tube';
    stage.setAttribute('aria-hidden', 'true');
    stage.style.setProperty('--x', `${box.x + box.width / 2}px`);
    stage.style.setProperty('--y', `${box.y + box.height / 2}px`);
    stage.append(document.createElement('i'), mark.cloneNode(true));
    document.body.append(stage);
    setTimeout(() => leave(url), OPEN_MS); // soon enough to count as the visitor's own tap
    setTimeout(() => (stage.dataset.done = ''), OPEN_MS + 350);
    setTimeout(() => stage.remove(), OPEN_MS + 900);
  };
  return <a href={url} target="_blank" rel="noreferrer" className={className} onClick={fly}><YouTubeMark />{children}</a>;
}
