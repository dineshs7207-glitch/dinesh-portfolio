'use client';
import { useEffect, useState } from 'react';

type Server = { version: 1 | 2; up: boolean };
const START: Server[] = Array.from({ length: 4 }, () => ({ version: 1, up: true }));

export function Payments() {
  const [servers, setServers] = useState(START);
  const [turn, setTurn] = useState(0);
  const [paid, setPaid] = useState(0);
  const [waiting, setWaiting] = useState(0);
  const [release, setRelease] = useState<number | null>(null); // the server being replaced

  // One payment every 300 ms, handed to the next server that is up.
  useEffect(() => {
    const timer = setInterval(() => setTurn((now) => now + 1), 300);
    return () => clearInterval(timer);
  }, []);
  const ready = servers.flatMap((server, i) => (server.up ? [i] : []));
  const target = ready.length ? ready[turn % ready.length] : -1;
  const [seen, setSeen] = useState(0);
  if (turn !== seen) {
    setSeen(turn);
    if (target < 0) setWaiting(waiting + 1);
    else {
      setPaid(paid + 1 + waiting);
      setWaiting(0);
    }
  }

  // Replace servers one at a time: out of traffic, new version, back in.
  useEffect(() => {
    if (release === null) return;
    if (release === servers.length) return setRelease(null);
    const { version, up } = servers[release];
    const set = (next: Server) => setServers((now) => now.map((server, i) => (i === release ? next : server)));
    const timer = setTimeout(() => {
      if (version === 1 && up) set({ version: 1, up: false });
      else if (version === 1) set({ version: 2, up: false });
      else if (!up) set({ version: 2, up: true });
      else setRelease(release + 1);
    }, 550);
    return () => clearTimeout(timer);
  }, [release, servers]);

  const updated = servers.every((server) => server.version === 2);
  const toggle = (i: number) => setServers((now) => now.map((server, j) => (i === j ? { ...server, up: !server.up } : server)));

  return (
    <div className="board">
      <dl className="found big" data-tour={updated ? 'totals' : undefined}>
        <div><dt>Payments made</dt><dd>{paid}</dd></div>
        <div><dt>In the queue</dt><dd>{waiting}</dd></div>
        <div><dt>Lost</dt><dd>0</dd></div>
      </dl>
      <div className="servers" data-tour="servers" role="group" aria-label="Servers">
        {servers.map((server, i) => (
          <button type="button" key={i} data-tour={`server-${i}`} aria-pressed={server.up} data-hit={i === target} disabled={release !== null} onClick={() => toggle(i)} aria-label={`Server ${i + 1}, version ${server.version}, ${server.up ? 'running' : 'stopped'}`}>
            <b>Version {server.version}</b>{server.up ? 'Running' : release === i ? 'Updating' : 'Stopped'}
          </button>
        ))}
      </div>
      <p className="say" role="status">
        {release !== null ? 'Releasing one server at a time. The others keep taking payments.'
          : !ready.length ? 'Every server is stopped. Payments wait in the queue until one is back.'
          : updated ? 'Version 2 is live everywhere, and payments never stopped.' : 'Payments go to whichever server is running.'}
      </p>
      <div className="row">
        <button type="button" className="btn dark" data-tour="release" disabled={release !== null} onClick={() => (updated ? setServers(START) : setRelease(0))}>
          {release !== null ? 'Releasing...' : updated ? 'Start again' : 'Release version 2'}
        </button>
      </div>
    </div>
  );
}
