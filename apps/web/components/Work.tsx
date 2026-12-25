'use client';
import { projects } from '@portfolio/profile';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useRef } from 'react';
import { Deck } from './Deck';
import { OpenIcon } from './icons';
import { ProjectSheet } from './ProjectSheet';

const address = (id: string | null) => `/portfolio${id ? `?project=${id}` : ''}`;

/** Every project as a card. The open one is in the address, so it can be shared and the back button closes it. */
export function Work() {
  const id = useSearchParams().get('project');
  const index = projects.findIndex((project) => project.id === id);
  const pushed = useRef(false);

  const open = (next: string) => {
    pushed.current = true;
    window.history.pushState(null, '', address(next));
  };
  const close = () => {
    if (pushed.current) window.history.back();
    else window.history.replaceState(null, '', address(null));
    pushed.current = false;
  };
  const step = (by: number) => window.history.replaceState(null, '', address(projects[(index + by + projects.length) % projects.length].id));

  return (
    <>
      <Deck label="Projects" names={projects.map((project) => project.company)}>
        {projects.map((project) => (
          <article className="job glass" key={project.id}>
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
            {project.try.kind === 'site' ? (
              <div className="peek"><Image src={project.try.image} alt="" fill sizes="(max-width: 860px) 100vw, 600px" /></div>
            ) : (
              <ul className="flow">
                {project.flow.map(([name, tech]) => <li key={name}>{name}<span>{tech}</span></li>)}
              </ul>
            )}
          </article>
        ))}
      </Deck>
      <ProjectSheet project={projects[index]} onClose={close} onStep={step} />
    </>
  );
}
