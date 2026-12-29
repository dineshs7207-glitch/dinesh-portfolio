import type { Who } from './browser.service';
import type { Act } from './laptop.service';
import { toComputer, type Spoken } from './orders';

/** An order taken apart: who does it, where, what, and what the owner wants to know afterwards. */
export interface Job { who?: Who; laptop?: boolean; act: Spoken; then?: string }

const NEAR = /\b(near me|nearby|near by|around me|around here|close to me|cerca de m[ií]|cerca de aqu[ií]|mere paas|mere aas ?paas|aas ?paas|naa daggara(lo)?|naa daggarlo|daggarlo)(?![\p{L}\p{M}])|मेरे (आस ?)?पास|आस ?पास|నా దగ్గర(లో)?|దగ్గరలో/iu;
const TO_BOT = /^(?:(?:hey|ok|okay|ask|tell|let) )?(mercury|earth|mars|jupiter|venus|saturn|uranus|neptune|pluto)[,:]? (?:to |please |can you |could you )?(.+)$/iu;
const LAPTOP = / (?:on|in) (?:my |the )(?:laptop|computer|pc)$/iu;
const AND = /^(.+?)[,]? (?:and then|and|then) ((?:tell|get|give|find|check|see|read|explain|show|what|how|who|which|when|does|do|is|are)\b.+)$/iu;
const CHANNEL = /^(?:open|go to|show me|find) (?:the |this |that )?youtube channel (?:of |called |named )?(.+)$/iu;
const channel = (name: string): Act => ({ act: 'address', text: `https://www.youtube.com/results?search_query=${encodeURIComponent(name)}&sp=EgIQAg%3D%3D` });
const google = (words: string): Act => ({ act: 'address', text: `https://www.google.com/search?q=${encodeURIComponent(words)}` });

/** `there`: a computer is on the owner's screen, so short words are meant for it. `place`: where the owner is, for "near me". */
export function toJob(said: string, there: boolean, place?: string): Job | undefined {
  const own = said.normalize('NFC').replace(/^(?:(?:hey|ok|okay) )?ziva[, ]+/iu, '').replace(/[.!?।]+$/u, '').replace(/,? please$/iu, '').trim();
  const sent = TO_BOT.exec(own);
  if (sent) {
    // "Mars is red" is no order, so then nobody was sent.
    const job = toJob(sent[2], there, place);
    if (job && job.act.act !== 'yes' && job.act.act !== 'no') return { ...job, who: sent[1].toLowerCase() as Who };
  }
  const laptop = LAPTOP.test(own);
  const text = own.replace(LAPTOP, '');

  // Typed words stay as they are, whatever is in them.
  const typed = toComputer(text, there || laptop);
  if (typed?.act === 'type') return { act: typed, ...(laptop && { laptop }) };

  const parts = AND.exec(text);
  if (parts) {
    const first = toJob(parts[1], there, place);
    if (first && !first.then && (first.act.act === 'address' || first.act.act === 'open' || first.act.act === 'click')) return { ...first, then: parts[2], ...(laptop && { laptop }) };
  }
  const named = CHANNEL.exec(text)?.[1];
  if (named) return { act: channel(named), ...(laptop && { laptop }) };
  if (NEAR.test(text) && text.length < 140) {
    const words = text.replace(/^(?:(?:can|could) you )?(?:please )?(?:tell me|show me|find me|find|search for|search|look for|look up|give me|which are|which is|what are|what is|what's|where are|where is|where can i (?:find|get|eat)|are there|is there|any|i want|i need)(?: me)?(?: (?:some|any|the|a|an))? /iu, '');
    return { act: google(place ? words.replace(NEAR, `near ${place}`) : words), ...(laptop && { laptop }) };
  }
  if (/^close (?:the |this |your )?(?:browser|pop ?up|window|website|site)$/iu.test(text) && there) return { act: { act: 'close' } };
  return typed && { act: typed, ...(laptop && { laptop }) };
}

/** Something is asked, and not just said. */
export const isQuestion = (text: string) => /\?\s*$|^(?:ziva[, ]+)?(?:do|does|did|is|are|can|could|what|what's|how|which|when|where|who|why|tell me|have|has|any|show me|find|qu[eé]|cu[aá]nto|cu[aá]l|tienen|hay|kya|क्या|कितन|कौन|कब|कहाँ)(?![\p{L}\p{M}])|(?:ఉందా|ఉన్నాయా|ఎంత|ఏమిటి|ఏంటి|undha|unda|unnaya|entha|hai kya|है क्या)\s*$/iu.test(text.trim());
/** ... and about what is on the screen. */
export const isAboutPage = (text: string) => /\b(?:they|their|them|here|there|this|that|it|its|page|site|menu|restaurant|place|store|shop|channel|video)\b|(?:aqu[ií]|esto|este|esta)\b|यहाँ|यहां|इसमें|ये|ఇక్కడ|ఇది|దీనిలో|వాళ్ళ/iu.test(text);
