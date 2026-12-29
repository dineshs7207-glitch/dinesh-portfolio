'use client';
import { websites } from '@portfolio/profile';
import { Deck } from './Deck';
import { ProjectSheet } from './ProjectSheet';
import { useProjects } from './use-projects';
import { JobCard } from './Work';

/** Sample websites by type of business, shown and opened like the projects. */
export function Websites() {
  const { project: shown, open, close, step } = useProjects(websites, 'website');
  return (
    <>
      <h2>Websites</h2>
      <p className="lead">Need a website for your business? Open a sample, and if you like the format, tell me you want one like it.</p>
      <Deck label="Websites" names={websites.map(({ company }) => company)}>
        {websites.map((site) => <JobCard key={site.id} project={site} open={open} kind="website" />)}
      </Deck>
      <ProjectSheet project={shown} onClose={close} onStep={websites.length > 1 ? step : undefined} sample />
    </>
  );
}
