'use client';
import { person, tours, type Link, type Project } from '@portfolio/profile';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { AskButton } from './actions';
import { DemoFrame } from './demos/DemoFrame';
import { CloseIcon, LeftIcon, OpenIcon, PlayIcon, RightIcon } from './icons';
import { Layer } from './Layer';
import { LiveSite } from './LiveSite';
import { Shots } from './Shots';
import { useStage } from './Stage';
import { Tour } from './Tour';

interface Props {
  project?: Project;
  onClose: () => void;
  /** Left out when there is only one. */
  onStep?: (by: number) => void;
  /** A sample website: a client can ask for one like it. */
  sample?: boolean;
}

/** A project added in the admin: its picture, and the way to it. */
function Picture({ link, title }: { link: Link; title: string }) {
  return (
    <div className="linked">
      <div><Image src={link.image} alt={`${title}, a picture`} fill sizes="(max-width: 860px) 100vw, 800px" /></div>
      {link.url && <a className="btn dark" href={link.url} target="_blank" rel="noreferrer">Open {title} <OpenIcon /></a>}
    </div>
  );
}

/** Slides up from the bottom: the write-up on one side, the thing itself on the other. */
export function ProjectSheet({ project, onClose, onStep, sample }: Props) {
  const [shown, setShown] = useState(project); // kept while the sheet slides away
  if (project && project !== shown) setShown(project);
  const [tab, setTab] = useState<'read' | 'try'>('read'); // phones show one side at a time
  const readme = useRef<HTMLElement>(null);
  useEffect(() => {
    if (readme.current) readme.current.scrollTop = 0;
  }, [shown]);

  const { tour, startTour, endTour } = useStage();
  const step = (by: number) => {
    endTour();
    onStep?.(by);
  };
  const showing = tour && project && tour.project === project.id ? tour.run : 0;
  const stage = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(0);
  if (showing && showing !== seen) {
    setSeen(showing);
    setTab('try');
  }
  const id = project?.id;
  useEffect(() => {
    if (!id) endTour();
  }, [id, endTour]);

  return (
    <Layer open={!!project} onClose={onClose} label={shown?.title ?? 'Project'} className="project">
      {shown && (
        <>
          <header>
            {onStep && <button type="button" className="round" aria-label="Previous project" onClick={() => step(-1)}><LeftIcon /></button>}
            {onStep && <button type="button" className="round" aria-label="Next project" onClick={() => step(1)}><RightIcon /></button>}
            <span>{shown.company}</span>
            <div className="tabs" role="group" aria-label="Show">
              <button type="button" aria-pressed={tab === 'read'} onClick={() => setTab('read')}>Read</button>
              <button type="button" aria-pressed={tab === 'try'} onClick={() => setTab('try')}>Try it</button>
            </div>
            <button type="button" className="round" aria-label="Close project" onClick={onClose}><CloseIcon /></button>
          </header>
          <div className="split" data-tab={tab} key={shown.id}>
            <article className="readme" ref={readme} tabIndex={0} aria-label="About this project">
              <h2>{shown.title}</h2>
              {(shown.shots.length > 0 || shown.ad) && <Shots project={shown} active={!!project} />}
              <div data-part="about">{shown.about.map((text) => <p key={text}>{text}</p>)}</div>
              <div className="stat" data-part="result">
                {shown.stats.map(([value, label]) => <div key={label}><b>{value}</b>{label}</div>)}
              </div>
              <h3 data-part="did">What I did</h3>
              <ul className="did">{shown.did.map((text) => <li key={text}>{text}</li>)}</ul>
              {shown.flow.length > 0 && <h3 data-part="how">How it works</h3>}
              <ol className="steps">{shown.flow.map(([name, tech]) => <li key={name}><b>{name}</b><span>{tech}</span></li>)}</ol>
              {shown.stack.length > 0 && <h3 data-part="stack">Built with</h3>}
              <ul className="tags">{shown.stack.map((name) => <li key={name}>{name}</li>)}</ul>
              <div className="row">
                {sample ? <a className="btn dark" href={`mailto:${person.email}?subject=${encodeURIComponent(shown.question)}`}>I want one like this</a>
                  : <AskButton className="btn dark" question={shown.question}>Ask me about this</AskButton>}
                {'source' in shown.try && shown.try.source && <a className="btn" href={shown.try.source} target="_blank" rel="noreferrer">See the code <OpenIcon /></a>}
              </div>
            </article>
            <section className="try" ref={stage} data-showing={!!showing} aria-label="Try it">
              {tours[shown.id] && (showing ? <Tour key={`tour-${showing}`} projectId={shown.id} stage={stage} onEnd={endTour} />
                : <button type="button" className="btn watch" onClick={() => startTour(shown.id)}><PlayIcon /> Show me how it works</button>)}
              {shown.try.kind === 'link' ? <Picture link={shown.try} title={shown.company} /> : 'url' in shown.try ? <LiveSite key={shown.try.kind === 'app' ? `app-${seen}` : 'site'} site={shown.try} title={shown.company} film={!!showing} /> : <DemoFrame key={`demo-${seen}`} demo={shown.try} />}
            </section>
          </div>
        </>
      )}
    </Layer>
  );
}
