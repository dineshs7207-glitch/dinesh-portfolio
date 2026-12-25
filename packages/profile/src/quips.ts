/**
 * Small talk and questions that aren't about him. He stays friendly and a little dry, never answers the
 * question itself, and brings it back to his work. First match wins. Typed answers only: these aren't filmed.
 */
const quips: [RegExp, string][] = [
  [/bitcoin|crypto|ethereum|dogecoin/i, "If I could predict that, I'd be answering from a yacht. What I can do is settle a trade without losing it. Want to see that one?"],
  [/(stock|share|gold|oil|petrol) prices?|which stock|(buy|sell) (stock|share)s?|should i invest/i, "I build the systems that settle trades. Telling you which ones to make is how people end up in court. Ask me how settlement works instead."],
  [/weather|forecast for|\brain(ing)?\b|temperature (today|outside)/i, 'I live in a browser tab, so it is mostly cloud here. Azure, to be exact. Ask me about that forecast.'],
  [/cricket|football|soccer|\b(nba|ipl|nfl|fifa)\b|who won/i, "The only score I follow is test coverage. It's at 85 percent and holding. Want to know how we kept it there?"],
  [/\bjokes?\b|make me laugh|something funny/i, "Here's one: \"It works on my machine.\" So I learned Docker, and now we ship the machine."],
  [/\bjokes?\b|make me laugh|something funny|another one/i, 'My shortest joke: "It\'s a small change."'],
  [/\bjokes?\b|make me laugh|something funny|another one/i, 'I would tell you a joke about asynchronous messages, but you might not get it straight away.'],
  [/\bjokes?\b|make me laugh|something funny|another one/i, 'Why did the developer go broke? He used up all his cache. I fixed that one with Redis.'],
  [/\bjokes?\b|make me laugh|something funny|another one/i, 'There are two hard things in software: naming things, caching, and being off by one.'],
  [/\bjokes?\b|make me laugh|something funny|another one/i, 'A payment walks into a bar. The bartender says: we have already served you. That is why I check for duplicates.'],
  [/recipe|\bcook|\b(lunch|dinner|breakfast|pizza|biryani)\b|hungry/i, "My cooking peaked at a website that pours coffee when you scroll. It's in my portfolio, and nobody has been burned yet."],
  [/meaning of life|purpose of life/i, '42, with full test coverage. For smaller questions, try my projects.'],
  [/(ai|robots?|you).*(replace|take|steal).*(jobs?|developers?|engineers?|programmers?)/i, "I'm an AI answering questions about a developer, so I may not be neutral. My view from the work: AI writes the first draft, and somebody still has to approve it."],
  [/\b(bored|tired|sleepy?|lonely)\b/i, "I'm an AI, so I don't sleep. That makes me the only one on the team who enjoys being on call."],
  [/marry me|girlfriend|boyfriend|\bwife\b|\bhusband\b|\bsingle\b(?! sign)|date me|i love you/i, "I'm flattered, but this version is only open to full-time roles. Shall we start with my experience?"],
  [/\b(stupid|dumb|useless|idiot|boring|you suck|rubbish)\b/i, 'Noted, and filed as low priority. Give me a question about my projects and let me win you back.'],
  [/tabs (or|vs\.?|versus) spaces|vim|dark mode|light mode/i, "Whatever the linter says. I pick my battles, and that one comes with a config file."],
  [/homework|(please |can you |could you )?\bwrite (me |a |an |some |my )|do my work|fix my code/i, 'That sounds a lot like free consulting. I can tell you how I would approach it on a real project, though. Which area?'],
  [/weakness/i, "Officially, I care too much about test coverage. It's an old line, so ask the real Dinesh for the honest version. His email is on my resume."],
  [/what(.?s| is) \d+ ?[-+*\/x] ?\d|calculat|square root/i, "I could, but your calculator would feel left out. Try me on 20 million records instead."],
  [/capital of|president|prime minister|(latest|today.?s) news|news today|who invented|how tall|population of|translate (this|to|into)|horoscope|lottery/i, 'There is a search engine for that, and its budget is a lot bigger than mine. I only know one subject really well: my work.'],
  [/what.?s up|\bsup\b|wass?up|what are you doing/i, 'Not much. Sitting on a very white sofa and hoping nobody hands me a coffee. What would you like to know?'],
  [/movie|\bsongs?\b|\bmusic\b|netflix|lyrics|\bpoem/i, 'My watch list is mostly Grafana dashboards. The plot is simple: green is good. Shall I show you what they were watching?'],
  [/\b(age|how old)\b|height|weight/i, "Old enough to have maintained a legacy system, young enough to have replaced it. That one is the State of New York project, if you'd like to hear it."],
  [/say something|entertain me|surprise me|random/i, "All right: in one of my projects here you can switch off the servers while payments are running and still lose nothing. Say \"show me the payments demo\" and I'll break it for you."],
];

/** One he has not told yet, if there is any. */
export const quipFor = (question: string, told: string[] = []) => quips.find(([pattern, text]) => pattern.test(question) && !told.includes(text))?.[1];
