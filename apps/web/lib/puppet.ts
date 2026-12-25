import { fresh } from './fresh';

/** What its screen shows: round eyes, smiling ones as crescents, hearts, or a flat battery. */
export type Eyes = 'open' | 'happy' | 'love' | 'low';
/** Every moving part of the robot, in degrees; `lookX` and `lookY` move its eyes, and `y`, `lean`, `wide` and `tall` the whole of it. */
export interface Pose {
  head: number; armLeft: number; armRight: number; legLeft: number; legRight: number; lookX: number; lookY: number; wideEyes: number;
  y: number; lean: number; wide: number; tall: number; shut: number; spin: number; eyes: Eyes;
}
const REST: Pose = { head: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, lookX: 0, lookY: 0, wideEyes: 1, y: 0, lean: 0, wide: 1, tall: 1, shut: 0, spin: 1, eyes: 'open' };

const { sin, cos, abs, PI } = Math;
/** Up, held, and down again. */
const swell = (t: number, edge = 0.18) => Math.min(1, t / edge, (1 - t) / edge);
const beat = (t: number, times: number) => sin(t * PI * 2 * times);
const during = (t: number, from: number, to: number) => +(t > from && t < to);
const smiling = (t: number): Eyes => (t > 0.12 && t < 0.88 ? 'happy' : 'open');

