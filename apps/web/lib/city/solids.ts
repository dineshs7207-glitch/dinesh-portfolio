import { BoxGeometry, BufferAttribute, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, RingGeometry, Shape as Outline, ShapeGeometry, Sphere, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Shape } from './files';
import { hillAt, RESERVOIR, soilAt } from './map';

const white = new Color('#ffffff');
/** Dresses a plain body like the shapes from the files. */
function dressed(geometry: BufferGeometry, paint: (x: number, y: number, z: number, n: number) => Color, kind = 0): Shape {
  const { position, normal } = geometry.attributes;
  const place = new Float32Array(position.count * 4);
  const facing = new Int8Array(position.count * 4);
  const colour = new Uint8Array(position.count * 4);
  for (let n = 0; n < position.count; n++) {
    const at = [position.getX(n), position.getY(n), position.getZ(n)] as const;
    place.set([...at, 1], n * 4);
    facing.set([normal.getX(n) * 127, normal.getY(n) * 127, normal.getZ(n) * 127, kind], n * 4);
    const { r, g, b } = paint(...at, n).clone().convertLinearToSRGB();
    colour.set([r * 255, g * 255, b * 255, 255], n * 4);
  }
  const spot = new BufferAttribute(place, 4);
  const way = new BufferAttribute(facing, 4, true);
  geometry.setAttribute('position', spot).setAttribute('place4', spot).setAttribute('normal', way).setAttribute('facing4', way).setAttribute('color', new BufferAttribute(colour, 4, true));
  geometry.deleteAttribute('uv');
  geometry.boundingSphere = new Sphere(new Vector3(), 500);
  return { geometry, mid: [0, 0, 0], k: 1, colour: [1, 1, 1] };
}
/** A box that stands on the ground. */
export const box = (w: number, h: number, d: number, kind = 0) => dressed(new BoxGeometry(w, h, d).translate(0, h / 2, 0), () => white, kind);

/** A round place. */
export const disc = () => dressed(new CylinderGeometry(5, 5, 0.16, 48).translate(0, 0.08, 0), () => white);

/** A screen that stands upright. */
export const panel = () => dressed(new PlaneGeometry(1, 1).translate(0, 0.5, 0), () => white);

