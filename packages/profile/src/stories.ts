import { derive, refill } from './derive';
import { projects, type Project } from './facts';

/** How he tells each project when somebody wants all of it. One stop for each part of its page, from the top down. */
interface Story {
  /** What he calls it in a sentence. */
  name: string;
  short: string;
  about: string;
  result: string;
  did: string;
  how: string;
  stack: string;
}

const stories: Record<string, Story> = {
  'betwen-us': {
    name: 'the café website, Betwēn Us',
    short: 'the café website',
    about: "So, this is a real café in Hyderabad. They wanted a site that feels like the place: calm, warm, and a little playful. I didn't want it to be just another menu page.",
    result: "And the useful things stay close. All 90 menu items can be searched, and you're never more than two taps from ordering, calling or getting directions.",
    did: "My favourite part is the coffee. I tied a short film to the scroll, so you pour the cup yourself. Then I built the drink picker, and the whole menu with live search.",
    how: "You scroll and the coffee pours, you pick a drink, you find it on the menu. And every change I make is checked and goes live by itself.",
    stack: "Underneath it's Next.js, React and TypeScript, and GSAP does the movement. The hard bit was keeping all that light enough for a small phone.",
  },
  vialto: {
    name: 'the AI workflow platform at Vialto Partners',
    short: 'the Vialto platform',
    about: "Okay, so when people move to another country for work, every case starts with a long questionnaire and ends with documents that have to be right. Somebody used to do all that by hand.",
    result: "What it changed: 70 percent less manual work, and cases move 60 percent faster. The same team can handle twice as much.",
    did: "I built the workflow platform, and the pipelines that read the documents and check what the AI wrote. When a step fails, it tries again by itself, so nobody has to babysit it.",
    how: "A questionnaire comes in, the software reads it and pulls out the details, and AI writes a first draft. Then it stops and waits, because a person has the final say.",
    stack: "It's React and Next.js in front, NestJS behind, with Orkes running the workflow and Azure OpenAI doing the writing.",
  },
  betterment: {
    name: 'the trading platform at Betterment',
    short: 'the Betterment one',
    about: "Betterment looks after people's money. Before anyone can trust the number on a dashboard, a trade has to pass its checks, clear, settle and match the ledger. I worked on that whole path.",
    result: "Two numbers I like here: we tuned over 20 million records, and portfolio lookups got 40 percent faster.",
    did: "I led the work on matching trades, settlement and balancing the ledger. I also moved portfolio data into a cache, which is why the dashboards feel quick, and built a check that flags suspicious transactions.",
    how: "A trade comes in and gets checked. It clears step by step in the background, the ledger is compared, and the advisor sees it live.",
    stack: "Angular on the screen, NestJS behind it, PostgreSQL and SQL Server for the data, and Azure Service Bus carrying the events.",
  },
  'state-of-ny': {
    name: 'the payments project for the State of New York',
    short: 'the New York project',
    about: "This one was like changing the engine while driving. The accounting and treasury apps were old, but payments couldn't stop for a single day while we replaced them.",
    result: "And they didn't. We released with zero downtime, and kept test coverage above 85 percent.",
    did: "I moved the old applications into small services, one piece at a time, and built the dashboards for payments, revenue and budgets. I also sat with the auditors, which teaches you patience.",
    how: "Old and new ran side by side. We moved one part, watched it in production, then moved the next. During a release, one server steps out, gets updated and comes back.",
    stack: "That's Angular and NestJS, with ActiveMQ between the services, and Docker, Kubernetes and Jenkins for the releases.",
  },
  healthcare: {
    name: 'the healthcare project at 7Conserve',
    short: 'the healthcare project',
    about: "A clinic needs to know three things, fast. Is this person covered, does this need approval first, and what happened to the claim. That used to take far too long.",
    result: "Now the answer comes back in real time, and everything runs in line with HIPAA, the American privacy rules for health data.",
    did: "I built the services that answer those questions, and the dashboards that providers and care coordinators use. I also tuned the database, because a slow report is a bug too.",
    how: "First it checks the member, then whether approval is needed, then it decides the claim. And the provider hears back straight away.",
    stack: "React in front, NestJS and Express behind, PostgreSQL for the data, all running on Amazon's cloud.",
  },
  nexora: {
    name: 'Nexora, my sales app',
    short: 'Nexora',
    about: "I made this one on my own. Small teams keep deals in one tool, meetings in another and invoices in a third, and something always falls in between. So I put it all in one place.",
    result: "It has seven work areas in one app, and it takes one tap to see who still has to pay. That's usually the first thing people want to know.",
    did: "I designed every screen, for desktop and phone, and built the deal board, the calendar, the invoices and the reports. The part I like most is the automations.",
    how: "A lead comes in, and you drag it along the board as it moves. The follow-ups happen by themselves, and a won deal ends up as an invoice.",
    stack: "It's React and TypeScript, with Supabase and a Node.js API behind it. And it's running right here, so you can press anything.",
  },
  balam: {
    name: 'Balam, my fitness app',
    short: 'Balam',
    about: "Balam is for people who train at home and don't want to think about it. You press start, and it tells you what to do and when to rest.",
    result: "There are 110 exercises in it, each one drawn, and five workouts that are ready to go. One tap and you're moving.",
    did: "I built the whole thing: the timer with its rounds and breaks, the streaks and badges, and groups so friends can train together. And it works without an account.",
    how: "You pick a workout or build your own, the timer runs it, and your streak grows. Then your friends see it, and now you can't skip a day.",
    stack: "It's React Native with Expo, so I wrote it once and it runs on phones and in this browser. Supabase keeps the data.",
  },
};

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
/** Said whenever a project opens on a call. */
const invitations: ((name: string) => string)[] = [
  (name) => `Okay, here's ${name}. Should I explain it quickly, walk you through the whole project, or do you have a question about it?`,
  (name) => `This is ${name}. Want the short version, the full walk-through, or is there something specific you'd like to ask?`,
  (name) => `${capital(name)}, here we are. I can sum it up, take you through all of it, or just answer your questions. What would you like?`,
  (name) => `Alright, ${name}. Shall I give you the quick story, show you around the entire project, or do you want to ask me something?`,
  (name) => `And here's ${name}. Quick explanation, the whole tour, or do you have a question in mind?`,
];

