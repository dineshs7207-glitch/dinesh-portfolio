'use client';
import type { Project } from '@portfolio/profile';
import { useEffect, useRef, useState } from 'react';
import { AskButton } from './actions';
import { DemoFrame } from './demos/DemoFrame';
import { CloseIcon, LeftIcon, OpenIcon, RightIcon } from './icons';
import { Layer } from './Layer';
import { LiveSite } from './LiveSite';

interface Props {
  project?: Project;
  onClose: () => void;
  onStep: (by: number) => void;
}

/** Slides up from the bottom: the write-up on one side, the thing itself on the other. */
export function ProjectSheet({ project, onClose, onStep }: Props) {
  const [shown, setShown] = useState(project); // kept while the sheet slides away
  if (project && project !== shown) setShown(project);
  const [tab, setTab] = useState<'read' | 'try'>('read'); // phones show one side at a time
  const readme = useRef<HTMLElement>(null);
  useEffect(() => {
    if (readme.current) readme.current.scrollTop = 0;
  }, [shown]);

  return (
    <Layer open={!!project} onClose={onClose} label={shown?.title ?? 'Project'} className="project">
      {shown && (
        <>
          <header>
            <button type="button" className="round" aria-label="Previous project" onClick={() => onStep(-1)}><LeftIcon /></button>
            <button type="button" className="round" aria-label="Next project" onClick={() => onStep(1)}><RightIcon /></button>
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
              {shown.about.map((text) => <p key={text}>{text}</p>)}
              <div className="stat">
                {shown.stats.map(([value, label]) => <div key={label}><b>{value}</b>{label}</div>)}
              </div>
              <h3>What I did</h3>
              <ul className="did">{shown.did.map((text) => <li key={text}>{text}</li>)}</ul>
              <h3>How it works</h3>
              <ol className="steps">{shown.flow.map(([name, tech]) => <li key={name}><b>{name}</b><span>{tech}</span></li>)}</ol>
              <h3>Built with</h3>
              <ul className="tags">{shown.stack.map((name) => <li key={name}>{name}</li>)}</ul>
              <div className="row">
                <AskButton className="btn dark" question={shown.question}>Ask me about this</AskButton>
                {shown.try.kind === 'site' && <a className="btn" href={shown.try.source} target="_blank" rel="noreferrer">See the code <OpenIcon /></a>}
              </div>
            </article>
            <section className="try" aria-label="Try it">
              {shown.try.kind === 'site' ? <LiveSite site={shown.try} title={shown.company} /> : <DemoFrame demo={shown.try} />}
            </section>
          </div>
        </>
      )}
    </Layer>
  );
}
