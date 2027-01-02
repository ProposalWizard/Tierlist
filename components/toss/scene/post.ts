/**
 * The finishing pass: glow round bright things, a gentle blur on what is far behind, warm glare from
 * the sun, the film curve, a slight dark edge and grain. Everything is drawn once into a picture that
 * holds light (not screen colours) and, beside it, how soft each spot should be.
 */
import * as T from "three";
import { FILM, QUICK } from "./glsl";

const VS = "varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
const tri = () => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); return g; };
const LEVELS = 5;

export interface PostUniforms { sun: { value: T.Vector3 }; sunVis: { value: number }; vignette: { value: number }; fade: { value: number }; flash: { value: number } }

export class Post {
  private scene = new T.Scene(); private cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: T.Mesh;
  private main!: T.WebGLRenderTarget; private down: T.WebGLRenderTarget[] = []; private up: T.WebGLRenderTarget[] = []; private soft!: T.WebGLRenderTarget; private w = 0; private h = 0;
  private mFirst: T.ShaderMaterial; private mDown: T.ShaderMaterial; private mUp: T.ShaderMaterial; private mBlur: T.ShaderMaterial; private mLast: T.ShaderMaterial;
  /** Sharp edges (4) or plain (0). */
  samples = 4; blur = true;

  constructor() {
    const mat = (fragmentShader: string, uniforms: Record<string, T.IUniform>) => { const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: `precision highp float; varying vec2 vUv; ${fragmentShader}`, uniforms, depthTest: false, depthWrite: false }); m.toneMapped = false; return m; };
    // half size; very bright specks are held back so they do not flicker
    this.mFirst = mat(`${FILM} uniform sampler2D t; uniform vec2 px; void main() { vec4 s = vec4(0.); float w = 0., soft = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -.5 : .5, i < 2 ? -.5 : .5); vec4 c = texture2D(t, vUv + o * px); c.rgb = unsqueeze(c.rgb); float k = 1. / (1. + max(c.r, max(c.g, c.b)) * .25); s.rgb += c.rgb * k; w += k; soft += c.a; } gl_FragColor = vec4(s.rgb / w, soft * .25); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mDown = mat(`uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, vUv).rgb * .25; c += (texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px).rgb) * .1875; gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mUp = mat(`uniform sampler2D t, own; uniform vec2 px; uniform float k; void main() { vec3 c = texture2D(t, vUv).rgb * .25; c += (texture2D(t, vUv + px * vec2(-1., 0.)).rgb + texture2D(t, vUv + px * vec2(1., 0.)).rgb + texture2D(t, vUv + px * vec2(0., 1.)).rgb + texture2D(t, vUv + px * vec2(0., -1.)).rgb) * .125; c += (texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb) * .0625; gl_FragColor = vec4(mix(texture2D(own, vUv).rgb, c, k), 1.); }`, { t: { value: null }, own: { value: null }, px: { value: new T.Vector2() }, k: { value: 0.62 } });
    // a round blur whose size is how soft the spot is; sharp things never bleed into it
    this.mBlur = mat(`uniform sampler2D t; uniform vec2 px; uniform float size; void main() { vec4 c = texture2D(t, vUv); float me = c.a; vec3 s = c.rgb; float w = 1.; if (me < .02) { gl_FragColor = c; return; }
      for (int i = 1; i <= ${QUICK ? 11 : 20}; i++) { float f = float(i), r = sqrt(f / ${QUICK ? 11 : 20}.), a = f * 2.39996; vec2 o = vec2(cos(a), sin(a)) * r * size * me; vec4 q = texture2D(t, vUv + o * px); float k = smoothstep(.0, .25, q.a) * (.6 + .4 * min(1., luma(q.rgb))); s += q.rgb * k; w += k; } gl_FragColor = vec4(s / w, me); }`.replace("void main", "float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); } void main"), { t: { value: null }, px: { value: new T.Vector2() }, size: { value: 9 } });
    this.mLast = mat(`${FILM} uniform sampler2D t, tSoft, tGlow; uniform vec3 sunAt, sunCol; uniform vec2 view; uniform float sunVis, time, vignette, fade, flash, useSoft, lift;
      void main() { vec4 c = texture2D(t, vUv); vec3 col = unsqueeze(c.rgb);
        if (useSoft > .5) { vec4 s = texture2D(tSoft, vUv); col = mix(col, s.rgb, smoothstep(.04, .3, c.a)); }
        vec3 g = texture2D(tGlow, vUv).rgb; col = mix(col, g, .055) + g * .035;
        // glare: the sun is out of shot but still gets into the lens
        vec3 d = normalize(vec3((vUv * 2. - 1.) * view, -1.)); float a = max(dot(d, sunAt), 0.); col += sunCol * sunVis * (.016 * pow(a, 3.) + .075 * pow(a, 16.));
        vec2 q = (vUv - .5) * vec2(.86, 1.); col *= 1. - vignette * smoothstep(.22, .74, dot(q, q) * 2.); col += flash; 
        col = film(col); if (lift > 1.) { col *= lift; col = mix(vec3(dot(col, vec3(.2126, .7152, .0722))), col, 1.08); } float n = fract(sin(dot(gl_FragCoord.xy + mod(time, 7.) * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - .5; col += n * .018; gl_FragColor = vec4(col * fade, 1.); }`,
      { t: { value: null }, tSoft: { value: null }, tGlow: { value: null }, sunAt: { value: new T.Vector3(0, 0, -1) }, sunCol: { value: new T.Vector3(2.4, 1.6, 0.9) }, view: { value: new T.Vector2() }, sunVis: { value: 1 }, time: { value: 0 }, vignette: { value: 0.42 }, fade: { value: 1 }, flash: { value: 0 }, useSoft: { value: 1 }, lift: { value: 1 } });
    this.quad = new T.Mesh(tri(), this.mLast); this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  get last() { return this.mLast.uniforms; }

  size(w: number, h: number) {
    if (w === this.w && h === this.h && this.main && this.main.samples === this.samples) return; this.w = w; this.h = h; this.free();
    const o = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter, generateMipmaps: false } as const;
    this.main = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.samples });
    for (let i = 0, a = w >> 1, b = h >> 1; i < LEVELS; i++, a = Math.max(2, a >> 1), b = Math.max(2, b >> 1)) { this.down.push(new T.WebGLRenderTarget(a, b, o)); if (i > 0 && i < LEVELS - 1) this.up[i] = new T.WebGLRenderTarget(a, b, o); }
    this.soft = new T.WebGLRenderTarget(w >> 1, h >> 1, o);
  }
  private free() { this.main?.dispose(); this.soft?.dispose(); for (const r of [...this.down, ...this.up]) r?.dispose(); this.down = []; this.up = []; }

  private pass(r: T.WebGLRenderer, m: T.ShaderMaterial, to: T.WebGLRenderTarget | null) { this.quad.material = m; r.setRenderTarget(to); r.render(this.scene, this.cam); }
  begin(r: T.WebGLRenderer) { r.setRenderTarget(this.main); r.clear(); }
  /** Everything after the garden is drawn. `to` = the screen unless told otherwise. */
  end(r: T.WebGLRenderer, to: T.WebGLRenderTarget | null = null) {
    const px = (m: T.ShaderMaterial, t: T.WebGLRenderTarget) => { m.uniforms.t.value = t.texture; m.uniforms.px.value.set(1 / t.width, 1 / t.height); };
    px(this.mFirst, this.main); this.pass(r, this.mFirst, this.down[0]);
    if (this.blur) { px(this.mBlur, this.down[0]); this.mBlur.uniforms.size.value = this.h / 270; this.pass(r, this.mBlur, this.soft); }
    for (let i = 1; i < LEVELS; i++) { px(this.mDown, this.down[i - 1]); this.pass(r, this.mDown, this.down[i]); }
    let from = this.down[LEVELS - 1]; for (let i = LEVELS - 2; i > 0; i--) { px(this.mUp, from); this.mUp.uniforms.own.value = this.down[i].texture; this.pass(r, this.mUp, this.up[i]); from = this.up[i]; }
    const u = this.mLast.uniforms; u.t.value = this.main.texture; u.tSoft.value = this.soft.texture; u.tGlow.value = from.texture; u.useSoft.value = this.blur ? 1 : 0; this.pass(r, this.mLast, to);
  }
  dispose() { this.free(); for (const m of [this.mFirst, this.mDown, this.mUp, this.mBlur, this.mLast]) m.dispose(); this.quad.geometry.dispose(); }
}
