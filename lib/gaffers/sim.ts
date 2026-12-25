/**
 * lib/gaffers/sim.ts — the Gaffers match (Leo, 24 Dec 2026). Pure rules, no picture.
 *
 * Twenty steps a second. The same seed and the same orders always give the
 * same match on every device: only + - * / and Math.sqrt are used on numbers
 * that matter (never sin, atan2, hypot, Math.random), and lists keep their
 * order. That is what online play and replays rest on (tests/gaffers/sim.mts).
 *
 * The football:
 *  - ONE live ball. The cage walls keep it in play. Touch a loose ball and it
 *    is yours; tackles wear down your grip until it pops free.
 *  - A keeper has NERVE. Saves wear it down; the shot that breaks it goes in.
 *  - THE LINE: you may only bring players on in your own half, but the line
 *    moves up behind your man while he carries the ball into theirs.
 *  - A goal clears the pitch. First to three, or most after three minutes;
 *    level means extra time, next goal wins; still level, the steadier keeper.
 *
 * Side 0 defends y = -15 and attacks up (+y). Side 1 is the mirror.
 */
import { CARDS, DECK_SIZE, levelMult, type CardId, type PlayerStats, type TacticStats } from "./cards";

export const HZ = 20;
export const DT = 1 / HZ;
export const HALF_W = 8;
export const HALF_L = 15;
export const GOAL_HALF = 2.7;
export const NERVE = 1500;
export const TEMPO_MAX = 10;
export const TEMPO_START = 5;
export const TEMPO_SECS = 2.6;
export const REGULAR = 180;
export const PRESS_AT = 120;
export const EXTRA = 120;
export const EXTRA_TRIPLE_AT = 60;
export const GOALS_TO_WIN = 3;
export const DEPLOY_SECS = 0.9;
export const GOAL_PAUSE = 3.4;
export const KICKOFF_PAUSE = 3;
export const LINE_MAX = 9;

export type Side = 0 | 1;
export type Phase = "kickoff" | "play" | "goal" | "over";

export interface Unit {
  id: number; side: Side; card: CardId; s: PlayerStats; level: number;
  x: number; y: number; fx: number; fy: number;
  /** Speed actually moved last step, for the picture. */
  v: number;
  hp: number; maxHp: number; dmg: number; shot: number;
  deploy: number; cd: number; wind: number; act: "" | "tackle" | "shoot" | "pass" | "throw"; actX: number; actY: number; actId: number;
  stun: number; slow: number; drive: number; kx: number; ky: number;
  grip: number; dodge: number; life: number; think: number; lane: number; mate: number; carry: number;
}
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  owner: number; keeper: -1 | Side; hold: number;
  kind: "loose" | "pass" | "shot" | "held";
  by: number; side: -1 | Side; to: number; pow: number; ban: number; banT: number; rebound: number; idle: number;
}
export interface Zone { id: number; side: Side; x: number; y: number; r: number; t: number; secs: number; amount: number }
export interface Shotlet { id: number; side: Side; x: number; y: number; tx: number; ty: number; to: number; dmg: number; from: number }
export interface Team {
  deck: CardId[]; levels: number[]; hand: CardId[]; next: CardId[]; tempo: number;
  nerve: number; goals: number; kx: number; dive: number; line: number; lineT: number; saves: number; shots: number; spent: number; cardsPlayed: number;
}
export interface Order { side: Side; card: CardId; x: number; y: number }
export type Ev =
  | { e: "deploy"; id: number; side: Side; card: CardId; x: number; y: number }
  | { e: "tactic"; side: Side; card: CardId; x: number; y: number; r: number }
  | { e: "land"; id: number }
  | { e: "tackle"; by: number; to: number; x: number; y: number; dmg: number; won: boolean }
  | { e: "nutmeg"; by: number; to: number; x: number; y: number }
  | { e: "throw"; by: number; to: number }
  | { e: "hit"; to: number; x: number; y: number; dmg: number }
  | { e: "down"; id: number; side: Side; card: CardId; x: number; y: number }
  | { e: "pickup"; id: number; side: Side }
  | { e: "pass"; by: number; to: number }
  | { e: "shot"; by: number; side: Side; pow: number; x: number; y: number }
  | { e: "block"; by: number; x: number; y: number }
  | { e: "save"; side: Side; pow: number; x: number; held: boolean; nerve: number }
  | { e: "claim"; side: Side }
  | { e: "throwout"; side: Side }
  | { e: "goal"; side: Side; by: number; card: CardId | null; x: number }
  | { e: "wall"; x: number; y: number; v: number }
  | { e: "heal"; id: number; amount: number }
  | { e: "stun"; id: number; secs: number }
  | { e: "phase"; what: "kickoff" | "press" | "extra" | "triple" | "end" };

export interface Match {
  tick: number; t: number; phase: Phase; phaseT: number; extra: boolean; press: 1 | 2 | 3;
  units: Unit[]; ball: Ball; zones: Zone[]; shots: Shotlet[]; teams: [Team, Team];
  nextId: number; rng: number; winner: -1 | 0 | 1 | 2; ev: Ev[]; lastGoal: -1 | Side;
}

/* ── small sums ── */
const len = (x: number, y: number) => Math.sqrt(x * x + y * y);
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** Which way a side attacks. */
export const up = (side: Side) => (side === 0 ? 1 : -1);
const other = (s: Side): Side => (s === 0 ? 1 : 0);

