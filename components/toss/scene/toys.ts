/**
 * What the toys look like. The physics (lib/toss/toys.ts) decides where everything is; a view only
 * copies a "pose" (a short list of numbers) onto the picture. The same poses are recorded while you
 * play, so "Watch it back" shows exactly what happened and never works anything out again.
 */
import * as T from "three";
import { BIN, type Bin, GNOME, type Gnome, GOAL, type Goal, type Hung, type Mower, MOWER, POT, TRAMP, type Trampoline, TYRE, type Tyre, washShape, type Washing, type Wash } from "../../../lib/toss/toys";
import type { ToyBody } from "../../../lib/toss/toybody";
import type { Frame } from "../../../lib/toss/shapes";
import type { Cloth } from "../../../lib/toss/cloth";
import type { Toy, ToyKind, ToyOf } from "../../../lib/toss/types";
import { FILM, LIGHT, OUT, QUICK } from "./glsl";
import type { Uniforms } from "./materials";

export type Pose = number[];
/** Things on this layer throw a live shadow. */
export const SHADOW_LAYER = 1;

export interface Kit { has(name: string): boolean; get(name: string): T.BufferGeometry[]; mat(kind: string): T.Material; kinds(name: string): string[]; /** A shader of a toy's own, made once and kept (a phone must never build one mid-game). */ own(name: string, make: () => T.ShaderMaterial): T.ShaderMaterial; u: Uniforms; pics: Record<string, T.Texture> }

/** Give a made shape the two extra colours every surface shader reads: how open it is, and its own colour. */
export function dress(g: T.BufferGeometry, tint: [number, number, number], open = 1): T.BufferGeometry {
  const n = g.getAttribute("position").count, a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a.set([open, open, open, 1], i * 4); b.set([tint[0] / 1.6, tint[1] / 1.6, tint[2] / 1.6, 0], i * 4); }
  g.setAttribute("color", new T.BufferAttribute(a, 4)); g.setAttribute("color_1", new T.BufferAttribute(b, 4)); const u = g.getAttribute("uv"); if (u) for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 16, u.getY(i) / 16); return g;
}
export const shadowy = <O extends T.Object3D>(o: O): O => { o.traverse((c) => c.layers.enable(SHADOW_LAYER)); return o; };
export function part(kit: Kit, name: string): T.Group { const g = new T.Group(); kit.get(name).forEach((geo, i) => { const m = new T.Mesh(geo, kit.mat(kit.kinds(name)[i])); (geo.userData.at as T.Matrix4 | undefined) && m.applyMatrix4(geo.userData.at); g.add(m); }); return shadowy(g); }
export const pipe = (a: T.Vector3, b: T.Vector3, r: number, kit: Kit, tint: [number, number, number], seg = 12) => { const d = b.clone().sub(a), g = dress(new T.CylinderGeometry(r, r, d.length(), seg, 1, true), tint); const m = new T.Mesh(g, kit.mat("plain")); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return shadowy(m); };

export const frameOut = (f: Frame, out: Pose) => { out.push(f.p.x, f.p.y, f.p.z, ...f.m); };
const M = new T.Matrix4();
export function frameIn(o: T.Object3D, p: Pose, i: number) { M.set(p[i + 3], p[i + 4], p[i + 5], p[i], p[i + 6], p[i + 7], p[i + 8], p[i + 1], p[i + 9], p[i + 10], p[i + 11], p[i + 2], 0, 0, 0, 1); o.matrix.copy(M); o.matrixWorldNeedsUpdate = true; }

const QA = new T.Quaternion(), QB = new T.Quaternion(), ONE = new T.Vector3(1, 1, 1), PA = new T.Vector3(), PB = new T.Vector3(), SA = new T.Vector3();
/** A frame (place and turn) part of the way to another. */
export function turned(a: Pose, b: Pose, k: number, out: Pose = []): Pose {
  const m = (p: Pose, at: T.Vector3, q: T.Quaternion) => M.set(p[3], p[4], p[5], p[0], p[6], p[7], p[8], p[1], p[9], p[10], p[11], p[2], 0, 0, 0, 1).decompose(at, q, SA);
  m(a, PA, QA); m(b, PB, QB); QA.slerp(QB, k); PA.lerp(PB, k); M.compose(PA, QA, ONE); const e = M.elements; out[0] = PA.x; out[1] = PA.y; out[2] = PA.z; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out[3 + r * 3 + c] = e[c * 4 + r]; return out;
}

