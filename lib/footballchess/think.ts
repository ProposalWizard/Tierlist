/** The computer: a plain look-ahead (alpha-beta, deeper each time round, with a memory). Same rules for him as for you. */
import { GOAL, H, KICKS, OFF, PASSES, RAYS, RULE, SHOTS, SQ, W, goesOff, takeOff, type Pos } from "./rules";

export const WON = 30000, SURE = 29000;
/** what things are worth to him */
export const SENSE = { men: [0, 130, 150, 260, 220, 230, 330], open: 30, one: 8, ball: 45, up: 9, room: 4 };
// numbers for the memory's key, the same every time
let seed = 20250; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return t ^ (t >>> 14); };
const row = (n: number) => Int32Array.from({ length: n }, rnd), Z = row(16 * SQ), Z2 = row(16 * SQ), ZB = row(SQ), ZB2 = row(SQ), ZP = row(12), TURN = rnd(), BITS = 17, MASK = (1 << BITS) - 1; ZP[0] = 0;
/** a man's worth with where he stands counted in, [man * 63 + square] */
const STAND = new Int16Array(16 * SQ);
export function weigh() {
  for (const side of [0, 1]) for (let k = 1; k <= 6; k++) for (let s = 0; s < SQ; s++) { const y = (s / W) | 0, fwd = side ? H - 1 - y : y, mid = 3 - Math.abs((s % W) - 3); STAND[(side * 8 + k) * SQ + s] = SENSE.men[k] + (k === 1 ? (fwd === 0 ? 24 + mid * 6 : fwd === 1 ? 4 + mid * 4 : -8 * fwd) : k === 2 ? mid * 7 - Math.abs(fwd - 1.5) * 6 : k === 5 ? mid * 7 + (fwd > 3 && fwd < 7 ? 16 : 0) - (fwd === 0 ? 14 : 0) : k === 6 ? mid * 6 + fwd * 5 : mid * 2 + fwd * 3); }
}
weigh();

/** Could this man, with the ball, shoot from here with nobody in the way? The goal square, or -1. */
export function shotFrom(men: Int8Array, s: number): number {
  const rays = SHOTS[men[s]][s]; for (let i = 0; i < rays.length; i++) { const r = rays[i]; let ok = true; for (let j = 0; j < r.length - 1; j++) if (men[r[j]]) { ok = false; break; } if (ok) return r[r.length - 1]; } return -1;
}
/** Is a goal on for the side with the ball: a shot, or passes and a shot? `left` = passes he may still make. */
export function chance(men: Int8Array, ball: number, left: number = PASSES, came = -1): boolean {
  if (shotFrom(men, ball) >= 0) return true; if (left <= 0) return false; const side = men[ball] >> 3, ks = KICKS[men[ball]][ball];
  for (let i = 0; i < ks.length; i++) { const r = ks[i]; for (let j = 0; j < r.length; j++) { const t = r[j]; if (t >= GOAL) break; const o = men[t]; if (!o) continue; if (o >> 3 === side && t !== came && chance(men, t, left - 1, ball)) return true; break; } }
  return false;
}
/** The squares the ball would go through for that goal, first to last (the goal square last), or null. Fewest passes. */
export function chancePath(men: Int8Array, ball: number, left: number = PASSES): number[] | null {
  for (let n = 0; n <= left; n++) { const p = walk(n, ball, []); if (p) return p; } return null;
  function walk(n: number, b: number, seen: number[]): number[] | null { if (!n) { const g = shotFrom(men, b); return g < 0 ? null : [b, g]; } for (const r of KICKS[men[b]][b]) for (const t of r) { if (t >= GOAL) break; if (!men[t]) continue; if (men[t] >> 3 === men[b] >> 3 && !seen.includes(t)) { const p = walk(n - 1, t, [...seen, b]); if (p) return [b, ...p]; } break; } return null; }
}

export interface Ranked { m: number; v: number; depth: number }
export interface Limits { depth: number; nodes?: number; ms?: number; /** positions already played, so he does not go round in circles */ past?: number[]; /** how far behind the best a move may be and still get its true number */ wide?: number }