export function rand(m: Match): number {
  // mulberry32: whole-number maths, the same everywhere.
  m.rng = (m.rng + 0x6d2b79f5) >>> 0;
  let t = m.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function newBall(x: number, y: number): Ball {
  return { x, y, z: 2.6, vx: 0, vy: 0, vz: 0, owner: 0, keeper: -1, hold: 0, kind: "loose", by: 0, side: -1, to: 0, pow: 0, ban: 0, banT: 0, rebound: 0, idle: 0 };
}

export interface Setup { seed: number; decks: [CardId[], CardId[]]; levels?: [number[], number[]] }

export function newMatch(o: Setup): Match {
  const m: Match = {
    tick: 0, t: 0, phase: "kickoff", phaseT: KICKOFF_PAUSE, extra: false, press: 1, units: [], ball: newBall(0, 0), zones: [], shots: [],
    teams: [] as unknown as [Team, Team], nextId: 1, rng: o.seed >>> 0, winner: -1, ev: [], lastGoal: -1,
  };
  m.teams = [0, 1].map((k) => {
    const deck = o.decks[k].slice(0, DECK_SIZE);
    const levels = o.levels?.[k] ?? deck.map(() => 1);
    const order = [...deck];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand(m) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    // Never open on four tactics: someone has to go and get the ball.
    const cheap = order.findIndex((c) => CARDS[c].stats.kind === "player" && CARDS[c].cost <= 4);
    if (cheap > 3) [order[0], order[cheap]] = [order[cheap], order[0]];
    return { deck, levels: deck.map((_, i) => levels[i] ?? 1), hand: order.slice(0, 4), next: order.slice(4), tempo: TEMPO_START, nerve: NERVE, goals: 0, kx: 0, dive: 0, line: 0, lineT: 0, saves: 0, shots: 0, spent: 0, cardsPlayed: 0 };
  }) as [Team, Team];
  return m;
}

const levelOf = (t: Team, c: CardId) => t.levels[t.deck.indexOf(c)] ?? 1;
export const unitById = (m: Match, id: number) => { for (const u of m.units) if (u.id === id) return u; return undefined; };
export const carrier = (m: Match) => (m.ball.owner ? unitById(m, m.ball.owner) : undefined);

/** How far up the pitch a side may bring players on (0 = halfway), in its own direction. */
export function lineOf(m: Match, side: Side): number { return m.teams[side].line; }

/** May this card go here? Tactics go anywhere in the cage. */
export function canPlace(m: Match, side: Side, card: CardId, x: number, y: number): boolean {
  if (x < -HALF_W || x > HALF_W || y < -HALF_L || y > HALF_L) return false;
  if (CARDS[card].stats.kind === "tactic") return true;
  const py = y * up(side);
  return py <= lineOf(m, side) - 0.25 && py >= -HALF_L + 1.6;
}
/** The nearest spot this card is allowed on. */
export function snapPlace(m: Match, side: Side, card: CardId, x: number, y: number): { x: number; y: number } {
  const tactic = CARDS[card].stats.kind === "tactic";
  const nx = clamp(x, -HALF_W + 0.6, HALF_W - 0.6);
  if (tactic) return { x: nx, y: clamp(y, -HALF_L + 0.4, HALF_L - 0.4) };
  return { x: nx, y: clamp(y * up(side), -HALF_L + 1.7, lineOf(m, side) - 0.3) * up(side) };
}

/** Plays a card if the side has it, can pay for it and may put it there. */
export function play(m: Match, o: Order): boolean {
  if (m.phase !== "play" && !(m.phase === "kickoff" && m.phaseT < 1.2)) return false;
  const t = m.teams[o.side];
  const slot = t.hand.indexOf(o.card);
  const card = CARDS[o.card];
  if (slot < 0 || !card || t.tempo + 1e-6 < card.cost || !canPlace(m, o.side, o.card, o.x, o.y)) return false;
  t.tempo -= card.cost; t.spent += card.cost; t.cardsPlayed++;
  const drawn = t.next.shift();
  if (drawn) { t.hand[slot] = drawn; t.next.push(o.card); }
  const lv = levelMult(levelOf(t, o.card));
  if (card.stats.kind === "player") bringOn(m, o, card.stats, lv, levelOf(t, o.card));
  else tactic(m, o, card.stats, lv);
  return true;
}

function bringOn(m: Match, o: Order, s: PlayerStats, lv: number, level: number) {
  const d = up(o.side);
  // Where each one of a group stands: twins split wide, dummies in a wall, kids in a triangle.
  const spots: [number, number][] = s.count === 1 ? [[0, 0]]
    : o.card === "twins" ? [[-3.2, 0], [3.2, 0]]
    : o.card === "dummies" ? [[-1.15, 0], [0, 0], [1.15, 0]]
    : [[0, 0.75], [-0.8, -0.5], [0.8, -0.5]];
  for (let i = 0; i < s.count; i++) {
    const x = clamp(o.x + spots[i][0], -HALF_W + s.radius, HALF_W - s.radius);
    const y = clamp(o.y + spots[i][1] * d, -HALF_L + 1.6, HALF_L - 1.6);
    const u: Unit = {
      id: m.nextId++, side: o.side, card: o.card, s, level, x, y, fx: 0, fy: d, v: 0,
      hp: s.hp * lv, maxHp: s.hp * lv, dmg: s.dmg * lv, shot: s.shot * lv,
      deploy: DEPLOY_SECS + i * 0.1, cd: 0, wind: 0, act: "", actX: 0, actY: 0, actId: 0,
      stun: 0, slow: 0, drive: 0, kx: 0, ky: 0, grip: s.control, dodge: s.dodge ?? 0, life: s.life ?? 0, think: 0, lane: x, mate: 0, carry: 0,
    };
    m.units.push(u);
    m.ev.push({ e: "deploy", id: u.id, side: o.side, card: o.card, x, y });
  }
}

function drop(m: Match, vx: number, vy: number, banId: number, vz = 2.4) {
  const b = m.ball;
  b.owner = 0; b.kind = "loose"; b.vx = vx; b.vy = vy; b.vz = vz; b.z = 0.3; b.ban = banId; b.banT = 0.55; b.to = 0; b.idle = 0; b.rebound = 0;
}

function hurt(m: Match, u: Unit, dmg: number) { u.hp -= dmg; if (u.hp < 0) u.hp = 0; }

function tactic(m: Match, o: Order, s: TacticStats, lv: number) {
  m.ev.push({ e: "tactic", side: o.side, card: o.card, x: o.x, y: o.y, r: s.radius });
  const b = m.ball;
  const near = (u: Unit) => len(u.x - o.x, u.y - o.y) <= s.radius + u.s.radius * 0.5;
  if (s.effect === "hoof") {
    const c = carrier(m);
    if (b.keeper >= 0 && b.keeper !== o.side) return;
    if (c && c.side !== o.side) return;
    if (b.kind === "shot" && b.side !== o.side) return;
    const dx = o.x - b.x, dy = o.y - b.y, d = len(dx, dy) || 1;
    // A flight long enough to clear heads, landing on the spot.
    const T = clamp(d / 13, 0.55, 1.5);
    b.owner = 0; b.keeper = -1; b.kind = "pass"; b.side = o.side; b.by = c ? c.id : 0; b.to = 0; b.ban = c ? c.id : 0; b.banT = 0.3; b.idle = 0;
    b.vx = dx / T; b.vy = dy / T; b.z = Math.max(b.z, 0.3); b.vz = 0.5 * GRAV * T - b.z / T;
    m.ev.push({ e: "pass", by: c ? c.id : 0, to: 0 });
  } else if (s.effect === "booking") {
    let best: Unit | undefined, bd = 1e9;
    for (const u of m.units) {
      if (u.side === o.side || u.s.role === "static") continue;
      const d = len(u.x - o.x, u.y - o.y) - (m.ball.owner === u.id ? 1.5 : 0);
      if (len(u.x - o.x, u.y - o.y) <= s.radius + 0.6 && d < bd) { bd = d; best = u; }
    }
    if (best) {
      const secs = s.secs * (1 + (lv - 1) * 0.6);
      best.stun = Math.max(best.stun, secs); best.act = ""; best.wind = 0;
      if (b.owner === best.id) drop(m, (rand(m) - 0.5) * 3, -up(best.side) * 2.5, best.id);
      m.ev.push({ e: "stun", id: best.id, secs });
    }
  } else if (s.effect === "flare") {
    m.zones.push({ id: m.nextId++, side: o.side, x: o.x, y: o.y, r: s.radius, t: s.secs, secs: s.secs, amount: s.amount * lv });
  } else if (s.effect === "crunch") {
    for (const u of m.units) {
      if (u.side === o.side || !near(u)) continue;
      const dx = u.x - o.x, dy = u.y - o.y, d = len(dx, dy) || 1;
      hurt(m, u, s.amount * lv);
      m.ev.push({ e: "hit", to: u.id, x: u.x, y: u.y, dmg: s.amount * lv });
      if (u.s.role !== "static") { u.kx += (dx / d) * 7; u.ky += (dy / d) * 7; u.stun = Math.max(u.stun, 0.5); u.act = ""; u.wind = 0; }
      if (b.owner === u.id) drop(m, (rand(m) - 0.5) * 5, up(o.side) * 3.5, u.id);
    }
  } else if (s.effect === "roar") {
    for (const u of m.units) if (u.side === o.side && near(u)) u.drive = Math.max(u.drive, s.secs);
  } else if (s.effect === "bottles") {
    for (const u of m.units) if (u.side === o.side && near(u) && u.s.role !== "static") {
      const h = Math.min(u.maxHp - u.hp, s.amount * lv);
      u.hp += h; u.slow = 0;
      m.ev.push({ e: "heal", id: u.id, amount: h });
    }
  }
}

const GRAV = 16;
const isMan = (u: Unit) => u.s.role !== "static";
const ready = (u: Unit) => u.deploy <= 0 && u.stun <= 0 && u.hp > 0;

/** Attacking goal's distance for a unit, in metres. */
const toGoal = (u: Unit) => len(u.x - clamp(u.x, -GOAL_HALF, GOAL_HALF), HALF_L * up(u.side) - u.y);

/** The team-mate worth passing to, or none. `far` lets a keeper or playmaker look the whole pitch. */
function bestMate(m: Match, side: Side, x: number, y: number, selfId: number, minGain: number, far: number): Unit | undefined {
  let best: Unit | undefined, score = 0;
  for (const u of m.units) {
    if (u.side !== side || u.id === selfId || !isMan(u) || u.s.role === "decoy" || u.s.role === "support" || !ready(u)) continue;
    const gain = (u.y - y) * up(side), d = len(u.x - x, u.y - y);
    if (d < 2.5 || d > far || gain < minGain) continue;
    let press = 9;
    for (const v of m.units) if (v.side !== side && isMan(v) && v.hp > 0) press = Math.min(press, len(v.x - u.x, v.y - u.y));
    // Is somebody stood in the way?
    let cut = 0;
    const dx = (u.x - x) / d, dy = (u.y - y) / d;
    for (const v of m.units) if (v.side !== side && v.hp > 0) {
      const along = (v.x - x) * dx + (v.y - y) * dy;
      if (along > 0.8 && along < d - 0.8 && Math.abs((v.x - x) * dy - (v.y - y) * dx) < 0.8) cut++;
    }
    const s = gain * 1.1 + Math.min(press, 4) * 1.2 - cut * 2.5 - d * 0.12 + u.shot / 90 + (u.s.role === "poach" ? 2.5 : 0);
    if (s > score) { score = s; best = u; }
  }
  return best;
}

function kickTo(m: Match, u: Unit | null, side: Side, to: Unit, from: { x: number; y: number }) {
  const b = m.ball;
  const d0 = len(to.x - from.x, to.y - from.y);
  const T = clamp(d0 / 12.5, 0.3, 1.5);
  // Lead him a little.
  const tx = clamp(to.x + to.fx * to.v * T * 0.75, -HALF_W + 0.5, HALF_W - 0.5), ty = clamp(to.y + to.fy * to.v * T * 0.75, -HALF_L + 1, HALF_L - 1);
  b.owner = 0; b.keeper = -1; b.kind = "pass"; b.side = side; b.by = u ? u.id : 0; b.to = to.id; b.ban = u ? u.id : 0; b.banT = 0.35; b.idle = 0; b.rebound = 0;
  b.x = from.x; b.y = from.y; b.z = 0.25;
  b.vx = (tx - from.x) / T; b.vy = (ty - from.y) / T;
  b.vz = d0 > 6.5 ? 0.5 * GRAV * T : 1.1;
  m.ev.push({ e: "pass", by: u ? u.id : 0, to: to.id });
}

function shoot(m: Match, u: Unit) {
  const b = m.ball, gy = HALF_L * up(u.side), k = m.teams[other(u.side)].kx;
  // Away from the keeper, inside the post.
  const side = k > u.x * 0.25 ? -1 : 1;
  const aim = side * (GOAL_HALF - 0.45 - rand(m) * 0.9);
  const dx = aim - u.x, dy = gy - u.y, d = len(dx, dy) || 1;
  const sp = 19;
  const close = clamp(1.3 - (d / 13) * 0.5, 0.8, 1.3);
  const reb = b.rebound > 0 && u.s.role === "poach" ? 2 : 1;
  b.owner = 0; b.kind = "shot"; b.side = u.side; b.by = u.id; b.to = 0; b.ban = u.id; b.banT = 0.5; b.idle = 0;
  b.pow = u.shot * close * reb * (u.drive > 0 ? 1.15 : 1);
  b.x = u.x + (dx / d) * 0.5; b.y = u.y + (dy / d) * 0.5; b.z = 0.25;
  b.vx = (dx / d) * sp; b.vy = (dy / d) * sp;
  const T = d / sp; b.vz = (0.5 + rand(m) * 1.1) / Math.max(T, 0.15) * 0.8 + 0.5 * GRAV * T * 0.9; b.vz = Math.min(b.vz, 7);
  b.rebound = 0;
  m.teams[u.side].shots++;
  m.ev.push({ e: "shot", by: u.id, side: u.side, pow: b.pow, x: u.x, y: u.y });
}

function goal(m: Match, side: Side) {
  const b = m.ball, u = unitById(m, b.by);
  const T = m.teams[side];
  T.goals++; m.lastGoal = side;
  m.ev.push({ e: "goal", side, by: b.by, card: u ? u.card : null, x: b.x });
  m.phase = "goal"; m.phaseT = GOAL_PAUSE;
  b.kind = "loose"; b.owner = 0; b.vx *= 0.12; b.vy *= 0.12;
}

function finish(m: Match) {
  const [a, b] = m.teams;
  m.phase = "over";
  m.winner = a.goals !== b.goals ? (a.goals > b.goals ? 0 : 1) : Math.abs(a.nerve - b.nerve) < 1 ? 2 : a.nerve > b.nerve ? 0 : 1;
  m.ev.push({ e: "phase", what: "end" });
}

function kickoff(m: Match, to: Side | -1) {
  for (const t of m.teams) { t.line = 0; t.lineT = 0; t.kx = 0; t.dive = 0; }
  m.units = []; m.zones = []; m.shots = [];
  // The side that let one in gets the ball dropped in their half.
  m.ball = newBall(0, to < 0 ? 0 : -up(to as Side) * 4);
  m.phase = "kickoff"; m.phaseT = 1.6;
}

/** One step. Orders are played first, in the order given. Returns what happened (m.ev). */
export function step(m: Match, orders: readonly Order[] = []): Ev[] {
  m.ev = [];
  if (m.phase === "over") return m.ev;
  m.tick++;
  for (const o of orders) play(m, o);
  if (m.phase === "kickoff") {
    const was = m.phaseT; m.phaseT -= DT;
    fallBall(m);
    if (m.phaseT < 1.2) { tempo(m); deployTimers(m); }
    if (was > 0 && m.phaseT <= 0) { m.phase = "play"; m.ev.push({ e: "phase", what: "kickoff" }); }
    return m.ev;
  }
  if (m.phase === "goal") {
    m.phaseT -= DT;
    moveBall(m, true);
    if (m.phaseT <= 0) {
      const scored = m.lastGoal as Side, let1 = other(scored);
      if (m.teams[scored].goals >= GOALS_TO_WIN || m.extra) finish(m);
      else {
        m.teams[let1].nerve = NERVE;
        // Conceding fires a team up a little.
        m.teams[let1].tempo = Math.min(TEMPO_MAX, m.teams[let1].tempo + 2);
        kickoff(m, let1);
      }
    }
    return m.ev;
  }

  m.t += DT;
  clock(m);
  if ((m.phase as Phase) === "over") return m.ev;
  tempo(m);
  lines(m);
  zones(m);
  for (const u of m.units) timers(m, u);
  auras(m);
  for (const u of m.units) if (ready(u)) decide(m, u);
  collide(m);
  shotlets(m);
  moveBall(m, false);
  keepers(m);
  spent(m);
  return m.ev;
}

function clock(m: Match) {
  if (!m.extra) {
    if (m.press === 1 && m.t >= PRESS_AT) { m.press = 2; m.ev.push({ e: "phase", what: "press" }); }
    if (m.t >= REGULAR) {
      if (m.teams[0].goals !== m.teams[1].goals) finish(m);
      else { m.extra = true; m.t = 0; m.press = 2; m.ev.push({ e: "phase", what: "extra" }); }
    }
  } else {
    if (m.press === 2 && m.t >= EXTRA_TRIPLE_AT) { m.press = 3; m.ev.push({ e: "phase", what: "triple" }); }
    if (m.t >= EXTRA) finish(m);
  }
}
function tempo(m: Match) { for (const t of m.teams) t.tempo = Math.min(TEMPO_MAX, t.tempo + (DT / TEMPO_SECS) * m.press); }

function lines(m: Match) {
  const c = carrier(m);
  for (const s of [0, 1] as Side[]) {
    const t = m.teams[s];
    if (c && c.side === s) {
      const p = clamp(c.y * up(s) - 1, 0, LINE_MAX);
      if (p >= t.line) t.line = p; else t.line = Math.max(p, t.line - 6 * DT);
      t.lineT = 1.6;
    } else if (t.lineT > 0) t.lineT -= DT;
    else t.line = Math.max(0, t.line - 9 * DT);
  }
}

function zones(m: Match) {
  for (const z of m.zones) {
    z.t -= DT;
    for (const u of m.units) if (u.side !== z.side && len(u.x - z.x, u.y - z.y) < z.r + u.s.radius * 0.5) { u.slow = Math.max(u.slow, 0.25); hurt(m, u, z.amount * DT); }
  }
  m.zones = m.zones.filter((z) => z.t > 0);
}

function deployTimers(m: Match) { for (const u of m.units) timers(m, u); }
function timers(m: Match, u: Unit) {
  if (u.deploy > 0) { u.deploy -= DT; if (u.deploy <= 0) m.ev.push({ e: "land", id: u.id }); return; }
  if (u.stun > 0) u.stun -= DT;
  if (u.slow > 0) u.slow -= DT;
  if (u.drive > 0) u.drive -= DT;
  if (u.cd > 0) u.cd -= DT * (u.drive > 0 ? 1.35 : 1) * (u.slow > 0 ? 0.6 : 1);
  if (u.think > 0) u.think -= DT;
  if (u.life > 0) { u.life -= DT; u.hp -= (u.maxHp / (u.s.life as number)) * DT * (u.s.role === "static" ? 1 : 0.35); if (u.life <= 0) u.hp = 0; }
  u.v = 0;
}
function auras(m: Match) {
  for (const a of m.units) {
    if (!a.s.aura || !ready(a)) continue;
    for (const u of m.units) {
      if (u.side !== a.side || !isMan(u) || u.hp <= 0 || (u.id === a.id && a.s.aura === "drive")) continue;
      if (len(u.x - a.x, u.y - a.y) > (a.s.auraR as number)) continue;
      if (a.s.aura === "drive") u.drive = Math.max(u.drive, 0.12);
      else if (u.hp < u.maxHp && m.tick % HZ === a.id % HZ) {
        const h = Math.min(u.maxHp - u.hp, 72 * levelMult(a.level) * (u.id === a.id ? 0.4 : 1));
        u.hp += h; m.ev.push({ e: "heal", id: u.id, amount: h });
      }
    }
  }
}

/* ── A player's mind ── */
function go(m: Match, u: Unit, tx: number, ty: number, pace = 1) {
  const dx = tx - u.x, dy = ty - u.y, d = len(dx, dy);
  if (d < 0.08) return;
  let sp = u.s.speed * pace * (u.drive > 0 ? 1.3 : 1) * (u.slow > 0 ? 0.55 : 1);
  if (m.ball.owner === u.id) sp *= 0.86;
  const st = Math.min(d, sp * DT);
  let nx = dx / d, ny = dy / d;
  // Round the back of whoever is stood in the way (dummies, a scrum).
  for (const v of m.units) {
    if (v.id === u.id || v.hp <= 0 || v.id === u.actId) continue;
    const ox = v.x - u.x, oy = v.y - u.y, od = len(ox, oy), gap = u.s.radius + v.s.radius + 0.5;
    if (od > gap || od < 0.01) continue;
    const along = ox * nx + oy * ny;
    if (along <= 0) continue;
    const turn = ox * ny - oy * nx >= 0 ? 1 : -1;
    const k = (1 - od / gap) * (v.s.role === "static" ? 2.4 : 0.9);
    // `turn` says which side of my path he is on; lean the other way.
    const px = ny, py = -nx;
    nx -= px * turn * k; ny -= py * turn * k;
  }
  const n = len(nx, ny) || 1; nx /= n; ny /= n;
  u.x += nx * st; u.y += ny * st;
  // Turn smoothly.
  u.fx = u.fx * 0.7 + nx * 0.3; u.fy = u.fy * 0.7 + ny * 0.3;
  const f = len(u.fx, u.fy) || 1; u.fx /= f; u.fy /= f;
  u.v = st / DT;
}
function face(u: Unit, x: number, y: number) {
  const dx = x - u.x, dy = y - u.y, d = len(dx, dy) || 1;
  u.fx = u.fx * 0.5 + (dx / d) * 0.5; u.fy = u.fy * 0.5 + (dy / d) * 0.5;
  const f = len(u.fx, u.fy) || 1; u.fx /= f; u.fy /= f;
}
function nearestRival(m: Match, u: Unit, within: number, ok?: (v: Unit) => boolean): Unit | undefined {
  let best: Unit | undefined, bd = within;
  for (const v of m.units) {
    if (v.side === u.side || v.hp <= 0 || v.deploy > 0.2 || (ok && !ok(v))) continue;
    // Everyone goes for the pitch invader.
    const d = len(v.x - u.x, v.y - u.y) - v.s.radius - u.s.radius - (v.s.role === "decoy" ? 3 : 0);
    if (d < bd) { bd = d; best = v; }
  }
  return best;
}

/** How many of a side are nearer the ball than this one. */
function rank(m: Match, u: Unit): number {
  const b = m.ball, d = len(u.x - b.x, u.y - b.y); let n = 0;
  for (const v of m.units) if (v.side === u.side && v.id !== u.id && isMan(v) && v.s.role !== "decoy" && ready(v) && v.s.role !== "support") { const e = len(v.x - b.x, v.y - b.y); if (e < d || (e === d && v.id < u.id)) n++; }
  return n;
}

function hitAt(m: Match, u: Unit, v: Unit) {
  if (u.cd > 0 || u.act) return;
  u.act = u.s.role === "ranged" || u.s.role === "static" ? "throw" : "tackle";
  u.wind = u.act === "throw" ? 0.25 : 0.22; u.actId = v.id; u.actX = v.x; u.actY = v.y; u.cd = u.s.rate;
}

function decide(m: Match, u: Unit) {
  const d = up(u.side), b = m.ball, c = carrier(m), has = b.owner === u.id;
  if (u.act) { windup(m, u); return; }
  const s = u.s;

  if (s.role === "static") {
    if (s.dmg > 0) { const v = nearestRival(m, u, s.reach); if (v) { face(u, v.x, v.y); hitAt(m, u, v); } }
    return;
  }
  if (s.role === "decoy") {
    // Laps of the pitch.
    if (u.think <= 0) { u.think = 1.3 + rand(m); u.lane = (rand(m) - 0.5) * 2 * (HALF_W - 1.5); u.carry = (rand(m) * 1.3 - 0.35) * 11; }
    go(m, u, u.lane, u.carry * d); return;
  }

  if (has) { onBall(m, u); return; }
  u.carry = 0;

  // A pass on its way to me: go and meet it.
  if (b.kind === "pass" && b.to === u.id) { go(m, u, b.x + b.vx * 0.35, b.y + b.vy * 0.35); return; }

  const loose = !b.owner && b.keeper < 0 && b.kind !== "shot";
  const bd = len(b.x - u.x, b.y - u.y);
  const leadX = b.x + b.vx * Math.min(0.5, bd / 9), leadY = b.y + b.vy * Math.min(0.5, bd / 9);

  if (s.role === "support") {
    let w: Unit | undefined, worst = 1.01;
    for (const v of m.units) if (v.side === u.side && v.id !== u.id && isMan(v) && v.hp > 0 && v.s.role !== "decoy") {
      const f = v.hp / v.maxHp + len(v.x - u.x, v.y - u.y) * 0.02 - (b.owner === v.id ? 0.15 : 0);
      if (f < worst + 0.4 && (!w || f < worst)) { worst = f; w = v; }
    }
    if (loose && bd < 2.5) go(m, u, leadX, leadY);
    else if (w) { if (len(w.x - u.x, w.y - u.y) > 1.6) go(m, u, w.x, w.y - d * 1.2); else face(u, w.x, w.y); }
    else go(m, u, u.lane * 0.6, -6 * d, 0.7);
    return;
  }

  const r = rank(m, u);
  const press = s.role === "defend" ? 1.6 : 1;

  if (loose) {
    const chase = r === 0 || bd < (s.role === "defend" ? 5 : s.role === "poach" ? 7 : 6.5) || (r === 1 && bd < 10);
    if (chase && !(s.role === "poach" && b.y * d < -4 && r > 0)) { go(m, u, leadX, leadY); return; }
  }

  // Rivals to fight for the ball or for space.
  if (c && c.side !== u.side) {
    const cd = len(c.x - u.x, c.y - u.y) - c.s.radius - s.radius;
    const mine = c.y * d < 1.5; // he is in our half
    const want = s.role === "poach" ? cd < 3.5 : s.role === "defend" ? cd < 7 * press || mine : cd < 7.5 || r <= 1 || mine;
    if (want) {
      if (cd <= s.reach) { face(u, c.x, c.y); if (u.cd > 0 && s.role !== "ranged") go(m, u, c.x - d * 0, c.y, 0.7); hitAt(m, u, c); return; }
      // Get goal side of him, don't trail behind.
      const ahead = s.role === "ranged" ? 0 : clamp(cd * 0.35, 0, 2.2);
      go(m, u, c.x + c.fx * ahead, c.y + c.fy * ahead); return;
    }
  }
  const scrap = nearestRival(m, u, s.role === "ranged" ? s.reach : s.role === "poach" ? 0.7 : 2.7, (v) => s.role !== "defend" || v.y * d < 5);
  if (scrap) {
    const sd = len(scrap.x - u.x, scrap.y - u.y) - scrap.s.radius - s.radius;
    // Attackers whose side has the ball keep running unless someone is right on them.
    const busy = c && c.side === u.side && s.role === "attack" && sd > 0.9 && scrap.s.role !== "static";
    if (!busy) {
      if (sd <= s.reach) { face(u, scrap.x, scrap.y); hitAt(m, u, scrap); if (u.act || s.role !== "ranged") return; }
      else { go(m, u, scrap.x, scrap.y); return; }
    }
  }

  // Off the ball.
  if (s.role === "poach") { go(m, u, clamp(b.x * 0.35 + u.lane * 0.25, -3.5, 3.5), (HALF_L - 4.2) * d); return; }
  if (s.role === "defend") {
    const mineBall = c && c.side === u.side;
    go(m, u, clamp(b.x * 0.55 + u.lane * 0.2, -6, 6), (mineBall ? clamp(b.y * d - 6, -8, 2) : clamp(b.y * d * 0.4 - 7.5, -11, -4.5)) * d, 0.85); return;
  }
  if (c && c.side === u.side) {
    // Make a run: ahead of the ball, in my own lane, never on top of the carrier.
    const wide = Math.abs(u.lane - c.x) < 2.5 ? clamp(c.x + (u.lane >= c.x ? 4 : -4), -7.5, 7.5) : u.lane;
    const deep = s.role === "ranged" ? clamp(c.y * d - 4, -9, 7) : clamp(c.y * d + 4, -6, HALF_L - 3.4);
    go(m, u, wide, deep * d); return;
  }
  // Their keeper or nobody has it: shape up.
  const hold = s.role === "ranged" ? -5 : clamp(b.y * d * 0.5, -6, 5);
  go(m, u, u.lane * 0.7 + b.x * 0.3, hold * d, 0.85);
}

function onBall(m: Match, u: Unit) {
  const d = up(u.side), s = u.s, g = toGoal(u);
  u.carry += DT;
  const inFront = u.y * d < HALF_L - 0.8;
  // Shoot: in range, or as soon as he is told (the Screamer) from anywhere near.
  if (s.shot > 0 && g <= s.shotRange && inFront && (Math.abs(u.x) < 7 || g < 4) && u.carry > 0.18) {
    u.act = "shoot"; u.wind = s.role === "poach" ? 0.2 : 0.5; return;
  }
  let near = 9;
  for (const v of m.units) if (v.side !== u.side && isMan(v) && ready(v)) near = Math.min(near, len(v.x - u.x, v.y - u.y) - v.s.radius - s.radius);
  if (u.think <= 0 && u.carry > 0.35) {
    u.think = 0.35;
    const pressed = near < 1.7;
    const hope = s.role === "defend" || s.role === "support" ? 1 : pressed ? Math.min(1, s.pass * 1.5) : s.pass * 0.7;
    if (rand(m) < hope) {
      const mate = bestMate(m, u.side, u.x, u.y, u.id, s.role === "defend" ? 1 : pressed ? -2 : 2, s.pass > 0.9 ? 22 : 13);
      if (mate) { u.act = "pass"; u.wind = 0.2; u.actId = mate.id; return; }
    }
  }
  // Drive at goal, easing round the nearest rival.
  const late = clamp((u.y * d + 4) / 14, 0, 1);
  let tx = u.lane * (1 - late) + clamp(u.x, -2.2, 2.2) * late; const ty = (HALF_L - 1.4) * d;
  if (near < 3.2) {
    for (const v of m.units) if (v.side !== u.side && v.hp > 0) {
      const ox = v.x - u.x, oy = (v.y - u.y) * d;
      if (oy > -0.4 && oy < 3 && Math.abs(ox) < 1.7) tx += (ox > 0 || (ox === 0 && u.id % 2 === 0) ? -1 : 1) * (s.dodge ? 5 : 2.6);
    }
  }
  go(m, u, clamp(tx, -HALF_W + 0.8, HALF_W - 0.8), Math.abs(tx - u.x) > 2 ? u.y + 4 * d : ty);
}

function windup(m: Match, u: Unit) {
  u.wind -= DT;
  const b = m.ball;
  if (u.act === "tackle" || u.act === "throw") {
    const v = unitById(m, u.actId);
    if (v) face(u, v.x, v.y);
    if (u.act === "tackle" && v) go(m, u, v.x, v.y, 0.9);
    if (u.wind > 0) return;
    const kind = u.act; u.act = "";
    if (!v || v.hp <= 0) return;
    if (kind === "throw") { m.shots.push({ id: m.nextId++, side: u.side, x: u.x, y: u.y, tx: v.x, ty: v.y, to: v.id, dmg: u.dmg, from: u.id }); m.ev.push({ e: "throw", by: u.id, to: v.id }); return; }
    if (len(v.x - u.x, v.y - u.y) - v.s.radius - u.s.radius > u.s.reach + 0.6) return;
    strike(m, u, v);
    return;
  }
  if (b.owner !== u.id) { u.act = ""; return; }
  if (u.act === "shoot") { face(u, 0, HALF_L * up(u.side)); if (u.wind <= 0) { u.act = ""; shoot(m, u); } return; }
  const to = unitById(m, u.actId);
  if (to) face(u, to.x, to.y);
  if (u.wind <= 0) { u.act = ""; if (to && to.hp > 0) kickTo(m, u, u.side, to, u); }
}

function strike(m: Match, u: Unit, v: Unit) {
  const b = m.ball, has = b.owner === v.id;
  if (v.dodge > 0 && isMan(u)) {
    v.dodge--; u.stun = Math.max(u.stun, 1.1); u.act = "";
    m.ev.push({ e: "nutmeg", by: v.id, to: u.id, x: u.x, y: u.y }); return;
  }
  const dmg = u.dmg * (u.drive > 0 ? 1.25 : 1);
  hurt(m, v, dmg);
  let won = false;
  if (has) { v.grip -= 1; if (v.grip <= 0 || v.hp <= 0) { won = true; pop(m, u, v); } }
  if (isMan(v) && v.s.radius < u.s.radius + 0.12) { const dx = v.x - u.x, dy = v.y - u.y, d = len(dx, dy) || 1; v.kx += (dx / d) * 1.6; v.ky += (dy / d) * 1.6; }
  m.ev.push({ e: "tackle", by: u.id, to: v.id, x: (u.x + v.x) / 2, y: (u.y + v.y) / 2, dmg, won });
}
function pop(m: Match, u: Unit, v: Unit) {
  // Runs loose the tackler's way, more or less.
  drop(m, u.fx * 1.5 + (rand(m) - 0.5) * 4, up(u.side) * (1.5 + rand(m) * 2.5), v.id);
}

function collide(m: Match) {
  const U = m.units;
  for (const u of U) {
    if (u.kx || u.ky) { u.x += u.kx * DT; u.y += u.ky * DT; u.kx *= 0.82; u.ky *= 0.82; if (Math.abs(u.kx) + Math.abs(u.ky) < 0.05) { u.kx = 0; u.ky = 0; } }
  }
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    const a = U[i], b = U[j]; if (a.hp <= 0 || b.hp <= 0 || a.deploy > 0.5 || b.deploy > 0.5) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = len(dx, dy), R = a.s.radius + b.s.radius;
    if (d >= R) continue;
    const nx = d > 0.001 ? dx / d : i % 2 ? 1 : -1, ny = d > 0.001 ? dy / d : 0, over = (R - d) * 0.6;
    const ma = a.s.role === "static" ? 1e4 : a.maxHp, mb = b.s.role === "static" ? 1e4 : b.maxHp, k = mb / (ma + mb);
    a.x -= nx * over * k; a.y -= ny * over * k; b.x += nx * over * (1 - k); b.y += ny * over * (1 - k);
  }
  for (const u of U) { u.x = clamp(u.x, -HALF_W + u.s.radius, HALF_W - u.s.radius); u.y = clamp(u.y, -HALF_L + 0.9 + u.s.radius * 0.3, HALF_L - 0.9 - u.s.radius * 0.3); }
}

