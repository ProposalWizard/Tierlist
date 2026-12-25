/**
 * MIND THE WINDOW: running the game. A thumb pulls, a ball goes, the stars are counted.
 *
 * The moment you let go, nothing can change what the ball will do, so the whole kick is worked out
 * straight away, a little ahead of what you see, and written down sixty times a second (Flight).
 * What you watch is that recording. So the game knows a near miss is coming and can slow down for
 * it, and "Watch it back" is the very same kick, never a second go at it.
 */
import * as T from "three";
import { Governor } from "../../lib/star/three3d/governor";
import { FULL, pull } from "../../lib/toss/aim";
import { aimPath, BALL_R, Sim, STEP } from "../../lib/toss/sim";
import { type Count, Judge } from "../../lib/toss/stars";
import type { Ev, Kick, Level } from "../../lib/toss/types";
import { LEVELS } from "../../lib/toss/worlds";
import { baseShot, type Cut, cutsFor, Lean } from "./director";
import { isOpen, keep, loadSave, type Save, starsOf, type Three } from "./save";
import { Bits } from "./scene/bits";
import { Guide } from "./scene/guide";
import { Stage, type Shot, type Tier } from "./scene/stage";
import type { Pose } from "./scene/toys";
import { Sound } from "./sound";
import { MAP, mapShot, TITLE, titleShot } from "./title";

export type At = "load" | "title" | "play" | "won" | "watch" | "map" | "broken";
export interface Snap { at: At; load: number; i: number; flying: boolean; words: boolean; counts: Count[]; best: Three; got: Three; fresh: Three; shown: number; muted: boolean; sx: number; sy: number; teach: boolean; save: Save }
/** The drawn thumb: where it went down, where it is now. Moved straight, without asking React. */
export interface Thumb { root: SVGSVGElement; line: SVGLineElement; from: SVGCircleElement; to: SVGCircleElement; trail: SVGPolylineElement }

type V = { x: number; y: number; z: number };
interface Still { p: [number, number, number]; q: T.Quaternion; poses: Pose[]; gap: number }
const NONE: Three = [false, false, false], RATE = 60, PER = Math.round(1 / STEP / RATE), HOLD = 0.045;

/** One kick, written down. Frame 0 is the ball still on its spot. */
class Flight {
  stills: Still[] = []; marks: { t: number; c: Count[] }[] = []; over = false; inAt = -1; end = 0; closest = 0; near = false; giveUp = 9; slow: [number, number, number][] = []; private tail = 0;
  constructor(readonly sim: Sim, readonly judge: Judge, readonly kick: Kick, private read: () => Pose[], private q: T.Quaternion) { this.note(); this.still(); }
  private note() { const c = [0, 1, 2].map((i) => this.judge.star(i)), l = this.marks[this.marks.length - 1]; if (!l || c.some((x, i) => x.done !== l.c[i].done || x.dead !== l.c[i].dead || x.have !== l.c[i].have)) this.marks.push({ t: this.sim.air, c }); }
  private still() { const { p } = this.sim.ball, m = this.sim.toy(this.sim.level.target)!.mouth(); this.stills.push({ p: [p.x, p.y, p.z], q: this.q.clone(), poses: this.read(), gap: m ? Math.hypot(p.x - m.p.x, p.y - m.p.y, p.z - m.p.z) - m.r : 9 }); }
  /** Work ahead for a few milliseconds. */
  run(ms: number) {
    const t0 = performance.now(), s = this.sim;
    while (!this.over && performance.now() - t0 < ms) {
      for (let i = 0; i < PER; i++) { s.step(); this.judge.read(s); const w = s.ball.w, a = Math.hypot(w.x, w.y, w.z); if (a > 1e-4) this.q.premultiply(DQ.setFromAxisAngle(AX.set(w.x / a, w.y / a, w.z / a), a * STEP)).normalize(); }
      this.note(); this.still(); if (s.phase === "over" && (this.tail += 1 / RATE) > 0.4) this.finish();
    }
  }
  private finish() {
    this.over = true; this.end = (this.stills.length - 1) / RATE; const ev = this.sim.events, id = this.sim.level.target, inn = ev.find((e) => e.e === "in"); let best = 1e9;
    this.stills.forEach((f, i) => { if (f.gap < best) { best = f.gap; this.closest = i / RATE; } });
    if (inn) { this.inAt = inn.t; const first = ev.find((e) => e.e === "hit" && e.toy === id && e.t > inn.t - 0.7), from = Math.max(0.12, inn.t - 0.42, Math.min(inn.t - 0.24, first ? first.t - 0.1 : 9)); this.slow.push([from, inn.t + 0.02, 0.45]); return; }
    const touch = ev.filter((e): e is Extract<Ev, { e: "hit" }> => e.e === "hit" && e.toy === id && e.part !== "outside" && e.part !== "body" && e.part !== "back"), last = touch[touch.length - 1];
    if (last || best < 0.13) { this.near = true; const t = last && last.t < this.closest + 0.6 ? last.t : this.closest; this.closest = t; this.slow.push([Math.max(0.1, t - 0.2), t + 0.12, 0.4]); }
    const a = this.stills[Math.min(this.stills.length - 1, Math.round(this.closest * RATE))], b = this.stills[Math.min(this.stills.length - 1, Math.round(this.closest * RATE) + 4)], sp = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) * 15;
    this.giveUp = Math.min(this.end, Math.max(0.55, this.closest + (sp > 1.6 ? 0.62 : 0.34)));
  }
  at(t: number): V { const f = Math.min(this.stills.length - 1, Math.max(0, t * RATE)), i = Math.floor(f), k = f - i, a = this.stills[i].p, b = this.stills[Math.min(this.stills.length - 1, i + 1)].p; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k }; }
  get known() { return (this.stills.length - 1) / RATE; }
}
const DQ = new T.Quaternion(), AX = new T.Vector3(), SPOT_Q = new T.Quaternion().setFromEuler(new T.Euler(0.5, 0.8, 0.2));

