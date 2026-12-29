'use client';
import { mixed, projects, type Project } from '@portfolio/profile';
import Image from 'next/image';
import { GoLink } from './actions';
import { Deck } from './Deck';
import { OpenIcon, RightIcon } from './icons';
import { ProjectSheet } from './ProjectSheet';
import { useProjects } from './use-projects';

/** The best picture there is of a project. */
export const pictureOf = ({ try: it, shots }: Project, shot = 0) => shots[shot]?.src ?? shots[0]?.src ?? ('image' in it ? it.image : undefined);
const APPS = 'nexora,balam,state-of-ny,healthcare';

/** A project as a card in the deck. */
export function JobCard({ project, open, kind = 'project' }: { project: Project; open: (id: string) => void; kind?: 'project' | 'website' }) {
  return (
    <article className="job glass" {...(kind === 'project' && { 'data-project': project.id })}>
      <div>
        <small>{project.company}</small>
        <h3>{project.title}</h3>
        <p>{project.summary}</p>
        <div className="stat">
          {project.stats.map(([value, label]) => <div key={label}><b>{value}</b>{label}</div>)}
        </div>
        <button type="button" className="btn open" onClick={() => open(project.id)} aria-label={`Open ${kind}: ${project.title}`}>
          Open and try it <OpenIcon />
        </button>
      </div>
      {'image' in project.try ? (
        <div className="peek"><Image src={project.try.image} alt="" fill sizes="(max-width: 860px) 100vw, 600px" /></div>
      ) : (
        <ul className="flow">
          {project.flow.map(([name, tech]) => <li key={name}>{name}<span>{tech}</span></li>)}
        </ul>
      )}
    </article>
  );
}

/** How many cards there are on the home page. The rest are behind "View all". */
export const CARDS = 3;

/** Three projects as cards, others on every visit, and a last one that leads to all of them. */
export function Work({ seed }: { seed: number }) {
  const { project: shown, open, close, step } = useProjects();
  const order = mixed(projects, seed);
  const [featured, rest] = [order.slice(0, CARDS), order.slice(CARDS)];
  return (
    <>
      <div className="work-head">
        <h2>Work I&apos;m proud of</h2>
        <GoLink href="/projects" className="btn">View all projects <RightIcon /></GoLink>
      </div>
      <Deck label="Projects" names={[...featured.map((project) => project.company), ...(rest.length ? ['All projects'] : [])]}>
        {[...featured.map((project) => <JobCard key={project.id} project={project} open={open} />),
        ...(rest.length ? [<article className="job glass more" key="all" data-project="all">
          <div>
            <small>{rest.length} more</small>
            <h3>There is more where that came from</h3>
            <p>{rest.map(({ id }) => id).join() === APPS ? 'Two apps of my own that you can use on the spot, state payments and healthcare claims.' : `${rest.map(({ company }) => company.split(',')[0]).join(', ')}.`}</p>
            <GoLink href="/projects" className="btn open">View all {projects.length} projects <span className="round" aria-hidden="true"><RightIcon /></span></GoLink>
          </div>
          <div className="fan" aria-hidden="true">
            {rest.slice(0, 4).map((project) => ({ id: project.id, src: pictureOf(project) })).map(({ id, src }) => src && <span key={id}><Image src={src} alt="" fill sizes="420px" /></span>)}
          </div>
        </article>] : [])]}
      </Deck>
      <ProjectSheet project={shown} onClose={close} onStep={step} />
    </>
  );
}
