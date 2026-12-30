/**
 * lib/mb/glass.ts — the last step of the picture: glow round bright things,
 * richer colour and slightly dark corners. Also the sky's
 * light (`skyLight`), which everything shiny reflects.
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
const V = "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (f: string, un: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
export class Glass {
  main: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private q = new FullScreenQuad(); private down; private blur; private end;
  constructor(private r: THREE.WebGLRenderer, samples = 4) {
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.main = new THREE.WebGLRenderTarget(4, 4, { ...o, samples, resolveDepthBuffer: false }); /* nobody reads the depth afterwards, and carrying it out of the chip's own memory is slow on a phone */ this.a = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }); this.b = this.a.clone();
    this.down = pass("uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec3 c = (texture2D(t, u + px * vec2(-1.0,-1.0)).rgb + texture2D(t, u + px * vec2(1.0,-1.0)).rgb + texture2D(t, u + px * vec2(-1.0,1.0)).rgb + texture2D(t, u + px).rgb) * 0.25; gl_FragColor = vec4(min(c, vec3(8.0)), 1.0); }", { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blur = pass("uniform sampler2D t; uniform vec2 d; varying vec2 u; void main(){ vec3 c = texture2D(t, u).rgb * 0.227; c += (texture2D(t, u + d * 1.385).rgb + texture2D(t, u - d * 1.385).rgb) * 0.316; c += (texture2D(t, u + d * 3.23).rgb + texture2D(t, u - d * 3.23).rgb) * 0.0702; gl_FragColor = vec4(c, 1.0); }", { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.end = pass("uniform sampler2D t; uniform sampler2D s; varying vec2 u; vec3 soft(vec3 c){ /* only what is too bright is brought down; the usual curve also took a slice off every colour, which made the painted places dark and loud */ float p = max(c.r, max(c.g, c.b)); if (p < 0.8) return c; float n = 1.0 - 0.04 / (p - 0.6); return mix(c * (n / p), vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0)); } void main(){ vec3 c = texture2D(t, u).rgb; vec3 b = texture2D(s, u).rgb; c += max(b - 1.1, 0.0) * 0.18; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 1.0), 0.0); vec2 q = u - 0.5; c *= 1.0 - dot(q, q) * 0.12; gl_FragColor = vec4(soft(c), 1.0);\n#include <colorspace_fragment>\n }", { t: { value: null }, s: { value: null } });
  }
  size(w: number, h: number) { this.main.setSize(w, h); const k = 4, W = Math.max(2, Math.round(w / k)), H = Math.max(2, Math.round(h / k)); this.a.setSize(W, H); this.b.setSize(W, H); }
  private go(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.q.material = m; this.r.setRenderTarget(to); this.q.render(this.r); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const { a, b } = this; this.r.setRenderTarget(this.main); this.r.render(scene, cam); this.down.uniforms.t.value = this.main.texture; this.down.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.go(this.down, a);
    for (const w of [1, 2.2]) { this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(w / a.width, 0); this.go(this.blur, b); this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(0, w / a.height); this.go(this.blur, a); }
    const e = this.end.uniforms; e.t.value = this.main.texture; e.s.value = a.texture; this.go(this.end, null);
  }
  dispose() { for (const t of [this.main, this.a, this.b]) t.dispose(); for (const m of [this.down, this.blur, this.end]) m.dispose(); this.q.dispose(); }
}
/** A picture in few colours and big pixels: drawn tiny, then every dot looked up in the colours of the look. */
export class Few {
  private to = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }); private q = new FullScreenQuad(); private lut: THREE.DataTexture; private m;
  constructor(private r: THREE.WebGLRenderer, colours: Uint8Array, flat: boolean) {
    this.lut = new THREE.DataTexture(colours as Uint8Array<ArrayBuffer>, 1024, 32); this.lut.needsUpdate = true;
    this.m = new THREE.ShaderMaterial({ vertexShader: V, depthTest: false, depthWrite: false, uniforms: { t: { value: this.to.texture }, l: { value: this.lut }, k: { value: (flat ? 26 : 9) * 0.33 / 255 } }, fragmentShader: "uniform sampler2D t; uniform sampler2D l; uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n vec2 p = mod(floor(gl_FragCoord.xy), 2.0); vec3 c = floor(clamp(gl_FragColor.rgb + (mod(p.x * 2.0 + p.y * 3.0, 4.0) - 1.5) * k, 0.0, 1.0) * 31.875); gl_FragColor = vec4(texture2D(l, vec2((c.g * 32.0 + c.b + 0.5) / 1024.0, (c.r + 0.5) / 32.0)).rgb, 1.0); }" });
  }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, W: number, H: number) { if (this.to.width !== W || this.to.height !== H) this.to.setSize(W, H); this.r.setRenderTarget(this.to); this.r.render(scene, cam); this.r.setRenderTarget(null); this.q.material = this.m; this.q.render(this.r); }
  dispose() { this.to.dispose(); this.lut.dispose(); this.m.dispose(); this.q.dispose(); }
}
/** Light from the whole sky, with a bright window where the sun is: what makes shells, berries and eyes shine. */
export function skyLight(r: THREE.WebGLRenderer, top: string, mid: string, low: string, ground: string, sun: string) {
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) }, g: { value: new THREE.Color(ground) }, s: { value: new THREE.Color(sun) } }, vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 d; uniform vec3 a; uniform vec3 b; uniform vec3 c; uniform vec3 g; uniform vec3 s; void main(){ vec3 n = normalize(d); vec3 k = n.y > 0.0 ? mix(mix(c, b, smoothstep(0.0, 0.3, n.y)), a, smoothstep(0.25, 0.9, n.y)) : mix(c * 0.6, g * 0.5, smoothstep(0.0, -0.25, n.y)); k += s * 14.0 * smoothstep(0.93, 0.97, dot(n, normalize(vec3(-0.45, 0.62, 0.64)))); gl_FragColor = vec4(k, 1.0); }" })); s.add(m); const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0.02); p.dispose(); m.geometry.dispose(); m.material.dispose(); return t;
}
