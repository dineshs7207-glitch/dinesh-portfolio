'use client';
import { featured, projects } from '@portfolio/profile';
import Image from 'next/image';
import { GoLink } from './actions';
import { Deck } from './Deck';
import { OpenIcon, RightIcon } from './icons';
import { ProjectSheet } from './ProjectSheet';
import { useProjects } from './use-projects';

const rest = projects.slice(featured.length);

/** Three projects as cards, and a last one that leads to all of them. */
export function Work() {
  const { project: shown, open, close, step } = useProjects();
  return (
    <>
      <div className="work-head">
        <h2>Work I&apos;m proud of</h2>
        <GoLink href="/projects" className="btn">View all projects <RightIcon /></GoLink>
      </div>
      <Deck label="Projects" names={[...featured.map((project) => project.company), 'All projects']}>
        {[...featured.map((project) => (
          <article className="job glass" key={project.id} data-project={project.id}>
            <div>
              <small>{project.company}</small>
              <h3>{project.title}</h3>
              <p>{project.summary}</p>
              <div className="stat">
                {project.stats.map(([value, label]) => <div key={label}><b>{value}</b>{label}</div>)}
              </div>
              <button type="button" className="btn open" onClick={() => open(project.id)} aria-label={`Open project: ${project.title}`}>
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
        )),
        <article className="job glass more" key="all" data-project="all">
          <div>
            <small>{rest.length} more</small>
            <h3>There is more where that came from</h3>
            <p>Two apps of my own that you can use on the spot, state payments and healthcare claims.</p>
            <GoLink href="/projects" className="btn open">View all {projects.length} projects <span className="round" aria-hidden="true"><RightIcon /></span></GoLink>
          </div>
          <div className="fan" aria-hidden="true">
            {rest.map((project) => <span key={project.id}><Image src={project.shots[0].src} alt="" fill sizes="420px" /></span>)}
          </div>
        </article>]}
      </Deck>
      <ProjectSheet project={shown} onClose={close} onStep={step} />
    </>
  );
}
