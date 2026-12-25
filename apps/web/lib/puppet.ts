import { fresh } from './fresh';

/** Every moving part of the elephant, in degrees; `y`, `lean`, `wide` and `tall` move the whole of it. */
export interface Pose {
  head: number; left: number; right: number; armLeft: number; armRight: number; legLeft: number; legRight: number; tail: number; trunk: number; tip: number;
  y: number; lean: number; wide: number; tall: number; shut: number; spin: number;
}
const REST: Pose = { head: 0, left: 0, right: 0, armLeft: 0, armRight: 0, legLeft: 0, legRight: 0, tail: 0, trunk: 0, tip: 0, y: 0, lean: 0, wide: 1, tall: 1, shut: 0, spin: 1 };

const { sin, cos, abs, PI } = Math;
/** Up, held, and down again. */
const swell = (t: number, edge = 0.18) => Math.min(1, t / edge, (1 - t) / edge);
const beat = (t: number, times: number) => sin(t * PI * 2 * times);

type Move = (t: number, e: number) => Partial<Pose>;
/** Everything it can do. `t` runs from 0 to 1, and `e` is how lively it feels this time. */
const MOVES: Record<string, [seconds: number, move: Move]> = {
  nod: [1.8, (t) => ({ head: beat(t, 3) * 9 * swell(t), left: beat(t, 3) * 5, right: -beat(t, 3) * 5 })],
  shake: [1.6, (t) => ({ head: beat(t, 4) * 7, left: beat(t, 4) * -12, right: beat(t, 4) * -12, shut: 1 })],
  tilt: [2.6, (t, e) => ({ head: 14 * swell(t) * e, left: 8 * swell(t), right: 14 * swell(t) })],
  wave: [2.4, (t) => ({ armLeft: (28 + beat(t, 5) * 20) * swell(t), lean: -4 * swell(t), head: -5 * swell(t) })],
  waveOther: [2.4, (t) => ({ armRight: (-46 + beat(t, 5) * 20) * swell(t), lean: 4 * swell(t), head: 6 * swell(t) })],
  cheer: [1.9, (t) => ({ armLeft: 34 * swell(t), armRight: -52 * swell(t), y: -abs(beat(t, 2)) * 12, legLeft: beat(t, 4) * 14, legRight: -beat(t, 4) * 14, shut: +(t > 0.2 && t < 0.8) })],
  clap: [2, (t) => ({ armLeft: -30 * abs(beat(t, 4)), armRight: 30 * abs(beat(t, 4)), y: -abs(beat(t, 4)) * 3, head: beat(t, 2) * 5 })],
  flap: [1.8, (t, e) => ({ left: 18 * beat(t, 7) * e, right: -18 * beat(t, 7) * e, y: -6 * swell(t, 0.4) })],
  oneEar: [1.5, (t) => ({ left: 20 * abs(beat(t, 3)), head: -3 * swell(t) })],
  otherEar: [1.5, (t) => ({ right: -20 * abs(beat(t, 3)), head: 3 * swell(t) })],
  wag: [2, (t) => ({ tail: beat(t, 9) * 34, lean: beat(t, 4.5) * 3 })],
  march: [2.6, (t) => ({ legLeft: beat(t, 4) * 22, legRight: -beat(t, 4) * 20, armLeft: -beat(t, 4) * 18, armRight: -beat(t, 4) * 18, y: -abs(beat(t, 4)) * 4, head: beat(t, 4) * 3 })],
  dance: [3.4, (t, e) => ({ lean: beat(t, 4) * 9 * e, armLeft: 20 + beat(t, 4) * 16, armRight: -26 + beat(t, 4) * 16, legLeft: beat(t, 4) * 14, legRight: beat(t, 4) * 14, head: -beat(t, 4) * 8, y: -abs(beat(t, 4)) * 5, tail: beat(t, 8) * 20 })],
  twist: [2.6, (t) => ({ wide: 1 - 0.1 * abs(beat(t, 3)), lean: beat(t, 3) * 6, head: -beat(t, 3) * 10, armLeft: beat(t, 3) * 20, armRight: beat(t, 3) * 20, legLeft: -beat(t, 3) * 8 })],
  hop: [1.3, (t) => ({ y: -abs(beat(t, 1)) * 16, tall: 1 - 0.1 * cos(t * PI * 4), wide: 1 + 0.08 * cos(t * PI * 4), left: -abs(beat(t, 1)) * 14, right: abs(beat(t, 1)) * 14 })],
  spin: [1.1, (t) => ({ spin: cos(t * PI * 2), y: -swell(t, 0.5) * 8, armLeft: 20 * swell(t), armRight: -30 * swell(t) })],
  stretch: [2.8, (t) => ({ tall: 1 + 0.09 * swell(t, 0.35), wide: 1 - 0.05 * swell(t, 0.35), armLeft: 40 * swell(t, 0.35), armRight: -60 * swell(t, 0.35), head: 5 * swell(t), shut: +(t > 0.2 && t < 0.75) })],
  yawn: [2.8, (t) => ({ head: 12 * swell(t, 0.4), tall: 1 + 0.04 * swell(t, 0.4), armLeft: -14 * swell(t), shut: +(t > 0.15 && t < 0.85), left: 8 * swell(t), right: -8 * swell(t) })],
  sleep: [5.5, (t) => ({ head: 15 * swell(t, 0.25) + beat(t, 2) * 2, lean: 5 * swell(t, 0.25), tall: 1 - 0.05 * swell(t, 0.25) + beat(t, 2) * 0.015, armLeft: -14 * swell(t), armRight: 16 * swell(t), shut: +(t > 0.1 && t < 0.92) })],
  shy: [2.8, (t) => ({ armLeft: -34 * swell(t), armRight: 40 * swell(t), head: -11 * swell(t), left: -14 * swell(t), right: 14 * swell(t), shut: +(t > 0.25 && t < 0.6) })],
  kick: [1.8, (t) => ({ legLeft: beat(t, 3) * 26, lean: 6 * swell(t), armRight: -20 * swell(t) })],
  kickOther: [1.8, (t) => ({ legRight: -abs(beat(t, 3)) * 28, lean: -7 * swell(t), armLeft: 22 * swell(t) })],
  shrug: [1.7, (t) => ({ armLeft: 18 * swell(t), armRight: -26 * swell(t), y: -3 * swell(t), head: 9 * swell(t), tall: 1 + 0.03 * swell(t) })],
  sneeze: [2, (t) => (t < 0.62 ? { head: 14 * (t / 0.62), tall: 1 + 0.06 * (t / 0.62), trunk: -14 * (t / 0.62), tip: -20 * (t / 0.62), shut: +(t > 0.3) } : { head: -16 * (1 - t) / 0.38, trunk: 30 * (1 - t) / 0.38, tip: 40 * beat(t, 5), y: 4, tall: 0.92, wide: 1.07, left: 24 * beat(t, 6), right: -24 * beat(t, 6), shut: 1 })],
  lookAbout: [3.2, (t) => ({ head: beat(t, 1) * 13, lean: beat(t, 1) * 3, left: beat(t, 1) * 6, right: beat(t, 1) * 6 })],
  fly: [2.6, (t) => ({ left: 22 * beat(t, 11), right: -22 * beat(t, 11), y: -15 * swell(t, 0.35) + beat(t, 3) * 2, legLeft: 12 * beat(t, 3), legRight: 12 * beat(t, 3), armLeft: 14, armRight: -20 })],
  bow: [2.2, (t) => ({ lean: 15 * swell(t, 0.35), head: 10 * swell(t, 0.35), armLeft: -26 * swell(t, 0.35), shut: +(t > 0.3 && t < 0.7) })],
  drum: [2.4, (t) => ({ armLeft: -18 + beat(t, 6) * 16, armRight: 18 + beat(t, 6) * 16, head: abs(beat(t, 6)) * 5, tail: beat(t, 6) * 18 })],
  wobble: [2, (t, e) => ({ lean: beat(t, 3) * 13 * (1 - t) * e, armLeft: 24 * (1 - t), armRight: -34 * (1 - t), legLeft: beat(t, 3) * 12 * (1 - t) })],
  peep: [2.2, (t) => ({ armLeft: 30 * swell(t), shut: +(t > 0.15 && t < 0.55), head: 4 * swell(t), left: 12 * +(t > 0.55), right: -12 * +(t > 0.55) })],
  trumpet: [2.2, (t) => ({ trunk: -16 * swell(t), tip: (-14 + beat(t, 7) * 9) * swell(t), head: -8 * swell(t), left: 14 * swell(t), right: -14 * swell(t), shut: +(t > 0.25 && t < 0.75) })],
  sway: [2.8, (t, e) => ({ trunk: beat(t, 2) * 24 * e * swell(t), tip: beat(t - 0.05, 2) * 26 * swell(t), head: beat(t, 2) * -4 })],
  curl: [2.4, (t) => ({ trunk: 20 * swell(t, 0.35), tip: 46 * swell(t, 0.35), head: 6 * swell(t, 0.35) })],
  sniff: [2.1, (t) => ({ trunk: -12 * swell(t) + beat(t, 8) * 3, tip: beat(t, 8) * 13, lean: -3 * swell(t) })],
  snuffle: [2.6, (t) => ({ trunk: beat(t, 1) * 26, tip: beat(t, 1) * 18 + beat(t, 6) * 8, head: beat(t, 1) * 7 })],
  hello: [2.4, (t) => ({ trunk: (14 + beat(t, 5) * 16) * swell(t), tip: beat(t, 5) * 24 * swell(t), armLeft: (22 + beat(t, 5) * 14) * swell(t) })],
  giggle: [1.8, (t) => ({ y: -abs(beat(t, 6)) * 3, tall: 1 - 0.03 * abs(beat(t, 6)), head: beat(t, 3) * 5, shut: 1, armLeft: -24 * swell(t), armRight: 26 * swell(t) })],
};
type Name = keyof typeof MOVES;
const NAMES = Object.keys(MOVES);

