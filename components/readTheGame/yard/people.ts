/**
 * The rounds with people in them: which way is he going, name the move, read the penalty,
 * pick your moment to tackle, over the line, and offside. Same clock as play.ts.
 */
import * as THREE from "three";
import { at } from "@/lib/readTheGame/yard/ball";
import { penFlight, type FlagQ, type LineQ, type PenQ, type SkillQ, type TackleQ } from "@/lib/readTheGame/yard/quiz";
import type { V3 } from "@/lib/toss/vec";
import type { Ball, Cam, Yard } from "./yard";
import type { Person } from "./person";
import { clamp, ease, Flyer, LIME, mix, mixCam, Play, RED, WHITE, type Tag } from "./play";

/** What each move is called, and the thing that gives it away. */
export const MOVES: Record<string, { name: string; tell: string; way: string }> = {
  stepover: { name: "Step-over", tell: "his foot went round the ball, not to it", way: "His weight is on the leg he stepped with" },
  elastico: { name: "Elastico", tell: "out with the outside, in with the inside", way: "The ball never left his foot: it snaps back" },
  feint: { name: "Body feint", tell: "only his shoulder moved, never the ball", way: "He dropped a shoulder, but the ball stayed" },
  croqueta: { name: "La croqueta", tell: "from one instep to the other", way: "His other foot is already waiting for it" },
  roulette: { name: "Roulette", tell: "both soles, one full turn", way: "He rolls it on as he turns" },
  cruyff: { name: "Cruyff turn", tell: "shaped to cross, dragged it behind his leg", way: "His hips stopped: that is no cross" },
  dragback: { name: "Drag back", tell: "sole on the ball, then he pulled it back", way: "His studs are on top of the ball" },
  fakeshot: { name: "Fake shot", tell: "a full swing, then a soft touch", way: "He never looked up, and he slowed his swing" },
  nutmeg: { name: "Nutmeg", tell: "ball one side, man the other", way: "Your feet were too far apart" },
};
/** A man doing a skill, with the ball that belongs to it; left = the mirror of the clip. */
class Skiller {
  private b: number[]; readonly end: number; readonly freeze: number; readonly way: string; private v = new THREE.Vector3();
  constructor(readonly man: Person, readonly ball: Ball, readonly move: string, readonly left: boolean, private x: number, private z: number, private yaw: number) { const i = man.info(move) as unknown as { balls: number[]; freeze: number; way: string }; this.b = i.balls; this.freeze = i.freeze; this.way = i.way; this.end = man.length(move); man.root.scale.x = left ? -1 : 1; man.place(x, z, yaw); }
  at(t: number, dt: number) { const f = clamp(t * 24, 0, this.b.length / 2 - 1.001), i = Math.floor(f), u = f - i, g = (o: number) => mix(this.b[i * 2 + o], this.b[i * 2 + 2 + o], u), x = g(0) * (this.left ? -1 : 1), z = g(1), c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.man.pose(this.move, t); this.ball.to({ x: this.x + x * c + z * s, y: 0.11, z: this.z - x * s + z * c }, undefined, dt); }
  hips() { return this.man.joint("Hips", this.v); }
}
// ── which way is he going ── you are the defender: he runs straight at you
export class Skill extends Play<SkillQ> {
  think = 6; options = ["Left", "Right", "Straight on", "Goes back"]; private sk: Skiller; private ans: number; private you: Person; private from: Cam; private arrow: THREE.Mesh; ask = "Which way is he going?";
  constructor(y: Yard, q: SkillQ, fast?: boolean) {
    super(y, q, fast); y.begin(q.place, q.ground, [], q.cam, true, [0, 1, 9]); this.from = q.cam; this.sk = new Skiller(y.man(q.place === "stadium" ? "red" : "blue", q.seed), y.ball(), q.move, q.left, 0, -2.6, 0); this.stop = this.sk.freeze; this.lead = 0.5;
    // his left is your right: he faces you
    const w = this.sk.way, side = w === "left" ? 1 : w === "right" ? -1 : 0, s = q.left ? -side : side; this.ans = w === "back" ? 3 : s === 0 ? 2 : s > 0 ? 1 : 0; this.you = y.man("white", q.seed + 2); this.you.ghost = 1; this.arrow = y.slab(1, 0.12, LIME, 0.95); this.arrow.rotation.x = -Math.PI / 2; this.arrow.visible = false;
  }
  protected rate() { return this.s < this.stop + 0.35 ? 0.4 : 0.85; }
  protected over() { return this.sk.end; }
  protected news() { return this.stop + 0.45; }
  protected judge() { const o = MOVES[this.q.move]; return { pts: this.pick === this.ans ? 100 : this.pick === undefined ? 0 : 10, why: `${o.name}. ${o.way}` }; }
  protected show(dt: number) { this.sk.at(this.s, dt); const h = this.sk.hips(); this.you.place(0, 3.4, Math.PI).pose("ready_shuffle", this.y.time % 1); this.you.root.visible = false; if (this.phase === "act" || this.phase === "done") { const c = this.from, k = ease((this.s - this.stop) * 1.6), z = Math.max(0, h.z + 0.6) * k; this.y.look({ at: [h.x * 0.55 * k, c.at[1], c.at[2] + z], look: [h.x * k, c.look[1], c.look[2] + z], fov: c.fov }); } if (Math.abs(this.s - this.stop) < 0.03 && this.phase === "in") this.once("t", "tick", 0.4); }
  tags(): Tag[] { return []; }
}
// ── name the move ──
export class Name extends Play<SkillQ> {
  think = 9; options: string[]; private sk: Skiller; private ans: number; private loop = 0; ask = "What is that called?";
  constructor(y: Yard, q: SkillQ, fast?: boolean) { super(y, q, fast); y.begin(q.place, q.ground, [], q.cam, true, [0, 1, 9]); this.options = q.options!.map((m) => MOVES[m].name); this.ans = q.options!.indexOf(q.move); this.sk = new Skiller(y.man(q.place === "beach" ? "lime" : "white", q.seed), y.ball(), q.move, q.left, 0, -2.4, 0); this.stop = this.sk.end; this.lead = 0.4; }
  protected rate() { return 0.45; }
  protected over() { return this.sk.end * 2; }
  protected news() { return this.sk.end + 0.02; }
  protected judge() { return { pts: this.pick === this.ans ? 100 : 0, why: `${MOVES[this.q.move].name}: ${MOVES[this.q.move].tell}` }; }
  // it plays again and again until you know; then once more, slowly
  protected show(dt: number) { this.loop += dt; const e = this.sk.end, t = this.phase === "in" ? this.s : this.phase === "ask" ? this.loop % (e + 0.5) : this.s - e; if (this.phase === "in" || this.phase === "act") this.loop = this.phase === "act" ? 0 : e; this.sk.at(this.phase === "done" ? e : Math.min(e, t), dt); const c = this.q.cam, h = this.sk.hips(), z = h.z + 0.4; this.y.look({ at: [c.at[0] + h.x * 0.9, c.at[1], c.at[2] + z], look: [h.x, c.look[1], c.look[2] + z], fov: c.fov }); }
  tags(): Tag[] { return []; }
}
const EYES: Cam = { at: [0, 1.62, 0.5], look: [0, 0.92, 11], fov: 15 };
// ── the penalty: you are the keeper ──
export class Pen extends Play<PenQ> {
  think = 4.5; options = ["Left", "Middle", "Right"]; private f; private fly; private taker: Person; private you: Person; private ans: number; private T: number; ask = "Which way do you go?";
  constructor(y: Yard, q: PenQ, fast?: boolean) {
    super(y, q, fast); y.begin("stadium", "grass", [{ kind: "goal", x: 0, z: 0 }], q.cam, true, [0, 5, 9]); this.f = penFlight(q); this.taker = y.man("red", q.seed); this.you = y.man("orange", q.seed + 1); this.ans = ["left", "middle", "right"].indexOf(q.way === "left" ? "right" : q.way === "right" ? "left" : "middle");
    // the clip: he runs in, the standing foot lands and his hips open; all of that is before the ball goes
    this.T = (this.taker.info(`pen_${q.way}`) as unknown as { contact: number }).contact; this.stop = this.T - 0.03; this.lead = 0.9; this.fly = new Flyer(y, y.ball(), this.f, this, LIME, 0.03);
  }
  private meet?: V3;
  /** how far he has to push off so that his gloves are on the ball when it comes */
  private reach(c: string): V3 { const b = at(this.f, 0.42), o = new THREE.Vector3(); this.you.pose(c, 0.42 * 1.25); const l = this.you.joint("LeftHand", o).clone(), r = this.you.joint("RightHand", o); return { x: b.x - (l.x + r.x) / 2, y: 0, z: b.z - 0.1 - (l.z + r.z) / 2 }; }
  /** He sees the goal from the other side: his left is your right. */
  private get dive() { return this.pick === undefined ? 1 : this.pick; }
  protected rate() { const t = this.s - this.T; return t < 0.75 ? 0.45 : 1; }
  protected over() { return this.T + 1.5; }
  protected news() { return this.T + (this.saved ? 0.42 : this.f.inAt + 0.05); }
  private get saved() { return this.pick === this.ans; }
  protected judge() { const w = ["left", "middle", "right"][this.ans]; return { pts: this.saved ? 100 : this.pick === undefined ? 0 : 10, why: w === "middle" ? "Middle: his standing foot points straight at you" : `Your ${w}: his standing foot points there` }; }
  protected show(dt: number) {
    const t = this.s - this.T, p = this.f; if (t > 0) this.once("k", "kick", 1); this.taker.place(0, 11, Math.PI).pose(`pen_${this.q.way}`, this.s);
    const wide = this.dive, c = t > 0 && wide !== 1 ? (wide === 0 ? "dive_left" : "dive_right") : "", stopAt = this.saved ? 0.42 : 9, bt = Math.max(0, Math.min(t, stopAt)); void dt;
    if (!c) this.you.place(0, 0.35, 0).pose(t > 0 ? "ready_shuffle" : "ready_shuffle", t > 0 ? 0.2 : this.y.time % 1); else {
      this.you.place(0, 0.35, 0).pose(c, clamp(t * 1.25, 0, this.you.length(c))); if (this.saved) { const h = this.meet ??= this.reach(c), k = ease(t / 0.42); this.you.place(h.x * k, 0.35 + h.z * k, 0, 0); }
    }
    if (this.saved && t > stopAt) { const u = t - stopAt, b = at(p, stopAt), s = this.ans === 0 ? 1 : this.ans === 2 ? -1 : 0; this.fly.ball.to({ x: b.x + s * 2.4 * u, y: Math.max(0.11, b.y + 2.2 * u - 4.9 * u * u), z: b.z + 3.2 * u }, p.spin, dt); this.once("s", "save", 1); } else this.fly.to(bt, 9);
    if (!this.saved && this.told) this.once("r", "roar", 0.4);
    // your eyes until it is hit, then from behind the net
    const back = this.phase === "act" || this.phase === "done" ? ease((this.s - this.T) / 0.3) : 0; this.you.root.visible = back > 0.25; this.y.look(mixCam(EYES, this.q.cam, back));
  }
  tags(): Tag[] { return []; }
}
// ── your moment to tackle ──
export class Tackle extends Play<TackleQ> {
  think = 9; private runner: Person; private you: Person; private ball: Ball; private X: { t: number; x: number; to: number; d: number }[] = []; private total = 0; private at0 = -1; private ring: THREE.Mesh; private best = 0; private reachMax = 0; ask = "When do you go in?"; hint = "Tap when the ball is furthest from his feet"; go = "Tackle!"; private dir: number;
  constructor(y: Yard, q: TackleQ, fast?: boolean) {
    super(y, q, fast); y.begin(q.place, q.ground, [], q.cam, true, [0, 0, 12]); this.dir = q.left ? -1 : 1; this.runner = y.man("red", q.seed); this.you = y.man("white", q.seed + 1); this.ball = y.ball(); this.ring = y.ring(0.42, LIME, 0.06); this.ring.visible = false;
    // he runs at 4.6 m/s and catches the ball he knocked on: a knock of d metres lasts d / 1.9 s
    let t = 0.2, x = 0; for (const d of q.taps) { const T = 0.34 + d * 0.42; this.X.push({ t, x, to: x + 4.6 * T, d }); t += T; x += 4.6 * T; } this.total = t; this.lead = 0.4; this.stop = 0.2; this.think = this.total - 0.25; for (let u = 0; u < this.total; u += 0.02) { const r = this.gapAt(u); if (r > this.reachMax) { this.reachMax = r; this.best = u; } }
  }
  private manX(t: number) { return (t - 0.2) * 4.6; }
  private ballX(t: number) { let k = this.X[0]; for (const o of this.X) if (o.t <= t) k = o; const T = (k.to - k.x) / 4.6, u = clamp((t - k.t) / T, 0, 1); return k.x + 0.32 + (k.to - k.x) * u + k.d * 4 * u * (1 - u) * 0.62; }
  private gapAt(t: number) { return this.ballX(t) - this.manX(t); }
  get ready() { return this.phase === "ask"; }
  down() { this.go_(); } private go_() { if (this.phase !== "ask") return; this.at0 = this.s; this.confirm(); }
  confirm() { if (this.phase === "ask" && this.at0 < 0 && this.clock > 0) this.at0 = this.s; super.confirm(); }
  protected rate() { return 0.35; }
  protected over() { return (this.at0 < 0 ? this.total : this.at0) + 0.75; }
  protected news() { return (this.at0 < 0 ? this.total : this.at0) + 0.3; }
  protected judge() { if (this.at0 < 0) return { pts: 0, why: "You never went in: he is gone" }; const g = this.gapAt(this.at0 + 0.08), f = clamp((g - 0.42) / (this.reachMax - 0.42), 0, 1); return { pts: Math.round(100 * Math.pow(f, 0.8)) >= 92 ? 100 : Math.round(100 * Math.pow(f, 0.8)), why: f > 0.8 ? `Clean: the ball was ${g.toFixed(1)} metres away` : f > 0.4 ? "You got a toe on it. His big touch was better" : "Foul: it was still at his feet" }; }
  protected show(dt: number) {
    if (this.phase === "ask") this.s = 0.2 + (1 - this.clock) * this.think; const t = this.s, mid = this.ballX(t), D = this.dir, off = this.manX(t), won = (this.verdict?.pts ?? 0) >= 45, hit = this.at0 >= 0 ? this.at0 + 0.12 : 99, wonAt = won && t > hit;
    this.runner.place(D * off, 0, (D * Math.PI) / 2).pose("run", t * 1.05 + 0.1); const bx = this.ballX(Math.min(t, wonAt ? hit : t)); this.ball.to({ x: D * bx, y: 0.11, z: wonAt ? (t - hit) * -3.4 + 0.02 : 0.02 }, undefined, dt); for (const k of this.X) if (t >= k.t) this.once(`k${k.t}`, "kick", 0.25 + k.d * 0.2);
    // you track him, side on; when you go you go for the ball
    const lunge = this.at0 >= 0 ? ease((t - this.at0) / 0.3) : 0, X = D * mix(off + 1.5, this.ballX(Math.max(0, this.at0)) - 0.1, lunge), Z = mix(1.75, 0.95, lunge); if (this.at0 >= 0) this.you.place(X, Z, Math.PI).pose("poke_tackle", clamp((t - this.at0) * 1.5 + 0.25, 0, this.you.length("poke_tackle"))); else this.you.place(X, Z, Math.PI).pose(D > 0 ? "shuffle_r" : "shuffle_l", t); if (this.at0 >= 0 && t > hit) this.once("h", won ? "kick" : "thud", 0.9);
    const c = this.q.cam, cx = D * mix(mid, this.ballX(Math.max(0, this.at0)) + 0.5, this.at0 >= 0 ? ease((t - this.at0) / 0.5) : 0); this.y.look({ at: [cx, c.at[1], c.at[2]], look: [cx, c.look[1], c.look[2]], fov: c.fov }); this.ring.visible = this.phase === "act" || this.phase === "done"; this.ring.position.set(D * bx, 0.02, 0.02);
  }
  tags(): Tag[] { return this.told && this.at0 >= 0 ? [{ text: `${this.gapAt(this.at0 + 0.08).toFixed(1)} m`, p: { x: this.dir * this.ballX(this.at0), y: 0.9, z: 0 }, tone: "lime" }] : []; }
}
/** Three quick calls in a row: shared by the goal line and the flag. */
abstract class Calls<Q extends LineQ | FlagQ> extends Play<Q> {
  think = 4; abstract options: string[]; n = 0; calls: (number | null)[] = []; protected abstract truth: number[]; protected shown = 0;
  get count() { return this.truth.length; }
  choose(i: number) { if (this.phase !== "ask") return; this.calls.push(i); this.pick = i; this.phase = "act"; this.age = 0; this.shown = 0; this.onCue(i === this.truth[this.n] ? "cheer" : "groan", 0.4); this.onChange(); }
  protected late() { this.calls.push(null); this.pick = undefined; this.phase = "act"; this.age = 0; this.shown = 0; this.onCue("groan", 0.4); this.onChange(); }
  protected abstract set(n: number): void; protected hold = 1.9;
  get right() { return this.calls.filter((c, i) => c === this.truth[i]).length; }
  protected judge() { return { pts: Math.round((this.right * 100) / this.count), why: this.why() }; }
  protected abstract why(): string;
  tick(dt: number) {
    if (this.phase !== "act") return super.tick(dt); this.age += dt; this.shown = this.age; const end = this.fast ? 0.5 : this.hold; this.playOn(dt);
    if (this.age > end) { if (this.n + 1 < this.count) { this.n++; this.pick = undefined; this.set(this.n); this.phase = "in"; this.s = 0; this.age = 0; this.clock = 1; } else { this.verdict = this.judge(); this.told = true; this.phase = "done"; this.age = 0; } this.onChange(); }
    this.show(dt); this.y.draw(dt);
  }
  protected playOn(_dt: number) { /* the picture after your call */ }
  protected over() { return 0; } protected news() { return 0; }
  get call(): { right: boolean } | null { return this.phase === "act" ? { right: this.calls[this.n] === this.truth[this.n] } : null; }
}
// ── over the line? ──
export class Line extends Calls<LineQ> {
  options = ["No goal", "Goal"]; ask = "Is it over the line?"; hint = "All of the ball, all of the line"; protected truth: number[]; private ball: Ball; private wall: THREE.Mesh; private k: Person; private side = 1;
  constructor(y: Yard, q: LineQ, fast?: boolean) { super(y, q, fast); y.begin("stadium", q.ground, [{ kind: "goal", x: 0, z: 0 }], q.cam, true, [0, 0, 8]); this.truth = q.over.map((o) => (o > 0 ? 1 : 0)); this.ball = y.ball(); this.k = y.man("orange", q.seed); this.wall = y.slab(1.4, 0.9, LIME, 0.34); this.wall.visible = false; this.lead = 0.35; this.hold = 2.2; this.set(0); }
  protected set(n: number) { this.stop = 0.62; this.side = this.q.x[n] > 0 ? 1 : -1; }
  protected show(dt: number) {
    const q = this.q, n = this.n, z = -0.06 - 0.11 - q.over[n], X = q.x[n], Y = q.y[n], t = this.s, u = clamp(t / 0.62, 0, 1), from = { x: X - this.side * 1.0, y: Y + 1.5, z: z + 2.6 }, zNow = mix(from.z, z, ease(u)); this.ball.to({ x: mix(from.x, X, u), y: Math.max(0.11, mix(from.y, Y, u * u)), z: zNow }, { x: -20, y: 0, z: 0 }, this.phase === "in" ? dt : 0); this.once(`k${n}`, "kick", 0.6);
    // he claws at it
    const C = "dive_left"; this.k.place(X - this.side * 1.9, 0.42, 0); this.k.root.scale.x = this.side > 0 ? 1 : -1; this.k.pose(C, clamp(t * 0.95, 0, 0.66));
    // the replay: straight down the line
    const show = this.phase === "act" ? ease(this.age / 0.55) : this.phase === "done" ? 1 : 0, c = q.cam, cam: Cam = { at: [this.side * c.at[0], c.at[1], c.at[2]], look: [X, c.look[1], c.look[2]], fov: c.fov }, flat: Cam = { at: [X - this.side * 4.4, 0.5, -0.06], look: [X, 0.45, -0.06], fov: 15 }; this.y.look(mixCam(cam, flat, show)); this.wall.visible = show > 0.6; this.wall.position.set(X, 0.45, -0.06); (this.wall.material as THREE.MeshBasicMaterial).color.set(q.over[n] > 0 ? LIME : RED); this.k.ghost = show > 0.5 ? 1 : 0; this.k.root.visible = show < 0.55;
  }
  protected why() { const c = this.q.over.map((o) => Math.abs(Math.round(o * 100))), i = c.indexOf(Math.min(...c)); return `${this.right} of 3. The closest was ${c[i]} cm ${this.q.over[i] > 0 ? "in" : "short"}`; }
  tags(): Tag[] { return this.phase === "act" && this.age > 0.6 ? [{ text: `${Math.abs(Math.round(this.q.over[this.n] * 100))} cm ${this.q.over[this.n] > 0 ? "over" : "short"}`, p: { x: this.q.x[this.n], y: this.q.y[this.n] + 0.32, z: 0 }, tone: this.q.over[this.n] > 0 ? "lime" : "red" }] : []; }
}
// ── the flag ──
export class Flag extends Calls<FlagQ> {
  options = ["Onside", "Offside"]; ask = "Flag up?"; hint = "Watch the runner when the ball is kicked"; protected truth: number[]; private ball: Ball; private passer: Person; private runner: Person; private last: Person; private other: Person; private keeper: Person; private lines: THREE.Mesh[]; private K = 1.367; private offRun = 0; private offLast = 0;
  constructor(y: Yard, q: FlagQ, fast?: boolean) { super(y, q, fast); y.begin("stadium", q.ground, [{ kind: "goal", x: 0, z: 0 }], q.cam, true, [0, 18, 16]); this.truth = q.past.map((p) => (p > 0 ? 1 : 0)); this.ball = y.ball(); this.passer = y.man("white", q.seed); this.runner = y.man("white", q.seed + 1); this.last = y.man("red", q.seed + 2); this.other = y.man("red", q.seed + 3); this.keeper = y.man("orange", q.seed); this.lines = [y.slab(1, 1, RED, 0.9), y.slab(1, 1, LIME, 0.9)]; this.lines.forEach((l) => { l.rotation.x = -Math.PI / 2; l.visible = false; }); this.lead = 0.3; this.hold = 2.4;
    // the lines are drawn off the part of each man that is nearest the goal at the kick, as the real ones are
    const front = (p: Person, clip: string, t: number, yaw: number) => { p.place(0, 0, yaw).pose(clip, t); const o = new THREE.Vector3(); return Math.min(...["Head", "Hips", "Spine02", "LeftToeBase", "RightToeBase", "LeftFoot", "RightFoot", "LeftLeg", "RightLeg", "LeftShoulder", "RightShoulder"].map((b) => p.joint(b, o).z - (/Toe|Leg/.test(b) ? 0.07 : /Hips/.test(b) ? 0.16 : 0.11))); };
    this.offRun = front(this.runner, "sprint", 3, Math.PI); this.offLast = front(this.last, "ready_shuffle", 5 % 1, 0.15); this.set(0); }
  
