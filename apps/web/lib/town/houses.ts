import { GITHUB, GMAIL, LINKEDIN, X_MARK } from '@/components/icons';
import { DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three';
import type { AreaId, Spot } from './plan';
import { BLUE, CREAM, drawn, Kit, NAVY } from './shapes';

/** Pictures for the walls, by the id of the place. */
export type Pictures = Record<string, string | undefined>;

/** A flat picture that shines by itself. */
export function sheet(w: number, h: number, src: string | undefined, done: () => void, cover = true) {
  const material = new MeshBasicMaterial({ color: src ? '#dfe5f8' : BLUE });
  if (src) {
    new TextureLoader().load(src, (texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
      const { width, height } = texture.image as HTMLImageElement;
      const by = width / height / (w / h);
      if (cover && by > 1) (texture.repeat.x = 1 / by), (texture.offset.x = (1 - 1 / by) / 2);
      else if (cover) (texture.repeat.y = by), (texture.offset.y = 1 - by); // tall pictures show their top
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
      done();
    }, undefined, () => undefined);
  }
  return new Mesh(new PlaneGeometry(w, h), material);
}
const at = (mesh: Mesh, x: number, y: number, z: number) => (mesh.position.set(x, y, z), mesh);

/** What stands on the roof tells which project it is. */
const ROOFS: Record<string, (kit: Kit, y: number, colour: string) => void> = {
  'betwen-us': (kit, y) => kit.drum(1.5, 1.1, 2, '#fffdf8', 0, y).drum(1.32, 1.32, 0.1, '#6b3a24', 0, y + 1.95).ring(0.62, 0.17, '#fffdf8', 1.7, y + 1.05).drum(2.1, 1.8, 0.2, '#fffdf8', 0, y),
  nexora: (kit, y) => [1.1, 1.9, 1.5, 2.8].forEach((h, i) => kit.block(0.85, h, 0.85, i === 3 ? '#b9e23c' : i % 2 ? BLUE : NAVY, -1.7 + i * 1.13, y, 0, 0.14)),
  balam: (kit, y) => kit.bar(0.2, 4, NAVY, 0, y + 1.2).bar(1.15, 0.5, '#ff7a1a', -1.35, y + 1.2).bar(1.15, 0.5, '#ff7a1a', 1.35, y + 1.2).bar(0.8, 0.4, NAVY, -1.85, y + 1.2).bar(0.8, 0.4, NAVY, 1.85, y + 1.2),
  vialto: (kit, y) => kit.drum(0.3, 0.7, 0.7, NAVY, 0, y).ball(1.35, BLUE, 0, y + 1.9).ring(1.75, 0.1, '#ffffff', 0, y + 1.9, 0, true).ring(1.37, 0.07, '#dfe7ff', 0, y + 1.9),
  betterment: (kit, y) => [3, 5, 8].forEach((n, i) => { for (let k = 0; k < n; k++) kit.drum(0.62, 0.62, 0.24, k % 2 ? '#e2b23a' : '#f4cb58', -1.5 + i * 1.5, y + k * 0.27); }),
  'state-of-ny': (kit, y) => {
    for (let i = 0; i < 8; i++) kit.drum(0.14, 0.14, 1.1, '#ffffff', Math.cos((i / 8) * 6.283) * 1.35, y, Math.sin((i / 8) * 6.283) * 1.35, 8);
    kit.drum(1.7, 1.7, 0.2, '#ffffff', 0, y + 1.1).ball(1.45, '#d9b24a', 0, y + 1.3, 0, 1, true).cone(0.16, 0.9, '#d9b24a', 0, y + 2.6);
  },
  healthcare: (kit, y) => kit.block(0.95, 2.7, 0.8, '#e5484d', 0, y, 0, 0.18).block(2.7, 0.95, 0.8, '#e5484d', 0, y + 0.88, 0, 0.18),
};
const roof = (kit: Kit, y: number, colour: string) => kit.drum(0.3, 0.8, 0.8, NAVY, 0, y).ball(1, colour, 0, y + 1.6);

/** A project: a wide wall with its picture, and its sign on the roof. */
function project(spot: Spot, i: number, pictures: Pictures, done: () => void) {
  const h = 7.4 + (i % 3) * 0.9;
  const kit = new Kit().block(9.6, 0.5, 7.4, '#dfe3ef', 0, 0, 0, 0.2).block(8.6, h, 5.4, CREAM, 0, 0.4).block(8.9, 0.5, 5.7, spot.colour, 0, h + 0.2).block(8, 4.9, 0.5, NAVY, 0, h - 5, 2.6, 0.2);
  kit.block(1.5, 1.9, 0.3, spot.colour, 0, 0.4, 2.7, 0.12);
  for (const x of [-3, 3]) kit.block(2, 1.2, 0.2, '#b9c8f6', x, 0.9, 2.7, 0.1);
  for (const x of [-4.4, 4.4]) for (let k = 0; k < 3; k++) kit.box(0.12, 0.9, 3.6, '#b9c8f6', x * 0.98, 1.4 + k * 1.9, 0);
  (ROOFS[spot.id] ?? roof)(kit, h + 0.7, spot.colour);
  return [kit.mesh(), at(sheet(7.5, 4.4, pictures[spot.id], done), 0, h - 2.55, 2.87)];
}

/** A company: a tower with its mark. They come newest first, and the newest is the tallest. */
function tower(spot: Spot, i: number, pictures: Pictures, done: () => void) {
  const h = Math.max(7, 17 - i * 2.4);
  const kit = new Kit().block(8.4, 0.5, 8.4, '#dfe3ef', 0, 0, 0, 0.2).block(6, h, 6, i % 2 ? '#eef2ff' : CREAM, 0, 0.4).block(4.4, 0.9, 4.4, spot.colour, 0, h + 0.2);
  for (let y = 2.6; y < h - 4.2; y += 1.5) kit.box(6.08, 0.72, 4.7, '#7f9af2', 0, y).box(4.7, 0.72, 6.08, NAVY, 0, y);
  kit.block(4.2, 3.6, 0.4, '#ffffff', 0, h - 3.7, 3.02, 0.25).block(1.6, 1.9, 0.3, NAVY, 0, 0.4, 3, 0.12);
  kit.drum(0.07, 0.07, 3, NAVY, 0, h + 1, 0, 6).box(1.6, 0.9, 0.06, spot.colour, 0.85, h + 3);
  const letters = () => new Mesh(new PlaneGeometry(2.8, 2.8), new MeshBasicMaterial({ map: drawn(128, 128, (pen) => {
    pen.fillStyle = '#ffffff';
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = NAVY;
    pen.font = '700 66px sans-serif';
    pen.textAlign = 'center';
    pen.fillText(/^\d/.test(spot.label) ? spot.label.slice(0, 2) : spot.label.split(/\s+/).slice(0, 2).map((word) => word[0]).join(''), 64, 88);
  }) }));
  return [kit.mesh(), at(pictures[spot.id] ? sheet(2.8, 2.8, pictures[spot.id], done) : letters(), 0, h - 1.9, 3.24)];
}

/** A skill: a glass dome over a little garden. */
function dome(spot: Spot, i: number) {
  const kit = new Kit().drum(3.9, 4.1, 0.6, '#ffffff').drum(3.4, 3.4, 0.35, '#a9d9b0', 0, 0.5);
  for (let k = 0; k < 5; k++) kit.block(0.8, 0.8 + ((i + k * 2) % 4) * 0.55, 0.8, k % 2 ? spot.colour : '#ffffff', Math.cos(k * 1.257) * 1.7, 0.8, Math.sin(k * 1.257) * 1.7, 0.15);
  kit.tree(0, 0, 0.95, '#5fb878').ring(3.3, 0.12, spot.colour, 0, 0.9, 0, true);
  const glass = new Mesh(new Kit().ball(3.25, '#ffffff', 0, 0.9, 0, 1, true).mesh().geometry, new MeshBasicMaterial({ color: spot.colour, transparent: true, opacity: 0.2, depthWrite: false, side: DoubleSide }));
  return [kit.mesh(), glass];
}

function campus(spot: Spot) {
  const kit = new Kit().block(10.4, 0.6, 8, '#e6e1f6', 0, 0, 0, 0.2).block(8.6, 4.6, 5, CREAM, 0, 0.5, -0.4).box(9.4, 0.5, 6.6, '#ffffff', 0, 5.1);
  for (let k = 0; k < 6; k++) kit.drum(0.27, 0.32, 4.6, '#ffffff', -3.75 + k * 1.5, 0.5, 2.7, 12);
  kit.block(1.6, 2.6, 0.2, spot.colour, 0, 0.5, 2.12, 0.1);
  // The hat of a graduate
  return [kit.drum(1.35, 1.55, 1, NAVY, 0, 5.6).box(4.2, 0.24, 4.2, NAVY, 0, 6.6).drum(0.08, 0.08, 1.4, '#f0c14b', 1.8, 5.3, 1.8, 6).ball(0.24, '#f0c14b', 1.8, 5.3, 1.8).mesh()];
}

/** A certificate: a balloon over its landing place. The balloon is a thing of its own, because it floats. */
function balloon(spot: Spot, pictures: Pictures, done: () => void) {
  const ground = new Kit().drum(3, 3.2, 0.4, '#ffffff').ring(2.3, 0.14, spot.colour, 0, 0.42, 0, true).drum(0.05, 0.05, 4.4, NAVY, 0, 0.4, 0, 5).mesh();
  const air = new Group();
  const kit = new Kit().ball(2.7, spot.colour, 0, 9.4, 0, 1.12).cone(1.7, 0.1, '#ffffff', 0, 6.7).block(1.3, 0.95, 1.3, '#b98a5a', 0, 4.4, 0, 0.18).ring(2.72, 0.13, '#ffffff', 0, 9.4, 0, true);
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) kit.box(0.05, 1.7, 0.05, NAVY, x, 5.3, z);
  const badge = sheet(3, 3, pictures[spot.id], done, false);
  (badge.material as MeshBasicMaterial).transparent = true;
  air.add(kit.mesh());
  if (pictures[spot.id]) air.add(at(badge, 0, 9.5, 3.05));
  air.userData.floats = true;
  return [ground, air];
}

