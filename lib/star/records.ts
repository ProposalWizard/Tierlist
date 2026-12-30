import type { CareerState, Fixture } from "./types";
import { divisionOf, type CareerDivision } from "./calendar";

/**
 * RECORDS.
 *
 * The Achievements tab's second half: not "did you do X at all" but "did you
 * do it better than the real Premier League has ever seen it done". A short,
 * hand-picked, high-confidence starting list — more is meant to be added here
 * as they come to mind, the same way ACHIEVEMENTS (achievements.ts) grew.
 *
 * "season"/"match" records are measured against your best SEASON or best
 * SINGLE MATCH ever, not a running career total — `leagueSeasonStats` (the
 * league-only tally the Golden Boot/Assist King already use) resets every
 * rollover, so `personalBests` on CareerState remembers the high-water mark
 * across seasons (see `updatePersonalBests`, folded in by `advanceSeason`).
 * "career" records need no such snapshot: `careerLeagueStats` is already a
 * running total that is never reset, so `progress` reads it straight.
 *
 * Every record here is Premier-League-specific by the nature of the real
 * numbers being compared against, so a Championship season contributes
 * nothing toward one — `divisionOf(c) !== "premier"` opts a season out
 * of `seasonValue` rather than counting a lesser division's goals against a
 * top-flight record.
 */

export type RecordScope = "season" | "match" | "career";

export interface RecordDef {
  id: string;
  label: string;
  holder: string;
  /** When it happened — a season ("2022/23") or, for a shared record, looser. */
  achieved: string;
  value: number;
  unit: string;
  scope: RecordScope;
  description: string;
  /**
   * This season's (or this match's) contribution toward the record, read at
   * rollover to update `personalBests`. Only meaningful for "season"/"match"
   * scope — "career" records read `careerLeagueStats` directly instead and
   * leave this unset. Returns null for a season that cannot count (played in
   * the Championship, or no league fixtures yet).
   */
  seasonValue?: (c: CareerState) => number | null;
  /** Your best-ever showing against this record, right now. */
  progress: (c: CareerState) => number;
}

function playedLeagueFixtures(c: CareerState): Fixture[] {
  return c.fixtures.filter(f => f.kind === "league" && f.played);
}

/** The higher of your locked-in personal best and this season's live number,
 *  so mid-season progress shows immediately rather than waiting for rollover. */
function seasonBest(c: CareerState, id: string, live: (c: CareerState) => number | null): number {
  const locked = c.personalBests?.[id] ?? 0;
  const now = live(c);
  return now === null ? locked : Math.max(locked, now);
}

/**
 * Your Premier League career so far: league games played in the Premier
 * League only (Mikey's playtest, 21 Oct 2026: 48 goals, 58 games and 56
 * assists counted toward the PL records from League One). A save from before
 * `careerPlStats` has no split: it keeps its old all-league numbers only if
 * it has ever been in the Premier League, otherwise it starts from zero.
 */
export function plCareer(c: CareerState): { goals: number; assists: number; appearances: number } {
  if (c.careerPlStats) return c.careerPlStats;
  const everPl = divisionOf(c) === "premier" || (c.seasonHistory ?? []).some(h => h.division === "premier");
  return everPl && c.careerLeagueStats ? c.careerLeagueStats : { goals: 0, assists: 0, appearances: 0 };
}

const plAssistsSeason = (c: CareerState) => (divisionOf(c) !== "premier" ? null : c.leagueSeasonStats?.assists ?? 0);
const plGoalsSeason = (c: CareerState) => (divisionOf(c) !== "premier" ? null : c.leagueSeasonStats?.goals ?? 0);
const plGoalsMatch = (c: CareerState) => {
  if (divisionOf(c) !== "premier") return null;
  const games = playedLeagueFixtures(c);
  return games.length ? Math.max(...games.map(f => f.userGoals ?? 0)) : null;
};

