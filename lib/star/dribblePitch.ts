/**
 * A BIGGER PITCH WHILE YOU DRIBBLE (Harry, 31 Dec 2026: "bigger pitch, only for dribbling, to give more space"; RUL-3D-049).
 *
 * ONE number. The grass, the lines and the gaps between people grow by it; people, ball and goal keep their size.
 * The match keeps its own 68 x 105 m pitch and its own rules. Only two things use the big one: the run with the ball (carry.ts
 * runs in big metres, so his legs, the tackles and the room between bodies are real there) and the 3D picture.
 *
 * Every spot on one pitch is one spot on the other. Inside the six-yard box they are the same pitch, so the goal, the keeper
 * and the ball going in, over or on to a post are where the match has them; from the edge of the box out it is fully grown.
 * A chance is on the big pitch from the cut it opens with until it is over, so nothing changes size or slides in view.
 */
import { FIELD } from "./carryBrain";
import type { EngineFrame } from "./engineFrame";
import type { LeadIn } from "./leadIn";
import { carryTest } from "./carry";

/** How much bigger (1 = the match's own pitch). */
export const DRIBBLE_PITCH = 1.35;

type P = { x: number; y: number };
const CX = 34, SIX = { x: 9.16, y: 5.5 }, BOX = { x: 20.16, y: 16.5 }, SPOT = 11, HALF = 52.5;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (v: number, a: number, b: number) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

/** The size now: 1 unless you run with the ball in the chances (and in 3D). `?pitch=1.5` tries another, on our own machines only. */
export const dribblePitch = (): number => (carryTest() ? runPitch() : 1);
/** The size a run with the ball is played at. */
export function runPitch(): number {
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") { const q = Number(new URLSearchParams(window.location.search).get("pitch")); if (q >= 1 && q <= 2) return q; }
  return DRIBBLE_PITCH;
}

// ── ahead of a run: the bigger stadium is built a little at a time before it is wanted ──
let asked = false;
const waiting = new Set<() => void>();
/**
 * A run with the ball is coming in this match: call it as soon as that is known (in the commentary before it). The 3D picture builds
 * the bigger stadium ahead, a few ms at a time, and changes nothing on the screen. Called twice, or with no 3D, it does nothing more.
 */
export function runIsComing(): void { asked = true; waiting.forEach((f) => f()); }
/** The 3D picture: told when a run is coming, or at once if it was said before this picture was there. Returns how to stop listening. */
export function onRunComing(f: () => void): () => void {
  waiting.add(f); if (asked) f();
  return () => { waiting.delete(f); asked = false; };
}

/** Out from the goal line: the same to 5.5 m, fully grown from 16.5 m (about the penalty spot, so the D stays part of a circle). */
const outY = (y: number, k: number) => { const u = clamp((y - SIX.y) / (BOX.y - SIX.y), 0, 1); return y + (k - 1) * (u < 1 ? (BOX.y - SIX.y) * (u * u * u - (u * u * u * u) / 2) : y - SPOT); };
const outX = (dx: number, y: number, k: number) => dx * (1 + (k - 1) * (1 - (1 - ease(Math.abs(dx), SIX.x, BOX.x)) * (1 - ease(y, SIX.y, BOX.y))));

/** A spot on the match's pitch, on the big one. */
export const toBig = (p: P, k: number): P => (k === 1 ? { x: p.x, y: p.y } : { x: CX + outX(p.x - CX, p.y, k), y: outY(p.y, k) });
/** ... and back. */
export function fromBig(b: P, k: number): P {
  if (k === 1) return { x: b.x, y: b.y };
  const back = (f: (v: number) => number, want: number, lo: number, hi: number) => { for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (f(m) < want) lo = m; else hi = m; } return (lo + hi) / 2; };
  const y = b.y <= SIX.y ? b.y : b.y >= outY(BOX.y, k) ? (b.y + (k - 1) * SPOT) / k : back((v) => outY(v, k), b.y, SIX.y, BOX.y), dx = b.x - CX, a = Math.abs(dx);
  const x = a >= BOX.x * k || y >= BOX.y ? a / k : back((v) => outX(v, y, k), a, a / k - 1e-9, a);
  return { x: CX + Math.sign(dx) * x, y };
}

/** What the grass, the lines and the stands are built from. The far end is this end again, seen from there. */
export function bigGround(k: number) {
  return { halfW: 34 * k, len: 2 * outY(HALF, k), box: [BOX.x * k, outY(BOX.y, k), 9.15 * k, outY(SPOT, k)] as [number, number, number, number] };
}

