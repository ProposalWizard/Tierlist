/** How the Rooftops' own toys are drawn. Everything that can change is in the pose, so watching it back shows it too. */
import * as T from "three";
import S from "../../../../lib/toss/sets/rooftops.json";
import type { ToyBody } from "../../../../lib/toss/toybody";
import { type Hook, type Power, ROOF_TOYS as Z, type Skylight, type Train, type Vent } from "../../../../lib/toss/toys/rooftops";
import type { ToyOf } from "../../../../lib/toss/types";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import { dress, type Kit, type Painters, part, type Pose, type Round, shadowy, View } from "../../scene/toys";
import { bulb } from "../street/live";
import { STREET_VIEWS } from "../street/views";
import { Jib, KEEP } from "./live";

type V3 = { x: number; y: number; z: number };
const set = <V extends View>(v: V, size: Round[], foot: Round | null = null): V => { v.size = size; v.foot = foot; return v; }, all = (k: Kit, ...names: string[]) => { const g = new T.Group(); for (const n of names) if (k.has(n)) g.add(part(k, n)); return g; };
const rnd = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

class HookView extends View {
  private g: T.Group; private jib: Jib; private rope: T.Mesh; private lamp: T.Mesh;
  constructor(private k: Kit, t: ToyOf<"hook">) { super(t.id); this.lamp = new T.Mesh(dress(new T.SphereGeometry(0.07, 14, 8), [1, 0.72, 0.42]), k.own("worklamp", () => bulb(k.u, 7, "HOOK"))); this.lamp.userData.own = true; this.lamp.scale.y = 0.6; this.g = all(k, "hook.tray", "hook.iron", "hook.block"); this.jib = new Jib(k); this.rope = new T.Mesh(rope(), k.mat("plain")); this.rope.userData.own = true; this.rope.frustumCulled = false; this.group.add(this.g, this.jib.group, this.rope, this.lamp); }
  read(b: ToyBody) { const { p, v } = (b as Hook).f; return [p.x, p.y, p.z, Math.hypot(v.x, v.y, v.z)]; }
  noise(p: Pose) { return { loop: "crane", k: Math.min(1, p[3] / 2) * 1.4, at: { x: p[0], y: p[1], z: p[2] } }; }
  show(p: Pose) { this.g.position.set(p[0], p[1], p[2]); this.lamp.position.set(p[0], p[1] + Z.hook.eye + 0.29, p[2] + 0.02); const n = this.k.u.uNight.value as number; (this.k.u.uHook.value as T.Vector4).set(p[0], p[1] + Z.hook.eye + 0.2, p[2], 2.6 * Math.min(1, Math.max(0.3, (n - 0.15) / 0.4))); this.jib.over(p[0], p[2]); const y = p[1] + Z.hook.eye + 0.8; this.rope.position.set(p[0], y, p[2]); this.rope.scale.y = S.crane.top - 0.2 - y; }
  dispose() { (this.k.u.uHook.value as T.Vector4).w = 0; super.dispose(); }
  place(p: Pose, l: V3): V3 { return { x: p[0] + l.x, y: p[1] + l.y, z: p[2] + l.z }; }
  local(p: Pose, w: V3): V3 { return { x: w.x - p[0], y: w.y - p[1], z: w.z - p[2] }; }
}
/** Four wires, one metre long, to be stretched. */
function rope(): T.BufferGeometry { const P: number[] = [], N: number[] = [], I: number[] = [], C: number[] = [], D: number[] = [], U: number[] = []; for (const [x, z] of [[-0.11, -0.05], [0.11, -0.05], [-0.11, 0.05], [0.11, 0.05]]) { const k = P.length / 3; for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const y of [0, 1]) { P.push(x + c * 0.012, y, z + s * 0.012); N.push(c, 0, s); C.push(1, 1, 1, 1); D.push(0.03, 0.03, 0.032, 0); U.push(0, 0); } } for (let i = 0; i < 4; i++) { const a = k + i * 2, b = k + ((i + 1) % 4) * 2; I.push(a, a + 1, b + 1, a, b + 1, b); } } const g = new T.BufferGeometry(); for (const [n, a, s] of [["position", P, 3], ["normal", N, 3], ["color", C, 4], ["color_1", D, 4], ["uv", U, 2]] as [string, number[], number][]) g.setAttribute(n, new T.Float32BufferAttribute(a, s)); g.setIndex(I); return g; }

