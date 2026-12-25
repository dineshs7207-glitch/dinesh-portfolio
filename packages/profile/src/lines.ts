import script from './answers.json';

export type AnswerId = string;

/** Words he can be heard saying: a whole film, or the part of one between two seconds. */
export interface Part {
  text: string;
  film?: AnswerId;
  from?: number;
  to?: number;
}

const film = new Map<AnswerId, string>(script.map(({ id, text }) => [id, text]));
export const filmText = (id: AnswerId) => film.get(id)!;

/** Single sentences cut out of the films, so that he can say more with the same voice. Times are in seconds. */
export const cuts = {
  know: { text: 'What would you like to know about my work?', film: 'how-are-you', from: 2.8 },
  knowWhat: { text: "What would you like to know? My projects, my tools, or where I've worked?", film: 'hello', from: 2 },
  askMe: { text: "Ask me about my projects, the tools I use, or where I've worked.", film: 'greeting', from: 5.45 },
  allYours: { text: "Ask me about my work, my projects or my background, and I'm all yours.", film: 'off-topic', from: 3.5 },
  tryAsking: { text: 'Try asking about my projects, my tech stack or my background.', film: 'fallback', from: 3.5 },
  takeYou: { text: "Tell me where, and I'll take you there.", film: 'site', from: 11.5 },
  work: { text: 'An AI workflow platform, trade settlement, state payments, healthcare claims, and a café website.', film: 'projects', from: 1.45, to: 9.2 },
  which: { text: 'Which one shall I walk you through?', film: 'projects', from: 9.3 },
  inFront: { text: 'React, Next.js and Angular in front.', film: 'stack', from: 0, to: 3.7 },
  behind: { text: 'Node.js and NestJS behind.', film: 'stack', from: 3.8, to: 6.5 },
  runsOn: { text: 'PostgreSQL, MongoDB and Redis for data, and it all runs on Docker and Kubernetes.', film: 'stack', from: 6.8 },
  dashboards: { text: "I've built trading dashboards in Angular and the Vialto platform in React.", film: 'frontend', from: 6.85 },
  azure: { text: 'Azure is the cloud I know best, from Kubernetes to Azure OpenAI.', film: 'cloud', from: 0, to: 6.35 },
  otherClouds: { text: "I've also run healthcare services on AWS, and I'm certified on Google Cloud too.", film: 'cloud', from: 6.45 },
  pipelines: { text: 'Changes go through automated pipelines, with quality checks, before they go live.', film: 'devops', from: 5.85 },
  coverage: { text: 'For State of New York, we kept coverage above 85%.', film: 'testing', from: 3 },
  auditors: { text: "I've also worked with auditors on SOX and FINRA rules, and with HIPAA in healthcare.", film: 'security', from: 5.9 },
  tuned: { text: 'At Betterment I tuned more than 20 million records, by splitting up big tables and adding the right indexes.', film: 'data', from: 2.85 },
  rightNow: { text: "Right now I'm at Vialto Partners, where I build AI that takes the paperwork off people's desks.", film: 'about', from: 5.45 },
  reads: { text: 'It reads questionnaires, drafts the responses, and a person approves the sensitive steps.', film: 'vialto', from: 4.8, to: 11.55 },
  effort: { text: 'It cut manual effort by 70 percent.', film: 'vialto', from: 11.6 },
  finalSay: { text: 'It reads the documents and writes the first draft, my code checks it, and a person has the final say.', film: 'ai-work', from: 4.3 },
  mentor: { text: 'I mentor developers through design and code reviews, and at Betterment I led epics for settlement.', film: 'team', from: 3.85 },
  expensive: { text: "And I've done that where mistakes are expensive, in finance and healthcare.", film: 'strengths', from: 7.1 },
  email: { text: 'My email is on my resume, so please write to me there.', film: 'private', from: 4.25 },
  faster: { text: 'That made lookups 40 percent faster.', film: 'betterment', from: 6.6 },
  stages: { text: 'So we moved them over in stages, and released with zero downtime.', film: 'new-york', from: 5.7 },
  goodTalking: { text: 'It was good talking with you.', film: 'thanks', from: 2, to: 4.65 },
} satisfies Record<string, Part>;

const known: Part[] = [...script.map(({ id, text }): Part => ({ text, film: id })), ...Object.values(cuts)].sort((a, b) => b.text.length - a.text.length);

const sentencesIn = (text: string) => text.match(/[^.!?\n]+[.!?]+(?=\s|$)|[^.!?\n]+(?=\n|$)|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];

/** Splits an answer into what he can say on film and what can only be read. */
export function partsOf(answer: string): Part[] {
  const parts: Part[] = [];
  let rest = answer.trim();
  while (rest) {
    const spoken = known.find(({ text }) => rest.startsWith(text));
    const text = spoken?.text ?? sentencesIn(rest)[0];
    const last = parts.at(-1);
    if (spoken) parts.push(spoken);
    else if (last && !last.film) last.text += ` ${text}`;
    else parts.push({ text });
    rest = rest.slice(rest.indexOf(text) + text.length).trim();
  }
  return parts;
}

/** True when every word of it can be heard. */
export const isSpoken = (answer: string) => partsOf(answer).every(({ film: id }) => id);

/** The first call opens with who he is. Later ones, and coming back from a pause, only ask what is next. */
export const callGreeting = filmText('greeting');
export const againGreetings = [cuts.know, cuts.takeYou, cuts.knowWhat, cuts.allYours, cuts.askMe].map(({ text }) => text);
