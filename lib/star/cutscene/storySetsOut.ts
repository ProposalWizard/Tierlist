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
import { bigCar, dadsVan, oldHatch, parkedCar, sitter, theBus, type Vehicle } from "./storyVehicles";
import { Town, busShelter, flats, pylon, shop, streetLamp, wheelieBin, wires, type Panes } from "./storyOutTown";
import { Bag, Beams, Decals, Glows, Greens, Limbs, Loop, Mirror, Water, cv, footballer, grassTile, groundMat, hardTile, litBank, maskCanvas, mixHex, mongrel, mudTile, paintMat, panorama, passer, patch, rainField, rand, skyDome, tex, tone, type SkySpec, type Ground, type P3, type PieceOpts, type Put } from "./storyOutKit";
import { REC, STOP, WASH } from "./presets/storyLocationsOut";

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
  /** What the puddles show (Medium and High): give it to groundMat. Low has the painted sky. */
  readonly mirror: Mirror | null; private groundMesh: any = null; private skyMesh: any = null;
  private own: any[] = []; private ups: ((t: number) => void)[] = [];
  private sws = new Map<string, { from: number; to: number; at: number; dur: number; apply?: (v: number) => void; last: number }>();
  calls: Record<string, (o: any) => void> = {};
  constructor(readonly T: any, readonly kit: StyleKit, tier: Quality3d, readonly id: StoryOutId, readonly o: SetOpts) {
    this.G = new T.Group(); this.G.name = `set:${id}`; this.low = tier === "low"; this.mirror = this.low ? null : this.keep(new Mirror(T));
    // the director hands a set its mood's lamps: that is how a place knows its mood
    this.mood = Object.values(MOODS).find((m) => m.lamps === o.lamps)?.id ?? "overcast";
  }
  keep<X>(x: X): X { this.own.push(x); return x; }
  add(...m: any[]) { for (const x of m) if (x) this.G.add(x); return m[0]; }
  onTime(fn: (t: number) => void) { this.ups.push(fn); }
  opt(k: string, d: number | boolean): number { const v = this.o.options?.[k]; const x = v === undefined ? d : v; return typeof x === "boolean" ? (x ? 1 : 0) : Number(x) || 0; }
  /** A switch: its name, where it stands when the scene opens (set.options has the same name), what it does. */
  switch(name: string, d: number | boolean, apply?: (v: number) => void) { const v = this.opt(name, d); this.sws.set(name, { from: v, to: v, at: 0, dur: 0, apply, last: NaN }); }
  value(name: string) { const s = this.sws.get(name); if (!s) return 0; const k = s.dur > 0 ? Math.max(0, Math.min(1, (this.t - s.at) / s.dur)) : 1; return s.from + (s.to - s.from) * k; }
  /** For a call: work a switch from inside the place. */
  sw(name: string) { return (to: number, seconds = 0) => { const s = this.sws.get(name); if (!s) return; s.from = this.value(name); s.to = to; s.at = this.t; s.dur = seconds; }; }
  private later: { at: number; fn: () => void }[] = [];
  /** Do it that many seconds from now. */
  after(seconds: number, fn: () => void) { this.later.push({ at: this.t + seconds, fn }); }
  /** A real lamp (used sparingly: one or two to a place, for a face). */
  keepLight<L>(l: L): L { this.G.add(l); return l; }
  done(): BuiltSet {
    const run = (t: number) => { this.t = t; if (this.later.length) { const due = this.later.filter((x) => x.at <= t); if (due.length) { this.later = this.later.filter((x) => x.at > t); due.forEach((x) => x.fn()); } } for (const [n, s] of Array.from(this.sws)) { const v = this.value(n); if (v !== s.last) { s.last = v; s.apply?.(v); } } for (const u of this.ups) u(t); };
    const self = this, me: OutsideControls = {
      id: this.id,
      get switches() { return Object.fromEntries(Array.from(self.sws.keys()).map((k) => [k, self.value(k)])); },
      set(name, to, seconds = 0) { const s = self.sws.get(name); if (!s) return; const v = typeof to === "boolean" ? (to ? 1 : 0) : to; s.from = self.value(name); s.to = v; s.at = self.t; s.dur = seconds; if (!seconds) run(self.t); },
      call(name, o) { self.calls[name]?.(o ?? {}); },
    };
    this.G.userData.controls = me; live = me; run(0);
    if (this.mirror && this.groundMesh) { this.mirror.on(this.groundMesh, this.skyMesh ?? this.groundMesh); this.groundMesh.userData.groundMirror = this.mirror; }
    return { group: this.G, stadium: null, update: (t) => run(t), dispose: () => { if (live === me) live = null; for (const x of this.own) x?.dispose?.(); } };
  }

  // the pieces most places use
  ground(g: Ground, x0: number, z0: number, x1: number, z1: number) { const b = new Bag(this.T); b.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], "#ffffff"); const m = this.groundMesh = this.add(b.mesh(g.mat, { cast: false, pass: true, name: "ground" })); this.keep(m.geometry); this.keep(g); return m; }
  bag(b: Bag, o: { pass?: boolean; cast?: boolean; name?: string } = {}) { if (b.empty) return null; const m = this.keep(paintMat(this.kit, this.lit)), me = this.add(b.mesh(m, { pass: true, name: "paint", ...o })); this.keep(me.geometry); return me; }
  glass(b: Bag, opacity = 0.3) { if (b.empty) return null; const m = this.keep(paintMat(this.kit, this.lit, { transparent: true, opacity, side: this.T.DoubleSide })); m.depthWrite = false; const me = this.add(b.mesh(m, { cast: false, receive: false, pass: true, order: 3, name: "glass" })); this.keep(me.geometry); return me; }
  /** Railings and wire: a see-through picture on flat panels. */
  wire(b: Bag, c: HTMLCanvasElement, o: { move?: any; order?: number } = {}) { if (b.empty) return null; const t = this.keep(tex(this.T, c, { repeat: true, aniso: 8 })), m = this.keep(paintMat(this.kit, this.lit, { map: t, transparent: true, side: this.T.DoubleSide, card: true, move: o.move })); m.depthWrite = false; const me = this.add(b.mesh(m, { cast: false, receive: false, pass: true, order: o.order ?? 2, name: "wire" })); this.keep(me.geometry); return me; }
  town(t: Town) { for (const m of t.meshes(this.lit, { pass: true })) this.add(m); this.keep(t); }
  decals(d: Decals) { const m = d.mesh(); this.add(m); this.keep(d); return m; }
  greens(g: Greens) { for (const m of g.meshes(this.lit)) this.add(m); this.keep(g); }
  glows(room = 24) { const g = this.keep(new Glows(this.T, room)); this.add(g.mesh); return g; }
  sky(s: SkySpec) { const d = this.keep(skyDome(this.T, s)); this.skyMesh = this.add(d.mesh); this.onTime((t) => d.update(t)); return d; }
  beams(l: ConstructorParameters<typeof Beams>[1]) { const b = this.keep(new Beams(this.T, l)); this.add(b.mesh); return b; }
  rain(k: number, o: { wind?: [number, number]; color?: string } = {}) { const r = this.keep(rainField(this.T, this.low, { k, ...o })); this.add(r.group); this.onTime((t) => r.update(t)); return r; }
  vehicle(v: Vehicle, at: P3, yaw: number) { v.group.position.set(...at); v.group.rotation.y = yaw; this.add(v.group); this.keep(v); this.onTime((t) => { if (v.group.visible) v.update(t); }); return v; }
}

