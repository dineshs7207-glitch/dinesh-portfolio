import { commandOf, wishIn } from './commands';
import { wantsToWatch } from './tours';
import { sectionAsked } from './walks';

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
const STOP = /^(stop|wait|hold|pause|sorry|excuse|listen|dinesh|quiet|enough|hey|no|okay|ok|next|skip)$/;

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

/** Nobody ends a sentence on one of these. */
const UNFINISHED =
  /\b(and|or|but|so|because|if|when|while|that|which|who|the|a|an|my|your|his|this is|to|of|for|with|about|from|in|on|at|by|into|is|are|was|were|do|does|did|can|could|would|should|will|have|has|i|i'm|you|we|it's|want|like|tell me|show me|go|also|then|um+|uh+|hmm+)$/i;

/**
 * How long to wait, once the visitor goes quiet, before he takes it that they have finished. An order is clear at once.
 * A sentence left hanging gets much longer, and so do a few words that are probably the start of one.
 */
export function patience(heard: string, final: boolean): number {
  const text = heard.trim().replace(/[.,!?]+$/, '');
  const order = commandOf(text);
  if (order && order.do !== 'nod') return final ? 800 : 1200;
  if (UNFINISHED.test(text)) return 3500;
  if (wantsToWatch(text) || sectionAsked(wishIn(text)) || /[?]$/.test(heard.trim())) return final ? 1100 : 1700;
  return (text.split(/\s+/).length < 4 ? 2000 : 1700) + (final ? 0 : 700);
}