function shop(spot: Spot, pictures: Pictures, done: () => void) {
  const kit = new Kit().block(9.8, 0.4, 7.6, '#dcedf1', 0, 0, 0, 0.2).block(8.8, 7, 5, CREAM, 0, 0.3).block(8.2, 4.9, 0.4, NAVY, 0, 2.1, 2.4, 0.2);
  for (let k = 0; k < 8; k++) kit.box(1.1, 0.35, 1.7, k % 2 ? '#ffffff' : spot.colour, -3.85 + k * 1.1, 7.15, 2.9);
  kit.block(3, 1.4, 0.3, spot.colour, 0, 0.3, 2.5, 0.1).drum(0.7, 0.55, 0.7, '#ffffff', -3.8, 0.4, 3.1).ball(0.8, '#5fb878', -3.8, 1.5, 3.1).drum(0.7, 0.55, 0.7, '#ffffff', 3.8, 0.4, 3.1).ball(0.8, '#5fb878', 3.8, 1.5, 3.1);
  return [kit.mesh(), at(sheet(7.7, 4.4, pictures[spot.id], done), 0, 4.55, 2.62)];
}

/** The marks on the kiosks, drawn white on their own colour. */
const MARKS: Record<string, [size: number, path: string]> = { gmail: [24, GMAIL], linkedin: [16, LINKEDIN], x: [16, X_MARK], github: [16, GITHUB] };
function sign(spot: Spot) {
  return drawn(256, 256, (pen) => {
    const [size, path] = MARKS[spot.id] ?? [24, ''];
    pen.fillStyle = spot.colour;
    if (spot.id === 'instagram') {
      const glow = pen.createRadialGradient(64, 280, 0, 64, 280, 300);
      for (const [stop, colour] of [[0, '#ffd776'], [0.35, '#f9743d'], [0.6, '#e1306c'], [1, '#8a3ac8']] as const) glow.addColorStop(stop, colour);
      pen.fillStyle = glow;
    }
    pen.fillRect(0, 0, 256, 256);
    pen.translate(58, 58);
    pen.scale(140 / size, 140 / size);
    pen.fillStyle = pen.strokeStyle = '#ffffff';
    pen.lineWidth = 2;
    pen.lineCap = pen.lineJoin = 'round';
    if (path) pen.fill(new Path2D(path));
    else if (spot.id === 'youtube') pen.fill(new Path2D('M2 4.500h20a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2zM9.600 8.300v7.400l6.400-3.700z'), 'evenodd');
    else if (spot.id === 'instagram') {
      pen.stroke(new Path2D('M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM16.200 12a4.200 4.200 0 1 1-8.400 0 4.200 4.200 0 0 1 8.400 0z'));
      pen.fill(new Path2D('M18.200 6.700a1 1 0 1 1-2 0 1 1 0 0 1 2 0z'));
    } else if (spot.id === 'booking') pen.stroke(new Path2D('M4 5.500h16v14.500H4zM4 10.500h16M8 3v4M16 3v4M9 15.300l2.200 2 4-4'));
    else pen.stroke(new Path2D('M6 3h8l4 4v14H6zM9 11h6M9 14.500h6M9 18h4'));
  });
}
/** A way to reach him: a kiosk with a big sign that can be read from far. */
function kiosk(spot: Spot) {
  const kit = new Kit().drum(3.7, 3.9, 0.4, '#ffffff').block(4.6, 2.8, 3.4, CREAM, 0, 0.3).block(5.4, 0.4, 4.2, spot.colour, 0, 3.1).block(3.4, 1.1, 0.2, '#b9c8f6', 0, 1.6, 1.7, 0.08).block(5, 5, 0.9, '#ffffff', 0, 3.7, 0, 0.7);
  const face = new Mesh(new PlaneGeometry(4.2, 4.2), new MeshBasicMaterial({ map: sign(spot) }));
  return [kit.mesh(), at(face, 0, 6.2, 0.47)];
}

