/** How the Moon's own toys are drawn. The pose says everything that can change, so watching it back shows it too. */
import { GateView } from "../hall/views";
import * as T from "three";
import { BOWL, LOCK } from "../../../../lib/toss/sets/moon.plan";
import type { ToyBody } from "../../../../lib/toss/toybody";
import { type Airlock, BASKET, type Basket, DISH, type Dish2, type Lift, LIFT, type Panel, type Rocket, type Rover, ROVER, type Satellite, type Sheet } from "../../../../lib/toss/toys/moon";
import type { ToyOf } from "../../../../lib/toss/types";
import { frameIn, frameOut, type Kit, type Painters, type Pose, type Round, shadowy, turned, View } from "../../scene/toys";
import { Build, type C3, CELL, DARK, DUST, GOLD, GREEN, GREY, LIME, WHITE } from "./build";
import { SHELL, SHIPS } from "./live";

const PI = Math.PI, own = <M extends T.Mesh>(m: M): M => { m.userData.own = true; return m; };
const made = (k: Kit, f: (b: Build) => void, shadow = true) => { const b = new Build(); f(b); const m = own(new T.Mesh(b.done(), SHELL.get(k)!)); return shadow ? shadowy(m) : m; };
const set = <V extends View>(v: V, size: Round[], foot: Round | null = null): V => { v.size = size; v.foot = foot; return v; };
type V3 = { x: number; y: number; z: number };

class CupView extends View { constructor(k: Kit, id: string) { super(id); this.group.add(made(k, (b) => { const y = -BOWL.d; b.ring(BOWL.hole + 0.02, 0.03, GOLD, "metal", [BOWL.x, y + 0.02, BOWL.z]); const x = BOWL.x + 0.02, z = BOWL.z - BOWL.hole - 0.05; b.bar([x, y - 0.1, z], [x, y + 2.3, z], 0.018, WHITE); const g = new T.PlaneGeometry(0.75, 0.42, 14, 6), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 9)); g.computeVertexNormals(); b.put(g, GREEN, "paint", [x + 0.39, y + 2.06, z]); b.disc(0.11, GOLD, "metal", [x + 0.4, y + 2.06, z + 0.065]); })); } }

class SheetView extends View {
  private m: T.Mesh; private at: Float32Array; private rad: number;
  constructor(k: Kit, t: ToyOf<"sheet">) {
    super(t.id); const R = t.r, H = 0.42; this.rad = R; this.group.position.set(...t.at); this.group.add(made(k, (b) => { b.ring(R, 0.05, WHITE, "paint", [0, H, 0], undefined, 60); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, s = Math.sin(a), c = Math.cos(a); b.bar([s * R, H, c * R], [s * R * 1.12, 0.02, c * R * 1.12], 0.028, GREY); b.can(0.1, 0.08, 0.04, GREY, "metal", [s * R * 1.12, 0.02, c * R * 1.12], undefined, 12); } for (let i = 0; i < 30; i++) { const a = (i / 30) * 2 * PI, s = Math.sin(a), c = Math.cos(a); b.bar([s * R, H, c * R], [s * R * 0.91, H - 0.004, c * R * 0.91], 0.009, WHITE, "metal", 5); } }));
    this.m = made(k, (b) => { const P: number[] = []; for (let i = 0; i <= 14; i++) P.push((i / 14) * R * 0.92, H); b.turn(P, GOLD, "foil", undefined, 40, 0, 2 * PI); }); const n = this.m.geometry.getAttribute("normal"); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); this.at = Float32Array.from(this.m.geometry.getAttribute("position").array); this.group.add(this.m);
  }
  read(b: ToyBody) { const s = b as Sheet; return [s.hit, s.hx, s.hz]; }
  private was = -2;
  show(p: Pose) { const t = p[0], k = t < 0 ? 0 : 0.3 * Math.exp(-t * 2.2) * Math.cos(t * 17), q = Math.abs(k) < 0.002 ? 0 : k; if (q === this.was) return; this.was = q; const a = this.m.geometry.getAttribute("position"), n = this.m.geometry.getAttribute("normal"), R = this.rad, f = (x: number, z: number) => { const e = Math.max(0, 1 - (x * x + z * z) / (R * R * 0.85)), d = Math.hypot(x - p[1], z - p[2]); return -q * e * Math.exp(-d * 1.5) - 0.02 * e; }; for (let i = 0; i < a.count; i++) { const x = this.at[i * 3], z = this.at[i * 3 + 2], y = f(x, z); a.setY(i, this.at[i * 3 + 1] + y); const gx = (f(x + 0.03, z) - y) / 0.03, gz = (f(x, z + 0.03) - y) / 0.03, l = Math.hypot(gx, 1, gz); n.setXYZ(i, -gx / l, 1 / l, -gz / l); } a.needsUpdate = n.needsUpdate = true; }
}

