/**
 * THE RULES ROUND FOUR STORY GAMES WITH A BALL (story world plan 5a, D5, D6, D7, D10).
 *
 * Every kick in these games is the REAL match engine's (components/star/life/StoryModes2.tsx mounts
 * EngineFeature; one-engine skill, RUL-ENG-002). This file only decides what is around the kicks:
 * the score, whose turn it is, what the other side does when it is not your kick (rolled, as the
 * crossbar challenge rolls his five), and how a picture is trimmed to the game (who is on the pitch).
 * It never moves a ball. Pure and seeded, so the tests and the dice read it too.
 *
 *  - duel-1v1           "First to three" (legends-boots): your goes are one-on-ones on the engine
 *                       against him as the one defender; his goes are rolled against your legs.
 *  - head-tennis        "Over the physio bed" (head-tennis): headers on the engine over a bed laid
 *                       across the pitch. Clear the bed and land it in: he has to head it back
 *                       (rolled); first to eleven.
 *  - testimonial-match  "The charity match" (the-charity-match): four of your chances on the engine,
 *                       the rest of the game rolled, two sides with made-up names.
 *  - five-a-side        "Wednesday fives" (wednesday-fives): THE FIVE-A-SIDE PROFILE below. Two short
 *                       halves of your chances; each picture is trimmed to five a side.
 */
import type { Scenario, ScenarioKind } from "../canvasEngine";
import { CX, GOAL_H, POST_L, POST_R } from "../pitch";
import { mulberry32 } from "../season";

const clamp01 = (v: number, lo = 0.05, hi = 0.95) => Math.max(lo, Math.min(hi, v));

// ── D5: the 1v1 duel ────────────────────────────────────────────────────────

export const DUEL_TO = 3;

/** His go: does he score past you? His rating against your legs (pace and power). Reasoned: an even
 *  match is a coin toss; ten points either way moves it about 7 in 100. */
export function duelHisGo(rng: () => number, his: number, yourPace: number, yourPower: number): { scored: boolean; how: string } {
  const p = clamp01(0.5 + (his - (yourPace + yourPower) / 2) / 140);
  const scored = rng() < p;
  const r = rng();
  const how = scored
    ? r < 0.34 ? "He drops the shoulder and slots it" : r < 0.67 ? "He goes round you and rolls it in" : "He shoots early, low, in"
    : r < 0.34 ? "You nick it off his toe" : r < 0.67 ? "He shoots, the keeper holds it" : "He drags it wide";
  return { scored, how };
}

/** Whose go is next: you start, then turn and turn about. */
export const duelYourGo = (goes: number) => goes % 2 === 0;

/** One defender (him) and the keeper: the defender nearest the ball stays, the rest go off the pitch.
 *  The move starts in the middle third (you, the ball and him moved across together, the keeper in his
 *  goal): the engine's one-on-one can start out wide, with you half off a phone's screen. */
export function duelPicture(sc: Scenario, rng: () => number = Math.random): Scenario {
  const dx = CX + (rng() - 0.5) * 8 - sc.ball.x;
  const mv = (p: { x: number } | null | undefined) => { if (p) p.x += dx; };
  mv(sc.ball); mv(sc.player); mv(sc.follower);
  for (const d of sc.defenders) { d.x += dx; const h = d as { homeX?: number }; if (typeof h.homeX === "number") h.homeX += dx; }
  for (const t of sc.teammates) t.x += dx;
  if (sc.defenders.length > 1) {
    const b = sc.ball;
    const near = [...sc.defenders].sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
    sc.defenders = [near];
  }
  return sc;
}

// ── D6: head tennis ─────────────────────────────────────────────────────────

export const HEAD_TENNIS_TO = 11;
/** The physio bed, laid across the pitch between you and the goal line (pitch metres). Look and line
 *  only: the engine never reads it (a CanvasMarker "skip" draws it). */
export const BED = { y: 2.2, halfLen: 1.0, halfW: 0.35, h: 0.78 };
/** The court: the goal mouth's width either side of the middle, and the ceiling. */
export const COURT = { halfWidth: (POST_R - POST_L) / 2, ceiling: GOAL_H + 0.6 };

export type HeaderCall = "in" | "bed" | "wide" | "ceiling" | "short";

/**
 * Where a header went. `overBed`: its height as it passed the bed (null: it never got there);
 * `atLine`: where it was when the chance ended (the engine's own resolve point).
 */
export function callHeader(overBed: number | null, atLine: { x: number; y: number; z: number } | null): HeaderCall {
  if (overBed === null) return "short";
  if (overBed < BED.h) return "bed";
  if (!atLine) return "short";
  if (Math.abs(atLine.x - CX) > COURT.halfWidth + 0.5) return "wide";
  if (atLine.z > COURT.ceiling) return "ceiling";
  return "in";
}

export const HEADER_WORDS: Record<HeaderCall, string> = { in: "OVER", bed: "INTO THE BED", wide: "WIDE", ceiling: "OFF THE CEILING", short: "SHORT" };

