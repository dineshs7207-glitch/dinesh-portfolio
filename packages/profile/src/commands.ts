/** Instructions that need no answer: he just does them. */
export type Command =
  | { do: 'back' | 'next' | 'previous' | 'down' | 'up' | 'home' | 'bottom' | 'talk' | 'resume' | 'continue' | 'stop' }
  | { do: 'call' | 'hang-up' | 'mute' | 'bigger' | 'smaller' | 'clear' | 'elephant' | 'elephant-stop' }
  | { do: 'press'; what: string }
  | { do: 'amount'; value: number };

type Name = Exclude<Command['do'], 'press' | 'amount'>;

const commands: [RegExp, Name][] = [
  [/^((go|take me|come) )?back$|^(close|exit|leave)( (it|this|that|(the|this) [\w ]+))?$/, 'back'],
  [/^((go|take me|move) (on )?to |show me |open )?(the )?(next|skip)( one| project| skill| page| card| step| job| certificate)?( one)?$|^skip (it|this|that)( one)?$/, 'next'],
  [/^((go|take me) (back )?to |show me |open )?(the )?(previous|last)( one| project| skill| page| card| step| job)$/, 'previous'],
  [/^(scroll|go|move|page)( the page)? down( (a (bit|little)( more)?|more|further))?$|^(scroll|go) (more|further)$|^scroll$/, 'down'],
  [/^(scroll|go|move|page)( the page)? up( (a (bit|little)( more)?|more|further))?$/, 'up'],
  [/^((go|scroll|take me) )?(down )?(to the )?(very )?(bottom|end)( of the page)?$/, 'bottom'],
  [/^((go|take me) )?(back )?to the (sofa|room|chat)$|^(open|show|view|see|(go|take me) to)( me)? (the )?(sofa|room|chat)( room| page)?$/, 'talk'],
  [/^((go|take me|scroll) )?(back )?(up )?to the (start|beginning|top|home ?page)( of the page)?$|^(go |take me )?home$|^(open|show|view|see|(go|take me) to)( me)? (your |the )?portfolio$/, 'home'],
  [/^(open|show|download|get|give|send|see|view)( me)? (your |the |a )?(resume|résumé|cv)$/, 'resume'],
  [/^(continue|carry on|go on|keep going|resume|proceed|start again)( (talking|explaining|the tour|with (that|it|this)|where you (left off|were)))?$/, 'continue'],
  [/^(stop|wait|pause|quiet|be quiet|hold on|enough|shut up|that's enough|stop (it|talking|this|that|the (tour|demo|explanation)|explaining))$/, 'stop'],
  [/^(call|ring|phone)( me| you| him)?$|^(start|make) (a |the )?call$/, 'call'],
  [/^(hang up|(end|finish|stop|cut|close|disconnect) (the |this )?call)$/, 'hang-up'],
  [/^mute( me| yourself| the microphone)?$/, 'mute'],
  [/^(make|get) (the |this |your )?(it|window|call|call window|video|picture|yourself) (bigger|larger|big)$|^(bigger|enlarge|zoom in)$/, 'bigger'],
  [/^(make|get) (the |this |your )?(it|window|call|call window|video|picture|yourself) (smaller|small|tiny)$|^(smaller|shrink|zoom out)$/, 'smaller'],
  [/^(clear|delete|reset) (the |this )?(chat|conversation|messages)$|^start over$/, 'clear'],
  [/^(stop|catch|hide|close) the (elephant|game)$/, 'elephant-stop'],
  [/^(play|start|wake|show|call|open)( me)?( with)?( up)? (the |your )?(elephant|hide and seek|game)( game)?$|^play hide and seek$|^let the elephant play$/, 'elephant'],
];

export function commandOf(text: string): Command | undefined {
  const plain = text
    .toLowerCase()
    .replace(/[.,!?$]/g, (mark) => (mark === ',' || mark === '$' ? '' : ' '))
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^((ok|okay|hey|please|now|and|so|can you|could you|will you|dinesh|let's|just) )+/, '')
    .replace(/( (please|now|for me|again|dinesh))+$/, '');
  const name = commands.find(([pattern]) => pattern.test(plain))?.[1];
  if (name) return { do: name };
  const amount = plain.match(/^(?:set|change|move|make|put) (?:the |it |this )?(?:amount|slider|order|trade|it)?(?: amount)? ?to (\d+)(?: dollars)?$/);
  if (amount) return { do: 'amount', value: Number(amount[1]) };
  const press = plain.match(/^(?:click|press|tap|select|choose|hit|push)(?: on)? (?:the )?(.+?)(?: (?:button|link|card|tab|one))?$/);
  if (press) return { do: 'press', what: press[1] };
}
