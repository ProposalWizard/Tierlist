/** How the things on the way home are drawn: bins, the van that turns round, oranges, the open window at the end. */
import * as T from "three";
import { MINE, THEIRS } from "../../../lib/toss/dash/course";
import type { ToyBody } from "../../../lib/toss/toybody";
import type { Cat, Orange, Shunt, Wheelie } from "../../../lib/toss/toys/dash";
import { STREET_TOYS as Z } from "../../../lib/toss/toys/street";
import type { ToyOf } from "../../../lib/toss/types";
import { FILM, LIGHT, OUT } from "../scene/glsl";
import type { Uniforms } from "../scene/materials";
import { BLUE, dress, frameIn, frameOut, type Kit, type Painters, part, type Pose, recoloured, type Round, shadowy, turned, View } from "../scene/toys";

const all = (k: Kit, ...names: string[]) => { const g = new T.Group(); for (const n of names) if (k.has(n)) g.add(part(k, n)); return g; };

class WheelieView extends View {
  private b: T.Group; private lid: T.Group;
  constructor(k: Kit, t: ToyOf<"wheelie">) { super(t.id); const dye = (g: T.Group) => (t.colour === "blue" ? recoloured(g, BLUE) : g); this.b = dye(part(k, "bin.body")); this.lid = dye(part(k, "bin.lid")); this.b.matrixAutoUpdate = this.lid.matrixAutoUpdate = false; this.group.add(this.b, this.lid); }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Wheelie).f, o); frameOut((b as Wheelie).lid, o); return o; }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { if (a[1] === b[1] && a[0] === b[0]) { for (let i = 0; i < b.length; i++) out[i] = b[i]; return out; } const p = turned(a.slice(0, 12), b.slice(0, 12), k), q = turned(a.slice(12), b.slice(12), k); out.length = 0; out.push(...p, ...q); return out; }
  show(p: Pose) { frameIn(this.b, p, 0); frameIn(this.lid, p, 12); }
  footNow(p: Pose): Round { return [p[0], p[2], 0.27, 0.8]; }
}
class ShuntView extends View {
  private g: T.Group; private back: T.Mesh[] = [];
  constructor(k: Kit) {
    super("van"); this.g = all(k, "van.body", "van.trim", "van.glass", "van.lamp"); this.g.rotation.y = -Math.PI / 2; const x = Z.van.w / 2 - 0.03; for (const s of [1, -1]) { const d = part(k, "van.door"); d.position.set(-s * x, 0, Z.van.l / 2); if (s < 0) d.scale.x = -1; this.g.add(d); }
    for (const s of [1, -1]) { const o = new T.Mesh(dress(new T.SphereGeometry(0.07, 12, 8), [2.6, 2.4, 2.0]), k.mat("glow")); o.scale.set(1, 1, 0.5); o.position.set(s * (x - 0.12), 0.62, Z.van.l / 2 + 0.04); o.userData.own = true; this.back.push(o); this.g.add(o); } this.group.add(this.g);
  }
  read(b: ToyBody) { const v = b as Shunt; return [v.f.p.x, v.f.p.z, v.going, v.t]; }
  show(p: Pose) { this.g.position.set(p[0], 0.004 * Math.sin(p[3] * 70), p[1]); this.group.visible = p[1] > -100; for (const o of this.back) o.visible = p[2] < 0; }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { if (Math.abs(a[1] - b[1]) > 5) { out.length = 0; out.push(...b); return out; } return super.between(a, b, k, out); }
  footNow(p: Pose): Round { return [p[0], p[1], 1.0, 1.2]; }
  noise(p: Pose) { return p[1] > -100 ? { loop: "bus", k: 0.55, at: { x: p[0], y: 1, z: p[1] } } : null; }
}
let peel: T.SphereGeometry | null = null;
class OrangeView extends View {
  private m: T.Mesh; private e = new T.Euler();
  constructor(k: Kit, t: ToyOf<"orange">) { super(t.id); peel ??= new T.SphereGeometry(1, 18, 12); const g = dress(peel.clone().scale(t.r, t.r * 0.95, t.r), [0.78, 0.245, 0.012]); this.m = new T.Mesh(g, k.mat("plain")); this.m.userData.own = true; this.group.add(shadowy(this.m)); }
  read(b: ToyBody) { const o = b as Orange; return [o.f.p.x, o.f.p.y, o.f.p.z, o.q.x, o.q.z]; }
  show(p: Pose) { this.m.position.set(p[0], p[1], p[2]); this.m.rotation.copy(this.e.set(p[3], 0, p[4])); }
}
/** The cat's shapes come with the kids (kids.ts), a moment after the street: until then there is no cat. */
export const CATS: { sit: T.BufferGeometry | null; leap: T.BufferGeometry | null } = { sit: null, leap: null };
class CatView extends View {
  private sit: T.Mesh | null = null; private leap: T.Mesh | null = null; private eyes: T.Mesh[] = [];
  constructor(private k: Kit, private t: ToyOf<"cat">) { super(t.id); this.group.position.set(...t.at); this.group.rotation.y = (t.yaw * Math.PI) / 180; }
  private make() { if (this.sit || !CATS.sit || !CATS.leap) return; const M = (g: T.BufferGeometry) => { const c = g.clone(); c.setAttribute("uv", new T.BufferAttribute(new Float32Array(c.getAttribute("position").count * 2), 2)); const m = new T.Mesh(dress(c, [0.016, 0.015, 0.017]), this.k.mat("plain")); m.userData.own = true; return shadowy(m); }; this.sit = M(CATS.sit); this.leap = M(CATS.leap); this.group.add(this.sit, this.leap); for (const s of [1, -1]) { const e = new T.Mesh(dress(new T.SphereGeometry(0.0085, 8, 6), [0.55, 0.85, 0.12]), this.k.mat("glow")); e.position.set(s * 0.021, 0.312, 0.092); e.userData.own = true; this.eyes.push(e); this.sit.add(e); } }
  read(b: ToyBody) { return [(b as Cat).ran, (b as Cat).side]; }
  between(_a: Pose, b: Pose, _k: number, out: Pose = []) { out[0] = b[0]; out[1] = b[1]; return out; }
  show(p: Pose) {
    this.make(); if (!this.sit || !this.leap) return; const t = p[0], run = t >= 0; this.sit.visible = !run; this.leap.visible = run && t < 1.5; if (!run) { this.group.position.set(...this.t.at); this.group.rotation.set(0, (this.t.yaw * Math.PI) / 180, 0); return; }
    // three bounds, over the kerb, and through the railings
    const way = p[1], d = Math.max(0, t - 0.08) * 5.2, h = (d / 1.45) % 1, y = Math.sin(h * Math.PI) * (d < 1.45 ? 0.62 : 0.3), x = this.t.at[0] + way * d; this.group.position.set(x, y + (Math.abs(x) > 3.1 ? 0.11 : 0), this.t.at[2] - d * 0.35); this.group.rotation.set(0, way * 1.25, 0); this.leap.rotation.x = (h - 0.5) * 0.9; this.leap.visible = Math.abs(x) < 5.1 && t < 1.5;
  }
}
/** A room you can look into, drawn on a flat card: light, a bed's end wall, a poster, a shelf. uOn: the lamp. */
function inside(u: Uniforms, mine: boolean) {
  const m = new T.ShaderMaterial({ uniforms: { ...u, uOn: { value: 1 }, uMine: { value: mine ? 1 : 0 } }, vertexShader: "varying vec3 vP; varying vec2 q; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; q = position.xy; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP; varying vec2 q; uniform float uOn, uMine;
float box(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return 1. - smoothstep(-.006, .006, max(d.x, d.y)); }
void main() { vec3 d = normalize(vP - uEye), o = vec3(q, 0.); d.x = -d.x; /* the card faces the road */ vec3 H = vec3(1.35, 1.12, 2.5), t3 = vec3(((d.x > 0. ? H.x : -H.x) - o.x) / d.x, ((d.y > 0. ? H.y : -H.y) - o.y) / d.y, H.z / max(d.z, 1e-3)); float t = min(t3.x, min(t3.y, t3.z)); vec3 h = o + d * t;
  vec3 alb = vec3(.30, .42, .46), n = vec3(0., 0., -1.); if (t == t3.x) { n = vec3(-sign(d.x), 0., 0.); alb *= .9; } else if (t == t3.y) { n = vec3(0., -sign(d.y), 0.); alb = d.y > 0. ? vec3(.7, .66, .6) : vec3(.24, .14, .08); }
  if (t == t3.z) { alb = mix(alb, vec3(.62, .13, .08), box(h.xy, vec2(-.62, .12), vec2(.30, .40))); alb = mix(alb, vec3(.85, .8, .7), box(h.xy, vec2(-.62, .12), vec2(.25, .35)) * uMine); alb = mix(alb, vec3(.10, .22, .12), box(h.xy, vec2(-.62, -.02), vec2(.25, .21)) * uMine); alb = mix(alb, vec3(.9), (1. - smoothstep(.055, .065, length(h.xy - vec2(-.58, .05)))) * uMine); alb = mix(alb, vec3(.36, .2, .1), box(h.xy, vec2(.55, .30), vec2(.45, .02))); for (int i = 0; i < 5; i++) { float f = float(i); alb = mix(alb, vec3(.2 + .5 * fract(f * .37), .15 + .3 * fract(f * .71), .1 + .4 * fract(f * .53)), box(h.xy, vec2(.25 + f * .1, .42), vec2(.035, .09 + .02 * fract(f * .6)))); } }
  vec3 L = vec3(0., .72, 1.25) - h; float r = dot(L, L); vec3 col = alb * vec3(1., .62, .30) * (.35 + 1.5 * max(dot(n, L / sqrt(r)), 0.) / (r + .35)) * 3.2 * uOn; vec3 s = o + d * clamp(dot(vec3(0., .74, 1.25) - o, d), 0., t); col += vec3(1., .66, .34) * (1. - smoothstep(.12, .15, length(s - vec3(0., .74, 1.25)))) * 5. * uOn; col += alb * .05 * skyT(); col = air(col, vP); float soft01 = 0., alpha = 1.; ${OUT} }` }); m.toneMapped = false; return m;
}
class WindowView extends View {
  private m: T.ShaderMaterial; private cloth: T.Mesh[] = [];
  constructor(k: Kit, mine: boolean) {
    super(mine ? "home" : "theirs"); const W = mine ? MINE : THEIRS, w = W.w, h = (W.y[1] - W.y[0]) / 2 + 0.03, white: [number, number, number] = [0.62, 0.58, 0.5], g = this.group, bar = (x: number, y: number, sx: number, sy: number, z = 0.02, sz = 0.09, c = white) => { const b = new T.Mesh(dress(new T.BoxGeometry(sx, sy, sz), c), k.mat("plain")); b.position.set(x, y, -z); b.userData.own = true; g.add(b); };
    g.position.set(W.x, (W.y[0] + W.y[1]) / 2, W.z - 0.02); this.m = k.own(mine ? "bedroom inside" : "deano inside", () => inside(k.u, mine)); const card = new T.Mesh(new T.PlaneGeometry(w * 2, h * 2).rotateY(Math.PI), this.m); card.userData.own = true; g.add(card);
    bar(0, h, w * 2 + 0.14, 0.08); bar(0, -h, w * 2 + 0.14, 0.08); bar(-w, 0, 0.08, h * 2); bar(w, 0, 0.08, h * 2); bar(0, h + 0.15, w * 2 + 0.34, 0.2, 0.0, 0.16, [0.55, 0.47, 0.36]); bar(0, -h - 0.09, w * 2 + 0.3, 0.09, 0.07, 0.24, [0.55, 0.47, 0.36]);
    if (mine) { bar(0, h * 0.52, w * 2, 0.05); for (const s of [1, -1]) { const c = new T.PlaneGeometry(0.3, h * 1.7, 10, 8), p = c.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 42)); c.computeVertexNormals(); const o = new T.Mesh(dress(c, [0.40, 0.07, 0.045]), k.has("awning.cloth") ? k.mat("canvas") : k.mat("plain")); o.position.set(s * (w - 0.1), 0.05, -0.06); o.userData.own = true; this.cloth.push(o); g.add(o); } } else bar(0, 0, w * 2, 0.05);
  }
  lamp(on: number) { (this.m.uniforms.uOn as { value: number }).value = on; }
  blow(t: number) { this.cloth.forEach((c, i) => { c.rotation.x = -0.16 - 0.12 * Math.sin(t * 1.7 + i) - 0.05 * Math.sin(t * 4.1 + i * 2); c.rotation.z = (i ? -1 : 1) * 0.05 * Math.sin(t * 2.3); }); }
}
export { WindowView };

const at4 = (p: readonly number[], up: number, r: number): Round => [p[0], p[1] + up, p[2], r];
const set = <V extends View>(v: V, size: Round[], foot: Round | null = null): V => { v.size = size; v.foot = foot; return v; };
export const DASH_VIEWS: Painters = {
  wheelie: (k, t) => set(new WheelieView(k, t), [at4(t.at, 0.5, 0.8)], [t.at[0], t.at[2], 0.27, 0.8]),
  shunt: (k) => set(new ShuntView(k), []), orange: (k, t) => new OrangeView(k, t), cat: (k, t) => new CatView(k, t), homewin: (k) => new WindowView(k, true),
};
