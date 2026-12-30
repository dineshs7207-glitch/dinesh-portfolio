import { Color, ShaderChunk, DoubleSide, MeshLambertMaterial, ShaderMaterial, BackSide, Vector2, Vector3, type Material, type WebGLProgramParametersWithUniforms } from 'three';

/** Shared by everything that is drawn: the time of day, the haze, and how strongly the world bends away. */
export const shared = {
  uTime: { value: 0 }, uNight: { value: 0 }, uAt: { value: new Vector2() }, uBend: { value: 0.0004 },
  uSky: { value: new Color() }, uTop: { value: new Color() }, uHaze: { value: new Vector2(200, 420) }, uSun: { value: new Vector3(0, 1, 0) }, uGlow: { value: new Color('#ffffff') }, uWet: { value: 0 },
};

const HEAD = /* glsl */ `
attribute vec4 place4; attribute vec4 facing4;
#ifdef LIVE
attribute vec4 go;
#endif
uniform vec2 uAt; uniform float uBend; uniform float uTime;
varying float vKind; varying float vOpen; varying vec3 vSpot; varying vec3 vSide; varying vec3 vOwn;
`;
/** Legs and arms swing around hips and shoulders. \`go\`: where in the step, how far, sitting, how high it hops. */
const SWING = /* glsl */ `
#ifdef LIVE
{
  float limb = floor(facing4.w * 127.0 + 0.5);
  if (limb > 9.5) {
    float side = mod(limb, 2.0) < 0.5 ? 1.0 : -1.0;
    bool arm = position.y > 0.12 && go.z < 1.6;
    float hinge = arm ? 0.52 : (go.z > 1.5 ? 0.13 : 0.2);
    float bend = side * sin(go.x) * go.y * (arm ? 0.9 : 1.25);
    if (go.z > 0.5 && go.z < 1.5) bend = arm ? -0.75 : -1.3;
    if (go.w > 0.0 && arm) bend = -2.3 + side * sin(go.x) * 0.5;
    vec2 leg = vec2(transformed.y - hinge, transformed.z);
    float c = cos(bend), s = sin(bend);
    transformed.y = hinge + leg.x * c + leg.y * s;
    transformed.z = leg.y * c - leg.x * s;
  }
  // The free ones have one skin over everything: how much a spot belongs to the left or the right leg is written in its colour.
  if (limb == 8.0) {
    float hold = color.a * 255.0 / 127.0 - 128.0 / 127.0;
    float bend = (go.z > 0.5 && go.z < 1.5 ? -1.35 * abs(hold) : hold * sin(go.x) * go.y * 1.1);
    vec2 leg = vec2(transformed.y - 0.26, transformed.z);
    float c = cos(bend), s = sin(bend);
    transformed.y = 0.26 + leg.x * c + leg.y * s;
    transformed.z = leg.y * c - leg.x * s;
  }
  // They waddle a little, like anything round that walks.
  if (go.z < 1.5) transformed.x += transformed.y * sin(go.x) * 0.11 * min(go.y, 1.0);
  transformed.y += abs(sin(go.x)) * (0.035 * min(go.y, 1.0) + go.w);
}
#endif
`;
const PLACE = /* glsl */ `
vec4 mvPosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
vSpot = mvPosition.xyz;
{
  vec3 facing = normal;
  #ifdef USE_INSTANCING
    facing = mat3(instanceMatrix) * facing;
  #endif
  vSide = mat3(modelMatrix) * facing;
  float span = length(vSide);
  vSide = span > 1e-5 ? vSide / span : vec3(0.0, 1.0, 0.0);
}
{ vec2 off = mvPosition.xz - uAt; mvPosition.y -= dot(off, off) * uBend; }
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;
const TINT = /* glsl */ `
vKind = floor(facing4.w * 127.0 + 0.5);
vOpen = place4.w;
vOwn = vec3(1.0);
vColor = vec4(pow(color.rgb, vec3(2.2)), 1.0);
#ifdef USE_INSTANCING_COLOR
  vOwn = instanceColor;
#endif
#ifdef LIVE
  if (vKind == 6.0 || vKind > 11.5) vColor.rgb = vOwn;
#elif defined(TOWER)
  // The glass takes the colour of the house, the walls only a breath of it.
  if (vKind == 1.0 || vKind == 7.0) vColor.rgb = mix(vColor.rgb, vOwn, 0.86);
  else if (vKind == 0.0) vColor.rgb *= mix(vec3(1.0), vOwn, 0.3);
