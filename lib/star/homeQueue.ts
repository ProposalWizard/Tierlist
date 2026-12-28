/**
 * ONE POP-UP AT A TIME ON HOME (J6 and K24, Harry, 25 Dec 2026).
 *
 * Everything that can pop up on Home waits here, and `nextPop` says which ONE
 * shows. The next shows when you close the last. Before this the manager's
 * office could be covered by "Your first goal", and an achievement card landed
 * on top of a story card.
 *
 * THE ORDER
 *   0 a match you left      "Match not finished", when the game opens again
 *   1 a person needs you    the dugout news, the last warning or being
 *                           dropped (youth.ts), the armband, set pieces
 *   2 something you earned  unlocked by you, a star rating, Player of the
 *                           Month, an achievement or a record, a new opening
 *                           (loading/openings.ts), then the short "+N energy" line
 *   3 something new opened  a pointer, a story card, a new part of the game, a
 *                           new move. ONE A WEEK: the next waits a week
 *   4 news                  breaking news
 *
 * THE FIRST THREE MATCHES keep the story's own order (lib/star/story.ts): your
 * signing's news opens the career, the pointers and people follow, and nothing
 * waits a week. The office still comes first.
 *
 * A pop-up that is already up stays up: something more urgent that arrives
 * meanwhile is next, it never takes the card away. The "?" pointer you asked
 * for (and the finger a card's own button sends) goes before everything.
 *
 * Pure: page.tsx gathers what is waiting and draws the answer.
 * Test: tests/star/homeQueue.mts.
 */
import type { CareerState } from "./types";
import type { Beat } from "./story";
import { gamesPlayed } from "./unlocks";

export type HomePop =
  | "help" | "match"
  | "dugout" | "youth" | "captain" | "setpiece"
  | "chain" | "star" | "potm" | "earned" | "achievement" | "opening" | "energy"
  | "tour" | "beat" | "garden" | "opened" | "mechanic"
  | "news";

export const POP_ORDER: readonly HomePop[] = [
  "help", "match",
  "dugout", "youth", "captain", "setpiece",
  "chain", "star", "potm", "earned", "achievement", "opening", "energy",
  "tour", "beat", "garden", "opened", "mechanic",
  "news",
];
/** The first matches of a new career, in the order they always came. */
export const EARLY_ORDER: readonly HomePop[] = [
  "help", "match",
  "dugout", "youth", "captain",
  "chain", "star", "news", "potm", "earned", "achievement", "opening", "opened", "energy",
  "tour", "beat", "garden", "mechanic", "setpiece",
];

/** What is waiting: each kind with the name of the one it would show ("beat": "phone"). */
export type Waiting = Partial<Record<HomePop, string | null | false | undefined>>;
export interface Turn { pop: HomePop; id: string }

/** Matches a new career plays in the story's own order. */
export const EARLY_MATCHES = 3;
export function earlyDays(c: Pick<CareerState, "unlocks" | "careerStats" | "fixtures">): boolean {
  return !!c.unlocks && gamesPlayed(c) <= EARLY_MATCHES;
}

/** The one that shows now, or null. `current` = the one that is up already. */
export function nextPop(waiting: Waiting, early: boolean, current: Turn | null = null): Turn | null {
  if (waiting.help) return { pop: "help", id: waiting.help };
  if (current && waiting[current.pop] === current.id) return current;
  for (const pop of early ? EARLY_ORDER : POP_ORDER) {
    const id = waiting[pop];
    if (id) return { pop, id };
  }
  return null;
}

// ── One new thing a week ────────────────────────────────────────────────────

const weekKey = (c: Pick<CareerState, "season" | "week">) => `${c.season}:${c.week}`;
/** The story cards that can come at any time later on: each counts as a new thing.
 *  The first matches' own cards (boots, training, the can, the phone, the Shop) never wait. */
const LATE_BEATS: readonly Beat[] = ["starpass", "stats", "sponsor"];

/** May a new thing be announced now? Yes in the first matches, else once a week. */
export function newThingDue(c: Pick<CareerState, "unlocks" | "careerStats" | "fixtures" | "season" | "week">, beat?: Beat): boolean {
  if (!c.unlocks || earlyDays(c)) return true;
  if (beat && !LATE_BEATS.includes(beat)) return true;
  return c.unlocks.newAt !== weekKey(c);
}

/** A new thing was announced: the next one waits for next week. */
export function markNewThing(c: CareerState): CareerState {
  if (!c.unlocks || c.unlocks.newAt === weekKey(c)) return c;
  return { ...c, unlocks: { ...c.unlocks, newAt: weekKey(c) } };
}

// ── Achievement cards waiting their turn ────────────────────────────────────

export interface AchCards<S> { items: { label: string; description: string }[]; star?: { from: S; to: S } }
/** More achievements while some still wait: one set, none lost, none twice, the star bar from the first to the last. */
export function addAchCards<S>(was: AchCards<S> | null, more: AchCards<S>): AchCards<S> {
  if (!was) return more;
  const items = [...was.items, ...more.items.filter((m) => !was.items.some((w) => w.label === m.label))];
  const star = was.star && more.star ? { from: was.star.from, to: more.star.to } : was.star ?? more.star;
  return { items, ...(star ? { star } : {}) };
}
