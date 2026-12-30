/**
 * lib/gaffers/net/lockstep.ts — two phones, one match (Leo, 25 Dec 2026).
 *
 * Neither phone sends the picture. Each runs the whole match itself (sim.ts:
 * same seed + same orders = same match) and they only swap ORDERS: "Whippet,
 * there, on step 412". Every order is set a few steps ahead, so it has time to
 * reach the other phone before that step is played.
 *
 *  - HORIZON: with every beat a phone promises "you have all my orders before
 *    step H". A phone never plays a step the other has not promised. That is
 *    the whole trick: they cannot disagree, only wait.
 *  - Every beat repeats the orders not yet acknowledged, so a lost, late or
 *    doubled message heals itself with the next one.
 *  - A fingerprint of the match goes along every five seconds. If the two ever
 *    differ, side 1 takes a full copy from side 0. The same copy brings back a
 *    phone that was refreshed.
 *
 * No clocks and no network in here: `now` is passed in (tests/gaffers/net.mts).
 */
import { CARDS, type CardId } from "../cards";
import { DT, TEMPO_SECS, digest, snapPlace, type Match, type Order, type Side } from "../sim";

export const BEAT_MS = 250;
const STEP_MS = DT * 1000, MIN_AHEAD = 6, MAX_AHEAD = 24, MARK = 100, FOREVER = 1e9;
export interface NetOrder { n: number; t: number; c: CardId; x: number; y: number }
export interface Beat { t: number; h: number; a: number; o: NetOrder[]; s: number; e?: [number, number]; d?: [number, number] }
/** A full copy of a match, as seen by the phone that sends it. */
export interface Copy { m: Match; o: [NetOrder[], NetOrder[]]; /** my last order number, and the last of yours I had */ n: number; got: number; /** my promise, and yours */ h: number; theirs: number }

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
export const goodOrder = (o: unknown): o is NetOrder => { const q = o as NetOrder; return !!q && num(q.n) && num(q.t) && num(q.x) && num(q.y) && typeof q.c === "string" && Object.prototype.hasOwnProperty.call(CARDS, q.c); };

export class Lockstep {
  /** My promise and theirs. */
  h = 0; theirs = 0;
  /** Steps between giving an order and it happening. Follows the connection. */
  ahead = 8;
  rtt = 160; private jit = 40; private n = 0; private got = 0; private mine: NetOrder[] = [];
  private todo: [NetOrder[], NetOrder[]] = [[], []]; private tickSeen = 0; private atSeen = 0; private stamp = 0;
  private marks = new Map<number, number>(); private check: [number, number] | null = null; private lastMark: [number, number] | undefined;
  lastIn: number;
  constructor(readonly side: Side, now: number) { this.lastIn = this.atSeen = now; }

  /** May step `tick` be played yet? */
  ready(tick: number) { return this.theirs > tick; }
  /** Everyone's orders for this step, in the same order on both phones. */
  take(m: Match): Order[] {
    const out: Order[] = [];
    for (const side of [0, 1] as const) { const L = this.todo[side]; while (L.length && L[0].t <= m.tick) { const q = L.shift()!; const p = snapPlace(m, side, q.c, q.x, q.y); out.push({ side, card: q.c, x: p.x, y: p.y }); } }
    return out;
  }
  /** Call after each step: keeps the fingerprints. False = the two matches differ. */
  mark(m: Match): boolean {
    if (m.tick % MARK) return true; const d = digest(m); this.marks.set(m.tick, d); this.lastMark = [m.tick, d]; for (const k of Array.from(this.marks.keys())) if (k < m.tick - MARK * 8) this.marks.delete(k);
    const c = this.check; if (c && c[0] === m.tick) { this.check = null; return c[1] === d; } return true;
  }
  /** The step an order given now would land on. */
  when(tick: number) { return Math.max(this.h, tick + this.ahead); }
  /** Tempo a side will certainly have by then. */
  tempoBy(m: Match, side: Side, t: number) { return Math.min(10, m.teams[side].tempo + (m.phase === "play" ? Math.max(0, t - m.tick) * (DT / TEMPO_SECS) * m.press : 0)); }
  order(tick: number, c: CardId, x: number, y: number): number { const o = { n: ++this.n, t: this.when(tick), c, x, y }; this.mine.push(o); this.todo[this.side].push(o); return o.t; }

