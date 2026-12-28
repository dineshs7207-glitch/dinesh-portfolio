'use client';
import { browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ask, plural, problem, when } from '@/lib/admin';
import { addFace, changePasscode, createVault, hostOf, openWithFace, openWithPasscode, readCsv, removeLogin, saveLogins, strongPassword, type Login, type Open, type VaultState } from '@/lib/vault';
import { Holo, type Mood } from './Holo';

/** Nobody touched it for so long, or looked away for so long: it closes. */
const IDLE = 5 * 60_000;
const AWAY = 60_000;
const NEW: Login = { id: '', name: '', user: '', password: '', address: '', note: '' };

export function Vault() {
  const [state, setState] = useState<VaultState>();
  const [open, setOpen] = useState<Open>();
  const [said, setSaid] = useState('');
  const [mood, setMood] = useState<Mood>('ready');
  const [busy, setBusy] = useState(false);
  const [able, setAble] = useState(false);
  const [forgot, setForgot] = useState(false);
  useEffect(() => {
    setAble(browserSupportsWebAuthn());
    ask<VaultState>('vault').then(setState, (error) => setSaid(problem(error)));
  }, []);
  const lock = useCallback((why = 'Locked.') => {
    setOpen(undefined);
    setSaid(why);
    setMood('ready');
    void ask('vault/close', 'POST').catch(() => undefined);
  }, []);
  const isOpen = !!open;
  useEffect(() => {
    if (!isOpen) return;
    let last = Date.now();
    const touch = () => void (last = Date.now());
    const events = ['pointerdown', 'keydown', 'scroll'] as const;
    events.forEach((name) => addEventListener(name, touch, { passive: true }));
    const look = () => Date.now() - last > (document.hidden ? AWAY : IDLE) && lock('It locked itself, because nobody was using it.');
    const timer = setInterval(look, 5000);
    // Timers sleep in the background, so it is also looked at the moment somebody comes back.
    const back = () => (document.hidden ? touch() : Date.now() - last > AWAY && lock('It locked itself while you were away.'));
    document.addEventListener('visibilitychange', back);
    return () => {
      events.forEach((name) => removeEventListener(name, touch));
      clearInterval(timer);
      document.removeEventListener('visibilitychange', back);
      void ask('vault/close', 'POST').catch(() => undefined);
    };
  }, [isOpen, lock]);

  const work = async <T,>(what: () => Promise<T>) => {
    setBusy(true);
    setSaid('');
    try {
      return await what();
    } catch (error) {
      setMood('wrong');
      setSaid(error instanceof Error && error.name === 'NotAllowedError' ? 'Nothing was opened. Try again, or use the passcode.' : problem(error));
    } finally {
      setBusy(false);
    }
  };
  const unlock = async (how: () => Promise<Open>) => {
    setMood('checking');
    const now = await work(how);
    if (now) setOpen(now);
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const passcode = String(values.get('passcode'));
    if (state!.ready) await unlock(() => openWithPasscode(passcode, state!));
    else if (passcode !== values.get('again')) {
      setMood('wrong');
      return setSaid('The two passcodes are not the same.');
    } else await unlock(async () => {
      const made = await createVault(passcode);
      setState(await ask<VaultState>('vault'));
      return made;
    });
    form.reset();
  };
  const startOver = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const passcode = String(new FormData(event.currentTarget).get('sign-in'));
    const now = await work(() => ask<VaultState>('vault/start-over', 'POST', { passcode }));
    if (!now) return;
    setState(now);
    setForgot(false);
    setMood('ready');
    setSaid('It is empty now. Choose a new passcode.');
  };

  if (open && state) return <Inside open={open} state={state} able={able} change={setOpen} setState={setState} lock={lock} />;
  return (
    <section className="vault-door">
      <div className="orb"><Holo mood={mood} shape="padlock" /></div>
      <div>
        <h1>{!state || state.ready ? 'Prove it’s you' : 'Your vault'}</h1>
        <p className="lead" role="status" data-wrong={mood === 'wrong'}>{said || (!state ? 'One moment.' : busy ? 'Working on the lock.' : state.ready ? 'Being signed in is not enough to see your passwords.' : 'Choose a passcode for it. It should not be the one you sign in with.')}</p>
        {state?.ready && able && state.faces > 0 && <button type="button" className="gold" disabled={busy} onClick={() => void unlock(() => openWithFace(state))}>Unlock with Face ID or fingerprint</button>}
        {state && (
          <form onSubmit={(event) => void submit(event)}>
            <input type="text" name="username" defaultValue="vault" autoComplete="username" readOnly hidden />
            <label>{state.ready ? 'Vault passcode' : 'Vault passcode, at least 8 letters or numbers. Longer is safer.'}<input type="password" name="passcode" required minLength={state.ready ? 1 : 8} maxLength={200} autoComplete={state.ready ? 'current-password' : 'new-password'} /></label>
            {!state.ready && <label>The same passcode again<input type="password" name="again" required autoComplete="new-password" /></label>}
            {!state.ready && <p className="quiet">Your passwords are encrypted on this device before they are saved. Nobody can reset this passcode, not even me. If you forget it and have no Face ID set up, the passwords are gone. So write it down somewhere safe.</p>}
            <button className={state.faces ? '' : 'gold'} disabled={busy}>{state.ready ? 'Unlock' : 'Make my vault'}</button>
          </form>
        )}
        {state?.ready && !forgot && <button type="button" className="plain" onClick={() => setForgot(true)}>I forgot the passcode</button>}
        {forgot && (
          <form onSubmit={(event) => void startOver(event)}>
            <p>Nobody can open it without the passcode or Face ID. You can only start over, and that <b>deletes every password in it</b>.</p>
            <label>The passcode you sign in with<input type="password" name="sign-in" required autoComplete="off" /></label>
            <div className="row"><button type="button" onClick={() => setForgot(false)}>Keep it</button><button disabled={busy}>Delete everything and start over</button></div>
          </form>
        )}
      </div>
    </section>
  );
}