export class Thinker {
  men = new Int8Array(SQ); ball = 0; clock = 0; gone = 0; private p = 0; private h = 0; private h2 = 0;
  private k = new Int32Array(1 << BITS); private v = new Int16Array(1 << BITS); private d = new Int8Array(1 << BITS); private f = new Int8Array(1 << BITS); private m = new Int16Array(1 << BITS);
  private hist = new Int32Array(SQ * 128); private kill = new Int32Array(128); private bufs = Array.from({ length: 100 }, () => new Int32Array(260)); private keys = Array.from({ length: 100 }, () => new Int32Array(260));
  private path = new Int32Array(200); nodes = 0; private stop = Infinity; private until = Infinity; out = false; private past = new Set<number>(); private held: Int8Array[] = []; private took = new Int8Array(100);

  private mark(side: number) { this.h = ZB[this.ball] ^ ZP[this.p]; this.h2 = ZB2[this.ball]; for (let s = 0; s < SQ; s++) { const m = this.men[s]; if (m) { this.h ^= Z[m * SQ + s]; this.h2 ^= Z2[m * SQ + s]; } } if (side) this.h ^= TURN; }
  set(q: Pos) { this.men.set(q.men); this.ball = q.ball; this.p = q.passed; this.clock = q.clock; this.gone = q.gone; this.mark(q.turn); let soon = q.gone * 2; if (q.gone < OFF.length && q.clock + 10 >= OFF[q.gone][0]) soon++; this.h2 ^= Z2[soon]; }  // what he remembers from before men went off is no use after
  forget() { this.k.fill(0); this.hist.fill(0); this.kill.fill(0); }

  /** how good it looks for `side`, whose turn it is; far outside a..b he does not look closely */
  private judge(side: number, a: number, b: number) {
    const men = this.men, ball = this.ball, own = men[ball] >> 3, by = (ball / W) | 0, carry = SENSE.ball + (own ? H - 1 - by : by) * SENSE.up + (3 - Math.abs((ball % W) - 3)) * 5; let v = own === side ? carry : -carry;
    for (let s = 0; s < SQ; s++) { const m = men[s]; if (m) v += m >> 3 === side ? STAND[m * SQ + s] : -STAND[m * SQ + s]; }
    if (v - 170 >= b || v + 170 <= a) return v;
    for (let s = 0; s < SQ; s++) {
      const m = men[s]; if (!m) continue; const k = m & 7; let w = 0;
      if (k === 3 || k === 4) { const rays = KICKS[m][s]; let n = 0; for (let i = 0; i < rays.length; i++) { const r = rays[i]; for (let j = 0; j < r.length; j++) { const t = r[j]; if (t >= GOAL) { n += 3; break; } n++; if (men[t]) break; } } w = n * SENSE.room; }
      const sh = SHOTS[m][s]; for (let i = 0; i < sh.length; i++) { const r = sh[i]; let c = 0; for (let j = 0; j < r.length - 1 && c < 2; j++) if (men[r[j]]) c++; if (c === 0) w += SENSE.open; else if (c === 1) w += SENSE.one; }
      v += m >> 3 === side ? w : -w;
    }
    return v;
  }