export type Round = [number, number, number, number];
export abstract class View {
  readonly group = new T.Group();
  /** Balls (x, y, z, radius) that hold everything of this toy that throws a live shadow, wherever it goes. */
  size: Round[] = [];
  /** The dark round its foot (x, z, radius, height), and what grass does not grow under (x, z, radius). */
  foot: Round | null = null; stand: [number, number, number] | null = null;
  constructor(readonly id: string) {}
  /** Where the foot is now, for things that walk or fall over. */
  footNow(_p: Pose): Round | null { return this.foot; }
  /** Write down where everything is. */
  read(_b: ToyBody): Pose { return []; }
  /** Put it there. */
  show(_p: Pose, _t: number): void {}
  /** Part of the way from one pose to another. Turning things turn, they do not squash. */
  between(a: Pose, b: Pose, k: number, out: Pose = []): Pose { for (let i = 0; i < b.length; i++) out[i] = a[i] + (b[i] - a[i]) * k; return out; }
  /** For a toy that runs: which of the world's loops, how loud, and where it is. */
  noise(_p: Pose): { loop: string; k: number; at: { x: number; y: number; z: number } } | null { return null; }
  /** For a toy a ball can ride on: a spot on it to a place in the world, and back. */
  place(_p: Pose, l: { x: number; y: number; z: number }): { x: number; y: number; z: number } { return l; }
  local(_p: Pose, w: { x: number; y: number; z: number }): { x: number; y: number; z: number } { return w; }
  /** A splash or a knock at time t (seconds of the kick). */
  splash(_t: number, _x: number, _z: number, _k: number): void {}
  dispose() { this.group.traverse((o) => { const m = o as T.Mesh; if (m.userData.own) m.geometry.dispose(); }); }
}

