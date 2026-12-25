'use client';
import { certifications, education, skills, usedAt, type Certificate, type SkillArea } from '@portfolio/profile';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useState, type CSSProperties } from 'react';
import { Graduation } from './Graduation';
import { CheckIcon, LeftIcon, OpenIcon, RightIcon } from './icons';
import { Layer } from './Layer';
import { Logo } from './Logo';
import { origin } from './SeeCard';

/** Every tool in one area against the places it was used. */
function Skill({ area }: { area: SkillArea }) {
  const places = usedAt.filter(({ code }) => code !== 'W' || area.tools.some(([, codes]) => codes.includes('W')));
  return (
    <>
      <ul className="metrics">{area.metrics.map(([value, label]) => <li key={label}><b>{value}</b>{label}</li>)}</ul>
      <table className="matrix">
        <caption>Where I used each one</caption>
        <thead>
          <tr>
            <th scope="col">Tool</th>
            {places.map(({ code, name, logo }) => <th scope="col" key={code}><Logo id={logo} /><span>{name}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {area.tools.map(([tool, codes], row) => (
            <tr key={tool} style={{ '--row': row } as CSSProperties}>
              <th scope="row">{tool}</th>
              {places.map(({ code, name }) => (
                <td key={code}>{codes.includes(code) ? <i className="used" role="img" aria-label={`Used at ${name}`}><CheckIcon /></i> : <i aria-hidden="true" />}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Also</h3>
      <ul className="tags">{area.also.map((name) => <li key={name}>{name}</li>)}</ul>
    </>
  );
}

function CertificateCard({ item }: { item: Certificate }) {
  return (
    <div className="certificate" data-issuer={item.id}>
      <div className="medal"><Image src={`/badges/${item.id}.webp`} alt={`${item.issuer} badge`} width={220} height={220} /></div>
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

const groups = [skills, education, certifications].map((group) => group.map(({ id }) => id as string));

/** One skill area, degree or certificate, grown out of its card. The arrows go to the next one of its kind. */
export function Details() {
  const id = useSearchParams().get('see');
  const group = groups.find((ids) => id && ids.includes(id));
  const [shown, setShown] = useState(id); // kept while the panel leaves
  if (group && id !== shown) setShown(id);

  const close = () => {
    if (origin.pushed) window.history.back();
    else window.history.replaceState(null, '', '/portfolio');
    origin.pushed = false;
  };
  const step = (by: number) => group && window.history.replaceState(null, '', `/portfolio?see=${group[(group.indexOf(id!) + by + group.length) % group.length]}`);

  const area = skills.find((item) => item.id === shown);
  const degree = education.find((item) => item.id === shown);
  const certificate = certifications.find((item) => item.id === shown);
  const label = area?.name ?? degree?.title ?? certificate?.title ?? 'Detail';
  return (
    <Layer open={!!group} onClose={close} from={origin.from} label={label} className="detail">
      <header>
        <button type="button" className="btn" onClick={close}><LeftIcon /> Back</button>
        <span />
        <button type="button" className="round" aria-label="Previous" onClick={() => step(-1)}><LeftIcon /></button>
        <button type="button" className="round" aria-label="Next" onClick={() => step(1)}><RightIcon /></button>
      </header>
      <div className="detail-body" key={shown}>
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
