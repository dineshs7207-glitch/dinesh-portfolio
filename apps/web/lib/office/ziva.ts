/** Ziva among the bots: the same being of light as everywhere else, only small. */
type Point = [number, number, number];
export type Form = 'ball' | 'heart' | '✓' | '✕' | '?' | '!' | ':laugh';

export const COUNT = 620;
const TAU = Math.PI * 2;
const any = (i: number) => {
  const v = Math.sin(i * 91.7) * 4375.5;
  return v - Math.floor(v);
};

/** Lines around a ball and a bright heart in its middle. */
const ball = (i: number): Point => {
  const small = i % 7 === 0;
  const row = i % 13;
  const down = ((row + 1) / 14) * Math.PI;
  const t = any(i) * TAU;
  const r = small ? 0.24 : 1;
  return [Math.cos(t) * Math.sin(down) * r, -Math.cos(down) * r, Math.sin(t) * Math.sin(down) * r];
};
const heart = (i: number): Point => {
  const t = any(i) * TAU;
  const k = i % 4 ? 1 : Math.sqrt(any(i + 9));
  return [0.058 * 16 * Math.sin(t) ** 3 * k, -0.058 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k, (any(i + 5) - 0.5) * 0.2];
};
const laugh = (i: number): Point => {
  const u = any(i + 3);
  if (i % 3 === 0) return [Math.cos(u * TAU), Math.sin(u * TAU), 0];
  if (i % 3 === 1) {
    const side = i % 2 ? -1 : 1;
    return [side * 0.36 + Math.cos(Math.PI * (1 + u)) * 0.17, -0.16 + Math.sin(Math.PI * (1 + u)) * 0.17 + any(i) * 0.05, 0.1];
  }
  const t = Math.PI * u;
  const k = Math.sqrt(any(i));
  return [Math.cos(t) * 0.42 * k, 0.12 + Math.sin(t) * 0.42 * k, 0.1];
};

const written = new Map<string, Point[]>();
function sign(text: string) {
  let points = written.get(text);
  if (points) return points;
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.font = "700 140px 'Chakra Petch', system-ui, sans-serif";
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(text, size / 2, size / 2 + 6);
  const { data } = pen.getImageData(0, 0, size, size);
  const inked: number[] = [];
  for (let n = 0; n < size * size; n++) if (data[n * 4 + 3]! > 120) inked.push(n);
  points = Array.from({ length: COUNT }, (_, i) => {
    const n = inked[Math.floor(any(i * 3 + 1) * inked.length)] ?? 0;
    return [((n % size) / size - 0.5) * 2, (Math.floor(n / size) / size - 0.5) * 2, (any(i + 5) - 0.5) * 0.2];
  });
  written.set(text, points);
  return points;
}

export const pointOf = (form: Form, i: number): Point => (form === 'ball' ? ball(i) : form === 'heart' ? heart(i) : form === ':laugh' ? laugh(i) : sign(form)[i]!);

/** Draws her with her middle at x, y. `foot` is where her beam stands, `woken` runs from 0 to 1 while she comes alive. */
export function paintZiva(pen: CanvasRenderingContext2D, points: Point[], form: Form, { x, y, size, foot, time, woken, loud }: { x: number; y: number; size: number; foot: number; time: number; woken: number; loud: number }) {
  const beam = pen.createLinearGradient(0, foot, 0, y - size);
  beam.addColorStop(0, `rgba(143,230,250,${0.36 * woken})`);
  beam.addColorStop(1, 'rgba(143,220,245,0)');
  pen.fillStyle = beam;
  pen.beginPath();
  pen.moveTo(x - size * 0.35, foot);
  pen.lineTo(x + size * 0.35, foot);
  pen.lineTo(x + size, y - size * 0.4);
  pen.lineTo(x - size, y - size * 0.4);
  pen.fill();
  const glow = pen.createRadialGradient(x, y, 2, x, y, size * 1.7);
  glow.addColorStop(0, `rgba(110,220,255,${(0.4 + loud * 0.3) * woken})`);
  glow.addColorStop(1, 'rgba(110,220,255,0)');
  pen.fillStyle = glow;
  pen.fillRect(x - size * 2, y - size * 2, size * 4, size * 4);
  // Without a dark ground the light would get lost in front of a bright wall.
  pen.fillStyle = `rgba(4,24,34,${0.62 * woken})`;
  pen.beginPath();
  pen.arc(x, y, size * 1.08, 0, TAU);
  pen.fill();
  const turn = form === 'ball' ? time * 0.55 : Math.sin(time * 1.3) * 0.4;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  for (let i = 0; i < COUNT; i++) {
    const goal = pointOf(form, i);
    const p = (points[i] ??= [...goal]);
    for (let k = 0; k < 3; k++) p[k]! += (goal[k]! - p[k]!) * 0.11;
    const wave = form === 'ball' ? 1 + Math.sin(p[1] * 6 + time * 5) * loud * 0.12 : 1;
    const depth = p[2] * cos - p[0] * sin;
    const scatter = (1 - woken) * (30 + any(i) * 60);
    pen.fillStyle = i % 9 === 0 ? `rgba(255,196,107,${(0.6 + depth * 0.3) * woken})` : `rgba(180,240,255,${(0.62 + depth * 0.34) * woken})`;
    pen.fillRect(x + (p[0] * cos + p[2] * sin) * size * wave + Math.cos(i) * scatter, y + p[1] * size + Math.sin(i) * scatter, 1.9, 1.9);
  }
  pen.lineWidth = 2;
  pen.strokeStyle = `rgba(143,230,250,${0.75 * woken})`;
  pen.beginPath();
  pen.arc(x, y, size * 1.24, time, time + 1.9);
  pen.stroke();
  pen.strokeStyle = `rgba(255,196,107,${woken})`;
  pen.beginPath();
  pen.arc(x, y, size * 1.24, -time * 0.7, -time * 0.7 + 1.1);
  pen.stroke();
}
