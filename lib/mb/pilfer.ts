/**
 * lib/mb/pilfer.ts — the fight with Lord Pilfer in Potting Shed Castle (Mikey, 28 Dec 2026: "you bounce on a button that
 * opens the cage up … you defeat him. But then when you defeat him, he doesn't explode and die or anything … his goons
 * push you back, which gives him enough time to capture the firefly again and escape").
 *
 * Three parts, all sums of the level clock like every boss (sim.ts):
 *   9 to 7  he throws spoons, hops across (each landing sends a ripple along the floor) and gets his beak stuck
 *   6 to 4  he sits on Wick's cage and rains spoons; three buttons come up, one after another: bounce on each
 *   3 to 1  Wick is out; he is quicker, and his gang runs through
 *   0       he is only knocked over, and the getaway plays by itself, no control for anybody: his gang flattens you, takes
 *           Wick and throws him to Pilfer, who runs off with him (pilferEnd, gangAt, wickEnd)
 */
import type { Level } from "./make";
type Arena = NonNullable<Level["boss"]>; interface At { hp: number; t0: number; side: 1 | -1; x?: number; y?: number }
export const PILFER_HP = 9; const soft = (u: number) => { const q = Math.max(0, Math.min(1, u)); return q * q * (3 - 2 * q); }, dice = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** How high he hops on his way across: low enough to jump over, and he comes down where the two ledges are, never up through them. */ export const HOP = 1.4;
export type PilferMode = "shake" | "dash" | "dazed" | "spin";
/** In a room with a floor to pull away: he tugs the chain for this long, then down it all goes. */ export const TUG = 1.5;
/** The room he is fought in now: the floor of the cellar for the last part. */ export function settle(A: Arena, b: At | null) { if (!A.drop) return; A.top ??= A.y; A.low = !!b && b.hp <= 3; A.y = A.top - (A.low ? A.drop : 0); }
/** Has the floor gone? */ export const fell = (A: Arena, b: At | null, t: number) => !!A.drop && !!b && (b.hp < 3 || (b.hp === 3 && t - b.t0 >= TUG));
/** The cage hangs in the middle; `top` is where he sits on it. It stays up there when the floor goes. */
export const cageAt = (A: Arena) => { const y = A.y + (A.low ? A.drop ?? 0 : 0); return { x: (A.a + A.b) / 2, y: y + 5.7, top: y + 7 }; };
export const caged = (hp: number) => hp > 3; /** which part of the fight */ export const partOf = (hp: number) => (hp > 6 ? 1 : hp > 3 ? 2 : hp > 0 ? 3 : 4);
/** In Dragon Castle he does everything a little faster, and his gang is there from the start. */ const RUSH = 0.86;
const plan = (hp: number, A: Arena): ReturnType<typeof plan0> => { const p = plan0(hp); if (A.drop && hp === 3) return { ...p, lead: TUG + 1.3 }; return A.last ? { ...p, thr: p.thr * RUSH, cross: p.cross * RUSH, hops: 4, stuck: p.stuck * 0.92 } : p; };
const plan0 = (hp: number) => { const p = partOf(hp), k = p === 1 ? 9 - hp : 3 - hp; return p === 1 ? { lead: 0, thr: 2.6 - k * 0.15, cross: 2.9 - k * 0.15, hops: 3, stuck: 1.75 } : { lead: hp === 3 ? 1.1 : 0, thr: 2.2 - k * 0.1, cross: 2.5 - k * 0.1, hops: 3, stuck: 1.55 }; };
const end = (A: Arena, q: number) => (q < 0 ? A.a + 2.4 : A.b - 2.4);
/** Where he is in the cycle: which one, how far in, and which side he set off from. */
const turn = (b: At, d: number, A: Arena) => { const p = plan(b.hp, A), cyc = p.thr + p.cross + 0.5 + p.stuck, n = Math.max(0, Math.floor((d - p.lead) / cyc)); return { p, n, v: d - p.lead - n * cyc, from: (n % 2 ? -b.side : b.side) as 1 | -1 }; };
export function pilferAt(A: Arena, b: At, t: number): { x: number; y: number; mode: PilferMode; dir: 1 | -1 } {
  settle(A, b); const d = Math.max(0, t - b.t0), c = cageAt(A), part = partOf(b.hp); if (part === 4) { const o = pilferEnd(A, b, t); return { x: o.x, y: o.y, mode: o.e < 4 ? "dazed" : "dash", dir: o.dir }; }
  if (part === 2) { const u = b.hp === 6 ? soft(d / 1.1) : 1, x = end(A, b.side); return { x: x + (c.x - x) * u, y: A.y + (c.top - A.y) * u + Math.sin(u * Math.PI) * 2.4 + (u < 1 ? 0 : Math.abs(Math.sin(d * 4)) * 0.12), mode: u < 1 ? "spin" : "shake", dir: Math.floor(d / 1.24) % 2 ? 1 : -1 }; }
  const { p, v, from } = turn(b, d, A); if (v < 0 && A.drop && d < TUG) return { x: c.x, y: c.top - Math.abs(Math.sin(d * 9)) * 0.3, mode: "shake", dir: Math.floor(d / 0.5) % 2 ? 1 : -1 }; if (v < 0) { const u = A.drop ? (d - TUG) / (p.lead - TUG) : 1 + v / p.lead, x = end(A, from); return { x: c.x + (x - c.x) * u, y: c.top + (A.y - c.top) * u * u, mode: "spin", dir: -from as 1 | -1 }; }
  if (v < p.thr) return { x: end(A, from), y: A.y + Math.abs(Math.sin(v * 5)) * 0.12, mode: "shake", dir: -from as 1 | -1 };
  if (v < p.thr + p.cross) { const u = (v - p.thr) / p.cross; return { x: end(A, from) + (end(A, -from) - end(A, from)) * u, y: A.y + Math.abs(Math.sin(u * Math.PI * p.hops)) * HOP, mode: "dash", dir: -from as 1 | -1 }; }
  return { x: end(A, -from), y: A.y, mode: v < p.thr + p.cross + 0.5 ? "shake" : "dazed", dir: -from as 1 | -1 };
}
/** Things to keep clear of. k: 0 a spoon, 1 one of his gang running through (bounce on it if you like), 2 a ripple along the floor. */
export interface Shot { x: number; y: number; a: number; k: 0 | 1 | 2 }
export function pilferShots(A: Arena, b: At, t: number): Shot[] {
  settle(A, b); const d = t - b.t0, out: Shot[] = [], part = partOf(b.hp), c = cageAt(A); if (d < 0 || part === 4) return out;
  if (part === 2) { const gap = (0.62 - (6 - b.hp) * 0.05) * (A.last ? 0.8 : 1), wait = b.hp === 6 ? 1.7 : 1.1; for (let i = Math.max(0, Math.floor((d - wait - 1.5) / gap)); i <= (d - wait) / gap; i++) { const u = (d - wait - i * gap) / 1.45; if (u <= 0 || u >= 1) continue; const s = i % 2 ? 1 : -1; out.push({ x: c.x + s * (0.8 + dice(i * 3 + b.hp) * 11.5) * u, y: c.top + 1 + 4 * u - (c.top + 4.8 - A.y) * u * u, a: u * 14 * s, k: 0 }); } return out; }
  const { p, n, v, from } = turn(b, d, A), X = end(A, from); if (v < 0) return out;
  for (let i = 0; i < (part === 1 ? 3 : 3 + (b.hp < 3 ? 1 : 0)); i++) { const u = (v - 1.1 - i * 0.42) / 1.4; if (u > 0 && u < 1) out.push({ x: X - from * (1 + u * (5 + ((i * 7 + n * 5 + b.hp) % 14))), y: A.y + 1.8 + 12 * u - 14 * u * u, a: u * 14, k: 0 }); }
  for (let i = 1; i <= p.hops; i++) { const w = v - p.thr - (p.cross * i) / p.hops; if (w < 0 || w > 0.62) continue; const x = X + (end(A, -from) - X) * (i / p.hops); for (const s of [-1, 1]) { const q = x + s * (1.1 + w * 6.5); if (q > A.a + 0.5 && q < A.b - 0.5) out.push({ x: q, y: A.y + 0.25, a: s, k: 2 }); } }
  if (part === 3 || A.last) { const first = Math.max(1.6, p.lead + 0.4), gap = part === 1 ? 5.6 : 3.4, run = (A.b - A.a) / 6.6; for (let i = Math.max(0, Math.floor((d - first - run) / gap)); i <= (d - first) / gap; i++) { const w = d - first - i * gap; if (w < 0 || w > run) continue; const s = i % 2 ? 1 : -1; out.push({ x: s < 0 ? A.a + w * 6.6 : A.b - w * 6.6, y: A.y + 0.5, a: -s, k: 1 }); } }
  return out;
}
/** The button of the second part: where it is and how far up, 0 to 1. */
export function pilferButton(A: Arena, b: At, t: number): { x: number; y: number; up: number } | null { if (partOf(b.hp) !== 2) return null; const up = Math.max(0, Math.min(1, (t - b.t0 - (b.hp === 6 ? 1.6 : 0.8)) / 0.35)); return { x: b.hp === 6 ? A.a + 4.5 : b.hp === 5 ? A.b - 4.5 : A.a + 7, y: A.y, up }; }
/** How open the cage is, 0 to 1. */
export const cageOpen = (b: At, t: number) => (b.hp > 6 ? 0 : b.hp > 3 ? (6 - b.hp) * 0.16 : 1 - (b.hp === 3 ? 0.6 * Math.max(0, 1 - (t - b.t0) / 0.4) : 0));
/**
 * The getaway, a short film (Mikey, 28 Dec 2026: "a proper animation where it was like me and whoever's on my team being
 * blasted away … his goons … take the princess and throw her to Lord Pilfer, who puts her in his arms and runs off"; then:
 * "a little bit longer and more of a proper like animation rather than just the game kind of movement"). Seconds since the
 * last hit, the same on every phone. Where everybody is comes from here; the acting is view.ts, the camera is `shotAt`.
 *   he is knocked flying, crashes and lies there groaning · everybody runs together under Wick and cheers (CHEER)
 *   · the floor shakes and they look round (ALARM) · the gang bursts in and sweeps them away (BLAST) · two of them get Wick (GRAB)
 *   · he sits up, shakes his head and holds out his wings (WAKE) · they throw her (THROW) · he has her (CATCH) and laughs
 *   · somebody on the floor reaches out for her · off they all go (OFF) · you sit up (SIT_UP) · END.
 */
