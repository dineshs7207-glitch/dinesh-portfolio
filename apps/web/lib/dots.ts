const STEP = 6;
/** Always the same "random" number for the same n. */
export const dice = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5;
  return s - Math.floor(s);
};

/** A point of light: where it is from -0.5 to 0.5, how near, how strong, and whether it is on his outline. */
export interface Dot { x: number; y: number; z: number; ink: number; rim: boolean; seed: number }
/** His photo as points: the darker the photo, the larger the point. */
export function dotsOf(photo: HTMLImageElement): Dot[] {
  const canvas = document.createElement('canvas');
  const [w, h] = [(canvas.width = photo.width), (canvas.height = photo.height)];
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(photo, 0, 0);
  const { data } = pen.getImageData(0, 0, w, h);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[((y | 0) * w + (x | 0)) * 4 + 3] > 130;
  const dots: Dot[] = [];
  for (let y = 2, row = 0; y < h; y += STEP * 0.87, row++) {
    for (let x = ((row % 2) * STEP) / 2; x < w; x += STEP) {
      if (!solid(x, y)) continue;
      const i = ((y | 0) * w + (x | 0)) * 4;
      const light = (data[i] * 0.35 + data[i + 1] * 0.5 + data[i + 2] * 0.15) / 255;
      const rim = !solid(x - STEP, y) || !solid(x + STEP, y) || !solid(x, y - STEP);
      const [a, b] = [(x / w - 0.5) / 0.33, (y / h - 0.38) / 0.45];
      dots.push({ x: x / w - 0.5, y: y / h - 0.5, z: Math.sqrt(Math.max(0, 1 - a * a * 0.8 - b * b * 0.6)) - 0.5, ink: (1 - light) ** 1.2 * 0.62 + 0.1 + (rim ? 0.3 : 0), rim, seed: dice(x * 3.7 + y) });
    }
  }
  return dots;
}