export class Toss {
  readonly stage: Stage; readonly sound: Sound; snap: Snap; private subs = new Set<() => void>(); private guide!: Guide; private bits!: Bits; private gov!: Governor; private lean = new Lean(); private raf = 0; private was = 0; private dead = false;
  private level: Level = TITLE; private sim!: Sim; private judge!: Judge; private flight: Flight | null = null; private wall = 0; private clock = 0; private steps = 0; private poses: Pose[] = []; private prev: Pose[] = []; private mix: Pose[] = []; private mend: { from: Pose[]; k: number } | null = null;
  private play = 0; private rate = 1; private hold = 0; private evi = 0; private grab: { id: number; x: number; y: number; dx: number; dy: number; notch: number; pts: [number, number, number][] } | null = null; private aim: Kick | null = null; private lastKick: Kick | null = null; private drop = 1; private wonAt = 0; private popped = 0; private cheered = false; private fade = 0; private cuts: Cut[] = []; private cut = -1; private ghost = 0; private W = 390; private H = 844;
  thumb: Thumb | null = null; readonly calm: boolean;

  constructor(readonly root: HTMLElement, canvas: HTMLCanvasElement, private opt: { flick: boolean; film?: boolean }) {
    const save = loadSave(); this.calm = !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches; this.lean.calm = this.calm;
    this.snap = { at: "load", load: 0, i: 0, flying: false, words: false, counts: [], best: NONE, got: NONE, fresh: NONE, shown: 0, muted: save.muted, sx: 0, sy: 0, teach: false, save };
    this.sound = new Sound(save.muted); this.stage = new Stage(canvas);
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.snap;
  private set(p: Partial<Snap>) { this.snap = { ...this.snap, ...p }; this.subs.forEach((f) => f()); }

  async start() {
    try {
      this.sound.fetch(); const s = this.stage; await s.load((k) => this.set({ load: k * 0.9 })); if (this.dead) return;
      this.guide = new Guide(s.u); this.bits = new Bits(s.u); s.add(this.guide.group, this.guide.materials); s.add(this.bits.group, this.bits.materials); this.fit();
      this.gov = new Governor({ start: "medium", name: "mind the window", onChange: (_r, i) => this.stage.setTier(([0, 0, 1, 2, 3] as Tier[])[i] ?? 3) }); this.gov.apply();
      await s.warm([...LEVELS, TITLE, MAP], (l) => new Sim(l)); if (this.dead) return;
      const deep = new URLSearchParams(location.search).get("level"), i = deep ? Number(deep) - 1 : -1; this.set({ load: 1 }); if (LEVELS[i]) this.open(i); else this.title();
      // ?film: nothing moves by itself; whoever is filming asks for each frame
      if (this.opt.film) (globalThis as unknown as { __frameStep?: (ms: number, blind?: boolean) => void }).__frameStep = (ms, blind = false) => { this.blind = blind; this.wall += ms / 1000; this.fade = Math.min(1, this.fade + ms / 220); this.step(ms / 1000); };
      else { this.was = performance.now(); this.raf = requestAnimationFrame(this.tick); }
    } catch (e) { console.error(e); this.set({ at: "broken" }); }
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.gov?.dispose(); this.sound.dispose(); this.guide?.dispose(); this.bits?.dispose(); this.stage.dispose(); }
  fit() { const r = this.root.getBoundingClientRect(); if (!r.width || !r.height) return; this.W = r.width; this.H = r.height; this.stage.size(r.width, r.height, Math.min(globalThis.devicePixelRatio || 1, 2)); }

  // ------------------------------------------------------------ going places
  title() { this.lay(TITLE); this.fade = 0; this.sound.evening(true); this.set({ at: "title", flying: false }); }
  /** Where Play goes: the first level you have not done, or the one you were on. */
  get next() { const ids = LEVELS.map((l) => l.id), s = this.snap.save, k = ids.findIndex((id) => !starsOf(s, id).some(Boolean)), was = ids.indexOf(s.at); return was >= 0 && isOpen(s, ids, was) ? was : k < 0 ? 0 : k; }
  open(i: number) {
    const l = LEVELS[i]; this.lay(l); this.lastKick = null; this.guide.last(null); this.fade = 0; this.sound.evening(true); const first = !this.snap.save.met.includes(l.id), save = { ...this.snap.save, at: l.id, met: first ? [...this.snap.save.met, l.id] : this.snap.save.met }; keep(save);
    this.set({ at: "play", i, flying: false, words: first, counts: this.count(), best: starsOf(save, l.id), got: NONE, fresh: NONE, shown: 0, sx: 0, sy: 0, teach: i === 0 && !save.pulled, save });
  }
  map() { this.lay(MAP); this.fade = 0; this.away = false; this.sound.evening(true); this.set({ at: "map", flying: false, words: false, teach: false }); }
  /** The map has been scrolled up past the garden: there is nothing to draw. */
  away = false;
  again() { this.guide.last(null); this.lastKick = null; this.ghost = 0; this.reset(); this.set({ at: "play", flying: false, words: false, counts: this.count(), got: NONE, fresh: NONE, shown: 0 }); }
  onward() { const i = this.snap.i + 1; if (LEVELS[i]) this.open(i); else this.map(); }
  /** Read the three dares out again. */
  say() { this.sound.wake(); this.set({ words: !this.snap.words }); }
  mute() { const muted = !this.snap.muted, save = { ...this.snap.save, muted }; this.sound.mute(muted); keep(save); this.set({ muted, save }); }
  spin(sx: number, sy: number) { this.set({ sx, sy }); if (!this.grab && !this.flight) { const k = this.lastKick ?? { power: 0.55, yaw: 0, sx, sy }; this.guide.show(aimPath(this.level, { ...k, sx, sy }, 0.62), 0, this.spot(), BALL_R); this.peek = 0.9; } }
  private blind = false; private peek = 0; private since = -1; private misses = 0;

  /** Lay a level out: toys, camera, a fresh ball. */
  private lay(l: Level) { this.level = l; this.flight = null; this.grab = null; this.aim = null; this.mend = null; this.fresh(); this.stage.cam.position.set(...l.cam.at); this.lean.set(l === TITLE ? titleShot(0, this.calm) : l === MAP ? mapShot(0, this.calm) : baseShot(l)); const s = this.lean.update(0, {}); this.stage.look(s); this.stage.setLevel(l, this.sim); this.poses = this.read(); this.prev = this.poses; this.drop = 1; this.bits.clear(); this.guide.hide(); this.thumbOff(); this.misses = 0; this.since = -0.35; const m = this.sim.toy(l.target)?.mouth(); if (m) this.guide.target(m); }
  private fresh() { this.sim = new Sim(this.level); this.judge = new Judge(this.level); this.clock = 0; this.steps = 0; this.play = 0; this.rate = 1; this.evi = 0; }
  private read = () => this.stage.views.map((v) => v.read(this.sim.toy(v.id)!));
  private count = () => [0, 1, 2].map((i) => this.judge.star(i));
  private spot(): V { const b = this.level.ball; return { x: b[0], y: b[1] + BALL_R, z: b[2] }; }
  /** A new ball on the same spot, everything back where it was, at once. */
  private reset() {
    const f = this.flight; if (f) { this.mend = { from: this.mix.map((p) => p.slice()), k: 0 }; const pts: V[] = []; for (let t = 0.03; t < Math.min(f.end, f.giveUp, 3); t += 0.034) pts.push(f.at(t)); this.guide.last(pts, 1); this.ghost = 1; }
    this.flight = null; this.fresh(); this.poses = this.read(); this.prev = this.poses; this.drop = 0; if (this.snap.at === "play") { if (f && f.inAt < 0 && ++this.misses % 3 === 0) this.since = -0.3; this.set({ flying: false, counts: this.count() }); }
  }

  // ------------------------------------------------------------ the thumb
  down(id: number, x: number, y: number) {
    this.sound.wake(); if (this.snap.at === "watch") { this.endWatch(); return; } if (this.snap.at !== "play" || this.grab || y < this.H * 0.3) return;
    if (this.flight) { const f = this.flight; if (!f.over || f.inAt >= 0 || this.play < 0.25) return; this.reset(); } // a miss: go again the instant you touch
    this.grab = { id, x, y, dx: 0, dy: 0, notch: 0, pts: [[x, y, performance.now()]] }; this.aim = null; this.peek = 0; if (this.snap.words || this.snap.teach) this.set({ words: false, teach: false }); this.thumbAt(x, y, x, y, 0);
  }
  move(id: number, x: number, y: number) {
    const g = this.grab; if (!g || g.id !== id) return; g.dx = x - g.x; g.dy = y - g.y; const { sx, sy } = this.snap;
    if (this.opt.flick) { const l = g.pts[g.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 3) g.pts.push([x, y, performance.now()]); this.thumb?.trail.setAttribute("points", g.pts.slice(-40).map((p) => `${p[0]},${p[1]}`).join(" ")); return; }
    this.aim = pull(this.level, g.dx / this.H, g.dy / this.H, sx, sy); this.thumbAt(g.x, g.y, x, y, this.aim?.power ?? 0);
    if (!this.aim) { this.guide.hide(); g.notch = 0; return; }
    const i = this.snap.i; this.guide.show(aimPath(this.level, this.aim, i < 3 ? 0.62 : i < 7 ? 0.52 : 0.44), this.aim.power, this.spot(), BALL_R); const n = Math.floor(this.aim.power * 12); if (n !== g.notch) { g.notch = n; this.sound.play("notch", 0.10 + this.aim.power * 0.16, 0.8 + this.aim.power * 0.5); navigator.vibrate?.(3); }
  }
  up(id: number, x: number, y: number, gone = false) {
    const g = this.grab; if (!g || g.id !== id) return; if (!gone) this.move(id, x, y); this.grab = null; this.thumbOff(); this.guide.hide(); const k = gone ? null : this.opt.flick ? this.flicked(g.pts) : this.aim; this.aim = null; if (k) this.shoot(k);
  }
  /** One swipe up the glass: which way it set off, how long it is, and how much it bends. */
  private flicked(p: [number, number, number][]): Kick | null {
    if (p.length < 3) return null; const a = p[0], b = p[p.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (dy > -this.H * 0.03 || L < this.H * 0.04) return null;
    let bow = 0; for (const q of p) { const o = ((q[0] - a[0]) * -dy + (q[1] - a[1]) * dx) / L; if (Math.abs(o) > Math.abs(bow)) bow = o; } const s = p[Math.min(p.length - 1, Math.max(1, Math.round(p.length * 0.35)))], ax = s[0] - a[0], ay = s[1] - a[1], m = Math.hypot(ax, ay) || 1, len = Math.min(1, L / (this.H * 0.42)) * FULL, sx = Math.max(-1, Math.min(1, (bow / L) * 5.5));
    return pull(this.level, (-ax / m) * len, (-ay / m) * len, this.level.spin || Math.abs(sx) > 0.25 ? sx : 0, 0);
  }
  private thumbAt(x0: number, y0: number, x: number, y: number, k: number) { const t = this.thumb; if (!t) return; t.root.style.opacity = "1"; if (this.opt.flick) return; const s = (e: Element, a: Record<string, number>) => { for (const n in a) e.setAttribute(n, String(a[n])); }; s(t.line, { x1: x0, y1: y0, x2: x, y2: y, "stroke-width": 5 - 3 * k }); s(t.from, { cx: x0, cy: y0 }); s(t.to, { cx: x, cy: y, r: 25 - 4 * k }); t.root.dataset.on = k > 0 ? "1" : "0"; }
  private thumbOff() { const t = this.thumb; if (t) { t.root.style.opacity = "0"; t.trail.setAttribute("points", ""); } }

  shoot(k: Kick) {
    if (this.flight) return; const s = this.sim; this.guide.showTarget(-1); this.lastKick = k; this.drop = 1; this.mend = null; s.kick(k); this.flight = new Flight(s, this.judge, k, this.read, SPOT_Q.clone()); this.flight.run(4); this.play = 0; this.rate = 1; this.evi = 0; this.hold = this.calm ? 0 : HOLD; this.popped = 0;
    const p = this.spot(), v = s.ball.v, sp = Math.hypot(v.x, v.z) || 1, d = { x: v.x / sp, y: 0, z: v.z / sp }; this.sound.play("kick", 0.55 + 0.45 * k.power, 0.94 + Math.random() * 0.1); this.bits.kick({ x: p.x, y: 0, z: p.z }, d, k.power); this.lean.shake(0.22 + 0.4 * k.power); this.lean.punch(0.35 + 0.75 * k.power); navigator.vibrate?.(8 + Math.round(k.power * 14));
    const save = { ...this.snap.save, kicks: this.snap.save.kicks + 1, pulled: true }; keep(save); this.set({ flying: true, words: false, teach: false, save });
  }

  // ------------------------------------------------------------ time
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); if (this.snap.at === "map" && this.away) { this.was = now; return; } if (!this.gov.shouldDraw(now)) return; const dt = Math.min(0.05, Math.max(0, (now - this.was) / 1000)); this.was = now; this.gov.frame(now); this.wall += dt; this.fade = Math.min(1, this.fade + dt / 0.22); this.step(dt);
  };
  private step(dt: number) {
    const at = this.snap.at, f = this.flight; let shot: Shot, bt = dt;
    if (!f) { // the toys keep to their clock while you aim
      this.clock += dt; const want = Math.ceil(this.clock / STEP); while (this.steps < want) { if (this.steps === want - 1) this.prev = this.read(); this.sim.step(); this.steps++; } this.poses = this.read(); const k = 1 - (this.steps * STEP - this.clock) / STEP;
      this.mix = this.stage.views.map((v, i) => v.between(this.prev[i], this.poses[i], Math.min(1, Math.max(0, k)), this.mix[i] && this.mix[i].length === this.poses[i].length ? this.mix[i] : [])); if (this.mend) { const m = this.mend; m.k = Math.min(1, m.k + dt / 0.24); const e = 1 - (1 - m.k) ** 3; this.mix = this.stage.views.map((v, i) => v.between(m.from[i], this.mix[i], e)); if (m.k >= 1) this.mend = null; }
      this.drop = Math.min(1, this.drop + dt / 0.26); this.since += dt; if (this.level.target.startsWith("mower")) { const m = this.sim.toy(this.level.target)?.mouth(); if (m) this.guide.target(m); } this.guide.showTarget(at === "play" ? this.since : -1); if (this.peek > 0 && (this.peek -= dt) <= 0) this.guide.hide();
      shot = at === "title" ? titleShot(this.wall, this.calm) : at === "map" ? mapShot(this.wall, this.calm) : this.lean.update(dt, { pull: this.aim?.power, home: true });
    } else {
      if (!f.over) f.run(this.play < 0.05 ? 5 : 7); if (this.hold > 0) this.hold -= dt; const slow = f.slow.find(([a, b]) => this.play >= a && this.play < b), want = at === "watch" ? this.cuts[this.cut]?.rate ?? 1 : slow && !this.calm ? slow[2] : 1; this.rate += (want - this.rate) * (1 - Math.exp(-dt / (want < this.rate ? 0.05 : 0.09))); if (at === "watch") this.rate = want;
      bt = dt * this.rate; if (this.hold <= 0) this.play = Math.min(this.play + bt, f.over ? 60 : f.known); this.pose(f); this.tell(f);
      if (at === "watch") shot = this.watching(f); else { const m = this.sim.toy(this.level.target)!.mouth(), near = f.over && (f.inAt >= 0 || f.near) ? Math.min(1, Math.max(0, (this.play - ((f.inAt >= 0 ? f.inAt : f.closest) - 0.55)) / 0.4)) : 0; shot = this.lean.update(dt, { ball: at === "won" ? undefined : f.at(this.play), near, spot: m?.p }); }
      if (at === "play" && f.over) { if (f.inAt >= 0) { if (this.play > f.inAt + 0.62) this.win(f); } else if (this.play > f.giveUp) this.reset(); }
      if (at === "won") this.pop(dt);
    }
    if (this.ghost > 0 && f) this.ghost = Math.max(0, this.ghost - dt * 3.2); this.guide.ghostShow = at === "play" || at === "won" ? this.ghost * (this.flight ? 1 : 0.9) : 0; this.bits.update(bt); this.paint(shot, dt);
  }
  /** Everything where it was at this moment of the kick. */
  private pose(f: Flight) { const x = Math.min(f.stills.length - 1, Math.max(0, this.play * RATE)), i = Math.floor(x), a = f.stills[i], b = f.stills[Math.min(f.stills.length - 1, i + 1)], k = x - i; this.mix = this.stage.views.map((v, j) => { const o = this.mix[j] && this.mix[j].length === b.poses[j].length ? this.mix[j] : [], A = a.poses[j], B = b.poses[j]; for (let n = 0; n < B.length; n++) o[n] = A[n] + (B[n] - A[n]) * k; return o; }); BQ.copy(a.q).slerp(b.q, k); }
  private paint(s: Shot, dt: number) {
    const f = this.flight, p = f ? f.at(this.play) : this.spot(); let squash: { d: V; k: number } | undefined;
    if (!f) { BQ.copy(SPOT_Q); if (this.drop < 1) { const t = this.drop, h = t < 0.62 ? 0.34 * (1 - (t / 0.62) ** 2) : 0.05 * Math.sin(((t - 0.62) / 0.38) * Math.PI); p.y += h; if (t > 0.6 && t < 0.78) squash = { d: { x: 0, y: 1, z: 0 }, k: 0.9 }; } else if (this.aim) squash = { d: { x: 0, y: 1, z: 0 }, k: 1 - this.aim.power * 0.035 }; }
    else squash = this.squashAt(f);
    this.stage.post.last.fade.value = 0.15 + 0.85 * this.fade; if (!this.blind) this.stage.draw({ shot: s, ball: { p, q: BQ, squash }, poses: this.mix, t: this.wall, air: this.play, dt });
  }
  /** The ball gives when it is struck and when it lands, then rings back to round. */
  private squashAt(f: Flight) {
    let t0 = 0, d: V = { x: 0, y: 1, z: 0 }, sp = 5 + 6 * f.kick.power; const b = f.stills[Math.min(3, f.stills.length - 1)].p, a = f.stills[0].p, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; d = { x: (b[0] - a[0]) / l, y: (b[1] - a[1]) / l, z: (b[2] - a[2]) / l };
    for (const e of f.sim.events) { if (e.t > this.play) break; if (e.e === "hit" && e.bounce) { t0 = e.t; d = e.n; sp = e.speed; } }
    const age = this.play - t0 + (t0 === 0 && this.hold > 0 ? 0 : 0), A = Math.min(0.17, sp * 0.02); if (t0 === 0 && this.hold > 0) return { d, k: 1 - A * Math.sin((1 - this.hold / HOLD) * Math.PI * 0.5) }; if (age > 0.3) return undefined; return { d, k: 1 - A * Math.exp(-age / 0.055) * Math.cos(age * 62) };
  }