/** A project added in the admin has no script, so he tells it in the words on its page. */
const told = ({ company, about, summary, stats, did, flow, stack }: Project): Story => ({
  name: company,
  short: company,
  about: about.join(' ') || summary,
  result: stats.length ? `In numbers: ${stats.map((stat) => stat.join(' ')).join(', ')}.` : summary,
  did: did.join(' ') || summary,
  how: flow.length ? `Step by step: ${flow.map(([step]) => step).join(', then ')}.` : summary,
  stack: stack.length ? `It's built with ${stack.join(', ')}.` : summary,
});

const PARTS = ['about', 'result', 'did', 'how', 'stack'] as const;
export type Part = (typeof PARTS)[number];
export const inviteFor = (project: string) => `open-${project}`;
export const throughIdOf = (project: string) => `through-${project}`;
export const invited = (id?: string) => (id?.startsWith('open-') ? id.slice(5) : undefined);
export const finished = (id?: string) => (id?.startsWith('end-') ? id.slice(4) : undefined);
/** The part of a project's page a stop is about. */
export const partOf = (id?: string) => {
  const [, part, project] = id?.match(/^part-([a-z]+)-(.+)$/) ?? [];
  return part ? { part: part as Part, project } : undefined;
};

export const storyWalks: Record<string, string[]> = {};
derive(() => refill(storyWalks, Object.fromEntries(
  projects.map(({ id }) => [throughIdOf(id), [...PARTS.map((part) => `part-${part}-${id}`), `end-${id}`]]),
)));

/** Rebuilt in place, and only for the projects: the lines further down never change. */
export const storyLines: Record<string, string[]> = {};
derive(() => {
  for (const key of Object.keys(storyLines)) if (/^(open|through|part|end)-/.test(key)) delete storyLines[key];
  Object.assign(storyLines, Object.fromEntries(projects.flatMap((project, i) => {
    const { id } = project;
    const story = stories[id] ?? told(project);
    return [
      // Two projects in a row are not introduced with the same words.
      [inviteFor(id), invitations.map((_, n) => invitations[(n + i) % invitations.length](story.name))],
      [throughIdOf(id), [`Sure, ${story.short} from the top. Stop me whenever you like.`, `Happy to. So, ${story.short}. Just jump in if something catches your eye.`, `Of course, let's go through ${story.short} together.`]],
      ...PARTS.map((part) => [`part-${part}-${id}`, [story[part]]]),
      [`end-${id}`, [`And that's ${story.short}. Want to see it running, or shall we go to the next project?`, `So that's ${story.short}, start to finish. Should I show it working, or is there something you'd like to ask?`]],
    ] as [string, string[]][];
  })));
});
storyLines['ask-away'] = ["Sure, go ahead. What would you like to know?", "Of course. Ask me anything about it.", "Go for it, I'm listening.", "Yeah, please. How I built it, what was hard, anything.", "Sure. What's on your mind?"];
storyLines['look-around'] = ["Sure, take your time. I'm right here if you want something.", "No problem, have a look around. Just say my name.", "Of course. Shout when you have a question."];