type Move = (t: number, e: number) => Partial<Pose>;
/** Everything it can do. `t` runs from 0 to 1, and `e` is how lively it feels this time. */
const MOVES: Record<string, [seconds: number, move: Move]> = {
  nod: [1.8, (t) => ({ head: beat(t, 3) * 8 * swell(t), lookY: abs(beat(t, 3)) * 30 })],
  shake: [1.6, (t) => ({ head: beat(t, 4) * 7, lookX: beat(t, 4) * 45, shut: 0.45 * swell(t) })],
  tilt: [2.6, (t, e) => ({ head: 14 * swell(t) * e, wideEyes: 1 + 0.12 * swell(t) })],
  wave: [2.4, (t) => ({ armLeft: (62 + beat(t, 5) * 30) * swell(t), lean: -4 * swell(t), head: 6 * swell(t), eyes: smiling(t) })],
  waveOther: [2.4, (t) => ({ armRight: (-120 + beat(t, 5) * 34) * swell(t), lean: 4 * swell(t), head: -6 * swell(t), eyes: smiling(t) })],
  cheer: [1.9, (t) => ({ armLeft: 80 * swell(t), armRight: -150 * swell(t), y: -abs(beat(t, 2)) * 13, legLeft: beat(t, 4) * 14, legRight: -beat(t, 4) * 14, eyes: smiling(t) })],
  clap: [2, (t) => ({ armLeft: -46 * abs(beat(t, 4)), armRight: 40 * abs(beat(t, 4)), y: -abs(beat(t, 4)) * 3, head: beat(t, 2) * 5, eyes: smiling(t) })],
  march: [2.6, (t) => ({ legLeft: beat(t, 4) * 22, legRight: -beat(t, 4) * 20, armLeft: -beat(t, 4) * 26, armRight: -beat(t, 4) * 30, y: -abs(beat(t, 4)) * 4, head: beat(t, 4) * 3 })],
  dance: [3.4, (t, e) => ({ lean: beat(t, 4) * 9 * e, armLeft: 40 + beat(t, 4) * 30, armRight: -60 + beat(t, 4) * 34, legLeft: beat(t, 4) * 14, legRight: beat(t, 4) * 14, head: -beat(t, 4) * 8, y: -abs(beat(t, 4)) * 5, eyes: smiling(t) })],
  robotDance: [3.2, (t) => { const step = Math.floor(t * 12) % 4; return { armLeft: [70, 70, -30, 0][step], armRight: [0, -110, -110, 30][step], head: [-9, 9, 9, -9][step], lean: [5, -5, 5, -5][step], lookX: [-40, 40, 40, -40][step] }; }],
  twist: [2.6, (t) => ({ wide: 1 - 0.1 * abs(beat(t, 3)), lean: beat(t, 3) * 6, head: -beat(t, 3) * 10, armLeft: beat(t, 3) * 30, armRight: beat(t, 3) * 30, legLeft: -beat(t, 3) * 8 })],
  hop: [1.3, (t) => ({ y: -abs(beat(t, 1)) * 16, tall: 1 - 0.1 * cos(t * PI * 4), wide: 1 + 0.08 * cos(t * PI * 4), armLeft: abs(beat(t, 1)) * 40, armRight: -abs(beat(t, 1)) * 60 })],
  spin: [1.1, (t) => ({ spin: cos(t * PI * 2), y: -swell(t, 0.5) * 8, armLeft: 40 * swell(t), armRight: -60 * swell(t) })],
  stretch: [2.8, (t) => ({ tall: 1 + 0.09 * swell(t, 0.35), wide: 1 - 0.05 * swell(t, 0.35), armLeft: 90 * swell(t, 0.35), armRight: -150 * swell(t, 0.35), head: 5 * swell(t), shut: during(t, 0.2, 0.75) })],
  yawn: [2.8, (t) => ({ head: 9 * swell(t, 0.4), tall: 1 + 0.04 * swell(t, 0.4), armLeft: -20 * swell(t), shut: 0.8 * swell(t, 0.3) })],
  sleep: [5.5, (t) => ({ head: 13 * swell(t, 0.25) + beat(t, 2) * 2, lean: 5 * swell(t, 0.25), tall: 1 - 0.05 * swell(t, 0.25) + beat(t, 2) * 0.015, shut: during(t, 0.1, 0.92) })],
  lowBattery: [5, (t) => ({ head: 12 * swell(t, 0.3), tall: 1 - 0.06 * swell(t, 0.3), armLeft: -26 * swell(t, 0.3), armRight: 24 * swell(t, 0.3), eyes: during(t, 0.15, 0.85) ? 'low' : 'open', y: 2 * swell(t) })],
  shy: [2.8, (t) => ({ armLeft: -40 * swell(t), armRight: 40 * swell(t), head: -10 * swell(t), lookX: -50 * swell(t), lookY: 34 * swell(t), shut: during(t, 0.3, 0.42) })],
  kick: [1.8, (t) => ({ legLeft: beat(t, 3) * 26, lean: 6 * swell(t), armRight: -40 * swell(t), lookY: 40 * swell(t) })],
  kickOther: [1.8, (t) => ({ legRight: -abs(beat(t, 3)) * 28, lean: -7 * swell(t), armLeft: 34 * swell(t) })],
  shrug: [1.7, (t) => ({ armLeft: 46 * swell(t), armRight: -80 * swell(t), y: -3 * swell(t), head: 9 * swell(t), lookY: -34 * swell(t) })],
  sneeze: [2, (t) => (t < 0.62 ? { head: 12 * (t / 0.62), tall: 1 + 0.06 * (t / 0.62), shut: 0.7 * (t / 0.62) } : { head: -16 * (1 - t) / 0.38, y: 4, tall: 0.92, wide: 1.07, shut: 1 })],
  lookAbout: [3.2, (t) => ({ head: beat(t, 1) * 8, lookX: beat(t, 1) * 62, lean: beat(t, 1) * 3 })],
  rollEyes: [2.2, (t) => ({ lookX: beat(t, 1) * 54 * swell(t), lookY: -abs(cos(t * PI * 2)) * 44 * swell(t), head: 4 * swell(t) })],
  scan: [2.6, (t) => ({ lookX: beat(t, 3) * 58, wideEyes: 1 - 0.3 * swell(t), lean: -4 * swell(t) })],
  surprise: [1.6, (t) => ({ wideEyes: 1 + 0.32 * swell(t, 0.1), y: -7 * swell(t, 0.1), armLeft: 50 * swell(t, 0.1), armRight: -90 * swell(t, 0.1) })],
  wink: [1.5, (t) => ({ head: 9 * swell(t), eyes: smiling(t), armLeft: 40 * swell(t) })],
  fly: [2.6, (t) => ({ y: -15 * swell(t, 0.35) + beat(t, 3) * 2, legLeft: 14 * beat(t, 9) * swell(t), legRight: -14 * beat(t, 9) * swell(t), armLeft: 40 * swell(t), armRight: -60 * swell(t), lookY: -26 * swell(t) })],
  bow: [2.2, (t) => ({ lean: 13 * swell(t, 0.35), head: 8 * swell(t, 0.35), armLeft: -36 * swell(t, 0.35), shut: during(t, 0.3, 0.7) })],
  drum: [2.4, (t) => ({ armLeft: -28 + beat(t, 6) * 26, armRight: 24 + beat(t, 6) * 26, head: abs(beat(t, 6)) * 5, lookY: 26 * swell(t) })],
  wobble: [2, (t, e) => ({ lean: beat(t, 3) * 13 * (1 - t) * e, armLeft: 40 * (1 - t), armRight: -60 * (1 - t), legLeft: beat(t, 3) * 12 * (1 - t), wideEyes: 1.15 })],
  peep: [2.2, (t) => ({ armLeft: 60 * swell(t), head: 4 * swell(t), shut: during(t, 0.15, 0.55), wideEyes: t > 0.55 ? 1.2 : 1 })],
  jitter: [1.4, (t) => ({ lean: beat(t, 14) * 2.5 * swell(t), head: beat(t, 11) * 3 * swell(t), wideEyes: 1 + beat(t, 7) * 0.08 })],
  adore: [2.6, (t) => ({ eyes: during(t, 0.1, 0.9) ? 'love' : 'open', y: -abs(beat(t, 2)) * 6, head: beat(t, 2) * 6, armLeft: 30 * swell(t), armRight: -40 * swell(t) })],
  giggle: [1.8, (t) => ({ y: -abs(beat(t, 6)) * 3, tall: 1 - 0.03 * abs(beat(t, 6)), head: beat(t, 3) * 5, eyes: 'happy', armLeft: -34 * swell(t), armRight: 34 * swell(t) })],
};
type Name = keyof typeof MOVES;
const NAMES = Object.keys(MOVES);

