/** How the Street's own toys are drawn. Everything that can change is in the pose, so watching it back shows it too. */
import * as T from "three";
import type { ToyBody } from "../../../../lib/toss/toybody";
import { type Awning, type Bedroom, type Bus, type Car, type Dish, type Gate, type Ladder, type Lamp, STREET_TOYS as Z, type Van } from "../../../../lib/toss/toys/street";
import { bulb } from "./live";
import S from "../../../../lib/toss/sets/street.json";
import type { ToyOf } from "../../../../lib/toss/types";
import { dress, frameIn, frameOut, type Kit, type Painters, part, type Pose, type Round, shadowy, View } from "../../scene/toys";

type V3 = { x: number; y: number; z: number };
const rad = Math.PI / 180;
const set = <V extends View>(v: V, size: Round[], foot: Round | null = null): V => { v.size = size; v.foot = foot; return v; };
const all = (k: Kit, ...names: string[]) => { const g = new T.Group(); for (const n of names) if (k.has(n)) g.add(part(k, n)); return g; };
class Still_ extends View { constructor(k: Kit, t: { id: string; at: readonly number[]; yaw: number }, name: string) { super(t.id); const g = part(k, name); g.position.set(t.at[0], t.at[1], t.at[2]); g.rotation.y = t.yaw * rad; this.group.add(g); } }

