/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WHAT IS OUTSIDE THE WINDOWS of the story's inside places: real things at real distances (a yard wall, the backs of
 * the houses over the way, their lamps, the mill chimney and the pylons you can see from the Rec), not a picture stuck
 * on the glass, so they slide past the frame when the camera moves. Nothing out there is lit live: the colours are the
 * hour's own. Rain is a few falling sheets; the wet on the glass runs.
 */
import { rng } from "../math";
import { Room, disc, mix, paint, rect, specks, tone, type P3 } from "./room";
import type { Parts } from "../storyMesh";

export type Hour = "dawn" | "day" | "evening" | "night";
export interface Air { sky: [string, string, string]; far: string; wall: string; roof: string; lit: string; dark: string; ground: string; k: number }
/** The colours of an hour out of doors, in wet weather. */
export const AIR: Record<Hour, Air> = {
  day: { sky: ["#8d9aa1", "#b3bcbd", "#ccd1cc"], far: "#a9b2b1", wall: "#8a5a48", roof: "#5d666d", lit: "#ffd58c", dark: "#5e6c72", ground: "#6c716e", k: 1 },
  evening: { sky: ["#1b2742", "#31405f", "#5a5f78"], far: "#3d4a66", wall: "#3a3140", roof: "#232b3d", lit: "#ffc460", dark: "#1b2538", ground: "#272f3c", k: 0.55 },
  night: { sky: ["#0c1324", "#17223a", "#2b344c"], far: "#222d45", wall: "#262330", roof: "#151b2a", lit: "#ffbe58", dark: "#101828", ground: "#161c28", k: 0.4 },
  dawn: { sky: ["#46608c", "#a58ea4", "#f0b48c"], far: "#7d7a90", wall: "#5c4650", roof: "#3d4358", lit: "#ffcc74", dark: "#38435a", ground: "#454a58", k: 0.7 },
};

export class View {
  readonly P: Parts; readonly air: Air; private R = rng(12);
  constructor(readonly r: Room, readonly hour: Hour, readonly rain: boolean) { this.P = r.parts(); this.air = AIR[hour]; }
  /** A colour of the day seen at this hour, and paler with distance. */
  c(hex: string, far = 0) { return mix(mix("#000000", hex, 0.35 + 0.65 * this.air.k), this.air.far, Math.min(0.92, far)); }

