/**
 * How a question lands on his face, before he answers it. Typed or on a call.
 * laugh: a funny one. sweat: a tough one. shock: nothing to do with him. shrug: he has no answer.
 */
export type Mood = 'laugh' | 'sweat' | 'shock' | 'shrug';

const moods: [RegExp, Mood][] = [
  [/\bjokes?\b|make me laugh|funny|\bhaha|\blol\b|entertain me|sing (me|a|for)|can you (dance|sing)|marry me|girlfriend|boyfriend|date me|i love you|meaning of life/i, 'laugh'],
  [
    /weakness|salary|compensation|how much do you (make|earn|charge)|why should (we|i)|why did you leave|\bfail(ed|ure)?\b|\bfired\b|mistake|regret|worst|(hard|tough|difficult|challeng)\w*|under pressure|\bgap\b|cap theorem|big.?o\b|time complexity|deadlock|race condition|exactly.once|system design|distributed transaction|two.phase commit|event loop|garbage collect/i,
    'sweat',
  ],
  [
    /bitcoin|crypto|ethereum|(stock|share|gold|oil|petrol) price|weather|forecast for|cricket|football|soccer|\b(nba|ipl|nfl|fifa)\b|who won|election|president|prime minister|politic|religio|recipe|biryani|pizza|horoscope|lottery|capital of|\b(aliens?|ghosts?)\b|homework|(latest|today.?s) news|news today|movie|\bwife\b|\bhusband\b|\bstupid\b|\bidiot\b|\buseless\b|how old|what(.?s| is) \d+ ?[-+*/x] ?\d/i,
    'shock',
  ],
];

export const moodOf = (question: string) => moods.find(([pattern]) => pattern.test(question))?.[1];
