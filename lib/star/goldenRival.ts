/**
 * YOUR RIVAL FOR THE GOLDEN BALL (24 Dec 2026, from the full playtest: the
 * second half of a career had nothing new in it). The season you reach the
 * Premier League, one invented forward turns up at a giant abroad and stays
 * for the rest of your career. He scores all season while you do, he is on the
 * Golden Ball list every year, and he wins it when you don't earn it.
 *
 * He is always about as good as your own best seasons, never miles off, so the
 * race is close. His season is decided when it starts (seeded, never
 * Math.random), so the numbers you watch are the numbers on the night.
 *
 * He is INVENTED: the names below are not real footballers, on purpose.
 * Pure: no React.
 */
import type { CareerState } from "./types";
import { divisionOf } from "./calendar";
import { mulberry32 } from "./season";

export interface GoldenRival {
  name: string;
  club: string;
  /** The season he turned up. */
  since: number;
  /** Golden Balls he has won since. */
  balls: number;
  /** His season now: what he will finish on. */
  now: { season: number; goals: number; assists: number };
  /** Each finished season, his goals against yours. */
  past: { season: number; his: number; yours: number; won: "you" | "him" | null }[];
}

const FIRST = ["Matteo", "Rafael", "Luka", "Emil", "Ilyas", "Santi", "Noah", "Kofi"];
const LAST = ["Varenne", "Sorrentano", "Holmqvist", "Bravante", "Montclar", "Vesterholt", "Calderaz", "Okonjoh"];
const CLUBS = ["Real Madrid", "FC Barcelona", "FC Bayern München", "Paris Saint-Germain", "Inter"];

const seedOf = (c: Pick<CareerState, "player">, extra: number) => {
  let h = 2166136261;
  for (const ch of `${c.player.firstName}${c.player.lastName}${c.player.startYear}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h ^ (extra * 7919)) >>> 0;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** His finishing numbers this season: near your recent best, a little either side. */
function seasonFor(c: CareerState, season: number): GoldenRival["now"] {
  const rng = mulberry32(seedOf(c, season + 101));
  const recent = (c.seasonArchive ?? []).filter((r) => r.season >= season - 3).map((r) => r.goals ?? 0);
  const yours = Math.max(20, ...recent);
  return {
    season,
    goals: Math.round(clamp(0.62 * yours + 9 + (rng() - 0.5) * 14, 20, 42)),
    assists: Math.round(7 + rng() * 10),
  };
}

/** Called at the start of every season: he arrives with the Premier League, then plays on. */
export function rivalForSeason(c: CareerState): GoldenRival | undefined {
  const r = c.goldenRival;
  if (r) return r.now.season === c.season ? r : { ...r, now: seasonFor(c, c.season) };
  if (divisionOf(c) !== "premier") return undefined;
  const rng = mulberry32(seedOf(c, 1));
  const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length)];
  return { name: `${pick(FIRST)} ${pick(LAST)}`, club: pick(CLUBS), since: c.season, balls: 0, now: seasonFor(c, c.season), past: [] };
}

/** The season is over: write it down. `winner` is the name read out on the night. */
export function closeRivalSeason(c: CareerState, youWon: boolean, winner: string | undefined): GoldenRival | undefined {
  const r = c.goldenRival;
  if (!r || r.past.some((p) => p.season === c.season)) return r;
  const he = !youWon && winner === r.name;
  return {
    ...r, balls: r.balls + (he ? 1 : 0),
    past: [...r.past, { season: c.season, his: r.now.goals, yours: c.seasonStats.goals, won: youWon ? "you" : he ? "him" : null }],
  };
}

/** How much of the season has gone, 0 to 1 (your own fixtures). */
function gone(c: CareerState): number {
  const all = (c.fixtures ?? []).length;
  return all ? c.fixtures.filter((f) => f.played).length / all : 0;
}

/** His goals so far. */
export function rivalGoalsNow(c: CareerState): number {
  return c.goldenRival ? Math.round(c.goldenRival.now.goals * gone(c)) : 0;
}

export const rivalSurname = (r: GoldenRival) => r.name.split(" ").slice(1).join(" ");

/** Home's line while the race is close (nextBig.ts). */
export function rivalLine(c: CareerState): { id: "rival"; text: string; steps: number } | null {
  const r = c.goldenRival;
  if (!r || divisionOf(c) !== "premier" || gone(c) < 0.2) return null;
  const his = rivalGoalsNow(c), yours = c.seasonStats.goals, gap = his - yours;
  if (gap > 8) return null; // miles behind is not something you are close to
  const who = rivalSurname(r);
  const text = gap > 0 ? `${gap} goal${gap === 1 ? "" : "s"} behind ${who}` : gap === 0 ? `Level with ${who} on ${his} goals` : `${-gap} goal${gap === -1 ? "" : "s"} ahead of ${who}`;
  return { id: "rival", text, steps: Math.abs(gap) + 1.5 };
}