/** What it feels, in moves. */
export const FEELINGS: Record<string, Name[]> = {
  greet: ['hello', 'trumpet', 'wave', 'waveOther', 'bow', 'cheer'],
  proud: ['trumpet', 'cheer', 'clap', 'dance', 'hop', 'fly'],
  yes: ['nod', 'clap', 'wag', 'drum'],
  funny: ['giggle', 'twist', 'wobble', 'spin'],
  puzzled: ['sniff', 'curl', 'shrug', 'tilt', 'lookAbout', 'shy'],
  sad: ['shy', 'shake', 'yawn'],
};

const smooth: (keyof Pose)[] = ['head', 'left', 'right', 'armLeft', 'armRight', 'legLeft', 'legRight', 'tail', 'trunk', 'tip', 'y', 'lean', 'wide', 'tall'];
const PARTS: [selector: string, part: keyof Pose][] = [
  ['.e-head', 'head'], ['.e-ear-left', 'left'], ['.e-ear-right', 'right'], ['.e-arm-left', 'armLeft'], ['.e-arm-right', 'armRight'], ['.e-leg-left', 'legLeft'], ['.e-leg-right', 'legRight'], ['.e-tail', 'tail'], ['.e-trunk', 'trunk'], ['.e-tip', 'tip'],
];

