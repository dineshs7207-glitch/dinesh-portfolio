'use client';
import { browserSupportsWebAuthn, startAuthentication, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { ask, problem, when, type State } from '@/lib/admin';
import { ziva, type Mark } from '@/lib/ziva';
import { Holo, type Mood } from './Holo';
import { useZiva } from './ZivaCorner';

interface Seen { laptops: { id: string; name: string; since: string; seen: string | null; on: boolean }[]; open: boolean }
interface Result { ok: boolean; problem?: string; name?: string; marks?: Mark[] }
type Press = 'click' | 'double' | 'right';
type Do = (act: { act: string; text?: string; key?: string; x?: number; y?: number; n?: number; amount?: number }) => Promise<Result | undefined>;

const LOOK_MS = 4000;
const PROBLEMS: Record<string, string> = {
  notfound: 'I can’t find that on the screen.', blocked: 'Windows doesn’t let anybody but you touch that window.', off: 'The laptop is not connected any more.', late: 'The laptop did not answer in time.',
};

/** The owner's laptop, live: watched, and used by voice or by hand. */
export function Computers() {
  const [seen, setSeen] = useState<Seen>();
  const [said, setSaid] = useState('');
  const [mood, setMood] = useState<Mood>('ready');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<{ code: string; minutes: number; before: number }>();
  const [sure, setSure] = useState('');
  const [keys, setKeys] = useState(false);

  const look = useCallback(() => ask<Seen>('computers').then(setSeen, (error) => setSaid(problem(error))), []);
  useEffect(() => {
    void look();
    ask<State>('state').then(({ passkeys }) => setKeys(!!passkeys && browserSupportsWebAuthn()), () => undefined);
    const timer = setInterval(() => !document.hidden && void look(), LOOK_MS);
    return () => clearInterval(timer);
  }, [look]);

  // What was said about the laptop is old once it comes or goes.
  const there = seen?.laptops.some((laptop) => laptop.on);
  useEffect(() => setSaid(''), [there]);

  const work = async (what: () => Promise<Seen | void>, done = '') => {
    setBusy(true);
    setSaid('');
    try {
      const now = await what();
      if (now) setSeen(now);
      setSaid(done);
      setMood('ready');
    } catch (error) {
      setMood('wrong');
      setSaid(error instanceof Error && error.name === 'NotAllowedError' ? 'Nothing was opened. Try again, or use the passcode.' : problem(error));
    } finally {
      setBusy(false);
    }
  };
  const withFace = () => work(async () => {
    const optionsJSON = await ask<PublicKeyCredentialRequestOptionsJSON>('passkey/options', 'POST');
    return ask<Seen>('computers/open/passkey', 'POST', { response: await startAuthentication({ optionsJSON }) });
  });
  const withPasscode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const passcode = String(new FormData(event.currentTarget).get('passcode'));
    void work(() => ask<Seen>('computers/open', 'POST', { passcode }));
  };
  const connect = () => work(async () => setCode({ ...(await ask<{ code: string; minutes: number }>('computers/code', 'POST')), before: seen!.laptops.length }));

  if (!seen) return <><h1>Your computers</h1><p className="lead" role="status">{said || 'One moment.'}</p></>;
  const on = seen.laptops.find((laptop) => laptop.on);
  const waiting = code && seen.laptops.length <= code.before;

  if (on && seen.open) return <Screen name={on.name} leave={() => work(() => ask<Seen>('computers/close', 'POST'), 'The screen is closed.')} lost={look} />;
  return (
    <>
      {on ? (
        <div className="vault-door">
          <div className="orb"><Holo mood={busy ? 'checking' : mood} shape="padlock" /></div>
          <div>
            <h1>Show that it’s you</h1>
            <p className="lead" role="status">{said || `${on.name} is ready. Whoever gets past here can use it, so I ask once more.`}</p>
            {keys && <button type="button" className="gold" disabled={busy} onClick={() => void withFace()}>Open with Face ID or fingerprint</button>}
            <form onSubmit={withPasscode}>
              <input type="text" name="username" defaultValue="owner" autoComplete="username" readOnly hidden />
              <label>Your passcode for the admin<input type="password" name="passcode" required maxLength={200} autoComplete="current-password" /></label>
              <button className={keys ? '' : 'gold'} disabled={busy}>Open my laptop</button>
            </form>
          </div>
        </div>
      ) : (
        <>
          <h1>Your computers</h1>
          <p className="lead" role="status">{said || (seen.laptops.length ? 'Your laptop is not connected right now. Open Ziva on it and press “Let Ziva in”. This page notices by itself.' : 'Connect your laptop once. After that you can say “open YouTube”, and Ziva does it there.')}</p>
        </>
      )}
      <div className="cols">
        <section className="panel">
          <div className="head"><h2>{seen.laptops.length ? 'Connect another laptop' : 'Connect a laptop'}</h2></div>
          <ol className="how">
            <li><b>Get the app on the laptop</b><span>For Windows 10 and 11. Windows may say “unknown publisher”. Then press More info, and Run anyway.</span><a className="btn" href="/laptop/Ziva.exe" download>Download Ziva for Windows</a></li>
            <li><b>Type a code there</b><span>{waiting ? `Type this in the app. It works once, for ${code.minutes} minutes.` : code ? 'It is connected.' : 'The app asks for it the first time.'}</span>{waiting ? <output className="code">{code.code}</output> : <button type="button" disabled={busy} onClick={() => void connect()}>Give me a code</button>}</li>
            <li><b>Press “Let Ziva in”</b><span>A bar stays at the top of the laptop’s screen for as long as she is there. F8 stops her at once.</span></li>
          </ol>
        </section>
        <section className="panel">
          <div className="head"><h2>Laptops</h2></div>
          {!seen.laptops.length && <p className="quiet">None yet.</p>}
          <ul className="list">
            {seen.laptops.map(({ id, name, on: here, seen: last }) => (
              <li key={id}><b>{name}</b><span>{here ? 'Connected now' : last ? `Last here ${when(last)}` : 'Not used yet'}</span>
                {sure === id
                  ? <div className="row"><button type="button" className="gold" disabled={busy} onClick={() => void work(() => ask<Seen>(`computers/laptops/${id}`, 'DELETE'), `${name} is removed.`)}>Yes, remove</button><button type="button" onClick={() => setSure('')}>No</button></div>
                  : <button type="button" aria-label={`Remove ${name}`} onClick={() => setSure(id)}>Remove</button>}</li>
            ))}
          </ul>
          <p className="quiet">Nobody can call your laptop from the internet. It calls here, and only after you let her in.</p>
        </section>
      </div>
    </>
  );
}

