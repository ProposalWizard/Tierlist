/**
 * LIVE MATCH: ONE MATCH ON TWO SCREENS. The one who opened the room runs the
 * real match. The other plays the same match a moment ahead, so his thumbs
 * answer at once; every few steps the real one arrives, is put in place, and
 * his last moments are played again on top of it. Nothing here knows how the
 * messages travel (online.ts), so a test can run both ends in one go.
 */
import { clamp, type Act, type Ctl, type Ev, type GkMode, type RunKind, type State } from "./base";
import { TRICKS, type Trick } from "./feet";
import { asPal, repath, step, turn, userCall, userCelebrate, userPlay, userShoot, userSkill, userSlide, userTackle, userTake, userTouch, userTrick, type HitAsk, type Target } from "./sim";
import { flipEv } from "./two";

/** Something you did, as a thing that can be sent. */
export type Do = { k: "play"; t: Target } | { k: "shoot"; a: HitAsk } | { k: "skill" } | { k: "slide" } | { k: "tackle" } | { k: "call"; x?: number; y?: number } | { k: "party"; a: Act } | { k: "touch"; a: number; v: number; i: number } | { k: "take" } | { k: "trick"; m: Trick; d: number; i: number; f: number };
export function doIt(S: State, d: Do): boolean {
  switch (d.k) {
    case "play": return userPlay(S, d.t); case "shoot": return userShoot(S, d.a); case "skill": return userSkill(S) !== "none"; case "slide": return userSlide(S); case "tackle": return userTackle(S);
    case "touch": return userTouch(S, d.a, d.v, d.i); case "take": return userTake(S); case "trick": return TRICKS.includes(d.m) && userTrick(S, d.m, d.d, d.i, d.f);
    case "call": userCall(S, d.x === undefined ? undefined : { x: d.x, y: d.y! }); return true; case "party": if (S.phase !== "goal" || S.kickTeam !== 1) return false; userCelebrate(S, d.a); return true;
  }
}

// ───────── the whole match in a few thousand letters ─────────
const NUMS = ["x", "y", "vx", "vy", "face", "energy", "cool", "stun", "actT", "tx", "ty", "sp", "lx", "ly", "think", "runCool", "mark", "tackleAt", "burst"] as const;
const ACTS: Act[] = ["none", "touch", "pass", "loft", "shot", "finesse", "volley", "header", "dive-header", "overhead", "backheel", "outside", "toe", "chip", "chest", "thigh", "tackle", "slide", "stumble", "fall", "block", "feint", "stepover", "dragback", "nutmeg", "cut", "dive", "catch", "smother", "throw", "punch", "throw-in", "point", "despair", "celebrate", "knee-slide", "airplane", "backflip", "statue", "roar", "hug", "applause"];
const RUNS: RunKind[] = ["behind", "short", "overlap", "near", "far", "edge", "decoy"], MODES: GkMode[] = ["set", "rush", "dive", "block", "down", "hold"], GKN = ["t", "shot", "tx", "tz", "react", "x0", "y0", "stretch", "close", "side", "up", "prog"] as const;
const KEYS = ["t", "r", "clock", "half", "added", "over", "golden", "pens", "score", "ball", "owner", "last", "lastTeam", "prevToucher", "ownT", "pass", "shot", "shotSeq", "offs", "phase", "phaseT", "restart", "kickTeam", "first", "momentum", "plan", "planT", "scorer", "assist", "lastPasser", "lastMinute", "quiet", "ctl", "queued", "call", "dummy", "lunge", "lungeOk", "slide", "seen", "still", "straight", "wayA", "habits", "feet"] as const, MINE = ["ctl", "queued", "call", "dummy", "lunge", "lungeOk", "slide", "seen", "still", "straight", "wayA", "habits", "feet"] as const, SLOW = ["stats", "me", "rivalDuels"] as const;
type Any = Record<string, unknown>; const pick = (o: object, k: readonly string[]) => { const v: Any = {}; for (const q of k) v[q] = (o as Any)[q]; return v; }, r3 = (_: string, v: unknown) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);
/** `all`: the counts for the end of the match as well. */
export function pack(S: State, all: boolean): string {
  const m = S.men.map((q) => { const a: unknown[] = NUMS.map((k) => q[k]); a.push(ACTS.indexOf(q.act), (q.off ? 1 : 0) | (q.look ? 2 : 0) | (q.yellow ? 4 : 0) | (q.shield ? 8 : 0), q.run ? [RUNS.indexOf(q.run.kind), q.run.x, q.run.y, q.run.from, q.run.until] : 0); if (q.gk) a.push([MODES.indexOf(q.gk.mode), ...GKN.map((k) => q.gk![k])]); return a; });
  return JSON.stringify({ m, s: pick(S, KEYS), p: pick(S.pal!, MINE), ...(all ? { a: pick(S, SLOW), b: pick(S.pal!, ["me", "rivalDuels"]) } : {}) }, r3);
}
export function unpack(S: State, text: string) {
  const d = JSON.parse(text) as { m: (number | number[])[][]; s: Any; p: Any; a?: Any; b?: Any }, put = (o: object, k: readonly string[], v: Any) => { for (const q of k) (o as Any)[q] = v[q]; }, K = NUMS.length;
  d.m.forEach((a, i) => { const q = S.men[i]; NUMS.forEach((k, j) => { q[k] = a[j] as number; }); q.act = ACTS[a[K] as number] ?? "none"; const f = a[K + 1] as number; q.off = !!(f & 1); q.look = !!(f & 2); q.yellow = !!(f & 4); q.shield = !!(f & 8); const r = a[K + 2] as number[] | 0; q.run = r ? { kind: RUNS[r[0]], x: r[1], y: r[2], from: r[3], until: r[4] } : null; const g = a[K + 3] as number[] | undefined; if (q.gk && g) { q.gk.mode = MODES[g[0]]; GKN.forEach((k, j) => { q.gk![k] = g[j + 1]; }); } });
  put(S, KEYS, d.s); put(S.pal!, MINE, d.p); if (d.a) put(S, SLOW, d.a); if (d.b) put(S.pal!, ["me", "rivalDuels"], d.b); repath(S);
}

