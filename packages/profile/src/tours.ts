import { derive, refill } from './derive';
import { projects } from './facts';

/** What he does on screen while he says a line. Targets are `data-tour` names in the working models, and
 * the words on a button inside his own apps. */
export interface Step {
  say: string;
  /** `press` a button, `set` a slider, or just `look` at something. */
  act: 'press' | 'set' | 'look';
  target: string;
  value?: number;
  /** Left out when it isn't there, because it was done before. */
  optional?: boolean;
  /** For the recorded walk through a real website: the second at which the line starts. */
  at?: number;
}

/** He shows a project working and explains each step as it happens. By project id. */
export const tours: Record<string, Step[]> = {
  'betwen-us': [
    { at: 0, act: 'look', target: 'film', say: 'This is the real café site. The beans fly in and the cup fills as you scroll.' },
    { at: 6.6, act: 'look', target: 'film', say: 'Keep scrolling and the story carries on: the coffee being ground, then the drinks.' },
    { at: 13.2, act: 'look', target: 'film', say: 'Here you pick a drink, with the arrows, a swipe or the thumbnails.' },
    { at: 18.6, act: 'look', target: 'film', say: 'And this is the full menu, 90 items with search and filters.' },
  ],
  vialto: [
    { act: 'press', target: 'case-0', say: "Here are three made-up cases. I'll take Maya, who is moving from Toronto to Berlin." },
    { act: 'press', target: 'run', say: 'I run it. The software reads the form and pulls out the details, so nobody types them in.' },
    { act: 'look', target: 'draft', say: 'Then it writes a draft and stops there on purpose, because a person has to check it.' },
    { act: 'press', target: 'back', say: "I want more in this one, so I send it back." },
    { act: 'press', target: 'approve', say: 'Draft two adds the next steps. I approve it, and only now does it go out.' },
    { act: 'look', target: 'steps', say: 'That is the whole idea: the machine does the paperwork, a person makes the decision.' },
  ],
  betterment: [
    { act: 'look', target: 'checks', say: 'This is a small portfolio. Every order has to pass these checks before it moves.' },
    { act: 'set', target: 'amount', value: 30000, say: "First a bad one. 30,000 dollars is more than the cash there is, so it's blocked." },
    { act: 'set', target: 'amount', value: 5000, say: 'Now 5,000. Both checks turn green.' },
    { act: 'press', target: 'order', say: 'I place it, and it clears, then settles, one step at a time.' },
    { act: 'look', target: 'ledger', say: 'And the ledger matches the portfolio. That is the number an advisor has to trust.' },
  ],
  'state-of-ny': [
    { act: 'look', target: 'servers', say: 'Payments keep arriving, and each one goes to a server that is running.' },
    { act: 'press', target: 'server-1', say: 'I stop one server. The other three pick up its work straight away.' },
    { act: 'press', target: 'server-1', say: 'I bring it back, so we are ready to release.' },
    { act: 'press', target: 'release', say: 'Now version 2. One server leaves, gets updated and comes back, then the next one. Payments never wait.' },
    { act: 'look', target: 'totals', say: 'Every server is on version 2. Look at the lost count: zero.' },
  ],
  healthcare: [
    { act: 'press', target: 'member-0', say: 'Rosa needs a knee MRI. She is covered, but that scan needs approval first.' },
    { act: 'press', target: 'submit', say: 'If the provider sends the claim now, it comes straight back, with the reason.' },
    { act: 'press', target: 'approval', say: 'So we ask for the approval, and the second check turns green.' },
    { act: 'press', target: 'submit', say: 'Now the claim goes through, and the provider is told straight away.' },
  ],
  nexora: [
    { act: 'look', target: 'Overview', say: 'This is what a sales team sees in the morning: what was won, what is open, and the forecast.' },
    { act: 'press', target: 'Pipeline', say: 'Here is every open deal, in columns. You drag one along as it moves forward.' },
    { act: 'press', target: 'Schedule', say: "Then the team's calendar. Calls, meetings and tasks, all in one place." },
    { act: 'press', target: 'Finance', say: 'A won deal ends up here, as an invoice. This tells you who still has to pay.' },
    { act: 'press', target: 'Automations', say: 'And these are the follow-ups nobody has to remember. The app does them.' },
    { act: 'press', target: 'Growth', say: 'It all adds up in the reports. Now you try it, everything can be pressed.' },
  ],
  balam: [
    { act: 'press', target: 'Exercises', say: 'These are the exercises, 110 of them. Tap one and it shows you how.' },
    { act: 'press', target: 'Home', say: 'You can build your own workout, but there are ready-made ones too.' },
    { act: 'press', target: 'Add Full body basics', optional: true, say: "I'll take the full body one. Five exercises, three rounds." },
    { act: 'press', target: 'Start Full body basics', say: 'One tap, and it starts. It counts, it tells me what is next, and when to rest.' },
    { act: 'press', target: 'Pause', say: "I'll pause it there, before somebody has to do the push-ups. Your turn." },
  ],
};

/** What he says before he starts, one for each project. */
const openers: Record<string, string> = {
  'betwen-us': "Of course. Here's the café site at work. Watch the page and I'll talk you through it.",
  vialto: "Sure. I'll run a case for you and explain each step while it happens.",
  betterment: "Happy to. I'll place a trade, one bad and one good, and tell you what it's doing.",
  'state-of-ny': "Yes, let me break something on purpose. I'll stop a server, then release a new version, and explain as I go.",
  healthcare: "Sure. I'll send in a claim that gets refused, then fix it, and explain it as we go.",
  nexora: "Sure. I'll click through the sales app and tell you what each part is for.",
  balam: "Of course. I'll set up a workout and start it. You can stay seated.",
};

const SHOW = 'show-';
export const showIdOf = (projectId: string) => SHOW + projectId;
export const shownProject = (id?: string) => (id?.startsWith(SHOW) ? id.slice(SHOW.length) : undefined);
export const shows: { id: string; text: string }[] = [];
derive(() => refill(shows, projects.map(({ id }) => ({ id: showIdOf(id), text: openers[id] ?? "Here it is. This one I can't run for you, but have a look around." }))));

/** "Show me how it works", "can I see it in action". */
export const wantsToWatch = (question: string) =>
  /\b(show|watch|see|demo|demonstrat\w*|run|play)\b.*(\b(it|this|that|they|one|project|app|system|site|platform) works?\b|\b(working|action|demo|live|running)\b)|\bdemo\b|\bin action\b|\bworking (model|project|demo)\b/i.test(question);