#else
  if (vKind == 6.0) vColor.rgb = vOwn; else vColor.rgb *= vOwn;
#endif
`;
const FRAG = /* glsl */ `
uniform float uNight; uniform float uTime; uniform vec3 uSky; uniform vec3 uTop; uniform vec2 uHaze; uniform vec3 uGlow;
varying float vKind; varying float vOpen; varying vec3 vSpot; varying vec3 vSide; varying vec3 vOwn;
float roll(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
/** Everything that was built lies in soft, light colors. Only the people keep their strong ones. */
vec3 gentle(vec3 c) {
  float grey = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(grey), c, 0.94);
  float lift = 0.2 * smoothstep(0.03, 0.16, grey) * (1.0 - smoothstep(0.2, 0.7, grey));
  return mix(c, vec3(0.80, 0.76, 1.0), lift);
}
vec3 shine(vec3 way) { return mix(uSky, uTop, clamp(way.y * 1.4, 0.0, 1.0)); }
`;
const COLOUR = /* glsl */ `
float kind = floor(vKind + 0.5);
float open = kind == 2.0 ? 1.0 : vOpen;
#ifdef LIVE
  vec3 own = mix(vColor.rgb, vec3(0.8, 0.74, 1.0), 0.05);
#else
  vec3 own = gentle(vColor.rgb);
