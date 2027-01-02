/** How the Stadium's own toys are drawn. Everything that can change is in the pose, so watching it back shows it too. */
import * as T from "three";
import S from "../../../../lib/toss/sets/stadium.json";
import type { ToyBody } from "../../../../lib/toss/toybody";
import { type Drum, type Net, type Screen, type Spider, STADIUM_TOYS as Z, type TopBins, type Wall } from "../../../../lib/toss/toys/stadium";
import type { ToyOf } from "../../../../lib/toss/types";
import { FILM, LIGHT } from "../../scene/glsl";
import { dress, type Kit, type Painters, part, type Pose, type Round, SHADOW_LAYER, View } from "../../scene/toys";
import { KEEP } from "./live";
import type { Hoop } from "../../../../lib/toss/toys/playground";
import HZ from "../../../../lib/toss/toys/playground.sizes.json";
import { netOf } from "../playground/toys";

type V3 = { x: number; y: number; z: number };
const set = <V extends View>(v: V, size: Round[], foot: Round | null = null): V => { v.size = size; v.foot = foot; return v; }, all = (k: Kit, ...names: string[]) => { const g = new T.Group(); for (const n of names) if (k.has(n)) g.add(part(k, n)); return g; };
const turn = (yaw: number) => (yaw * Math.PI) / 180;

