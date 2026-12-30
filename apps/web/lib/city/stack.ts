import { Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, type Material, type Object3D } from 'three';
import type { Shape } from './files';

const paint = new Map<string, Color>();
export function colour(name: string) {
  let known = paint.get(name);
  if (!known) paint.set(name, (known = new Color(name)));
  return known;
}

/** One shape, drawn many times in one go. It is emptied and filled again whenever something about it changes. */
export class Stack {
  mesh: InstancedMesh;
  private count = 0;
  private go?: InstancedBufferAttribute;
  constructor(private readonly parent: Object3D, readonly shape: Shape, private readonly material: Material, private room = 32, private readonly live = false, private readonly shadow = true) {
    this.mesh = this.make();
  }
  private make() {
    const geometry = this.shape.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) geometry.setAttribute(name, this.shape.geometry.attributes[name]);
    geometry.setIndex(this.shape.geometry.index);
    if (this.live) geometry.setAttribute('go', (this.go = new InstancedBufferAttribute(new Float32Array(this.room * 4), 4).setUsage(DynamicDrawUsage)));
    const mesh = new InstancedMesh(geometry, this.material, this.room);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(this.room * 3).fill(1), 3).setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = this.shadow;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.visible = false;
    this.parent.add(mesh);
    return mesh;
  }
  private grow() {
    const old = this.mesh;
    const go = this.go?.array;
    this.room *= 2;
    this.mesh = this.make();
    (this.mesh.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array);
    (this.mesh.instanceColor!.array as Float32Array).set(old.instanceColor!.array);
    if (go) (this.go!.array as Float32Array).set(go);
    this.parent.remove(old);
    old.dispose();
  }
  clear() {
    this.count = 0;
  }
  /** `x`, `y` as on the map, `z` the height. */
  add(x: number, y: number, z: number, turn: number, size: number, tall: number, tint?: Color, step = 0, swing = 0, sits = 0, hops = 0, deep = size) {
    if (this.count === this.room) this.grow();
    const { k, mid } = this.shape;
    const c = Math.cos(turn) * size;
    const s = Math.sin(turn) * size;
    const at = this.count * 16;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    m[at] = c * k; m[at + 1] = 0; m[at + 2] = -s * k; m[at + 3] = 0;
    m[at + 4] = 0; m[at + 5] = tall * k; m[at + 6] = 0; m[at + 7] = 0;
    m[at + 8] = s * k; m[at + 9] = 0; m[at + 10] = c * k; m[at + 11] = 0;
    m[at + 12] = x + c * mid[0] + s * mid[2]; m[at + 13] = z + tall * mid[1]; m[at + 14] = -y - s * mid[0] + c * mid[2]; m[at + 15] = 1;
    const paints = this.mesh.instanceColor!.array as Float32Array;
    paints[this.count * 3] = tint?.r ?? 1; paints[this.count * 3 + 1] = tint?.g ?? 1; paints[this.count * 3 + 2] = tint?.b ?? 1;
    if (this.go) this.go.setXYZW(this.count, step, swing, sits, hops);
    // Not as deep as it is wide.
    if (deep !== size) { m[at + 8] *= deep / size; m[at + 10] *= deep / size; }
    this.count++;
  }
  /** Leans the last one: a plane that climbs, a helicopter in a curve. */
  lean(nose: number, roll: number) {
    const at = (this.count - 1) * 16;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    const pair = (a: number, b: number, angle: number) => { const [c, s] = [Math.cos(angle), Math.sin(angle)]; for (let n = 0; n < 3; n++) { const [p, q] = [m[at + a + n], m[at + b + n]]; m[at + a + n] = p * c + q * s; m[at + b + n] = q * c - p * s; } };
    if (at < 0) return;
    pair(0, 4, nose);
    pair(4, 8, roll);
  }
  done() {
    const { mesh, count } = this;
    mesh.count = count;
    mesh.visible = count > 0;
    if (!count) return;
    for (const [attribute, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3], ...(this.go ? [[this.go, 4] as const] : [])] as [InstancedBufferAttribute, number][]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * size);
      attribute.needsUpdate = true;
    }
  }
  dispose() {
    this.parent.remove(this.mesh);
    this.mesh.dispose();
  }
}