function cinema(spot: Spot, pictures: Pictures, done: () => void) {
  const kit = new Kit().block(21, 0.5, 18, '#fbe4e6', 0, 0, 1, 0.2).block(20.6, 7.6, 1.4, NAVY, 0, 3.4, -5, 0.5).block(1.2, 3.6, 1.2, NAVY, -7, 0.3, -5).block(1.2, 3.6, 1.2, NAVY, 7, 0.3, -5);
  kit.block(5, 3.5, 0.8, spot.colour, 0, 10, -5, 0.7);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) kit.block(1.8, 0.9, 1.2, row % 2 ? '#7f9af2' : BLUE, -6.3 + k * 2.52, 0.5, 1.4 + row * 3, 0.25).block(1.8, 1.5, 0.35, row % 2 ? '#7f9af2' : BLUE, -6.3 + k * 2.52, 0.8, 2.1 + row * 3, 0.15);
  const play = new Mesh(new PlaneGeometry(4.6, 3.2), new MeshBasicMaterial({ transparent: true, map: drawn(184, 128, (pen) => { pen.fillStyle = '#fff'; pen.beginPath(); pen.moveTo(72, 34); pen.lineTo(126, 64); pen.lineTo(72, 94); pen.fill(); }) }));
  return [kit.mesh(), at(sheet(19.6, 6.4, pictures[spot.id], done), 0, 7.2, -4.27), at(play, 0, 11.75, -4.57)];
}

/** The building for a place. Its front looks to the visitor. */
export function house(area: AreaId, spot: Spot, i: number, pictures: Pictures, done: () => void) {
  const group = new Group();
  if (area === 'projects') group.add(...project(spot, i, pictures, done));
  else if (area === 'experience') group.add(...tower(spot, i, pictures, done));
  else if (area === 'skills') group.add(...dome(spot, i));
  else if (area === 'education') group.add(...(pictures[spot.id] !== undefined ? balloon(spot, pictures, done) : campus(spot)));
  else if (area === 'websites') group.add(...shop(spot, pictures, done));
  else if (area === 'contact') group.add(...kiosk(spot));
  else if (area === 'videos') group.add(...cinema(spot, pictures, done));
  return group;
}
