import { appScroller } from './app';
import { calm } from './calm';

const shown = (element: Element | null) => (element && element.getClientRects().length ? element : undefined);

let way: 1 | -1 = 1;
let last = -Infinity;
let frame = 0;
/** Screens per second while it glides on, and what it is on its way to: speeding up and slowing down takes a moment. */
let speed = 0;
let wanted = 0;
let gliding = false;
const PACE = { slow: 0.13, normal: 0.28, fast: 0.6 };
let pace = PACE.normal;

/** What the visitor is looking at: the text of an open project or detail, the app beside it, or the page. */
function target(inside?: boolean): Element | undefined {
  const app = document.querySelector('.layer.project[data-open=true] iframe[data-app]');
  if (inside && app) return appScroller();
  return shown(document.querySelector('.layer[data-open=true] .detail-body')) ?? shown(document.querySelector('.layer[data-open=true] .readme'))
    ?? (shown(app) && appScroller()) ?? shown(document.querySelector('.layer[data-open=true] .try'));
}

/** The page ends with the footer. After it comes the copy of the top, which is only for people who scroll by hand. */
export const pageEnd = () => (document.querySelector('#contact') ?? document.querySelector('main'))!.getBoundingClientRect().bottom + scrollY - innerHeight + 40;

/** True for a while after a scroll, so that "a little more" means the page. */
export const justScrolled = () => performance.now() - last < 25_000;
export const isGliding = () => gliding;

/** Stands still at once: something else moves the page now. */
export function halt() {
  cancelAnimationFrame(frame);
  frame = speed = wanted = 0;
  gliding = false;
}
/** "Stop here": comes to rest the way a hand would stop it, in about a quarter of a second. */
export function brake() {
  if (gliding) wanted = 0;
  else halt();
}

/** Takes the page to a place in one movement that starts and ends gently. `to` is asked every time, because pages grow while pictures load. */
export function glideTo(to: () => number, element?: Element) {
  halt();
  last = performance.now();
  const page = element ?? document.scrollingElement!;
  const from = page.scrollTop;
  const end = () => Math.max(0, Math.min(to(), page.scrollHeight - page.clientHeight));
  if (calm()) return void page.scrollTo({ top: end(), behavior: 'instant' });
  const begun = performance.now();
  const lasts = Math.min(1500, 480 + Math.abs(end() - from) * 0.4);
  frame = requestAnimationFrame(function step(now) {
    const at = Math.min(1, Math.max(0, now - begun) / lasts);
    const eased = at < 0.5 ? 4 * at ** 3 : 1 - (-2 * at + 2) ** 3 / 2;
    page.scrollTo({ top: from + (end() - from) * eased, behavior: 'instant' });
    last = now;
    frame = at < 1 ? requestAnimationFrame(step) : 0;
  });
}
/** To where an element sits just under the top of what scrolls. */
export function glideToElement(element: Element, page?: Element) {
  const above = page ? 24 : parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
  glideTo(() => element.getBoundingClientRect().top - (page ? page.getBoundingClientRect().top - page.scrollTop : -scrollY) - above, page);
}

/** "Faster", "slower". Only means something while it glides. */
export function changePace(faster: boolean) {
  if (!gliding) return false;
  wanted = pace = Math.min(0.9, Math.max(0.07, pace * (faster ? 1.7 : 0.55)));
  return true;
}

/** Scrolls by a share of the screen, or glides on until it is told to stop. */
export function scroll(by: number | 'on', to?: 1 | -1, inside?: boolean, at?: 'slow' | 'fast') {
  way = to ?? way;
  const element = target(inside);
  const page = element ?? document.scrollingElement!;
  if (by !== 'on') {
    const top = page.scrollTop + innerHeight * by * way;
    return glideTo(() => (element ? top : Math.min(top, Math.max(pageEnd(), page.scrollTop))), element);
  }
  const already = gliding ? speed : 0;
  halt();
  last = performance.now();
  gliding = true;
  speed = already;
  wanted = pace = PACE[at ?? 'normal'];
  let before = last;
  let rest = 0; // browsers round the position, so what is left over is kept
  let stuck = 0;
  frame = requestAnimationFrame(function step(now) {
    const passed = Math.min(0.1, Math.max(0, now - before) / 1000);
    before = now;
    speed += (wanted - speed) * Math.min(1, passed * (wanted ? 4 : 11));
    rest += passed * innerHeight * speed * way;
    const whole = Math.trunc(rest);
    rest -= whole;
    const was = page.scrollTop;
    if (whole) page.scrollTo({ top: was + whole, behavior: 'instant' });
    stuck = whole && page.scrollTop === was ? stuck + 1 : whole ? 0 : stuck;
    last = now;
    if (!element && way === 1 && page.scrollTop >= pageEnd()) wanted = 0;
    if (stuck > 20 || (!wanted && speed < 0.012)) return halt();
    frame = requestAnimationFrame(step);
  });
}

// Taking the wheel, or the page, takes over.
if (typeof window !== 'undefined') for (const event of ['wheel', 'touchstart', 'keydown'] as const) window.addEventListener(event, () => halt(), { passive: true });