/** A ball by a man keeps its real distance from his boots (the big pitch would hold it a third further off): full within `near`, gone by `far` (m). */
const BY = { near: 0.8, far: 3, keeperNear: 3, keeperFar: 6 };
function byMen(ball: P, men: readonly (P & { keeper?: boolean })[], own: P, k: number, share: number): { at: P; held: number } {
  let sx = 0, sy = 0, sum = 0;
  for (const m of men) {
    const d = Math.hypot(ball.x - m.x, ball.y - m.y), w = 1 - (m.keeper ? ease(d, BY.keeperNear, BY.keeperFar) : ease(d, BY.near, BY.far));
    if (w <= 0) continue;
    const b = toBig(m, k); sx += w * (b.x - m.x); sy += w * (b.y - m.y); sum += w;
  }
  if (!(sum > 0)) return { at: own, held: 0 };
  const q = share * Math.min(1, sum), ox = own.x - ball.x, oy = own.y - ball.y;
  return { at: { x: ball.x + ox + (sx / sum - ox) * q, y: ball.y + oy + (sy / sum - oy) * q }, held: q };
}
/** How evenly a shot covers the big grass: 1 all the way at one pace, 0 as the grass itself is laid out. */
const SHOT_EVEN = 0.5;
/** Where a ball in the build-up is on the big pitch. */
export const ballToBig = (ball: P, men: readonly P[], k: number): P => byMen(ball, men, toBig(ball, k), k, 1).at;

/** A ball going at the goal (1) or anywhere else (0), by where it crosses the goal line. */
const atGoal = (from: P, d: P) => (d.y < -1e-6 ? 1 - ease(Math.abs(from.x + d.x * (from.y / -d.y) - CX), 8, 14) : 0);
const unit = (v: P): P => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
/** The way a kick from `ball` (the match's pitch) goes, as it looks on the big one: at the same spot of the goal, or the same way for a pass. */
export function aimToBig(ball: P, dir: P, k: number): P {
  const w = k === 1 ? 0 : atGoal(ball, dir); if (!w) return unit(dir);
  const b = toBig(ball, k), g = { x: ball.x + dir.x * (ball.y / -dir.y), y: 0 }, a = unit({ x: g.x - b.x, y: g.y - b.y }), d = unit(dir);
  return unit({ x: d.x + (a.x - d.x) * w, y: d.y + (a.y - d.y) * w });
}
/** ... and the match's own way for a pull that looks like `dir` on the big pitch. */
export function aimFromBig(ball: P, dir: P, k: number): P {
  if (k === 1) return unit(dir);
  const want = Math.atan2(dir.y, dir.x), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  let a = want;
  for (let i = 0; i < 40; i++) { const o = aimToBig(ball, { x: Math.cos(a), y: Math.sin(a) }, k), e = turn(want - Math.atan2(o.y, o.x)); a += e * 0.7; if (Math.abs(e) < 1e-7) break; }
  return { x: Math.cos(a), y: Math.sin(a) };
}

/** Runs the big-pitch step of a run with the ball: the match's own men are put on the big pitch for it, and back after. */
export function onBig<T>(k: number, spots: readonly P[], fn: () => T, sides?: (x0: number, x1: number) => void): T {
  if (k === 1) return fn();
  const all = Array.from(new Set(spots)) as (P & { startX?: number; targetX?: number })[], was = { ...FIELD };
  try {
    // the brains' own lines too (carryBrain.ts)
    sides?.(CX - 34 * k, CX + 34 * k); Object.assign(FIELD, { left: CX - 34 * k, right: CX + 34 * k, box: toBig({ x: CX, y: FIELD.box }, k).y });
    for (const p of all) Object.assign(p, toBig(p, k));
    return fn();
  } finally {
    Object.assign(FIELD, was); sides?.(0, 68); // whatever happened in there, the real pitch is back first
    for (const p of all) { const dives = p.startX === p.x; Object.assign(p, fromBig(p, k)); if (dives) p.startX = p.targetX = p.x; } // (where a keeper's dive is measured from)
  }
}

/**
 * The build-up on the big pitch: the same move with the same men at a man's pace, so it takes longer over the same ground. It
 * opens later in the move to make up for it: never more than `more` s longer than it was. It opens with a man on the ball where it can.
 */
