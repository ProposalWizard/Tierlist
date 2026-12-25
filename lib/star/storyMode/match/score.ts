/**
 * THE SCORE NEVER ARGUES WITH THE STORY. A story match is a few kicks out of ninety minutes: what your kicks do to
 * the score, and what happens off the screen between them so that the script is always true. "Half-time. One each."
 * is a line somebody says, so half-time is one each whatever you did, and one plain sentence says how. Pure.
 *
 * One function per match, given what you have done so far. tests/star/storyMatches.mts walks every route.
 */
import type { FlagValue } from "../types";

/** One kick: did it do what it was for, and did the ball go in? */
export interface Kick { ok: boolean; goal: boolean }
export type Score = [us: number, them: number];

export interface Beat {
  /** On the board as this kick opens (or as the match ends). */
  score: Score;
  /** What happened off the screen since the last one. */
  said?: string;
}

type Flags = Record<string, FlagValue>;
/** `kicks`: the moments played, in order. Returns the board after them, before the next one (or at the end). */
type Teller = (k: (id: string) => Kick | undefined, next: string | null, flags: Flags) => Beat;

const g = (k: Kick | undefined): number => (k?.goal ? 1 : 0);
const wasGoal = (flags: Flags, key: string): number => (flags[key] === true ? 1 : 0);

const TELL: Record<string, Teller> = {
  // 3-0 at half-time (Marv's three), pulled back to 3-3. The half-time kick is Dad in his coat: it does not count.
  sunday: (k, next) => {
    if (next === "first") return { score: [3, 0] };
    if (next === "pass") return { score: [3, 3], said: "The Red Lion get one back. Then two. Then three." };
    return { score: [3 + g(k("winner")), 3] };
  },
  // Dunmere's one stays one.
  debut: (k) => ({ score: [1 + g(k("left")) + g(k("last")), 1] }),
  // They are still behind when the penalty comes: a goal of yours is answered straight from the kick-off.
  derby1: (k) => {
    const n = g(k("boo")) + g(k("run"));
    return { score: [n, n + 1], ...(k("boo")?.goal && !k("run") ? { said: "Stanmere go straight up the other end. They score." } : {}) };
  },
  derby2: (k, _n, f) => {
    const n = wasGoal(f, "derby1.boo") + wasGoal(f, "derby1.run");
    return { score: [n + g(k("penyou")) + g(k("penellis")), n + 1] };
  },
  rec2: (k, next) => {
    const us = g(k("ball")) + g(k("marvleft")) + g(k("yourleft")) + g(k("two"));
    return next === "yourleft" ? { score: [us, 1], said: "The Red Lion get one. The dog gets a yellow card." } : { score: [us, next === "ball" || next === "marvleft" ? 0 : 1] };
  },
  // It has to go to penalties.
  semi: (k, next) => {
    if (next === "semileft") return { score: [0, 1] };
    if (next === "semilast") return k("semileft")?.goal ? { score: [1, 1], said: "One each. Extra time." } : { score: [1, 1], said: "Garrity bundles one in. One each. Extra time." };
    return k("semilast")?.goal ? { score: [2, 2], said: "Ashcombe get one with the last kick. Penalties." } : { score: [1, 1], said: "Penalties." };
  },
  fifth: (k) => ({ score: [4 + g(k("penme")) + g(k("penellis7")) + g(k("penmarv")), 4] }),
  // One each at half-time, whatever you did.
  final1: (k, next) => {
    const a = g(k("f1")), b = g(k("f2"));
    if (next) return { score: [a, 1] };
    if (a && b) return { score: [1, 1], said: "The flag's up for the second. One each." };
    if (a || b) return { score: [1, 1] };
    return { score: [1, 1], said: "Garrity puts one in off his knee. One each." };
  },
  // Marv has one goal in this half and it is the winner ("There was only one!"): his first goes down to Garrity's knee.
  secondmarv: (k, next) => {
    const a = g(k("m1"));
    if (next === "m1") return { score: [1, 1] };
    if (next === "m2") return a ? { score: [2, 2], said: "They give it to Garrity. It clipped his knee. Then Stanmere level it." } : { score: [1, 1] };
    return k("m2")?.goal ? { score: [2 + a, 1 + a] } : { score: [1 + a, 2 + a], said: "Stanmere go up the other end, and that's that." };
  },
  secondpair: (k, next) => {
    const n = g(k("p1")) + g(k("p2"));
    if (next === "p1" || next === "p2") return { score: [1 + g(k("p1")), 1] };
    if (next === "p3") return n ? { score: [1 + n, 1 + n], said: n > 1 ? "Stanmere get two back. Last minute." : "Stanmere level it. Last minute." } : { score: [1, 1] };
    return k("p3")?.goal ? { score: [2 + n, 1 + n] } : { score: [1 + n, 2 + n], said: "Stanmere go up the other end, and that's that." };
  },
  // "81 minutes. One each."
  secondother: () => ({ score: [1, 1] }),
  // The honest answer to the referee cost you one, and Garrity's head got it back.
  lastother: (k, next, f) => {
    const n = f["picked.ref"] === "honest" || f.honestRef === true ? 1 : 0;
    if (next) return { score: [1 + n, 1 + n] };
    return k("o2")?.goal ? { score: [2 + n, 1 + n] } : { score: [1 + n, 2 + n], said: "Stanmere go up the other end, and that's that." };
  },
  secondalone: (k, next) => {
    const a = g(k("a1"));
    if (next === "a1") return { score: [1, 1] };
    if (next === "a2") return a ? { score: [2, 2], said: "Stanmere level it. Last minute." } : { score: [1, 1] };
    return k("a2")?.goal ? { score: [2 + a, 1 + a] } : { score: [1 + a, 2 + a], said: "Stanmere go up the other end, and that's that." };
  },
};

/** A match nobody has written down: your goals count, theirs stay as they were. */
const plain = (start: Score, ids: string[]): Teller => (k) => ({ score: [start[0] + ids.reduce((n, id) => n + g(k(id)), 0), start[1]] });

export function parseStart(start: string): Score {
  const m = /^(\d+)\s*-\s*(\d+)$/.exec(start.trim());
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

/** The board before moment `next` (null: at the end), given the kicks so far. */
export function boardAt(match: { id: string; start: string; moments: { id: string }[] }, kicks: Record<string, Kick>, next: string | null, flags: Flags = {}): Beat {
  const ids = match.moments.map((m) => m.id);
  const tell = TELL[match.id] ?? plain(parseStart(match.start), ids);
  return tell((id) => kicks[id], next, flags);
}

/** The board in the second after a kick, before anything else happens: your goal goes up at once. */
export function boardAfterKick(before: Score, kick: Kick, counts: boolean): Score {
  return kick.goal && counts ? [before[0] + 1, before[1]] : before;
}
/** Goals that are never on the board: a kick-about, and the ones the flag goes up for. */
export const NOT_COUNTED = new Set(["sunday.first", "sunday.pass", "debut.touch", "secondother.o1"]);
