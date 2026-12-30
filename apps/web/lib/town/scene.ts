import { BufferAttribute, BufferGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MOUSE, Object3D, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Raycaster, Scene, Spherical, SRGBColorSpace, TextureLoader, TOUCH, Vector2, Vector3, WebGLRenderer } from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import { dice, dotsOf } from '../dots';
import { house, type Pictures } from './houses';
import { ISLAND, type Area, type AreaId } from './plan';
import { BLUE, Kit, NAVY } from './shapes';

const SKY = '#dfe7f8';
const TURN = -0.42; // looked at a little from the side
const TILT = 0.88;
const BOTS = 14;
/** How high the buildings of a part reach, where it isn't the usual height. */
const TALL: Partial<Record<AreaId, number>> = { experience: 24, me: 19, videos: 15, skills: 7 };
const FRAME_MS = 1000 / 45;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

export interface Town {
  /** Flies to a part of the city, or up to see all of it. */
  fly: (to: AreaId | null) => void;
  zoom: (by: number) => void;
  turn: (by: number) => void;
  /** Stands still while something is open over it. */
  rest: (still: boolean) => void;
  /** How much of the picture is covered by the panel. */
  cover: (left: number, bottom: number) => void;
  close: () => void;
}
interface Hooks {
  canvas: HTMLCanvasElement;
  areas: Area[];
  pictures: Pictures;
  calm: boolean;
  /** After every picture: where a point of the city is on the screen, and what is in the middle. */
  onFrame: (spot: (x: number, y: number, z: number) => [number, number, boolean], near: AreaId | null, x: number, z: number) => void;
  onPick: (area: AreaId, spot: string, close: boolean) => void;
  onHover: (spot: string | null) => void;
  onBot: (n: number, x: number, y: number) => void;
}

/** The land: an island in cream, with a block for every part, streets between them, trees and water around. */
function land(areas: Area[]) {
  const { w, d, x, z } = ISLAND;
  const kit = new Kit().block(w + 7, 3, d + 7, '#f4dfb9', x, -3.3, z, 1.4).block(w, 3, d, '#e4e8f3', x, -3, z, 1.2);
  for (const block of areas) {
    kit.block(block.w, 0.5, block.d, '#ffffff', block.x, -0.12, block.z, 0.24).block(block.w - 1.6, 0.5, block.d - 1.6, block.id === 'skills' ? '#dff1df' : '#fbf5ea', block.x, -0.06, block.z, 0.24);
  }
  const dash = (x0: number, z0: number, long: number, along: 'x' | 'z') => {
    for (let k = 1.5; k < long - 1; k += 4) kit.box(along === 'x' ? 2 : 0.24, 0.04, along === 'x' ? 0.24 : 2, '#ffffff', along === 'x' ? x0 + k + 1 : x0, 0, along === 'x' ? z0 : z0 + k + 1);
  };
  dash(-62, -17, 124, 'x');
  dash(-62, 21.5, 124, 'x');
  dash(21, -53, 107, 'z');
  dash(-15, -14, 32, 'z');
  dash(-21, 25, 28, 'z');
  dash(27, 25, 28, 'z');
  // Trees at the edges of every block, away from the front of the buildings
  const greens = ['#7cc48f', '#5fb878', '#a3d6a0', '#8fc7b4'];
  for (const [n, block] of areas.entries()) {
    for (let k = 0; k < Math.round(block.w / 5); k++) {
      const seed = n * 40 + k;
      const tx = block.x - block.w / 2 + 2.2 + ((block.w - 4.4) * k) / Math.max(1, Math.round(block.w / 5) - 1);
      kit.tree(tx + (dice(seed) - 0.5), block.z - block.d / 2 + 1.7 + dice(seed + 9) * 0.5, 0.85 + dice(seed + 3) * 0.6, greens[Math.floor(dice(seed + 5) * 4)]);
    }
  }
  for (let k = 0; k < 26; k++) kit.tree(-64.6 + dice(k) * 1.2, -54 + k * 4.35, 0.8 + dice(k + 60) * 0.7, greens[k % 4]).tree(64 + dice(k + 9), -54 + k * 4.35, 0.8 + dice(k + 80) * 0.7, greens[(k + 1) % 4]);
  // A pier in front of the links
  kit.box(5, 0.4, 13, '#d9b98c', 3, -0.5, 65);
  for (const [px, pz] of [[1, 62], [5, 62], [1, 70.5], [5, 70.5]]) kit.drum(0.3, 0.3, 3, '#a98a6d', px, -2.4, pz, 8);
  return kit.mesh();
}