export function leadOnBig(lead: LeadIn, k: number, more = 0.4): LeadIn {
  if (k === 1) return lead;
  const least = Math.max(0, lead.durS - (lead.durS + more) / k), S = lead.passStart ?? [], E = lead.passEnd ?? [];
  let t0 = least;
  for (let i = 0; i < S.length; i++) if (lead.passMen?.[i] !== null && S[i] - 0.25 < least && (E[i] ?? 0) > least && i < S.length - 1 && E[i] - least < 1.2) t0 = Math.max(t0, Math.min(E[i] + 0.05, S[i + 1] - 0.3));
  const at = (t: number) => t0 + t / k, on = (t: number) => (t - t0) * k, kept = S.map((s, i) => i).filter((i) => (E[i] ?? S[i]) > t0);
  return {
    ...lead, durS: on(lead.durS), ballAt: (t) => lead.ballAt(at(t)), posAt: (key, t) => lead.posAt(key, at(t)),
    ...(lead.passStart ? { passStart: kept.map((i) => Math.max(0, on(S[i]))) } : {}), ...(lead.passEnd ? { passEnd: kept.map((i) => on(E[i])) } : {}), ...(lead.passMen ? { passMen: kept.map((i) => lead.passMen![i]) } : {}),
    ...(lead.captionAt ? { captionAt: (t: number) => lead.captionAt!(at(t)) } : {}), ...(lead.onTick ? { onTick: (t: number, d: boolean) => lead.onTick!(at(t), d) } : {}),
    ...(lead.whistleAt !== undefined ? { whistleAt: on(lead.whistleAt) } : {}), ...(lead.runOnS ? { runOnS: lead.runOnS * k } : {}),
    ...(lead.offside ? { offside: { ...lead.offside, at: on(lead.offside.at), pass: Math.max(0, kept.indexOf(lead.offside.pass)) } } : {}),
  };
}

/** The match's frames, on the big pitch, for the 3D picture. */
export class BigPicture {
  private mode: "lead" | "run" | "after" = "lead";
  /** A struck ball: where it was hit, how far off its own spot it is drawn there, and whether it goes at the goal. */
  private hit: { at: P; by: P; goal: number | null; goalX: number; t: number; clear: boolean; last: P; v: P; off: P } | null = null;
  private tracks = new WeakMap<object, NonNullable<EngineFrame["leadIn"]>["track"]>();

  /** Where the ball is drawn. A shot goes dead straight from where it is struck on the big grass to the very spot the match has it cross the line. */
  private ballAt(q: P, k: number, men: (P & { keeper?: boolean; you?: boolean })[], t: number): P {
    if (this.mode === "run") return toBig(q, k);
    const h = this.hit;
    if (this.mode === "lead" || !h) return byMen(q, men, toBig(q, k), k, 1).at;
    // (out from the goal: half the way every man's spot is laid out, half dead even, so it looks no faster at first and still meets the man it meets)
    const g = h.goal ?? 0, own = toBig(q, k), Y = h.at.y + h.by.y, even = q.y * (Y / Math.max(1, h.at.y)), y = q.y > 0 ? own.y + (even - own.y) * SHOT_EVEN : q.y;
    const line = { x: q.x + h.by.x * clamp(y / Math.max(1, Y), 0, 1.4) + (h.goalX - h.at.x) * (q.y / Math.max(1, h.at.y) - y / Math.max(1, Y)), y };
    const there = { x: own.x + (line.x - own.x) * g, y: own.y + (line.y - own.y) * g };
    return byMen(q, men.filter((m) => !m.you || h.clear), there, k, ease(t - h.t, 0, 0.15)).at;
  }

