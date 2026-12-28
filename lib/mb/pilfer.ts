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
type Arena = NonNullable<Level["boss"]>; interface At { hp: number; t0: number; side: 1 | -1 }
export const PILFER_HP = 9; const soft = (u: number) => { const q = Math.max(0, Math.min(1, u)); return q * q * (3 - 2 * q); }, dice = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export type PilferMode = "shake" | "dash" | "dazed" | "spin";
/** The cage hangs in the middle; `top` is where he sits on it. */
export const cageAt = (A: Arena) => ({ x: (A.a + A.b) / 2, y: A.y + 5.7, top: A.y + 7 });
export const caged = (hp: number) => hp > 3; /** which part of the fight */ export const partOf = (hp: number) => (hp > 6 ? 1 : hp > 3 ? 2 : hp > 0 ? 3 : 4);
const plan = (hp: number) => { const p = partOf(hp), k = p === 1 ? 9 - hp : 3 - hp; return p === 1 ? { lead: 0, thr: 2.3 - k * 0.15, cross: 2.3 - k * 0.2, hops: 3, stuck: 1.75 } : { lead: hp === 3 ? 1.1 : 0, thr: 1.9 - k * 0.1, cross: 2 - k * 0.12, hops: 4, stuck: 1.55 }; };
const end = (A: Arena, q: number) => (q < 0 ? A.a + 2.4 : A.b - 2.4);
/** Where he is in the cycle: which one, how far in, and which side he set off from. */
const turn = (b: At, d: number) => { const p = plan(b.hp), cyc = p.thr + p.cross + 0.5 + p.stuck, n = Math.max(0, Math.floor((d - p.lead) / cyc)); return { p, n, v: d - p.lead - n * cyc, from: (n % 2 ? -b.side : b.side) as 1 | -1 }; };
export function pilferAt(A: Arena, b: At, t: number): { x: number; y: number; mode: PilferMode; dir: 1 | -1 } {
  const d = Math.max(0, t - b.t0), c = cageAt(A), part = partOf(b.hp); if (part === 4) { const o = pilferEnd(A, b, t); return { x: o.x, y: o.y, mode: o.e < 4 ? "dazed" : "dash", dir: o.dir }; }
  if (part === 2) { const u = b.hp === 6 ? soft(d / 1.1) : 1, x = end(A, b.side); return { x: x + (c.x - x) * u, y: A.y + (c.top - A.y) * u + Math.sin(u * Math.PI) * 2.4 + (u < 1 ? 0 : Math.abs(Math.sin(d * 4)) * 0.12), mode: u < 1 ? "spin" : "shake", dir: Math.floor(d / 1.24) % 2 ? 1 : -1 }; }
  const { p, v, from } = turn(b, d); if (v < 0) { const u = 1 + v / p.lead, x = end(A, from); return { x: c.x + (x - c.x) * u, y: c.top + (A.y - c.top) * u * u, mode: "spin", dir: -from as 1 | -1 }; }
  if (v < p.thr) return { x: end(A, from), y: A.y + Math.abs(Math.sin(v * 5)) * 0.12, mode: "shake", dir: -from as 1 | -1 };
  if (v < p.thr + p.cross) { const u = (v - p.thr) / p.cross; return { x: end(A, from) + (end(A, -from) - end(A, from)) * u, y: A.y + Math.abs(Math.sin(u * Math.PI * p.hops)) * 3.7, mode: "dash", dir: -from as 1 | -1 }; }
  return { x: end(A, -from), y: A.y, mode: v < p.thr + p.cross + 0.5 ? "shake" : "dazed", dir: -from as 1 | -1 };
}
/** Things to keep clear of. k: 0 a spoon, 1 one of his gang running through (bounce on it if you like), 2 a ripple along the floor. */
export interface Shot { x: number; y: number; a: number; k: 0 | 1 | 2 }
export function pilferShots(A: Arena, b: At, t: number): Shot[] {
  const d = t - b.t0, out: Shot[] = [], part = partOf(b.hp), c = cageAt(A); if (d < 0 || part === 4) return out;
  if (part === 2) { const gap = 0.62 - (6 - b.hp) * 0.05, wait = b.hp === 6 ? 1.7 : 1.1; for (let i = Math.max(0, Math.floor((d - wait - 1.5) / gap)); i <= (d - wait) / gap; i++) { const u = (d - wait - i * gap) / 1.45; if (u <= 0 || u >= 1) continue; const s = i % 2 ? 1 : -1; out.push({ x: c.x + s * (0.8 + dice(i * 3 + b.hp) * 11.5) * u, y: c.top + 1 + 4 * u - (c.top + 4.8 - A.y) * u * u, a: u * 14 * s, k: 0 }); } return out; }
  const { p, n, v, from } = turn(b, d), X = end(A, from); if (v < 0) return out;
  for (let i = 0; i < (part === 1 ? 3 : 3 + (b.hp < 3 ? 1 : 0)); i++) { const u = (v - 0.55 - i * 0.42) / 1.4; if (u > 0 && u < 1) out.push({ x: X - from * (1 + u * (5 + ((i * 7 + n * 5 + b.hp) % 14))), y: A.y + 1.8 + 12 * u - 14 * u * u, a: u * 14, k: 0 }); }
  for (let i = 1; i <= p.hops; i++) { const w = v - p.thr - (p.cross * i) / p.hops; if (w < 0 || w > 0.62) continue; const x = X + (end(A, -from) - X) * (i / p.hops); for (const s of [-1, 1]) { const q = x + s * (1.1 + w * 6.5); if (q > A.a + 0.5 && q < A.b - 0.5) out.push({ x: q, y: A.y + 0.25, a: s, k: 2 }); } }
  if (part === 3) { const gap = 3.4, run = (A.b - A.a) / 6.6; for (let i = Math.max(0, Math.floor((d - 1.6 - run) / gap)); i <= (d - 1.6) / gap; i++) { const w = d - 1.6 - i * gap; if (w < 0 || w > run) continue; const s = i % 2 ? 1 : -1; out.push({ x: s < 0 ? A.a + w * 6.6 : A.b - w * 6.6, y: A.y + 0.5, a: -s, k: 1 }); } }
  return out;
}
/** The button of the second part: where it is and how far up, 0 to 1. */
export function pilferButton(A: Arena, b: At, t: number): { x: number; y: number; up: number } | null { if (partOf(b.hp) !== 2) return null; const up = Math.max(0, Math.min(1, (t - b.t0 - (b.hp === 6 ? 1.6 : 0.8)) / 0.35)); return { x: b.hp === 6 ? A.a + 4.5 : b.hp === 5 ? A.b - 4.5 : A.a + 9, y: A.y, up }; }
/** How open the cage is, 0 to 1. */
export const cageOpen = (b: At, t: number) => (b.hp > 6 ? 0 : b.hp > 3 ? (6 - b.hp) * 0.16 : 1 - (b.hp === 3 ? 0.6 * Math.max(0, 1 - (t - b.t0) / 0.4) : 0));
/**
 * The getaway (Mikey, 28 Dec 2026: "a proper animation where it was like me and whoever's on my team being blasted away …
 * while Lord Pilfer's on the floor hurt, but then his goons do that to us and take the princess and throw her to Lord Pilfer,
 * who puts her in his arms and runs off and escapes"). Seconds since the last hit, the same on every phone:
 * he is knocked flying and lies there · the gang storms in and blasts everybody (BLAST) · two of them jump on Wick (GRAB)
 * · they throw her (THROW) · he is up and catches her (CATCH) · off they all go through the gate (OFF) · you sit up · END.
 */
