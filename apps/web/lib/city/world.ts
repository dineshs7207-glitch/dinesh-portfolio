import { DirectionalLight, Frustum, Group, HemisphereLight, type BufferGeometry, type Color, Mesh, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, BufferAttribute, Matrix4, Raycaster, Scene, Sphere, SphereGeometry, Vector2, Vector3, type ShaderMaterial, WebGLRenderer } from 'three';
import { readBin, readJson, shapesOf, wallsOf, type Plan, type Shape } from './files';
import { Globe, CAPITALS } from './globe';
import { HANGAR, HOLY, NATURE, POLICE, SIGNS, SMALL } from './kinds';
import { canWalk, HELI, Life, type Me } from './life';
import { orb } from './orb';
import { roomy } from './panes';
import { light, looks, shared } from './looks';
import { bridged, build, cities, cityAt, cityNames, CHUNK, dice, GRAND, heightAcross, hillAt, HOME, kindOf, lotOf, middle, mod, nearX, nearY, NX, NY, placeName, PT, RESERVOIR, roadAcross, roadUp, SPANS, styleOf, WX, WY, X0, Y0, type Block, type City, type Item, type Own, type Quarters } from './map';
import { Models } from './models';
import { Room, rooms, type RoomName } from './room';
import { screens, type Ad } from './screens';
import { Soft } from './soft';
import { beach, box, cape, cloth, disc, emitter, hills, lake, mound, panel, parasol, ramp, ring, simple, usual } from './solids';
import { colour, Stack } from './stack';
import { RUNWAYS } from './transit';
import { you } from './you';

export interface Place { id: string; name: string; note?: string; x: number; y: number; z: number; far: number; kind: 'office' | 'city' | 'spot' | 'own' | 'shop' | 'inspector'; city?: Quarters; room?: RoomName; own?: Own }
export type Mode = 'above' | 'street' | 'inside' | 'globe';
export interface Sight { mode: Mode; near: string; zoom: number; room?: RoomName; view: 'above' | 'straight'; riding?: string; city?: Quarters }
export interface Weather { sky: 'sunny' | 'rain' | 'storm' | 'snow'; clouds: number }
interface Events { sight: (sight: Sight) => void; pick: (place: Place) => void; ready: () => void; ride: (name: string) => void; loading: (part: number) => void; failed?: () => void }

const CHUNKS = [NX / CHUNK, NY / CHUNK] as const;
const SIZE = CHUNK * PT;
interface Chunk { x: number; y: number; items: Item[]; blocks: Block[]; tall: number; level: number; dx: number; dy: number }
/** The offices that belong to the owner, in New York. */
const HOUSES: [string, string, string, RoomName | undefined, number][] = [
  ['hq', 'Headquarters', 'Everything comes together here', 'hq', 230], ['yt', 'YouTube, channel one', 'Studio and editing', 'yt', 150], ['yt2', 'YouTube, channel two', 'Studio and editing', 'yt', 150], ['ig', 'Instagram', 'Pictures and reels', 'ig', 150],
  ['li', 'LinkedIn', 'Work and people', 'li', 150], ['x', 'X', 'Short and quick', 'xx', 150], ['home', 'Your home', 'Garage, laboratory, server hall', 'home', 260], ['ziva', "Ziva's home", 'She is never far', undefined, 130],
  ['clients', 'Client houses', 'One for every client', undefined, 110], ['park', 'The park', 'Dancing every evening', undefined, 100], ['school', 'The school', 'For the children of the team', undefined, 100], ['liberty', 'Statue of Liberty', 'By boat', undefined, 260], ['bridge', 'Brooklyn Bridge', 'On foot or by car', undefined, 260],
];
const smooth = (from: number, to: number, x: number) => { const t = Math.max(0, Math.min(1, (x - from) / (to - from))); return t * t * (3 - 2 * t); };

/** The city, alive. It draws itself into a canvas and tells the page what is being looked at. */
export class World {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(38, 1, 0.5, 1500);
  private readonly looks = looks();
  private readonly screens;
  private readonly boss = you();
  private readonly sun = new DirectionalLight();
  private readonly fill = new HemisphereLight();
  private readonly soft = new Soft();
  private readonly ziva = orb();
  private readonly gone = new AbortController();
  private readonly ground = new Group();
  private readonly fixed = new Map<string, Mesh>();
  private readonly stacks = new Map<string, Stack>();
  private readonly walls: Partial<Record<string, (x: number, y: number) => boolean>> = {};
  private readonly fetched = new Set<string>();
  private readonly labels = new Map<string, HTMLButtonElement>();
  private readonly tablet: boolean;
  private plan?: Plan;
  private city: Record<string, Shape> = {};
  private models?: Models;
  private globe?: Globe;
  /** How high the houses on a block are. */
  private readonly tops = new Map<string, number>();
  /** The guards and the dark cars. */
  convoy = true;
  private quarters = new Map<string, Shape>();
  private life?: Life;
  private room?: Room;
  private chunks: Chunk[] = [];
  private places: Place[] = [];
  private own: Own[] = [];
  private drops?: Points;
  private weather: Weather = { sky: 'sunny', clouds: 0.2 };
  private frame = 0;
  private last = 0;
  private time = 0;
  private slow = 0;
  private quality = 1;
  private signature = '';
  /** A finer shape has come in. */
  private fresh = false;
  private shadowAt = new Vector3(1e9, 0, 0);
  private lit = 0;
  private busy = 0;

