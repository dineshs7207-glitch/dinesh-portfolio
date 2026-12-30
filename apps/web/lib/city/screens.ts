import { CanvasTexture, DoubleSide, LinearMipmapLinearFilter, ShaderMaterial, SRGBColorSpace } from 'three';
import { LOGO } from '@/lib/logo';
import { shared } from './looks';

/** What is shown on the big screens. `paid`: somebody rents the place. */
export interface Ad { title: string; line: string; tone?: string }
export const OWN_ADS: Ad[] = [
  { title: 'Dinesh Revanth', line: 'dineshrevanths.tech' }, { title: 'Now building', line: 'Websites, apps and AI agents' }, { title: 'YouTube', line: 'Two channels, one city', tone: '#e5484d' }, { title: 'Instagram', line: 'Follow the making of', tone: '#d6568f' },
  { title: 'LinkedIn', line: "Let's work together", tone: '#3f74d1' }, { title: 'Ziva', line: 'Just call her name', tone: '#c9963f' }, { title: 'Your ad here', line: 'This screen is free', tone: '#33a389' }, { title: 'Have an idea?', line: 'Tell me about it', tone: '#7a63e8' },
];
const TONES = ['#5a4bd6', '#1f1a4d', '#e5674f', '#2f8fc4', '#c9519a', '#33a389'];
const [COLUMNS, ROWS, CELL] = [2, 7, [512, 256] as const];
/** Things that nobody can buy yet, told by light. */
export const LIGHTS: Ad[] = [];

