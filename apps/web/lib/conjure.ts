import { calm } from './calm';
import { softly } from './softly';

const GROW_MS = 1050;
const LAST_MS = 1700;
const COLOURS = ['255,236,190', '255,205,120', '196,214,255', '255,255,255'];
let tapped = { x: 0, y: 0, when: -Infinity };
if (typeof window !== 'undefined') window.addEventListener('pointerdown', ({ clientX: x, clientY: y }) => (tapped = { x, y, when: performance.now() }), { capture: true, passive: true });

/** On a call it comes out of his picture, otherwise from where the visitor tapped. */
function origin() {
  const call = document.getElementById('call')?.getBoundingClientRect();
  if (call && call.width < innerWidth * 0.9) return { x: call.x + call.width / 2, y: call.y + call.height / 2 };
  return performance.now() - tapped.when < 1500 ? tapped : { x: innerWidth / 2, y: innerHeight * 0.55 };
}

let latest = 0;

/** A project opens like magic: a ring of light grows out of one point, with the new picture inside it and sparks along its edge. */
export async function conjure(change: () => void | Promise<unknown>): Promise<void> {
  if (!document.startViewTransition || calm() || document.hidden) return softly(change);
  const run = ++latest;
  const root = document.documentElement;
  const { x, y } = origin();
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 160;
  // Project panels leave a little of the page above them.
  root.style.setProperty('--magic-at-x', `${x}px`);
  root.style.setProperty('--magic-reach', `${reach}px`);
  root.dataset.magic = 'now';
  document.querySelector('.sparks')?.remove();
  const canvas = document.createElement('canvas');
  canvas.className = 'sparks';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const show = document.startViewTransition(async () => {
    await change();
    await new Promise((resolve) => setTimeout(resolve, 40)); // until the page has drawn it
    root.style.setProperty('--magic-at-y', `${y - (document.querySelector(':is(.project,.watch)[data-open=true] .panel')?.getBoundingClientRect().top ?? 0)}px`);
  });
  show.ready.then(() => run === latest && light(canvas, x, y, reach)).catch(() => undefined);
  // Somebody in a hurry taps, and it is all there.
  const hurry = () => show.skipTransition();
  window.addEventListener('pointerdown', hurry, { once: true });
  show.finished.catch(() => undefined).finally(() => {
    window.removeEventListener('pointerdown', hurry);
    canvas.remove();
    if (run === latest) root.dataset.magic = 'done';
  });
  await show.updateCallbackDone;
}

/** The same curve as cubic-bezier(.65,0,.35,1) in the stylesheet, so that the ring sits on the edge of the picture. */
const curve = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

function light(canvas: HTMLCanvasElement, x: number, y: number, reach: number) {
  const sharp = Math.min(devicePixelRatio, 1.5);
  canvas.width = innerWidth * sharp;
  canvas.height = innerHeight * sharp;
  const c = canvas.getContext('2d')!;
  c.scale(sharp, sharp);
  c.globalCompositeOperation = 'lighter';
  const sparks: { x: number; y: number; vx: number; vy: number; size: number; born: number; life: number; colour: string }[] = [];
  const began = performance.now();
  let before = began;
  // The picture may start a little later than we do on a slow device: the light keeps to the picture.
  const grow = document.getAnimations().find((animation) => (animation as CSSAnimation).animationName === 'magic-grow');
  const draw = (now: number) => {
    const age = now - began;
    if (!canvas.isConnected || age > LAST_MS) return;
    const step = Math.min(50, now - before) / 1000;
    before = now;
    c.clearRect(0, 0, innerWidth, innerHeight);
    const t = grow ? (grow.effect?.getComputedTiming().progress ?? 1) : Math.min(1, age / GROW_MS);
    const radius = Math.max(0, reach * curve(t) - 60);
    const glow = Math.sin(Math.PI * t) ** 0.6;
    if (t < 1) {
      for (const [width, alpha] of [[46, 0.09], [18, 0.2], [3, 0.8]]) {
        c.beginPath();
        c.arc(x, y, radius, 0, 7);
        c.lineWidth = width;
        c.strokeStyle = `rgba(255,222,160,${alpha * glow})`;
        c.stroke();
      }
      const heart = c.createRadialGradient(x, y, 0, x, y, 150);
      heart.addColorStop(0, `rgba(255,240,205,${0.85 * (1 - t) ** 2})`);
      heart.addColorStop(1, 'rgba(255,220,150,0)');
      c.fillStyle = heart;
      c.fillRect(x - 150, y - 150, 300, 300);
      for (let i = Math.min(48, step * 620); i > 0; i--) {
        const angle = Math.random() * 7;
        const speed = 60 + Math.random() * 190;
        const from = { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
        if (from.x < -20 || from.y < -20 || from.x > innerWidth + 20 || from.y > innerHeight + 20) continue;
        const aside = (Math.random() - 0.5) * 1.6;
        sparks.push({ ...from, vx: Math.cos(angle + aside) * speed, vy: Math.sin(angle + aside) * speed, size: 1.2 + Math.random() * 3, born: now, life: 350 + Math.random() * 550, colour: COLOURS[sparks.length % COLOURS.length] });
      }
    }
    for (const spark of sparks) {
      const left = 1 - (now - spark.born) / spark.life;
      if (left <= 0) continue;
      spark.x += spark.vx * step;
      spark.y += spark.vy * step + 14 * step;
      const twinkle = left * (0.65 + 0.35 * Math.sin(now / 38 + spark.size * 9));
      const size = spark.size * (0.5 + left);
      c.fillStyle = `rgba(${spark.colour},${twinkle * 0.22})`;
      c.beginPath();
      c.arc(spark.x, spark.y, size * 3, 0, 7);
      c.fill();
      // A star with four points
      c.fillStyle = `rgba(${spark.colour},${twinkle})`;
      c.beginPath();
      for (let p = 0; p < 8; p++) c.lineTo(spark.x + Math.cos((p * Math.PI) / 4) * (p % 2 ? size * 0.4 : size * 1.9), spark.y + Math.sin((p * Math.PI) / 4) * (p % 2 ? size * 0.4 : size * 1.9));
      c.fill();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