#endif
diffuseColor = vec4(own, 1.0);
vec3 lamp = vec3(0.0);
vec3 look = normalize(vSpot - cameraPosition);
if (kind == 2.0) {
  float on = step(vOpen, 0.34 + uNight * 0.46);
  vec3 warm = mix(vec3(1.0, 0.72, 0.36), vec3(1.0, 0.9, 0.66), fract(vOpen * 7.0));
  diffuseColor.rgb = mix(mix(vec3(0.56, 0.57, 0.95), vec3(1.0, 0.87, 0.66), on), vec3(0.3, 0.27, 0.56), uNight * 0.8);
  lamp = on * warm * warm * mix(0.16, 0.95, uNight);
} else if (kind == 7.0) {
  // Far away a house is a plain block. Its floors and windows are painted on.
  float along = abs(vSide.x) > abs(vSide.z) ? vSpot.z : vSpot.x;
  vec2 cell = vec2(along / 0.62, (vSpot.y - 0.3) / 0.78);
  float blur = fwidth(cell.y);
  float slab = mix(smoothstep(0.24, 0.16, fract(cell.y)), 0.2, clamp(blur * 1.4, 0.0, 1.0));
  float number = roll(floor(cell) + floor(vSide.xz * 9.0 + 0.5) * 17.0);
  float clear = 1.0 - clamp(blur * 0.9, 0.0, 0.75);
  float on = step(number, 0.32 + uNight * 0.2) * (1.0 - slab) * clear;
  diffuseColor.rgb = mix(own * mix(1.0, 0.94 + number * 0.12, clear), vec3(0.95, 0.93, 1.0), slab * 0.72);
  lamp = on * vec3(1.0, 0.7, 0.42) * mix(0.14, 0.85, uNight);
  if (abs(vSide.y) < 0.3) diffuseColor.rgb = mix(diffuseColor.rgb, shine(reflect(look, vSide)), 0.16 * (1.0 - slab));
}
if (kind == 1.0) {
  vec3 back = reflect(look, normalize(vSide));
  float edge = pow(1.0 - clamp(dot(-look, normalize(vSide)), 0.0, 1.0), 3.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, shine(back), 0.2 + 0.45 * edge);
}
// Paint and glass of a car: the sky lies on it, most where it turns away.
if (kind == 9.0) {
  float edge = pow(1.0 - clamp(dot(-look, normalize(vSide)), 0.0, 1.0), 3.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, shine(reflect(look, normalize(vSide))), 0.03 + 0.24 * edge);
}
if (kind == 5.0) diffuseColor.rgb = mix(diffuseColor.rgb, shine(reflect(look, normalize(vSide))), 0.35);
if (kind == 3.0) lamp = vColor.rgb * mix(0.25, 0.95, uNight);
diffuseColor.rgb *= mix(vec3(0.5, 0.45, 0.78), vec3(1.0), clamp(open * 1.06, 0.0, 1.0));
// A soft light along every edge that turns away, as on silk or clay.
float rim = pow(1.0 - clamp(dot(-look, normalize(vSide)), 0.0, 1.0), 3.0);
lamp += mix(uSky, vec3(1.0, 0.93, 0.96), 0.4) * rim * 0.16 * (1.0 - uNight * 0.6) * open;
`;
/** Light wraps around what it falls on, so that nothing has a hard dark side. */
const WRAP = ShaderChunk.lights_lambert_pars_fragment.replace('saturate( dot( geometryNormal, directLight.direction ) )', 'saturate( ( dot( geometryNormal, directLight.direction ) + 0.38 ) / 1.38 )');
const HAZE = /* glsl */ `
#include <opaque_fragment>
{ float far = length(vSpot.xz - cameraPosition.xz); float fog = smoothstep(uHaze.x, uHaze.y, far); gl_FragColor.rgb = mix(gl_FragColor.rgb, uSky, fog); }
`;

function dress(material: MeshLambertMaterial, defines: string[]) {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, shared);
    const define = defines.map((name) => `#define ${name}\n`).join('');
    shader.vertexShader = (define + HEAD + shader.vertexShader)
      .replace('#include <color_vertex>', TINT).replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWING}`).replace('#include <project_vertex>', PLACE);
    shader.fragmentShader = (define + FRAG + shader.fragmentShader)
      .replace('#include <lights_lambert_pars_fragment>', WRAP).replace('#include <color_fragment>', COLOUR).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lamp;').replace('#include <opaque_fragment>', HAZE);
  };
  material.customProgramCacheKey = () => defines.join();
  return material;
}
export function looks() {
  const plain = dress(new MeshLambertMaterial({ vertexColors: true }), ['PLAIN']);
  const tower = dress(new MeshLambertMaterial({ vertexColors: true }), ['TOWER']);
  const live = dress(new MeshLambertMaterial({ vertexColors: true }), ['LIVE']);
  const clear = dress(new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: DoubleSide }), ['CLEAR']);
  clear.onBeforeCompile = ((before) => (shader, renderer) => {
    before.call(clear, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor = vec4(vColor.rgb, 1.0);', 'diffuseColor = vec4(vColor.rgb, 0.26);');
  })(clear.onBeforeCompile);

  const shade = new MeshLambertMaterial({ colorWrite: false, depthWrite: false });

  const bent = /* glsl */ `uniform vec2 uAt; uniform float uBend; varying vec3 vSpot;`;
  const water = new ShaderMaterial({
    uniforms: shared,
    vertexShader: `${bent} void main() { vec4 p = modelMatrix * vec4(position, 1.0); vSpot = p.xyz; vec2 off = p.xz - uAt; p.y -= dot(off, off) * uBend; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uNight; uniform vec3 uSky; uniform vec3 uTop; uniform vec2 uHaze; uniform vec3 uSun; uniform vec3 uGlow; varying vec3 vSpot;
      // Waves from six sides that bend each other, so that no pattern can be seen in them.
      float wave(vec2 p) {
        p += vec2(sin(p.y * 0.23 + uTime * 0.21), sin(p.x * 0.19 - uTime * 0.17)) * 1.9 + vec2(sin(p.y * 0.071), sin(p.x * 0.083)) * 4.0;
        return 0.62 * sin(dot(p, vec2(0.93, 0.31)) + uTime * 0.7) + 0.52 * sin(dot(p, vec2(-0.47, 1.17)) - uTime * 0.55) + 0.42 * sin(dot(p, vec2(1.61, -1.07)) + uTime * 1.1) + 0.3 * sin(dot(p, vec2(0.53, 2.41)) - uTime * 1.4) + 0.2 * sin(dot(p, vec2(-2.9, 1.3)) + uTime * 1.7);
      }
      void main() {
        vec3 look = normalize(vSpot - cameraPosition);
        float far = length(vSpot.xz - cameraPosition.xz);
        float calm = 1.0 - smoothstep(60.0, 260.0, far);
        vec2 p = vSpot.xz * 0.8;
        float a = wave(p);
        vec3 up = normalize(vec3((wave(p + vec2(0.15, 0.0)) - a) * 0.5 * calm, 1.0, (wave(p + vec2(0.0, 0.15)) - a) * 0.5 * calm));
        vec3 back = reflect(look, up);
        vec3 deep = mix(vec3(0.34, 0.5, 0.9), vec3(0.09, 0.09, 0.3), uNight);
        vec3 light = mix(vec3(0.5, 0.7, 0.98), vec3(0.16, 0.17, 0.46), uNight);
        vec3 colour = mix(deep, light, clamp(0.45 + a * 0.13 * calm, 0.0, 1.0));
        colour = mix(colour, mix(uSky, uTop, clamp(back.y, 0.0, 1.0)), 0.16 + 0.45 * pow(1.0 - clamp(-look.y, 0.0, 1.0), 4.0));
        colour += uGlow * pow(max(dot(back, uSun), 0.0), 180.0) * 0.9 + vec3(1.0) * smoothstep(1.2, 2.0, a) * 0.2 * calm;
        float fog = smoothstep(uHaze.x, uHaze.y, far);
        gl_FragColor = vec4(mix(colour, uSky, fog), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new ShaderMaterial({
    uniforms: shared, side: BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */ `
      uniform vec3 uSky; uniform vec3 uTop; uniform vec3 uSun; uniform vec3 uGlow; uniform float uNight; uniform float uTime; varying vec3 vWay;
      float roll(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() {
        vec3 way = normalize(vWay);
        vec3 colour = mix(uSky, uTop, smoothstep(0.06, 0.85, way.y));
        float near = max(dot(way, uSun), 0.0);
        colour += uGlow * (smoothstep(0.9985, 0.9992, near) + 0.35 * pow(near, 18.0));
        // Round stars, each with its own place and its own twinkle.
        vec3 cell = floor(way * 90.0); vec3 at = fract(way * 90.0) - 0.5;
        float star = roll(cell);
        float spark = smoothstep(0.34, 0.0, length(at - (vec3(roll(cell + 3.1), roll(cell + 7.7), roll(cell + 5.3)) - 0.5) * 0.3));
        colour += step(0.985, star) * spark * uNight * smoothstep(0.03, 0.35, way.y) * (0.75 + 0.25 * sin(uTime * 2.0 + star * 900.0));
        colour += vec3(0.95, 0.93, 1.0) * smoothstep(0.9984, 0.9988, near) * uNight * 0.8;
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const all: Material[] = [shade, plain, tower, live, clear, water, sky];
  return { shade, plain, tower, live, clear, water, sky, dispose: () => all.forEach((one) => one.dispose()) };
}
export type Looks = ReturnType<typeof looks>;

const at = (stops: [number, string][], h: number) => {
  const next = stops.findIndex(([hour]) => hour >= h);
  const [h1, c1] = stops[Math.max(0, next)];
  const [h0, c0] = stops[Math.max(0, next - 1)];
  return new Color(c0).lerp(new Color(c1), h1 === h0 ? 0 : (h - h0) / (h1 - h0));
};
/** Light and sky at an hour of the day, from 0 to 24. */
export function light(hour: number, grey = 0) {
  const low = at([[0, '#4a4192'], [4.8, '#5a4a9c'], [6, '#ffc9b5'], [7.5, '#fbdde6'], [10, '#f6def0'], [16, '#f8dfec'], [17.6, '#ffdcc8'], [18.7, '#ffb9a8'], [19.8, '#8c6db4'], [21, '#504599'], [24, '#4a4192']], hour);
  const high = at([[0, '#201c58'], [4.8, '#2a2468'], [6, '#a99bea'], [7.5, '#c3c4fb'], [10, '#a9c4ff'], [16, '#b0c0ff'], [17.6, '#b7b0f6'], [18.7, '#9384dd'], [19.8, '#453b8f'], [21, '#26215f'], [24, '#201c58']], hour);
  const day = Math.max(0, Math.min(1, Math.min((hour - 5.4) / 1.8, (19.4 - hour) / 1.8)));
  const cloudy = new Color('#aab3c8').multiplyScalar(0.25 + 0.75 * day);
  low.lerp(cloudy, grey * 0.6);
  high.lerp(cloudy, grey * 0.7);
  const turn = ((hour - 6) / 13) * Math.PI;
  const sun = day > 0 ? new Vector3(Math.cos(turn) * 0.75, 0.35 + Math.sin(turn) * 0.75, 0.55).normalize() : new Vector3(-0.45, 0.8, 0.45).normalize();
  const colour = day > 0 ? new Color('#ff9a5c').lerp(new Color('#ffe0bf'), Math.min(1, day * 1.15)) : new Color('#8a96ff');
  return { low, high, sun, colour, strength: day > 0 ? 2.45 * Math.min(1, day * 1.5) ** 0.7 * (1 - grey * 0.55) : 0.8 * Math.min(1, Math.max(hour - 19.4, hour < 12 ? 5.4 - hour : 0) / 0.8), day, fill: 1.4 + 0.3 * day };
}