/** One picture that holds everything, and the screens that show a part of it, one after the other, like on Times Square. */
export function screens(sharp = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = CELL[0] * COLUMNS * sharp;
  canvas.height = CELL[1] * (ROWS + 1) * sharp;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 8;
  const uniforms = { ...shared, map: { value: map }, many: { value: 1 } };
  const paint = (paid: Ad[]) => {
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    // Those who pay come first and more often.
    const list = [...paid, ...OWN_ADS].slice(0, COLUMNS * ROWS);
    uniforms.many.value = list.length;
    const font = getComputedStyle(document.body).getPropertyValue('--city-font') || 'system-ui, sans-serif';
    const fit = (text: string, size: number, weight: number, wide: number) => { do pen.font = `${weight} ${size}px ${font}`; while (pen.measureText(text).width > wide && (size -= 3) > 12); };
    for (const [n, { title, line, tone }] of list.entries()) {
      const [x, y] = [(n % COLUMNS) * CELL[0], Math.floor(n / COLUMNS) * CELL[1]];
      pen.save();
      pen.beginPath(); pen.rect(x, y, ...CELL); pen.clip();
      pen.fillStyle = tone ?? TONES[n % TONES.length];
      pen.fillRect(x, y, ...CELL);
      pen.fillStyle = 'rgb(255 255 255 / .13)';
      pen.beginPath(); pen.arc(x + 430, y + 40, 150, 0, 7); pen.fill();
      pen.beginPath(); pen.arc(x + 470, y + 250, 90, 0, 7); pen.fill();
      if (!n && !paid.length) { pen.save(); pen.translate(x + 390, y + 66); pen.scale(0.32, 0.32); pen.fillStyle = '#fff'; LOGO.forEach((path) => pen.fill(new Path2D(path))); pen.restore(); }
      pen.fillStyle = '#fff';
      fit(title, 62, 700, 430);
      pen.fillText(title, x + 36, y + 130);
      fit(line, 32, 500, 430);
      pen.globalAlpha = 0.86;
      pen.fillText(line, x + 38, y + 184);
      pen.restore();
    }
    const y = CELL[1] * ROWS;
    pen.fillStyle = '#1d1746';
    pen.fillRect(0, y, CELL[0] * COLUMNS, CELL[1]);
    pen.fillStyle = '#ffd98c';
    fit(list.slice(0, 4).map(({ title }) => title).join('   •   ') + '   •', 92, 600, CELL[0] * COLUMNS - 20);
    pen.textBaseline = 'middle';
    pen.fillText(list.slice(0, 4).map(({ title }) => title).join('   •   ') + '   •', 10, y + CELL[1] / 2);
    pen.textBaseline = 'alphabetic';
    map.needsUpdate = true;
  };
  const material = new ShaderMaterial({
    uniforms, side: DoubleSide,
    vertexShader: `uniform vec2 uAt; uniform float uBend; varying vec2 vOn; varying vec3 vSpot; varying float vNumber; varying float vLong;
      void main() {
        vOn = vec2(position.x + 0.5, position.y);
        vec4 p = instanceMatrix * vec4(position.xyz, 1.0);
        vec3 root = instanceMatrix[3].xyz;
        vNumber = floor(fract(sin(dot(floor(root.xz + 0.5), vec2(12.9898, 78.233))) * 43758.5453) * 31.0);
        vLong = length(instanceMatrix[0].xyz) / length(instanceMatrix[1].xyz);
        vSpot = p.xyz;
        vec2 off = p.xz - uAt; p.y -= dot(off, off) * uBend;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float many; uniform float uTime; uniform float uNight; uniform vec3 uSky; uniform vec2 uHaze; varying vec2 vOn; varying vec3 vSpot; varying float vNumber; varying float vLong;
      vec3 ad(float n, vec2 at) { n = mod(n, many); vec2 cell = vec2(mod(n, 2.0), floor(n / 2.0)); return texture2D(map, vec2((cell.x + at.x) / 2.0, 1.0 - (cell.y + 1.0 - at.y) / 8.0)).rgb; }
      void main() {
        vec2 at = vOn;
        vec3 colour;
        if (vLong > 5.0) colour = texture2D(map, vec2(fract(at.x * vLong * 0.125 + uTime * 0.05), at.y / 8.0)).rgb;
        else {
          float beat = uTime / 7.0 + vNumber * 0.37;
          float n = floor(beat) + vNumber;
          float slide = smoothstep(0.9, 1.0, fract(beat));
          // One pushes the other out, upwards or to the side.
          vec2 push = mod(vNumber, 2.0) < 0.5 ? vec2(slide, 0.0) : vec2(0.0, slide);
          vec2 to = at + push;
          float next = step(1.0, max(to.x, to.y));
          colour = ad(n + next, clamp(fract(to), 0.004, 0.996));
        }
        if (!gl_FrontFacing) colour = vec3(0.72, 0.68, 0.9);
        vec2 edge = min(at, 1.0 - at) * vec2(vLong, 1.0);
        colour = mix(vec3(0.96, 0.95, 1.0), colour, step(0.035, min(edge.x, edge.y)));
        colour *= mix(0.98, 1.25, uNight);
        float far = length(vSpot.xz - cameraPosition.xz);
        gl_FragColor = vec4(mix(colour, uSky, smoothstep(uHaze.x, uHaze.y, far)), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  // The same pictures as light in the air: round, turning, with fine lines that run upwards.
  const holo = new ShaderMaterial({
    uniforms, side: DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `uniform vec2 uAt; uniform float uBend; uniform float uTime; varying vec2 vOn; varying vec3 vSpot; varying float vNumber; varying float vFace;
      void main() {
        vec3 root = instanceMatrix[3].xyz;
        vNumber = floor(fract(sin(dot(floor(root.xz + 0.5), vec2(12.9898, 78.233))) * 43758.5453) * 31.0);
        float turn = uTime * 0.35 + vNumber; float c = cos(turn), s = sin(turn);
        vec3 own = vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s);
        vOn = uv;
        vec4 p = instanceMatrix * vec4(own, 1.0);
        p.y += 0.12 * sin(uTime * 1.3 + vNumber);
        vSpot = p.xyz;
        vec3 side = normalize(vec3(own.x, 0.0, own.z)); vFace = dot(side, normalize(cameraPosition - p.xyz));
        vec2 off = p.xz - uAt; p.y -= dot(off, off) * uBend;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float many; uniform float uTime; uniform float uNight; uniform vec2 uHaze; varying vec2 vOn; varying vec3 vSpot; varying float vNumber; varying float vFace;
      void main() {
        vec2 at = vec2(fract(vOn.x * 2.0), vOn.y);
        float beat = uTime / 8.0 + vNumber * 0.41;
        float n = mod(floor(beat) + vNumber + floor(vOn.x * 2.0), many);
        float turnOver = smoothstep(0.92, 1.0, fract(beat)) + 1.0 - smoothstep(0.0, 0.08, fract(beat));
        vec2 cell = vec2(mod(n, 2.0), floor(n / 2.0));
        vec2 look = vec2(gl_FrontFacing ? at.x : at.x, at.y);
        vec4 there = texture2D(map, vec2((cell.x + clamp(look.x, 0.01, 0.99)) / 2.0, 1.0 - (cell.y + 1.0 - clamp(look.y, 0.01, 0.99)) / 8.0));
        float letters = smoothstep(0.55, 0.95, min(there.r, min(there.g, there.b)));
        float away = length(vSpot - cameraPosition);
        float lines = 0.86 + 0.14 * sin((vOn.y * 60.0 - uTime * 2.4) * 6.2832 * step(away, 60.0));
        float edge = smoothstep(0.0, 0.05, vOn.y) * smoothstep(1.0, 0.95, vOn.y);
        vec3 colour = mix(there.rgb * 1.25 + vec3(0.02, 0.12, 0.2), vec3(1.0), letters);
        float strong = mix(0.42, 0.98, letters) * lines * edge * (1.0 - 0.8 * turnOver);
        strong *= vFace > 0.0 ? 1.0 : 0.16;
        strong += (1.0 - edge) * 0.8 * step(0.0, vFace);
        gl_FragColor = vec4(colour * mix(1.0, 1.5, uNight), strong * (1.0 - smoothstep(uHaze.x * 1.5, uHaze.y * 0.75, away)));
        #include <colorspace_fragment>
      }`,
  });
  const cloth = material.clone();
  Object.assign(cloth, { uniforms, vertexShader: material.vertexShader.replace('vSpot = p.xyz;', 'float loose = 0.5 - position.x; p.y += sin(uTime * 5.0 - loose * 13.0) * 0.32 * loose; p.xz += normalize(instanceMatrix[2].xz) * sin(uTime * 6.0 - loose * 11.0) * 0.4 * loose; vSpot = p.xyz;').replace('void main() {', 'uniform float uTime;\n void main() {'), fragmentShader: material.fragmentShader.replace('if (!gl_FrontFacing) colour = vec3(0.72, 0.68, 0.9);', '').replace('vec2 at = vOn;', 'vec2 at = vec2(gl_FrontFacing ? vOn.x : 1.0 - vOn.x, vOn.y);') });
  paint([]);
  return { material, holo, cloth, paint, dispose: () => { map.dispose(); material.dispose(); holo.dispose(); cloth.dispose(); } };
}