/** The open land around the dam: meadows, rock and snow, and the colours of the deserts, the springs and the volcano. */
export function hills(fine: number) {
  const geometry = new PlaneGeometry(234, 156, Math.round(234 * fine), Math.round(156 * fine)).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  for (let n = 0; n < position.count; n++) position.setY(n, hillAt(6.5 + position.getX(n), 409.5 - position.getZ(n)) + 0.1);
  geometry.computeVertexNormals();
  const [grass, meadow, rock, snow, sand, ash, lava, pine] = ['#b4e2bb', '#8fd0a4', '#b3aad8', '#ffffff', '#f7dfae', '#8d7f9c', '#ff8a4c', '#7dbf9a'].map((name) => new Color(name));
  const layers = ['#e9a37e', '#f3bd93', '#dd8f72', '#f6cda6', '#e39a7c', '#f0b48c'].map((name) => new Color(name));
  const springs = ['#5fc6e8', '#7fe0cf', '#ffe08a', '#ffb069', '#f3e3cf'].map((name) => new Color(name));
  const mix = new Color();
  const own = new Color();
  const { normal } = geometry.attributes;
  return dressed(geometry, (x, y, z, n) => {
    const ragged = Math.sin(x * 1.3 + z * 0.7) * 0.9 + Math.sin(x * 0.37 - z * 0.53) * 1.2;
    const steep = 1 - normal.getY(n);
    if (y < -0.4) return mix.copy(sand);
    mix.copy(grass).lerp(meadow, Math.min(1, Math.max(0, y / 13 + Math.sin(n) * 0.06)));
    mix.lerp(pine, Math.max(0, Math.min(1, (y - 5) / 6)) * 0.7);
    mix.lerp(rock, Math.max(0, Math.min(1, (y - 13 - ragged) / 5, 1)));
    mix.lerp(rock, Math.max(0, Math.min(1, (steep - 0.38) * 3)));
    mix.lerp(snow, Math.max(0, Math.min(1, (y - 20 - ragged) / 4)) * (1 - Math.max(0, steep - 0.55)));
    const [soil, much, which] = soilAt(6.5 + x, 409.5 - z);
    if (!much) return mix;
    const level = y + Math.sin(x * 0.8) * 0.12 + Math.sin(z * 0.6) * 0.12;
    if (soil === 'red') { const at = Math.max(0, level * 1.1); own.copy(layers[Math.floor(at) % 6]).lerp(layers[(Math.floor(at) + 1) % 6], at % 1); if (which === 0 && y < 0.35) own.set('#7cc4e8'); }
    else if (soil === 'sand') own.copy(sand).lerp(layers[1], Math.max(0, Math.min(0.5, steep * 1.4)));
    else if (soil === 'lava') { const r = Math.hypot(x - 52, -z + 57.5); const run = Math.sin(Math.atan2(-z + 57.5, x - 52) * 5 + r * 0.25); own.copy(ash).lerp(rock, Math.min(0.5, y / 30)); if (r < 2.2) own.copy(lava); else if (run > 0.86 && r < 13) own.lerp(lava, Math.min(1, (run - 0.86) * 12)); if (y < 3) own.lerp(meadow, (3 - Math.max(0, y)) / 3.4); }
    else if (soil === 'spring') { const r = Math.hypot(x - 23, -z + 52.5) / 1.5; const at = Math.min(3.99, r); own.copy(springs[Math.floor(at)]).lerp(springs[Math.floor(at) + 1], at % 1); }
    else own.copy(y > 9 + ragged ? snow : rock).lerp(y > 9 + ragged ? rock : pine, y > 9 + ragged ? Math.max(0, Math.min(0.75, (steep - 0.36) * 2.6)) : Math.max(0, Math.min(1, (6.5 + ragged - y) / 4)));
    return mix.lerp(own, Math.min(1, much * (soil === 'peak' ? 1.3 : 2.2)));
  });
}
/** A round hill, one high and one wide. */
export const mound = () => { const geometry = new SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2); const { position } = geometry.attributes; for (let n = 0; n < position.count; n++) { const r = Math.min(1, Math.hypot(position.getX(n), position.getZ(n))); position.setY(n, (0.5 + 0.5 * Math.cos(Math.PI * r)) ** 0.8); } geometry.computeVertexNormals(); return dressed(geometry, () => white, 6); };
/** Sand that slopes into the water, with a line that is never quite straight. Every piece fits the next one. */
export function beach() {
  const geometry = new PlaneGeometry(13, 1, 26, 8).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  for (let n = 0; n < position.count; n++) { const x = position.getX(n); const out = 0.5 - position.getZ(n); const far = 6.4 + 0.7 * Math.cos((x / 13) * Math.PI * 4) - 0.45 * Math.cos((x / 13) * Math.PI * 2); position.setXYZ(n, x, 0.12 - 2.3 * out ** 1.8, -(1.4 + out * (far - 1.4))); }
  geometry.computeVertexNormals();
  return dressed(geometry, () => white, 6);
}
/** Where the coast goes around a corner. */
export function cape() {
  const geometry = new RingGeometry(1.4, 6.65, 20, 8, 0, Math.PI / 2).rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  for (let n = 0; n < position.count; n++) { const out = Math.max(0, (Math.hypot(position.getX(n), position.getZ(n)) - 1.4) / 5.25); position.setY(n, 0.12 - 2.3 * out ** 1.8); }
  geometry.computeVertexNormals();
  return dressed(geometry.rotateY(Math.PI / 2), () => white, 6);
}
/** Up to a bridge: from the street, over the edge of the water, to the height of the deck. */
export function ramp() {
  const geometry = new BoxGeometry(10.4, 1, 4.2, 20, 1, 1).toNonIndexed();
  const { position } = geometry.attributes;
  for (let n = 0; n < position.count; n++) { const t = 0.5 - position.getX(n) / 10.4; position.setXYZ(n, position.getX(n) + 15.6, position.getY(n) > 0 ? 0.2 + t * t * (3 - 2 * t) * 2 : -0.5, position.getZ(n)); }
  geometry.computeVertexNormals();
  return dressed(geometry, () => white);
}
/** Against the sun, in the colour of the instance and white. */
export function parasol() {
  const top = new ConeGeometry(0.85, 0.42, 12, 1, true).toNonIndexed().translate(0, 1.55, 0);
  const pole = new CylinderGeometry(0.03, 0.03, 1.5, 8).toNonIndexed().translate(0, 0.75, 0);
  const whole = mergeGeometries([top, pole])!;
  const many = top.attributes.position.count;
  const shape = dressed(whole, () => white);
  const facing = shape.geometry.attributes.facing4.array as Int8Array;
  for (let n = 0; n < many; n++) if (Math.floor(n / 3) % 2) facing[n * 4 + 3] = 6;
  return shape;
}
/** What an advertisement of light comes out of. */
export function emitter() {
  const whole = mergeGeometries([new CylinderGeometry(0.42, 0.5, 0.22, 20).translate(0, 0.11, 0).toNonIndexed(), new CylinderGeometry(0.3, 0.3, 0.05, 20).translate(0, 0.25, 0).toNonIndexed()])!;
  const [grey, glow] = [new Color('#8d84b8'), new Color('#8ef0ff')];
  const shape = dressed(whole, (_, y) => (y > 0.224 ? glow : grey));
  return shape;
}
/** A piece of a round wall of light; the picture on it goes once around. */
export const ring = () => { const geometry = new CylinderGeometry(0.5, 0.5, 1, 40, 1, true).translate(0, 0.5, 0); return { geometry, mid: [0, 0, 0] as [number, number, number], k: 1, colour: [1, 1, 1] as [number, number, number] }; };
/** Cloth behind a plane. */
export const cloth = () => dressed(new PlaneGeometry(1, 1, 40, 1).translate(0, 0.5, 0), () => white);
/** The water behind the dam. */
export function lake() {
  const outline = new Outline();
  const { wide, deep, y, dam } = RESERVOIR;
  for (let n = 0; n <= 72; n++) {
    const angle = (n / 72) * Math.PI * 2;
    const [px, py] = [Math.cos(angle) * wide * 1.06, Math.max(dam - 5 * Math.cos((Math.cos(angle) * Math.PI) / 2), y + Math.sin(angle) * deep * 1.06)];
    if (n) outline.lineTo(px, py); else outline.moveTo(px, py);
  }
  return new ShapeGeometry(outline).rotateX(-Math.PI / 2);
}