export const BLAST = 1.7, GRAB = 3.1, THROW = 4.5, CATCH = 5.3, OFF = 6.2, SIT_UP = 7.3, END = 8.2, GANG = 9;
/** In his arms, seen from where he stands. */ const ARMS = 1.5;
export type Pose = "fly" | "flat" | "rise" | "reach" | "hold" | "run";
export function pilferEnd(A: Arena, b: At, t: number) {
  const e = Math.max(0, t - b.t0), X = end(A, b.side), W = A.b - A.a, bed = A.a + W * 0.62, off = A.b + 12, u = Math.min(1, e / 1.1), go = Math.max(0, (e - OFF) / 1.5), x = go > 0 ? bed + (off - bed) * Math.min(1, go * go * 0.6 + go * 0.4) : X + (bed - X) * u;
  const pose: Pose = e < 1.1 ? "fly" : e < 4 ? "flat" : e < 4.6 ? "rise" : e < CATCH ? "reach" : e < OFF ? "hold" : "run", hop = e < 1.1 ? 3.4 * Math.sin(u * Math.PI) : e < 1.35 ? 0.4 * Math.sin(((e - 1.1) / 0.25) * Math.PI) : e > CATCH + 0.2 && e < OFF ? Math.abs(Math.sin((e - CATCH) * 9)) * 0.35 : 0;
  /** The front of the storm: whoever it reaches is blasted. */ const front = A.b + 2 + (A.a + W * 0.28 - A.b - 2) * soft((e - 1.5) / 1.3);
  return { e, front, x, y: A.y + hop, pose, dir: (e < 1.1 ? -b.side : e < OFF ? -1 : 1) as 1 | -1, /** he has Wick */ got: e >= CATCH, gone: go >= 1 };
}
/** One of the gang during the getaway: 0 and 1 are the ones who go for Wick. */
export function gangAt(A: Arena, b: At, t: number, i: number): { x: number; y: number; z: number; dir: 1 | -1; run: boolean } | null {
  const o = pilferEnd(A, b, t), e = o.e, grab = i < 2, spot = grab ? A.a + (A.b - A.a) * 0.42 + (i ? 1.25 : -1.25) : A.a + (A.b - A.a) * 0.28 + (i - 2) * 0.95 + ((i * 5) % 7) * 0.4,  z = grab ? 0.5 : (((i * 4) % 7) / 6) * 2 - 1.3; if (e < 1.5 || e > END - 0.3) return null;
  const lag = grab ? 3 + i * 1.5 : (i - 2) * 0.95, x0 = Math.max(o.front + lag, spot); if (e > OFF - 0.1) { const v = Math.max(0, (e - OFF + 0.1 - ((i * 3) % 7) * 0.05) / 1.6), q = Math.min(1, v * v * 0.5 + v * 0.5); return { x: spot + (A.b + 11 + (i % 4) - spot) * q, y: A.y, z, dir: 1, run: true }; }
  const run = x0 > spot + 0.05, leap = grab ? Math.max(0, Math.sin(Math.max(0, Math.min(1, (e - GRAB + 0.45) / 0.45)) * Math.PI)) * 2.3 + (e > THROW - 0.25 && e < THROW + 0.15 ? Math.sin(((e - THROW + 0.25) / 0.4) * Math.PI) * 0.9 : 0) : run || e < 2.9 ? 0 : Math.abs(Math.sin(e * 7 + i * 1.7)) * 0.55;
  return { x: x0, y: A.y + leap, z, dir: run ? -1 : e > THROW - 0.3 ? 1 : grab ? (i ? -1 : 1) : -1, run };
}
/** Wick from the moment they are after her; `x0, y0` is where she was fluttering. Null once she is in his arms and gone with him. */
export function wickEnd(A: Arena, b: At, t: number, x0: number, y0: number): { x: number; y: number; held: boolean } | null {
  const o = pilferEnd(A, b, t), e = o.e, hx = A.a + (A.b - A.a) * 0.42, hy = A.y + 1.95; if (o.gone) return null; if (e < GRAB - 0.25) { const u = soft(e / 2.2), X = hx, Y = A.y + 3.1 + Math.sin(e * 7) * 0.35; return { x: x0 + (X - x0) * u, y: y0 + (Y - y0) * u, held: false }; }
  if (e < THROW) { const u = soft((e - GRAB + 0.25) / 0.4), w = soft((e - THROW + 0.3) / 0.3); return { x: hx + Math.sin(e * 31) * 0.09 * u, y: A.y + 3.1 + (hy - A.y - 3.1) * u + w * 0.9, held: true }; }
  if (e < CATCH) { const u = (e - THROW) / (CATCH - THROW); return { x: hx + (o.x - 0.8 - hx) * u, y: hy + 0.9 + (A.y + ARMS - hy - 0.9) * u + 3 * u * (1 - u) * 2.2, held: true }; }
  return { x: o.x + 0.8 * (2 * soft((e - OFF) / 0.25) - 1), y: o.y + ARMS, held: true };
}