  mode: Mode = 'above';
  /** Where one looks at, from how far, from which side. */
  private readonly eye = { x: 1.5, y: 14, z: 0, far: 175, side: -0.18, up: 0.4 };
  private readonly aim = { x: 1.5, y: 14, far: 122, side: -0.18, up: 0.2 };
  private readonly walker = { x: -6.5, y: -20, z: 0, look: 0, tilt: 0.04, step: 0, speed: 0, riding: undefined as string | undefined, landing: undefined as [number, number] | undefined, lean: 0, nose: 0, climb: 0, go: undefined as { x: number; y: number } | undefined };
  private readonly keys = new Set<string>();
  readonly stick = { x: 0, y: 0 };
  /** Up or down, for whoever flies. */
  lift = 0;
  private flight?: { from: { x: number; y: number; far: number; side: number; up: number }; to: { x: number; y: number; far: number; side: number; up: number }; at: number; long: number; then?: () => void };
  private touched = 0;
  private said = '';
  /** For looking at one hour of the day. */
  hour?: number;
  still = false;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly signs: HTMLElement, private readonly events: Events) {
    this.tablet = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
    this.screens = screens(this.tablet ? 1.25 : 2);
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.info.autoReset = false;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.tablet ? 1536 : 2560);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 5;
    this.sun.shadow.intensity = 0.8;
    this.scene.add(this.sun, this.sun.target, this.fill, this.ground);
    const dome = new Mesh(new SphereGeometry(10, 32, 20), this.looks.sky);
    dome.frustumCulled = false;
    dome.renderOrder = -2;
    this.scene.add(dome, this.ziva, this.boss.all);
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.controls();
    this.resize();
    new ResizeObserver(this.resize).observe(canvas.parentElement!);
    canvas.addEventListener('webglcontextlost', () => this.events.failed?.(), { signal: this.gone.signal });
    this.load().catch(() => this.gone.signal.aborted || this.events.failed?.());
  }

  /* Getting everything here, the nearest first */

  private async load() {
    const { signal } = this.gone;
    const steps = 4;
    let done = 0;
    const count = <T,>(work: Promise<T>) => work.then((value) => (this.events.loading(++done / steps), value));
    const [plan, city, cast, wall] = await Promise.all([count(readJson<Plan>('world', signal)), count(readBin('city', signal)), count(readBin('cast', signal)), count(wallsOf('city', [-93, -43, 106, 145], signal).catch(() => undefined))]);
    if (signal.aborted) return;
    this.plan = plan;
    this.city = shapesOf(city, plan.city.shapes);
    this.models = new Models(shapesOf(cast, plan.cast, true), plan.near, signal, () => (this.fresh = true));
    this.city.lamp = box(0.34, 0.34, 0.34, 3);
    this.city.crate = CRATE();
    this.city.stick = box(0.12, 2.3, 0.12);
    this.city.cloth = cloth();
    this.walls.newyork = wall;
    this.life = new Life(this.scene, this.looks, this.city, this.models, this.tablet ? { cars: 200, people: 280, sharp: 9 } : { cars: 460, people: 800, sharp: 15 }, this.screens.cloth);
    for (const name of cityNames) this.life.spots[name] = plan.quarters[name].spots;
    this.settle();
    this.still3d();
    this.renderer.setAnimationLoop(this.draw);
    this.events.ready();
  }
  private async fetch(name: string, index: Plan['cast'], key: string) {
    if (this.fetched.has(name) || this.busy > 1) return;
    this.fetched.add(name);
    this.busy++;
    try {
      const shapes = shapesOf(await readBin(name, this.gone.signal), index);
      if (this.gone.signal.aborted) return;
      for (const [part, shape] of Object.entries(shapes)) this.quarters.set(`${key}${part}`, shape);
      this.signature = '';
    } catch {
      setTimeout(() => this.fetched.delete(name), 8000);
    } finally {
      this.busy--;
    }
  }
  /** Lays out the blocks. Again whenever a new office opens. */
  private settle() {
    if (!this.plan) return;
    this.chunks = [];
    for (let b = 0; b < CHUNKS[1]; b++) for (let a = 0; a < CHUNKS[0]; a++) this.chunks.push({ x: X0 + (a + 0.5) * SIZE, y: Y0 + (b + 0.5) * SIZE, items: [], blocks: [], tall: 12, level: 0, dx: 0, dy: 0 });
    for (const block of build(this.plan, this.own)) {
      const chunk = this.chunks[Math.floor(block.i / CHUNK) + Math.floor(block.j / CHUNK) * CHUNKS[0]];
      chunk.blocks.push(block);
      chunk.items.push(...(block.kind === 'wild' ? block.items.flatMap((item) => { if (item.firm) return [item]; const z = hillAt(item.x, item.y); return z > 0 && z < 15 ? [{ ...item, z: z + 0.1 }] : []; }) : block.items));
    }
    this.places = [
      ...HOUSES.map(([id, name, note, room, far]): Place => { const [x, y, z] = id === 'home' ? [HOME.x, HOME.y, 41] : this.plan!.city.places[id]; return { id, name, note, room, x, y, z: z + 2.5, far, kind: room ? 'office' : 'spot' }; }),
      ...cityNames.map((id): Place => ({ id, name: cities[id].name, note: cities[id].country, x: cities[id].x, y: cities[id].y, z: Math.min(46, this.plan!.quarters[id].top * GRAND) + 7, far: 640, kind: 'city' })),
      { id: 'newyork', name: 'New York', note: 'Your headquarters', x: 6.5, y: 70, z: 48, far: 640, kind: 'city' },
      { id: 'dam', name: 'The dam', note: 'Reservoir and snowy hills', x: 6.5, y: 409.5 + RESERVOIR.dam, z: 22, far: 500, kind: 'city' },
      ...NATURE.map(([shape, name, note, i]): Place => ({ id: shape, name, note, x: X0 + i * PT, y: Y0 + 37.5 * PT, z: 11, far: 330, kind: 'spot' })),
      { id: 'you', name: 'You', note: 'In the middle of everything', x: HOME.x, y: HOME.y - 0.1, z: 76, far: 520, kind: 'spot' },
      { id: 'base', name: 'Your base', note: 'Army, navy and air force', x: 6.5, y: Y0 + 23 * PT, z: 13, far: 420, kind: 'spot' },
      { id: 'port', name: 'The port', note: 'Containers in and out', x: X0 + 25.4 * PT, y: Y0 + 5.5 * PT, z: 13, far: 330, kind: 'spot' },
      { id: 'port-east', name: 'Oil port', note: 'Tankers', x: X0 + 40.4 * PT, y: Y0 + 5.5 * PT, z: 13, far: 260, kind: 'spot' },
      { id: 'beach', name: 'Pacific beach', note: 'Sand, sea and lifeguards', x: X0 + 13 * PT - 3, y: Y0 + 18.5 * PT, z: 6, far: 220, kind: 'spot' },
      ...(['newyork', ...cityNames] as Quarters[]).map((city): Place => ({ id: `inspector-${city}`, name: `${POLICE[city].inspector}, inspector`, note: placeName(city), x: 0, y: 0, z: 3, far: 74, kind: 'inspector', city })),
      { id: 'airport', name: 'Your hangar', note: 'Jets, airliners and a helicopter', x: RUNWAYS[0].x, y: RUNWAYS[0].y, z: 7, far: 260, kind: 'spot' },
      ...this.chunks.flatMap(({ items }) => items.flatMap(({ shape, x, y, size }): Place[] => (SIGNS[shape] ?? HOLY[shape]?.[0] ? [{ id: `${shape}-${Math.round(x)}-${Math.round(y)}`, name: SIGNS[shape] ?? HOLY[shape][0], note: HOLY[shape]?.[1], x, y, z: (this.models!.shape(`${shape}.f`)?.geometry.boundingSphere?.center.y ?? 2) * 2 * size + 0.8, far: 46, kind: 'shop' }] : []))),
      ...this.own.map((own): Place => { const [x, y] = middle(...lotOf(own)); return { id: `own-${own.id}`, name: own.name, note: `${own.kind} in ${placeName(own.quarter)}`, x, y, z: 27, far: 330, kind: 'own', own, room: roomFor(own.kind) }; }),
    ];
    this.tops.clear();
    this.props.clear();
    const { shapes } = this.plan.city;
    for (const chunk of this.chunks) for (const { shape, x, y, z, tall } of chunk.items) {
      const key = this.block(x, y);
      const r = PROPS[shape] ?? (shape >= 'T33' && shape < 'T37' ? 0.15 : 0);
      if (r) { const list = this.props.get(key); if (list) list.push([x, y, r]); else this.props.set(key, [[x, y, r]]); }
      const free = this.models?.shape(`${shape}.f`)?.geometry.boundingSphere;
      const top = z + tall * (shapes[shape] ? shapes[shape].mid[1] + shapes[shape].k : free ? free.center.y * 2 : 1);
      this.tops.set(key, Math.max(this.tops.get(key) ?? 0, top));
    }
    this.signature = '';
    this.sign();
  }
  private block(x: number, y: number) {
    return `${mod(Math.floor((x - X0) / PT), NX)},${mod(Math.floor((y - Y0) / PT), NY)}`;
  }
  /** Whether something small stands in the way: a cart, a shelter, a tree. */
  private bumps(x: number, y: number, room = 0.35) {
    return (this.props.get(this.block(x, y)) ?? []).some(([px, py, r]) => Math.hypot(nearX(px, x) - x, nearY(py, y) - y) < r + room);
  }
  private readonly props = new Map<string, [number, number, number][]>();
  /** What one would land on here: the street, a hill, or a roof. */
  private floor(x: number, y: number) {
    const [hx, hy] = [nearX(HOME.x, x) - 6.1 * HOME.size, nearY(HOME.y, y) - 0.6 * HOME.size];
    if (Math.hypot(hx - x, hy - y) < 1.9) return DECK;
    const [i, j] = [Math.floor((x - X0) / PT), Math.floor((y - Y0) / PT)];
    const kind = kindOf(i, j);
    if (kind === 'water') return -1.1;
    if (kind === 'wild') return Math.max(0.1, hillAt(x, y) + 0.1);
    if (canWalk(x, y, this.walls)) return 0.25;
    const { city } = cityAt(i, j);
    if (kind === 'pad' && city && city !== 'newyork') return Math.min(46, this.plan!.quarters[city].top * GRAND) + 1;
    return Math.max(this.tops.get(this.block(x, y)) ?? 6, kind === 'newyork' && Math.abs(i - 32) < 4 && Math.abs(j - 10) < 4 && !(i === HOME.i && j === HOME.j) ? 19 : 0) + 0.6;
  }
  setOwn(own: Own[]) {
    this.own = own;
    this.settle();
  }
  setAds(ads: Ad[]) {
    this.screens.paint(ads);
  }
  setWeather(weather: Weather) {
    this.weather = weather;
  }
  get list() {
    return this.places;
  }

  private add(name: string, geometry: BufferGeometry, material = this.looks.plain as Mesh['material'], shadow = true) {
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.visible = false;
    this.fixed.set(name, mesh);
    this.ground.add(mesh);
    return mesh;
  }
  private lay(name: string, shape: Pick<Shape, 'mid' | 'k'>, x: number, y: number, z: number, size: number, reach: number) {
    const mesh = this.fixed.get(name);
    if (!mesh) return;
    const nx = nearX(x, this.eye.x);
    const ny = nearY(y, this.eye.y);
    mesh.visible = Math.hypot(nx - this.eye.x, ny - this.eye.y) < reach;
    if (!mesh.visible) return;
    mesh.matrix.makeScale(size * shape.k, size * shape.k, size * shape.k).setPosition(nx + shape.mid[0] * size, z + shape.mid[1] * size, -ny + shape.mid[2] * size);
    mesh.matrixWorld.copy(mesh.matrix);
  }
  /** What stands still and exists once. */
  private still3d() {
    this.add('city', this.city.city.geometry);
    this.add('city~', this.city['city~'].geometry, this.looks.clear, false);
    this.add('dash', this.city.dash.geometry, this.looks.plain, false);
    this.add('hills', hills(this.tablet ? 0.7 : 1).geometry);
    this.add('lake', lake(), this.looks.water, false).receiveShadow = false;
    const sea = this.add('sea', new PlaneGeometry(1300, 1300, 60, 60).rotateX(-Math.PI / 2), this.looks.water, false);
    sea.receiveShadow = false;
    const many = this.tablet ? 1400 : 3200;
    const spots = new Float32Array(many * 3).map(() => Math.random() - 0.5);
    const drops = new PlaneGeometry(1, 1);
    drops.setAttribute('position', new BufferAttribute(spots, 3));
    drops.setIndex(null);
    this.drops = new Points(drops, new PointsMaterial({ color: '#eaf4ff', size: 0.16, transparent: true, opacity: 0.75, depthWrite: false }));
    this.drops.frustumCulled = false;
    this.drops.visible = false;
    this.scene.add(this.drops);
  }

  /* Standing things: only what is in sight, and in as much detail as can be seen */

  private stack(name: string) {
    let stack = this.stacks.get(name);
    if (!stack) {
      const tower = /^T(0[2-9]|1\d|2[0-7])/.test(name);
      const shade = name.endsWith('!');
      const free = this.models?.shape(name);
      const shape = free ?? (shade ? this.city[name.slice(0, -1)] : this.city[name] ?? SOLIDS[name]?.() ?? simple(name.slice(0, -1), this.city[name.slice(0, -1)]));
      this.stacks.set(name, (stack = new Stack(this.ground, shape, name === 'screen' ? this.screens.material : name === 'holo' ? this.screens.holo : shade ? this.looks.shade : tower ? this.looks.tower : this.looks.plain, 48, false, shade || (!tower && !['road', 'mark', 'T37', 'T00', 'T01', 'screen', 'holo', 'track', 'beach', 'cape', 'slab', 'ramp'].includes(name)))));
    }
    return stack;
  }
  private readonly frustum = new Frustum();
  private readonly view = new Matrix4();
  private readonly ball = new Sphere();
  private fill3d(force = false) {
    const { eye } = this;
    const haze = shared.uHaze.value.y;
    const reach = (this.tablet ? 0.72 : 1) * this.quality;
    const near = this.mode === 'street' ? 62 * reach : 88 * reach;
    const mid = 210 * reach;
    this.view.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.view);
    const cam = this.camera.position;
    let signature = '';
    for (const chunk of this.chunks) {
      const x = nearX(chunk.x, eye.x);
      const y = nearY(chunk.y, eye.y);
      const off = Math.hypot(x - cam.x, -y - cam.z);
      const bent = ((x - eye.x) ** 2 + (y - eye.y) ** 2) * shared.uBend.value;
      this.ball.center.set(x, 8 - bent, -y);
      this.ball.radius = 40;
      // What throws a shadow into the picture stays, even when it is just outside.
      const seen = off - 30 < haze && (this.frustum.intersectsSphere(this.ball) || off < 45);
      const close = Math.hypot(off, cam.y * 0.8) - 24;
      const level = !seen ? 0 : close < near ? 3 : close < mid ? 2 : 1;
      chunk.level = level;
      chunk.dx = x - chunk.x;
      chunk.dy = y - chunk.y;
      signature += level;
      if (seen) signature += `${chunk.dx},${chunk.dy};`;
    }
    if (signature === this.signature && !force && !(this.fresh && this.frame % 24 === 0)) return;
    this.fresh = false;
    this.signature = signature;
    this.stacks.forEach((stack) => stack.clear());
    const road = colour('#b9b1e6');
    const mark = colour('#ffffff');
    for (const chunk of this.chunks) {
      if (!chunk.level) continue;
      for (const { i, j, kind } of chunk.blocks) {
        if (kind === 'water' || kind === 'wild') continue;
        const [x, y] = middle(i, j);
        if (kind === 'field') this.stack('grass').add(x + chunk.dx, y + chunk.dy, -2.47, 0, 1, 1, colour('#c4e8cc'));
        else this.stack('road').add(x + chunk.dx, y + chunk.dy, kind === 'pad' ? -2.44 : kind === 'newyork' ? -2.46 : -2.4, 0, 1, 1, road);
      }
      if (chunk.level > 1) for (const { i, j } of chunk.blocks) {
        const [x, y] = [X0 + i * PT + chunk.dx, Y0 + j * PT + chunk.dy];
        const ours = kindOf(i, j) === 'newyork' || kindOf(i - 1, j) === 'newyork' && kindOf(i, j - 1) === 'newyork';
        if (ours) continue;
        if (roadUp(i, j)) for (let n = 0; n < 4; n++) this.stack('mark').add(x, y + 2.9 + n * 2.4, 0.2, Math.PI / 2, 1, 1, mark);
        if (roadAcross(i, j) && !bridged(i, j)) for (let n = 0; n < 4; n++) this.stack('mark').add(x + 2.9 + n * 2.4, y, 0.2, 0, 1, 1, mark);
        if (chunk.level > 2 && roadUp(i, j) && roadAcross(i, j)) for (let n = 0; n < 5; n++) {
          this.stack('mark').add(x - 1.2 + n * 0.6, y + 2.05, 0.2, Math.PI / 2, 0.72, 1, mark);
          this.stack('mark').add(x + 2.05, y - 1.2 + n * 0.6, 0.2, 0, 0.72, 1, mark);
        }
      }
      for (const { shape, x, y, z, turn, size, tall, paint } of chunk.items) {
        const small = shape > 'T32' && shape < 'T37';
        let name = shape;
        if (this.models!.has(shape)) {
          const tiny = SMALL.has(shape);
          if (tiny && chunk.level < 2) continue;
          const off = Math.hypot(x + chunk.dx - cam.x, y + chunk.dy + cam.z, cam.y);
          this.stack(this.models!.name(shape, tiny ? (off < 26 ? 2 : 1) : off < (shape === 'home' ? 110 : 34) ? 3 : off < (this.tablet ? 110 : 190) * this.quality ? 2 : 1)).add(x + chunk.dx, y + chunk.dy, z, turn, size, tall);
          continue;
        }
        if (chunk.level < 3) {
          if (shape === 'T37' || TINY.has(shape)) continue;
          if (small && chunk.level < 2 && (x * 7 + y * 3) % 3 > 1) continue;
          const wanted = `${shape}${chunk.level === 2 ? 'f' : 'g'}`;
          if (this.city[wanted]) name = wanted; else if ((chunk.level < 2 || shape < 'T28' || shape > 'T32') && /^T(0[01]|2[89]|3[0-6])$/.test(shape)) name = `${shape}~`;
        }
        this.stack(name).add(x + chunk.dx, y + chunk.dy, z, turn, size, tall, paint ? (small ? leaf(paint, shape, this.city[shape]) : colour(paint)) : undefined);
        // A plain copy throws the shadow, whatever the house itself looks like.
        if (chunk.level > 1 && this.city[`${shape}g`]) this.stack(`${shape}g!`).add(x + chunk.dx, y + chunk.dy, z, turn, size, tall);
      }
    }
    this.extras();
    this.stacks.forEach((stack) => stack.done());
    this.shadowAt.x = 1e9;
  }
  /** The island with the runway, the bridges over the rivers, the dam. */
  private extras() {
    const at = (name: string, x: number, y: number, z: number, turn: number, size: number, tall: number, tint: string) => {
      const nx = nearX(x, this.eye.x);
      const ny = nearY(y, this.eye.y);
      if (Math.hypot(nx - this.eye.x, ny - this.eye.y) < 440) this.stack(name).add(nx, ny, z, turn, size, tall, colour(tint));
    };
    for (let n = 0; n < 6; n++) at('strip', 51 + n * 13, -112, 0.12, 0, 1, 1, '#a59ddb');
    for (let n = 0; n < 12; n++) at('mark', 48 + n * 6.4, -112, 0.24, 0, 1.6, 1, '#ffffff');
    for (let n = 0; n < 4; n++) { at('hall', 62 + n * 13, -127, 0.2, 0, 1, 1, ['#f7f2fd', '#fbe6cc', '#e6def8', '#fbd9e2'][n]); at('hall', 62 + n * 13, -127, 3.2, 0, 0.86, 0.55, '#b9cdf6'); }
    // Where the planes stand is concrete, and the great bridge ends in a circle with a street to the city.
    for (let n = 0; n < 6; n++) for (const y of [-104.5, -119]) at('slab', 52 + n * 13, y, 0.045, 0, 1, 1, '#d6cfec');
    at('disc', 110.5, -101.4, 0.05, 0, 1, 1, '#b9b1e6');
    at('disc', 110.5, -101.4, 0.09, 0, 0.42, 1, '#c4e8cc');
    for (const x of [115.5, 119.5]) at('strip', x, -101.4, 0.13, 0, 0.7, 1, '#b9b1e6');
    at('post', 113, -122, 0.2, 0, 1.5, 13, '#ffffff');
    at('hall', 113, -122, 12, 0, 0.42, 0.9, '#b9cdf6');
    for (const span of SPANS) for (const line of span.lines) {
      const [river, y] = [X0 + span.x * PT, Y0 + line * PT];
      const tone = span.x === 12 ? '#ff9d84' : '#9c8fe0';
      for (const turn of [0, Math.PI]) at('ramp', river, y, 0, turn, 1, 1, '#b9b1e6');
      for (let n = 0; n < 3; n++) at('deck', river + (n - 1) * 5.6, y, 1.7, 0, 1, 1, '#c3bbee');
      for (const side of [-1, 1]) for (const end of [-1, 1]) { at('post', river + end * 6.4, y + side * 2.3, -2, 0, 1, 15, tone); at('post', river + end * 6.4, y + side * 2.3, 13, 0, 1.3, 0.6, '#ffffff'); }
      for (const end of [-1, 1]) at('beam', river + end * 6.4, y, 10.6, 0, 1, 1, tone);
      for (const side of [-1, 1]) for (let n = 0; n < 15; n++) { const u = (n - 7) / 7; const far = Math.abs(u * 14.5); at('post', river + u * 14.5, y + side * 2.3, 2.1, 0, 0.16, Math.max(0.6, far < 6.4 ? 5 + (far / 6.4) ** 2 * 5.6 : 10.6 * (1 - (far - 6.4) / 9)), '#ffffff'); }
    }
    // The band of running letters around the headquarters.
    {
      const [hx, hy] = this.plan!.city.places.hq;
      for (let n = 0; n < 4; n++) { const turn = (n * Math.PI) / 2; at('screen', hx + Math.sin(turn) * 4.75, hy - Math.cos(turn) * 4.75, 5.4, turn, 9.4, 1.05, '#ffffff'); }
    }
    // An arch of concrete, with three falls of water.
    const { dam, level } = RESERVOIR;
    for (let n = -13; n <= 13; n++) {
      const u = n / 13;
      const [x, y] = [6.5 + u * 50, 409.5 + dam - 5 * Math.cos((u * Math.PI) / 2)];
      const turn = 0.156 * Math.sin((u * Math.PI) / 2);
      at('wall', x, y, 0, turn, 1, level + 2.2, n % 2 ? '#f3eefc' : '#e4dcf7');
      at('wall', x, y, level + 2.2, turn, 1.02, 0.5, '#ffffff');
      if (Math.abs(n) === 5 || n === 0) for (let m = 0; m < 2; m++) at('fall', x, y - 1.5 - m * 0.5, 0, turn, 1 - m * 0.3, level + 1 - m * 2, m ? '#ffffff' : '#a8ecff');
    }
  }

  /* Light */

  private shine() {
    const now = new Date();
    const real = now.getHours() + now.getMinutes() / 60;
    // A whole day in twelve minutes, if wanted, starting from what time it is now.
    if (this.quick && !this.still) this.ran += (this.frameTook * 24) / 720;
    const hour = this.hour ?? mod(real + this.ran, 24);
    this.clock = hour;
    const grey = this.weather.sky === 'sunny' ? Math.max(0, this.weather.clouds - 0.55) * 0.7 : 1;
    const { low, high, sun, colour: warm, strength, day, fill } = light(hour, grey);
    shared.uSky.value.copy(low);
    shared.uTop.value.copy(high);
    shared.uNight.value = 1 - day;
    shared.uSun.value.copy(sun);
    shared.uGlow.value.copy(warm).multiplyScalar(0.25 + 0.75 * day);
    this.sun.color.copy(warm);
    this.sun.intensity = strength;
    this.fill.color.copy(high).lerp(colour('#ffffff'), 0.62);
    this.fill.groundColor.copy(low).lerp(colour('#8f7be8'), 0.45);
    this.fill.intensity = fill * 1.25;
    return { hour, grey };
  }
  private shadows() {
    const { eye } = this;
    const wide = this.mode === 'street' ? (this.walker.riding ? 46 : 32) : Math.max(17, Math.min(165, eye.far * 0.95));
    const { x, y } = this.mode === 'street' ? this.walker : eye;
    if (Math.hypot(this.shadowAt.x - x, this.shadowAt.y - y) < wide * 0.16 && Math.abs(this.shadowAt.z - wide) < wide * 0.2 && this.time - this.lit < (this.quick ? 1.6 : 40)) return;
    this.shadowAt.set(x, y, wide);
    this.lit = this.time;
    const { camera } = this.sun.shadow;
    camera.left = camera.bottom = -wide;
    camera.right = camera.top = wide;
    camera.near = 1;
    camera.far = 420;
    camera.updateProjectionMatrix();
    // Whole steps of the shadow's own grid, so that its edges don't crawl.
    this.sun.target.position.set(x, 0, -y);
    this.sun.position.copy(this.sun.target.position).addScaledVector(shared.uSun.value, 200);
    this.sun.target.updateMatrixWorld();
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** The day runs by in minutes. */
  quick = false;
  private ran = 0;
  private frameTook = 0;
  clock = 12;
  realTime() { this.quick = false; this.ran = 0; this.shadowAt.x = 1e9; }

  /* One picture after the other */

  private readonly draw = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.pace(now - this.last);
    this.frameTook = dt;
    this.last = now;
    if (!this.still) this.time += dt;
    shared.uTime.value = this.time;
    this.renderer.info.reset();
    const { hour, grey } = this.shine();
    if (this.mode === 'inside' && this.room) {
      this.room.draw(this.renderer, this.soft, dt, this.time, this.keys, this.stick, innerWidth / Math.max(1, innerHeight));
      this.point();
      return;
    }
    if (this.mode === 'globe' && this.globe) {
      this.globe.draw(this.renderer, dt, this.time, this.still);
      this.tell();
      return;
    }
    this.steer(dt);
    shared.uAt.value.set(this.eye.x, -this.eye.y);
    const street = this.mode === 'street';
    const end = street ? 230 + Math.max(0, this.walker.z) * 6 : Math.min(this.eye.far + 285, 620);
    shared.uHaze.value.set(end * (this.weather.sky === 'sunny' ? 0.36 : 0.14), end * (this.weather.sky === 'sunny' ? 1 : 0.8));
    this.frame++;
    if (this.frame % (street ? 6 : 4) === 0 || !this.signature) this.fill3d();
    this.stay();
    this.frustum.setFromProjectionMatrix(this.view.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    const eye = street ? { x: this.walker.x, y: this.walker.y, far: 120, high: Math.max(0, this.camera.position.y - 1), me: this.me, sees: this.sees } : { x: this.eye.x, y: this.eye.y, far: Math.max(70, Math.min(170, this.eye.far * 0.95)), high: this.eye.far, sees: this.sees };
    this.life?.move(this.still ? 0 : dt, this.time, { ...eye, hour, weekend: [0, 5, 6].includes(new Date().getDay()), crowd: (this.weather.sky === 'sunny' ? 1 : 0.45) * (this.eye.far > 190 && !street ? 0 : 1) * this.quality }, grey);
    this.rain(dt);
    this.shadows();
    this.soft.render(this.renderer, this.scene, this.camera, shared.uNight.value, street ? 0.15 : 0.6);
    this.point();
  };
  private readonly sees = (x: number, y: number, z: number, wide = 2.4) => {
    const { ball, eye, camera, walker } = this;
    ball.center.set(x, z + 0.8 - ((x - eye.x) ** 2 + (y - eye.y) ** 2) * shared.uBend.value, -y);
    // Nobody stands right in front of the camera.
    if (this.mode === 'street' && ball.center.distanceToSquared(camera.position) < (walker.riding ? 7 : 1.1)) return false;
    ball.radius = wide;
    return this.frustum.intersectsSphere(ball);
  };
  private get me(): Me {
    const { x, y, z, look, speed, riding, lean, nose } = this.walker;
    return { x, y, z, look, speed, riding, lean, nose, convoy: this.convoy, big: riding && AIR.has(riding) ? (riding === HELI ? 1 : 1.7) : 1 };
  }
  /** Keeps it smooth: a device that can't follow gets a picture with less in it. */
  private pace(took: number) {
    if (document.hidden || took > 400 || took <= 0) return;
    this.slow = this.slow * 0.96 + took * 0.04;
    if (++this.touched < 90) return;
    this.touched = 0;
    const before = this.quality;
    if (this.slow > 27) this.quality = Math.max(0.5, this.quality - 0.12);
    else if (this.slow < 18.5) this.quality = Math.min(1, this.quality + 0.04);
    if (Math.abs(before - this.quality) > 0.001) { this.signature = ''; this.resize(); }
  }
  /** The parts that exist once go wherever the nearest copy of them would be. */
  private stay() {
    const far = shared.uHaze.value.y + 160;
    if (!this.plan) return;
    this.lay('city', this.city.city, 0, 0, 0, 1, 420);
    this.lay('city~', this.city['city~'], 0, 0, 0, 1, 260);
    this.lay('dash', this.city.dash, 0, 0, 0, 1, 260);
    this.lay('hills', ONE, 6.5, 409.5, 0, 1, far);
    this.lay('lake', ONE, 6.5, 409.5, RESERVOIR.level, 1, far);
    const [zx, zy] = this.plan.city.places.ziva;
    this.ziva.position.set(nearX(zx, this.eye.x), 3, -nearY(zy, this.eye.y));
    this.ziva.scale.setScalar(2.35);
    this.ziva.updateMatrixWorld();
    this.ziva.visible = Math.hypot(this.ziva.position.x - this.eye.x, -this.ziva.position.z - this.eye.y) < 260;
    {
      const { all, uniforms } = this.boss;
      const [bx, by] = [nearX(HOME.x, this.eye.x), nearY(HOME.y, this.eye.y)];
      all.position.set(bx, 45, -by);
      all.scale.setScalar(30);
      // It turns to whoever looks at it.
      const cam = this.camera.position;
      all.rotation.y = Math.atan2(cam.x - bx, cam.z + by) + Math.sin(this.time * 0.25) * 0.12;
      all.updateMatrixWorld();
      all.visible = Math.hypot(bx - this.eye.x, by - this.eye.y) < shared.uHaze.value.y;
      uniforms.size.value = (this.ziva.material as ShaderMaterial).uniforms.size.value * 5;
    }
    const sea = this.fixed.get('sea')!;
    sea.visible = true;
    sea.matrix.makeTranslation(this.eye.x, -1.25, -this.eye.y);
    sea.matrixWorld.copy(sea.matrix);
    const waiting: [number, City][] = [];
    for (const name of cityNames) {
      const { x, y } = cities[name];
      const off = Math.hypot(nearX(x, this.eye.x) - this.eye.x, nearY(y, this.eye.y) - this.eye.y);
      waiting.push([off, name]);
      const sharp = this.quarters.has(`${name}+q`) && (this.mode === 'street' || this.eye.far < 210) && off < 150 + this.eye.far * 0.4;
      for (const [part, look] of [['q', this.looks.plain], ['q~', this.looks.clear]] as const) for (const kind of ['+', '-']) {
        const key = `${name}${kind}${part}`;
        const shape = this.quarters.get(key);
        if (!shape) continue;
        if (!this.fixed.has(key)) this.add(key, shape.geometry, look, part === 'q');
        if ((kind === '+') === sharp) this.lay(key, shape, x, y, 0.12, GRAND, far);
        else this.fixed.get(key)!.visible = false;
      }
    }
    waiting.sort((a, b) => a[0] - b[0]);
    const { quarters } = this.plan;
    const next = waiting.find(([off, name]) => off < 150 && !this.fetched.has(name) && this.fetched.has(`${name}-far`)) ?? waiting.find(([, name]) => !this.fetched.has(`${name}-far`));
    if (next) {
      const [, name] = next;
      if (this.fetched.has(`${name}-far`)) {
        void this.fetch(name, quarters[name].full, `${name}+`);
        void wallsOf(name, [-31, -31, 31, 31], this.gone.signal).then((wall) => (this.walls[name] = wall), () => undefined);
      } else void this.fetch(`${name}-far`, quarters[name].lite, `${name}-`);
    }
  }
  private rain(dt: number) {
    if (!this.drops) return;
    const wet = this.weather.sky !== 'sunny';
    this.drops.visible = wet;
    if (!wet) return;
    const snow = this.weather.sky === 'snow';
    const spots = this.drops.geometry.attributes.position as BufferAttribute;
    for (let n = 0; n < spots.count; n++) {
      const y = spots.getY(n) - dt * (snow ? 0.12 : 1.1);
      spots.setY(n, y < -0.5 ? y + 1 : y);
      if (snow) spots.setX(n, spots.getX(n) + Math.sin(this.time + n) * dt * 0.02);
    }
    spots.needsUpdate = true;
    const size = this.mode === 'street' ? 40 : Math.max(50, this.eye.far);
    this.drops.scale.set(size * 1.6, size, size * 1.6);
    this.drops.position.copy(this.mode === 'street' ? this.camera.position : new Vector3(this.eye.x, size * 0.45, -this.eye.y));
    (this.drops.material as PointsMaterial).size = (snow ? 0.0042 : 0.0026) * size;
  }

  /* Moving around */

  private steer(dt: number) {
    const { eye, aim, walker, camera, keys, stick } = this;
    if (this.flight) {
      const { from, to, at, long, then } = this.flight;
      const t = Math.min(1, (performance.now() - at) / long);
      const s = t * t * t * (t * (6 * t - 15) + 10);
      const hop = Math.min(170, Math.hypot(to.x - from.x, to.y - from.y) * 0.5) * Math.sin(Math.PI * s);
      aim.x = from.x + (to.x - from.x) * s;
      aim.y = from.y + (to.y - from.y) * s;
      aim.far = from.far + (to.far - from.far) * s + hop;
      aim.side = from.side + (to.side - from.side) * s;
      aim.up = from.up + (to.up - from.up) * s;
      Object.assign(eye, { x: aim.x, y: aim.y, far: aim.far, side: aim.side, up: aim.up });
      if (t === 1) { this.flight = undefined; then?.(); }
    }
    const ahead = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) + stick.y;
    const aside = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0) + stick.x;
    const spin = (keys.has('arrowright') || keys.has('e') ? 1 : 0) - (keys.has('arrowleft') || keys.has('q') ? 1 : 0);
    if (this.mode === 'street' && walker.riding) return this.ride(dt, ahead, aside || spin);
    if (this.mode === 'street') {
      walker.look += spin * dt * 1.9;
      let [mx, my] = [Math.sin(walker.look) * ahead + Math.cos(walker.look) * aside, Math.cos(walker.look) * ahead - Math.sin(walker.look) * aside];
      if (ahead || aside) walker.go = undefined;
      if (walker.go) {
        const [gx, gy] = [walker.go.x - walker.x, walker.go.y - walker.y];
        const left = Math.hypot(gx, gy);
        if (left < 0.4) walker.go = undefined; else [mx, my] = [gx / left, gy / left];
      }
      const long = Math.hypot(mx, my);
      const speed = long ? (keys.has('shift') ? 9 : 4.6) * Math.min(1, long) : 0;
      walker.speed += (speed - walker.speed) * Math.min(1, dt * 9);
      if (long) {
        const step = walker.speed * dt;
        const [tx, ty] = [walker.x + (mx / long) * step, walker.y + (my / long) * step];
        const walls = this.walls;
        const [px, py] = [walker.x, walker.y];
        const free = (x: number, y: number) => canWalk(x, y, walls) && !this.bumps(x, y);
        const stuck = !free(px, py);
        if (stuck || free(tx, ty)) { walker.x = tx; walker.y = ty; }
        else if (free(tx, py)) walker.x = tx;
        else if (free(px, ty)) walker.y = ty;
        else walker.go = undefined;
      }
      walker.step += walker.speed * dt * 2.3;
      this.home(walker);
      const lane = Math.round((walker.y - Y0) / PT);
      const height = 1.42 + Math.max(0, hillAt(walker.x, walker.y), Math.abs(walker.y - Y0 - lane * PT) < 2.1 ? heightAcross(walker.x, lane) : 0) + Math.sin(walker.step * 2) * 0.02 * Math.min(1, walker.speed / 4);
      eye.x = walker.x;
      eye.y = walker.y;
      shared.uBend.value += (0.00032 - shared.uBend.value) * Math.min(1, dt * 3);
      camera.position.lerp(new Vector3(walker.x, height, -walker.y), 1 - Math.exp(-dt * 14));
      const look = new Vector3(Math.sin(walker.look) * Math.cos(walker.tilt), Math.sin(walker.tilt), -Math.cos(walker.look) * Math.cos(walker.tilt)).add(camera.position);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      return;
    }
    if (ahead || aside || spin) {
      const speed = aim.far * 0.75 * dt;
      this.pan(aside * speed, ahead * speed);
      aim.side += spin * dt * 1.2;
      this.flight = undefined;
    }
    const ease = 1 - Math.exp(-dt * 9);
    for (const key of ['x', 'y', 'far', 'side', 'up'] as const) eye[key] += (aim[key] - eye[key]) * ease;
    this.home(aim);
    this.home(eye, aim);
    // The further away, the rounder the world.
    shared.uBend.value += ((0.00034 + smooth(60, 330, eye.far) * 0.00034) - shared.uBend.value) * Math.min(1, dt * 5);
    const flat = Math.cos(eye.up) * eye.far;
    camera.position.set(eye.x - Math.sin(eye.side) * flat, 2 + Math.sin(eye.up) * eye.far + 40 * smooth(0.3, 0.14, eye.up), -eye.y + Math.cos(eye.side) * flat);
    camera.lookAt(eye.x, 4 + eye.far * 0.02 + 46 * smooth(0.3, 0.14, eye.up), -eye.y);
    camera.updateMatrixWorld();
  }
  /** At the wheel, or in the air. */
  private ride(dt: number, ahead: number, aside: number) {
    const { walker, camera, eye, keys } = this;
    const name = walker.riding!;
    const flies = AIR.has(name);
    const wings = flies && name !== HELI;
    const up = this.lift + (keys.has(' ') || keys.has('r') ? 1 : 0) - (keys.has('f') || keys.has('shift') ? 1 : 0);
    const top = wings ? 26 : flies ? 17 : 13;
    let wanted = ahead > 0 ? top * ahead : ahead * (flies ? 7 : 4);
    if (wings) wanted = 15 + ahead * 9;
    if (walker.landing) {
      const [gx, gy] = [nearX(walker.landing[0], walker.x) - walker.x, nearY(walker.landing[1], walker.y) - walker.y];
      const left = Math.hypot(gx, gy);
      const step = Math.min(left, (4 + left) * dt);
      if (left > 0.05) { walker.x += (gx / left) * step; walker.y += (gy / left) * step; }
      const ground = this.floor(walker.x, walker.y);
      walker.speed *= 0.92;
      if (left < 1) walker.z += Math.max(-6 * dt, Math.min(0, ground - walker.z));
      if (left < 1 && walker.z - ground < 0.03) return this.stepOut();
    } else {
      walker.speed += (wanted - walker.speed) * Math.min(1, dt * (flies ? 0.9 : ahead < 0 ? 3.4 : ahead ? 1.3 : 0.9));
      const grip = flies ? 1 : Math.min(1, Math.abs(walker.speed) / 3.5) * Math.sign(walker.speed || 1);
      walker.look += aside * dt * (wings ? 0.62 : flies ? 1.15 : 1.75) * grip;
      const [sx, sy] = [Math.sin(walker.look), Math.cos(walker.look)];
      const [tx, ty] = [walker.x + sx * walker.speed * dt, walker.y + sy * walker.speed * dt];
      if (flies) {
        walker.x = tx; walker.y = ty;
        // It climbs over the houses by itself.
        const near = Math.max(...[0, 3, 7, 12, 18].map((far) => this.floor(tx + sx * far, ty + sy * far)));
        const low = near + (wings ? 5 : Math.abs(walker.speed) > 2 ? 2.4 : 0);
        walker.climb += (up * 9 - walker.climb) * Math.min(1, dt * 3);
        const next = Math.min(78, walker.z + walker.climb * dt);
        walker.z = next < low ? Math.min(low, walker.z + Math.max(dt * (wings && walker.z < 3 ? 5 : 15), 0)) : next;
      } else {
        const nose = Math.sign(walker.speed) * 0.9;
        const free = (x: number, y: number) => canWalk(x, y, this.walls);
        if (free(tx + sx * nose, ty + sy * nose) || !free(walker.x, walker.y)) { walker.x = tx; walker.y = ty; }
        else if (free(tx + sx * nose, walker.y)) { walker.x = tx; walker.speed *= 0.95; }
        else if (free(walker.x, ty + sy * nose)) { walker.y = ty; walker.speed *= 0.95; }
        else walker.speed *= -0.15;
        const j = (walker.y - Y0) / PT;
        const line = Math.round(j);
        const ground = Math.max(0.22, Math.abs(j - line) < 0.2 ? 0.22 + heightAcross(walker.x, line) : 0, hillAt(walker.x, walker.y) + 0.22);
        walker.z += (ground - walker.z) * Math.min(1, dt * 10);
      }
    }
    walker.lean += (aside * (flies ? 0.42 : 0.03) * Math.min(1, Math.abs(walker.speed) / 8) - walker.lean) * Math.min(1, dt * 4);
    walker.nose += ((wings ? walker.climb * 0.035 : flies ? -walker.speed * 0.012 : 0) - walker.nose) * Math.min(1, dt * 4);
    this.home(walker);
    eye.x = walker.x;
    eye.y = walker.y;
    shared.uBend.value += ((flies ? 0.00042 : 0.00032) - shared.uBend.value) * Math.min(1, dt * 3);
    const big = flies ? (wings ? 13 : 6.4) : 3.3;
    const swing = this.glance;
    if (!this.held) this.glance *= Math.exp(-dt * 1.6);
    const at = walker.look + swing;
    const inside = this.cockpit;
    const spot = inside
      ? new Vector3(walker.x + Math.sin(walker.look) * (flies ? 1.7 : 0.1), walker.z + (flies ? 0.9 : 0.72), -walker.y - Math.cos(walker.look) * (flies ? 1.7 : 0.1))
      : new Vector3(walker.x - Math.sin(at) * big, walker.z + big * (0.36 + walker.tilt * 0.6), -walker.y + Math.cos(at) * big);
    if (!inside) spot.y = Math.max(spot.y, 0.5);
    camera.position.lerp(spot, inside ? 1 : 1 - Math.exp(-dt * 8));
    if (inside) camera.lookAt(camera.position.x + Math.sin(at), camera.position.y + walker.tilt - 0.05, camera.position.z - Math.cos(at));
    else camera.lookAt(walker.x + Math.sin(walker.look) * big * 0.5, walker.z + big * 0.13, -walker.y - Math.cos(walker.look) * big * 0.5);
    camera.updateMatrixWorld();
  }
  /** Looking to the side while driving. */
  private glance = 0;
  private held = false;
  cockpit = false;
  /** Gets in. A plane waits on the runway, the helicopter on the roof, a car in front of the house. */
  take(name: string) {
    if (this.mode === 'inside') this.leave();
    if (this.mode === 'globe') this.descend();
    const { walker } = this;
    const flies = AIR.has(name);
    const here = this.mode === 'street' && !walker.riding;
    if (flies) {
      const [x, y, z, look] = name === HELI ? [HOME.x - 6.1 * HOME.size, HOME.y - 0.6 * HOME.size, DECK, -0.6] : [RUNWAYS[0].x - 32, RUNWAYS[0].y, 0.35, Math.PI / 2];
      Object.assign(walker, { x, y, z, look });
    } else if (!here) Object.assign(walker, { x: HOME.x + 1, y: HOME.y - PT / 2 - 0.95, z: 0.22, look: Math.PI / 2 });
    else { // Onto the street next to where one stands.
      const [i, j] = [Math.round((walker.x - X0) / PT), Math.round((walker.y - Y0) / PT)];
      const upward = Math.abs(walker.x - X0 - i * PT) < Math.abs(walker.y - Y0 - j * PT);
      Object.assign(walker, upward ? { x: X0 + i * PT + 0.95, look: 0 } : { y: Y0 + j * PT - 0.95, look: Math.PI / 2 }, { z: 0.22 });
    }
    this.models!.first(name);
    Object.assign(walker, { riding: name, landing: undefined, speed: 0, climb: 0, lean: 0, nose: 0, tilt: 0.05, go: undefined });
    this.flight = undefined;
    this.mode = 'street';
    this.glance = 0;
    const back = flies ? 8 : 4;
    this.camera.position.set(walker.x - Math.sin(walker.look) * back, walker.z + back * 0.4, -walker.y + Math.cos(walker.look) * back);
    this.camera.near = 0.08;
    this.eye.x = walker.x;
    this.eye.y = walker.y;
    this.resize();
    this.signature = '';
  }
  /** Lands if need be, and gets out. */
  park() {
    const { walker } = this;
    if (!walker.riding) return;
    if (!AIR.has(walker.riding) || walker.z - this.floor(walker.x, walker.y) < 0.3) return this.stepOut();
    walker.landing = walker.riding === HELI ? this.pavement(walker.x, walker.y) : [RUNWAYS[0].x, RUNWAYS[0].y];
    if (walker.riding !== HELI) this.stepOut(RUNWAYS[0].x, RUNWAYS[0].y - 5);
  }
  private stepOut(x = this.walker.x, y = this.walker.y) {
    const { look } = this.walker;
    Object.assign(this.walker, { riding: undefined, landing: undefined, z: 0, lean: 0, nose: 0 });
    this.walk(x, y, look);
  }

  /* The whole world */

  /** All the way up. */
  planet() {
    if (!this.models) return;
    if (this.mode === 'street' || this.mode === 'inside') this.rise();
    if (this.mode !== 'globe') this.ascend();
  }
  /** What the inspectors are doing right now. */
  get rounds() {
    return [...(this.life?.duty.rounds ?? [])].map(([city, round]) => ({ city, ...round }));
  }
  private ascend() {
    this.globe ??= new Globe(this.models!, this.signs, (id) => this.events.pick(this.places.find((place) => place.id === id)!));
    const { city } = cityAt(Math.floor((this.eye.x - X0) / PT), Math.floor((this.eye.y - Y0) / PT));
    this.globe.at(city ?? 'newyork');
    Object.assign(this.globe.eye, { lat: this.globe.aim.lat, lon: this.globe.aim.lon, far: 1.35 });
    this.globe.aim.far = 3.3;
    this.mode = 'globe';
    this.labels.forEach((label) => (label.hidden = true));
    this.resize();
    this.veil();
  }
  private descend() {
    this.globe?.hide();
    this.mode = 'above';
    this.aim.far = this.eye.far = 300;
    this.signature = '';
    this.resize();
    this.veil();
  }
  /** Through the clouds. */
  private veil() {
    if (this.still) return;
    this.canvas.animate([{ opacity: 0, filter: 'brightness(1.6) blur(10px)' }, { opacity: 1, filter: 'none' }], { duration: 750, easing: 'ease-out' });
  }

  /** Once around the world and back at the start: nobody notices, since everything repeats. */
  private home(spot: { x: number; y: number }, with3 = undefined as { x: number; y: number } | undefined) {
    if (with3) {
      spot.x = nearX(spot.x, with3.x);
      spot.y = nearY(spot.y, with3.y);
      return;
    }
    const [x, y] = [mod(spot.x - X0, WX) + X0, mod(spot.y - Y0, WY) + Y0];
    if (spot === this.walker && (x !== spot.x || y !== spot.y)) {
      this.camera.position.x += x - spot.x;
      this.camera.position.z -= y - spot.y;
    }
    if (this.walker.go && spot === this.walker) { this.walker.go.x += x - spot.x; this.walker.go.y += y - spot.y; }
    spot.x = x;
    spot.y = y;
  }
  private pan(right: number, ahead: number) {
    const { aim } = this;
    aim.x += Math.cos(aim.side) * right + Math.sin(aim.side) * ahead;
    aim.y += -Math.sin(aim.side) * right + Math.cos(aim.side) * ahead;
  }
  zoom(by: number) {
    if (this.mode === 'inside') return this.room?.zoom(by);
    if (this.mode === 'globe' && this.globe) {
      const { aim } = this.globe;
      if (aim.far * by < 1.4) return this.descend();
      aim.far = Math.min(6, aim.far * by);
      return;
    }
    this.flight = undefined;
    if (this.mode === 'street') {
      if (this.walker.riding) this.cockpit = by < 1; else if (by > 1.02) this.rise();
      return;
    }
    const { aim } = this;
    if (aim.far <= 13 && by < 0.98) return this.walk(aim.x, aim.y);
    if (aim.far >= 329 && by > 1.01) return this.ascend();
    aim.far = Math.max(12, Math.min(330, aim.far * by));
    aim.up = 0.36 + smooth(14, 150, aim.far) * 0.42;
  }
  turn(by: number) {
    if (this.mode === 'street') this.walker.look += by; else if (this.mode === 'inside') this.room?.turn(by, 0); else if (this.mode === 'globe') this.globe?.drag(by * -120, 0); else this.aim.side += by;
  }
  /** Down onto the street, next to a spot. */
  walk(x = this.eye.x, y = this.eye.y, look = this.eye.side) {
    const best = this.pavement(x, y);
    this.mode = 'street';
    Object.assign(this.walker, { x: best[0], y: best[1], z: 0, look, tilt: 0.09, speed: 0, go: undefined, riding: undefined, landing: undefined });
    this.home(this.walker);
    this.camera.position.x = nearX(this.camera.position.x, this.walker.x);
    this.camera.position.z = -nearY(-this.camera.position.z, this.walker.y);
    this.camera.near = 0.08;
    this.resize();
    this.signature = '';
  }
  private pavement(x: number, y: number): [number, number] {
    let best: [number, number] = [x, y];
    /** On the pavement, not in front of a bus. */
    const kerb = (tx: number, ty: number) => { const [i, j] = [Math.floor((tx - X0) / PT), Math.floor((ty - Y0) / PT)]; if (!['street', 'newyork'].includes(kindOf(i, j))) return true; const inside = Math.max(Math.abs(mod(tx - X0, PT) - PT / 2), Math.abs(mod(ty - Y0, PT) - PT / 2)); return inside > 4.6 && inside < 5.3; };
    for (let r = 0; r < 40; r += 0.7) {
      let found = false;
      for (let n = 0; n < 16; n++) {
        const [tx, ty] = [x + Math.sin((n / 8) * Math.PI) * r, y - Math.cos((n / 8) * Math.PI) * r];
        const i = Math.floor((tx - X0) / PT);
        const j = Math.floor((ty - Y0) / PT);
        if (canWalk(tx, ty, this.walls) && !this.bumps(tx, ty, 1.2) && kerb(tx, ty) && kindOf(i, j) !== 'water') { best = [tx, ty]; found = true; break; }
      }
      if (found) break;
    }
    return best;
  }
  rise() {
    if (this.mode === 'inside') return this.leave();
    if (this.mode === 'globe') return this.descend();
    this.mode = 'above';
    this.camera.near = 0.5;
    Object.assign(this.walker, { riding: undefined, landing: undefined, z: 0 });
    const { x, y, look } = this.walker;
    Object.assign(this.eye, { x, y, far: 12, side: look, up: 0.4 });
    Object.assign(this.aim, { x, y, far: 48, side: look, up: 0.55 });
    this.resize();
    this.signature = '';
  }
  /** Flies there. `then`: what happens on arrival. */
  go(id: string, close = false, then?: () => void) {
    const place = this.places.find((one) => one.id === id);
    if (!place) return false;
    if (this.mode === 'inside') this.leave();
    if (this.mode === 'street') this.rise();
    if (this.mode === 'globe') { this.descend(); Object.assign(this.eye, { x: place.x, y: place.y }); Object.assign(this.aim, { x: place.x, y: place.y }); }
    this.mode = 'above';
    const { aim } = this;
    const x = nearX(place.x, aim.x);
    const y = nearY(place.y, aim.y);
    const far = id === 'you' ? 105 : id === 'base' || id === 'port' ? 84 : close ? 26 : place.kind === 'city' ? 128 : place.kind === 'own' ? 74 : id === 'liberty' || id === 'bridge' ? 62 : id === 'home' ? 82 : 46;
    this.flight = { from: { ...aim }, to: { x, y, far, side: place.kind === 'city' ? 0.35 : 0.5, up: id === 'you' ? 0.12 : place.kind === 'city' ? 0.5 : 0.46 }, at: performance.now(), long: this.still ? 1 : Math.min(3600, 1300 + Math.hypot(x - aim.x, y - aim.y) * 7), then };
    return true;
  }

  /* Inside an office */

  async enter(id: string) {
    const place = this.places.find((one) => one.id === id);
    if (!place?.room) return;
    const room = new Room(this.looks, this.models!, (name) => this.events.ride(name), place.room, place, this.signs, this.tablet);
    await room.load(this.gone.signal);
    if (this.gone.signal.aborted) return room.dispose();
    this.room?.dispose();
    this.room = room;
    this.mode = 'inside';
    this.labels.forEach((label) => (label.hidden = true));
  }
  leave() {
    if (this.mode !== 'inside') return;
    const place = this.room?.place;
    this.room?.dispose();
    this.room = undefined;
    this.mode = 'above';
    this.shadowAt.x = 1e9;
    this.renderer.shadowMap.needsUpdate = true;
    if (place) { const far = 46; Object.assign(this.aim, { x: place.x, y: place.y, far, up: 0.46 }); Object.assign(this.eye, { x: place.x, y: place.y, far: 24, up: 0.42 }); }
  }
  look(view: 'above' | 'straight') {
    this.room?.look(view);
  }

  /* Names over the houses */

  private sign() {
    this.labels.forEach((label) => label.remove());
    this.labels.clear();
    for (const place of this.places) {
      const label = document.createElement('button');
      label.type = 'button';
      label.className = `sign ${place.kind}`;
      label.textContent = place.name;
      label.hidden = true;
      label.addEventListener('click', () => this.events.pick(place));
      this.signs.append(label);
      this.labels.set(place.id, label);
    }
  }
  private readonly spot = new Vector3();
  private point() {
    if (this.mode === 'inside') return this.tell();
    const { eye, camera } = this;
    const [w, h] = [this.canvas.clientWidth, this.canvas.clientHeight];
    const taken: [number, number, number][] = [];
    const list = this.places.map((place) => ({ place, x: nearX(place.x, eye.x), y: nearY(place.y, eye.y) })).map((one) => ({ ...one, off: Math.hypot(one.x - eye.x, one.y - eye.y) }));
    for (const place of this.places) if (place.city) { const round = this.life?.duty.rounds.get(place.city); if (round) { place.x = round.x; place.y = round.y; } }
    const rank = { office: 0, own: 0, city: 1, spot: 2, inspector: 2.5, shop: 3 };
    for (const one of list) if (one.place.kind === 'shop' && one.off > 60) this.labels.get(one.place.id)!.hidden = true;
    const some = list.filter(({ place, off }) => place.kind !== 'shop' || off < 60);
    some.sort((a, b) => rank[a.place.kind] - rank[b.place.kind] || a.off - b.off);
    for (const { place, x, y, off } of some) {
      const label = this.labels.get(place.id)!;
      const { spot } = this;
      spot.set(x, place.z - off * off * shared.uBend.value, -y);
      const away = spot.distanceTo(camera.position);
      spot.project(camera);
      const shown = spot.z < 1 && Math.abs(spot.x) < 0.98 && Math.abs(spot.y) < 0.94 && (place.kind === 'city' ? (eye.far > 62 || this.mode === 'street' && off > 60) && away < shared.uHaze.value.y * 0.9 : away < place.far * (this.tablet ? 0.75 : 1)) && (this.mode !== 'street' || away < 90);
      const [px, py] = [(spot.x * 0.5 + 0.5) * w, (-spot.y * 0.5 + 0.5) * h];
      const half = place.name.length * 4.2 + 18;
      const free = shown && roomy(this.canvas, px, py, half) && taken.every(([tx, ty, th]) => Math.abs(tx - px) > th + half || Math.abs(ty - py) > 34);
      if (label.hidden === free) label.hidden = !free;
      if (!free) continue;
      taken.push([px, py, half]);
      label.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
    }
    this.tell();
  }
  private tell() {
    if (this.mode === 'globe') {
      if (this.said !== 'globe') this.events.sight({ mode: 'globe', near: 'The whole world', zoom: 999, view: 'above' });
      this.said = 'globe';
      return;
    }
    const { x, y } = this.mode === 'street' ? this.walker : this.eye;
    const { city } = cityAt(Math.floor((x - X0) / PT), Math.floor((y - Y0) / PT));
    const sight: Sight = { mode: this.mode, near: city ? placeName(city) : 'The dam and the hills', zoom: Math.round(this.eye.far), room: this.room?.name, view: this.room?.view ?? 'above', riding: this.mode === 'street' ? this.walker.riding : undefined, city };
    const said = `${sight.mode}${sight.near}${sight.room}${sight.view}${sight.riding}`;
    if (said === this.said) return;
    this.said = said;
    this.events.sight(sight);
  }

  /* Hands */

  private readonly ray = new Raycaster();
  /** The spot on the ground under a finger. */
  private under(px: number, py: number) {
    const rect = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new Vector2(((px - rect.left) / rect.width) * 2 - 1, -((py - rect.top) / rect.height) * 2 + 1), this.camera);
    const { origin, direction } = this.ray.ray;
    if (direction.y > -0.02) return;
    const far = -origin.y / direction.y;
    return far < 500 ? { x: origin.x + direction.x * far, y: -(origin.z + direction.z * far) } : undefined;
  }
  private controls() {
    const { canvas } = this;
    const fingers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let apart = 0;
    let angle = 0;
    const { signal } = this.gone;
    canvas.addEventListener('pointerdown', (event) => {
      canvas.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (fingers.size === 1) moved = 0;
      this.held = true;
      const [a, b] = [...fingers.values()];
      if (b) { apart = Math.hypot(a.x - b.x, a.y - b.y); angle = Math.atan2(b.y - a.y, b.x - a.x); }
      canvas.focus({ preventScroll: true });
    }, { signal });
    canvas.addEventListener('pointermove', (event) => {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      const [dx, dy] = [event.clientX - finger.x, event.clientY - finger.y];
      finger.x = event.clientX;
      finger.y = event.clientY;
      moved += Math.hypot(dx, dy);
      if (moved < 5) return;
      const [a, b] = [...fingers.values()];
      if (b) {
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        const way = Math.atan2(b.y - a.y, b.x - a.x);
        if (now > 8 && apart > 8) this.zoom(apart / now);
        const spin = mod(way - angle + Math.PI, Math.PI * 2) - Math.PI;
        this.turn(-spin);
        if (this.mode === 'above') this.tip(dy * 0.0018);
        apart = now;
        angle = way;
        return;
      }
      if (this.mode === 'inside') return this.room?.drag(dx, dy);
      if (this.mode === 'globe') return this.globe?.drag(dx, dy);
      if (this.mode === 'street' && this.walker.riding) {
        this.glance -= dx * 0.006;
        this.walker.tilt = Math.max(-0.4, Math.min(1, this.walker.tilt + dy * 0.004));
        return;
      }
      if (this.mode === 'street') {
        this.walker.look -= dx * 0.0042;
        this.walker.tilt = Math.max(-0.9, Math.min(1.2, this.walker.tilt + dy * 0.0036));
        return;
      }
      this.flight = undefined;
      if (event.buttons & 2 || event.shiftKey || event.ctrlKey) {
        this.aim.side += dx * 0.0052;
        return this.tip(dy * 0.004);
      }
      const scale = (2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.eye.far) / canvas.clientHeight;
      this.pan(-dx * scale, (dy * scale) / Math.max(0.42, Math.sin(this.eye.up)));
    }, { signal });
    const lift = (event: PointerEvent) => {
      if (fingers.size < 2) this.held = false;
      if (!fingers.delete(event.pointerId) || fingers.size || moved > 7 || event.type !== 'pointerup') return;
      if (this.mode === 'inside') return this.room?.tap(event.clientX, event.clientY);
      if (this.mode === 'globe' || this.walker.riding) return;
      const spot = this.under(event.clientX, event.clientY);
      if (!spot) return;
      const house = this.places.filter(({ kind }) => kind !== 'city' && kind !== 'shop' && kind !== 'inspector').map((place) => ({ place, off: Math.max(Math.abs(nearX(place.x, spot.x) - spot.x), Math.abs(nearY(place.y, spot.y) - spot.y)) })).sort((a, b) => a.off - b.off)[0];
      if (house && house.off < 5 && this.mode === 'above' && this.eye.far < 170) return this.events.pick(house.place);
      if (this.mode === 'street') this.walker.go = spot;
    };
    canvas.addEventListener('pointerup', lift, { signal });
    canvas.addEventListener('pointercancel', lift, { signal });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    canvas.addEventListener('dblclick', (event) => {
      const spot = this.mode === 'above' && this.under(event.clientX, event.clientY);
      if (spot) { Object.assign(this.aim, spot); this.zoom(0.45); }
    }, { signal });
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      const by = Math.exp(Math.max(-80, Math.min(80, event.deltaMode ? event.deltaY * 20 : event.deltaY)) * (event.ctrlKey ? 0.009 : 0.0016));
      const spot = by < 1 && this.mode === 'above' ? this.under(event.clientX, event.clientY) : undefined;
      if (spot) { this.aim.x += (spot.x - this.aim.x) * (1 - by); this.aim.y += (spot.y - this.aim.y) * (1 - by); }
      this.zoom(by);
    }, { signal, passive: false });
    canvas.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if (key === '+' || key === '=') this.zoom(0.85);
      else if (key === '-') this.zoom(1.18);
      else if (key === 'escape') { if (this.mode !== 'above') this.rise(); }
      else if (/^(arrow(up|down|left|right)|[wasdqerf]|shift| )$/.test(key) && !event.metaKey && !event.ctrlKey && !event.altKey) { this.keys.add(key); if (key !== 'shift') event.preventDefault(); }
    }, { signal });
    canvas.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()), { signal });
    canvas.addEventListener('blur', () => this.keys.clear(), { signal });
  }
  private tip(by: number) {
    this.aim.up = Math.max(0.12, Math.min(1.35, this.aim.up + by));
  }

  private readonly resize = () => {
    const box = this.canvas.parentElement;
    if (!box || this.gone.signal.aborted) return;
    const [w, h] = [Math.max(1, box.clientWidth), Math.max(1, box.clientHeight)];
    this.renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.25), 2) * (0.55 + 0.45 * this.quality));
    this.renderer.setSize(w, h, false);
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    this.soft.resize(size.x, size.y);
    (this.ziva.material as ShaderMaterial).uniforms.size.value = size.y * 1.6;
    this.camera.aspect = w / h;
    this.camera.fov = this.mode === 'street' ? (w < h ? 74 : 60) : w < h ? 52 : 38;
    // On a phone the greeting lies over the top, so the whole view sits a little lower.
    if (w < h && this.mode === 'above') this.camera.setViewOffset(w, h, 0, -h * 0.115, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    if (this.globe) { this.globe.camera.aspect = w / h; this.globe.camera.updateProjectionMatrix(); }
  };
  /** For the tests, and for finding out why something is slow. */
  get facts() {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles, quality: this.quality, ms: Math.round(this.slow * 10) / 10, mode: this.mode, x: this.eye.x, y: this.eye.y, far: this.eye.far, walker: { x: this.walker.x, y: this.walker.y }, quarters: this.quarters.size, riding: this.walker.riding, height: this.walker.z };
  }
  dispose() {
    this.gone.abort();
    this.renderer.setAnimationLoop(null);
    this.life?.dispose();
    this.models?.dispose();
    this.globe?.dispose();
    this.room?.dispose();
    this.stacks.forEach((stack) => stack.dispose());
    for (const shape of [...Object.values(this.city), ...this.quarters.values()]) shape.geometry.dispose();
    this.fixed.forEach((mesh) => mesh.geometry.dispose());
    this.labels.forEach((label) => label.remove());
    this.soft.dispose();
    this.ziva.geometry.dispose();
    (this.ziva.material as ShaderMaterial).dispose();
    this.looks.dispose();
    this.screens.dispose();
    this.boss.dispose();
    this.renderer.dispose();
  }
}

