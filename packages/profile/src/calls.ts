/** Who can be called by name in the admin: Ziva, and her nine bots. Used where the name is heard and where it is answered. */
export type Called = 'ziva' | 'mercury' | 'earth' | 'mars' | 'jupiter' | 'venus' | 'saturn' | 'uranus' | 'neptune' | 'pluto';

/** Also the way speech recognition writes them in the languages Ziva speaks. */
const NAMES: [Called, string][] = [
  ['ziva', 'ziva|zeva|zeeva|zivah|jiva|jeeva|geeva|siva|shiva|diva|జీవా|జివా|జీవ|జివ|जीवा|ज़ीवा|ज़िवा|जिवा'],
  ['mercury', 'mercury|mercurio|మెర్క్యురీ|మెర్క్యూరీ|मरकरी|मर्करी'], ['earth', 'earth|tierra|ఎర్త్|पृथ्वी'], ['mars', 'mars|marte|మార్స్|मार्स'], ['jupiter', 'jupiter|j[uú]piter|జూపిటర్|జుపిటర్|जुपिटर|जूपिटर'],
  ['venus', 'venus|వీనస్|वीनस'], ['saturn', 'saturn|saturno|సాటర్న్|శాటర్న్|सैटर्न|सेटर्न'], ['uranus', 'uranus|urano|యురేనస్|यूरेनस|युरेनस'], ['neptune', 'neptune|neptuno|నెప్ట్యూన్|नेपच्यून|नेप्च्यून'], ['pluto', 'pluto|plut[oó]n|ప్లూటో|प्लूटो'],
];
const ANY = NAMES.map(([, words]) => words).join('|');
const whoIs = (word: string) => NAMES.find(([, words]) => new RegExp(`^(?:${words})$`, 'iu').test(word))?.[0];

const GREETING = 'hey|hi|hello|ok|okay|yo|oye|hola|arey|arre|good (?:morning|afternoon|evening)|ఏయ్|హాయ్|अरे|हे';
const FETCH = 'ask|tell|call|get|bring|wake up|wake|let me (?:talk|speak) (?:to|with)|i (?:want|need) to (?:talk|speak) (?:to|with)|can i (?:talk|speak) (?:to|with)|(?:talk|speak) (?:to|with)|where is|where\'s';
const FIRST = new RegExp(`^(?:(${GREETING})[, ]+)?(?:(${FETCH})[, ]+)?(?:my |the )?(${ANY})(?:(?:,? and |, | y | और | మరియు )(${ANY}))?(?=[\\s,.:!?]|$)([,:.!?]?)\\s*([\\s\\S]*)$`, 'iu');
const LAST = new RegExp(`^(are you (?:there|here|awake)|come(?: here| on)?|wake up|listen|good (?:job|work|morning|evening|night)|well done|thanks|thank you|bye|goodbye|see you|that's all|ven|gracias|ad[ií]os)[, ]+(${ANY})[.!?]*$`, 'iu');
/** "Mars is red" is about a planet, and "Shiva was here" about somebody else. */
const ABOUT = /^(?:is|was|were|are|has|had|have|and|or|the|will|would|rover|mission|planet|surface|bars?|williams|es|está)(?![\p{L}\p{M}])|^['’]s /iu;

export interface Call { who: Called[]; /** What they were told, without the name. */ rest: string }

/** Whether somebody is called, and what is said to them. */
export function calledIn(said: string): Call | undefined {
  const text = said.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!text || text.length > 1000) return;
  const last = LAST.exec(text);
  if (last) return { who: [whoIs(last[2])!], rest: last[1] };
  const first = FIRST.exec(text);
  if (!first) return;
  const [, greeting, fetch, name, second, mark, rest] = first;
  if (!mark && !greeting && !fetch && !second && ABOUT.test(rest)) return;
  // "Siva" and "Diva" are also other people. Heard like that, it has to look like a call.
  const who = [whoIs(name)!, ...(second ? [whoIs(second)!] : [])];
  return { who: [...new Set(who)], rest: rest.replace(/^(?:to |that )/iu, (word) => (fetch ? '' : word)).trim() };
}

const MEETING = /^(?:(?:hey|ok|okay|please|now|and|ziva)[, ]+)*(?:(?:let'?s|let us|can (?:we|you)|i want to|we need to|we should|time for) )?(?:(?:call|start|have|hold|begin|open|do|run|set up) )?(?:a |the |an |our )?(?:quick |new |short |big )*(?:(?:team|group|staff|office|bots?|full) )?meeting(?: time)?(?: (?:now|please|with (?:everyone|everybody|the team|the bots|all (?:of )?the (?:agents|bots))))*[.!?]*$|^(?:ziva[, ]+)?(?:(?:call|gather|get|bring|assemble) (?:everyone|everybody|the team|the bots|all (?:of )?(?:the |my )?(?:agents|bots))(?: together| here| in| to the meeting(?: room)?)?|(?:everyone|everybody|team|all agents|all bots),? (?:assemble|gather|come (?:here|together)|to the meeting(?: room)?))(?: now| please)*[.!?]*$|^(?:llama a (?:una )?reuni[oó]n|reuni[oó]n(?: de equipo)?|మీటింగ్(?: పెట్టు| స్టార్ట్ చెయ్యి)?|అందరినీ పిలువు|meeting (?:pettu|bulao|shuru karo)|मीटिंग(?: बुलाओ| शुरू करो)?|सबको बुलाओ)[.!?।]*$/iu;
export const wantsMeeting = (said: string) => MEETING.test(said.normalize('NFC').replace(/’/g, "'").replace(/\s+/g, ' ').trim());
