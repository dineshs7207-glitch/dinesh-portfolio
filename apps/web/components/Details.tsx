'use client';
import { certifications, education, jobs, projects, skills, type Certificate, type Job, type SkillArea } from '@portfolio/profile';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Badge } from './Badge';
import { Graduation } from './Graduation';
import { LeftIcon, OpenIcon, RightIcon } from './icons';
import { Layer } from './Layer';
import { Logo } from './Logo';
import { Rating } from './Rating';
import { origin } from './SeeCard';

/** Every tool in one area, with how he rates himself in it. */
function Skill({ area }: { area: SkillArea }) {
  return (
    <>
      <ul className="metrics">{area.metrics.map(([value, label]) => <li key={label}><b>{value}</b>{label}</li>)}</ul>
      <h3>How I rate myself, out of 100</h3>
      <div className="ratings">{area.tools.map(([tool, level], row) => <Rating key={tool} name={tool} level={level} row={row} bar />)}</div>
      {area.also.length > 0 && <h3>Also</h3>}
      <ul className="tags">{area.also.map((name) => <li key={name}>{name}</li>)}</ul>
    </>
  );
}

function CertificateCard({ item }: { item: Certificate }) {
  return (
    <div className="certificate" data-issuer={item.id}>
      <div className="medal"><Badge item={item} size={220} alt={`${item.issuer} badge`} /></div>
      <div>
        <small>{item.issuer}</small>
        <h2>{item.title}</h2>
        <h3>What it covers</h3>
        <ul className="did">{item.covers.map((text) => <li key={text}>{text}</li>)}</ul>
        <a className="btn" href={item.link} target="_blank" rel="noreferrer">About this certification <OpenIcon /></a>
      </div>
    </div>
  );
}

/** One company: what it does, what he did there and what it was built with. */
function Place({ job }: { job: Job }) {
  const path = usePathname();
  return (
    <>
      <div className="place">
        <Logo id={job.logo} />
        <div><h2>{job.company}</h2><p>{job.role}, {job.dates}</p></div>
      </div>
      <p>{job.about}</p>
      <ul className="metrics">{job.metrics.map(([value, label]) => <li key={label}><b>{value}</b>{label}</li>)}</ul>
      <h3>What I did there</h3>
      <ul className="did">{job.highlights.map((text) => <li key={text}>{text}</li>)}</ul>
      {job.stack.length > 0 && <h3>Worked with</h3>}
      <ul className="tags">{job.stack.map((name) => <li key={name}>{name}</li>)}</ul>
      {projects.some(({ id }) => id === job.project) && <button type="button" className="btn dark" onClick={() => window.history.replaceState(null, '', `${path}?project=${job.project}`)}>See the project <OpenIcon /></button>}
    </>
  );
}

/** One skill area, degree or certificate, grown out of its card. The arrows go to the next one of its kind. */
export function Details() {
  const path = usePathname();
  const id = useSearchParams().get('see');
  const groups = [jobs.map(({ logo }) => `at-${logo}`), ...[skills, education, certifications].map((group) => group.map((item) => item.id))];
  const group = groups.find((ids) => id && ids.includes(id));
  const [shown, setShown] = useState(id); // kept while the panel leaves
  if (group && id !== shown) setShown(id);

  const close = () => {
    if (origin.pushed) window.history.back();
    else window.history.replaceState(null, '', path);
    origin.pushed = false;
  };
  const step = (by: number) => group && window.history.replaceState(null, '', `${path}?see=${group[(group.indexOf(id!) + by + group.length) % group.length]}`);

  const job = jobs.find(({ logo }) => shown === `at-${logo}`);
  const area = skills.find((item) => item.id === shown);
  const degree = education.find((item) => item.id === shown);
  const certificate = certifications.find((item) => item.id === shown);
  const label = job?.company ?? area?.name ?? degree?.title ?? certificate?.title ?? 'Detail';
  return (
    <Layer open={!!group} onClose={close} from={origin.from} label={label} className="detail">
      <header>
        <button type="button" className="btn" onClick={close}><LeftIcon /> Back</button>
        <span>{group && `${group.indexOf(id!) + 1} of ${group.length}`}</span>
        <button type="button" className="round" aria-label="Previous" onClick={() => step(-1)}><LeftIcon /></button>
        <button type="button" className="round" aria-label="Next" onClick={() => step(1)}><RightIcon /></button>
      </header>
      <div className="detail-body" key={shown}>
        {job && <Place job={job} />}
        {area && <><h2>{area.name}</h2><Skill area={area} /></>}
        {degree && (
          <>
            <Graduation degree={degree.id} />
            <h2>{degree.title}</h2>
            <p>{degree.where}</p>
            <p>{degree.years}</p>
          </>
        )}
        {certificate && <CertificateCard item={certificate} />}
      </div>
    </Layer>
  );
}
