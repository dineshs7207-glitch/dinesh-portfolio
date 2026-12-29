'use client';
import { person } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { book, bookingFrame, clockOf, dayOf, freeTimes, Taken, weeksOf, type Booked as Booking, type Free } from '@/lib/booking';
import { Booked } from './Booked';
import { CalendarIcon, CameraIcon, ClockIcon, CloseIcon, GlobeIcon, LeftIcon, OpenIcon } from './icons';
import { Layer } from './Layer';
import type { Point } from './Stage';

/** Booking a meeting without leaving the site. */
export function BookingDialog({ open, from, onClose }: { open: boolean; from?: Point; onClose: () => void }) {
  return (
    <Layer open={open} from={from} onClose={onClose} label="Book a meeting" className="booking">
      <Booker onClose={onClose} />
    </Layer>
  );
}

const PARTS: [string, (hour: number) => boolean][] = [['Morning', (hour) => hour < 12], ['Afternoon', (hour) => hour >= 12 && hour < 17], ['Evening', (hour) => hour >= 17]];

/** His free times in the visitor's own time zone. When his calendar is not connected or does not answer, Google's booking page takes the same place. */
function Booker({ onClose }: { onClose: () => void }) {
  const [free, setFree] = useState<Free | 'none'>();
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [guest, setGuest] = useState({ name: '', email: '', note: '' });
  const [done, setDone] = useState<Booking>();
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState('');
  const id = useRef('');
  const heading = useRef<HTMLHeadingElement>(null);

  const load = async () => {
    const found = await freeTimes();
    setFree(found ?? 'none');
    if (found?.times.length) setDay((now) => (found.times.some((one) => dayOf(new Date(one)) === now) ? now : dayOf(new Date(found.times[0]))));
  };
  useEffect(() => void load(), []);

  const days = useMemo(() => {
    const found = new Map<string, Date[]>();
    if (free && free !== 'none') for (const one of free.times) {
      const at = new Date(one);
      found.set(dayOf(at), [...(found.get(dayOf(at)) ?? []), at]);
    }
    return found;
  }, [free]);

  const pick = (next: string) => {
    setTime(next);
    setWrong('');
    id.current = crypto.randomUUID();
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setWrong('');
    try {
      setDone(await book({ id: id.current, start: time, ...guest }));
    } catch (error) {
      setWrong((error as Error).message);
      if (error instanceof Taken) {
        setTime('');
        await load();
      }
    }
    setBusy(false);
  };

  const view = done ? 'done' : !free ? 'waiting' : free === 'none' ? 'frame' : time ? 'details' : 'times';
  const chosen = time ? new Date(time) : undefined;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').at(-1)!.replace(/_/g, ' ');
  const field = (name: keyof typeof guest) => ({ name, value: guest[name], onChange: ({ target }: { target: { value: string } }) => setGuest((now) => ({ ...now, [name]: target.value })) });

  return (
    <>
      <aside data-view={view}>
        <Image src="/face.jpg" alt="" width={92} height={92} />
        <div>
          <p>{person.name}</p>
          <h2>Book a meeting</h2>
        </div>
        <ul>
          {free && free !== 'none' && <li><ClockIcon />{free.minutes} minutes</li>}
          <li><CameraIcon />Google Meet</li>
          {view !== 'frame' && <li><GlobeIcon />{zone} time</li>}
        </ul>
        {chosen && <p className="chosen" key={time}><span>{chosen.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span><b>{clockOf(chosen)}</b></p>}
      </aside>
      <div className="corner">
        {view === 'frame' && <a className="round" href={person.booking} target="_blank" rel="noreferrer" aria-label="Open the booking page in a new tab" title="Open in a new tab"><OpenIcon /></a>}
        <button type="button" className="round" aria-label="Close booking" onClick={onClose}><CloseIcon /></button>
      </div>
      <div className="booker" data-view={view} key={view}>
        {view === 'waiting' && <><h3>Looking for free times</h3><div className="days ghost" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 7) * 70 + Math.floor(i / 7) * 70}ms` }} />)}</div></>}
        {view === 'frame' && <><p>Opening the calendar. If nothing shows, use the arrow above to open it in a new tab.</p><iframe src={bookingFrame(person.booking)} title="Pick a time to meet" onLoad={({ currentTarget }) => (currentTarget.style.background = '#fff')} /></>}
        {view === 'times' && (days.size ? <Times days={days} day={day} setDay={setDay} pick={pick} wrong={wrong} /> : <><h3>No free times right now</h3><p>Please send an email to <a href={`mailto:${person.email}`}>{person.email}</a>, and we will find one.</p></>)}
        {view === 'details' && (
          <form onSubmit={(event) => void send(event)}>
            <div className="back"><button type="button" className="round" aria-label="Pick another time" onClick={() => setTime('')}><LeftIcon /></button><h3 ref={heading} tabIndex={-1}>Who am I meeting?</h3></div>
            <label>Your name<input {...field('name')} required maxLength={80} autoComplete="name" /></label>
            <label>Your email<input {...field('email')} type="email" required maxLength={200} autoComplete="email" inputMode="email" /></label>
            <label><span>What is it about? <small>You can leave this empty.</small></span><textarea {...field('note')} rows={3} maxLength={1000} /></label>
            <p role="alert" className="wrong">{wrong}</p>
            <button className="btn dark" disabled={busy} data-busy={busy}>{busy ? 'Booking it' : 'Book this time'} <CalendarIcon /></button>
          </form>
        )}
        {done && <Booked booking={done} name={guest.name} email={guest.email} onClose={onClose} />}
      </div>
    </>
  );
}

function Times({ days, day, setDay, pick, wrong }: { days: Map<string, Date[]>; day: string; setDay: (day: string) => void; pick: (time: string) => void; wrong: string }) {
  const free = [...days.values()].flat();
  const weeks = weeksOf(free[0], free.at(-1)!);
  const months = [...new Set([free[0], free.at(-1)!].map((date) => date.toLocaleDateString('en-US', { month: 'long' })))].join(' and ');
  const now = days.get(day) ?? [];
  return (
    <>
      <h3>Pick a day<small>{months}</small></h3>
      <p role="alert" className="wrong">{wrong}</p>
      <div className="days">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => <span key={name} aria-hidden="true">{name}</span>)}
        {weeks.map((date, i) => {
          const key = dayOf(date);
          return (
            <button type="button" key={key} disabled={!days.has(key)} aria-pressed={key === day} aria-label={date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} style={{ animationDelay: `${i * 14}ms` }} onClick={() => setDay(key)}>
              {(date.getDate() === 1 || i === 0) && <small>{date.toLocaleDateString('en-US', { month: 'short' })}</small>}{date.getDate()}
            </button>
          );
        })}
      </div>
      <div className="hours" key={day}>
        {PARTS.map(([name, inside]) => {
          const times = now.filter((time) => inside(time.getHours()));
          return !!times.length && (
            <section key={name} aria-label={name}>
              <h4>{name}</h4>
              <div>{times.map((time, i) => <button type="button" key={time.getTime()} style={{ animationDelay: `${i * 25}ms` }} onClick={() => pick(time.toISOString())}>{clockOf(time)}</button>)}</div>
            </section>
          );
        })}
      </div>
    </>
  );
}
