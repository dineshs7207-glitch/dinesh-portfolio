import { calledIn, wantsMeeting } from '@portfolio/profile';
import type { BotName } from '../office/bots';

export type TeamOrder = { do: 'meet' } | { do: 'end' } | { do: 'round' } | { do: 'split'; tasks: string[] } | { do: 'discuss'; about: string };
export interface Task { bot: BotName; task: string; /** Looked up on the web, and not in what the bot knows anyway. */ web: boolean }

const MOST = 5;
const VERB = "find out|find|research|compare|look up|look into|look for|search for|search|check on|check|collect|get me|get|figure out|gather|list|count|report on|report|busca|buscar|investiga|compara";
const TEAM = '(?:team|everyone|everybody|guys|bots|all of you|equipo)';
const starts = new RegExp(`^(?:please |can you |could you )?(?:${VERB}) \\S`, 'iu');
const TOLD = [
  new RegExp(`^${TEAM}[,: ]+(?:please )?(.+)$`, 'iu'),
  /^(?:ask|tell|get|have|let|make) (?:the |my )?(?:team|bots|everyone|everybody|others|guys)(?: to)? (.+)$/iu,
  /^(?:split|divide|share)(?: up)? (?:this|these|it|the work|the jobs?|the tasks?)(?: up)?(?: (?:among|between|with) (?:the |my )?(?:team|bots|everyone|everybody))?[:, ]+(.+)$/iu,
  /^(?:give|assign) (?:the |my )?(?:team|bots) (?:this |these |a |some )?(?:jobs?|tasks?|work)?[:, ]*(.+)$/iu,
];
const END = /^(?:(?:ok|okay|alright|thanks|thank you|good)[, ]+)*(?:(?:end|stop|close|finish) (?:the |this )?meeting|(?:the )?meeting (?:is )?over|(?:we are|we're) done(?: here| for (?:now|today))?|that(?:'s| is) (?:all|it)(?: for (?:now|today))?|(?:everyone|everybody),? back to work|back to work(?:,? everyone|,? everybody|,? team)?|dismissed|goodbye everyone|bye everyone|bye everybody|thank you everyone|thanks everyone|thank you all|termina la reuni[oó]n|మీటింగ్ అయిపోయింది|मीटिंग खत्म)(?:,? (?:thanks|thank you))?(?: everyone| everybody| team| ziva| all)?[.!?।]*$/iu;
const ROUND = /^(?:(?:give me |do |let'?s do )?(?:a |the )?(?:full )?round|(?:any )?(?:news|updates?)(?: from (?:everyone|everybody|the team|all of you))?|(?:everyone|everybody)[, ]+(?:report|status|how are you(?: all)?|what(?:'s| is) (?:new|up))|status(?: from everyone| report)?|report(?: everyone)?|(?:give|tell) me (?:your|all|the) (?:reports?|updates?|news)|how is everyone(?: doing)?)[.!?]*$/iu;

/** What the owner wants from the whole team. Outside a meeting only words that name the team count. */
export function teamOrder(said: string, meeting: boolean): TeamOrder | undefined {
  if (wantsMeeting(said)) return { do: 'meet' };
  const text = said.normalize('NFC').replace(/’/g, "'").replace(/^(?:(?:hey|ok|okay) )?ziva[, ]+/iu, '').replace(/\s+/g, ' ').trim();
  if (meeting && END.test(text)) return { do: 'end' };
  if (ROUND.test(text) && (meeting || new RegExp(TEAM, 'iu').test(text))) return { do: 'round' };
  const told = TOLD.map((pattern) => pattern.exec(text)?.[1]).find(Boolean);
  const work = told ?? (meeting ? text : undefined);
  if (!work) return;
  if (starts.test(work) || (told && calledIn(work)?.rest)) return { do: 'split', tasks: partsOf(work) };
  if (told) return { do: 'discuss', about: told };
}

/** "Find hotels in Vegas, cheap flights, and check my site" is three jobs. "Compare tea and coffee" is one. */
export function partsOf(work: string): string[] {
  const named = '(?:mercury|earth|mars|jupiter|venus|saturn|uranus|neptune|pluto)';
  const pieces = work.replace(/[.!?।]+$/u, '').split(new RegExp(`\\s*;\\s*|\\s*,\\s*(?:and then |and |then )?|\\s+(?:and then|then)\\s+|\\s+and\\s+(?=(?:${VERB}|${named})\\s)`, 'iu')).map((piece) => piece.replace(/^(?:please|also|and) /iu, '').trim()).filter((piece) => piece.length > 2);
  const verb = new RegExp(`^(?:${VERB})(?= )`, 'iu').exec(pieces[0] ?? '')?.[0] ?? 'find';
  return pieces.map((piece) => (starts.test(piece) || calledIn(piece) ? piece : `${verb} ${piece}`)).slice(0, MOST);
}

/** Something for one bot to go and look up, rather than to talk about. */
export const isErrand = (text: string) => /^(?:please |can you |could you |go )?(?:find|research|compare|look up|look into|look for|search|busca|investiga|compara) \S/iu.test(text);

const AREAS: [BotName, RegExp][] = [
  ['mercury', /\b(questions?|chats?|conversations?)\b/i], ['uranus', /\b(security|wrong tries|sign.?ins?|hack\w*|door|break.?ins?)\b/i], ['mars', /\b(speed|fast|slow|quick|performance|up and running|online|down)\b/i],
  ['venus', /\b(popular|favou?rite|most (viewed|opened)|like most|sources?)\b/i], ['neptune', /\b(storage|database|disk|server)\b/i], ['pluto', /\bnotes?\b/i],
  ['jupiter', /\b(changes?|versions?|portfolio)\b/i], ['earth', /\b(visitors?|visits?|traffic|people)\b/i],
];
const OURS = /\b(my|our|visitors?|site|website|portfolio|server)\b/i;
/** Who goes out to look for something, those with little else to do first. */
const SCOUTS: BotName[] = ['venus', 'mars', 'earth', 'pluto', 'jupiter', 'mercury', 'uranus', 'saturn', 'neptune'];

/** Ziva's part as the manager: everybody gets what is their own, and what is out on the web goes to whoever is free. */
export function assign(tasks: string[]): Task[] {
  const mine = tasks.map((said): Partial<Task> & { task: string } => {
    const call = calledIn(said);
    const named = call?.who[0] !== 'ziva' ? (call?.who[0] as BotName | undefined) : undefined;
    const task = named ? call!.rest.replace(/^(?:should|can|could|will|please|to) /iu, '') : said;
    const area = OURS.test(task) ? AREAS.find(([, words]) => words.test(task))?.[0] : undefined;
    return { task, bot: named ?? area, web: !area || (!!named && named !== area) };
  });
  return mine.map((one) => {
    const bot = one.bot ?? SCOUTS.find((scout) => !mine.some((other) => other.bot === scout)) ?? 'pluto';
    one.bot = bot;
    return { bot, task: one.task, web: one.web! };
  });
}
/** What is written into the search, without "find me". */
export const searchFor = (task: string) => task.replace(new RegExp(`^(?:please )?(?:${VERB})(?: (?:me|us|out))? (?:(?:for|about|on) )?`, 'iu'), '').trim() || task;
/** Whose job a question in a meeting is about. */
export const concerned = (text: string) => AREAS.filter(([, words]) => words.test(text)).map(([bot]) => bot);
