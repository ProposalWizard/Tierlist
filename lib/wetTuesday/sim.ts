/**
 * WET TUESDAY: the raid. Five of yours against four and a keeper on a pitch
 * the owner laid out. Ninety seconds, three goals at most, the clock is the
 * health bar (docs/new-games-2026-12/club-builder.md).
 *
 * Pure rules: state and inputs in, state out. Fixed steps, one seeded number
 * stream, nothing but + - * / and square roots, no clock and no Math.random,
 * so the same seed and the same finger moves always give the same raid and a
 * server can play it again later. The screen only draws this.
 *
 * Metres. x runs -8 to 8 across, y runs 0 (their goal) to 28 (your start),
 * z is height. The pitch is 8 squares by 14, a square is 2 m.
 */

export const RULES = 1;
export const TICKS = 30, DT = 1 / TICKS;
export const HALF = 8, LONG = 28, SQ = 2, COLS = 8, ROWS = 14, SAFE_ROW = 10;
export const GOAL_X = 2.4, GOAL_Z = 2.15, BUS_H = 2.3;
/** The ball: gravity, rolling and bounce are the shared numbers of every 3D game (lib/star/play3d/constants.ts), copied because that file brings the career match with it. */
export const G = 9.8, FRICTION = 1.9, BOUNCE_VZ = 0.7, BOUNCE_H = 0.88, BALL_R = 0.11;

export type Role = "run" | "pass" | "air" | "race" | "boot";
export type Man = "back" | "stopper" | "terrier" | "shadow";
export type Piece = Man | "mud" | "line" | "bus" | "home" | "dugout" | "boys";
/** One thing the owner placed. c 0-7 is on the pitch (left to right), -1 and 8 are the sides; r 0-13 runs away from the goal, -1 is behind it. */
export interface Placed { k: Piece; c: number; r: number }
export interface Ground { gk: "stays" | "comes"; put: Placed[] }
export interface Setup { seed: number; ground: Ground; five: Role[]; /** grade of the visitors and of the home side, 1 to 10 */ lv?: [number, number] }
/** [tick, 0 run, x, y] · [tick, 1 kick, x, y, metres, bend -10..10, up 0|1] · [tick, 2 trick, which]. Whole numbers only. */
export type Input = number[];
export interface Raid extends Setup { v: number; in: Input[] }

export const colX = (c: number) => (c + 0.5) * SQ - HALF, rowY = (r: number) => (r + 0.5) * SQ;
export interface Spot { x: number; y: number }
/** The ground in metres. */
export interface Built { men: { k: Man; x: number; y: number }[]; comes: boolean; mud: Spot[]; line: number; bus: Spot | null; home: Spot[]; dugout: Spot[]; boys: { l: boolean; r: boolean; g: boolean } }
export const MUD_R = 2.15, HOME_R = 8, DUG_R = 8, BUS_W = 3, BUS_D = 1.05;
const edge = (p: Placed): Spot => (p.r < 0 ? { x: 0, y: -1 } : { x: p.c < 0 ? -9 : 9, y: rowY(p.r) });
export function build(g: Ground): Built {
  const b: Built = { men: [], comes: g.gk === "comes", mud: [], line: -1, bus: null, home: [], dugout: [], boys: { l: false, r: false, g: false } };
  for (const p of g.put) {
    if (p.k === "mud") b.mud.push({ x: colX(p.c) + 1, y: rowY(p.r) + 1 });
    else if (p.k === "line") b.line = rowY(p.r);
    else if (p.k === "bus") b.bus = { x: colX(p.c) + SQ, y: rowY(p.r) };
    else if (p.k === "home") b.home.push(edge(p));
    else if (p.k === "dugout") b.dugout.push(edge(p));
    else if (p.k === "boys") { if (p.r < 0) b.boys.g = true; else if (p.c < 0) b.boys.l = true; else b.boys.r = true; }
    else b.men.push({ k: p.k, x: colX(p.c), y: rowY(p.r) });
  }
  return b;
}

// ── the numbers a designer turns ─────────────────────────────────────────────
export const PACE: Record<Role, number> = { run: 4.2, pass: 4.1, air: 3.8, race: 5.1, boot: 4 };
/** how much of a tackle reaches him */
const EVADE: Record<Role, number> = { run: 0.74, pass: 0.95, air: 1.05, race: 0.92, boot: 1.02 };
const HEAD: Record<Role, number> = { run: 0.7, pass: 0.8, air: 7.6, race: 0.8, boot: 1.2 };
export const RANGE: Record<Role, number> = { run: 12, pass: 12, air: 11, race: 12, boot: 17.5 };
const SHOT_V: Record<Role, number> = { run: 19, pass: 19, air: 18, race: 19.5, boot: 24 };
const SHOT_ERR: Record<Role, number> = { run: 0.05, pass: 0.052, air: 0.06, race: 0.055, boot: 0.032 };
const D_PACE: Record<Man, number> = { back: 3.95, stopper: 3.5, terrier: 4.9, shadow: 4.2 };
const D_HEAD: Record<Man, number> = { back: 1.6, stopper: 11, terrier: 0.5, shadow: 1.5 };
const D_REACH: Record<Man, number> = { back: 0.62, stopper: 0.58, terrier: 0.55, shadow: 0.85 };
const D_CUT: Record<Man, number> = { back: 0.52, stopper: 0.44, terrier: 0.42, shadow: 0.66 };
const D_BLOCK: Record<Man, number> = { back: 0.42, stopper: 0.78, terrier: 0.4, shadow: 0.45 };
const D_BEAT: Record<Man, number> = { back: 0.95, stopper: 1.35, terrier: 0.75, shadow: 0.85 };
/** how well he reads where you are going when he goes in */
const D_READ: Record<Man, number> = { back: 0.85, stopper: 0.6, terrier: 1, shadow: 0.9 };
const D_ZONE: Record<Man, number> = { back: 5, stopper: 5.6, terrier: 9, shadow: 3.4 };
export const K = {
  hoof: 4, out: 3, boys: 7, flag: 4, kick: 1, deadT: 1.15, goalT: 3, quiet: 18, sing: 10, last: 14,
  set: 0.2, lunge: 0.27, lungeV: 6.6, tackle: 0.62, dugPace: 1.16, dugTackle: 1.16, dugBeat: 0.55, grace: 0.42,
  mudMen: 0.6, mudBall: 8.5, stick: 0.28, puff: 7, breath: 7,
  gkV: 5.1, gkReact: 0.21, gkReach: 0.86, gkComesReact: 0.3, blind: 0.2, claim: 0.56,
  loudAfter: 0.55, loudAim: 2.6, loudPass: 2.6,
};

// ── plain maths ──────────────────────────────────────────────────────────────
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const len = (x: number, y: number) => Math.sqrt(x * x + y * y);
const dist = (a: Spot, b: Spot) => len(a.x - b.x, a.y - b.y);