  /** every move; `sharp` = only the ones that take a man */
  private gen(side: number, buf: Int32Array, sharp: boolean) {
    const men = this.men, ball = this.ball; let n = 0;
    for (let q = 0; q < SQ; q++) { // his front men first, whichever way he is going
      const s = side ? q : SQ - 1 - q, m = men[s]; if (!m || m >> 3 !== side) continue; const rays = RAYS[m][s], far = s === ball ? RULE.carry : 99;
      for (let i = 0; i < rays.length; i++) { const r = rays[i]; for (let j = 0; j < r.length && j < far; j++) { const t = r[j], o = men[t]; if (!o) { if (!sharp) buf[n++] = (s << 7) + t; continue; } if (o >> 3 !== side) buf[n++] = (s << 7) + t; break; } }
      if (s === ball && !sharp) { const ks = KICKS[m][s]; for (let i = 0; i < ks.length; i++) { const r = ks[i]; for (let j = 0; j < r.length; j++) { const t = r[j]; if (t >= GOAL) { buf[n++] = (s << 7) + t; break; } if (!men[t]) continue; if (men[t] >> 3 === side && this.p < PASSES) buf[n++] = (s << 7) + t; break; } } }
    }
    return n;
  }
  /** plays it; true when it was a pass, so the same side goes again */
  private go(m: number, ply: number): boolean {
    const f = m >> 7, t = m & 127, me = this.men[f], o = this.men[t], b = this.ball, p = this.p; let again = false;
    if (o && o >> 3 === me >> 3) { this.ball = t; this.p++; again = true; }
    else {
      if (o) { this.h ^= Z[o * SQ + t]; this.h2 ^= Z2[o * SQ + t]; } this.men[f] = 0; this.men[t] = me; this.h ^= Z[me * SQ + f] ^ Z[me * SQ + t] ^ TURN; this.h2 ^= Z2[me * SQ + f] ^ Z2[me * SQ + t]; if (b === f) this.ball = t; this.p = 0; this.clock++;
      this.took[ply] = 0; const k = this.clock < OFF[0][0] ? 0 : goesOff(this, 1 - (me >> 3)); if (k) { (this.held[ply] ??= new Int8Array(SQ)).set(this.men); takeOff(this, k); this.took[ply] = 1; this.mark(1 - (me >> 3)); return false; }
    }
    this.h ^= ZB[b] ^ ZB[this.ball] ^ ZP[p] ^ ZP[this.p]; this.h2 ^= ZB2[b] ^ ZB2[this.ball]; return again;
  }
  private back(m: number, o: number, again: boolean, b: number, h: number, h2: number, p: number, ply: number) {
    if (!again) { if (this.took[ply]) { this.men.set(this.held[ply]); this.gone--; } this.clock--; this.men[m >> 7] = this.men[m & 127]; this.men[m & 127] = o; } this.ball = b; this.h = h; this.h2 = h2; this.p = p;
  }
  private prize(m: number) { const t = m & 127; return (t === this.ball ? 4000 : 0) + SENSE.men[this.men[t] & 7] * 8 - SENSE.men[this.men[m >> 7] & 7]; }

  /** the end of the look-ahead: only taking men is followed on */
  private sharp(side: number, a: number, b: number, ply: number): number {
    this.nodes++; const men = this.men, mine = men[this.ball] >> 3 === side;
    if (mine) { if (chance(men, this.ball, PASSES - this.p)) return WON - ply; } else if (chance(men, this.ball)) return ply < 26 ? this.look(side, 1, a, b, ply) : -300; // a goal is on against us: look properly
    let best = this.judge(side, a, b); if (best >= b || ply > 40) return best; if (best > a) a = best;
    const buf = this.bufs[ply], n = this.gen(side, buf, true);
    for (let i = 0; i < n; i++) { let j = i; for (let q = i + 1; q < n; q++) if (this.prize(buf[q]) > this.prize(buf[j])) j = q; const m = buf[j]; buf[j] = buf[i];
      const o = men[m & 127], bb = this.ball; if (best + SENSE.men[o & 7] + 160 < a && (m & 127) !== bb) continue; // even winning him would not be enough
      const h = this.h, h2 = this.h2, p = this.p, g = this.go(m, ply), v = -this.sharp(1 - side, -b, -a, ply + 1); this.back(m, o, g, bb, h, h2, p, ply); if (v > best) { best = v; if (v > a) a = v; if (a >= b) return best; } }
    return best;
  }