/** Whatever leaves the ground. */
export const AIR = new Set(HANGAR.map(([name]) => name));
const PROPS: Record<string, number> = { 'metal-bus-stop-shelter': 0.7, 'subway-station-entrance': 1.1, 'street-food-cart': 0.55, 'street-food-kiosk': 0.6, 'indian-street-food-cart': 0.55, 'indian-tea-stall': 0.6, 'wheeled-trash-bin': 0.2, 'street-traffic-light': 0.12, emitter: 0.5, 'low-poly-palm-tree': 0.2, 'red-lighthouse': 0.9, 'lifeguard-tower': 0.8, 'colorful-beach-hut': 0.6, crate: 1.2, 'aircraft-hangar': 4.6, 'low-poly-tank': 1.3 };
const TINY = new Set(['track', 'stick']);
/** How high the deck on the owner's roof lies. */
const DECK = 31.4;
const CRATE = () => box(2.9, 1.1, 1.25);
const ONE = { mid: [0, 0, 0] as [number, number, number], k: 1 };
const SOLIDS: Record<string, () => Shape> = {
  slab: () => box(PT, 0.12, PT), crate: CRATE, beach, cape, mound, parasol, emitter, ramp: () => ramp(), holo: ring,
  road: () => box(PT + 3.6, 2.6, PT + 3.6), disc, grass: () => box(PT + 3.7, 2.6, PT + 3.7), mark: () => box(0.9, 0.018, 0.12), strip: () => box(13.02, 0.1, 6), hall: () => box(9, 3, 6), post: () => box(0.9, 1, 0.9),
  deck: () => box(9.5, 0.5, 4.2), beam: () => box(0.8, 0.8, 5.2), screen: () => panel(), fence: () => box(0.08, 0.75, 3.8), rail: () => box(13.06, 0.36, 3), lanes: () => box(13.06, 0.32, 4.1), track: () => box(13.06, 0.06, 0.09), pier: () => box(0.9, 1, 1.3), platform: () => box(13, 0.42, 1.3), roof: () => box(13, 0.14, 2), stick: () => box(0.12, 2.3, 0.12), wall: () => box(4.1, 1, 2.6), fall: () => box(3, 1, 0.5),
};
const leaves = new Map<string, Color>();
/** The trees come in pale colours. This is by how much they have to change to become this one. */
function leaf(paint: string, name: string, shape: Shape) {
  const key = `${paint}${name}`;
  let known = leaves.get(key);
  if (!known) {
    const { r, g, b } = usual(shape);
    known = colour(paint).clone();
    known.setRGB(known.r / r, known.g / g, known.b / b);
    leaves.set(key, known);
  }
  return known;
}
export function roomFor(kind: string): RoomName {
  return kind === 'YouTube' ? 'yt' : kind === 'Instagram' ? 'ig' : kind === 'LinkedIn' ? 'li' : kind === 'X' ? 'xx' : 'hq';
}
export { dice, CAPITALS, rooms, styleOf, type Own, type Quarters };
