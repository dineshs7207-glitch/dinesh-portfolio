'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ask, plural, problem, when } from '@/lib/admin';
import { Office as Building, people, rooms, type BotState, type Note } from '@/lib/office/scene';
import type { Weather } from '@/lib/office/sky';
import { BLOCKED, createRecognition, NO_SPEECH, settled, transcript, type Recognition } from '@/lib/recognition';
import { nameOf, ziva } from '@/lib/ziva';
import { Dress, loadWear } from './Dress';
import { Team } from './Team';
import { listener, useZiva } from './ZivaCorner';

interface Need { id: string; bot: string; what: string; why: string; state: string; at: string }
interface Seen { bots: BotState[]; needs: Need[]; decided: Need[] }
interface Said { by: 'you' | 'bot'; text: string }

const zone = () => `zone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`;
const NAMES: Record<string, string> = Object.fromEntries(people.map(({ name }) => [name.toLowerCase(), name]));
const RESULT: Record<string, string> = { yes: 'Done', no: 'You said no', failed: 'It did not work' };
const FRESH = 30_000;
const WEATHER = 15 * 60_000;

/** Where this device is, if its owner lets the browser tell. It goes to our own server, and is not kept. */
const spot = () => new Promise<string>((resolve) => {
  if (!navigator.geolocation) return resolve('');
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve(`?lat=${coords.latitude.toFixed(1)}&lon=${coords.longitude.toFixed(1)}`), () => resolve(''), { timeout: 20_000, maximumAge: WEATHER });
});

