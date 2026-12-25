/** His own apps run in a frame from this same address, so he can press things in them. */
const LABELLED = 'button,a[href],[role=button],[role=tab],[role=link],[role=switch]';
const plain = (text: string) => text.toLowerCase().replace(/\d+/g, ' ').replace(/[^\p{L}]+/gu, ' ').trim();

const frames = (inside: ParentNode) => [...inside.querySelectorAll<HTMLIFrameElement>('iframe[data-app]')];
export const appIn = (inside: ParentNode = document) => frames(inside)[0]?.contentDocument ?? undefined;

/** The button, link or tab with these words on it. */
export function findInApp(words: string, inside: ParentNode = document): HTMLElement | undefined {
  const app = appIn(inside);
  const wanted = plain(words);
  if (!app || !wanted) return;
  const named = [...app.querySelectorAll<HTMLElement>(LABELLED)]
    .filter((element) => element.getClientRects().length > 0)
    .map((element) => ({ element, name: plain(element.getAttribute('aria-label') || element.textContent || '') }));
  return (named.find(({ name }) => name === wanted) ?? named.find(({ name }) => name.startsWith(`${wanted} `)) ?? named.find(({ name }) => name.split(' ').length < 6 && ` ${name} `.includes(` ${wanted} `)))?.element;
}

/** What scrolls in it: the tallest thing that can. */
export function appScroller(): Element | undefined {
  const app = appIn();
  if (!app) return;
  const able = [...app.querySelectorAll('*')].filter((element) => {
    if (element.scrollHeight < element.clientHeight + 40 || element.clientHeight < 200) return false;
    return /auto|scroll/.test(app.defaultView!.getComputedStyle(element).overflowY);
  });
  return able.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0] ?? app.scrollingElement ?? undefined;
}

/** Where something is on the screen, also when it is inside the scaled frame. */
export function boxOf(element: Element): DOMRect {
  const box = element.getBoundingClientRect();
  const frame = element.ownerDocument.defaultView?.frameElement as HTMLIFrameElement | null;
  if (element.ownerDocument === document || !frame) return box;
  const around = frame.getBoundingClientRect();
  const scale = around.width / frame.clientWidth;
  return new DOMRect(around.left + box.left * scale, around.top + box.top * scale, box.width * scale, box.height * scale);
}