/**
 * Keeps one elephant alive. It is always breathing, blinking and wagging, each at its own changing speed, and every
 * few seconds it does something out of nearly forty moves: at another size and pace each time, some of them two at once.
 */
export function bringToLife(element: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return { feel: () => undefined, stop: () => undefined };
  const parts = PARTS.map(([selector, part]) => [element.querySelector<HTMLElement>(selector)!, part] as const);
  const now: Pose = { ...REST };
  let doing: { move: Move; from: number; ms: number; e: number }[] = [];
  let next = performance.now() + 900;
  let blinkAt = next;
  let cycle = Math.random() * 9;
  let before = performance.now();

  const begin = (name: Name, time: number) => {
    const [seconds, move] = MOVES[name];
    doing.push({ move, from: time, ms: seconds * 1000 * (0.8 + Math.random() * 0.5), e: 0.7 + Math.random() * 0.6 });
  };
  let frame = requestAnimationFrame(function step(time) {
    frame = requestAnimationFrame(step);
    const dt = Math.min(50, time - before) / 1000;
    before = time;
    if (document.hidden || !element.offsetParent) return;
    const kind = element.closest<HTMLElement>('.buddy')?.dataset.kind;
    const onFoot = kind === 'walk' || kind === 'chase';
    cycle += dt * (onFoot ? 9 : 1.5 + sin(time / 7000) * 0.5);
    const slow = time / 1000;
    const to: Pose = {
      ...REST,
      head: sin(cycle * 0.9) * 4 + sin(slow * 0.37) * 3,
      left: sin(slow * 1.3) * 4,
      right: sin(slow * 1.1 + 1) * -4,
      armLeft: sin(cycle * 1.1) * 7,
      armRight: sin(cycle * 0.8 + 2) * 7,
      legLeft: sin(cycle) * 6,
      legRight: sin(cycle + PI) * 5,
      tail: sin(slow * 5 + sin(slow * 0.4) * 4) * (10 + sin(slow * 0.6) * 8),
      // It is never quite still: a slow swing, with the tip following a little behind.
      trunk: sin(slow * 1.7 + sin(slow * 0.3) * 2) * 11,
      tip: sin(slow * 1.7 + sin(slow * 0.3) * 2 - 0.7) * 13,
      tall: 1 + sin(slow * 2.4) * 0.014,
      wide: 1 - sin(slow * 2.4) * 0.012,
      lean: sin(slow * 0.8) * 1.6,
    };
    if (onFoot) Object.assign(to, { legLeft: sin(cycle) * 26, legRight: -sin(cycle) * 24, armLeft: -sin(cycle) * 22, armRight: -sin(cycle) * 22, y: -abs(cos(cycle)) * 5, lean: sin(cycle) * 6, head: -sin(cycle) * 5 });
    if (kind === 'held') Object.assign(to, { legLeft: sin(slow * 13) * 24, legRight: sin(slow * 13 + 2) * 22, armLeft: 34 + sin(slow * 11) * 10, armRight: -46 + sin(slow * 11) * 10, lean: sin(slow * 6) * 8 });

    if (time > next && !onFoot && kind !== 'held') {
      const name = fresh('elephant', NAMES);
      begin(name, time);
      if (Math.random() < 0.3) begin(fresh('elephant-extra', ['wag', 'oneEar', 'otherEar', 'nod', 'flap']), time);
      next = time + MOVES[name][0] * 1000 + 700 + Math.random() * 3200;
    }
    if (time > blinkAt) blinkAt = time + (Math.random() < 0.2 ? 260 : 1800 + Math.random() * 3600);
    to.shut = blinkAt - time > 0 && time - (blinkStart(time)) < 130 ? 1 : 0;

    doing = doing.filter(({ from, ms }) => time < from + ms);
    for (const { move, from, ms, e } of doing) {
      const pose = move((time - from) / ms, e);
      for (const [part, value] of Object.entries(pose) as [keyof Pose, number][]) {
        if (part === 'wide' || part === 'tall' || part === 'spin') to[part] *= value;
        else if (part === 'shut') to.shut = Math.max(to.shut, value);
        else to[part] += value;
      }
    }
    const ease = 1 - Math.exp(-dt * 18);
    for (const part of smooth) now[part] += (to[part] - now[part]) * ease;
    for (const [node, part] of parts) node.style.transform = `rotate(${now[part].toFixed(2)}deg)`;
    element.dataset.shut = String(to.shut);
    element.style.transform = `translateY(${now.y.toFixed(2)}%) rotate(${now.lean.toFixed(2)}deg) scale(${(now.wide * to.spin).toFixed(3)},${now.tall.toFixed(3)})`;
  });

  let shutAt = 0;
  let last = blinkAt;
  /** When the blink that is going on began. */
  function blinkStart(time: number) {
    if (blinkAt !== last) [last, shutAt] = [blinkAt, time];
    return shutAt;
  }
  return {
    feel(feeling: string) {
      const moves = FEELINGS[feeling];
      if (!moves) return;
      doing = [];
      begin(fresh(`elephant-${feeling}`, moves), performance.now());
      next = performance.now() + 4000;
    },
    stop: () => cancelAnimationFrame(frame),
  };
}
