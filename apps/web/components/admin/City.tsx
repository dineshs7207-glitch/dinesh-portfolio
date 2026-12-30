'use client';
import { person } from '@portfolio/profile';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { ask, plural, problem, report, type Report, type Security } from '@/lib/admin';
import { GARAGE, HANGAR, POLICE } from '@/lib/city/kinds';
import { cityNames, lots, placeName, type Own, type Quarters } from '@/lib/city/map';
import type { Ad } from '@/lib/city/screens';
import { CitySound } from '@/lib/city/sound';
import type { Place, Sight, World } from '@/lib/city/world';
import type { Weather } from '@/lib/office/sky';
import { spot, WEATHER } from '@/lib/spot';
import { useZiva } from './ZivaCorner';

type Panel = 'places' | 'garage' | 'hangar' | 'offices' | 'ads' | 'reports';
interface Mine { offices: Own[]; ads: (Ad & { id: string })[] }
const PANELS: [Panel, string][] = [['places', 'Places'], ['garage', 'Garage'], ['hangar', 'Hangar'], ['offices', 'Offices'], ['ads', 'Screens'], ['reports', 'Reports']];
const KINDS = ['YouTube', 'Instagram', 'LinkedIn', 'X', 'Business', 'Studio'];
const TONES: [string, string][] = [['#4f6cf0', 'Blue'], ['#e0506c', 'Rose'], ['#8f72ee', 'Lilac'], ['#f0a840', 'Gold'], ['#3fae92', 'Mint'], ['#262040', 'Night']];
const QUARTERS = (['newyork', ...cityNames] as Quarters[]).sort((a, b) => (a === 'newyork' ? -1 : b === 'newyork' ? 1 : placeName(a).localeCompare(placeName(b))));
/** These have a page of their own later. Until then they say so. */
const SOCIAL = ['yt', 'yt2', 'ig', 'li', 'x'];
const ROOMS: [string, string][] = [['/admin/today', 'Today'], ['/admin/portfolio', 'Portfolio'], ['/admin/visitors', 'Visitors'], ['/admin/office', 'Team'], ['/admin/computers', 'Computers'], ['/admin/vault', 'Vault'], ['/admin/security', 'Security']];
const HELI = HANGAR[0][0];
const FLIES = new Set(HANGAR.map(([name]) => name));
const clock = (hour: number) => `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
const SKIES = { sunny: 'Sunny', rain: 'Rain', storm: 'Storm', snow: 'Snow' };
const DOING = { walks: 'on the way to check', checks: 'checking', repairs: 'workers are repairing' };
const free = (quarter: Quarters, own: Own[]) => {
  const taken = new Set(own.filter((one) => one.quarter === quarter).map(({ slot }) => slot));
  return lots(quarter).findIndex((_, slot) => !taken.has(slot));
};
/** Saving data, or the 3D picture was switched off here before. */
const RESTS = 'city-rests';

export function City() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const signs = useRef<HTMLDivElement>(null);
  const world = useRef<World>(null);
  const sound = useRef<CitySound>(null);
  const { going } = useZiva();
  const went = useRef(0);
  const [rests, setRests] = useState<boolean>();
  const [part, setPart] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sight, setSight] = useState<Sight>();
  const [panel, setPanel] = useState<Panel>();
  const [picked, setPicked] = useState<Place>();
  const [mine, setMine] = useState<Mine>({ offices: [], ads: [] });
  const [visits, setVisits] = useState<Report>();
  const [security, setSecurity] = useState<Security>();
  const [weather, setWeather] = useState<Weather>();
  const [noSky, setNoSky] = useState(false);
  const [time, setTime] = useState('');
  const [quick, setQuick] = useState(false);
  const [loud, setLoud] = useState(false);
  const [guards, setGuards] = useState(true);
  const [wrong, setWrong] = useState('');
  const [find, setFind] = useState('');
  const [rounds, setRounds] = useState<World['rounds']>([]);
  const [facts, setFacts] = useState<World['facts']>();

  useEffect(() => {
    queueMicrotask(() => {
      const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
      setRests(localStorage.getItem(RESTS) === 'yes' || (!!connection?.saveData && localStorage.getItem(RESTS) !== 'no'));
    });
    ask<Mine>('city').then(setMine).catch((error) => setWrong(problem(error)));
    report(7).then(setVisits).catch(() => undefined);
    ask<Security>('security').then(setSecurity).catch(() => undefined);
    const sky = async () => {
      const answer = await ask<{ weather: Weather | null }>(`office/weather${await spot()}`).catch(() => undefined);
      if (answer?.weather) setWeather(answer.weather); else setNoSky(true);
    };
    void sky();
    const often = setInterval(() => !document.hidden && void sky(), WEATHER);
    return () => clearInterval(often);
  }, []);

  useEffect(() => {
    if (rests !== false) return;
    let gone = false;
    let made: World | undefined;
    sound.current = new CitySound();
    void import('@/lib/city/world').then(({ World: Made }) => {
      if (gone || !canvas.current || !signs.current) return;
      made = world.current = new Made(canvas.current, signs.current, {
        sight: setSight, loading: setPart, ready: () => setReady(true), failed: () => setFailed(true),
        pick: (place) => { setPicked(place); setPanel(undefined); }, ride: (name) => world.current?.take(name),
      });
    }).catch(() => gone || setFailed(true));
    const tick = setInterval(() => {
      if (!made) return;
      const { facts: now, clock: hour, mode } = made;
      setTime(clock(hour));
      sound.current?.hear(mode === 'street' ? 1 : mode === 'globe' ? 0 : Math.max(0, 1 - now.far / 160), hour);
      setRounds(made.rounds);
      setFacts(now);
    }, 1000);
    return () => {
      gone = true;
      clearInterval(tick);
      made?.dispose();
      sound.current?.dispose();
      world.current = null;
      setReady(false);
      setPart(0);
    };
  }, [rests]);
  useEffect(() => { if (ready) world.current?.setOwn(mine.offices); }, [ready, mine.offices]);
  useEffect(() => { if (ready) world.current?.setAds(mine.ads); }, [ready, mine.ads]);
  useEffect(() => { if (ready && weather) world.current?.setWeather(weather); }, [ready, weather]);

  const to = useCallback((id: string, then?: () => void) => {
    const it = world.current;
    if (!it) return;
    const place = it.list.find((one) => one.id === id);
    setPanel(undefined);
    if (it.go(id, false, then)) setPicked(place);
  }, []);
  const drive = useCallback((name: string) => {
    world.current?.take(name);
    setPanel(undefined);
    setPicked(undefined);
    canvas.current?.focus();
  }, []);
  // Ziva takes the owner there. What was asked long ago is not done now.
  useEffect(() => {
    if (!ready || !going || going.at === went.current || Date.now() - going.at > 60_000) return;
    went.current = going.at;
    queueMicrotask(() => {
      const { place } = going;
      if (!place) return;
      if (place === 'planet') world.current?.planet();
      else if (place === 'helicopter') drive(HELI);
      else if (place === 'plane') drive('private-business-jet');
      else if (place === 'drive') drive(GARAGE[1][0]);
      else if (place === 'walk') world.current?.walk();
      else if (place === 'garage') to('home', () => setPanel('garage'));
      else to(place);
    });
  }, [ready, going, to, drive]);

  const change = async (path: string, method: 'POST' | 'DELETE', body?: object) => {
    setWrong('');
    try {
      setMine(await ask<Mine>(path, method, body));
      return true;
    } catch (error) {
      setWrong(problem(error));
      return false;
    }
  };
  const open = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const quarter = form.get('quarter') as Quarters;
    const slot = free(quarter, mine.offices);
    if (slot < 0) return setWrong(`${placeName(quarter)} is full. Choose another city.`);
    const id = crypto.randomUUID();
    if (await change('city/offices', 'POST', { id, name: form.get('name'), kind: form.get('kind'), quarter, slot })) setTimeout(() => to(`own-${id}`), 60);
  };
  const show = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await change('city/ads', 'POST', { id: crypto.randomUUID(), title: data.get('title'), line: data.get('line'), tone: data.get('tone') })) form.reset();
  };
  const rest = (yes: boolean) => {
    localStorage.setItem(RESTS, yes ? 'yes' : 'no');
    setFailed(false);
    setRests(yes);
  };
  const steer = (event: PointerEvent<HTMLDivElement>, done = false) => {
    const it = world.current;
    if (!it) return;
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = done ? [0, 0] : [(event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2];
    const far = Math.max(1, Math.hypot(x, y));
    Object.assign(it.stick, { x: x / far, y: y / far });
    event.currentTarget.style.setProperty('--x', `${(x / far) * 34}px`);
    event.currentTarget.style.setProperty('--y', `${(-y / far) * 34}px`);
  };
  const lift = (way: number) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => { event.currentTarget.setPointerCapture(event.pointerId); if (world.current) world.current.lift = way; },
    onPointerUp: () => { if (world.current) world.current.lift = 0; }, onPointerCancel: () => { if (world.current) world.current.lift = 0; },
  });

  const mode = sight?.mode ?? 'above';
  const riding = sight?.riding;
  const own = picked?.own;
  const flying = !!riding && FLIES.has(riding);
  const at = picked?.kind === 'inspector' ? rounds.find(({ city }) => city === picked.city) : undefined;
  const list = ready ? (world.current?.list ?? []).filter(({ kind, name, note }) => (find.trim() ? `${name} ${note ?? ''}`.toLowerCase().includes(find.trim().toLowerCase()) : kind !== 'shop' && kind !== 'inspector')).slice(0, 60) : [];
  const first = person.name.split(' ')[0];
  const asleep = rests || failed;

  return (
    <div className="metro" data-mode={mode} data-ready={ready} data-panel={!!panel}>
      {!asleep && <canvas ref={canvas} tabIndex={0} aria-label="Your city. Drag to move, scroll to zoom, arrow keys to walk." />}
      {!asleep && <div className="signs" ref={signs} />}
      {!ready && !asleep && <div className="waking" role="status"><p>Waking the city up</p><i><i style={{ width: `${Math.max(4, part * 100)}%` }} /></i></div>}
      {asleep && (
        <section className="glass resting">
          <h2>{failed ? 'The city could not be drawn here.' : 'The city is resting.'}</h2>
          <p>{failed ? 'This browser stopped the 3D picture. Everything else works as always.' : 'It loads about 8 MB at first, more as you look around, and draws in 3D. Everything else works without it.'}</p>
          <button type="button" onClick={() => rest(false)}>{failed ? 'Try again' : 'Wake the city'}</button>
        </section>
      )}

      <section className="glass greeting">
        <h1>Hello {first}.</h1>
        <p role="status">{!visits ? 'Looking at your site.' : `${visits.here ? `${plural(visits.here, 'person is', 'people are')} on your site now. ` : ''}${visits.today ? `${plural(visits.today, 'visit')} today.` : 'No visits yet today.'}`}</p>
        <dl>
          <div><dt>Revenue</dt><dd>Nothing recorded yet</dd></div>
          <div><dt>{time || 'Now'}</dt><dd>{weather ? `${weather.degrees}°C, ${SKIES[weather.sky].toLowerCase()}` : noSky ? 'Weather not available' : 'Checking the weather'}</dd></div>
        </dl>
        {security && !security.passkeys.length && <p className="tip-line">Sign in with your face next time. <Link href="/admin/security">Set it up</Link></p>}
      </section>

      {(picked || riding || mode === 'inside' || mode === 'street') && !panel && !asleep && (
        <section className="glass place" aria-label="Where you are">
          {riding ? (
            <>
              <h2>{[...GARAGE, ...HANGAR].find(([name]) => name === riding)?.[1] ?? 'On the way'}</h2>
              <p>{flying ? 'Arrows or the round pad to steer. R and F, or Up and Down, for the height.' : 'Arrows or the round pad to steer. Scroll in to sit at the wheel.'}</p>
              <div className="acts"><button type="button" onClick={() => world.current?.park()}>{flying ? 'Land and get out' : 'Get out'}</button><button type="button" onClick={() => world.current?.rise()}>Back above</button></div>
            </>
          ) : mode === 'inside' ? (
            <>
              <h2>{picked?.name ?? 'Inside'}</h2>
              <p>{sight?.view === 'straight' ? 'You are standing in it. Walk with the arrows or the round pad.' : 'Seen from above. Look straight ahead to walk through it.'}</p>
              {picked?.id === 'hq' && <nav className="doors" aria-label="Rooms of the headquarters">{ROOMS.map(([href, name]) => <Link key={href} href={href}>{name}</Link>)}</nav>}
              <div className="acts"><button type="button" onClick={() => world.current?.look(sight?.view === 'straight' ? 'above' : 'straight')}>{sight?.view === 'straight' ? 'From above' : 'Straight view'}</button><button type="button" onClick={() => world.current?.leave()}>Go outside</button></div>
            </>
          ) : picked && mode !== 'street' ? (
            <>
              <h2>{picked.name}</h2>
              <p>{at ? `${DOING[at.state]}${at.state === 'repairs' ? ' at' : ''} ${at.about}. Reports to you.`.replace(/^./, (letter) => letter.toUpperCase()) : picked.note}</p>
              {SOCIAL.includes(picked.id) && <p className="quiet">Not connected yet. Its real numbers come here once your account is.</p>}
              {picked.kind === 'city' && picked.id in POLICE && <p className="quiet">Inspector {POLICE[picked.id].inspector}. Police: {POLICE[picked.id].chief}.</p>}
              <div className="acts">
                <button type="button" onClick={() => to(picked.id)}>Fly there</button>
                {picked.room && <button type="button" onClick={() => { setPanel(undefined); void world.current?.enter(picked.id); }}>Go inside</button>}
                <button type="button" onClick={() => { world.current?.walk(picked.x, picked.y - 7); canvas.current?.focus(); }}>Walk there</button>
                {picked.id === 'home' && <button type="button" onClick={() => setPanel('garage')}>Garage</button>}
                {picked.id === 'airport' && <button type="button" onClick={() => setPanel('hangar')}>Hangar</button>}
                {own && <button type="button" onClick={() => void change(`city/offices/${own.id}`, 'DELETE').then((done) => done && setPicked(undefined))}>Close this office</button>}
              </div>
            </>
          ) : <><h2>{sight?.near}</h2><p>On foot. Walk with the arrows or the round pad, and drag to look around.</p></>}
          {!riding && mode === 'above' && <button type="button" className="shut" aria-label="Close" onClick={() => setPicked(undefined)}><i data-icon="close" /></button>}
          {wrong && <p className="wrong" role="alert">{wrong}</p>}
        </section>
      )}

      {panel && (
        <section className="glass sheet" aria-label={PANELS.find(([id]) => id === panel)?.[1]}>
          <button type="button" className="shut" aria-label="Close" onClick={() => setPanel(undefined)}><i data-icon="close" /></button>
          {panel === 'places' && (
            <>
              <h2>Where to?</h2>
              <label>Find a place<input type="search" value={find} onChange={(event) => setFind(event.target.value)} placeholder="Tokyo, temple, beach" /></label>
              <ul className="choices">{list.map((place) => <li key={place.id}><button type="button" onClick={() => to(place.id)}><b>{place.name}</b><small>{place.note}</small></button></li>)}</ul>
              {!list.length && <p>{ready ? 'Nothing here goes by that name.' : 'The city has to be awake for this.'}</p>}
            </>
          )}
          {(panel === 'garage' || panel === 'hangar') && (
            <>
              <h2>{panel === 'garage' ? 'Your garage' : 'Your hangar'}</h2>
              <p>{panel === 'garage' ? 'Choose one and drive off.' : 'The helicopter waits on your roof, the planes on the runway.'}</p>
              <ul className="choices">{(panel === 'garage' ? GARAGE : HANGAR).map(([name, label]) => <li key={name}><button type="button" disabled={!ready} onClick={() => drive(name)}><b>{label}</b></button></li>)}</ul>
              {panel === 'garage' && <label className="check"><input type="checkbox" checked={guards} onChange={(event) => { setGuards(event.target.checked); if (world.current) world.current.convoy = event.target.checked; }} />Bodyguards and convoy come along</label>}
            </>
          )}
          {panel === 'offices' && (
            <>
              <h2>Open an office</h2>
              <form onSubmit={(event) => void open(event)}>
                <label>Name<input name="name" required maxLength={40} placeholder="My Tokyo channel" /></label>
                <label>What for<select name="kind">{KINDS.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
                <label>In which city<select name="quarter" defaultValue={sight?.city ?? 'newyork'}>{QUARTERS.map((id) => <option key={id} value={id}>{placeName(id)}</option>)}</select></label>
                <button type="submit">Build it</button>
              </form>
              {!!mine.offices.length && <ul className="choices">{mine.offices.map((office) => <li key={office.id}><button type="button" disabled={!ready} onClick={() => to(`own-${office.id}`)}><b>{office.name}</b><small>{office.kind} in {placeName(office.quarter)}</small></button></li>)}</ul>}
            </>
          )}
          {panel === 'ads' && (
            <>
              <h2>On the screens</h2>
              <p>Your words run on every screen, hologram and plane banner in the world.</p>
              <form onSubmit={(event) => void show(event)}>
                <label>Large line<input name="title" required maxLength={24} /></label>
                <label>Small line<input name="line" required maxLength={44} /></label>
                <label>Colour<select name="tone">{TONES.map(([tone, name]) => <option key={tone} value={tone}>{name}</option>)}</select></label>
                <button type="submit">Show it</button>
              </form>
              <ul className="choices">{mine.ads.map((ad) => <li key={ad.id} className="line"><span><b>{ad.title}</b><small>{ad.line}</small></span><button type="button" onClick={() => void change(`city/ads/${ad.id}`, 'DELETE')}>Take down</button></li>)}</ul>
            </>
          )}
          {panel === 'reports' && (
            <>
              <h2>Everyone reports to you</h2>
              <h3>Measured just now</h3>
              <dl>
                <div><dt>The world</dt><dd>{failed ? 'Stopped' : ready ? 'Loaded and running' : rests ? 'Resting' : 'Loading'}</dd></div>
                <div><dt>One picture takes</dt><dd>{facts && facts.ms ? `${facts.ms} ms` : 'Not measured yet'}</dd></div>
                <div><dt>Sharpness</dt><dd>{facts ? `${Math.round(facts.quality * 100)}%` : 'Not measured yet'}</dd></div>
              </dl>
              <h3>The inspectors</h3>
              <p>They are part of the life of the city. What they repair is play, the three lines above are real.</p>
              <ul className="choices">{rounds.map(({ city, state, about }) => <li key={city}><button type="button" onClick={() => to(`inspector-${city}`)}><b>{POLICE[city].inspector}, {placeName(city)}</b><small>{DOING[state]}{state === 'repairs' ? ' at' : ''} {about}</small></button></li>)}</ul>
            </>
          )}
          {wrong && <p className="wrong" role="alert">{wrong}</p>}
        </section>
      )}

      {(mode === 'street' || (mode === 'inside' && sight?.view === 'straight')) && !panel && (
        <div className="pads">
          <div className="stick" aria-hidden="true" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); steer(event); }} onPointerMove={(event) => event.buttons && steer(event)} onPointerUp={(event) => steer(event, true)} onPointerCancel={(event) => steer(event, true)}><i /></div>
          {flying && <div className="lifts"><button type="button" {...lift(1)}>Up</button><button type="button" {...lift(-1)}>Down</button></div>}
        </div>
      )}

      {!asleep && (
        <div className="glass ways" role="group" aria-label="How near">
          <button type="button" disabled={!ready} aria-pressed={mode === 'globe'} onClick={() => world.current?.planet()}>Planet</button>
          <button type="button" disabled={!ready} aria-pressed={mode === 'above'} onClick={() => mode !== 'above' && world.current?.rise()}>City</button>
          <button type="button" disabled={!ready} aria-pressed={mode === 'street' && !riding} onClick={() => { if (mode === 'inside') world.current?.leave(); if (mode === 'globe') world.current?.rise(); world.current?.walk(); canvas.current?.focus(); }}>Street</button>
          <button type="button" disabled={!ready} aria-label="Closer" onClick={() => world.current?.zoom(0.7)}><i data-icon="more" /></button>
          <button type="button" disabled={!ready} aria-label="Further away" onClick={() => world.current?.zoom(1.45)}><i data-icon="less" /></button>
        </div>
      )}
      <div className="glass tools" role="group" aria-label="The city">
        {PANELS.map(([id, name]) => <button key={id} type="button" aria-pressed={panel === id} onClick={() => { setWrong(''); setPanel(panel === id ? undefined : id); }}>{name}</button>)}
        <button type="button" disabled={!ready} aria-pressed={quick} title="A whole day in twelve minutes" onClick={() => { const it = world.current; if (!it) return; if (quick) it.realTime(); else it.quick = true; setQuick(!quick); }}>{quick ? 'Real time' : 'Fast day'}</button>
        <button type="button" disabled={!ready} aria-pressed={loud} onClick={() => void sound.current?.toggle().then(setLoud)}>{loud ? 'Sound on' : 'Sound off'}</button>
        <button type="button" onClick={() => rest(!asleep)}>{asleep ? 'Wake' : 'Rest'}</button>
      </div>
      {weather && <p className="credit">Weather from <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>}
    </div>
  );
}
