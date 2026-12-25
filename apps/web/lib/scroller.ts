import { appScroller } from './app';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const shown = (element: Element | null) => (element && element.getClientRects().length ? element : undefined);

let way: 1 | -1 = 1;
let last = -Infinity;
let frame = 0;

/** What the visitor is looking at: the text of an open project or detail, the app beside it, or the page. */
function target(inside?: boolean): Element | undefined {
  const app = document.querySelector('.layer.project[data-open=true] iframe[data-app]');
  if (inside && app) return appScroller();
  return shown(document.querySelector('.layer[data-open=true] .detail-body')) ?? shown(document.querySelector('.layer[data-open=true] .readme'))
    ?? (shown(app) && appScroller()) ?? shown(document.querySelector('.layer[data-open=true] .try'));
}

/** True for a while after a scroll, so that "a little more" means the page. */
export const justScrolled = () => performance.now() - last < 25_000;
export const gliding = () => frame !== 0;
export function halt() {
  const was = gliding();
  cancelAnimationFrame(frame);
  frame = 0;
  return was;
}

/** Scrolls by a share of the screen, or glides on slowly until `halt`. */
export function scroll(by: number | 'on', to?: 1 | -1, inside?: boolean) {
  halt();
  way = to ?? way;
  last = performance.now();
  const element = target(inside);
  if (by !== 'on') return (element ?? window).scrollBy({ top: innerHeight * by * way, behavior: calm() ? 'auto' : 'smooth' });
  let before = performance.now();
  let rest = 0; // browsers round the position, so what is left over is kept
  let stuck = 0;
  const page = element ?? document.scrollingElement!;
  frame = requestAnimationFrame(function step(now) {
    rest += ((now - before) / 1000) * innerHeight * 0.16 * way;
    before = now;
    const whole = Math.trunc(rest);
    rest -= whole;
    const was = page.scrollTop;
    if (whole) page.scrollTo({ top: was + whole, behavior: 'instant' });
    stuck = whole && page.scrollTop === was ? stuck + 1 : whole ? 0 : stuck;
    last = now;
    frame = stuck > 20 ? 0 : requestAnimationFrame(step);
  });
}

// Taking the wheel, or the page, takes over.
if (typeof window !== 'undefined') for (const event of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(event, () => void halt(), { passive: true });
