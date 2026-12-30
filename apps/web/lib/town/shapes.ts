import { BoxGeometry, BufferAttribute, type BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, Mesh, MeshLambertMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const NAVY = '#17213f';
export const BLUE = '#5b7df0';
export const CREAM = '#fffaf0';
const paint = new MeshLambertMaterial({ vertexColors: true });

/** Plain bodies in plain colours, melted into one thing to draw. `y` is always the bottom of a body. */
export class Kit {
  private readonly parts: BufferGeometry[] = [];
  put(geometry: BufferGeometry, colour: string, x = 0, y = 0, z = 0) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.translate(x, y, z).deleteAttribute('uv');
    const { r, g, b } = new Color(colour);
    const { count } = part.attributes.position;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
    part.setAttribute('color', new BufferAttribute(colours, 3));
    this.parts.push(part);
    return this;
  }
  box(w: number, h: number, d: number, colour: string, x = 0, y = 0, z = 0) {
    return this.put(new BoxGeometry(w, h, d), colour, x, y + h / 2, z);
  }
  /** A box with soft edges. */
  block(w: number, h: number, d: number, colour: string, x = 0, y = 0, z = 0, round = 0.35) {
    return this.put(new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2, h / 2, d / 2)), colour, x, y + h / 2, z);
  }
  drum(top: number, bottom: number, h: number, colour: string, x = 0, y = 0, z = 0, sides = 28) {
    return this.put(new CylinderGeometry(top, bottom, h, sides), colour, x, y + h / 2, z);
  }
  cone(r: number, h: number, colour: string, x = 0, y = 0, z = 0, sides = 20) {
    return this.put(new ConeGeometry(r, h, sides), colour, x, y + h / 2, z);
  }
  /** A ball around its middle. `half` keeps the upper half. */
  ball(r: number, colour: string, x = 0, y = 0, z = 0, tall = 1, half = false) {
    return this.put(new SphereGeometry(r, 24, half ? 10 : 16, 0, Math.PI * 2, 0, half ? Math.PI / 2 : Math.PI).scale(1, tall, 1), colour, x, y, z);
  }
  ring(r: number, thick: number, colour: string, x = 0, y = 0, z = 0, flat = false) {
    const ring = new TorusGeometry(r, thick, 10, 32);
    return this.put(flat ? ring.rotateX(Math.PI / 2) : ring, colour, x, y, z);
  }
  /** A bar that lies on its side. */
  bar(r: number, long: number, colour: string, x = 0, y = 0, z = 0) {
    return this.put(new CylinderGeometry(r, r, long, 20).rotateZ(Math.PI / 2), colour, x, y, z);
  }
  tree(x: number, z: number, size: number, colour: string) {
    this.drum(0.14 * size, 0.2 * size, 1.1 * size, '#a98a6d', x, 0, z, 7);
    return this.put(new IcosahedronGeometry(1.05 * size, 1).scale(1, 1.15, 1), colour, x, 2 * size, z);
  }
  mesh() {
    const mesh = new Mesh(mergeGeometries(this.parts)!, paint);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** A picture drawn on the spot. */
export function drawn(w: number, h: number, draw: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
