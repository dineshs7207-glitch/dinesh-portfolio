'use client';
import { person } from '@portfolio/profile';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useStage } from './Stage';

const BEAT_MS = 15_000;

/** One visit, for as long as this page is loaded. Nothing is stored on the visitor's device. */
let started: Promise<string | undefined> | undefined;
function start() {
  started ??= (async () => {
    const address = new URL(location.href);
    const to = address.searchParams.get('to') ?? undefined;
    if (to) {
      address.searchParams.delete('to'); // so that a link they pass on isn't counted as theirs
      window.history.replaceState(null, '', address);
    }
    const response = await fetch('/api/visits', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ from: document.referrer || undefined, to }) });
    return response.ok ? ((await response.json()) as { id?: string }).id : undefined;
  })().catch(() => undefined);
  return started;
}
async function tell(kind?: string, name?: string) {
  const id = await start();
  if (id) navigator.sendBeacon('/api/visits/beat', new Blob([JSON.stringify({ id, kind, name })], { type: 'application/json' }));
}

/** Tells the owner that somebody is here, what they open and for how long. */
export function Visit() {
  const path = usePathname();
  const query = useSearchParams();
  const project = query.get('project') ?? query.get('website');
  const see = query.get('see');
  const video = query.get('video');
  const { call, conversation } = useStage();
  const asked = conversation.messages.some(({ role }) => role === 'user');

  useEffect(() => void tell('page', path === '/' ? 'home' : path.slice(1)), [path]);
  useEffect(() => void (project && tell('project', project)), [project]);
  useEffect(() => void (see && tell('see', see)), [see]);
  useEffect(() => void (video && tell('video', 'open')), [video]);
  useEffect(() => void (call.live && tell('call', 'start')), [call.live]);
  useEffect(() => void (asked && !call.live && tell('chat', 'start')), [asked]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === 'visible' && void tell(), BEAT_MS);
    const onHide = () => document.visibilityState === 'hidden' && void tell();
    const onClick = ({ target }: MouseEvent) => {
      const link = (target as Element).closest?.('a[href]')?.getAttribute('href') ?? '';
      const kind = link && link === person.booking ? 'booking' : link.startsWith('mailto:') ? 'email' : /linkedin\.com/.test(link) ? 'linkedin' : /^https:\/\/(x|twitter)\.com/.test(link) ? 'x' : /github\.com/.test(link) ? 'github' : /youtube\.com|youtu\.be/.test(link) ? 'youtube' : /instagram\.com/.test(link) ? 'instagram' : link.startsWith('/resume.pdf') ? 'resume' : undefined;
      if (kind) void tell(kind, 'open');
    };
    document.addEventListener('visibilitychange', onHide);
    document.addEventListener('click', onClick, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('click', onClick, true);
    };
  }, []);
  return null;
}
