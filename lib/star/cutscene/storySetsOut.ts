/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY'S PLACES OUTSIDE (story mode, 25 Dec 2026): the Rec, the cage, Baz's car wash, the bus stop, your street
 * and the far car park. Their marks, wide shots and solids are in presets/storyLocationsOut.ts; what they are made of
 * is in storyOutKit.ts (ground, rain, light), storyOutTown.ts (houses, lamps) and storyVehicles.ts.
 *
 * What is on show when a scene opens comes in `set.options` (listed at each place below). While it plays, the same
 * switches work live: `outsideControls()` is the place now on screen.
 *
 *   outsideControls()?.set("wipers", 0)          the old car's wipers stop
 *   outsideControls()?.set("light", 0, 1.5)      the cage's floodlight goes off over a second and a half
 *   outsideControls()?.call("rattle", { at, k }) the ball hits the fence
 *   outsideControls()?.call("bus", { from, to, seconds })
 *
 * Everything that moves by itself comes from t alone. A change made live starts at the t it was made.
 */
import type { StyleKit } from "../style3d/kit";
import type { Quality3d } from "../three3d/quality";
import type { BuiltSet, SetOpts } from "./locations3d";
import { MOODS } from "./presets/moods";
import { bigCar, oldHatch, type Vehicle } from "./storyVehicles";
import { Town, busShelter, pylon, streetLamp, wires, type Panes } from "./storyOutTown";
import { Bag, Beams, Decals, Glows, Greens, Limbs, Loop, cv, footballer, grassTile, groundMat, hardTile, litBank, maskCanvas, mixHex, mongrel, mudTile, paintMat, panorama, patch, rainField, rand, skyDome, tex, tone, type SkySpec, type Ground, type P3, type PieceOpts, type Put } from "./storyOutKit";
import { REC } from "./presets/storyLocationsOut";

export type StoryOutId = "rec" | "cage" | "carwash" | "busstop" | "terrace" | "carpark";
export const STORY_OUT_IDS: readonly StoryOutId[] = ["rec", "cage", "carwash", "busstop", "terrace", "carpark"];
export const isStoryOut = (id: string): id is StoryOutId => (STORY_OUT_IDS as readonly string[]).includes(id);

export interface OutsideControls {
  id: StoryOutId;
  /** The names `set` knows here, and where each stands now. */
  switches: Record<string, number>;
  /** Turn something on (1), off (0) or part way, at once or over `seconds`. */
  set(name: string, to: number | boolean, seconds?: number): void;
  /** Make something happen once (each place lists its own). */
  call(name: string, o?: any): void;
}
let live: OutsideControls | null = null;
/** The switches of the outside place now on screen (null: none is). */
export const outsideControls = () => live;

// ═════════════════════════════════ the frame every place hangs on ═════════════════════════════════

/** Signs and pictures: one 512 sheet, one draw. `cell` paints one and says where on the sheet it is. */
class Signs {
  readonly bag: Bag; private c: HTMLCanvasElement; private g: CanvasRenderingContext2D; private x = 0; private y = 0; private row = 0;
  constructor(T: any, private size = 512) { [this.c, this.g] = cv(size, size); this.bag = new Bag(T); }
  cell(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): [number, number, number, number] {
    const S = this.size; if (this.x + w > S) { this.x = 0; this.y += this.row + 2; this.row = 0; }
    const { g } = this, x = this.x, y = this.y; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
    this.x += w + 2; this.row = Math.max(this.row, h);
    return [(x + 0.5) / S, 1 - (y + h - 0.5) / S, (x + w - 0.5) / S, 1 - (y + 0.5) / S];
  }
  mesh(S: Stage, o: { lit?: boolean } = {}): any { void o; const t = S.keep(tex(S.T, this.c, { aniso: 8 })), m = S.keep(paintMat(S.kit, S.lit, { map: t })), me = this.bag.mesh(m, { cast: false, pass: true, name: "signs" }); S.keep(me.geometry); return me; }
}

/** What a place is built on: its group, its light groups, its switches, what to throw away after. */
class Stage {
  readonly G: any; readonly lit = litBank(); readonly low: boolean; readonly mood: string; t = 0;
  private own: any[] = []; private ups: ((t: number) => void)[] = [];
  private sw = new Map<string, { from: number; to: number; at: number; dur: number; apply?: (v: number) => void; last: number }>();
  calls: Record<string, (o: any) => void> = {};
  constructor(readonly T: any, readonly kit: StyleKit, tier: Quality3d, readonly id: StoryOutId, readonly o: SetOpts) {
    this.G = new T.Group(); this.G.name = `set:${id}`; this.low = tier === "low";
    // the director hands a set its mood's lamps: that is how a place knows its mood
    this.mood = Object.values(MOODS).find((m) => m.lamps === o.lamps)?.id ?? "overcast";
  }
  keep<X>(x: X): X { this.own.push(x); return x; }
  add(...m: any[]) { for (const x of m) if (x) this.G.add(x); return m[0]; }
  onTime(fn: (t: number) => void) { this.ups.push(fn); }
  opt(k: string, d: number | boolean): number { const v = this.o.options?.[k]; const x = v === undefined ? d : v; return typeof x === "boolean" ? (x ? 1 : 0) : Number(x) || 0; }
  /** A switch: its name, where it stands when the scene opens (set.options has the same name), what it does. */
  switch(name: string, d: number | boolean, apply?: (v: number) => void) { const v = this.opt(name, d); this.sw.set(name, { from: v, to: v, at: 0, dur: 0, apply, last: NaN }); }
  value(name: string) { const s = this.sw.get(name); if (!s) return 0; const k = s.dur > 0 ? Math.max(0, Math.min(1, (this.t - s.at) / s.dur)) : 1; return s.from + (s.to - s.from) * k; }
  tint(hex: string, k: number) { return mixHex(hex, "#000000", 1 - k); }
  done(): BuiltSet {
    const run = (t: number) => { this.t = t; for (const [n, s] of Array.from(this.sw)) { const v = this.value(n); if (v !== s.last) { s.last = v; s.apply?.(v); } } for (const u of this.ups) u(t); };
    const self = this, me: OutsideControls = {
      id: this.id,
      get switches() { return Object.fromEntries(Array.from(self.sw.keys()).map((k) => [k, self.value(k)])); },
      set(name, to, seconds = 0) { const s = self.sw.get(name); if (!s) return; const v = typeof to === "boolean" ? (to ? 1 : 0) : to; s.from = self.value(name); s.to = v; s.at = self.t; s.dur = seconds; if (!seconds) run(self.t); },
      call(name, o) { self.calls[name]?.(o ?? {}); },
    };
    this.G.userData.controls = me; live = me; run(0);
    return { group: this.G, stadium: null, update: (t) => run(t), dispose: () => { if (live === me) live = null; for (const x of this.own) x?.dispose?.(); } };
  }

