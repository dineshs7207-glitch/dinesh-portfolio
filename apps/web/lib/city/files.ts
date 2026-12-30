import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';

/** Where a shape lies in its file. `k` and `mid` bring its corners back to their real size. */
export interface Entry { at: number; n: number; ix: number; m: number; wide: boolean; mid: [number, number, number]; k: number }
export interface Shape { geometry: BufferGeometry; mid: [number, number, number]; k: number; colour: [number, number, number] }
/** Shape, x, y, height, turn, size, tallness. */
export type Put = [string, number, number, number, number, number, number];
export interface Quarter { full: Record<string, Entry>; lite: Record<string, Entry>; spots: number[][]; lawn: [number, number, number][]; top: number }
export interface Plan {
  city: { shapes: Record<string, Entry>; puts: Put[]; places: Record<string, [number, number, number]>; box: [number, number, number, number] };
  cast: Record<string, Entry>; near: Record<string, Entry>; recipes: Put[][]; quarters: Record<string, Quarter>;
}
export interface RoomPlan { shapes: Record<string, Entry>; pins: Record<string, [number, number, number, string]>; spots: [number, number, number, number, number, string, string | null, number][]; box: [number, number, number, number]; size: [number, number, number]; up: number | null; theme: Record<string, string>; aisle: [number, number] }

async function unzip(name: string, signal?: AbortSignal) {
  const response = await fetch(`/city/${name}.gz`, { signal });
  if (!response.ok || !response.body) throw new Error(`${name}: ${response.status}`);
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
}
export const readJson = async <T>(name: string, signal?: AbortSignal) => (await unzip(`${name}.json`, signal)).json() as Promise<T>;
export const unzipped = async (name: string, signal?: AbortSignal) => (await unzip(name, signal)).arrayBuffer();
export const readBin = async (name: string, signal?: AbortSignal) => (await unzip(`${name}.bin`, signal)).arrayBuffer();

/** Eight bytes of place, four of direction, four of colour: taken apart, so that the graphics card can read them. */
export function shapesOf(bin: ArrayBuffer, index: Record<string, Entry>, real = false) {
  const shapes: Record<string, Shape> = {};
  for (const [name, { at, n, ix, m, wide, mid, k }] of Object.entries(index)) {
    const short = new Int16Array(bin, at, n * 8);
    const byte = new Int8Array(bin, at, n * 16);
    const colour = new Uint8Array(bin, at, n * 16);
    const place = real ? new Float32Array(n * 4) : new Int16Array(n * 4);
    const facing = new Int8Array(n * 4);
    const paint = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let a = 0; a < 4; a++) {
      const value = short[i * 8 + a];
      place[i * 4 + a] = real ? (a < 3 ? (value / 32767) * k + mid[a] : value / 32767) : value;
      facing[i * 4 + a] = byte[i * 16 + 8 + a];
      paint[i * 4 + a] = colour[i * 16 + 12 + a];
    }
    const geometry = new BufferGeometry();
    const position = new BufferAttribute(place, 4, !real);
    const normal = new BufferAttribute(facing, 4, true);
    geometry.setAttribute('position', position).setAttribute('place4', position).setAttribute('normal', normal).setAttribute('facing4', normal).setAttribute('color', new BufferAttribute(paint, 4, true));
    geometry.setIndex(new BufferAttribute(wide ? new Uint32Array(bin.slice(ix, ix + m * 4)) : new Uint16Array(bin.slice(ix, ix + m * 2)), 1));
    geometry.boundingSphere = new Sphere(new Vector3(...(real ? mid : [0, 0, 0] as const)), 1.75 * (real ? k : 1));
    shapes[name] = { geometry, mid: real ? [0, 0, 0] : mid, k: real ? 1 : k, colour: [paint[0] / 255, paint[1] / 255, paint[2] / 255] };
  }
  return shapes;
}

/** The picture of a place from above: true wherever nobody can walk. */
export async function wallsOf(name: string, box: readonly [number, number, number, number], signal?: AbortSignal) {
  const response = await fetch(`/city/${name}.png`, { signal });
  if (!response.ok) throw new Error(`${name}.png: ${response.status}`);
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  if (!pen) return () => false;
  pen.drawImage(image, 0, 0);
  const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
  const { width, height } = canvas;
  return (x: number, y: number) => {
    const column = Math.floor(((x - box[0]) / (box[2] - box[0])) * width);
    const row = height - 1 - Math.floor(((y - box[1]) / (box[3] - box[1])) * height);
    return column < 0 || row < 0 || column >= width || row >= height || data[(row * width + column) * 4 + 1] > 127;
  };
}