/** The square in the middle: steps, light, and his head in points of light, with his real eyes in a clear band, as on the home page. */
function square(x: number, z: number, done: () => void) {
  const group = new Group();
  const kit = new Kit().drum(8.6, 9, 0.5, '#ffffff', 0, 0.2, 0, 48).drum(6.6, 6.9, 0.6, '#dfe6fb', 0, 0.6, 0, 48).drum(4.4, 4.9, 0.9, NAVY, 0, 1.1, 0, 40).ring(4.4, 0.16, BLUE, 0, 2.02, 0, true);
  for (let k = 0; k < 6; k++) kit.block(2.4, 0.7, 0.9, '#d9b98c', Math.cos(k * 1.047 + 0.52) * 11, 0.2, Math.sin(k * 1.047 + 0.52) * 11.6, 0.2);
  const light = new Mesh(new CylinderGeometry(6.2, 3.8, 11, 40, 1, true), new MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.11, depthWrite: false, side: DoubleSide }));
  light.position.y = 7.4;
  const head = new Group();
  head.position.y = 9.4;
  group.add(kit.mesh(), light, head);
  group.position.set(x, 0, z);
  const S = 14.5;
  new TextureLoader().load('/channel/me.webp', (texture) => {
    texture.colorSpace = SRGBColorSpace;
    const photo = texture.image as HTMLImageElement;
    const tall = (S * photo.height) / photo.width;
    const [low, high] = [0.047 * S, 0.232 * S];
    const dots = dotsOf(photo).filter(({ y, seed }) => (y * -tall < low || y * -tall > high) && seed <= (y > 0.3 ? 1 - (y - 0.3) / 0.2 : 1));
    const place = new Float32Array(dots.length * 3);
    const colour = new Float32Array(dots.length * 4);
    dots.forEach((dot, i) => {
      place.set([dot.x * S, -dot.y * tall, dot.z * 2.6], i * 3);
      colour.set(dot.rim ? [0.08, 0.16, 0.75, 1] : [0.02, 0.04, 0.17, Math.min(1, dot.ink * 1.35)], i * 4);
    });
    const cloud = new BufferGeometry().setAttribute('position', new BufferAttribute(place, 3)).setAttribute('color', new BufferAttribute(colour, 4));
    head.add(new Points(cloud, new PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, depthWrite: false })));
    const [wide, deep] = [0.8, high - low];
    texture.repeat.set(wide, deep / tall);
    texture.offset.set((1 - wide) / 2, 0.5 + low / tall);
    const eyes = new Mesh(new PlaneGeometry(S * wide, deep), new MeshBasicMaterial({ map: texture, transparent: true }));
    eyes.position.set(0, (low + high) / 2, 0.8);
    const pane = new Mesh(new PlaneGeometry(S * wide, deep), new MeshBasicMaterial({ color: '#cfdaff', transparent: true, opacity: 0.85 }));
    pane.position.set(0, (low + high) / 2, 0.7);
    head.add(pane, eyes);
    done();
  }, undefined, () => undefined);
  return { group, head };
}

