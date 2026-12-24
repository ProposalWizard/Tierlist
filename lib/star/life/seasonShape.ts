/**
 * THE SEASON'S SHAPE (job J, 28 Nov 2026). Harry: "there could also be season long arcs."
 *
 * What a season-long story can read about the season you are in: which part of it this is (a phase),
 * where you sit in the table, how far from the top / safety / the play-offs, your form, games left.
 * Read only, from the real calendar (calendar.ts fixtureDate, the same dates the fixture list shows)
 * and the real table (career.league, sorted like LeagueScreen: points, goal difference, goals).
 * Nothing here is stored in the save.
 *
 * Phases (a condition word, `phase:<name>`; more than one can hold in a week):
 *   pre-season    before your first league game of the season (week 1, nothing played yet)
 *   opening-day   the first league round (week 1)
 *   autumn        round 2 to the end of November
 *   christmas     13 December to 2 January (Boxing Day, New Year)
 *   january       3 to 31 January (the January window)
 *   run-in        the last 8 league rounds (the last day included)
 *   last-day      the last league round
 *   over          the league is done (cup finals, play-offs, the summer)
 * A career with no real dates (no start year) reads the season by fraction instead.
 */
import type { CareerState, LeagueTeam } from "../types";
import { divisionOf, fixtureDate, matchweeksFor, relegationPlaces, type CareerDivision } from "../calendar";
import { autoPromotionPlaces } from "../playoffs";

export const SEASON_PHASES = ["pre-season", "opening-day", "autumn", "christmas", "january", "run-in", "last-day", "over"] as const;
export type SeasonPhase = (typeof SEASON_PHASES)[number];
export const isSeasonPhase = (p: string): p is SeasonPhase => (SEASON_PHASES as readonly string[]).includes(p);

/** The run-in is this many league rounds, the last day included. */
export const RUN_IN_ROUNDS = 8;

export interface SeasonView {
  phases: SeasonPhase[];
  /** 1 = top. 0 when your club is not in the table (no club yet). */
  position: number;
  teams: number;
  points: number;
  played: number;
  /** League rounds left to play (0 once the league is done). */
  gamesLeft: number;
  /** Points behind the leader (0 when you are top). */
  gapTop: number;
  /** Points clear at the top (0 unless you are top). */
  lead: number;
  /** Points you need to climb out of the drop (0 when you are out of it). */
  gapSafety: number;
  /** Points clear of the drop (0 when you are in it). */
  clearOfDrop: number;
  /** Points behind the last play-off place (0 when you are in or above them, or the division has none). */
  gapPlayoffs: number;
  /** Points from your last 5 league games (0-15). */
  form: number;
  /** The last 5 league results, oldest first: "WWDLW". */
  formLine: string;
  top: boolean;
  inDropZone: boolean;
  inPlayOffs: boolean;
  inPromotion: boolean;
  /** The club top of the table now. */
  leader: string;
}

export function sortTable(league: LeagueTeam[]): LeagueTeam[] {
  return [...league].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor);
}

/** Play-off places after the automatic ones (none in the Premier League; North/South 2nd-7th). */
export function playOffPlaces(d: CareerDivision): number {
  if (d === "premier") return 0;
  if (d === "national_league_north" || d === "national_league_south") return 6;
  return 4;
}

/** The phases of week `week` in a season of `rounds` league rounds. `played` = your league games so far. */
export function phasesAt(c: Pick<CareerState, "season" | "player">, week: number, rounds: number, played: number, d: CareerDivision): SeasonPhase[] {
  const out: SeasonPhase[] = [];
  if (week > rounds) return ["over"];
  if (week <= 1 && played === 0) out.push("pre-season");
  if (week === 1) out.push("opening-day");
  const start = Number(c.player?.startYear);
  const date = Number.isFinite(start) ? fixtureDate(start, c.season, Math.max(1, week), "saturday", d).getTime() : NaN;
  if (Number.isFinite(date)) {
    const t = new Date(date);
    const m = t.getUTCMonth(), day = t.getUTCDate();
    const md = m * 100 + day;
    if (week >= 2 && m >= 7 && m <= 10) out.push("autumn");
    if (md >= 1113 || (m === 0 && day <= 2)) out.push("christmas");
    if (m === 0 && day >= 3) out.push("january");
  } else {
    const f = week / rounds;
    if (week >= 2 && f < 0.36) out.push("autumn");
    else if (f >= 0.42 && f < 0.52) out.push("christmas");
    else if (f >= 0.52 && f < 0.66) out.push("january");
  }
  if (week > rounds - RUN_IN_ROUNDS) out.push("run-in");
  if (week === rounds) out.push("last-day");
  return out;
}

