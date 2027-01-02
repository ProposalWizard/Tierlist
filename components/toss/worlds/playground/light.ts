/**
 * The light of a hard, frosty morning. The low sun throws long shadows of everything: they are
 * drawn once into a big shadow map when the world opens (nothing in the school ever moves), so a
 * railing's shadow is thin and crisp, the ball goes dark as it crosses it, and frost knows where
 * the sun has not been.
 */
import * as T from "three";
import L from "../../../../lib/toss/sets/playground.light.json";
import G from "../../../../lib/toss/sets/playground.json";
import { f } from "../../scene/glsl";
import type { Stage } from "../../scene/stage";

const DEEP = 89, WIDE = 31; // metres the sun's map covers, along the rays and across
const Y = G.yard, S = G.school, A = G.annexe, sh = (n: string, c: number[][]) => `const vec3 ${n}[9] = vec3[9](${c.map((v) => `vec3(${v.map(f).join(",")})`).join(",")});`;
export const PLAYGROUND_GLSL = /* glsl */ `
uniform sampler2DShadow uSunMap; uniform mat4 uSunM; uniform vec2 uSunPx; uniform float uLamp; uniform sampler2D uFrost, uSunDeep, uMir; uniform mat4 uMirM; uniform float uMirOn;
${sh("ROOM", L.room)}
${sh("HALL", L.hall)}
float sunTap(vec3 q) { return texture(uSunMap, q); }
vec3 sunSpot(vec3 p) { vec3 q = (uSunM * vec4(p + uSunDir * .02, 1.)).xyz * .5 + .5; q.z -= .0006; return q; }
// a shadow is crisp by the foot of a thing and soft further off, as real ones are: first see how far away what blocks the sun is
float sunAt(vec3 p) {
  vec3 q = sunSpot(p); if (q.x < .001 || q.y < .001 || q.x > .999 || q.y > .999 || q.z > 1.) return 1.; vec2 r = uSunPx * 1.1;
  #ifdef BLADE
    return sunTap(q);
  #endif
  #ifdef QUICK
    float gap = 0., n = 0.; for (int i = 0; i < 3; i++) { float a = float(i) * 2.094 + .4; float d = textureLod(uSunDeep, q.xy + vec2(cos(a), sin(a)) * uSunPx * 2.4, 0.).r; if (d < q.z - .0012) { gap += q.z - d; n += 1.; } }
    if (n > 0.) r = max(r, vec2(1., 2.) * min(gap / n * ${f(DEEP * 0.0068 / WIDE)}, .0024));
  #elif !defined(DIRECT)
    float gap = 0., n = 0.; for (int i = 0; i < 5; i++) { float a = float(i) * 2.513 + .4; vec2 o = i == 0 ? vec2(0.) : vec2(cos(a), sin(a)) * uSunPx * 3.2; float d = textureLod(uSunDeep, q.xy + o, 0.).r; if (d < q.z - .0012) { gap += q.z - d; n += 1.; } }
    if (n > 0.) r = max(r, vec2(1., 2.) * min(gap / n * ${f(DEEP * 0.0068 / WIDE)}, .0024));
    float s = 0.; for (int i = 0; i < 7; i++) { float a = float(i) * 2.39996 + .7, k = sqrt((float(i) + .5) / 7.); s += sunTap(q + vec3(vec2(cos(a), sin(a)) * k * r * 1.25, 0.)); } return s / 7.;
  #endif
  return .25 * (sunTap(q + vec3(r * vec2(.9, .35), 0.)) + sunTap(q + vec3(r * vec2(-.35, .9), 0.)) + sunTap(q + vec3(r * vec2(-.9, -.35), 0.)) + sunTap(q + vec3(r * vec2(.35, -.9), 0.)));
}
// how much sun this place has had this last while: the shadows have been creeping round
float warmed(vec3 p) {
  vec3 q = sunSpot(p); if (q.x < .01 || q.y < .01 || q.x > .99 || q.y > .99 || q.z > 1.) return 1.; vec2 r = uSunPx * 7.;
  #ifdef BLADE
    return sunTap(q);
  #endif
  #ifdef QUICK
    return (sunTap(q) + sunTap(q + vec3(r.x * 1.7, 0., 0.)) + sunTap(q - vec3(r.x * 1.7, 0., 0.))) / 3.;
  #endif
  return .2 * (sunTap(q) + sunTap(q + vec3(r.x, r.y * .3, 0.)) + sunTap(q + vec3(-r.x, -r.y * .3, 0.)) + sunTap(q + vec3(r.x * 2.4, 0., 0.)) + sunTap(q + vec3(-r.x * 2.4, 0., 0.)));
}
float dapple(vec3 p) { return 1.; }
vec3 softGround(vec2 g) { vec3 c = textureLod(uGround, vec2(clamp((g.x - ${f(Y.x[0])}) / ${f(Y.x[1] - Y.x[0])}, .004, .996), 1. - clamp((g.y - ${f(Y.z[0])}) / ${f(Y.z[1] - Y.z[0])}, .003, .997)), 0.).rgb; return c * c * LMAX; }
// ---- under a roof the light is the room's own, not the sky's
vec3 roundOf(vec3 s[9], vec3 n) { return max(vec3(0.), s[0] * .282095 + (s[1] * n.y + s[2] * n.z + s[3] * n.x) * .488603 + (s[4] * n.x * n.y + s[5] * n.y * n.z + s[7] * n.x * n.z) * 1.092548 + s[6] * .315392 * (3. * n.z * n.z - 1.) + s[8] * .546274 * (n.x * n.x - n.y * n.y)); }
float inBox(vec3 p, vec3 a, vec3 b) { vec3 d = min(p - a, b - p); return smoothstep(-.12, .22, min(d.x, min(d.y, d.z))); }
vec2 indoors(vec3 p) { return vec2(inBox(p, vec3(${f(S.x[0] + 0.1)}, .9, ${f(S.z[0])}), vec3(${f(S.x[1] - 0.1)}, 6., ${f(S.z[1] - 0.2)})), inBox(p, vec3(${f(A.hall.x[0] - 0.1)}, -.6, ${f(A.hall.z - 0.6)}), vec3(${f(A.hall.x[1] + 0.1)}, 2.75, ${f(A.z[1] - 0.15)}))); }
`;