  /** Sounds, dust and shakes as the recording reaches them. */
  private tell(f: Flight) {
    const ev = f.sim.events, cam = this.stage.cam, live = this.snap.at !== "watch" || true;
    for (; this.evi < ev.length && ev[this.evi].t <= this.play; this.evi++) {
      const e = ev[this.evi]; if (!live) continue; const pan = (p: V) => Math.max(-1, Math.min(1, PV.set(p.x, p.y, p.z).project(cam).x)) * 0.6;
      if (e.e === "hit") { this.sound.knock(e.surf, e.part, e.speed, pan(e.at), this.rate); this.bits.hit(e.surf, e.at, e.n, e.speed); if (e.surf === "water") this.stage.views.forEach((v) => v.id === e.toy && v.splash(e.t, e.at.x, e.at.z, Math.min(1.4, 0.4 + e.speed / 6))); if (e.bounce && e.surf !== "grass") { this.lean.shake(Math.min(0.42, e.speed * 0.05)); if (e.speed > 3) navigator.vibrate?.(6); } }
      else if (e.e === "shut") { this.sound.play("lid", 1, 0.96 + Math.random() * 0.08); this.lean.shake(0.6); navigator.vibrate?.(22); }
      else if (e.e === "clunk") this.sound.play(e.surf === "clay" ? "clay" : "lidback", Math.min(0.9, 0.25 + e.speed * 0.16), 0.95 + Math.random() * 0.1, pan(e.at));
      else if (e.e === "topple") this.sound.play("topple", 0.7); else if (e.e === "through") this.sound.play("whoosh", 0.9, 1.1);
    }
    if (f.near && this.play > f.closest + 0.02 && !this.cheered) { this.cheered = true; this.sound.play("ooh", 0.42, 1.12); } if (this.play < 0.02) this.cheered = false;
    const m = [...f.marks].reverse().find((x) => x.t <= this.play); if (m && m.c !== this.snap.counts && this.snap.at === "play") this.set({ counts: m.c });
  }