// ───────── the two ends ─────────
type In = [number, number, number, number]; // across, up, buttons, seconds since you touched anything
const small = (c: Ctl): In => [Math.round(c.mx * 100) / 100, Math.round(c.my * 100) / 100, (c.sprint ? 1 : 0) | (c.shield ? 2 : 0) | (c.press ? 4 : 0) | (c.feet ? 8 : 0), Math.min(9, Math.round((c.idle ?? 0) * 10) / 10)], wide = (i: In): Ctl => ({ mx: clamp(i[0], -1, 1), my: clamp(i[1], -1, 1), sprint: !!(i[2] & 1), shield: !!(i[2] & 2), press: !!(i[2] & 4), feet: !!(i[2] & 8), idle: i[3] });
interface Deed { q: number; n: number; d: Do }
/** From the guest: his thumbs for steps up to n (oldest first), what he did, and the last event he has. */
export interface Up { k: "up"; n: number; i: In[]; d: Deed[]; e: number }
/** From the host: the match at step n as the guest sees it, how early his thumbs are arriving, which deeds are in it, and what happened. */
export interface Down { k: "dn"; n: number; l: number; q: number; s: string; e: [number, Ev][] }
const goodDeed = (d: Deed) => d && Number.isFinite(d.n) && Number.isFinite(d.q) && !!d.d && typeof d.d.k === "string";

export class Host {
  n = 0; private thumbs = new Map<number, In>(); private last: In = [0, 0, 0, 9]; private newest = 0; private deeds: Deed[] = []; private done = 0; private lead: number[] = []; private evs: [number, Ev][] = []; private evN = 0; private sent = 0; private since = 0;
  /** `every`: steps between pictures of the match. */
  constructor(public S: State, private post: (m: Down) => void, public every = 4) {}
  hear(m: Up) {
    if (!Array.isArray(m.i) || !Array.isArray(m.d) || !Number.isFinite(m.n)) return; if (m.n > this.newest) { this.lead.push(m.n - this.n); if (this.lead.length > 12) this.lead.shift(); this.newest = m.n; }
    m.i.forEach((v, j) => { const n = m.n - m.i.length + 1 + j; if (n > this.n && Array.isArray(v) && v.every(Number.isFinite)) this.thumbs.set(n, v); }); if (m.n <= this.n && m.i.length && m.n >= this.newest) this.last = m.i[m.i.length - 1];
    for (const d of m.d) if (goodDeed(d) && d.q > this.done && !this.deeds.some((x) => x.q === d.q)) this.deeds.push(d); this.evs = this.evs.filter((e) => e[0] > m.e);
  }
  /** One step of the real match. */
  step(dt: number): Ev[] {
    const S = this.S, n = ++this.n; const t = this.thumbs.get(n); if (t) { this.last = t; this.thumbs.delete(n); } this.deeds.sort((a, b) => a.q - b.q);
    asPal(S, () => { S.ctl = wide(this.last); while (this.deeds.length && this.deeds[0].n <= n) { const d = this.deeds.shift()!; this.done = d.q; try { doIt(S, d.d); } catch { /* a broken message */ } } });
    step(S, dt); const ev = S.ev; S.ev = []; for (const e of ev) if (e.k !== "touch" && e.k !== "bounce") this.evs.push([++this.evN, flipEv(e)]); if (this.evs.length > 60) this.evs.splice(0, this.evs.length - 60);
    if (++this.since >= this.every) this.tell(); return ev;
  }
  /** Send how things stand (also while waiting for him). */
  tell() { this.since = 0; const S = this.S, all = this.sent++ % 15 === 0 || S.phase === "end"; const keep = S.ev; S.ev = []; turn(S); const s = pack(S, all); turn(S); S.ev = keep; this.post({ k: "dn", n: this.n, l: this.lead.length ? Math.min(...this.lead) : 0, q: this.done, s, e: this.evs.slice(0, 20) }); }
}

