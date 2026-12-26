'use client';
import { browserSupportsWebAuthn, startAuthentication, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { useEffect, useState, type FormEvent } from 'react';
import { ask, problem, type State } from '@/lib/admin';
import { Holo, type Mood } from './Holo';

export function Login({ state }: { state?: State }) {
  const [mood, setMood] = useState<Mood>('asleep');
  const [said, setSaid] = useState('');
  const [keys, setKeys] = useState(false); // this browser can do Face ID or a fingerprint
  useEffect(() => setKeys(!!state?.passkeys && browserSupportsWebAuthn()), [state]);
  const busy = mood === 'checking' || mood === 'awake';

  const enter = async (work: () => Promise<unknown>) => {
    setMood('checking');
    setSaid('');
    try {
      await work();
      setMood('awake');
      setSaid('Welcome back. Waking everything up.');
      setTimeout(() => location.assign('/admin'), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1900);
    } catch (error) {
      setMood('wrong');
      // Closing the Face ID window is not a fault.
      setSaid(error instanceof Error && error.name === 'NotAllowedError' ? 'Nothing was signed in. Try again, or use your passcode.' : problem(error));
    }
  };
  const withKey = () => enter(async () => {
    const optionsJSON = await ask<PublicKeyCredentialRequestOptionsJSON>('passkey/options', 'POST');
    await ask('passkey', 'POST', { response: await startAuthentication({ optionsJSON }) });
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [passcode, again, code] = ['passcode', 'again', 'code'].map((name) => String(form.get(name) ?? ''));
    if (state?.ready) return void enter(() => ask('sign-in', 'POST', { passcode }));
    if (passcode !== again) {
      setMood('wrong');
      return setSaid('The two passcodes are not the same.');
    }
    void enter(() => ask('setup', 'POST', { code, passcode }));
  };

  return (
    <main className="login" data-mood={mood}>
      <Holo mood={mood} />
      <h1>{mood === 'awake' ? 'Hello again.' : !state ? 'Nobody is answering' : state.ready ? 'Everything is asleep.' : 'Make this place yours'}</h1>
      <p className="said" role="status">{said || (!state ? 'The server behind this page is not running. Try again in a minute.' : state.ready ? 'Only you can wake it.' : 'The setup code is in the log of your server. You need it only this once.')}</p>
      {!state && <button type="button" className="gold" onClick={() => location.reload()}>Try again</button>}
      {state && (
        <form onSubmit={submit} onFocus={() => !busy && setMood('ready')} inert={busy}>
          {keys && <button type="button" className="gold" onClick={() => void withKey()}>Sign in with Face ID or fingerprint</button>}
          {!state.ready && (
            <label>Setup code<input name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-EFGH-JKLM" /></label>
          )}
          {/* So that a password manager knows whose passcode this is. */}
          <input type="text" name="username" defaultValue="owner" autoComplete="username" readOnly hidden />
          <label>{state.ready ? 'Passcode' : 'Choose a passcode, at least 8 letters or numbers'}<input type="password" name="passcode" required minLength={state.ready ? 1 : 8} maxLength={200} autoComplete={state.ready ? 'current-password' : 'new-password'} /></label>
          {!state.ready && <label>The same passcode again<input type="password" name="again" required autoComplete="new-password" /></label>}
          <button type="submit" className={keys ? '' : 'gold'}>{state.ready ? 'Sign in and wake everything' : 'Set it up'}</button>
        </form>
      )}
    </main>
  );
}
