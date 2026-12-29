'use client';
import { browserSupportsWebAuthn, startAuthentication, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ask, problem, when, type State } from '@/lib/admin';
import { ziva, type Who } from '@/lib/ziva';
import { Holo, type Mood } from './Holo';
import { Hands, Monitor, useHands } from './Monitor';
import { useZiva } from './ZivaCorner';

interface Seen { laptops: { id: string; name: string; since: string; seen: string | null; on: boolean }[]; open: boolean; browser: { enabled: boolean; open: { who: Who; title: string; url: string }[] } }
const LOOK_MS = 4000;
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
      {seen.browser.enabled && (
        <section className="panel browsers">
          <div className="head"><h2>Their own browsers</h2></div>
          <p>Ziva and each bot have a browser that lives on your server, so your laptop can stay closed. Just say it on any page: “best Indian restaurants near me”, or “Mars, open github.com”.</p>
          <div className="row">
            <button type="button" className="gold" onClick={() => ziva.browse('ziva')}>Open Ziva’s browser</button>
            {seen.browser.open.filter(({ who }) => who !== 'ziva').map(({ who, title }) => <button key={who} type="button" className="named" onClick={() => ziva.browse(who)}>{`${who}: ${title || 'an empty page'}`}</button>)}
          </div>
        </section>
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

const TRIES = ['Open YouTube', 'Search for flights to Hyderabad', 'Show numbers', 'Scroll down', 'What does this say?'];

function Screen({ name, leave, lost }: { name: string; leave: () => Promise<void>; lost: () => Promise<void> }) {
  const { act, said, press, setPress } = useHands('computers/do');
  const [size, setSize] = useState<[number, number]>();
  const { browse } = useZiva();
  useEffect(() => {
    ziva.laptop = true;
    return () => {
      ziva.laptop = false;
      ziva.mark([]);
    };
  }, []);
  return (
    <>
      <div className="office-top">
        <div><h1>{name}</h1><p className="lead" role="status" data-wrong={!!said}>{said || (size ? 'Tell Ziva what to do, or use it by hand.' : 'Waiting for the picture.')}</p></div>
        <div className="row"><button type="button" onClick={() => void leave()}>Close the screen</button></div>
      </div>
      <Monitor name={name} from="computers/screen?" act={act} lost={lost} onSize={setSize} marked={!browse} press={press} setPress={setPress} />
      <div className="cols">
        <section className="panel">
          <div className="head"><h2>By hand</h2></div>
          <Hands act={act} where="laptop" press={press} setPress={setPress} />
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
