/**
 * MIND THE WINDOW: running the game. A thumb pulls, a ball goes, the stars are counted.
 *
 * The moment you let go, nothing can change what the ball will do, so the whole kick is worked out
 * straight away, a little ahead of what you see, and written down sixty times a second (Flight).
 * What you watch is that recording. So the game knows a near miss is coming and can slow down for
 * it, and "Watch it back" is the very same kick, never a second go at it.
 */
import { FIRST, type Gift, gift, LOOKS, lookAt, type LookId } from "../../lib/toss/gifts";
import { draw } from "../../lib/toss/help";
import { secretOf, SHOW } from "../../lib/toss/secrets";
import * as T from "three";
import { opened, opening } from "./scene/files";
import { Governor } from "../../lib/star/three3d/governor";
import { FULL, pull } from "../../lib/toss/aim";
import { SETS } from "../../lib/toss/sets";
import { aimPath, BALL_R, Sim, STEP } from "../../lib/toss/sim";
import { type Count, Judge } from "../../lib/toss/stars";
import type { Ev, Kick, Level, SetId } from "../../lib/toss/types";
import { leg, legFrom, legOfStar, legsOf } from "../../lib/toss/legs";
import { ALL_OPEN, LEVELS, worldOf } from "../../lib/toss/worlds";
import { buzz, paidFor } from "./shell";
import { baseShot, type Cut, cutsFor, Lean } from "./director";
import { due, isOpen, keep, loadSave, type Save, starsOf, take, type Three } from "./save";
import { Bits } from "./scene/bits";
import { Guide } from "./scene/guide";
import { Stage, type Shot, type Tier } from "./scene/stage";
import { OPEN, prizeAt } from "./scene/secret";
import type { Pose } from "./scene/toys";
import { Sound } from "./sound";
import { ART } from "./worlds";
import { TITLE, titleShot } from "./worlds/garden/shots";

export type At = "load" | "title" | "play" | "won" | "watch" | "map" | "locker" | "gift" | "unlock" | "broken";
export interface Snap { /** why it could not open */ why?: string; at: At; /** kicks missed on this level, and the helps switched on for the next one */ missed: number; lined: boolean; drawn: boolean; /** the gift just taken */ gift?: Gift | null; load: number; i: number; flying: boolean; words: boolean; counts: Count[]; best: Three; got: Three; fresh: Three; shown: number; muted: boolean; teach: boolean; save: Save; /** which world is up, and which kick of a longer level this is (0 = the first) */ world: SetId; leg: number; /** the hidden thing you have just found */ prize?: string | null; /** the last kick of a world is on its way to the next one: nothing on the screen but that */ gone?: boolean }
/** The drawn thumb: where it went down, where it is now. Moved straight, without asking React. */
export interface Thumb { root: SVGSVGElement; line: SVGLineElement; from: SVGCircleElement; to: SVGCircleElement; trail: SVGPolylineElement }

type V = { x: number; y: number; z: number };
interface Still { p: [number, number, number]; q: T.Quaternion; poses: Pose[]; gap: number }
const NONE: Three = [false, false, false], RATE = 60, PER = Math.round(1 / STEP / RATE), HOLD = 0.045;

/** A won kick of this level, kept for watching back. */
interface Reel { level: Level; flight: Flight }
/** The flight from one kick to the next: where everything was, and how far along it is. */
interface Trip { t: number; secs: number; shot: Shot; way: T.CatmullRomCurve3; ball: V; q: T.Quaternion; /** the ball rides on this toy, from here to there on it */ on?: { i: number; a: V; b: V } }

/** One kick, written down. Frame 0 is the ball still on its spot. */
class Flight {
  stills: Still[] = []; marks: { t: number; c: Count[] }[] = []; over = false; inAt = -1; /** how far the ball's seat had been carried when it was struck */ seat: V = { x: 0, y: 0, z: 0 }; end = 0; closest = 0; near = false; giveUp = 9; /** when something hidden was hit, and which */ found = -1; prize = ""; slow: [number, number, number][] = []; private tail = 0;
  constructor(readonly sim: Sim, readonly judge: Judge, readonly kick: Kick, private read: () => Pose[], private count: () => Count[], private q: T.Quaternion, private drawn = false) { this.note(); this.still(); }
  private note() { const c = this.count(), l = this.marks[this.marks.length - 1]; if (!l || c.some((x, i) => x.done !== l.c[i].done || x.dead !== l.c[i].dead || x.have !== l.c[i].have)) this.marks.push({ t: this.sim.air, c }); }
  private still() { const { p } = this.sim.ball, m = this.sim.toy(this.sim.level.target)!.mouth(); this.stills.push({ p: [p.x, p.y, p.z], q: this.q.clone(), poses: this.read(), gap: m ? Math.hypot(p.x - m.p.x, p.y - m.p.y, p.z - m.p.z) - m.r : 9 }); }
  /** Work ahead for a few milliseconds. */
  run(ms: number) {
    const t0 = performance.now(), s = this.sim;
    while (!this.over && performance.now() - t0 < ms) {
      for (let i = 0; i < PER; i++) { if (this.drawn) draw(s); s.step(); this.judge.read(s); const w = s.ball.w, a = Math.hypot(w.x, w.y, w.z); if (a > 1e-4) this.q.premultiply(DQ.setFromAxisAngle(AX.set(w.x / a, w.y / a, w.z / a), a * STEP)).normalize(); }
      this.note(); this.still(); if (s.phase === "over" && (this.tail += 1 / RATE) > 0.4 && this.shown()) this.finish();
    }
  }
  /** A button that is opening is worth waiting for. */
  private shown() { if (this.found < 0) { const e = this.sim.events.find((x) => x.e === "does" && x.what === "found"); if (!e || e.e !== "does") return true; this.found = e.t; this.prize = e.toy; } return this.sim.air > this.found + SHOW; }
  private finish() {
    this.over = true; this.end = (this.stills.length - 1) / RATE; const ev = this.sim.events, id = this.sim.level.target, inn = ev.find((e) => e.e === "in"); let best = 1e9;
    this.stills.forEach((f, i) => { if (f.gap < best) { best = f.gap; this.closest = i / RATE; } });
    if (inn) { this.inAt = inn.t; const first = ev.find((e) => e.e === "hit" && e.toy === id && e.t > inn.t - 0.7), from = Math.max(0.12, inn.t - 0.42, Math.min(inn.t - 0.24, first ? first.t - 0.1 : 9)); this.slow.push([from, inn.t + 0.02, 0.45]); return; }
    const touch = ev.filter((e): e is Extract<Ev, { e: "hit" }> => e.e === "hit" && e.toy === id && e.part !== "outside" && e.part !== "body" && e.part !== "back"), last = touch[touch.length - 1];
    if (last || best < 0.13) { this.near = true; const t = last && last.t < this.closest + 0.6 ? last.t : this.closest; this.closest = t; this.slow.push([Math.max(0.1, t - 0.2), t + 0.12, 0.4]); }
    const a = this.stills[Math.min(this.stills.length - 1, Math.round(this.closest * RATE))], b = this.stills[Math.min(this.stills.length - 1, Math.round(this.closest * RATE) + 4)], sp = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) * 15;
    this.giveUp = Math.min(this.end, Math.max(0.55, this.closest + (sp > 1.6 ? 0.62 : 0.34))); if (this.found >= 0) this.giveUp = Math.max(this.giveUp, this.found + SHOW - 0.1);
  }
  at(t: number): V { const f = Math.min(this.stills.length - 1, Math.max(0, t * RATE)), i = Math.floor(f), k = f - i, a = this.stills[i].p, b = this.stills[Math.min(this.stills.length - 1, i + 1)].p; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k }; }
  get known() { return (this.stills.length - 1) / RATE; }
}
const DQ = new T.Quaternion(), AX = new T.Vector3(), SPOT_Q = new T.Quaternion().setFromEuler(new T.Euler(0.5, 0.8, 0.2));