/** The small robots, the only ones who live here. Drawn all at once: bodies, faces and arms. */
function robots(count: number) {
  const group = new Group();
  const lambert = new MeshLambertMaterial({ vertexColors: true });
  const body = new Kit().ball(0.82, '#ffffff', 0, 1.05, 0, 0.92).ball(1.08, '#ffffff', 0, 2.5, 0, 0.84).ball(0.93, '#1b2340', 0, 2.5, 0.27, 0.72).drum(0.05, 0.05, 0.5, NAVY, 0, 3.3, 0, 6).ball(0.16, BLUE, 0, 3.85).ball(0.24, BLUE, -1.05, 2.5).ball(0.24, BLUE, 1.05, 2.5).ring(0.72, 0.07, BLUE, 0, 0.75, 0, true);
  const eyes = new Kit().ball(0.17, '#5ff0ff', -0.33, 2.55, 1.13, 1.5).ball(0.17, '#5ff0ff', 0.33, 2.55, 1.13, 1.5);
  const arm = new Kit().ball(0.2, '#ffffff', 0, -0.42, 0, 2.3);
  const shade = new CylinderGeometry(0.85, 0.85, 0.02, 20);
  const make = (geometry: BufferGeometry, material: MeshLambertMaterial | MeshBasicMaterial, n = count) => {
    const mesh = new InstancedMesh(geometry, material, n);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  return {
    group,
    body: make(body.mesh().geometry, lambert),
    eyes: make(eyes.mesh().geometry, new MeshBasicMaterial({ vertexColors: true })),
    arms: make(arm.mesh().geometry, lambert, count * 2),
    shade: make(shade, new MeshBasicMaterial({ color: NAVY, transparent: true, opacity: 0.16, depthWrite: false })),
  };
}
/** Their walks: around the blocks and across the square. */
const WALKS: [number, number, number, number][] = [[-61.500, -18.5, 18.5, -15.500], [-61.500, -53.500, 61.500, 55], [-16.500, -15.500, 21, 20], [-61.500, 19.500, 61.500, 23], [21, -53.500, 61.500, -17], [-22.500, 19.500, 27, 54.500], [-8, -9.500, 14, 14.500]];
function along([x0, z0, x1, z1]: (typeof WALKS)[number], far: number): [number, number, number] {
  const [w, d] = [x1 - x0, z1 - z0];
  let f = ((far % (2 * (w + d))) + 2 * (w + d)) % (2 * (w + d));
  if (f < w) return [x0 + f, z1, Math.PI / 2];
  if ((f -= w) < d) return [x1, z1 - f, Math.PI];
  if ((f -= d) < w) return [x1 - f, z0, -Math.PI / 2];
  return [x0, z0 + f - w, 0];
}

/** Builds the city on a canvas. Throws when the device can't draw it. */
export function openTown({ canvas, areas, pictures, calm, onFrame, onPick, onHover, onBot }: Hooks): Town {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let sharp = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(sharp);
  renderer.shadowMap.enabled = true;
  renderer.setClearColor(SKY);
  const scene = new Scene();
  const fog = (scene.fog = new Fog(SKY, 200, 460));
  const camera = new PerspectiveCamera(30, 1, 5, 900);
  scene.add(new HemisphereLight('#ffffff', '#dcd8d6', 2));
  const sun = new DirectionalLight('#fff8ee', 1.75);
  sun.position.set(-70, 110, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 300 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  scene.add(sun);

  let dirty = true;
  const done = () => (dirty = true);
  const sea = new Mesh(new PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#bcd0f5' }));
  sea.position.y = -2.4;
  scene.add(sea, land(areas));

  const middle = areas.find(({ id }) => id === 'me');
  const plaza = middle && square(middle.x, middle.z, done);
  if (plaza) scene.add(plaza.group);
  const houses: { area: AreaId; id: string; group: Object3D; x: number; z: number; size: number; up: number }[] = [];
  for (const { id: area, spots } of areas) {
    spots.forEach((spot, i) => {
      const group = area === 'me' ? plaza!.group : house(area, spot, i, pictures, done);
      if (area !== 'me') {
        group.position.set(spot.x, 0.35, spot.z);
        group.scale.setScalar(spot.size);
        scene.add(group);
      }
      group.traverse((part) => (part.userData.at = houses.length));
      houses.push({ area, id: spot.id, group, x: spot.x, z: spot.z, size: area === 'me' ? 1 : spot.size, up: 1 });
    });
  }
  const floats = houses.flatMap(({ group }) => group.children.filter((part) => part.userData.floats));
  const bots = robots(BOTS);
  scene.add(bots.group);
  const jumps = new Array<number>(BOTS).fill(-9);

  const controls = new MapControls(camera, canvas);
  Object.assign(controls, { enableDamping: !calm, dampingFactor: 0.09, screenSpacePanning: false, minPolarAngle: 0.25, maxPolarAngle: 1.2, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15, minDistance: 34, zoomSpeed: 0.8 });
  controls.mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE };
  controls.touches = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE };
  controls.listenToKeyEvents(canvas);

  let [wide, high, left, bottom] = [1, 1, 0, 0];
  /** How far away something of this size fills the free part of the picture. */
  const away = (w: number, d: number, h: number) => {
    const free = Math.max(0.3, (wide - left) / wide);
    const tall = Math.max(0.3, (high - bottom - 90) / high);
    const half = Math.tan(MathUtils.degToRad(15));
    return Math.max((w * 0.95 + d * 0.38) / 2 / (half * camera.aspect * free), (d * Math.cos(TILT) + h * Math.sin(TILT)) / 2 / (half * tall));
  };
  // On a narrow phone the whole island would be a stamp, so it starts closer and can be pulled along.
  const narrow = () => wide < 861;
  const whole = () => away(ISLAND.w * (narrow() ? 0.86 : 1.06), ISLAND.d, 14) * (narrow() ? 1 : 1.12);
  const side = () => (narrow() ? -0.2 : TURN);
  const swing = new Spherical();
  let flight: { from: [Vector3, number, number, number]; to: [Vector3, number, number, number]; began: number; ms: number } | undefined;
  const pose = (target: Vector3, far: number, tilt: number, turn: number) => {
    controls.target.copy(target);
    camera.position.setFromSpherical(swing.set(far, tilt, turn)).add(target);
    camera.lookAt(target);
  };
  const flyTo = (target: Vector3, far: number, tilt = TILT, turn = TURN, ms = 1300) => {
    swing.setFromVector3(camera.position.clone().sub(controls.target));
    if (calm) pose(target, far, tilt, turn);
    else flight = { from: [controls.target.clone(), swing.radius, swing.phi, swing.theta], to: [target, far, tilt, turn], began: performance.now(), ms };
    dirty = true;
  };
  const fly = (to: AreaId | null, ms?: number) => {
    const area = areas.find(({ id }) => id === to);
    if (!area) return flyTo(new Vector3(0, 0, narrow() ? 0 : 5), whole(), TILT, side(), ms);
    const tall = TALL[area.id] ?? 13;
    flyTo(new Vector3(area.x, tall * 0.42, area.z + 1), Math.max(46, away(area.w + 4, area.d, tall + 5) * (narrow() ? 0.86 : 1.08)), 0.98, area.x > 25 ? -0.3 : area.x < -20 ? 0.3 : 0, ms);
  };
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    [wide, high] = [box.width, box.height];
    renderer.setSize(wide, high, false);
    camera.aspect = wide / high;
    camera.setViewOffset(wide, high, -left / 2, bottom / 2, wide, high);
    camera.updateProjectionMatrix();
    controls.maxDistance = whole() * 1.35;
    dirty = true;
  };

  const point = new Vector3();
  const project = (x: number, y: number, z: number): [number, number, boolean] => {
    point.set(x, y, z).project(camera);
    return [((point.x + 1) / 2) * wide, ((1 - point.y) / 2) * high, point.z < 1];
  };
  const matrix = new Matrix4();
  const dummy = new Object3D();
  const joint = new Object3D();
  joint.rotation.order = 'ZXY';
  dummy.add(joint);
  const spots: [number, number][] = [];
  function move(t: number) {
    for (let i = 0; i < BOTS; i++) {
      const walk = WALKS[i % WALKS.length];
      const [x, z, turn] = along(walk, dice(i + 3) * 300 + (i % 2 ? 1 : -1) * t * (1.7 + dice(i) * 1.1));
      const since = t - jumps[i];
      const jump = since < 0.9 ? Math.sin((since / 0.9) * Math.PI) * 2.2 : 0;
      const greets = since < 3.2;
      spots[i] = [x, z];
      dummy.position.set(x, 0.35 + jump + Math.sin(t * 3 + i) * 0.12, z);
      dummy.rotation.set(0, greets ? camera.rotation.y * 0.5 + (since < 0.9 ? (since / 0.9) * Math.PI * 2 : 0) : turn + (i % 2 ? 0 : Math.PI), Math.sin(t * 2.2 + i) * 0.05);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bots.body.setMatrixAt(i, dummy.matrix);
      bots.eyes.setMatrixAt(i, dummy.matrix);
      for (const side of [-1, 1]) {
        joint.position.set(side * 0.86, 1.5, 0);
        const waves = side === 1 && (greets || Math.sin(t * 0.5 + i * 2) > 0.86);
        joint.rotation.set(waves ? 0 : Math.sin(t * 5 + i + side) * 0.45, 0, waves ? 2.5 + Math.sin(t * 11) * 0.35 : side * 0.32);
        joint.updateMatrix();
        bots.arms.setMatrixAt(i * 2 + (side + 1) / 2, matrix.multiplyMatrices(dummy.matrix, joint.matrix));
      }
      dummy.position.y = 0.36;
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bots.shade.setMatrixAt(i, dummy.matrix);
    }
    for (const mesh of [bots.body, bots.eyes, bots.arms, bots.shade]) mesh.instanceMatrix.needsUpdate = true;
    floats.forEach((air, i) => (air.position.y = Math.sin(t * 0.8 + i * 2) * 0.5));
    if (plaza) plaza.head.rotation.y = Math.sin(t * 0.55) * 0.3 + camera.rotation.y * 0.35;
  }

  let still = false;
  let frame = 0;
  let before = 0;
  let slow = 0;
  /** A weak device draws a few pictures a second while nobody moves the city, so the buttons over it stay quick. */
  let weak = false;
  let touched = 0;
  const began = performance.now();
  let rising = !calm;
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (still || document.hidden || now - before < (weak && !flight && !rising && now - touched > 700 ? 260 : FRAME_MS - 6)) return;
    const took = now - before;
    before = now;
    // A device that can't keep up gets a softer picture instead of a jerky one.
    if (took > 55 && took < 400 && !weak && ++slow > 24) {
      slow = 0;
      weak = sharp === 1;
      sharp = Math.max(1, sharp * 0.75);
      renderer.setPixelRatio(sharp);
      fit();
    }
    if (rising) {
      // The city grows out of the ground, from the middle outwards.
      let all = true;
      for (const { group, x, z, size, area } of houses) {
        if (area === 'me') continue;
        const t = clamp((now - began - 250 - Math.hypot(x, z) * 14) / 650, 0, 1);
        const back = 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
        group.scale.set(size, Math.max(0.001, size * back), size);
        all &&= t === 1;
      }
      rising = !all;
      renderer.shadowMap.needsUpdate = true;
    }
    if (flight) {
      const t = Math.min(1, (now - flight.began) / flight.ms);
      const k = ease(t);
      const [a, b] = [flight.from, flight.to];
      pose(a[0].clone().lerp(b[0], k), a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * a[0].distanceTo(b[0]) * 0.25, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k);
      if (t === 1) flight = undefined;
    } else {
      const { target } = controls;
      const [x, z] = [target.x, target.z];
      target.set(clamp(x, -60, 60), target.y, clamp(z, -52, 54));
      camera.position.x += target.x - x;
      camera.position.z += target.z - z;
      if (controls.update()) (dirty = true), (touched = now);
    }
    if (calm && !dirty) return;
    dirty = false;
    move(calm ? 4 : now / 1000);
    const far = camera.position.distanceTo(controls.target);
    fog.near = far * 1.5;
    fog.far = far * 3.6;
    renderer.render(scene, camera);
    let near: Area | undefined;
    if (far < whole() * 0.74) for (const area of areas) if (Math.abs(controls.target.x - area.x) < area.w / 2 + 4 && Math.abs(controls.target.z - area.z) < area.d / 2 + 4) near = area;
    onFrame(project, near?.id ?? null, controls.target.x, controls.target.z);
  }

  // Tapping: a tap is a press that hardly moved.
  const ray = new Raycaster();
  const aim = new Vector2();
  const hit = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(aim.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2), camera);
    bots.body.computeBoundingSphere();
    const [bot] = ray.intersectObject(bots.body);
    const [found] = ray.intersectObjects(houses.map(({ group }) => group), true).filter(({ object }) => !(object instanceof Points));
    if (bot && (!found || bot.distance < found.distance)) return { bot: bot.instanceId! };
    return found && { house: houses[found.object.userData.at as number] };
  };
  let down: [number, number, number] | undefined;
  const onDown = (event: PointerEvent) => {
    stop();
    down = event.isPrimary ? [event.clientX, event.clientY, performance.now()] : undefined;
  };
  const onUp = (event: PointerEvent) => {
    if (!down || event.button || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 8 || performance.now() - down[2] > 600) return;
    const at = hit(event);
    if (at && 'bot' in at && at.bot !== undefined) {
      jumps[at.bot] = performance.now() / 1000;
      const [x, z] = spots[at.bot];
      return onBot(at.bot, x, z);
    }
    if (at?.house) return onPick(at.house.area, at.house.id, camera.position.distanceTo(controls.target) < whole() * 0.74);
    // The ground of a block leads there too.
    const ground = ray.ray.origin.clone().addScaledVector(ray.ray.direction, -ray.ray.origin.y / ray.ray.direction.y);
    const area = areas.find(({ x, z, w, d }) => Math.abs(ground.x - x) < w / 2 && Math.abs(ground.z - z) < d / 2);
    if (area && camera.position.distanceTo(controls.target) >= whole() * 0.74) onPick(area.id, '', false);
  };
  let hovered: string | null = null;
  let checked = 0;
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.buttons || performance.now() - checked < 60) return;
    checked = performance.now();
    const at = hit(event);
    const id = at && 'house' in at ? at.house!.id : null;
    canvas.style.cursor = at ? 'pointer' : 'grab';
    if (id !== hovered) onHover((hovered = id));
  };
  const onLeave = () => hovered && onHover((hovered = null));
  const stop = () => ((flight = undefined), (touched = performance.now()));
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', stop, { passive: true });
  const sizes = new ResizeObserver(fit);
  sizes.observe(canvas);

  fit();
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  pose(new Vector3(0, 0, 3), whole() * (calm ? 1 : 1.3), calm ? TILT : 0.5, calm ? side() : side() - 0.5);
  frame = requestAnimationFrame(draw);

  return {
    fly,
    zoom: (by) => {
      swing.setFromVector3(camera.position.clone().sub(controls.target));
      flyTo(controls.target.clone(), clamp(swing.radius * by, controls.minDistance, controls.maxDistance), swing.phi, swing.theta, 420);
    },
    turn: (by) => {
      swing.setFromVector3(camera.position.clone().sub(controls.target));
      flyTo(controls.target.clone(), swing.radius, swing.phi, clamp(swing.theta + by, -1.15, 1.15), 520);
    },
    rest: (now) => {
      still = now;
      dirty = true;
    },
    cover: (l, b) => {
      [left, bottom] = [l, b];
      fit();
    },
    close: () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      controls.dispose();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('wheel', stop);
      scene.traverse((part) => {
        if (!(part instanceof Mesh || part instanceof Points)) return;
        part.geometry.dispose();
        for (const material of [part.material].flat()) {
          if ('map' in material) (material.map as { dispose: () => void } | null)?.dispose();
          material.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