  /** What to send now. `away`: this tab is hidden, so promise further ahead (no orders are coming). */
  beat(m: Match | null, now: number, away = false): Beat {
    const tick = m?.tick ?? 0; this.h = Math.max(this.h, m?.phase === "over" ? FOREVER : tick + (away ? 60 : this.ahead));
    return { t: tick, h: this.h, a: this.got, o: this.mine.slice(0, 40), s: Math.round(now), ...(this.stamp ? { e: [this.stamp, Math.round(now - this.lastIn)] as [number, number] } : {}), ...(this.lastMark ? { d: this.lastMark } : {}) };
  }
  /** A beat arrived. False = the two matches differ. */
  hear(b: Beat, now: number): boolean {
    if (!b || !num(b.t) || !num(b.h) || !num(b.a) || !Array.isArray(b.o)) return true;
    const fresh = b.o.filter(goodOrder).filter((o) => o.n > this.got).sort((p, q) => p.n - q.n);
    if (fresh.length && fresh[0].n !== this.got + 1) return true; // cannot happen; if it does, the next beat has them all
    this.lastIn = now; if (num(b.s)) this.stamp = b.s;
    for (const o of fresh) { this.got = o.n; this.todo[this.side === 0 ? 1 : 0].push(o); }
    this.theirs = Math.max(this.theirs, b.h); this.mine = this.mine.filter((o) => o.n > b.a);
    if (b.t >= this.tickSeen) { this.tickSeen = b.t; this.atSeen = now; }
    if (b.e && num(b.e[0]) && num(b.e[1])) { const r = now - b.e[0] - b.e[1]; if (r >= 0 && r < 5000) { this.jit += (Math.abs(r - this.rtt) - this.jit) * 0.2; this.rtt += (r - this.rtt) * 0.2; this.ahead = Math.max(MIN_AHEAD, Math.min(MAX_AHEAD, Math.ceil((this.rtt / 2 + BEAT_MS + this.jit * 1.5) / STEP_MS))); } }
    if (b.d && num(b.d[0]) && num(b.d[1])) { const d = this.marks.get(b.d[0]); if (d !== undefined) return d === b.d[1]; if (!this.lastMark || b.d[0] > this.lastMark[0]) this.check = [b.d[0], b.d[1]]; }
    return true;
  }
  /** How many steps in front of the other phone we are (minus = behind). */
  lead(tick: number, now: number) { return tick - Math.min(this.h, this.tickSeen + (now - this.atSeen + this.rtt / 2) / STEP_MS); }
  /** Run a touch faster or slower so the two stay side by side. */
  speed(tick: number, now: number) { const d = this.lead(tick, now); return d > 0 ? Math.max(0.85, 1 - d * 0.03) : d < -12 ? 4 : Math.min(1.15, 1 - d * 0.025); }

  copy(m: Match): Copy { const o = (k: Side) => this.todo[k].map((q) => ({ ...q })); return { m: { ...m, ev: [] }, o: [o(0), o(1)], n: this.n, got: this.got, h: this.h, theirs: this.theirs }; }
  /** Carry on from the other phone's copy. Returns the match to play. */
  load(c: Copy, now: number): Match {
    const me = this.side, you = me === 0 ? 1 : 0, late = this.mine.filter((o) => o.n > c.got);
    this.todo[you] = c.o[you].filter(goodOrder); this.todo[me] = [...c.o[me].filter(goodOrder), ...late]; this.mine = late; this.n = Math.max(this.n, c.got); this.got = c.n; this.theirs = c.h; this.h = Math.max(this.h, c.theirs);
    this.marks.clear(); this.check = null; this.lastMark = undefined; this.lastIn = this.atSeen = now; this.tickSeen = c.m.tick; return c.m;
  }
}