/** Dark water with the evening in it; rings when something drops in. */
export function water(kit: Kit, r: number): T.Mesh {
  const m = kit.own("water", () => new T.ShaderMaterial({ uniforms: { ...kit.u, uDrop: { value: new T.Vector4(0, 0, -9, 0) }, uNow: { value: 0 } }, vertexShader: `varying vec3 vP; varying vec2 vQ; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vQ = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP; varying vec2 vQ; uniform vec4 uDrop; uniform float uNow;
void main() { vec3 v = normalize(uEye - vP); float a = uNow - uDrop.z, d = length(vQ - uDrop.xy), w = uDrop.w * exp(-a * 1.7) * step(0., a) * smoothstep(a * 1.6 + .05, a * 1.6 - .1, d); vec2 g = normalize(vQ - uDrop.xy + 1e-5) * cos(d * 70. - a * 34.) * w * .5; g += .012 * vec2(sin(vQ.x * 40. + uTime * 1.3), cos(vQ.y * 37. - uTime)); vec3 n = normalize(vec3(-g.x, 1., -g.y));
  float F = .03 + .97 * pow(1. - max(dot(n, v), 0.), 5.); float sun = sunAt(vP) * dapple(vP) * toySun(vP, n); vec3 h = normalize(uSunDir + v); vec3 col = vec3(.020, .022, .012) * allRound(n) * .5 + mirror(reflect(-v, n), .03) * F * .7 + uSunK * sun * pow(max(dot(n, h), 0.), 260.) * 14.; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }));
  m.uniforms.uDrop.value.set(0, 0, -9, 0); const o = new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), m); o.userData.own = true; return o;
}

class PotView extends View {
  private w: T.Mesh | null = null;
  constructor(kit: Kit, t: (ToyOf<"barrel"> & { kind: "barrel" }) | (ToyOf<"bucket"> & { kind: "bucket" })) { super(t.id); const s = POT[t.kind]; this.group.add(part(kit, t.kind)); this.w = water(kit, s.foot + (s.top - s.foot) * (s.water / s.h) - 0.002); this.w.position.y = s.water; this.group.add(this.w); this.group.position.set(...t.at); this.group.rotation.y = hash(t.id + t.at[0]) * 6.28; }
  show(_p: Pose, t: number) { (this.w!.material as T.ShaderMaterial).uniforms.uNow.value = t; }
  splash(t: number, x: number, z: number, k: number) { const c = Math.cos(this.group.rotation.y), s = Math.sin(this.group.rotation.y), dx = x - this.group.position.x, dz = z - this.group.position.z; (this.w!.material as T.ShaderMaterial).uniforms.uDrop.value.set(dx * c - dz * s, dx * s + dz * c, t, k); }
}
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 997) / 997; };

/** The same shape in another plastic: only the green parts change. */
export function recoloured(g: T.Group, to: [number, number, number]) { g.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const src = m.geometry.getAttribute("color_1"), a = new Float32Array(src.count * 4); for (let i = 0; i < src.count; i++) { const r = src.getX(i), gr = src.getY(i), b = src.getZ(i), green = gr > r * 1.35 && gr > b * 1.15, k = gr / (0.062 / 1.6); a.set(green ? [to[0] * k / 1.6, to[1] * k / 1.6, to[2] * k / 1.6, 0] : [r, gr, b, src.getW(i)], i * 4); } const geo = new T.BufferGeometry(); for (const n in m.geometry.attributes) geo.setAttribute(n, m.geometry.attributes[n]); geo.setIndex(m.geometry.index); geo.setAttribute("color_1", new T.BufferAttribute(a, 4)); m.geometry = geo; }); return g; }
export const BLUE: [number, number, number] = [0.022, 0.085, 0.21];

class BinView extends View {
  private lid: T.Group;
  constructor(kit: Kit, t: ToyOf<"bin">) { super(t.id); const dye = (g: T.Group) => (t.colour === "blue" ? recoloured(g, BLUE) : g), b = dye(part(kit, "bin.body")); b.position.set(...t.at); b.rotation.y = (t.yaw * Math.PI) / 180; this.lid = dye(part(kit, "bin.lid")); this.lid.matrixAutoUpdate = false; this.group.add(b, this.lid); }
  between(a: Pose, b: Pose, k: number, out?: Pose) { return turned(a, b, k, out); }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Bin).lid, o); return o; }
  show(p: Pose) { frameIn(this.lid, p, 0); }
}

class GnomeView extends View {
  private g = new T.Group();
  constructor(kit: Kit, t: ToyOf<"gnome">) { super(t.id); const b = part(kit, "gnome"); b.position.y = -GNOME.com; this.g.add(b); this.g.matrixAutoUpdate = false; this.group.add(this.g); }
  between(a: Pose, b: Pose, k: number, out?: Pose) { return turned(a, b, k, out); }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Gnome).f, o); return o; }
  show(p: Pose) { frameIn(this.g, p, 0); }
  footNow(p: Pose): Round { return [p[0], p[2], this.foot![2], 0.12 + p[1] * 1.5]; }
}

const UP = new T.Vector3(0, 1, 0), A = new T.Vector3(), B = new T.Vector3();
class TyreView extends View {
  private tyre: T.Group; private rope: T.Group; private knots: T.Group; private top: T.Vector3;
  constructor(kit: Kit, t: ToyOf<"tyre">) {
    super(t.id); this.tyre = part(kit, "tyre"); this.tyre.matrixAutoUpdate = false; this.rope = part(kit, "rope"); this.top = new T.Vector3(...t.at); this.knots = part(kit, "knot"); this.knots.position.set(t.at[0], t.at[1] - 0.035, t.at[2]); this.knots.rotation.set(0, 0, Math.PI / 2 - 0.2); this.knots.scale.setScalar(1);
    this.group.add(this.tyre, this.rope, this.knots);
  }
  between(a: Pose, b: Pose, k: number, out?: Pose) { return turned(a, b, k, out); }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Tyre).f, o); return o; }
  show(p: Pose) {
    frameIn(this.tyre, p, 0); A.set(p[0], p[1], p[2]); B.copy(this.top).sub(A).normalize(); A.addScaledVector(B, TYRE.hole + 0.02); const L = B.copy(this.top).sub(A).length(); this.rope.position.copy(A); this.rope.scale.set(1, L, 1); this.rope.quaternion.setFromUnitVectors(UP, B.normalize());
  }
}

class TrampView extends View {
  private u: { value: T.Vector4 };
  constructor(kit: Kit, t: ToyOf<"trampoline">) {
    super(t.id); this.group.position.set(...t.at); this.group.add(part(kit, "trampoline")); this.u = { value: new T.Vector4(0, 0, 0, t.r) };
    const g = new T.CircleGeometry(t.r, 64, 0, 6.2832), rings = 14, P: number[] = [], I: number[] = []; for (let i = 0; i <= rings; i++) for (let j = 0; j < 64; j++) { const r = (i / rings) * t.r, a = (j / 64) * 6.28318; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (i < rings) { const q = i * 64 + j, w = i * 64 + ((j + 1) % 64); I.push(q, w, q + 64, w, w + 64, q + 64); } } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.deleteAttribute("normal"); g.deleteAttribute("uv");
    const m = kit.own("mat", () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...kit.u, uDip: { value: null } }, vertexShader: `uniform vec4 uDip; varying vec3 vP, vN; varying vec2 vQ;
float drop(vec2 q) { vec2 d = q - uDip.yz; float l = length(d); if (l < 1e-4 || uDip.x <= 0.) return uDip.x * step(l, 1e-4) + .0; d /= l; float b = dot(uDip.yz, d), far = -b + sqrt(max(b * b - dot(uDip.yz, uDip.yz) + uDip.w * uDip.w, 0.)); float k = clamp(1. - max(l - .07, 0.) / max(far - .07, .02), 0., 1.); return uDip.x * k * (1.3 - .3 * k); }
void main() { vec3 p = position; float e = .02, a = drop(p.xz); p.y = -a - .012 * (1. - dot(p.xz, p.xz) / (uDip.w * uDip.w)); vN = normalize(vec3(drop(p.xz + vec2(e, 0.)) - a, e, drop(p.xz + vec2(0., e)) - a) * vec3(1., 1., 1.)); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; vQ = p.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec2 vQ; void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; vec2 s = abs(fract(vQ * 90.) - .5); float weave = smoothstep(.1, .4, s.x) * .5 + smoothstep(.1, .4, s.y) * .5, r = length(vQ); vec3 alb = vec3(.020, .021, .024) * (.7 + .6 * weave) + .10 * smoothstep(.004, .0, abs(r - .32)) * vec3(.9, .85, .75); float sun = sunAt(vP) * dapple(vP) * toySun(vP, n) * ballSun(vP); vec3 col = lit(alb, .62, n, v, allRound(n) * ballSky(vP, n) * mix(.55, 1., 1. - smoothstep(.9, 1.2, r)), sun, .9); col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }));
    m.uniforms.uDip.value = this.u.value; const mat = new T.Mesh(g, m); mat.position.y = TRAMP.h; mat.userData.own = true; mat.frustumCulled = false; shadowy(mat); this.group.add(mat);
  }
  read(b: ToyBody) { const t = b as Trampoline; return [t.dip, t.dx, t.dz]; }
  private was = 0; private hum = 0;
  show(p: Pose, t: number) { // springs hum a little after the ball has gone
    if (this.was > 0.02 && p[0] <= 0) this.hum = t; this.was = p[0]; const a = t - this.hum; const k = p[0] > 0 ? p[0] : a >= 0 && a < 0.7 ? 0.05 * Math.exp(-a * 6) * Math.cos(a * 46) : 0; this.u.value.x = k; if (p[0] > 0) { this.u.value.y = p[1]; this.u.value.z = p[2]; }
  }
}