  protected set() { this.stop = this.K + 0.62; }
  /** Every man t seconds from the kick. */
  private put(n: number, t: number, dt: number) {
    const q = this.q, s = q.side[n], run = q.pace[n], L = 17, zr = L - q.past[n] - run * t * (t > 0 ? 1.12 : 1), zd = L + 0.25 * Math.min(0, t) * -1.2 + (t > 0 ? -2.6 * t : 0), px = -s * 3.4, pz = 27;
    this.passer.place(px + 0.0, pz + 2.1, Math.PI - s * 0.22).pose("kick_r", clamp(this.K + t, 0, 2.2)); this.runner.place(s * (2.6 + t * 0.35), zr - this.offRun, Math.PI).pose("sprint", t + 3); this.last.place(s * 1.1, zd - this.offLast, t > 0 ? Math.PI * 0.86 * s : 0.15).pose(t > 0 ? "run" : "ready_shuffle", t > 0 ? t : (t + 5) % 1); this.other.place(-s * 3.2, L + 0.9 + (t > 0 ? -2.2 * t : 0), t > 0 ? Math.PI * 0.9 : 0.1).pose(t > 0 ? "run" : "ready_shuffle", t > 0 ? t + 0.3 : (t + 5.4) % 1); this.keeper.place(0, 1.6, 0).pose("ready_shuffle", (t + 5) % 1);
    const u = Math.max(0, t), bx = px + s * 0.06, tx = s * 3.6; this.ball.to({ x: mix(bx, tx, clamp(u / 1.25, 0, 1)), y: 0.11 + 5.2 * u - 4.4 * u * u < 0.11 ? 0.11 : 0.11 + 5.2 * u - 4.4 * u * u, z: mix(pz, 9, clamp(u / 1.25, 0, 1)) }, { x: 18, y: 0, z: 0 }, dt);
  }
  protected show(dt: number) {
    const n = this.n, back = this.phase === "act" || this.phase === "done", f = back ? 1 : 0, t = back ? mix(this.s - this.K, 0, ease(this.age / 0.45)) : this.s - this.K; if (this.phase === "act") { if (this.age < 0.05) this.once(`w${n}`, "rewind", 0.6); } this.put(n, this.phase === "done" ? 0 : t, back ? 0 : dt); if (t >= 0 && !back) this.once(`k${n}`, "kick", 1);
    const on = f && (this.phase === "done" || this.age > 0.45), L = 17, zr = L - this.q.past[n]; this.lines.forEach((l) => (l.visible = !!on)); if (on) { this.lines[0].scale.set(22, 0.09, 1); this.lines[0].position.set(0, 0.025, L); this.lines[1].scale.set(22, 0.09, 1); this.lines[1].position.set(0, 0.03, zr); }
    const c = this.q.cam, z = on || back ? ease(this.age / 0.5) : 0, near: Cam = { at: [c.at[0], c.at[1] * 0.8, 30], look: [this.q.side[n] * 1.4, 0.9, 16.5], fov: c.fov * 0.62 }; this.y.look(mixCam(c, near, this.phase === "done" ? 1 : z));
  }
  protected why() { const c = this.q.past.map((o) => Math.abs(Math.round(o * 100))), i = c.indexOf(Math.min(...c)); return `${this.right} of 3. The closest was ${c[i]} cm ${this.q.past[i] > 0 ? "off" : "on"}`; }
  tags(): Tag[] { const p = this.q.past[this.n]; return this.phase === "act" && this.age > 0.5 ? [{ text: `${Math.abs(Math.round(p * 100))} cm ${p > 0 ? "offside" : "onside"}`, p: { x: this.q.side[this.n] * 2.6, y: 2.1, z: 17 - p }, tone: p > 0 ? "red" : "lime" }] : []; }
}
export type { V3 };
void WHITE;