class RoverView extends View {
  private g = new T.Group(); private wheels: T.Mesh[] = [];
  constructor(k: Kit, t: ToyOf<"rover">) {
    super(t.id); const R = ROVER, D = R.drum; this.g.add(made(k, (b) => {
      b.box(R.l * 2, 0.24, R.w * 1.5, WHITE, "paint", [0, 0.5, 0], undefined, 1, 0.07); b.box(R.l * 2.04, 0.06, R.w * 1.54, GOLD, "metal", [0, 0.44, 0], undefined, 1, 0.02); b.box(0.62, 0.3, 0.8, GREY, "paint", [-0.62, 0.7, 0], undefined, 1, 0.06); b.box(0.5, 0.05, 0.62, CELL, "glass", [-0.62, 0.87, 0], [0, 0, 0.16], 1, 0.01);
      b.bar([-0.72, 0.8, 0], [-0.72, 1.18, 0], 0.045, GREY); b.box(0.2, 0.2, 0.42, WHITE, "paint", [-0.72, 1.24, 0], undefined, 1, 0.06); for (const z of [-0.11, 0.11]) { b.can(0.075, 0.075, 0.05, GREY, "metal", [-0.72 + z * 0, 1.24, 0.21 * 0 + z], [0, 0, PI / 2], 20); b.can(0.075, 0.07, 0.06, DARK, "metal", [-0.72 + z, 1.24, 0.22], [PI / 2, 0, 0], 20); b.disc(0.055, z > 0 ? [LIME[0] * 0.3, LIME[1] * 0.3, LIME[2] * 0.3] : DARK, z > 0 ? "glow" : "glass", [-0.72 + z, 1.24, 0.252]); }
      b.bar([-0.95, 0.6, -0.3], [-1.05, 1.75, -0.32], 0.012, WHITE); b.ball(0.035, GREEN, "glow", [-1.05, 1.75, -0.32]);
      b.at([D.x, R.bed, 0], [0, 0, 0], () => { b.turn([0.001, 0.0, D.r + 0.01, 0.0, D.r + 0.02, 0.03, D.r + 0.02, D.h - 0.03], WHITE, "paint", undefined, 48); b.turn([D.r - 0.02, 0.05, D.r - 0.02, D.h], GREY, "paint", undefined, 48, 0, 2 * PI, 0.6, true); b.ring(D.r, 0.035, GOLD, "metal", [0, D.h, 0]); b.ring(D.r + 0.02, 0.018, GREY, "metal", [0, D.h * 0.45, 0]); b.disc(D.r - 0.02, DUST, "dust", [0, 0.055, 0], [-PI / 2, 0, 0], 0.5); b.put(new T.CylinderGeometry(D.r + 0.024, D.r + 0.024, 0.13, 48, 1, true), GREEN, "paint", [0, D.h * 0.66, 0]); });
      for (const x of [-0.72, 0, 0.72]) for (const s of [-1, 1]) { b.bar([x, 0.46, s * 0.4], [x, 0.26, s * 0.62], 0.035, GREY); } }));
    for (const x of [-0.72, 0, 0.72]) for (const s of [-1, 1]) { const w = made(k, (b) => { b.put(new T.TorusGeometry(0.2, 0.065, 8, 26), GREY, "metal", [0, 0, 0]); b.put(new T.CylinderGeometry(0.21, 0.21, 0.17, 26, 1, true), GREY, "metal", [0, 0, 0], [PI / 2, 0, 0]); b.can(0.07, 0.07, 0.2, GOLD, "metal", [0, 0, 0], [PI / 2, 0, 0], 14); for (let i = 0; i < 6; i++) b.box(0.03, 0.36, 0.03, WHITE, "metal", [0, 0, s * 0.05], [0, 0, (i / 6) * PI], 1, 0); for (let i = 0; i < 14; i++) b.box(0.035, 0.035, 0.2, DARK, "metal", [Math.cos((i / 14) * 2 * PI) * 0.25, Math.sin((i / 14) * 2 * PI) * 0.25, 0], [0, 0, (i / 14) * 2 * PI], 1, 0); }); w.position.set(x, 0.262, s * 0.66); this.wheels.push(w); this.g.add(w); }
    this.group.add(this.g);
  }
  read(b: ToyBody) { const { p } = (b as Rover).f; return [p.x, p.y, p.z]; }
  noise(p: Pose) { return { loop: "motor", k: 0.7, at: { x: p[0], y: p[1], z: p[2] } }; }
  show(p: Pose) { this.g.position.set(p[0], p[1], p[2]); for (const w of this.wheels) w.rotation.z = -p[0] / 0.265; }
  footNow(p: Pose): Round { return [p[0], p[2], 0.75, 0.5]; }
}