/** What he sees at once, without waiting to hear. */
const OWN = new Set<Ev["k"]>(["shot", "pass", "skill", "call", "point", "dummy", "beaten"]);
/** The things that would show. */
const sum = (S: State) => { const a = [S.owner, S.phase.length + S.half * 10, S.score[0] * 50 + S.score[1], S.lunge ? 1 : 0, S.pal!.lunge ? 1 : 0, S.pal!.ctl.mx * 2, S.pal!.ctl.my * 2, S.ball.x * 3, S.ball.y * 3, S.ball.z * 2]; for (const m of S.men) a.push(m.x, m.y); return a; };
export class Guest {
  n = 0; /** The newest real picture. */ real = 0; private ins: In[] = []; private deeds: Deed[] = []; private q = 0; private evAt = 0; private news: Ev[] = []; private since = 0; private lead = 0; private jump = 0; started = false;
  /** What he had at each step, to see whether the real one is any different. */ private had = new Map<number, number[]>(); private kept = 0;
  /** Told when everything has been put right: do something first, then again after. */
  onFix: (fix: () => void) => void = (f) => f(); /** for tests */ replayed = 0;
  /** `every`: steps between messages. */
  constructor(public S: State, private post: (m: Up) => void, public every = 2) {}
  /** How fast to run his clock, so that his thumbs reach the match just in time. */
  get rate() { return this.started ? 1 + clamp((3 - this.lead) * 0.015, -0.1, 0.06) : 1; }
  /** Nothing heard for so long that playing on would be guessing. */
  get stuck() { return !this.started || this.n - this.real > 45; }
  did(d: Do) { this.deeds.push({ q: ++this.q, n: this.n + 1, d }); }
  hear(m: Down) {
    if (!Number.isFinite(m.n) || typeof m.s !== "string" || !Array.isArray(m.e)) return; for (const [i, e] of m.e) if (i > this.evAt) { this.evAt = i; if (!(OWN.has(e.k) && e.who === this.S.you)) this.news.push(e); }
    if (m.n <= this.real && this.started) return; this.lead = m.l;
    // just what he had anyway: nothing to put right (most of the time, and it saves a phone a lot of work)
    if (this.started && this.kept < 5 && m.n < this.n && !m.s.includes('"a":{') && !(this.n > this.jump && this.lead < -3)) { const h = this.had.get(m.n); if (h) { const T = this.spare ??= structuredClone(this.S); unpack(T, m.s); if (sum(T).every((v, i) => Math.abs(v - h[i]) < 0.25)) { this.kept++; this.ins = this.ins.slice(Math.max(0, this.ins.length - (this.n - m.n))); this.deeds = this.deeds.filter((d) => d.q > m.q); this.real = m.n; this.tidy(); return; } } }
    this.kept = 0;
    this.onFix(() => {
      const S = this.S, old = Math.max(this.n, m.n), ago = this.ins.length - (this.n - m.n); this.ins = ago > 0 ? this.ins.slice(ago) : this.ins; if (this.n < m.n) this.ins = []; this.deeds = this.deeds.filter((d) => d.q > m.q);
      const mine = S.ctl; unpack(S, m.s); S.ev = []; this.real = m.n; this.n = m.n; const again = this.ins; this.ins = []; for (let n = m.n + 1, i = 0; n <= old; n++, i++) { this.one(again[i] ?? small(mine), 1 / 60); this.replayed++; }
      // far behind (just joined, or the line stalled): straight to where he should be
      if (!this.started || this.n > this.jump && this.lead < -3) { const k = this.started ? Math.min(40, Math.ceil(3 - this.lead)) : 6; for (let i = 0; i < k; i++) this.one(small(mine), 1 / 60); this.jump = this.n + 130; } S.ctl = mine; S.ev = []; this.started = true; this.tidy();
    });
  }
  private spare: State | null = null;
  private tidy() { this.had.forEach((_, n) => { if (n < this.real) this.had.delete(n); }); }
  private one(i: In, dt: number) { const S = this.S, n = this.n + 1; S.ctl = wide(i); for (const d of this.deeds) if (d.n === n || n === this.real + 1 && d.n < n) doIt(S, d.d); step(S, dt); this.n = n; this.had.set(n, sum(S)); this.ins.push(i); }
  /** One step, played now. */
  step(dt: number): Ev[] {
    const S = this.S, c = S.ctl, i = small(c), n = this.n + 1; S.ctl = wide(i); step(S, dt); this.n = n; this.had.set(n, sum(S)); this.ins.push(i); const ev = S.ev.filter((e) => OWN.has(e.k) && e.who === S.you); S.ev = []; if (this.ins.length > 120) this.ins.splice(0, this.ins.length - 120);
    if (++this.since >= this.every) this.tell(); return ev.concat(this.news.splice(0));
  }
  tell() { this.since = 0; this.post({ k: "up", n: this.n, i: this.ins.slice(-10), d: this.deeds.slice(0, 12), e: this.evAt }); }
}