/** The last 5 league results as letters, oldest first. */
function formOf(c: CareerState): string {
  const rows = (c.fixtures ?? []).filter((f) => f.played && !f.watch && (!f.kind || f.kind === "league"))
    .sort((a, b) => a.week - b.week).slice(-5);
  return rows.map((f) => {
    const us = (f.home ? f.homeScore : f.awayScore) ?? 0, them = (f.home ? f.awayScore : f.homeScore) ?? 0;
    return us > them ? "W" : us < them ? "L" : "D";
  }).join("");
}

export function seasonOf(c: CareerState): SeasonView {
  const d = divisionOf(c);
  const rounds = matchweeksFor(d);
  const table = sortTable(c.league ?? []);
  const i = table.findIndex((t) => t.name === c.player.club);
  const me = i >= 0 ? table[i] : null;
  const pts = me?.points ?? 0;
  const played = me?.played ?? 0;
  const n = table.length;
  const drop = n ? Math.min(relegationPlaces(d), n - 1) : 0;
  const auto = d === "premier" ? 0 : autoPromotionPlaces(d);
  const po = playOffPlaces(d);
  const at = (k: number) => table[Math.max(0, Math.min(n - 1, k))]?.points ?? 0;
  const pos = i + 1;
  const inDrop = !!me && drop > 0 && pos > n - drop;
  const safeLine = n - drop; // the last safe place (1-based)
  const formLine = formOf(c);
  return {
    phases: phasesAt(c, c.week, rounds, played, d),
    position: me ? pos : 0,
    teams: n,
    points: pts,
    played,
    gamesLeft: Math.max(0, rounds - played),
    gapTop: me ? Math.max(0, at(0) - pts) : 0,
    lead: me && pos === 1 && n > 1 ? pts - at(1) : 0,
    gapSafety: inDrop ? Math.max(0, at(safeLine - 1) - pts) : 0,
    clearOfDrop: me && !inDrop && drop > 0 ? pts - at(safeLine) : 0,
    gapPlayoffs: me && po > 0 && pos > auto + po ? Math.max(0, at(auto + po - 1) - pts) : 0,
    form: Array.from(formLine).reduce((s, r) => s + (r === "W" ? 3 : r === "D" ? 1 : 0), 0),
    formLine,
    top: !!me && pos === 1,
    inDropZone: inDrop,
    inPlayOffs: !!me && po > 0 && pos > auto && pos <= auto + po,
    inPromotion: !!me && auto > 0 && pos <= auto,
    leader: table[0]?.name ?? "",
  };
}

/** "1st", "2nd", "23rd". */
export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
  return `${n}${s}`;
}

/** What `{season.<key>}` can say in a line. */
export const SEASON_KEYS = ["position", "pos", "points", "gapTop", "lead", "gapSafety", "clearOfDrop", "gapPlayoffs", "gamesLeft", "form", "formLine", "goals", "teams", "leader", "played"] as const;

export function seasonWord(c: CareerState, key: string): string | undefined {
  const s = seasonOf(c);
  switch (key) {
    case "position": return s.position ? ordinal(s.position) : "nowhere";
    case "pos": return String(s.position);
    case "goals": return String(c.seasonStats?.goals ?? 0);
    case "formLine": return s.formLine || "nothing yet";
    case "leader": return s.leader || "nobody";
    case "points": case "gapTop": case "lead": case "gapSafety": case "clearOfDrop": case "gapPlayoffs": case "gamesLeft": case "form": case "teams": case "played":
      return String(s[key]);
  }
  return undefined;
}
