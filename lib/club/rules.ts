/**
 * THE RULES. No drawing, no clock of its own, no chance: every function is told the time, so the same
 * club + the same actions at the same times always end the same way. A server can run this file as it is.
 *
 * Time is whole milliseconds of GAME time (lib/club/clock.ts turns a phone's clock into it).
 */
import { AGAIN, BAG, CAPTAIN, CLUB_KITS, CLUB_NAMES, CUPS, DIVISIONS, MATCH, RISE, REFILL, THEIRS, VISIT, BASE_HOLDS, BUILDINGS, BUILDING_IDS, CLEAR, FOOT, HUT_TICKETS, LAND, LANDS, PLAYERS, PLAYER_IDS, REGROW, REST, STADIUM_WANTS, START, TICKET_SECS, TOP_STADIUM, type BuildingId, type ClearId, type Coin, type PlayerId, type Price } from "./data";
import { GOALS } from "./goals";
import { FOES, type Ground } from "./foes";
import { drillCost, MINE, topWork } from "./pitch/teams";
import { invade, play, type Outcome, type Send } from "./raid";

/**
 * A PLAYER'S CLUB MUST SURVIVE EVERY UPDATE. Adding or changing anything in Club: raise this by one and add the step
 * that turns the old shape into the new one to STEPS in saves.ts. tests/club/saves holds one real save of every version.
 */
export const SAVE_VERSION = 7;
export type Size = "short" | "long";
export interface Job { start: number; end: number }
export interface Baking extends Job { size: Size; pay: number }
export interface Building {
  id: number; type: BuildingId; x: number; y: number;
  /** 0 while it is going up for the first time. */
  level: number;
  /** Builders are taking it to the next level. */
  job?: Job;
  /** A building that fills by itself: what it held at `since`. */
  stock?: number; since?: number;
  /** A building that does jobs: the one it is on. */
  batch?: Baking;
  /** The training pitch: who is next. Each one starts when the one before ends. */
  queue?: { player: PlayerId; end: number }[];
}
export interface Obstacle { id: number; type: ClearId; x: number; y: number; job?: Job }
export interface Club {
  v: number; t: number; seed: number; nextId: number;
  cash: number; talent: number; tickets: number;
  buildings: Building[]; obstacles: Obstacle[];
  players: Record<PlayerId, number>;
  /** Goals whose reward has been taken. */
  claimed: string[];
  /** How many pieces of land you have bought (LANDS). */
  land: number;
  /** Things counted for goals. */
  tally: { cleared: number; cash: number; talent: number; moved: number };
  regrowAt: number;
  /** Men back from an away day, putting their feet up. */
  resting: { player: PlayerId; n: number; end: number }[];
  /** Best stars against each club on the ladder, by its number. */
  stars: Record<string, number>;
  /** What is left to take at clubs you have been to: how full they were, 0 to 1, and when. */
  purse: Record<string, { left: number; at: number }>;
  /** Who has been here while you were away, newest first, with all it takes to show it again. */
  visits: Visit[];
  /** Nobody comes before this. */
  nextVisit: number;
  /** Clubs you owe one: going back to them pays in full. */
  owed: Record<string, true>;
  /** What it is called, and which colours (CLUB_KITS). */
  name: string; kit: number;
  /** The captain: how good, and when he is up for it again. */
  captain: { level: number; end: number };
  /** Cups in hand, and the best division whose tickets have been taken. */
  cups: number; rose: number;
  /** The kit bag: stars in it, and when the next one starts. */
  bag: { stars: number; from: number };
  /** Home matches: when the next can kick off, how many played, how many won. */
  match: { next: number; played: number; won: number };
  /** Your five: how much work each has put in on the training pitch. */
  five: number[];
}
export interface Visit { foe: number; at: number; ground: Ground; squad: Record<PlayerId, number>; log: Send[]; end: number; stars: number; cash: number; talent: number; beaten: number }

export type Action =
  | { do: "place"; type: BuildingId; x: number; y: number }
  | { do: "move"; id: number; x: number; y: number }
  | { do: "upgrade"; id: number }
  | { do: "collect"; id: number }
  | { do: "batch"; id: number; size: Size }
  | { do: "train"; id: number; player: PlayerId }
  | { do: "clear"; id: number }
  /** Buy the next piece of land. */
  | { do: "land" }
  | { do: "finish"; id: number }
  | { do: "claim"; goal: string }
  /** An away day that has been played: who went on when, and the step it ended. */
  | { do: "raid"; foe: number; log: Send[]; end: number; /** goals for and against in the match, if you broke in and played it */ match?: [number, number] }
  /** One of your five has done his drill: how many of the three went well. */
  | { do: "drill"; who: number; good: number }
  /** A new name, new colours. */
  | { do: "name"; name: string } | { do: "kit"; kit: number }
  /** The captain gets better. */
  | { do: "captain" }
  /** Tickets for reaching a new division; the full kit bag. */
  | { do: "rise" } | { do: "bag" }
  /** A home match has been played: goals you scored, 0 to 3. */
  | { do: "match"; goals: number }
  /** You have been away for a while: did anybody come? */
  | { do: "knock" };