/** What it feels, in moves. */
export const FEELINGS: Record<string, Name[]> = {
  greet: ['wave', 'waveOther', 'bow', 'cheer', 'wink'],
  proud: ['cheer', 'clap', 'dance', 'robotDance', 'hop', 'fly'],
  yes: ['nod', 'clap', 'drum', 'wink'],
  funny: ['giggle', 'twist', 'wobble', 'spin'],
  puzzled: ['scan', 'shrug', 'tilt', 'lookAbout', 'jitter'],
  sad: ['shy', 'shake', 'lowBattery'],
};

const smooth = ['head', 'armLeft', 'armRight', 'legLeft', 'legRight', 'lookX', 'lookY', 'wideEyes', 'y', 'lean', 'wide', 'tall', 'shut'] as const;
const PARTS = [['.r-head', 'head'], ['.r-arm-left', 'armLeft'], ['.r-arm-right', 'armRight'], ['.r-leg-left', 'legLeft'], ['.r-leg-right', 'legRight']] as const;

/**
 * Keeps one robot alive. It is always breathing, blinking and looking around, each at its own changing speed, and every
 * few seconds it does something out of nearly forty moves: at another size and pace each time, some of them two at once.
 */
export function bringToLife(element: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { feel: () => undefined, stop: () => undefined };
  const parts = PARTS.map(([selector, part]) => [element.querySelector<HTMLElement>(selector)!, part] as const);
  const look = element.querySelector<SVGGElement>('.r-look')!;
  const lids = [...element.querySelectorAll<SVGElement>('.r-lid')];
  const now: Pose = { ...REST };
  let doing: { move: Move; from: number; ms: number; e: number }[] = [];
  let next = performance.now() + 900;
  let blink = next;
  let cycle = Math.random() * 9;
  let before = performance.now();
  // It watches the mouse, as anybody would.
  const mouse = { x: 0, y: 0, at: -9999 };
  const onMove = (event: PointerEvent) => Object.assign(mouse, { x: event.clientX, y: event.clientY, at: performance.now() });
  window.addEventListener('pointermove', onMove, { passive: true });

  const begin = (name: Name, time: number) => {
    const [seconds, move] = MOVES[name];
    doing.push({ move, from: time, ms: seconds * 1000 * (0.8 + Math.random() * 0.5), e: 0.7 + Math.random() * 0.6 });
  };
  let frame = requestAnimationFrame(function step(time) {
    frame = requestAnimationFrame(step);
    const dt = Math.min(50, time - before) / 1000;
    before = time;
    if (document.hidden || !element.offsetParent) return;
    const buddy = element.closest<HTMLElement>('.buddy');
    const kind = buddy?.dataset.kind;
    const onFoot = kind === 'walk' || kind === 'chase';
    cycle += dt * (onFoot ? 9 : 1.5 + sin(time / 7000) * 0.5);
    const slow = time / 1000;
    const to: Pose = {
      ...REST,
      head: sin(cycle * 0.9) * 3 + sin(slow * 0.37) * 3,
      armLeft: 8 + sin(cycle * 1.1) * 12,
      armRight: sin(cycle * 0.8 + 2) * 12,
      legLeft: sin(cycle) * 5,
      legRight: sin(cycle + PI) * 5,
      lookX: sin(slow * 0.7 + sin(slow * 0.3) * 2) * 22,
      lookY: sin(slow * 0.5) * 12,
      tall: 1 + sin(slow * 2.4) * 0.014,
      wide: 1 - sin(slow * 2.4) * 0.012,
      lean: sin(slow * 0.8) * 1.6,
    };
    if (time - mouse.at < 2500) {
      const box = element.getBoundingClientRect();
      const dx = mouse.x - (box.left + box.width / 2);
      const dy = mouse.y - (box.top + box.height * 0.4);
      const far = Math.hypot(dx, dy) || 1;
      const flipped = getComputedStyle(buddy ?? element).getPropertyValue('--face').trim() === '-1' ? -1 : 1;
      to.lookX = (dx / far) * 56 * flipped;
      to.lookY = (dy / far) * 40;
    }
    if (onFoot) Object.assign(to, { legLeft: sin(cycle) * 26, legRight: -sin(cycle) * 24, armLeft: -sin(cycle) * 34, armRight: -sin(cycle) * 34, y: -abs(cos(cycle)) * 5, lean: sin(cycle) * 6, head: -sin(cycle) * 5 });
    if (kind === 'held') Object.assign(to, { legLeft: sin(slow * 13) * 24, legRight: sin(slow * 13 + 2) * 22, armLeft: 74 + sin(slow * 11) * 16, armRight: -130 + sin(slow * 11) * 16, lean: sin(slow * 6) * 8, wideEyes: 1.2 });

    if (time > next && !onFoot && kind !== 'held') {
      const name = fresh('robot', NAMES);
      begin(name, time);
      next = time + MOVES[name][0] * 1000 + 700 + Math.random() * 3200;
    }
    if (time > blink + 130) blink = time + (Math.random() < 0.2 ? 200 : 1800 + Math.random() * 3600);
    if (time > blink) to.shut = 1;
    if (buddy?.dataset.mood === 'love') to.eyes = 'love';
    if (buddy?.dataset.mood === 'fright') to.wideEyes = 1.3;

    doing = doing.filter(({ from, ms }) => time < from + ms);
    for (const { move, from, ms, e } of doing) {
      const { eyes, ...pose } = move((time - from) / ms, e);
      if (eyes && eyes !== 'open') to.eyes = eyes;
      for (const [part, value] of Object.entries(pose) as [Exclude<keyof Pose, 'eyes'>, number][]) {
        if (part === 'wide' || part === 'tall' || part === 'spin' || part === 'wideEyes') to[part] *= value;
        else if (part === 'shut') to.shut = Math.max(to.shut, value);
        else to[part] += value;
      }
    }
    for (const part of smooth) now[part] += (to[part] - now[part]) * (1 - Math.exp(-dt * (part === 'shut' ? 34 : 18)));
    for (const [node, part] of parts) node.style.transform = `rotate(${now[part].toFixed(2)}deg)`;
    look.setAttribute('transform', `translate(${Math.max(-60, Math.min(60, now.lookX)).toFixed(1)} ${Math.max(-46, Math.min(46, now.lookY)).toFixed(1)})`);
    for (const lid of lids) lid.style.transform = `scale(${now.wideEyes.toFixed(3)},${(now.wideEyes * (1 - now.shut * 0.92)).toFixed(3)})`;
    element.dataset.eyes = to.eyes;
    element.style.transform = `translateY(${now.y.toFixed(2)}%) rotate(${now.lean.toFixed(2)}deg) scale(${(now.wide * to.spin).toFixed(3)},${now.tall.toFixed(3)})`;
  });

  return {
    feel(feeling: string) {
      const moves = FEELINGS[feeling];
      if (!moves) return;
      doing = [];
      begin(fresh(`robot-${feeling}`, moves), performance.now());
      next = performance.now() + 4000;
    },
    stop: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
    },
  };
}