/** The colour that most of a shape has. */
export function usual({ geometry }: Shape) {
  const { array } = geometry.attributes.color;
  const count = new Map<number, number>();
  for (let n = 0; n < array.length; n += 4) { const one = (array[n] << 16) | (array[n + 1] << 8) | array[n + 2]; count.set(one, (count.get(one) ?? 0) + 1); }
  const most = [...count].sort((a, z) => z[1] - a[1])[0][0];
  return new Color().setRGB(((most >> 16) / 255) ** 2.2, (((most >> 8) & 255) / 255) ** 2.2, ((most & 255) / 255) ** 2.2);
}
/** What a tree, a small house or a lawn looks like from far away. */
export function simple(name: string, shape: Shape): Shape {
  const tone = usual(shape);
  const { mid, k } = shape;
  if (name >= 'T33') return dressed(new IcosahedronGeometry(k * 0.72, 1).scale(1, 1.05, 1).translate(0, mid[1] + k * 0.22, 0), () => tone);
  if (name >= 'T28') return dressed(new BoxGeometry(3.7, mid[1] + k * 0.62, 3.7).translate(0, (mid[1] + k * 0.62) / 2, 0), (_, y) => (y > 1 ? white : tone), 7);
  return dressed(new BoxGeometry(k * 1.98, 0.16, k * 1.98).translate(0, mid[1] + 0.02, 0), () => tone);
}