class MowerView extends View {
  private g = new T.Group(); private wheels: T.Object3D[] = [];
  constructor(kit: Kit, t: ToyOf<"mower">) { super(t.id); this.g.add(part(kit, "mower"), part(kit, "mower.grass")); const d = Math.atan2(t.to[0] - t.from[0], t.to[2] - t.from[2]); this.g.rotation.y = d; this.group.add(this.g); }
  read(b: ToyBody) { const m = b as Mower; return [m.f.p.x, m.f.p.y, m.f.p.z, m.way]; }
  show(p: Pose, t: number) { this.g.position.set(p[0], p[1] + 0.002 * Math.sin(t * 60), p[2]); }
  footNow(p: Pose): Round { return [p[0], p[2], this.foot![2], this.foot![3]]; }
}

// ------------------------------------------------------------ cloth
/** A patch of a cloth: where each point of a fine mesh sits on the washing's own rectangle. */
interface Patch { nu: number; nv: number; at: (i: number, j: number) => [number, number] }
const PATCHES: Record<Wash, Patch[]> = {
  sheet: [{ nu: 34, nv: 30, at: (i, j) => [i, j] }], towel: [{ nu: 18, nv: 26, at: (i, j) => [i, j] }],
  // a shirt: sleeves across the top, then the body
  shirt: [{ nu: 32, nv: 9, at: (i, j) => { const u = i * 2 - 1, a = Math.abs(u), neck = Math.max(0, 1 - (a / 0.17) ** 2) * 0.055, v = j * 0.3; return [0.5 + (u * (1 - v * 0.15)) / 2, v + neck * (1 - j)]; } }, { nu: 20, nv: 18, at: (i, j) => { const u = i * 2 - 1, v = 0.3 + j * 0.7, w = 0.62 + 0.05 * Math.max(0, 1 - j * 6); return [0.5 + (u * w) / 2, v]; } }],
  pants: [-1, 1].map((s) => ({ nu: 9, nv: 14, at: (i: number, j: number): [number, number] => { const v = j, lo = Math.max(0, (v - 0.72) * 1.4), hi = v < 0.55 ? 1 : 1 - (v - 0.55) * 0.9; return [0.5 + (s * (lo + (hi - lo) * i)) / 2, v]; } })),
};
/** Where each washing picture is on its sheet: u, v (from the bottom), width, height. */
const SPOT: Record<Wash, [number, number, number, number]> = { sheet: [0, 0.5, 0.5, 0.5], towel: [0.5, 0.5, 0.25, 0.5], shirt: [0, 0, 0.5, 0.5], pants: [0.5, 0, 0.5, 0.5] };
/** A smooth curve through four points: how much each counts t of the way from the second to the third, and for the slope there. */
const WAY = (t: number) => [0.5 * (-t + 2 * t * t - t * t * t), 0.5 * (2 - 5 * t * t + 3 * t * t * t), 0.5 * (t + 4 * t * t - 3 * t * t * t), 0.5 * (-t * t + t * t * t)], LEAN = (t: number) => [0.5 * (-1 + 4 * t - 3 * t * t), 0.5 * (-10 * t + 9 * t * t), 0.5 * (1 + 8 * t - 9 * t * t), 0.5 * (-2 * t + 3 * t * t)];