function shotlets(m: Match) {
  for (const s of m.shots) {
    const v = unitById(m, s.to); if (v) { s.tx = v.x; s.ty = v.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = len(dx, dy), st = 14 * DT;
    if (d <= st + 0.3) {
      s.to = -1;
      if (v && v.hp > 0) {
        hurt(m, v, s.dmg); m.ev.push({ e: "hit", to: v.id, x: v.x, y: v.y, dmg: s.dmg });
        if (m.ball.owner === v.id) { v.grip -= 0.6; if (v.grip <= 0) { drop(m, (dx / (d || 1)) * 3, (dy / (d || 1)) * 3, v.id); } }
      }
    } else { s.x += (dx / d) * st; s.y += (dy / d) * st; }
  }
  m.shots = m.shots.filter((s) => s.to !== -1);
}

function fallBall(m: Match) { const b = m.ball; b.vz -= GRAV * DT; b.z += b.vz * DT; if (b.z < 0) { b.z = 0; b.vz = b.vz < -2 ? -b.vz * 0.55 : 0; } }

function take(m: Match, u: Unit) {
  const b = m.ball;
  // A ball that ran off the keeper is a rebound for a second.
  const reb = b.rebound;
  b.owner = u.id; b.kind = "held"; b.vx = b.vy = b.vz = 0; b.z = 0; b.to = 0; b.idle = 0; b.side = u.side; b.rebound = reb;
  u.grip = u.s.control; u.carry = 0; u.think = 0.3;
  u.lane = Math.abs(u.lane) > 1 && Math.abs(u.lane - u.x) < 5 ? u.lane : u.x;
  m.ev.push({ e: "pickup", id: u.id, side: u.side });
}

function moveBall(m: Match, dead: boolean) {
  const b = m.ball;
  if (b.banT > 0) b.banT -= DT;
  if (b.rebound > 0) b.rebound -= DT;
  if (b.owner) {
    const u = unitById(m, b.owner);
    if (!u || u.hp <= 0) { drop(m, (rand(m) - 0.5) * 3, (rand(m) - 0.5) * 3, 0); return; }
    b.x = clamp(u.x + u.fx * (u.s.radius + 0.22), -HALF_W + 0.2, HALF_W - 0.2); b.y = clamp(u.y + u.fy * (u.s.radius + 0.22), -HALF_L + 0.2, HALF_L - 0.2); b.z = 0; return;
  }
  if (b.keeper >= 0) return;
  const steps = b.kind === "shot" ? 3 : 1, dt = DT / steps;
  for (let k = 0; k < steps; k++) {
    b.vz -= GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z < 0) { b.z = 0; b.vz = b.vz < -2 ? -b.vz * 0.5 : 0; if (b.kind === "pass" && b.vz === 0) b.kind = "loose"; }
    if (b.kind !== "shot" && b.z < 0.05) { const f = 1 - 1.5 * dt; b.vx *= f; b.vy *= f; }
    // The cage.
    if (b.x < -HALF_W + 0.2 || b.x > HALF_W - 0.2) { m.ev.push({ e: "wall", x: b.x, y: b.y, v: Math.abs(b.vx) }); b.x = clamp(b.x, -HALF_W + 0.2, HALF_W - 0.2); b.vx = -b.vx * 0.65; if (b.kind === "pass") b.kind = "loose"; }
    const inGoal = Math.abs(b.x) < GOAL_HALF && b.z < 2.4;
    if (dead) { if (Math.abs(b.y) > HALF_L + 1.1) { b.y = clamp(b.y, -HALF_L - 1.1, HALF_L + 1.1); b.vy = -b.vy * 0.2; } continue; }
    if (b.kind === "shot") {
      const s = b.side as Side, gy = up(s);
      // Bodies in the way.
      for (const u of m.units) {
        if (u.side === s || u.hp <= 0 || u.deploy > 0.2 || b.z > 1.5 || (b.ban === u.id && b.banT > 0)) continue;
        if (len(u.x - b.x, u.y - b.y) > u.s.radius + 0.22) continue;
        const p = u.s.role === "static" ? 1 : u.s.role === "defend" ? 0.5 : 0.28;
        if (rand(m) < p) {
          m.ev.push({ e: "block", by: u.id, x: b.x, y: b.y });
          hurt(m, u, b.pow * 0.35);
          b.kind = "loose"; b.vx = (rand(m) - 0.5) * 7; b.vy = -gy * (2.5 + rand(m) * 3); b.vz = 3; b.ban = 0; b.banT = 0; return;
        }
        b.ban = u.id; b.banT = 0.2;
      }
      if (b.y * gy >= HALF_L - 0.95) { saveOrGoal(m, s); return; }
    } else if (b.y < -HALF_L + 0.2 || b.y > HALF_L - 0.2) {
      if (!inGoal || Math.abs(b.vy) > 0.5) m.ev.push({ e: "wall", x: b.x, y: b.y, v: Math.abs(b.vy) });
      b.y = clamp(b.y, -HALF_L + 0.2, HALF_L - 0.2); b.vy = -b.vy * 0.6; if (b.kind === "pass") b.kind = "loose";
    }
  }
  if (dead) return;
  // Who gets there first.
  if (b.z < 1.3 && b.kind !== "shot") {
    let best: Unit | undefined, bd = 1e9;
    for (const u of m.units) {
      if (!isMan(u) || u.s.role === "decoy" || !ready(u) || (b.ban === u.id && b.banT > 0)) continue;
      const reach = u.s.radius + (b.to === u.id ? 0.75 : b.kind === "pass" && b.side !== u.side ? 0.2 : 0.42);
      const d = len(u.x - b.x, u.y - b.y) - reach;
      if (d <= 0 && d < bd) { bd = d; best = u; }
    }
    if (best) { take(m, best); return; }
  }
  b.idle = b.kind === "loose" && len(b.vx, b.vy) < 0.4 ? b.idle + DT : 0;
}