export type Happening =
  | { what: "built"; id: number; type: BuildingId; level: number; at: number }
  | { what: "cleared"; id: number; type: ClearId; tickets: number; talent: number; at: number }
  | { what: "trained"; id: number; player: PlayerId; at: number }
  | { what: "rested"; player: PlayerId; n: number; at: number }
  | { what: "grew"; id: number; at: number };
export type No = "money" | "land" | "tickets" | "builders" | "limit" | "stadium" | "space" | "busy" | "empty" | "full" | "room" | "top" | "wants" | "locked" | "done" | "what";
export type Result = { ok: true; club: Club; id?: number; got?: number; coin?: Coin; trip?: Trip; visit?: Visit; won?: Won; happened: Happening[] } | { ok: false; why: No; club: Club; happened: Happening[] };

/** What an away day brought home. */
export interface Trip extends Outcome { foe: number; /** how the match went, if there was one */ match?: [number, number]; cash: number; talent: number; tickets: number; /** some cash was left behind for want of room */ full: boolean; best: number; /** cups won or lost */ cups: number }
/** What a home match or a kit bag brought. */
export interface Won { cash: number; talent: number; tickets: number; theirs?: number }

/* ---------- asking ---------- */
export const captainLevel = (c: Club) => (stadiumLevel(c) >= CAPTAIN.opens ? Math.max(1, c.captain.level) : 0);
export const captainReady = (c: Club, t: number) => captainLevel(c) > 0 && c.captain.end <= t;
export function whyNotCaptain(c: Club): No | null { const l = captainLevel(c); return !l ? "locked" : l >= CAPTAIN.cost.length ? "top" : l >= stadiumLevel(c) ? "stadium" : c.talent < CAPTAIN.cost[l] ? "money" : null; }
export const divisionOf = (cups: number) => { let n = 0; while (n + 1 < DIVISIONS.length && cups >= DIVISIONS[n + 1].at) n++; return n; };
/** How far through this division, 0 to 1. */
export const climb = (cups: number) => { const n = divisionOf(cups), a = DIVISIONS[n], b = DIVISIONS[n + 1]; return b ? (cups - a.at) / (b.at - a.at) : 1; };
export const bagHolds = (c: Club): Won => ({ cash: Math.floor(holds(c, "cash") * BAG.share), talent: Math.floor(holds(c, "talent") * BAG.share), tickets: BAG.tickets });
/** Nobody comes to watch until you have won somewhere. */
export const hasMatches = (c: Club) => (c.stars[0] ?? 0) > 0;
export const matchReady = (c: Club, t: number) => hasMatches(c) && c.match.next <= t;
export const gate = (c: Club, goals: number) => Math.max(MATCH.least, Math.floor(c.buildings.reduce((n, b) => n + (BUILDINGS[b.type].flow?.coin === "cash" ? hourly(c, b) : 0), 0) * MATCH.hours[goals]));
/** Who is coming to play, and how many they will score: known before kick-off, so shutting the page changes nothing. */
export const visitors = (c: Club) => { const top = Math.min(FOES.length, openFoes(c) + 2); return { foe: Math.floor(roll(c.seed, 7001 + c.match.played * 3) * top), goals: [0, 0, 1, 1, 1, 2][Math.floor(roll(c.seed, 7002 + c.match.played * 3) * 6)] }; };
/** Clubs you may visit: one star opens the next. */
export const openFoes = (c: Club) => { let n = 1; while (n < FOES.length && (c.stars[n - 1] ?? 0) > 0) n++; return n; };
/** How full their till is just now, 0 to 1. */
export const purse = (c: Club, foe: number, t: number) => { const p = c.purse[foe]; return p ? Math.min(1, p.left + Math.max(0, t - p.at) / (REFILL * 1000)) : 1; };
export const pot = (c: Club, foe: number, n: number, t: number) => Math.floor(c.owed[foe] ? n : n * purse(c, foe, t) * ((c.stars[foe] ?? 0) >= 3 ? AGAIN : 1));
/** Nobody comes until you can hit back and know how it is done: a cannon standing, and a star at three clubs. */
export const visitable = (c: Club) => stadiumLevel(c) >= 2 && c.buildings.some((b) => b.type === "cannon" && b.level > 0) && Object.values(c.stars).filter((n) => n > 0).length >= VISIT.won;
/** Your club as somebody coming to it finds it. What is still going up does not count. */
export const groundOf = (c: Club): Ground => ({ home: 1.6, open: openLand(c).to - openLand(c).from, cash: Math.floor(c.cash * VISIT.takes), talent: Math.floor(c.talent * VISIT.takes), buildings: c.buildings.filter((b) => b.level > 0).map((b) => ({ id: b.id, type: b.type, x: b.x, y: b.y, level: b.level })), clutter: c.obstacles.map((o) => [o.type, o.x, o.y]) });
export const stadiumOf = (c: Club) => c.buildings.find((b) => b.type === "stadium")!;
export const stadiumLevel = (c: Club) => stadiumOf(c).level;
/** The next piece of land for sale, or null when it is all yours. */
export const nextLand = (c: Club) => LANDS[c.land + 1] ?? null;
export function whyNotLand(c: Club): No | null { const n = nextLand(c); return !n ? "top" : n.needs > stadiumLevel(c) ? "stadium" : c.cash < n.cost ? "money" : null; }
export const openLand = (c: Club) => { const w = LANDS[c.land].wide, a = (LAND - w) / 2; return { from: a, to: a + w }; };
export const byId = (c: Club, id: number) => c.buildings.find((b) => b.id === id);
export const countOf = (c: Club, type: BuildingId) => c.buildings.filter((b) => b.type === type).length;
export const limitOf = (c: Club, type: BuildingId) => BUILDINGS[type].limit[stadiumLevel(c) - 1];
/** A builder is one hut that is standing. Putting up a hut needs nobody. */
export const buildersOf = (c: Club) => { const total = c.buildings.filter((b) => b.type === "hut" && b.level > 0).length, busy = c.buildings.filter((b) => b.job && b.type !== "hut").length + c.obstacles.filter((o) => o.job).length; return { total, free: Math.max(0, total - busy) }; };
export const holds = (c: Club, coin: Coin) => c.buildings.reduce((n, b) => { const s = BUILDINGS[b.type].store; return s && s.coin === coin && b.level > 0 ? n + s.adds[b.level - 1] : n; }, BASE_HOLDS[stadiumLevel(c) - 1]);
export const squadRoom = (c: Club) => c.buildings.reduce((n, b) => n + (b.level > 0 ? BUILDINGS[b.type].room?.[b.level - 1] ?? 0 : 0), 0);
/** The best training pitch you have: how far your five can go. */
export const pitchLevel = (c: Club) => c.buildings.reduce((n, b) => (b.type === "training" ? Math.max(n, b.level) : n), 0);
export function whyNotDrill(c: Club, who: number): No | null { const work = c.five[who]; if (work === undefined) return "what"; if (pitchLevel(c) < 1) return "locked"; if (work >= topWork(pitchLevel(c))) return "top"; return c.talent < drillCost(work) ? "money" : null; }
export const squadSize = (c: Club) => PLAYER_IDS.reduce((n, p) => n + c.players[p] * PLAYERS[p].size, 0) + c.resting.reduce((n, r) => n + r.n * PLAYERS[r.player].size, 0) + c.buildings.reduce((n, b) => n + (b.queue ?? []).reduce((m, q) => m + PLAYERS[q.player].size, 0), 0);
/** Everything but the stadium and the walls that is standing. */
export const standing = (c: Club) => c.buildings.filter((b) => b.type !== "stadium" && b.type !== "wall" && b.level > 0).length;

