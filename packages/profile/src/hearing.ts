import { orderIn, wishIn } from './commands';
import { wantsToWatch } from './tours';
import { sectionAsked } from './walks';

/** The browser offers several ways to hear the same sound. When the first makes no sense as an order and another does, that was it. */
export function bestHeard(ways: string[]): string {
  const [first = '', ...others] = ways;
  const does = (text: string) => { const order = orderIn(text)?.command; return order && order.do !== 'nod' ? order : undefined; };
  if (!others.length || first.split(/\s+/).length > 12 || does(first) || sectionAsked(wishIn(first))) return first;
  return others.find((text) => { const order = does(text); return order && (order.do !== 'open' || order.project) && order.do !== 'press'; }) ?? first;
}

/** The visitor may talk while he is talking. The microphone then hears both, so his own words have to be taken out. */

const plain = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, '');
const split = (text: string) => text.split(/[\s,.!?]+/).filter(plain);
/** Speech recognition splits and misspells: "dash boards", "reddis". */
function sounds(word: string, his: string) {
  if (word.length > 2 && his.includes(word)) return true;
  if (word.length < 4 || Math.abs(word.length - his.length) > 2) return false;
  let row = Array.from({ length: his.length + 1 }, (_, i) => i);
  for (let i = 1; i <= word.length; i++) {
    const next = [i];
    for (let j = 1; j <= his.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (word[i - 1] === his[j - 1] ? 0 : 1));
    row = next;
  }
  return row[his.length] <= (word.length > 6 ? 2 : 1);
}
const STOP = /^(stop|wait|hold|pause|sorry|excuse|listen|dinesh|quiet|enough|hey|no|okay|ok|next|skip|scroll|back)$/;

/** What the visitor said over him, or '' when it was only his own voice coming back from the speakers. */
export function interruption(heard: string, saying: string): string {
  const spoken = split(heard);
  const all = spoken.map(plain);
  const his = split(saying).map(plain);
  const vocabulary = new Set(his);
  const echo = new Array<boolean>(all.length).fill(false);
  // Three of his words in a row are him.
  for (let i = 0; i + 2 < all.length; i++) {
    for (let j = 0; j + 2 < his.length; j++) {
      if (all[i] === his[j] && all[i + 1] === his[j + 1] && all[i + 2] === his[j + 2]) echo[i] = echo[i + 1] = echo[i + 2] = true;
    }
  }
  const start = echo.lastIndexOf(true) + 1; // the visitor comes in after the last of it
  const rest = all.slice(start);
  const fresh = rest.filter((word) => !vocabulary.has(word) && !his.some((said) => sounds(word, said)));
  if (fresh.some((word) => STOP.test(word)) && rest.length <= 3) return spoken.slice(start).join(' ');
  // One strange word is usually his own, misheard. Two, and not lost among his, is somebody else.
  return fresh.length >= 2 && fresh.length >= rest.length * 0.4 ? spoken.slice(start).join(' ') : '';
}

/**
 * What the visitor added after he had begun to think, or '' when nothing was added. While he thinks he mumbles "umm, let me
 * think", and the microphone hears that too, often as quite different words. So once he has mumbled, only more words than he
 * said himself are somebody else, or a clear "wait".
 */
export function wentOnAfter(given: string, heard: string, mumbled: string): string {
  const before = split(given).length;
  const added = split(heard).slice(before);
  // The browser also tidies up what it had: only new words count.
  if (!added.length || heard.length <= given.length + 1) return '';
  const rest = interruption(added.join(' '), mumbled);
  if (!rest) return '';
  const clear = added.length <= 3 && added.some((word) => /^(stop|wait|hold)$/.test(plain(word)));
  return clear || !mumbled.trim() || split(rest).length > split(mumbled).length + 1 ? rest : '';
}

/**
 * How long he stays quiet after the visitor's last word, in ms. He works out his answer meanwhile, and drops it when they
 * go on. A greeting, a "yes" and an order are complete at once and need no such respect.
 */
export function respect(heard: string): number {
  const order = orderIn(heard)?.command;
  if (order && order.do !== 'nod') return 0;
  return split(heard).length <= 3 ? 2500 : 5000;
}

/** "Oh, stop here", also at the end of something longer. The page has to stand still before the sentence is over. */
export const stopsNow = (heard: string) => orderIn(heard)?.command.do === 'stop';

/** Nobody ends a sentence on one of these. */
const UNFINISHED =
  /\b(and|or|but|so|because|if|when|while|that|which|who|the|a|an|my|your|his|this is|to|of|for|with|about|from|in|on|at|by|into|is|are|was|were|do|does|did|can|could|would|should|will|have|has|i|i'm|you|we|it's|want|like|tell me|show me|go|also|then|actually|maybe|basically|i think|i mean|you know|let me|not|more|some|any|one of|between|how|what|why|where|when|um+|uh+|hmm+)$/i;

/**
 * How long to wait, once the visitor goes quiet, before he takes it that they have finished. An order is clear at once.
 * A sentence left hanging gets much longer, and so do a few words that are probably the start of one.
 */
export function patience(heard: string, final: boolean): number {
  const text = heard.trim().replace(/[.,!?]+$/, '');
  if (stopsNow(text)) return final ? 350 : 600;
  const order = orderIn(text)?.command;
  if (order && order.do !== 'nod') return final ? 1000 : 1500;
  if (UNFINISHED.test(text)) return 4500;
  if (wantsToWatch(text) || sectionAsked(wishIn(text)) || /[?]$/.test(heard.trim())) return final ? 1400 : 2000;
  return (text.split(/\s+/).length < 4 ? 2300 : 2000) + (final ? 0 : 800);
}
