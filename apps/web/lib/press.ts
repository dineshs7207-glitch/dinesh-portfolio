import { findInApp } from './app';

const visible = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0 && !element.closest('[aria-hidden=true],.again,#call') && !(element as HTMLButtonElement).disabled;
};
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** What is on top of everything else, or the whole page. */
const front = () => [...document.querySelectorAll('.layer[data-open=true]:not(.popup)')].at(-1) ?? document.getElementById('page')!;

/** On a phone a project shows its text or its model. The one that is hidden is brought to the front first. */
function uncover(element: Element | undefined, then: () => void): boolean {
  const side = element?.closest('.try,.readme');
  const tab = side && [...front().querySelectorAll<HTMLElement>('.tabs button')].at(side.matches('.try') ? 1 : 0);
  if (!tab) return false;
  tab.click();
  setTimeout(then, 80);
  return true;
}

/** Presses the button or link that fits the words best. False when nothing on the screen does. */
export function press(words: string, hidden = false): boolean {
  const wanted = plain(words).split(' ');
  let best: HTMLElement | undefined;
  let score = 0;
  for (const element of front().querySelectorAll<HTMLElement>('button,a[href],summary,[role=button]')) {
    if (visible(element) === hidden || (hidden && !element.closest('.try,.readme'))) continue;
    const name = plain(element.getAttribute('aria-label') || element.textContent || '');
    const has = name.split(' ');
    const hits = wanted.filter((word) => has.includes(word)).length;
    if (hits < Math.max(1, wanted.length * 0.6)) continue;
    const fit = hits / wanted.length + hits / has.length / 2; // the shorter name wins
    if (fit > score) [best, score] = [element, fit];
  }
  if (!best) {
    if (hidden) return false;
    const inside = findInApp(words, front());
    return inside ? (inside.click(), true) : press(words, true);
  }
  if (hidden) return uncover(best, () => press(words));
  best.scrollIntoView({ block: 'center', behavior: 'instant' });
  best.click();
  return true;
}

/** The same for "open the pipeline" or "show my own", which only count when something has exactly that name. */
export function pressNamed(words: string): boolean {
  const wanted = plain(words);
  const named = [...front().querySelectorAll<HTMLElement>('button,a[href]')].find((element) => visible(element) && plain(element.getAttribute('aria-label') || element.textContent || '') === wanted) ?? findInApp(words, front());
  named?.click();
  return !!named;
}

/** React only notices a slider that was moved through the browser's own setter. */
export function setSlider(input: HTMLInputElement, value: number) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
export function slide(value: number): boolean {
  const inputs = [...front().querySelectorAll<HTMLInputElement>('input[type=range]')];
  const input = inputs.find(visible);
  if (!input) return uncover(inputs[0], () => slide(value));
  setSlider(input, value);
  return true;
}