/** A smooth skin over the physics' coarse cloth. */
class Skin {
  readonly geo = new T.BufferGeometry(); private src: Float64Array; private links: [number, number, number, number, number][] = []; private map: { x: number; y: number; side: number }[] = []; private grid: Float64Array; /** for each point: where its sixteen neighbours start, and how much each counts, across and down, for where it is and for which way it leans */ private way: Float64Array;
  constructor(readonly nx: number, readonly ny: number, first: ArrayLike<number>, live: ArrayLike<number>, patches: Patch[], spot: [number, number, number, number]) {
    this.src = new Float64Array(nx * ny * 3); const U: number[] = [], I: number[] = []; let base = 0;
    for (const p of patches) { const side = p.at(1, 0.5)[0] > p.at(0, 0.5)[0] ? 1 : -1; for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) { const [u, v] = p.at(i / p.nu, j / p.nv); this.map.push({ x: u * (nx - 1), y: v * (ny - 1), side }); U.push(spot[0] + u * spot[2], spot[1] + (1 - v) * spot[3]); if (i < p.nu && j < p.nv) { const a = base + j * (p.nu + 1) + i; I.push(a, a + p.nu + 1, a + 1, a + 1, a + p.nu + 1, a + p.nu + 2); } } base = this.map.length; }
    this.grid = new Float64Array((nx + 2) * (ny + 2) * 3); this.way = new Float64Array(this.map.length * 17); this.map.forEach(({ x, y }, k) => { const i = Math.min(nx - 2, Math.floor(x)), j = Math.min(ny - 2, Math.floor(y)); this.way.set([(j * (nx + 2) + i) * 3, ...WAY(x - i), ...LEAN(x - i), ...WAY(y - j), ...LEAN(y - j)], k * 17); });
    // corners of the rectangle where there is no cloth follow the nearest bit that is
    for (let k = 0; k < nx * ny; k++) if (!live[k]) { let b = -1, bd = 1e9; for (let q = 0; q < nx * ny; q++) if (live[q]) { const d = Math.hypot((q % nx) - (k % nx), Math.floor(q / nx) - Math.floor(k / nx)); if (d < bd) { bd = d; b = q; } } this.links.push([k, b, first[k * 3] - first[b * 3], first[k * 3 + 1] - first[b * 3 + 1], first[k * 3 + 2] - first[b * 3 + 2]]); }
    this.geo.setAttribute("position", new T.BufferAttribute(new Float32Array(this.map.length * 3), 3).setUsage(T.DynamicDrawUsage)); this.geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(this.map.length * 3), 3).setUsage(T.DynamicDrawUsage)); this.geo.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); this.geo.setIndex(I);
  }
  private odd = 0;
  set(p: Pose, from: number) {
    if (QUICK && this.odd++ % 2) return; /* every other picture is often enough for washing on a phone */
    const s = this.src, { nx, ny } = this; for (let i = 0; i < s.length; i++) s[i] = p[from + i]; for (const [k, b, x, y, z] of this.links) { s[k * 3] = s[b * 3] + x; s[k * 3 + 1] = s[b * 3 + 1] + y; s[k * 3 + 2] = s[b * 3 + 2] + z; }
    // the coarse cloth with one more row all round, carried straight on
    const w = nx + 2, G = this.grid; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let c = 0; c < 3; c++) G[((j + 1) * w + i + 1) * 3 + c] = s[(j * nx + i) * 3 + c];
    for (let j = 1; j <= ny; j++) for (let c = 0; c < 3; c++) { const a = j * w * 3 + c, b = a + (w - 1) * 3; G[a] = 2 * G[a + 3] - G[a + 6]; G[b] = 2 * G[b - 3] - G[b - 6]; }
    for (let i = 0; i < w * 3; i++) { const b = (ny + 1) * w * 3 + i, r = w * 3; G[i] = 2 * G[i + r] - G[i + 2 * r]; G[b] = 2 * G[b - r] - G[b - 2 * r]; }
    const P = this.geo.getAttribute("position").array as Float32Array, N = this.geo.getAttribute("normal").array as Float32Array, W = this.way, n = this.map.length;
    for (let k = 0; k < n; k++) {
      const o = k * 17, from_ = W[o]; let x = 0, y = 0, z = 0, ux = 0, uy = 0, uz = 0, vx = 0, vy = 0, vz = 0;
      for (let j = 0; j < 4; j++) { let g = from_ + j * w * 3, ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0; for (let i = 0; i < 4; i++, g += 3) { const a = W[o + 1 + i], b = W[o + 5 + i], X = G[g], Y = G[g + 1], Z = G[g + 2]; ax += a * X; ay += a * Y; az += a * Z; bx += b * X; by += b * Y; bz += b * Z; } const a = W[o + 9 + j], b = W[o + 13 + j]; x += a * ax; y += a * ay; z += a * az; ux += a * bx; uy += a * by; uz += a * bz; vx += b * ax; vy += b * ay; vz += b * az; }
      const q = k * 3, side = this.map[k].side; let X = vy * uz - vz * uy, Y = vz * ux - vx * uz, Z = vx * uy - vy * ux; const l = side / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); X *= l; Y *= l; Z *= l; P[q] = x; P[q + 1] = y; P[q + 2] = z; N[q] = X; N[q + 1] = Y; N[q + 2] = Z;
    }
    this.geo.getAttribute("position").needsUpdate = true; this.geo.getAttribute("normal").needsUpdate = true;
  }
}
const CLOTH_V = `varying vec3 vP, vN; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
function clothMat(kit: Kit): T.ShaderMaterial {
  return kit.own("cloth", () => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...kit.u, tD: { value: kit.pics.wash_d } }, vertexShader: CLOTH_V, fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec2 vUv; uniform sampler2D tD;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; vec3 alb = texture2D(tD, vUv).rgb * .86; float h_ = here(vP), sun = sunAt(vP) * dapple(vP) * ballSun(vP), ts = toySun(vP + n * .01, n); vec3 soft = (allRound(n) * .72 + allRound(-n) * .28 * alb) * h_ * ballSky(vP, n);
  float front = max(dot(n, uSunDir), 0.), back = max(-dot(n, uSunDir), 0.); // sun behind wet cotton: it glows
  vec3 col = alb * (soft + uSunK * sun * front * ts) + alb * alb * uSunK * sun * back * .85; float f = pow(1. - max(dot(n, v), 0.), 3.); col += alb * soft * f * .25; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }));
}
class WashView extends View {
  private skins: { s: Skin; n: number }[] = [];
  constructor(kit: Kit, t: ToyOf<"washing">, body: Washing) {
    super(t.id); const mat = clothMat(kit), a = new T.Vector3(...t.from), b = new T.Vector3(...t.to), ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    for (const p of [a, b]) { const post = part(kit, "post"); post.position.set(p.x, 0, p.z); post.rotation.y = ang + Math.PI / 2; this.group.add(post); }
    const pts: T.Vector3[] = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new T.Vector3(a.x + (b.x - a.x) * k, body.line(k), a.z + (b.z - a.z) * k)); } const line = new T.Mesh(dress(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.0042, 5), [0.5, 0.62, 0.5]), kit.mat("plain")); line.userData.own = false; this.group.add(shadowy(line));
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    for (const h of body.hung) {
      const s = new Skin(h.cloth.nx, h.cloth.ny, h.cloth.x, h.cloth.live, PATCHES[h.what], SPOT[h.what]); this.skins.push({ s, n: h.cloth.nx * h.cloth.ny * 3 }); const m = new T.Mesh(s.geo, mat); m.frustumCulled = false; m.userData.own = true; this.group.add(shadowy(m));
      const X = h.cloth.x, nx = h.cloth.nx; for (const i of h.what === "pants" ? [1, nx - 2] : h.what === "towel" ? [0, nx - 1] : [0, Math.round((nx - 1) / 2), nx - 1]) if (h.cloth.live[i]) { const peg = part(kit, "peg"); peg.position.set(X[i * 3], X[i * 3 + 1] + 0.006, X[i * 3 + 2]); peg.rotation.y = ang; this.group.add(peg); }
    }
    void L;
  }
  read(b: ToyBody) { const o: Pose = []; for (const h of (b as Washing).hung as Hung[]) for (let i = 0; i < h.cloth.x.length; i++) o.push(h.cloth.x[i]); return o; }
  show(p: Pose) { let i = 0; for (const { s, n } of this.skins) { s.set(p, i); i += n; } }
}

class GoalView extends View {
  private skin: Skin;
  constructor(kit: Kit, t: ToyOf<"goal">, body: Goal) {
    super(t.id); const g = new T.Group(); g.position.set(...t.at); g.rotation.y = (t.yaw * Math.PI) / 180; this.group.add(g); const x = t.w / 2, h = t.h, d = GOAL.deep, r = GOAL.r, V = (a: number, b: number, c: number) => new T.Vector3(a, b, c), white: [number, number, number] = [0.74, 0.73, 0.70];
    for (const [a, b] of [[V(-x, 0, 0), V(-x, h, 0)], [V(x, 0, 0), V(x, h, 0)], [V(-x, h, 0), V(x, h, 0)], [V(-x, r * 0.6, -d), V(x, r * 0.6, -d)], [V(-x, r * 0.6, 0), V(-x, r * 0.6, -d)], [V(x, r * 0.6, 0), V(x, r * 0.6, -d)]] as const) g.add(pipe(a, b, r, kit, white, 16));
    for (const c of [V(-x, h, 0), V(x, h, 0), V(-x, r * 0.6, -d), V(x, r * 0.6, -d)]) { const s = new T.Mesh(dress(new T.SphereGeometry(r * 1.28, 16, 12), [0.62, 0.14, 0.03]), kit.mat("plain")); s.position.copy(c); g.add(shadowy(s)); }
    const n = body.net; this.skin = new Skin(n.nx, n.ny, n.x, n.live, [{ nu: (n.nx - 1) * 2, nv: (n.ny - 1) * 2, at: (i, j) => [i, j] }], [0, 0, t.w / 0.075, Math.hypot(h, d) / 0.075]);
    const m = kit.own("net", () => new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...kit.u }, vertexShader: CLOTH_V, fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; varying vec2 vUv;
void main() { vec2 q = vec2(vUv.x + vUv.y, vUv.x - vUv.y) * .72, w = fwidth(q), s = abs(fract(q) - .5); vec2 k = .5 - s; float th = .045; vec2 c = clamp((th + w * .5 - k) / max(w, vec2(1e-4)), 0., 1.) * min(vec2(1.), th * 2. / max(w, vec2(1e-4))); float alpha = clamp(max(c.x, c.y), 0., 1.) * .95; if (alpha < .01) discard; vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; float sun = sunAt(vP) * dapple(vP); vec3 col = vec3(.80, .78, .72) * (allRound(n) * here(vP) + uSunK * sun * .55);
#ifdef HIGH
  col += vec3(.80, .78, .72) * lampAt(vP, n);
#endif
  col = air(col, vP);
#ifdef DIRECT
  col = film(col);
#else
  col = squeeze(col);
#endif
  gl_FragColor = vec4(col, alpha); }` }));
    const o = new T.Mesh(this.skin.geo, m); o.frustumCulled = false; o.userData.own = true; o.renderOrder = 5; this.group.add(o);
    // the two side nets hang flat
    for (const s of [-1, 1]) { const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute([s * x, h, 0, s * x, 0, 0, s * x, 0, -d], 3)); sg.setAttribute("normal", new T.Float32BufferAttribute([s, 0, 0, s, 0, 0, s, 0, 0], 3)); sg.setAttribute("uv", new T.Float32BufferAttribute([0, h / 0.075, 0, 0, d / 0.075, 0], 2)); const sm = new T.Mesh(sg, m); sm.renderOrder = 4; sm.userData.own = true; g.add(sm); }
  }
  read(b: ToyBody) { return Array.from((b as Goal).net.x); }
  show(p: Pose) { this.skin.set(p, 0); }
}