type Rect = { x: number; y: number; w: number; h: number };
const rect = (type: BuildingId | ClearId, x: number, y: number): Rect => ({ x, y, w: FOOT[type][0], h: FOOT[type][1] });
/** Empty squares between two things; 0 = side by side, less than 0 = on top of each other. */
const gap = (a: Rect, b: Rect) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
const inside = (r: Rect, from: number, to: number) => r.x >= from && r.y >= from && r.x + r.w <= to && r.y + r.h <= to;
export const reachable = (c: Club, o: Obstacle) => { const { from, to } = openLand(c); return inside(rect(o.type, o.x, o.y), from, to); };

/** How much more a building would earn standing here: 0.25 = a quarter more. */
export function boostAt(c: Club, type: BuildingId, x: number, y: number, id = -1): number {
  const d = BUILDINGS[type], coin = d.flow?.coin ?? d.batch?.coin; if (!coin) return 0;
  const me = rect(type, x, y); let more = 0;
  if (d.likes && c.buildings.some((b) => b.id !== id && b.type === d.likes!.near && b.level > 0 && gap(me, rect(b.type, b.x, b.y)) <= 2)) more += d.likes.more;
  if (coin === "cash") more += Math.max(0, ...c.buildings.filter((b) => b.type === "statue" && b.level > 0 && gap(me, rect(b.type, b.x, b.y)) <= 3).map((b) => BUILDINGS.statue.cheer![b.level - 1]));
  return more;
}
export const boostOf = (c: Club, b: Building) => boostAt(c, b.type, b.x, b.y, b.id);
export const hourly = (c: Club, b: Building) => { const f = BUILDINGS[b.type].flow; return f && b.level > 0 ? f.hour[b.level - 1] * (1 + boostOf(c, b)) : 0; };