/** The sky of each mood: every place outside has the same weather. */
const SKIES: Record<string, SkySpec> = {
  "rain-day": { top: "#76868d", mid: "#98a5a5", low: "#b3beb9", dark: "#76868e", light: "#b2bebb", cover: 1.12, solid: 0.92, sun: [0.42, 0.78, 0.46], drift: 0.012 },
  overcast: { top: "#8496a3", mid: "#a3b0b7", low: "#c3cccc", dark: "#8395a1", light: "#c6d0d1", cover: 1.02, solid: 0.95, sun: [0.3, 0.7, -0.6], drift: 0.008 },
  "golden-hour": { top: "#53739f", mid: "#c79a8c", low: "#ffd08c", dark: "#8d6a72", light: "#ffc188", cover: 0.62, solid: 0.9, sun: [0.42, 0.16, -0.89], glow: "#ffb765", glowK: 0.55 },
  day: { top: "#4b83bd", mid: "#97c0de", low: "#dfecf0", dark: "#b4c6d3", light: "#ffffff", cover: 0.55, solid: 0.95, sun: [0.45, 0.72, 0.52] },
  dawn: { top: "#5f79ab", mid: "#d8a79f", low: "#ffd9b4", dark: "#8c7d92", light: "#f9c3a8", cover: 0.66, solid: 0.85, sun: [0.42, 0.16, -0.89], glow: "#ffc48a", glowK: 0.4 },
  /** Night with rain in it: no stars, low cloud with the town's lamps on its underside. */
  "rain-night": { top: "#0b1020", mid: "#161c30", low: "#2c2a3a", dark: "#101526", light: "#2b2c42", cover: 1.12, solid: 0.92, sun: [-0.3, 0.85, 0.25], town: "#8a5328", townK: 0.62, drift: 0.01 },
  "street-night": { top: "#070c1c", mid: "#101a34", low: "#26304c", dark: "#141b30", light: "#2c3654", cover: 0.72, solid: 0.8, sun: [-0.3, 0.85, 0.25], town: "#7a4a24", townK: 0.55, stars: 0.5 },
};
/** What a puddle mirrors, painted: cloud, and a row of roofs from one direction to another (degrees, +x towards +z). */
type Sheet = { g: CanvasRenderingContext2D; X: (deg: number) => number; Y: (slope: number) => number };
const mirrorCloud = ({ g }: Sheet, r: () => number, dark: string, light: string, k = 0.32) => { for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 96, q = 14 + r() * 44, l = g.createRadialGradient(x, y, 0, x, y, q), c = i % 2 ? dark : light; l.addColorStop(0, `rgba(${c},${k})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.save(); g.translate(x, y); g.scale(1, 0.34); g.translate(-x, -y); g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } };
/** Paint it small and draw it up: everything in a puddle is soft. `k` how strongly it shows. */
const smear = ({ g, X, Y }: Sheet, k: number, draw: (q: Sheet) => void) => { const [c, h] = cv(128, 32); h.setTransform(0.25, 0, 0, 0.25, 0, 0); draw({ g: h, X, Y }); g.save(); g.globalAlpha = k; g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, 128, 32, 0, 0, 512, 128); g.restore(); };
const mirrorRoofs = (q: Sheet, d0: number, d1: number, houses: string, k = 0.6, pane = "rgba(240,232,206,0.9)") => smear(q, k, ({ g, X, Y }) => { for (let d = d0, i = 0; d < d1; d += 5, i++) { g.fillStyle = i % 4 === 3 ? mixHex(houses, "#b8a58c", 0.5) : houses; g.fillRect(X(d) - 0.5, Y(0.19), 8.2, 128); g.fillStyle = tone(houses, -0.18); g.beginPath(); g.moveTo(X(d) - 1, Y(0.19)); g.lineTo(X(d) + 1, Y(0.27)); g.lineTo(X(d) + 8, Y(0.27)); g.lineTo(X(d) + 9, Y(0.19)); g.fill(); g.fillStyle = pane; if (i % 2) g.fillRect(X(d) + 1, Y(0.15), 4, 6); g.fillRect(X(d) + 2, Y(0.07), 4, 6); } });
/** Hedges and trees a long way off. */
const mirrorTrees = (q: Sheet, r: () => number, d0: number, d1: number, c: string, k = 0.6) => smear(q, k, ({ g, X, Y }) => { g.fillStyle = c; for (let d = d0; d < d1; d += 4) g.fillRect(X(d), Y(0.04 + r() * 0.075), 7, 128); });

/** A point in a vehicle's own frame, out in the place. */
const out = (p: P3, at: P3, yaw: number): P3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [at[0] + p[0] * c + p[2] * s, at[1] + p[1], at[2] - p[0] * s + p[2] * c]; };

/**
 * A car with somewhere to go. Switch `car`: 0 not here yet, 1 stood in its place, 2 gone; over seconds it drives there.
 * Its shadow, its lamps' halos and (where the ground has slots for them) its lamps on the wet road go with it.
 * Switches: car, lamps, horn, wipers, window. Call: horn.
 */
function traffic(S: Stage, v: Vehicle | null, o: { in: [number, number][]; out: [number, number][]; start?: number; lamps?: number; wipers?: number; shade?: [number, number]; back?: boolean; halo?: number; ground?: Ground; slots?: [number, number]; streak?: number }) {
  const { T } = S, curve = (p: [number, number][]) => new T.CatmullRomCurve3(p.map(([x, z]) => new T.Vector3(x, 0, z))), cin = curve(o.in), cout = curve(o.out), halo = S.glows(6), H = (v?.heads ?? []).map(() => halo.add([0, -20, 0], o.halo ?? 0.6, "#ffe9b8", 0));
  const sh = new Decals(T); sh.floor("blob", 0, 0, ...(o.shade ?? [2.6, 5.2]) as [number, number], "#0b0c0d", 0.85); const sm = sh.mesh(); S.add(sm); S.keep(sh); if (v) S.vehicle(v, [0, 0, 0], 0);
  const place = () => {
    if (!v) { sm.visible = false; return; }
    const at = S.value("car"), on = at > 0.004 && at < 1.996; v.group.visible = sm.visible = on; const l = on ? Math.max(S.value("lamps"), S.value("horn")) : 0;
    if (on) {
      const c = at <= 1 ? cin : cout, k = Math.min(1, at <= 1 ? 1 - Math.pow(1 - at, 2.1) : Math.pow(at - 1, 1.7)), p = c.getPointAt(k), d = c.getTangentAt(k), yaw = Math.atan2(d.x, d.z) + (o.back ? Math.PI : 0);
      v.group.position.copy(p); v.group.rotation.y = yaw; sm.position.copy(p); sm.rotation.y = yaw; v.set("lamps", l); H.forEach((h, i) => { h.at = out(v.heads[i], [p.x, 0, p.z], yaw); });
    }
    H.forEach((h) => (h.k = l * 0.7)); halo.flush(); if (o.ground && o.slots) o.slots.forEach((s, i) => o.ground!.lamp(s, on ? H[i].at : [0, 1, 0], 0.08, "#ffedc4", (o.streak ?? 0.5) * l));
  };
  S.switch("horn", 0, place); S.switch("lamps", o.lamps ?? 0, place); S.switch("car", o.start ?? 1, place);
  if (v) { S.switch("wipers", o.wipers ?? 0, (k) => v.set("wipers", k)); S.switch("window", 0, (k) => v.set("window", k)); }
  S.calls.horn = () => { const c = S.sw("horn"); c(1, 0); S.after(0.35, () => c(0, 0.15)); S.after(0.6, () => c(1, 0)); S.after(1.3, () => c(0, 0.15)); };
}

/**
 * People going by, a long way off: each walks his line from end to end, is gone for a while, and comes round again. One
 * look to a call (one draw): coats of different colours, hoods up or an umbrella each if it is raining.
 */
function passers(S: Stage, look: Parameters<typeof passer>[1], ways: { from: [number, number]; to: [number, number]; v?: number; wait?: number; off?: number; coat: string; size?: number }[]) {
  const { T, kit } = S, people = new Limbs(T, kit, passer(T, look), ways.length, ways.map((w) => w.coat), { lean: 0.03, bob: 0.018 }), d = new Decals(T); S.add(people.mesh); S.keep(people); void d;
  S.onTime((t) => ways.forEach((w, i) => {
    const L = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]), v = w.v ?? 1.25, T0 = L / v, round = T0 + (w.wait ?? 6), k = (((t + (w.off ?? 0)) % round) + round) % round, on = k < T0, gone = k * v;
    people.set(i, { x: w.from[0] + ((w.to[0] - w.from[0]) * gone) / L, z: w.from[1] + ((w.to[1] - w.from[1]) * gone) / L, yaw: Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]), gone, go: on ? 1 : 0, y: on ? 0 : -30 }, 1.32, w.size ?? 1);
  }));
  return people;
}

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

  S.sky(SKIES[gold ? "golden-hour" : "rain-day"]);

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
      pool(-0.8, 2.95, 1.1, 0.5, k, 0.08); pool(-1.85, 2.85, 0.72, 0.32, k, -0.15); pool(-2.95, 3.12, 0.7, 0.24, k * 0.95); pool(-4.3, 2.9, 1.2, 0.44, k); pool(0.42, 2.36, 0.34, 0.2, k * 0.95); pool(-1.5, 2.16, 0.32, 0.16, k * 0.9);
      pool(-7.9, 3.1, 1.4, 0.4, k); pool(-15.4, 1.5, 1.4, 0.7, k, 0.4); pool(-16.6, -2.7, 1.3, 0.9, k); pool(-20.9, -0.4, 0.9, 1.3, k); for (let z = -42; z < 12; z += 6) pool(-24.9, z + r() * 4, 0.35, 1.8 + r(), k);
    },
    c(g, X, Z, M) {
      g.fillStyle = "#fff"; g.fillRect(0, 0, X(-22.75), 400);
      // the way in, the standing by the gate, the path along the touchline
      g.beginPath(); g.moveTo(X(-23), Z(-9.2)); g.lineTo(X(-17.6), Z(-8.6)); g.quadraticCurveTo(X(-16.6), Z(-3), X(-15), Z(0.4)); g.quadraticCurveTo(X(-13), Z(1.9), X(-9), Z(1.95)); g.lineTo(X(22), Z(1.95)); g.lineTo(X(22), Z(3.75)); g.lineTo(X(-16), Z(3.75)); g.quadraticCurveTo(X(-22), Z(3.4), X(-23), Z(0.4)); g.fill(); void M;
    },
  });
  const env = gold
    ? panorama([[0, "#ffe0a6"], [0.3, "#f4b682"], [0.52, "#c2949a"], [1, "#6480b4"]], (g, X, Y) => sky(g, X, Y, "#7c3f34", "#4c4238"))
    : panorama([[0, "#d3dcd6"], [0.34, "#b0bcbb"], [0.55, "#82929a"], [1, "#5b6b75"]], (g, X, Y) => sky(g, X, Y, "#7d4f43", "#4f5a4e"));
  function sky(g: CanvasRenderingContext2D, X: (d: number) => number, Y: (s: number) => number, houses: string, trees: string) {
    const q: Sheet = { g, X, Y }; mirrorCloud(q, r, gold ? "150,104,104" : "84,97,104", gold ? "255,196,138" : "206,214,210"); mirrorRoofs(q, 118, 246, houses, gold ? 0.62 : 0.56); mirrorTrees(q, r, 246, 470, trees);
    // the bare trees by the road, only as smudges
    smear(q, 0.4, ({ g: h }) => { h.strokeStyle = trees; h.lineWidth = 3; for (const d of [128, 158, 206, 232, 300]) { const x = X(d); h.beginPath(); h.moveTo(x, 128); h.lineTo(x, Y(0.3)); for (let i = 0; i < 9; i++) { h.moveTo(x, Y(0.14 + i * 0.02)); h.lineTo(x + (i % 2 ? 1 : -1) * (12 - i), Y(0.22 + i * 0.012)); } h.stroke(); } });
  }
  const ground = groundMat(T, kit, { rect, mask, a: grassTile(3, gold ? "#54723a" : "#4c5a37", gold ? { sat: 0.95, hue: 22, light: 0.94 } : { sat: 0.72, light: 0.84 }), b: mudTile(9, gold ? "#66492f" : "#4f3f31"), c: hardTile("#54575a", { cracks: 5, stains: 30 }), scale: [0.46, 0.3, 0.27], env, mirror: S.mirror, silt: { color: gold ? "#5b4530" : "#4b4034", k: 0.75 }, rain: gold ? 0 : 1, wet: gold ? 0.3 : 0.85, ragged: 0.55, lamps: 2 });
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
  // what the wind has put on the water at your feet
  for (const [x, z, q, a] of gold ? [[-1.5, 3.2, 0.36, 1.1], [-0.25, 2.62, 0.3, 4.0]] : [[-0.45, 2.78, 0.42, 0.4], [-1.55, 3.16, 0.46, 2.2], [-0.05, 3.24, 0.36, 4.1], [-1.2, 2.66, 0.3, 5.2], [-3.9, 2.72, 0.42, 1.3], [-4.9, 3.05, 0.4, 3.6]]) green.leaves(x, z, q, a, 0.016);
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
  // parked along the far kerb
  const parked = (z: number, c: string, kind: "hatch" | "saloon" | "big" | "van" = "hatch", yaw = 0) => { parkedCar(T, P, { at: [-30.1, 0, z], rot: [0, yaw, 0] }, kind, c); marks.floor("blob", -30.1, z, 2.6, 5.4, "#0e0e0e", 0.6); };
  parked(-7.5, "#5b7488"); parked(-13.6, "#8a3b33", "saloon", Math.PI); parked(-36, "#a8a79e", "big"); parked(4.6, "#3d5a4a", "hatch", Math.PI); parked(-52, "#d9d7cf", "van");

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
  S.switch("wipers", 1, (v) => old.set("wipers", v)); S.switch("driver", gold ? 0 : 1, (v) => old.set("driver", v)); old.set("wet", gold ? 0 : 0.85); old.set("inside", gold ? 0.1 : 0.24);
  S.switch("car2", gold ? 1 : 0, (v) => { b2.group.visible = v > 0.5; blob2.visible = v > 0.5; });
  S.lit.value[1] = 1.15 * lampOn; S.lit.value[2] = gold ? 0 : 0.35;

  // ── ten of them, a ball, and a dog that is nobody's ──
  const N = 10, squad = new Limbs(T, kit, footballer(T), N, ["#33406a", "#7c2531"]); S.add(squad.mesh); S.keep(squad);
  const mans = Array.from({ length: N }, (_, i) => { const c = REC.runs[i % REC.runs.length], a = r() * 6.28, q = 2.2 + r() * 2.4; return { loop: new Loop(Array.from({ length: 6 }, (_, k): [number, number] => { const b = a + (k / 6) * Math.PI * 2; return [c[0] + Math.cos(b) * q * (0.8 + r() * 0.7), c[1] + Math.sin(b) * q * (0.7 + r() * 0.6)]; })), v: 1.5 + r() * 1.3, w: 0.5 + r() * 0.5, p: r() * 6.28, off: r() * 30, dir: 1 }; });
  const gone = (m: (typeof mans)[number], t: number) => m.off + m.v * t - ((m.v * 0.72) / m.w) * Math.cos(m.w * t + m.p);
  // calls.room({ move }): story mode puts a man's whole loop, or the dog's, down somewhere else on a cut, so nobody runs through the picture (storyMode/room.ts); null leaves him out
  type Put = [number, number] | null; const put: Put[] = mans.map(() => [0, 0]); let dogPut: Put = [0, 0];
  const round = (l: Loop) => Array.from({ length: 28 }, (_, k): [number, number] => { const p = l.at((k / 28) * l.len); return [p.x, p.z]; });
  S.calls.room = (q: { move: (loop: [number, number][], was: Put) => Put }) => { mans.forEach((m, i) => { put[i] = q.move(round(m.loop), put[i]); }); dogPut = q.move(round(way), dogPut); };
  const moved = <P extends { x: number; z: number }>(p: P, o: Put): P => (o && (o[0] || o[1]) ? { ...p, x: p.x + o[0], z: p.z + o[1] } : p);
  const pos = (i: number, t: number) => moved(mans[i].loop.at(gone(mans[i], t)), put[i]);
  const shade = S.add(new T.InstancedMesh(S.keep(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), S.keep(new T.MeshBasicMaterial({ map: S.keep(blobTex(T)), transparent: true, depthWrite: false, color: "#1a140e", opacity: 0.5 })), N + 2)); shade.renderOrder = 2; shade.frustumCulled = false; shade.userData.cameraPass = true; S.keep({ dispose: () => shade.dispose() });
  const ball = S.add(new T.Mesh(S.keep(new T.SphereGeometry(0.11, 12, 9)), S.keep(kit.mat("#f1efe6", { rough: 0.6 })))); ball.castShadow = true; ball.userData.cameraPass = true;
  const dog = new Limbs(T, kit, mongrel(T), 1, ["#ffffff"], { lean: 0, bob: 0.02 }); S.add(dog.mesh); S.keep(dog);
  const way = new Loop(REC.dogWay), M4 = new T.Matrix4(), Q = new T.Quaternion(), hide = new T.Matrix4().makeScale(0, 0, 0);
  const flat = (i: number, x: number, z: number, w: number, on: boolean) => shade.setMatrixAt(i, on ? M4.compose(new T.Vector3(x, 0.02, z), Q, new T.Vector3(w, 1, w)) : hide);
  S.switch("players", N); S.switch("reds", 1); S.switch("dog", 1);
  S.onTime((t) => {
    const n = Math.round(S.value("players") === 1 && S.o.options?.players === true ? N : S.value("players")), reds = S.value("reds") > 0.5; let seen = 0; const up: number[] = [];
    for (let i = 0; i < N; i++) { const m = mans[i], on = (reds || i % 2 === 0) && seen < n && !!put[i]; if (on) { seen++; up.push(i); } const p = pos(i, t), s = m.v * (1 + 0.72 * Math.sin(m.w * t + m.p)), go = Math.min(1, 0.22 + s / 3.4); squad.set(i, { ...p, gone: gone(m, t), go: on ? go : 0, y: on ? 0 : -30 }, 1.5 + go * 1.1); flat(i, p.x, p.z, 0.85, on); }
    // the ball goes from one man to the next
    ball.visible = up.length > 1;
    if (ball.visible) { const b = 1.7, k = Math.floor(t / b), f = t / b - k, a = pos(up[(k * 3) % up.length], k * b), c = pos(up[((k + 1) * 3) % up.length], (k + 1) * b), e = 1 - Math.pow(1 - f, 1.7), hop = (k % 3 === 0 ? 1.9 : 0.25) * Math.sin(Math.PI * Math.min(1, f * 1.15)); ball.position.set(a.x + (c.x - a.x) * e, 0.11 + Math.max(0, hop), a.z + (c.z - a.z) * e); }
    flat(N, ball.position.x, ball.position.z, 0.34, ball.visible);
    // the dog: a bit of a trot, a stop, a good sniff
    const D = 8.5, c = Math.floor(t / D), f = t / D - c, mv = Math.min(1, f / 0.62), leg = 9.4, ease = mv - Math.sin(mv * Math.PI * 2) / (Math.PI * 2) * 0.55, dg = c * leg + ease * leg + 4, dp = moved(way.at(dg), dogPut), on = S.value("dog") > 0.5 && !!dogPut, still = f > 0.62 ? Math.sin(((f - 0.62) / 0.38) * Math.PI) : 0;
    dog.set(0, { ...dp, gone: dg, go: f < 0.62 ? 0.9 * Math.min(1, Math.sin(mv * Math.PI) * 2.4) : 0, head: 0.15 + still * (0.95 + 0.08 * Math.sin(t * 9)), y: on ? 0 : -30 }, 0.86); flat(N + 1, dp.x, dp.z, 0.8, on);
    shade.instanceMatrix.needsUpdate = true;
  });
  if (!gold) S.rain(0.4, { wind: [2.1, -1.1], color: "#e6eeee" });

  S.town(town); S.greens(green); S.decals(marks); S.add(signs.mesh(S)); S.glass(glass, 0.34); S.wire(rails, railCanvas(gold ? "#54483c" : "#3f4d45"));
  void Q; void low;
}
/** A soft round shadow. */
function blobTex(T: any) { const [c, g] = cv(64, 64), l = g.createRadialGradient(32, 32, 0, 32, 32, 31); l.addColorStop(0, "rgba(255,255,255,1)"); l.addColorStop(0.5, "rgba(255,255,255,0.55)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, 64, 64); return tex(T, c); }

// ═════════════════════════════════ 2. BAZ'S HAND CAR WASH ═════════════════════════════════
/** A telly's two pictures side by side: the football, and somebody in amber at a table with a microphone. */
function tellyCanvas(): HTMLCanvasElement {
  const [c, g] = cv(256, 80), r = rand(17);
  g.fillStyle = "#3f7d44"; g.fillRect(0, 0, 128, 80); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#47894b" : "#3a7440"; g.fillRect(i * 22, 14, 22, 66); }
  g.fillStyle = "#26303c"; g.fillRect(0, 0, 128, 14); for (let i = 0; i < 90; i++) { g.fillStyle = ["#c33", "#e9a32c", "#d8d8d2", "#345"][Math.floor(r() * 4)]; g.fillRect(r() * 128, r() * 13, 2, 2); }
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 1.4; g.strokeRect(84, 24, 60, 44); g.beginPath(); g.arc(84, 46, 9, Math.PI / 2, -Math.PI / 2); g.stroke();
  for (let i = 0; i < 11; i++) { const x = 14 + r() * 100, y = 24 + r() * 46; g.fillStyle = i % 2 ? "#e9a32c" : "#c8322b"; g.fillRect(x, y, 3.4, 5); g.fillStyle = i % 2 ? "#15161a" : "#eee"; g.fillRect(x, y + 5, 3.4, 3); g.fillStyle = "#c99272"; g.fillRect(x + 0.6, y - 2.6, 2.4, 2.6); }
  g.fillStyle = "rgba(10,14,24,0.85)"; g.fillRect(5, 4, 46, 9); g.fillStyle = "#fff"; g.font = "700 7px Arial, sans-serif"; g.fillText("KIN 0  1 STA", 7, 11);
  // the interview: a board of nobody's names, a lad with messy dark hair, a table, a microphone
  g.fillStyle = "#22324c"; g.fillRect(128, 0, 128, 80); for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) { g.fillStyle = (x + y) % 2 ? "#e9a32c" : "#dfe4ea"; g.fillRect(132 + x * 19 + (y % 2) * 6, 4 + y * 13, 10, 4); }
  g.fillStyle = "#e9a32c"; g.beginPath(); g.moveTo(162, 66); g.quadraticCurveTo(164, 45, 182, 43); g.lineTo(202, 43); g.quadraticCurveTo(220, 45, 222, 66); g.fill(); g.fillStyle = "#c99272"; g.fillRect(186, 36, 12, 10); g.beginPath(); g.ellipse(192, 27, 10.5, 13, 0, 0, 7); g.fill(); g.fillStyle = "#33241b"; g.beginPath(); g.ellipse(192, 17, 12, 7, 0, 0, 7); g.fill(); for (let i = 0; i < 7; i++) g.fillRect(181 + i * 3.2, 8 + r() * 5, 2.6, 8);
  g.fillStyle = "#2a1d16"; g.fillRect(187, 26, 2.4, 2); g.fillRect(195, 26, 2.4, 2); g.fillRect(189, 33, 6, 1.4); g.fillStyle = "#3a2f28"; g.fillRect(128, 66, 128, 14); g.strokeStyle = "#111"; g.lineWidth = 2; g.beginPath(); g.moveTo(206, 70); g.lineTo(200, 54); g.stroke(); g.fillStyle = "#15161a"; g.fillRect(196, 48, 7, 8);
  return c;
}

/**
 * An old petrol station's roof on two posts, a yellow price board, a hut with a telly. Two bays: Dad's van on the
 * left, somebody else's car on the right; cars come in at the back and stand nose to the road.
 *
 * Options and switches: van (1), dirt (the van's, 1..0), other ("white" with a man in it, "hatch", "old" = Len's,
 * "blue" = your new one, "none"), car (the other one: 0 not here yet, 1 in its bay, 2 gone: set("car", 1, 5) drives it
 * in), hoseAt ("bucket", "bay" on his foot at `bay`, "hut" on his foot at `hut`), hose (how hard it runs), telly, show
 * ("match" | "press"), baz (in the hut with his paper), bag (the freezer bag pegged by the till), lamps, wipers,
 * window (the other car's). Calls: horn (its lamps), hose { at, dir } (hold it: every frame if you like).
 */
function buildWash(S: Stage) {
  const { T, kit } = S, gold = S.mood === "golden-hour", day = S.mood === "day", grey = !gold && !day, r = rand(73), word = (k: string, d: string) => String(S.o.options?.[k] ?? d);
  const panes: Panes = gold ? { low: "#3c3a44", high: "#f0b27a", room: "#ffd79a", net: "#c79a78" } : day ? { low: "#30414c", high: "#b9d4e6", room: "#ffdca8", net: "#dfe6e4" } : { low: "#2c363c", high: "#aab7bc", room: "#ffbf6e", net: "#b9c0bb" };
  const town = new Town(T, kit, panes), P = town.paint, roof = new Bag(T), marks = new Decals(T), signs = new Signs(T), glass = new Bag(T), green = new Greens(T, kit, gold || day ? 0 : 0.1);
  const { hut: H, vanAt, carAt } = WASH, TUBE = 1, ROOM = 2, SET = 3;
  S.sky(SKIES[S.mood] ?? SKIES.overcast);

  // ── the ground: wet concrete slabs, the road, the lane behind ──
  const rect: [number, number, number, number] = [-16, -14, 34, 30];
  const mask = maskCanvas(rect, 512, 452, {
    b(g, X, Z, M) { const oil = (x: number, z: number, a: number, b: number, v = 0.8) => patch(g, X(x), Z(z), a * M, b * M, v, 0.3); oil(-2.3, -0.4, 1.5, 2.9, 0.5); oil(2.4, -0.5, 1.4, 2.7, 0.5); oil(-2.2, -2.4, 0.9, 0.7); oil(2.5, 1.6, 0.8, 0.6); oil(5.8, 2.4, 1.2, 0.9, 0.7); oil(-5.9, 4.6, 1.6, 1.0, 0.6); },
    water(g, X, Z, M) {
      const pool = (x: number, z: number, a: number, b: number, v = 0.95, turn = 0) => patch(g, X(x), Z(z), a * M * 1.35, b * M * 1.35, v, 0.45, turn);
      pool(-1.5, 4.5, 1.9, 0.62, 1, 0.1); pool(-3.3, 5.7, 1.1, 0.5, 1, -0.3); pool(0.5, 5.9, 1.5, 0.7, 1, 0.15); pool(-0.8, 7.2, 1.7, 0.55, 0.95, -0.12); pool(2.2, 3.4, 1.2, 0.8, 1, 0.3); pool(4.3, 4.6, 1.3, 0.5, 0.95); pool(-3.6, 2.2, 0.6, 1.2, 0.95); pool(1.0, -3.8, 1.3, 0.4, 0.95); pool(3.9, -1.0, 0.45, 1.6, 0.95); pool(-4.6, -0.8, 0.5, 1.5, 0.9); pool(5.7, -7.2, 1.1, 0.9, 0.95); pool(-6.4, 6.9, 1.4, 0.6, 0.9); pool(6.6, 6.6, 1.5, 0.5, 0.9);
    },
    c(g, X, Z) { g.fillStyle = "#fff"; g.fillRect(X(-8.4), Z(-9), X(8.6) - X(-8.4), Z(10.9) - Z(-9)); g.fillRect(0, Z(9), 600, Z(10.9) - Z(9)); },
  });
  const env = panorama(gold ? [[0, "#ffe0a6"], [0.3, "#f4b682"], [0.52, "#c2949a"], [1, "#6480b4"]] : day ? [[0, "#eef5f4"], [0.34, "#bcd7e8"], [0.6, "#86b2d8"], [1, "#4b83bd"]] : [[0, "#dfe4e3"], [0.34, "#bcc6ca"], [0.55, "#93a1aa"], [1, "#6d7c88"]], (g, X, Y) => {
    const q: Sheet = { g, X, Y }; mirrorCloud(q, r, gold ? "150,104,104" : day ? "190,210,226" : "104,118,130", gold ? "255,196,138" : "236,240,240"); mirrorRoofs(q, 196, 344, "#7d4f43");
    // the roof over the bays, its lights, and the yellow board: upside down in every puddle in front of it
    g.fillStyle = gold ? "#5e4540" : "#59646a"; g.fillRect(X(236), Y(0.62), X(312) - X(236), Y(0.36) - Y(0.62)); g.fillStyle = gold ? "#d9b98e" : "#c9d2d0"; g.fillRect(X(236), Y(0.75), X(312) - X(236), Y(0.62) - Y(0.75)); g.fillStyle = "#eef6f4"; for (const d of [246, 262, 278, 294]) g.fillRect(X(d), Y(0.5), 12, 3); g.fillStyle = "#f2bb22"; g.fillRect(X(262), Y(0.44), X(284) - X(262), Y(0.24) - Y(0.44));
  });
  const slab = gold ? "#8f867a" : day ? "#a19d94" : "#87878a";
  const ground = groundMat(T, kit, { rect, mask, a: hardTile("#4d5053", { cracks: 4, stains: 30 }), b: hardTile("#4a4947", { cracks: 1, stains: 40, seed: 5 }), c: hardTile(slab, { joints: 2, cracks: 5, stains: 46, grit: 0.7, seed: 8 }), scale: [0.27, 0.4, 0.2], env, mirror: S.mirror, silt: { color: "#6b645a", k: 0.35 }, rain: 0, wet: grey ? 0.9 : 0.6, ragged: 0.06, lamps: 3 });
  S.ground(ground, -90, -90, 90, 60); S.onTime((t) => { ground.u.uT.value = t; });
  const old = "#e6e2d4"; marks.line("chalk", -4.75, 3.2, -4.75, -3.6, 0.1, old, 0.55); marks.line("chalk", 4.75, 3.2, 4.75, -3.6, 0.1, old, 0.55); marks.line("chalk", -7, 8.9, 7, 8.9, 0.12, old, 0.35);
  // the drain across the front, with suds on their way to it
  P.box(11, 0.02, 0.24, 0, 0.004, 4.05, "#2a2c2e"); for (let i = 0; i < 56; i++) P.box(0.05, 0.022, 0.2, -5.4 + i * 0.196, 0.008, 4.05, "#6b6f70");
  for (const [x, z, w, d, k] of [[-1.35, 3.72, 1.5, 0.7, 0.85], [-2.3, 4.0, 1.2, 0.5, 0.7], [-0.4, 4.05, 1.3, 0.5, 0.75], [-3.55, 1.5, 0.8, 1.5, 0.6], [-1.15, 1.2, 0.6, 1.7, 0.7], [1.0, 2.4, 0.9, 0.9, 0.6], [-1.9, 5.2, 1.0, 0.45, 0.5], [0.4, 3.1, 0.8, 0.6, 0.8], [2.2, 4.1, 1.4, 0.45, 0.6], [-2.4, -3.1, 1.4, 0.6, 0.6], [3.3, 2.1, 0.7, 0.9, 0.5], [0.3, 5.0, 0.7, 0.4, 0.4]] as number[][]) marks.floor("foam", x, z, w, d, "#f4f8f8", k, r() * 3);

  // ── the roof: an old petrol firm's, two posts, half its tubes working ──
  const CX = 5.25, Z0 = -3.75, Z1 = 3.3, Y0 = 4.15, FA = 0.78, cream = grey ? "#d5d3c6" : "#e2dccb";
  roof.quad([-CX, Y0, Z0], [CX, Y0, Z0], [CX, Y0, Z1], [-CX, Y0, Z1], (x, _y, z) => tone(gold ? "#a8927c" : "#a9aeae", -0.16 + (Math.abs(x) / CX) * 0.05 + (z > 0 ? 0.05 : 0)));
  for (let i = 1; i < 10; i++) roof.box(0.03, 0.03, Z1 - Z0, -CX + i * (CX / 5), Y0 - 0.005, (Z0 + Z1) / 2, "#878c8c"); for (let i = 1; i < 6; i++) roof.box(CX * 2, 0.03, 0.03, 0, Y0 - 0.005, Z0 + i * ((Z1 - Z0) / 6), "#878c8c");
  for (const [z, f] of [[Z1, 1], [Z0, -1]]) { roof.box(CX * 2 + 0.16, FA, 0.12, 0, Y0 + FA / 2, z, cream, { shade: [0.86, 1] }); roof.box(CX * 2 + 0.18, 0.13, 0.13, 0, Y0 + 0.1, z + f * 0.004, "#3c6a8a"); roof.box(CX * 2 + 0.18, 0.05, 0.13, 0, Y0 + 0.22, z + f * 0.004, "#a8433a"); }
  for (const f of [1, -1]) { roof.box(0.12, FA, Z1 - Z0, f * CX, Y0 + FA / 2, (Z0 + Z1) / 2, cream, { shade: [0.84, 0.98] }); roof.box(0.13, 0.13, Z1 - Z0, f * (CX + 0.004), Y0 + 0.1, (Z0 + Z1) / 2, "#3c6a8a"); roof.box(0.13, 0.05, Z1 - Z0, f * (CX + 0.004), Y0 + 0.22, (Z0 + Z1) / 2, "#a8433a"); }
  roof.box(CX * 2, 0.05, Z1 - Z0, 0, Y0 + FA, (Z0 + Z1) / 2, "#8a8f8f");
  const tubes: P3[] = []; for (const [x, z, on] of [[-2.35, 1.5, 1], [2.35, 1.5, 1], [-2.35, -1.6, 0], [2.35, -1.6, 1]] as number[][]) { roof.box(0.34, 0.09, 1.6, x, Y0 - 0.04, z, "#cfd3d0"); roof.box(0.09, 0.06, 1.46, x - 0.07, Y0 - 0.1, z, "#f4f8f4", { lit: on ? TUBE : 0 }); roof.box(0.09, 0.06, 1.46, x + 0.07, Y0 - 0.1, z, "#f4f8f4", { lit: on ? TUBE : 0 }); if (on) tubes.push([x, Y0 - 0.12, z]); }
  for (let i = 0; i < 12; i++) { const x = -4.9 + r() * 9.8; marks.wall("streak", x, Y0 + 0.02, Z1 + 0.072, 1, 0, 0.3 + r() * 0.5, FA, i % 3 ? "#5c564a" : "#7d5436", 0.35 + r() * 0.3); }
  // the island the pumps stood on, its two posts, what is left of a pump
  P.cbox(1.1, 0.16, 6.5, 0.03, 0, 0.08, 0, (_x, y) => (y > 0.05 ? "#a5a198" : "#8a867d")); for (const x of [-0.55, 0.55]) for (let i = 0; i < 8; i++) if (i !== 3) P.box(0.014, 0.1, 0.62, x + Math.sign(x) * 0.002, 0.09, -2.9 + i * 0.83, i % 2 ? "#d9b02c" : "#c9a227");
  for (const z of [2.35, -2.35]) { P.cbox(0.27, Y0, 0.27, 0.03, 0, Y0 / 2 + 0.05, z, (_x, y) => (y < -1.3 ? "#3c6a8a" : cream), { shade: [0.8, 1] }); P.cbox(0.44, 0.3, 0.44, 0.03, 0, 0.3, z, "#8d8a82"); for (let i = 0; i < 4; i++) P.box(0.285, 0.07, 0.285, 0, 0.62 + i * 0.13, z, i % 2 ? "#1d1e1f" : "#e0b21f"); }
  P.box(0.5, 0.05, 0.66, 0.02, 0.18, 0.2, "#6f5140"); for (const [x, z] of [[-0.1, 0.05], [0.12, 0.35]]) P.cyl(0.035, 0.035, 0.16, x, 0.27, z, "#8a5a3c", 7);
  // his name along the front, the prices on the post
  const name = signs.cell(500, 60, (g, w, h) => { g.fillStyle = "#e9e5d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#234d6b"; g.font = "900 47px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("BAZ'S HAND CAR WASH", w / 2, h / 2 + 3, w - 24); g.strokeStyle = "#a8433a"; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = "rgba(90,80,60,0.18)"; for (let i = 0; i < 26; i++) g.fillRect(Math.floor(i * 19.7), (i * 37) % 30, 2, 20 + ((i * 13) % 20)); });
  signs.bag.panel(4.75, 0.6, -0.8, Y0 + 0.48, Z1 + 0.078, "#ffffff", { cell: name });
  const price = signs.cell(330, 150, (g, w, h) => { g.fillStyle = "#f3bd1e"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,80,0,0.16)"; for (let i = 0; i < 40; i++) g.fillRect((i * 53) % w, (i * 29) % h, 3 + (i % 5), 10 + (i % 17)); g.strokeStyle = "#17181a"; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = "#141414"; g.textBaseline = "middle"; g.font = "900 50px 'Arial Black', Impact, Arial, sans-serif"; g.textAlign = "left"; g.fillText("OUTSIDE", 18, 46, 190); g.fillText("IN AND OUT", 18, 108, 196); g.textAlign = "right"; g.font = "900 62px 'Arial Black', Impact, Arial, sans-serif"; g.fillText("£5", w - 18, 46); g.fillText("£8", w - 18, 108); });
  P.cbox(2.62, 1.2, 0.06, 0.02, 0, 3.02, 2.53, "#d9a317"); signs.bag.panel(2.5, 1.12, 0, 3.02, 2.564, "#ffffff", { cell: price }); for (const x of [-1.0, 1.0]) P.rod([x, 3.6, 2.5], [x * 0.5, Y0, 2.4], 0.012, "#4a4f50", 5);
  const wip = signs.cell(170, 60, (g, w, h) => { g.fillStyle = "#f2efe4"; g.fillRect(0, 0, w, h); g.fillStyle = "#b3271f"; g.font = "900 25px Arial, sans-serif"; g.textAlign = "center"; g.fillText("WIPERS OFF", w / 2, 27); g.font = "700 19px Arial, sans-serif"; g.fillText("PLEASE", w / 2, 49); });
  P.box(0.62, 0.24, 0.02, 0, 1.98, 2.5, "#c9c4b6"); signs.bag.panel(0.58, 0.21, 0, 1.98, 2.512, "#ffffff", { cell: wip });

  // ── the hut ──
  const hw = H.x1 - H.x0, hz = H.z, back = hz - H.deep, wall = grey ? "#c9c9c0" : "#d9d3c4";
  town.in({ at: [H.x0, 0, hz] }, () => town.wall(hw, H.h, 0, 0, 0, wall, [[H.win[0] - H.x0, 1.0, H.win[1] - H.win[0], 1.12], [H.door[0] - H.x0, 0.05, H.door[1], 2.08]], 0.1, "paint"));
  P.box(H.door[0] - H.x0 - 0.02, 0.9, 0.03, (H.x0 + H.door[0]) / 2, 0.47, hz + 0.012, "#3c6a8a", { shade: [0.75, 1] }); P.box(H.x1 - H.door[0] - H.door[1], 0.9, 0.03, (H.x1 + H.door[0] + H.door[1]) / 2, 0.47, hz + 0.012, "#3c6a8a", { shade: [0.75, 1] });
  for (const x of [H.x0, H.x1]) P.box(0.1, H.h, H.deep, x, H.h / 2, hz - H.deep / 2, tone(wall, -0.12)); P.box(hw, H.h, 0.1, (H.x0 + H.x1) / 2, H.h / 2, back, tone(wall, -0.2)); P.cbox(hw + 0.6, 0.17, H.deep + 0.8, 0.03, (H.x0 + H.x1) / 2, H.h + 0.08, hz - H.deep / 2 + 0.15, "#6d7273"); P.box(hw + 0.62, 0.05, 0.05, (H.x0 + H.x1) / 2, H.h + 0.02, hz + 0.56, "#4a4f50");
  // inside: a warm little room with everything he owns in it
  const L: PieceOpts = { lit: ROOM }, mx = (H.win[0] + H.win[1]) / 2; P.box(hw - 0.2, H.h, 0.02, (H.x0 + H.x1) / 2, H.h / 2, back + 0.07, "#b79a72", L); P.box(hw - 0.2, 0.02, H.deep, (H.x0 + H.x1) / 2, H.h - 0.02, hz - H.deep / 2, "#a88f6c", L); P.box(hw - 0.2, 0.03, 0.5, (H.x0 + H.x1) / 2, 0.98, hz - 0.32, "#8d6b48", L);
  for (const y of [1.45, 1.85]) { P.box(1.3, 0.03, 0.22, mx + 0.35, y, back + 0.2, "#7a5b3c", L); for (let i = 0; i < 10; i++) { const h = 0.12 + r() * 0.14; P.cyl(0.035, 0.04, h, mx - 0.22 + i * 0.125, y + 0.015 + h / 2, back + 0.2, ["#c8402f", "#3a7fb0", "#e0b21f", "#e9e4d6", "#4f8a4c"][i % 5], 6, L); } }
  P.box(0.3, 0.42, 0.01, H.win[1] - 0.12, 1.6, back + 0.09, "#efe9da", L); P.box(0.3, 0.2, 0.012, H.win[1] - 0.12, 1.71, back + 0.092, "#6f9ab8", L);
  P.cbox(0.34, 0.2, 0.3, 0.03, H.win[1] - 0.3, 1.1, hz - 0.36, "#5a5d62", L); P.box(0.3, 0.1, 0.02, H.win[1] - 0.3, 1.25, hz - 0.42, "#23262a", { ...L, rot: [-0.4, 0, 0] }); P.cyl(0.05, 0.04, 0.1, H.win[1] - 0.62, 1.05, hz - 0.3, "#e9e4d6", 9, L); P.cyl(0.07, 0.07, 0.13, mx + 0.25, 1.06, hz - 0.34, "#cfd6d8", 9, L);
  // the window: its frame, stickers, things to hang on your mirror; the shutter rolled up over it
  { const [a, b] = H.win, y0 = 1.0, y1 = 2.12; for (const [w, h, x, y] of [[b - a + 0.1, 0.07, mx, y0], [b - a + 0.1, 0.07, mx, y1], [0.07, y1 - y0, a, (y0 + y1) / 2], [0.07, y1 - y0, b, (y0 + y1) / 2], [0.05, y1 - y0, mx + 0.32, (y0 + y1) / 2]]) P.box(w, h, 0.09, x, y, hz - 0.03, "#e6e3d8"); P.box(b - a + 0.3, 0.05, 0.2, mx, y0 - 0.05, hz + 0.08, "#8f9494"); P.cbox(b - a + 0.34, 0.26, 0.24, 0.04, mx, y1 + 0.2, hz + 0.1, "#7b8182"); glass.quad([a, y0, hz - 0.05], [b, y0, hz - 0.05], [b, y1, hz - 0.05], [a, y1, hz - 0.05], (_x, y) => mixHex("#39464c", gold ? "#f0c79a" : "#c9d8de", Math.max(0, (y - y0) / 1.12)));
    for (let i = 0; i < 7; i++) { const x = b - 0.1 - i * 0.075, c = ["#d8402f", "#e8b31f", "#3f8f56", "#3a7fb0"][i % 4]; P.rod([x, y1 - 0.05, hz - 0.075], [x, y1 - 0.2, hz - 0.075], 0.002, "#eee", 3); P.add(new T.CylinderGeometry(0.03, 0.03, 0.006, 8), c, { at: [x, y1 - 0.23, hz - 0.075], rot: [Math.PI / 2, 0, 0] }); } }
  const open = signs.cell(96, 60, (g, w, h) => { g.fillStyle = "#fdf8e8"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f5f34"; g.font = "900 32px Arial, sans-serif"; g.textAlign = "center"; g.fillText("OPEN", w / 2, 40); }), cash = signs.cell(96, 60, (g, w, h) => { g.fillStyle = "#e8e2d0"; g.fillRect(0, 0, w, h); g.fillStyle = "#222"; g.font = "700 20px 'Comic Sans MS', cursive"; g.textAlign = "center"; g.fillText("CASH", w / 2, 26); g.fillText("ONLY", w / 2, 48); });
  signs.bag.panel(0.34, 0.21, H.win[0] + 0.24, 1.17, hz - 0.042, "#ffffff", { cell: open, lit: ROOM }); signs.bag.panel(0.24, 0.15, H.win[1] - 0.17, 1.15, hz - 0.042, "#ffffff", { cell: cash, lit: ROOM });
  { const [x, w] = H.door; P.box(w - 0.06, 2.04, 0.05, x + w / 2, 1.06, hz - 0.07, "#3f5560", { shade: [0.8, 1] }); P.panel(w - 0.3, 0.6, x + w / 2, 1.6, hz - 0.042, (_x, y) => mixHex(panes.low, panes.high, 0.5 + y)); P.ball(0.03, x + 0.12, 1.02, hz - 0.03, "#c9a34a", 7); }
  // an air line nobody uses, a white plastic chair, a bin, cones, crates, a dead plant
  P.cbox(0.42, 1.25, 0.3, 0.04, H.x0 + 0.5, 0.64, hz + 0.24, "#c33a2e", { shade: [0.75, 1] }); P.box(0.3, 0.24, 0.02, H.x0 + 0.5, 1.02, hz + 0.4, "#e9e6dc"); P.add(new T.TorusGeometry(0.17, 0.02, 5, 14), "#1c1d1f", { at: [H.x0 + 0.5, 0.55, hz + 0.41] });
  P.in({ at: [H.x1 + 0.42, 0, hz + 0.75], rot: [0, -0.5, 0] }, () => { const c = "#e6e8e6"; P.cbox(0.46, 0.04, 0.44, 0.015, 0, 0.43, 0, c); P.cbox(0.46, 0.46, 0.035, 0.015, 0, 0.7, -0.23, c, { rot: [-0.16, 0, 0] }); for (const x of [-0.2, 0.2]) for (const z of [-0.18, 0.18]) P.rod([x, 0.42, z], [x * 1.16, 0, z * 1.2], 0.019, c, 5); for (const x of [-0.24, 0.24]) P.box(0.05, 0.03, 0.42, x, 0.64, -0.02, c); });
  wheelieBin(P, { at: [H.x1 + 0.55, 0, hz - 0.7], rot: [0, 0.2, 0] }, "#2f4b6b"); P.cyl(0.14, 0.1, 0.24, H.x0 - 0.35, 0.12, hz + 0.2, "#a3593c", 9); P.tube([[H.x0 - 0.35, 0.2, hz + 0.2], [H.x0 - 0.3, 0.5, hz + 0.22], [H.x0 - 0.16, 0.66, hz + 0.3]], 0.012, "#7a6a48", 6, 4);
  const cone = (x: number, z: number) => { P.cyl(0.03, 0.13, 0.42, x, 0.22, z, (_x, y) => (y > 0 && y < 0.1 ? "#ece8dc" : "#dc5f26"), 10); P.box(0.34, 0.03, 0.34, x, 0.015, z, "#2a2b2c"); marks.floor("blob", x, z, 0.6, 0.6, "#101010", 0.45); }; cone(4.95, 3.55); cone(-5.0, 3.5);
  const aboard = signs.cell(100, 150, (g, w, h) => { g.fillStyle = "#234d6b"; g.fillRect(0, 0, w, h); g.fillStyle = "#f3bd1e"; g.textAlign = "center"; g.font = "900 27px 'Arial Black', Arial, sans-serif"; ["HAND", "CAR", "WASH"].forEach((t, i) => g.fillText(t, w / 2, 34 + i * 28, w - 12)); g.fillRect(16, 108, 44, 12); g.beginPath(); g.moveTo(58, 97); g.lineTo(86, 114); g.lineTo(58, 131); g.fill(); g.fillStyle = "rgba(230,226,214,0.9)"; g.fillRect(0, h - 9, w, 9); });
  { const at: Put = { at: [-1.42, 0, 6.2], rot: [0, 0.3, 0] }; P.in(at, () => { for (const f of [1, -1]) { P.box(0.6, 0.98, 0.03, 0, 0.5, f * 0.15, "#d8d6cc", { rot: [f * -0.24, 0, 0] }); } }); signs.bag.in(at, () => signs.bag.panel(0.54, 0.86, 0, 0.51, 0.172, "#ffffff", { cell: aboard, rot: [-0.24, 0, 0] } as any)); marks.floor("blob", at.at![0], at.at![2], 1.0, 0.9, "#101010", 0.5); }

  // ── on the island: everything you wash a car with ──
  const pail = (x: number, z: number, c: string, h = 0.16, suds = true) => { P.cyl(0.155, 0.115, 0.28, x, h + 0.14, z, c, 12, { shade: [0.72, 1] }); P.add(new T.TorusGeometry(0.155, 0.011, 4, 14), tone(c, 0.15), { at: [x, h + 0.28, z], rot: [Math.PI / 2, 0, 0] }); P.tube([[x - 0.155, h + 0.27, z], [x - 0.1, h + 0.38, z + 0.05], [x + 0.1, h + 0.38, z + 0.05], [x + 0.155, h + 0.27, z]], 0.006, "#b9bdbd", 8, 4); if (suds) for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.12; P.ball(0.035 + r() * 0.04, x + Math.cos(a) * d, h + 0.28 + r() * 0.03, z + Math.sin(a) * d, i % 3 ? "#f3f8fa" : "#dcebf2", 6); } };
  pail(-0.28, 2.86, "#2f6fa6"); pail(0.3, 2.95, "#26282b"); pail(-0.34, -0.7, "#c33a2e"); pail(0.32, -1.5, "#2f6fa6", 0.16, false); pail(-0.95, 2.15, "#26282b", 0);
  const sponge = (x: number, y: number, z: number, yaw: number) => { P.cbox(0.2, 0.07, 0.12, 0.022, x, y, z, "#e8b431", { rot: [0, yaw, 0] }); P.box(0.2, 0.02, 0.12, x, y + 0.04, z, "#4f8a4c", { rot: [0, yaw, 0] }); }; sponge(0.02, 0.2, 2.98, 0.5); sponge(-0.1, 0.2, 1.75, 1.2); sponge(0.36, 0.2, -0.3, 0.1); sponge(-0.75, 0.04, 2.55, 0.8);
  for (const [x, z, c] of [[0.36, 1.85, "#2f8f6a"], [0.26, 1.72, "#c8402f"], [0.4, 1.62, "#3a7fb0"], [-0.4, -0.2, "#e8b431"]] as [number, number, string][]) { P.cyl(0.04, 0.045, 0.2, x, 0.26, z, c, 8); P.box(0.03, 0.07, 0.09, x, 0.39, z + 0.02, "#eceae2"); }
  P.cbox(0.44, 0.34, 0.6, 0.05, 0.02, 0.36, -0.95, "#e3b11c", { shade: [0.75, 1] }); P.box(0.3, 0.1, 0.4, 0.02, 0.56, -0.95, "#1d1f21"); for (const q of [-1, 1]) P.cyl(0.13, 0.13, 0.06, q * 0.25, 0.29, -1.12, "#1a1b1c", 10, { rot: [0, 0, Math.PI / 2] }); P.rod([0.2, 0.5, -1.2], [0.24, 1.12, -1.3], 0.014, "#1d1f21", 5); P.rod([-0.16, 0.5, -1.2], [-0.2, 1.12, -1.3], 0.014, "#1d1f21", 5); P.rod([-0.2, 1.12, -1.3], [0.24, 1.12, -1.3], 0.016, "#1d1f21", 5);
  for (let i = 0; i < 5; i++) P.cbox(0.36, 0.045, 0.27, 0.015, 0.05, 0.19 + i * 0.045, -1.95, ["#7fa6bd", "#e6e2d6", "#c98a86", "#e6e2d6", "#8fae96"][i]);
  P.rod([0.17, 0.16, 2.1], [0.25, 1.5, 2.22], 0.014, "#c99a5c", 6); P.cbox(0.3, 0.08, 0.07, 0.02, 0.16, 0.2, 2.08, "#2f6fa6"); P.box(0.26, 0.08, 0.05, 0.16, 0.13, 2.08, "#e6e2d6");
  // suds that ran down off the island
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; P.ball(0.025 + r() * 0.045, s * (0.58 + r() * 0.2), 0.02, 1.4 + r() * 2.1, "#eef5f7", 6, [1.3, 0.55, 1.2]); }

  // ── the yard round it, and the town over the wall ──
  town.in({ at: [-26.4, 0, 2.5] }, () => town.row(0, 4, { seed: 9, plain: true }));
  const ghost = signs.cell(230, 118, (g, w, h) => { g.fillStyle = "#a05c46"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(236,224,196,0.82)"; g.textAlign = "center"; g.font = "900 22px Georgia, 'Times New Roman', serif"; g.fillText("READ THE", w / 2, 28); g.font = "900 34px Georgia, 'Times New Roman', serif"; g.fillText("KINGSMOOR", w / 2, 62, w - 12); g.fillText("POST", w / 2, 96); g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.3)"; for (let y = 0; y < h; y += 7) for (let x = -((y / 7) % 2) * 8; x < w; x += 16) if ((x * 7 + y * 13) % 11 < 5) g.fillRect(x, y, 15, 6); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#97543f"; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; g.strokeStyle = "rgba(60,40,34,0.35)"; g.lineWidth = 1; for (let y = 0; y < h; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  signs.bag.quad([-8.385, 1.9, 1.7], [-8.385, 1.9, -4.7], [-8.385, 5.0, -4.7], [-8.385, 5.0, 1.7], "#ffffff", { cell: ghost });
  town.brick.box(12, 2.3, 0.24, -2.4, 1.15, -9.0, (_x, y) => tone("#8f5a46", y < 0 ? -0.2 : 0), { metre: [1 / 1.8, 1 / 1.2] }); P.box(12.1, 0.1, 0.34, -2.4, 2.35, -9.0, "#a59d90");
  town.in({ at: [-20, 0, -18] }, () => town.row(0, 9, { seed: 23, plain: true, lit: (i) => (grey ? ({ 3: { group: 4, which: ["up"] as const }, 5: { group: 4, which: ["up2"] as const } } as any)[i] : undefined) }));
  for (let i = 0; i < 26; i++) { const z = -8.6 + i * 0.55, c = tone(gold ? "#7d6a58" : "#7f8a8a", i % 2 ? 0.03 : -0.1); P.box(0.07, 2.35 + (i % 5 === 2 ? 0.06 : 0), 0.56, 8.65, 1.17, z, (_x, y) => (y < -0.7 ? mixHex(c, "#7d5436", 0.45) : c)); }
  const bill = signs.cell(170, 120, (g, w, h) => { g.fillStyle = "#e9a32c"; g.fillRect(0, 0, w, h); g.fillStyle = "#15161a"; g.fillRect(0, h - 34, w, 34); g.textAlign = "center"; g.font = "900 27px 'Arial Black', Arial, sans-serif"; g.fillText("KINGSMOOR", w / 2, 34, w - 12); g.fillText("CITY", w / 2, 62); g.font = "700 14px Arial, sans-serif"; g.fillText("SATURDAY  3 O'CLOCK", w / 2, 80); g.fillStyle = "#f4ead2"; g.font = "900 17px Arial, sans-serif"; g.fillText("ADULTS £22  KIDS £5", w / 2, h - 12, w - 14); });
  signs.bag.quad([8.58, 1.5, -3.6], [8.58, 1.5, -0.2], [8.58, 3.9, -0.2], [8.58, 3.9, -3.6], "#ffffff", { cell: bill }); P.box(0.1, 2.6, 3.6, 8.66, 2.7, -1.9, "#5a4a3a"); for (const z of [-3.5, -0.3]) P.box(0.1, 4, 0.1, 8.75, 2, z, "#5a4a3a");
  P.box(200, 0.13, 0.16, 0, 0.045, 10.95, "#8f8d86"); streetLamp(P, -6.6, 10.4, Math.PI, { h: 6.4, color: "#e9dcc0" });
  for (const [x, z, h, y] of [[6.6, -13.6, 8.6, 0.4], [-11.5, -12.6, 7.4, 1.2], [13.5, -9.5, 8.2, 2.0]] as number[][]) green.tree(x, z, h, y); for (let i = 0; i < 16; i++) green.tuft(i % 2 ? 8.4 - r() * 0.3 : -8.1 + r() * 11, i % 2 ? -8 + r() * 13 : -8.7 + r() * 0.3, 0.2 + r() * 0.28, r() * 3);
  { const far = gold ? "#a77c6a" : day ? "#a9bcc6" : "#97a1a6"; P.cyl(1.3, 2.3, 34, 44, 28, -120, mixHex("#8a6a5a", far, 0.6), 12); pylon(P, -58, -96, 34, 0.5, far); for (const [x, y, k] of [[-46, 4, 0.35], [-60, 8, 0.6]]) for (let i = 0; i < 4; i++) { const X = x + i * 30, Z = -52 - k * 40, c = mixHex(gold ? "#7d5548" : "#6f6d6c", far, k); P.box(28, 6, 7, X, y, Z, c); P.quad([X - 14, y + 3, Z + 3.5], [X + 14, y + 3, Z + 3.5], [X + 14, y + 5.8, Z], [X - 14, y + 5.8, Z], tone(c, -0.18)); for (let q = 0; q < 5; q++) P.box(0.8, 1.7, 1, X - 11 + q * 5.6, y + 6.2, Z, tone(c, -0.1)); } }
  // bunting off the roof: faded, one end down
  { const f = new Bag(T), run = (a: P3, b: P3, n: number, sag: number) => { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, z = a[2] + (b[2] - a[2]) * k, c = ["#e0b21f", "#e6e2d6", "#3c6a8a", "#b8473c"][i % 4]; f.quad([x, y - 0.24, z], [x + 0.1, y, z], [x - 0.1, y, z], [x - 0.1, y, z], c); } P.tube(Array.from({ length: 7 }, (_, i) => { const k = i / 6; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k] as P3; }), 0.004, "#d8d4c8", 14, 3); };
    run([-5.2, 4.1, 3.36], [-0.2, 3.72, 2.6], 13, 0.5); run([0.2, 3.72, 2.6], [5.2, 4.1, 3.36], 13, 0.55);
    const wind = { value: 0 }, m = S.keep(paintMat(kit, S.lit, { side: T.DoubleSide, card: true, move: { key: "flags", head: "uniform float uWind;", body: "  { float d = 1.0 - smoothstep(0.0, 1.0, fract(position.y * 4.0)); transformed.z += sin(uWind * 5.0 + position.x * 3.1) * 0.035 * d; }", uniforms: { uWind: wind } } })), me = S.add(f.mesh(m, { cast: false, pass: true, name: "bunting" })); S.keep(me.geometry); S.onTime((t) => { wind.value = t; }); }

  // ── the van, and the other car ──
  const van = S.vehicle(dadsVan(T, kit, { dirty: S.opt("dirt", grey ? 1 : 0) }), vanAt, 0), kind = word("other", gold ? "old" : day ? "blue" : "white");
  const other: Vehicle | null = kind === "none" ? null : kind === "old" ? oldHatch(T, kit) : kind === "blue" ? bigCar(T, kit, "blue", { works: true }) : kind === "white" ? bigCar(T, kit, "white", { driver: true }) : oldHatch(T, kit, { driver: false });
  const vShade = new Decals(T); vShade.floor("blob", vanAt[0], vanAt[2], 2.9, 6.2, "#0b0c0d", 0.85); const vs = vShade.mesh(); S.add(vs); S.keep(vShade);
  S.switch("van", grey ? 1 : 0, (v) => { van.group.visible = v > 0.5; vs.visible = v > 0.5; }); S.switch("dirt", grey ? 1 : 0, (v) => van.set("dirt", v)); van.set("wet", grey ? 0.25 : 0);
  const halo = S.glows(4); traffic(S, other, { in: WASH.wayIn, out: WASH.wayOut, start: kind === "old" && gold ? 0 : 1, lamps: kind === "old" ? 1 : 0, wipers: kind === "old" ? 1 : 0 });
  if (other) { other.set("inside", 0.16); if (kind === "old") other.set("writing", 0); }

  // ── the hose: its pipe, the water, the wet it makes ──
  const at = word("hoseAt", grey ? "bucket" : gold ? "bay" : "bucket"), water = S.keep(new Water(T, { color: gold ? "#ffe6c4" : "#e2f0f6", drips: grey ? Array.from({ length: 9 }, (_, i) => ({ at: [-4.8 + i * 1.18 + r() * 0.4, Y0 - 0.02, Z1 + 0.04] as P3, every: 1.1 + r() * 1.9, off: r() })) : [] })); S.add(water.group);
  const N = WASH.hose[at] ?? WASH.hose.bucket, pipe = (pts: P3[]) => P.tube(pts, 0.0155, "#d9b21c", 46, 6); pipe([...N.pipe, N.nozzle]); { const [a, d] = [N.nozzle, N.dir], l = Math.hypot(...d); P.rod([a[0] - (d[0] / l) * 0.13, a[1] - (d[1] / l) * 0.13, a[2] - (d[2] / l) * 0.13], a, 0.021, "#2b2d2f", 7); }
  P.tube([[0.14, 0.62, 2.36], [0.2, 0.62, 2.44], [0.17, 0.52, 2.5]], 0.018, "#b98a3a", 6, 6); for (let i = 0; i < 4; i++) P.add(new T.TorusGeometry(0.21 + i * 0.012, 0.0155, 5, 18), "#d9b21c", { at: [-0.17, 1.3 - i * 0.02, 2.35], rot: [0, Math.PI / 2, 0] });
  const pour = (a: P3, d: P3, floor: number) => { water.aim(a, d, N.speed ?? 1.5, floor); ground.u.uDrip.value.set(water.land[0], water.land[2], ground.u.uDrip.value.z, floor > 0.2 ? 0.01 : 0.75); };
  pour(N.nozzle, N.dir, N.floor); S.switch("hose", 1, (v) => { water.set(v); ground.u.uDrip.value.z = N.floor > 0.2 ? 0 : 0.5 * v; }); S.onTime((t) => water.update(t));
  S.calls.hose = (q: { at: P3; dir: P3 }) => pour(q.at, q.dir, 0);

  // ── the telly, and Baz ──
  const tt = S.keep(tex(T, tellyCanvas(), { mips: false })); tt.repeat.set(0.5, 1); tt.offset.set(word("show", gold ? "press" : "match") === "press" ? 0.5 : 0, 0);
  P.cbox(0.98, 0.62, 0.1, 0.02, WASH.telly[0], WASH.telly[1], WASH.telly[2] - 0.06, "#17181a"); P.rod([WASH.telly[0], WASH.telly[1] + 0.2, WASH.telly[2] - 0.1], [WASH.telly[0], H.h, WASH.telly[2] - 0.4], 0.02, "#2a2c2e", 5); P.panel(0.9, 0.53, WASH.telly[0], WASH.telly[1], WASH.telly[2] - 0.004, "#101316");
  const tm = S.keep(new T.MeshBasicMaterial({ map: tt, color: "#ffffff" })), tv = S.add(new T.Mesh(S.keep(new T.PlaneGeometry(0.9, 0.53)), tm)); tv.position.set(...WASH.telly); tv.userData.cameraPass = true;
  const tg = halo.add([WASH.telly[0], WASH.telly[1], WASH.telly[2] + 0.25], 0.7, "#8fb6ff", 0), tl = S.keepLight(new T.PointLight("#a9c8ff", 0, 4.6, 1.5)); tl.position.set(WASH.telly[0] + 0.15, WASH.telly[1] - 0.12, H.z - 0.22);
  S.switch("telly", 1, (v) => { tv.visible = v > 0.05; tg.k = 0.14 * v; halo.flush(); });
  S.onTime((t) => { const v = S.value("telly"), f = 1 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 2.9) + (Math.floor(t * 1.3) % 5 === 0 ? 0.12 : 0); tl.intensity = v * f * (gold ? 2.2 : 1.7); tm.color.setScalar((gold ? 1.35 : 1.1) * f); if (word("show", gold ? "press" : "match") !== "press") tt.offset.x = 0.012 + 0.012 * Math.sin(t * 0.7); });
  { const b = new Bag(T); sitter(T, b, "baz", mx + 0.4, 0.63, hz - 0.72, {}, { hold: "paper", lit: ROOM, down: 0.3 }); const m = S.bag(b, { cast: false, name: "baz" }); S.switch("baz", gold ? 0 : 1, (v) => { m.visible = v > 0.5; }); }
  { const g = new Bag(T), [x, y, z] = WASH.bag; g.quad([x - 0.085, y - 0.21, z], [x + 0.085, y - 0.21, z], [x + 0.085, y, z], [x - 0.085, y, z], "#dfeef4"); g.quad([x - 0.085, y - 0.02, z + 0.002], [x + 0.085, y - 0.02, z + 0.002], [x + 0.085, y, z + 0.002], [x - 0.085, y, z + 0.002], "#5f8fd0"); const m = S.glass(g, 0.62); const p = new Bag(T); p.box(0.018, 0.075, 0.014, x, y + 0.012, z + 0.008, "#c8402f"); const q = S.bag(p, { cast: false }); S.switch("bag", day ? 1 : 0, (v) => { m.visible = q.visible = v > 0.5; }); }
  S.switch("tubes", 1, (v) => { S.lit.value[TUBE] = (grey ? 1.15 : gold ? 0.9 : 0.35) * v; tubes.forEach((p, i) => ground.lamp(i, p, 0.1, "#eaf6f2", (grey ? 0.55 : 0.2) * v)); }); S.lit.value[ROOM] = gold ? 0.55 : day ? 0.3 : 0.42; S.lit.value[4] = 1.1; S.lit.value[SET] = 0;

  S.town(town); { const m = S.keep(paintMat(kit, S.lit)), me = S.add(roof.mesh(m, { cast: false, pass: true, name: "roof" })); S.keep(me.geometry); } S.greens(green); S.decals(marks); S.add(signs.mesh(S)); S.glass(glass, 0.24);
}

// ═════════════════════════════════ 3. THE BUS STOP ═════════════════════════════════
/** A chip shop at night, seen from over the road: white tiles, the range, the lad in the hat, two people waiting. */
function chippyCanvas(g: CanvasRenderingContext2D, w: number, h: number, bright: boolean) {
  const r = rand(29), l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, bright ? "#ffe6a8" : "#e9d3a0"); l.addColorStop(0.5, "#ffc061"); l.addColorStop(1, "#e07a24"); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(160,86,20,0.28)"; g.lineWidth = 1; for (let x = 0; x < w; x += 13) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.62); g.stroke(); } for (let y = 0; y < h * 0.62; y += 13) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = "#2b1a12"; g.fillRect(w * 0.06, 9, w * 0.52, h * 0.27); g.fillStyle = "#ffe9bd"; g.font = "700 10px Arial, sans-serif"; g.textBaseline = "top"; [["COD", "£7"], ["CHIPS", "£3"], ["PIE", "£3"], ["PEAS", "£1"], ["SCRAPS", "FREE"], ["GRAVY", "£1"]].forEach(([a, b], i) => { const x = w * 0.08 + (i % 2) * w * 0.26, y = 14 + Math.floor(i / 2) * 12; g.textAlign = "left"; g.fillText(a, x, y); g.textAlign = "right"; g.fillText(b, x + w * 0.21, y); });
  // the range: steel, its lit case full
  g.fillStyle = "#b9bcb8"; g.fillRect(0, h * 0.5, w, h * 0.5); g.fillStyle = "#fff0b8"; g.fillRect(w * 0.05, h * 0.5, w * 0.62, h * 0.17); g.fillStyle = "#d98a26"; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse(w * 0.07 + r() * w * 0.58, h * 0.655 - r() * 9, 5 + r() * 7, 2.6, (r() - 0.5) * 0.8, 0, 7); g.fill(); } g.strokeStyle = "#6d6f6c"; g.lineWidth = 2; g.strokeRect(w * 0.05, h * 0.5, w * 0.62, h * 0.17); g.fillStyle = "#8f9390"; g.fillRect(0, h * 0.7, w, 4); g.fillStyle = "#a83a2a"; g.fillRect(0, h * 0.74, w, h * 0.26); g.fillStyle = "rgba(255,240,200,0.35)"; g.fillRect(0, h * 0.74, w, 2);
  const man = (x: number, y: number, s: number, coat: string, skin: string, hat: string | null) => { g.fillStyle = coat; g.beginPath(); g.moveTo(x - 17 * s, h); g.lineTo(x - 15 * s, y + 24 * s); g.quadraticCurveTo(x - 13 * s, y + 12 * s, x, y + 11 * s); g.quadraticCurveTo(x + 13 * s, y + 12 * s, x + 15 * s, y + 24 * s); g.lineTo(x + 17 * s, h); g.fill(); g.fillStyle = skin; g.beginPath(); g.ellipse(x, y, 7.6 * s, 9.4 * s, 0, 0, 7); g.fill(); if (hat) { g.fillStyle = hat; g.fillRect(x - 8.4 * s, y - 15 * s, 16.8 * s, 9.5 * s); } else { g.fillStyle = "#2a201b"; g.beginPath(); g.ellipse(x, y - 3.4 * s, 8.4 * s, 7.4 * s, 0, 0, 7); g.fill(); } };
  man(w * 0.42, h * 0.36, 1, "#f4f1e8", "#c98f70", "#ffffff"); g.fillStyle = "#b9bcb8"; g.fillRect(w * 0.3, h * 0.66, w * 0.3, h * 0.08);
  man(w * 0.79, h * 0.42, 1.35, "#2c3444", "#8d5b42", null); man(w * 0.92, h * 0.44, 1.3, "#5a2f33", "#c99272", null);
  g.save(); g.translate(w * 0.2, h * 0.86); g.fillStyle = "rgba(255,250,232,0.95)"; g.font = "italic 900 17px Georgia, serif"; g.textAlign = "center"; g.fillText("Frying Tonight", 0, 0); g.restore();
}
/** Scratches and names in a shelter's plastic: a see-through picture. */
function scratchCanvas(): HTMLCanvasElement {
  const [c, g] = cv(256, 128), r = rand(7); g.strokeStyle = "rgba(232,240,240,0.75)"; g.lineWidth = 1.6; g.font = "italic 700 34px 'Segoe Print', 'Comic Sans MS', cursive"; g.strokeText("9", 40, 60); g.strokeText("MD", 96, 96); g.strokeText("KEV", 150, 46);
  for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 128; g.globalAlpha = 0.3 + r() * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 34); g.stroke(); } return c;
}

/**
 * Where your road meets Mill Lane: the shelter by the Post's wall on your side, the chip shop, the barber's and the
 * shut shop across Mill Lane, facing you. Night: wet and black, the chip shop's orange down the middle of it.
 *
 * Options and switches: light (the shelter's), chips (the shop open: 1), rain (night 0.32, rain-day 0.5, overcast 0),
 * car (Len's old one: 0 not here yet, 1 pulled in facing you with its driver at the kerb, 2 gone), lamps, wipers,
 * window; box (somebody's chips left on the bench: 0). Calls: horn; bus { way?: "cross" | "street", from?, to?,
 * seconds? } (metres along its way, 0 by the stop: `to: 0` pulls up, `from: 0` leaves again; nothing given, it goes by).
 */
function buildStop(S: Stage) {
  const { T, kit } = S, night = S.mood === "street-night" || S.mood === "rain-night", wet = S.mood === "rain-day", r = rand(83);
  const panes: Panes = night ? { low: "#0c1220", high: "#22304e", room: "#ffcf87", net: "#36425c" } : wet ? { low: "#2c3538", high: "#a9b8b8", room: "#ffb95e", net: "#b5bdb6" } : { low: "#2c363c", high: "#aab7bc", room: "#ffbf6e", net: "#b9c0bb" };
  const town = new Town(T, kit, panes), P = town.paint, marks = new Decals(T), signs = new Signs(T), glass = new Bag(T), pic = new Bag(T), green = new Greens(T, kit, 0.2);
  const { kerb, far, z0: ZN, z1: ZF, shops: ZS, shelter } = STOP, STRIP = 1, CHIP = 2, NAME = 3, FLAT = 4, TV = 5, LAMP = 6, BEAC = 7, POST = 8, AD = 9;
  S.sky(SKIES[night && S.opt("rain", 0.32) > 0.05 ? "rain-night" : S.mood] ?? SKIES.overcast);

  // ── the ground: two roads, flags, a crossing ──
  const rect: [number, number, number, number] = [-22, -20, 48, 40];
  const mask = maskCanvas(rect, 512, 426, {
    b(g, X, Z, M) { patch(g, X(2.4), Z(4.5), 1.5 * M, 3.2 * M, 0.9, 0.6); patch(g, X(3.8), Z(-8.6), 3.6 * M, 1.1 * M, 0.9, 0.6); patch(g, X(-7), Z(-10), 2.6 * M, 0.9 * M, 0.8, 0.5); patch(g, X(0.6), Z(-1), 0.7 * M, 1.6 * M, 0.7, 0.5); },
    water(g, X, Z, M) { const pool = (x: number, z: number, a: number, b: number, v = 0.95, t = 0) => patch(g, X(x), Z(z), a * M * 1.4, b * M * 1.4, v, 0.45, t); pool(kerb + 0.35, 3.0, 0.42, 1.5); pool(kerb + 0.4, -3.1, 0.5, 1.3); pool(0.9, 1.4, 0.9, 0.6, 0.95, 0.4); pool(1.7, -4.4, 1.3, 0.5, 0.95, -0.2); pool(-0.5, -6.3, 1.6, 0.4); pool(-3.6, -7.6, 1.5, 0.45, 0.95, 0.1); pool(3.2, -7.0, 1.1, 0.5); pool(-1.2, -10.9, 1.7, 0.4); pool(-1.9, 4.2, 0.5, 0.35, 0.9); pool(-2.5, -4.4, 0.7, 0.4, 0.9); pool(0.6, 4.6, 0.8, 0.5, 0.95, 0.3); pool(5.6, -11.2, 1.4, 0.35); pool(far - 0.4, 1, 0.4, 1.8); },
    c(g, X, Z) { g.fillStyle = "#fff"; g.fillRect(0, Z(ZN), X(kerb), 600); g.fillRect(X(far), Z(ZN), 600, 600); g.fillRect(0, 0, 600, Z(ZF)); },
  });
  const env = panorama(night ? [[0, "#4a3a48"], [0.2, "#232a45"], [0.5, "#121a30"], [1, "#070b16"]] : [[0, "#d3dcd6"], [0.34, "#b0bcbb"], [0.55, "#82929a"], [1, "#5b6b75"]], (g, X, Y) => {
    const q: Sheet = { g, X, Y }; if (!night) mirrorCloud(q, r, "84,97,104", "206,214,210"); mirrorRoofs(q, 200, 344, night ? "#1b1a22" : "#7d4f43", 0.85, night ? "rgba(255,190,110,0.8)" : undefined);
    smear(q, 1, ({ g: h }) => { h.fillStyle = night ? "#ff9a35" : "#f2b063"; h.fillRect(X(254), Y(0.15), X(272) - X(254), Y(0.02) - Y(0.15)); h.fillStyle = night ? "#ffb52e" : "#e9b44a"; h.fillRect(X(254), Y(0.215), X(273) - X(254), Y(0.16) - Y(0.215)); });
  });
  const ground = groundMat(T, kit, { rect, mask, a: hardTile(night ? "#34363b" : "#4b4e52", { cracks: 4, stains: 30 }), b: hardTile(night ? "#2a2c30" : "#404346", { cracks: 2, stains: 20, seed: 5 }), c: hardTile(night ? "#66656a" : "#8b8a86", { joints: 4, cracks: 2, stains: 34, grit: 0.7, seed: 8 }), scale: [0.27, 0.4, 0.38], env, mirror: S.mirror, silt: { color: night ? "#2c2a2c" : "#4d4a45", k: 0.5 }, rain: 0, wet: night ? 1 : wet ? 1 : 0.45, hard: 1, ragged: 0.03, lamps: 7 });
  S.ground(ground, -110, -90, 110, 60); S.onTime((t) => { ground.u.uT.value = t; });
  const paintW = "#e9e7dc", K = night ? 0.8 : 0.72, mz = (ZN + ZF) / 2, dash = (x0: number, z0: number, x1: number, z1: number) => marks.line("chalk", x0, z0, x1, z1, 0.13, paintW, K);
  for (let z = 1; z < 44; z += 5.4) dash((kerb + far) / 2, z, (kerb + far) / 2, z + 2.8); for (let x = -40; x < 40; x += 5) if (x + 2.6 < STOP.cross[0] - 0.5 || x > STOP.cross[1] + 0.5) dash(x, mz, x + 2.6, mz);
  for (let x = kerb + 3.4; x < far - 0.2; x += 0.62) for (const z of [ZN + 0.05, ZN + 0.4]) marks.line("chalk", x, z, x + 0.36, z, 0.17, paintW, K); for (const q of [0.22, 0.42]) marks.line("chalk", far - q, -4, far - q, 46, 0.08, "#e0b94a", 0.7);
  for (let z = ZF + 0.35, i = 0; z < ZN - 0.2; z += 0.62, i++) if (i % 2 === 0) marks.line("chalk", STOP.cross[0], z + 0.31, STOP.cross[1], z + 0.31, 0.6, paintW, night ? 0.95 : 0.85);
  // the stop's yellow cage on the road
  { const y = "#dcae3a", x1 = kerb + 2.55; for (let z = -3.6; z < 5.4; z += 1.1) marks.line("paint", x1, z, x1, z + 0.62, 0.12, y, 0.85); for (const z of [-3.6, 5.6]) for (let x = kerb + 0.2; x < x1; x += 0.7) marks.line("paint", x, z, x + 0.42, z, 0.12, y, 0.85); marks.line("paint", kerb + 0.15, -3.6, kerb + 0.15, 5.6, 0.13, y, 0.85); }
  const kb = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); P.box(ax ? L : 0.15, 0.13, ax ? 0.15 : L, (x0 + x1) / 2, 0.045, (z0 + z1) / 2, "#96938b"); };
  kb(kerb, ZN + 0.5, kerb, 50); kb(-60, ZN, kerb - 0.5, ZN); kb(far, ZN + 0.5, far, 50); kb(far + 0.5, ZN, 60, ZN); kb(-60, ZF, 60, ZF); for (const [x, q] of [[kerb, -1], [far, 1]]) for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (Math.PI / 8); P.box(0.23, 0.13, 0.15, x + q * (0.5 - Math.cos(a) * 0.5), 0.045, ZN + 0.5 - Math.sin(a) * 0.5, "#96938b", { rot: [0, q * -(Math.PI / 2 - a), 0] }); }
  for (const [x, z] of [[kerb + 0.24, 1.6], [kerb + 0.24, 6.4], [far - 0.24, 3]]) { P.box(0.36, 0.014, 0.5, x, 0.006, z, "#22252a"); for (let i = 0; i < 5; i++) P.box(0.3, 0.018, 0.035, x, 0.008, z - 0.18 + i * 0.09, "#4a4e54"); }

  // ── the pictures ──
  const serif = "Georgia, 'Times New Roman', serif", sans = "'Arial Black', Arial, sans-serif";
  const chipW = signs.cell(340, 156, (g, w, h) => chippyCanvas(g, w, h, true)), postW = signs.cell(168, 112, (g, w, h) => {
    g.fillStyle = night ? "#c9a873" : "#46535a"; g.fillRect(0, 0, w, h); g.fillStyle = night ? "rgba(90,60,30,0.35)" : "rgba(190,204,210,0.35)"; for (let y = 4; y < h * 0.42; y += 5) g.fillRect(0, y, w, 2);
    ["CLOCK STILL WRONG", "LOCAL LAD SIGNS", "GOOSE: IT'S BACK", "BIN DAY MOVED"].forEach((t, i) => { const x = 8 + i * 40, y = 52 + (i % 2) * 4; g.fillStyle = "#ece7d9"; g.fillRect(x, y, 34, 48); g.fillStyle = "#1b1c20"; g.font = `900 5.5px ${serif}`; g.textAlign = "center"; g.fillText("KINGSMOOR POST", x + 17, y + 7, 31); g.font = `900 8px ${serif}`; t.split(" ").forEach((q, j) => g.fillText(q, x + 17, y + 17 + j * 8, 31)); g.fillStyle = "#8d8d88"; g.fillRect(x + 3, y + 38, 28, 7); });
  });
  const barbW = signs.cell(150, 98, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, night ? "#1e2637" : "#8b999d"); l.addColorStop(1, night ? "#0d111b" : "#3a4448"); g.fillStyle = l; g.fillRect(0, 0, w, h); for (const x of [22, 88]) { g.fillStyle = night ? "#2a2f3c" : "#59646a"; g.fillRect(x, 52, 30, 9); g.fillRect(x + 3, 26, 24, 28); g.fillRect(x + 12, 60, 6, 26); g.fillStyle = "#7e2a26"; g.fillRect(x + 5, 29, 20, 22); } g.fillStyle = "rgba(236,232,220,0.9)"; g.font = `900 11px ${sans}`; g.textAlign = "center"; g.fillText("NO APPOINTMENTS", w / 2, 16, w - 14); g.font = "700 9px Arial, sans-serif"; g.fillText("NO REFUNDS", w / 2, h - 6); });
  const shutW = signs.cell(150, 98, (g, w, h) => { for (let y = 0; y < h; y += 7) { g.fillStyle = night ? "#4a4d55" : "#878b8c"; g.fillRect(0, y, w, 7); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, y + 5, w, 2); } g.save(); g.translate(w / 2, h * 0.6); g.rotate(-0.06); g.strokeStyle = night ? "#8a8f9c" : "#d8dcdc"; g.lineWidth = 4; g.lineJoin = "round"; g.font = "italic 900 40px Arial, sans-serif"; g.textAlign = "center"; g.strokeText("MOZ", 0, 12); g.restore(); g.fillStyle = "#c33a2e"; g.fillRect(w - 52, 8, 42, 26); g.fillStyle = "#fff"; g.font = "900 11px Arial, sans-serif"; g.textAlign = "center"; g.fillText("TO LET", w - 31, 25); });
  const sunny = signs.cell(78, 116, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#57c4e6"); l.addColorStop(0.55, "#bfeaf0"); l.addColorStop(0.56, "#1f8fb3"); l.addColorStop(0.76, "#39b3c4"); l.addColorStop(0.77, "#f4d994"); l.addColorStop(1, "#eac274"); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = "#fff3b0"; g.beginPath(); g.arc(56, 24, 11, 0, 7); g.fill(); g.strokeStyle = "#5d4226"; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 96); g.quadraticCurveTo(14, 70, 22, 50); g.stroke(); g.strokeStyle = "#2f7a45"; g.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = -0.2 - i * 0.55; g.beginPath(); g.moveTo(22, 50); g.quadraticCurveTo(22 + Math.cos(a) * 13, 44 + Math.sin(a) * 13, 22 + Math.cos(a) * 21, 54 + Math.sin(a) * 12); g.stroke(); } g.fillStyle = "#d9392c"; g.fillRect(0, h - 24, w, 24); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `900 9px ${sans}`; g.fillText("SOMEWHERE HOT", w / 2, h - 14, w - 6); g.font = `900 9px ${sans}`; g.fillText("FROM £199", w / 2, h - 4); });
  const times = signs.cell(60, 92, (g, w, h) => { g.fillStyle = "#e9ecee"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f5b4c"; g.fillRect(0, 0, w, 15); g.fillStyle = "#fff"; g.font = "900 10px Arial, sans-serif"; g.textAlign = "center"; g.fillText("9 · 39 · N9", w / 2, 11); g.fillStyle = "#3a3f46"; for (let y = 20; y < h - 6; y += 5) for (let x = 5; x < w - 8; x += 11) g.fillRect(x, y, 8, 2); g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 1.6; for (const [a, b, c, d] of [[34, 50, 4, 20], [34, 50, 58, 30], [34, 50, 48, 90], [34, 50, 10, 76], [34, 50, 30, 18], [20, 36, 12, 44], [44, 42, 50, 60]]) { g.beginPath(); g.moveTo(a, b); g.lineTo((a + c) / 2 + 3, (b + d) / 2 - 2); g.lineTo(c, d); g.stroke(); } g.strokeStyle = "rgba(20,24,30,0.5)"; g.lineWidth = 0.7; g.beginPath(); g.arc(34, 50, 5, 0, 7); g.stroke(); });
  const flag = signs.cell(46, 58, (g, w, h) => { g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, w, h); g.fillStyle = "#b3271f"; g.fillRect(0, 0, w, 25); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `900 12px ${sans}`; g.fillText("BUS", w / 2, 12); g.fillText("STOP", w / 2, 22, w - 6); g.fillStyle = "#17181b"; g.font = `900 14px ${sans}`; g.fillText("9", 12, 43); g.fillText("39", 33, 43); g.font = "700 8px Arial, sans-serif"; g.fillText("TOWN  N9", w / 2, 54); });
  const news = signs.cell(58, 80, (g, w, h) => { g.fillStyle = "#f2eee0"; g.fillRect(0, 0, w, h); g.fillStyle = "#17181b"; g.textAlign = "center"; g.font = `900 9px ${serif}`; g.fillText("Kingsmoor Post", w / 2, 11, w - 6); g.fillRect(4, 14, w - 8, 1.4); g.font = `900 17px ${sans}`; ["BIN", "DAY", "MOVED", "AGAIN"].forEach((t, i) => g.fillText(t, w / 2, 30 + i * 15, w - 8)); });
  const chipN = signs.cell(300, 46, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#ffd257"); l.addColorStop(1, "#ffa324"); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = "#a81d12"; g.font = `900 44px ${sans}`; g.textAlign = "center"; g.textBaseline = "middle"; const t = "CHIPS"; for (let i = 0; i < 5; i++) g.fillText(t[i], w / 2 + (i - 2) * 46, h / 2 + 3); g.font = `italic 700 12px ${serif}`; g.fillText("Shirley's", 26, h / 2); g.fillText("since '74", w - 27, h / 2); });
  const postN = signs.cell(208, 46, (g, w, h) => { g.fillStyle = "#1d3a33"; g.fillRect(0, 0, w, h); g.fillStyle = "#efe4c4"; g.font = `900 27px ${serif}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Kingsmoor Post", w / 2, h / 2 + 2, w - 14); g.strokeStyle = "#b9a56a"; g.lineWidth = 1.5; g.strokeRect(3, 3, w - 6, h - 6); });
  const hang = signs.cell(74, 74, (g, w, h) => { g.fillStyle = "#1d3a33"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b9a56a"; g.lineWidth = 2; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = "#efe4c4"; g.textAlign = "center"; g.font = `900 13px ${serif}`; g.fillText("Kingsmoor", w / 2, 22, w - 12); g.font = `900 27px ${serif}`; g.fillText("Post", w / 2, 47); g.font = "700 7px Arial, sans-serif"; g.fillText("ALL THE NEWS THAT'S LEFT", w / 2, 62, w - 12); });
  const barbN = signs.cell(230, 38, (g, w, h) => { g.fillStyle = "#1f2f52"; g.fillRect(0, 0, w, h); g.fillStyle = "#f1ece0"; g.font = `900 25px ${sans}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KEV'S BARBERS", w / 2, h / 2 + 2, w - 20); });
  const shutN = signs.cell(230, 38, (g, w, h) => { g.fillStyle = "#8d8a80"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(60,58,54,0.55)"; g.font = `900 24px ${sans}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("VIDEO  LIBRARY", w / 2, h / 2 + 2, w - 26); g.fillStyle = "#8d8a80"; for (let i = 0; i < 14; i++) g.fillRect((i * 37) % w, (i * 13) % h, 12, 4); });

  // ── over Mill Lane: the shops, facing you ──
  const lamps = night ? { group: FLAT, which: [0] as (0 | 1)[] } : undefined;
  town.in({ at: [0, 0, ZS] }, () => signs.bag.in({ at: [0, 0, ZS] }, () => {
    shop(town, signs.bag, -10.0, 4.6, { brick: "#8f5a47", paint: "#77746b", name: shutN, window: shutW, shut: true, door: "#5a584f" });
    shop(town, signs.bag, -5.4, 5.8, { brick: "#a45f48", paint: "#a8362a", tile: "#e9e2cf", name: chipN, window: chipW, lit: CHIP, nameLit: NAME, flat: night ? { group: TV, which: [1] } : undefined, door: "#a8362a" });
    shop(town, signs.bag, 0.4, 4.5, { brick: "#9a5640", paint: "#2a3c63", name: barbN, window: barbW, flat: lamps, door: "#2a3c63", doorLeft: true, curtain: "#b9a58c" });
    town.row(4.9, 4, { seed: 11, plain: true, lit: (i) => (night ? ({ 0: { group: FLAT, which: ["down"] as const }, 2: { group: FLAT, which: ["up"] as const } } as any)[i] : undefined) }); town.row(-28, 4, { seed: 19, plain: true, lit: (i) => (night && i === 3 ? { group: FLAT, which: ["up2"] } : undefined) });
  }));
  // the barber's pole, the chip shop's flue
  P.cyl(0.07, 0.07, 0.62, 0.3, 2.1, ZS + 0.24, (_x, y) => (Math.floor((y + 0.4) * 9) % 3 === 0 ? "#c33a2e" : Math.floor((y + 0.4) * 9) % 3 === 1 ? "#f2efe6" : "#2f55a0"), 9); P.cyl(0.16, 0.16, 1.7, -1.0, 7.5, ZS - 1.6, "#8f9494", 8);

  // ── your side: the Post's building behind the shelter, its door by the stop ──
  const PZ = 9.4, L = PZ + 3.4, HP = 6.6, lx = (z: number) => PZ - z, br = night ? "#87533f" : "#97604b";
  const front: Put = { at: [STOP.wall, 0, PZ], rot: [0, Math.PI / 2, 0] }, dr: [number, number, number, number] = [lx(3.25) - 0.52, 0.1, 1.04, 2.42], wn: [number, number, number, number] = [lx(8.7), 0.72, 4.3, 1.8];
  town.in(front, () => signs.bag.in(front, () => {
    const ups = [8.0, 5.2, 2.1, -0.9].map((z) => [lx(z) - 0.62, 3.72, 1.24, 1.5] as [number, number, number, number]);
    town.wall(L, HP, 0, 0, 0, (_x, y) => tone(br, y < 0.3 ? -0.3 : 0), [dr, wn, ...ups], 0.16); ups.forEach(([a, b, c, d], i) => town.window(a, b, -0.16, c, d, { bars: "cross", lit: night && i === 1 ? FLAT : 0, on: night && i === 1, curtain: null, seed: i }));
    town.door(dr[0], dr[1], -0.14, dr[2], dr[3], "#1f4238", { lit: POST, on: true, glazed: true });
    signs.bag.panel(wn[2], wn[3], wn[0] + wn[2] / 2, wn[1] + wn[3] / 2, -0.15, "#ffffff", { cell: postW, lit: POST } as any); for (let i = 0; i <= 4; i++) P.box(0.06, wn[3], 0.08, wn[0] + (wn[2] * i) / 4, wn[1] + wn[3] / 2, -0.08, "#1d3a33"); for (const y of [0, 1]) P.box(wn[2] + 0.1, 0.08, 0.12, wn[0] + wn[2] / 2, wn[1] + y * wn[3], -0.05, "#1d3a33"); P.box(wn[2] + 0.2, 0.1, 0.26, wn[0] + wn[2] / 2, wn[1] - 0.07, 0.08, "#a89f92");
    const fw = lx(2.4) - lx(8.9); P.box(fw, 0.72, 0.16, lx(8.9) + fw / 2, 3.02, 0.06, "#1d3a33", { shade: [0.82, 1] }); P.box(fw + 0.1, 0.09, 0.34, lx(8.9) + fw / 2, 3.42, 0.13, "#2f5348"); signs.bag.panel(3.4, 0.62, lx(6.5), 3.02, 0.145, "#ffffff", { cell: postN, lit: POST } as any);
    P.box(L, 0.16, 0.14, L / 2, HP - 0.5, 0.05, "#b5aca0"); P.box(L + 0.1, 0.12, 0.36, L / 2, HP + 0.05, 0.02, "#a89f92"); P.box(0.09, HP, 0.09, L - 0.3, HP / 2, 0.06, "#2f3134");
    // the sign that hangs out over the pavement, on its iron arm: square to anybody coming along
    const hx = lx(2.2); P.rod([hx, 3.62, 0], [hx, 3.62, 1.0], 0.022, "#1a1b1d", 6); P.rod([hx, 3.95, 0], [hx, 3.62, 0.72], 0.014, "#1a1b1d", 5); P.box(0.05, 0.8, 0.8, hx, 3.14, 0.55, "#1d3a33"); for (const q of [0.25, 0.85]) P.rod([hx, 3.62, q], [hx, 3.54, q], 0.01, "#1a1b1d", 4);
    signs.bag.panel(0.76, 0.76, hx - 0.03, 3.14, 0.55, "#ffffff", { cell: hang, rot: [0, -Math.PI / 2, 0], lit: AD } as any); signs.bag.panel(0.76, 0.76, hx + 0.03, 3.14, 0.55, "#ffffff", { cell: hang, rot: [0, Math.PI / 2, 0], lit: AD } as any);
    // the lamp over its door, the brass plate, bills on the wall behind the shelter
    P.rod([lx(3.25), 2.62, 0.02], [lx(3.25), 2.7, 0.3], 0.016, "#1a1b1d", 5); P.cyl(0.05, 0.14, 0.13, lx(3.25), 2.62, 0.32, "#1d3a33", 9); P.ball(0.055, lx(3.25), 2.54, 0.32, "#fff3d2", 8, 1, { lit: POST }); P.box(0.22, 0.3, 0.02, lx(2.5), 1.5, 0.012, "#c9a34a");
    for (const [z, y, w, h, c] of [[0.95, 1.75, 0.5, 0.7, "#c98a3a"], [0.4, 1.68, 0.46, 0.66, "#4f7a8a"], [-0.25, 1.78, 0.52, 0.72, "#b8473c"], [-0.85, 1.7, 0.46, 0.64, "#d8d2be"]] as [number, number, number, number, string][]) { P.box(w, h, 0.008, lx(z), y, 0.008, night ? tone(c, -0.35) : c, { rot: [0, 0, (r() - 0.5) * 0.09] }); for (let i = 0; i < 3; i++) P.box(w * 0.7, 0.05, 0.004, lx(z), y + h * 0.26 - i * 0.16, 0.014, night ? "#8d877c" : "#f0ece0"); }
  }));
  town.brick.quad([STOP.wall - 8, 0, -3.4], [STOP.wall, 0, -3.4], [STOP.wall, HP, -3.4], [STOP.wall - 8, HP, -3.4], br, { metre: [1 / 1.8, 1 / 1.2] });
  const board: Put = { at: [STOP.wall + 0.55, 0, 4.75], rot: [0, Math.PI / 2 - 0.9, 0] }; P.in(board, () => { for (const f of [1, -1]) P.box(0.52, 0.86, 0.03, 0, 0.44, f * 0.12, "#2a2c30", { rot: [f * -0.2, 0, 0] }); }); signs.bag.in(board, () => signs.bag.panel(0.46, 0.68, 0, 0.46, 0.142, "#ffffff", { cell: news, rot: [-0.2, 0, 0] } as any));
  marks.floor("blob", STOP.wall + 0.55, 4.75, 0.8, 0.8, "#0b0c0d", 0.5);

  // ── the other side of your road ──
  town.in({ at: [7.5, 0, -3.4], rot: [0, -Math.PI / 2, 0] }, () => { town.row(-18, 4, { seed: 27, plain: true, lit: (i) => (night ? ({ 1: { group: FLAT, which: ["down"] as const }, 2: { group: FLAT, which: ["up"] as const } } as any)[i] : undefined) }); });
  for (const [z, k, c] of [[-1.9, "saloon", night ? "#39465a" : "#46566d"], [13.4, "hatch", night ? "#5c2b2b" : "#7c3a36"]] as [number, "saloon" | "hatch", string][]) { parkedCar(T, P, { at: [4.25, 0, z], rot: [0, Math.PI, 0] }, k, c); marks.floor("blob", 4.25, z, 2.6, 5.4, "#08090a", 0.8); }

  // ── the shelter ──
  const put: Put = { at: shelter, rot: [0, Math.PI / 2, 0] }; busShelter(P, glass, put, { lit: STRIP, frame: night ? "#2c463f" : "#34564d", seat: "#a83a30", end: 1, open: true });
  signs.bag.in(put, () => { signs.bag.panel(0.5, 0.77, 0.98, 1.62, -0.655, "#ffffff", { cell: times, lit: AD } as any); signs.bag.quad([1.655, 0.5, -0.56], [1.655, 0.5, 0.42], [1.655, 1.96, 0.42], [1.655, 1.96, -0.56], "#ffffff", { cell: sunny, lit: AD } as any); });
  P.in(put, () => { P.box(0.56, 0.84, 0.03, 0.98, 1.62, -0.685, "#20332e"); P.box(0.05, 1.62, 1.12, 1.69, 1.23, -0.07, "#20332e"); });
  { const b = new Bag(T); b.in(put, () => b.panel(2.2, 1.0, -0.5, 1.68, -0.7, "#ffffff")); S.wire(b, scratchCanvas(), { order: 4 }); }
  // the stop's post and its flag, a bin, a pillar box over the road
  { const x = kerb - 0.4, z = -1.95; P.cyl(0.035, 0.035, 3.42, x, 1.71, z, "#2c463f", 7); P.box(0.47, 0.58, 0.022, x - 0.27, 3.1, z, "#20332e"); signs.bag.panel(0.45, 0.56, x - 0.27, 3.1, z + 0.013, "#ffffff", { cell: flag, lit: AD } as any); signs.bag.panel(0.45, 0.56, x - 0.27, 3.1, z - 0.013, "#ffffff", { cell: flag, rot: [0, Math.PI, 0], lit: AD } as any); }
  P.cyl(0.25, 0.22, 0.8, STOP.wall + 0.42, 0.44, 2.25, "#23262b", 12, { shade: [0.7, 1] }); P.cyl(0.27, 0.27, 0.07, STOP.wall + 0.42, 0.87, 2.25, "#30343a", 12);
  { const x = 1.1, z = ZF - 0.7, c = "#b0241c"; P.cyl(0.24, 0.24, 1.32, x, 0.72, z, c, 14, { shade: [0.72, 1] }); P.cyl(0.27, 0.27, 0.1, x, 0.06, z, "#1c1d1f", 14); P.cyl(0.28, 0.26, 0.09, x, 1.42, z, c, 14); P.ball(0.26, x, 1.46, z, c, 12, [1, 0.42, 1]); P.box(0.26, 0.045, 0.03, x, 1.2, z + 0.235, "#17181a"); P.box(0.18, 0.2, 0.02, x, 0.94, z + 0.238, "#ece7da"); marks.floor("blob", x, z, 0.8, 0.8, "#08090a", 0.6); }
  // the crossing's two lamps, chip paper that missed the bin
  const globes: P3[] = []; for (const [x, z] of [[STOP.cross[0] - 0.35, ZN + 0.5], [STOP.cross[1] + 0.35, ZF - 0.5]]) { for (let i = 0; i < 7; i++) P.cyl(0.05, 0.05, 0.36, x, 0.18 + i * 0.36, z, i % 2 ? "#ece9df" : "#17181a", 8); P.ball(0.17, x, 2.66, z, "#ffa02e", 11, 1, { lit: BEAC }); globes.push([x, 2.66, z]); }
  for (const [x, z, a] of [[-3.1, 2.8, 0.4], [-1.35, -0.7, 1.2], [-0.4, 3.4, 2.2]]) { P.cbox(0.2, 0.03, 0.15, 0.01, x, 0.02, z, "#d9d2c0", { rot: [0, a, 0.08] }); P.cbox(0.1, 0.035, 0.09, 0.01, x + 0.09, 0.03, z + 0.05, "#e9e4d6", { rot: [0.2, a + 0.5, 0] }); }
  for (const [x, z, a] of [[-2.2, 5.4, 0.3], [-3.2, 6.6, 1.9], [-0.75, 4.9, 2.6], [-0.7, 0.4, 0.9]]) green.leaves(x, z, 0.5, a, 0.015);
  marks.floor("blob", shelter[0] - 0.1, 0, 1.5, 3.4, "#08090a", night ? 0.3 : 0.45);

  // ── far off ──
  const far1 = night ? "#1a2136" : wet ? "#9aa7a8" : "#99a4ab", far2 = night ? "#182036" : wet ? "#a1adad" : "#a2acb2";
  flats(pic, 19, -50, 21, 31, far1, { lit: FLAT, share: night ? 0.3 : 0, seed: 7, pane: night ? "#141b2e" : "#8896a0" }); flats(pic, -24, -58, 18, 26, far2, { lit: FLAT, share: night ? 0.26 : 0, seed: 12, pane: night ? "#141b2e" : "#909da6" }); pic.cyl(1.3, 2.2, 36, 3.5, 18, -88, night ? "#1c2439" : "#a4aeb0", 10); S.bag(pic, { cast: false, name: "far" });
  const L1 = streetLamp(P, -2.9, -5.05, Math.PI / 2, { lit: LAMP, h: 6.2, arm: 1.2 }), L2 = streetLamp(P, 6.6, ZF - 0.4, 0, { lit: LAMP, h: 6.2, arm: 1.0 }), L3 = streetLamp(P, far + 0.3, 9.5, -Math.PI / 2, { lit: LAMP, h: 6.2, arm: 1.2 });
  // the telephone wires over your road, house to house
  for (const [z, y] of [[-2.2, 6.2], [2.6, 6.3], [6.8, 6.1]]) { let a: P3 = [STOP.wall, y, z]; for (let i = 1; i <= 7; i++) { const k = i / 7, b: P3 = [STOP.wall + (7.5 - STOP.wall) * k, y - 1.0 * k - Math.sin(k * Math.PI) * 0.45, z + 1.2 * k]; P.rod(a, b, 0.012, night ? "#0b0e16" : "#3a3f42", 3); a = b; } }

  // ── what is lit, and what it lights ──
  const halo = S.glows(18), chipAt: P3 = [-2.9, 1.65, ZS + 0.1], tube: P3 = [shelter[0], 2.3, 0];
  const h1 = halo.add([-2.9, 2.0, ZS + 0.5], 3.4, "#ff8a2a", 0), h2 = halo.add(tube, 1.2, "#ffe9c8", 0), hl = [L1, L2, L3].map((p) => halo.add(p, 1.3, "#ffb055", 0)), hb = globes.map((p) => halo.add(p, 0.75, "#ff9a2a", 0)), puff = [0, 1, 2, 3].map(() => halo.add([-1, 9, ZS - 1.6], 1.3, "#ff9a4a", 0));
  const key = S.keepLight(new T.PointLight("#ffeccc", 0, 7.5, 1.7)), orange = S.keepLight(new T.PointLight("#ff8f38", 0, 13, 1.35)); key.position.set(shelter[0] + 1.15, 1.95, 0.35); orange.position.set(-0.7, 1.75, -3.9);
  S.lit.value[LAMP] = night ? 1.5 : 0; S.lit.value[FLAT] = night ? 0.85 : 0; S.lit.value[POST] = night ? 0.42 : 0.12; hl.forEach((h) => (h.k = night ? 0.62 : 0)); if (night) S.beams([L1, L3].map((p) => ({ at: p, dir: [0, -1, 0] as P3, len: 5.6, r0: 0.16, r1: 2.3, color: "#ffb45e", k: 0.06 })));
  // with a real mirror the painted streaks only help it along
  const streak = S.mirror ? 0.45 : 1;
  S.switch("light", 1, (v) => { S.lit.value[STRIP] = (night ? 1.1 : 0.3) * v; S.lit.value[AD] = (night ? 0.62 : 0.12) * v; h2.k = (night ? 0.4 : 0.05) * v; key.intensity = (night ? 3.6 : 0.5) * v; ground.lamp(2, tube, 1.1, "#ffeed2", (night ? 0.5 : 0.12) * v * streak); halo.flush(); });
  S.switch("chips", 1, (v) => { S.lit.value[CHIP] = (night ? 1.0 : 0.5) * v; S.lit.value[NAME] = (night ? 0.95 : 0.35) * v; h1.k = (night ? 0.34 : 0.06) * v; orange.intensity = (night ? 7 : 0) * v; ground.lamp(0, chipAt, 2.0, "#ff9235", (night ? 1.15 : 0.35) * v * streak); ground.lamp(1, [-2.5, 3.0, ZS + 0.1], 2.3, "#ffa62e", (night ? 0.55 : 0.1) * v * streak); halo.flush(); });
  if (night) ground.lamp(3, L1, 0.12, "#ffb45e", 0.75 * streak);
  // the crossing's lamps blink out of step; a telly upstairs; the flue's steam
  S.onTime((t) => {
    const a = Math.sin(t * 3.6) > 0 ? 1 : 0; S.lit.value[BEAC] = (night ? 1.3 : 0.45) * (0.25 + 0.75 * a); hb.forEach((h) => (h.k = (night ? 0.62 : 0.08) * a)); S.lit.value[TV] = night ? 0.5 + 0.22 * Math.sin(t * 5.1) * Math.sin(t * 1.7) : 0;
    puff.forEach((h, i) => { const k = (t * 0.16 + i / 4) % 1; h.at = [-1 + k * 1.9 + Math.sin(t * 0.7 + i) * 0.1, 8.3 + k * 2.4, ZS - 1.6]; h.size = 0.55 + k * 1.7; h.k = (night ? 0.13 : 0) * Math.sin(k * Math.PI) * S.value("chips"); }); halo.flush();
  });
  const rn = S.rain(1, { wind: [0.9, 0.5], color: night ? "#ffe2bd" : "#dfe9ee" }); S.switch("rain", night ? 0.32 : wet ? 0.5 : 0, (v) => { rn.set(night ? v * 0.6 : v); rn.group.visible = v > 0.01; ground.u.uRain.value = Math.min(1, v * 1.7); });
  // somebody's chips, left on the bench
  { const b = new Bag(T), z = -0.02; b.cbox(0.2, 0.05, 0.15, 0.012, -2.96, 0.5, z, "#e9e2d0"); for (let i = 0; i < 9; i++) b.box(0.075, 0.016, 0.016, -2.99 + r() * 0.09, 0.535 + r() * 0.02, z - 0.03 + r() * 0.07, "#e0a63f", { rot: [r(), r() * 3, r()] }); const me = S.bag(b, { name: "chips" }); S.switch("box", 0, (v) => { me.visible = v > 0.5; }); }

  // ── people going home ──
  const hood = night || wet, coats = night ? ["#4b5568", "#5d3b3b", "#3c4c42", "#54506a"] : ["#6c7690", "#8a4a44", "#56705c", "#8a8270"];
  passers(S, hood ? { brolly: night ? "#3d4a63" : "#5b6b8a" } : { hat: "#4a4038", bag: "#d8d6cc" }, [{ from: [19, -12.7], to: [-23, -12.9], off: 21, coat: coats[0] }, { from: [-21, -13.1], to: [21, -12.8], off: 15.5, v: 1.4, coat: coats[1], size: 0.95 }, { from: [6.35, -4.2], to: [6.5, 30], off: 3, v: 1.2, wait: 14, coat: coats[2] }]);

  // ── the bus ──
  const bus = S.vehicle(theBus(T, kit, { day: !night }), [0, -60, 0], 0), bl = S.keepLight(new T.PointLight("#ffdd9c", 0, 11, 1.4)), bh = [...bus.heads, ...bus.tails].map((_, i) => halo.add([0, -20, 0], i < 2 ? 0.95 : 0.5, i < 2 ? "#fff0c8" : "#ff2a1a", 0)), bs = new Decals(T); bs.floor("blob", 0, 0, 3.6, 12, "#050607", 0.9); const bm = bs.mesh(); S.add(bm); S.keep(bs);
  const ways = Object.fromEntries(Object.entries(STOP.ways).map(([k, w]) => { const c = new T.CatmullRomCurve3(w.pts.map(([x, z]) => new T.Vector3(x, 0, z)), false, "centripetal"), len = c.getLength(); let zero = 0, best = 1e9; for (let i = 0; i <= 400; i++) { const p = c.getPointAt(i / 400), d = Math.hypot(p.x - w.stop[0], p.z - w.stop[1]); if (d < best) { best = d; zero = (i / 400) * len; } } return [k, { c, len, zero, seconds: w.seconds }]; })) as Record<string, { c: any; len: number; zero: number; seconds: number }>;
  const usual = night || wet ? "cross" : "street";
  let trip: { way: string; from: number; to: number; at: number; dur: number } | null = S.opt("bus", 0) ? { way: usual, from: 0, to: 0, at: 0, dur: 0.01 } : null;
  S.calls.bus = (q: { way?: string; from?: number; to?: number; seconds?: number } = {}) => { const way = q.way && ways[q.way] ? q.way : usual, w = ways[way], from = q.from ?? -w.zero, to = q.to ?? w.len - w.zero; trip = { way, from, to, at: S.t, dur: Math.max(0.05, q.seconds ?? w.seconds * (Math.abs(to - from) / w.len)) }; };
  S.onTime((t) => {
    const w = trip && ways[trip.way], x = trip ? Math.max(0, Math.min(1, (t - trip.at) / trip.dur)) : 0;
    // going by: at one speed. Pulling up: slower and slower. Leaving: the other way round
    const e = !trip ? 0 : trip.to === 0 && trip.from !== 0 ? 1 - Math.pow(1 - x, 2) : trip.from === 0 && trip.to !== 0 ? x * x : x, d = trip && w ? w.zero + trip.from + (trip.to - trip.from) * e : 0, on = !!trip && !!w && !(x >= 1 && (d >= w.len - 0.5 || d <= 0.5));
    bus.group.visible = bm.visible = on; if (!on) { bl.intensity = 0; bh.forEach((h) => (h.k = 0)); for (const i of [4, 5, 6]) ground.lamp(i, [0, 1, 0], 0.1, "#000", 0); return; }
    const k = Math.max(0, Math.min(1, d / w!.len)), p = w!.c.getPointAt(k), a = w!.c.getPointAt(Math.max(0, k - 2.6 / w!.len)), b = w!.c.getPointAt(Math.min(1, k + 2.6 / w!.len)), yaw = Math.atan2(b.x - a.x, b.z - a.z), at: P3 = [p.x, 0, p.z];
    bus.group.position.set(p.x, 0.012 * Math.sin(t * 17) * (x < 1 ? 1 : 0), p.z); bus.group.rotation.y = yaw; bm.position.set(...at); bm.rotation.y = yaw; bus.set("brake", trip!.to === 0 && x > 0.35 ? 1 : 0);
    [...bus.heads, ...bus.tails].forEach((q, i) => { bh[i].at = out(q, at, yaw); bh[i].k = night ? (i < 2 ? 0.8 : 0.6) : 0.12; });
    const mid = out([1.5, 1.7, 0], at, yaw); bl.position.set(...mid); const near = Math.max(0, 1 - Math.hypot(mid[0] - shelter[0], mid[2]) / 16); bl.intensity = night ? 5 * near : 0;
    ground.lamp(4, out([1.3, 1.6, 0.5], at, yaw), 4.2, "#ffd68a", (night ? 0.5 : 0.08) * streak); ground.lamp(5, bh[0].at, 0.7, "#fff0c8", (night ? 0.7 : 0.1) * streak); ground.lamp(6, bh[2].at, 0.7, "#ff3020", (night ? 0.75 : 0.12) * streak);
  });

  // ── Len's old car, for the day it pulls in ──
  const old = wet || S.opt("car", 0) > 0 ? oldHatch(T, kit) : null; if (old) { old.set("inside", 0.2); old.set("wet", 1); old.set("writing", 0); traffic(S, old, { in: STOP.wayIn, out: STOP.wayOut, start: 0, lamps: 1, wipers: 1, halo: 0.7 }); }

  S.town(town); S.greens(green); S.decals(marks); S.add(signs.mesh(S)); S.glass(glass, night ? 0.16 : 0.24);
}

// ═════════════════════════════════ build one ═════════════════════════════════

const BUILD: Partial<Record<StoryOutId, (S: Stage) => void>> = { rec: buildRec, carwash: buildWash, busstop: buildStop };

export function buildStoryOutSet(T: any, kit: StyleKit, tier: Quality3d, id: StoryOutId, o: SetOpts): BuiltSet {
  const S = new Stage(T, kit, tier, id, o);
  BUILD[id]?.(S);
  return S.done();
}
export type { Put };