/** The green button. It goes in and turns gold. */
class PanelView extends View {
  private b: T.Mesh; private lit: T.Mesh;
  constructor(k: Kit, id: string) { super(id); const [x, y] = LOCK.panel, r = LOCK.r * 0.6, C = (c: C3, s: "glow" | "metal") => made(k, (b) => { b.can(r, r * 0.92, 0.1, c, s, [0, 0, 0.05], [PI / 2, 0, 0], 36); }, false); this.b = C([0.006, 0.16, 0.045], "glow"); this.lit = C([0.3, 0.13, 0.02], "glow"); for (const m of [this.b, this.lit]) { m.position.set(x, y, LOCK.z + 0.06); this.group.add(m); } }
  read(b: ToyBody) { return [(b as Panel).on]; }
  show(p: Pose) { const on = p[0] >= 0; this.b.visible = !on; this.lit.visible = on; this.lit.position.z = LOCK.z + 0.06 - 0.06 * Math.min(1, Math.max(0, p[0]) / 0.09); }
}
class LockView extends View {
  private a: T.Mesh; private b: T.Mesh;
  constructor(private k: Kit, id: string) {
    super(id); const D = LOCK.door, half = (s: number) => made(k, (b) => { b.box(D.w, D.h, 0.1, GREY, "metal", [D.x + (s * D.w) / 2, D.h / 2, LOCK.z - 0.25], undefined, 1, 0.02); for (let i = 0; i < 5; i++) b.box(D.w * 0.78, 0.05, 0.05, WHITE, "paint", [D.x + (s * D.w) / 2, 0.35 + i * 0.34, LOCK.z - 0.2], undefined, 1, 0.02); b.box(0.09, D.h, 0.06, GOLD, "metal", [D.x + s * 0.05, D.h / 2, LOCK.z - 0.19], undefined, 1, 0.01); }, false);
    this.a = half(-1); this.b = half(1); this.group.add(this.a, this.b);
  }
  read(b: ToyBody) { return [(b as Airlock).k]; }
  show(p: Pose) { const e = p[0] * p[0] * (3 - 2 * p[0]); this.a.position.x = -e * LOCK.door.w; this.b.position.x = e * LOCK.door.w; (this.k.u.uLamp.value as T.Vector4).set(LOCK.door.x, 1.3, LOCK.z + 0.15 - 0.7 * (1 - e), 1.0 * e); }
  dispose() { (this.k.u.uLamp.value as T.Vector4).w = 0; super.dispose(); }
}

