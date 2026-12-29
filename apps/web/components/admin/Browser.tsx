'use client';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { ask } from '@/lib/admin';
import { ziva, type Who } from '@/lib/ziva';
import { Hands, Monitor, useHands } from './Monitor';
import { useZiva } from './ZivaCorner';

/** On a narrow screen websites open in their version for a phone. */
const NARROW = '(max-width: 640px)';
const narrow = (changed: () => void) => {
  const query = matchMedia(NARROW);
  query.addEventListener('change', changed);
  return () => query.removeEventListener('change', changed);
};

/** The browser of Ziva or a bot, in a window over whatever page is open. It stays while the pages change. */
export function Browser() {
  const { browse } = useZiva();
  return browse ? <Window key={browse} who={browse} /> : null;
}

function Window({ who }: { who: Who }) {
  const extra = useMemo(() => ({ who, zone: Intl.DateTimeFormat().resolvedOptions().timeZone }), [who]);
  const { act, said, last } = useHands('computers/browser/do', extra);
  const [ready, setReady] = useState(false);
  const [more, setMore] = useState(false);
  const [sure, setSure] = useState(false);
  const phone = useSyncExternalStore(narrow, () => matchMedia(NARROW).matches, () => false);
  const box = useRef<HTMLInputElement>(null);
  const { doing } = useZiva();
  const name = `${who.replace(/^./, (letter) => letter.toUpperCase())}’s browser`;

  // Opened by hand there may be no browser yet. The first order starts it.
  const start = useCallback(async () => {
    const { browser } = await ask<{ browser: { open: { who: Who; url: string }[] } }>('computers').catch(() => ({ browser: { open: [] } }));
    const there = browser.open.find((one) => one.who === who);
    if (!there) await act({ act: 'read' });
    else if (box.current && document.activeElement !== box.current) box.current.value = there.url === 'about:blank' ? '' : there.url;
    // `act` is made anew with every picture, and only the first one is needed here.
  }, [who]);
  useEffect(() => {
    void start();
    const timer = setInterval(() => !document.hidden && void start(), 5000);
    return () => clearInterval(timer);
  }, [start]);
  // Whatever she did there, the address follows.
  useEffect(() => {
    if (doing !== 'thinking') void start();
  }, [doing, start]);
  useEffect(() => {
    if (last?.url && box.current && document.activeElement !== box.current) box.current.value = last.url === 'about:blank' ? '' : last.url;
  }, [last]);

  const go = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = box.current!.value.trim();
    box.current!.blur();
    if (text) void act({ act: 'address', text });
  };
  const end = (path: 'close' | 'wipe') => {
    ziva.browse();
    void ask(`computers/browser/${path}`, 'POST', { who }).catch(() => undefined);
  };
  return (
    <section className="window" aria-label={name}>
      <header>
        <h2>{name}</h2>
        <div className="row">
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</button>
          <button type="button" onClick={() => end('close')}>Close</button>
        </div>
      </header>
      <form className="address" onSubmit={go}>
        <button type="button" aria-label="Back" onClick={() => void act({ act: 'key', key: 'alt+left' })}>‹</button>
        <button type="button" aria-label="Load the page again" onClick={() => void act({ act: 'key', key: 'f5' })}>↻</button>
        <input ref={box} aria-label="Address, or words to search for" placeholder="Search, or type an address" maxLength={2000} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" />
        <button className="gold">Go</button>
      </form>
      <Monitor name={name} from={`computers/browser/screen?who=${who}&${phone ? 'view=phone&' : ''}`} act={act} lost={start} onSize={() => setReady(true)} marked web />
      <p className="quiet" role="status" data-wrong={!!said}>{said || (ready ? 'Ask Ziva about this page, or use it by hand.' : 'Opening the browser.')}</p>
      {more && (
        <div className="extra">
          <Hands act={act} where="page" />
          <div className="row">
            {sure ? <><span>Sign this browser out of everything?</span><button type="button" className="gold" onClick={() => end('wipe')}>Yes, wipe it</button><button type="button" onClick={() => setSure(false)}>No</button></> : <button type="button" onClick={() => setSure(true)}>Wipe this browser</button>}
          </div>
        </div>
      )}
    </section>
  );
}
