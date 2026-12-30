import { AdditiveBlending, AmbientLight, BackSide, DirectionalLight, DoubleSide, Mesh, MeshLambertMaterial, PerspectiveCamera, Points, PointsMaterial, BufferAttribute, BufferGeometry, Scene, ShaderMaterial, SphereGeometry, RingGeometry, Vector2, Vector3, type WebGLRenderer } from 'three';
import type { Quarters } from './map';
import type { Models } from './models';
import { roomy } from './panes';

const NAMES: Record<Quarters, string> = { newyork: 'New York', london: 'London', tokyo: 'Tokyo', dubai: 'Dubai', hyderabad: 'Hyderabad', sanfrancisco: 'San Francisco', wonders: 'World wonders', india: 'India', singapore: 'Singapore', berlin: 'Berlin', sydney: 'Sydney', seoul: 'Seoul', barcelona: 'Barcelona', hongkong: 'Hong Kong', toronto: 'Toronto', shanghai: 'Shanghai', amsterdam: 'Amsterdam', shenzhen: 'Shenzhen' };
/** A planet of our own, not the Earth: every city is the capital of its own land. Latitude, longitude, name. */
export const CAPITALS = Object.fromEntries(Object.entries(NAMES).map(([id, name], n) => [id, [[14, -24, 36, -6, -38, 22][n % 6] + ((n * 7) % 5), ((n * 137.5) % 360) - 180, name]])) as unknown as Record<Quarters, [number, number, string]>;
const onBall = (lat: number, lon: number, r = 1) => { const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180]; return new Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(r); };

