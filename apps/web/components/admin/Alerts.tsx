'use client';
import { useState, type FormEvent } from 'react';
import { ask, type Security } from '@/lib/admin';

/** The mailbox the owner is warned from. */
export function Alerts({ mailer, busy, work }: { mailer: Security['mailer']; busy: boolean; work: (what: () => Promise<Security>, done: string) => Promise<boolean | undefined> }) {
  const [editing, setEditing] = useState(false);
  const connect = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { address, secret, to } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (await work(() => ask<Security>('mailer', 'PUT', { address, secret, to: to || address, zone }), `A test email is on its way to ${to || address}.`)) setEditing(false);
  };
  return (
    <section className="panel">
      <div className="head"><h2>Emails when something is wrong</h2></div>
      <p>After more than three wrong passcodes, for the admin or the vault, you get an email at once.</p>
      {mailer && !editing ? <>
        <p className="quiet">From {mailer.address} to {mailer.to}.</p>
        <div className="row"><button type="button" onClick={() => setEditing(true)}>Change</button><button type="button" disabled={busy} onClick={() => void work(() => ask<Security>('mailer', 'DELETE'), 'No more emails.')}>Turn off</button></div>
      </> : (
        <form className="fields" onSubmit={(event) => void connect(event)}>
          <p className="quiet">Use a Gmail account that is only for this. Turn on 2-Step Verification in it, then make an <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">app password</a> and paste it here.</p>
          <label>The Gmail address that sends<input type="email" name="address" required maxLength={200} defaultValue={mailer?.address} autoComplete="off" placeholder="my.alerts@gmail.com" /></label>
          <label>Its app password<input type="password" name="secret" required minLength={8} maxLength={100} autoComplete="off" /></label>
          <label>Send to<input type="email" name="to" maxLength={200} defaultValue={mailer?.to} autoComplete="email" placeholder="The email you read" /></label>
          <div className="row"><button className="gold" disabled={busy}>Connect and send a test</button>{mailer && <button type="button" onClick={() => setEditing(false)}>Cancel</button>}</div>
        </form>
      )}
    </section>
  );
}