class BusView extends View {
  private g: T.Group; private yaw: number;
  constructor(k: Kit, t: ToyOf<"bus">) { super(t.id); this.g = all(k, "bus.body", "bus.trim", "bus.glass", "bus.seat", "bus.lamp"); this.yaw = Math.atan2(-(t.to[0] - t.from[0]), -(t.to[2] - t.from[2])); this.group.add(this.g); }
  read(b: ToyBody) { const { p } = (b as Bus).f; return [p.x, p.y, p.z, this.yaw]; }
  show(p: Pose) { this.g.position.set(p[0], p[1], p[2]); this.g.rotation.y = p[3]; }
  between(a: Pose, b: Pose, k: number, out: Pose = []) {
    const turn = Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3]));
    if (Math.abs(turn) > 0.1) { // from one road into the next: round the corner, nose first
      const e = 1 - k, cx = b[0], cz = a[2]; out[0] = e * e * a[0] + 2 * e * k * cx + k * k * b[0]; out[1] = b[1]; out[2] = e * e * a[2] + 2 * e * k * cz + k * k * b[2];
      const s = Math.min(1, Math.max(0, (k - 0.12) / 0.76)); out[3] = a[3] + turn * s * s * (3 - 2 * s); return out;
    }
    if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 25) { out.length = 0; out.push(...b); return out; } // going round again: do not slide back through everything
    return super.between(a, b, k, out);
  }
  noise(p: Pose) { return { loop: "bus", k: 1, at: { x: p[0], y: 1, z: p[2] } }; }
  place(p: Pose, l: V3): V3 { const c = Math.cos(p[3]), s = Math.sin(p[3]); return { x: p[0] + l.x * c + l.z * s, y: p[1] + l.y, z: p[2] - l.x * s + l.z * c }; }
  local(p: Pose, w: V3): V3 { const c = Math.cos(p[3]), s = Math.sin(p[3]), x = w.x - p[0], z = w.z - p[2]; return { x: x * c - z * s, y: w.y - p[1], z: x * s + z * c }; }
}
class CarView extends View {
  private g: T.Group; private lights: T.Mesh[] = [];
  constructor(k: Kit, t: ToyOf<"car">) {
    super(t.id); this.g = part(k, "car.body"); this.g.position.set(...t.at); this.g.rotation.y = t.yaw * rad; this.group.add(this.g); 
    const { w, l } = Z.car; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const o = new T.Mesh(dress(new T.SphereGeometry(0.055, 12, 8), [3, 1.1, 0.12]), k.mat("glow")); o.position.set((sx * w) / 2 - sx * 0.05, 0.62, (sz * l) / 2 - sz * 0.03); this.lights.push(o); this.g.add(o); }
  }
  read(b: ToyBody) { const c = b as Car; return [c.dip, c.loud]; }
  show(p: Pose) { this.g.position.y = -Math.max(-0.02, Math.min(0.07, p[0])); const on = p[1] > 0 && (p[1] * 2.6) % 1 < 0.55; for (const l of this.lights) l.visible = on; }
}
class VanView extends View {
  private doors: T.Group[] = [];
  constructor(k: Kit, t: ToyOf<"van">) { super(t.id); const g = all(k, "van.body", "van.trim", "van.glass", "van.lamp"); g.position.set(...t.at); g.rotation.y = t.yaw * rad; this.group.add(g); const x = Z.van.w / 2 - 0.03; for (const s of [1, -1]) { const d = part(k, "van.door"); d.position.set(-s * x, 0, Z.van.l / 2); if (s < 0) d.scale.x = -1; this.doors.push(d); g.add(d); } }
  read(b: ToyBody) { return [(b as Van).open]; }
  show(p: Pose) { this.doors[0].rotation.y = -p[0] * 128 * rad; this.doors[1].rotation.y = p[0] * 128 * rad; }
}
class AwningView extends View {
  private g: T.Group;
  constructor(k: Kit, t: ToyOf<"awning">) { super(t.id); this.g = all(k, "awning.cloth", "awning.frame"); const [a, b] = S.shop.awning.z; this.g.position.set(-S.road.front, 0, (a + b) / 2); this.g.rotation.y = Math.PI / 2; this.group.add(this.g); }
  read(b: ToyBody) { return [(b as Awning).dip]; }
  show(p: Pose) { const d = Math.max(-0.1, Math.min(0.2, p[0])); this.g.rotation.z = 0; this.g.children[0].position.y = -d; this.g.children[0].scale.y = 1; }
}
const EU = new T.Euler();
class LadderView extends View {
  private g = new T.Group();
  constructor(k: Kit, t: ToyOf<"ladder">) { super(t.id); const l = part(k, "ladder.body"); l.rotation.y = Math.PI / 2; this.g.add(l); this.g.position.set(...t.at); this.group.add(this.g); this.falls = t.falls; }
  private falls: number;
  read(b: ToyBody) { return [(b as Ladder).a]; }
  show(p: Pose) { const k = Math.min(1, p[0] / 0.7); EU.set(this.falls * p[0], 0, -0.2 * (1 - k), "ZXY"); this.g.quaternion.setFromEuler(EU); }
}
class GateView extends View {
  private g: T.Group; private yaw: number;
  constructor(k: Kit, t: ToyOf<"gate">) { super(t.id); this.g = all(k, "gate.leaf", "gate.iron"); this.g.position.set(...t.at); this.g.scale.x = t.w / Z.gate.w; this.yaw = t.yaw * rad; const post = new T.Mesh(dress(new T.BoxGeometry(0.09, Z.gate.h + 0.18, 0.09), [0.05, 0.075, 0.09]), k.mat("plain")); post.position.set(t.at[0] - 0.06, t.at[1] + (Z.gate.h + 0.18) / 2, t.at[2]); this.group.add(this.g, shadowy(post)); }
  read(b: ToyBody) { return [(b as Gate).open]; }
  show(p: Pose) { this.g.rotation.y = this.yaw + p[0] * 98 * rad; }
}
/** The lamp you hit: nothing to draw, the whole street answers (uCas, uFront: light.ts). */
class LampView extends View {
  constructor(private k: Kit, t: ToyOf<"lamp">) { super(t.id); }
  read(b: ToyBody) { return [(b as Lamp).lit]; }
  show(p: Pose) { const t = p[0]; this.k.u.uCas.value = t < 0 ? 0 : t < 0.08 ? 1.4 : t < 0.14 ? 0.2 : 1; this.k.u.uFront.value = t < 0 ? 0 : 4 + t * 17; }
  dispose() { this.k.u.uCas.value = 0; super.dispose(); }
}
class DishView extends View {
  private g = new T.Group();
  constructor(k: Kit, t: ToyOf<"dish">) {
    super(t.id); const r = t.r, pts: T.Vector2[] = []; for (let i = 0; i <= 14; i++) { const q = (i / 14) * r; pts.push(new T.Vector2(q, (q * q) / (r * 2.6) + 0.012)); } for (let i = 14; i >= 0; i--) { const q = (i / 14) * (r + 0.012); pts.push(new T.Vector2(q, (q * q) / (r * 2.6) - 0.012)); }
    const bowl = new T.Mesh(dress(new T.LatheGeometry(pts, 40), [0.62, 0.62, 0.6]), k.own("dish", () => bulb(k.u, 0.2))), arm = new T.Mesh(dress(new T.CylinderGeometry(0.012, 0.012, r * 1.05, 8), [0.3, 0.31, 0.32]), k.mat("plain")), eye = new T.Mesh(dress(new T.CylinderGeometry(0.05, 0.035, 0.12, 14), [0.5, 0.5, 0.48]), k.mat("plain"));
    arm.position.set(0, r * 0.42, r * 0.42); arm.rotation.x = -0.85; eye.position.set(0, r * 0.76, 0.02); const red = new T.Mesh(dress(new T.SphereGeometry(0.045, 12, 8), [0.6, 0.05, 0.03]), k.own("beacon", () => bulb(k.u, 5))); red.position.set(0, r * 0.76 + 0.1, 0.02); this.g.add(bowl, arm, eye, red); this.g.matrixAutoUpdate = false; const post = new T.Mesh(dress(new T.CylinderGeometry(0.03, 0.03, 1.2, 10), [0.25, 0.26, 0.27]), k.mat("plain")); post.position.set(t.at[0] + 0.1, t.at[1] - 0.61, t.at[2]); this.group.add(shadowy(this.g), shadowy(post));
  }
  read(b: ToyBody) { const o: Pose = []; frameOut((b as Dish).f, o); o.push((b as Dish).hit); return o; }
  show(p: Pose) { frameIn(this.g, p, 0); }
}
/** The bedroom light. */
class BedroomView extends View {
  constructor(private k: Kit) { super("bedroom"); }
  read(b: ToyBody) { return [(b as Bedroom).lit]; }
  show(p: Pose) { const t = p[0]; this.k.u.uWoke.value = t < 0.25 ? 0 : t < 0.31 ? 1 : t < 0.38 ? 0.15 : 1; }
}

