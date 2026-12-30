'use client';
import { MeLink } from './MeLink';
import { projects, websites, type Project } from '@portfolio/profile';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useRef, useState, type PointerEvent } from 'react';
import { AskButton, CallButton, GoLink } from './actions';
import { LeftIcon, OpenIcon } from './icons';
import { Pager, usePages } from './Pager';
import { ProjectSheet } from './ProjectSheet';
import { useProjects } from './use-projects';
import { pictureOf } from './Work';

const imageOf = (project: Project) => ('image' in project.try ? project.try.image : pictureOf(project, 2));

/** Something with an address of its own, rather than a small model. */
const usable = (it: Project['try']) => 'url' in it && !!it.url;
/** A sample website, which is not one of the projects. */
const sample = (project: Project) => websites.includes(project);
const FILTERS: [name: string, fits: (project: Project) => boolean][] = [
  ['All', () => true], ['At work', ({ own }) => !own], ['My own', (project) => !!project.own && !sample(project)],
  ['Websites', sample], ['Apps to use', (project) => usable(project.try) && !sample(project)],
];
const WEBSITES = FILTERS.findIndex(([name]) => name === 'Websites');

/** Leans towards the mouse, like a card in the hand. */
const lean = (event: PointerEvent<HTMLElement>) => {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--x', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
  event.currentTarget.style.setProperty('--y', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
};
const rest = (event: PointerEvent<HTMLElement>) => (event.currentTarget.style.removeProperty('--x'), event.currentTarget.style.removeProperty('--y'));

/** Every project and sample website on one page. A call goes on here, and everything can be done by voice as on the home page. */
export function AllProjects() {
  const { project: shown, open, close, step } = useProjects();
  const site = useProjects(websites, 'website');
  const asked = useSearchParams().get('show') === 'websites' && websites.length > 0;
  const [filter, setFilter] = useState(asked ? WEBSITES : 0);
  const everything = [...projects, ...websites];
  const top = useRef<HTMLDivElement>(null);
  const list = everything.filter(FILTERS[filter][1]);
  const { shown: onPage, reset, ...pages } = usePages(list, top, filter === WEBSITES ? 4 : 2);
  return (
    <>
      <nav className="nav glass" aria-label="Projects">
        <GoLink className="btn back" href="/#work"><LeftIcon /> Back to portfolio</GoLink>
        <MeLink />
        <CallButton />
        <AskButton className="btn dark">Let&apos;s talk</AskButton>
      </nav>
      <main>
        <header className="wall-head">
          <h1>Everything I&apos;ve built</h1>
          <p>{projects.length} projects{websites.length > 0 && ` and ${websites.length} sample website${websites.length > 1 ? 's' : ''}`}. Open one to see its screenshots and try it, or call me and say which.</p>
          <div className="filters" role="group" aria-label="Filter">
            {FILTERS.map(([name, fits], i) => (i !== WEBSITES || websites.length > 0) && <button type="button" key={name} aria-pressed={i === filter} aria-label={name} onClick={() => (setFilter(i), reset())}>{name}<i aria-hidden="true">{everything.filter(fits).length}</i></button>)}
          </div>
        </header>
        <div ref={top} className="page-top" />
        <ul className="wall">
          {onPage.map((project, i) => (
            <li key={project.id} style={{ animationDelay: `${i * 70}ms` }}>
              <article className="tile" data-project={project.id} data-look={project.id} onPointerMove={lean} onPointerLeave={rest}>
                <div className="screen">{imageOf(project) && <Image src={imageOf(project)!} alt="" fill sizes="(max-width: 700px) 100vw, 560px" priority={i < 2} />}</div>
                <div className="about">
                  <small>{project.company}</small>
                  <h2>{project.title}</h2>
                  <p>{project.summary}</p>
                  <ul className="tags">{project.stack.slice(0, 4).map((name) => <li key={name}>{name}</li>)}</ul>
                  <button type="button" className="btn open" onClick={() => (sample(project) ? site.open : open)(project.id)} aria-label={`Open ${sample(project) ? 'website' : 'project'}: ${project.title}`}>
                    {usable(project.try) ? 'Open and use it' : 'Open and try it'} <OpenIcon />
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <Pager {...pages} label="Pages of projects" />
      </main>
      <ProjectSheet project={shown} onClose={close} onStep={step} />
      <ProjectSheet project={site.project} onClose={site.close} onStep={websites.length > 1 ? site.step : undefined} sample />
    </>
  );
}
