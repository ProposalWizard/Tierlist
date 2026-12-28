/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WHAT EVERY STORY PLACE OUTSIDE STANDS ON (story mode, 25 Dec 2026): its group, its light groups, its switches and
 * calls (`outsideControls()`), one sheet of signs, the skies, a car that drives in and out, people going by. The places
 * themselves: storySetsOut.ts (the Rec, the car wash, the bus stop), storyOutCage.ts, storyOutStreet.ts, storyOutGrounds.ts.
 */
import type { StyleKit } from "../style3d/kit";
import type { Quality3d } from "../three3d/quality";
import type { BuiltSet, SetOpts } from "./locations3d";
import type { MoodId } from "./types";
import { type Vehicle } from "./storyVehicles";
import { Town } from "./storyOutTown";
import { Bag, Beams, Decals, Glows, Greens, Limbs, Mirror, cv, litBank, mixHex, paintMat, passer, rainField, skyDome, tex, tone, type SkySpec, type Ground, type P3 } from "./storyOutKit";

export type StoryOutId = "rec" | "cage" | "carwash" | "busstop" | "terrace" | "city-training" | "carpark";
export const STORY_OUT_IDS: readonly StoryOutId[] = ["rec", "cage", "carwash", "busstop", "terrace", "city-training", "carpark"];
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
export class Signs {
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

export type Put = [number, number] | null;
export type Move = (loop: [number, number][], was: Put, fixed?: boolean) => Put;
/** What a place is built on: its group, its light groups, its switches, what to throw away after. */
export class Stage {
  readonly G: any; readonly lit = litBank(); readonly low: boolean; readonly mood: string; t = 0;
  /** What the puddles show (Medium and High): give it to groundMat. Low has the painted sky. */
  readonly mirror: Mirror | null; private groundMesh: any = null; private skyMesh: any = null;
  private own: any[] = []; private ups: ((t: number) => void)[] = [];
  private sws = new Map<string, { from: number; to: number; at: number; dur: number; apply?: (v: number) => void; last: number }>();
  calls: Record<string, (o: any) => void> = { room: (q: { move: Move }) => this.crowds.forEach((f) => f(q.move)) };
  private crowds: ((move: Move) => void)[] = [];
  /**
   * Everybody who is only a simple body (no face, no fingers) goes in here. Story mode calls room({ move }) on every cut:
   * `move` is given all the places he will be, and says how far to put him down from there, or null: leave him out.
   * `fixed`: he walks a pavement, he cannot be put anywhere else. (storyMode/room.ts; tests/star/storyStage.mts)
   */
  room(f: (move: Move) => void) { this.crowds.push(f); }
  constructor(readonly T: any, readonly kit: StyleKit, tier: Quality3d, readonly id: StoryOutId, readonly o: SetOpts) {
    this.G = new T.Group(); this.G.name = `set:${id}`; this.low = tier === "low"; this.mirror = this.low ? null : this.keep(new Mirror(T));
    // the director hands a set its mood's lamps: that is how a place knows its mood
    const m = (o.lamps as { mood?: MoodId }).mood ?? "overcast"; this.mood = m === "low-sun" ? "golden-hour" : m;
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
  rain(k: number, o: { wind?: [number, number]; color?: string; from?: number } = {}) { const r = this.keep(rainField(this.T, this.low, { k, ...o })); this.add(r.group); this.onTime((t) => r.update(t)); return r; }
  vehicle(v: Vehicle, at: P3, yaw: number) { v.group.position.set(...at); v.group.rotation.y = yaw; this.add(v.group); this.keep(v); this.onTime((t) => { if (v.group.visible) v.update(t); }); return v; }
}

/** The sky of each mood: every place outside has the same weather. */
export const SKIES: Record<string, SkySpec> = {
  "rain-day": { top: "#6e7e86", mid: "#8f9c9d", low: "#adb8b4", dark: "#6d7d86", light: "#a8b4b1", cover: 1.12, solid: 0.92, sun: [0.42, 0.78, 0.46], drift: 0.012 },
  overcast: { top: "#8496a3", mid: "#a3b0b7", low: "#c3cccc", dark: "#8395a1", light: "#c6d0d1", cover: 1.02, solid: 0.95, sun: [0.3, 0.7, -0.6], drift: 0.008 },
  "golden-hour": { top: "#53739f", mid: "#c79a8c", low: "#ffd08c", dark: "#8d6a72", light: "#ffc188", cover: 0.62, solid: 0.9, sun: [0.42, 0.16, -0.89], glow: "#ffb765", glowK: 0.55 },
  day: { top: "#4b83bd", mid: "#97c0de", low: "#dfecf0", dark: "#b4c6d3", light: "#ffffff", cover: 0.55, solid: 0.95, sun: [0.45, 0.72, 0.52] },
  "clear-cold": { top: "#4d8cc8", mid: "#8fc3e6", low: "#e6f0ec", dark: "#a9c6dc", light: "#ffffff", cover: 0.36, solid: 0.85, sun: [0.62, 0.46, 0.5] },
  "wet-sun": { top: "#4e8bc6", mid: "#86bbe4", low: "#f3ecd9", dark: "#8fa9c2", light: "#fffaf0", cover: 0.56, solid: 0.95, sun: [-0.5, 0.56, 0.66] },
  dawn: { top: "#5f79ab", mid: "#d8a79f", low: "#ffd9b4", dark: "#8c7d92", light: "#f9c3a8", cover: 0.66, solid: 0.85, sun: [0.42, 0.16, -0.89], glow: "#ffc48a", glowK: 0.4 },
  /** Night with rain in it: no stars, low cloud with the town's lamps on its underside. */
  "rain-night": { top: "#0b1020", mid: "#161c30", low: "#2c2a3a", dark: "#101526", light: "#2b2c42", cover: 1.12, solid: 0.92, sun: [-0.3, 0.85, 0.25], town: "#8a5328", townK: 0.62, drift: 0.01 },
  "street-night": { top: "#070c1c", mid: "#101a34", low: "#26304c", dark: "#141b30", light: "#2c3654", cover: 0.72, solid: 0.8, sun: [-0.3, 0.85, 0.25], town: "#7a4a24", townK: 0.55, stars: 0.5 },
};
/** What a puddle mirrors, painted: cloud, and a row of roofs from one direction to another (degrees, +x towards +z). */
export type Sheet = { g: CanvasRenderingContext2D; X: (deg: number) => number; Y: (slope: number) => number };
export const mirrorCloud = ({ g }: Sheet, r: () => number, dark: string, light: string, k = 0.32) => { for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 96, q = 14 + r() * 44, l = g.createRadialGradient(x, y, 0, x, y, q), c = i % 2 ? dark : light; l.addColorStop(0, `rgba(${c},${k})`); l.addColorStop(1, `rgba(${c},0)`); g.fillStyle = l; g.save(); g.translate(x, y); g.scale(1, 0.34); g.translate(-x, -y); g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } };
/** Paint it small and draw it up: everything in a puddle is soft. `k` how strongly it shows. */
export const smear = ({ g, X, Y }: Sheet, k: number, draw: (q: Sheet) => void) => { const [c, h] = cv(128, 32); h.setTransform(0.25, 0, 0, 0.25, 0, 0); draw({ g: h, X, Y }); g.save(); g.globalAlpha = k; g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, 128, 32, 0, 0, 512, 128); g.restore(); };
export const mirrorRoofs = (q: Sheet, d0: number, d1: number, houses: string, k = 0.6, pane = "rgba(240,232,206,0.9)") => smear(q, k, ({ g, X, Y }) => { for (let d = d0, i = 0; d < d1; d += 5, i++) { g.fillStyle = i % 4 === 3 ? mixHex(houses, "#b8a58c", 0.5) : houses; g.fillRect(X(d) - 0.5, Y(0.19), 8.2, 128); g.fillStyle = tone(houses, -0.18); g.beginPath(); g.moveTo(X(d) - 1, Y(0.19)); g.lineTo(X(d) + 1, Y(0.27)); g.lineTo(X(d) + 8, Y(0.27)); g.lineTo(X(d) + 9, Y(0.19)); g.fill(); g.fillStyle = pane; if (i % 2) g.fillRect(X(d) + 1, Y(0.15), 4, 6); g.fillRect(X(d) + 2, Y(0.07), 4, 6); } });
/** Hedges and trees a long way off. */
export const mirrorTrees = (q: Sheet, r: () => number, d0: number, d1: number, c: string, k = 0.6) => smear(q, k, ({ g, X, Y }) => { g.fillStyle = c; for (let d = d0; d < d1; d += 4) g.fillRect(X(d), Y(0.04 + r() * 0.075), 7, 128); });