export const RECORDS: RecordDef[] = [
  {
    id: "pl-assists-season",
    label: "Most Assists in a Premier League Season",
    holder: "Bruno Fernandes",
    achieved: "2025/26",
    value: 21,
    unit: "assists",
    scope: "season",
    description: "21 assists across a single 38-game Premier League campaign.",
    seasonValue: plAssistsSeason,
    progress: (c) => seasonBest(c, "pl-assists-season", plAssistsSeason),
  },
  {
    id: "pl-goals-season",
    label: "Most Goals in a Premier League Season",
    holder: "Erling Haaland",
    achieved: "2022/23",
    value: 36,
    unit: "goals",
    scope: "season",
    description: "36 goals in a single 38-game Premier League campaign, in his debut season at Manchester City.",
    seasonValue: plGoalsSeason,
    progress: (c) => seasonBest(c, "pl-goals-season", plGoalsSeason),
  },
  {
    id: "pl-goals-match",
    label: "Most Goals in a Single Premier League Match",
    holder: "Held jointly — Andy Cole, Alan Shearer, Jermain Defoe and others",
    achieved: "several occasions",
    value: 5,
    unit: "goals",
    scope: "match",
    description: "5 goals in one Premier League match, a mark reached by a handful of strikers across the competition's history.",
    seasonValue: plGoalsMatch,
    progress: (c) => seasonBest(c, "pl-goals-match", plGoalsMatch),
  },
  {
    id: "pl-goals-career",
    label: "Most Premier League Goals (Career)",
    holder: "Alan Shearer",
    achieved: "1992–2006",
    value: 260,
    unit: "goals",
    scope: "career",
    description: "260 goals across a whole Premier League career — the competition's all-time top scorer.",
    progress: (c) => plCareer(c).goals,
  },
  {
    id: "pl-appearances-career",
    label: "Most Premier League Appearances (Career)",
    holder: "James Milner",
    achieved: "2002–2026",
    value: 658,
    unit: "appearances",
    scope: "career",
    description: "658 Premier League appearances across twenty-four seasons.",
    progress: (c) => plCareer(c).appearances,
  },
  // ── Roadmap #4 (11 Oct 2026) ──
  {
    id: "pl-assists-career",
    label: "Most Premier League Assists (Career)",
    holder: "Ryan Giggs",
    achieved: "1992–2014",
    value: 162,
    unit: "assists",
    scope: "career",
    description: "162 Premier League assists, all for Manchester United.",
    progress: (c) => plCareer(c).assists,
  },
  {
    id: "pl-scoring-run",
    label: "Most Consecutive Premier League Matches Scored In",
    holder: "Jamie Vardy",
    achieved: "2015/16",
    value: 11,
    unit: "matches",
    scope: "career",
    description: "Scored in 11 Premier League matches in a row for Leicester City, on the way to the title.",
    progress: (c) => c.feats?.bestPlScoringRun ?? 0,
  },
  {
    id: "pl-hat-tricks-career",
    label: "Most Premier League Hat-tricks (Career)",
    holder: "Sergio Agüero",
    achieved: "2011–2021",
    value: 12,
    unit: "hat-tricks",
    scope: "career",
    description: "12 Premier League hat-tricks for Manchester City.",
    progress: (c) => c.feats?.plHatTricks ?? 0,
  },
  {
    id: "pl-biggest-win",
    label: "Biggest Premier League Win",
    holder: "Manchester United (v Ipswich, 1995), and since",
    achieved: "several occasions",
    value: 9,
    unit: "goal margin",
    scope: "match",
    description: "A nine-goal winning margin — 9-0 — the biggest the Premier League has seen.",
    progress: (c) => c.feats?.bestPlWinMargin ?? 0,
  },
  {
    id: "england-caps",
    label: "Most England Caps",
    holder: "Peter Shilton",
    achieved: "1970–1990",
    value: 125,
    unit: "caps",
    scope: "career",
    description: "125 caps for England, the national record. Your caps count whichever country you play for.",
    progress: (c) => c.caps ?? 0,
  },
];

/** Whether your best-ever showing against a record has actually beaten it. */
export function recordBeaten(c: CareerState, r: RecordDef): boolean {
  return r.progress(c) >= r.value;
}

/** Where your best season in a league is kept in `personalBests` (V25: leagueRecords.ts). */
export const leagueBestKey = (division: CareerDivision, id: "goals" | "assists") => `${division}:${id}`;

/**
 * Folds the season just finished into `personalBests`, taking the higher of
 * what was already locked in and what this season (or its best single match)
 * produced. Called from `advanceSeason`, on the CareerState from BEFORE the
 * rollover resets `leagueSeasonStats`/`fixtures` — the only moment this
 * season's numbers are still readable.
 */
export function updatePersonalBests(c: CareerState): Record<string, number> {
  const best = { ...(c.personalBests ?? {}) };
  for (const r of RECORDS) {
    if (!r.seasonValue) continue;
    const v = r.seasonValue(c);
    if (v !== null) best[r.id] = Math.max(best[r.id] ?? 0, v);
  }
  for (const id of ["goals", "assists"] as const) {
    const v = c.leagueSeasonStats?.[id] ?? 0, k = leagueBestKey(divisionOf(c), id);
    if (v > (best[k] ?? 0)) best[k] = v;
  }
  return best;
}