/** What is ready to pick up now, out of how much. */
export function waiting(c: Club, b: Building, t: number): { coin: Coin; n: number; of: number } | null {
  const d = BUILDINGS[b.type]; if (b.level < 1) return null;
  if (d.flow) { const of = d.flow.holds[b.level - 1]; return { coin: d.flow.coin, of, n: Math.floor(Math.min(of, (b.stock ?? 0) + hourly(c, b) * Math.max(0, t - (b.since ?? t)) / 3.6e6)) }; }
  if (d.batch && b.batch) return { coin: d.batch.coin, of: b.batch.pay, n: t >= b.batch.end ? b.batch.pay : 0 };
  return null;
}

/** The squares a building would cover that it can't have. Empty = it fits. */
export function clashes(c: Club, type: BuildingId, x: number, y: number, id = -1): [number, number][] {
  const me = rect(type, x, y), { from, to } = openLand(c), bad: [number, number][] = [];
  const taken = [...c.buildings.filter((b) => b.id !== id), ...c.obstacles].map((b) => rect(b.type, b.x, b.y)).filter((r) => gap(me, r) < 0);
  if (!taken.length && inside(me, from, to)) return bad;
  for (let i = x; i < x + me.w; i++) for (let j = y; j < y + me.h; j++) if (i < from || j < from || i >= to || j >= to || taken.some((r) => i >= r.x && i < r.x + r.w && j >= r.y && j < r.y + r.h)) bad.push([i, j]);
  return bad;
}
/** The free spot nearest to where you are looking; one that pays better wins if it is not far off, and so does one with a path's width all round. */
export function spotFor(c: Club, type: BuildingId, x: number, y: number): { x: number; y: number } | null {
  const { from, to } = openLand(c), [w, h] = FOOT[type], near = type === "wall" ? [] : c.buildings.filter((b) => b.type !== "wall").map((b) => rect(b.type, b.x, b.y)); let best: { x: number; y: number } | null = null, score = Infinity;
  for (let i = from; i <= to - w; i++) for (let j = from; j <= to - h; j++) {
    const s = Math.hypot(i + w / 2 - x, j + h / 2 - y) - boostAt(c, type, i, j) * 20 + (near.length ? [7, 2.5][Math.max(0, Math.min(...near.map((r) => gap({ x: i, y: j, w, h }, r))))] ?? 0 : 0);
    if (s < score && !clashes(c, type, i, j).length) { score = s; best = { x: i, y: j }; }
  }
  return best;
}

/** Every piece of wall is at the same level: they go up together, and a new piece costs what the others have cost by now. */
export const wallLevel = (c: Club) => c.buildings.find((b) => b.type === "wall")?.level ?? 1;
export const priceOf = (c: Club, type: BuildingId, level: number): Price => { const d = BUILDINGS[type]; if (type === "wall") return { cash: level > 1 ? d.cost[level - 1] * countOf(c, "wall") : d.cost.slice(0, wallLevel(c)).reduce((n, k) => n + k, 0) }; return type === "hut" ? { tickets: HUT_TICKETS[countOf(c, "hut")] ?? 0 } : { [d.coin]: d.cost[level - 1] }; };
export const canPay = (c: Club, p: Price) => c.cash >= (p.cash ?? 0) && c.talent >= (p.talent ?? 0) && c.tickets >= (p.tickets ?? 0);
const pay = (c: Club, p: Price) => { c.cash -= p.cash ?? 0; c.talent -= p.talent ?? 0; c.tickets -= p.tickets ?? 0; };
export const ticketsFor = (job: Job, t: number) => Math.max(1, Math.ceil((job.end - t) / 1000 / TICKET_SECS));

/** Why this can't be done, or null. The menus and the rules ask the same question. */
export function whyNotPlace(c: Club, type: BuildingId): No | null {
  if (type === "stadium" || !BUILDINGS[type]) return "what";
  if (countOf(c, type) >= limitOf(c, type)) return countOf(c, type) < Math.max(...BUILDINGS[type].limit) ? "stadium" : "limit";
  const p = priceOf(c, type, 1); if (!canPay(c, p)) return p.tickets ? "tickets" : "money";
  return type !== "hut" && type !== "wall" && !buildersOf(c).free ? "builders" : null;
}
export function whyNotUpgrade(c: Club, b: Building): No | null {
  const d = BUILDINGS[b.type]; if (b.job || b.level < 1) return "busy"; if (b.level >= d.cost.length) return "top";
  if (d.needs[b.level] > stadiumLevel(c)) return "stadium";
  if (b.type === "stadium" && standing(c) < STADIUM_WANTS[b.level]) return "wants";
  if (!canPay(c, priceOf(c, b.type, b.level + 1))) return "money";
  return b.type === "wall" || buildersOf(c).free ? null : "builders";
}
export function whyNotTrain(c: Club, b: Building, player: PlayerId): No | null {
  const p = PLAYERS[player]; if (!p || b.type !== "training" || b.level < 1) return "what"; if (b.level < p.level) return "locked";
  if (squadSize(c) + p.size > squadRoom(c)) return "room"; return c.talent < p.cost ? "money" : null;
}
export function whyNotClear(c: Club, o: Obstacle): No | null {
  if (o.job) return "busy"; if (!reachable(c, o)) return "land"; if (c.cash < CLEAR[o.type].cost) return "money"; return buildersOf(c).free ? null : "builders";
}

