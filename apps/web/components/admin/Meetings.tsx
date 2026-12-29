'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { ask, problem } from '@/lib/admin';

interface Settings { connected: boolean; days: number[]; opens: number; closes: number; minutes: number; zone: string; code: string }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Lets visitors book on the site itself. The owner puts a small script in their own Google account, and it writes to the calendar. */
export function Meetings() {
  const [now, setNow] = useState<Settings>();
  const [said, setSaid] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => void ask<Settings>('booking').then(setNow, (error) => setSaid(problem(error))), []);

  const work = async (what: () => Promise<Settings>, done: string) => {
    setBusy(true);
    setSaid('');
    try {
      setNow(await what());
      setSaid(done);
    } catch (error) {
      setSaid(problem(error));
    }
    setBusy(false);
  };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '');
    const body = { script: text('script') || undefined, days: form.getAll('days').map(Number), opens: minutesOf(text('opens')), closes: minutesOf(text('closes')) || 1440, minutes: Number(text('minutes')), zone: text('zone') };
    void work(() => ask<Settings>('booking', 'PUT', body), now?.connected ? 'Saved.' : 'Connected. Visitors can now book on your site.');
  };
  const copy = () => navigator.clipboard.writeText(now!.code).then(() => setSaid('Copied. Now paste it into the new script.'), () => setSaid('Your browser did not let me copy it.'));

  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <section className="panel" aria-label="Booking on your site">
      <div className="head"><h2>Booking on your site</h2>{now && <span>{now.connected ? 'On' : 'Not connected yet'}</span>}</div>
      <p>{now?.connected ? 'Visitors pick a time in your own design, and the meeting lands in your Google Calendar with a video link.' : 'Connect your Google Calendar once, on a computer. Until then, visitors see Google\'s booking page. Keep the booking link above filled in.'}</p>
      {now && !now.connected && (
        <ol className="how">
          <li><span>Copy the script. It has your secret key in it, so don&apos;t share it.</span><button type="button" onClick={() => void copy()}>Copy the script</button></li>
          <li><span>Open <a href="https://script.google.com/home/projects/create" target="_blank" rel="noreferrer">a new script</a> with the Google account that has your calendar. Delete what is there and paste.</span></li>
          <li><span>On the left, press the plus next to Services. Choose Google Calendar API and press Add. Then press the save button above the code.</span></li>
          <li><span>Press Deploy, then New deployment. Press the gear and choose Web app. Set &ldquo;Execute as&rdquo; to Me and &ldquo;Who has access&rdquo; to Anyone. Press Deploy.</span></li>
          <li><span>Press Authorize access. Google warns that it has not checked this app, because you made it yourself. Press Advanced, then &ldquo;Go to&rdquo; your script, and allow it.</span></li>
          <li><span>Copy the Web app address that ends with /exec and paste it here.</span></li>
        </ol>
      )}
      {now && (
        <form className="fields meet" onSubmit={save} key={String(now.connected)}>
          {!now.connected && <label>Web app address<input type="url" name="script" required maxLength={400} autoComplete="off" placeholder="https://script.google.com/macros/s/.../exec" /></label>}
          <fieldset><legend>Days you take meetings</legend><div className="row">{DAYS.map((day, i) => <label className="check" key={day}><input type="checkbox" name="days" value={i} defaultChecked={now.days.includes(i)} />{day}</label>)}</div></fieldset>
          <div className="row four">
            <label>From<input type="time" name="opens" required defaultValue={clock(now.opens)} /></label>
            <label>Until<input type="time" name="closes" required defaultValue={clock(now.closes)} /></label>
            <label>Meeting length<select name="minutes" defaultValue={now.minutes}>{[15, 30, 45, 60].map((length) => <option key={length} value={length}>{length} minutes</option>)}</select></label>
            <label>Your time zone<select name="zone" defaultValue={now.connected ? now.zone : mine}>{[...new Set([now.zone, mine, ...Intl.supportedValuesOf('timeZone')])].map((zone) => <option key={zone}>{zone}</option>)}</select></label>
          </div>
          <div className="row"><button className="gold" disabled={busy}>{busy ? 'One moment' : now.connected ? 'Save the hours' : 'Connect my calendar'}</button>{now.connected && <button type="button" disabled={busy} onClick={() => void work(() => ask<Settings>('booking', 'DELETE'), 'Off. Visitors see Google\'s booking page again.')}>Turn off</button>}</div>
        </form>
      )}
      <p role="status" className="quiet">{said}</p>
    </section>
  );
}
