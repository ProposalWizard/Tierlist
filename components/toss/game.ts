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
import { deviceCaps, deviceKind, noteGpu3d, savedGpuName } from "../../lib/star/three3d/quality";
import { resScale, resScaleState } from "../../lib/star/three3d/resScale";
import { QUICK, quick } from "./scene/glsl";
import { FULL, pull } from "../../lib/toss/aim";
import { SETS } from "../../lib/toss/sets";
import { aimPath, BALL_R, Sim, STEP } from "../../lib/toss/sim";
import { type Count, Judge } from "../../lib/toss/stars";
import type { Ev, Kick, Level, SetId } from "../../lib/toss/types";
import { leg, legFrom, legOfStar, legsOf } from "../../lib/toss/legs";
import { after, ALL_OPEN, LEVELS, worldOf, WORLDS } from "../../lib/toss/worlds";
import { type Cover, drop, JOINS } from "../../lib/toss/joins";
import { GATE, HALL, IN, type Place, WAYS } from "../../lib/toss/portal";
import { Streak } from "./scene/streak";
import { ahead } from "./ahead";
import { Trek } from "./trek";
import { buzz, paidFor } from "./shell";
import { ALL_SHARP, type Cut, cutsFor } from "./director";
import { carried, Rig, smooth, carriedBall } from "./rig";
import { due, easiest, isOpen, keep, loadSave, locked, type Save, starsOf, take, type Three, towards } from "./save";
import { Bits } from "./scene/bits";
import { Stars } from "./scene/stars";
import { rivalAt, type Race, raceOf } from "../../lib/toss/race";
import { starAt, wide } from "../../lib/toss/hang";
import { TrailPaint } from "./scene/trailPaint";
import { Trail } from "./trail";
import { Cast, DashPlay, type Hand } from "./dash/dash";
import { fetchKids } from "./dash/kids";
import { Guide } from "./scene/guide";
import { Stage, type Shot, type Tier } from "./scene/stage";
import { OPEN, prizeAt } from "./scene/secret";
import type { Pose } from "./scene/toys";
import { Sound } from "./sound";
import { ART } from "./worlds";
import { TITLE, titleShot } from "./worlds/garden/shots";

/** A phone or a tablet: it has to colour every spot of its screen with a small chip and no fan. */
const device = () => ({ ua: navigator.userAgent, platform: navigator.platform, touchPoints: navigator.maxTouchPoints, dpr: globalThis.devicePixelRatio || 1 }); /* asked by name only: the site's currentDeviceInfo() and currentDeviceCaps() open a second 3D canvas to read the chip, and shut it again, right beside ours */
const isPhone = () => deviceKind(device()) !== "desktop";
export type At = "load" | "title" | "play" | "won" | "watch" | "map" | "locker" | "gift" | "unlock" | "lock" | "end" | "broken";
export interface Snap { /** not on a level, but at one of the places between them (lib/toss/portal.ts) */ place?: Place | null; /** turned round, on a level that starts facing the wrong way */ turned?: boolean; /** why it could not open */ why?: string; at: At; /** kicks missed on this level, and the helps switched on for the next one */ missed: number; lined: boolean; drawn: boolean; /** the gift just taken */ gift?: Gift | null; load: number; i: number; flying: boolean; words: boolean; counts: Count[]; best: Three; got: Three; fresh: Three; shown: number; muted: boolean; teach: boolean; save: Save; /** which world is up, and which kick of a longer level this is (0 = the first) */ world: SetId; /** the place the map stands still on is being fetched behind its picture */ coming?: boolean; leg: number; /** the hidden thing you have just found */ prize?: string | null; /** the last kick of a world is on its way to the next one: nothing on the screen but that */ gone?: boolean; /** on the way from one world to the next: the stars show over the picture, and a tap skips */ join?: boolean; /** what hides the picture while the worlds change over */ cover?: { kind: Cover; at: "on" | "off"; /** it is taking its time */ slow?: boolean } | null; /** the name of the place you are just coming into */ here?: string | null; /** the lock on the last level: how full it was, and is */ lock?: { from: number; to: number } | null }
/** The drawn thumb: where it went down, where it is now. Moved straight, without asking React. */
export interface Thumb { root: SVGSVGElement; line: SVGLineElement; from: SVGCircleElement; to: SVGCircleElement; trail: SVGPolylineElement }

type V = { x: number; y: number; z: number };
interface Still { p: [number, number, number]; q: T.Quaternion; poses: Pose[]; gap: number }
const NONE: Three = [false, false, false], RATE = 60, PER = Math.round(1 / STEP / RATE), HOLD = 0.045;

/** A won kick of this level, kept for watching back. */
interface Reel { level: Level; flight: Flight }
/** The ball on its way to where the next kick is taken, while the camera walks round to it. */
interface Hop { t: number; secs: number; ball: V; q: T.Quaternion; /** the ball rides on this toy, from here to there on it */ on?: { i: number; a: V; b: V } }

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

/** A place in the game to come back to. */
export interface Spot { to: "title" | "map" | "level" | "gate" | "hall"; i?: number; set?: SetId }
export class Toss {
  readonly stage: Stage; readonly sound: Sound; snap: Snap; private subs = new Set<() => void>(); private guide!: Guide; private bits!: Bits; private gov!: Governor; readonly rig = new Rig(); private raf = 0; private was = 0; private dead = false;
  private whole: Level = TITLE; private level: Level = TITLE; private k = 0; private kept: Three = NONE; private reel: Reel[] = []; private show = 0; private hop: Hop | null = null; private ahead: Level | null = null; private back = 0; private seat: V = { x: 0, y: 0, z: 0 }; private seatWas: V = { x: 0, y: 0, z: 0 }; private off = { d: { x: 0, y: 0, z: 0 }, v: { x: 0, y: 0, z: 0 } }; private seen: Shot | null = null; private sim!: Sim; private judge!: Judge; private flight: Flight | null = null; private wall = 0; private clock = 0; private steps = 0; private poses: Pose[] = []; private prev: Pose[] = []; private mix: Pose[] = []; private mend: { from: (Pose | undefined)[]; k: number; secs: number } | null = null;
  private play = 0; private rate = 1; private hold = 0; private evi = 0; private grab: { id: number; x: number; y: number; dx: number; dy: number; notch: number; pts: [number, number, number][] } | null = null; private aim: Kick | null = null; private lastKick: Kick | null = null; private drop = 1; private wonAt = 0; private popped = 0; private cheered = false; private fade = 0; private cuts: Cut[] = []; private cut = -1; private ghost = 0; private W = 390; private H = 844;
  thumb: Thumb | null = null; readonly calm: boolean;

