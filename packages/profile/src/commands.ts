import { projects } from './facts';
import { mend } from './mend';
import { projectMeant, projectNamed } from './names';

/** Instructions that he carries out himself, by voice or typed. */
export type Command =
  | { do: 'back' | 'next' | 'previous' | 'home' | 'top' | 'bottom' | 'talk' | 'resume' | 'continue' | 'stop' | 'projects-all' | 'shots' | 'ad' | 'videos' | 'play-video' | 'channel' | 'city' }
  | { do: 'call' | 'hang-up' | 'mute' | 'unmute' | 'hold' | 'bigger' | 'smaller' | 'clear' | 'robot' | 'robot-stop' }
  /** To what he has just been talking about. */
  | { do: 'there' }
  /** While the page glides. */
  | { do: 'faster' | 'slower' }
  /** "Okay", "nice", "hmm": nothing to do and nothing to answer. */
  | { do: 'nod' }
  /** A `bare` one only says "more", so it is about scrolling only just after some. `by` is a share of the screen, or it glides on until "stop". No direction means the same way as before. */
  | { do: 'scroll'; by: number | 'on'; way?: 1 | -1; pace?: 'slow' | 'fast'; inside?: boolean; bare?: boolean }
  /** How loud he is: a step, or a share of the loudest. */
  | { do: 'volume'; by?: number; to?: number }
  /** One project, or the one in front of the visitor. `counted`: "the second one", which could also be one of something else. `at`: which one it was by number, as the cards on the home page have an order of their own. */
  | { do: 'open'; project?: string; counted?: boolean; at?: number }
  /** The next part of the page, or the one before. */
  | { do: 'section'; way: 1 | -1 }
  | { do: 'press'; what: string }
  | { do: 'amount'; value: number };

type Name = Exclude<Command['do'], 'volume' | 'press' | 'amount' | 'scroll' | 'open' | 'section'>;

