/** How the big things of the last levels look (lib/toss/toys/big.ts): boards on poles, a proper brick chimney, a country lane. */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dress, type Kit, type Painters, pipe, SHADOW_LAYER, View } from "./toys";
import { beyond } from "./beyond";
import type { ToyOf } from "../../../lib/toss/types";

type C3 = [number, number, number];
/** The same "random" every time. */
const dice = (s: number) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const brick = (w: number, h: number, d: number, x: number, y: number, z: number, tint: C3, open = 1) => { const g = dress(new T.BoxGeometry(w, h, d), tint, open); g.translate(x, y, z); return g; };
const mesh = (kit: Kit, gs: T.BufferGeometry[], mat: string) => { const m = new T.Mesh(mergeGeometries(gs), kit.mat(mat)); m.userData.own = true; for (const g of gs) g.dispose(); return m; };

class PerchView extends View {
  constructor(kit: Kit, t: ToyOf<"perch">) {
    super(t.id); const R = dice(7), boards: T.BufferGeometry[] = [], n = Math.round(t.d / 0.28), g = new T.Group(), V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
    for (let i = 0; i < n; i++) { const w = t.d / n, z = -t.d / 2 + w * (i + 0.5), long = t.w + 0.12 * (R() - 0.5), k = 0.75 + R() * 0.35, b = new T.BoxGeometry(long, 0.045, w - 0.018), u = b.getAttribute("uv"), o = R(); for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * long * 0.55 + o, u.getY(j) * 0.2 + o * 3); const p = dress(b, [1.05 * k, 0.86 * k, 0.6 * k]); p.translate((R() - 0.5) * 0.06, -0.0225, z); boards.push(p); }
    const m = mesh(kit, boards, "wood"); m.layers.enable(SHADOW_LAYER); g.add(m); const steel: C3 = [0.34, 0.35, 0.36], x = t.w / 2 - 0.16, z = t.d / 2 - 0.12, own = (o: T.Mesh) => { o.userData.own = true; g.add(o); };
    for (const s of [-1, 1]) { own(pipe(V(-t.w / 2 - 0.2, -0.075, s * z), V(t.w / 2 + 0.2, -0.075, s * z), 0.024, kit, steel)); own(pipe(V(s * x, -0.115, -t.d / 2 - 0.15), V(s * x, -0.115, t.d / 2 + 0.15), 0.024, kit, steel)); for (const q of [-1, 1]) own(pipe(V(s * x + 0.05 * s, -t.legs, q * z), V(s * x + 0.05 * s, 0.02, q * z), 0.024, kit, steel)); }
    g.position.set(t.at[0], t.at[1], t.at[2]); g.rotation.y = (t.yaw * Math.PI) / 180; this.group.add(g); this.size = [[t.at[0], t.at[1], t.at[2], t.w / 2 + 0.4]];
  }
}
class ChimneyView extends View {
  constructor(kit: Kit, t: ToyOf<"chimney">) {
    super(t.id); const R = dice(11), gs: T.BufferGeometry[] = [], BW = 0.36, BH = 0.115, rows = Math.floor(t.h / BH), w2 = t.w / 2, d2 = t.d / 2, T_ = 0.24;
    for (let r = 0; r < rows; r++) {
      const y = (r + 0.5) * BH, top = rows - r, grow = top <= 2 ? 0.1 : top <= 4 ? 0.05 : top === 9 || top === 10 ? 0.05 : 0, W = w2 + grow, D = d2 + grow, off = (r % 2) * 0.5, soot = Math.max(0, 1 - top / 9) * 0.35;
      for (const [L, deep, at] of [[W, D, 0], [D, W, 1]] as const) for (const s of [-1, 1]) { const n = Math.round((2 * L) / BW), bw = (2 * L) / n; for (let i = -1; i < n; i++) { let a = -L + (i + off) * bw, b = a + bw; a = Math.max(-L, a); b = Math.min(L, b); if (b - a < 0.05) continue; const k = (0.72 + R() * 0.5) * (1 - soot), warm = R(), c: C3 = [0.36 * k, (0.135 + 0.03 * warm) * k, (0.075 + 0.03 * warm) * k], len = b - a - 0.018, mid = (a + b) / 2, out = s * (deep - 0.06); gs.push(at ? brick(0.12, BH - 0.018, len, out, y, mid, c) : brick(len, BH - 0.018, 0.12, mid, y, out, c)); } }
    }
    const mortar: C3 = [0.3, 0.26, 0.21], H = rows * BH; for (const s of [-1, 1]) { gs.push(brick(T_ - 0.03, H, t.d - 0.03, s * (w2 - T_ / 2), H / 2, 0, mortar, 0.7), brick(t.w - 0.03, H, T_ - 0.03, 0, H / 2, s * (d2 - T_ / 2), mortar, 0.7)); /* soot inside */ gs.push(brick(0.02, H, t.d - 0.4, s * (w2 - T_ - 0.012), H / 2 - 0.06, 0, [0.012, 0.01, 0.009], 0.15), brick(t.w - 0.4, H, 0.02, 0, H / 2 - 0.06, s * (d2 - T_ - 0.012), [0.012, 0.01, 0.009], 0.15)); }
    gs.push(brick(t.w - 0.3, 0.06, t.d - 0.3, 0, t.h - 1.08, 0, [0.006, 0.005, 0.005], 0.1)); this.group.add(mesh(kit, gs, "plain")); const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), grey: C3 = [0.3, 0.3, 0.31], own = (m: T.Mesh) => { m.userData.own = true; this.group.add(m); }; // an old aerial strapped to it
    const ax = -w2 - 0.09, az = d2 * 0.5; own(pipe(V(ax, t.h - 1.6, az), V(ax, t.h + 1.5, az), 0.028, kit, grey)); own(pipe(V(ax - 0.75, t.h + 1.35, az + 0.25), V(ax + 0.75, t.h + 1.35, az - 0.25), 0.018, kit, grey)); for (let i = 0; i < 6; i++) { const u = -0.66 + i * 0.26; own(pipe(V(ax + u - 0.11, t.h + 1.35, az - u / 3 - 0.33), V(ax + u + 0.11, t.h + 1.35, az - u / 3 + 0.33), 0.011, kit, grey)); }
    this.group.position.set(t.at[0], t.at[1], t.at[2]);
  }
}
class LaneView extends View {
  constructor(kit: Kit, t: ToyOf<"lane">) {
    super(t.id); const gs = [brick(t.l, 0.04, t.w, 0, 0, 0, [0.12, 0.125, 0.135]), brick(t.l, 0.12, 0.16, 0, 0.02, t.w / 2, [0.5, 0.52, 0.55]), brick(t.l, 0.12, 0.16, 0, 0.02, -t.w / 2, [0.5, 0.52, 0.55])]; for (let x = -t.l / 2 + 1; x < t.l / 2; x += 6) gs.push(brick(3, 0.012, 0.11, x, 0.024, 0, [0.95, 0.95, 0.92])); this.group.add(mesh(kit, gs, "plain"), beyond(kit, { top: [0.07, 0.20, 0.60], low: [0.72, 0.84, 1.02], cloud: [1.25, 1.18, 1.15], leaf: [0.16, 0.14, 0.13], field: [0.52, 0.56, 0.58], frost: 1, air: 0.6, lit: 0.12, face: -1 })); this.group.position.set(...t.at);
  }
}
/** Next door, and next door's next door: strips of garden running back from every house, each with its own fence, path, shed and hedge. */
class YardsView extends View {
  constructor(kit: Kit, t: ToyOf<"yards">) {
    super(t.id); const R = dice(23), gs: T.BufferGeometry[] = [brick(190, 0.1, 150, 0, -0.16, -80, [0.13, 0.15, 0.05])], wood = (): C3 => { const k = 0.6 + R() * 0.6; return [0.3 * k, 0.19 * k, 0.1 * k]; }, bush = (x: number, z: number, r: number) => { const k = 0.6 + R() * 0.7, c: C3 = [0.10 * k, 0.16 * k, 0.045 * k]; for (let j = 0; j < 5; j++) { const q = r * (0.45 + R() * 0.3), g = new T.SphereGeometry(q, 12, 9), p = g.getAttribute("position"), f0 = R() * 9; for (let i = 0; i < p.count; i++) { const n = 1 + 0.13 * Math.sin((p.getX(i) / q) * 5 + f0) * Math.cos((p.getZ(i) / q) * 6 + f0) + 0.07 * Math.sin((p.getY(i) / q) * 11 + (p.getX(i) / q) * 7); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); const h = dress(g, c, 0.75); h.translate(x + (R() - 0.5) * r, q * 0.7 + R() * r * 0.45, z + (R() - 0.5) * r); gs.push(h); } };
    const row = (z0: number, z1: number, x0: number, n: number, w: number) => { for (let i = 0; i < n; i++) { const x = x0 + i * w, mid = (z0 + z1) / 2, k = 0.75 + R() * 0.5; gs.push(brick(w - 0.12, 0.06, z1 - z0, x + w / 2, -0.06, mid, [0.17 * k, 0.24 * k, 0.065 * k]), brick(0.08, 1.75, z1 - z0, x, 0.87, mid, wood()), brick(w, 1.75, 0.08, x + w / 2, 0.87, z1, wood()), brick(0.7, 0.05, z1 - z0 - 1, x + 0.9 + R(), -0.02, mid, [0.42, 0.38, 0.32])); if (R() > 0.35) { const sx = x + w - 1.6, sz = z1 - 1.6; gs.push(brick(2, 2, 1.7, sx, 1, sz, wood()), brick(2.3, 0.12, 2, sx, 2.05, sz, [0.12, 0.12, 0.12])); } for (let j = 0; j < 4; j++) bush(x + 0.7 + R() * (w - 1.4), z0 + 1 + R() * (z1 - z0 - 2), 0.45 + R() * 0.8); } };
    row(-24.6, -10.6, -28, 11, 5.6); row(-46.5, -33.5, -40, 15, 5.6); for (let i = 0; i < 46; i++) bush(-70 + i * 3.2 + R() * 2, -58 - R() * 16, 2.2 + R() * 2.4); this.group.add(mesh(kit, gs, "plain"), beyond(kit, { top: [0.10, 0.21, 0.56], low: [0.95, 0.72, 0.50], cloud: [1.5, 1.02, 0.66], leaf: [0.13, 0.15, 0.04], field: [0.26, 0.24, 0.08], frost: 0, air: 0.55, lit: 0.3, face: 1 })); this.group.position.set(...t.at);
  }
}
export const BIG_VIEWS: Painters = { yards: (k, t) => new YardsView(k, t), perch: (k, t) => new PerchView(k, t), chimney: (k, t) => new ChimneyView(k, t), lane: (k, t) => new LaneView(k, t), arch: (_k, t) => new (class extends View {})(t.id) };