export function Office() {
  const now = useZiva();
  const { doing, saying, speaker, hearing: heard, messages, meeting } = now;
  const inMeeting = meeting !== undefined;
  const [order, setOrder] = useState('');
  const [seen, setSeen] = useState<Seen>();
  const [wrong, setWrong] = useState('');
  const [news, setNews] = useState('Everybody is waking up.');
  const [notes, setNotes] = useState<(Note & { id: number })[]>([]);
  const [weather, setWeather] = useState<Weather>();
  const [bot, setBot] = useState<number>();
  const [room, setRoom] = useState('');
  const [where, setWhere] = useState({ place: '', doing: '' });
  const [talks, setTalks] = useState<Record<number, Said[]>>({});
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [hearing, setHearing] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const building = useRef<Building>(null);
  const mic = useRef<Recognition>(null);
  const log = useRef<HTMLOListElement>(null);
  const brought = useRef(new Set<string>());

  const take = useCallback((now: Seen) => {
    setSeen(now);
    setWrong('');
    building.current?.know(now.bots);
    for (const { id, bot: from } of now.needs) {
      if (brought.current.has(id)) continue;
      brought.current.add(id);
      building.current?.needs(from);
    }
  }, []);
  const look = useCallback(() => ask<Seen>(`office?${zone()}`).then(take, (error) => setWrong(problem(error))), [take]);

  const pick = useCallback((i: number) => {
    setBot(i);
    setRoom('');
    building.current?.look({ bot: i });
    building.current?.greet(i);
  }, []);
  const enter = useCallback((name: string) => {
    setBot(undefined);
    setRoom(name);
    building.current?.look(name ? { room: name } : 'all');
  }, []);

  useEffect(() => {
    loadWear();
    let count = 0;
    const office = new Building(canvas.current!, {
      note: (note) => setNotes((old) => [{ ...note, id: ++count }, ...old].slice(0, 5)),
      news: setNews, picked: pick, entered: enter, moved: (_, place, doing) => setWhere({ place, doing }),
    });
    building.current = office;
    void look();
    const sky = async () => {
      const at = await spot();
      if (building.current !== office) return;
      const answer = await ask<{ weather: Weather | null }>(`office/weather${at}`).catch(() => undefined);
      if (building.current !== office || !answer?.weather) return;
      office.setWeather(answer.weather);
      setWeather(answer.weather);
    };
    void sky();
    const facts = setInterval(() => !document.hidden && void look(), FRESH);
    const skies = setInterval(() => !document.hidden && void sky(), WEATHER);
    return () => {
      clearInterval(facts);
      clearInterval(skies);
      office.close();
      building.current = null;
      mic.current?.abort();
    };
  }, [enter, look, pick]);
  useEffect(() => {
    if (inMeeting) {
      enter('Meeting room');
      building.current?.assemble();
      const cover = () => {
        const panel = canvas.current!.parentElement!.querySelector<HTMLElement>('.meeting');
        if (building.current) building.current.covered = panel && getComputedStyle(panel).position === 'absolute' ? panel.offsetWidth + 14 : 0;
      };
      cover();
      canvas.current!.parentElement!.scrollIntoView({ block: 'start' });
      window.addEventListener('resize', cover);
      return () => {
        window.removeEventListener('resize', cover);
        if (building.current) building.current.covered = 0;
        building.current?.dismiss();
        building.current?.look('all');
        setRoom('');
      };
    }
  }, [inMeeting, enter]);
  useEffect(() => {
    if (saying) building.current?.speaks(speaker ?? 'ziva', saying);
  }, [saying, speaker]);
  useEffect(() => {
    if (inMeeting) log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [inMeeting, messages, heard]);
  const talk = bot === undefined ? [] : (talks[bot] ?? []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight }); // newer browsers return a promise here
  }, [talk.length, busy]);

  const add = (to: number, one: Said) => setTalks((all) => ({ ...all, [to]: [...(all[to] ?? []), one].slice(-30) }));
  const tell = async (line: string) => {
    if (bot === undefined || !line.trim() || busy) return;
    setText('');
    setBusy(true);
    add(bot, { by: 'you', text: line.trim() });
    building.current?.listen(bot);
    try {
      const { say, asked } = await ask<{ say: string; asked: boolean }>('office/ask', 'POST', { bot: people[bot]!.name.toLowerCase(), text: line.trim(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      add(bot, { by: 'bot', text: say });
      building.current?.answer(bot, say);
      if (asked) await look();
    } catch (error) {
      add(bot, { by: 'bot', text: problem(error) });
    }
    setBusy(false);
  };
  const speak = () => {
    if (mic.current) return mic.current.stop();
    const ears = createRecognition(false);
    if (!ears) return setWrong(NO_SPEECH);
    if (ziva.read().doing === 'listening') ziva.tap(); // one at a time
    ziva.hush(true);
    mic.current = ears;
    let heard = '';
    ears.onresult = ({ results }) => {
      heard = transcript(results);
      setText(heard);
      if (settled(results)) ears.stop();
    };
    ears.onerror = ({ error }) => error === 'not-allowed' && setWrong(BLOCKED);
    ears.onend = () => {
      mic.current = null;
      setHearing(false);
      ziva.hush(false);
      if (heard) void tell(heard);
    };
    setHearing(true);
    ears.start();
  };
  const decide = async ({ id, bot: from }: Need, yes: boolean) => {
    setBusy(true);
    try {
      take(await ask<Seen>(`office/needs/${id}?${zone()}`, 'POST', { yes }));
      building.current?.decided(from, yes);
    } catch (error) {
      await look();
      setWrong(problem(error));
    }
    setBusy(false);
  };

  const needs = seen?.needs ?? [];
  const picked = bot === undefined ? undefined : people[bot]!;
  const state = bot === undefined ? undefined : seen?.bots[bot];
  return (
    <>
      <div className="office-top">
        <div><h1>{needs.length ? `${needs.length === 1 ? 'One thing needs' : `${needs.length} things need`} your yes` : 'Nothing waits for you'}</h1>
          <p className="lead" role="status" data-wrong={!!wrong}>{wrong || news}</p></div>
        <div className="row">
          <button type="button" onClick={() => building.current?.round()}>Ziva, check on everyone</button>
          <button type="button" className={inMeeting ? '' : 'gold'} onClick={() => void ziva.tell(inMeeting ? 'End the meeting' : 'Call a meeting', !inMeeting)}>{inMeeting ? 'End the meeting' : 'Call a meeting'}</button>
          <button type="button" onClick={() => building.current?.coffee()}>Coffee break</button>
        </div>
      </div>

      <div className="find">
        <div className="tabs" role="group" aria-label="Find a bot">{people.map(({ name }, i) => <button key={name} type="button" aria-pressed={bot === i} onClick={() => (bot === i ? enter('') : pick(i))}>{name}</button>)}</div>
        <select aria-label="Go to a room" value={room} onChange={(event) => enter(event.target.value)}>
          <option value="">The whole office</option>
          {rooms.map(([name]) => <option key={name}>{name}</option>)}
        </select>
      </div>

      <div className="building" data-talking={!!picked || inMeeting}>
        <canvas ref={canvas} role="img" aria-label="The office, with Ziva and the nine bots at work. The buttons above find each of them."
          onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); building.current?.down(event.clientX, event.clientY); }}
          onPointerMove={(event) => building.current?.move(event.clientX, event.clientY)}
          onPointerUp={(event) => building.current?.up(event.clientX, event.clientY)} onPointerCancel={() => building.current?.up()} />
        {inMeeting && !picked && (
          <section className="panel chat meeting" aria-label="The meeting">
            <div className="head"><h2>Team meeting</h2><button type="button" onClick={() => void ziva.tell('End the meeting')}>End</button></div>
            <ol className="log" ref={log} tabIndex={0} aria-label="What was said in the meeting">
              {messages.slice(meeting).map(({ role, content, who }, i) => <li key={i} data-who={role}><span className="who" style={{ color: people.find(({ name }) => name.toLowerCase() === who)?.color }}>{role === 'user' ? 'You' : nameOf(who ?? 'ziva')}</span>{content}</li>)}
              {heard && <li data-who="user" data-now="true"><span className="who">You</span>{heard}</li>}
            </ol>
            <p className="quiet" role="status">{now.problem || (doing === 'listening' ? listener(now) : doing === 'thinking' ? 'They are thinking…' : doing === 'talking' ? `${nameOf(speaker ?? 'ziva')} is talking.` : 'Ask them something, or give them work.')}</p>
            <form className="ask" onSubmit={(event: FormEvent) => { event.preventDefault(); void ziva.tell(order); setOrder(''); }}>
              <button type="button" className="small" aria-label={doing === 'listening' ? 'Stop listening' : doing === 'quiet' ? 'Speak to the team' : 'Stop them'} aria-pressed={doing === 'listening'} onClick={() => ziva.tap()}><i data-icon="mic" /></button>
              <input aria-label="Write to the team" placeholder="Say something to all" value={order} maxLength={1000} autoComplete="off" onChange={(event) => setOrder(event.target.value)} />
              <button className="gold" disabled={!order.trim()}>Send</button>
            </form>
          </section>
        )}
        {picked && (
          <section className="panel chat" aria-label={`Talk to ${picked.name}`}>
            <div className="head"><h2 style={{ color: picked.color }}>{picked.name}</h2><button type="button" className="small" aria-label="Close" onClick={() => enter('')}><i data-icon="close" /></button></div>
            <p className="quiet">{where.place}{where.doing && `. ${where.doing}.`}</p>
            <ol className="log" ref={log} tabIndex={0} aria-label="What was said">
              {state && <li><span className="who">{picked.name}</span>{state.fact}</li>}
              {talk.map((one, i) => <li key={i} data-who={one.by === 'you' ? 'user' : 'assistant'}><span className="who">{one.by === 'you' ? 'You' : picked.name}</span>{one.text}</li>)}
              {busy && <li className="quiet">{picked.name} is thinking…</li>}
            </ol>
            <form className="ask" onSubmit={(event: FormEvent) => { event.preventDefault(); void tell(text); }}>
              <button type="button" className="small" aria-label={hearing ? 'Stop listening' : `Speak to ${picked.name}`} aria-pressed={hearing} onClick={speak}><i data-icon="mic" /></button>
              <input aria-label={`Write to ${picked.name}`} placeholder={hearing ? 'Listening…' : 'Say something'} value={text} maxLength={400} autoComplete="off" onChange={(event) => setText(event.target.value)} />
              <button className="gold" disabled={busy || !text.trim()}>Send</button>
            </form>
          </section>
        )}
      </div>
      {weather && <p className="quiet credit">{weather.degrees}°C outside{weather.exact ? '' : ', roughly where your internet connection is'}. Weather from <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>.</p>}

      <div className="cols">
        <section className="panel">
          <div className="head"><h2>Needs your yes</h2></div>
          {!needs.length && <p className="quiet">Nothing right now. The bots ask before they delete something or change your site.</p>}
          <ul className="list">{needs.map((need) => (
            <li key={need.id}><b>{need.what}</b><span>{NAMES[need.bot]} asks. {need.why}</span>
              <div className="row"><button type="button" className="gold" disabled={busy} onClick={() => void decide(need, true)}>Yes, do it</button><button type="button" disabled={busy} onClick={() => void decide(need, false)}>No</button></div></li>
          ))}</ul>
          {!!seen?.decided.length && <><h2>Decided</h2><ul className="list">{seen.decided.map(({ id, bot: from, what, state: how, at }) => <li key={id} data-wrong={how === 'failed'}><b>{what}</b><span>{RESULT[how]}, {when(at)}. {NAMES[from]} asked.</span></li>)}</ul></>}
        </section>
        <section className="panel">
          <div className="head"><h2>What they say and think</h2></div>
          {!notes.length && <p className="quiet">Quiet so far. That never lasts.</p>}
          <ol className="list notes">{notes.map(({ id, who, kind, text: words, color }) => <li key={id}><span><b style={{ color }}>{who}</b> {kind}</span>{words}</li>)}</ol>
        </section>
      </div>
      <section className="panel">
        <div className="head"><h2>What they do</h2><span>{plural(seen?.bots.filter(({ connected }) => connected).length ?? 0, 'bot')} connected</span></div>
        <ul className="list jobs">{seen?.bots.map(({ name, job, short }) => <li key={name}><b>{NAMES[name]}</b><span>{job}</span>{short}</li>)}</ul>
      </section>
      <Team />
      <Dress key={bot ?? 0} bot={bot ?? 0} />
    </>
  );
}