  /** The sky: a tall panel far behind, `at` its foot's middle, facing `yaw`. Slow heavy cloud painted on it. */
  sky(at: P3, w: number, h: number, yaw = 0) {
    const a = this.air, t = this.r.tex(paint(256, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, a.sky[0]); gr.addColorStop(0.6, a.sky[1]); gr.addColorStop(1, a.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      const R = rng(5); for (let i = 0; i < 46; i++) { const y = R.next() * 210, x = R.next() * 256, q = 20 + R.next() * 46, l = g.createRadialGradient(0, 0, 0, 0, 0, 1), dark = R.next() < 0.6, c = dark ? "20,28,40" : "255,240,225"; l.addColorStop(0, `rgba(${c},${dark ? 0.16 : 0.13})`); l.addColorStop(1, `rgba(${c},0)`); g.save(); g.translate(x, y); g.scale(q * 1.9, q * 0.55); g.fillStyle = l; g.fillRect(-1, -1, 2, 2); g.restore(); }
    }));
    const P = this.r.parts(true); P.add(new this.r.T.PlaneGeometry(w, h), "#ffffff", { at: [at[0], at[1] + h / 2, at[2]], rot: [0, yaw, 0] }); this.r.flat(P, { map: t, pass: true, name: "sky" });
  }

  /** The ground outside, flat, with the wet shining on it. */
  ground(x0: number, x1: number, z0: number, z1: number, y = -0.12) { this.P.panel(x1 - x0, z1 - z0, (x0 + x1) / 2, y, (z0 + z1) / 2, this.c(this.air.ground), [-Math.PI / 2, 0, 0]); if (this.rain) for (let i = 0; i < 5; i++) { const x = x0 + (x1 - x0) * this.R.next(), z = z0 + (z1 - z0) * this.R.next(); this.P.add(new this.r.T.CircleGeometry(0.5 + this.R.next() * 0.7, 14), mix(this.air.ground, this.air.sky[2], 0.55), { at: [x, y + 0.004, z], rot: [-Math.PI / 2, 0, 0], scale: [1.5, 0.6, 1] }); } }

  /** A brick yard wall along x at z, with its coping and some bricks that show. */
  wall(x0: number, x1: number, z: number, h = 1.9, gate?: [number, number, string]) {
    const col = this.c("#8a5a48"), P = this.P;
    const run = (a: number, b: number) => { P.box(b - a, h, 0.22, (a + b) / 2, h / 2 - 0.12, z, col, undefined, [0.72, 1]); P.box(b - a, 0.08, 0.3, (a + b) / 2, h - 0.08, z, this.c("#a59d90")); for (let i = 0; i < (b - a) * h * 7; i++) P.box(0.2, 0.062, 0.006, a + 0.14 + Math.floor(this.R.next() * ((b - a - 0.28) / 0.115)) * 0.115, Math.floor(this.R.next() * ((h - 0.2) / 0.078)) * 0.078 + 0.02, z + 0.112, this.c(["#9c6852", "#74493a", "#a8735c"][i % 3])); };
    if (gate) { run(x0, gate[0]); run(gate[1], x1); const w = gate[1] - gate[0], c = this.c(gate[2]); P.box(w, h - 0.16, 0.05, (gate[0] + gate[1]) / 2, h / 2 - 0.14, z, c, undefined, [0.8, 1]); for (let i = 1; i < 6; i++) P.box(0.014, h - 0.18, 0.01, gate[0] + (w * i) / 6, h / 2 - 0.14, z + 0.028, tone(c, -0.3)); } else run(x0, x1);
  }

  /** The backs (or fronts) of a row of houses along x, facing +z, their ground at y. `lit(i, k)`: is window k of house i on. */
  row(x: number, n: number, z: number, o: { y?: number; w?: number; far?: number; back?: boolean; lit?: (i: number, k: number) => number; seed?: number } = {}) {
    const P = this.P, T = this.r.T, W = o.w ?? 4.4, y = o.y ?? 0, f = o.far ?? 0, R = rng(o.seed ?? 7), H = 5.2, roof = 2.4;
    for (let i = 0; i < n; i++) {
      const x0 = x + i * W, b = this.c(["#8a5a48", "#7d5142", "#946450", "#a3907a"][Math.floor(R.next() * 3.4)], f), sl = this.c("#5d666d", f), fr = this.c("#d8d4c8", f), mid = x0 + W / 2;
      P.box(W, H, 0.3, mid, y + H / 2, z, b, undefined, [0.78, 1]);
      P.add(new T.PlaneGeometry(W, Math.hypot(roof, 4)), sl, { at: [mid, y + H + roof / 2, z - 2], rot: [-Math.atan2(4, roof), 0, 0] }, [0.82, 1.1]); P.box(W, 0.13, 0.16, mid, y + H - 0.02, z + 0.2, this.c("#2b2d30", f)); P.box(0.1, H, 0.1, x0 + 0.12, y + H / 2, z + 0.2, this.c("#2f3134", f));
      const win = (cx: number, cy: number, w: number, h: number, k: number, zz = z) => { const on = o.lit?.(i, k) ?? 0; P.box(w + 0.16, h + 0.16, 0.05, cx, cy, zz + 0.16, fr); P.panel(w, h, cx, cy, zz + 0.19, on ? mix(this.air.dark, this.air.lit, on) : this.c("#6d7c84", f)); if (on) for (const s of [-1, 1]) P.panel(w * 0.2, h, cx + s * w * 0.4, cy, zz + 0.192, mix(this.air.dark, tone(this.air.lit, -0.22), on)); P.box(w, 0.05, 0.02, cx, cy, zz + 0.2, fr); P.box(0.05, h, 0.02, cx, cy, zz + 0.2, fr); P.box(w + 0.3, 0.09, 0.14, cx, y + cy - y - h / 2 - 0.1, zz + 0.2, this.c("#a59d90", f)); };
      if (o.back !== false) {
        // the kitchen built out at the back, its own low roof
        const kx = i % 2 ? x0 + W - 1.25 : x0 + 1.25; P.box(2.3, 2.7, 2.6, kx, y + 1.35, z + 1.4, tone(b, -0.05), undefined, [0.8, 1]); P.add(new T.PlaneGeometry(2.5, 2.9), sl, { at: [kx, y + 3.1, z + 1.42], rot: [-1.28, 0, 0] }); win(kx, y + 1.62, 0.95, 0.85, 2, z + 2.6); win(i % 2 ? x0 + 1.2 : x0 + W - 1.2, y + 3.9, 0.9, 1.05, 0); win(kx, y + 4.0, 0.55, 0.75, 1);
      } else { win(mid + 0.8, y + 1.55, 1.5, 1.3, 2); win(mid + 0.9, y + 3.9, 1.1, 1.15, 0); win(mid - 1.2, y + 3.9, 0.7, 1.1, 1); const dc = this.c(["#7a2723", "#26324d", "#2f4b3a", "#c9c4b6"][Math.floor(R.next() * 4)], f); P.box(0.98, 2.2, 0.08, mid - 1.2, y + 1.1, z + 0.17, dc, undefined, [0.8, 1]); P.box(0.8, 0.3, 0.02, mid - 1.2, y + 2.05, z + 0.22, o.lit?.(i, 3) ? this.air.lit : this.c("#6d7c84", f)); }
      if (i % 2 === 0) { P.box(0.7, 1.7, 0.6, x0 + W, y + H + roof + 0.1, z - 3.2, tone(b, -0.12)); for (const q of [-0.2, 0.2]) P.cyl(0.1, 0.13, 0.42, x0 + W + q, y + H + roof + 1.1, z - 3.2, this.c("#b1654a", f), 7); } else if (f < 0.4) { P.cyl(0.02, 0.02, 1.7, x0 + W * 0.4, y + H + roof + 0.5, z - 3, sl, 4); for (let q = 0; q < 4; q++) P.box(0.7 - q * 0.12, 0.025, 0.025, x0 + W * 0.4, y + H + roof + 1.2 - q * 0.16, z - 3, sl); }
    }
  }
  /** The mill chimney and the pylons: what you see from everywhere in Kingsmoor. */
  town(x: number, z: number, y = 0) {
    const P = this.P, c = this.c("#6d6f6e", 0.72), d = this.c("#77807f", 0.8);
    P.cyl(1.2, 2.1, 34, x, y + 17, z, c, 10); P.cyl(1.5, 1.5, 0.9, x, y + 33.6, z, d, 10);
    for (const [px, pz, h] of [[x + 13, z - 6, 27], [x - 16, z - 20, 24]] as const) { const leg = (a: P3, b: P3, w: number) => { const m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); P.box(w, L, w, m[0], m[1], m[2], d, [0, 0, -Math.atan2(dx, dy)]); }; for (const s of [-1, 1]) { leg([px + s * 2.6, y, pz], [px + s * 0.3, y + h, pz], 0.2); for (let i = 0; i < 4; i++) { const k0 = i / 4.4, k1 = (i + 1) / 4.4; leg([px + s * (2.6 - 2.3 * k0), y + h * k0, pz], [px - s * (2.6 - 2.3 * k1), y + h * k1, pz], 0.12); } for (const [k, l] of [[0.68, 5.4], [0.82, 4.4], [0.94, 3.4]]) leg([px, y + h * k, pz], [px + s * l, y + h * k - 0.3, pz], 0.16); } }
  }
  /** A washing line between two points, with these on it (nothing: a few pegs). */
  line(a: P3, b: P3, things: [number, number, number, string][] = []) { const P = this.P, m: P3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2]; P.tube([a, m, b], 0.008, this.c("#d8d4c8"), 8, 4); for (const [k, w, h, c] of things) P.panel(w, h, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 0.1 - h / 2, a[2] + (b[2] - a[2]) * k, this.c(c), [0, 0.12, 0.03]); }

  /** Rain falling outside: `n` sheets w × h, the first at `at`, each a step further along −n. */
  fall(at: P3, w: number, h: number, yaw = 0, n = 3, gap = 1.3, k = 1) {
    if (!this.rain) return;
    const t = this.r.tex(paint(128, 256, (g) => { const R = rng(9); for (let i = 0; i < 70; i++) { const x = R.next() * 128, y = R.next() * 256, l = 16 + R.next() * 30, a = 0.2 + R.next() * 0.4; g.strokeStyle = `rgba(214,226,234,${a})`; g.lineWidth = 0.8 + R.next() * 0.6; for (const oy of [0, -256]) { g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x - l * 0.07, y + l + oy); g.stroke(); } } }), [1, 1]);
    const P = this.r.parts(true); for (let i = 0; i < n; i++) { const d = i * gap, u = 0.9 / (1 + i * 0.5), g = this.r.sheetGeo(w + d, h, 1); const uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * u * 0.9 + i * 0.37, uv.getY(q) * u * 0.42 + i * 0.21); P.add(g, tone("#ffffff", -0.12 * i), { at: [at[0] - Math.sin(yaw) * d, at[1] + h / 2, at[2] - Math.cos(yaw) * d], rot: [0, yaw, 0] }); }
    const me = this.r.flat(P, { map: t, transparent: true, opacity: (this.hour === "day" ? 0.5 : 0.42) * k, pass: true, order: -2, name: "rain" }); void me;
    this.r.on((s) => { t.offset.y = (s * 1.9) % 1; });
  }

  /** The wet glass itself: drops that sit, a few that run, steam thick at the bottom if `steam`. One pane w × h. */
  glass(at: P3, w: number, h: number, yaw: number, o: { steam?: number; drops?: number; order?: number } = {}) {
    const day = this.hour === "day", st = o.steam ?? 0, still = this.r.tex(paint(256, 192, (g) => {
      const R = rng(8), fog = (x: number, y: number, q: number, k: number) => { const gr = g.createRadialGradient(x, y, 0, x, y, q), c = day ? "232,234,230" : "176,186,200"; gr.addColorStop(0, `rgba(${c},${k})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); };
      if (st) { for (let i = 0; i < 46; i++) fog(R.next() * 256, 192 - R.next() * R.next() * 170, 24 + R.next() * 34, (0.13 + R.next() * 0.16) * st); for (const x of [0, 256]) for (let i = 0; i < 7; i++) fog(x, 20 + i * 28, 44, 0.24 * st); }
      for (let i = 0; i < (o.drops ?? 60); i++) { const x = R.next() * 256, y = R.next() * 192, q = 0.8 + R.next() * 1.7; disc(g, "rgba(12,20,32,0.35)", x, y - q * 0.4, q, q * 1.2); disc(g, day ? "rgba(255,255,255,0.7)" : "rgba(214,226,240,0.6)", x, y + q * 0.4, q * 0.6); }
      if (st) for (let i = 0; i < 13; i++) { const x = R.next() * 256, y = 30 + R.next() * 70, l = 40 + R.next() * 90; g.globalCompositeOperation = "destination-out"; g.strokeStyle = "rgba(0,0,0,0.75)"; g.lineWidth = 1.6 + R.next() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R.next() - 0.5) * 5, y + l * 0.5); g.lineTo(x + (R.next() - 0.5) * 6, y + l); g.stroke(); g.globalCompositeOperation = "source-over"; disc(g, "rgba(235,240,246,0.7)", x, y + l, 1.7, 2.4); }
    }));
    const P = this.r.parts(true); P.add(new this.r.T.PlaneGeometry(w, h), "#ffffff", { at, rot: [0, yaw, 0] }); this.r.flat(P, { map: still, transparent: true, pass: true, order: o.order ?? 2, name: "wet glass" });
    if (this.rain && !this.r.low) {
      const run = this.r.tex(paint(128, 256, (g) => { const R = rng(15); for (let i = 0; i < 9; i++) { const x = 8 + R.next() * 112, y = R.next() * 256, l = 30 + R.next() * 50; for (const oy of [0, -256]) { const gr = g.createLinearGradient(0, y + oy, 0, y + l + oy); gr.addColorStop(0, "rgba(220,232,242,0)"); gr.addColorStop(1, "rgba(220,232,242,0.55)"); g.strokeStyle = gr; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + oy); g.lineTo(x + 2, y + l * 0.5 + oy); g.lineTo(x, y + l + oy); g.stroke(); disc(g, "rgba(236,244,250,0.85)", x, y + l + oy, 2, 2.8); } } }), [w / 0.9, h / 1.6]);
      const Q = this.r.parts(true); Q.add(new this.r.T.PlaneGeometry(w, h), "#ffffff", { at: [at[0] + Math.sin(yaw) * 0.004, at[1], at[2] + Math.cos(yaw) * 0.004], rot: [0, yaw, 0] }); this.r.flat(Q, { map: run, transparent: true, pass: true, order: (o.order ?? 2) + 1, name: "drips" }); this.r.on((s) => { run.offset.y = (s * 0.055 + 0.03 * Math.floor(s * 0.8)) % 1; });
    }
  }
  /** Put it all up: one mesh. */
  done() { this.r.flat(this.P, { pass: true, name: "outside" }); }
}
export { rect, specks };
