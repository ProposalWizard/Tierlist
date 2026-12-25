/**
 * ONE ROUND in the yard, from the first picture to the verdict: it runs, it stops, you
 * answer, and then it plays on so you see for yourself. Subclasses say what happens; this
 * keeps the time. The screen (ReadTheGame.tsx) treats it exactly like a real-match round.
 */
import * as THREE from "three";
import { at, STEP, type Flight } from "@/lib/readTheGame/yard/ball";
import { bendFlight, bounceOf, crossing, endOf, landFlight, near, spinMoved, trickEnd, trickFlight, whichFlights, type BendQ, type BounceQ, type LandQ, type TrickQ, type WhichQ, type YardQ } from "@/lib/readTheGame/yard/quiz";
import type { V3 } from "@/lib/toss/vec";
import type { Ball, Cam, Trail, Yard } from "./yard";

export type Phase = "in" | "look" | "ask" | "act" | "done";
export type Cue = "kick" | "net" | "save" | "roar" | "groan" | "cheer" | "lamp" | "tick" | "rewind" | "post" | "thud" | "bounce" | "line";
export interface Tag { text: string; p: V3; tone?: "lime" | "red" | "dim" | "big" }
export interface Verdict { pts: number; why: string }
export const LIME = 0xe6ff4d, WHITE = 0xffffff, RED = 0xff5a42;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k, ease = (x: number) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ at: a.at.map((v, i) => mix(v, b.at[i], k)) as Cam["at"], look: a.look.map((v, i) => mix(v, b.look[i], k)) as Cam["look"], fov: mix(a.fov, b.fov, k) });

