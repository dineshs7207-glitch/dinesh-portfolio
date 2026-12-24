import type { AnswerId } from './answers';
import { projects } from './facts';

/** Where on the site an answer can be seen, so that he can take the visitor there. */
export interface Place {
  label: string;
  /** Only a project opens by itself on a call. Other places are offered, unless the visitor asked to be taken. */
  project?: string;
  section?: string;
}

const skillsPlace: Place = { label: 'See my skills', section: 'skills' };
const certificatesPlace: Place = { label: 'See my degrees and certificates', section: 'education' };
const project = (id: string): Place => ({ label: 'Open this project', project: id });

const places: Record<AnswerId, Place> = {
  cafe: project('betwen-us'),
  vialto: project('vialto'),
  betterment: project('betterment'),
  'new-york': project('state-of-ny'),
  healthcare: project('healthcare'),
  projects: { label: 'See all five projects', section: 'work' },
  site: { label: 'Look around my portfolio', section: 'work' },
  experience: { label: 'See my experience', section: 'experience' },
  team: { label: 'See my experience', section: 'experience' },
  education: certificatesPlace,
  certificates: certificatesPlace,
  contact: { label: 'See how to reach me', section: 'contact' },
  stack: skillsPlace,
  frontend: skillsPlace,
  backend: skillsPlace,
  cloud: skillsPlace,
  devops: skillsPlace,
  data: skillsPlace,
  testing: skillsPlace,
  security: skillsPlace,
};

export const placeFor = (id?: AnswerId): Place | undefined => (id ? places[id] : undefined);
export const addressOf = ({ project, section }: Place) => `/portfolio${project ? `?project=${project}` : `#${section}`}`;

/** The filmed answer about a project, and the project an answer is about. */
export const answerAbout = (projectId?: string) => Object.keys(places).find((id) => projectId && places[id].project === projectId);
export const projectOf = (id?: AnswerId) => projects.find((item) => item.id === placeFor(id)?.project);

/** "Take me to", "show me", "open". */
export const wantsToGo = (question: string) => /\b(show|take me|open|go to|bring me|let me see|navigate)\b/i.test(question);
