import { calm } from './calm';
import { softly } from './softly';

const COVER_MS = 130;
const COUNT_MS = 720;
const FLY_MS = 330;
const FONT = '"Hanken Grotesk Variable", sans-serif';
const TAU = Math.PI * 2;
const PARTS = 9;
const NAVY = '23,33,63';
const BLUE = '91,125,240';
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);

/** One moment of the dial: how far it has opened and counted, and how far the visitor has flown through it, from 0 to 1. */
function dial(pen: CanvasRenderingContext2D, wide: number, high: number, at: number, out: number, label: string) {
  const R = Math.min(wide * 0.36, high * 0.3, 270);
  const [cx, cy] = [wide / 2, high * 0.46];
  const grow = ease(at / 0.16) * (1 + out * out * 7);
  const flat = ease((at - 0.1) / 0.5);
  const open = ease((at - 0.4) / 0.4);
  const roll = (1 - ease(at / 0.75)) * -2.6;
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const spot = (x: number, y: number, z: number, lean = 0) => {
    const [a, b] = [x * cr - y * sr, x * sr + y * cr];
    const tilt = 0.35 + flat * 0.92 + lean;
    const near = grow / (1 - (b * Math.sin(tilt) + z * Math.cos(tilt)) / (R * 6));
    return [cx + a * near, cy + (b * Math.cos(tilt) - z * Math.sin(tilt)) * near] as const;
  };
  const arc = (inner: number, outer: number, from: number, to: number, z: number, colour: string, lean = 0) => {
    const steps = Math.max(3, Math.ceil((to - from) * 12));
    pen.beginPath();
    for (let i = 0; i <= steps; i++) pen.lineTo(...spot(Math.cos(from + ((to - from) * i) / steps) * outer * R, Math.sin(from + ((to - from) * i) / steps) * outer * R, z, lean));
    for (let i = steps; i >= 0; i--) pen.lineTo(...spot(Math.cos(from + ((to - from) * i) / steps) * inner * R, Math.sin(from + ((to - from) * i) / steps) * inner * R, z, lean));
    pen.fillStyle = colour;
    pen.fill();
  };
  const floor = (n: number) => -n * R * 0.44 * open;
  const count = Math.round(100 * ease(at));
  pen.globalAlpha = 1 - out;
  for (let i = 0; i < 8; i++) arc(0.42, 0.66, (i / 8) * TAU + 0.02, ((i + 1) / 8) * TAU - 0.02, floor(3.1), `rgba(${NAVY},.13)`);
  arc(0.515, 0.53, 0, TAU, floor(2.6), `rgba(${NAVY},.5)`);
  for (let i = 0; i < 48; i++) arc(0.59, 0.62, (i / 48) * TAU, (i / 48) * TAU + 0.08, floor(1.9), `rgba(${BLUE},.75)`);
  for (let i = 0; i < 4; i++) arc(0.95, 0.98, (i / 4) * TAU + 0.05 + at * 3, ((i + 1) / 4) * TAU - 0.05 + at * 3, floor(1), `rgba(${NAVY},.5)`, (1 - open) * 0.95);
  arc(1.06, 1.09, 0, TAU, 0, `rgba(${NAVY},.14)`);
  for (let i = 0; i < PARTS; i++) {
    const [from, to] = [(i / PARTS) * TAU - TAU / 4 + 0.018, ((i + 1) / PARTS) * TAU - TAU / 4 - 0.018];
    arc(0.8, 1, from, to, 0, `rgba(${NAVY},.13)`);
    const full = Math.min(1, Math.max(0, (count / 100) * PARTS - i));
    if (full) arc(0.8, 1, from, from + (to - from) * full, 0, `rgb(${i % 3 === 2 ? BLUE : NAVY})`);
  }
  pen.save();
  pen.translate(cx, cy - flat * R * 0.36);
  pen.rotate(roll * 0.16);
  pen.scale(Math.min(1, grow), Math.min(1, grow));
  pen.textAlign = 'center';
  pen.lineJoin = 'round';
  pen.lineWidth = R * 0.06;
  pen.strokeStyle = 'rgba(248,243,234,.94)';
  pen.fillStyle = `rgb(${NAVY})`;
  for (const [text, size, y] of [[String(count), 0.62, 0.16], [label, 0.14, 0.37]] as const) {
    pen.font = `700 ${R * size}px ${FONT}`;
    pen.strokeText(text, 0, R * y);
    pen.fillText(text, 0, R * y);
  }
  pen.restore();
  pen.globalAlpha = 1;
}

let latest = 0;

/** From page to page: a dial tumbles in, counts, opens, and the visitor flies through it into the next page. It waits at 90 for a slow one. */
export async function travel(label: string, change: () => Promise<unknown>): Promise<void> {
  if (calm() || document.hidden) return softly(change);
  const run = ++latest;
  document.querySelector('.travel')?.remove();
  const canvas = document.createElement('canvas');
  canvas.className = 'travel';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const [wide, high] = [innerWidth, innerHeight];
  const sharp = Math.min(devicePixelRatio, 2);
  canvas.width = wide * sharp;
  canvas.height = high * sharp;
  const pen = canvas.getContext('2d')!;
  pen.scale(sharp, sharp);
  const paper = pen.createRadialGradient(wide / 2, high * 0.46, 0, wide / 2, high * 0.46, Math.hypot(wide, high) * 0.6);
  paper.addColorStop(0, '#fffdf8');
  paper.addColorStop(1, '#eee5d6');

  let there = false;
  const began = performance.now();
  let before = began;
  let at = 0;
  let out = 0;
  const draw = (now: number) => {
    if (run !== latest || !canvas.isConnected) return canvas.remove();
    const step = Math.min(60, Math.max(0, now - before));
    before = now;
    at = Math.min(there ? 1 : 0.55, at + step / COUNT_MS);
    if (at === 1) out = Math.min(1, out + step / FLY_MS);
    pen.clearRect(0, 0, wide, high);
    pen.globalAlpha = Math.min(1, (now - began) / COVER_MS) * (1 - ease(out));
    pen.fillStyle = paper;
    pen.fillRect(0, 0, wide, high);
    dial(pen, wide, high, at, out, label);
    if (out < 1) requestAnimationFrame(draw);
    else canvas.remove();
  };
  requestAnimationFrame(draw);
  await new Promise((resolve) => setTimeout(resolve, COVER_MS)); // the old page is out of sight before the new one comes
  try {
    await change();
  } finally {
    there = true;
    setTimeout(() => canvas.remove(), 4000); // whatever happens, it does not stay
  }
}
