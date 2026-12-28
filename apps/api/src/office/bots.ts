export const botNames = ['mercury', 'earth', 'mars', 'jupiter', 'venus', 'saturn', 'uranus', 'neptune', 'pluto'] as const;
export type BotName = (typeof botNames)[number];

export const actions = ['clear-questions', 'clear-visits', 'undo-change', 'sign-out-others', 'clear-notes'] as const;
export type Action = (typeof actions)[number];
export interface Wish { action: Action; what: string; why: string; basis?: number }

/** What each of them looks after. One without a source yet says so. Nobody makes up work. */
export interface BotState { name: BotName; job: string; fact: string; short: string; mood: 'happy' | 'proud' | 'worried' | 'curious' | 'sleepy' | 'love'; connected: boolean }

export const manner: Record<BotName, string> = {
  mercury: 'quick and chatty', earth: 'curious about everybody', mars: 'a worrier who loves speed', jupiter: 'proud of good work', venus: 'charming and a little vain',
  saturn: 'in love with numbers', uranus: 'suspicious of everybody, in a sweet way', neptune: 'sleepy', pluto: 'small and very eager',
};

/** Jobs that delete something or change the site. The bot only asks for them; they happen after a yes. */
const wishes: [BotName, RegExp, Action][] = [
  ['mercury', /\b(delete|clear|remove|erase|throw away)\b.*\b(questions?|chats?|conversations?|messages?)\b/i, 'clear-questions'],
  ['earth', /\b(delete|clear|remove|erase|forget)\b.*\b(visits?|visitors?)\b/i, 'clear-visits'],
  ['jupiter', /\b(undo|revert|take back|go back)\b/i, 'undo-change'],
  ['uranus', /\b(sign|log|kick|throw)\b.*\bout\b/i, 'sign-out-others'],
  ['pluto', /\b(delete|clear|remove|erase|forget)\b/i, 'clear-notes'],
];
const NOT = /\b(don'?t|do not|never|not|why|how|did|what)\b/i;
export const wishIn = (bot: BotName, text: string) => (NOT.test(text) ? undefined : wishes.find(([name, words]) => name === bot && words.test(text))?.[2]);

export const isStatus = (text: string) => text.length < 80 && /\b(how('s| is| are) (it|things|you|work|everything|your)|status|progress|report|any news|working on|what are you doing|what do you do|your job)\b/i.test(text);
export const isCost = (text: string) => /\b(cost|costs|price|expensive|money do you)\b/i.test(text);