export const CRASH = 1.3, CHEER = 3.3, ALARM = 4.8, BLAST = 5.7, FLIGHT = 1.45, GRAB = 8.1, WAKE = 9.1, THROW = 11.1, CATCH = 12.6, REACH = 13.5, OFF = 14.8, SIT_UP = 16.3, END = 18.4, GANG = 9;
/** In his arms, seen from where he stands. */ const ARMS = 1.5;
/** Where everybody runs to, and where they end up lying. */ export const huddle = (A: Arena, i: number) => A.a + (A.b - A.a) * 0.27 + i * 1.5, bedOf = (A: Arena, i: number) => A.a + 2.4 + i * 1.9;
export type Pose = "fly" | "flat" | "rise" | "reach" | "hold" | "run";
export function pilferEnd(A: Arena, b: At, t: number) {
  const raw = Math.max(0, t - b.t0), e = A.last && raw > 4.6 ? 4.6 + Math.sin((raw - 4.6) * 1.1) * 0.12 : raw /* in Dragon Castle he stays down, groaning */, X = b.x ?? end(A, b.side), Y = Math.max(0, (b.y ?? A.y) - A.y), W = A.b - A.a, bed = A.a + W * 0.62, off = A.b + 12, u = Math.min(1, e / CRASH), go = Math.max(0, (e - OFF) / 1.9), x = go > 0 ? bed + (off - bed) * Math.min(1, go * go * 0.6 + go * 0.4) : X + (bed - X) * u, back = e - CRASH;
  const pose: Pose = e < CRASH ? "fly" : e < WAKE ? "flat" : e < WAKE + 1 ? "rise" : e < CATCH ? "reach" : e < OFF ? "hold" : "run", hop = e < CRASH ? Y * (1 - u) + 4.2 * Math.sin(u * Math.PI) : back < 0.3 ? 0.55 * Math.sin((back / 0.3) * Math.PI) : back < 0.5 ? 0.18 * Math.sin(((back - 0.3) / 0.2) * Math.PI) : e > CATCH + 0.45 && e < OFF - 0.15 ? Math.abs(Math.sin((e - CATCH) * 8)) * 0.3 : 0;
  /** The front of the storm: whoever it reaches is blasted. */ const front = A.b + 2 + (A.a + W * 0.26 - A.b - 2) * soft((e - BLAST + 0.35) / 1.3);
  return { e, front, x, y: A.y + hop, pose, dir: (e < CRASH ? -b.side : e < OFF ? -1 : 1) as 1 | -1, /** he has Wick */ got: e >= CATCH, gone: go >= 1 };
}
/** Is somebody at x being blasted by now? */
export const blastAt = (o: { e: number; front: number }, x: number) => o.e > BLAST && (o.front < x + 0.9 || o.e > BLAST + 1.1);
/** One of the gang during the getaway: 0 and 1 are the ones who go for Wick. */
export function gangAt(A: Arena, b: At, t: number, i: number): { x: number; y: number; z: number; dir: 1 | -1; run: boolean } | null {
  const o = pilferEnd(A, b, t), e = o.e, W = A.b - A.a, grab = i < 2, spot = grab ? A.a + W * 0.42 + (i ? 1.25 : -1.25) : A.a + W * 0.3 + (i - 2) * 0.95 + ((i * 5) % 7) * 0.4, z = grab ? 0.5 : (((i * 4) % 7) / 6) * 2 - 1.3; if (e < BLAST - 0.35 || e > OFF + 2.2) return null;
  const lag = grab ? 3 + i * 1.5 : (i - 2) * 0.95, x0 = Math.max(o.front + lag, spot); if (e > OFF - 0.1) { const v = Math.max(0, (e - OFF + 0.1 - ((i * 3) % 7) * 0.07) / 1.8), q = Math.min(1, v * v * 0.5 + v * 0.5); return { x: spot + (A.b + 11 + (i % 4) - spot) * q, y: A.y, z, dir: 1, run: true }; }
  const run = x0 > spot + 0.05, pull = e > GRAB + 0.1 && e < THROW - 0.35 ? Math.abs(Math.sin(e * 9 + i * 1.6)) * 0.22 : 0, leap = grab ? Math.max(0, Math.sin(Math.max(0, Math.min(1, (e - GRAB + 0.55) / 0.55)) * Math.PI)) * 2.3 + pull + (e > THROW - 0.3 && e < THROW + 0.2 ? Math.sin(((e - THROW + 0.3) / 0.5) * Math.PI) * 1.1 : 0) : run || e < BLAST + 1.3 ? 0 : Math.abs(Math.sin(e * 7 + i * 1.7)) * 0.55;
  return { x: x0, y: A.y + leap, z, dir: run ? -1 : e > THROW - 0.4 ? 1 : grab ? (i ? -1 : 1) : -1, run };
}
/** Wick from the moment he is down; `x0, y0` is where she was fluttering. Null once she is gone with him. */
export function wickEnd(A: Arena, b: At, t: number, x0: number, y0: number, n = 1): { x: number; y: number; held: boolean } | null {
  const o = pilferEnd(A, b, t), e = A.last ? Math.max(0, t - b.t0) : o.e, hx = A.a + (A.b - A.a) * 0.42, hy = A.y + 1.95; if (o.gone) return null;
  if (A.last) { const u = soft(e / 2.8), a = e * 3.4; return { x: x0 + Math.sin(a) * 2.2 * u, y: y0 + (A.y + 3.4 - y0) * u + Math.sin(a * 2) * 0.4 * u, held: false }; }
  if (e < GRAB - 0.25) { const mx = huddle(A, (n - 1) / 2), u = soft(e / 2.8), flee = soft((e - BLAST + 0.2) / 1.7), a = e * 3.4, cx = x0 + (mx - x0) * u + Math.sin(a) * 1.5 * u * (1 - flee), cy = y0 + (A.y + 2.9 - y0) * u + Math.sin(a * 2) * 0.35 * u * (1 - flee); return { x: cx + (hx - cx) * flee, y: cy + (A.y + 3.1 - cy) * flee + Math.sin(e * 7) * 0.3 * flee * soft((GRAB - e) / 0.5), held: false }; }
  if (e < THROW) { const u = soft((e - GRAB + 0.25) / 0.45), w = soft((e - THROW + 0.4) / 0.4); return { x: hx + Math.sin(e * 27) * 0.1 * u, y: A.y + 3.1 + Math.sin(e * 7) * 0.3 * soft((GRAB - e) / 0.5) + (hy - A.y - 3.1) * u + w * 0.9, held: true }; }
  if (e < CATCH) { const u = (e - THROW) / (CATCH - THROW); return { x: hx + (o.x - 0.8 - hx) * u, y: hy + 0.9 + (A.y + ARMS - hy - 0.9) * u + 4 * u * (1 - u) * 2.6, held: true }; }
  return { x: o.x + 0.8 * (2 * soft((e - OFF) / 0.3) - 1), y: o.y + ARMS, held: true };
}
/** The camera, shot by shot: what it looks at, how much has to fit in (across and up), and from which side. A new number is a cut. `n`: how many of you. */
export interface Shot2 { n: number; x: number; y: number; w: number; h: number; yaw: number; up: number }
export function shotAt(A: Arena, b: At, t: number, n: number): Shot2 {
  const o = pilferEnd(A, b, t), e = o.e, W = A.b - A.a, bed = A.a + W * 0.62, us = huddle(A, (n - 1) / 2), wide = 3.6 + n * 1.5, low = bedOf(A, (n - 1) / 2), hx = A.a + W * 0.42, mix = (a: number, c: number, u: number) => a + (c - a) * soft(u), S = (k: number, x: number, y: number, w: number, h: number, yaw: number, up: number): Shot2 => ({ n: k, x, y: A.y + y, w, h, yaw, up });
  if (e < 1.75) return S(1, mix((b.x ?? end(A, b.side)), bed, e / CRASH), 2 + (o.y - A.y) * 0.62, 8.5, 9.4, -0.14, 0.1);
  if (e < CHEER) { const u = (e - 1.75) / (CHEER - 1.75); return S(2, bed + 0.5, 1.15, mix(6.2, 4.8, u), mix(6, 4.7, u), mix(0.3, 0.16, u), 0.16); }
  if (e < ALARM + 0.55) { const u = (e - CHEER) / 1.5, v = soft((e - ALARM) / 0.5); return S(3, us + v * 0.5, 1.75 - v * 0.2, mix(wide + 1.6, wide + 0.6, u), mix(6.4, 5.6, u) - v * 0.5, mix(-0.24, -0.1, u), 0.12); }
  if (e < 7.35) { const u = (e - ALARM - 0.55) / 2; return S(4, mix(A.a + W * 0.62, A.a + W * 0.3, u), 3.2, 17, 9.6, mix(0.2, 0.06, u), 0.12); }
  if (e < WAKE - 0.05) { const u = (e - 7.35) / 1.7; return S(5, hx, mix(2.7, 2.0, u), mix(8, 5.4, u), mix(7.4, 5, u), mix(-0.2, 0.12, u), 0.08); }
  if (e < THROW - 0.75) { const u = (e - WAKE) / 1.4; return S(6, bed - 0.2, 1.75, mix(7, 5.6, u), mix(6.6, 5.4, u), mix(0.28, 0.05, u), 0.08); }
  if (e < CATCH + 0.35) { const u = (e - THROW) / (CATCH - THROW), q = Math.max(0, Math.min(1, u)); return S(7, hx + (bed - hx) * (0.18 + 0.72 * soft(q)), 2.3 + 4 * q * (1 - q) * 1.2, 9.4, 8.4, mix(-0.12, 0.14, u), 0.08); }
  if (e < REACH) { const u = (e - CATCH - 0.35) / 0.55; return S(8, bed - 0.25, 1.9, mix(5.6, 4.9, u), mix(5.4, 4.8, u), -0.2, 0.06); }
  if (e < OFF - 0.3) { const u = (e - REACH) / 1; return S(9, low + 0.7, 0.95, mix(wide + 1.4, wide + 0.4, u), mix(5, 4.4, u), 0.26, 0.2); }
  if (e < SIT_UP - 0.1) { const u = (e - OFF) / 1.4; return S(10, mix(bed - 1, A.b - 5.5, u), 2.4, 12.5, 8, mix(-0.05, -0.22, u), 0.1); }
  const u = (e - SIT_UP) / 1.6; return S(11, low + 0.4, mix(1.2, 1.8, u), mix(wide, wide + 3.4, u), mix(4.8, 8.6, u), mix(-0.2, 0, u), 0.12);
}