const NAMED: Record<string, string> = { Enter: 'enter', Backspace: 'backspace', Delete: 'delete', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Home: 'home', End: 'end', PageUp: 'pageup', PageDown: 'pagedown' };
const TRIES = ['Open YouTube', 'Search for flights to Hyderabad', 'Show numbers', 'Scroll down', 'What does this say?'];

function Screen({ name, leave, lost }: { name: string; leave: () => Promise<void>; lost: () => Promise<void> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<[number, number]>();
  const [press, setPress] = useState<Press>('click');
  const [said, setSaid] = useState('');
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const single = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { marks } = useZiva();

  // Asks for the next picture as soon as one has come. Nothing is sent from the laptop while nobody looks.
  useEffect(() => {
    const over = new AbortController();
    const { signal } = over;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    void (async () => {
      let after = '0';
      while (!signal.aborted) {
        if (document.hidden) {
          await wait(500);
          continue;
        }
        try {
          const response = await fetch(`/api/admin/computers/screen?after=${after}`, { signal });
          if (response.status === 200) {
            after = response.headers.get('x-picture') ?? after;
            const picture = await createImageBitmap(await response.blob());
            const { current } = canvas;
            if (!current || signal.aborted) return;
            if (current.width !== picture.width || current.height !== picture.height) {
              [current.width, current.height] = [picture.width, picture.height];
              setSize([picture.width, picture.height]);
            }
            current.getContext('2d')!.drawImage(picture, 0, 0);
            picture.close();
          } else if (response.status !== 204) {
            await lost();
            await wait(1500);
          }
        } catch {
          if (!signal.aborted) await wait(1500);
        }
      }
    })();
    return () => {
      over.abort();
      clearTimeout(single.current);
      ziva.mark([]);
    };
  }, [lost]);

  /** One after the other, so that letters arrive in the order they were typed. */
  const act: Do = (what) => {
    const done = line.current.then(async () => {
      try {
        const result = await ask<Result>('computers/do', 'POST', what);
        ziva.mark(result.marks ?? []);
        setSaid(result.ok ? (result.marks && !result.marks.length ? 'I see nothing here that can be pressed.' : '') : (PROBLEMS[result.problem ?? ''] ?? 'That did not work.'));
        return result;
      } catch (error) {
        setSaid(problem(error));
      }
    });
    line.current = done;
    return done;
  };
  const at = (event: MouseEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const part = (value: number) => Math.min(1, Math.max(0, value));
    return { x: part((event.clientX - box.left) / box.width), y: part((event.clientY - box.top) / box.height) };
  };
  const onClick = (event: MouseEvent) => {
    const place = at(event);
    clearTimeout(single.current);
    if (event.detail > 1) return void act({ act: 'double', ...place });
    // A second click may follow, and two single ones are not the same as a double one.
    if (press === 'click' && matchMedia('(pointer: fine)').matches) single.current = setTimeout(() => void act({ act: 'click', ...place }), 240);
    else {
      void act({ act: press, ...place });
      setPress('click');
    }
  };
  const onKey = (event: KeyboardEvent) => {
    // Tab and Escape stay with this page, or somebody without a mouse could never leave.
    const command = event.ctrlKey || event.metaKey;
    const key = NAMED[event.key] ?? (command && /^[a-z0-9]$/i.test(event.key) ? event.key.toLowerCase() : '');
    if (key) void act({ act: 'key', key: `${command ? 'ctrl+' : ''}${event.altKey ? 'alt+' : ''}${event.shiftKey ? 'shift+' : ''}${key}` });
    else if (event.key.length === 1 && !command) void act({ act: 'type', text: event.key });
    else return;
    event.preventDefault();
  };
  // The page must not scroll along, and React listens to the wheel in a way that can't stop that.
  const turn = useRef(act);
  useEffect(() => {
    turn.current = act;
  });
  useEffect(() => {
    const { current } = canvas;
    let sum = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wheel = (event: WheelEvent) => {
      if (document.activeElement !== current) return;
      event.preventDefault();
      sum += event.deltaY;
      timer ??= setTimeout(() => {
        const amount = Math.max(-30, Math.min(30, Math.round(sum / 60) || Math.sign(sum)));
        sum = 0;
        timer = undefined;
        if (amount) void turn.current({ act: 'scroll', amount });
      }, 120);
    };
    current?.addEventListener('wheel', wheel, { passive: false });
    return () => {
      current?.removeEventListener('wheel', wheel);
      clearTimeout(timer);
    };
  }, []);
  const type = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get('text'));
    form.reset();
    if (text) void act({ act: 'type', text });
  };
  const key = (words: string, name: string) => <button type="button" onClick={() => void act({ act: 'key', key: name })}>{words}</button>;

  return (
    <>
      <div className="office-top">
        <div><h1>{name}</h1><p className="lead" role="status" data-wrong={!!said}>{said || (size ? 'Tell Ziva what to do, or use it by hand.' : 'Waiting for the picture.')}</p></div>
        <div className="row"><button type="button" onClick={() => void leave()}>Close the screen</button></div>
      </div>
      <div className="monitor" style={{ aspectRatio: size ? `${size[0]}/${size[1]}` : '16/9', maxWidth: `calc(82dvh * ${size ? size[0] / size[1] : 16 / 9})` }}>
        <canvas ref={canvas} tabIndex={0} role="application" aria-label={`The screen of ${name}. Click on it, and what you type goes there. Tab leaves it.`} onClick={onClick} onContextMenu={(event) => { event.preventDefault(); void act({ act: 'right', ...at(event) }); }} onKeyDown={onKey} />
        {marks.map((mark) => (
          <button key={mark.n} type="button" className="mark" aria-label={`${mark.n}, ${mark.name}`} title={mark.name} style={{ left: `${mark.x * 100}%`, top: `${mark.y * 100}%` }} onClick={() => void act({ act: 'click', n: mark.n })}>{mark.n}</button>
        ))}
      </div>
      <div className="cols">
        <section className="panel">
          <div className="head"><h2>By hand</h2></div>
          <div className="tabs" role="group" aria-label="What a tap does">
            {([['click', 'Click'], ['double', 'Double click'], ['right', 'Right click']] as const).map(([id, words]) => <button key={id} type="button" aria-pressed={press === id} onClick={() => setPress(id)}>{words}</button>)}
          </div>
          <form className="ask" onSubmit={type}><input name="text" aria-label="Text to type on the laptop" placeholder="Text to type there" maxLength={2000} autoComplete="off" /><button>Type it</button></form>
          <div className="row">
            {key('Enter', 'enter')}{key('Erase', 'backspace')}{key('Tab', 'tab')}{key('Esc', 'escape')}{key('Back', 'alt+left')}
            <button type="button" onClick={() => void act({ act: 'scroll', amount: -6 })}>Scroll up</button><button type="button" onClick={() => void act({ act: 'scroll', amount: 6 })}>Scroll down</button>
            {key('Show desktop', 'win+d')}
            <button type="button" onClick={() => (marks.length ? ziva.mark([]) : void act({ act: 'look' }))}>{marks.length ? 'Hide numbers' : 'Show numbers'}</button>
          </div>
        </section>
        <section className="panel">
          <div className="head"><h2>By voice</h2></div>
          <p>Tap Ziva and just say it. Before she pays, sends or deletes anything, or fills in a password, she asks you.</p>
          <div className="tries">{TRIES.map((text) => <button key={text} type="button" onClick={() => void ziva.tell(text)}>{text}</button>)}</div>
          <p className="quiet">To stop her, say stop or press Esc. On the laptop it is F8.</p>
        </section>
      </div>
    </>
  );
}