class SatView extends View {
  private g = new T.Group(); private light: T.Mesh; private dark: T.Mesh; private xtra = new T.Vector3();
  constructor(k: Kit, t: ToyOf<"satellite">) {
    super(t.id); const h = 0.42; const body = made(k, (b) => {
      b.box(h * 2, h * 2, h * 2, GOLD, "foil", undefined, undefined, 1, 0.05); for (const s of [-1, 1]) { b.box(h * 2.04, 0.06, h * 2.04, WHITE, "paint", [0, s * h * 0.94, 0], undefined, 1, 0.01); b.bar([s * h, 0, 0], [s * (h + 0.12), 0, 0], 0.045, GREY); b.box(1.95, 0.62, 0.05, CELL, "glass", [s * (h + 1.08), 0, 0], undefined, 1, 0.01); for (let i = 0; i <= 5; i++) b.box(0.025, 0.64, 0.065, WHITE, "metal", [s * (h + 0.11 + (i * 1.94) / 5), 0, 0], undefined, 1, 0); for (const y of [-0.31, 0, 0.31]) b.box(1.95, 0.025, 0.065, WHITE, "metal", [s * (h + 1.08), y, 0], undefined, 1, 0); }
      b.at([0, -h - 0.08, 0.12], [2.3, 0, 0], () => { b.turn([0.03, 0, 0.16, 0.03, 0.28, 0.09, 0.38, 0.19], WHITE, "paint", undefined, 32); b.bar([0, 0, 0], [0, 0.26, 0], 0.014, GREY); b.ball(0.035, GOLD, "metal", [0, 0.26, 0]); });
      b.ring(0.23, 0.035, WHITE, "metal", [0, 0.05, h + 0.01], [0, 0, 0], 32); b.disc(0.21, DARK, "glass", [0, 0.05, h + 0.015]); b.bar([0.25, h, -0.2], [0.35, h + 0.6, -0.3], 0.012, WHITE); });
    const eye = (c: C3) => made(k, (b) => { b.disc(0.14, c, "glow", [0, 0.05, h + 0.02]); b.ball(0.04, c, "glow", [0.35, h + 0.62, -0.3]); }, false); this.light = eye([0.12, 0.8, 0.3]); this.dark = eye([0.5, 0.1, 0.03]); this.g.add(body, this.light, this.dark); this.g.matrixAutoUpdate = false; this.group.add(this.g); this.group.traverse((o) => o.layers.set(0));
  }
  between(a: Pose, b: Pose, k: number, out?: Pose) { const o = turned(a, b, k, out); o[12] = b[12]; return o; }
  private at = -1;
  read(b: ToyBody) { const o: Pose = [], s = b as Satellite; frameOut(s.f, o); o.push(s.hit); return o; }
  show(p: Pose, t: number) { frameIn(this.g, p, 0); const on = p[12] >= 0; this.light.visible = on; this.dark.visible = !on && Math.sin(t * 5) > -0.2; if (!on) { this.at = -1; this.group.position.set(0, 0, 0); return; } if (this.at < 0 || t < this.at) this.at = t - p[12]; const more = Math.max(0, t - this.at - p[12]); this.group.position.copy(this.xtra.set(0.4, 1.5, -2.6)).multiplyScalar(more); }
}

