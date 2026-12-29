/** Runs inside a page: everything there that can be pressed. `seen` leaves out what is not in view. */
export function pressable(seen) {
  const found = [];
  const walk = (root) => {
    for (const one of root.querySelectorAll('*')) {
      if (one.shadowRoot) walk(one.shadowRoot);
      if (one.hasAttribute('data-ziva')) one.removeAttribute('data-ziva');
      if (one.matches('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=option],[role=switch],[onclick],[contenteditable=""],[contenteditable=true]')) found.push(one);
    }
  };
  walk(document);
  const out = [];
  for (const one of found) {
    const box = one.getBoundingClientRect();
    if (box.width < 6 || box.height < 6 || !one.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue;
    const inView = box.bottom > 4 && box.right > 4 && box.top < innerHeight - 4 && box.left < innerWidth - 4;
    if (seen && !inView) continue;
    if (inView) {
      const x = Math.min(innerWidth - 1, Math.max(0, box.left + box.width / 2));
      const y = Math.min(innerHeight - 1, Math.max(0, box.top + box.height / 2));
      let top = document.elementFromPoint(x, y);
      while (top?.shadowRoot?.elementFromPoint(x, y) && top.shadowRoot.elementFromPoint(x, y) !== top) top = top.shadowRoot.elementFromPoint(x, y);
      if (seen && top && !one.contains(top) && !top.contains(one)) continue; // something lies on it
    }
    const button = one.matches('input[type=submit],input[type=button],input[type=reset]');
    const name = [one.getAttribute('aria-label'), one.innerText, button && one.value, one.labels?.[0]?.innerText, one.placeholder, one.title, one.querySelector?.('img[alt]')?.alt, one.name].find((words) => words && String(words).trim());
    const n = String(out.length + 1);
    one.setAttribute('data-ziva', n);
    out.push({ n: out.length + 1, name: String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 120), link: one.matches('a[href]'), head: !!one.closest('h2,h3') || !!one.querySelector('h2,h3'), x: box.left / innerWidth, y: box.top / innerHeight, w: box.width / innerWidth, h: box.height / innerHeight });
    if (out.length >= (seen ? 80 : 900)) break;
  }
  return out;
}

/** Runs inside a page: what the keys would go to right now. */
export function focused() {
  let one = document.activeElement;
  while (one?.shadowRoot?.activeElement) one = one.shadowRoot.activeElement;
  if (!one || one === document.body) return { kind: 'none' };
  const words = [one.name, one.type, one.id, one.placeholder, one.getAttribute('aria-label'), one.getAttribute('role'), one.closest('form')?.getAttribute('role'), one.closest('form')?.action].join(' ');
  return {
    kind: one.type === 'password' ? 'password' : one.matches('input,textarea,[contenteditable=""],[contenteditable=true]') ? 'text' : 'other',
    search: /search|find|query|\bq\b|address|buscar|खोज|వెతుకు/i.test(words),
    name: (one.innerText || one.value || one.getAttribute('aria-label') || '').trim().slice(0, 120),
  };
}

const plain = (text) => text.normalize('NFKD').toLowerCase().replace(/\p{Mn}+/gu, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
/** The one meant by what somebody said. Speech drops small words and endings, so most of the words are enough. */
export function meant(wanted, all) {
  const want = plain(wanted);
  if (!want) return;
  const words = want.split(' ').filter((word) => !/^(the|a|an|this|that|el|la)$/.test(word));
  let best;
  for (const one of all) {
    const name = plain(one.name);
    if (!name) continue;
    const parts = name.split(' ');
    const hits = words.filter((word) => parts.some((part) => part === word || (word.length > 3 && (part.startsWith(word) || word.startsWith(part) && part.length > 3)))).length;
    const share = words.length ? hits / words.length : 0;
    const score = name === want ? 10 : name.startsWith(`${want} `) ? 6 : share === 1 ? 4 : share >= 0.6 && hits > 1 ? 1 + share : 0;
    const rank = score && score + (one.head ? 0.6 : 0) - Math.min(1, parts.length / 40);
    if (rank && (!best || rank > best.rank)) best = { rank, one };
  }
  return best?.one;
}

const SMALL = new Set('a an and any are at be can could did do does for from get give had has have he her here his how i if in is it its many me much my of offer on or our please say sell sells sold serve serves she show so some tell than that the their them there these they thing this those to us was we were what when where which who why will with you your about kind type place page site website restaurant shop store item dish also too find out check see read know want now ziva qué que hay tienen de el la los las un una es en cuánto cuanto cuesta'.split(' '));
export const topics = (question) => plain(question).split(' ').filter((word) => word.length > 1 && !SMALL.has(word)).map((word) => (word.length > 4 ? word.replace(/(es|s)$/, '') : word));

/** The part of a page that a question is about. The model on the server is small, so it only gets these lines. */
export function about(question, text, most = 1500) {
  const lines = [...new Set(text.split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter((line) => line.length > 1))];
  const words = topics(question);
  const scored = lines.map((line, at) => ({ at, hits: words.filter((word) => ` ${plain(line)}`.includes(` ${word}`)).length })).filter(({ hits }) => hits).sort((a, b) => b.hits - a.hits || a.at - b.at);
  const all = ` ${plain(text)}`;
  const known = words.filter((word) => all.includes(` ${word}`)).length;
  if (!scored.length) return { found: false, known, words, text: lines.join('\n').slice(0, most) };
  const kept = new Set();
  let long = 0;
  for (const { at } of scored) {
    for (const near of [at, at + 1, at + 2, at - 1]) {
      if (kept.has(near) || !lines[near] || long + lines[near].length > most) continue;
      kept.add(near);
      long += lines[near].length + 1;
    }
  }
  return { found: true, known, words, text: [...kept].sort((a, b) => a - b).map((at) => lines[at].slice(0, 400)).join('\n').slice(0, most) };
}