  // the pieces most places use
  ground(g: Ground, x0: number, z0: number, x1: number, z1: number) { const b = new Bag(this.T); b.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], "#ffffff"); const m = this.add(b.mesh(g.mat, { cast: false, pass: true, name: "ground" })); this.keep(m.geometry); this.keep(g); return m; }
  bag(b: Bag, o: { pass?: boolean; cast?: boolean; name?: string } = {}) { if (b.empty) return null; const m = this.keep(paintMat(this.kit, this.lit)), me = this.add(b.mesh(m, { pass: true, name: "paint", ...o })); this.keep(me.geometry); return me; }
  glass(b: Bag, opacity = 0.3) { if (b.empty) return null; const m = this.keep(paintMat(this.kit, this.lit, { transparent: true, opacity, side: this.T.DoubleSide })); m.depthWrite = false; const me = this.add(b.mesh(m, { cast: false, receive: false, pass: true, order: 3, name: "glass" })); this.keep(me.geometry); return me; }
  /** Railings and wire: a see-through picture on flat panels. */
  wire(b: Bag, c: HTMLCanvasElement, o: { move?: any; order?: number } = {}) { if (b.empty) return null; const t = this.keep(tex(this.T, c, { repeat: true, aniso: 8 })), m = this.keep(paintMat(this.kit, this.lit, { map: t, transparent: true, side: this.T.DoubleSide, card: true, move: o.move })); m.depthWrite = false; const me = this.add(b.mesh(m, { cast: false, receive: false, pass: true, order: o.order ?? 2, name: "wire" })); this.keep(me.geometry); return me; }
  town(t: Town) { for (const m of t.meshes(this.lit, { pass: true })) this.add(m); this.keep(t); }
  decals(d: Decals) { const m = d.mesh(); this.add(m); this.keep(d); return m; }
  greens(g: Greens) { for (const m of g.meshes(this.lit)) this.add(m); this.keep(g); }
  glows(room = 24) { const g = this.keep(new Glows(this.T, room)); this.add(g.mesh); return g; }
  sky(s: SkySpec) { const d = this.keep(skyDome(this.T, s)); this.add(d.mesh); this.onTime((t) => d.update(t)); return d; }
  beams(l: ConstructorParameters<typeof Beams>[1]) { const b = this.keep(new Beams(this.T, l)); this.add(b.mesh); return b; }
  rain(k: number, o: { wind?: [number, number]; color?: string } = {}) { const r = this.keep(rainField(this.T, this.low, { k, ...o })); this.add(r.group); this.onTime((t) => r.update(t)); return r; }
  vehicle(v: Vehicle, at: P3, yaw: number) { v.group.position.set(...at); v.group.rotation.y = yaw; this.add(v.group); this.keep(v); this.onTime((t) => { if (v.group.visible) v.update(t); }); return v; }
}

/** A point in a vehicle's own frame, out in the place. */
const out = (p: P3, at: P3, yaw: number): P3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [at[0] + p[0] * c + p[2] * s, at[1] + p[1], at[2] - p[0] * s + p[2] * c]; };

/** Park railings, bow-topped: one tile is 1 m across, 1.05 m up. */
function railCanvas(color = "#3c4a42"): HTMLCanvasElement {
  const [c, g] = cv(256, 256); const line = (w: number, col: string, dx: number) => { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 4; i++) { const x = i * 64 + 16 + dx; g.beginPath(); g.moveTo(x, 256); g.lineTo(x, 30); g.arc(x + 16, 30, 16, Math.PI, 0); g.lineTo(x + 32, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 74 + dx); g.lineTo(256, 74 + dx); g.moveTo(0, 226 + dx); g.lineTo(256, 226 + dx); g.stroke(); };
  line(6, tone(color, -0.35), 1); line(4.4, color, 0); line(1.3, tone(color, 0.3), -1.2);
  return c;
}

// ═════════════════════════════════ 1. THE REC ═════════════════════════════════
/**
 * A council pitch by a road, terraces across it. Rain (rain-day): the old car by the gate with its lamps and wipers on
 * and somebody in it, ten players, puddles. Gold (golden-hour): the same mud, dry-ish, the black car beside the old one.
 *
 * Options and switches: players (0..10 of them; 10), reds (their other side; 1), dog (1), car (1), car2 (gold only),
 * driver (in the old car), wipers, lamps, bags (1).
 */
