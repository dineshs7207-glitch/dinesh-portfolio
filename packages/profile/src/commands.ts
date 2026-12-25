import { projectNamed } from './names';

/** Instructions that he carries out himself, by voice or typed. */
export type Command =
  | { do: 'back' | 'next' | 'previous' | 'home' | 'top' | 'bottom' | 'talk' | 'resume' | 'continue' | 'stop' | 'projects-all' | 'shots' | 'ad' }
  | { do: 'call' | 'hang-up' | 'mute' | 'bigger' | 'smaller' | 'clear' | 'robot' | 'robot-stop' }
  /** "Okay", "nice", "hmm": nothing to do and nothing to answer. */
  | { do: 'nod' }
  /** A `bare` one only says "more", so it is about scrolling only just after some. `by` is a share of the screen, or it glides on until "stop". No direction means the same way as before. */
  | { do: 'scroll'; by: number | 'on'; way?: 1 | -1; inside?: boolean; bare?: boolean }
  /** One project, or the one in front of the visitor. */
  | { do: 'open'; project?: string }
  | { do: 'press'; what: string }
  | { do: 'amount'; value: number };

type Name = Exclude<Command['do'], 'press' | 'amount' | 'scroll' | 'open'>;

const commands: [RegExp, Name][] = [
  [/^((go|take me|come|move) )?back( (one|a) (step|page))?$|^(close|exit|leave)( (it|this|that|(the|this) [\w ]+))?$|^((go|take me|come) )?back to (all )?(the |your )?(projects|list)$/, 'back'],
  [/^((go|take me|move|jump|skip) (on |ahead )?to |show me |show |open |see |view )?(the )?(next|skip)( one| project| skill| page| card| step| job| certificate| screen ?shot| picture| photo| image)?( one)?$|^skip (it|this|that)( (one|project))?$/, 'next'],
  [/^(play|start|open|show|see|view|watch|put on)( me)? (the |its |this |your )?(promo |product |launch |app |project )?(ads?|advert|advertisement|commercial|trailer|promo|promo video|video ad|preview video|video|film)( (of|for|from) (this|it|this project|this app|the app))?$/, 'ad'],
  [/^((open|show|see|view|go to|take me to)( me)? )?(the |its |some |all the )?(screen ?shots?|pictures|photos|images)( (of|from) (this|it|this project|the app))?$/, 'shots'],
  [/^((go|take me|move) (back )?to |show me |show |open )?(the )?(previous|last|earlier)( one| project| skill| page| card| step| job| screen ?shot| picture| photo| image)$/, 'previous'],
  [/^((go|scroll|take me|move|jump) )?(all the way )?(down )?(to the )?(very )?(bottom|end)( of (the|this) page)?$|^(go|scroll) all the way down$/, 'bottom'],
  [/^((go|take me|scroll|move|jump) )?(all the way )?(back )?(up )?to the (very )?(start|beginning|top)( of (the|this) page)?$|^(go|scroll) all the way up$/, 'top'],
  [/^((go|take me) )?(back )?to the (sofa|room|chat)$|^(open|show|view|see|(go|take me) to)( me)? (the )?(sofa|room|chat)( room| page)?$/, 'talk'],
  [/^((go|take me|come) )?(back )?(to (the |your )?)?(home|main|front|first) ?page$|^((go|take me|come) )?(back )?home$|^(open|show|view|see|(go|take me|come)( back)? to|back to)( me)? (your |the |my )?portfolio$/, 'home'],
  [/^(open|show|download|get|give|send|see|view)( me)? (your |the |a )?(resume|résumé|cv)$/, 'resume'],
  [/^(continue|carry on|go on|keep going|resume|proceed|start again)( (talking|explaining|the tour|with (that|it|this)|where you (left off|were)))?$/, 'continue'],
  [/^(stop|wait|pause|quiet|be quiet|hold on|enough|shut up|freeze|that's enough|(stop|hold|pause) (it|talking|this|that|there|here|right there|scrolling|moving|the (page|tour|demo|explanation|scroll(ing)?)|explaining))$/, 'stop'],
  [/^(call|ring|phone)( me| you| him)?$|^(start|make) (a |the )?call$/, 'call'],
  [/^(hang up|(end|finish|stop|cut|close|disconnect) (the |this )?call)$/, 'hang-up'],
  [/^mute( me| yourself| the microphone)?$/, 'mute'],
  [/^(make|get) (the |this |your )?(it|window|call|call window|video|picture|yourself) (bigger|larger|big)$|^(bigger|enlarge|zoom in)$/, 'bigger'],
  [/^(make|get) (the |this |your )?(it|window|call|call window|video|picture|yourself) (smaller|small|tiny)$|^(smaller|shrink|zoom out)$/, 'smaller'],
  [/^(clear|delete|reset) (the |this )?(chat|conversation|messages)$|^start over$/, 'clear'],
  [/^(stop|catch|hide|close) the (robot|bot|game)$/, 'robot-stop'],
  [/^(play|start|wake|show|call|open)( me)?( with)?( up)? (the |your )?(robot|hide and seek|game)( game)?$|^play hide and seek$|^let the robot play$/, 'robot'],
  [/^(ok(ay)?|alright|all right|cool|nice|great|good|wow|awesome|perfect|amazing|interesting|got it|i see|i got it|understood|makes sense|that's (nice|great|cool|good|awesome|amazing|interesting)|very (nice|good)|looks (nice|good|great)|right|i (saw|have seen|read|liked?) (this|that|it)( one| project)?|h?mm+|u+h+|u+m+|ah+|oh|a|the|so|well|and|then|like|yeah so)$/, 'nod'],
];

const SEE_ALL = /^(?:(?:view|show|see|open|display|browse|list|go to|take me to|bring me to|move to|navigate to|let me see)(?: me)? )?(?:the |your |his )?(?:(?:all|more|other|others|rest|remaining|full list)(?: of)?)(?: (?:the|your|his|these|those))?(?: other| more| remaining)?( projects?)?(?: page| window| list)?$/;
const PROJECTS_PAGE = /^(?:open|show(?: me)?|go to|take me to) (?:the |your )?(?:projects (?:page|window)|other projects)$/;

/** "Scroll", "a little bit", "more", "keep scrolling". */
function scrollOf(plain: string): Command | undefined {
  if (/^((keep|continue|carry on|start|auto) ?-?(on )?scroll(ing)?|scroll (slowly|continuously|automatically|by yourself|on))( (down|up))?( slowly)?$/.test(plain)) {
    return { do: 'scroll', by: 'on', way: /\bup\b/.test(plain) ? -1 : /\bdown\b/.test(plain) ? 1 : undefined };
  }
  const found = plain.match(/^(?:(?:scroll|move|go|page|slide)(?: the page| it| this)?(?: (up|down|upwards?|downwards?))|(?:scroll|slide)(?: the page| it| this)?|(up|down)|(?:a )?(?:little|bit|slightly)(?: bit)?(?: more| further)?(?: (?:up|down))?|more|further|scroll)((?: (?:just|only|a|some|the|even|bit|little|more|further|again|slightly|much|lot|way|tiny|page|full|whole|half|down|up|to|of))*)$/);
  if (!found) return;
  const little = /\b(little|bit|slightly|tiny|half)\b/.test(plain);
  const more = /\b(more|further|lot|much|way|full|whole)\b/.test(plain);
  return { do: 'scroll', by: little ? 0.3 : more ? 1.3 : 0.75, way: /\bup/.test(plain) ? -1 : /\bdown/.test(plain) ? 1 : undefined, bare: !/^(scroll|move|go|page|slide)\b|\b(up|down)\b/.test(plain) || undefined };
}

const plainly = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[.,!?$]/g, (mark) => (mark === ',' || mark === '$' ? '' : ' '))
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^((ok|okay|hey|please|now|and|so|then|can you|could you|will you|would you|dinesh|let's|just|yes|yeah|i want to|i want you to|i'd like to|i would like to|you can|let me) )+/, '')
    .replace(/( (please|now|for me|again|dinesh|thanks|thank you|okay|ok|right))+$/, '');

function exactly(text: string): Command | undefined {
  const plain = plainly(text);
  const inside = plain.match(/^scroll (?:the |this |inside the |in the )?(?:app|demo|application)( up| down)?$/);
  if (inside) return { do: 'scroll', by: 0.75, way: inside[1] === ' up' ? -1 : 1, inside: true };
  if (/^(view|show|see)( me)? (all|more)$/.test(plain) || PROJECTS_PAGE.test(plain) || SEE_ALL.exec(plain)?.[1]) return { do: 'projects-all' };
  const scroll = scrollOf(plain);
  if (scroll) return scroll;
  const name = commands.find(([pattern]) => pattern.test(plain))?.[1];
  if (name) return { do: name };
  const amount = plain.match(/^(?:set|change|move|make|put) (?:the |it |this )?(?:amount|slider|order|trade|it)?(?: amount)? ?to (\d+)(?: dollars)?$/);
  if (amount) return { do: 'amount', value: Number(amount[1]) };
  const press = plain.match(/^(?:click|press|tap|select|choose|hit|push)(?: on)? (?:the )?(.+?)(?: (?:button|link|card|tab|one))?$/);
  if (press) return { do: 'press', what: press[1] };
  const open = plain.match(/^(?:go|take me|move|jump|bring me|navigate|head|switch|open|show|see|view|visit|get)(?: me)?(?: (?:on|over|back|directly|straight|in|inside))*(?: to| into)?((?: [^ ]+){1,6})$/)?.[1].trim();
  if (!open) return;
  if (/^(?:it|(?:this|that)(?: (?:one|project|card|app|website))?|the project)$/.test(open)) return { do: 'open' };
  const rest = open.replace(/^(the|your|my|this|that) /, '').replace(/( (project|app|website|site|one|page|partners|work|card))+$/, '');
  const project = projectNamed(rest);
  // Nothing but the name: "open the Vialto job" is about something else.
  if (project && rest.split(' ').length <= (project === 'state-of-ny' ? 4 : 3) && !/\b(job|experience|role|company|how|working|demo|and)\b/.test(rest)) return { do: 'open', project };
}

const VERB = /^(go|scroll|move|take|show|open|close|skip|jump|bring|view|see|navigate|press|click|stop|next)$/;
/** A sentence that asks, tells him to explain, or says not to. Its last words are not an order. */
const NOT_AN_ORDER = /\b(don't|do not|never|not|without|what|how|why|when|who|which|where|whether|if|tell|explain|describe|talk|did|does|was|were)\b/i;

/**
 * What the visitor wants done, and the words that say so. People don't speak in commands: in "okay, I saw this project,
 * go to the next one" only the end is one.
 */
export function orderIn(text: string): { command: Command; words: string } | undefined {
  const command = exactly(text);
  if (command) return { command, words: text };
  const words = text.trim().split(/\s+/);
  for (let i = 1; i < words.length - 1; i++) {
    if (!VERB.test(words[i].toLowerCase())) continue;
    if (NOT_AN_ORDER.test(words.slice(0, i).join(' ').replace(/[’`]/g, "'"))) return;
    const end = words.slice(i).join(' ');
    const last = exactly(end);
    if (last && last.do !== 'nod') return { command: last, words: end };
  }
}
export const commandOf = (text: string) => orderIn(text)?.command;

/** The same for a wish to see a part of the page: "nice, now move to skills" is "move to skills". */
export function wishIn(text: string): string {
  const words = text.trim().split(/\s+/);
  const at = words.findIndex((word, i) => i > 0 && i < words.length - 1 && VERB.test(word.toLowerCase()) && !NOT_AN_ORDER.test(words.slice(0, i).join(' ')));
  return at > 0 ? words.slice(at).join(' ') : text;
}