/** A point in a vehicle's own frame, out in the place. */
export const out = (p: P3, at: P3, yaw: number): P3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [at[0] + p[0] * c + p[2] * s, at[1] + p[1], at[2] - p[0] * s + p[2] * c]; };

/**
 * A car with somewhere to go. Switch `car`: 0 not here yet, 1 stood in its place, 2 gone; over seconds it drives there.
 * Its shadow, its lamps' halos and (where the ground has slots for them) its lamps on the wet road go with it.
 * Switches: car, lamps, horn, wipers, window. Call: horn.
 */
export function traffic(S: Stage, v: Vehicle | null, o: { in: [number, number][]; out: [number, number][]; start?: number; lamps?: number; wipers?: number; shade?: [number, number]; back?: boolean; halo?: number; ground?: Ground; slots?: [number, number]; streak?: number }) {
  const { T } = S, curve = (p: [number, number][]) => new T.CatmullRomCurve3(p.map(([x, z]) => new T.Vector3(x, 0, z))), cin = curve(o.in), cout = curve(o.out), halo = S.glows(6), H = (v?.heads ?? []).map(() => halo.add([0, -20, 0], o.halo ?? 0.6, "#ffe9b8", 0));
  const sh = new Decals(T); sh.under(0, 0, ...(o.shade ?? [2.6, 5.2]) as [number, number], "#0b0c0d", 0.85); const sm = sh.mesh(); S.add(sm); S.keep(sh); if (v) S.vehicle(v, [0, 0, 0], 0);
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
export function passers(S: Stage, look: Parameters<typeof passer>[1], ways: { from: [number, number]; to: [number, number]; v?: number; wait?: number; off?: number; coat: string; size?: number; /** up on a walkway */ y?: number; /** he stands where he is, turned this way (radians) */ still?: number }[]) {
  const { T, kit } = S, people = new Limbs(T, kit, passer(T, look), ways.length, ways.map((w) => w.coat), { lean: 0.03, bob: 0.018 }), d = new Decals(T); S.add(people.mesh); S.keep(people); void d; people.mesh.name = "men";
  const put: Put[] = ways.map(() => [0, 0]);
  S.room((move) => ways.forEach((w, i) => { put[i] = move(w.still !== undefined ? [w.from] : Array.from({ length: 60 }, (_, k): [number, number] => [w.from[0] + ((w.to[0] - w.from[0]) * k) / 59, w.from[1] + ((w.to[1] - w.from[1]) * k) / 59]), put[i], true); }));
  S.onTime((t) => ways.forEach((w, i) => {
    if (!put[i]) { people.set(i, { x: w.from[0], z: w.from[1], yaw: 0, gone: 0, go: 0, y: -30 }, 1.32); return; }
    if (w.still !== undefined) { people.set(i, { x: w.from[0], z: w.from[1], yaw: w.still + Math.sin(t * 0.31 + i) * 0.12, gone: 0, go: 0, y: w.y ?? 0 }, 1.32, w.size ?? 1); return; }
    const L = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]), v = w.v ?? 1.25, T0 = L / v, round = T0 + (w.wait ?? 6), k = (((t + (w.off ?? 0)) % round) + round) % round, on = k < T0, gone = k * v;
    people.set(i, { x: w.from[0] + ((w.to[0] - w.from[0]) * gone) / L, z: w.from[1] + ((w.to[1] - w.from[1]) * gone) / L, yaw: Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]), gone, go: on ? 1 : 0, y: on ? w.y ?? 0 : -30 }, 1.32, w.size ?? 1);
  }));
  return people;
}

/** Park railings, bow-topped: one tile is 1 m across, 1.05 m up. */
export function railCanvas(color = "#3c4a42"): HTMLCanvasElement {
  const [c, g] = cv(256, 256); const line = (w: number, col: string, dx: number) => { g.strokeStyle = col; g.lineWidth = w; for (let i = 0; i < 4; i++) { const x = i * 64 + 16 + dx; g.beginPath(); g.moveTo(x, 256); g.lineTo(x, 30); g.arc(x + 16, 30, 16, Math.PI, 0); g.lineTo(x + 32, 256); g.stroke(); } g.beginPath(); g.moveTo(0, 74 + dx); g.lineTo(256, 74 + dx); g.moveTo(0, 226 + dx); g.lineTo(256, 226 + dx); g.stroke(); };
  line(6, tone(color, -0.35), 1); line(4.4, color, 0); line(1.3, tone(color, 0.3), -1.2);
  return c;
}