const at4 = (p: readonly number[], up: number, r: number): Round => [p[0], p[1] + up, p[2], r];
export const STREET_VIEWS: Painters & Record<string, unknown> = {
  skip: (k, t) => set(new Still_(k, t, "skip.body"), [at4(t.at, 0.6, 1.7)], [t.at[0], t.at[2], 0.85, 0.9]),
  crate: (k, t) => set(new Still_(k, t, "crate.body"), [at4(t.at, 0.2, 0.5)], [t.at[0], t.at[2], 0.24, 0.4]),
  car: (k, t) => set(new CarView(k, t), [at4(t.at, 0.7, 2.4)], [t.at[0], t.at[2], 0.9, 1.2]),
  bus: (k, t) => set(new BusView(k, t), t.once ? [[t.from[0], 1.7, t.from[2], 4.6], [t.to[0], 1.7, t.to[2], 4.6]] : [[-5, 1.7, t.from[2], 4.6], [5, 1.7, t.from[2], 4.6]]),
  van: (k, t) => set(new VanView(k, t), [at4(t.at, 1.1, 2.8)], [t.at[0], t.at[2], 1, 1.2]),
  awning: (k, t) => set(new AwningView(k, t), [[-S.road.front + 0.6, 2.7, 3.3, 2.1]]),
  ladder: (k, t) => set(new LadderView(k, t), [[t.at[0], 1.6, t.at[2] + t.falls * 1.6, 2.6]]),
  gate: (k, t) => set(new GateView(k, t), [[t.at[0] + t.w / 2, 0.9, t.at[2], 1.5]]),
  lamp: (k, t) => new LampView(k, t), dish: (k, t) => set(new DishView(k, t), [at4(t.at, 0, 0.9)]),
  bedroom: (k: Kit) => new BedroomView(k),
};
