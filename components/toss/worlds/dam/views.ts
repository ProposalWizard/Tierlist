/** How the Dam's own toys are drawn. Everything that can change is in the pose, so watching it back shows it too. */
import * as T from "three";
import S from "../../../../lib/toss/sets/dam.json";
import { land } from "../../../../lib/toss/sets/damland";
import type { ToyBody } from "../../../../lib/toss/toybody";
import { type BigHoop, type Cradle, type Cushion, DAM_TOYS as Z, type Gallery, type Polo, type Ring, type Tank } from "../../../../lib/toss/toys/dam";
import type { ToyOf } from "../../../../lib/toss/types";
import { f, FILM, LIGHT, OUT } from "../../scene/glsl";
import { dress, type Kit, type Painters, part, type Pose, type Round, SHADOW_LAYER, View } from "../../scene/toys";
import { KEEP } from "../stadium/live";

type V3 = { x: number; y: number; z: number };
const set = <V extends View>(v: V, size: Round[], foot: Round | null = null): V => { v.size = size; v.foot = foot; return v; }, all = (k: Kit, ...names: string[]) => { const g = new T.Group(); for (const n of names) if (k.has(n)) g.add(part(k, n)); return g; }, turn = (yaw: number) => (yaw * Math.PI) / 180;
const still = (k: Kit, id: string, at: readonly number[], yaw: number, ...names: string[]) => new (class extends View { constructor() { super(id); this.group.add(all(k, ...names)); this.group.position.set(at[0], at[1], at[2]); this.group.rotation.y = turn(yaw); } })();
const none = (id: string) => new (class extends View {})(id);
/** Cord with holes in it: q = how far along and down in metres, hole = the size of one. */
const NET = (size: number, cord: number) => /* glsl */ `varying vec3 vP; varying vec2 q; void main() { vec2 r = vec2(q.x + q.y, q.x - q.y) * .7071 / ${f(size)}, w = fwidth(r), c = abs(fract(r) - .5); vec2 l = smoothstep(.5 - ${f(cord / size / 2)} - w, vec2(.5) - ${f(cord / size / 2)} + w * .2, c) * min(vec2(1.), ${f(cord / size)} * .6 / max(w, .02) + .30); float k = mix(.24, max(l.x, l.y), 1. - smoothstep(.30, .9, max(w.x, w.y))); if (k < .02) discard; vec3 col = air(vec3(.80, .81, .80) * (allRound(vec3(0., .8, .4)) * .8 + uSunK * sunAt(vP) * .48 + lampAt(vP, vec3(0., 1., 0.)) * uLampK), vP); float alpha = k * .92;
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }`;
const net = (k: Kit, g: T.BufferGeometry, vert: string, size: number, cord: number, more: Record<string, { value: unknown }>) => { const m = new T.ShaderMaterial({ ...KEEP, side: T.DoubleSide, uniforms: { ...k.u, ...more }, vertexShader: `${LIGHT} attribute vec3 iQ; varying vec3 vP; varying vec2 q; ${vert}`, fragmentShader: `${LIGHT}${FILM}${NET(size, cord)}` }); m.toneMapped = false; const o = new T.Mesh(g, m); o.userData.own = true; o.renderOrder = 5; o.frustumCulled = false; return { m, o }; };

