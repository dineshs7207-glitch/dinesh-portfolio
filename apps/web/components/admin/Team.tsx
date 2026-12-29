'use client';
import { nameOf, ziva } from '@/lib/ziva';
import { useZiva } from './ZivaCorner';

const STATE = { waiting: 'Waiting for its turn', running: 'Working on it', done: 'Done', failed: 'Came back without it' };

/** The jobs Ziva gave to her bots, with what they brought back. */
export function Team() {
  const { jobs } = useZiva();
  return (
    <section className="panel" aria-label="Jobs for the team">
      <div className="head"><h2>Jobs for the team</h2></div>
      {!jobs.length && <p className="quiet">Nothing at the moment. Say &ldquo;Team, find a hotel in Vegas and check my site speed&rdquo;. Ziva splits the work, and tells you when they are back.</p>}
      <ul className="list work" aria-live="polite">{jobs.map(({ id, bot, task, state, result, web }) => (
        <li key={id} data-state={state}><b>{nameOf(bot)}: {task}</b><span>{STATE[state]}</span>{result && <p>{result}</p>}
          {web && (state === 'running' || state === 'done' || state === 'failed') && <button type="button" onClick={() => ziva.browse(bot)}>{state === 'running' ? 'Watch' : 'See the page'}</button>}</li>
      ))}</ul>
    </section>
  );
}

/** Whether she comes when she is called, and an honest word about the microphone. */
export function ByName() {
  const { byName, near, doing, loaded } = useZiva();
  if (!loaded) return null;
  const calm = doing === 'asleep' || doing === 'quiet';
  return (
    <div className="by-name">
      <button type="button" aria-pressed={byName} onClick={() => ziva.callable(!byName)}><i data-icon="mic" />Come when I call: {byName ? 'on' : 'off'}</button>
      {byName && calm && <p className="quiet" role="status" data-near={near}>{near ? 'Say “Hey Ziva”, a bot’s name, or “call a meeting”.' : 'Tap anywhere once. Then just call.'}</p>}
    </div>
  );
}
