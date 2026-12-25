import table from './lips.json';

/**
 * How his mouth moves with a voice nobody filmed. Nothing is drawn: from a film in which he talks calmly, the pieces
 * are found where his mouth opens and closes the way it would for these sounds. The table was learnt from his films.
 */
export const talkingFilm = `/films/${table.film}`;
export const FPS = 24;
/** Play the film from `at` when the voice reaches `start`. Both in seconds. */
export interface Piece { start: number; at: number }

const RATE = 12_000;
const HOP = RATE / FPS;
const WINDOW = 512;
const BANDS = 20;
const AROUND = 5;
/** Pieces are as long as this, in frames, and change where the voice is quietest. */
const SHORTEST = 30;
const LONGEST = 54;

const film = Float32Array.from(table.mouth, (digit) => parseInt(digit, 36) / 200);
/** Where one of the films in it ends and the next begins. */
const seams = table.lengths.reduce<number[]>((all, length) => [...all, (all.at(-1) ?? 0) + length], []);

let tables: { cos: Float32Array; sin: Float32Array; hann: Float32Array; bands: { from: number; weights: number[] }[]; bins: number } | undefined;
function prepare() {
  if (tables) return tables;
  const mel = (hertz: number) => 2595 * Math.log10(1 + hertz / 700);
  const points = Array.from({ length: BANDS + 2 }, (_, i) => mel(80) + ((mel(5500) - mel(80)) * i) / (BANDS + 1));
  const bins = WINDOW / 2 + 1;
  const bands = Array.from({ length: BANDS }, (_, band) => {
    const weights = Array.from({ length: bins }, (_, bin) => {
      const m = mel((bin * RATE) / WINDOW);
      return Math.max(0, Math.min((m - points[band]) / (points[band + 1] - points[band]), (points[band + 2] - m) / (points[band + 2] - points[band + 1])));
    });
    const from = weights.findIndex((w) => w > 0);
    return { from, weights: weights.slice(from, weights.findLastIndex((w) => w > 0) + 1) };
  });
  const turn = (f: (x: number) => number) => Float32Array.from({ length: WINDOW }, (_, i) => f((2 * Math.PI * i) / WINDOW));
  tables = { cos: turn(Math.cos), sin: turn(Math.sin), hann: Float32Array.from({ length: WINDOW }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WINDOW - 1))), bands, bins };
  return tables;
}

/** The strength of each band of the voice, for every frame of film. */
function soundOf(samples: Float32Array) {
  const { cos, sin, hann, bands, bins } = prepare();
  const power = new Float32Array(bins);
  return Array.from({ length: Math.ceil(samples.length / HOP) }, (_, frame) => {
    const from = frame * HOP + HOP / 2 - WINDOW / 2;
    const cut = hann.map((h, i) => h * (samples[from + i] ?? 0));
    for (let bin = 0; bin < bins; bin++) {
      let [re, im] = [0, 0];
      for (let i = 0; i < WINDOW; i++) {
        const angle = (bin * i) % WINDOW;
        re += cut[i] * cos[angle];
        im += cut[i] * sin[angle];
      }
      power[bin] = re * re + im * im;
    }
    return bands.map(({ from, weights }) => Math.log(weights.reduce((sum, w, i) => sum + w * power[from + i], 0) + 1e-4));
  });
}

const spread = (values: ArrayLike<number>, more: number) => {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  const mean = sum / values.length;
  let square = 0;
  for (let i = 0; i < values.length; i++) square += (values[i] - mean) ** 2;
  return { mean, by: Math.sqrt(square / values.length) + more };
};

/** How far his mouth is open in every frame while he says this. */
export function mouthFor(samples: Float32Array): number[] {
  const sound = soundOf(samples);
  for (let band = 0; band < BANDS; band++) {
    const { mean, by } = spread(sound.map((frame) => frame[band]), 0.3);
    for (const frame of sound) frame[band] = (frame[band] - mean) / by;
  }
  return sound.map((_, t) => {
    let open = table.sound.at(-1)!;
    for (let k = -AROUND; k <= AROUND; k++) {
      const frame = sound[Math.max(0, Math.min(sound.length - 1, t + k))];
      for (let band = 0; band < BANDS; band++) open += frame[band] * table.sound[(k + AROUND) * BANDS + band];
    }
    return open / 1e5;
  });
}

/** The pieces of film that go with this voice, one after another. */
export function piecesFor(samples: Float32Array): Piece[] {
  const mouth = mouthFor(samples);
  const loud = mouth.map((_, t) => samples.subarray(t * HOP, (t + 1) * HOP).reduce((sum, s) => sum + s * s, 0));
  const pieces: Piece[] = [];
  const used: number[] = [];
  for (let start = 0; start < mouth.length;) {
    let end = mouth.length;
    if (end - start > LONGEST) {
      end = start + SHORTEST;
      const quiet = (t: number) => (loud[t - 1] ?? 0) + loud[t] + (loud[t + 1] ?? 0);
      for (let t = end; t <= Math.min(start + LONGEST, mouth.length - 12); t++) if (quiet(t) < quiet(end)) end = t;
    }
    const length = end - start;
    const wanted = mouth.slice(start, end);
    const { mean, by } = spread(wanted, 4e-3);
    let best = -Infinity;
    let at = 0;
    for (let from = 0; from + length + 6 < film.length; from++) {
      if (seams.some((seam) => seam > from && seam < from + length + 6)) continue;
      const here = spread(film.subarray(from, from + length), 4e-3);
      let fit = 0;
      for (let i = 0; i < length; i++) fit += (wanted[i] - mean) * (film[from + i] - here.mean);
      fit /= length * by * here.by;
      if (used.some((before) => Math.abs(before - from) < 24)) fit -= 0.15; // not the same gesture twice in a row
      if (fit > best) [best, at] = [fit, from];
    }
    used.push(at);
    pieces.push({ start: start / FPS, at: at / FPS });
    start = end;
  }
  return pieces;
}

/** The same for a sound as it comes from the server. Nothing when the browser cannot read it. */
export async function lipsFor(sound: Blob): Promise<Piece[] | undefined> {
  try {
    const heard = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await sound.arrayBuffer());
    return piecesFor(heard.getChannelData(0));
  } catch {
    return undefined;
  }
}
