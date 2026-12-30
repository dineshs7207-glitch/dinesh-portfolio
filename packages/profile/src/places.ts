import { derive, refill } from './derive';
import { certifications, education, jobs, projects, skills } from './facts';
import type { AnswerId } from './lines';
import { addedIdOf, addedProjects } from './names';
import { shownProject, tours } from './tours';
import { finished, invited, partOf, type Part } from './stories';

/** Where on the site an answer can be seen, so that he can take the visitor there. */
export interface Place {
  label: string;
  project?: string;
  section?: string;
  /** A skill area, degree or certificate, opened over its section. */
  detail?: string;
  /** The page with every project. */
  all?: boolean;
  /** The page with his videos, or one of them, playing over the page the visitor is on. */
  videos?: boolean;
  video?: string;
  /** He runs the project's working model and explains it. */
  tour?: boolean;
  /** The part of the project's page he is talking about. */
  part?: Part;
}

const skillsPlace: Place = { label: 'See my skills', section: 'skills' };
const skill = (detail: string): Place => ({ label: 'See how I rate it', section: 'skills', detail });
const certificatesPlace: Place = { label: 'See my degrees and certificates', section: 'education' };
const project = (id: string): Place => ({ label: 'Open this project', project: id });

/** One degree or certificate, when the question names it. */
const named: [RegExp, string][] = [[/master/i, 'masters'], [/bachelor|srm\b/i, 'bachelors'], [/azure|microsoft/i, 'azure'], [/aws|amazon/i, 'aws'], [/google|gcp/i, 'gcp']];
const fixed: Record<AnswerId, Place> = {
  cafe: project('betwen-us'),
  vialto: project('vialto'),
  betterment: project('betterment'),
  'new-york': project('state-of-ny'),
  healthcare: project('healthcare'),
  nexora: project('nexora'),
  balam: project('balam'),
  projects: { label: 'See my projects', section: 'work' },
  'go-projects': { label: 'View all my projects', all: true },
  videos: { label: 'See my videos', videos: true },
  'go-videos': { label: 'See my videos', videos: true },
  'went-videos': { label: 'See my videos', videos: true },
  site: { label: 'Look around my portfolio', section: 'work' },
  experience: { label: 'See my experience', section: 'experience' },
  team: { label: 'See my experience', section: 'experience' },
  education: certificatesPlace,
  certificates: certificatesPlace,
  'ai-work': skill('ai'),
  contact: { label: 'See how to reach me', section: 'contact' },
  stack: skillsPlace,
  frontend: skill('frontend'),
  backend: skill('backend'),
  cloud: skill('cloud'),
  devops: skill('devops'),
  messaging: skill('messaging'),
  architecture: skill('architecture'),
  observability: skill('observability'),
  data: skill('data'),
  testing: skill('testing'),
  security: skill('security'),
  'went-work': { label: 'See my projects', section: 'work' },
  'went-projects': { label: 'View all my projects', all: true },
  'went-experience': { label: 'See my experience', section: 'experience' },
  'went-skills': skillsPlace,
  'went-education': certificatesPlace,
  'went-certificates': certificatesPlace,
  'went-contact': { label: 'See how to reach me', section: 'contact' },
  'go-experience': { label: 'See my experience', section: 'experience' },
  'go-skills': skillsPlace,
  'go-education': certificatesPlace,
  'go-contact': { label: 'See how to reach me', section: 'contact' },
};
const places: Record<AnswerId, Place> = {};
derive(() => refill(places, {
  // What is no longer on the site is not somewhere to go.
  ...Object.fromEntries(Object.entries(fixed).map(([id, place]) => [id, place.project && !projects.some((item) => item.id === place.project) ? fixed.projects : place])),
  ...Object.fromEntries(jobs.map(({ logo }) => [`at-${logo}`, { label: 'Open this job', section: 'experience', detail: `at-${logo}` }])),
  ...Object.fromEntries(addedProjects().map(({ id }) => [addedIdOf(id), project(id)])),
}));


export function placeFor(id?: AnswerId, question = ''): Place | undefined {
  if (!id) return;
  const watch = shownProject(id);
  if (watch) return { label: 'Watch it work', project: watch, tour: !!tours[watch] };
  const stop = partOf(id);
  const opened = stop?.project ?? invited(id) ?? finished(id) ?? (id.startsWith('through-') ? id.slice(8) : undefined);
  if (opened) return { ...project(opened), part: stop?.part };
  let place = places[id];
  if (place?.section === 'skills' && place.detail && !viewable.includes(place.detail)) place = skillsPlace;
  const matches = place === certificatesPlace ? named.filter(([pattern, id]) => viewable.includes(id) && pattern.test(question)) : [];
  return matches.length === 1 ? { ...place, detail: matches[0][1] } : place;
}

/** A project opens over the page the visitor is on, if that page has projects. */
export function addressOf({ project, section, detail, all, videos, video }: Place, path = '/') {
  if (project) return `${path === ALL_PROJECTS || path === CITY ? path : '/'}?project=${project}`;
  if (all) return ALL_PROJECTS;
  if (video) return `${path === '/' ? path : VIDEOS}?video=${video}`;
  if (videos) return VIDEOS;
  if (detail && path === CITY) return `${CITY}?see=${detail}`;
  return `/${detail ? `?see=${detail}` : ''}#${section}`;
}
export const ALL_PROJECTS = '/projects';
export const VIDEOS = '/videos';
/** The whole portfolio as a small city. */
export const CITY = '/city';

/** Everything that can be open on the visitor's screen. */
export const viewable: string[] = [];
derive(() => refill(viewable, [...projects.map(({ id }) => id), ...jobs.map(({ logo }) => `at-${logo}`), ...skills.map(({ id }) => id), ...education.map(({ id }) => id), ...certifications.map(({ id }) => id)]));

/** The answer about what is open on the screen, and the project an answer is about. */
export const answerAbout = (viewing?: string) =>
  certifications.some(({ id }) => id === viewing) ? 'certificates'
  : education.some(({ id }) => id === viewing) ? 'education'
  : Object.keys(places).find((id) => viewing && (places[id].project === viewing || places[id].detail === viewing));
export const projectOf = (id?: AnswerId) => {
  const of = placeFor(id)?.project ?? jobs.find(({ logo }) => id === `at-${logo}`)?.project;
  return projects.find((item) => item.id === of);
};

/** "Take me to", "show me", "open". */
export const wantsToGo = (question: string) => /\b(show|take me|open|go to|bring me|let me see|navigate)\b/i.test(question);