export type Painters = { [K in ToyKind]?: (kit: Kit, t: ToyOf<K>, body: ToyBody) => View };
const with_ = <V extends View>(v: V, size: Round[], foot: Round | null = null, stand = true): V => { v.size = size; v.foot = foot; v.stand = foot && stand ? [foot[0], foot[1], foot[2]] : null; return v; };
const at4 = (p: readonly number[], up: number, r: number): Round => [p[0], p[1] + up, p[2], r];
/** The toys every world can use. A world's own are in its art file. */
export const SHARED: Painters = {
  barrel: (k, t) => pot(k, t), bucket: (k, t) => pot(k, t),
  bin: (k, t) => { const v = with_(new BinView(k, t), [at4(t.at, 0.8, 0.95)], [t.at[0], t.at[2], BIN.bw + 0.01, BIN.h]); v.stand = [t.at[0], t.at[2], BIN.bw]; return v; },
  gnome: (k, t) => { const v = with_(new GnomeView(k, t), [at4(t.at, 0.3, 0.7)], [t.at[0], t.at[2], 0.1, 0.5]); v.stand = [t.at[0], t.at[2], 0.08]; return v; },
  goal: (k, t, b) => with_(new GoalView(k, t, b as Goal), [at4(t.at, 0.4, 0.9)]),
  washing: (k, t, b) => with_(new WashView(k, t, b as Washing), [[t.from[0], 1, t.from[2], 1.05], [t.to[0], 1, t.to[2], 1.05]]),
  tyre: (k, t) => with_(new TyreView(k, t), [[t.at[0], t.at[1] - t.rope - 0.4, t.at[2], 0.85], [...t.at, 0.1]]),
  trampoline: (k, t) => with_(new TrampView(k, t), [at4(t.at, 0.3, t.r + 0.25)], [t.at[0], t.at[2], t.r * 0.72, 0.9], false),
  mower: (k, t) => with_(new MowerView(k, t), [[t.from[0], 0.3, t.from[2], 0.45], [t.to[0], 0.3, t.to[2], 0.45]], [t.from[0], t.from[2], MOWER.r * 0.95, 0.42], false),
};
const pot = (k: Kit, t: ToyOf<"barrel"> & { kind: "barrel" } | ToyOf<"bucket"> & { kind: "bucket" }) => { const s = POT[t.kind], v = with_(new PotView(k, t), [at4(t.at, 0.2, 0.42)], [t.at[0], t.at[2], s.foot + 0.012, s.h]); v.stand = [t.at[0], t.at[2], s.foot]; return v; };
/** The picture of one toy. */
export function viewOf(kit: Kit, t: Toy, body: ToyBody, own: Painters = {}): View {
  const make = (own[t.kind] ?? SHARED[t.kind]) as ((k: Kit, t: Toy, b: ToyBody) => View) | undefined; if (!make) throw new Error(`nobody knows how to draw a ${t.kind}`); return make(kit, t, body);
}
export { washShape, type Cloth };