class DishView extends View {
  private g = new T.Group(); private swivel: T.Mesh;
  constructor(k: Kit, t: ToyOf<"dish2">) {
    super(t.id); const D = DISH, P = [...D.pts], back = P.map((v, i) => (i % 2 ? v - 0.09 : v)); this.g.matrixAutoUpdate = false; const [x, y, z] = t.at;
    this.g.add(made(k, (b) => {
      b.turn(P, WHITE, "paint", undefined, 72, 0, 2 * PI, 1); b.turn(back, GREY, "paint", undefined, 72, 0, 2 * PI, 0.7); b.ring(D.r, 0.06, GOLD, "metal", [0, 1.02, 0], undefined, 72); b.ring(D.hole + 0.02, 0.03, GOLD, "metal", [0, 0.015, 0]); b.turn([D.hole, -0.75, D.hole, 0.0], DARK, "paint", undefined, 32, 0, 2 * PI, 0.4, true); b.turn([D.hole + 0.05, -0.8, D.hole + 0.05, -0.05], GREY, "metal", undefined, 32); b.disc(D.hole, DARK, "paint", [0, -0.74, 0], [-PI / 2, 0, 0], 0.4); b.ring(D.hole - 0.02, 0.014, LIME, "glow", [0, -0.1, 0]);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, c = Math.cos(a), s = Math.sin(a), q: T.Vector3[] = []; for (let j = 0; j < P.length; j += 2) q.push(new T.Vector3(c * P[j], P[j + 1] + 0.004, s * P[j])); b.put(new T.TubeGeometry(new T.CatmullRomCurve3(q), 10, 0.009, 4), GREY, "paint"); if (i % 2 === 0) b.bar([c * 0.5, -0.35, s * 0.5], [c * 2.1, 0.6, s * 2.1], 0.03, GREY); }
      for (const r of [0.8, 1.5, 2.1]) { let h = 0; for (let j = 0; j + 3 < P.length; j += 2) if (P[j] <= r && P[j + 2] >= r) h = P[j + 1] + ((P[j + 3] - P[j + 1]) * (r - P[j])) / (P[j + 2] - P[j]); b.ring(r, 0.009, GREY, "paint", [0, h + 0.004, 0], undefined, 72); }
      for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5; b.bar([Math.cos(a) * 2.2, 0.8, Math.sin(a) * 2.2], [0, D.horn + 0.1, 0], 0.025, WHITE); } b.can(0.27, 0.15, 0.5, GOLD, "metal", [0, D.horn + 0.2, 0], undefined, 28); b.can(0.2, 0.28, 0.1, DARK, "metal", [0, D.horn - 0.09, 0], undefined, 24); b.ball(0.05, GREEN, "glow", [0, D.horn + 0.5, 0]); }));
    const stand = made(k, (b) => { b.can(1.1, 1.05, 0.2, GREY, "metal", [x, y + 0.06, z], undefined, 36); b.can(0.55, 0.42, 1.0, WHITE, "paint", [x, y + 0.6, z], undefined, 32); b.ring(0.52, 0.035, GOLD, "metal", [x, y + 0.24, z]); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; b.bar([x + Math.sin(a) * 1.0, y + 0.15, z + Math.cos(a) * 1.0], [x + Math.sin(a) * 0.4, y + 1.0, z + Math.cos(a) * 0.4], 0.035, GREY); } });
    this.swivel = made(k, (b) => { b.can(0.46, 0.5, 0.26, GREY, "metal", [0, 0, 0], undefined, 32); for (const s of [-1, 1]) b.box(0.16, 0.5, 0.4, GREY, "metal", [s * 0.44, 0.22, 0], undefined, 1, 0.05); }); this.swivel.position.set(x, y + 1.16, z); this.group.add(stand, this.swivel, this.g);
  }
  between(a: Pose, b: Pose, k: number, out?: Pose) { return turned(a, b, k, out); }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Dish2).f, o); return o; }
  show(p: Pose) { frameIn(this.g, p, 0); this.swivel.rotation.y = Math.atan2(p[4], p[10]); }
}

