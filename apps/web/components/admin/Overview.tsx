'use client';
import { person } from '@portfolio/profile';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ask, plural, problem, report, stay, when, type Report, type Security } from '@/lib/admin';
import { VisitRow } from './VisitRow';
import { ZivaStage } from './ZivaStage';
import type { Saved } from './Editor';

export function Overview() {
  const [visits, setVisits] = useState<Report>();
  const [site, setSite] = useState<Saved>();
  const [security, setSecurity] = useState<Security>();
  const [wrong, setWrong] = useState('');
  useEffect(() => {
    Promise.all([report(7).then(setVisits), ask<Saved>('content').then(setSite), ask<Security>('security').then(setSecurity)]).catch((error) => setWrong(problem(error)));
  }, []);

  const failed = security?.signIns.filter(({ ok, at }) => !ok && Date.now() - Date.parse(at) < 7 * 86_400_000).length ?? 0;
  return (
    <>
      <section className="hello">
        <ZivaStage />
        <div>
          <h1>Hello {person.name.split(' ')[0]}.</h1>
          <p className="lead" role="status">
            {wrong || (!visits ? 'Looking at what happened.' : `${visits.here ? `${plural(visits.here, 'person is', 'people are')} on your site right now. ` : ''}${visits.today ? `${plural(visits.today, 'visit')} today` : 'No visits yet today'}, ${visits.visits} in the last seven days.`)}
          </p>
          <div className="row">
            <Link className="btn gold" href="/admin/portfolio">Change my portfolio</Link>
            <Link className="btn" href="/admin/visitors">See who came</Link>
          </div>
        </div>
      </section>
      {security && !security.passkeys.length && (
        <section className="panel tip">
          <div><h2>Sign in with your face</h2><p>Add Face ID or your fingerprint, and you won&apos;t need to type the passcode on this device.</p></div>
          <Link className="btn" href="/admin/security">Set it up</Link>
        </section>
      )}
      <div className="cols">
        <section className="panel grow">
          <div className="head"><h2>Latest visits</h2>{visits && visits.visits > 0 && <span>They stay {stay(visits.seconds)} on average</span>}</div>
          {visits && !visits.latest.length && <p className="quiet">Nobody yet this week. When somebody opens your site, they show up here.</p>}
          <ul className="list">{visits?.latest.slice(0, 5).map((visit) => <VisitRow key={visit.id} visit={visit} />)}</ul>
        </section>
        <section className="panel">
          <div className="head"><h2>Your latest changes</h2></div>
          {site && !site.versions.length && <p className="quiet">You haven&apos;t changed anything yet.</p>}
          <ul className="list">{site?.versions.slice(0, 5).map(({ id, note, at }) => <li key={id}><b>{note}</b><span>{when(at)}</span></li>)}</ul>
          {failed > 0 && <p className="quiet">{plural(failed, 'wrong try', 'wrong tries')} to sign in this week. <Link href="/admin/security">Have a look</Link></p>}
        </section>
      </div>
    </>
  );
}
