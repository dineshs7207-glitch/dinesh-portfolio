import { DirectionalLight, HemisphereLight, Mesh, PCFShadowMap, PerspectiveCamera, Scene, type ShaderMaterial, Vector3, type WebGLRenderer } from 'three';
import { readBin, readJson, shapesOf, wallsOf, type RoomPlan, type Shape } from './files';
import { shared, type Looks } from './looks';
import { house, type Prop } from './house';
import type { Models } from './models';
import { orb } from './orb';
import { roomy } from './panes';
import { box } from './solids';
import { GARAGE } from './kinds';
import type { Soft } from './soft';
import { mod } from './map';
import { colour, Stack } from './stack';
import type { Place } from './world';

export type RoomName = 'home' | 'hq' | 'yt' | 'ig' | 'li' | 'xx';
export const rooms: Record<RoomName, string> = { home: 'Your home', hq: 'Headquarters', yt: 'YouTube', ig: 'Instagram', li: 'LinkedIn', xx: 'X' };
const WHO = ['hello', 'mia', 'kai', 'sari', 'indian', 'zoe', 'omar', 'teena', 'leo', 'noor', 'ceo', 'anu', 'teeno', 'lena', 'gamer', 'arjun'];
/** The team of nine: who is who among the people. */
const TEAM = ['gamer', 'mia', 'kai', 'leo', 'ceo', 'teacher', 'cop', 'grandpa', 'kid'];
const STAFF = ['bodyguard', 'bouncer', 'waiter', 'reception-greeter-robot', 'cute-companion-robot', 'chef', 'sidewalk-delivery-robot', 'robot-dog', 'puppy', 'cute-robot-character', 'mia'];
interface Walker { x: number; y: number; to: [number, number]; rest: number; turn: number; step: number; who: string; tint: string }

/** An office from the inside, with everybody who works there. */
export class Room {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(40, 1, 0.1, 400);
  private readonly sun = new DirectionalLight('#ffe9d2', 1.75);
  private readonly stacks = new Map<string, Stack>();
  private readonly pins: [HTMLSpanElement, Vector3][] = [];
  private readonly walkers: Walker[] = [];
  private shapes: Record<string, Shape> = {};
  private readonly walls: Stack[] = [];
  private plan?: RoomPlan;
  private wall: (x: number, y: number) => boolean = () => false;
  private readonly eye = { x: 0, y: 0, far: 46, side: 0.3, up: 0.75 };
  private readonly aim = { x: 0, y: 0, far: 38, side: 0.3, up: 0.82 };
  private readonly me = { x: 0, y: 0, look: 0, tilt: -0.05, speed: 0 };
  private lit = false;
  private until = 0;
  view: 'above' | 'straight' = 'above';
  private props: Prop[] = [];
  private readonly cube = box(1, 1, 1);
  private ball?: ReturnType<typeof orb>;
  private readonly rides: { name: string; x: number; y: number }[] = [];

