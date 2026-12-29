import { derive, refill } from './derive';
import { jobs, projects, type Project } from './facts';
import type { AnswerId } from './lines';
import { addedIdOf, addedProjects, projectMeant } from './names';
import { storyWalks } from './stories';

/** What he goes through, in order, when the visitor wants to hear all of a section. */
const inWork: [answer: AnswerId, project: string][] = [['vialto', 'vialto'], ['betterment', 'betterment'], ['new-york', 'state-of-ny'], ['healthcare', 'healthcare'], ['cafe', 'betwen-us'], ['nexora', 'nexora'], ['balam', 'balam']];
export const walks: Record<AnswerId, AnswerId[]> = {};
derive(() => refill(walks, {
  'walk-work': [...inWork.filter(([, project]) => projects.some(({ id }) => id === project)).map(([answer]) => answer), ...addedProjects().map(({ id }) => addedIdOf(id))],
  'walk-experience': jobs.map(({ logo }) => `at-${logo}`),
  'walk-skills': ['frontend', 'backend', 'architecture', 'ai-work', 'data', 'messaging', 'cloud', 'devops', 'security', 'testing', 'observability'],
  'walk-education': ['education', 'certificates'],
  'walk-certificates': ['certificates'],
  ...storyWalks,
}));
derive(() => (walks['walk-site'] = [...walks['walk-work'], 'go-experience', 'go-skills', 'go-education', 'go-contact']));

/** After these answers he has asked "all of them, or one?". */
const offers: Record<AnswerId, AnswerId> = {
  projects: 'walk-work', experience: 'walk-experience', 'go-experience': 'walk-experience', 'go-skills': 'walk-skills', 'go-education': 'walk-education',
  'went-work': 'walk-work', 'went-projects': 'walk-work', 'went-experience': 'walk-experience', 'went-skills': 'walk-skills', 'went-education': 'walk-education', 'went-certificates': 'walk-certificates',
};
export const walkFor = (id?: AnswerId): AnswerId | undefined => (id ? offers[id] : undefined);