/** Slow, medium and very fine noise in one small picture that repeats, with smaller copies for far away so it never shimmers. */
function grains(): T.DataTexture {
  const n = 512, a = new Uint8Array(n * n * 4); let s = 9241; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const slow = (cells: number) => { const g = Float32Array.from({ length: cells * cells }, rnd), out = new Float32Array(n * n), k = cells / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * k, Y_ = y * k, i = Math.floor(X), j = Math.floor(Y_); let u = X - i, v = Y_ - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (p: number, r: number) => g[(r % cells) * cells + (p % cells)]; out[y * n + x] = (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; } return out; };
  // needles: thousands of short straight strokes, each a little brighter or duller than what it lies on
  const need = new Float32Array(n * n).fill(0.32); for (let i = 0; i < 15000; i++) { const x = rnd() * n, y = rnd() * n, t = rnd() * Math.PI, l = 3 + rnd() * 9, v = 0.35 + rnd() * 0.65; for (let q = 0; q < l; q += 0.7) { const X = (Math.floor(x + Math.cos(t) * q) + n) % n, Y_ = (Math.floor(y + Math.sin(t) * q) + n) % n; need[Y_ * n + X] = v; } }
  const big = [slow(7), slow(17), slow(43)], mid = [slow(61), slow(128)];
  for (let i = 0; i < n * n; i++) { a[i * 4] = 255 * need[i]; a[i * 4 + 1] = 255 * (big[0][i] * 0.5 + big[1][i] * 0.3 + big[2][i] * 0.2); a[i * 4 + 2] = 255 * (mid[0][i] * 0.6 + mid[1][i] * 0.4); a[i * 4 + 3] = 255 * rnd(); }
  const t = new T.DataTexture(a, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const W = 3072, H = 1536;
export class Sunlight {
  private map: T.WebGLRenderTarget; private deep: T.WebGLRenderTarget; readonly mirror: T.WebGLRenderTarget; private eye = new T.PerspectiveCamera(); private frost = grains(); readonly u: Record<string, T.IUniform>;
  constructor() {
    const d = new T.DepthTexture(W, H, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter;
    this.map = new T.WebGLRenderTarget(W, H, { depthTexture: d, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    const e = new T.DepthTexture(2048, 1024, T.UnsignedIntType); this.deep = new T.WebGLRenderTarget(2048, 1024, { depthTexture: e, depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false });
    this.mirror = new T.WebGLRenderTarget(256, 256, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
    this.u = { uSunDeep: { value: e }, uMir: { value: this.mirror.texture }, uMirM: { value: new T.Matrix4() }, uMirOn: { value: 0 }, uSunMap: { value: d }, uSunM: { value: new T.Matrix4() }, uSunPx: { value: new T.Vector2(1 / W, 1 / H) }, uLamp: { value: 1 }, uFrost: { value: this.frost } };
  }
  /** Draw the shadows of everything that stands still. Once. */
  cast(stage: Stage) {
    const sun = stage.sunDir, c = new T.Vector3(0, 1.5, -1.5), cam = new T.OrthographicCamera(-15.5, 15.5, 8.2, -7.2, 1, 90); cam.position.copy(c).addScaledVector(sun, 45); cam.lookAt(c); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    const flat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), s = stage.scene, hid: T.Object3D[] = []; s.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const name = m.userData.name as string | undefined; if (name === undefined || /^(glass|glow|ground|field)/.test(name)) { if (m.visible) { m.visible = false; hid.push(m); } } else m.visible = true; });
    const g = stage.gl, was = s.overrideMaterial; s.overrideMaterial = flat; for (const to of [this.map, this.deep]) { g.setRenderTarget(to); g.clear(); g.render(s, cam); } g.setRenderTarget(null); s.overrideMaterial = was; for (const o of hid) o.visible = true; flat.dispose();
    (this.u.uSunM.value as T.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  }
  /** The world upside down, for the wet patches: only what is big enough to see in one. Call just before a frame is drawn. */
  look(stage: Stage, wide: number) {
    const c = stage.cam, m = this.eye, eye = new T.Vector3().setFromMatrixPosition(c.matrixWorld), way = new T.Vector3(0, 0, -1).transformDirection(c.matrixWorld), up = new T.Vector3(0, 1, 0).transformDirection(c.matrixWorld);
    m.position.set(eye.x, -eye.y, eye.z); m.up.set(-up.x, up.y, -up.z); m.lookAt(eye.x + way.x, -eye.y - way.y, eye.z + way.z); m.updateMatrixWorld(true); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse);
    (this.u.uMirM.value as T.Matrix4).multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse); const w = Math.round(wide), h = Math.round(wide / c.aspect); if (this.mirror.width !== w || this.mirror.height !== h) this.mirror.setSize(w, h);
    const g = stage.gl, was = g.getRenderTarget(), e = stage.u.uEye.value as T.Vector3, kept = e.clone(); e.copy(m.position); g.setRenderTarget(this.mirror); g.clear(); g.render(stage.scene, m); g.setRenderTarget(was); e.copy(kept); this.u.uMirOn.value = 1;
  }
  dispose() { this.deep.dispose(); this.deep.depthTexture?.dispose(); this.mirror.dispose(); this.map.dispose(); this.map.depthTexture?.dispose(); this.frost.dispose(); }
}
