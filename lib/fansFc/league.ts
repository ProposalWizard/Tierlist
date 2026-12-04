/**
 * lib/fansFc/league.ts — Fans FC's league: who is in it, the fixtures and the
 * table (Harry, 1 Dec 2026). Pure, light (no engine imports): the page and the
 * tests load it as is. The matches are played in play.ts.
 *
 * 16 clubs: Fans FC and 15 invented Sunday league sides, so 30 matchdays, one
 * a day. Fixtures come from the career's own round-robin (season.ts
 * buildSeasonFixtures), handed in by play.ts / the page so this file stays
 * free of the star imports. Their level is the game's lowest ladder level
 * (DIVISION_LEVEL.step3 = 50, lib/star/world/clubRating.ts), a few points
 * either way.
 */
import type { FansMatch, OtherResult } from "./types";

/** Fans FC's place in the fixture list. Its display name can change (the Day 1 vote), this never does. */
export const FANS = "__FANS__";

/** Invented clubs. None is a real club. */
export const OPPONENTS: readonly string[] = [
  "Ashworth Rovers", "Kingsmead Athletic", "Red Lion FC", "Brook Lane United", "Sporting Hollins",
  "Old Parkonians", "Millbank Wanderers", "Dog and Duck FC", "AFC Bramley Vale", "Hatherley Town",
  "Real Ale Madrid", "Inter Mildew", "Crossways Celtic", "Fernhill Albion", "Lockside Saints",
];

export const LEAGUE_CLUBS: readonly string[] = [FANS, ...OPPONENTS];
/** One round-robin there and back: 15 × 2. */
export const MATCHDAYS = (LEAGUE_CLUBS.length - 1) * 2;
/** The game's lowest ladder level (DIVISION_LEVEL.step3). Kept as a number here so this file stays light; tests check it matches. */
export const LEAGUE_LEVEL = 50;

/** A small fixed spread around the league level, from the club's name. */
export function opponentStrength(club: string): number {
  let h = 2166136261;
  for (let i = 0; i < club.length; i++) { h ^= club.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return LEAGUE_LEVEL - 4 + (h % 9); // 46..54
}

export interface TableRow {
  club: string;
  isFans: boolean;
  played: number; won: number; drawn: number; lost: number;
  gf: number; ga: number; gd: number; points: number;
}

/** Every result in the league so far: ours and the rest of each round. */
export function allResults(matches: readonly FansMatch[]): OtherResult[] {
  const out: OtherResult[] = [];
  for (const m of matches) {
    out.push(m.home
      ? { home: FANS, away: m.opponent, hs: m.goals_for, as: m.goals_against }
      : { home: m.opponent, away: FANS, hs: m.goals_against, as: m.goals_for });
    for (const o of m.events?.others ?? []) out.push(o);
  }
  return out;
}

/** The league table: 3 for a win, 1 for a draw; then goal difference, goals scored, name. */
export function computeTable(matches: readonly FansMatch[], fansName: string): TableRow[] {
  const rows = new Map<string, TableRow>(LEAGUE_CLUBS.map((c) => [c, {
    club: c === FANS ? fansName : c, isFans: c === FANS,
    played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0,
  }]));
  for (const r of allResults(matches)) {
    const H = rows.get(r.home), A = rows.get(r.away);
    if (!H || !A) continue;
    H.played++; A.played++;
    H.gf += r.hs; H.ga += r.as; A.gf += r.as; A.ga += r.hs;
    if (r.hs > r.as) { H.won++; A.lost++; H.points += 3; }
    else if (r.hs < r.as) { A.won++; H.lost++; A.points += 3; }
    else { H.drawn++; A.drawn++; H.points++; A.points++; }
  }
  const list = Array.from(rows.values());
  for (const t of list) t.gd = t.gf - t.ga;
  return list.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf || a.club.localeCompare(b.club));
}

/** Our fixture on a day, from the league's fixture list. */
export function fixtureFor(day: number, fixtures: readonly { week: number; home: string; away: string }[]): { opponent: string; home: boolean } | null {
  const f = fixtures.find((x) => x.week === day && (x.home === FANS || x.away === FANS));
  if (!f) return null;
  return f.home === FANS ? { opponent: f.away, home: true } : { opponent: f.home, home: false };
}

/** "W 2-1", "D 0-0", "L 1-3". */
export function resultWord(m: Pick<FansMatch, "goals_for" | "goals_against">): "W" | "D" | "L" {
  return m.goals_for > m.goals_against ? "W" : m.goals_for < m.goals_against ? "L" : "D";
}