function saveOrGoal(m: Match, by: Side) {
  const b = m.ball, k = other(by), t = m.teams[k];
  t.nerve -= b.pow; t.kx = clamp(b.x, -GOAL_HALF + 0.4, GOAL_HALF - 0.4); t.dive = 0.7;
  if (t.nerve <= 0) { t.nerve = 0; goal(m, by); return; }
  t.saves++;
  // Tame ones he holds, and his side break; only a real strike gets pushed out.
  const held = b.pow < 200;
  m.ev.push({ e: "save", side: k, pow: b.pow, x: b.x, held, nerve: t.nerve });
  if (held) { grab(m, k); return; }
  // Pushed out: back into the box, up for grabs.
  b.kind = "loose"; b.side = -1; b.rebound = 1.6; b.ban = 0; b.banT = 0;
  b.vx = (rand(m) - 0.5) * 11; b.vy = -up(by) * (4 + rand(m) * 6); b.vz = 4.5 + rand(m) * 2.5; b.z = 0.8;
  b.y = (HALF_L - 1) * up(by);
}
function grab(m: Match, k: Side) { const b = m.ball; b.keeper = k; b.owner = 0; b.kind = "held"; b.hold = 1.1; b.vx = b.vy = b.vz = 0; b.side = k; b.rebound = 0; }