  private look(side: number, depth: number, a: number, b: number, ply: number): number {
    if ((this.nodes & 511) === 0 && (this.nodes > this.stop || (this.until !== Infinity && Date.now() > this.until))) this.out = true; if (this.out) return 0;
    const men = this.men, mine = men[this.ball] >> 3 === side; if (mine && chance(men, this.ball, PASSES - this.p)) return WON - ply;
    if (depth <= 0) return this.sharp(side, a, b, ply);
    this.nodes++; if (ply > 70) return this.judge(side, a, b);
    if (!this.p) { if (this.past.has(this.h)) return 0; for (let i = ply - 1; i >= 0; i--) if (this.path[i] === this.h) return 0; } this.path[ply] = this.h;
    if (WON - ply <= a) return a; // cannot do better than what we have
    const at = this.h & MASK, a0 = a; let first = -1;
    if (this.k[at] === this.h2) { first = this.m[at]; if (this.d[at] >= depth) { let v = this.v[at]; if (v > SURE) v -= ply; else if (v < -SURE) v += ply; const f = this.f[at]; if (f === 0 || (f === 1 && v >= b) || (f === 2 && v <= a)) return v; } }
    const hot = !mine && chance(men, this.ball); // a goal is on against us: he must do something
    const buf = this.bufs[ply], key = this.keys[ply], n = this.gen(side, buf, false); if (!n) return this.judge(side, a, b);
    for (let i = 0; i < n; i++) { const m = buf[i], o = men[m & 127]; key[i] = m === first ? 1 << 30 : o && o >> 3 !== side ? (1 << 28) + this.prize(m) : m === this.kill[ply] ? 1 << 27 : (o ? 1 << 12 : 0) + this.hist[m]; }
    let best = -WON - 1, bm = 0;
    for (let i = 0; i < n; i++) {
      let j = i; for (let q = i + 1; q < n; q++) if (key[q] > key[j]) j = q; const m = buf[j]; buf[j] = buf[i]; key[j] = key[i]; buf[i] = m;
      const bb = this.ball, h = this.h, h2 = this.h2, p = this.p, o = men[m & 127], g = this.go(m, ply); let s: number;
      if (hot && men[this.ball] >> 3 !== side && chance(men, this.ball)) s = -(WON - ply - 1); // it does not stop the goal
      else if (g) s = this.look(side, depth, a, b, ply + 1);
      else {
        const less = i > 5 && depth > 2 && !hot && !o ? (i > 18 && depth > 3 ? 2 : 1) : 0, d = depth - 1 + (hot && depth < 3 && ply < 24 ? 1 : 0);
        if (i === 0) s = -this.look(1 - side, d, -b, -a, ply + 1);
        else { s = -this.look(1 - side, d - less, -a - 1, -a, ply + 1); if (s > a && (less || s < b)) s = -this.look(1 - side, d, -b, -a, ply + 1); }
      }
      this.back(m, o, g, bb, h, h2, p, ply); if (this.out) return 0;
      if (s > best) { best = s; bm = m; if (s > a) a = s; if (a >= b) { if (!o || g) { this.kill[ply] = m; this.hist[m] += depth * depth; } break; } }
    }
    this.k[at] = this.h2; this.d[at] = depth; this.f[at] = best >= b ? 1 : best <= a0 ? 2 : 0; this.v[at] = best > SURE ? best + ply : best < -SURE ? best - ply : best; this.m[at] = bm; return best;
  }

  /** every first move with its worth, best first */
  rank(q: Pos, o: Limits): Ranked[] {
    const side = q.turn; if (!q.clock && !q.passed) this.forget(); this.set(q); this.nodes = 0; this.out = false; this.stop = o.nodes ?? Infinity; this.until = o.ms ? Date.now() + o.ms : Infinity; this.past = new Set(o.past); this.kill.fill(0); this.path[0] = this.h; for (let i = 0; i < this.hist.length; i++) this.hist[i] >>= 3;
    const buf = this.bufs[99], n = this.gen(side, buf, false), wide = o.wide ?? 0; let list: Ranked[] = Array.from(buf.subarray(0, n), (m) => ({ m, v: 0, depth: 0 }));
    for (let depth = 1; depth <= o.depth; depth++) {
      let best = -WON - 1; const next: Ranked[] = [];
      for (const { m } of list) {
        if ((m & 127) >= GOAL) { next.push({ m, v: WON, depth }); best = WON; continue; }
        const b = this.ball, h = this.h, h2 = this.h2, p = this.p, was = this.men[m & 127], g = this.go(m, 0), floor = Math.max(-WON - 1, best - wide - 1), see = (lo: number, hi: number) => (g ? this.look(side, depth, lo, hi, 1) : -this.look(1 - side, depth - 1, -hi, -lo, 1)); let v: number;
        if (!next.length) v = see(-WON - 1, WON + 1); else { v = see(floor, floor + 1); if (v > floor) v = see(floor, WON + 1); }
        this.back(m, was, g, b, h, h2, p, 0); if (this.out) break; next.push({ m, v, depth }); if (v > best) best = v;
      }
      if (this.out) { if (next.length) { const top = next.reduce((q, c) => (c.v > q.v ? c : q)); if (top.m !== list[0].m && top.v > next[0].v) list = [top, ...list.filter((x) => x.m !== top.m)]; } break; } // a better first move found so far counts
      list = next.map((x, i) => ({ x, i })).sort((q, c) => c.x.v - q.x.v || q.i - c.i).map((q) => q.x); if (!list.length || Math.abs(list[0].v) > SURE) break;
    }
    return list;
  }
  keyOf(q: Pos) { this.set(q); return this.h; }
}