  // ------------------------------------------------------------ winning
  private win(f: Flight) {
    const got = f.marks[f.marks.length - 1].c.map((c) => c.done) as Three, before = starsOf(this.snap.save, this.level.id), best = before.map((b, i) => b || got[i]) as Three, fresh = got.map((g, i) => g && !before[i]) as Three, save = { ...this.snap.save, stars: { ...this.snap.save.stars, [this.level.id]: best } };
    keep(save); this.wonAt = 0; this.popped = 0; this.ghost = 0; this.set({ at: "won", flying: false, got, fresh, best, shown: 0, save }); navigator.vibrate?.([10, 40, 18]);
  }
  private pop(dt: number) {
    this.wonAt += dt; const list = [0, 1, 2]; while (this.popped < 3 && this.wonAt > 0.12 + this.popped * 0.24) { const i = list[this.popped++]; if (this.snap.got[i]) this.sound.star(this.snap.got.slice(0, i).filter(Boolean).length); this.set({ shown: this.popped }); if (this.popped === 3) { const m = this.sim.toy(this.level.target)!.mouth(); if (this.snap.got.every(Boolean)) { this.sound.play("three", 0.7, 1, 0, 0.1); if (m && !this.calm) this.bits.cheer(m.p); } if (this.snap.best.every(Boolean) && this.snap.fresh.some(Boolean)) this.sound.play("cheer", 0.32, 1.06); } }
  }

