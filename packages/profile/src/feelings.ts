import { answerIdOf } from './films';

/** What goes with an answer. The robot acts it out, and on a call so does he when it is a funny one. */
export type Feeling = 'greet' | 'proud' | 'yes' | 'funny' | 'puzzled' | 'sad';

const feelings: [RegExp, Feeling][] = [
  [/^(greeting|hello|how-are-you|thanks|go-contact|contact|help)$/, 'greet'],
  [/^(vialto|betterment|healthcare|new-york|cafe|nexora|balam|strengths|at-|certificates|ai-work|show-|part-|education)/, 'proud'],
  [/^(walk-|go-|went-|did-|open-|through-|end-|ask-|look-|projects|availability|relocat)/, 'yes'],
  [/^(fallback|off-topic|not-known|say-again|say-again-help|which-place)$/, 'puzzled'],
  [/^no$/, 'sad'],
];

export function feelingOf(answer: string): Feeling | undefined {
  const id = answerIdOf(answer);
  if (id) return feelings.find(([pattern]) => pattern.test(id))?.[1];
  return /joke|walks into a bar|go broke|shortest|not get it straight|naming things|my song/i.test(answer) ? 'funny' : 'yes';
}
