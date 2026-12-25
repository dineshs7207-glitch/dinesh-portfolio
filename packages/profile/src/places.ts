import type { AnswerId } from './answers';
import { projects } from './facts';
import { shownProject } from './tours';

/** Where on the site an answer can be seen, so that he can take the visitor there. */
export interface Place {
  label: string;
  /** Only a project opens by itself on a call. Other places are offered, unless the visitor asked to be taken. */
  project?: string;
  section?: string;
  /** A skill area, degree or certificate, opened over its section. */
  detail?: string;
  /** He runs the project's working model and explains it. */
  tour?: boolean;
}

const skillsPlace: Place = { label: 'See my skills', section: 'skills' };
const skill = (detail: string): Place => ({ label: 'See how I rate it', section: 'skills', detail });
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
  'ai-work': skill('ai'),
  contact: { label: 'See how to reach me', section: 'contact' },
  stack: skillsPlace,
  frontend: skill('frontend'),
  backend: skill('backend'),
  cloud: skill('cloud'),
  devops: skill('cloud'),
  data: skill('data'),
  testing: skill('testing'),
  security: skill('security'),
};

/** One degree or certificate, when the question names it. */
const named: [RegExp, string][] = [[/master/i, 'masters'], [/bachelor|srm\b/i, 'bachelors'], [/azure|microsoft/i, 'azure'], [/aws|amazon/i, 'aws'], [/google|gcp/i, 'gcp']];

export function placeFor(id?: AnswerId, question = ''): Place | undefined {
  if (!id) return;
  const watch = shownProject(id);
  if (watch) return { label: 'Watch it work', project: watch, tour: true };
  const place = places[id];
  const matches = place === certificatesPlace ? named.filter(([pattern]) => pattern.test(question)) : [];
  return matches.length === 1 ? { ...place, detail: matches[0][1] } : place;
}

export function addressOf({ project, section, detail }: Place) {
  if (project) return `/?project=${project}`;
  return `/${detail ? `?see=${detail}` : ''}#${section}`;
}

/** The filmed answer about a project, and the project an answer is about. */
export const answerAbout = (projectId?: string) => Object.keys(places).find((id) => projectId && places[id].project === projectId);
export const projectOf = (id?: AnswerId) => projects.find((item) => item.id === placeFor(id)?.project);

/** "Take me to", "show me", "open". */
export const wantsToGo = (question: string) => /\b(show|take me|open|go to|bring me|let me see|navigate)\b/i.test(question);

export type Command = 'back' | 'next' | 'previous' | 'down' | 'up' | 'home' | 'talk' | 'resume';

const commands: [RegExp, Command][] = [
  [/^((go|take me|come) )?back$|^close( (it|this|that|(the|this) \w+))?$/, 'back'],
  [/^((go|take me) to |show me |open )?(the )?next( one| project)?$/, 'next'],
  [/^((go|take me) to |show me |open )?(the )?(previous|last)( one| project)$/, 'previous'],
  [/^(scroll|go|move)( the page)? down( a (bit|little))?$/, 'down'],
  [/^(scroll|go|move)( the page)? up( a (bit|little))?$/, 'up'],
  [/^((go|take me) )?(back )?to the (sofa|room|chat)$|^(open|show|view|see|(go|take me) to)( me)? (the )?(sofa|room|chat)( room| page)?$/, 'talk'],
  [/^((go|take me) )?(back )?to the (start|beginning|top|home ?page)$|^(go |take me )?home$|^(open|show|view|see|(go|take me) to)( me)? (your |the )?portfolio$/, 'home'],
  [/^(open|show|download|get|give|send)( me)? (your |the |a )?(resume|résumé|cv)$/, 'resume'],
];

/** A short instruction to move around the site. Nothing needs saying: he just does it. */
export function commandOf(text: string): Command | undefined {
  const plain = text
    .toLowerCase()
    .replace(/[.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^((ok|okay|hey|please|now|and|so|can you|could you|dinesh|let's) )+/, '')
    .replace(/( (please|now|for me|again))+$/, '');
  return commands.find(([pattern]) => pattern.test(plain))?.[1];
}