  frame(f: EngineFrame, k: number): EngineFrame {
    if (k === 1) return f;
    const spot = <T extends P>(p: T): T => ({ ...p, ...toBig(p, k) });
    if (f.run?.carry) { this.mode = "run"; this.hit = null; }
    else if (f.leadIn || (this.mode === "after" && f.phase === "aim" && this.hit && f.t - this.hit.t > 1.5)) { this.mode = "lead"; this.hit = null; }
    else if (this.mode === "run") this.mode = "after";
    const men: (P & { you?: boolean; keeper?: boolean })[] = [...f.figures.map((g) => ({ x: g.x, y: g.y, you: g.sid === "you" })), ...(f.keeper ? [{ x: f.keeper.x, y: f.keeper.y, keeper: true }] : [])];
    const b = f.ball;
    if (this.mode === "after" && b) {
      if (!this.hit) { const s = toBig(b, k); this.hit = { at: { x: b.x, y: b.y }, by: { x: s.x - b.x, y: s.y - b.y }, goal: null, goalX: b.x, t: f.t, clear: false, last: { x: b.x, y: b.y }, v: { x: 0, y: 0 }, off: { x: s.x - b.x, y: s.y - b.y } }; }
      const h = this.hit, you = men.find((m) => m.you);
      if (!h.clear && you && Math.hypot(b.x - you.x, b.y - you.y) > BY.far) h.clear = true;
      // somebody got a touch on it: it is not that shot any more, and lies where the grass has it
      if (h.goal && Math.hypot(b.vx - h.v.x, b.vy - h.v.y) > 0.3 * Math.hypot(h.v.x, h.v.y) && Math.hypot(h.v.x, h.v.y) > 3) { h.goal = 0; h.at = { x: b.x, y: b.y }; h.by = { ...h.off }; }
      h.v = { x: b.vx, y: b.vy };
      // at another man's feet: the next kick is his, from there
      if (h.clear && b.y > 3) for (const m of men) if (!m.keeper && Math.hypot(b.x - m.x, b.y - m.y) < BY.near * 0.8) { const at = this.ballAt(b, k, men, f.t); h.at = { x: b.x, y: b.y }; h.by = { x: at.x - b.x, y: at.y - b.y }; h.goal = null; h.goalX = b.x; break; }
      if (h.goal === null && Math.hypot(b.vx, b.vy) > 3) { h.goal = atGoal(b, { x: b.vx, y: b.vy }); h.goalX = h.goal ? b.x + b.vx * (b.y / -b.vy) : b.x; }
    }
    const at = b && this.ballAt(b, k, men, f.t), h = this.hit;
    if (this.mode === "after" && b && at && h) {
      // a ball that lies still is not moved by a man running past it: how far off it is drawn changes only as it goes itself
      const x = at.x - b.x - h.off.x, y = at.y - b.y - h.off.y, l = Math.hypot(x, y), most = 0.6 * Math.hypot(b.x - h.last.x, b.y - h.last.y) + 0.015, q = l > most ? most / l : 1;
      h.off.x += x * q; h.off.y += y * q; h.last = { x: b.x, y: b.y }; at.x = b.x + h.off.x; at.y = b.y + h.off.y;
    }
    const ball = b && at ? { ...b, ...at } : null;
    const aim = f.aim ? (() => { const d = { x: f.aim!.to.x - f.aim!.from.x, y: f.aim!.to.y - f.aim!.from.y }, l = Math.hypot(d.x, d.y), a = ball && b && Math.hypot(b.x - f.aim!.from.x, b.y - f.aim!.from.y) < 0.6 ? { x: ball.x, y: ball.y } : toBig(f.aim!.from, k), w = l > 1e-6 ? aimToBig(f.aim!.from, d, k) : d; return { ...f.aim!, from: a, to: { x: a.x + w.x * l, y: a.y + w.y * l } }; })() : null;
    const lead = f.leadIn ? { ...f.leadIn, ball: toBig(f.leadIn.ball, k), keeper: f.leadIn.keeper && toBig(f.leadIn.keeper, k), at: Object.fromEntries(Object.entries(f.leadIn.at).map(([id, p]) => [id, toBig(p, k)])), track: this.track(f.leadIn.track, k) } : f.leadIn;
    return {
      ...f, ball, aim, leadIn: lead,
      figures: f.figures.map((g) => ({ ...g, ...toBig(g, k), ...(g.shields ? { shields: toBig(g.shields, k) } : {}) })),
      keeper: f.keeper ? spot(f.keeper) : null,
      landing: f.landing ? { ...f.landing, ...this.ballAt(f.landing, k, [], f.t) } : null, ring: f.ring && spot(f.ring), ...(f.grabAt ? { grabAt: spot(f.grabAt) } : {}),
      ...(f.orders ? { orders: { ...f.orders, runs: f.orders.runs.map((r) => ({ from: toBig(r.from, k), to: toBig(r.to, k) })), relay: f.orders.relay && toBig(f.orders.relay, k), drag: f.orders.drag && { from: toBig(f.orders.drag.from, k), to: toBig(f.orders.drag.to, k) } } } : {}),
    };
  }
  /** (one for the whole build-up: the camera plans once for each) */
  private track(t: NonNullable<EngineFrame["leadIn"]>["track"], k: number) {
    let w = this.tracks.get(t);
    if (!w) {
      const by = (p: P | null) => p && toBig(p, k);
      w = { ...t, ballAt: (s) => { const b = t.ballAt(s), h = t.holderAt(s); return { ...b, ...(h ? ballToBig(b, [h], k) : toBig(b, k)) }; }, youAt: (s) => by(t.youAt(s)), holderAt: (s) => by(t.holderAt(s)) };
      this.tracks.set(t, w);
    }
    return w;
  }
}
