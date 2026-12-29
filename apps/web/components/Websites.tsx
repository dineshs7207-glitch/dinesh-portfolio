'use client';
import { mixed, websites } from '@portfolio/profile';
import { GoLink } from './actions';
import { Deck } from './Deck';
import { RightIcon } from './icons';
import { ProjectSheet } from './ProjectSheet';
import { useProjects } from './use-projects';
import { CARDS, JobCard } from './Work';

/** Sample websites by type of business, shown and opened like the projects. */
export function Websites({ seed }: { seed: number }) {
  const { project: shown, open, close, step } = useProjects(websites, 'website');
  const cards = mixed(websites, seed).slice(0, CARDS);
  return (
    <>
      <div className="work-head">
        <h2>Websites</h2>
        <GoLink href="/projects?show=websites" className="btn">View all websites <RightIcon /></GoLink>
      </div>
      <p className="lead">Need a website for your business? Open a sample, and if you like the format, tell me you want one like it.</p>
      <Deck label="Websites" names={cards.map(({ company }) => company)}>
        {cards.map((site) => <JobCard key={site.id} project={site} open={open} kind="website" />)}
      </Deck>
      <ProjectSheet project={shown} onClose={close} onStep={websites.length > 1 ? step : undefined} sample />
    </>
  );
}
