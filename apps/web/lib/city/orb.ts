import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, Points, ShaderMaterial, SphereGeometry } from 'three';
import { LOGO } from '@/lib/logo';
import { shared } from './looks';

/** Spots spread over the owner's logo, from -1 to 1. */
function mark(many: number) {
  const pen = document.createElement('canvas').getContext('2d')!;
  const strokes = LOGO.map((path) => new Path2D(path));
  const spots = new Float32Array(many * 2);
  for (let n = 0, tries = 0; n < many && tries < many * 40; tries++) {
    const [x, y] = [Math.random() * 290, Math.random() * 320];
    if (!strokes.some((stroke) => pen.isPointInPath(stroke, x, y))) continue;
    spots.set([(x - 145) / 160, (160 - y) / 160], n * 2);
    n++;
  }
  return spots;
}

/** Ziva: a ball of gold and white lights. Now and then the lights gather into the sign of the house. */
export function orb(many = 1500) {
  const geometry = new BufferGeometry();
  const ball = new Float32Array(many * 3);
  const sign = new Float32Array(many * 4);
  const shape = mark(many);
  for (let n = 0; n < many; n++) {
    const y = 1 - (2 * (n + 0.5)) / many;
    const around = n * 2.399963;
    const wide = Math.sqrt(1 - y * y);
    const r = n % 5 ? 1 : 0.55 + Math.random() * 0.4;
    ball.set([Math.cos(around) * wide * r, y * r, Math.sin(around) * wide * r], n * 3);
    sign.set([shape[n * 2], shape[n * 2 + 1], (Math.random() - 0.5) * 0.14, Math.random()], n * 4);
  }
  geometry.setAttribute('position', new BufferAttribute(ball, 3)).setAttribute('sign4', new BufferAttribute(sign, 4));
  const material = new ShaderMaterial({
    uniforms: { ...shared, size: { value: 1 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `attribute vec4 sign4; uniform float uTime; uniform float uBend; uniform vec2 uAt; uniform float size; varying float vGlow; varying float vGold;
      void main() {
        float beat = mod(uTime, 16.0);
        float t = clamp(smoothstep(8.5, 10.2, beat + sign4.w * 0.7) - smoothstep(14.0, 15.2, beat + sign4.w * 0.7), 0.0, 1.0);
        float turn = uTime * 0.22; float c = cos(turn), s = sin(turn);
        vec3 ball = vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s);
        ball *= 1.0 + 0.035 * sin(uTime * 1.6 + sign4.w * 40.0);
        vec3 spot = mix(ball, vec3(sign4.xyz * vec3(0.72, 0.72, 1.0)), t);
        vec4 there = modelMatrix * vec4(spot, 1.0);
        vec2 off = there.xz - uAt; there.y -= dot(off, off) * uBend;
        vec4 seen = viewMatrix * there;
        gl_Position = projectionMatrix * seen;
        gl_PointSize = clamp(size * (0.055 + sign4.w * 0.05) / -seen.z, 1.2, 14.0);
        vGlow = 0.45 + 0.55 * sin(uTime * 2.2 + sign4.w * 90.0) * 0.5 + 0.28;
        vGold = smoothstep(-0.2, 0.75, position.y + (sign4.w - 0.5) * 0.7);
      }`,
    fragmentShader: `varying float vGlow; varying float vGold;
      void main() { float d = length(gl_PointCoord - 0.5); float soft = smoothstep(0.5, 0.18, d); gl_FragColor = vec4(mix(vec3(0.95, 0.94, 1.0), vec3(1.0, 0.72, 0.3), vGold) * vGlow * 1.5, soft); }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  // Its heart is dark, so that the lights can be seen by day.
  const heart = new Mesh(new SphereGeometry(0.93, 40, 28), new ShaderMaterial({
    uniforms: shared,
    vertexShader: `uniform float uBend; uniform vec2 uAt; varying vec3 vSide; varying vec3 vLook;
      void main() { vec4 there = modelMatrix * vec4(position, 1.0); vSide = position; vLook = normalize(there.xyz - cameraPosition); vec2 off = there.xz - uAt; there.y -= dot(off, off) * uBend; gl_Position = projectionMatrix * viewMatrix * there; }`,
    fragmentShader: `uniform float uTime; varying vec3 vSide; varying vec3 vLook;
      void main() { vec3 side = normalize(vSide); float high = side.y + 0.12 * sin(side.x * 4.0 + uTime * 0.6);
        vec3 colour = mix(vec3(0.018, 0.02, 0.11), vec3(0.06, 0.03, 0.1), smoothstep(-0.6, 0.2, high)); colour = mix(colour, vec3(0.62, 0.25, 0.05), smoothstep(0.1, 1.0, high) * 0.85);
        float rim = pow(1.0 - clamp(dot(-vLook, side), 0.0, 1.0), 2.4); gl_FragColor = vec4(colour + vec3(0.62, 0.55, 1.0) * rim * 0.8, 1.0); }`,
  }));
  heart.frustumCulled = false;
  points.add(heart);
  return points;
}