export abstract class Play<Q extends YardQ = YardQ> {
  phase: Phase = "in"; clock = 1; age = 0; told = false; verdict?: Verdict; pick?: number; mark?: V3; readonly options?: string[]; onChange: () => void = () => {}; onCue: (c: Cue, vol?: number) => void = () => {};
  /** the scene's own clock, in seconds, and where it stops for you */
  s = 0; stop = 0; lead = 0; abstract think: number; private heard = new Set<string>(); hint?: string; ask?: string; go?: string; line2?: string;
  constructor(readonly y: Yard, readonly q: Q, readonly fast = false) {}
  get seconds() { return Math.ceil(this.clock * this.think); }
  get ready() { return this.phase === "ask" && (this.options ? this.pick !== undefined : !!this.mark); }
  protected once(k: string, c: Cue, vol = 1) { if (this.heard.has(k)) return; this.heard.add(k); this.onCue(c, vol); }
  /** how fast the scene runs while it plays out */
  protected rate(): number { return 1; }
  protected abstract over(): number;
  /** when the points come up */
  protected abstract news(): number;
  protected abstract judge(): Verdict;
  protected abstract show(dt: number): void;
  abstract tags(): Tag[];
  choose(i: number) { if (this.phase !== "ask") return; this.pick = i; this.confirm(); }
  down(x: number, y: number) { if (this.phase !== "ask" || this.options) return; const p = this.spot(x, y); if (p) { if (!this.mark) this.onChange(); this.mark = p; this.onCue("tick", 0.5); this.onChange(); } }
  move(x: number, y: number) { if (this.phase !== "ask" || this.options || !this.mark) return; const p = this.spot(x, y); if (p) this.mark = p; }
  protected spot(_x: number, _y: number): V3 | null { return null; }
  confirm() { if (this.phase !== "ask") return; this.verdict = this.judge(); this.phase = "act"; this.age = 0; this.onChange(); }
  tick(dt: number) {
    this.age += dt; const v = this.fast ? 4 : 1;
    if (this.phase === "in") { if (this.age > this.lead) this.s = Math.min(this.stop, this.s + dt * v); if (this.s >= this.stop && this.age > 0.5) { this.phase = "ask"; this.age = 0; this.onChange(); } }
    else if (this.phase === "ask") { this.clock = Math.max(0, this.clock - dt / this.think); if (this.clock <= 0) this.late(); }
    else if (this.phase === "act") { this.s = Math.min(this.over(), this.s + dt * v * this.rate()); if (!this.told && this.s >= this.news()) { this.told = true; const p = this.verdict!.pts; this.onCue(p >= 70 ? "cheer" : p < 35 ? "groan" : "tick", 0.55); this.onChange(); } if (this.s >= this.over()) { this.phase = "done"; this.age = 0; this.onChange(); } }
    this.show(dt); this.y.draw(dt);
  }
  protected late() { this.confirm(); }
}
/** A ball that flies along its path, with its trail and the noise of everything it hits. */
export class Flyer {
  private n = 0; private last = 0; readonly trail: Trail; private spin: V3;
  constructor(private y: Yard, readonly ball: Ball, readonly f: Flight, private play: Play, color = LIME, wide = 0.035, private quiet = false) { this.trail = y.trail(color, wide); this.spin = { ...f.spin }; ball.to(at(f, 0)); }
  to(t: number, tail = 1.2) {
    const dt = t - this.last, p = at(this.f, t); this.last = t; const roll = this.f.land && t > this.f.land.t + 1; this.ball.to(p, dt > 0 && !roll ? this.spin : undefined, Math.max(0, dt)); const a = Math.max(0, t - tail), pts: V3[] = [], N = Math.min(60, Math.ceil((t - a) / 0.02)); for (let i = 0; i <= N; i++) pts.push(at(this.f, a + ((t - a) * i) / Math.max(1, N))); this.trail.set(t > 0.02 ? pts : []);
    if (dt > 0) while (this.n < this.f.notes.length && this.f.notes[this.n].t <= t) { const k = this.f.notes[this.n++]; const s = k.stuff!, vol = clamp(k.speed / 12, 0.12, 1); if (this.quiet) continue; if (k.what === "net" && this.f.in === "goal") { this.play.onCue("net", vol); this.y.bulge = { x: k.p.x, y: k.p.y, t: 0 }; } else this.play.onCue(s === "steel" || s === "hoop" ? "post" : s === "van" || s === "brick" || s === "bin" || s === "wood" || s === "plastic" ? "thud" : "bounce", vol); }
  }
}
const dist = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), m1 = (x: number) => (x < 10 ? x.toFixed(1) : String(Math.round(x)));
/** A quiet circle under the ball, so you can judge how far away it is. */
class Under { private r: THREE.Mesh; private pin: THREE.Mesh; constructor(y: Yard) { this.r = y.ring(0.24, WHITE, 0.045); this.pin = y.slab(0.022, 1, WHITE, 0.5); } at(p: V3 | null, cam: Yard) { this.r.visible = this.pin.visible = !!p && p.y > 0.3; if (p) { this.r.position.set(p.x, 0.02, p.z); this.pin.position.set(p.x, p.y / 2, p.z); this.pin.scale.y = p.y; this.pin.rotation.y = Math.atan2(cam.cam.position.x - p.x, cam.cam.position.z - p.z); } } }