  constructor(readonly root: HTMLElement, canvas: HTMLCanvasElement, private opt: { flick: boolean; film?: boolean; /** the phone took the 3D away: come back to here, drawn the light way */ again?: Spot }) {
    const save = loadSave(); this.calm = !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches; this.rig.lean.calm = this.calm;
    this.snap = { at: "load", load: 0, i: 0, flying: false, words: false, counts: [], best: NONE, got: NONE, fresh: NONE, shown: 0, muted: save.muted, teach: false, save, world: "garden", leg: 0, missed: 0, lined: false, drawn: false };
    this.sound = new Sound(save.muted); quick(isPhone() || (ALL_OPEN && new URLSearchParams(location.search).has("phone"))); this.stage = new Stage(canvas);
    if (!savedGpuName()) try { const gl = this.stage.gl.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); noteGpu3d(String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || "")); } catch { /* it keeps its name to itself */ }
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.snap;
  private set(p: Partial<Snap>) { this.snap = { ...this.snap, ...p }; this.subs.forEach((f) => f()); }

  /** Where you are, or are on your way to. */
  private spot_: Spot = { to: "title" }; private fell = false; /** when it was ready to play */ since_ = 0;
  /** The phone has taken the 3D away (it ran out of room, or its graphics stopped). Whoever made this game makes a new one (MindTheWindow.tsx); nothing that was won is lost. */ onFall: ((back: Spot) => void) | null = null;
  private fall() { if (this.dead || this.fell) return; this.fell = true; cancelAnimationFrame(this.raf); if (this.onFall) { this.set({ at: "load", load: 0 }); this.onFall(this.spot_); } else this.stop("the 3D stopped"); }
  /** It cannot go on: say so, with a button. */
  stop(why: string) { this.fell = true; cancelAnimationFrame(this.raf); this.set({ at: "broken", why }); }
  private broke(e: unknown) { if (this.dead || this.fell) return; if (this.stage.gl.getContext().isContextLost()) this.fall(); else this.set({ at: "broken", why: e instanceof Error ? e.message : String(e) }); }
  /** Back to where you were. */
  private return_(b: Spot) { if (b.to === "level") this.open(b.i!); else if (b.to === "map") this.map(b.set); else if (b.to === "gate") this.gate(); else if (b.to === "hall") this.hall(); else this.title(); }
  /** This phone opens the light way: the plainest picture, from the first frame. */
  private light = false;
  async start() {
    this.light = (!this.opt.film && opening()) || !!this.opt.again;
    this.stage.gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.fall(); });
    try {
      this.sound.fetch(); this.fit(); const caps = deviceCaps({ ...device(), gpu: savedGpuName() ?? "", cssPixels: innerWidth * innerHeight }); this.gov = new Governor({ start: "medium", slowFloor: caps.slowFloor, name: "mind the window", onChange: (r, i) => this.stage.setTier(this.light ? 3 : ((QUICK ? [1, 1, 1, 2, 3] : [0, 0, 1, 2, 3]) as Tier[])[i] ?? 3, r.pixelRatio) }); { /* an Android phone also draws fewer pixels by itself when it falls behind, before anything else is given up */ this.stage.cap = caps.maxPixelRatio; if (caps.scaled) { resScale.floor = Math.max(0.55, Math.min(1, caps.minPixelRatio / caps.maxPixelRatio)); resScaleState.active = true; this.stage.share = resScale.scale; const off = resScale.onChange((k) => { this.stage.share = k; this.fit(); }); this.unscale = () => { off(); resScaleState.active = false; }; } } this.gov.apply();
      const ask = new URLSearchParams(location.search), skip = Number(ask.get("skip")) || 0; if ((skip > 0 || ask.has("three")) && ALL_OPEN) { /* while we build: pretend it is tomorrow, and that a few levels are done */ const o = this.snap.save, stars = { ...o.stars }; for (const l of LEVELS.slice(0, FIRST)) stars[l.id] ??= [true, false, false]; const save = { ...o, stars, ahead: o.ahead + Math.min(99, Math.round(skip)) }; keep(save); this.set({ save }); }
      const at_ = ALL_OPEN && (["gate", "hall"] as const).find((p) => ask.has(p)); if (at_) { await this.into(at_ === "gate" ? "moon" : "hall"); if (this.dead) return; if (at_ === "gate") this.gate(); else this.toHall(); opened(); } /* while we build: straight there */
      const deep = ask.get("level"), i = deep ? LEVELS.findIndex((l, n) => l.id === deep || n + 1 === Number(deep)) : -1;
      if (this.opt.again) { const b = this.opt.again, set: SetId = b.to === "level" ? LEVELS[b.i!].set : b.to === "map" ? b.set ?? "garden" : b.to === "gate" ? "moon" : b.to === "hall" ? "hall" : "garden"; await this.into(set); if (this.dead || this.fell) return; this.return_(b); opened(); } else if (at_) { /* there already */ } else { await this.into(LEVELS[i]?.set ?? "garden"); if (this.dead) return; if (ask.has("lock") && ALL_OPEN) this.lock(LEVELS.findIndex((l) => l.finale && (i < 0 || l.set === LEVELS[i].set)), Number(ask.get("lock")) || 0.62); /* while we build: what the lock looks like */ else if (LEVELS[i]) this.open(i); else this.title(); opened(); }
      if (this.fell) return; this.since_ = performance.now();
      // ?film: nothing moves by itself; whoever is filming asks for each frame
      if (this.opt.film || ALL_OPEN) (globalThis as unknown as { __toss?: Toss }).__toss = this;
      if (this.opt.film) (globalThis as unknown as { __frameStep?: (ms: number, blind?: boolean) => void }).__frameStep = (ms, blind = false) => { if (this.snap.at === "load" || this.moving) return; this.blind = blind; this.wall += ms / 1000; this.fade = Math.min(1, this.fade + ms / 220); this.step(ms / 1000); };
      else { this.was = performance.now(); this.raf = requestAnimationFrame(this.tick); }
    } catch (e) { console.error(e); this.broke(e); }
  }
  /** Put a world up (nothing to do if it is up already). Its files are only fetched now, and the last world is let go. */
  private async into(set: SetId, quiet = false) {
    const art = ART[set]; if (!art) throw new Error(`no picture of ${set}`); if (this.stage.art === art) return; const s = this.stage;
    this.flight = null; this.grab = null; this.hop = null; this.rig.trip = null; if (!quiet) this.set({ at: "load", load: 0, flying: false, words: false, teach: false });
    const kids = LEVELS.some((l) => l.set === set && l.dash) ? fetchKids() : null; kids?.catch(() => undefined); this.dash = null; this.cast = null;
    await s.enter(art, quiet ? undefined : (k) => this.set({ load: k * 0.9 })); if (this.dead) return; this.stage.dress(lookAt(this.snap.save.ball)); this.guide = new Guide(s.u); this.bits = new Bits(s.u); this.streak = new Streak(s.u); s.add(this.streak.mesh, [this.streak.material]); s.add(this.guide.group, this.guide.materials); this.hang = new Stars(s.u); s.add(this.hang.group, this.hang.materials); { const ls = WORLDS.find((w) => w.id === set)?.levels ?? []; this.tpaint?.dispose(); this.trail = new Trail(art.map.trail, Math.max(2, ls.length)); this.tpaint = new TrailPaint(s.u, this.trail); s.add(this.tpaint.mesh, [this.tpaint.mesh.material]); this.mapMarks(); } s.add(this.bits.group, this.bits.materials); if (kids) { this.cast = new Cast(await kids, s); if (this.dead) return; s.add(this.cast.group, this.cast.mats); } this.fit(); s.setTier(s.tier);
    const all = [...LEVELS.filter((l) => l.set === set).flatMap((l) => Array.from({ length: legsOf(l) }, (_, k) => leg(l, k))), art.map.level, ...(set === "garden" ? [TITLE] : set === "moon" ? [GATE] : [])]; await s.warm(all, (l) => new Sim(l)); this.sound.world(art.voice ?? null); this.sound.bed(art.bed); this.set({ load: 1, world: set });
  }
  /** Do this in that world, going there first if need be. */
  private there(set: SetId, then: () => void) { if (this.coming) { const c = this.coming; if (this.stage.art?.id !== set || this.moving) this.set({ at: "load", load: 0.3 }); void c.then(() => { if (!this.dead) this.there(set, then); }); return; } if (this.stage.art?.id === set) then(); else void this.into(set).then(() => { if (!this.dead) then(); }).catch((e) => { console.error(e); this.broke(e); }); }
  private unscale = () => {};
  dispose() { this.dead = true; this.unscale(); cancelAnimationFrame(this.raf); this.gov?.dispose(); this.sound.dispose(); this.guide?.dispose(); this.bits?.dispose(); this.stage.dispose(); }
  fit() { const r = this.root.getBoundingClientRect(); if (!r.width || !r.height) return; this.W = r.width; this.H = r.height; this.stage.size(r.width, r.height, Math.min(globalThis.devicePixelRatio || 1, 2)); }

  // ------------------------------------------------------------ going places
  title() { this.spot_ = { to: "title" }; this.there("garden", () => this.toTitle()); }
  private toTitle() { this.lay(TITLE); this.fade = 0; this.sound.evening(true); this.set({ at: "title", flying: false }); }
  /** Where Play goes: the first level you have not done, or the one you were on. */
  get next() { const ids = LEVELS.map((l) => l.id), s = this.snap.save, k = ids.findIndex((id, i) => !starsOf(s, id).some(Boolean) && isOpen(s, i)), was = ids.indexOf(s.at); return was >= 0 && isOpen(s, was) ? was : k < 0 ? 0 : k; }
  open(i: number, hunt = false) { this.hunting = hunt; if (locked(this.snap.save, i)) return this.lock(i); this.spot_ = { to: "level", i }; this.there(LEVELS[i].set, () => this.toLevel(i)); }
  private toLevel(i: number, joined = false) {
    const l = LEVELS[i]; this.spot_ = { to: "level", i }; this.lay(l); this.lastKick = null; this.guide.last(null); this.fade = 0; this.sound.evening(true); const first = !this.snap.save.met.includes(l.id), save = { ...this.snap.save, at: l.id, met: first ? [...this.snap.save.met, l.id] : this.snap.save.met }; keep(save);
    this.set({ at: "play", i, turned: false, flying: false, words: first, counts: this.count(), best: starsOf(save, l.id), got: NONE, fresh: NONE, shown: 0, teach: i === 0 && !save.pulled, save, leg: 0, missed: 0, lined: false, drawn: false, join: false, gone: false, lock: null }); this.lineOut = false; this.trek = null; this.stay = false;
    const w = worldOf(l), n = WORLDS[w].levels.length - WORLDS[w].levels.indexOf(l); if (n <= 3 && after(w) >= 0 && paidFor(after(w))) ahead(WORLDS[after(w)].id); // nearly there: fetch the next world quietly
    if (l.opens && first && !this.calm && !joined) { const o = l.opens, s = this.spot(), v = (p: readonly number[]) => new T.Vector3(p[0], p[1], p[2]); this.rig.last = { at: v(o.cam.at), look: v(o.cam.look), fov: o.cam.fov, sharp: ALL_SHARP }; this.rig.onward(this.level, this.sim, { ball: () => s, rest: s, left: o.secs, via: o.via ?? [], most: o.secs }); this.since = -o.secs; this.looking = true; }
  }
  /** The way through all the worlds, standing in this one. */
  map(set: SetId = this.snap.world) { this.hunting = false; this.spot_ = { to: "map", set }; this.there(set, () => this.toMap()); }
  private toMap() { this.spot_ = { to: "map", set: this.stage.art!.id as SetId }; this.mapMarks(); this.lay(this.stage.art!.map.level); this.fade = 0; this.away = false; this.sound.evening(true); this.trek = null; this.set({ at: "map", flying: false, words: false, teach: false, join: false, gone: false, cover: null, lock: null }); }
  // ------------------------------------------------------------ the ring on the Moon, and the doors above the clouds
  /** The end of the Moon: a ring of light opens in the dust. */
  gate() { this.spot_ = { to: "gate" }; this.there("moon", () => { this.lay(GATE); this.fade = 0; this.set({ at: "play", place: "gate", flying: false, words: false, teach: false, join: false, gone: false, cover: null, lock: null }); this.since = -2.4; this.sound.play("whoosh", 0.8, 0.5, 0, 1.0); this.sound.play("three", 0.5, 0.7, 0, 1.3); const c = GATE.cam, v = (p: readonly number[]) => new T.Vector3(p[0], p[1], p[2]), s = this.spot(); if (!this.calm) { this.rig.last = { at: v([c.at[0] - 5, c.at[1] + 3.6, c.at[2] + 5]), look: v([c.look[0] + 2, c.look[1] + 5, c.look[2] - 12]), fov: 58, sharp: ALL_SHARP }; this.rig.onward(this.level, this.sim, { ball: () => s, rest: s, left: 2.2, via: [], most: 2.2 }); this.looking = true; } }); }
  hall() { this.spot_ = { to: "hall" }; this.there("hall", () => this.toHall()); }
  /** `fly`: you come out of the sky, past every door, and land before the first. */
  private toHall(fly = false) {
    this.spot_ = { to: "hall" }; const first = !this.snap.save.hall, save = { ...this.snap.save, hall: true }; if (first) keep(save); this.trek = null; this.lay(HALL); this.fade = fly ? 1 : 0; this.set({ at: "play", place: "hall", save, flying: false, words: false, teach: false, join: false, gone: false, lock: null }); this.sound.evening(true);
    if (fly && !this.calm) { this.part = "in"; this.trek = new Trek(IN, null, this.spot(), this.rig.last!); this.since = -this.trek.secs; this.set({ gone: true }); }
  }
  /** The ball has gone through. What is behind is put up while the light fills the picture. */
  private through() {
    if (this.part) return; const from = this.whole.place, kind: Cover = from === "gate" ? "sun" : "sky", t0 = performance.now(), wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)), to: SetId = from === "gate" ? "hall" : "garden"; this.part = "over"; this.skip = false; this.set({ cover: { kind, at: "on" } }); this.sound.play("whoosh", 0.8, 0.6); this.sound.play("cheer", 0.24, 1.05, 0, 0.1);
    void wait(420).then(() => { this.moving = true; return this.into(to, true); }).then(async () => { while (!this.skip && performance.now() - t0 < (this.calm ? 450 : 1100)) await wait(60); if (this.dead) return; this.moving = false; this.skip = false; this.part = ""; this.was = performance.now(); if (from === "gate") this.toHall(true); else { this.mapS = this.mapTo = 0; this.toMap(); this.fade = 1; } this.set({ cover: { kind, at: "off" } }); this.uncover(); })
      .catch((e) => { console.error(e); this.moving = false; this.part = ""; if (!this.dead) this.broke(e); });
  }
  /** Straight to a door, for a tap on its name: the kick that goes there. */
  knock(i: number) { if (this.part) { this.hurry(); return; } if (this.snap.place !== "hall" || this.grab || this.rig.trip) return; if (this.flight) { if (this.flight.inAt >= 0) return; this.reset(); } this.shoot(WAYS[i]); }
  /** The names over the doors follow every picture. */ onDoors: ((at: (x: number, y: number, z: number) => { x: number; y: number; on: boolean }) => void) | null = null;
  private seeAt = (x: number, y: number, z: number) => { PV.set(x, y, z).project(this.stage.cam); return { x: (PV.x * 0.5 + 0.5) * this.W, y: (0.5 - PV.y * 0.5) * this.H, on: PV.z < 1 && Math.abs(PV.x) < 1.1 && Math.abs(PV.y) < 1.1 }; };
  /** Every place that has a picture (tools/toss/maps.mjs asks). */
  places() { return WORLDS.filter((w) => ART[w.id]).map((w) => w.id); }
  /** The map has come to rest on another place: fetch it behind its picture, and it starts to move when it is there. */
  rest(set: SetId) {
    if (this.snap.at !== "map" || this.coming || this.stage.art?.id === set || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return; const old = this.stage.art?.id; this.moving = true; this.set({ coming: true });
    this.coming = this.into(set, true).then(() => { if (this.dead) return; this.mapS = 0; this.lay(this.stage.art!.map.level); this.fade = 1; this.was = performance.now(); }).catch((e) => { console.error(e); if (!this.dead && this.stage.art?.id !== old) this.broke(e); }).then(() => { this.moving = false; this.coming = null; if (!this.dead) this.set({ coming: false }); });
  }
  private coming: Promise<void> | null = null; /** the way through the place that is up, and its paint (trail.ts) */ trail!: Trail; private tpaint!: TrailPaint; /** where the ball is on it, and where the scroll has asked it to be */ private mapS = 0; private mapTo = 0; private rolled = new T.Quaternion(); private mapBall = new T.Vector3();
  /** the numbers follow every picture of the map */ onMap: ((s: number) => void) | null = null;
  toured() { const save = { ...this.snap.save, toured: true }; keep(save); this.set({ save }); }
  /** The map has been scrolled: roll the ball to here. A long way off, it is simply there. */
  rollTo(s: number, now = false) { this.mapTo = s; if (now || Math.abs(s - this.mapS) > 4) this.mapS = s; }
  /** how far you have got here */ private mapMarks() { const ls = (this.trail && WORLDS.find((w) => w.id === this.stage.art!.id)?.levels) || []; if (!ls.length) return; const i0 = LEVELS.indexOf(ls[0]), sv = this.snap.save; let done = -1, open = -1; ls.forEach((l, k) => { if (starsOf(sv, l.id).some(Boolean)) done = k; if (isOpen(sv, i0 + k)) open = k; }); this.tpaint.set(done, open, this.next - i0, towards(sv, worldOf(ls[0]))); }
  private lit = 1;
  private mapShot(dt = 0) {
    const was = this.trail.at(this.mapS); if (dt) { const d = this.mapTo - this.mapS; this.mapS = this.calm || Math.abs(d) < 0.002 ? this.mapTo : this.mapS + d * (1 - Math.exp(-dt / 0.085)); } const p = this.trail.at(this.mapS), big = this.trail.ball; this.trail.turn(was, p, this.rolled, BALL_R * big); this.mapBall.set(p.x, p.y + BALL_R * big, p.z); this.tpaint.ball(this.mapBall, BALL_R * big); return this.trail.shot(this.mapS);
  }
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
  again() { if (this.dash) { this.lay(this.whole); this.set({ at: "play", flying: false, got: NONE, fresh: NONE, shown: 0 }); return; } this.guide.last(null); this.lastKick = null; this.ghost = 0; if (this.k) { this.flight = null; this.lay(this.whole); } else this.reset(); this.spent = 0; this.ran = 0; this.theirs = 0; this.ticking = false; this.set({ leg: 0, at: "play", flying: false, words: false, turned: this.turned, counts: this.count(), got: NONE, fresh: NONE, shown: 0 }); }
  /** What comes after this level, and what the button that goes there says. */
  then(): { say: string; go: () => void } {
    const i = this.snap.i, l = LEVELS[i], w = worldOf(l), s = this.snap.save, map = { say: "Levels", go: () => this.map() };
    if (l.finale) { const n = after(w), first = n < 0 ? -1 : LEVELS.indexOf(WORLDS[n].levels[0]); return first < 0 ? map : { say: "Next level", go: () => (paidFor(n) ? this.open(first) : this.till(first)) }; }
    const last = LEVELS.indexOf(WORLDS[w].levels[WORLDS[w].levels.length - 1]), more = this.hunting && LEVELS[last].finale ? last : i + 1; if (!LEVELS[more]) return map;
    if (isOpen(s, more)) return { say: "Next level", go: () => this.open(more) }; if (!locked(s, more)) return map; const e = easiest(s, w); return e < 0 ? map : { say: "Win more stars", go: () => this.open(e, true) };
  }
  /** On to it. */
  onward() {
    const w = worldOf(this.whole), f = WORLDS[w].levels[WORLDS[w].levels.length - 1], i = LEVELS.indexOf(f), s = this.snap.save, go = this.then().go;
    if (!f.finale || this.whole.finale || towards(s, w) < 1 || !isOpen(s, i) || s.met.includes(f.id) || s.opened?.includes(f.id)) return go();
    const save = { ...s, opened: [...(s.opened ?? []), f.id] }; keep(save); this.set({ save }); this.after_ = go; this.lock(i); // the stars are there: watch it open, this once
  }
  private after_: (() => void) | null = null;
  /** Where to go once it has been paid for. */
  private waits = -1; private till(i: number) { this.waits = i; this.from = "map"; this.trek = null; this.set({ cover: null, join: false, gone: false }); this.page("unlock"); }
  bought() { const i = this.waits; this.waits = -1; if (i >= 0) this.open(i); else this.map(WORLDS[2].id); }
  // ------------------------------------------------------------ the lock on the last level
  /** Collecting stars for the lock: after each win you see it fill, and when it is full you are there. */
  private hunting = false; private filled = -1; private barWas: Record<string, number> = {};
  lock(i: number, show?: number) {
    this.there(LEVELS[i].set, () => { const l = LEVELS[i], w = worldOf(l), to = show ?? towards(this.snap.save, w), from = this.barWas[l.id] ?? 0; this.barWas[l.id] = to; this.lay(l); this.fade = 0; this.trek = null; this.filled = to >= 1 ? 0 : -1; if (to < 1) this.after_ = null; this.set({ at: "lock", i, flying: false, words: false, teach: false, join: false, gone: false, got: NONE, lock: { from, to } }); this.sound.play(to >= 1 ? "star1" : "lidback", 0.5, 0.8); });
  }
  /** The easiest star you have not got. */
  hunt() { const i = this.snap.i, e = easiest(this.snap.save, worldOf(LEVELS[i])); if (e >= 0) this.open(e, true); else this.map(); }
  // ------------------------------------------------------------ from one world into the next
  /** The ball has a way of its own now (trek.ts). */
  private trek: Trek | null = null; private part: "out" | "over" | "in" | "" = ""; private skip = false; /** the new world is being put up behind the cover */ private moving = false; private cover_ = 0;
  /** The last shot of a world is in: it carries on, out of here. */
  private depart(f: Flight, shot: Shot) {
    const w = worldOf(this.whole), J = JOINS[this.whole.set], p = f.at(this.play); this.win(f, true); if (this.calm || !J) return this.hide(); const d = J.out.drives, i = d ? this.stage.views.findIndex((v) => v.id === d.toy) : -1, v = this.stage.views[i], pose = i >= 0 ? this.mix[i].slice() : null, seat = v && pose ? v.local(pose, p) : null; void w;
    this.trek = new Trek(J.out, shot, p, null, v && pose && seat ? { from: { x: pose[0], y: pose[1], z: pose[2] }, to: (at) => { pose[0] = at.x; pose[1] = at.y; pose[2] = at.z; this.mix[i] = pose; return v.place(pose, seat); } } : undefined); this.part = "out"; this.sound.play("cheer", 0.36, 1.02, 0, 0.15); this.sound.play("whoosh", 0.6, 0.7, 0, 0.35);
  }
  /** Cover the picture, change the worlds over behind it, and come out on the other side. */
  private hide() {
    if (this.part === "over") return; const n = after(worldOf(this.whole)), first = LEVELS.indexOf(WORLDS[n].levels[0]), kind: Cover = this.calm ? "sky" : JOINS[this.whole.set]?.cover ?? "sky", t0 = performance.now(), least = this.calm ? 500 : 1500; this.part = "over"; this.set({ cover: { kind, at: "on" } }); this.sound.play("whoosh", 0.7, 0.55); if (!paidFor(n)) { setTimeout(() => { if (!this.dead) this.till(first); }, 650); return; }
    const old = this.whole.set, late = setTimeout(() => { if (!this.dead && this.moving) this.set({ cover: { kind, at: "on", slow: true } }); }, 7000), wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
    void wait(420).then(() => { this.moving = true; return this.into(WORLDS[n].id, true); }).then(async () => { clearTimeout(late); while (!this.skip && performance.now() - t0 < least) await wait(60); if (!this.dead) this.arrive(first, kind); })
      .catch((e) => { clearTimeout(late); console.error(e); this.moving = false; this.part = ""; if (this.dead) return; if (this.stage.art?.id === old) this.map(); /* it would not come: everything is still here, and everything won is kept */ else this.broke(e); });
  }
  private arrive(first: number, kind: Cover) {
    const l = LEVELS[first], J = JOINS[this.whole.set]; this.moving = false; this.was = performance.now(); this.toLevel(first, true); this.fade = 1; const end = this.rig.last!, b = this.spot(); this.part = "in"; if (this.calm || this.skip) { this.part = ""; this.skip = false; this.set({ cover: { kind, at: "off" } }); this.uncover(); return; }
    this.trek = new Trek(J?.into ?? drop(l.ball, l.cam.at), null, b, end); this.since = -this.trek.secs; this.set({ gone: true, here: WORLDS[worldOf(l)].name, words: false, cover: { kind, at: "off" } }); this.uncover(); this.sound.play("whoosh", 0.6, 1.1);
  }
  private uncover() { this.cover_ = 0.7; }
  /** A finger on the glass while it is flying: straight to where it is going. */
  hurry() { if (this.part === "out") { this.skip = true; this.hide(); } else if (this.part === "over") this.skip = true; else if (this.part === "in" && this.trek) this.trek.t = this.trek.secs; }
  private landed() { this.trek = null; this.part = ""; this.skip = false; this.drop = 1; this.since = -0.1; this.sound.knock("slab", "", 2, 0, 1); this.set({ gone: false, here: null, words: true }); }
  /** Read the three dares out again. */
  say() { this.sound.wake(); this.set({ words: !this.snap.words }); }
  mute() { const muted = !this.snap.muted, save = { ...this.snap.save, muted }; this.sound.mute(muted); keep(save); this.set({ muted, save }); }
  private blind = false; private since = -1; private misses = 0;

  /** Lay a level out from its first kick: toys, camera, a fresh ball. */
  private lay(whole: Level) { this.looking = false; if ((this.snap.place ?? null) !== (whole.place ?? null)) this.set({ place: whole.place ?? null }); this.run = whole.race ? raceOf(whole.id) : null; this.ran = 0; this.theirs = 0; this.spent = 0; this.ticking = false; this.turned = false; this.hummed.forEach((n) => this.sound.under(n, 0)); this.hummed.clear(); const l = this.facing(whole); this.whole = whole; this.k = 0; this.kept = NONE; this.reel = []; this.hop = null; this.ahead = null; this.out = null; this.back = 0; this.seen = null; this.level = l; this.flight = null; this.grab = null; this.aim = null; this.mend = null; this.dash?.leave(); this.dash = null; this.fresh(); if (l.dash && this.cast) { this.dash = new DashPlay(this.host(this.cast), l, !starsOf(this.snap.save, l.id).some(Boolean)); this.sim = this.dash.race.sim; } this.stage.cam.position.set(...l.cam.at); this.stage.look(l === TITLE ? titleShot(0, this.calm) : l === this.stage.art!.map.level && !l.place ? this.mapShot() : this.rig.lay(l, this.sim, this.hidden(l))); this.stage.setLevel(l, this.sim); this.poses = this.read(); this.prev = this.poses; this.mix = this.poses.map((p) => p.slice()); this.drop = 1; this.bits.clear(); this.bits.pull = this.sim.gk; this.guide.hide(); this.thumbOff(); this.misses = 0; this.pulls.clear(); this.since = -0.35; this.ring(); if (this.dash) { this.guide.showTarget(-1); this.stage.look(this.dash.ready()); } }
  // ------------------------------------------------------------ the run home (dash/dash.ts)
  private dash: DashPlay | null = null; private cast: Cast | null = null; /** told where the pointing hand goes */ onHand: ((h: Hand) => void) | null = null;
  private streak!: Streak;
  private host(cast: Cast) { return { stage: this.stage, sound: this.sound, bits: this.bits, guide: this.guide, hang: this.hang, lean: this.rig.lean, calm: this.calm, cast, size: (): [number, number] => [this.W, this.H], thumb: (a: number, b: number, x: number, y: number, k: number) => this.thumbAt(a, b, x, y, k), thumbOff: () => this.thumbOff() }; }
  /** A key, if there is a run to steer. */
  key(k: string, on: boolean) { return !!this.dash && this.snap.at === "play" && this.dash.key(k, on); }
  private dashing(dt: number, D: DashPlay) {
    const at = this.snap.at, o = D.step(dt, this.wall), r = D.race, d = this.dial; this.mix = D.poses; this.hums(o.shot); this.bits.update(dt); this.seen = o.shot; this.onHand?.(at === "play" ? D.hand : null); if (d) { d.style.setProperty("--them", D.along("them").toFixed(3)); d.style.setProperty("--you", D.along("you").toFixed(3)); }
    if (at === "play") { const c = this.snap.counts; if (r.stars.some((x, i) => x !== c[i]?.done)) this.set({ counts: r.stars.map((x) => ({ done: x, dead: false, have: x ? 1 : 0, want: 1 })) }); if (D.done) this.take([...r.stars]); } else if (at === "won") this.pop(dt);
    this.stage.u.uGlow.value = 0; this.tpaint.mesh.visible = false; if (this.lit !== 1) { this.lit = 1; this.stage.lift(1); } this.stage.post.last.fade.value = 0.15 + 0.85 * this.fade; if (!this.blind) this.stage.draw({ shot: o.shot, ball: { p: o.ball, q: o.q, squash: o.squash, size: 1, show: o.show }, poses: this.mix, t: this.wall, air: 0, dt });
  }
  /** Beat the clock: seconds so far, and whether it has started. */
  private spent = 0; private ticking = false; private tock = 0;
  /** Where the stars of a clock level are drawn draining (MindTheWindow.tsx). */
  dial: HTMLElement | null = null;
  /** The clock now: it stops the moment the ball is in, and waits while the ball rolls to its next spot. */
  private time() { const f = this.flight; return f ? (this.run && !(this.last && f.inAt >= 0)) ? this.ran : this.judge.from + (f.inAt >= 0 ? Math.min(f.inAt, this.play) : this.play) : this.spent; }
  /** A race: the rival's run, how long it has been going, and how many of its targets they have hit. It never waits for you. */
  private run: Race | null = null; private ran = 0; private theirs = 0;
  private racing(dt: number, at: At) {
    const r = this.run, show = !!r && (at === "play" || at === "won"); if (!r || !show) { this.stage.race(null); return; } if (this.ticking) this.ran += dt * (this.flight ? this.rate : 1); if (!this.flight) this.spent = this.ran;
    this.stage.race(rivalAt(r, this.ran)); const n = r.legs.filter((t) => t <= this.ran).length; if (n > this.theirs) this.sound.play("notch", 0.5, 0.7); this.theirs = n; const d = this.dial; if (!d || at !== "play") return;
    const L = r.legs, along = n >= L.length ? 1 : (n + 0.9 * Math.min(1, (this.ran - (n ? L[n - 1] : 0)) / (L[n] - (n ? L[n - 1] : 0)))) / L.length, f = this.flight, mine = (this.k + (f ? (f.inAt >= 0 ? Math.min(1, this.play / f.inAt) : Math.min(0.8, this.play / 2)) : 0)) / L.length; d.style.setProperty("--them", along.toFixed(3)); d.style.setProperty("--you", mine.toFixed(3));
  }
  private clockOn(dt: number, at: At) {
    this.racing(dt, at); const c = this.whole.clock; if (!c) return; if (!this.run && at === "play" && this.ticking && !this.flight && !this.rig.trip) this.spent += dt; const t = this.time(), d = this.dial; if (!d) return;
    const two = Math.min(1, Math.max(0, (c[0] - t) / (c[0] - c[1]))), three = Math.min(1, Math.max(0, (c[1] - t) / c[1])); d.style.setProperty("--b", two.toFixed(3)); d.style.setProperty("--c", three.toFixed(3)); const left = t < c[1] ? c[1] - t : c[0] - t, say = d.lastElementChild as HTMLElement, text = left > 0 && !this.run ? left.toFixed(1) : ""; if (say.textContent !== text) say.textContent = text; d.dataset.hot = String(left > 0 && left < 3);
    const n = Math.ceil(left); if (at === "play" && !this.run && left > 0 && left < 3 && n !== this.tock && this.ticking) this.sound.play("notch", 0.35, 1.5); this.tock = n;
  }
  /** Which way you are looking, on a level that starts facing the wrong way. */
  private turned = false;
  private facing(w: Level) { const l = leg(w, 0); return w.turn && !this.turned ? { ...l, cam: w.turn.cam } : l; }
  /** Round you go. */
  turn() {
    if (!this.whole.turn || this.k || this.flight || this.snap.at !== "play" || this.rig.trip) return; this.turned = !this.turned; const l = (this.level = this.facing(this.whole)), p = this.spot(); this.fresh(); this.stage.setLevel(l, this.sim); this.poses = this.read(); this.prev = this.poses; this.mix = this.poses.map((x) => x.slice()); this.sound.play("whoosh", 0.35, 0.9); this.grab = null; this.aim = null; this.thumbOff(); this.guide.hide(); this.guide.last(null);
    this.rig.onward(l, this.sim, { ball: () => p, rest: p, left: this.calm ? 0.4 : 0.9, most: this.calm ? 0.4 : 1.3 }); this.rig.arrive(l, this.sim, this.hidden(l)); this.ring(); this.set({ turned: this.turned });
  }
  private fresh() { this.pz = null; this.sang = 0; if (this.hang) this.hangUp(); if (this.snap.prize) this.set({ prize: null }); OPEN.clear(); this.snap.save.found.forEach((x) => OPEN.add(`secret-${x}`)); this.sim = new Sim(this.level); this.judge = new Judge(this.level); this.clock = 0; this.steps = 0; this.play = 0; this.rate = 1; this.evi = 0; this.seat = this.seatWas = this.sim.ridden().d; this.off = { d: this.seat, v: { x: 0, y: 0, z: 0 } }; }
  /** The gold stars of this kick: the ones on a kick still to come, or already behind you, are not here. */
  private hang!: Stars;
  private hangUp() { const own = starsOf(this.snap.save, this.whole.id); this.hang.set([1, 2].map((i) => { const s = this.whole.stars[i], h = starAt(s); return h && legOfStar(this.whole, s) === this.k ? { p: { x: h.p[0], y: h.p[1], z: h.p[2] }, d: wide(h.r), had: own[i] } : null; })); }
  /** When the ball goes through each of them, as far as this kick is known. */
  private taken(f: Flight, i: number) { const s = this.whole.stars[i]; if (!starAt(s) || legOfStar(this.whole, s) !== this.k) return -1; const m = f.marks.find((x) => x.c[i].have > 0 || x.c[i].done); return m ? m.t : -1; }
  /** How long ago this kick was at its nearest to a star it did not take, as 0..1. */
  private gone(f: Flight, i: number) { const h = starAt(this.whole.stars[i]); if (!h || legOfStar(this.whole, this.whole.stars[i]) !== this.k) return 0; let d = 1e9, at = 0; for (let t = 0; t <= this.play; t += 0.05) { const p = f.at(t), e = (p.x - h.p[0]) ** 2 + (p.y - h.p[1]) ** 2 + (p.z - h.p[2]) ** 2; if (e < d) { d = e; at = t; } } return smooth(Math.min(1, Math.max(0, (this.play - at - 0.12) / 0.3))); }
  private hanging(at: At) { const f = this.flight; for (const i of [1, 2]) { const t = f ? this.taken(f, i) : -1; this.hang.took(i - 1, t >= 0 && this.play >= t ? this.play - t : -1); this.hang.passed(i - 1, f && t < 0 ? this.gone(f, i) : 0); } this.hang.show(this.wall, this.calm, (at === "play" || at === "won" || at === "watch") && !this.trek && !this.out); }
  /** Where the hidden thing of this level stands: it has to be sharp too. */
  private hidden(l: Level): V[] { return l.toys.flatMap((t) => (t.kind === "secret" ? [{ x: t.at[0], y: t.at[1], z: t.at[2] }] : [])); }
  private read = () => this.stage.views.map((v) => v.read(this.sim.toy(v.id)!));
  /** The three dares as they stand: ones won on an earlier kick stay won, ones for a later kick wait. */
  private count = () => { const j = this.judge, k = this.k, kept = this.kept; return this.whole.stars.map((s, i): Count => { const at = legOfStar(this.whole, s); if (i && this.pulls.size) return { done: false, dead: true, have: 0, want: 1 }; /* the magnet only ever wins the first star */ return at === k ? j.star(i) : at < k ? { done: kept[i], dead: !kept[i], have: kept[i] ? 1 : 0, want: 1 } : { done: false, dead: false, have: 0, want: 1 }; }); };
  /** The ball's spot, wherever it has ridden to. */
  private spot(): V { const b = this.level.ball, d = this.seat; return { x: b[0] + d.x, y: b[1] + BALL_R + d.y, z: b[2] + d.z }; }
  private ride() { return this.sim.ride ? { d: this.seat, v: this.sim.ridden().v } : undefined; }
  /** A new ball on the same spot, everything back where it was, at once. */
  private reset() {
    const f = this.flight; if (f) { this.spent = this.time(); this.mend = { from: this.mix.map((p) => p.slice()), k: 0, secs: 0.24 }; const pts: V[] = []; for (let t = 0.03; t < Math.min(f.end, f.giveUp, 3); t += 0.034) pts.push(f.at(t)); this.guide.last(pts, 1); this.ghost = 1; }
    this.flight = null; this.out = null; this.back = 0; this.reel.length = this.k; this.fresh(); this.poses = this.read(); this.prev = this.poses; this.drop = 0; this.pulls.delete(this.k); if (this.snap.at === "play") { if (f && f.inAt < 0 && ++this.misses % 3 === 0) this.since = -0.3; this.set({ flying: false, missed: this.misses, counts: this.count() }); }
  }

  // ------------------------------------------------------------ the thumb
  down(id: number, x: number, y: number) {
    this.sound.wake(); if (this.part) { this.hurry(); return; } if (this.snap.at === "watch") { this.endWatch(); return; } if (this.snap.at === "won") { if (this.wonAt > 0.85) this.onward(); return; } if (this.dash && this.snap.at === "play") { if (y > 90) this.dash.down(id, x, y); return; } if (this.snap.at !== "play" || this.grab) return; if (this.rig.trip && !this.flight) this.skipLook(); if ((y < this.H * 0.3 && !this.whole.turn) || (this.rig.trip && this.rig.trip.k < 0.82 && this.flight)) return;
    if (this.flight) { const f = this.flight; if (!f.over || f.inAt >= 0 || this.play < 0.25 || (this.pz && this.play < this.pz.t + 1.3)) return; this.reset(); } // a miss: go again the instant you touch
    this.ticking = true;
    this.grab = { id, x, y, dx: 0, dy: 0, notch: 0, pts: [[x, y, performance.now()]] }; this.aim = null; if (this.snap.words || this.snap.teach) this.set({ words: false, teach: false }); this.thumbAt(x, y, x, y, 0);
  }
  /** The look round a level starts with, or the walk to the next kick: a touch ends it, and the same touch can already pull. */
  private skipLook() { if (this.looking) { this.looking = false; this.rig.trip = null; this.fade = 0.25; } else this.rig.trip!.rush(); this.since = Math.max(this.since, -0.1); }
  private looking = false;
  move(id: number, x: number, y: number) {
    if (this.dash) { if (this.snap.at === "play") this.dash.move(id, x, y); return; }
    const g = this.grab; if (!g || g.id !== id) return; g.dx = x - g.x; g.dy = y - g.y;
    if (this.opt.flick) { const l = g.pts[g.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 3) g.pts.push([x, y, performance.now()]); this.thumb?.trail.setAttribute("points", g.pts.slice(-40).map((p) => `${p[0]},${p[1]}`).join(" ")); return; }
    this.aim = pull(this.level, g.dx / this.H, g.dy / this.H); this.thumbAt(g.x, g.y, x, y, this.aim?.power ?? 0);
    if (!this.aim) { this.guide.hide(); g.notch = 0; return; }
    const i = this.snap.i; this.guide.show(aimPath(this.level, this.aim, this.snap.lined ? 1.3 : this.misses >= 4 ? 0.8 /* struggling: a longer look, and nobody says so */ : i < 3 ? 0.62 : i < 7 ? 0.52 : 0.44, this.snap.lined ? 0.06 : undefined, this.ride())); const n = Math.floor(this.aim.power * 12); if (n !== g.notch) { g.notch = n; this.sound.play("notch", 0.10 + this.aim.power * 0.16, 0.8 + this.aim.power * 0.5); navigator.vibrate?.(3); }
  }
  up(id: number, x: number, y: number, gone = false) {
    if (this.dash) { if (!gone) this.dash.move(id, x, y); this.dash.up(id, gone); return; }
    const g = this.grab; if (!g || g.id !== id) return; if (!gone) this.move(id, x, y); this.grab = null; this.thumbOff(); this.guide.hide(); if (!gone && this.whole.turn && !this.k && Math.abs(g.dx) > this.W * 0.16 && Math.abs(g.dx) > 1.8 * Math.abs(g.dy)) { this.turn(); return; } const k = gone ? null : this.opt.flick ? this.flicked(g.pts) : this.aim; this.aim = null; if (k) this.shoot(k);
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
    if (this.flight) return; this.looking = false; const s = this.sim; this.judge.from = this.spent; this.guide.showTarget(-1); this.lastKick = k; this.drop = 1; this.mend = null; this.hop = null; this.rig.kicked(); s.kick(k); this.off = s.ridden(); const drawn = this.snap.drawn; if (drawn) this.pulls.add(this.k); this.flight = new Flight(s, this.judge, k, this.read, this.count, SPOT_Q.clone(), drawn); this.flight.seat = { ...this.off.d }; this.flight.run(4); this.play = 0; this.rate = 1; this.evi = 0; this.hold = this.calm ? 0 : HOLD; this.popped = 0;
    const p = this.spot(), v = s.ball.v, sp = Math.hypot(v.x, v.z) || 1, d = { x: v.x / sp, y: 0, z: v.z / sp }; this.sound.play("kick", 0.55 + 0.45 * k.power, 0.94 + Math.random() * 0.1); this.bits.kick({ x: p.x, y: p.y - BALL_R, z: p.z }, d, k.power, this.under()); this.rig.lean.shake(0.22 + 0.4 * k.power); this.rig.lean.punch(0.35 + 0.75 * k.power); navigator.vibrate?.(8 + Math.round(k.power * 14));
    const o = this.snap.save, pay = this.snap.lined && !this.lineOut; if (pay) this.lineOut = true; const save = { ...o, kicks: o.kicks + 1, pulled: true, line: o.line - (pay ? 1 : 0) }; keep(save); this.set({ flying: true, words: false, teach: false, save, drawn: false });
  }

  /** What the ball is sitting on. */
  private under() { const b = this.level.ball; return this.sim.ride || b[1] > 0.02 ? "hard" : SETS[this.level.set]!.ground.at(b[0], b[2]); }

  // ------------------------------------------------------------ time
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); if (this.moving || this.snap.at === "load" || this.snap.at === "locker" || this.snap.at === "gift" || (this.snap.at === "map" && this.away)) { /* between worlds: the new toys are out, but the ball is still in the old one */ this.was = now; return; } if (!this.gov.shouldDraw(now)) return; const dt = Math.min(0.05, Math.max(0, (now - this.was) / 1000)); this.was = now; this.gov.frame(now); this.wall += dt; this.fade = Math.min(1, this.fade + dt / 0.22); this.step(dt);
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
    return (o.now = { at: o.shot.at.clone().lerp(at, e), look: o.shot.look.clone().lerp(look, smooth(Math.min(1, o.t / (o.secs * 0.22)))), fov: o.shot.fov + (62 - o.shot.fov) * e, sharp: ALL_SHARP, wide: true });
  }
  /** How long the processor was at the last few pictures, working ahead left out, ms. */
  private worked = 4; private ahead_ = 0;
  private step(dt: number) { const t0 = performance.now(); this.ahead_ = 0; this.step_(dt); this.worked += (performance.now() - t0 - this.ahead_ - this.worked) * 0.15; }
  private step_(dt: number) {
    const at = this.snap.at, f = this.flight; let shot: Shot, bt = dt; if (this.cover_ > 0 && (this.cover_ -= dt) <= 0 && this.snap.cover?.at === "off") this.set({ cover: null });
    if (this.filled >= 0 && at === "lock" && (this.filled += dt) > 1.5) { this.filled = -1; const go = this.after_; this.after_ = null; if (go) go(); else { this.hunting = false; this.toLevel(this.snap.i); } return; } if (at === "end") this.fire(dt); if (this.dash && (at === "play" || at === "won" || at === "lock")) { this.dashing(dt, this.dash); return; } this.clockOn(dt, at);
    if (!f) { // the toys keep to their clock while you aim
      this.clock += dt; const want = Math.ceil(this.clock / STEP); while (this.steps < want) { if (this.steps === want - 1) { this.prev = this.read(); this.seatWas = this.sim.ridden().d; } this.sim.step(); this.steps++; } this.poses = this.read(); const k = 1 - (this.steps * STEP - this.clock) / STEP; if (this.sim.ride) { const a = this.seatWas, b = this.sim.ridden().d; this.seat = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; }
      this.mix = this.stage.views.map((v, i) => v.between(this.prev[i], this.poses[i], Math.min(1, Math.max(0, k)), this.mix[i] && this.mix[i].length === this.poses[i].length ? this.mix[i] : [])); if (this.mend) { const m = this.mend; m.k = Math.min(1, m.k + dt / m.secs); const e = m.secs > 0.5 ? smooth(m.k) : 1 - (1 - m.k) ** 3; this.mix = this.stage.views.map((v, i) => (m.from[i] && m.from[i].length === this.mix[i].length ? v.between(m.from[i], this.mix[i], e) : this.mix[i])); if (m.k >= 1) this.mend = null; }
      this.drop = Math.min(1, this.drop + dt / 0.26); this.since += dt; const T_ = this.sim.toy(this.level.target); if (T_?.clock && !this.level.aim) { const m = T_.mouth(); if (m) this.guide.target(m); } this.guide.showTarget(at === "play" ? this.since : -1);
      shot = at === "title" ? titleShot(this.wall, this.calm) : at === "map" ? this.mapShot(dt) : this.rig.aiming(dt, this.aim?.power, this.seat, this.held()); if (this.hop && (this.hop.t += dt) >= this.hop.secs) this.hop = null;
    } else {
      if (!f.over) { /* working ahead gets what is left of this picture's time, and never so little that the ball would have to wait */ const t0 = performance.now(), lead = f.known - this.play; f.run(lead < 0.15 ? 7 : Math.min(7, Math.max(1.5, 10.5 - this.worked))); this.ahead_ = performance.now() - t0; }  if (this.hold > 0) this.hold -= dt; const slow = f.slow.find(([a, b]) => this.play >= a && this.play < b), rolling = this.level.rolls && f.over && f.inAt >= 0 && at === "play" && this.play > f.inAt + 0.6, want = at === "watch" ? this.cuts[this.cut]?.rate ?? 1 : slow && !this.calm ? slow[2] : rolling ? Math.min(7, Math.max(1, (f.end - 1 - f.inAt) / 1.4)) /* it only has to come to rest: nobody wants to wait for that */ : 1; this.rate += (want - this.rate) * (1 - Math.exp(-dt / (want < this.rate ? 0.05 : 0.09))); if (at === "watch") this.rate = want;
      bt = dt * this.rate; if (this.hold <= 0) this.play = Math.min(this.play + bt, f.over ? 60 : f.known); this.pose(f); this.tell(f); { const L = LOOKS[lookAt(this.snap.save.ball)]; if (L.trail && !this.calm && this.hold <= 0 && this.play < (f.over ? f.end : 60) - 0.4) this.bits.trail(f.at(this.play), L.trail); }
      if (at === "watch") shot = this.watching(f); else {
        const m = this.sim.toy(this.level.target)!.mouth(); if (at === "play" && !this.last && !this.ahead && !this.rig.trip && f.over && f.inAt >= 0 && !f.sim.lost && !this.busy && this.play > f.inAt + 0.3) this.setOff(f);
        shot = this.rig.following(dt, { play: this.play, f, carry: this.carry(), rides: !!this.sim.ride, mouth: m && m.p, rolls: !!this.level.rolls, won: at === "won" || at === "end", prize: this.pz ? { p: this.pz.p, k: smooth(Math.min(1, Math.max(0, (this.play - this.pz.t - 0.08) / 0.3))) * smooth(Math.min(1, Math.max(0, (this.pz.t + SHOW - 0.35 - this.play) / 0.3))) } : undefined });
      }
      const V = this.last && at !== "watch" && f.inAt >= 0 && this.play > f.inAt + 0.3 && !this.busy ? this.whole.reveals : undefined; if (V) { this.back += dt; const k = smooth(Math.min(1, this.back / (this.calm ? 0.01 : V.secs))), c = V.cam; shot = { ...shot, at: shot.at.clone().lerp(new T.Vector3(...c.at), k), look: shot.look.clone().lerp(new T.Vector3(...c.look), k), fov: shot.fov + (c.fov - shot.fov) * k, sharp: ALL_SHARP, wide: true }; }
      if (this.whole.place) { if (!this.part) { if (f.inAt >= 0 && this.play > f.inAt + 0.12) this.through(); else if (f.over && f.inAt < 0 && this.play > f.giveUp) this.reset(); } }
      else if (this.out && at !== "watch") { shot = this.leaving(dt); if (at === "play" && this.out.t > this.out.secs * 0.86) this.win(f); } else if (at === "play" && f.over && f.inAt >= 0 && !this.busy && this.last && this.whole.finale && after(worldOf(this.whole)) >= 0) { if (this.play > f.inAt + (this.calm ? 0.6 : 0.3)) this.depart(f, shot); }
      else if (at === "play" && f.over && f.inAt >= 0 && !this.busy && this.last && this.whole.leaves) { if (this.play > f.inAt + 0.16) this.leave(f, shot); }
      else if (at === "play" && f.over && !(this.busy && f.inAt >= 0)) { if (f.inAt >= 0) { if (this.last) { if (this.play > f.inAt + 0.62 && (!V || this.back > V.secs * 0.85)) this.win(f); } else if (this.play > f.end - 0.4) { if (f.sim.lost) this.reset(); else this.onto(f); /* only once it has really stopped */ } } else if (this.play > f.giveUp) this.reset(); }
      if (at === "won") this.pop(dt);
    }
    if (this.trek && !this.moving && (this.part === "out" || this.part === "in" || this.part === "over")) { const T_ = this.trek; shot = T_.step(dt); TURN.set(-1, 0.25, 0.3).normalize(); this.tumble.premultiply(DQ.setFromAxisAngle(TURN, Math.min(0.5, T_.spin * 0.45))).normalize(); if (this.part === "out" && T_.t > T_.secs - 0.38) this.hide(); else if (this.part === "in" && T_.done) this.landed(); }
    if (this.ghost > 0 && f) this.ghost = Math.max(0, this.ghost - dt * 3.2); this.guide.ghostShow = at === "play" || at === "won" ? this.ghost * (this.flight ? 1 : 0.9) : 0; this.bits.update(bt); this.seen = shot; this.paint(shot, dt);
  }
  private tumble = new T.Quaternion(); private burst = 0; private sang = 0;
  /** The end of everything there is: the bangs of the fireworks (Lock.tsx draws them). */
  private fire(dt: number) { if (this.calm || (this.burst -= dt) > 0) return; this.burst = 0.5 + Math.random() * 0.6; this.sound.play("lid", 0.22, 0.42 + Math.random() * 0.2, Math.random() * 1.4 - 0.7); }
  private get last() { return this.k === legsOf(this.whole) - 1; }
  /** The camera rides with the ball's seat, and coasts to a stop once the ball has left it. */
  private carry(): V { const { d, v } = this.off, s = 0.5 * (1 - Math.exp(-this.play / 0.5)); return { x: d.x + v.x * s, y: d.y + v.y * s, z: d.z + v.z * s }; }
  /** It is in, but there is more to come. How it will end is already known, so the camera sets off now, while the ball is still rolling. */
  private setOff(f: Flight) {
    const n = this.whole.then![this.k], to = legFrom(this.whole, this.k + 1, f.sim), rest = { x: to.ball[0], y: to.ball[1] + BALL_R, z: to.ball[2] }, stop = f.at(f.end), t0 = this.play; this.ahead = to; if (Math.hypot(stop.x - rest.x, stop.y - rest.y, stop.z - rest.z) > 0.6) return; // what carries it goes somewhere else first: wait for that
    const left = Math.min(1.7, f.end - 0.4 - t0) /* see `rolling` */, pace = Math.max(1, (f.end - 0.4 - t0) / Math.max(0.1, left)); this.rig.onward(to, f.sim, { ball: (t) => f.at(Math.min(f.end, t0 + t * pace)), rest, left, via: n.via, most: this.calm ? 0.6 : undefined });
  }
  /** It has stopped: the next kick is from here. */
  private onto(f: Flight) {
    this.spent = this.time(); const c = f.marks[f.marks.length - 1].c; this.kept = c.map((x, i) => (legOfStar(this.whole, this.whole.stars[i]) <= this.k ? x.done : false)) as Three; this.reel.push({ level: this.level, flight: f });
    const n = this.whole.then![this.k], was = new Map(this.stage.views.map((v, i) => [v.id, this.mix[i].slice()])), ball = f.at(this.play), q = BQ.clone(), l = (this.level = this.ahead ?? legFrom(this.whole, this.k + 1, f.sim)); this.k++; this.ahead = null; this.flight = null; this.aim = null; this.grab = null; this.lastKick = null; this.guide.last(null); this.ghost = 0; this.misses = 0; this.fresh();
    this.stage.setLevel(l, this.sim); this.poses = this.read(); this.prev = this.poses; this.mix = this.poses.map((p) => p.slice()); const spot = this.spot(); if (!this.rig.arrive(l, this.sim, this.hidden(l))) this.rig.onward(l, this.sim, { ball: carriedBall(ball, spot), rest: spot, left: this.calm ? 0.5 : n.secs ?? 1.2, via: n.via, most: this.calm ? 0.5 : undefined });
    const T_ = this.rig.trip, left = T_ ? T_.secs - T_.t : 0, j = l.on ? this.stage.views.findIndex((v) => v.id === l.on) : -1; this.mend = { from: this.stage.views.map((v) => was.get(v.id)), k: 0, secs: Math.max(0.5, left) }; this.drop = 1; this.since = -Math.max(0, left - 0.45);
    this.hop = { t: 0, secs: Math.max(0.4, left), ball, q, on: j < 0 ? undefined : { i: j, a: this.stage.views[j].local(was.get(l.on!) ?? this.poses[j], ball), b: this.stage.views[j].local(this.poses[j], spot) } }; this.ring(); this.set({ flying: false, counts: this.count(), leg: this.k }); this.sound.play("whoosh", 0.35, 0.8);
  }
  /** What to draw the line round: the way in, or (when that is round a corner) the way out of here. */
  private ring() { const l = this.level, m = this.sim.toy(l.target)?.mouth(); if (l.aim) { const a = l.aim, c = l.cam.at, d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); this.guide.target({ p: { x: a[0], y: a[1], z: a[2] }, r: 0.42, n: { x: (c[0] - a[0]) / d, y: (c[1] - a[1]) / d, z: (c[2] - a[2]) / d } }); } else if (m) this.guide.target(m); }
  /** Where the ball is while nobody has kicked it. */
  private held(): V {
    const p = this.spot(), g = this.hop; if (!g) return p; const e = smooth(Math.min(1, (g.t / g.secs) * 1.25)), a = g.ball; if (g.on && this.mix[g.on.i]) { const { a: A, b: B, i } = g.on; return this.stage.views[i].place(this.mix[i], { x: A.x + (B.x - A.x) * e, y: A.y + (B.y - A.y) * e, z: A.z + (B.z - A.z) * e }); }
    return { x: a.x + (p.x - a.x) * e, y: a.y + (p.y - a.y) * e + Math.sin(e * Math.PI) * Math.min(0.35, 0.06 * Math.hypot(p.x - a.x, p.z - a.z)), z: a.z + (p.z - a.z) * e };
  }
  /** Everything where it was at this moment of the kick. */
  private pose(f: Flight) { const x = Math.min(f.stills.length - 1, Math.max(0, this.play * RATE)), i = Math.floor(x), a = f.stills[i], b = f.stills[Math.min(f.stills.length - 1, i + 1)], k = x - i; this.mix = this.stage.views.map((v, j) => { const o = this.mix[j] && this.mix[j].length === b.poses[j].length ? this.mix[j] : [], A = a.poses[j], B = b.poses[j]; for (let n = 0; n < B.length; n++) o[n] = A[n] + (B[n] - A[n]) * k; return o; }); BQ.copy(a.q).slerp(b.q, k); }
  /** Rain and engines, by how near the camera is. */
  private hums(s: Shot) { this.sound.under("rain", this.level.mood?.rain ?? 0); this.stage.views.forEach((v, i) => { const h = this.mix[i] && v.noise(this.mix[i]); if (!h) return; const d = Math.hypot(h.at.x - s.at.x, h.at.y - s.at.y, h.at.z - s.at.z); PV.set(h.at.x, h.at.y, h.at.z).project(this.stage.cam); this.sound.under(h.loop, h.k / (1 + (d / 6) ** 2), Math.max(-1, Math.min(1, PV.x)) * 0.6); this.hummed.add(h.loop); }); }
  private hummed = new Set<string>();
  private paint(s: Shot, dt: number) { this.hums(s);
    const f = this.flight, p = f ? f.at(this.play) : this.held(); let squash: { d: V; k: number } | undefined;
    if (!f && this.hop) BQ.copy(this.hop.q).slerp(SPOT_Q, smooth(Math.min(1, (this.hop.t / this.hop.secs) * 1.25)));
    else if (!f) { BQ.copy(SPOT_Q); if (this.drop < 1) { const t = this.drop, h = t < 0.62 ? 0.34 * (1 - (t / 0.62) ** 2) : 0.05 * Math.sin(((t - 0.62) / 0.38) * Math.PI); p.y += h; if (t > 0.6 && t < 0.78) squash = { d: { x: 0, y: 1, z: 0 }, k: 0.9 }; } else if (this.aim) squash = { d: { x: 0, y: 1, z: 0 }, k: 1 - this.aim.power * 0.035 }; }
    else squash = this.squashAt(f); if (this.out && this.snap.at !== "watch") { p.x = this.out.ball.x; p.y = this.out.ball.y; p.z = this.out.ball.z; squash = undefined; } if (this.trek) { p.x = this.trek.p.x; p.y = this.trek.p.y; p.z = this.trek.p.z; squash = undefined; BQ.premultiply(this.tumble); }
    this.stage.u.uGlow.value = this.whole.leaves ? (this.out && this.snap.at !== "watch" ? 3 : 1.6) : 0; this.stage.post.last.fade.value = 0.15 + 0.85 * this.fade; const map = this.snap.at === "map"; this.tpaint.mesh.visible = map; { const L = map ? this.trail.plan.light ?? 1 : 1; if (L !== this.lit) { this.lit = L; this.stage.lift(L); } } let size = 1; if (map) { p.x = this.mapBall.x; p.y = this.mapBall.y; p.z = this.mapBall.z; BQ.copy(this.rolled); size = this.trail.ball; squash = undefined; }
    if (!this.blind) { { const f = this.flight; if (f && (this.snap.at === "play" || this.snap.at === "watch") && !this.trek && (f.inAt < 0 || this.play < f.inAt)) this.streak.show((t) => f.at(t), this.play, this.stage.bigger, s.at); else this.streak.hide(); } this.hanging(this.snap.at); this.stage.draw({ shot: s.wide || this.snap.at === "map" || this.snap.at === "title" ? s : this.rig.focus(s, p), ball: { p, q: BQ, squash, size }, poses: this.mix, t: this.wall, air: this.play, dt }); if (map) this.onMap?.(this.mapS); else if (this.snap.place === "hall") this.onDoors?.(this.seeAt); }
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
      if (e.e === "hit") { this.sound.knock(e.surf, e.part, e.speed, pan(e.at), this.rate); this.bits.hit(e.surf, e.at, e.n, e.speed); if (e.surf === "water") this.stage.views.forEach((v) => v.id === e.toy && v.splash(e.t, e.at.x, e.at.z, Math.min(1.4, 0.4 + e.speed / 6))); if (e.bounce && e.surf !== "grass") { this.rig.lean.shake(Math.min(0.42, e.speed * 0.05)); if (e.speed > 3) navigator.vibrate?.(6); } }
      else if (e.e === "shut") { this.sound.play("lid", 1, 0.96 + Math.random() * 0.08); this.rig.lean.shake(0.6); buzz("knock"); }
      else if (e.e === "clunk") this.sound.play(e.toy === "ladder" ? "ladder" : e.surf === "clay" ? "clay" : "lidback", Math.min(0.9, 0.25 + e.speed * 0.16), 0.95 + Math.random() * 0.1, pan(e.at));
      else if (e.e === "does" && e.what === "found") this.find(e.toy, e.t); else if (e.e === "does") this.sound.does(e.toy, e.what, pan(e.at)); else if (e.e === "topple") this.sound.play("topple", 0.7); else if (e.e === "through") this.sound.play("whoosh", 0.9, 1.1);
    }
    for (const i of [1, 2]) { const t = this.taken(f, i); if (t >= 0 && this.play >= t && !(this.sang & (1 << i))) { const p = starAt(this.whole.stars[i])!.p, n = this.sang ? 1 : 0; this.sang |= 1 << i; this.sound.star(n); if (!this.calm) this.bits.spark({ x: p[0], y: p[1], z: p[2] }, wide(starAt(this.whole.stars[i])!.r)); navigator.vibrate?.(10); } } if (this.play < 0.02) this.sang = 0;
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
  private win(f: Flight, join = false) { this.reel.push({ level: this.level, flight: f }); this.take(f.marks[f.marks.length - 1].c.map((c) => c.done) as Three, join); }
  private take(got: Three, join = false) {
    const before = starsOf(this.snap.save, this.whole.id), best = before.map((b, i) => b || got[i]) as Three, fresh = got.map((g, i) => g && !before[i]) as Three, save = { ...this.snap.save, magnet: Math.max(0, this.snap.save.magnet - this.pulls.size) /* only used up by a kick that went in */, stars: { ...this.snap.save.stars, [this.whole.id]: best } };
    keep(save); this.wonAt = 0; this.popped = 0; this.ghost = 0; this.stay = false; const line = (t: Three) => (this.whole.trick ? ([...t].sort((x, y) => Number(y) - Number(x)) as Three) : t) /* stars in the air are all alike: they fill up from the left */; this.set({ at: "won", join, gone: false, flying: false, got: line(got), fresh: line(fresh), best: line(best), shown: 0, save }); buzz("win");
  }
  /** They have asked to see it again: do not run off. */
  private stay = false;
  private pop(dt: number) {
    this.wonAt += dt; if (!this.part && !this.stay && this.popped >= 3 && this.whole.finale && this.wonAt > (this.snap.got.every(Boolean) ? 2.7 : 2.4)) { if (after(worldOf(this.whole)) < 0) { if (this.whole.set === "moon") this.gate(); else this.set({ at: "end" }); return; } this.onward(); return; } const list = [0, 1, 2]; while (this.popped < 3 && this.wonAt > 0.12 + this.popped * 0.24) { const i = list[this.popped++]; if (this.snap.got[i]) this.sound.star(this.snap.got.slice(0, i).filter(Boolean).length); this.set({ shown: this.popped }); if (this.popped === 3) { const m = this.sim.toy(this.level.target)!.mouth(); if (this.snap.got.every(Boolean)) { /* all three in one go: that one gets a proper cheer */ this.sound.play("three", 0.8, 1, 0, 0.1); this.sound.play("cheer", 0.3, 1.1, 0, 0.2); buzz("win"); if (m && !this.calm) { const q = this.whole.finale ? f0(this.trek?.p ?? m.p) : m.p; this.bits.cheer(q); setTimeout(() => { if (!this.dead && !this.moving) this.bits.cheer(q); }, 260); } } if (!this.snap.got.every(Boolean) && this.snap.best.every(Boolean) && this.snap.fresh.some(Boolean)) this.sound.play("cheer", 0.32, 1.06); } }
  }

  // ------------------------------------------------------------ watching it back
  /** The whole level from its first kick, one after another. */
  watch() { this.stay = true; if (!this.reel.length || this.reel[this.reel.length - 1].flight.inAt < 0) return; this.show = 0; this.roll(); this.set({ at: "watch" }); }
  private roll() {
    const { level, flight: f } = this.reel[this.show], more = this.show < this.reel.length - 1; if (level !== this.level) { this.level = level; this.sim = f.sim; this.judge = f.judge; this.stage.setLevel(level, f.sim); this.mix = []; } this.flight = f; const m = f.sim.toy(level.target)!.mouth()!;
    const D = f.seat, by = (p: readonly number[]) => [p[0] + D.x, p[1] + D.y, p[2] + D.z] as [number, number, number]; this.cuts = cutsFor(D.x || D.z ? { ...level, cam: { ...level.cam, at: by(level.cam.at), look: by(level.cam.look) }, ball: by(level.ball) } : level, (t) => f.at(t), f.inAt, m.p, m.n, Math.min(f.end, f.inAt + (more ? 0.3 : 0.75)), this.stage.sunDir, more ? undefined : this.whole.reveals); this.play = this.cuts[0].from; this.evi = 0; this.cut = -1; this.bits.clear(); this.fade = more && !this.show ? 0.4 : 0.75; this.cheered = true; this.kicked = false;
  }
  private kicked = false;
  private watching(f: Flight): Shot {
    if (!this.kicked && this.play >= 0) { this.kicked = true; const p = f.at(0), q = f.at(0.1), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; this.sound.play("kick", 0.7, 0.86); this.bits.kick({ x: p.x, y: p.y - BALL_R, z: p.z }, { x: (q.x - p.x) / l, y: 0, z: (q.z - p.z) / l }, f.kick.power, this.under()); }
    let i = this.cuts.findIndex((c) => this.play < c.to); if (i < 0) { if (this.show < this.reel.length - 1) { this.show++; this.roll(); i = 0; } else { this.endWatch(); i = this.cuts.length - 1; } } if (i !== this.cut) this.cut = i; return this.cuts[i].shot(this.play);
  }
  private endWatch() { if (this.show < this.reel.length - 1) { this.show = this.reel.length - 1; this.roll(); } const f = this.flight; if (!f) return; this.play = Math.max(this.play, f.inAt + 0.62); this.evi = 1e9; this.popped = 3; /* the live camera has not moved since: it is still on the target */ this.stay = false; this.wonAt = 0.9; this.set({ at: "won", shown: 3 }); }
}
const f0 = (p: V): V => ({ x: p.x, y: p.y, z: p.z });
const TURN = new T.Vector3();
const BQ = new T.Quaternion(), PV = new T.Vector3();