class PoloView extends View {
  private m: T.ShaderMaterial;
  constructor(k: Kit, t: ToyOf<"polo">) {
    super(t.id); this.group.add(all(k, "polo.posts", "polo.float")); const { w, h, deep } = Z.polo, x = w / 2, P: number[] = [], Q: number[] = [], I: number[] = [], top = 0.5;
    const q = (n: number, m: number, at: (a: number, b: number) => number[], uv: (a: number, b: number) => number[]) => { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { P.push(...at(i / n, j / m)); Q.push(...uv(i / n, j / m)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j; I.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); } }, L = Math.hypot(h, deep - top);
    q(24, 16, (a, b) => [-x + w * a, h * (1 - b) + 0.05, -top - (deep - top) * b - 0.12 * Math.sin(Math.PI * b)], (a, b) => [w * a, L * b, Math.sin(Math.PI * a) ** 0.5 * (b < 0.95 ? 1 : 0.3)]); q(12, 3, (a, b) => [-x + w * a, h, -top * b], (a, b) => [w * a, top * b, 0]); for (const s of [-1, 1]) q(8, 10, (a, b) => [s * x, h * (1 - b), -(top + (deep - top) * b) * a], (a, b) => [(top + (deep - top) * b) * a, h * b, 0]);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("iQ", new T.Float32BufferAttribute(Q, 3)); g.setIndex(I); const n = net(k, g, "uniform vec4 uPush; void main() { q = iQ.xy; vec3 p = position; vec2 d = p.xy - uPush.xy; float r = dot(d, d), w = uPush.w < 0. ? 0. : exp(-uPush.w * 2.); p.z -= iQ.z * (.7 * w * exp(-r * 1.2) * smoothstep(0., .12, uPush.w) + w * .10 * sin(uPush.w * 15. - sqrt(r) * 2.6) * exp(-r * .15)) + iQ.z * .02 * sin(uTime * 1.2 + p.x * 2.); vec4 g = modelMatrix * vec4(p, 1.); vP = g.xyz; gl_Position = projectionMatrix * viewMatrix * g; }", 0.16, 0.022, { uPush: { value: new T.Vector4(0, 0, 0, -1) } }); this.m = n.m; this.group.add(n.o); this.group.position.set(...t.at); this.group.rotation.y = turn(t.yaw);
  }
  read(b: ToyBody) { const p = b as Polo; return [p.since, p.px, p.py]; }
  show(p: Pose, t: number) { (this.m.uniforms.uPush.value as T.Vector4).set(p[1], p[2], 0, p[0]); this.group.rotation.z = 0.008 * Math.sin(t * 0.9) + (p[0] >= 0 ? 0.03 * Math.exp(-p[0] * 1.2) * Math.sin(p[0] * 4) : 0); }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { for (let i = 0; i < 3; i++) out[i] = a[0] < 0 ? a[i] : a[i] + (b[i] - a[i]) * k; return out; }
  dispose() { this.m.dispose(); super.dispose(); }
}
class GalleryView extends View {
  private lamps: T.Group;
  constructor(k: Kit, t: ToyOf<"gallery">) { super(t.id); const A = S.arch, r = A.down + (A.base - A.down) * ((A.crest - t.y) / (A.crest - A.foot)) - Z.gallery.out, a = turn(t.deg); this.group.add(all(k, "gallery.stone", "gallery.rail", "gallery.room")); this.lamps = all(k, "gallery.lamps"); this.group.add(this.lamps); this.group.position.set(Math.sin(a) * r, t.y, A.z + Math.cos(a) * r); this.group.rotation.y = turn(t.deg + 180); }
  read(b: ToyBody) { return [(b as Gallery).since]; }
  show(p: Pose) { this.lamps.visible = p[0] < 0 || p[0] > 0.9 || Math.sin(p[0] * 34) > -0.2; }
}
class CushionView extends View {
  constructor(k: Kit, t: ToyOf<"cushion">) { super(t.id); this.group.add(all(k, "cushion.top", "cushion.side", "cushion.fan")); this.group.position.set(...t.at); }
  read(b: ToyBody) { const c = b as Cushion; return [c.since, c.hard]; }
  show(p: Pose) { const k = p[0] < 0 ? 0 : p[1] * Math.exp(-p[0] * 2.6) * Math.cos(p[0] * 15); this.group.scale.set(1 + 0.05 * k, 1 - 0.34 * k, 1 + 0.05 * k); }
}
const UP = new T.Vector3(0, 1, 0);
/** The basket of the cable car on its cable, or the one under the helicopter. */
class CradleView extends View {
  private g = new T.Group(); private cable: T.Mesh[] = []; private ends: T.Vector3[] = []; private rotor: T.Group | null = null; private tail: T.Group | null = null; private ship = new T.Group(); private a = new T.Vector3(); private b = new T.Vector3(); private disc: T.Mesh | null = null;
  constructor(k: Kit, private t: ToyOf<"cradle">) {
    super(t.id); this.group.add(this.g);
    if (t.as === "gondola") {
      this.g.add(all(k, "gondola.frame", "gondola.mesh", "gondola.mat", "gondola.arms", "gondola.wheels"));
      for (const s of [-1, 1]) { const x = s * 82, z = -35, y = land(x, z) + 1.0, o = all(k, "anchor.block", "anchor.frame"); o.position.set(x, y, z); this.group.add(o); this.ends.push(new T.Vector3(x, y + 6.4, z)); const c = new T.Mesh(dress(new T.CylinderGeometry(0.045, 0.045, 1, 6, 1, true).translate(0, 0.5, 0), [0.06, 0.06, 0.065]), k.mat("plain")); c.userData.own = true; c.frustumCulled = false; this.cable.push(c); this.group.add(c); }
    } else {
      this.g.add(all(k, "chopper.frame", "chopper.mesh", "chopper.mat", "chopper.ropes")); const y = Z.chopper.eye + 1.75; this.ship.add(all(k, "chopper.hull", "chopper.windows", "chopper.skids")); this.rotor = all(k, "chopper.rotor"); this.rotor.position.set(0, y + 2.3, 0); this.tail = all(k, "chopper.tail"); this.tail.position.set(0.2, y + 1.55, 7.35); this.ship.add(this.rotor, this.tail); this.g.add(this.ship);
      const m = new T.ShaderMaterial({ ...KEEP, side: T.DoubleSide, uniforms: { ...k.u }, vertexShader: "varying vec3 vP; varying vec2 q; void main() { q = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `${LIGHT}${FILM} varying vec3 vP; varying vec2 q; void main() { float r = length(q) / 5.5; if (r > 1.) discard; float a = atan(q.y, q.x); float alpha = (.13 + .10 * pow(abs(sin(a * 2. - uTime * 31.)), 8.)) * smoothstep(1., .97, r) * smoothstep(.02, .12, r); vec3 col = mix(vec3(.10) * uSkyT, vec3(.75, .42, .03) * uSkyT, step(.93, r)); col = air(col, vP);
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }` }); m.toneMapped = false; this.disc = new T.Mesh(new T.CircleGeometry(5.6, 40).rotateX(-Math.PI / 2), m); this.disc.userData.own = true; this.disc.position.y = y + 2.34; this.disc.renderOrder = 6; this.ship.add(this.disc);
    }
    this.g.traverse((o) => { if (o !== this.disc) o.layers.enable(SHADOW_LAYER); });
  }
  read(b: ToyBody) { const { p, v } = (b as Cradle).f; return [p.x, p.y, p.z, v.x, Math.hypot(v.x, v.y, v.z)]; }
  noise(p: Pose) { return this.t.as === "chopper" ? { loop: "chopper", k: 1, at: { x: p[0], y: p[1] + 10, z: p[2] } } : null; }
  show(p: Pose, t: number) {
    this.g.position.set(p[0], p[1], p[2]); if (this.rotor) { this.rotor.rotation.y = t * 31; this.tail!.rotation.x = t * 47; this.ship.rotation.z = -p[3] * 0.016; }
    this.cable.forEach((o, i) => { this.a.set(p[0], p[1] + Z.gondola.eye, p[2]); this.b.copy(this.ends[i]).sub(this.a); o.position.copy(this.a); o.scale.set(1, this.b.length(), 1); o.quaternion.setFromUnitVectors(UP, this.b.normalize()); });
  }
  place(p: Pose, l: V3): V3 { return { x: p[0] + l.x, y: p[1] + l.y, z: p[2] + l.z }; }
  local(p: Pose, w: V3): V3 { return { x: w.x - p[0], y: w.y - p[1], z: w.z - p[2] }; }
  dispose() { (this.disc?.material as T.Material | undefined)?.dispose(); super.dispose(); }
}
class RingView extends View {
  private y: number;
  constructor(k: Kit, t: ToyOf<"lifering">) { super(t.id); this.group.add(all(k, "ring.tube", "ring.rope")); this.group.position.set(...t.at); this.y = t.at[1]; }
  read(b: ToyBody) { return [(b as Ring).since]; }
  show(p: Pose, t: number) { const k = p[0] >= 0 ? Math.exp(-p[0] * 1.1) * Math.sin(p[0] * 5) : 0; this.group.position.y = this.y + 0.05 * Math.sin(t * 1.5); this.group.rotation.set(0.018 * Math.sin(t * 1.3) + 0.04 * k, 0, 0.018 * Math.sin(t * 1.1 + 1)); }
}
class TankView extends View {
  private m: T.ShaderMaterial;
  constructor(k: Kit, t: ToyOf<"tank">) {
    super(t.id); this.group.add(all(k, "tank.wall", "tank.hoops")); this.m = new T.ShaderMaterial({ uniforms: { ...k.u, uHit: { value: new T.Vector3(0, 0, -1) } }, vertexShader: "varying vec3 vP; varying vec2 q; void main() { q = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `${LIGHT}${FILM} uniform vec3 uHit; varying vec3 vP; varying vec2 q; void main() { vec3 v = normalize(uEye - vP); vec2 w = (texture2D(uWaves, q / 2.3 + uTime * .02).xy - .498) * .22; float fo = 0.; if (uHit.z >= 0.) { vec2 d = q - uHit.xy; float l = length(d) + .01, a = l - uHit.z * 3.4; w += d / l * sin(a * 6.) * exp(-a * a * .8) * exp(-uHit.z * .6) * 1.2; fo = smoothstep(1.2 + uHit.z * 2., 0., l) * exp(-uHit.z * 1.1); } vec3 n = normalize(vec3(-w.x, 1., -w.y)), r = reflect(-v, n); r.y = abs(r.y); float F_ = .022 + .978 * pow(1. - max(dot(n, v), 0.), 5.), sun = sunAt(vP), edge = smoothstep(${f(Z.tank.r - 0.5)}, ${f(Z.tank.r - 0.1)}, length(q)); vec3 col = vec3(.030, .26, .30) * (1. - .4 * edge) * (uSkyT * 1.3 + uSunK * sun * .34) + skyIn(r, 2.) * uSkyT * F_; col = mix(col, vec3(.85, .92, .94) * (uSkyT + uSunK * sun * .36), clamp(fo, 0., 1.) * .85); col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }); this.m.toneMapped = false; const o = new T.Mesh(new T.CircleGeometry(Z.tank.r - 0.05, 48).rotateX(-Math.PI / 2), this.m); o.userData.own = true; o.position.y = Z.tank.full - 0.08; this.group.add(o); this.group.position.set(...t.at);
  }
  read(b: ToyBody) { const k = b as Tank; return [k.since, k.dx, k.dz]; }
  show(p: Pose) { (this.m.uniforms.uHit.value as T.Vector3).set(p[1], p[2], p[0]); }
  between(a: Pose, b: Pose, k: number, out: Pose = []) { for (let i = 0; i < 3; i++) out[i] = a[0] < 0 ? a[i] : a[i] + (b[i] - a[i]) * k; return out; }
  dispose() { this.m.dispose(); super.dispose(); }
}
class HoopView extends View {
  private m: T.ShaderMaterial; private top: T.Group;
  constructor(k: Kit, t: ToyOf<"bighoop">) {
    super(t.id); this.group.add(all(k, "bighoop.post")); this.top = all(k, "bighoop.rim", "bighoop.board", "bighoop.lines", "bighoop.lamps"); this.group.add(this.top); const N = 60, M = 22, P: number[] = [], I: number[] = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) P.push((i / N) * 6.2832, j / M, 0); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; I.push(a, a + 1, a + M + 2, a, a + M + 2, a + M + 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("iQ", new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const { r, net: L } = Z.hoop;
    // the ball pushes it out as it goes down, and the bottom whips up after it
    const n = net(k, g, `uniform vec4 uPush; void main() { float a = position.x, k = position.y, t = uPush.x, R = ${f(r - 0.12)} * (1. - .5 * k + .10 * sin(3.1416 * k)); q = vec2(a * ${f(r * 0.72)}, k * ${f(L)}); vec2 d = vec2(cos(a), sin(a)); float y = -.3 - k * ${f(L - 0.3)}; if (t >= 0.) { float l = k - uPush.y, b = exp(-l * l * 38.) * step(uPush.y, 1.15), to = max(dot(d, uPush.zw) / ${f(r)}, -.2); R += b * (.35 + .9 * to); float s = max(t - .45, 0.), e = exp(-s * 2.2) * smoothstep(0., .12, s); y += k * k * 2.5 * e * (.35 + .65 * cos(s * 8.)); R += k * k * 1.1 * e * sin(s * 9. + 1.); } R += .05 * sin(a * 3. + uTime * 1.3) * k; vec4 w = modelMatrix * vec4(d.x * R, y, d.y * R, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, 0.9, 0.11, { uPush: { value: new T.Vector4(-1, 0, 0, 0) } }); this.m = n.m; this.group.add(n.o); this.group.position.set(...t.at); this.group.rotation.y = turn(t.yaw);
  }
  read(b: ToyBody) { const h = b as BigHoop; return [h.since, h.low, h.qx, h.qz, h.shook]; }
  show(p: Pose) { (this.m.uniforms.uPush.value as T.Vector4).set(p[0], p[1], p[2], p[3]); const k = p[4] >= 0 ? Math.exp(-p[4] * 2.4) * Math.sin(p[4] * 17) : 0; this.top.rotation.x = 0.012 * k; }
  dispose() { this.m.dispose(); super.dispose(); }
}
const TUBS = { boat: ["boat.hull", "boat.deck", "boat.bits", "boat.lamp"], truck: ["truck.body", "truck.under", "truck.sand", "truck.lights"] } as const;
export const DAM_VIEWS: Painters = {
  tub: (k, t) => { if (t.as === "roof" || t.as === "hatch") return none(t.id); const q = Z[t.as], r = Math.hypot(q.w, q.d) + (t.as === "truck" ? 2.2 : 1); return set(still(k, t.id, t.at, t.yaw, ...TUBS[t.as]), [[t.at[0], t.at[1] + q.h / 2, t.at[2], r]], t.as === "truck" ? [t.at[0], t.at[2], q.w * 1.05, 2.4] : null); },
  polo: (k, t) => set(new PoloView(k, t), [[t.at[0], t.at[1] + 1.2, t.at[2], 3.9]]), gallery: (k, t) => set(new GalleryView(k, t), []), cushion: (k, t) => set(new CushionView(k, t), [[t.at[0], t.at[1] + 0.8, t.at[2], Z.cushion.r + 0.6]], [t.at[0], t.at[2], Z.cushion.r, 1]),
  cradle: (k, t) => new CradleView(k, t), lifering: (k, t) => new RingView(k, t), tank: (k, t) => set(new TankView(k, t), [], [t.at[0], t.at[2], Z.tank.r, 3]), bighoop: (k, t) => new HoopView(k, t),
};
