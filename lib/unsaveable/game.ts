/**
 * UNSAVEABLE: one match. Pure: no clock, no storage, no picture.
 *
 * Nine squares. Each shot is one name at one square:
 *   goal   he fits both, and the keeper did not have him
 *   saved  he fits both, but he is one of the obvious names the keeper knows
 *   wide   he does not fit (or you have used him already)
 * A saved or wide square stays open: go again.
 */
import { condition, meets, playerKey, type Player } from "./data";
import { answersFor, answersOf, type Answer, type Tier } from "./rules";
import { keeperKnows, type Keeper } from "./grids";

/** 3:00 on your watch is the 90 minutes. */
export const MATCH_MS = 180_000;
export const LINE_PTS = 50;
/** The top corners count double. */
export const CORNERS = [0, 2];
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

/** A square on one of our own boards: who counts, and its own rule if it has one. `how`: on top of both labels, in place of one, or instead of one. */
export interface Fixed { a: string; own?: string; cell?: string; how?: "and" | "top" | "side" | "ortop" | "orside" }
export interface Square { top: string; side: string; answers: Answer[]; knows: number; fixed?: Fixed }
export interface Goal { p: Player; tier: Tier; pts: number; rank: number }
export interface Game { squares: Square[]; goals: (Goal | null)[] }

export function newGame(players: Player[], grid: string[], keeper: Keeper, keys: (string | null)[] | null = null, more?: { ladder: boolean; fixed: Fixed[] | null }): Game {
  const squares: Square[] = [], who = more?.fixed ? new Map<string, Player>() : null;
  if (who) for (const p of players) { const k = playerKey(p); if (!who.has(k)) who.set(k, p); }
  for (let i = 0; i < 9; i++) {
    const top = grid[i % 3], side = grid[3 + Math.floor(i / 3)];
    const fixed = more?.fixed?.[i];
    const answers = fixed ? answersOf((fixed.a.match(/.{5}/g) ?? []).flatMap((k) => who!.get(k) ?? [])) : answersFor(players, top, side);
    squares.push({ top, side, answers, knows: keeperKnows(keeper, answers.length, more?.ladder), fixed });
  }
  return { squares, goals: squares.map((s, i) => goalFrom(s, i, keys?.[i] ?? null)) };
}

/** A goal worked back from a saved key (your half-played match, or a mate's answers). */
function goalFrom(s: Square, at: number, key: string | null): Goal | null {
  const a = key ? s.answers.find((x) => playerKey(x.p) === key) : null;
  return a ? { p: a.p, tier: a.tier, pts: a.tier.pts * (CORNERS.includes(at) ? 2 : 1), rank: a.rank } : null;
}
export const goalsFrom = (g: Game, keys: (string | null)[]) => g.squares.map((s, i) => goalFrom(s, i, keys[i]));
export const keysOf = (g: Game) => g.goals.map((x) => (x ? playerKey(x.p) : null));

/**
 * You against a mate on the same grid: the rarer name takes the square, like
 * noughts and crosses. Same name, or two misses: nobody has it.
 */
export function duel(mine: (Goal | null)[], theirs: (Goal | null)[]) {
  const marks = mine.map((m, i) => { const t = theirs[i], a = m?.rank ?? 0, b = t?.rank ?? 0; return a === b ? 0 : a > b ? 1 : 2; });
  const count = (w: number) => marks.filter((x) => x === w).length;
  const rows = (w: number) => LINES.filter((l) => l.every((x) => marks[x] === w));
  const me = count(1), them = count(2), a = rows(1).length, b = rows(2).length;
  return { marks, me, them, lines: [...rows(1), ...rows(2)], won: Math.sign(me - them || a - b || totals(mine).pts - totals(theirs).pts) };
}

export type Shot =
  | { kind: "goal"; goal: Goal; lines: number[]; corner: boolean }
  | { kind: "saved"; p: Player; rank: number }
  | { kind: "wide"; p: Player; used: boolean; top: boolean; side: boolean };

/** A name can belong to several footballers: whichever of them fits is the one you meant. */
export function shoot(g: Game, at: number, who: Player[]): Shot {
  const s = g.squares[at];
  const used = (p: Player) => g.goals.some((x) => x?.p.i === p.i);
  let best: Answer | null = null, spent: Player | null = null;
  for (const p of who) {
    const a = s.answers.find((x) => x.p.i === p.i);
    if (!a) continue;
    if (used(p)) { spent = p; continue; }
    if (!best || a.rank > best.rank) best = a;
  }
  if (!best) {
    if (spent) return { kind: "wide", p: spent, used: true, top: true, side: true };
    // our own boards hold a list for each square, not a rule to check: say no more than "he doesn't fit"
    if (s.fixed) return { kind: "wide", p: who.slice().sort((a, b) => b.fame - a.fame)[0], used: false, top: false, side: false };
    const t = condition(s.top).n, d = condition(s.side).n;
    const fits = (x: Player) => (meets(x, t) >= 0 ? 1 : 0) + (meets(x, d) >= 0 ? 1 : 0);
    // talk about the namesake who came closest
    const p = who.slice().sort((a, b) => fits(b) - fits(a))[0];
    return { kind: "wide", p, used: false, top: meets(p, t) >= 0, side: meets(p, d) >= 0 };
  }
  if (best.rank <= s.knows) return { kind: "saved", p: best.p, rank: best.rank };
  const corner = CORNERS.includes(at);
  const goal: Goal = { p: best.p, tier: best.tier, pts: best.tier.pts * (corner ? 2 : 1), rank: best.rank };
  g.goals[at] = goal;
  const lines = LINES.map((l, i) => (l.includes(at) && l.every((x) => g.goals[x]) ? i : -1)).filter((i) => i >= 0);
  return { kind: "goal", goal, lines, corner };
}

export const linesOf = (goals: (unknown | null)[]) => LINES.filter((l) => l.every((x) => goals[x]));
export function totals(goals: ({ pts: number } | null)[]) {
  const scored = goals.filter(Boolean).length, lines = linesOf(goals).length;
  return { scored, lines, pts: goals.reduce((n, g) => n + (g?.pts ?? 0), 0) + lines * LINE_PTS };
}
export const MOST = 7 * 100 + 2 * 200 + 8 * LINE_PTS;

const RANKS: [number, string][] = [[0, "Sunday League"], [150, "Non-League"], [300, "League Two"], [450, "League One"], [600, "Championship"], [750, "Premier League"], [900, "Champions League"], [1050, "World class"], [1250, "Golden Ball"]];
export function rankFor(pts: number) {
  let i = 0;
  while (i + 1 < RANKS.length && pts >= RANKS[i + 1][0]) i++;
  return { name: RANKS[i][1], next: RANKS[i + 1]?.[1] ?? null, part: RANKS[i + 1] ? (pts - RANKS[i][0]) / (RANKS[i + 1][0] - RANKS[i][0]) : 1 };
}
