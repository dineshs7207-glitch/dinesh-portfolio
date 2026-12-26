'use client';
import { useCallback, useEffect, useState } from 'react';
import { plural, problem, report, slug, stay, type Report } from '@/lib/admin';
import { Globe } from './Globe';
import { projectName, reachedName, VisitRow } from './VisitRow';

const REFRESH_MS = 15_000;
const day = (text: string) => new Date(`${text}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short' });

/** Visits a day. Each day can be pointed at, tapped or reached with the arrow keys. */
function Days({ days }: { days: Report['perDay'] }) {
  const [at, setAt] = useState(days.length - 1);
  const shown = days[Math.min(at, days.length - 1)];
  const top = Math.max(4, ...days.map(({ visits }) => visits));
  const x = (i: number) => (days.length > 1 ? (i / (days.length - 1)) * 600 : 300);
  const y = (visits: number) => 170 - (visits / top) * 150;
  const line = days.map(({ visits }, i) => `${x(i)},${y(visits)}`).join(' ');
  return (
    <>
      <div className="head"><h2>Visits a day</h2><span aria-live="polite">{day(shown.day)}: {plural(shown.visits, 'visit')}</span></div>
      <div className="chart" role="slider" tabIndex={0} aria-label="Day" aria-valuemin={1} aria-valuemax={days.length} aria-valuenow={at + 1} aria-valuetext={`${day(shown.day)}: ${plural(shown.visits, 'visit')}`}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setAt(Math.max(0, Math.min(days.length - 1, Math.round(((event.clientX - box.left) / box.width) * (days.length - 1)))));
        }}
        onKeyDown={({ key }) => {
          const by = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
          if (by) setAt((old) => Math.max(0, Math.min(days.length - 1, old + by)));
        }}>
        <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
          {[0, 0.5, 1].map((part) => <line key={part} x1="0" x2="600" y1={y(top * part)} y2={y(top * part)} className="grid" />)}
          <polygon points={`0,170 ${line} 600,170`} className="area" />
          <polyline points={line} className="line" />
          <line x1={x(at)} x2={x(at)} y1="10" y2="170" className="cross" />
        </svg>
        <i style={{ left: `${(x(at) / 600) * 100}%`, top: `${(y(shown.visits) / 180) * 100}%` }} />
      </div>
      <div className="ends"><span>{day(days[0].day)}</span><span>Today</span></div>
    </>
  );
}

function Bars({ items, name = (text: string) => text }: { items: { name: string; visits: number }[]; name?: (text: string) => string }) {
  const most = Math.max(1, ...items.map(({ visits }) => visits));
  return <ul className="bars">{items.map((item) => <li key={item.name}><span>{name(item.name)}</span><i><i style={{ width: `${(item.visits / most) * 100}%` }} /></i><b>{item.visits}</b></li>)}</ul>;
}

function PersonalLink() {
  const [who, setWho] = useState('');
  const [copied, setCopied] = useState('');
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(location.origin), []);
  const link = `${origin}/?to=${slug(who)}`;
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied('Copied. Send it to them.'), () => setCopied('I could not copy it. Select it and copy it by hand.'));
  return (
    <section className="panel">
      <div className="head"><h2>Know who it is</h2></div>
      <p>Make a link for one person or company. When they open it, you see their name here.</p>
      <label>Who is it for?<input value={who} maxLength={40} placeholder="Acme recruiter" onChange={(event) => { setWho(event.target.value); setCopied(''); }} /></label>
      {who.trim() && <><p className="link">{link}</p><button type="button" className="gold" onClick={() => void copy()}>Copy the link</button></>}
      <p className="quiet" role="status">{copied}</p>
    </section>
  );
}

export function Visitors() {
  const [days, setDays] = useState(14);
  const [seen, setSeen] = useState<Report>();
  const [wrong, setWrong] = useState('');
  const [picked, setPicked] = useState<string>();
  const load = useCallback(() => report(days).then((next) => (setSeen(next), setWrong('')), (error) => setWrong(problem(error))), [days]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  if (!seen) return <p className="lead" role="status">{wrong || 'Looking at who came.'}</p>;
  const change = seen.before ? Math.round(((seen.visits - seen.before) / seen.before) * 100) : undefined;
  return (
    <>
      <div className="cols world">
        <section>
          <h1>{seen.here ? `${plural(seen.here, 'person is', 'people are')} here right now` : 'Nobody is here right now'}</h1>
          <p className="lead">{seen.visits ? `${plural(seen.visits, 'visit')} from ${plural(seen.people, 'visitor')} in ${days} days. They stay ${stay(seen.seconds)} on average.` : 'When somebody opens your site, you see them here.'}{change !== undefined && ` That is ${change === 0 ? 'the same as' : `${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than`} the ${days} days before.`}</p>
          {wrong && <p role="alert" className="wrong">{wrong}</p>}
          <div className="tabs" role="group" aria-label="How far back">{[7, 14, 30, 90].map((count) => <button type="button" key={count} aria-pressed={count === days} onClick={() => setDays(count)}>{count} days</button>)}</div>
          <ul className="spots">
            {seen.places.slice(0, 6).map(({ place, visits, here }) => (
              <li key={place}><button type="button" aria-pressed={place === picked} data-here={here} onClick={() => setPicked(place === picked ? undefined : place)}><i /><b>{place}</b><span>{here ? 'here now' : plural(visits, 'visit')}</span></button></li>
            ))}
          </ul>
        </section>
        <Globe places={seen.places} chosen={seen.places.find(({ place }) => place === picked)} />
      </div>
      <div className="cols">
        <section className="panel grow"><Days key={days} days={seen.perDay} /></section>
        <section className="panel">
          <div className="head"><h2>Projects they opened</h2></div>
          {seen.projects.length ? <Bars items={seen.projects} name={projectName} /> : <p className="quiet">None yet in these days.</p>}
        </section>
      </div>
      <div className="cols">
        <section className="panel">
          <div className="head"><h2>Where they came from</h2></div>
          {seen.sources.length ? <Bars items={seen.sources} /> : <p className="quiet">Nothing yet in these days.</p>}
        </section>
        <section className="panel">
          <div className="head"><h2>What they did next</h2></div>
          {seen.reached.length ? <Bars items={seen.reached} name={reachedName} /> : <p className="quiet">Calls, messages, resume and contact taps show up here.</p>}
        </section>
        <PersonalLink />
      </div>
      <section className="panel">
        <div className="head"><h2>Latest visits</h2><span>Press one to see what they did</span></div>
        {seen.latest.length ? <ul className="list">{seen.latest.map((visit) => <VisitRow key={visit.id} visit={visit} />)}</ul> : <p className="quiet">None yet in these days.</p>}
      </section>
      <p className="quiet">Your own visits don&apos;t count while you are signed in. No addresses or cookies are kept, so places are rough. <a href="https://db-ip.com" target="_blank" rel="noreferrer">IP geolocation by DB-IP</a></p>
    </>
  );
}
