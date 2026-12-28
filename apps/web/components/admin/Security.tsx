'use client';
import { browserSupportsWebAuthn, startRegistration, type PublicKeyCredentialCreationOptionsJSON } from '@simplewebauthn/browser';
import { useEffect, useState, type FormEvent } from 'react';
import { ask, problem, when, type Security as Seen } from '@/lib/admin';
import { Alerts } from './Alerts';

const WAYS: Record<string, string> = { passcode: 'the passcode', passkey: 'Face ID or fingerprint', setup: 'the setup code', vault: 'the vault passcode', 'vault-key': 'Face ID, for the vault' };

export function Security() {
  const [seen, setSeen] = useState<Seen>();
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  const [able, setAble] = useState(true);
  useEffect(() => {
    setAble(browserSupportsWebAuthn());
    ask<Seen>('security').then(setSeen, (error) => setSaid(problem(error)));
  }, []);

  const work = async (what: () => Promise<Seen>, done: string) => {
    setBusy(true);
    setSaid('');
    try {
      setSeen(await what());
      setSaid(done);
      return true;
    } catch (error) {
      const name = error instanceof Error ? error.name : '';
      setSaid(name === 'NotAllowedError' ? 'Nothing was added.' : name === 'InvalidStateError' ? 'This device is already added.' : problem(error));
    } finally {
      setBusy(false);
    }
  };
  const addKey = () => work(async () => {
    const optionsJSON = await ask<PublicKeyCredentialCreationOptionsJSON>('passkeys/options', 'POST');
    return ask<Seen>('passkeys', 'POST', { response: await startRegistration({ optionsJSON }) });
  }, 'Added. Next time, sign in with it.');
  const change = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (values.get('passcode') !== values.get('again')) return setSaid('The two new passcodes are not the same.');
    if (await work(() => ask<Seen>('passcode', 'POST', { old: values.get('old'), passcode: values.get('passcode') }), 'Your passcode is changed, and every other device is signed out.')) form.reset();
  };

  return (
    <>
      <h1>Who can get in</h1>
      <p className="lead" role="status">{said || 'Only you. Here is everything about it.'}</p>
      <div className="cols">
        <section className="panel">
          <div className="head"><h2>Face ID and fingerprints</h2></div>
          <p>Your face never leaves your device. It only tells this site that it was you.</p>
          <ul className="list">
            {seen?.passkeys.map(({ id, device, since, used }) => (
              <li key={id}><b>{device}</b><span>Added {when(since)}{used && `, used ${when(used)}`}</span>
                <button type="button" disabled={busy} onClick={() => void work(() => ask<Seen>(`passkeys/${id}`, 'DELETE'), `${device} is removed.`)}>Remove</button></li>
            ))}
          </ul>
          {able ? <button type="button" className="gold" disabled={busy} onClick={() => void addKey()}>Add this device</button> : <p className="quiet">This browser can&apos;t do it.</p>}
        </section>
        <section className="panel">
          <div className="head"><h2>Signed in now</h2></div>
          <ul className="list">{seen?.sessions.map(({ device, place, seen: last, here }, i) => <li key={i}><b>{device}</b><span>{here ? 'This device' : `${place}, ${when(last)}`}</span></li>)}</ul>
          {seen && seen.sessions.length > 1 && <button type="button" disabled={busy} onClick={() => void work(() => ask<Seen>('sign-out-others', 'POST'), 'Every other device is signed out.')}>Sign out everywhere else</button>}
        </section>
      </div>
      <div className="cols">
        {seen && <Alerts mailer={seen.mailer} busy={busy} work={work} />}
        <form className="panel" onSubmit={(event) => void change(event)}>
          <div className="head"><h2>Change the passcode</h2></div>
          <input type="text" name="username" defaultValue="owner" autoComplete="username" readOnly hidden />
          <label>Old passcode<input type="password" name="old" required autoComplete="current-password" /></label>
          <label>New passcode, at least 8 letters or numbers<input type="password" name="passcode" required minLength={8} maxLength={200} autoComplete="new-password" /></label>
          <label>The new one again<input type="password" name="again" required autoComplete="new-password" /></label>
          <button type="submit" disabled={busy}>Change it</button>
        </form>
        <section className="panel">
          <div className="head"><h2>Last tries to get in</h2></div>
          <ul className="list">{seen?.signIns.map(({ id, ok, way, device, place, at }) => <li key={id} data-wrong={!ok}><b>{ok ? (way.startsWith('vault') ? 'Opened the vault' : 'Signed in') : 'Wrong try'} with {WAYS[way]}</b><span>{device}, {place}, {when(at)}</span></li>)}</ul>
        </section>
      </div>
    </>
  );
}
