import { AdditiveBlending, BufferAttribute, BufferGeometry, ConeGeometry, DoubleSide, Group, LinearMipmapLinearFilter, Mesh, PlaneGeometry, Points, ShaderMaterial, TextureLoader } from 'three';
import { shared } from './looks';

const BEND = 'uniform float uBend; uniform vec2 uAt; vec4 bent(vec4 there) { vec2 off = there.xz - uAt; there.y -= dot(off, off) * uBend; return there; }';
/** The owner, large and made of light, above the middle of the city. The picture is the photo itself: nothing about the face is changed. */
export function you() {
  const map = new TextureLoader().load('/city/you.png');
  map.minFilter = LinearMipmapLinearFilter;
  map.anisotropy = 8;
  const uniforms = { ...shared, map: { value: map }, size: { value: 1 } };
  const all = new Group();
  const picture = new Mesh(new PlaneGeometry(1, 1, 100, 100).translate(0, 0.5, 0), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: `${BEND} uniform sampler2D map; varying vec2 vAt; void main() { vAt = uv; float deep = texture2D(map, uv).g; gl_Position = projectionMatrix * viewMatrix * bent(modelMatrix * vec4(position.xy, deep * 0.12, 1.0)); }`,
    fragmentShader: `uniform sampler2D map; uniform float uTime; uniform float uNight; varying vec2 vAt;
      void main() {
        vec3 there = texture2D(map, vAt).rgb;
        float shown = smoothstep(0.35, 0.75, there.b) * smoothstep(0.0, 0.16, vAt.y);
        if (shown < 0.01) discard;
        float line = 0.93 + 0.07 * sin((vAt.y * 130.0 - uTime * 1.6) * 6.2832);
        float wave = smoothstep(0.03, 0.0, abs(fract(vAt.y - uTime * 0.07) - 0.5)) * 0.18;
        float bright = there.r;
        vec3 colour = mix(vec3(0.03, 0.07, 0.3), vec3(0.16, 0.42, 0.85), smoothstep(0.0, 0.42, bright));
        colour = mix(colour, vec3(0.62, 0.9, 1.0), smoothstep(0.36, 0.78, bright));
        colour = mix(colour, vec3(1.0), smoothstep(0.76, 1.0, bright) * 0.8);
        float rim = smoothstep(0.95, 0.5, there.b);
        colour += vec3(0.4, 0.8, 1.0) * (rim * 0.7 + wave);
        gl_FragColor = vec4(colour * line * mix(1.0, 1.2, uNight), shown * 0.93);
        #include <colorspace_fragment>
      }`,
  }));
  const cone = new Mesh(new ConeGeometry(0.5, 0.5, 60, 1, true).rotateX(Math.PI).translate(0, -0.1, 0), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: `${BEND} varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * viewMatrix * bent(modelMatrix * vec4(position, 1.0)); }`,
    fragmentShader: 'uniform float uTime; varying vec2 vAt; void main() { float beam = 0.6 + 0.4 * sin(vAt.x * 75.4 + uTime * 0.8); gl_FragColor = vec4(vec3(0.35, 0.7, 1.0), (0.05 + 0.26 * vAt.y) * beam); }',
  }));
  const many = 420;
  const spots = new Float32Array(many * 3).map(() => Math.random());
  const sparks = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(spots, 3)), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `${BEND} uniform float uTime; uniform float size; varying float vGlow; void main() { float up = fract(position.y + uTime * (0.02 + position.z * 0.03)); float angle = position.x * 6.2832 + uTime * 0.12; float wide = 0.34 + 0.3 * position.z; vec4 seen = viewMatrix * bent(modelMatrix * vec4(cos(angle) * wide, up * 1.1 - 0.2, sin(angle) * wide, 1.0)); gl_Position = projectionMatrix * seen; gl_PointSize = clamp(size * 0.16 / -seen.z, 1.0, 9.0); vGlow = sin(up * 3.1416); }`,
    fragmentShader: 'varying float vGlow; void main() { gl_FragColor = vec4(0.6, 0.9, 1.0, smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vGlow); }',
  }));
  for (const one of [cone, picture, sparks]) { one.frustumCulled = false; all.add(one); }
  picture.renderOrder = 3;
  return { all, uniforms, dispose: () => { map.dispose(); for (const one of [cone, picture, sparks]) { one.geometry.dispose(); (one.material as ShaderMaterial).dispose(); } } };
}