// ── the trick shot ──
export class Trick extends Play<TrickQ> {
  think = 14; options; private f; private fly; private end: number; private rings: THREE.Mesh[]; private shape: Trail; private got; private under;
  constructor(y: Yard, q: TrickQ, fast?: boolean) {
    super(y, q, fast); this.options = q.names; y.begin(q.place, q.ground, q.props, q.cam, q.place !== "beach", [0, 0, 9]); this.f = trickFlight(q); this.end = trickEnd(q, this.f); this.stop = q.stop; this.lead = 0.9; this.fly = new Flyer(y, y.ball(), this.f, this); this.shape = y.trail(WHITE, 0.02); this.got = this.f.inAt; this.under = new Under(y);
    this.rings = q.names.map((n) => { const o = q.props.find((p) => p.name === n)!, r = y.ring(o.kind === "skip" ? 2.0 : 0.62, LIME, 0.08); r.position.set(o.x, 0.03, o.z); r.visible = false; return r; });
  }
  protected rate() { const d = this.got - this.s; return d < 0.45 && d > -0.05 ? 0.42 : 1; }
  protected over() { return Math.min(this.f.secs, this.got + 1.1); }
  protected news() { return this.got + 0.05; }
  protected judge() { const hits = Array.from(new Set(this.f.notes.filter((n) => n.t < this.got).map((n) => ({ ground: "", van: "the van", wall: "the wall", bar: "the bar", post: "the post", net: "", plank: "the board" })[n.what] ?? "").filter(Boolean))), hops = this.f.notes.filter((n) => n.what === "ground" && n.t < this.got).length, way = [hits.length ? `off ${hits.join(" and ")}` : "straight", hops ? (hops === 1 ? "one bounce" : `${hops} bounces`) : ""].filter(Boolean).join(", "); return { pts: this.pick === this.end ? 100 : this.pick === undefined ? 0 : 10, why: `${this.q.names[this.end]}: ${way}` }; }
  protected show() { const s = this.s; if (s > 0.01) this.once("k", "kick", 0.9); this.fly.to(s, this.phase === "done" ? 9 : 1.6); if (this.phase === "done") this.shape.set([]); this.under.at(this.phase === "ask" ? at(this.f, s) : null, this.y); this.rings.forEach((r, i) => { r.visible = i === this.pick || (this.told && i === this.end); (r.material as THREE.MeshBasicMaterial).color.set(this.told && i !== this.end ? RED : LIME); }); }
  tags(): Tag[] { return this.q.names.map((n, i) => { const o = this.q.props.find((p) => p.name === n)!; return { text: n, p: { x: o.x, y: o.kind === "hoop" ? 4.2 : o.kind === "skip" ? 1.5 : o.kind === "bucket" ? 0.95 : 1.4, z: o.z }, tone: this.told ? (i === this.end ? "lime" : i === this.pick ? "red" : "dim") : i === this.pick ? "lime" : "big" }; }); }
}
// ── three shots, one goal ──
export class Which extends Play<WhichQ> {
  think = 12; options = ["A", "B", "C"]; private f; private fly; private ends; private good: number; private last: number;
  constructor(y: Yard, q: WhichQ, fast?: boolean) { super(y, q, fast); y.begin("stadium", q.ground, [{ kind: "goal", x: 0, z: 0 }], q.cam, true, [0, 6, 14]); this.f = whichFlights(q); this.ends = this.f.map(endOf); this.good = this.ends.indexOf("in"); this.stop = q.stop; this.lead = 0.8; this.fly = this.f.map((f, i) => new Flyer(y, y.ball(), f, this, WHITE, 0.03, i !== this.good)); this.last = Math.max(...this.f.map((f) => crossing(f)?.t ?? 1)); }
  protected rate() { return this.s < this.last + 0.1 ? 0.45 : 1; }
  protected over() { return this.last + 1.4; }
  protected news() { return this.last + 0.12; }
  protected judge() { const i = this.good, m = spinMoved({ ball: this.q.ball, hit: this.q.hits[i] }, this.last * 0.98, this.f[i]), n = "ABC"[i], w = this.ends.map((e, j) => (j === i ? "" : { over: "over", wide: "wide", bar: "off the bar", post: "off the post", short: "short", in: "" }[e])).filter(Boolean); return { pts: this.pick === i ? 100 : this.pick === undefined ? 0 : 10, why: `${n} goes in${Math.abs(m.up) > 1 && m.up < 0 ? ": topspin pulls it down" : Math.abs(m.side) > 1 ? `: it bends ${m1(Math.abs(m.side))} metres` : ""}. The others go ${w[0] === w[1] ? w[0] : w.join(" and ")}` }; }
  protected show() { if (this.s > 0.01) this.once("k", "kick", 0.9); this.fly.forEach((o, i) => { const e = crossing(this.f[i])?.t ?? 9; o.to(this.phase === "act" || this.phase === "done" ? Math.min(this.s, i === this.good ? 99 : e + 0.55) : this.s, 9); const m = (o.trail.mesh.material as THREE.ShaderMaterial).uniforms; m.c.value.set(this.told ? (i === this.good ? LIME : i === this.pick ? RED : WHITE) : i === this.pick ? LIME : WHITE); }); if (this.told) this.once("r", "roar", 0.4); }
  tags(): Tag[] { return this.f.map((f, i) => { const e = crossing(f)?.t ?? 9, p = at(f, this.phase === "in" || this.phase === "ask" ? this.s : Math.min(this.s, e)); return { text: "ABC"[i], p: { ...p, y: p.y + 0.5 }, tone: this.told ? (i === this.good ? "lime" : i === this.pick ? "red" : "dim") : i === this.pick ? "lime" : "big" }; }); }
}
/** Marks a ground or goal spot against where the ball really went. */
abstract class Spotted<Q extends LandQ | BendQ> extends Play<Q> {
  protected dot; protected ringYou; protected ringBall; protected beam: Trail; protected under;
  constructor(y: Yard, q: Q, fast: boolean | undefined, build: () => void, up: boolean, r: number) { super(y, q, fast); build(); this.dot = y.disc(r * 0.24, LIME, 1, up); this.ringYou = y.ring(r, LIME, r * 0.16, up); this.ringBall = y.ring(r, WHITE, r * 0.14, up); this.beam = y.trail(WHITE, 0.02); this.under = new Under(y); }
  protected abstract truth: V3;
  protected marks(off: [number, number, number]) { const m = this.mark, on = !!m && this.phase !== "in"; this.dot.visible = this.ringYou.visible = on; const k = 1 + 0.06 * Math.sin(this.y.time * 5); if (m) for (const o of [this.dot, this.ringYou]) { o.position.set(m.x + off[0], m.y + off[1], m.z + off[2]); o.scale.setScalar(k); } this.ringBall.visible = this.told; this.ringBall.position.set(this.truth.x + off[0], this.truth.y + off[1], this.truth.z + off[2]); this.beam.set(this.told && m && dist(m, this.truth) > 0.5 ? [{ x: m.x + off[0], y: m.y + off[1], z: m.z + off[2] }, { x: this.truth.x + off[0], y: this.truth.y + off[1], z: this.truth.z + off[2] }] : [], false, 0.9); }
  tags(): Tag[] { const m = this.mark; return this.told && m && dist(m, this.truth) > 0.6 ? [{ text: "You", p: m, tone: "lime" }, { text: "Ball", p: this.truth }] : this.phase === "act" && m ? [{ text: "You", p: m, tone: "lime" }] : []; }
}
// ── where does it land ──
export class Land extends Spotted<LandQ> {
  think = 12; private f; private fly; private seen; protected truth: V3; private when: number;
  constructor(y: Yard, q: LandQ, fast?: boolean) {
    super(y, q, fast, () => { y.begin("stadium", q.ground, [{ kind: "goal", x: 0, z: 0 }], q.cam, true, [0, 18, 16]); for (let i = 0; i < 4; i++) y.man(i % 2 ? "red" : "white", q.seed + i).place([-5.5, 6, -4.6, 5.2][i], [6, 9, 17, 20][i], i % 2 ? 0.4 : 2.7).pose("idle", i * 0.7); }, false, 0.85);
    this.f = landFlight(q); this.truth = { ...this.f.land!.p }; this.when = this.f.land!.t; this.stop = q.stop; this.lead = 0.6; this.seen = y.ball(); this.fly = new Flyer(y, this.seen, this.f, this, LIME, 0.05);
  }
  protected spot(x: number, y: number) { const p = this.y.hit(x, y, "y", 0); return p && Math.abs(p.x) < 14 && p.z > -4 && p.z < 40 ? p : null; }
  protected rate() { const d = this.when - this.s; return d < 0.5 && d > -0.05 ? 0.5 : 1; }
  protected over() { return Math.min(this.f.secs, this.when + 1.3); }
  protected news() { return this.when + 0.02; }
  protected judge() { const d = this.mark ? dist(this.mark, this.truth) : 99, m = spinMoved(this.q, this.when * 0.97, this.f), why = Math.abs(m.side) > Math.abs(m.up) ? `spin bent it ${m1(Math.abs(m.side))} m ${m.side > 0 ? "right" : "left"}` : m.up > 0.6 ? "backspin held it up" : m.up < -0.6 ? "topspin pulled it down" : "the air slowed it down"; return { pts: this.mark ? near(d, 0.6, 3) : 0, why: !this.mark ? "Too slow" : d < 0.6 ? `Spot on: ${why}` : `${m1(d)} m off: ${why}` }; }
  protected show() { const a = at(this.f, this.s); if (this.s > 0.01) this.once("k", "kick", 0.9); this.fly.to(this.s, this.phase === "done" ? 9 : 1.4); /* drawn nearly double, so you can see it on a phone; it still sits on the grass */ this.seen.mesh.scale.setScalar(1.8); this.seen.mesh.position.y += 0.088; this.under.at(this.phase === "act" && this.s > this.when ? null : a, this.y); this.marks([0, 0.03, 0]); }
}
// ── the free kick ──
export class Bend extends Spotted<BendQ> {
  think = 11; private f; private fly; protected truth: V3; private when: number; private keeper;
  constructor(y: Yard, q: BendQ, fast?: boolean) {
    super(y, q, fast, () => { y.begin("stadium", q.ground, [{ kind: "goal", x: 0, z: 0 }], q.cam, true, [q.ball[0] * 0.4, 7, 14]); q.wall.forEach(([x, z], i) => y.man("red", q.seed + i).place(x, z, Math.atan2(q.ball[0] - x, q.ball[2] - z)).pose("idle", i * 0.9)); }, true, 0.3);
    this.f = bendFlight(q); const p = crossing(this.f)!; this.truth = { x: p.x, y: p.y, z: 0 }; this.when = p.t; this.stop = q.stop; this.lead = 0.8; this.fly = new Flyer(y, y.ball(), this.f, this, LIME, 0.028); this.keeper = y.man("orange", q.seed);
  }
  protected spot(x: number, y: number) { const p = this.y.hit(x, y, "z", 0); return p && Math.abs(p.x) < 5 && p.y > -0.4 && p.y < 3.4 ? { x: clamp(p.x, -3.6, 3.6), y: clamp(p.y, 0.12, 2.4), z: 0 } : null; }
  protected rate() { return this.s < this.when + 0.05 ? 0.5 : 1; }
  protected over() { return this.when + 1.3; }
  protected news() { return this.when + 0.05; }
  protected judge() { const d = this.mark ? dist(this.mark, this.truth) : 99, m = spinMoved(this.q, this.when, this.f), why = Math.abs(m.side) > 0.8 ? `it bent ${m1(Math.abs(m.side))} m` : m.up < -0.6 ? `it dipped ${m1(-m.up)} m` : "it flew straight"; return { pts: this.mark ? near(d, 0.28, 1.35) : 0, why: !this.mark ? "Too slow" : d < 0.28 ? `Spot on: ${why}` : `${m1(d)} m off: ${why}` }; }
  protected show() {
    if (this.s > 0.01) this.once("k", "kick", 1); this.fly.to(this.s, 9); if (this.told) this.once("r", "roar", 0.45); this.marks([0, 0, 0.12]);
    // the keeper goes the right way, too late: he only sees it when it clears the wall
    const side = this.truth.x > 0 ? 1 : -1, far = Math.abs(this.truth.x) > 1, t = clamp(this.s - this.stop - 0.12, 0, 1.6), clip = side > 0 ? "dive_left" : "dive_right"; if (t <= 0 || !far) this.keeper.place(-side * 0.9, 0.7, 0).pose("ready_shuffle", this.y.time % 1); else this.keeper.place(-side * 0.9 + side * 1.3 * ease(t * 1.6), 0.7, 0).pose(clip, Math.min(t * 1.1, this.keeper.length(clip)));
  }
  tags() { return this.told || this.phase === "act" ? super.tags() : []; }
}
// ── how high does it bounce ──
const FLOOR: Record<string, string> = { grass: "Dry grass", wet: "Wet grass", concrete: "Concrete", sand: "Sand", wood: "A sports hall floor", mud: "Mud", mat: "A rubber mat" };
const FLAT: Record<string, string> = { grass: "grass takes about half", wet: "water kills it", concrete: "concrete gives most of it back", sand: "sand swallows it", wood: "a hard floor gives it back", mud: "mud grabs it", mat: "rubber throws it back" };
export class Bounce extends Play<BounceQ> {
  think = 11; private b; private fly; private lineYou; private lineTop; private lineFrom; hint: string; ask: string;
  constructor(y: Yard, q: BounceQ, fast?: boolean) {
    super(y, q, fast); y.begin(q.place, q.ground, [], q.cam, q.place !== "beach" && q.place !== "stadium", [0, 0, 9]); this.b = bounceOf(q); this.ask = q.nth === 1 ? "How high does it bounce?" : "How high is bounce two?"; this.hint = `${FLOOR[q.ground]}. Dropped from ${q.from.toFixed(1)} m`; y.man("blue", q.seed).place(-1.75, -0.3, 0.6).pose("idle", 0.4);
    this.stop = Math.max(0.05, this.b.hit - 0.02); this.lead = 0.9; this.fly = new Flyer(y, y.ball(), this.b.f, this, LIME, 0.03); this.lineFrom = y.slab(3, 0.03, WHITE, 0.4); this.lineFrom.position.set(0.6, q.from, 0); this.lineYou = y.slab(3.4, 0.07, LIME, 0.95); this.lineTop = y.slab(3.4, 0.05, WHITE, 0.95);
  }
  protected spot(_x: number, y: number) { const p = this.y.hit(this.y.resize().w / 2, y, "z", 0); return p ? { x: 0, y: clamp(p.y, 0.11, this.q.from), z: 0 } : null; }
  protected rate() { return Math.abs(this.b.at - this.s) < 0.16 ? 0.5 : 1; }
  protected over() { return Math.min(this.b.f.secs, this.b.at + 0.25); }
  protected news() { return this.b.at; }
  protected judge() { const t = this.b.top, d = this.mark ? Math.abs(this.mark.y - t) : 9; return { pts: this.mark ? near(d, 0.06 * this.q.from ** 0.5, 0.2 * this.q.from) : 0, why: this.mark ? `${t.toFixed(1)} metres: ${FLAT[this.q.ground]}` : "Too slow" }; }
  protected show() { const on = !!this.mark && this.phase !== "in"; this.lineYou.visible = on; if (this.mark) this.lineYou.position.set(0.6, this.mark.y, 0.05); this.lineTop.visible = this.told; this.lineTop.position.set(0.6, this.b.top, 0.06); this.fly.to(this.phase === "done" ? this.b.at : this.s, 0.6); }
  tags(): Tag[] { const o: Tag[] = [{ text: `${this.q.from.toFixed(1)} m`, p: { x: 1.7, y: this.q.from, z: 0 }, tone: "dim" }]; if (this.mark && this.phase !== "in") o.push({ text: this.told || this.phase === "ask" ? `${this.mark.y.toFixed(1)} m` : "You", p: { x: -0.6, y: this.mark.y, z: 0.05 }, tone: "lime" }); if (this.told) o.push({ text: `${this.b.top.toFixed(1)} m`, p: { x: 1.7, y: this.b.top, z: 0 } }); return o; }
}
void STEP;
