'use client';
import { billboard, certifications, jobs, projects, skills, type Banner } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Badge } from './Badge';
import { RightIcon } from './icons';
import { Logo } from './Logo';
import { origin } from './SeeCard';
import { centre, useStage } from './Stage';
import { pictureOf } from './Work';

const SHOW_MS = 6000;
const nth = (i: number) => ({ '--i': i }) as CSSProperties;
const FIRST = ['betwen-us', 'nexora', 'balam'];
/** Three projects with a picture, his own first. */
const screens = () => [...projects].sort((a, b) => Number(FIRST.includes(b.id)) - Number(FIRST.includes(a.id))).flatMap((project) => ({ id: project.id, src: pictureOf(project) })).filter(({ src }) => src).slice(0, 3);
/** The strongest tools of every area, in rows that drift past. */
const rows = () => {
  const tools = skills.flatMap(({ tools }) => [...tools].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([tool]) => tool));
  return [0, 1, 2, 3].map((row) => tools.filter((_, i) => i % 4 === row));
};

function Art({ id }: { id: Banner['id'] }) {
  switch (id) {
    case 'projects':
      return screens().map(({ id: project, src }, i) => <span key={project} className="screen" data-project={project} style={nth(i)}><Image src={src!} alt="" fill sizes="340px" /></span>);
    case 'results':
      return <><span className="hand"><i />By hand, before</span><span className="hand less"><i />By hand, now</span></>;
    case 'experience':
      return jobs.slice(0, 4).map(({ company, logo, dates }, i) => <span key={logo} className="team" style={nth(i)}><Logo id={logo} /><b>{company.split(/[,(]/)[0].trim()}</b><small>{dates.replace(/[A-Z][a-z]{2} /g, '')}</small></span>);
    case 'skills':
      return rows().map((row, i) => <span key={i} className="drift" style={nth(i)}>{[...row, ...row].map((tool, j) => <i key={j}>{tool}</i>)}</span>);
    case 'uptime':
      return [0, 1, 2, 3].map((i) => <span key={i} className="server" style={nth(i)}><i /><i /><i /></span>);
    case 'certificates':
      return certifications.slice(0, 3).map((item, i) => <span key={item.id} className="badge" style={nth(i)}><Badge item={item} size={150} /></span>);
    case 'education':
      return (
        <svg viewBox="0 0 200 150" aria-hidden="true">
          <path className="cap" d="M48 72v36c0 14 104 14 104 0V72l-52 24z" />
          <path className="top" d="M100 22 188 62 100 102 12 62z" />
          <g className="tassel"><path d="M100 62c34 4 62 8 66 14v36" /><path d="m160 110h12l3 26h-18z" /></g>
        </svg>
      );
  }
}

/** The electric billboard on the home page: his work, skills and certificates, one banner after the other. */
export function Billboard() {
  const { go, visit } = useStage();
  const box = useRef<HTMLDivElement>(null);
  const [{ at, before }, setAt] = useState({ at: 0, before: -1 });
  const [held, setHeld] = useState(false); // being read or used
  const [seen, setSeen] = useState(false);
  const [calm, setCalm] = useState(true);
  const turnTo = (next: number) => setAt((now) => (now.at === next ? now : { at: next, before: now.at }));

  useEffect(() => {
    setCalm(matchMedia('(prefers-reduced-motion: reduce)').matches);
    const observer = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const running = seen && !held && !calm;
  // The hologram beside it takes the colour and words of the banner on show, and can ask for the next one.
  useEffect(() => {
    if (seen) window.dispatchEvent(new CustomEvent('banner', { detail: billboard[at].id }));
  }, [at, seen]);
  useEffect(() => {
    if (!seen) return;
    const onNext = () => setAt((now) => ({ at: (now.at + 1) % billboard.length, before: now.at }));
    window.addEventListener('banner-next', onNext);
    return () => window.removeEventListener('banner-next', onNext);
  }, [seen]);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => turnTo((at + 1) % billboard.length), SHOW_MS);
    return () => clearTimeout(timer);
  }, [at, running]);

  const follow = (event: MouseEvent<HTMLElement>, { to }: Banner) => {
    if ('all' in to) void go('/projects');
    else if ('see' in to) {
      Object.assign(origin, { from: centre(event), pushed: true });
      window.history.pushState(null, '', `/?see=${to.see}`);
    } else void visit({ label: '', ...to });
  };

  return (
    <div className="billboard" ref={box} data-seen={seen} onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)} onPointerLeave={() => setHeld(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}>
      {billboard.map((banner, i) => (
        <button type="button" className="banner" key={banner.id} data-kind={banner.id} data-on={i === at} data-before={i === before} inert={i !== at} onClick={(event) => follow(event, banner)}>
          <span className="art" aria-hidden="true"><Art id={banner.id} /></span>
          <span className="words"><b>{banner.big}</b><span>{banner.line}</span><em>{banner.action} <RightIcon /></em></span>
        </button>
      ))}
      <div className="ad-dots" role="group" aria-label="Banners">
        {billboard.map((banner, i) => (
          <button type="button" key={banner.id} aria-label={banner.big} aria-current={i === at} data-running={i === at && running} style={{ animationDuration: `${SHOW_MS}ms` }} onClick={() => turnTo(i)}><i /></button>
        ))}
      </div>
    </div>
  );
}