/** The net: a fine mesh that a ball pushes out. One sheet folded over the top and down the back, and one each side. */
function netShape(): T.BufferGeometry {
  const { w, h, deep, top } = S.goal, x = w / 2 + 0.05, P: number[] = [], Q: number[] = [], I: number[] = [], quad = (n: number, m: number, at: (a: number, b: number) => [number, number, number], q: (a: number, b: number) => [number, number], k: (a: number, b: number) => number) => { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { P.push(...at(i / n, j / m)); Q.push(...q(i / n, j / m), k(i / n, j / m)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j; I.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); } };
  const L = Math.hypot(h, deep - top), sag = (a: number, b: number) => 0.10 * Math.sin(Math.PI * a) * b * (1 - b) * 4;
  quad(44, 8, (a, b) => [-x + 2 * x * a, h - 0.05 * Math.sin(Math.PI * b), -top * b], (a, b) => [2 * x * a, top * b], () => 0); quad(44, 22, (a, b) => [-x + 2 * x * a, h * (1 - b), -top - (deep - top) * b - sag(a, b)], (a, b) => [2 * x * a, top + L * b], (a, b) => Math.sin(Math.PI * Math.min(1, Math.max(0, a))) ** 0.5 * (b < 0.96 ? 1 : 0.3));
  for (const s of [-1, 1]) quad(16, 20, (a, b) => { const y = h * (1 - b), d = top + (deep - top) * b; return [s * x, y, -d * a]; }, (a, b) => [(top + (deep - top) * b) * a, h * b], () => 0);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("iQ", new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); return g;
}
class NetView extends View {
  private m: T.ShaderMaterial; private dip = 0;
  constructor(k: Kit, t: ToyOf<"net">) {
    super(t.id); this.group.add(all(k, "bignet.posts", "bignet.back")); this.m = new T.ShaderMaterial({ ...KEEP, side: T.DoubleSide, uniforms: { ...k.u, uPush: { value: new T.Vector4(0, 0, 0, -1) } }, vertexShader: `${LIGHT} attribute vec3 iQ; uniform vec4 uPush; varying vec3 vP; varying vec2 q; void main() { q = iQ.xy; vec3 p = position; vec2 d = p.xy - uPush.xy; float r = dot(d, d), w = uPush.w < 0. ? 0. : exp(-uPush.w * 2.2); p.z -= iQ.z * (uPush.z * exp(-r * 1.3) + w * .13 * sin(uPush.w * 15. - sqrt(r) * 2.6) * exp(-r * .10)); p.z -= iQ.z * .012 * sin(uTime * 1.1 + p.x * 2.); vec4 g = modelMatrix * vec4(p, 1.); vP = g.xyz; gl_Position = projectionMatrix * viewMatrix * g; }`,
      fragmentShader: `${LIGHT}${FILM} varying vec3 vP; varying vec2 q; void main() { vec2 a = q / .12, w = fwidth(a), c = abs(fract(a) - .5); vec2 l = smoothstep(.5 - .055 - w, vec2(.5) - .055 + w * .2, c) * min(vec2(1.), .11 / max(w, .05) + .28); float k = max(l.x, l.y), fl = 1. - smoothstep(.30, .9, max(w.x, w.y)); k = mix(.26, k, fl); if (k < .02) discard; vec3 soft = allRound(vec3(0., 1., 0.)) * .8 + lampAt(vP, vec3(0., .6, .8)) * uLampK * .8 + uSunK * sunAt(vP) * .5; vec3 col = air(vec3(.72, .73, .72) * soft, vP); float alpha = k * .88;
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }` }); this.m.toneMapped = false; const o = new T.Mesh(netShape(), this.m); o.userData.own = true; o.renderOrder = 5; o.frustumCulled = false; this.group.add(o); this.group.position.set(...t.at); this.group.rotation.y = turn(t.yaw);
  }
  read(b: ToyBody) { const n = b as Net; return [n.dip, n.px, n.py, n.since]; }
  show(p: Pose) { this.dip = p[0]; (this.m.uniforms.uPush.value as T.Vector4).set(p[1], p[2], Math.min(1.1, this.dip * 1.15), p[3]); }
  dispose() { this.m.dispose(); super.dispose(); }
}
class WallView extends View {
  private men: T.Group[] = [];
  constructor(k: Kit, t: ToyOf<"wall">) { super(t.id); const x0 = (-(t.n - 1) * Z.dummy.gap) / 2; for (let i = 0; i < t.n; i++) { const g = all(k, "dummy.foot"), m = part(k, "dummy.man"); g.add(m); this.men.push(m); g.position.x = x0 + i * Z.dummy.gap; this.group.add(g); } this.group.position.set(...t.at); this.group.rotation.y = turn(t.yaw); }
  read(b: ToyBody) { const w = b as Wall; return [w.who, w.since, w.hard]; }
  show(p: Pose, t: number) { this.men.forEach((m, i) => { const d = Math.abs(i - p[0]), k = p[1] >= 0 && p[0] >= 0 ? p[2] * Math.exp(-p[1] * 2.1) * Math.exp(-d * 1.3) : 0; m.rotation.x = -k * 0.75 * Math.cos(p[1] * 13 - d) + 0.012 * Math.sin(t * 1.3 + i * 1.7); m.rotation.z = k * 0.22 * Math.sin(p[1] * 11 + i); }); }
}
class BinsView extends View {
  private b: T.Group[] = [];
  constructor(k: Kit, t: ToyOf<"topbins">) { super(t.id); const { h, d, lift, x } = Z.topbin; for (const s of [1, -1]) { const g = new T.Group(), i = all(k, "topbin.body", "topbin.lining", "topbin.hooks"); i.position.set(0, -h + lift, d + 0.12); g.add(i); g.position.set(t.at[0] + s * x, t.at[1] + S.goal.h, t.at[2]); this.b.push(g); this.group.add(g); } }
  read(b: ToyBody) { const w = b as TopBins; return [w.who, w.since]; }
  show(p: Pose) { this.b.forEach((g, i) => { const k = p[1] >= 0 && Math.abs(i - p[0]) < 0.5 ? Math.exp(-p[1] * 2.4) * 0.07 * Math.sin(p[1] * 12) : 0; g.rotation.x = Math.max(-0.02, k); }); }
}
const still = (k: Kit, id: string, at: readonly number[], yaw: number, ...names: string[]) => new (class extends View { constructor() { super(id); this.group.add(all(k, ...names)); this.group.position.set(at[0], at[1], at[2]); this.group.rotation.y = turn(yaw); } })();
class DrumView extends View {
  private skin: { g: T.BufferGeometry; p: Float32Array } | null = null; private was = -2;
  constructor(k: Kit, t: ToyOf<"drum">) { super(t.id); this.group.add(all(k, "drum.shell", "drum.hoops", "drum.stand")); const s = part(k, "drum.skin"); s.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; m.geometry = m.geometry.clone(); m.userData.own = true; const a = m.geometry.getAttribute("position"), p = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { p[i * 3] = a.getX(i); p[i * 3 + 1] = a.getY(i); p[i * 3 + 2] = a.getZ(i); } m.geometry.setAttribute("position", new T.BufferAttribute(p.slice(), 3)); this.skin = { g: m.geometry, p }; this.inv = m.matrix.clone(); this.back = m.matrix.clone().invert(); }); this.group.add(s); this.group.position.set(...t.at); }
  private inv = new T.Matrix4(); private back = new T.Matrix4(); private v = new T.Vector3();
  read(b: ToyBody) { const d = b as Drum; return [d.since, d.hard, d.dx, d.dz]; }
  show(p: Pose) {
    const t = p[0]; if (!this.skin || t === this.was || ((t < 0 || t > 2) && (this.was < 0 || this.was > 2))) return; this.was = t; const { g, p: q } = this.skin, a = g.getAttribute("position") as T.BufferAttribute, R = Z.drum.r, v = this.v; for (let i = 0; i < a.count; i++) { v.set(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]).applyMatrix4(this.inv); const r = Math.hypot(v.x, v.z), e = Math.max(0, 1 - (r / R) ** 2), d = Math.hypot(v.x - p[2], v.z - p[3]), y = t < 0 || t > 2 ? 0 : p[1] * e * Math.exp(-t * 3.2) * (-0.34 * Math.exp(-d * d * 1.4) * Math.cos(t * 34) + 0.07 * Math.sin(d * 7 - t * 46)); v.y += y; v.applyMatrix4(this.back); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true;
  }
}
class SpiderView extends View {
  private g: T.Group; private ropes: T.Mesh[] = []; private a = new T.Vector3(); private b = new T.Vector3(); private UP = new T.Vector3(0, 1, 0);
  constructor(k: Kit, t: ToyOf<"spider">) { super(t.id); this.g = all(k, "spider.tray", "spider.mat", "spider.rig", "spider.lamp"); this.group.add(this.g); for (let i = 0; i < 4; i++) { const o = new T.Mesh(dress(new T.CylinderGeometry(0.018, 0.018, 1, 5, 1, true).translate(0, 0.5, 0), [0.05, 0.05, 0.055]), k.mat("plain")); o.userData.own = true; o.frustumCulled = false; this.ropes.push(o); this.group.add(o); } this.g.traverse((o) => o.layers.enable(SHADOW_LAYER)); }
  read(b: ToyBody) { const { p, v } = (b as Spider).f; return [p.x, p.y, p.z, Math.hypot(v.x, v.y, v.z)]; }
  noise(p: Pose) { return { loop: "spider", k: Math.min(1, p[3] / 3) * 1.5, at: { x: p[0], y: p[1], z: p[2] } }; }
  show(p: Pose) { this.g.position.set(p[0], p[1], p[2]); const x = S.front.x + S.roof.d0 - 6, z = S.front.z + S.roof.d0 - 8; this.ropes.forEach((o, i) => { this.a.set(p[0], p[1] + Z.spider.eye, p[2]); this.b.set(i & 1 ? x : -x, S.roof.y0 + 0.2, i & 2 ? z : -z).sub(this.a); o.position.copy(this.a); o.scale.y = this.b.length(); o.quaternion.setFromUnitVectors(this.UP, this.b.normalize()); }); }
  place(p: Pose, l: V3): V3 { return { x: p[0] + l.x, y: p[1] + l.y, z: p[2] + l.z }; }
  local(p: Pose, w: V3): V3 { return { x: w.x - p[0], y: w.y - p[1], z: w.z - p[2] }; }
}
class ScreenView extends View {
  constructor(private k: Kit) { super("screen"); }
  read(b: ToyBody) { const s = b as Screen; return [s.on, s.hx, s.hy]; }
  show(p: Pose) { const q = this.k.u.uScreen.value as T.Vector4; if (p[0] >= 0) q.set(1, p[0], p[1], p[2]); else if (q.x === 1) q.set(0, 0, 0, 0); }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { for (let i = 0; i < 3; i++) out[i] = a[0] < 0 ? a[i] : a[i] + (b[i] - a[i]) * k; return out; }
}
/** The giant hoop: made here from plain shapes, its edge lit so you can find it from the roof. */
class BigHoopView extends View {
  private push: T.Vector3; private turn: [number, number];
  constructor(k: Kit, t: ToyOf<"bighoop">) {
    super(t.id); const q = HZ.hoop, K = t.k, g = new T.Group(), z = -q.reach, [bw, bh, bt] = q.board, WHITE: [number, number, number] = [0.86, 0.87, 0.88], RED: [number, number, number] = [0.72, 0.05, 0.03], DARK: [number, number, number] = [0.03, 0.035, 0.045], ORANGE: [number, number, number] = [0.95, 0.20, 0.02];
    const add = (o: T.BufferGeometry, tint: [number, number, number], mat = "paint") => { const m = new T.Mesh(dress(o, tint), k.mat(mat)); m.userData.own = true; m.layers.enable(SHADOW_LAYER); g.add(m); return m; }, box = (w: number, h: number, d: number, x: number, y: number, zz: number, tint: [number, number, number], mat?: string) => add(new T.BoxGeometry(w, h, d).translate(x, y, zz), tint, mat);
    box(bw * 2, bh * 2, bt * 2, 0, q.up, z - bt, WHITE); const f = z + 0.003, e = 0.022; // the board, the shooter's square and a lit edge
    for (const s of [-1, 1]) { box(e, 0.24, 0.004, s * 0.155, q.up - 0.05, f, RED); box(0.31 + e, e, 0.004, 0, q.up - 0.05 + s * 0.12, f, RED); box(e, bh * 2 + e * 2, 0.045, s * (bw + e / 2), q.up, z - bt, [1, 0.72, 0.25], "lit"); box(bw * 2, e, 0.045, 0, q.up + s * (bh + e / 2), z - bt, [1, 0.72, 0.25], "lit"); }
    add(new T.TorusGeometry(q.rim, q.wire * 1.7, 10, 48).rotateX(Math.PI / 2), ORANGE); box(0.13, 0.05, q.reach - q.rim, 0, -0.03, -(q.reach + q.rim) / 2, ORANGE);
    const zz = z - q.back, foot = -t.h / K; for (const s of [-1, 1]) box(0.05, 0.05, q.back, s * 0.16, q.up + s * 0.05, z - q.back / 2, DARK); add(new T.CylinderGeometry(q.pole * 1.4, q.pole * 1.8, q.up + 0.1 - foot, 16).translate(0, (q.up + 0.1 + foot) / 2, zz), DARK); box(0.62, 0.16, 0.66, 0, foot + 0.08, zz - 0.12, RED); box(0.64, 0.03, 0.68, 0, foot + 0.175, zz - 0.12, WHITE);
    const n = netOf(k); this.push = (n.material as T.ShaderMaterial).uniforms.uPush.value; g.add(n); g.scale.setScalar(K); g.position.set(t.at[0], t.at[1] + t.h, t.at[2]); g.rotation.y = turn(t.yaw); this.turn = [Math.cos(turn(t.yaw)), Math.sin(turn(t.yaw))]; this.group.add(g);
  }
  read(b: ToyBody) { const { net } = b as Hoop; return [net.x, net.y, net.z]; }
  show(p: Pose) { const [c, s] = this.turn; this.push.set(p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c); }
}
const SIZES = { trolley: ["trolley.cage", "trolley.deck"], deck: ["basket.sides", "basket.mat", "basket.skirt", "basket.legs"], bag: ["airbag.sides", "airbag.top"] } as const;
export const STADIUM_VIEWS: Painters = {
  net: (k, t) => new NetView(k, t), wall: (k, t) => set(new WallView(k, t), [[t.at[0], 1, t.at[2], t.n * 0.35 + 1]]), topbins: (k, t) => set(new BinsView(k, t), [-1, 1].map((s) => [t.at[0] + s * Z.topbin.x, t.at[1] + 2, t.at[2] + 0.8, 1.4] as Round)),
  cage: (k, t) => { const q = Z.cage[t.size], v = still(k, t.id, t.at, t.yaw, ...SIZES[t.size]), r = Math.hypot(q.w, q.d); return set(v, [[t.at[0], t.at[1] + q.h / 2, t.at[2], r + 0.3]], t.at[1] < 0.5 ? [t.at[0], t.at[2], Math.min(q.w, q.d) * 1.05, q.h] : null); },
  dugout: (k, t) => set(still(k, t.id, t.at, t.yaw, "dugout.frame", "dugout.base", "dugout.seats", "dugout.pane"), [[t.at[0], 1.1, t.at[2], 4.9]]), drum: (k, t) => new DrumView(k, t), lodge: (_k, t) => new (class extends View {})(t.id), spider: (k, t) => new SpiderView(k, t), screen: (k: Kit) => new ScreenView(k), spot: (k, t) => still(k, t.id, t.at, 0, "spot.rim"),
  bighoop: (k, t) => set(new BigHoopView(k, t), [[t.at[0], t.at[1] + t.h, t.at[2], 0.95 * t.k]], [t.at[0], t.at[2] - 0.75 * t.k, 0.4 * t.k, 0.8]),
};