/** "Open your certifications": he says he is doing it, and asks what they would like once it is there. */
const arriving = (what: string, open: string, ask: string[]) => [
  `Okay, I'm opening ${what}. There you go, ${open}. ${ask[0]}`,
  `Sure, taking you to ${what}. And ${open}. ${ask[1]}`,
  `Alright, ${what}, coming up. Okay, ${open}. ${ask[2]}`,
  `Yep, let's go to ${what}. Here we are, ${open}. ${ask[0]}`,
  `Of course, opening ${what} now. ${open[0].toUpperCase() + open.slice(1)}. ${ask[1]}`,
];
Object.assign(storyLines, {
  'went-work': arriving('my work', "it's open", ['Should I go through all the projects, or is there one you like?', 'Want me to explain them all, or just one?', 'Which one would you like to see?']),
  'went-projects': arriving('all my projects', "they're open", ['Which one would you like to see?', 'Pick one, or I can take you through all of them.', 'Want to see one of them, or all of them?']),
  'went-experience': arriving('my experience', "it's open", ['Want the whole story, or is there one job you want to know about?', 'Should I go through all of it, or do you have a question?', 'Which part would you like to hear about?']),
  'went-skills': arriving('my skills', "they're open", ['Should I go through all of them, or is there one you care about?', 'Want to hear about one of them, or all of them?', 'Anything you want to know more about?']),
  'went-education': arriving('my education', "it's open", ['Want to hear about it, or do you have a question?', 'Should I tell you about it?', 'What would you like to know?']),
  'went-certificates': arriving('my certifications', 'my certifications are open', ['Want me to go through them, or do you have a question?', 'Should I tell you about them?', 'What would you like to know?']),
  'went-contact': arriving('my contact details', "they're open", ['Is there anything else you want to know first?', 'Write to me any time.', 'Anything else I can show you?']),
  'went-videos': arriving('my videos', "they're open", ['Say "play the latest" and I will put it on.', 'Pick one, or say "play the latest".', 'Which one would you like to watch?']),
  'here-videos': ['And these are my videos. Say "play the latest" if you want to watch one.', "Here are my videos. Want me to play the latest one?"],
  'here-websites': ['These are sample websites, by type of business. If you like one, I can make one like it for you.', 'Here are my sample websites. Open one, and tell me if you want the same for your business.'],
  'did-play': ['Okay, here it is. Tap the speaker on it if you want the sound.', "Sure, putting it on. It's silent while we talk, so tap the speaker to hear it.", 'There you go. The sound is off so I can still hear you.'],
  'did-channel': ['Here you go. Tap the red button and it opens my channel on YouTube.', "Sure, it's the red button at the top. It opens my YouTube channel in a new tab."],
  'walk-certificates': ['Sure, all three of them.', 'Happy to.', 'Okay, here they are.'],
  'did-back': ['Okay, going back.', 'Sure, back we go.', 'Yep, going back.', 'Alright, one step back.'],
  'did-louder': ['Is this better?', 'Okay, how about now?', 'There, a bit louder.', 'Can you hear me now?'],
  'did-loudest': ["That's as loud as I go. The rest is up to your speakers.", "Okay, that's my outdoor voice.", "I'm at full volume now. Any better?"],
  'did-quieter': ['Okay, a bit softer.', 'Sure, indoor voice.', 'Better like this?', 'Alright, quieter it is.'],
  'did-city': ['Here is my city. Every building is a piece of my work.', 'Welcome to the city. Pick any building.', 'This is my portfolio from above. Where shall we go?'],
  'did-home': ['Okay, back to the main page.', 'Sure, going home.', 'Yep, back to the start.'],
  'did-resume': ["Okay, opening my resume. There it is, you can download it right there.", "Sure, here's my resume. Take a look, or download it."],
  'did-shots': ['Okay, here are the pictures. Say next to see more.', "Sure, opening the pictures. Just say next or back."],
});
/** Short enough, and said often enough, to have ready before anybody calls. */
export const oftenSaid = ['went-work', 'went-projects', 'went-experience', 'went-skills', 'went-education', 'went-certificates', 'went-contact', 'went-videos', 'did-play', 'did-channel', 'did-back', 'did-home', 'did-city', 'did-louder', 'did-quieter', 'did-resume', 'did-shots', 'ask-away', 'look-around'];