const NOISE = /* glsl */ `
float roll(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(roll(i), roll(i + vec3(1,0,0)), f.x), mix(roll(i + vec3(0,1,0)), roll(i + vec3(1,1,0)), f.x), f.y), mix(mix(roll(i + vec3(0,0,1)), roll(i + vec3(1,0,1)), f.x), mix(roll(i + vec3(0,1,1)), roll(i + vec3(1,1,1)), f.x), f.y), f.z); }
float many(vec3 p) { return noise(p) * 0.5 + noise(p * 2.1 + 3.1) * 0.27 + noise(p * 4.3 + 7.7) * 0.15 + noise(p * 8.9 + 1.3) * 0.08; }
vec3 spin(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
`;
/** The whole planet from far away: its lands with their capitals, a ring, two moons, a shield, clouds, rain, snow, wind and storms. */
export class Globe {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(38, 1, 0.05, 60);
  private readonly towns = Object.values(CAPITALS).map(([lat, lon]) => onBall(lat, lon));
  private readonly uniforms = { towns: { value: this.towns }, uTime: { value: 0 }, uSun: { value: new Vector3(1, 0, 0) }, uSize: { value: new Vector2() } };
  private readonly pins: [Quarters, HTMLButtonElement, Vector3][] = [];
  private readonly gone: { dispose: () => void }[] = [];
  readonly eye = { lon: 40, lat: 18, far: 3.6 };
  readonly aim = { lon: 40, lat: 18, far: 3.4 };
  private readonly moons: Mesh[] = [];
  private rested = 0;
  private readonly metal = new MeshLambertMaterial({ vertexColors: true });
  private readonly sun = new DirectionalLight('#fff2dc', 3);
  /** What circles the world: two stations, satellites. Size, how far out, how fast, how steep. */
  private readonly orbits = ([['modular-space-station', 0.2, 1.38, 0.09, 0.9], ['rotating-ring-space-station', 0.16, 1.62, -0.05, 0.35], ['communications-satellite', 0.07, 1.3, 0.16, 1.3], ['earth-observation-satellite', 0.07, 1.26, 0.2, 2.2], ['communications-satellite', 0.06, 1.46, -0.13, 0.7], ['earth-observation-satellite', 0.06, 1.34, 0.18, 2.8], ['communications-satellite', 0.05, 1.55, 0.11, 1.8]] as const).map(([name, size, out, pace, steep], n) => ({ name, size, out, pace, steep, n, mesh: undefined as Mesh | undefined, fine: '' }));
  constructor(private readonly models: Models, signs: HTMLElement, pick: (id: Quarters) => void) {
    const ball = new SphereGeometry(1, 96, 64);
    const back = 'varying vec3 vOn; varying vec3 vEye; void main() { vOn = position; vec4 p = modelMatrix * vec4(position, 1.0); vEye = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
    const ground = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: back, fragmentShader: `uniform vec3 towns[18]; uniform float uTime; uniform vec3 uSun; varying vec3 vOn; varying vec3 vEye; ${NOISE}
      void main() {
        vec3 n = normalize(vOn);
        vec3 look = normalize(cameraPosition - vEye);
        // The nearest capital and the one after it: where they meet, a road of light runs.
        float first = -1.0, second = -1.0;
        for (int i = 0; i < 18; i++) { float d = dot(n, towns[i]); if (d > first) { second = first; first = d; } else if (d > second) second = d; }
        float away = acos(clamp(first, -1.0, 1.0)), next = acos(clamp(second, -1.0, 1.0));
        float high = many(n * 4.6);
        float fine = many(n * 13.0 + 5.0);
        float solid = smoothstep(0.49, 0.515, many(n * 2.6 + 1.7) * 0.62 + fine * 0.14 + smoothstep(0.4, 0.05, away) * 0.32);
        vec3 sea = mix(vec3(0.05, 0.13, 0.36), vec3(0.08, 0.52, 0.68), many(n * 3.2 + 9.0));
        vec3 land = mix(vec3(0.42, 0.2, 0.55), vec3(0.93, 0.5, 0.62), smoothstep(0.32, 0.66, high));
        land = mix(land, vec3(0.98, 0.78, 0.6), smoothstep(0.55, 0.72, fine) * 0.7);
        land = mix(land, vec3(0.25, 0.62, 0.62), smoothstep(0.55, 0.7, many(n * 3.0 + 21.0)));
        land *= 0.72 + 0.5 * fine;
        float cold = smoothstep(0.86, 0.93, abs(n.y) + (high - 0.5) * 0.12);
        vec3 colour = mix(mix(sea, land, solid), vec3(0.86, 0.93, 1.0), cold);
        float shore = solid * (1.0 - solid) * 4.0;
        float light = dot(n, uSun);
        float day = smoothstep(-0.18, 0.45, light);
        float cloud = smoothstep(0.52, 0.72, many(spin(n + uSun * 0.02, uTime * 0.012) * 3.4 + uTime * 0.01));
        colour *= 1.0 - cloud * 0.25;
        colour += (1.0 - solid) * day * vec3(1.0, 0.86, 0.8) * pow(max(dot(reflect(-uSun, n), look), 0.0), 34.0) * 0.6;
        colour = mix(colour * vec3(0.2, 0.17, 0.42), colour * 1.12, day);
        // What shines by itself: the cities as rings and streets, the roads between them, the reefs along the coast.
        float dark = 1.0 - day * 0.55;
        float width = fwidth(away) + 0.0015;
        float ring = 0.0;
        for (int i = 1; i < 5; i++) ring += smoothstep(width * 1.6, 0.0, abs(away - 0.026 * float(i))) * (1.0 - float(i) * 0.13);
        vec3 cell = abs(fract(n * 64.0) - 0.5);
        float street = smoothstep(0.42, 0.49, max(cell.x, max(cell.y, cell.z))) * smoothstep(0.24, 0.05, away) * solid;
        float houses = step(0.62, roll(floor(n * 150.0))) * smoothstep(0.21, 0.03, away + fine * 0.1) * solid;
        float road = smoothstep(0.012, 0.0, abs(next - away)) * (0.35 + 0.65 * smoothstep(0.75, 1.0, sin(away * 60.0 - uTime * 3.0)));
        colour += dark * (ring * vec3(0.4, 0.95, 1.0) + street * vec3(1.0, 0.66, 0.34) * 0.8 + houses * vec3(1.0, 0.82, 0.55) * 0.8 + road * vec3(0.45, 0.75, 1.0) * 0.7);
        colour += dark * shore * vec3(0.1, 0.9, 0.85) * 0.5 * smoothstep(0.45, 0.62, many(n * 6.0 + 30.0));
        colour += vec3(0.5, 0.5, 1.0) * pow(1.0 - max(dot(n, look), 0.0), 3.0) * (0.3 + 0.7 * day);
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }` });
    const clouds = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: back, transparent: true, depthWrite: false, fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec3 vOn; ${NOISE}
      void main() {
        vec3 n = normalize(vOn);
        // Wind: every belt drifts its own way, and curls.
        float belt = sin(n.y * 7.0) * 0.5 + 0.5;
        vec3 p = spin(n, uTime * (0.008 + 0.012 * belt));
        p += 0.16 * vec3(noise(p * 3.0 + 5.0), noise(p * 3.0 + 11.0), noise(p * 3.0 + 17.0));
        float thick = smoothstep(0.55, 0.76, many(p * 3.4 + uTime * 0.01));
        float storm = smoothstep(0.64, 0.78, noise(p * 2.3 + 40.0)) * smoothstep(0.35, 0.6, many(p * 5.0));
        float snow = smoothstep(0.9, 1.1, abs(asin(n.y)));
        float rain = storm * step(0.55, fract(n.y * 90.0 + n.x * 24.0 + uTime * 1.6)) * (1.0 - snow);
        float flakes = snow * step(0.93, roll(floor((n + vec3(0.0, uTime * 0.004, 0.0)) * 120.0))) * 0.8;
        float day = smoothstep(-0.12, 0.25, dot(n, uSun));
        vec3 cell = floor(p * 5.0);
        float flash = storm * step(0.962, roll(cell + floor(uTime * 5.0))) * smoothstep(0.72, 0.2, length(fract(p * 5.0) - 0.5));
        float wind = smoothstep(0.9, 1.0, sin(p.y * 60.0 + many(p * 2.0) * 14.0)) * smoothstep(0.4, 0.8, noise(vec3(p.x * 3.0 - uTime * 0.22, p.y * 12.0, p.z * 3.0))) * 0.28;
        vec3 colour = mix(vec3(1.0, 0.93, 0.98), vec3(0.42, 0.36, 0.66), storm * 0.75);
        colour = mix(colour * vec3(0.2, 0.2, 0.44), colour, day);
        colour += flash * vec3(1.0, 0.95, 0.75) * 2.4;
        float cover = max(max(thick * 0.66, storm * 0.74), max(wind * day, flakes));
        gl_FragColor = vec4(mix(colour, vec3(0.62, 0.78, 1.0), rain * 0.5), clamp(cover + flash, 0.0, 0.97));
        #include <colorspace_fragment>
      }` });
    const air = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: back, transparent: true, depthWrite: false, side: BackSide, blending: AdditiveBlending, fragmentShader: `uniform vec3 uSun; varying vec3 vOn; varying vec3 vEye;
      void main() { vec3 n = normalize(vOn); float edge = pow(clamp(dot(n, normalize(vEye - cameraPosition)) * 2.6, 0.0, 1.0), 2.4); float day = 0.25 + 0.75 * smoothstep(-0.3, 0.4, dot(n, uSun)); gl_FragColor = vec4(mix(vec3(0.5, 0.45, 1.0), vec3(0.62, 0.78, 1.0), day), edge * day * 0.8); }` });
    // A shield of six-sided cells around the planet. A wave runs over it now and then.
    const shield = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: back, transparent: true, depthWrite: false, blending: AdditiveBlending, fragmentShader: `uniform float uTime; varying vec3 vOn; varying vec3 vEye;
      float comb(vec2 p) { p *= vec2(1.0, 1.1547); vec2 r = vec2(1.0, 1.7320508), a = mod(p, r) - r * 0.5, b = mod(p - r * 0.5, r) - r * 0.5; vec2 g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return 0.5 - max(dot(g, normalize(r)), g.x); }
      void main() { vec3 n = normalize(vOn); vec3 w = pow(abs(n), vec3(6.0)); w /= w.x + w.y + w.z; float edge = comb(n.yz * 15.0) * w.x + comb(n.xz * 15.0) * w.y + comb(n.xy * 15.0) * w.z;
        float line = smoothstep(0.05, 0.0, edge); float wave = smoothstep(0.24, 0.0, abs(n.y * 0.8 + n.x * 0.5 - mod(uTime * 0.22, 3.4) + 1.7)); float rim = pow(1.0 - abs(dot(n, normalize(cameraPosition - vEye))), 2.2);
        gl_FragColor = vec4(vec3(0.4, 0.82, 1.0) * line * (rim * 0.5 + wave * 0.55), 1.0); }` });
    const bandOf = new RingGeometry(1.7, 2.5, 160, 1);
    const band = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: back, transparent: true, depthWrite: false, side: DoubleSide, fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec3 vOn; varying vec3 vEye; ${NOISE}
      void main() { float r = length(vOn.xy); float a = atan(vOn.y, vOn.x); float line = noise(vec3(r * 46.0, 0.0, 0.0)) * 0.6 + noise(vec3(r * 130.0, 3.0, 0.0)) * 0.4;
        float grain = step(0.965, roll(floor(vec3(r * 150.0, (a + uTime * 0.02) * 130.0, 1.0)))); float along = dot(vEye, uSun); float shade = along < 0.0 && length(vEye - uSun * along) < 1.0 ? 0.16 : 1.0;
        float cover = smoothstep(1.7, 1.78, r) * smoothstep(2.5, 2.38, r) * smoothstep(0.2, 0.75, line) * (1.0 - 0.8 * smoothstep(0.03, 0.0, abs(r - 2.08)));
        gl_FragColor = vec4(mix(vec3(0.62, 0.45, 0.95), vec3(1.0, 0.76, 0.72), line) * shade + grain * vec3(0.7, 0.9, 1.0), cover * 0.72); 
        #include <colorspace_fragment>
      }` });
    const hoop = new Mesh(bandOf, band);
    hoop.rotation.set(1.22, 0.3, 0);
    this.scene.add(hoop);
    this.gone.push(bandOf, band);
    for (const [size, tint] of [[0.13, '#7d5a72'], [0.075, '#466f82']] as const) {
      const skin = new MeshLambertMaterial({ color: tint });
      const moon = new Mesh(ball, skin);
      moon.scale.setScalar(size);
      this.moons.push(moon);
      this.scene.add(moon);
      this.gone.push(skin);
    }
    // The sky behind: a cloud of gas in two colours.
    const gas = new ShaderMaterial({ uniforms: this.uniforms, vertexShader: back, side: BackSide, depthWrite: false, fragmentShader: `varying vec3 vOn; ${NOISE}
      void main() { vec3 n = normalize(vOn); float a = many(n * 2.0 + 3.0), b = many(n * 3.1 + 13.0); vec3 c = vec3(0.022, 0.016, 0.07) + vec3(0.3, 0.08, 0.36) * pow(smoothstep(0.42, 0.8, a), 1.5) + vec3(0.03, 0.22, 0.36) * pow(smoothstep(0.45, 0.8, b), 1.5); gl_FragColor = vec4(c + (roll(floor(n * 700.0)) - 0.5) * 0.006, 1.0);
        #include <colorspace_fragment>
      }` });
    const behind = new Mesh(ball, gas);
    behind.scale.setScalar(40);
    behind.renderOrder = -5;
    this.scene.add(behind);
    this.gone.push(gas);
    for (const [size, material] of [[1.045, shield], [1, ground], [1.022, clouds], [1.14, air]] as const) { const mesh = new Mesh(ball, material); mesh.scale.setScalar(size); this.scene.add(mesh); this.gone.push(material); }
    const dots = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(Array.from({ length: 1100 }, () => new Vector3().randomDirection().multiplyScalar(28).toArray()).flat()), 3));
    const stars = new PointsMaterial({ color: '#dcd6ff', size: 0.07, transparent: true, opacity: 0.8 });
    this.scene.add(new Points(dots, stars));
    this.gone.push(ball, dots, stars);
    for (const [id, [lat, lon, name]] of Object.entries(CAPITALS) as [Quarters, [number, number, string]][]) {
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'sign city globe';
      pin.textContent = name;
      pin.hidden = true;
      pin.addEventListener('click', () => pick(id));
      signs.append(pin);
      this.pins.push([id, pin, onBall(lat, lon, 1.02)]);
    }
    this.scene.add(this.sun, new AmbientLight('#b9b0ff', 1.2));
    this.gone.push(this.metal);
  }
  at(id: Quarters) {
    const [lat, lon] = CAPITALS[id];
    Object.assign(this.aim, { lat, lon: lon + Math.round((this.aim.lon - lon) / 360) * 360 });
  }
  drag(dx: number, dy: number) {
    const by = 0.075 * (this.eye.far - 1);
    this.aim.lon -= dx * by * 1.4;
    this.aim.lat = Math.max(-75, Math.min(75, this.aim.lat + dy * by));
    this.rested = 0;
  }
  draw(renderer: WebGLRenderer, dt: number, time: number, still: boolean) {
    const { eye, aim, camera, uniforms } = this;
    this.rested += dt;
    // Left alone, it turns.
    if (this.rested > 4 && !still) aim.lon += dt * 1.6;
    const ease = 1 - Math.exp(-dt * 5);
    for (const key of ['lon', 'lat', 'far'] as const) eye[key] += (aim[key] - eye[key]) * ease;
    camera.position.copy(onBall(eye.lat, eye.lon, eye.far * Math.max(1, 0.95 / camera.aspect)));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    uniforms.uTime.value = time;
    // The sun stands to the left behind whoever looks, so there is always a morning, and a night side with its lights.
    uniforms.uSun.value.copy(onBall(eye.lat * 0.4 + 22, eye.lon - 62));
    for (const [n, moon] of this.moons.entries()) { const angle = time * (0.05 - n * 0.09) + n * 2.6 + 0.8; moon.position.set(Math.cos(angle) * (2.15 + n * 0.75), Math.sin(angle * 1.3) * 0.7, Math.sin(angle) * (2.15 + n * 0.75)); }
    this.sun.position.copy(uniforms.uSun.value);
    for (const one of this.orbits) {
      const real = this.models.name(one.name, 2);
      if (real !== one.fine) {
        if (one.mesh) this.scene.remove(one.mesh);
        this.scene.add((one.mesh = new Mesh(this.models.shape(real).geometry, this.metal)));
        one.fine = real;
      }
      const angle = time * one.pace + one.n * 2.1;
      const [c, s] = [Math.cos(angle) * one.out, Math.sin(angle) * one.out];
      one.mesh!.position.set(c, s * Math.sin(one.steep), s * Math.cos(one.steep));
      one.mesh!.scale.setScalar(one.size);
      one.mesh!.rotation.set(one.steep, time * 0.2 + one.n, 0.4);
    }
    renderer.setRenderTarget(null);
    renderer.setClearColor('#1b174c');
    renderer.render(this.scene, camera);
    const { clientWidth: w, clientHeight: h } = renderer.domElement;
    const taken: [number, number, number][] = [];
    const spot = new Vector3();
    for (const [, pin, place] of this.pins) {
      const front = place.dot(camera.position) > 1.12;
      spot.copy(place).project(camera);
      const [x, y] = [(spot.x / 2 + 0.5) * w, (0.5 - spot.y / 2) * h];
      const half = (pin.textContent?.length ?? 0) * 4.2 + 18;
      const shown = front && roomy(renderer.domElement, x, y, half) && taken.every(([tx, ty, th]) => Math.abs(tx - x) > th + half || Math.abs(ty - y) > 34);
      pin.hidden = !shown;
      if (!shown) continue;
      taken.push([x, y, half]);
      pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  hide() {
    this.pins.forEach(([, pin]) => (pin.hidden = true));
  }
  dispose() {
    this.pins.forEach(([, pin]) => pin.remove());
    this.gone.forEach((one) => one.dispose());
  }
}