/** He heads it back: harder the nearer a corner of the court it lands. Reasoned: about 6 in 10 back. */
export function hisReturn(rng: () => number, his: number, landedX: number | null): boolean {
  const corner = landedX === null ? 0 : Math.min(1, Math.abs(landedX - CX) / COURT.halfWidth);
  return rng() < clamp01(0.62 + (his - 65) / 200 - corner * 0.3, 0.15, 0.9);
}

/** First to eleven. */
export const headTennisOver = (you: number, him: number) => you >= HEAD_TENNIS_TO || him >= HEAD_TENNIS_TO;

/** Head tennis: no keeper, no goal, no box, no defender; the crosser stays (he feeds it). */
export function headTennisPicture(sc: Scenario): Scenario {
  sc.defenders = [];
  return sc;
}

// ── D7: the charity match ───────────────────────────────────────────────────

/** Your chances, in order: the match's own kinds, one in each ten minutes or so. */
export const CHARITY_KINDS: ScenarioKind[] = ["one_on_one", "cutback", "long_range", "header"];
export const CHARITY_MINUTES = [9, 18, 29, 37];

/** "locals v old pros" → ["Locals", "Old Pros"]. You captain the first. */
export function charitySides(words: string | undefined): [string, string] {
  const [a, b] = (words ?? "locals v old pros").split(/\s+v\s+/i);
  const title = (s: string) => s.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  return [title(a || "Locals"), title(b || "Old Pros")];
}

/**
 * The rest of the game, rolled once at kick-off from the seed: the goals your team-mates score and the
 * goals the other side scores, each with its minute. An even game (reasoned: a friendly with old pros
 * finishes about 3-3 on average).
 */
export function charityRest(seed: number, minutes = 40): { ours: number[]; theirs: number[] } {
  const r = mulberry32(seed * 31 + 7);
  const roll = (mean: number) => { const out: number[] = []; for (let m = 2; m < minutes; m += 2) if (r() < mean / (minutes / 2)) out.push(m); return out; };
  return { ours: roll(1.3), theirs: roll(2.4) };
}

// ── D10: five-a-side (THE FIVE-A-SIDE PROFILE) ──────────────────────────────

/**
 * A new EnginePlay profile, never the old FiveASide.tsx copy: the real match's ball, kick, contact,
 * flight and keeper, in a picture trimmed to five a side (you and three team-mates, four of them
 * and their keeper), no penalty box drawn, two short halves of your chances.
 *
 * Not in it, on purpose: the small goal. The goal is the engine's own size; a smaller one needs a new
 * dial on the engine listed in the one-engine guard's TEST_ONLY, and this job may not edit the guard.
 */
export const FIVES = {
  side: 5,
  /** Outfield men a side in the picture (the keeper is the fifth). */
  outfield: 4,
  halves: 2,
  /** Your chances a half. */
  chancesPerHalf: 3,
  /** The kinds a five-a-side chance can be (the engine's own pictures). */
  /** Ones that start in open play: a byline chance (cutback, tight angle) starts under the score bar. */
  kinds: ["one_on_one", "through_ball", "long_range", "one_on_one", "through_ball", "long_range"] as ScenarioKind[],
  /** A heavy challenge on you, per chance (rolled; shown at the end: "whether you got kicked"). */
  kickedChance: 0.18,
  /** The scene: what the cage has (no 18-yard box). */
  scene: { box: false },
} as const;

/** Trim the engine's picture to five a side: the defenders nearest the ball and the team-mates
 *  nearest you stay, the rest go. Nobody is moved; nothing about the ball changes. */
export function fivesPicture(sc: Scenario): Scenario {
  const b = sc.ball, p = sc.player;
  const d = (a: { x: number; y: number }, o: { x: number; y: number }) => Math.hypot(a.x - o.x, a.y - o.y);
  if (sc.defenders.length > FIVES.outfield) sc.defenders = [...sc.defenders].sort((x, y) => d(x, b) - d(y, b)).slice(0, FIVES.outfield);
  if (sc.teammates.length > FIVES.outfield - 1) sc.teammates = [...sc.teammates].sort((x, y) => d(x, p) - d(y, p)).slice(0, FIVES.outfield - 1);
  if (sc.secondaryRunners.length > 1) sc.secondaryRunners = sc.secondaryRunners.slice(0, 1);
  return sc;
}

/** Their goals in a half (rolled from the seed): the plumbers are decent. */
export function fivesTheirs(seed: number, half: number, strength = 60): number {
  const r = mulberry32(seed * 13 + half * 101);
  let g = 0;
  for (let i = 0; i < 6; i++) if (r() < 0.16 + (strength - 60) / 400) g++;
  return g;
}

/** Your team-mates' own goals in a half, away from your chances (rolled). */
export function fivesOurs(seed: number, half: number): number {
  const r = mulberry32(seed * 17 + half * 211);
  let g = 0;
  for (let i = 0; i < 6; i++) if (r() < 0.12) g++;
  return g;
}

/** Did you get kicked on this chance (rolled; the same seed, the same knocks)? */
export const fivesKicked = (seed: number, chance: number) => mulberry32(seed * 29 + chance * 7)() < FIVES.kickedChance;