export class Toss {
  readonly stage: Stage; readonly sound: Sound; snap: Snap; private subs = new Set<() => void>(); private guide!: Guide; private bits!: Bits; private gov!: Governor; private lean = new Lean(); private raf = 0; private was = 0; private dead = false;
  private whole: Level = TITLE; private level: Level = TITLE; private k = 0; private kept: Three = NONE; private reel: Reel[] = []; private show = 0; private trip: Trip | null = null; private back = 0; private seat: V = { x: 0, y: 0, z: 0 }; private seatWas: V = { x: 0, y: 0, z: 0 }; private off = { d: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } }; private seen: Shot | null = null; private sim!: Sim; private judge!: Judge; private flight: Flight | null = null; private wall = 0; private clock = 0; private steps = 0; private poses: Pose[] = []; private prev: Pose[] = []; private mix: Pose[] = []; private mend: { from: (Pose | undefined)[]; k: number; secs: number } | null = null;
  private play = 0; private rate = 1; private hold = 0; private evi = 0; private grab: { id: number; x: number; y: number; dx: number; dy: number; notch: number; pts: [number, number, number][] } | null = null; private aim: Kick | null = null; private lastKick: Kick | null = null; private drop = 1; private wonAt = 0; private popped = 0; private cheered = false; private fade = 0; private cuts: Cut[] = []; private cut = -1; private ghost = 0; private W = 390; private H = 844;
  thumb: Thumb | null = null; readonly calm: boolean;

  constructor(readonly root: HTMLElement, canvas: HTMLCanvasElement, private opt: { flick: boolean; film?: boolean }) {
    const save = loadSave(); this.calm = !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches; this.lean.calm = this.calm;
    this.snap = { at: "load", load: 0, i: 0, flying: false, words: false, counts: [], best: NONE, got: NONE, fresh: NONE, shown: 0, muted: save.muted, teach: false, save, world: "garden", leg: 0, missed: 0, lined: false, drawn: false };
    this.sound = new Sound(save.muted); this.stage = new Stage(canvas);
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.snap;
  private set(p: Partial<Snap>) { this.snap = { ...this.snap, ...p }; this.subs.forEach((f) => f()); }

  /** This phone opens the light way: the plainest picture, from the first frame. */
  private light = false;
  async start() {
    this.light = !this.opt.film && opening();
    this.stage.gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (!this.dead) { cancelAnimationFrame(this.raf); this.set({ at: "broken", why: "the 3D stopped" }); } });
    try {
      this.sound.fetch(); this.fit(); this.gov = new Governor({ start: "medium", name: "mind the window", onChange: (_r, i) => this.stage.setTier(this.light ? 3 : ([0, 0, 1, 2, 3] as Tier[])[i] ?? 3) }); this.gov.apply();
      const ask = new URLSearchParams(location.search), skip = Number(ask.get("skip")) || 0; if ((skip > 0 || ask.has("three")) && ALL_OPEN) { /* while we build: pretend it is tomorrow, and that a few levels are done */ const o = this.snap.save, stars = { ...o.stars }; for (const l of LEVELS.slice(0, FIRST)) stars[l.id] ??= [true, false, false]; const save = { ...o, stars, ahead: o.ahead + Math.min(99, Math.round(skip)) }; keep(save); this.set({ save }); }
      const deep = ask.get("level"), i = deep ? LEVELS.findIndex((l, n) => l.id === deep || n + 1 === Number(deep)) : -1;
      await this.into(LEVELS[i]?.set ?? "garden"); if (this.dead) return; if (LEVELS[i]) this.open(i); else this.title(); opened();
      // ?film: nothing moves by itself; whoever is filming asks for each frame
      if (this.opt.film) (globalThis as unknown as { __frameStep?: (ms: number, blind?: boolean) => void }).__frameStep = (ms, blind = false) => { if (this.snap.at === "load") return; this.blind = blind; this.wall += ms / 1000; this.fade = Math.min(1, this.fade + ms / 220); this.step(ms / 1000); };
      else { this.was = performance.now(); this.raf = requestAnimationFrame(this.tick); }
    } catch (e) { console.error(e); this.set({ at: "broken", why: e instanceof Error ? e.message : String(e) }); }
  }
  /** Put a world up (nothing to do if it is up already). Its files are only fetched now, and the last world is let go. */
  private async into(set: SetId) {
    const art = ART[set]; if (!art) throw new Error(`no picture of ${set}`); if (this.stage.art === art) return; const s = this.stage;
    this.flight = null; this.grab = null; this.trip = null; this.set({ at: "load", load: 0, flying: false, words: false, teach: false });
    await s.enter(art, (k) => this.set({ load: k * 0.9 })); if (this.dead) return; this.stage.dress(lookAt(this.snap.save.ball)); this.guide = new Guide(s.u); this.bits = new Bits(s.u); s.add(this.guide.group, this.guide.materials); s.add(this.bits.group, this.bits.materials); this.fit(); s.setTier(s.tier);
    const all = [...LEVELS.filter((l) => l.set === set).flatMap((l) => Array.from({ length: legsOf(l) }, (_, k) => leg(l, k))), art.map.level, ...(set === "garden" ? [TITLE] : [])]; await s.warm(all, (l) => new Sim(l)); this.sound.world(art.voice ?? null); this.sound.bed(art.bed); this.set({ load: 1, world: set });
  }
  /** Do this in that world, going there first if need be. */
  private there(set: SetId, then: () => void) { if (this.stage.art?.id === set) then(); else void this.into(set).then(() => { if (!this.dead) then(); }).catch((e) => { console.error(e); this.set({ at: "broken", why: e instanceof Error ? e.message : String(e) }); }); }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.gov?.dispose(); this.sound.dispose(); this.guide?.dispose(); this.bits?.dispose(); this.stage.dispose(); }
  fit() { const r = this.root.getBoundingClientRect(); if (!r.width || !r.height) return; this.W = r.width; this.H = r.height; this.stage.size(r.width, r.height, Math.min(globalThis.devicePixelRatio || 1, 2)); }

  // ------------------------------------------------------------ going places
  title() { this.there("garden", () => this.toTitle()); }
  private toTitle() { this.lay(TITLE); this.fade = 0; this.sound.evening(true); this.set({ at: "title", flying: false }); }
  /** Where Play goes: the first level you have not done, or the one you were on. */
  get next() { const ids = LEVELS.map((l) => l.id), s = this.snap.save, k = ids.findIndex((id, i) => !starsOf(s, id).some(Boolean) && isOpen(s, i)), was = ids.indexOf(s.at); return was >= 0 && isOpen(s, was) ? was : k < 0 ? 0 : k; }
  open(i: number) { this.there(LEVELS[i].set, () => this.toLevel(i)); }
  private toLevel(i: number) {
    const l = LEVELS[i]; this.lay(l); this.lastKick = null; this.guide.last(null); this.fade = 0; this.sound.evening(true); const first = !this.snap.save.met.includes(l.id), save = { ...this.snap.save, at: l.id, met: first ? [...this.snap.save.met, l.id] : this.snap.save.met }; keep(save);
    this.set({ at: "play", i, flying: false, words: first, counts: this.count(), best: starsOf(save, l.id), got: NONE, fresh: NONE, shown: 0, teach: i === 0 && !save.pulled, save, leg: 0, missed: 0, lined: false, drawn: false }); this.lineOut = false;
    if (l.opens && first && !this.calm) { const o = l.opens, b = baseShot(l), s = this.spot(); this.trip = { t: 0, secs: o.secs, shot: { at: new T.Vector3(...o.cam.at), look: new T.Vector3(...o.cam.look), fov: o.cam.fov, sharp: b.sharp }, way: new T.CatmullRomCurve3([new T.Vector3(...o.cam.at), ...(o.via ?? []).map((p) => new T.Vector3(...p)), b.at.clone()], false, "centripetal"), ball: { ...s }, q: SPOT_Q.clone() }; this.since = -o.secs; }
  }
  /** The way through all the worlds, standing in this one. */
  map(set: SetId = this.snap.world) { this.there(set, () => this.toMap()); }
  private toMap() { this.lay(this.stage.art!.map.level); this.fade = 0; this.away = false; this.sound.evening(true); this.set({ at: "map", flying: false, words: false, teach: false }); }
  // ------------------------------------------------------------ the locker and the daily gift
  private from: "title" | "map" = "title";
  /** A page over the picture: the game behind it stands still. */
  page(at: "locker" | "gift" | "unlock") { if (this.snap.at === "title" || this.snap.at === "map") this.from = this.snap.at; this.set({ at, gift: null }); }
  shut() { if (this.from === "map") this.map(); else this.title(); }
  /** Take today's. */
  claim() { const s = this.snap.save; if (!due(s)) return; const g = gift(s.taken), save = take(s, g); keep(save); this.set({ save, gift: g }); this.sound.play("three", 0.7, g.ball ? 1 : 1.2); if (g.ball) this.sound.play("cheer", 0.26, 1.06); navigator.vibrate?.(g.ball ? [14, 60, 14, 60, 30] : 14); }
  wear(id: LookId) { const s = this.snap.save; if (!s.balls.includes(id)) return; const save = { ...s, ball: id }; keep(save); this.stage.dress(lookAt(id)); this.set({ save }); }
  /** Switch a help on or off for the next kick. A long line is used up when the ball goes, a magnet only if it goes in. */
  help(k: "line" | "magnet") { const s = this.snap; if (s.flying) return; if (k === "line") { if (!this.lineOut && s.save.line > 0) this.set({ lined: !s.lined }); } else if (s.save.magnet > this.pulls.size) this.set({ drawn: !s.drawn }); }
  /** The long line has been paid for on this level. */
  private lineOut = false; /** which kicks of this go the magnet has had */ private pulls = new Set<number>();
  /** The map has been scrolled up past the garden: there is nothing to draw. */
  away = false;
  again() { this.guide.last(null); this.lastKick = null; this.ghost = 0; if (this.k) { this.flight = null; this.lay(this.whole); } else this.reset(); this.set({ leg: 0, at: "play", flying: false, words: false, counts: this.count(), got: NONE, fresh: NONE, shown: 0 }); }
  onward() { const i = this.snap.i + 1; if (LEVELS[i] && isOpen(this.snap.save, i)) this.open(i); else if (LEVELS[i] && !paidFor(worldOf(LEVELS[i]))) { this.from = "map"; this.page("unlock"); } else this.map(); }
  /** Read the three dares out again. */
  say() { this.sound.wake(); this.set({ words: !this.snap.words }); }
  mute() { const muted = !this.snap.muted, save = { ...this.snap.save, muted }; this.sound.mute(muted); keep(save); this.set({ muted, save }); }
  private blind = false; private since = -1; private misses = 0;

  /** Lay a level out from its first kick: toys, camera, a fresh ball. */
  private lay(whole: Level) { this.hummed.forEach((n) => this.sound.under(n, 0)); this.hummed.clear(); const l = leg(whole, 0); this.whole = whole; this.k = 0; this.kept = NONE; this.reel = []; this.trip = null; this.out = null; this.back = 0; this.seen = null; this.level = l; this.flight = null; this.grab = null; this.aim = null; this.mend = null; this.fresh(); this.stage.cam.position.set(...l.cam.at); this.lean.set(l === TITLE ? titleShot(0, this.calm) : l.id === "map" ? this.stage.art!.map.shot(0, this.calm) : baseShot(l)); const s = this.lean.update(0, {}); this.stage.look(s); this.stage.setLevel(l, this.sim); this.poses = this.read(); this.prev = this.poses; this.drop = 1; this.bits.clear(); this.bits.pull = this.sim.gk; this.guide.hide(); this.thumbOff(); this.misses = 0; this.pulls.clear(); this.since = -0.35; const m = this.sim.toy(l.target)?.mouth(); if (m) this.guide.target(m); }
  private fresh() { this.pz = null; if (this.snap.prize) this.set({ prize: null }); OPEN.clear(); this.snap.save.found.forEach((x) => OPEN.add(`secret-${x}`)); this.sim = new Sim(this.level); this.judge = new Judge(this.level); this.clock = 0; this.steps = 0; this.play = 0; this.rate = 1; this.evi = 0; this.seat = this.seatWas = this.sim.ridden().d; this.off = { d: this.seat, v: { x: 0, y: 0, z: 0 } }; }
  private read = () => this.stage.views.map((v) => v.read(this.sim.toy(v.id)!));
  /** The three dares as they stand: ones won on an earlier kick stay won, ones for a later kick wait. */
  private count = () => { const j = this.judge, k = this.k, kept = this.kept; return this.whole.stars.map((s, i): Count => { const at = legOfStar(this.whole, s); if (i && this.pulls.size) return { done: false, dead: true, have: 0, want: 1 }; /* the magnet only ever wins the first star */ return at === k ? j.star(i) : at < k ? { done: kept[i], dead: !kept[i], have: kept[i] ? 1 : 0, want: 1 } : { done: false, dead: false, have: 0, want: 1 }; }); };
  /** The ball's spot, wherever it has ridden to. */
  private spot(): V { const b = this.level.ball, d = this.seat; return { x: b[0] + d.x, y: b[1] + BALL_R + d.y, z: b[2] + d.z }; }
  private ride() { return this.sim.ride ? { d: this.seat, v: this.sim.ridden().v } : undefined; }
  /** A new ball on the same spot, everything back where it was, at once. */
  private reset() {
    const f = this.flight; if (f) { this.mend = { from: this.mix.map((p) => p.slice()), k: 0, secs: 0.24 }; const pts: V[] = []; for (let t = 0.03; t < Math.min(f.end, f.giveUp, 3); t += 0.034) pts.push(f.at(t)); this.guide.last(pts, 1); this.ghost = 1; }
    this.flight = null; this.out = null; this.back = 0; this.reel.length = this.k; this.fresh(); this.poses = this.read(); this.prev = this.poses; this.drop = 0; this.pulls.delete(this.k); if (this.snap.at === "play") { if (f && f.inAt < 0 && ++this.misses % 3 === 0) this.since = -0.3; this.set({ flying: false, missed: this.misses, counts: this.count() }); }
  }

  // ------------------------------------------------------------ the thumb
  down(id: number, x: number, y: number) {
    this.sound.wake(); if (this.snap.at === "watch") { this.endWatch(); return; } if (this.snap.at !== "play" || this.grab || y < this.H * 0.3 || (this.trip && this.trip.t < this.trip.secs * 0.82)) return;
    if (this.flight) { const f = this.flight; if (!f.over || f.inAt >= 0 || this.play < 0.25 || (this.pz && this.play < this.pz.t + 1.3)) return; this.reset(); } // a miss: go again the instant you touch
    this.grab = { id, x, y, dx: 0, dy: 0, notch: 0, pts: [[x, y, performance.now()]] }; this.aim = null; if (this.snap.words || this.snap.teach) this.set({ words: false, teach: false }); this.thumbAt(x, y, x, y, 0);
  }
  move(id: number, x: number, y: number) {
    const g = this.grab; if (!g || g.id !== id) return; g.dx = x - g.x; g.dy = y - g.y;
    if (this.opt.flick) { const l = g.pts[g.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 3) g.pts.push([x, y, performance.now()]); this.thumb?.trail.setAttribute("points", g.pts.slice(-40).map((p) => `${p[0]},${p[1]}`).join(" ")); return; }
    this.aim = pull(this.level, g.dx / this.H, g.dy / this.H); this.thumbAt(g.x, g.y, x, y, this.aim?.power ?? 0);
    if (!this.aim) { this.guide.hide(); g.notch = 0; return; }
    const i = this.snap.i; this.guide.show(aimPath(this.level, this.aim, this.snap.lined ? 1.3 : this.misses >= 4 ? 0.8 /* struggling: a longer look, and nobody says so */ : i < 3 ? 0.62 : i < 7 ? 0.52 : 0.44, this.snap.lined ? 0.06 : undefined, this.ride())); const n = Math.floor(this.aim.power * 12); if (n !== g.notch) { g.notch = n; this.sound.play("notch", 0.10 + this.aim.power * 0.16, 0.8 + this.aim.power * 0.5); navigator.vibrate?.(3); }
  }
  up(id: number, x: number, y: number, gone = false) {
    const g = this.grab; if (!g || g.id !== id) return; if (!gone) this.move(id, x, y); this.grab = null; this.thumbOff(); this.guide.hide(); const k = gone ? null : this.opt.flick ? this.flicked(g.pts) : this.aim; this.aim = null; if (k) this.shoot(k);
  }
  /** One swipe up the glass: which way it set off and how long it is. */
  private flicked(p: [number, number, number][]): Kick | null {
    if (p.length < 3) return null; const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (dy > -this.H * 0.03 || L < this.H * 0.04) return null;
    const s = p[Math.min(p.length - 1, Math.max(1, Math.round(p.length * 0.35)))], ax = s[0] - a[0], ay = s[1] - a[1], m = Math.hypot(ax, ay) || 1, len = Math.min(1, L / (this.H * 0.42)) * FULL;
    return pull(this.level, (-ax / m) * len, (-ay / m) * len);
  }
  private thumbAt(x0: number, y0: number, x: number, y: number, k: number) { const t = this.thumb; if (!t) return; t.root.style.opacity = "1"; if (this.opt.flick) return; const s = (e: Element, a: Record<string, number>) => { for (const n in a) e.setAttribute(n, String(a[n])); }; s(t.line, { x1: x0, y1: y0, x2: x, y2: y, "stroke-width": 5 - 3 * k }); s(t.from, { cx: x0, cy: y0 }); s(t.to, { cx: x, cy: y, r: 25 - 4 * k }); t.root.dataset.on = k > 0 ? "1" : "0"; }
  private thumbOff() { const t = this.thumb; if (t) { t.root.style.opacity = "0"; t.trail.setAttribute("points", ""); } }

  shoot(k: Kick) {
    if (this.flight) return; const s = this.sim; this.guide.showTarget(-1); this.lastKick = k; this.drop = 1; this.mend = null; this.trip = null; s.kick(k); this.off = s.ridden(); const drawn = this.snap.drawn; if (drawn) this.pulls.add(this.k); this.flight = new Flight(s, this.judge, k, this.read, this.count, SPOT_Q.clone(), drawn); this.flight.seat = { ...this.off.d }; this.flight.run(4); this.play = 0; this.rate = 1; this.evi = 0; this.hold = this.calm ? 0 : HOLD; this.popped = 0;
    const p = this.spot(), v = s.ball.v, sp = Math.hypot(v.x, v.z) || 1, d = { x: v.x / sp, y: 0, z: v.z / sp }; this.sound.play("kick", 0.55 + 0.45 * k.power, 0.94 + Math.random() * 0.1); this.bits.kick({ x: p.x, y: p.y - BALL_R, z: p.z }, d, k.power, this.under()); this.lean.shake(0.22 + 0.4 * k.power); this.lean.punch(0.35 + 0.75 * k.power); navigator.vibrate?.(8 + Math.round(k.power * 14));
    const o = this.snap.save, pay = this.snap.lined && !this.lineOut; if (pay) this.lineOut = true; const save = { ...o, kicks: o.kicks + 1, pulled: true, line: o.line - (pay ? 1 : 0) }; keep(save); this.set({ flying: true, words: false, teach: false, save, drawn: false });
  }

  /** What the ball is sitting on. */
  private under() { const b = this.level.ball; return this.sim.ride || b[1] > 0.02 ? "hard" : SETS[this.level.set]!.ground.at(b[0], b[2]); }

  // ------------------------------------------------------------ time
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); if (this.snap.at === "load" || this.snap.at === "locker" || this.snap.at === "gift" || (this.snap.at === "map" && this.away)) { /* between worlds: the new toys are out, but the ball is still in the old one */ this.was = now; return; } if (!this.gov.shouldDraw(now)) return; const dt = Math.min(0.05, Math.max(0, (now - this.was) / 1000)); this.was = now; this.gov.frame(now); this.wall += dt; this.fade = Math.min(1, this.fade + dt / 0.22); this.step(dt);
  };
  /** The last kick lands on the train, and the train takes it away. */
  private out: { t: number; secs: number; from: number; way: T.CatmullRomCurve3; shot: Shot; now: Shot; ball: T.Vector3; /** what it rides away on: which toy, and where on it the ball sits */ on: { i: number; at: V } } | null = null;
  private leave(f: Flight, shot: Shot) {
    const L = this.whole.leaves!, p = f.at(this.play), i = this.stage.views.findIndex((v) => v.id === L.on), on = { i, at: this.stage.views[i].local(this.mix[i], p) }, a = { x: this.mix[i][0], y: this.mix[i][1], z: this.mix[i][2] }; this.out = { on, t: 0, secs: this.calm ? 1.2 : L.secs, from: this.play, way: new T.CatmullRomCurve3([new T.Vector3(a.x, a.y, a.z), ...L.path.map((q) => new T.Vector3(...q))], false, "centripetal"), shot: { ...shot, at: shot.at.clone(), look: shot.look.clone() }, now: shot, ball: new T.Vector3(p.x, p.y, p.z) }; this.set({ gone: true }); this.sound.play("whoosh", 0.7, 0.62); this.sound.play("cheer", 0.3, 1.02, 0, 0.5);
  }
  private leaving(dt: number): Shot { const o = this.out!; o.t += dt; const u = Math.min(1, o.t / o.secs); o.way.getPointAt(Math.min(1, u * (0.45 + 0.55 * u)), o.ball); return this.riding(u); }
  /** Out of town on the train: down beside it first, then the camera lets it go and rises until you can see where it is heading. */
  private riding(u: number): Shot {
    const o = this.out!, { i, at: d } = o.on, v = this.stage.views[i], pose = this.mix[i]; pose[0] = o.ball.x; pose[1] = o.ball.y; pose[2] = o.ball.z; const b = v.place(pose, d); o.ball.set(b.x, b.y, b.z);
    const e = smooth(Math.min(1, o.t / (o.secs * 0.42))), up = smooth(Math.max(0, u - 0.45) / 0.55) + Math.max(0, o.t - o.secs) * 0.03, at = new T.Vector3(b.x + 5.5 + 3 * up, b.y + 2.3 + 25 * up, b.z + 5.2 + 19 * up), look = new T.Vector3(b.x - 3 + 4 * up, b.y + 0.3 + 5 * up, b.z - 1.5 - 42 * up);
    return (o.now = { at: o.shot.at.clone().lerp(at, e), look: o.shot.look.clone().lerp(look, smooth(Math.min(1, o.t / (o.secs * 0.22)))), fov: o.shot.fov + (62 - o.shot.fov) * e, sharp: [1, 90, 160] });
  }
  private step(dt: number) {
    const at = this.snap.at, f = this.flight; let shot: Shot, bt = dt;
    if (!f) { // the toys keep to their clock while you aim
      this.clock += dt; const want = Math.ceil(this.clock / STEP); while (this.steps < want) { if (this.steps === want - 1) { this.prev = this.read(); this.seatWas = this.sim.ridden().d; } this.sim.step(); this.steps++; } this.poses = this.read(); const k = 1 - (this.steps * STEP - this.clock) / STEP; if (this.sim.ride) { const a = this.seatWas, b = this.sim.ridden().d; this.seat = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; }
      this.mix = this.stage.views.map((v, i) => v.between(this.prev[i], this.poses[i], Math.min(1, Math.max(0, k)), this.mix[i] && this.mix[i].length === this.poses[i].length ? this.mix[i] : [])); if (this.mend) { const m = this.mend; m.k = Math.min(1, m.k + dt / m.secs); const e = m.secs > 0.5 ? smooth(m.k) : 1 - (1 - m.k) ** 3; this.mix = this.stage.views.map((v, i) => (m.from[i] && m.from[i].length === this.mix[i].length ? v.between(m.from[i], this.mix[i], e) : this.mix[i])); if (m.k >= 1) this.mend = null; }
      this.drop = Math.min(1, this.drop + dt / 0.26); this.since += dt; const T_ = this.sim.toy(this.level.target); if (T_?.clock) { const m = T_.mouth(); if (m) this.guide.target(m); } this.guide.showTarget(at === "play" ? this.since : -1);
      shot = at === "title" ? titleShot(this.wall, this.calm) : at === "map" ? this.stage.art!.map.shot(this.wall, this.calm) : this.carried(this.lean.update(dt, { pull: this.aim?.power, home: true }), this.seat); if (this.trip) shot = this.travel(shot, dt);
    } else {
      if (!f.over) f.run(this.play < 0.05 ? 5 : 7); if (this.hold > 0) this.hold -= dt; const slow = f.slow.find(([a, b]) => this.play >= a && this.play < b), want = at === "watch" ? this.cuts[this.cut]?.rate ?? 1 : slow && !this.calm ? slow[2] : 1; this.rate += (want - this.rate) * (1 - Math.exp(-dt / (want < this.rate ? 0.05 : 0.09))); if (at === "watch") this.rate = want;
      bt = dt * this.rate; if (this.hold <= 0) this.play = Math.min(this.play + bt, f.over ? 60 : f.known); this.pose(f); this.tell(f); { const L = LOOKS[lookAt(this.snap.save.ball)]; if (L.trail && !this.calm && this.hold <= 0 && this.play < (f.over ? f.end : 60) - 0.4) this.bits.trail(f.at(this.play), L.trail); }
      if (at === "watch") shot = this.watching(f); else { const m = this.sim.toy(this.level.target)!.mouth(), near = this.level.rolls ? 0 : f.over && (f.inAt >= 0 || f.near) ? Math.min(1, Math.max(0, (this.play - ((f.inAt >= 0 ? f.inAt : f.closest) - 0.55)) / 0.4)) : 0; const o = this.carry(), less = (p: V) => ({ x: p.x - o.x, y: p.y - o.y, z: p.z - o.z }); shot = this.carried(this.lean.update(dt, { ball: at === "won" ? undefined : less(f.at(this.play)), near, spot: m ? less(m.p) : undefined, off: this.sim.ride ? o : undefined, prize: this.pz ? { p: less(this.pz.p), k: smooth(Math.min(1, Math.max(0, (this.play - this.pz.t - 0.08) / 0.3))) * smooth(Math.min(1, Math.max(0, (this.pz.t + SHOW - 0.35 - this.play) / 0.3))) } : undefined }), o); }
      const V = this.last && at !== "watch" && f.inAt >= 0 && this.play > f.inAt + 0.3 && !this.busy ? this.whole.reveals : undefined; if (V) { this.back += dt; const k = smooth(Math.min(1, this.back / (this.calm ? 0.01 : V.secs))), c = V.cam; shot = { ...shot, at: shot.at.clone().lerp(new T.Vector3(...c.at), k), look: shot.look.clone().lerp(new T.Vector3(...c.look), k), fov: shot.fov + (c.fov - shot.fov) * k, sharp: [0.4, 80, 120] }; }
      if (this.out && at !== "watch") { shot = this.leaving(dt); if (at === "play" && this.out.t > this.out.secs * 0.86) this.win(f); } else if (at === "play" && f.over && f.inAt >= 0 && !this.busy && this.last && this.whole.leaves) { if (this.play > f.inAt + 0.16) this.leave(f, shot); }
      else if (at === "play" && f.over && !(this.busy && f.inAt >= 0)) { if (f.inAt >= 0) { if (this.last) { if (this.play > f.inAt + 0.62 && (!V || this.back > V.secs * 0.85)) this.win(f); } else if (this.play > f.end - 0.4) { if (f.sim.lost) this.reset(); else shot = this.onto(f, shot); /* only once it has really stopped */ } } else if (this.play > f.giveUp) this.reset(); }
      if (at === "won") this.pop(dt);
    }
    if (this.ghost > 0 && f) this.ghost = Math.max(0, this.ghost - dt * 3.2); this.guide.ghostShow = at === "play" || at === "won" ? this.ghost * (this.flight ? 1 : 0.9) : 0; this.bits.update(bt); this.seen = shot; this.paint(shot, dt);
  }
  private get last() { return this.k === legsOf(this.whole) - 1; }
  /** The camera rides with the ball's seat, and coasts to a stop once the ball has left it. */
  private carry(): V { const { d, v } = this.off, s = 0.5 * (1 - Math.exp(-this.play / 0.5)); return { x: d.x + v.x * s, y: d.y + v.y * s, z: d.z + v.z * s }; }
  private carried(s: Shot, d: V): Shot { if (d.x || d.y || d.z) { s.at.add(PV.set(d.x, d.y, d.z)); s.look.add(PV); } return s; }
  /** It is in, but there is more to come: the next kick is from here. The camera flies on with the ball. */
  private onto(f: Flight, shot: Shot): Shot {
    const c = f.marks[f.marks.length - 1].c; this.kept = c.map((x, i) => (legOfStar(this.whole, this.whole.stars[i]) <= this.k ? x.done : false)) as Three; this.reel.push({ level: this.level, flight: f });
    const n = this.whole.then![this.k], was = new Map(this.stage.views.map((v, i) => [v.id, this.mix[i].slice()])), ball = f.at(this.play), q = BQ.clone(); this.k++; const l = (this.level = legFrom(this.whole, this.k, f.sim)); this.flight = null; this.aim = null; this.grab = null; this.lastKick = null; this.guide.last(null); this.ghost = 0; this.misses = 0; this.fresh();
    this.stage.setLevel(l, this.sim); this.poses = this.read(); this.prev = this.poses; this.mix = this.poses.map((p) => p.slice()); const secs = this.calm ? 0.5 : n.secs ?? 1.5; this.mend = { from: this.stage.views.map((v) => was.get(v.id)), k: 0, secs }; this.drop = 1; this.since = -secs; const j = l.on ? this.stage.views.findIndex((v) => v.id === l.on) : -1, seat = j < 0 ? undefined : { i: j, a: this.stage.views[j].local(was.get(l.on!) ?? this.poses[j], ball), b: this.stage.views[j].local(this.poses[j], this.spot()) }; const b = baseShot(l); this.lean.set(b); this.lean.update(0, {});
    this.trip = { t: 0, secs, shot: { ...shot, at: shot.at.clone(), look: shot.look.clone() }, way: new T.CatmullRomCurve3([shot.at.clone(), ...(n.via ?? []).map((p) => new T.Vector3(...p)), b.at.clone()], false, "centripetal"), ball, q, on: seat };  const m = this.sim.toy(l.target)?.mouth(); if (m) this.guide.target(m); this.set({ flying: false, counts: this.count(), leg: this.k }); this.sound.play("whoosh", 0.5, 0.8); return shot;
  }
  /** On the way to the next kick. */
  private travel(to: Shot, dt: number): Shot {
    const g = this.trip!; g.t += dt; if (g.t >= g.secs) { this.trip = null; return to; } const e = smooth(g.t / g.secs), at = g.way.getPoint(e), end = g.way.points[g.way.points.length - 1]; at.addScaledVector(PV.copy(to.at).sub(end), e); const s = (i: 0 | 1 | 2) => g.shot.sharp[i] + (to.sharp[i] - g.shot.sharp[i]) * e;
    return { at, look: g.shot.look.clone().lerp(to.look, smooth(Math.min(1, (g.t / g.secs) * 1.15))), fov: g.shot.fov + (to.fov - g.shot.fov) * e, sharp: [s(0), s(1), s(2)] };
  }
  /** Everything where it was at this moment of the kick. */
  private pose(f: Flight) { const x = Math.min(f.stills.length - 1, Math.max(0, this.play * RATE)), i = Math.floor(x), a = f.stills[i], b = f.stills[Math.min(f.stills.length - 1, i + 1)], k = x - i; this.mix = this.stage.views.map((v, j) => { const o = this.mix[j] && this.mix[j].length === b.poses[j].length ? this.mix[j] : [], A = a.poses[j], B = b.poses[j]; for (let n = 0; n < B.length; n++) o[n] = A[n] + (B[n] - A[n]) * k; return o; }); BQ.copy(a.q).slerp(b.q, k); }
  /** Rain and engines, by how near the camera is. */
  private hums(s: Shot) { this.sound.under("rain", this.level.mood?.rain ?? 0); this.stage.views.forEach((v, i) => { const h = this.mix[i] && v.noise(this.mix[i]); if (!h) return; const d = Math.hypot(h.at.x - s.at.x, h.at.y - s.at.y, h.at.z - s.at.z); PV.set(h.at.x, h.at.y, h.at.z).project(this.stage.cam); this.sound.under(h.loop, h.k / (1 + (d / 6) ** 2), Math.max(-1, Math.min(1, PV.x)) * 0.6); this.hummed.add(h.loop); }); }
  private hummed = new Set<string>();
  private paint(s: Shot, dt: number) { this.hums(s);
    const f = this.flight, p = f ? f.at(this.play) : this.spot(); let squash: { d: V; k: number } | undefined;
    if (!f && this.trip) { const g = this.trip, e = smooth(Math.min(1, (g.t / g.secs) * 1.25)), a = g.ball; if (g.on) { const { a: A, b: B, i } = g.on, w = this.stage.views[i].place(this.mix[i], { x: A.x + (B.x - A.x) * e, y: A.y + (B.y - A.y) * e, z: A.z + (B.z - A.z) * e }); p.x = w.x; p.y = w.y; p.z = w.z; } else { p.x = a.x + (p.x - a.x) * e; p.z = a.z + (p.z - a.z) * e; p.y = a.y + (p.y - a.y) * e + Math.sin(e * Math.PI) * Math.min(0.35, 0.06 * Math.hypot(p.x - a.x, p.z - a.z)); } BQ.copy(g.q).slerp(SPOT_Q, e); }
    else if (!f) { BQ.copy(SPOT_Q); if (this.drop < 1) { const t = this.drop, h = t < 0.62 ? 0.34 * (1 - (t / 0.62) ** 2) : 0.05 * Math.sin(((t - 0.62) / 0.38) * Math.PI); p.y += h; if (t > 0.6 && t < 0.78) squash = { d: { x: 0, y: 1, z: 0 }, k: 0.9 }; } else if (this.aim) squash = { d: { x: 0, y: 1, z: 0 }, k: 1 - this.aim.power * 0.035 }; }
    else squash = this.squashAt(f); if (this.out && this.snap.at !== "watch") { p.x = this.out.ball.x; p.y = this.out.ball.y; p.z = this.out.ball.z; squash = undefined; }
    this.stage.u.uGlow.value = this.whole.leaves ? (this.out && this.snap.at !== "watch" ? 3 : 1.6) : 0; this.stage.post.last.fade.value = 0.15 + 0.85 * this.fade; if (!this.blind) this.stage.draw({ shot: s, ball: { p, q: BQ, squash }, poses: this.mix, t: this.wall, air: this.play, dt });
  }
  /** The ball gives when it is struck and when it lands, then rings back to round. */
  private squashAt(f: Flight) {
    let t0 = 0, d: V = { x: 0, y: 1, z: 0 }, sp = 5 + 6 * f.kick.power; const b = f.stills[Math.min(3, f.stills.length - 1)].p, a = f.stills[0].p, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; d = { x: (b[0] - a[0]) / l, y: (b[1] - a[1]) / l, z: (b[2] - a[2]) / l };
    for (const e of f.sim.events) { if (e.t > this.play) break; if (e.e === "hit" && e.bounce) { t0 = e.t; d = e.n; sp = e.speed; } }
    const age = this.play - t0 + (t0 === 0 && this.hold > 0 ? 0 : 0), A = Math.min(0.17, sp * 0.02); if (t0 === 0 && this.hold > 0) return { d, k: 1 - A * Math.sin((1 - this.hold / HOLD) * Math.PI * 0.5) }; if (age > 0.3 || age < 0) return undefined; return { d, k: 1 - A * Math.exp(-age / 0.055) * Math.cos(age * 62) };
  }

  /** Sounds, dust and shakes as the recording reaches them. */
  private tell(f: Flight) {
    const ev = f.sim.events, cam = this.stage.cam, live = this.snap.at !== "watch" || true;
    for (; this.evi < ev.length && ev[this.evi].t <= this.play; this.evi++) {
      const e = ev[this.evi]; if (!live) continue; const pan = (p: V) => Math.max(-1, Math.min(1, PV.set(p.x, p.y, p.z).project(cam).x)) * 0.6;
      if (e.e === "hit") { this.sound.knock(e.surf, e.part, e.speed, pan(e.at), this.rate); this.bits.hit(e.surf, e.at, e.n, e.speed); if (e.surf === "water") this.stage.views.forEach((v) => v.id === e.toy && v.splash(e.t, e.at.x, e.at.z, Math.min(1.4, 0.4 + e.speed / 6))); if (e.bounce && e.surf !== "grass") { this.lean.shake(Math.min(0.42, e.speed * 0.05)); if (e.speed > 3) navigator.vibrate?.(6); } }
      else if (e.e === "shut") { this.sound.play("lid", 1, 0.96 + Math.random() * 0.08); this.lean.shake(0.6); buzz("knock"); }
      else if (e.e === "clunk") this.sound.play(e.toy === "ladder" ? "ladder" : e.surf === "clay" ? "clay" : "lidback", Math.min(0.9, 0.25 + e.speed * 0.16), 0.95 + Math.random() * 0.1, pan(e.at));
      else if (e.e === "does" && e.what === "found") this.find(e.toy, e.t); else if (e.e === "does") this.sound.does(e.toy, e.what, pan(e.at)); else if (e.e === "topple") this.sound.play("topple", 0.7); else if (e.e === "through") this.sound.play("whoosh", 0.9, 1.1);
    }
    if (f.near && this.play > f.closest + 0.02 && !this.cheered) { this.cheered = true; this.sound.play("ooh", 0.42, 1.12); } if (this.play < 0.02) this.cheered = false;
    const m = [...f.marks].reverse().find((x) => x.t <= this.play); if (m && m.c !== this.snap.counts && this.snap.at === "play") this.set({ counts: m.c });
  }

  /** Something hidden is coming out: the rest waits for it. */
  private get busy() { return !!this.pz && this.play < this.pz.t + SHOW - 0.2; }
  private pz: { t: number; p: V } | null = null;
  /** The ball has hit something hidden. It is yours from now on, whatever becomes of the kick. */
  private find(toy: string, t: number) {
    this.sound.play("lidback", 0.8, 1.2); const s = secretOf(toy); if (!s || this.snap.at !== "play" || this.snap.save.found.includes(s.id)) return;
    const save = { ...this.snap.save, found: [...this.snap.save.found, s.id] }; keep(save); this.pz = { t, p: prizeAt(s) }; this.set({ save, prize: s.id }); this.sound.play("lid", 0.7, 1.3, 0, 0.18); this.sound.play("three", 0.75, 1.12, 0, 0.42); navigator.vibrate?.([14, 60, 14, 60, 30]);
  }

  // ------------------------------------------------------------ winning
  private win(f: Flight) {
    this.reel.push({ level: this.level, flight: f }); const got = f.marks[f.marks.length - 1].c.map((c) => c.done) as Three, before = starsOf(this.snap.save, this.whole.id), best = before.map((b, i) => b || got[i]) as Three, fresh = got.map((g, i) => g && !before[i]) as Three, save = { ...this.snap.save, magnet: Math.max(0, this.snap.save.magnet - this.pulls.size) /* only used up by a kick that went in */, stars: { ...this.snap.save.stars, [this.whole.id]: best } };
    keep(save); this.wonAt = 0; this.popped = 0; this.ghost = 0; this.set({ at: "won", gone: false, flying: false, got, fresh, best, shown: 0, save }); buzz("win");
  }
  private pop(dt: number) {
    this.wonAt += dt; const list = [0, 1, 2]; while (this.popped < 3 && this.wonAt > 0.12 + this.popped * 0.24) { const i = list[this.popped++]; if (this.snap.got[i]) this.sound.star(this.snap.got.slice(0, i).filter(Boolean).length); this.set({ shown: this.popped }); if (this.popped === 3) { const m = this.sim.toy(this.level.target)!.mouth(); if (this.snap.got.every(Boolean)) { this.sound.play("three", 0.7, 1, 0, 0.1); if (m && !this.calm) this.bits.cheer(m.p); } if (this.snap.best.every(Boolean) && this.snap.fresh.some(Boolean)) this.sound.play("cheer", 0.32, 1.06); } }
  }

  // ------------------------------------------------------------ watching it back
  /** The whole level from its first kick, one after another. */
  watch() { if (!this.reel.length || this.reel[this.reel.length - 1].flight.inAt < 0) return; this.show = 0; this.roll(); this.set({ at: "watch" }); }
  private roll() {
    const { level, flight: f } = this.reel[this.show], more = this.show < this.reel.length - 1; if (level !== this.level) { this.level = level; this.sim = f.sim; this.judge = f.judge; this.stage.setLevel(level, f.sim); this.mix = []; } this.flight = f; const m = f.sim.toy(level.target)!.mouth()!;
    const D = f.seat, by = (p: readonly number[]) => [p[0] + D.x, p[1] + D.y, p[2] + D.z] as [number, number, number]; this.cuts = cutsFor(D.x || D.z ? { ...level, cam: { ...level.cam, at: by(level.cam.at), look: by(level.cam.look) }, ball: by(level.ball) } : level, (t) => f.at(t), f.inAt, m.p, m.n, Math.min(f.end, f.inAt + (more ? 0.3 : 0.75)), this.stage.sunDir, more ? undefined : this.whole.reveals); this.play = this.cuts[0].from; this.evi = 0; this.cut = -1; this.bits.clear(); this.fade = more && !this.show ? 0.4 : 0.75; this.cheered = true; this.kicked = false;
  }
  private kicked = false;
  private watching(f: Flight): Shot {
    if (!this.kicked && this.play >= 0) { this.kicked = true; const p = f.at(0), q = f.at(0.1), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; this.sound.play("kick", 0.7, 0.86); this.bits.kick({ x: p.x, y: p.y - BALL_R, z: p.z }, { x: (q.x - p.x) / l, y: 0, z: (q.z - p.z) / l }, f.kick.power, this.under()); }
    let i = this.cuts.findIndex((c) => this.play < c.to); if (i < 0) { if (this.show < this.reel.length - 1) { this.show++; this.roll(); i = 0; } else { this.endWatch(); i = this.cuts.length - 1; } } if (i !== this.cut) this.cut = i; return this.cuts[i].shot(this.play);
  }
  private endWatch() { if (this.show < this.reel.length - 1) { this.show = this.reel.length - 1; this.roll(); } const f = this.flight; if (!f) return; this.play = Math.max(this.play, f.inAt + 0.62); this.evi = 1e9; this.popped = 3; /* the live camera has not moved since: it is still on the target */ this.set({ at: "won", shown: 3 }); }
}
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * k * (k * (k * 6 - 15) + 10); };
const BQ = new T.Quaternion(), PV = new T.Vector3();