  constructor(private readonly looks: Looks, private readonly models: Models, private readonly ride: (name: string) => void, readonly name: RoomName, readonly place: Place, private readonly signs: HTMLElement, private readonly tablet: boolean) {}
  async load(signal: AbortSignal) {
    let plan: RoomPlan;
    if (this.name === 'home') {
      const own = house();
      ({ plan } = own);
      this.props = own.props;
      this.wall = own.wall;
      this.eye.far = this.aim.far = 60;
      const walls = new Map<boolean, Stack>();
      for (const [x, y, z, w, d, h, tint, glows] of own.boxes) {
        let stack = walls.get(!!glows);
        if (!stack) walls.set(!!glows, (stack = new Stack(this.scene, glows ? box(1, 1, 1, 3) : this.cube, this.looks.plain, 128)));
        stack.add(x, y, z, 0, w, h, colour(tint), 0, 0, 0, 0, d);
      }
      walls.forEach((stack) => { stack.done(); this.walls.push(stack); });
      for (const { name, x, y } of own.props) if (GARAGE.some(([car]) => car === name)) this.rides.push({ name, x, y });
    } else {
      const [read, bin] = await Promise.all([readJson<RoomPlan>(this.name, signal), readBin(this.name, signal)]);
      plan = read;
      this.shapes = shapesOf(bin, plan.shapes);
      this.wall = await wallsOf(this.name, plan.box, signal).catch(() => () => false);
    }
    this.plan = plan;
    for (const [name, shape] of Object.entries(this.shapes)) {
      const clear = name.endsWith('~');
      const mesh = new Mesh(shape.geometry, clear ? this.looks.clear : this.looks.plain);
      mesh.position.set(...shape.mid);
      mesh.scale.setScalar(shape.k);
      mesh.castShadow = !clear;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }
    if (this.name === 'hq') {
      this.ball = orb();
      // Ziva over her table, made of light like outside.
      this.ball.position.set(2.6, 3.1, 1.4);
      this.ball.scale.setScalar(1.24);
      this.ball.updateMatrixWorld();
      this.scene.add(this.ball);
    }
    const [wide, deep] = plan.size;
    this.sun.position.set(-wide * 0.45, 46, deep * 0.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.tablet ? 1024 : 2048);
    this.sun.shadow.normalBias = 0.05;
    this.sun.shadow.radius = 5;
    this.sun.shadow.intensity = 0.6;
    Object.assign(this.sun.shadow.camera, { left: -wide * 0.75, right: wide * 0.75, top: wide * 0.75, bottom: -wide * 0.75, near: 1, far: 140 });
    this.scene.add(this.sun, new HemisphereLight('#ffffff', '#e3d3ff', 1.9));
    this.me.x = plan.aisle[0];
    this.me.y = plan.aisle[1];
    for (const [x, y, z, name] of Object.values(plan.pins)) {
      const pin = document.createElement('span');
      pin.className = 'pin';
      pin.textContent = name;
      this.signs.append(pin);
      this.pins.push([pin, new Vector3(x, z, -y)]);
    }
    for (let n = 0; n < 11; n++) {
      const [x, y] = this.free();
      this.walkers.push({ x, y, to: this.free(), rest: Math.random() * 5, turn: 0, step: 0, tint: ['#ff9450', '#4f6cf0', '#e0506c', '#b4d982', '#8f72ee', '#f8c44c', '#72cdd4'][n % 7], who: this.name === 'home' ? STAFF[n % STAFF.length] : n < 4 ? TEAM[(n * 2 + this.name.charCodeAt(0)) % 9] : WHO[n % WHO.length] });
    }
  }
  private free(): [number, number] {
    const [wide, deep] = this.plan!.size;
    for (let n = 0; n < 60; n++) {
      const [x, y] = [(Math.random() - 0.5) * (wide - 2), (Math.random() - 0.5) * (deep - 2)];
      if (!this.wall(x, y)) return [x, y];
    }
    return this.plan!.aisle;
  }
  /** A car in the garage was touched: out onto the street with it. */
  tap(px: number, py: number) {
    if (!this.rides.length) return;
    const near = this.rides.map((one) => {
      const spot = new Vector3(one.x, 0.9, -one.y).project(this.camera);
      return { one, off: spot.z > 1 ? 1e9 : Math.hypot((spot.x / 2 + 0.5) * innerWidth - px, (0.5 - spot.y / 2) * innerHeight - py) };
    }).sort((a, b) => a.off - b.off)[0];
    if (near.off < 46) this.ride(near.one.name);
  }
  look(view: 'above' | 'straight') {
    this.view = view;
  }
  zoom(by: number) {
    if (this.view === 'straight') { if (by > 1.05) this.view = 'above'; return; }
    if (this.aim.far * by < 7) return void (this.view = 'straight', this.me.x = this.aim.x, this.me.y = this.aim.y, this.wall(this.me.x, this.me.y) && ([this.me.x, this.me.y] = this.plan!.aisle));
    this.aim.far = Math.max(7, Math.min(64, this.aim.far * by));
  }
  turn(by: number, tip: number) {
    if (this.view === 'straight') { this.me.look += by; this.me.tilt = Math.max(-0.9, Math.min(0.9, this.me.tilt + tip)); return; }
    this.aim.side += by;
    this.aim.up = Math.max(0.25, Math.min(1.4, this.aim.up + tip));
  }
  drag(dx: number, dy: number) {
    if (this.view === 'straight') return this.turn(-dx * 0.0045, dy * 0.0036);
    this.turn(dx * 0.005, dy * 0.004);
  }
  private stack(name: string) {
    const real = this.models.name(name, 3);
    let stack = this.stacks.get(real);
    if (!stack) this.stacks.set(real, (stack = new Stack(this.scene, this.models.shape(real), this.looks.live, 8, true)));
    return stack;
  }
  private people(dt: number, time: number) {
    this.stacks.forEach((stack) => stack.clear());
    for (const [n, [x, y, z, turn, size, tint, , lies]] of this.plan!.spots.entries()) {
      const who = WHO[(n * 4 + this.name.length + (n % 3)) % WHO.length];
      const s = size * 1.7;
      const sits = z > 0.5 && z < 1 && !lies;
      const swing = sits ? 0 : 0.05;
      this.stack(who).add(x, y, sits ? Math.max(0.05, z - 0.2 * s + 0.06) : z, turn + Math.sin(time * 0.7 + n * 2) * 0.12, s, s, colour(tint), time * 1.5 + n, swing, sits ? 1 : 0, 0);
    }
    // The things that stand here, coarse at first and finer as soon as they have come.
    for (const { name, x, y, z, turn, size } of this.props) {
      const spin = name === 'sci-fi-reactor-core' ? time * 0.6 : name === 'sci-fi-robotic-arm' || name === 'yellow-industrial-robot-arm' ? turn + Math.sin(time * 0.8 + x) * 0.5 : turn;
      this.stack(name).add(x, y, z, spin, size, size);
    }
    for (const one of this.walkers) {
      const [gx, gy] = [one.to[0] - one.x, one.to[1] - one.y];
      const left = Math.hypot(gx, gy);
      let swing = 0;
      if (one.rest > 0) one.rest -= dt;
      else if (left < 0.4) { one.to = this.free(); one.rest = 1 + Math.random() * 5; }
      else {
        const step = Math.min(left, 2.1 * dt);
        const [tx, ty] = [one.x + (gx / left) * step, one.y + (gy / left) * step];
        if (!this.wall(tx, ty)) { one.x = tx; one.y = ty; } else if (!this.wall(tx, one.y)) one.x = tx; else if (!this.wall(one.x, ty)) one.y = ty; else one.to = this.free();
        const turn = Math.atan2(gx, -gy);
        one.turn += (mod(turn - one.turn + Math.PI, Math.PI * 2) - Math.PI) * Math.min(1, dt * 8);
        one.step += dt * 9;
        swing = 0.6;
      }
      this.stack(one.who).add(one.x, one.y, 0.3, one.turn, 1.45, 1.45, colour(one.tint), one.step, swing);
    }
    this.stacks.forEach((stack) => stack.done());
  }
  draw(renderer: WebGLRenderer, soft: Soft, dt: number, time: number, keys: Set<string>, stick: { x: number; y: number }, aspect: number) {
    if (!this.plan) return;
    const { camera, eye, aim, me } = this;
    const on = (...names: string[]) => (names.some((name) => keys.has(name)) ? 1 : 0);
    const ahead = on('w', 'arrowup') - on('s', 'arrowdown') + stick.y;
    const aside = on('d') - on('a') + stick.x;
    const spin = on('arrowright', 'e') - on('arrowleft', 'q');
    if (this.view === 'straight') {
      me.look += spin * dt * 1.9;
      const speed = 4.4 * dt;
      const [tx, ty] = [me.x + (Math.sin(me.look) * ahead + Math.cos(me.look) * aside) * speed, me.y + (Math.cos(me.look) * ahead - Math.sin(me.look) * aside) * speed];
      if (!this.wall(tx, ty)) { me.x = tx; me.y = ty; } else if (!this.wall(tx, me.y)) me.x = tx; else if (!this.wall(me.x, ty)) me.y = ty;
      camera.position.lerp(new Vector3(me.x, 1.95, -me.y), 1 - Math.exp(-dt * 10));
      camera.lookAt(camera.position.x + Math.sin(me.look), camera.position.y + Math.tan(me.tilt), camera.position.z - Math.cos(me.look));
      camera.fov = aspect < 1 ? 78 : 62;
    } else {
      aim.side += spin * dt * 1.2;
      const [wide, deep] = this.plan.size;
      aim.x = Math.max(-wide / 2, Math.min(wide / 2, aim.x + (Math.cos(aim.side) * aside + Math.sin(aim.side) * ahead) * aim.far * 0.6 * dt));
      aim.y = Math.max(-deep / 2, Math.min(deep / 2, aim.y + (Math.cos(aim.side) * ahead - Math.sin(aim.side) * aside) * aim.far * 0.6 * dt));
      const ease = 1 - Math.exp(-dt * 6);
      for (const key of ['x', 'y', 'far', 'side', 'up'] as const) eye[key] += (aim[key] - eye[key]) * ease;
      const far = eye.far * (aspect < 1 ? 1.75 : 1.15);
      camera.position.set(eye.x - Math.sin(eye.side) * Math.cos(eye.up) * far, 1.5 + Math.sin(eye.up) * far, -eye.y + Math.cos(eye.side) * Math.cos(eye.up) * far);
      camera.lookAt(eye.x, 1.5, -eye.y);
      camera.fov = 40;
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.people(dt, time);
    const { uBend, uHaze, uNight, uSky, uTop } = shared;
    const kept = [uBend.value, uHaze.value.x, uHaze.value.y, uNight.value] as const;
    const [low, high] = [uSky.value.clone(), uTop.value.clone()];
    uBend.value = 0;
    uHaze.value.set(900, 1000);
    uNight.value = 0.35;
    uSky.value.set(this.plan.theme.sk);
    uTop.value.set('#ffffff');
    renderer.shadowMap.type = PCFShadowMap;
    if (!this.lit || (time % 6 < dt && time < this.until)) { renderer.shadowMap.needsUpdate = true; this.lit = true; this.until ||= time + 40; }
    renderer.setClearColor(this.plan.theme.sk);
    if (this.ball) (this.ball.material as ShaderMaterial).uniforms.size.value = renderer.domElement.height * 0.85;
    soft.render(renderer, this.scene, camera, 0.1, this.view === 'above' ? 0.35 : 0.1);
    [uBend.value, uHaze.value.x, uHaze.value.y, uNight.value] = kept;
    uSky.value.copy(low);
    uTop.value.copy(high);
    const { clientWidth: w, clientHeight: h } = renderer.domElement;
    const taken: [number, number, number][] = [];
    for (const [pin, at] of this.pins) {
      const spot = at.clone();
      const away = spot.distanceTo(camera.position);
      spot.project(camera);
      const [x, y] = [(spot.x / 2 + 0.5) * w, (0.5 - spot.y / 2) * h];
      const half = (pin.textContent?.length ?? 0) * 3.8 + 14;
      const shown = spot.z < 1 && Math.abs(spot.x) < 0.96 && Math.abs(spot.y) < 0.9 && (this.view === 'above' || away < 16) && roomy(renderer.domElement, x, y, half) && taken.every(([tx, ty, th]) => Math.abs(tx - x) > th + half || Math.abs(ty - y) > 28);
      pin.hidden = !shown;
      if (!shown) continue;
      taken.push([x, y, half]);
      pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  dispose() {
    this.pins.forEach(([pin]) => pin.remove());
    [...this.stacks.values(), ...this.walls].forEach((stack) => stack.dispose());
    this.ball?.geometry.dispose();
    (this.ball?.material as ShaderMaterial | undefined)?.dispose();
    this.cube.geometry.dispose();
    Object.values(this.shapes).forEach((shape) => shape.geometry.dispose());
    this.sun.dispose();
  }
}
