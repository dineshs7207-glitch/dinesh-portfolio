import { HalfFloatType, LinearFilter, Mesh, NoToneMapping, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Camera, type WebGLRenderer } from 'three';

const flat = 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** The last touch, like a good lens: light things glow a little, and what is very near or far lies softly out of focus. */
export class Soft {
  private readonly full = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4, minFilter: LinearFilter, magFilter: LinearFilter });
  private readonly small = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter }));
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly blur = new ShaderMaterial({
    uniforms: { map: { value: null }, step: { value: new Vector2() } }, vertexShader: flat, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D map; uniform vec2 step; varying vec2 vAt;
      vec3 sane(vec3 c) { return (c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0 && c.r + c.g + c.b < 1e4) ? c : vec3(0.8, 0.74, 0.9); }
      void main() { vec3 sum = sane(texture2D(map, vAt).rgb) * 0.227; sum += (sane(texture2D(map, vAt + step * 1.385).rgb) + sane(texture2D(map, vAt - step * 1.385).rgb)) * 0.316; sum += (sane(texture2D(map, vAt + step * 3.23).rgb) + sane(texture2D(map, vAt - step * 3.23).rgb)) * 0.0703; gl_FragColor = vec4(min(sum, vec3(4.0)), 1.0); }`,
  });
  private readonly last = new ShaderMaterial({
    uniforms: { map: { value: null }, soft: { value: null }, night: { value: 0 }, tilt: { value: 1 } }, vertexShader: flat, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D map; uniform sampler2D soft; uniform float night; uniform float tilt; varying vec2 vAt;
      vec3 film(vec3 x) { x = max(vec3(0.0), x); x *= 0.9; vec3 over = max(x - 0.62, 0.0); return min(x, vec3(0.62)) + 0.33 * (1.0 - exp(-over / 0.33)); }
      void main() {
        vec3 colour = texture2D(map, vAt).rgb;
        vec3 haze = texture2D(soft, vAt).rgb;
        float band = smoothstep(0.3, 0.62, abs(vAt.y - 0.46)) * tilt;
        colour = mix(colour, haze, band * 0.6);
        vec3 glow = max(haze - mix(0.86, 0.3, night), 0.0);
        colour += glow * mix(0.22, 0.75, night);
        colour = mix(colour, haze, 0.09);
        gl_FragColor = vec4(film(colour), 1.0);
        #include <colorspace_fragment>
        // Fine grain, so that the sky has no steps in it.
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      }`,
  });
  private readonly sheet = new Mesh(new PlaneGeometry(2, 2), this.last);
  constructor() {
    this.sheet.frustumCulled = false;
    this.scene.add(this.sheet);
  }
  resize(w: number, h: number) {
    this.full.setSize(w, h);
    this.small.forEach((one) => one.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)));
  }
  private pass(renderer: WebGLRenderer, material: ShaderMaterial, to: WebGLRenderTarget | null) {
    this.sheet.material = material;
    renderer.setRenderTarget(to);
    renderer.render(this.scene, this.camera);
  }
  render(renderer: WebGLRenderer, scene: Scene, camera: Camera, night: number, tilt: number) {
    renderer.toneMapping = NoToneMapping;
    renderer.setRenderTarget(this.full);
    renderer.clear();
    renderer.render(scene, camera);
    const { map, step } = this.blur.uniforms;
    const [a, b] = this.small;
    for (let n = 0; n < 2; n++) {
      map.value = n ? a.texture : this.full.texture;
      step.value.set((1 + n * 0.9) / a.width, 0);
      this.pass(renderer, this.blur, b);
      map.value = b.texture;
      step.value.set(0, (1 + n * 0.9) / a.height);
      this.pass(renderer, this.blur, a);
    }
    const { uniforms } = this.last;
    uniforms.map.value = this.full.texture;
    uniforms.soft.value = a.texture;
    uniforms.night.value = night;
    uniforms.tilt.value = tilt;
    this.pass(renderer, this.last, null);
  }
  dispose() {
    [this.full, ...this.small, this.blur, this.last, this.sheet.geometry].forEach((one) => one.dispose());
  }
}