class LiftView extends View {
  private g: T.Mesh; private rope: T.Mesh;
  constructor(k: Kit, t: ToyOf<"lift">) {
    super(t.id); const { w, d, h, floor } = LIFT, [X, , Z] = t.from, mx = X - w - 0.42, tall = 9.4;
    this.g = made(k, (b) => { b.box(w * 2, floor, d * 2, GREY, "metal", [0, floor / 2, 0], undefined, 1, 0.02); for (const s of [-1, 1]) { b.box(0.05, h, d * 2, WHITE, "paint", [s * (w - 0.025), h / 2, 0], undefined, 1, 0.02); b.box(w * 2, h, 0.05, WHITE, "paint", [0, h / 2, s * (d - 0.025)], undefined, 1, 0.02); b.bar([-w, h, s * d], [w, h, s * d], 0.032, GOLD); b.bar([s * w, h, -d], [s * w, h, d], 0.032, GOLD); for (const c of [-1, 1]) b.ball(0.045, GOLD, "metal", [s * w, h, c * d]); } for (const s of [-1, 1]) { b.bar([-w, 0.05, s * 0.4], [-w - 0.34, 0.65, s * 0.18], 0.045, GOLD); b.bar([-w, h, s * 0.4], [-w - 0.34, 0.65, s * 0.18], 0.03, GREY); } b.box(0.2, 0.7, 0.62, GREEN, "paint", [-w - 0.42, 0.62, 0], undefined, 1, 0.04); b.box(0.6, 0.04, 0.03, LIME, "glow", [0, h * 0.5, d + 0.005], undefined, 1, 0); });
    const mast = made(k, (b) => { b.can(0.9, 0.85, 0.16, GREY, "metal", [mx, 0.06, Z], undefined, 24); const c: [number, number][] = [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]]; for (const [x, z] of c) b.bar([mx + x, 0, Z + z], [mx + x, tall, Z + z], 0.03, WHITE); for (let y = 0.2, i = 0; y < tall - 0.4; y += 0.55, i++) for (let j = 0; j < 4; j++) { const [ax, az] = c[j], [bx, bz] = c[(j + 1) % 4]; b.bar([mx + ax, y, Z + az], [mx + bx, y + (i % 2 ? 0.55 : 0), Z + bz], 0.014, GREY, "metal", 5); b.bar([mx + ax, y + (i % 2 ? 0 : 0.55), Z + az], [mx + bx, y + 0.27, Z + bz], 0.012, GREY, "metal", 5); } b.box(0.62, 0.22, 0.62, GOLD, "metal", [mx, tall, Z], undefined, 1, 0.04); b.ball(0.09, GREEN, "glow", [mx, tall + 0.22, Z]); });
    this.rope = made(k, (b) => { for (const s of [-0.07, 0.07]) b.bar([mx, 0, Z + s], [mx, 1, Z + s], 0.01, DARK); }, false); this.group.add(this.g, mast, this.rope);
  }
  read(b: ToyBody) { const { p, v } = (b as Lift).f; return [p.x, p.y, p.z, Math.abs(v.y)]; }
  noise(p: Pose) { return { loop: "motor", k: Math.min(1, p[3]) * 1.2, at: { x: p[0], y: p[1], z: p[2] } }; }
  show(p: Pose) { this.g.position.set(p[0], p[1], p[2]); this.rope.position.y = p[1] + 0.9; this.rope.scale.y = Math.max(0.1, 9.3 - p[1] - 0.9); }
  place(p: Pose, l: V3): V3 { return { x: p[0] + l.x, y: p[1] + l.y, z: p[2] + l.z }; }
  local(p: Pose, w: V3): V3 { return { x: w.x - p[0], y: w.y - p[1], z: w.z - p[2] }; }
}
/** The net round the lift: tied to a gold ring on four posts and to the mast. Let down, it lies round the foot of the lift. */
class BasketView extends View {
  private up: T.Group = new T.Group(); private flat: T.Mesh;
  constructor(k: Kit, t: ToyOf<"basket">) {
    super(t.id); const { pts: P, ring: R, top: H, mast: M } = BASKET, N = 40; this.group.position.set(...t.at);
    const at = (a: number, j: number): [number, number, number] => [Math.cos(a) * P[j], P[j + 1], Math.sin(a) * P[j]];
    this.up.add(made(k, (b) => {
      b.ring(R, 0.1, GOLD, "metal", [0, H, 0], undefined, 72); b.ring(R + 0.1, 0.05, LIME, "glow", [0, H, 0], undefined, 72); b.ring(P[0], 0.035, GOLD, "metal", [0, P[1], 0], undefined, 40);
      for (let i = 0; i < N; i++) for (let j = 0; j + 3 < P.length; j += 2) for (const d of [0, 1]) b.bar(at(((i + d) / N) * 2 * PI, j), at(((i + 1 - d) / N) * 2 * PI, j + 2), 0.014, WHITE, "paint", 4);
      for (let j = 0; j + 3 < P.length; j += 2) for (const u of j ? [0, 0.5] : [0.5]) b.ring(P[j] + (P[j + 2] - P[j]) * u, 0.01, WHITE, "paint", [0, P[j + 1] + (P[j + 3] - P[j + 1]) * u, 0], undefined, 60);
      for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, c = Math.cos(a), s = Math.sin(a); b.bar([c * (R + 0.45), -t.at[1], s * (R + 0.45)], [c * R, H, s * R], 0.05, GREY); b.can(0.2, 0.16, 0.08, GREY, "metal", [c * (R + 0.45), 0.04 - t.at[1], s * (R + 0.45)], undefined, 20); b.ball(0.07, LIME, "glow", [c * R, H + 0.1, s * R]); }
      b.bar([M.x, H + 1.2, 0], [-R, H, 0], 0.012, GREY); b.ring(M.r + 0.05, 0.03, GOLD, "metal", [M.x, P[3] + 0.45, 0], undefined, 24);
    }));
    this.flat = made(k, (b) => { b.ring(R * 0.72, 0.06, GOLD, "metal", [0, 0.07 - t.at[1], 0], undefined, 72); for (const r of [0.9, 0.98, 1.06]) b.ring(R * 0.72 * r, 0.045, WHITE, "paint", [0, 0.045 - t.at[1], 0], undefined, 60); });
    this.group.add(this.up, this.flat);
  }
  read(b: ToyBody) { return [(b as Basket).down ? 1 : 0]; }
  show(p: Pose) { this.up.visible = !p[0]; this.flat.visible = !!p[0]; }
}
/** The rocket always stands there (live.ts). This is what sends it off. */
class RocketView extends View {
  constructor(private k: Kit, id: string) { super(id); }
  read(b: ToyBody) { return [(b as Rocket).go]; }
  show(p: Pose, t: number) { SHIPS.get(this.k)!.pose(p[0] > 0.3 ? Math.max(0, t - p[0]) : -1, this.k.u); }
  dispose() { SHIPS.get(this.k)!.pose(-1, this.k.u); super.dispose(); }
}
class Plain extends View {}