/* ---------- doing ---------- */
const copy = (c: Club): Club => JSON.parse(JSON.stringify(c)) as Club;
/** Before anything changes what is earned: write down what has been earned so far. */
const settle = (c: Club, t: number) => {
  const now = c.buildings.filter((b) => BUILDINGS[b.type].flow && b.level > 0).map((b) => { const f = BUILDINGS[b.type].flow!; return [b, Math.min(f.holds[b.level - 1], (b.stock ?? 0) + hourly(c, b) * Math.max(0, t - (b.since ?? t)) / 3.6e6)] as const; });
  for (const [b, n] of now) { b.stock = n; b.since = t; }
};
const startBatch = (c: Club, b: Building, size: Size, t: number) => { const d = BUILDINGS[b.type].batch!; b.batch = { size, start: t, end: t + d[size].secs * 1000, pay: Math.round(d[size].pay[b.level - 1] * (1 + boostOf(c, b))) }; };
/** A number from 0 to 1 that depends only on the club and n. */
const roll = (seed: number, n: number) => { let h = Math.imul(seed ^ Math.imul(n, 0x9e3779b1), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const empty = (c: Club, r: Rect) => ![...c.buildings, ...c.obstacles].some((b) => gap(r, rect(b.type, b.x, b.y)) < 0);

/** The next moment something finishes. */
export function nextTime(c: Club): number {
  let t = c.regrowAt; for (const b of c.buildings) { if (b.job && b.job.end < t) t = b.job.end; if (b.queue?.length && b.queue[0].end < t) t = b.queue[0].end; }
  for (const o of c.obstacles) if (o.job && o.job.end < t) t = o.job.end; for (const r of c.resting) if (r.end < t) t = r.end; return t;
}
/** Runs the club on to time t. Everything that finished on the way finishes at its own moment, in order. */
export function advance(club: Club, t: number): { club: Club; happened: Happening[] } {
  t = Math.floor(t); if (!(t > club.t)) return { club, happened: [] };
  if (nextTime(club) > t) return { club: { ...club, t }, happened: [] };
  const c = copy(club), happened: Happening[] = [];
  for (let at = nextTime(c); at <= t; at = nextTime(c)) step(c, at, happened);
  c.t = t; return { club: c, happened };
}
function step(c: Club, at: number, out: Happening[]) {
  for (const b of c.buildings) {
    if (b.job && b.job.end <= at) {
      settle(c, at); b.level++; delete b.job; const d = BUILDINGS[b.type];
      if (b.level === 1) { if (d.flow) { b.stock = d.flow.holds[0] / 10; b.since = at; } /* a few were waiting for the doors to open */ if (d.batch) startBatch(c, b, "short", at); if (b.type === "training") b.queue = []; }
      out.push({ what: "built", id: b.id, type: b.type, level: b.level, at });
    }
    while (b.queue?.length && b.queue[0].end <= at) { const q = b.queue.shift()!; c.players[q.player]++; out.push({ what: "trained", id: b.id, player: q.player, at }); }
  }
  for (const r of [...c.resting]) if (r.end <= at) { c.resting = c.resting.filter((k) => k !== r); c.players[r.player] += r.n; out.push({ what: "rested", player: r.player, n: r.n, at }); }
  for (const o of [...c.obstacles]) if (o.job && o.job.end <= at) {
    const d = CLEAR[o.type], had = c.talent; c.obstacles = c.obstacles.filter((k) => k !== o); c.tickets += d.tickets; c.tally.cleared++;
    c.talent = Math.max(had, Math.min(holds(c, "talent"), had + d.talent)); out.push({ what: "cleared", id: o.id, type: o.type, tickets: d.tickets, talent: c.talent - had, at });
  }
  if (c.regrowAt <= at) {
    const n = Math.round(c.regrowAt / 1000), { from, to } = openLand(c), span = to - from;
    if (c.obstacles.filter((o) => reachable(c, o)).length < REGROW.most) for (let i = 0; i < 40; i++) {
      const type: ClearId = roll(c.seed, n) < 0.6 ? "tree" : "bush", r = rect(type, from + Math.floor(roll(c.seed, n + i * 3 + 1) * span), from + Math.floor(roll(c.seed, n + i * 3 + 2) * span));
      if (inside(r, from, to) && empty(c, r)) { const id = c.nextId++; c.obstacles.push({ id, type, x: r.x, y: r.y }); out.push({ what: "grew", id, at }); break; }
    }
    c.regrowAt += REGROW.every * 1000;
  }
}

const whole = (...n: number[]) => n.every((v) => Number.isInteger(v) && Math.abs(v) < 1000);
/** The one door every change goes through. Runs the club on to t, checks the action, does it. */
export function act(club: Club, a: Action, time: number): Result {
  const run = advance(club, time), happened = run.happened, c = copy(run.club), t = c.t;
  const no = (why: No): Result => ({ ok: false, why, club: run.club, happened }), yes = (more: { id?: number; got?: number; coin?: Coin; trip?: Trip; visit?: Visit; won?: Won } = {}): Result => ({ ok: true, club: c, happened, ...more });
  if (a.do === "place") {
    const why = whyNotPlace(c, a.type); if (why) return no(why); if (!whole(a.x, a.y) || clashes(c, a.type, a.x, a.y).length) return no("space");
    const level = wallLevel(c); pay(c, priceOf(c, a.type, 1)); const id = c.nextId++; if (a.type === "wall") { c.buildings.push({ id, type: "wall", x: a.x, y: a.y, level }); return yes({ id }); } c.buildings.push({ id, type: a.type, x: a.x, y: a.y, level: 0, job: { start: t, end: t + BUILDINGS[a.type].secs[0] * 1000 } }); return yes({ id });
  }
  if (a.do === "claim") {
    const g = GOALS.find((k) => k.id === a.goal); if (!g) return no("what"); if (c.claimed.includes(g.id)) return no("done"); if (g.have(c) < g.want) return no("wants");
    c.claimed.push(g.id); c.tickets += g.tickets; return yes({ got: g.tickets });
  }
  if (a.do === "land") { const why = whyNotLand(c); if (why) return no(why); c.cash -= nextLand(c)!.cost; c.land++; return yes(); }
  if (a.do === "name") { const name = String(a.name).replace(/[^A-Za-z0-9\u00c0-\u017f '&.-]/g, "").replace(/\s+/g, " ").trim().slice(0, 18); if (!name) return no("what"); c.name = name; return yes(); }
  if (a.do === "kit") { if (!CLUB_KITS[a.kit]) return no("what"); c.kit = a.kit; return yes(); }
  if (a.do === "captain") { const why = whyNotCaptain(c); if (why) return no(why); const l = captainLevel(c); c.talent -= CAPTAIN.cost[l]; c.captain.level = l + 1; return yes(); }
  if (a.do === "rise") { const d = divisionOf(c.cups); if (d <= c.rose) return no("wants"); let tickets = 0; for (let i = c.rose + 1; i <= d; i++) tickets += RISE(i); c.rose = d; c.tickets += tickets; return yes({ won: { cash: 0, talent: 0, tickets } }); }
  if (a.do === "bag") {
    if (c.bag.stars < BAG.stars || t < c.bag.from) return no("wants"); const b = bagHolds(c), cash = Math.max(0, Math.min(b.cash, holds(c, "cash") - c.cash)), talent = Math.max(0, Math.min(b.talent, holds(c, "talent") - c.talent));
    c.cash += cash; c.talent += talent; c.tickets += b.tickets; c.tally.cash += cash; c.tally.talent += talent; c.bag = { stars: 0, from: t + BAG.every * 1000 }; return yes({ won: { cash, talent, tickets: b.tickets } });
  }
  if (a.do === "match") {
    if (!Number.isInteger(a.goals) || a.goals < 0 || a.goals > MATCH.chances) return no("what"); if (!matchReady(c, t)) return no("busy"); const theirs = visitors(c).goals, cash = Math.max(0, Math.min(gate(c, a.goals), holds(c, "cash") - c.cash)), tickets = a.goals > theirs ? MATCH.tickets : 0;
    c.cash += cash; c.tally.cash += cash; c.tickets += tickets; c.match = { next: t + MATCH.every * 1000, played: c.match.played + 1, won: c.match.won + (a.goals > theirs ? 1 : 0) }; return yes({ won: { cash, talent: 0, tickets, theirs } });
  }
  if (a.do === "knock") {
    const lv = stadiumLevel(c); if (!visitable(c) || t < c.nextVisit) return no("what"); const luck = (n: number) => roll(c.seed, Math.floor(c.nextVisit / 1000) + c.nextId * 31 + n), open = openFoes(c), foe = Math.max(0, open - 1 - Math.floor(luck(9) * Math.min(4, open))), k = c.visits.length ? 0.5 + luck(8) * 0.4 : 0.5; // the first ever is a gentle one
    const squad = Object.fromEntries(PLAYER_IDS.map((p) => [p, Math.round(THEIRS[lv - 1][p] * k)])) as Record<PlayerId, number>, ground = groundOf(c), out = invade(ground, squad, luck), s = out.score, visit: Visit = { foe, at: t, ground, squad, log: out.log, end: out.steps, stars: s.stars, cash: s.stars ? s.cash : 0, talent: s.stars ? s.talent : 0, beaten: PLAYER_IDS.reduce((n, p) => n + out.beaten[p], 0) };
    c.cash -= visit.cash; c.talent -= visit.talent; if (s.stars) c.owed[foe] = true; else c.tickets++; c.cups = Math.max(0, c.cups + (s.stars ? CUPS.got : CUPS.held)); c.visits = [visit, ...c.visits].slice(0, VISIT.keeps); c.nextVisit = t + (s.stars ? VISIT.sorry : VISIT.after) * 1000; return yes({ visit });
  }
  if (a.do === "drill") {
    const work = c.five[a.who], why = whyNotDrill(c, a.who); if (why) return no(why); if (!Number.isInteger(a.good) || a.good < 0 || a.good > 3) return no("what");
    c.talent -= drillCost(work); c.five = c.five.map((n, i) => (i === a.who ? Math.min(topWork(pitchLevel(c)), n + Math.max(1, a.good)) : n)); return yes({});
  }
  if (a.do === "raid") {
    if (!Number.isInteger(a.foe) || a.foe < 0 || a.foe >= openFoes(c)) return no("locked"); const out = play(FOES[a.foe].ground, c.players, a.log, a.end, captainReady(c, t) ? captainLevel(c) : 0); if (!out) return no("what");
    // the third star is the football: only for those who broke in
    const m = a.match; if (m && (!out.score.stadium || !Array.isArray(m) || m.length !== 2 || !m.every((n) => Number.isInteger(n) && n >= 0 && n <= 4))) return no("what");
    out.score = { ...out.score, stars: +out.score.half + +out.score.stadium + +(!!m && m[0] > m[1]) };
    const room = (coin: Coin, n: number) => Math.max(0, Math.min(pot(c, a.foe, n, t), holds(c, coin) - c[coin])), cash = room("cash", out.score.cash), talent = room("talent", out.score.talent), was = c.stars[a.foe] ?? 0, tickets = Math.max(0, out.score.stars - was), full = cash < pot(c, a.foe, out.score.cash, t), g = FOES[a.foe].ground;
    c.purse[a.foe] = { left: purse(c, a.foe, t) * (1 - (out.score.cash / Math.max(1, g.cash) + out.score.talent / Math.max(1, g.talent)) / 2), at: t }; delete c.owed[a.foe];
    c.cash += cash; c.talent += talent; c.tickets += tickets; c.tally.cash += cash; c.tally.talent += talent; c.stars[a.foe] = Math.max(was, out.score.stars);
    const s = out.score.stars, had = c.cups, fresh = Math.max(0, s - was); c.cups = Math.max(0, had + (s ? fresh * CUPS.fresh(a.foe) + (s - fresh) * CUPS.again : CUPS.none)); if (t >= c.bag.from) c.bag.stars = Math.min(BAG.stars, c.bag.stars + s); if (out.captain) c.captain.end = t + CAPTAIN.rest[out.captain] * 1000;
    for (const p of PLAYER_IDS) { c.players[p] -= out.sent[p]; for (const [n, secs] of [[out.sent[p] - out.beaten[p], REST.fine], [out.beaten[p], REST.beaten]]) if (n && secs) c.resting.push({ player: p, n, end: t + secs * 1000 }); else c.players[p] += n; }
    return yes({ trip: { ...out, match: m, foe: a.foe, cash, talent, tickets, full, best: Math.max(was, out.score.stars), cups: c.cups - had } });
  }
  if (a.do === "clear") {
    const o = c.obstacles.find((k) => k.id === a.id); if (!o) return no("what"); const why = whyNotClear(c, o); if (why) return no(why);
    c.cash -= CLEAR[o.type].cost; o.job = { start: t, end: t + CLEAR[o.type].secs * 1000 }; return yes({ id: o.id });
  }
  if (a.do === "finish") {
    const it = byId(c, a.id) ?? c.obstacles.find((k) => k.id === a.id); if (!it?.job) return no("what"); const n = ticketsFor(it.job, t); if (c.tickets < n) return no("tickets");
    c.tickets -= n; it.job.end = t; const out: Happening[] = []; step(c, t, out); return { ok: true, club: c, id: a.id, happened: [...happened, ...out] };
  }
  const b = byId(c, a.id); if (!b) return no("what"); const d = BUILDINGS[b.type];
  if (a.do === "move") { if (!whole(a.x, a.y) || clashes(c, b.type, a.x, a.y, b.id).length) return no("space"); settle(c, t); b.x = a.x; b.y = a.y; c.tally.moved++; return yes({ id: b.id }); }
  if (a.do === "upgrade") { const why = whyNotUpgrade(c, b); if (why) return no(why); pay(c, priceOf(c, b.type, b.level + 1)); if (b.type === "wall") { for (const k of c.buildings) if (k.type === "wall") k.level++; return yes({ id: b.id }); } b.job = { start: t, end: t + d.secs[b.level] * 1000 }; return yes({ id: b.id }); }
  if (a.do === "batch") { if (!d.batch || b.level < 1 || (a.size !== "short" && a.size !== "long")) return no("what"); if (b.batch && t >= b.batch.end) return no("busy"); startBatch(c, b, a.size, t); return yes({ id: b.id }); }
  if (a.do === "train") { const why = whyNotTrain(c, b, a.player); if (why) return no(why); const p = PLAYERS[a.player], q = (b.queue ??= []); c.talent -= p.cost; q.push({ player: a.player, end: (q.length ? q[q.length - 1].end : t) + p.secs * 1000 }); return yes({ id: b.id }); }
  if (a.do === "collect") {
    const w = waiting(c, b, t); if (!w || w.n < 1) return no("empty"); const got = Math.min(w.n, Math.max(0, holds(c, w.coin) - c[w.coin])); if (got < 1) return no("full");
    c[w.coin] += got; c.tally[w.coin] += got;
    if (b.batch) { if (got < b.batch.pay) b.batch.pay -= got; else startBatch(c, b, b.batch.size, t); } else { settle(c, t); b.stock = Math.max(0, (b.stock ?? 0) - got); }
    return yes({ id: b.id, got, coin: w.coin });
  }
  return no("what");
}

/** A brand-new club at time t: the park pitch, one builder, and a lot of rubbish to clear. */
export function newClub(t: number, seed: number): Club {
  const w0 = LANDS[0].wide, w1 = LANDS[1].wide, from = (LAND - w0) / 2, to = from + w0;
  const c: Club = { v: SAVE_VERSION, t, seed: seed >>> 0, nextId: 3, land: 0, ...START, players: { sunday: 3, winger: 0, centrehalf: 0 }, resting: [], stars: {}, purse: {}, visits: [], nextVisit: 0, owed: {}, name: CLUB_NAMES[Math.floor(roll(seed, 4242) * CLUB_NAMES.length)], kit: 0, captain: { level: 0, end: 0 }, cups: 0, rose: 0, bag: { stars: 0, from: 0 }, match: { next: 0, played: 0, won: 0 }, five: MINE.map(() => 0), claimed: [], tally: { cleared: 0, cash: 0, talent: 0, moved: 0 }, regrowAt: t + REGROW.every * 1000, obstacles: [],
    // The pitch sits at the back of the land, so nothing you build stands in front of it by accident.
    buildings: [{ id: 1, type: "stadium", x: from + 2, y: from + 2, level: 1 }, { id: 2, type: "hut", x: from + 1, y: to - 4, level: 1 }] };
  // Inside the fence: a handful of small things round the edges. Outside: thicker, and the big jobs.
  let n = 0;
  const put = (type: ClearId, within: boolean) => { for (let i = 0; i < 80; i++) { const r = rect(type, Math.floor(roll(seed, ++n) * (LAND - FOOT[type][0] + 1)), Math.floor(roll(seed, ++n) * (LAND - FOOT[type][1] + 1))), room = { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }; if (within ? inside(r, from, to) && !inside(room, from, to) && empty(c, room) : gap(r, { x: from, y: from, w: w0, h: w0 }) >= 0 && empty(c, r)) { c.obstacles.push({ id: c.nextId++, type, x: r.x, y: r.y }); return; } } };
  for (const type of ["tree", "bush", "tree", "skip", "rocks", "tree", "bush"] as ClearId[]) put(type, true);
  // Two allotments always lie on the first land you buy: a night's work each.
  const ring = { from: (LAND - w1) / 2, to: (LAND + w1) / 2 }; for (let i = 0, got = 0; i < 400 && got < 2; i++) { const r = rect("allotment", ring.from + Math.floor(roll(seed, ++n) * w1), ring.from + Math.floor(roll(seed, ++n) * w1)); if (inside(r, ring.from, ring.to) && empty(c, r) && (r.x + r.w <= from + 1 || r.y + r.h <= from + 1 || r.x >= to - 1 || r.y >= to - 1)) { c.obstacles.push({ id: c.nextId++, type: "allotment", x: r.x, y: r.y }); got++; } }
  const wild: [ClearId, number][] = [["allotment", 8], ["scrap", 12], ["skip", 9], ["rocks", 16], ["tree", 72], ["bush", 40]];
  for (const [type, many] of wild) for (let i = 0; i < many; i++) put(type, false);
  return c;
}
export const sane = (c: unknown): c is Club => { const k = c as Club; return !!k && typeof k === "object" && k.v === SAVE_VERSION && [k.t, k.cash, k.talent, k.tickets, k.regrowAt, k.nextId, k.seed].every(Number.isFinite) && Array.isArray(k.buildings) && Array.isArray(k.obstacles) && !!LANDS[k.land] && k.buildings.some((b) => b.type === "stadium" && b.level >= 1 && b.level <= TOP_STADIUM) && k.buildings.every((b) => BUILDING_IDS.includes(b.type)) && k.obstacles.every((o) => !!CLEAR[o.type]) && Array.isArray(k.claimed) && !!k.players && PLAYER_IDS.every((p) => Number.isFinite(k.players[p])) && Array.isArray(k.resting) && !!k.stars && !!k.purse && Array.isArray(k.visits) && Number.isFinite(k.nextVisit) && typeof k.name === "string" && !!CLUB_KITS[k.kit] && !!k.captain && Number.isFinite(k.cups) && !!k.bag && !!k.match && !!k.owed && !!k.tally && Array.isArray(k.five) && k.five.length === MINE.length && k.five.every((n) => Number.isInteger(n) && n >= 0); };