interface Props { open: Open; state: VaultState; able: boolean; change: (open: Open) => void; setState: (state: VaultState) => void; lock: (why?: string) => void }

function Inside({ open, state, able, change, setState, lock }: Props) {
  const [said, setSaid] = useState('');
  const [wrong, setWrong] = useState(false);
  const [find, setFind] = useState('');
  const [edited, setEdited] = useState<Login>();
  const [shown, setShown] = useState('');
  const [sure, setSure] = useState('');
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => top.current?.focus(), []);
  useEffect(() => {
    if (!shown) return;
    const hide = setTimeout(() => setShown(''), 30_000);
    return () => clearTimeout(hide);
  }, [shown]);

  const work = async (what: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setSaid('');
    setWrong(false);
    try {
      await what();
      setSaid(done);
      return true;
    } catch (error) {
      const text = error instanceof Error && error.name === 'NotAllowedError' ? 'Nothing was changed.' : problem(error);
      if (/vault is locked/.test(text)) return lock(text);
      setWrong(true);
      setSaid(text);
    } finally {
      setBusy(false);
    }
  };
  const copy = (text: string, what: string) => work(() => navigator.clipboard.writeText(text), `The ${what} is copied.`);
  const put = (logins: Login[]) => {
    const now = new Date().toISOString();
    const ids = new Set(logins.map(({ id }) => id));
    change({ ...open, logins: [...logins.map((login) => ({ ...login, changed: now })), ...open.logins.filter(({ id }) => !ids.has(id))] });
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const login = { ...edited!, id: edited!.id || crypto.randomUUID(), name: edited!.name.trim() || hostOf(edited!.address) || 'Without a name' };
    if (await work(() => saveLogins(open.key, [login]), `${login.name} is saved.`)) {
      put([login]);
      setEdited(undefined);
    }
  };
  const remove = async ({ id, name }: Login) => {
    if (await work(() => removeLogin(id), `${name} is deleted.`)) change({ ...open, logins: open.logins.filter((login) => login.id !== id) });
    setSure('');
  };
  const bring = async (file: File) => {
    let count = 0;
    let known = 0;
    await work(async () => {
      const same = (login: Omit<Login, 'id'>) => [login.name, login.user, login.password, login.address].join('\n');
      const have = new Set(open.logins.map(same));
      const all = readCsv(await file.text());
      const fresh = all.filter((login) => !have.has(same(login))).map((login) => ({ ...login, id: crypto.randomUUID() }));
      known = all.length - fresh.length;
      count = fresh.length;
      if (!count) return;
      await saveLogins(open.key, fresh);
      put(fresh);
    }, '').then((ok) => ok && setSaid(`${plural(count, 'password')} came in${known ? `, ${known} were here already` : ''}. Now delete the file: it is not encrypted.`));
  };
  const newPasscode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (values.get('passcode') !== values.get('again')) {
      setWrong(true);
      return setSaid('The two passcodes are not the same.');
    }
    if (await work(async () => setState(await changePasscode(String(values.get('passcode')), open.key)), 'The vault has a new passcode.')) form.reset();
  };

  const words = find.trim().toLowerCase();
  const logins = open.logins.filter(({ name, user, address }) => `${name} ${user} ${address}`.toLowerCase().includes(words)).sort((a, b) => a.name.localeCompare(b.name));
  const field = (name: 'name' | 'user' | 'address') => ({ value: edited![name], maxLength: 500, autoComplete: 'off', onChange: (event: { target: { value: string } }) => setEdited({ ...edited!, [name]: event.target.value }) });
  return (
    <>
      <div className="office-top">
        <div><h1 ref={top} tabIndex={-1}>{open.logins.length ? plural(open.logins.length, 'password') : 'Your vault is open'}</h1>
          <p className="lead" role="status" data-wrong={wrong}>{said || (open.broken ? `${plural(open.broken, 'entry', 'entries')} could not be opened.` : 'It locks itself after five quiet minutes.')}</p></div>
        <div className="row"><button type="button" className="gold" onClick={() => setEdited(NEW)}>Add a password</button><button type="button" onClick={() => lock()}>Lock it now</button></div>
      </div>
      {edited && (
        <form className="panel" onSubmit={(event) => void save(event)} aria-label={edited.id ? `Edit ${edited.name}` : 'New password'}>
          <div className="cols">
            <label>Name<input autoFocus placeholder="Netflix" {...field('name')} /></label>
            <label>Website<input placeholder="netflix.com" inputMode="url" {...field('address')} /></label>
          </div>
          <div className="cols">
            <label>Username or email<input autoCapitalize="none" spellCheck={false} {...field('user')} /></label>
            <div className="secret"><label>Password<input required autoCapitalize="none" spellCheck={false} data-1p-ignore data-lpignore="true" value={edited.password} maxLength={500} autoComplete="off" onChange={(event) => setEdited({ ...edited, password: event.target.value })} /></label>
              <button type="button" onClick={() => setEdited({ ...edited, password: strongPassword() })}>Make a strong one</button></div>
          </div>
          <label>Note<textarea rows={2} maxLength={2000} value={edited.note} onChange={(event) => setEdited({ ...edited, note: event.target.value })} /></label>
          <div className="row"><button className="gold" disabled={busy}>Save</button><button type="button" onClick={() => setEdited(undefined)}>Cancel</button></div>
        </form>
      )}
      <section className="panel">
        <div className="head"><h2>Passwords</h2></div>
        {open.logins.length > 0 && <input type="search" aria-label="Find a password" placeholder="Find a name, website or username" value={find} onChange={(event) => setFind(event.target.value)} />}
        {!logins.length && <p className="quiet">{open.logins.length ? 'Nothing fits that.' : 'Nothing in here yet. Add your first one, or bring them all in from your browser below.'}</p>}
        <ul className="list logins">
          {logins.map((login) => (
            <li key={login.id}>
              <div><b>{login.name}</b><span>{[login.user, hostOf(login.address), login.changed && `saved ${when(login.changed)}`].filter(Boolean).join(', ')}</span>
                {shown === login.id && <code>{login.password}</code>}{shown === login.id && login.note && <p>{login.note}</p>}</div>
              {sure === login.id
                ? <div className="row"><span>Delete it for good?</span><button type="button" disabled={busy} onClick={() => void remove(login)}>Yes, delete</button><button type="button" onClick={() => setSure('')}>No</button></div>
                : <div className="row"><button type="button" className="gold" aria-label={`Copy the password of ${login.name}`} onClick={() => void copy(login.password, 'password')}>Copy password</button>
                    {login.user && <button type="button" aria-label={`Copy the username of ${login.name}`} onClick={() => void copy(login.user, 'username')}>Copy username</button>}
                    <button type="button" aria-label={`${shown === login.id ? 'Hide' : 'Show'} ${login.name}`} onClick={() => setShown(shown === login.id ? '' : login.id)}>{shown === login.id ? 'Hide' : 'Show'}</button>
                    <button type="button" aria-label={`Edit ${login.name}`} onClick={() => { setEdited(login); scrollTo({ top: 0 }); }}>Edit</button>
                    <button type="button" aria-label={`Delete ${login.name}`} onClick={() => setSure(login.id)}>Delete</button></div>}
            </li>
          ))}
        </ul>
      </section>
      <div className="cols">
        <section className="panel">
          <div className="head"><h2>Open it with Face ID</h2></div>
          {!able || !state.passkeys ? <p className="quiet">First add this device on the <a href="/admin/security">Security page</a>. Then it can open the vault too.</p> : <>
            <p>{state.faces ? `${plural(state.faces, 'device')} can open it with Face ID or a fingerprint.` : 'Then you don’t have to type the passcode here. It is also your second key, in case you forget the passcode.'}</p>
            <button type="button" disabled={busy} onClick={() => void work(async () => setState(await addFace(state, open.key)), 'This device can open the vault now.')}>{state.faces ? 'Add this device too' : 'Use Face ID on this device'}</button></>}
        </section>
        <section className="panel">
          <div className="head"><h2>Bring in your passwords</h2></div>
          <p>Save them from your browser or from Vaultwarden as a CSV file, and pick it here. The file is read on this device only.</p>
          <span className="btn pick">Choose the file<input type="file" accept=".csv,text/csv" aria-label="Choose the file with your passwords" disabled={busy} onChange={(event) => { const [file] = event.target.files ?? []; if (file) void bring(file); event.target.value = ''; }} /></span>
        </section>
        <form className="panel" onSubmit={(event) => void newPasscode(event)}>
          <div className="head"><h2>Change the vault’s passcode</h2></div>
          <input type="text" name="username" defaultValue="vault" autoComplete="username" readOnly hidden />
          <label>New passcode, at least 8 letters or numbers<input type="password" name="passcode" required minLength={8} maxLength={200} autoComplete="new-password" /></label>
          <label>The new one again<input type="password" name="again" required autoComplete="new-password" /></label>
          <button disabled={busy}>Change it</button>
        </form>
      </div>
    </>
  );
}