function buildRec(S: Stage) {
  const { T, kit, low } = S, gold = S.mood !== "rain-day" && S.mood !== "overcast" && S.mood !== "rain-night", r = rand(41);
  const panes: Panes = gold ? { low: "#3c3a44", high: "#f0b27a", room: "#ffd79a", net: "#c79a78" } : { low: "#2c3538", high: "#a9b8b8", room: "#ffb95e", net: "#b5bdb6" };
  const town = new Town(T, kit, panes), P = town.paint, green = new Greens(T, kit, gold ? 0 : 0.26), marks = new Decals(T), signs = new Signs(T), glass = new Bag(T), rails = new Bag(T);
  const { goalA, goalB, z0, z1, gz } = REC;

  S.sky(gold ? { top: "#53739f", mid: "#c79a8c", low: "#ffd08c", dark: "#8d6a72", light: "#ffc188", cover: 0.62, solid: 0.9, sun: [0.42, 0.16, -0.89], glow: "#ffb765", glowK: 0.55 } : { top: "#7b8a90", mid: "#a3afad", low: "#bdc7c1", dark: "#66747b", light: "#b4bfbc", cover: 1.12, solid: 0.9, sun: [0.42, 0.78, 0.46], drift: 0.012 });

  // ── the ground ──
  const rect: [number, number, number, number] = [-38, -44, 92, 58];
  const mask = maskCanvas(rect, 512, 324, {
    b(g, X, Z, M) {
      const mid = (goalA + goalB) / 2, spot = (x: number, z: number, a: number, b: number, v: number, core = 0.35, turn = 0) => patch(g, X(x), Z(z), a * M, b * M, v, core, turn);
      // the goalmouths, the middle, the way between them, both wings, the touchline everybody stands on
      spot(goalA + 1.2, gz, 5.4, 6.2, 1, 0.5); spot(goalB - 1.2, gz, 5.4, 6.2, 1, 0.5); spot(goalA + 9, gz, 7, 6, 0.7); spot(goalB - 9, gz, 7, 6, 0.7); spot(mid, gz, 9.5, 7.5, 0.95, 0.4);
      for (let x = goalA + 3; x < goalB; x += 4) { spot(x + r() * 2, gz + (r() - 0.5) * 9, 3.4 + r() * 3, 2.6 + r() * 2, 0.35 + r() * 0.35); spot(x, z0 - 4 - r() * 3, 3.6, 1.9, 0.3 + r() * 0.25); }
      spot(-6, z0 + 0.4, 9, 1.9, 0.85, 0.5); spot(-11, -5, 5, 3.2, 0.6, 0.3, 0.5); spot(4, z0 + 0.5, 8, 1.2, 0.5); spot(-16.6, -4, 3.4, 2.6, 0.7);
      // the way people cut across from the gate
      for (let i = 0; i < 8; i++) spot(-17 + i * 1.6, -2.4 + i * 0.32, 1.7, 0.9, 0.55);
    },
    water(g, X, Z, M) {
      const pool = (x: number, z: number, a: number, b: number, v = 0.95, turn = 0) => patch(g, X(x), Z(z), a * M * 1.35, b * M * 1.35, v, 0.45, turn);
      const k = gold ? 0.86 : 1;
      pool(-12.9, gz - 2.7, 1.9, 1.1, k); pool(-13.6, gz + 2.2, 1.2, 1.5, k); pool(-8.6, -8.4, 2.1, 0.9, k, 0.3); pool(-4.4, -2.7, 1.5, 0.62, k, -0.2); pool(-10.4, -2.5, 1.1, 0.5, k); pool(0.6, -4.3, 1.9, 0.8, k, 0.2); pool(-6.6, -13.6, 2.2, 1.2, k); pool(5, gz, 3.4, 1.6, k); pool(14, gz + 3, 2.6, 1.3, k);
      // on the path and the bit of tarmac by the gate, and along the gutter
      pool(-1.0, 2.75, 1.25, 0.6, k); pool(-7.6, 3.1, 1.6, 0.42, k); pool(-15.4, 1.5, 1.4, 0.7, k, 0.4); pool(-16.6, -2.7, 1.3, 0.9, k); pool(-20.9, -0.4, 0.9, 1.3, k); for (let z = -42; z < 12; z += 6) pool(-24.9, z + r() * 4, 0.35, 1.8 + r(), k);
    },
    c(g, X, Z, M) {
      g.fillStyle = "#fff"; g.fillRect(0, 0, X(-22.75), 400);
      // the way in, the standing by the gate, the path along the touchline
      g.beginPath(); g.moveTo(X(-23), Z(-9.2)); g.lineTo(X(-17.6), Z(-8.6)); g.quadraticCurveTo(X(-16.6), Z(-3), X(-15), Z(0.4)); g.quadraticCurveTo(X(-13), Z(1.9), X(-9), Z(1.95)); g.lineTo(X(22), Z(1.95)); g.lineTo(X(22), Z(3.75)); g.lineTo(X(-16), Z(3.75)); g.quadraticCurveTo(X(-22), Z(3.4), X(-23), Z(0.4)); g.fill(); void M;
    },
  });
  const env = gold
    ? panorama([[0, "#ffd79a"], [0.3, "#f0b07c"], [0.62, "#b592a0"], [1, "#6f86b4"]], (g, X, Y) => sky(g, X, Y, "#6b4a45", "#4c4238"))
    : panorama([[0, "#c3cdc8"], [0.35, "#a6b2b1"], [0.7, "#87959b"], [1, "#74838c"]], (g, X, Y) => sky(g, X, Y, "#6d6f6e", "#59625a"));
  function sky(g: CanvasRenderingContext2D, X: (d: number) => number, Y: (s: number) => number, houses: string, trees: string) {
    for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 96, q = 14 + r() * 44, l = g.createRadialGradient(x, y, 0, x, y, q), c = i % 2 ? (gold ? "150,104,104" : "84,97,104") : gold ? "255,196,138" : "206,214,210"; l.addColorStop(0, `rgba(${c},0.32)`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.save(); g.translate(x, y); g.scale(1, 0.34); g.translate(-x, -y); g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); }
    g.fillStyle = houses; for (let d = 118; d < 246; d += 5) { g.fillRect(X(d), Y(0.17), 8, 128); g.beginPath(); g.moveTo(X(d), Y(0.17)); g.lineTo(X(d) + 4, Y(0.21)); g.lineTo(X(d) + 8, Y(0.17)); g.fill(); }
    g.fillStyle = trees; for (let d = 246; d < 470; d += 4) g.fillRect(X(d), Y(0.07 + r() * 0.05), 7, 128);
    g.strokeStyle = trees; g.lineWidth = 1.2; for (const d of [128, 158, 206, 232, 300]) { const x = X(d), y = Y(0.34); g.beginPath(); g.moveTo(x, 128); g.lineTo(x, y); for (let i = 0; i < 9; i++) { g.moveTo(x, Y(0.14 + i * 0.02)); g.lineTo(x + (i % 2 ? 1 : -1) * (12 - i), Y(0.24 + i * 0.013)); } g.stroke(); }
  }
  const ground = groundMat(T, kit, { rect, mask, a: grassTile(3, gold ? "#6c7434" : "#4c5a37", gold ? { sat: 0.95 } : { sat: 0.72, light: 0.84 }), b: mudTile(9, gold ? "#66492f" : "#4f3f31"), c: hardTile("#54575a", { cracks: 5, stains: 30 }), scale: [0.46, 0.3, 0.27], env, rain: gold ? 0 : 1, wet: gold ? 0.3 : 0.85, ragged: 0.55, lamps: 2 });
  S.ground(ground, -140, -120, 120, 60); S.onTime((t) => { ground.u.uT.value = t; });

  // ── the pitch: its chalk, two goals with no nets, cones for a touchline ──
  const chalk = gold ? "#f2e6cf" : "#d5dbd6", ln = (x0: number, za: number, x1: number, zb: number, k = 0.75) => marks.line("chalk", x0, za, x1, zb, 0.11, chalk, k);
  ln(goalA, z0, goalA, z1, 0.62); ln(goalB, z0, goalB, z1); ln(goalA, z0, goalB, z0, 0.7); ln(goalA, z1, goalB, z1);
  for (const [g, s] of [[goalA, 1], [goalB, -1]]) { ln(g, gz + 9.2, g + s * 9, gz + 9.2, 0.55); ln(g + s * 9, gz + 9.2, g + s * 9, gz - 9.2, 0.55); ln(g + s * 9, gz - 9.2, g, gz - 9.2, 0.55); }
  ln((goalA + goalB) / 2, z0, (goalA + goalB) / 2, z1, 0.4);
  const goal = (x: number, side: 1 | -1, lean: number) => P.in({ at: [x, 0, gz], rot: [0, 0, lean] }, () => {
    const W = 7.32 / 2, H = 2.44, w: PieceOpts = { shade: [0.72, 1] }, paintIt = (_x: number, y: number) => (y > 0.2 ? "#f6f4ec" : "#a08468");
    for (const s of [-1, 1]) { P.add(new T.CylinderGeometry(0.065, 0.065, H + 0.06, 9), (px, y) => paintIt(px, y + H / 2), { at: [0, H / 2, s * (W + 0.06)] }, w); P.rod([0, H - 0.04, s * (W + 0.06)], [-side * 0.85, H - 0.14, s * (W + 0.06)], 0.026, "#b9b4a8", 6); P.rod([-side * 0.85, H - 0.14, s * (W + 0.06)], [-side * 1.5, 0, s * (W + 0.06)], 0.026, "#a59d8e", 6); }
    P.rod([0, H + 0.03, -W - 0.12], [0, H + 0.03, W + 0.12], 0.065, "#f8f6ee", 9);
    // rust at the joints, tape where a net was tied once
    for (const s of [-1, 1]) { P.cyl(0.069, 0.069, 0.1, 0, H - 0.06, s * (W + 0.06), "#9a6b48", 9); P.cyl(0.069, 0.069, 0.05, 0, 1.3 + s * 0.2, s * (W + 0.06), "#3d4a86", 9); }
    for (const z of [-2.2, 0.4, 2.7]) P.add(new T.CylinderGeometry(0.069, 0.069, 0.045, 9), "#c9c4b4", { at: [0, H + 0.03, z], rot: [Math.PI / 2, 0, 0] });
  });
  goal(goalA, 1, 0.012); goal(goalB, -1, -0.02);
  for (const x of [goalA, goalB]) for (const s of [-1, 1]) marks.floor("blob", x, gz + s * 3.72, 0.7, 0.7, "#1c1712", 0.55);
  const cone = (x: number, z: number, tip = 0) => { P.in({ at: [x, 0, z], rot: [0, r() * 6, tip] }, () => { P.cyl(0.025, 0.105, 0.3, 0, tip ? 0.02 : 0.165, 0, (_x, y) => (y > -0.02 && y < 0.07 ? "#e6e2d8" : "#d9622b"), 10); P.box(0.27, 0.025, 0.27, 0, tip ? -0.13 : 0.013, 0, "#b84e22"); }); marks.floor("blob", x, z, 0.5, 0.5, "#1c1712", 0.5); };
  for (const x of [-13.2, -9.1, -3.0, 1.2, 5.6, 10, 15, 21]) cone(x, z0 + 0.06 + (r() - 0.5) * 0.1);

  // ── the things people brought ──
  if (S.opt("bags", 1)) {
    const at: P3 = [-7.7, 0, 0.75]; marks.floor("blob", at[0], at[2], 2.6, 1.5, "#15110d", 0.6);
    P.in({ at, rot: [0, 0.3, 0] }, () => {
      const hold = (x: number, z: number, y: number, c: string, w = 0.62) => P.in({ at: [x, 0, z], rot: [0, y, 0] }, () => { P.add(new T.CapsuleGeometry(0.15, w - 0.3, 4, 10), (_x, _y, _z, _nx, ny) => (Math.abs(ny) > 0.8 ? tone(c, -0.2) : c), { at: [0, 0.145, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.86] }); P.box(0.03, 0.3, 0.27, -w * 0.18, 0.15, 0, tone(c, 0.25)); P.box(0.03, 0.3, 0.27, w * 0.18, 0.15, 0, tone(c, 0.25)); P.tube([[-w * 0.18, 0.27, 0.1], [-w * 0.1, 0.4, 0.05], [w * 0.1, 0.4, 0.05], [w * 0.18, 0.27, 0.1]], 0.012, tone(c, 0.25), 8, 4); });
      hold(-0.55, 0.05, 0.2, "#26324d", 0.72); hold(0.24, -0.16, -0.5, "#7a2430"); hold(0.05, 0.42, 0.9, "#1f2326", 0.55);
      // a net of balls, a carrier bag, bottles in a crate, somebody's coat over the lot
      for (const [x, y, z] of [[0.95, 0.11, 0.1], [1.12, 0.11, -0.08], [1.05, 0.3, 0.03]] as P3[]) P.ball(0.11, x, y, z, (_x, _y, _z, nx, ny, nz) => (Math.sin(nx * 7) * Math.sin(ny * 7 + 1) * Math.sin(nz * 7) > 0.22 ? "#30343a" : "#e4e2da"), 10);
      P.box(0.4, 0.2, 0.3, -1.2, 0.1, 0.16, "#3a6f8f", { shade: [0.7, 1] }); for (let i = 0; i < 6; i++) { const x = -1.32 + (i % 3) * 0.12, z = 0.09 + Math.floor(i / 3) * 0.13; P.cyl(0.032, 0.035, 0.22, x, 0.23, z, "#d8dfe0", 7); P.cyl(0.014, 0.02, 0.04, x, 0.36, z, "#c8402f", 6); }
      P.add(new T.SphereGeometry(0.19, 9, 6), "#e9e9e4", { at: [0.62, 0.13, 0.5], scale: [1, 0.72, 0.8] }); P.cbox(0.62, 0.07, 0.44, 0.03, -0.42, 0.31, 0.0, "#5f6a4a", { rot: [0.1, 0.4, 0.05] });
    });
  }
  // a golf umbrella nobody has claimed, blown inside out against a cone
  P.in({ at: [2.4, 0.42, 0.55], rot: [1.95, 0.5, 0] }, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, q = (k: number, y: number): P3 => [Math.cos(k) * 0.62, y, Math.sin(k) * 0.62], c = i % 2 ? "#d8d2bd" : "#2f5d4a"; P.quad(q(b, 0), q(a, 0), [0, 0.24, 0], [0, 0.24, 0], c); P.quad(q(a, 0), q(b, 0), [0, 0.235, 0], [0, 0.235, 0], tone(c, -0.3)); P.rod(q(a, 0), [0, 0.23, 0], 0.005, "#777b7e", 4); } P.rod([0, 0.3, 0], [0, -0.62, 0], 0.01, "#8d9194", 6); P.rod([0, -0.5, 0], [0, -0.66, 0], 0.02, "#4a3423", 6); });
  marks.floor("blob", 2.4, 0.6, 1.5, 1.2, "#15110d", 0.45);

  // ── the edge of the Rec: railings, the gate, the council's sign, trees, a hedge ──
  const RX = -22.6, bars = (za: number, zb: number) => { rails.quad([RX, 0, za], [RX, 0, zb], [RX, 1.05, zb], [RX, 1.05, za], "#ffffff", { uv: undefined }); };
  const span = (za: number, zb: number) => { const n = Math.round(Math.abs(zb - za)); const b = rails; b.add((() => { const g = new T.PlaneGeometry(Math.abs(zb - za), 1.05), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) * n); return g; })(), "#ffffff", { at: [RX, 0.525, (za + zb) / 2], rot: [0, Math.PI / 2, 0] }); for (let z = za; z >= zb; z -= 3) P.box(0.05, 1.12, 0.05, RX, 0.56, z, "#3c4a42"); };
  void bars; span(14, 0.6); span(-9.4, -64);
  for (const z of [0.6, -9.4]) { P.box(0.16, 1.45, 0.16, RX, 0.72, z, "#c9c4b2", { shade: [0.65, 1] }); P.box(0.2, 0.08, 0.2, RX, 1.47, z, "#8f2f2a"); marks.floor("blob", RX, z, 0.8, 0.8, "#1c1712", 0.5); }
  // the barrier, swung open and tied back
  P.rod([RX, 0.95, 0.5], [RX + 3.4, 0.98, 1.9], 0.04, "#b9b29c", 7); P.rod([RX, 0.4, 0.5], [RX + 3.4, 0.98, 1.9], 0.028, "#a9a28c", 6); for (let i = 0; i < 3; i++) P.rod([RX + 0.7 + i * 1.0, 0.955 + i * 0.008, 0.79 + i * 0.41], [RX + 1.1 + i * 1.0, 0.96 + i * 0.008, 0.955 + i * 0.41], 0.043, "#b03a30", 7);
  const board = signs.cell(200, 150, (g, w, h) => { g.fillStyle = "#2c5a43"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e9e6d8"; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#f0eddf"; g.textAlign = "center"; g.font = "900 30px Arial, sans-serif"; g.fillText("THE REC", w / 2, 42); g.font = "700 13px Arial, sans-serif"; g.fillText("KINGSMOOR TOWN COUNCIL", w / 2, 63); g.font = "700 12px Arial, sans-serif"; ["NO GOLF", "NO MOTORBIKES", "NO FIRES", "DOGS MUST BE WITH SOMEBODY"].forEach((s, i) => g.fillText(s, w / 2, 86 + i * 16)); g.fillStyle = "rgba(60,80,40,0.35)"; g.fillRect(0, h - 22, w, 22); });
  P.in({ at: [-21.8, 0, -10.6], rot: [0, 1.15, 0] }, () => { for (const s of [-0.62, 0.62]) P.box(0.07, 2.2, 0.07, s, 1.1, -0.05, "#5d6b62"); P.box(1.44, 1.08, 0.04, 0, 1.66, -0.03, "#254a38"); });
  signs.bag.in({ at: [-21.8, 0, -10.6], rot: [0, 1.15, 0] }, () => signs.bag.panel(1.4, 1.05, 0, 1.66, 0, "#ffffff", { cell: board }));
  const leaf = gold ? "#ffffff" : "#e9efe6";
  for (const [x, z, h, y] of [[-21.4, 5.2, 8.4, 0.4], [-21.3, -8.9, 6.6, 1.1], [-21.5, -23.4, 9.6, 0.2], [-20.8, -33, 8.8, 2.0], [-6, -38, 9, 0.8], [9, -39.5, 10.5, 1.4], [24, -38.6, 8.6, 0.3], [41, -35, 10, 1.9], [43, -20, 8.4, 0.9], [44, -4, 9.6, 2.2], [31, 8.8, 9, 0.6], [15.5, 11, 7.8, 1.7]] as [number, number, number, number][]) { green.tree(x, z, h, y, leaf); marks.floor("blob", x, z, 1.4, 1.4, "#1c1712", 0.5); }
  // the very thin tree a man can fail to hide behind
  { const [x, , z] = REC.tree; P.tube([[x, -0.05, z], [x + 0.02, 1.2, z - 0.01], [x - 0.03, 2.5, z + 0.02], [x + 0.03, 4.4, z]], 0.034, "#5a4a3a", 10, 6); green.tree(x, z, 5.6, 0.75, leaf, "A"); P.box(0.045, 1.25, 0.045, x + 0.16, 0.62, z + 0.05, "#7a6a4e"); P.box(0.22, 0.05, 0.03, x + 0.08, 1.05, z + 0.02, "#22201d"); marks.floor("blob", x, z, 0.8, 0.8, "#1c1712", 0.55); }
  green.hedge(-20, 5.9, 12, 5.7, 1.7, 1.2); green.hedge(21.5, 5.6, 42, 5.4, 1.8, 1.2); green.hedge(-20.5, -37.4, 40, -38, 2.1, 1.5); green.hedge(44.5, -37, 45, 4, 2.2, 1.6);
  for (let i = 0; i < 46; i++) { const e = i % 4, x = e === 0 ? -14 + r() * 36 : e === 1 ? RX + 0.3 + r() * 0.5 : e === 2 ? -17 - r() * 4.6 : -20 + r() * 55, z = e === 0 ? 4.0 + r() * 1.3 : e === 1 ? -10 - r() * 34 : e === 2 ? -12 - r() * 22 : -34.5 - r() * 2.5; if (e === 2 && Math.hypot(x + 17.5, z + 10.6) < 1.4) continue; green.tuft(x, z, 0.24 + r() * 0.3, r() * 3, leaf); }
  // round the feet of the goal, and at the edge of the path where the mower never goes
  for (const [x, z] of [[goalA - 0.2, gz + 3.95], [goalA - 0.15, gz - 3.9], [goalA - 1.4, gz + 3.6], [-3.9, 1.7], [-1.7, 1.55], [0.4, 1.72], [3.1, 1.6], [-6.4, 4.05], [-3.2, 4.2], [-0.6, 4.1], [1.9, 4.2], [-9.9, 1.7], [-12.4, 4.1]]) green.tuft(x, z, 0.2 + r() * 0.16, r() * 3, leaf);
  if (!gold) for (let i = 0; i < 30; i++) { const near = i < 17; green.leaves(near ? -9 + r() * 11 : -21 + r() * 7, near ? 3.1 + r() * 1.4 : -14 + r() * 18, 0.5 + r() * 0.35, r() * 6, 0.014 + r() * 0.004); }
  // a mower's container and a bench by the path's far end
  P.in({ at: [16.5, 0, 8], rot: [0, Math.PI, 0] }, () => { P.box(6, 2.5, 2.4, 0, 1.25, -1.2, "#3f5f50", { shade: [0.75, 1] }); for (let i = 0; i < 19; i++) P.box(0.12, 2.3, 0.05, -2.85 + i * 0.316, 1.25, 0.02, "#48695a"); P.box(6.05, 0.12, 0.08, 0, 2.46, 0.02, "#345245"); P.box(0.3, 0.36, 0.06, 2.3, 1.2, 0.06, "#8a8a84"); });

  // ── the road and the terraces over it ──
  P.box(0.16, 0.13, 140, -24.42, 0.045, -30, "#8f8d86"); P.box(0.16, 0.13, 140, -31.08, 0.045, -30, "#8f8d86"); P.box(1.6, 0.1, 140, -23.55, 0.05, -30, "#77776f"); P.box(4.7, 0.1, 140, -33.5, 0.05, -30, "#7c7b74");
  marks.line("chalk", -27.75, 12, -27.75, -80, 0.12, "#dcdcd2", 0.6, 4);
  const lampOn = gold ? 0 : 1;
  town.in({ at: [-36, 0.1, 21], rot: [0, Math.PI / 2, 0] }, () => { town.row(0, 13, { seed: 6, plain: true, lit: (i) => (gold ? undefined : ({ 4: { group: 1, which: ["down"] as const }, 6: { group: 1, which: ["up"] as const }, 7: { group: 1, which: ["down", "door"] as const }, 10: { group: 1, which: ["down"] as const }, 11: { group: 1, which: ["up2"] as const } } as any)[i]) }); town.lowWall(0, 58.5, 1.5); });
  town.in({ at: [-36, 0.1, -45.5], rot: [0, Math.PI / 2, 0] }, () => { town.row(0, 11, { seed: 15, plain: true, lit: (i) => (gold ? undefined : ({ 1: { group: 1, which: ["down"] as const }, 4: { group: 1, which: ["up"] as const } } as any)[i]) }); town.lowWall(0, 49.5, 1.5); });
  // the side street between them, climbing away
  for (const [x, z] of [[-31.6, 2], [-31.6, -20], [-31.6, -42], [-31.6, -66]]) streetLamp(P, x, z, Math.PI / 2, { h: 6.4, lit: 0, color: "#e9dcc0" });
  // the bus stop: its shelter, the flag, the timetable
  P.in({ at: [-32.1, 0.1, -27.5], rot: [0, Math.PI / 2, 0] }, () => busShelter(P, null, {}, { lit: 2 })); glass.in({ at: [-32.1, 0.1, -27.5], rot: [0, Math.PI / 2, 0] }, () => busShelter(new Bag(T), glass, {}));
  P.box(0.07, 3, 0.07, -31.5, 1.5, -24.6, "#4b5450"); P.box(0.05, 0.62, 0.52, -31.5, 2.9, -24.3, "#d9a12c"); P.box(0.06, 0.2, 0.4, -31.5, 2.92, -24.3, "#22303a");
  // parked along the far kerb: two cars' worth of colour, plain boxes at this distance
  const parked = (z: number, c: string) => P.in({ at: [-30.1, 0, z] }, () => { P.cbox(1.66, 0.62, 4.1, 0.18, 0, 0.6, 0, c, { shade: [0.6, 1.05] }); P.cbox(1.42, 0.52, 2.2, 0.2, 0, 1.13, -0.15, "#2b3438"); P.box(1.3, 0.05, 1.7, 0, 1.4, -0.15, c); for (const s of [-1, 1]) for (const q of [-1.3, 1.3]) P.cyl(0.3, 0.3, 0.18, s * 0.76, 0.3, q, "#191a1b", 10, { rot: [0, 0, Math.PI / 2] }); marks.floor("blob", -30.1, z, 2.6, 5, "#0e0e0e", 0.6); });
  parked(-7.5, "#5b7488"); parked(-13.6, "#8a3b33"); parked(-36, "#a8a79e"); parked(4.6, "#3d5a4a"); parked(-52, "#5a5f66");

  // ── far off: the town going up its hill, a mill chimney, pylons walking away ──
  const far = gold ? "#a77c6a" : "#8b9694";
  for (const [x, y, k] of [[-68, 3, 0.05], [-92, 9, 0.35], [-122, 16, 0.6]]) for (let z = 40; z > -150; z -= 33) { const c = mixHex(gold ? "#7d5548" : "#67706f", far, k), L = 29; P.quad([x, y, z], [x, y, z - L], [x, y + 5, z - L], [x, y + 5, z], c); P.quad([x + 0.4, y + 5, z], [x + 0.4, y + 5, z - L], [x - 4, y + 7.8, z - L], [x - 4, y + 7.8, z], tone(c, -0.18)); for (let i = 0; i < 5; i++) P.box(1.1, 1.9, 0.8, x - 4, y + 8.4, z - 3 - i * 5.8, tone(c, -0.1)); P.quad([x + 1, -4, z + 4], [x + 1, -4, z - L - 4], [x + 1, y + 0.6, z - L - 4], [x + 1, y + 0.6, z + 4], mixHex(gold ? "#6f6040" : "#62705f", far, k)); }
  P.cyl(1.3, 2.3, 34, -112, 28, -64, mixHex(gold ? "#8a5a48" : "#6d6f6e", far, 0.45), 12); P.cyl(1.6, 1.6, 0.9, -112, 43.5, -64, far, 12);
  { const pc = gold ? "#8d6c64" : "#7d8887", py = [{ x: -78, z: 22, h: 30, yaw: 1.2 }, { x: -86, z: -26, h: 33, yaw: 1.35 }, { x: -104, z: -84, h: 36, yaw: 1.5 }]; for (const p of py) pylon(P, p.x, p.z, p.h, p.yaw, pc); wires(P, py[0], py[1], pc); wires(P, py[1], py[2], pc); }

  { const c0 = mixHex(gold ? "#96705f" : "#7a8584", far, 0.35); for (const [x, z, w, h, yaw] of [[104, -34, 22, 27, 0.35], [118, -3, 20, 33, 0.2], [96, 24, 24, 24, -0.15]] as number[][]) P.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => { P.box(11, h, w, 0, h / 2, 0, c0); for (let y = 2.4; y < h - 1; y += 2.7) P.box(0.3, 1.1, w - 1.2, -5.5, y, 0, tone(c0, -0.14)); P.box(4, 2.6, 6, 0, h + 1.2, 0, tone(c0, -0.08)); }); }

  // ── the old car by the gate, and the new one ──
  const cAt = REC.carAt, cYaw = REC.carYaw, old = S.vehicle(oldHatch(T, kit), cAt, cYaw), b2 = S.vehicle(bigCar(T, kit, "black"), REC.car2At, REC.car2Yaw);
  const halo = S.glows(12), beam = S.beams([0, 1].map((i) => ({ at: out(old.heads[i], cAt, cYaw), dir: out([0, -0.05, 1], [0, 0, 0], cYaw), len: 7.5, r0: 0.09, r1: 1.15, color: "#ffeec4", k: 0 })));
  const heads = old.heads.map((h) => halo.add(out(h, cAt, cYaw), 0.62, "#ffe9b8", 0)), tails = old.tails.map((h) => halo.add(out(h, cAt, cYaw), 0.4, "#ff4a30", 0));
  marks.floor("blob", cAt[0], cAt[2], 2.3, 4.3, "#0c0b0a", 0.8, cYaw); 
  let blob2: any = null; { const d = new Decals(T); d.floor("blob", REC.car2At[0], REC.car2At[2], 2.6, 5.2, "#0c0b0a", 0.85, REC.car2Yaw); blob2 = d.mesh(); S.add(blob2); S.keep(d); }
  // tyre marks from the gate to where he always parks
  marks.line("tyre", -22.6, -5.2, -18.2, -3.9, 0.17, "#1a1613", 0.5); marks.line("tyre", -22.6, -3.8, -18.4, -2.6, 0.17, "#1a1613", 0.5);
  const carOn = () => S.value("car") > 0.5, relamp = () => { const k = carOn() ? S.value("lamps") : 0; old.set("lamps", k); heads.forEach((h) => (h.k = k * 0.85)); tails.forEach((h) => (h.k = k * 0.4)); beam.k[0] = beam.k[1] = k * (gold ? 0.05 : 0.11); old.heads.forEach((h, i) => ground.lamp(i, out(h, cAt, cYaw), 0.1, "#ffe6b4", k * (gold ? 0.3 : 0.75))); halo.flush(); };
  S.switch("car", 1, (v) => { old.group.visible = v > 0.5; relamp(); });
  S.switch("lamps", gold ? 0 : 1, relamp);
  S.switch("wipers", 1, (v) => old.set("wipers", v)); S.switch("driver", gold ? 0 : 1, (v) => old.set("driver", v)); old.set("wet", gold ? 0 : 0.85); old.set("inside", gold ? 0 : 0.42);
  S.switch("car2", gold ? 1 : 0, (v) => { b2.group.visible = v > 0.5; blob2.visible = v > 0.5; });
  S.lit.value[1] = 1.15 * lampOn; S.lit.value[2] = gold ? 0 : 0.35;

  // ── ten of them, a ball, and a dog that is nobody's ──
  const N = 10, squad = new Limbs(T, kit, footballer(T), N, ["#33406a", "#7c2531"]); S.add(squad.mesh); S.keep(squad);
  const mans = Array.from({ length: N }, (_, i) => { const c = REC.runs[i % REC.runs.length], a = r() * 6.28, q = 2.2 + r() * 2.4; return { loop: new Loop(Array.from({ length: 6 }, (_, k): [number, number] => { const b = a + (k / 6) * Math.PI * 2; return [c[0] + Math.cos(b) * q * (0.8 + r() * 0.7), c[1] + Math.sin(b) * q * (0.7 + r() * 0.6)]; })), v: 1.5 + r() * 1.3, w: 0.5 + r() * 0.5, p: r() * 6.28, off: r() * 30, dir: 1 }; });
  const gone = (m: (typeof mans)[number], t: number) => m.off + m.v * t - ((m.v * 0.72) / m.w) * Math.cos(m.w * t + m.p);
  const pos = (i: number, t: number) => mans[i].loop.at(gone(mans[i], t));
  const shade = S.add(new T.InstancedMesh(S.keep(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), S.keep(new T.MeshBasicMaterial({ map: S.keep(blobTex(T)), transparent: true, depthWrite: false, color: "#1a140e", opacity: 0.5 })), N + 2)); shade.renderOrder = 2; shade.frustumCulled = false; shade.userData.cameraPass = true; S.keep({ dispose: () => shade.dispose() });
  const ball = S.add(new T.Mesh(S.keep(new T.SphereGeometry(0.11, 12, 9)), S.keep(kit.mat("#f1efe6", { rough: 0.6 })))); ball.castShadow = true; ball.userData.cameraPass = true;
  const dog = new Limbs(T, kit, mongrel(T), 1, ["#ffffff"], { lean: 0, bob: 0.02 }); S.add(dog.mesh); S.keep(dog);
  const way = new Loop(REC.dogWay), M4 = new T.Matrix4(), Q = new T.Quaternion(), hide = new T.Matrix4().makeScale(0, 0, 0);
  const flat = (i: number, x: number, z: number, w: number, on: boolean) => shade.setMatrixAt(i, on ? M4.compose(new T.Vector3(x, 0.02, z), Q, new T.Vector3(w, 1, w)) : hide);
  S.switch("players", N); S.switch("reds", 1); S.switch("dog", 1);
  S.onTime((t) => {
    const n = Math.round(S.value("players") === 1 && S.o.options?.players === true ? N : S.value("players")), reds = S.value("reds") > 0.5; let seen = 0; const up: number[] = [];
    for (let i = 0; i < N; i++) { const m = mans[i], on = (reds || i % 2 === 0) && seen < n; if (on) { seen++; up.push(i); } const p = pos(i, t), s = m.v * (1 + 0.72 * Math.sin(m.w * t + m.p)), go = Math.min(1, 0.22 + s / 3.4); squad.set(i, { ...p, gone: gone(m, t), go: on ? go : 0, y: on ? 0 : -30 }, 1.5 + go * 1.1); flat(i, p.x, p.z, 0.85, on); }
    // the ball goes from one man to the next
    ball.visible = up.length > 1;
    if (ball.visible) { const b = 1.7, k = Math.floor(t / b), f = t / b - k, a = pos(up[(k * 3) % up.length], k * b), c = pos(up[((k + 1) * 3) % up.length], (k + 1) * b), e = 1 - Math.pow(1 - f, 1.7), hop = (k % 3 === 0 ? 1.9 : 0.25) * Math.sin(Math.PI * Math.min(1, f * 1.15)); ball.position.set(a.x + (c.x - a.x) * e, 0.11 + Math.max(0, hop), a.z + (c.z - a.z) * e); }
    flat(N, ball.position.x, ball.position.z, 0.34, ball.visible);
    // the dog: a bit of a trot, a stop, a good sniff
    const D = 8.5, c = Math.floor(t / D), f = t / D - c, mv = Math.min(1, f / 0.62), leg = 9.4, ease = mv - Math.sin(mv * Math.PI * 2) / (Math.PI * 2) * 0.55, dg = c * leg + ease * leg + 4, dp = way.at(dg), on = S.value("dog") > 0.5, still = f > 0.62 ? Math.sin(((f - 0.62) / 0.38) * Math.PI) : 0;
    dog.set(0, { ...dp, gone: dg, go: f < 0.62 ? 0.9 * Math.min(1, Math.sin(mv * Math.PI) * 2.4) : 0, head: 0.15 + still * (0.95 + 0.08 * Math.sin(t * 9)), y: on ? 0 : -30 }, 0.86); flat(N + 1, dp.x, dp.z, 0.8, on);
    shade.instanceMatrix.needsUpdate = true;
  });
  if (!gold) S.rain(0.4, { wind: [2.1, -1.1], color: "#e6eeee" });

  S.town(town); S.greens(green); S.decals(marks); S.add(signs.mesh(S)); S.glass(glass, 0.34); S.wire(rails, railCanvas(gold ? "#54483c" : "#3f4d45"));
  void Q; void low;
}
/** A soft round shadow. */
function blobTex(T: any) { const [c, g] = cv(64, 64), l = g.createRadialGradient(32, 32, 0, 32, 32, 31); l.addColorStop(0, "rgba(255,255,255,1)"); l.addColorStop(0.5, "rgba(255,255,255,0.55)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return tex(T, c); }

// ═════════════════════════════════ build one ═════════════════════════════════

const BUILD: Partial<Record<StoryOutId, (S: Stage) => void>> = { rec: buildRec };

export function buildStoryOutSet(T: any, kit: StyleKit, tier: Quality3d, id: StoryOutId, o: SetOpts): BuiltSet {
  const S = new Stage(T, kit, tier, id, o);
  BUILD[id]?.(S);
  return S.done();
}
export type { Put };