class TrainView extends View {
  private g = new T.Group();
  constructor(k: Kit, t: ToyOf<"train">) { super(t.id); for (let i = -4; i <= 4; i++) { const w = all(k, "wagon.body", "wagon.under", "wagon.straw"); w.position.x = i * Z.wagon.gap; this.g.add(w); } this.group.add(this.g); this.group.traverse((o) => o.layers.set(0)); }
  read(b: ToyBody) { const { p } = (b as Train).f; return [p.x, p.y, p.z]; }
  show(p: Pose) { this.g.position.set(p[0], p[1], p[2]); }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { const g = Z.wagon.gap, d = b[0] - a[0], x = Math.abs(d) > g / 2 && Math.abs(d) < g * 1.5 ? b[0] - Math.sign(d) * g : b[0]; out[0] = a[0] + (x - a[0]) * k; out[1] = b[1]; out[2] = b[2]; return out; }
  noise(p: Pose) { return { loop: "train", k: 6, at: { x: 0, y: p[1], z: p[2] } }; }
  place(p: Pose, l: V3): V3 { return { x: p[0] + l.x, y: p[1] + l.y, z: p[2] + l.z }; }
  local(p: Pose, w: V3): V3 { return { x: w.x - p[0], y: w.y - p[1], z: w.z - p[2] }; }
}
class VentView extends View {
  private m: T.ShaderMaterial;
  constructor(k: Kit, t: ToyOf<"vent">) {
    super(t.id); const g = part(k, "vent.box"); g.position.set(...t.at); this.m = k.own("steam", () => new T.ShaderMaterial({ ...KEEP, uniforms: { ...k.u, uBlew: { value: -1 }, uAt: { value: new T.Vector3() } }, vertexShader: `${LIGHT} attribute vec4 iS; uniform float uBlew; uniform vec3 uAt; varying vec2 q; varying vec4 vC; void main() { q = position.xy; float e = uBlew < 0. ? 0. : exp(-uBlew * 1.6), t = fract(iS.x + uTime * (.34 + .2 * iS.y) + (uBlew < 0. ? 0. : (1. - e) * .9)); float r = .25 + t * (.55 + .5 * iS.z); vec3 p = uAt + vec3((iS.y - .5) * .8 + .25 * sin(t * 5. + iS.w * 6.), .42 + t * (2.6 + 3. * e), (iS.z - .5) * .8); vec3 d = normalize(p - uEye), s = normalize(cross(d, vec3(0., 1., 0.))), u = cross(s, d); float g = max(dot(d, uSunDir), 0.); vC = vec4(allRound(vec3(0., 1., 0.)) * .8 + uSunK * (.12 + .5 * pow(g, 5.)) * sunAt(p), (.10 + .30 * e) * smoothstep(0., .15, t) * (1. - t) * (1. - t)); p += (s * position.x + u * position.y) * r; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; void main() { float r = dot(q, q); if (r > 1.) discard; float alpha = vC.a * (1. - r) * (1. - r); vec3 col = vC.rgb;
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }` })); (this.m.uniforms.uAt.value as T.Vector3).set(...t.at); const i = new T.InstancedBufferGeometry(), n = 22, s = new Float32Array(n * 4); i.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); i.setIndex([0, 1, 2, 0, 2, 3]); for (let a = 0; a < s.length; a++) s[a] = rnd(a, 3); i.setAttribute("iS", new T.InstancedBufferAttribute(s, 4)); i.instanceCount = n; const o = new T.Mesh(i, this.m); o.frustumCulled = false; o.renderOrder = 9; o.userData.own = true; this.group.add(g, o);
  }
  read(b: ToyBody) { return [(b as Vent).blew]; }
  show(p: Pose) { this.m.uniforms.uBlew.value = p[0]; }
}
/** The skylight: panes and bars while it is whole; then every splinter goes its own way, the same way each time. */
class SkylightView extends View {
  private whole = new T.Group(); private m: T.ShaderMaterial; private bits: T.Mesh;
  constructor(private k: Kit) {
    super("skylight"); const { x, z, w, d, curb } = S.skylight, y = S.roofs.b.y + curb; const pane = k.own("pane", () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...k.u }, vertexShader: `varying vec3 vP; void main() { vec4 q = modelMatrix * vec4(position, 1.); vP = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec3 vP; void main() { vec3 v = normalize(uEye - vP), n = normalize(vec3(.012 * sin(vP.x * 5.), 1., .02 * sin(vP.z * 4.))); float F = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.), alpha = clamp(F * .8 + .03, 0., 1.); vec3 r = reflect(-v, n); vec3 col = mirror(r, .03) * F * .9 + vec3(.9, .45, .16) * uBed * .05;
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col) , alpha);
#endif
 }` })); const g = new T.PlaneGeometry(2 * w, 2 * d); g.rotateX(-Math.PI / 2); const p = new T.Mesh(g, pane); p.userData.own = true; p.position.set(x, y, z); p.renderOrder = 6; this.whole.add(p);
    const bar = (a: number, b: number, sx: number, sz: number) => { const q = new T.BoxGeometry(sx, 0.05, sz), n = q.getAttribute("position").count, c = new Float32Array(n * 4).fill(1), e = new Float32Array(n * 4); for (let i = 0; i < n; i++) e.set([0.05, 0.055, 0.06, 0], i * 4); q.setAttribute("color", new T.BufferAttribute(c, 4)); q.setAttribute("color_1", new T.BufferAttribute(e, 4)); const m = new T.Mesh(q, k.mat("plain")); m.userData.own = true; m.position.set(x + a, y - 0.005, z + b); this.whole.add(shadowy(m)); }; for (const a of [-w / 3, w / 3]) bar(a, 0, 0.045, 2 * d); bar(0, 0, 2 * w, 0.04);
    const N = 70, P: number[] = [], A: number[] = [], B: number[] = []; for (let i = 0; i < N; i++) { const px = (rnd(i, 1) * 2 - 1) * w, pz = (rnd(i, 2) * 2 - 1) * d, s = 0.05 + 0.16 * rnd(i, 5) ** 2; for (let c = 0; c < 3; c++) { const a = rnd(i, 6) * 6.28 + c * 2.1 + rnd(i * 3 + c, 7) * 0.8; P.push(Math.cos(a) * s, 0, Math.sin(a) * s); A.push(px, 0, pz, rnd(i, 8)); B.push(px * (0.5 + 1.6 * rnd(i, 9)), 0.4 - 3 * rnd(i, 10), pz * (0.5 + 1.6 * rnd(i, 11)), 4 + 14 * rnd(i, 12)); } }
    const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(P, 3)); q.setAttribute("aA", new T.Float32BufferAttribute(A, 4)); q.setAttribute("aB", new T.Float32BufferAttribute(B, 4)); this.m = k.own("splinters", () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...k.u, uT: { value: -1 }, uAt: { value: new T.Vector3(x, y, z) } }, vertexShader: `attribute vec4 aA, aB; uniform float uT; uniform vec3 uAt; varying vec3 vP, vN; void main() { float t = max(uT, 0.), low = -${(S.skylight.deep + S.skylight.curb - 0.1).toFixed(2)}, fall = aB.y * t - 4.9 * t * t, stop = step(fall, low), a = aB.w * min(t, .62) , c = cos(a), s = sin(a); vec3 p = position; vec3 ax = normalize(vec3(sin(aA.w * 40.), .2, cos(aA.w * 40.))); p = p * c + cross(ax, p) * s + ax * dot(ax, p) * (1. - c); vec3 n = vec3(0., 1., 0.); n = n * c + cross(ax, n) * s + ax * dot(ax, n) * (1. - c); float tt = min(t, .66); p += uAt + aA.xyz + vec3(aB.x * tt, max(fall, low + aA.w * .05), aB.z * tt); vP = p; vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; float F = .08 + .92 * pow(1. - max(dot(n, v), 0.), 4.); vec3 col = mirror(reflect(-v, n), .05) * (F * 1.8 + .12) + uSunK * 9. * smoothstep(.97, .999, dot(reflect(-v, n), uSunDir)) + vec3(1., .62, .3) * uBed * (.18 + .5 * F); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` })); this.bits = new T.Mesh(q, this.m); this.bits.userData.own = true; this.bits.frustumCulled = false; this.group.add(this.whole, this.bits);
  }
  read(b: ToyBody) { const s = b as Skylight; return [s.broken, s.woke]; }
  show(p: Pose) { const on = p[0] >= 0; this.whole.visible = !on; this.bits.visible = on; this.m.uniforms.uT.value = p[0]; const t = p[1]; this.k.u.uWoke.value = t < 0.12 ? 0 : t < 0.18 ? 1.6 : t < 0.26 ? 0.3 : 1.7; }
  dispose() { this.k.u.uWoke.value = 0; super.dispose(); }
}
/** The big red button. The button itself is always on the wall (live.ts); this is what it does: the light runs out over the city. */
class PowerView extends View {
  constructor(private k: Kit, t: ToyOf<"power">) { super(t.id); }
  read(b: ToyBody) { return [(b as Power).on]; }
  show(p: Pose) { const t = p[0]; this.k.u.uFront.value = t < 0 ? 0 : 1.5 + t * 7 + t * t * 5; }
  dispose() { this.k.u.uFront.value = 0; super.dispose(); }
}
class SockView extends View {
  private c: T.Group; private yaw: number; private k_: number;
  constructor(k: Kit, t: ToyOf<"wind">) { super(t.id); const g = part(k, "sock.pole"); this.c = part(k, "sock.cloth"); this.c.position.y = 2.42; g.add(this.c); g.position.set(...t.at); this.group.add(g); this.yaw = -Math.atan2(t.z, t.x); this.k_ = Math.min(1, Math.hypot(t.x, t.z) / 3); }
  show(_p: Pose, t: number) { this.c.rotation.set(0, this.yaw + 0.10 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1), -0.75 * (1 - this.k_) - 0.10 + 0.07 * Math.sin(t * 3.7), "YXZ"); }
}

const at4 = (p: readonly number[], up: number, r: number): Round => [p[0], p[1] + up, p[2], r];
export const ROOF_VIEWS: Painters & Record<string, unknown> = {
  skip: STREET_VIEWS.skip, crate: STREET_VIEWS.crate, dish: STREET_VIEWS.dish,
  hook: (k, t) => set(new HookView(k, t), [at4(t.from, 1.2, 1.9), at4(t.to, 1.2, 1.9)]), train: (k, t) => new TrainView(k, t),
  vent: (k, t) => set(new VentView(k, t), [at4(t.at, 0.2, 0.9)], [t.at[0], t.at[2], 0.6, 0.6]), skylight: (k: Kit) => new SkylightView(k), power: (k, t) => new PowerView(k, t), wind: (k, t) => set(new SockView(k, t), [at4(t.at, 1.3, 1.6)], [t.at[0], t.at[2], 0.1, 0.3]),
};