  // ------------------------------------------------------------ watching it back
  watch() {
    const f = this.flight; if (!f || f.inAt < 0) return; const m = this.sim.toy(this.level.target)!.mouth()!; this.cuts = cutsFor(this.level, (t) => f.at(t), f.inAt, m.p, m.n, Math.min(f.end, f.inAt + 0.75), this.stage.sunDir); this.play = this.cuts[0].from; this.evi = 0; this.cut = -1; this.bits.clear(); this.fade = 0.4; this.cheered = true; this.kicked = false; this.set({ at: "watch" });
  }
  private kicked = false;
  private watching(f: Flight): Shot {
    if (!this.kicked && this.play >= 0) { this.kicked = true; const p = this.spot(), q = f.at(0.1), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; this.sound.play("kick", 0.7, 0.86); this.bits.kick({ x: p.x, y: 0, z: p.z }, { x: (q.x - p.x) / l, y: 0, z: (q.z - p.z) / l }, f.kick.power); }
    let i = this.cuts.findIndex((c) => this.play < c.to); if (i < 0) { this.endWatch(); i = this.cuts.length - 1; } if (i !== this.cut) this.cut = i; return this.cuts[i].shot(this.play);
  }
  private endWatch() { const f = this.flight; if (!f) return; this.play = Math.max(this.play, f.inAt + 0.62); this.evi = 1e9; this.popped = 3; this.lean.set(baseShot(this.level)); for (let i = 0; i < 40; i++) this.lean.update(0.05, { near: 1, spot: this.sim.toy(this.level.target)!.mouth()?.p }); this.set({ at: "won", shown: 3 }); }
}
const BQ = new T.Quaternion(), PV = new T.Vector3();