export interface Att { id: number; role: Role; x: number; y: number; vx: number; vy: number; tx: number; ty: number; lane: number; creep: number; off: boolean }
export type DMode = "" | "set" | "lunge" | "beat" | "down";
export interface Def { id: number; k: Man; x: number; y: number; vx: number; vy: number; hx: number; hy: number; mode: DMode; t: number; lx: number; ly: number; cd: number; puff: number; blown: boolean; mark: number }
export interface Keeper { x: number; y: number; vx: number; vy: number; mode: "" | "dive" | "claim" | "hold"; t: number; want: number }
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** who has it: 0-4 yours, -1 nobody */
  own: number; from: number; kind: "feet" | "pass" | "lob" | "shot" | "loose"; t: number; to: number; ax: number; ay: number; tx: number; ty: number; T: number;
  /** defenders and keeper who have had their one go at this kick */
  tried: number; sure: boolean; offs: number; blind: boolean;
}
export type Ev =
  | { e: "whistle" } | { e: "kick"; by: number; kind: "pass" | "lob" | "shot" | "chip" | "head" | "headpass" } | { e: "take"; by: number } | { e: "goal"; by: number; x: number; z: number }
  | { e: "save"; hold: boolean; x: number; y: number; z: number } | { e: "block"; d: number } | { e: "cut"; d: number } | { e: "tackle"; d: number; by: number } | { e: "beat"; d: number; by: number; trick: boolean }
  | { e: "lunge"; d: number } | { e: "post"; x: number; z: number } | { e: "bus" } | { e: "stuck"; by: number } | { e: "head"; d: number } | { e: "flag"; by: number } | { e: "lost"; why: Why; cost: number; boys: boolean } | { e: "trick"; n: number } | { e: "over" } | { e: "last" } | { e: "claim" };
export type Why = "tackle" | "cut" | "saved" | "out" | "wide" | "flag" | "clear" | "mud";

export interface Match {
  tick: number; s: number; g: Built; lv: [number, number];
  phase: "play" | "dead" | "over"; dead: number; clock: number; owe: number; owed: number; last: boolean; goals: number; quiet: number;
  att: Att[]; def: Def[]; gk: Keeper; ball: Ball; run: Spot; held: number; think: number;
  want: { x: number; y: number; m: number; bend: number; up: boolean; t: number } | null;
  tricks: [boolean, boolean, boolean]; armed: boolean; shots: number; attacks: number; ev: Ev[];
}

const SPOTS: Spot[] = [{ x: 0, y: 25 }, { x: -4.6, y: 21.8 }, { x: 4.6, y: 21.8 }, { x: -2.5, y: 17.4 }, { x: 2.5, y: 17.4 }];
const LANE = [0, -5.3, 5.3, -2.5, 2.5];
/** back to front: who starts deepest */
const FRONT: Record<Role, number> = { pass: 0, boot: 1, run: 2, air: 3, race: 4 };
export const lineUp = (five: Role[]) => [...five].sort((a, b) => FRONT[a] - FRONT[b]);

