import { derive, refill } from './derive';
import { certifications, education, jobs, projects, skills } from './facts';
import { websites } from './websites';

/** One banner in the big frame on the home page. It advertises one thing about him, and pressing it goes there. */
export interface Banner {
  id: 'projects' | 'results' | 'experience' | 'skills' | 'uptime' | 'certificates' | 'education';
  /** Said large. */
  big: string;
  line: string;
  /** What pressing it does. */
  action: string;
  to: { all: true } | { project: string } | { section: string } | { see: string };
}

const count = (n: number) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] ?? String(n);
/** A banner about something that is no longer on the site is left out. */
const has = (project: string) => projects.some(({ id }) => id === project);
export const billboard: Banner[] = [];
derive(() => refill(billboard, [
  { id: 'projects', big: `${count(projects.length)} projects, all here to try`, line: websites.length ? 'A café site, a sales app, the finance systems, and sample websites for your business.' : 'A café site, a sales app, a workout app and the finance systems.', action: 'View all projects', to: { all: true } },
  has('vialto') && { id: 'results', big: '70% less manual work', line: 'AI reads the forms at Vialto Partners. A person approves.', action: 'See how it works', to: { project: 'vialto' } },
  { id: 'experience', big: `5+ years, ${count(jobs.length).toLowerCase()} teams`, line: 'Fintech, wealth, public finance and healthcare.', action: 'See my experience', to: { section: 'experience' } },
  { id: 'skills', big: 'Front end to cloud', line: `${count(skills.length)} skill areas, each with my own rating.`, action: 'See my skills', to: { section: 'skills' } },
  has('state-of-ny') && { id: 'uptime', big: 'Zero downtime', line: 'State payments kept running through every release.', action: 'Try the release', to: { project: 'state-of-ny' } },
  { id: 'certificates', big: `Certified on ${count(certifications.length).toLowerCase()} clouds`, line: 'Azure, AWS and Google Cloud.', action: 'See my certificates', to: { see: certifications[0].id } },
  { id: 'education', big: "A master's in computer science", line: `${education[0].where.split(',')[0]}, ${education[0].years}.`, action: 'See my degrees', to: { see: education[0].id } },
].filter(Boolean) as Banner[]));