function keepers(m: Match) {
  const b = m.ball;
  for (const k of [0, 1] as Side[]) {
    const t = m.teams[k], gy = -HALF_L * up(k);
    if (t.dive > 0) t.dive -= DT;
    else { const want = clamp(b.x * 0.42, -GOAL_HALF + 0.7, GOAL_HALF - 0.7); t.kx += clamp(want - t.kx, -3.2 * DT, 3.2 * DT); }
    // Comes and claims a ball that has stopped in his box with nobody near.
    if (b.keeper < 0 && !b.owner && b.kind === "loose" && b.z < 1 && b.rebound < 0.7) {
      const dy = Math.abs(b.y - gy);
      if (dy < 2.6 && Math.abs(b.x) < 4 && len(b.vx, b.vy) < 4.5) {
        let near = 9; for (const u of m.units) if (u.side !== k && isMan(u) && ready(u) && u.s.role !== "decoy") near = Math.min(near, len(u.x - b.x, u.y - b.y));
        if (near > 1.5) { t.kx = clamp(b.x, -GOAL_HALF, GOAL_HALF); grab(m, k); m.ev.push({ e: "claim", side: k }); }
      }
    }
    if (b.keeper === k) {
      b.x = t.kx; b.y = gy + up(k) * 0.9; b.z = 1.1; b.hold -= DT;
      if (b.hold <= 0) {
        const mate = bestMate(m, k, b.x, b.y, 0, 2, 19);
        m.ev.push({ e: "throwout", side: k });
        if (mate) kickTo(m, null, k, mate, { x: b.x, y: b.y });
        else {
          const tx = (rand(m) - 0.5) * 9, T = 1.15;
          b.keeper = -1; b.kind = "loose"; b.side = k; b.vx = (tx - b.x) / T; b.vy = (-3.5 * up(k) - b.y) / T; b.vz = 0.5 * GRAV * T; b.z = 0.6; b.ban = 0; b.banT = 0;
        }
      }
    }
  }
  // A dead ball in a corner nobody can get to rolls back to the middle.
  if (b.idle > 7) { b.vx = -b.x * 0.5; b.vy = -b.y * 0.5; b.vz = 3; b.idle = 0; }
}

function spent(m: Match) {
  let any = false;
  for (const u of m.units) if (u.hp <= 0) {
    any = true;
    if (m.ball.owner === u.id) drop(m, u.fx * 1.5, u.fy * 1.5, 0);
    m.ev.push({ e: "down", id: u.id, side: u.side, card: u.card, x: u.x, y: u.y });
  }
  if (any) m.units = m.units.filter((u) => u.hp > 0);
}

/** A short fingerprint of the whole match, for checking two devices agree. */
export function digest(m: Match): number {
  let h = 2166136261;
  const f = new Float64Array(1), i = new Uint32Array(f.buffer);
  const add = (n: number) => { f[0] = n + 0; h = Math.imul(h ^ i[0], 16777619); h = Math.imul(h ^ i[1], 16777619); };
  add(m.tick); add(m.rng); add(m.ball.x); add(m.ball.y); add(m.ball.z); add(m.ball.owner);
  for (const t of m.teams) { add(t.tempo); add(t.nerve); add(t.goals); add(t.line); }
  for (const u of m.units) { add(u.id); add(u.x); add(u.y); add(u.hp); }
  return h >>> 0;
}