function rnd(m: Match) { m.s = (m.s + 0x6d2b79f5) | 0; let t = Math.imul(m.s ^ (m.s >>> 15), 1 | m.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const bell = (m: Match) => (rnd(m) + rnd(m) + rnd(m) + rnd(m) - 2) * 1.73;

export function newMatch(o: Setup): Match {
  const g = build(o.ground), five = lineUp(o.five);
  const m: Match = {
    tick: 0, s: o.seed | 0, g, lv: o.lv ?? [1, 1], phase: "play", dead: 0, clock: 0, owe: 0, owed: 0, last: false, goals: 0, quiet: 0,
    att: five.map((role, id) => ({ id, role, x: SPOTS[id].x, y: SPOTS[id].y, vx: 0, vy: 0, tx: SPOTS[id].x, ty: SPOTS[id].y, lane: LANE[id], creep: id * 0.37, off: false })),
    def: g.men.map((d, id) => ({ id, k: d.k, x: d.x, y: d.y, vx: 0, vy: 0, hx: d.x, hy: d.y, mode: "", t: 0, lx: 0, ly: 0, cd: 0, puff: K.puff, blown: false, mark: -1 })),
    gk: { x: 0, y: 0.7, vx: 0, vy: 0, mode: "", t: 0, want: 0 },
    ball: { x: 0, y: 24.5, z: BALL_R, vx: 0, vy: 0, vz: 0, own: 0, from: -1, kind: "feet", t: 0, to: -1, ax: 0, ay: 0, tx: 0, ty: 0, T: 0, tried: 0, sure: false, offs: 0, blind: false },
    run: { x: 0, y: 0 }, held: 0, think: 0, want: null, tricks: [true, true, true], armed: false, shots: 0, attacks: 1, ev: [],
  };
  // Each Shadow takes one of the two forwards: the one on his side.
  let used = -1; for (const d of m.def) if (d.k === "shadow") { d.mark = used >= 0 ? (used === 3 ? 4 : 3) : d.x <= 0 ? 3 : 4; used = d.mark; }
  return m;
}
/** Everybody back to where they start, ball at the back. */
function restart(m: Match) {
  m.att.forEach((a, i) => { a.x = SPOTS[i].x; a.y = SPOTS[i].y; a.vx = a.vy = 0; a.tx = a.x; a.ty = a.y; a.off = false; });
  for (const d of m.def) { d.x = d.hx; d.y = d.hy; d.vx = d.vy = 0; d.mode = ""; d.cd = 0; }
  Object.assign(m.gk, { x: 0, y: 0.7, vx: 0, vy: 0, mode: "", t: 0 });
  Object.assign(m.ball, { x: 0, y: 24.5, z: BALL_R, vx: 0, vy: 0, vz: 0, own: 0, from: -1, kind: "feet", t: 0, to: -1, ax: 0, ay: 0, tried: 0, sure: false, offs: 0 });
  m.phase = "play"; m.held = 0; m.want = null; m.armed = false; m.attacks++; m.think = 0;
}

// ── what the ground does to you ──────────────────────────────────────────────
export const inMud = (m: Match, p: Spot) => m.g.mud.some((q) => dist(q, p) < MUD_R);
/** Is it too loud to think here? */
export const isLoud = (m: Match, p: Spot) => m.quiet <= 0 && m.g.home.some((h) => dist(h, p) < HOME_R);
const byDug = (m: Match, p: Spot) => m.g.dugout.some((h) => dist(h, p) < DUG_R);
const inBus = (m: Match, x: number, y: number, pad: number) => !!m.g.bus && Math.abs(x - m.g.bus.x) < BUS_W + pad && Math.abs(y - m.g.bus.y) < BUS_D + pad;
/** Where along a to b (0 to 1) the coach is in the way, or -1. */
export function busAt(m: Match, a: Spot, b: Spot, pad = 0.1): number { if (!m.g.bus) return -1; for (let i = 1; i < 24; i++) { const s = i / 24; if (inBus(m, a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, pad)) return s; } return -1; }
const up = (lv: number, k = 0.03) => 1 + (lv - 1) * k;

/** Run towards a spot, round the coach if it is in the way, and never through anybody. */
function go(m: Match, a: { x: number; y: number; vx: number; vy: number }, tx: number, ty: number, v: number, grip = 14) {
  if (m.g.bus && busAt(m, a, { x: tx, y: ty }, 0.5) >= 0) {
    const b = m.g.bus, sx = Math.abs(a.x - (b.x - BUS_W)) + Math.abs(tx - (b.x - BUS_W)) < Math.abs(a.x - (b.x + BUS_W)) + Math.abs(tx - (b.x + BUS_W)) ? -1 : 1, side = (s: number) => b.x + s * (BUS_W + 0.9), open = (s: number) => Math.abs(side(s)) < HALF - 0.2;
    const s = open(sx) ? sx : -sx; tx = side(s); ty = Math.abs(a.x - tx) < 0.5 ? (ty > b.y ? b.y + 1.8 : b.y - 1.8) : a.y > b.y ? Math.max(a.y, b.y + BUS_D + 0.55) : Math.min(a.y, b.y - BUS_D - 0.55);
  }
  const dx = tx - a.x, dy = ty - a.y, d = len(dx, dy), want = Math.min(v, d * 5), wx = d > 0.02 ? (dx / d) * want : 0, wy = d > 0.02 ? (dy / d) * want : 0;
  push(a, wx, wy, grip);
}
function push(a: { vx: number; vy: number }, wx: number, wy: number, grip: number) { const ex = wx - a.vx, ey = wy - a.vy, e = len(ex, ey), s = e > 0 ? Math.min(1, (grip * DT) / e) : 0; a.vx += ex * s; a.vy += ey * s; }
function move(m: Match, a: { x: number; y: number; vx: number; vy: number }, lim: number) {
  let x = a.x + a.vx * DT, y = a.y + a.vy * DT;
  if (inBus(m, x, y, 0.45)) { if (!inBus(m, x, a.y, 0.45)) { y = a.y; a.vy = 0; } else if (!inBus(m, a.x, y, 0.45)) { x = a.x; a.vx = 0; } else { x = a.x; y = a.y; a.vx = a.vy = 0; } }
  a.x = clamp(x, -lim, lim); a.y = clamp(y, 0.4, LONG - 0.3);
}

// ── kicking ──────────────────────────────────────────────────────────────────
export interface Aim { kind: "shot" | "pass" | "thru" | "space"; to: number; x: number; y: number; up: boolean }
/** What this swipe would do, from this man. The screen shows it before you let go; the kick uses the same answer. */
export function aim(m: Match, who: number, dx: number, dy: number, metres: number, isUp: boolean): Aim {
  const p = m.att[who], l = len(dx, dy) || 1, ux = dx / l, uy = dy / l;
  let best = -1, score = 9, bd = 0;
  for (const a of m.att) {
    if (a.id === who) continue;
    const qx = a.x + a.vx * 0.45 - p.x, qy = a.y + a.vy * 0.45 - p.y, d = len(qx, qy), along = qx * ux + qy * uy; if (along <= 0.8) continue;
    const side = Math.abs(qx * uy - qy * ux) / along; if (side > 0.46) continue;
    const s = side + d * 0.006 + Math.max(0, d - metres - 9) * 0.02; if (s < score) { score = s; best = a.id; bd = d; }
  }
  if (uy < -0.15) {
    const s = p.y / -uy; let gx = p.x + ux * s;
    if (s < RANGE[p.role] + 0.5 && Math.abs(gx) < GOAL_X + 1.15) {
      const short = best >= 0 && score < 0.14 && metres < bd + 1.5 && bd > 2.5 && s > bd + 3;
      // A flick near him goes a bit wider of the keeper than you drew it: a thumb is not a boot.
      if (!short && Math.abs(gx) < GOAL_X) { const k = m.gk.x * Math.max(0, 1 - m.gk.y / Math.max(2, p.y)) , o = gx - k; if (Math.abs(o) < 1.5) gx = clamp(k + (o < 0 || (o === 0 && k > 0) ? -1 : 1) * (0.75 + Math.abs(o) * 0.5), -(GOAL_X - 0.3), GOAL_X - 0.3); }
      if (!short) return { kind: "shot", to: -1, x: Math.abs(gx) < GOAL_X + 0.75 ? clamp(gx * 0.95, -(GOAL_X - 0.3), GOAL_X - 0.3) : gx, y: 0, up: isUp };
    }
  }
  const spot = (r: number) => ({ x: clamp(p.x + ux * r, -HALF + 0.7, HALF - 0.7), y: clamp(p.y + uy * r, 1.6, LONG - 1) });
  if (best >= 0) {
    const a = m.att[best];
    // A long swipe goes in front of him, a short one to his feet.
    if (metres > bd + 2.2 && uy < 0.2) return { kind: "thru", to: best, ...spot(Math.min(metres, bd + 6)), up: isUp };
    const T = isUp ? 0.55 + bd / 17 : bd / 11; return { kind: "pass", to: best, x: clamp(a.x + a.vx * T * 0.85, -HALF + 0.5, HALF - 0.5), y: clamp(a.y + a.vy * T * 0.85, 1, LONG - 0.6), up: isUp };
  }
  const q = spot(clamp(metres, 5, 16)); let near = -1, nd = 1e9; for (const a of m.att) if (a.id !== who) { const d = dist(a, q) / PACE[a.role]; if (d < nd) { nd = d; near = a.id; } }
  // Nobody there: it bends towards whoever can reach it first.
  if (near >= 0) { const a = m.att[near], ax = a.x, ay = Math.max(1.6, a.y - 2.5); q.x += (ax - q.x) * 0.45; q.y += (ay - q.y) * 0.45; }
  return { kind: "space", to: near, ...q, up: isUp };
}

function strike(m: Match, who: number, dx: number, dy: number, metres: number, bend: number, isUp: boolean) {
  const b = m.ball, p = m.att[who], A = aim(m, who, dx, dy, metres, isUp), first = m.held < 0.12, high = b.z > 1.15, noisy = isLoud(m, p) && m.held > K.loudAfter, gr = 1 / up(m.lv[0]);
  let tx = A.x, ty = A.y; const d0 = Math.max(0.6, len(tx - b.x, ty - b.y)), px = -(ty - b.y) / d0, py = (tx - b.x) / d0;
  b.from = who; b.own = -1; b.t = 0; b.tried = 0; b.sure = false; b.ax = b.ay = 0; b.blind = false; m.want = null; b.offs = 0;
  if (m.g.line >= 0 && p.y > m.g.line) for (const a of m.att) if (a.id !== who && a.y < m.g.line - 0.1) b.offs |= 1 << a.id;
  if (A.kind === "shot") {
    m.shots++;
    const wide = p.role !== "boot" ? Math.max(0, d0 - 8) * 0.012 : 0;
    let e = (SHOT_ERR[p.role] + wide + (first ? 0.012 : 0) + (high && p.role !== "air" ? 0.05 : 0)) * gr * (noisy ? K.loudAim : 1);
    let v = SHOT_V[p.role] * (high ? (p.role === "air" ? 0.92 : 0.7) : 1), T = d0 / v, zT = 0.3 + rnd(m) * 1.1; const bus = busAt(m, b, { x: tx, y: 0 }, 0.05);
    if (A.up || bus >= 0) {
      T = A.up ? 0.78 + d0 / 17 : T; zT = 0.9;
      if (bus >= 0) { b.blind = true; e *= p.role === "boot" ? 1.35 : 2.4; for (T = Math.max(T, 0.62); T < 1.5; T += 0.03) { const vz = (zT - b.z) / T + (G * T) / 2, in_ = Math.max(0.02, bus - 0.03) * T, out = Math.min(0.98, bus + (2.6 / d0)) * T, h = (t: number) => b.z + vz * t - (G * t * t) / 2; if (h(in_) > BUS_H + 0.15 && h(out) > BUS_H + 0.1) break; } }
      e *= 0.9;
    }
    tx += bell(m) * e * d0; zT = clamp(zT + bell(m) * e * d0 * 0.6, 0.12, 9);
    const bow = (bend / 10) * d0 * (p.role === "boot" || p.role === "pass" ? 0.13 : 0.095), acc = (8 * bow) / (T * T);
    b.ax = px * acc; b.ay = py * acc; b.vx = (tx - b.x) / T - (b.ax * T) / 2; b.vy = (0 - b.y) / T - (b.ay * T) / 2; b.vz = (zT - b.z) / T + (G * T) / 2; b.kind = "shot"; b.T = T; b.to = -1; b.tx = tx; b.ty = 0;
    m.ev.push({ e: "kick", by: who, kind: high ? "head" : A.up || bus >= 0 ? "chip" : "shot" });
  } else {
    const e = (p.role === "pass" ? 0.022 : 0.045) * gr * (noisy ? K.loudPass : 1) * (first && p.role !== "pass" ? 1.4 : 1); tx += px * bell(m) * e * d0; ty += py * bell(m) * e * d0;
    const d = Math.max(0.6, len(tx - b.x, ty - b.y)); let T: number;
    if (isUp || high) { T = isUp ? 0.62 + d / 17 : 0.45 + d / 16; b.vz = (0.3 - b.z) / T + (G * T) / 2; b.kind = "lob"; const k = 1 + 0.5 * e * bell(m); b.vx = ((tx - b.x) / T) * k; b.vy = ((ty - b.y) / T) * k; }
    else { const end = p.role === "pass" ? 8.6 : 6.4, v = Math.min(p.role === "pass" ? 18 : 15, Math.sqrt(end * end + 2 * FRICTION * d)); T = (v - Math.sqrt(Math.max(0.1, v * v - 2 * FRICTION * d))) / FRICTION; b.vx = ((tx - b.x) / d) * v; b.vy = ((ty - b.y) / d) * v; b.vz = 0; b.z = BALL_R; b.kind = "pass"; }
    const bow = (bend / 10) * d * 0.16, acc = (8 * bow) / (T * T); b.ax = px * acc; b.ay = py * acc; b.vx -= (b.ax * T) / 2; b.vy -= (b.ay * T) / 2;
    b.T = T; b.to = A.to; b.tx = tx; b.ty = ty; m.ev.push({ e: "kick", by: who, kind: high ? "headpass" : isUp ? "lob" : "pass" });
  }
  m.held = 0;
}
function take(m: Match, i: number) {
  const b = m.ball; if (b.offs & (1 << i)) { m.ev.push({ e: "flag", by: i }); lose(m, "flag", K.flag); return; }
  b.own = i; b.from = -1; b.kind = "feet"; b.t = 0; b.ax = b.ay = 0; m.held = 0; m.ev.push({ e: "take", by: i });
  const w = m.want; if (w) { strike(m, i, w.x, w.y, w.m, w.bend, w.up); }
  else b.vz = 0;
}
function lose(m: Match, why: Why, cost: number, boys = false) { if (m.phase !== "play") return; m.phase = "dead"; m.dead = K.deadT; m.owe = m.owed = cost + (boys ? K.boys : 0); m.want = null; m.ball.own = -1; m.ball.offs = 0; m.ev.push({ e: "lost", why, cost: m.owe, boys }); }
/** The home side gets rid of it, miles up the pitch. */
function hoof(m: Match, x: number, y: number) { const b = m.ball; Object.assign(b, { x, y, z: Math.max(b.z, 0.2), vx: (rnd(m) - 0.5) * 9, vy: 15 + rnd(m) * 4, vz: 9.5, own: -1, kind: "loose", t: 0, ax: 0, ay: 0 }); }

// ── one step ─────────────────────────────────────────────────────────────────
export function step(m: Match, inputs: Input[]): Ev[] {
  m.ev = []; if (m.phase === "over") return m.ev;
  if (m.tick === 0) m.ev.push({ e: "whistle" });
  for (const q of inputs) {
    if (q[1] === 0) { m.run.x = q[2]; m.run.y = q[3]; }
    else if (q[1] === 1 && m.phase === "play" && (q[2] || q[3])) { if (m.ball.own >= 0) strike(m, m.ball.own, q[2], q[3], q[4], clamp(q[5], -10, 10), !!q[6]); else if (m.ball.kind !== "shot") m.want = { x: q[2], y: q[3], m: q[4], bend: clamp(q[5], -10, 10), up: !!q[6], t: 0.95 }; }
    else if (q[1] === 2) trick(m, q[2]);
  }
  m.tick++; if (m.quiet > 0) m.quiet -= DT; if (m.want && (m.want.t -= DT) <= 0) m.want = null;
  if (m.phase === "dead") {
    const pay = Math.min(m.owe, (m.owed / (K.deadT * 0.8)) * DT); m.owe -= pay; m.clock += pay; m.dead -= DT; people(m); fly(m); 
    if (m.dead <= 0) { m.clock += m.owe; m.owe = 0; if (m.goals >= 3 || m.last || m.clock >= 90) { m.phase = "over"; m.ev.push({ e: "over" }); } else restart(m); }
    return m.ev;
  }
  m.clock += DT; if (m.clock >= 90 && !m.last) { m.last = true; m.ev.push({ e: "last" }); }
  if (m.clock > 90 + K.last && m.ball.kind !== "shot") { lose(m, "out", 0); m.dead = 0.2; return m.ev; }
  people(m); if (m.phase !== "play") return m.ev;
  if (m.ball.own >= 0) dribble(m); else { fly(m); if (m.phase === "play") contest(m); }
  return m.ev;
}

function trick(m: Match, n: number) {
  if (!m.tricks[n] || m.phase !== "play") return;
  if (n === 0) { // Switch It: the big one from side to side
    if (m.ball.own < 0) return; const c = m.ball.own, p = m.att[c]; let b = -1, bs = -1; for (const a of m.att) if (a.id !== c) { const s = Math.abs(a.x - p.x) - Math.max(0, a.y - p.y) * 0.3; if (s > bs) { bs = s; b = a.id; } }
    const a = m.att[b]; m.held = 0; strike(m, c, a.x - p.x, a.y - p.y, dist(a, p), 0, true); const q = m.ball, T = q.T; q.to = b; q.kind = "lob"; q.offs = 0; q.sure = true; q.tx = clamp(a.x + a.vx * T * 0.8, -7.2, 7.2); q.ty = clamp(a.y + a.vy * T * 0.8, 1.4, 27); q.vx = (q.tx - q.x) / T; q.vy = (q.ty - q.y) / T;
  } else if (n === 1) m.armed = true; else m.quiet = Math.max(m.quiet, K.sing);
  m.tricks[n] = false; m.ev.push({ e: "trick", n });
}

/** Everybody moves. */
function people(m: Match) {
  const b = m.ball, c = b.own, live = m.phase === "play", ap = up(m.lv[0], 0.012), dp = up(m.lv[1], 0.012), dither = m.lv[1] < 1 ? 1 + (1 - m.lv[1]) * 0.12 : 1;
  if (live && (m.think -= DT) <= 0) { m.think = 0.4; spread(m); }
  // Who goes for a ball nobody has.
  let chase = -1; const land: Spot = b.kind === "lob" && b.t < b.T ? { x: b.tx, y: b.ty } : meet(b);
  if (c < 0 && live) { if (b.kind === "loose" || b.to < 0) { let bd = 1e9; for (const a of m.att) { const d = dist(a, land) / PACE[a.role]; if (d < bd && !(b.offs & (1 << a.id)) && !(a.id === b.from && b.t < 0.4)) { bd = d; chase = a.id; } } } else chase = b.to; }
  if (!live) { for (const a of [...m.att, ...m.def]) { push(a, 0, 0, 9); move(m, a, HALF - 0.2); } for (const d of m.def) if (d.mode && (d.t -= DT) <= 0) d.mode = ""; keeper(m); apart(m); return; }
  for (const a of m.att) {
    const v = PACE[a.role] * ap * (inMud(m, a) ? K.mudMen : 1);
    if (a.id === c && live) { const l = len(m.run.x, m.run.y); if (l > 0.5) push(a, (m.run.x / l) * v * 0.96, (m.run.y / l) * v * 0.96, 24); else { const s = len(a.vx, a.vy); if (s > 0.6) push(a, (a.vx / s) * v * 0.4, (a.vy / s) * v * 0.4, 7); else push(a, 0, -v * 0.4, 7); } }
    else if (a.id === chase && b.kind !== "shot") go(m, a, land.x, land.y, v * 1.06, 18);
    else go(m, a, a.tx, a.ty, v * (len(a.tx - a.x, a.ty - a.y) > 3 ? 1 : 0.8));
    move(m, a, HALF - 0.35); a.off = live && m.g.line >= 0 && a.id !== c && a.y < m.g.line - 0.1 && (c >= 0 ? m.att[c].y : b.y) > m.g.line;
  }
  const bp: Spot = c >= 0 ? m.att[c] : land; let first = -1, fd = 1e9;
  if (c < 0 && b.kind !== "shot") for (const d of m.def) if (d.mode === "") { const t = dist(d, land) / D_PACE[d.k]; if (t < fd) { fd = t; first = d.id; } }
  for (const d of m.def) {
    if (d.cd > 0) d.cd -= DT; const dug = byDug(m, d), v = D_PACE[d.k] * dp * (dug ? K.dugPace : 1) * (inMud(m, d) ? K.mudMen + 0.06 : 1) * (d.blown ? 0.5 : 1);
    if (d.mode === "set") { d.t -= DT; push(d, 0, 0, 30); if (d.t <= 0) { d.mode = "lunge"; d.t = K.lunge; const p = c >= 0 ? m.att[c] : bp, r = D_READ[d.k] * 0.2, vx = c >= 0 ? m.att[c].vx : 0, vy = c >= 0 ? m.att[c].vy : 0, qx = p.x + vx * r - d.x, qy = p.y + vy * r - d.y, l = len(qx, qy) || 1; d.lx = qx / l; d.ly = qy / l; m.ev.push({ e: "lunge", d: d.id }); } move(m, d, HALF - 0.2); continue; }
    if (d.mode === "lunge") { d.t -= DT; d.vx = d.lx * K.lungeV; d.vy = d.ly * K.lungeV; move(m, d, HALF - 0.2); if (d.t <= 0) { d.mode = "beat"; d.t = D_BEAT[d.k] * (dug ? K.dugBeat : 1); d.cd = d.t + 0.45; if (c >= 0 && dist(d, m.att[c]) < 2.6) m.ev.push({ e: "beat", d: d.id, by: c, trick: false }); } continue; }
    if (d.mode === "beat" || d.mode === "down") { d.t -= DT; push(d, 0, 0, 12); move(m, d, HALF - 0.2); if (d.t <= 0) d.mode = ""; continue; }
    let tx = d.hx, ty = d.hy, run = v; const home = len(bp.x - d.hx, bp.y - d.hy);
    if (d.k === "terrier") {
      if (!d.blown && home < D_ZONE.terrier && live) { tx = bp.x; ty = bp.y - 0.25; d.puff -= DT; if (d.puff <= 0) d.blown = true; }
      else { d.puff = Math.min(K.puff, d.puff + DT * (d.blown ? K.puff / K.breath : 0.6)); if (d.blown) { tx = d.x; ty = d.y; } if (d.puff >= K.puff * 0.98) d.blown = false; }
    } else if (d.mark >= 0 && c !== d.mark) { const a = m.att[d.mark], far = a.y > 21, l = len(a.x, a.y) || 1; if (!far) { tx = a.x - (a.x / l) * 0.95 + (bp.x - a.x) * 0.1; ty = a.y - (a.y / l) * 0.95 + (bp.y - a.y) * 0.05; } }
    else if (home < D_ZONE[d.k] || (d.mark >= 0 && c === d.mark)) { const l = len(bp.x, bp.y) || 1; tx = bp.x - (bp.x / l) * 1.05; ty = bp.y - (bp.y / l) * 1.05; }
    else { const mk = marked(m, d); if (mk) { const l = len(mk.x, mk.y) || 1; tx = mk.x - (mk.x / l) * 1.1; ty = mk.y - (mk.y / l) * 1.1; run = v * 0.9; } else { tx = d.hx + clamp((bp.y > d.hy ? bp.x * (d.hy / Math.max(4, bp.y)) : bp.x) - d.hx, -1.9, 1.9); run = v * 0.8; } }
    if (d.id === first && (b.kind === "loose" || home < D_ZONE[d.k]) && !d.blown) { tx = land.x; ty = land.y; }
    go(m, d, tx, ty, run, d.k === "stopper" ? 8.5 : 14); move(m, d, HALF - 0.2);
    if (c >= 0 && live && d.cd <= 0 && !d.blown && m.held > K.grace && dist(d, m.att[c]) < 1.75) { d.mode = "set"; d.t = K.set * (dug ? 0.75 : 1) * dither; }
  }
  keeper(m); apart(m);
}
/** Where a rolling ball can be met. */
function meet(b: Ball): Spot { const t = b.kind === "pass" ? Math.max(0.08, Math.min(0.5, b.T - b.t)) : 0.3; return { x: clamp(b.x + b.vx * t, -HALF + 0.4, HALF - 0.4), y: clamp(b.y + b.vy * t, 0.6, LONG - 0.6) }; }
function marked(m: Match, d: Def): Att | null { let q: Att | null = null, bd = 4.3; for (const a of m.att) { if (a.id === m.ball.own) continue; const l = len(a.x - d.hx, a.y - d.hy); if (l < bd) { bd = l; q = a; } } return q; }
/** Nobody stands inside anybody. */
function apart(m: Match) {
  const all: { x: number; y: number; w: number }[] = []; for (const a of m.att) all.push(Object.assign(a, { w: a.id === m.ball.own ? 0.25 : 1 })); for (const d of m.def) all.push(Object.assign(d, { w: d.mode ? 0.3 : 1 })); const g = Object.assign(m.gk, { w: 0.2 }); all.push(g);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const p = all[i], q = all[j], dx = q.x - p.x, dy = q.y - p.y, d = len(dx, dy); if (d >= 0.95 || d < 0.001) continue; const s = ((0.95 - d) / d) * 0.5, k = p.w / (p.w + q.w); p.x -= dx * s * k; p.y -= dy * s * k; q.x += dx * s * (1 - k); q.y += dy * s * (1 - k); }
}

/** Where your men without the ball go: up the pitch, into gaps, in their own lane, on side if they can help it. */
function spread(m: Match) {
  const c = m.ball.own >= 0 ? m.ball.own : m.ball.to >= 0 ? m.ball.to : 0, b = m.att[c], L = m.g.line;
  for (const a of m.att) {
    if (a.id === c) continue; a.creep += 0.4;
    const ahead = a.id === 0 ? -3 : a.id < 3 ? 2 : a.role === "race" ? 7.5 : a.role === "air" ? 8.5 : 5.5; let ty = clamp(b.y - ahead, a.id === 0 ? 9 : a.id < 3 ? 4.5 : 3, 25.4); const held = L >= 0 && b.y > L + 0.2 && ty < L + 0.4;
    if (held) { const w = a.creep / 3.4, f = w - Math.floor(w), tri = f < 0.5 ? 4 * f - 1 : 3 - 4 * f; ty = L + (a.role === "race" ? 0.55 : 0.4) + 1.15 * tri; }
    let best = -99, bx = a.lane, by = ty;
    for (let i = 0; i < 6; i++) {
      const x = clamp(a.lane + (rnd(m) - 0.5) * 5.4, -7.2, 7.2), y = held ? ty : clamp(ty + (rnd(m) - 0.35) * 2.6, 2.4, 25.6), q = { x, y }; if (inBus(m, x, y, 0.7)) continue;
      let near = 9, block = 0; for (const d of m.def) { near = Math.min(near, dist(d, q)); const vx = x - b.x, vy = y - b.y, l = len(vx, vy) || 1, s = ((d.x - b.x) * vx + (d.y - b.y) * vy) / (l * l); if (s > 0.1 && s < 1 && Math.abs((d.x - b.x) * vy - (d.y - b.y) * vx) / l < 0.8) block = 1; }
      let crowd = 0; for (const o of m.att) if (o.id !== a.id && len(o.x - x, o.y - y) < 2.6) crowd++;
      const s = Math.min(near, 4) * 0.42 - block * 0.55 - crowd * 0.8 - (inMud(m, q) ? 0.7 : 0) - (busAt(m, b, q) >= 0 && a.role !== "air" ? 0.6 : 0) - len(x - a.x, y - a.y) * 0.05; if (s > best) { best = s; bx = x; by = y; }
    }
    a.tx = bx; a.ty = by;
  }
}

function keeper(m: Match) {
  const k = m.gk, b = m.ball, p: Spot = b.own >= 0 ? m.att[b.own] : b, v = 4.1 * up(m.lv[1], 0.012);
  if (k.mode === "hold") { push(k, 0, 0, 20); return; }
  if (k.mode === "dive") { k.t += DT; const go_ = clamp((k.want - k.x) * 9, -K.gkV, K.gkV); k.vx += clamp(go_ - k.vx, -40 * DT, 40 * DT); if (b.kind !== "shot" && k.t > 0.35) { k.vx *= 0.86; if (k.t > 1.2) { k.mode = ""; } } k.vy = 0; k.x = clamp(k.x + k.vx * DT, -3.4, 3.4); return; }
  if (b.kind === "shot" && b.own < 0 && m.phase === "play") {
    const react = (m.g.comes ? K.gkComesReact : K.gkReact) + (b.blind ? K.blind : 0); push(k, 0, 0, 20);
    if (b.t >= react) { const T = Math.max(0.01, (b.y - k.y) / Math.max(4, -b.vy)); k.want = b.x + b.vx * T + 0.25 * b.ax * T * T; k.mode = "dive"; k.t = 0; k.vx = clamp((k.want - k.x) * 9, -2.4, 2.4); }
    return;
  }
  let x = clamp((p.x * 1.9) / (Math.max(1, p.y) + 1.4), -1.75, 1.75), y = 0.7;
  if (m.g.comes) {
    const l = Math.max(1, len(p.x, p.y)), out = clamp((15.5 - p.y) * 0.42, 0.8, 4.4), o = Math.min(out, l * 0.55); x = (p.x / l) * o; y = Math.max(0.8, (p.y / l) * o);
    if (b.own < 0 && b.kind !== "shot" && m.phase === "play") { const q = b.kind === "lob" ? { x: b.tx, y: b.ty } : meet(b); if (q.y < 7.6 && Math.abs(q.x) < 5.6) { let att = 9; for (const a of m.att) att = Math.min(att, dist(a, q) / PACE[a.role]); if (dist(k, q) / 5 < att + 0.25) { go(m, k, q.x, q.y, 5.2, 20); k.x += k.vx * DT; k.y = clamp(k.y + k.vy * DT, 0.5, 8); return; } } }
    // One man through on his own: he comes to meet him.
    if (b.own >= 0 && p.y < 8.5) { const o2 = Math.min(l * 0.62, 4.6); x = (p.x / l) * o2; y = (p.y / l) * o2; }
  }
  go(m, k, x, y, v, 18); k.x += k.vx * DT; k.y = clamp(k.y + k.vy * DT, 0.5, 8);
}

/** On the ball: it rolls just ahead of his feet. */
function dribble(m: Match) {
  const b = m.ball, a = m.att[b.own], v = len(a.vx, a.vy), k = 0.5 + v * 0.04; m.held += DT; b.t += DT;
  const fx = v > 0.4 ? a.vx / v : 0, fy = v > 0.4 ? a.vy / v : -1, s = 1 - Math.min(1, DT * 16); b.x += (a.x + fx * k - b.x) * (1 - s); b.y += (a.y + fy * k - b.y) * (1 - s); b.x = clamp(b.x, -HALF + 0.1, HALF - 0.1); b.y = Math.max(0.35, b.y); b.vx = a.vx; b.vy = a.vy;
  if (b.z > BALL_R) { b.vz -= G * DT; b.z = Math.max(BALL_R, b.z + Math.max(-4, b.vz) * DT); }
  if (inMud(m, a) && v > 1 && rnd(m) < K.stick * DT) { m.ev.push({ e: "stuck", by: a.id }); Object.assign(b, { own: -1, from: a.id, kind: "loose", t: 0, to: -1, tried: 0, vx: a.vx * 0.15, vy: a.vy * 0.15, vz: 0, ax: 0, ay: 0, offs: 0 }); return; }
  for (const d of m.def) {
    if (d.mode !== "lunge" || (d.cd > 0 && d.t < 0)) continue;
    const near = Math.min(dist(d, a) + 0.12, dist(d, b)); if (near > K.tackle * EVADE[a.role] * up(m.lv[1], 0.02) / up(m.lv[0], 0.02) * (byDug(m, d) ? K.dugTackle : 1) * (inMud(m, a) ? 1.15 : 1)) continue;
    if (m.armed) { m.armed = false; d.mode = "beat"; d.t = 1.8; d.cd = 2.3; m.ev.push({ e: "beat", d: d.id, by: a.id, trick: true }); continue; }
    m.ev.push({ e: "tackle", d: d.id, by: a.id }); d.mode = "down"; d.t = 0.5; hoof(m, d.x, d.y + 0.4); lose(m, "tackle", K.hoof); return;
  }
  const k2 = m.gk; if (k2.mode === "" && a.y < 8 && dist(k2, b) < 0.95 && m.held > 0.25) { if (rnd(m) < (m.g.comes ? 0.75 : 0.6)) { k2.mode = "hold"; b.x = k2.x; b.y = k2.y + 0.3; b.z = 0.9; b.vx = b.vy = b.vz = 0; m.ev.push({ e: "save", hold: true, x: b.x, y: b.y, z: 0.4 }); lose(m, "saved", K.hoof); } else { k2.mode = "dive"; k2.want = k2.x; k2.t = 0; m.ev.push({ e: "beat", d: -1, by: a.id, trick: false }); } }
}

/** The ball on its own: flight, bounce, roll, posts, the coach, over the line. */
function fly(m: Match) {
  const b = m.ball; if (b.own >= 0) return; if (m.gk.mode === "hold" && m.phase === "dead") { b.x = m.gk.x; b.y = m.gk.y + 0.32; return; }
  b.t += DT; const oy = b.y, oz = b.z, ox = b.x;
  if (b.t < b.T) { b.vx += b.ax * DT; b.vy += b.ay * DT; }
  b.x += b.vx * DT; b.y += b.vy * DT;
  if (b.z > BALL_R + 0.001 || b.vz > 0) { b.z += b.vz * DT - (G * DT * DT) / 2; b.vz -= G * DT; if (b.z <= BALL_R) { b.z = BALL_R; const wet = inMud(m, b); b.vz = -b.vz * (wet ? 0.15 : BOUNCE_VZ * 0.8); if (b.vz < 0.9) b.vz = 0; const h = wet ? 0.4 : BOUNCE_H; b.vx *= h; b.vy *= h; } }
  else { const v = len(b.vx, b.vy), f = (inMud(m, b) ? K.mudBall : b.kind === "loose" ? FRICTION * 1.6 : FRICTION) * DT; if (v > 0) { const k = Math.max(0, v - f) / v; b.vx *= k; b.vy *= k; } }
  if (m.g.bus && b.z < BUS_H && inBus(m, b.x, b.y, 0.08)) {
    const u = m.g.bus, side = Math.abs(oy - u.y) >= BUS_D + 0.08; if (side) { b.y = u.y + (oy > u.y ? 1 : -1) * (BUS_D + 0.1); b.vy *= -0.45; } else { b.x = u.x + (b.x > u.x ? 1 : -1) * (BUS_W + 0.1); b.vx *= -0.45; }
    b.vx *= 0.7; b.ax = b.ay = 0; if (m.phase === "play" && (b.kind !== "loose" || b.t > 0.3)) { m.ev.push({ e: "bus" }); b.kind = "loose"; b.to = -1; b.t = 0; b.tried = 0; }
  }
  if (m.phase !== "play") { if (b.y < 0 && b.y > -1.9 && Math.abs(b.x) < GOAL_X + 0.1) { if (b.y < -1.5) { b.y = -1.5; b.vy = 0; b.vx *= 0.3; } b.x = clamp(b.x, -GOAL_X + 0.1, GOAL_X - 0.1); } return; }
  if (oy > 0 && b.y <= 0) {
    const s = oy / (oy - b.y), x = ox + (b.x - ox) * s, z = oz + (b.z - oz) * s, ax = Math.abs(x);
    if ((Math.abs(ax - GOAL_X) < 0.13 && z < GOAL_Z + 0.1) || (ax < GOAL_X && Math.abs(z - GOAL_Z) < 0.12)) { m.ev.push({ e: "post", x, z }); b.y = 0.15; b.x = x; b.vy = Math.abs(b.vy) * 0.42; b.vx = b.vx * 0.5 + (x > 0 ? -1 : 1) * (2 + rnd(m) * 3); b.vz *= -0.3; b.kind = "loose"; b.to = -1; b.t = 0; b.ax = b.ay = 0; b.tried = 0; return; }
    if (ax < GOAL_X && z < GOAL_Z) { m.goals++; m.quiet = K.quiet; m.ev.push({ e: "goal", by: b.from, x, z }); m.phase = "dead"; m.dead = K.goalT; m.owe = m.owed = K.kick; m.want = null; b.vx *= 0.3; b.vy *= 0.35; b.vz *= 0.3; b.ax = b.ay = 0; return; }
    lose(m, b.kind === "shot" ? "wide" : "out", K.out, m.g.boys.g); return;
  }
  if (Math.abs(b.x) > HALF + 0.1) { lose(m, "out", K.out, b.x < 0 ? m.g.boys.l : m.g.boys.r); return; }
  if (b.y > LONG + 0.2) { lose(m, "out", K.out); return; }
}

/** Nobody has it: who gets there, who gets a toe in, who gets a hand to it. */
function contest(m: Match) {
  const b = m.ball, k = m.gk, speed = len(b.vx, b.vy);
  // The keeper.
  if (b.y < 9 && k.mode !== "hold" && !(b.tried & 128)) {
    if (b.kind === "shot") {
      if (b.y <= k.y + 0.35 + speed * DT * 0.5) { b.tried |= 128; const off = Math.abs(b.x - k.x), reach = (k.mode === "dive" ? K.gkReach + 0.12 : 0.6) * up(m.lv[1], 0.02);
        if (off < reach && b.z < (k.mode === "dive" ? 2.05 : 2.3)) { const hold = off < reach * 0.55 && speed < 22 && rnd(m) < 0.8; if (rnd(m) < 0.95) { m.ev.push({ e: "save", hold, x: b.x, y: b.y, z: b.z });
          if (hold) { k.mode = "hold"; b.vx = b.vy = b.vz = 0; b.z = Math.min(b.z, 1); lose(m, "saved", K.hoof); } else { const s = b.x >= k.x ? 1 : -1, wide = rnd(m) < 0.52; b.vx = s * (wide ? 6 + rnd(m) * 4 : 1 + rnd(m) * 3); b.vy = wide ? -2 - rnd(m) * 3 : 3 + rnd(m) * 4; b.vz = 1 + rnd(m) * 2.5; b.kind = "loose"; b.to = -1; b.t = 0; b.ax = b.ay = 0; b.tried = 128; b.offs = 0; if (Math.abs(b.x) < GOAL_X + 0.3 && wide) b.x = s * (GOAL_X + 0.35); } return; } } }
    } else if (b.z < 2.6 && dist(k, b) < 0.95 && (b.t > 0.25 || b.kind !== "loose")) { b.tried |= 128; const near = m.att.some((a) => dist(a, b) < 1.1); if (!b.sure && (!near || rnd(m) < (m.g.comes ? K.claim : 0.35))) { k.mode = "hold"; b.vx = b.vy = b.vz = 0; b.z = Math.max(b.z, 0.8); m.ev.push({ e: "claim" }); lose(m, "saved", K.hoof); return; } }
  }
  // A shot can hit a defender on the way.
  if (b.kind === "shot") { if (b.z < 1.9) for (const d of m.def) { const bit = 1 << d.id; if (b.tried & bit || d.blown || d.mode === "beat") continue; const near = dist(d, b), r = D_BLOCK[d.k]; if (near < r + 0.12 && b.t > 0.05) { b.tried |= bit; if (rnd(m) < (near < r * 0.6 ? 0.82 : 0.5)) { m.ev.push({ e: "block", d: d.id }); b.vx = (rnd(m) - 0.5) * 9; b.vy = 1.5 + rnd(m) * 4; b.vz = 2 + rnd(m) * 2; b.kind = "loose"; b.to = -1; b.t = 0; b.ax = b.ay = 0; b.tried = bit; return; } } } return; }
  // A high ball coming down: who wins it in the air.
  if (b.kind === "lob" && b.vz < 0 && b.z < 2.35 && b.z > 0.9 && !(b.tried & 64)) {
    const mine = m.att.filter((a) => a.id !== b.from && dist(a, b) < 1.25), his = b.sure ? [] : m.def.filter((d) => d.mode === "" && !d.blown && dist(d, b) < 1.35);
    if (mine.length || his.length) { const w = mine.reduce((s, a) => Math.max(s, HEAD[a.role]), 0) * up(m.lv[0]), l = his.reduce((s, d) => s + D_HEAD[d.k] * (byDug(m, d) ? 1.15 : 1), 0) * up(m.lv[1]);
      if (his.length) { b.tried |= 64; if (rnd(m) < l / (w + l)) { const d = his.sort((p, q) => D_HEAD[q.k] - D_HEAD[p.k])[0]; m.ev.push({ e: "head", d: d.id }); if (d.k === "stopper" || rnd(m) < 0.55) { hoof(m, b.x, b.y); lose(m, "clear", K.hoof); } else { b.vx = (rnd(m) - 0.5) * 6; b.vy = 3 + rnd(m) * 4; b.vz = 2; b.kind = "loose"; b.to = -1; b.t = 0; } return; } }
      if (mine.length) { const a = mine.sort((p, q) => dist(p, b) - dist(q, b))[0]; if (m.want || a.role === "air" || b.z < 1.3) { take(m, a.id); return; } } }
    if (b.z > 1.3) return;
  }
  if (b.kind === "lob" && b.z > 1.3) return;
  // A toe in the way of a pass: one go each.
  if (b.kind === "pass" && !b.sure && b.z < 1) for (const d of m.def) { const bit = 1 << d.id; if (b.tried & bit || d.blown || d.mode === "beat" || d.mode === "down" || b.t < 0.06) continue; if (dist(d, b) < D_REACH[d.k] + 0.1) { b.tried |= bit; if (rnd(m) < D_CUT[d.k] * (byDug(m, d) ? 1.1 : 1)) { m.ev.push({ e: "cut", d: d.id }); hoof(m, b.x, b.y); lose(m, "cut", K.hoof); return; } } }
  // Yours first if he is nearer; it was meant for him.
  let a: Att | null = null, ad = 0.85; for (const q of m.att) { if (q.id === b.from && b.t < 0.45) continue; const d = dist(q, b); if (d < (q.id === b.to ? 1 : 0.8) && d < ad + 0.15) { ad = d; a = q; } }
  let d: Def | null = null, dd = 0.72; if (!b.sure && (b.kind === "loose" || b.t > b.T + 0.12) && b.t > 0.12) for (const q of m.def) { if (q.mode === "beat" || q.mode === "down" || q.blown) continue; const l = dist(q, b); if (l < dd) { dd = l; d = q; } }
  if (b.z > 1.4) return;
  if (a && (!d || ad <= dd + 0.1)) { take(m, a.id); return; }
  if (d) { m.ev.push({ e: "cut", d: d.id }); hoof(m, b.x, b.y); lose(m, "clear", K.hoof); }
}

/** Play a recorded raid to the end. The answer is the score, whoever asks. */
export function replay(r: Raid, seen?: (m: Match, ev: Ev[]) => void): Match {
  const m = newMatch(r); let i = 0;
  while (m.phase !== "over" && m.tick < TICKS * 240) { const now: Input[] = []; while (i < r.in.length && r.in[i][0] <= m.tick) now.push(r.in[i++]); const ev = step(m, now); seen?.(m, ev); }
  return m;
}