const commands: [RegExp, Name][] = [
  [/^((open|show|see|view|visit|go to|take me to|bring me to|let me see|fly to|back to)( me)? )?(the |your |a )?(whole )?(3d )?(city|town|map|city map|map view|city view|portfolio city)( view| page)?$/, 'city'],
  [/^((open|visit|go to|take me to|bring me to|show|see|view)( me)? )?(the |your |his )?(you ?tube )?channel( on you ?tube)?$|^subscribe( (to )?(you|(the |your |his )?(you ?tube )?channel))?$|^(open|go to|take me to) you ?tube$/, 'channel'],
  [/^((open|show|see|view|watch|browse|go to|take me to|bring me to|move to|visit)( me)? )?(all )?(of )?(the |your |his |my )?((you ?tube )?(videos|shorts)|you ?tube)( (page|section|tab|window))?$/, 'videos'],
  [/^(play|start|watch|put on|open|show|see)( me)? (the |your |a |an |one of your |any )?((latest|newest|last|first|new|recent|most recent) (you ?tube )?(videos?|shorts?)|(you ?tube|short) videos?|shorts?)$|^(play|start|watch|put on)( me)? (a |any |some |one of your |your )(you ?tube )?videos?$/, 'play-video'],
  [/^((go|take me|come|move) )?back( (one|a) (step|page))?$|^((go|take me|come|move) )?(back )?to (the |my )?(previous|last|earlier) (page|screen|place)$|^(close|exit|leave)( (it|this|that|(the|this) [\w ]+))?$|^((go|take me|come) )?back to (all )?(the |your )?(projects|list)$|^(go|take me|bring me|get me) back (to )?where (i|we) (was|were)( before)?$|^(undo|undo that|reverse)$/, 'back'],
  [/^((go|take me|move|jump|skip) (on |ahead )?to |move on to |show me |show |open |see |view )?(the )?(next|skip)( one| project| skill| page| card| step| job| certificate| screen ?shot| picture| photo| image| video| short)?( one)?$|^skip (it|this|that)( (one|project))?$|^move on$|^((go|take me|move) (on )?to |show me |show |open |see |view )?(another|a different|the other)( one| project)$|^(show me|show|open|see|view) (another|something else)$/, 'next'],
  [/^(play|start|open|show|see|view|watch|put on)( me)? (the |its |this |your )?(promo |product |launch |app |project )?(ads?|advert|advertisement|commercial|trailer|promo|promo video|video ad|preview video|video|film)( (of|for|from) (this|it|this project|this app|the app))?$/, 'ad'],
  [/^((open|show|see|view|go to|take me to)( me)? )?(the |its |some |all the )?(screen ?shots?|pictures|photos|images)( (of|from) (this|it|this project|the app))?$/, 'shots'],
  [/^((go|take me|move) (back )?to |show me |show |open )?(the )?(previous|last|earlier)( one| project| skill| page| card| step| job| screen ?shot| picture| photo| image| video| short)$|^((go|take me|move) (back )?to |show me |show |open )?the (one|project) before( (this|that|it)( one)?)?$/, 'previous'],
  [/^((go|scroll|take me|move|jump) )?(all the way )?(down )?(to the )?(very )?(bottom|end)( of (the|this) page)?$|^(go|scroll|take me|move) (all the way|right) down$/, 'bottom'],
  [/^((go|take me|scroll|move|jump) )?(all the way )?(back )?(up )?to the (very )?(start|beginning|top)( of (the|this) page)?$|^(go|scroll|take me|move) (all the way|right|back) up$/, 'top'],
  [/^((go|take me) )?(back )?to the (sofa|room|chat)$|^(open|show|view|see|(go|take me) to)( me)? (the )?(sofa|room|chat)( room| page)?$/, 'talk'],
  [/^((go|take me|come) )?(back )?(to (the |your )?)?(home|main|front|first|landing|start) ?(page|screen)$|^((go|take me|come) )?(back )?home$|^(open|show|view|see|(go|take me|come)( back)? to|back to)( me)? (your |the |my )?portfolio$/, 'home'],
  [/^(open|show|download|get|give|send|see|view)( me)? (your |the |a )?(resume|résumé|cv)$/, 'resume'],
  [/^(continue|carry on|go on|keep going|resume|proceed|start again)( (talking|explaining|the tour|with (that|it|this)|where you (left off|were)))?$/, 'continue'],
  [/^(call|ring|phone)( me| you| him)?$|^(start|make) (a |the |another )?call$|^redial$|^(call|ring|dial)( (me|you|him))? (again|back)$/, 'call'],
  [/^(pause|hold) (the |this |our )?call$|^put (me|the call|this call) on (hold|pause)$/, 'hold'],
  [/^(hang up|(end|finish|stop|cut|close|disconnect|drop|leave) (the |this |our )?(phone )?call|cut the (phone|line))$/, 'hang-up'],
  [/^(mute|turn off)( me| my (mic|microphone)| the (mic|microphone))?$/, 'mute'],
  [/^(unmute|un mute|turn on)( me| my (mic|microphone)| the (mic|microphone))?$/, 'unmute'],
  [/^(go |scroll )?(a )?(little |bit |little bit )?(faster|quicker)$|^speed (it )?up$/, 'faster'],
  [/^(go |scroll )?(a )?(little |bit |little bit )?slower$|^slow (it )?down$|^(not so|too) fast$/, 'slower'],
  [/^(go|take me|bring me|move|navigate|show me|open|let's go|yes take me|yes go)( to| over)?( (there|that place|that page|that section))$/, 'there'],
  [/^(make|get) (the |this |your )?(it|window|call|call window|video|picture|yourself) (bigger|larger|big)$|^(bigger|enlarge|zoom in)$/, 'bigger'],
  [/^(make|get) (the |this |your )?(it|window|call|call window|video|picture|yourself) (smaller|small|tiny)$|^(smaller|shrink|zoom out)$/, 'smaller'],
  [/^(clear|delete|reset) (the |this )?(chat|conversation|messages)$|^start over$/, 'clear'],
  [/^(stop|catch|hide|close) the (robot|bot|game)$/, 'robot-stop'],
  [/^(play|start|wake|show|call|open)( me)?( with)?( up)? (the |your )?(robot|hide and seek|game)( game)?$|^play hide and seek$|^let the robot play$/, 'robot'],
  [/^(ok(ay)?|alright|all right|cool|nice|great|good|wow|awesome|perfect|amazing|interesting|got it|i see|i got it|understood|makes sense|that's (nice|great|cool|good|awesome|amazing|interesting)|very (nice|good)|looks (nice|good|great)|right|i (saw|have seen|read|liked?) (this|that|it)( one| project)?|h?mm+|u+h+|u+m+|ah+|oh|a|the|so|well|and|then|like|yeah so)$/, 'nod'],
];

const SEE_ALL = /^(?:(?:view|show|see|open|display|browse|list|go to|take me to|bring me to|move to|navigate to|let me see)(?: me)? )?(?:the |your |his )?(?:(?:all|more|other|others|rest|remaining|full list)(?: of)?)(?: (?:the|your|his|these|those))?(?: other| more| remaining)?( projects?)?(?: page| window| list)?$/;
const PROJECTS_PAGE = /^(?:open|show(?: me)?|go to|take me to) (?:the |your )?(?:projects (?:page|window)|other projects)$|^(?:what (?:other|more) (?:projects|things|apps)|what else) (?:have you|did you|do you have|you have)(?: (?:built|build|made|make|done|do|worked on))?$/;
const SECTION = /^(?:(?:(?:go|take me|bring me|move|jump|scroll|skip|navigate)(?: on| down| up| back| ahead)?(?: to)? |show me |show |open |see |view )?(?:the )?(?:(next|following)|(previous|last|earlier|above)) (?:section|part|block|heading)|(?:go to |show me |see )?(?:the )?(?:section|part) (?:(?:after|below)|(before|above))(?: (?:this|that|it)(?: one)?)?|(?:show me |see )?what(?:'s| is|s) (?:(?:below|after|under|beneath)|(above|before))(?: (?:this|that|it|here|there))?)$/;
const COUNT = ['first|1st|number one|number 1|1', 'second|2nd|number two|number 2|2', 'third|3rd|number three|number 3|3', 'fourth|4th|number four|number 4|4', 'fifth|5th|number five|number 5|5', 'sixth|6th|number six|number 6|6', 'seventh|7th|number seven|number 7|7'];
/** "Open the second project", "the third one", "project number two". */
function countedOf(plain: string): Command | undefined {
  const [, before, after] = plain.match(/^(?:(?:go to|take me to|move to|jump to|open|show me|show|see|view|visit|select|choose|pick|click on|click) )?(?:the |your )?(?:([a-z0-9 ]+?) (?:one|project|card)|project ([a-z0-9 ]+?))$/) ?? [];
  const at = COUNT.findIndex((ways) => ways.split('|').includes(before ?? after));
  if (projects[at]) return { do: 'open', project: projects[at].id, counted: !/project/.test(plain) || undefined, at };
  if (/^(?:very last|final)$/.test(before ?? '')) return { do: 'open', project: projects.at(-1)!.id };
}

/** "Oh stop here", "wait wait", "please wait here for a second". Said in every way people say it, and nothing else. */
const STOP = /^(?:(?:oh|ok|okay|no|hey|just|now|um|uh|yeah|yes|and|so|but|please|dinesh|right|actually)\s+)*(?:stop|wait|hold up|hold|pause|freeze|halt|enough|that's enough|that's it|quiet|be quiet|shut up|stay|hang on|one (?:second|moment|minute|sec)|just a (?:second|moment|minute|sec)|right (?:here|there)|(?:i want to|let me) (?:see|read|look at) (?:this|that))\b(?:\s+(?:stop|wait|hold|pause|stay|the scroll|it|this|that|there|here|right|now|please|on|a|one|for|just|second|sec|minute|moment|bit|while|little|scrolling|moving|the|page|tour|demo|explanation|talking|explaining|with|me|let|see|read|look|at|oh|no|ok|okay|yes|yeah|i|want|to|is|dinesh|thanks))*$/;
const isStop = (text: string) => STOP.test(tidy(text));

/** "Scroll", "a little bit", "more", "keep scrolling". */
function scrollOf(plain: string): Command | undefined {
  const pace = /\b(slow|slowly|slower|gently)\b/.test(plain) ? ('slow' as const) : /\b(fast|faster|quick|quickly)\b/.test(plain) ? ('fast' as const) : undefined;
  const way = /\bup/.test(plain) ? -1 : /\bdown/.test(plain) ? 1 : undefined;
  const words = plain.replace(/ (very |a bit )?(slowly|gently|slow|quickly|quick|fast|smoothly)\b/g, '');
  if (/^((keep|continue|carry on|start|auto) ?-?(on )?(scrolling|scroll|going|moving)|scroll (continuously|automatically|by yourself|on))( (down|up))?$/.test(words) && (way || /scroll/.test(words))) return { do: 'scroll', by: 'on', way, pace };
  const found = words.match(/^(?:(?:scroll|move|go|page|slide)(?: the page| it| this| me)?(?: (up|down|upwards?|downwards?))|(?:scroll|slide)(?: the page| it| this)?|(up|down)|(?:a )?(?:little|bit|slightly)(?: bit)?(?: more| further)?(?: (?:up|down))?|more|further|scroll)((?: (?:just|only|a|some|the|even|bit|little|more|further|again|slightly|much|lot|way|tiny|page|full|whole|half|down|up|to|of|one|screen))*)$/);
  if (!found) return;
  const little = /\b(little|bit|slightly|tiny|half)\b/.test(words);
  const more = /\b(more|further|lot|much|way|full|whole|one|screen)\b|\ba page\b/.test(words);
  const bare = !/^(scroll|move|go|page|slide)\b|\b(up|down)\b/.test(words) || undefined;
  // "Scroll down" and nothing else goes on until they say stop, as it would with somebody else at the mouse.
  return { do: 'scroll', by: little ? 0.35 : more || bare ? 1 : 'on', way, bare, pace };
}

/** "A bit louder", "turn it down", "volume to 50 percent". */
function volumeOf(plain: string): Command | undefined {
  const to = plain.match(/^(?:(?:set|put|turn|change|make) )?(?:the |your )?(?:volume|sound|voice)(?: up| down)?(?: to| at)? (\d{1,3})(?: ?%| percent)?$/);
  if (to) return { do: 'volume', to: Math.min(100, Number(to[1])) / 100 };
  if (/^(?:(?:turn|put|set) )?(?:the |your )?(?:volume|sound|voice)?(?: to| at)? ?(?:the )?(?:full|max|maximum)(?: volume| sound)?$/.test(plain)) return { do: 'volume', to: 1 };
  if (/^(?:mute (?:yourself|your voice|the sound|the volume|your sound)|(?:turn |switch )?(?:the |your )?(?:sound|volume|voice) off|turn off (?:the |your )?(?:sound|volume|voice))$/.test(plain)) return { do: 'volume', to: 0 };
  if (/^(?:unmute (?:yourself|your voice|the sound)|(?:turn |switch )?(?:the |your )?(?:sound|volume|voice) (?:back )?on|turn (?:back )?on (?:the |your )?(?:sound|volume|voice))$/.test(plain)) return { do: 'volume', to: 0.8 };
  const step = /\b(?:little|bit|slightly)\b/.test(plain) ? 0.15 : 0.3;
  const words = plain.replace(/\b(?:a |just )?(?:little bit|little|bit|slightly|much|more|too)\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(?:(?:speak|talk|be|go|make it|say it) )?louder$|^speak up$|^(?:turn|put) (?:it|(?:the |your )?(?:volume|sound|voice)) up$|^turn up (?:the |your )?(?:volume|sound|voice)$|^(?:the |your )?(?:volume|sound|voice) up$|^(?:increase|raise) (?:the |your )?(?:volume|sound|voice)$|^(?:i )?(?:can't|cannot|can hardly|can barely) hear you$|^(?:you are|you're|it's|it is|that's) quiet$/.test(words)) return { do: 'volume', by: step };
  if (/^(?:(?:speak|talk|be|go|make it) )?(?:quieter|softer|lower|less loud)$|^(?:speak|talk) (?:softly|quietly|low)$|^(?:turn|put|bring) (?:it|(?:the |your )?(?:volume|sound|voice)) down$|^turn down (?:the |your )?(?:volume|sound|voice)$|^(?:the |your )?(?:volume|sound|voice) down$|^(?:decrease|reduce|lower) (?:the |your )?(?:volume|sound|voice)$|^(?:you are|you're|it's|it is|that's) (?:so |very )?loud$/.test(words)) return { do: 'volume', by: -step };
}

const tidy = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[.,!?$;:]/g, (mark) => (mark === '$' ? '' : ' '))
    .replace(/(\d) (?=\d{3}\b)/g, '$1') // 5,000
    .replace(/\s+/g, ' ')
    .trim();
/** Without the words people put around what they mean. */
const plainly = (text: string) =>
  tidy(text)
    .replace(/^((ok|okay|hey|oh|um+|uh+|h?mm+|ah|well|no|please|kindly|now|and|so|then|but|actually|maybe|alright|all right|right now|right|cool|nice|great|good|also|next (?=i |can |could |let|please|we )|can (you|we|i)|could (you|we|i)|will you|would you|dinesh|let's|let us|just|yes|yeah|i wanna|i want|i want to|i want you to|i would love to|i'd love to|i'd like to|i'd like you to|i would like to|i would like you to|i like to|i need to|you can|let me|to|help me) )+/, '')
    .replace(/^(?:check(?:ing)? out|look(?:ing)? (?:at|into)|have a look at|interested in|(?:i am|i'm) interested in|explore|get to|bring up|pull up|what about|how about) /, 'see ')
    .replace(/( (please|now|for me|again|dinesh|thanks|thank you|okay|ok|right|once|quickly|um+|uh+|yeah|man|bro|sir))+$/, '');

const OPENS = /^(?:go|take me|move|jump|bring me|navigate|head|switch|open|show|see|view|visit|get|give me|select|choose|pick)\b/;
/** These are about something in a project, or about a job, and not about opening it. */
const NOT_THE_PROJECT = /\b(jobs?|experience|role|company|worked|working|works?(?= (?:at|for|with|in)\b)|how|demo|in action|skills?|screen ?shots?|pictures?|photos?|images?|ads?|advert|video|film|trailer|code|explain|resume|time at)\b/;

function exactly(text: string): Command | undefined {
  if (isStop(text)) return { do: 'stop' };
  const plain = plainly(text);
  const volume = volumeOf(plain) ?? volumeOf(tidy(text));
  if (volume) return volume;
  const inside = plain.match(/^scroll (?:the |this |inside the |in the )?(?:app|demo|application)( up| down)?$/);
  if (inside) return { do: 'scroll', by: 0.75, way: inside[1] === ' up' ? -1 : 1, inside: true };
  if (/^(view|show|see)( me)? (all|more)$/.test(plain) || PROJECTS_PAGE.test(plain) || SEE_ALL.exec(plain)?.[1]) return { do: 'projects-all' };
  const section = plain.match(SECTION);
  if (section) return { do: 'section', way: section[2] || section[3] || section[4] ? -1 : 1 };
  const counted = countedOf(plain);
  if (counted) return counted;
  const name = commands.find(([pattern]) => pattern.test(plain))?.[1];
  if (name && name !== 'nod') return { do: name } as Command;
  const scroll = scrollOf(plain);
  if (scroll) return scroll;
  if (name) return { do: name } as Command;
  const amount = plain.match(/^(?:set|change|move|make|put) (?:the |it |this )?(?:amount|slider|order|trade|it)?(?: amount)? ?to (\d+)(?: dollars)?$/);
  if (amount) return { do: 'amount', value: Number(amount[1]) };
  const press = plain.match(/^(?:click|press|tap|select|choose|hit|push)(?: on)? (?:the )?(.+?)(?: (?:button|link|card|tab|one))?$/);
  if (press && !(/^(select|choose)/.test(plain) && projectMeant(plain))) return { do: 'press', what: press[1] };
  if (!OPENS.test(plain) || NOT_THE_PROJECT.test(plain)) return;
  if (/^(?:go|take me|move|jump|bring me|navigate|head|switch|open|show|see|view|visit|get)(?: me)?(?: (?:on|over|back|directly|straight|in|inside))*(?: to| into)? (?:it|(?:this|that)(?: (?:one|project|card|app|website))?|the project)$/.test(plain)) return { do: 'open' };
  // "Open the pipeline and drag the deal": a name has to be most of what is said, or come with "project".
  const words = plain.split(' ').length;
  const project = projectMeant(plain);
  if (project && (words <= 9 || /\b(project|app|website|site|one)\b/.test(plain)) && (projectNamed(plain) || words <= 14)) return { do: 'open', project };
}

const VERB = /^(go|scroll|move|take|show|open|close|skip|jump|bring|view|see|navigate|press|click|stop|wait|pause|hold|next|visit|check|look|keep|switch)$/;
/** A sentence that asks, tells him to explain, or says not to. Its last words are not an order. */
const NOT_AN_ORDER = /\b(don't|do not|never|not|without|what|how|why|when|who|which|where|whether|if|tell|explain|describe|talk|did|does|was|were)\b/i;

/**
 * What the visitor wants done, and the words that say so. People don't speak in commands: in "okay, I saw this project,
 * go to the next one" only the end is one.
 */
export function orderIn(said: string): { command: Command; words: string } | undefined {
  const text = mend(said);
  const command = exactly(text);
  if (command) return { command, words: text };
  const words = text.trim().split(/\s+/);
  // "Not this one, the fitness one": what comes last is what they want.
  const instead = text.match(/\b(?:no|not)\b.*[,.]?\s(?:i (?:mean|meant|want|wanted)|the|show me|open)\s(.+)$/i);
  for (let i = 1; i < words.length; i++) {
    const verb = words[i].toLowerCase().replace(/[^a-z]/g, '');
    if (!VERB.test(verb) || (i === words.length - 1 && !/^(stop|wait|pause)$/.test(verb))) continue;
    if (NOT_AN_ORDER.test(words.slice(0, i).join(' ').replace(/[’`]/g, "'"))) break;
    const end = words.slice(i).join(' ');
    const last = exactly(end);
    if (last && last.do !== 'nod') return { command: last, words: end };
  }
  const project = instead && !/\b(don't|do not|never|what|how|why|did|tell|explain)\b/i.test(text) && exactly(`open the ${instead[1].replace(/^the /i, '')}`);
  if (project && ((project.do === 'open' && project.project) || project.do === 'next')) return { command: project, words: text };
}
/**
 * "Open the café and scroll down": the first thing, and then something to do there. Undefined when only the last part
 * counts ("close this and open the fitness app"), or when it is one thing.
 */
export function stepsIn(said: string): [string, string] | undefined {
  const [, first, then] = said.match(/^(.+?)[, ]+(?:and then|then|after that|and)[, ]+(.+)$/i) ?? [];
  if (!first || NOT_AN_ORDER.test(first)) return;
  const there = commandOf(then)?.do;
  if (there && /^(scroll|bottom|top|shots|ad)$/.test(there) && /^(open|next|previous|section|home|projects-all)$/.test(commandOf(first)?.do ?? '')) return [first, then];
}
export const commandOf = (text: string) => orderIn(text)?.command;

/** The same for a wish to see a part of the page: "nice, now move to skills" is "move to skills". */
export function wishIn(said: string): string {
  const text = mend(said);
  const words = text.trim().split(/\s+/);
  const at = words.findIndex((word, i) => i > 0 && i < words.length - 1 && VERB.test(word.toLowerCase()) && !NOT_AN_ORDER.test(words.slice(0, i).join(' ')));
  return at > 0 ? words.slice(at).join(' ') : text;
}