const at4 = (p: readonly number[], up: number, r: number): Round => [p[0], p[1] + up, p[2], r];
export const MOON_VIEWS: Painters & Record<string, unknown> = {
  cup: (k, t) => set(new CupView(k, t.id), [[BOWL.x, 0, BOWL.z, 1.6]]), sheet: (k, t) => set(new SheetView(k, t), [at4(t.at, 0.3, t.r + 0.3)]), hatch: (_k: Kit, t: ToyOf<"hatch">) => new Plain(t.id), rover: (k, t) => set(new RoverView(k, t), [at4(t.from, 0.8, 1.6), at4(t.to, 0.8, 1.6)], [t.from[0], t.from[2], 0.75, 0.5]),
  panel: (k, t) => new PanelView(k, t.id), airlock: (k, t) => new LockView(k, t.id), satellite: (k, t) => new SatView(k, t), dish2: (k, t) => set(new DishView(k, t), [at4(t.at, 1.8, 3.3)], [t.at[0], t.at[2], 1.0, 0.5]),
  skygate: (k, t) => new GateView(k, t),
  basket: (k, t) => set(new BasketView(k, t), [at4(t.at, 1.8, 3.6)]),
  lift: (k, t) => set(new LiftView(k, t), [at4(t.from, 1, 1.9), at4([t.to[0], 7.6, t.to[2]], 0, 2.2)]), rocket: (k, t) => new RocketView(k, t.id),
};