const EXPERIENCE = /\b(experiences?|jobs|career|compan(y|ies)|employers?|work history)\b|\bwhere (you|you've|you have) worked\b/i;
const EDUCATION = /\b(education|degrees?|studies|certificat\w*)\b/i;
const SKILLS = /\b(skills?|technolog(y|ies)|tools|tech stack)\b/i;

/** "All of them", "explain everything". `this` means whatever he has just offered. */
export function walkAsked(text: string): AnswerId | 'this' | undefined {
  if (/show me around|\b(give|take) me (on )?(a|the) (quick |little |full |short )?tour\b|^\W*(start )?(the |a )?tour\W*$|\b(tour|walk ?through) (of |through )?(the|your|this) (web ?site|site|portfolio)|walk me through (the|your|this) (web ?site|site|portfolio)|(whole|entire|full) (web ?site|site|portfolio)/i.test(text)) return 'walk-site';
  if (!/\b(all|everything|entire|whole|full|every|each|both|complete)\b/i.test(text)) return;
  if (/\b(projects|all (of )?(the|your)?\s?work)\b/i.test(text)) return 'walk-work';
  if (EXPERIENCE.test(text)) return 'walk-experience';
  if (SKILLS.test(text)) return 'walk-skills';
  if (EDUCATION.test(text)) return 'walk-education';
  if (/^\W*((please|yes|ok(ay)?|sure|can you|could you|just|explain|tell me|show me|go through|walk me through|give me|i want|about)\W+)*(all|everything|every ?one|both|each one|the (whole|entire|full|complete)( (thing|list|story|lot))?)\b( of (them|it|those|that))?( (please|then|one by one|in order))*\W*$/i.test(text)) return 'this';
}

/** Taken there on a call, he says where they are going, and asks what they want once it is open. */
export const arrivals: Record<AnswerId, AnswerId> = {
  projects: 'went-work', 'go-experience': 'went-experience', 'go-skills': 'went-skills', 'go-education': 'went-education', certificates: 'went-certificates', 'go-contact': 'went-contact', 'go-videos': 'went-videos',
};

const NUMBERS = [/\bfirst\b|\bnumber one\b/i, /\bsecond\b|\bnumber two\b/i, /\bthird\b|\bnumber three\b/i, /\bfourth\b|\bnumber four\b/i, /\bfifth\b|\bnumber five\b/i, /\bsixth\b|\bnumber six\b/i, /\bseventh\b|\bnumber seven\b/i];
/** "The second one", of what he has just offered. */
export function oneOf(walk: AnswerId, text: string): AnswerId | undefined {
  if (/\blast( one)?\b/i.test(text)) return walks[walk].at(-1);
  return walks[walk][NUMBERS.findIndex((pattern) => pattern.test(text))];
}

const companies: [RegExp, string][] = [[/vialto/i, 'vialto'], [/betterment/i, 'betterment'], [/new york|state of|\bny\b/i, 'state-of-ny'], [/7 ?conserve|seven conserve|health ?care|india/i, '7conserve']];
/** The job a question names. */
export function companyOf(text: string): AnswerId | undefined {
  if (/\b(latest|current|most recent|newest|present)\b.*\b(jobs?|role|company|position)\b/i.test(text)) return `at-${jobs[0].logo}`;
  if (/\b(first|oldest)\b.*\b(job|role|company|position)\b/i.test(text)) return `at-${jobs.at(-1)!.logo}`;
  const logo = companies.find(([pattern]) => pattern.test(text))?.[1];
  return logo && `at-${logo}`;
}

const GO = /^\W*((ok(ay)?|hey|please|now|so|can you|could you|will you|i want to|i('d| would) like to|let'?s|let me|dinesh)\W+)*(go|take me|bring me|move|jump|scroll|navigate|head|show|open|see|view|visit|look at|get)\b/i;
const ALONE = /^\W*(the |your |my )?(work|projects?|(work )?experience|skills|education|degrees|certificat(es|ions)|contact|you ?tube|(you ?tube )?videos|shorts)( section| page)?( please)?\W*$/i;
/** "Go to work", "show me your skills", or just "experience". */
export function sectionAsked(text: string): AnswerId | undefined {
  if (/\b(how|where) (can|do|could|should) (i|we) (contact|reach|email|e-mail|write to|message|get in touch)\b|\b(send|write|drop) (you )?an? (e-?mail|message)\b|\b(your|the) (contact|email|linked ?in|github) (details|info|information|address|page|link|profile)?\W*$/i.test(text) && !/what('s| is) (your|the) email/i.test(text)) return 'go-contact';
  if (/\bwhere (did|have) you work(ed)?( before| so far| until now)?\W*$/i.test(text)) return 'go-experience';
  if (!GO.test(text) && !ALONE.test(text)) return;
  if (projectMeant(text) && !EXPERIENCE.test(text)) return; // that is one project, not all of them
  if (/\b(you ?tube|videos|shorts)\b/i.test(text)) return 'go-videos';
  if (EXPERIENCE.test(text)) return 'go-experience';
  if (/\b(education|degrees)\b/i.test(text)) return 'go-education';
  if (SKILLS.test(text)) return 'go-skills';
  if (/\bcertif/i.test(text)) return 'certificates';
  if (/\b(contact|e-?mail|mail|linked ?in|git ?hub|reach you)\b/i.test(text)) return 'go-contact';
  if (/\b(work|projects?)\b/i.test(text)) return 'projects';
}

const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]);
const kinds: [asked: RegExp, tool: RegExp, line: string][] = [
  [/database|\bdata\b|store[ds]?\b|\bsql\b|cache/i, /sql|mongo|redis|\bs3\b/i, 'The data sits in'],
  [/front.?end|\bui\b|screens?\b|dashboard/i, /react|angular|next|ngrx|rxjs|tailwind|gsap|lenis|framer/i, 'On the screen it is'],
  [/back.?end|\bapis?\b|server side/i, /nest|express|orkes/i, 'Behind it is Node.js, with'],
  [/queue|messag|event|kafka/i, /kafka|bus|activemq|sqs/i, 'The services talk through'],
  [/cloud|host|deploy|release|devops|pipeline|run on/i, /aks|docker|jenkins|azure devops|terraform|fargate|lambda|cloudwatch|github actions/i, 'It ships and runs with'],
  [/\bai\b|openai|machine learning|model/i, /openai|ocr|machine learning|orkes/i, 'For the clever part it uses'],
];

/** A question about one project, answered from its facts. Undefined when the question is about something else. */
export function aspectOf(question: string, project: Project, said: string[]): string | undefined {
  if (/\b(overall|in general|other projects?|your (whole |tech |entire )?(stack|skills?|career|background))\b/i.test(question)) return;
  const fresh = (...ways: string[]) => ways.find((text) => !said.includes(text));
  const name = project.company.split(',')[0];
  for (const [asked, tool, line] of kinds) {
    if (!asked.test(question)) continue;
    const used = project.stack.filter((item) => tool.test(item));
    if (used.length) return fresh(`${line} ${list(used)}.`, `In this project, ${list(used)}.`, `Still ${list(used)}. I can tell you why, if you write to me.`);
  }
  if (/\b(built|made|written|developed) (with|in|on)\b|\bstack\b|technolog|\btools?\b|framework|language|what (did|do) you use/i.test(question)) {
    return fresh(`This one is built with ${list(project.stack)}.`, `The main pieces are ${list(project.stack.slice(0, 5))}.`, `${list(project.stack.slice(0, 3))} do most of the work, and the rest of the list is on the page.`);
  }
  if (/\b(your|you) (own )?(role|part|job|do|did|contribut\w*|responsib\w*|build|built)\b|what did you|responsib/i.test(question)) {
    const did = project.did.map((text) => text.replace(/\.$/, ''));
    return fresh(...Array.from({ length: Math.ceil(did.length / 2) }, (_, i) => `${i ? 'Also: ' : 'My part: '}${did.slice(i * 2, i * 2 + 2).map((text) => text[0].toLowerCase() + text.slice(1)).join('. I also ')}.`.replace(/: (\w)/, (_, letter) => `: I ${letter}`)));
  }
  if (/result|impact|outcome|numbers?\b|benefit|improve|achiev|success|save/i.test(question)) {
    const results = list(project.stats.map(([value, label]) => `${value} ${label}`));
    return fresh(`The result: ${results}.`, `In numbers, ${results}.`, `For ${name}, it came down to this: ${results}.`);
  }
  if (/\bwhen\b|how long|which year|what year|\bdates?\b/i.test(question)) {
    const job = jobs.find((item) => item.project === project.id);
    return job && fresh(`That was at ${job.company.split(/[,(]/)[0].trim()}, ${job.dates}.`, `${job.dates}, while I was ${job.role} there.`);
  }
  if (/how (does|do|did|is|it)|\bworks?\b|\bflow\b|\bsteps?\b|process/i.test(question)) {
    const steps = project.flow.map(([step]) => step[0].toLowerCase() + step.slice(1));
    return fresh(`It goes like this: ${list(steps)}.`, `${steps.length} steps, and ${steps.at(-1)} at the end. Say "show me how it works" and I will run it for you.`);
  }
  if (/\bwhy\b|problem|purpose|\bgoal\b|\bneed(ed)?\b|what is (it|this) for|who (is|was) it for/i.test(question)) return fresh(...project.about);
  if (/\btry\b|\bplay\b|\buse it\b|\btest it\b/i.test(question) && 'hint' in project.try) return fresh(project.try.hint);
}
