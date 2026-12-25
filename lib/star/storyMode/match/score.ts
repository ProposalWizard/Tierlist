/**
 * THE SCORE NEVER ARGUES WITH THE STORY. A story match is a few kicks out of ninety minutes: what your kicks do to
 * the score, and what happens off the screen between them so that the words the script says next are always true. Pure.
 *
 * One function per match, given what you have done so far. tests/star/storyMatches.mts walks every route.
 *
 * What happens straight AFTER a match is the script's to say ("They get one back off a corner. Level."), so a match
 * ends on what your kicks made of it, and the next one starts from what the script has said since.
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
const was = (flags: Flags, key: string): number => (flags[key] === true ? 1 : 0);
/** The final at half-time: the script levels it, two each if you got both of yours, one each if not. */
const half = (f: Flags): number => (was(f, "final1.f1") && was(f, "final1.f2") ? 2 : 1);
/** Level at `n`, plus this kick. */
const level = (n: number, mine = 0): Beat => ({ score: [n + mine, n] });

const TELL: Record<string, Teller> = {
  firsthalf: (k) => ({ score: [2 + g(k("third")), 0] }),
  // 3-0 at half-time (Marv's three), pulled back to 3-3, and the pub's page says 4-3: if it isn't yours, it's somebody's.
  // The half-time kick is Dad in his coat: it does not count.
  sunday: (k, next) => {
    if (next === "first") return { score: [3, 0] };
    if (next === "pass") return { score: [3, 3], said: "The Red Lion get one back. Then two. Then three." };
    if (next || g(k("winner"))) return { score: [3 + g(k("winner")), 3] };
    return { score: [4, 3], said: "Their keeper kicks it out. It hits somebody and goes in." };
  },
  debut: (k) => ({ score: [1 + g(k("left")) + g(k("last")), 1] }),
  // Neither of these is a goal: a ball to Garrity, and the run that gets you pulled down.
  derby1: () => ({ score: [0, 1] }),
  derby2: (k) => ({ score: [g(k("penyou")) + g(k("penellis")), 1] }),
  // "Eighty-nine minutes. It goes in off Garrity's knee." is the script's, after a miss.
  semi: (k) => ({ score: [g(k("semileft")), 1] }),
  // "They hoof it, and it goes in off Garrity's knee. Two each." is the script's, after a goal.
  semi2: (k) => ({ score: [1 + g(k("semilast")), 1] }),
  fifth: (k) => ({ score: [4 + g(k("penme")) + g(k("penellis7")) + g(k("penmarv")), 4] }),
  // The half-time talk asks who had their big lad at corners.
  final1: (k, next) => {
    if (next === "f0") return { score: [0, 0] };
    return { score: [g(k("f1")) + g(k("f2")), 1], ...(next === "f1" ? { said: "Nine minutes. A corner. Their big lad. 0-1." } : {}) };
  },
  // The second half carries on from the real score, and every last minute starts level.
  secondmarv: (k, _n, f) => level(half(f), g(k("m1"))),
  lastmarv: (k, _n, f) => level(half(f) + was(f, "secondmarv.m1"), g(k("m2"))),
  secondpair: (k, _n, f) => level(half(f), g(k("p2"))),
  lastpair: (k, _n, f) => level(half(f) + was(f, "secondpair.p2"), g(k("p3"))),
  secondother: (_k, _n, f) => level(half(f)),
  // His penalty, for them. (The board keeps its order: yours first.)
  hispen: (k, _n, f) => ({ score: [half(f), half(f) + g(k("his"))] }),
  lastother: (k, _n, f) => level(half(f) + was(f, "hispen.his"), g(k("o2"))),
  secondalone: (k, _n, f) => level(half(f), g(k("a1"))),
  lastalone: (k, _n, f) => level(half(f) + was(f, "secondalone.a1"), g(k("a2"))),
};

/** Goals that are never on the board: a kick-about, a pass that ends with him, a run that ends with a whistle. */
const NEVER = new Set(["sunday.first", "sunday.pass", "debut.touch", "derby1.boo", "derby1.run", "final1.f0", "secondmarv.m0", "secondpair.p1", "secondother.o1"]);
/** Nobody is keeping score at the garages, in the cage or at training. (The cage's own marks are the board's.) */
const NO_SCORE = new Set(["roof", "trial", "trialgame", "garages1", "garages2", "garages3", "tape", "hedge", "cage1", "cage2", "cage3", "foot2"]);
export const counted = (matchId: string, momentId: string): boolean => !NO_SCORE.has(matchId) && !NEVER.has(`${matchId}.${momentId}`);
/** You are playing for them (Marv's penalty, against your own keeper): a goal goes up on their side of the board. */
const THEIRS = new Set(["hispen.his"]);

/** A match nobody has written down: your goals count, theirs stay as they were. */
const plain = (match: { id: string; start: string }, ids: string[]): Teller => (k) => { const s = parseStart(match.start); return { score: [s[0] + ids.reduce((n, id) => n + (counted(match.id, id) ? g(k(id)) : 0), 0), s[1]] }; };

export function parseStart(start: string): Score {
  const m = /^(\d+)\s*-\s*(\d+)$/.exec(start.trim());
  return m ? [Number(m[1]), Number(m[2])] : [0, 0];
}

/** The board before moment `next` (null: at the end), given the kicks so far. */
export function boardAt(match: { id: string; start: string; moments: { id: string }[] }, kicks: Record<string, Kick>, next: string | null, flags: Flags = {}): Beat {
  const tell = TELL[match.id] ?? plain(match, match.moments.map((m) => m.id));
  return tell((id) => kicks[id], next, flags);
}

/** The board in the second after a kick, before anything else happens: a goal goes up at once. */
export function boardAfterKick(before: Score, kick: Kick, matchId: string, momentId: string): Score {
  if (!kick.goal || !counted(matchId, momentId)) return before;
  return THEIRS.has(`${matchId}.${momentId}`) ? [before[0], before[1] + 1] : [before[0] + 1, before[1]];
}
