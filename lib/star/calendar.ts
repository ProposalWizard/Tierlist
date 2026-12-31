/**
 * THE SEASON CALENDAR.
 *
 * One place that knows two things: which matchweek every fixture in a season
 * belongs to, and what date that is.
 *
 * ── Why the slots are hard-coded ──
 *
 * They used to be fractions of the season — a cup round at 30%, the next at 50%
 * — which was written to survive a division of any size. It survived it by
 * producing a calendar nobody recognises: a League Cup final in February on one
 * save and in March on another, and two competitions landing on the same week
 * whenever the rounding went against them.
 *
 * These are the slots the PL Draft has used all along (see
 * components/draft/DraftResult.tsx, `buildSchedule`). Copying them exactly means
 * the two game modes describe the same season, which is the point — a player who
 * knows the FA Cup quarter-final is week 22 in one should not have to relearn it
 * in the other.
 *
 * Three exceptions since B13 (20 Oct 2026, Harry: "do a full pass over all
 * the fixtures"), because the career has real dates and the Draft does not:
 * the European final is week 36 (not 38), a Premier League club in Europe
 * plays the cups on their own weekends (LEAGUE_CUP_SLOTS_IN_EUROPE,
 * FA_CUP_SLOTS_IN_EUROPE), and the play-offs have their own days
 * (PLAY_OFF_SLOTS). tests/star/fixtureClashes.mts plays every division and
 * every competition and fails on any clash.
 *
 * ── Why dates and not just weeks ──
 *
 * "Week 25" is a number in a fixture list. "Sat 14 Feb" is a season. The English
 * game runs on a rhythm — league on Saturday, cups and Europe in midweek — and
 * once the calendar knows real dates it can be shown that way, sorted that way,
 * and talked about that way in the media feed.
 *
 * Nothing here decides WHO you play. That is the draw, and it lives in cups.ts
 * and euro.ts. This only decides when.
 */

import { breakSaturdays, seasonWindows } from "./intl/windows";

// ── The slots ───────────────────────────────────────────────────────────────

/** A season is thirty-eight league weeks. */
export const MATCHWEEKS = 38;

/**
 * Fixtures that happen before a ball is kicked in the league.
 *
 * Both are one-off matches earned by LAST season, which is why a first season
 * can never have either.
 */
export const PRE_SEASON_WEEK = 0;

/**
 * The two domestic cups.
 *
 * The League Cup semi-final is two-legged and the FA Cup's is not, which is both
 * how they actually work and why the League Cup needs six slots for five rounds.
 * Both finals are played after the league finishes.
 */
export const LEAGUE_CUP_SLOTS: CupSlot[] = [
  { round: "Round of 32", week: 3 },
  { round: "Round of 16", week: 8 },
  { round: "Quarter-Final", week: 16 },
  { round: "Semi-Final", week: 25, leg: 1 },
  { round: "Semi-Final", week: 28, leg: 2 },
  { round: "Final", week: POST_SEASON(1) },
];

/**
 * The FA Cup is now sixty-four clubs (lib/star/cups.ts's FA_CUP_FIELD) — one
 * extra round played before the Round of 32. Week 2 is genuinely free: not
 * used by LEAGUE_CUP_SLOTS, the rest of FA_CUP_SLOTS, or any
 * EURO_LEAGUE_PHASE_WEEKS/EURO_KO_SLOTS_WITH_R32 entry — so every existing
 * round below keeps its own week number unchanged.
 */
export const FA_CUP_SLOTS_V1: CupSlot[] = [
  { round: "Round of 64", week: 2 },
  { round: "Round of 32", week: 5 },
  { round: "Round of 16", week: 12 },
  { round: "Quarter-Final", week: 22 },
  { round: "Semi-Final", week: 30 },
  { round: "Final", week: POST_SEASON(2) },
];

/**
 * The FA Cup the real way (Mikey, 19 Oct 2026): ten rounds, each league
 * joining at its real round (cups.ts openFaCup). This game's Premier League
 * season ends in early April, so the rounds keep the real ORDER and spacing
 * rather than the real dates. Weeks chosen so that:
 *  - the 3rd Qualifying to the Second Round (no Premier League or
 *    Championship club in them) avoid the lower leagues' midweek rounds;
 *  - from the Third Round every week is clear of the League Cup and of every
 *    league's midweek round; the Fourth Round, Fifth Round and semi-final
 *    share a week with Europe, and a club in Europe has its own tie moved a
 *    week on (competitions.ts clearOfEurope), as before.
 * The old six rounds stay above (FA_CUP_SLOTS_V1) for a save whose cup was
 * drawn before this.
 */
export const FA_CUP_SLOTS: CupSlot[] = [
  { round: "Third Qualifying Round", week: 4 },
  { round: "Fourth Qualifying Round", week: 7 },
  { round: "First Round", week: 9 },
  { round: "Second Round", week: 12 },
  { round: "Third Round", week: 18 },
  { round: "Fourth Round", week: 22 },
  { round: "Fifth Round", week: 26 },
  { round: "Quarter-Final", week: 30 },
  { round: "Semi-Final", week: 32 },
  { round: "Final", week: POST_SEASON(2) },
];

/**
 * Europe: eight league-phase matchdays, then the knockout.
 *
 * The knockout slots come in two shapes because the draw does. Finish in the
 * top eight of the league phase and you are seeded straight into the round of
 * sixteen; finish ninth to twenty-fourth and you play a two-legged round of
 * thirty-two first. Twenty-fifth and below is out, with no knockout at all.
 */
export const EURO_LEAGUE_PHASE_WEEKS = [5, 7, 9, 11, 13, 15, 22, 23];

/** Ninth to twenty-fourth: the extra round, and everything a week later. */
export const EURO_KO_SLOTS_WITH_R32: CupSlot[] = [
  { round: "Round of 32", week: 25, leg: 1 },
  { round: "Round of 32", week: 26, leg: 2 },
  { round: "Round of 16", week: 28, leg: 1 },
  { round: "Round of 16", week: 29, leg: 2 },
  { round: "Quarter-Final", week: 31, leg: 1 },
  { round: "Quarter-Final", week: 32, leg: 2 },
  { round: "Semi-Final", week: 34, leg: 1 },
  { round: "Semi-Final", week: 35, leg: 2 },
  // The final is the Tuesday after the FA Cup final (B13, 20 Oct 2026). It
  // was week 38, the Draft's slot, which in a division that stops for
  // international breaks is four weekends after the league: 1 June 2027,
  // and inside FIFA's June window in some years. Week 36 is three days after
  // the FA Cup final and always before the end of May.
  { round: "Final", week: 36 },
];

/**
 * A Premier League club in Europe plays both domestic cups on these weekends
 * instead of LEAGUE_CUP_SLOTS / FA_CUP_SLOTS (B13, 20 Oct 2026).
 *
 * The plain tables put a cup Wednesday the day after a European Tuesday on
 * several weekends. These are chosen so that no weekend holds two midweek
 * games for a club in Europe that wins every tie, the knockout play-off (25
 * and 26, only for 9th to 24th in the league phase) included:
 *
 *   Europe (Tue)   5 7 9 11 13 15 22 23 25 26 28 29 31 32 34 35 · final 36
 *   League (Tue)   17 19 21 24
 *   League Cup     3 6 10 · semi-final 14 and 16
 *   FA Cup         18 20 27 30 · semi-final 33
 *
 * Until P17 (30 Dec 2026) the League Cup was 3 8 16 · 27 and 33, which left
 * the FA Cup only 25 and 26 for its Fifth Round and Quarter-Final: both the
 * day after a play-off leg. The League Cup is now over by January, and the
 * two FA Cup ties have 27 and 30. A save with a League Cup tie already on week 8
 * finishes its season on the old weeks (InEurope "old").
 */
export const LEAGUE_CUP_SLOTS_IN_EUROPE: CupSlot[] = [
  { round: "Round of 32", week: 3 },
  { round: "Round of 16", week: 6 },
  { round: "Quarter-Final", week: 10 },
  { round: "Semi-Final", week: 14, leg: 1 },
  { round: "Semi-Final", week: 16, leg: 2 },
  { round: "Final", week: POST_SEASON(1) },
];

/** The weeks before P17, for a season already under way on them. */
const LEAGUE_CUP_SLOTS_IN_EUROPE_OLD: CupSlot[] = [
  { round: "Round of 32", week: 3 },
  { round: "Round of 16", week: 8 },
  { round: "Quarter-Final", week: 16 },
  { round: "Semi-Final", week: 27, leg: 1 },
  { round: "Semi-Final", week: 33, leg: 2 },
  { round: "Final", week: POST_SEASON(1) },
];

/** Whether the club is in Europe, and "old" for a season that began on the weeks before P17. */
export type InEurope = boolean | "old";

/** The old six-round FA Cup for a Premier League club in Europe (a cup drawn
 *  before the ten-round one; see FA_CUP_SLOTS_V1). */
export const FA_CUP_SLOTS_IN_EUROPE_V1: CupSlot[] = [
  { round: "Round of 64", week: 2 },
  { round: "Round of 32", week: 6 },
  { round: "Round of 16", week: 12 },
  { round: "Quarter-Final", week: 20 },
  { round: "Semi-Final", week: 30 },
  { round: "Final", week: POST_SEASON(2) },
];

/**
 * The ten-round FA Cup (FA_CUP_SLOTS) for a Premier League club in Europe
 * (merge of Mikey's ten rounds, 19 Oct 2026, with Harry's B13 fixture pass,
 * 20 Oct 2026; the last three moved by P17, 30 Dec 2026):
 *
 *   Third Round 18 · Fourth Round 20 · Fifth Round 27 · Quarter-Final 30 ·
 *   Semi-Final 33 · Final (post-season, unchanged)
 *
 * All clear of Europe, of the league's Tuesdays and of the League Cup (see
 * LEAGUE_CUP_SLOTS_IN_EUROPE). Your own tie settles the whole country's round
 * at once (competitions.ts settleCupTie); the dates only say when YOU play.
 */
const faInEurope = (r4: number, r5: number, qf: number, sf: number): CupSlot[] => FA_CUP_SLOTS.map(s => {
  if (s.round === "Fourth Round") return { ...s, week: r4 };
  if (s.round === "Fifth Round") return { ...s, week: r5 };
  if (s.round === "Quarter-Final") return { ...s, week: qf };
  if (s.round === "Semi-Final") return { ...s, week: sf };
  return s;
});
export const FA_CUP_SLOTS_IN_EUROPE: CupSlot[] = faInEurope(20, 27, 30, 33);
/** The weeks before P17: the Fifth Round and Quarter-Final met the European knockout play-off. */
const FA_CUP_SLOTS_IN_EUROPE_OLD: CupSlot[] = faInEurope(20, 25, 26, 30);

/** Top eight: straight into the last sixteen. */
export const EURO_KO_SLOTS_SEEDED: CupSlot[] = EURO_KO_SLOTS_WITH_R32.filter(
  s => s.round !== "Round of 32",
);

/**
 * The summer tournament, which is the one thing that genuinely runs after
 * everything else — a World Cup is played when the clubs have finished.
 */
export const TOURNAMENT_WEEKS = [
  POST_SEASON(3), POST_SEASON(4), POST_SEASON(5), POST_SEASON(6), POST_SEASON(7),
];

/**
 * A week number past the end of the league.
 *
 * Kept as a number rather than a separate flag so a fixture list is still just
 * a list sorted by week — `nextFixtureFor` and every screen that orders fixtures
 * carry on working with no idea that week 39 is not a league week.
 */
export function POST_SEASON(n: number): number {
  return MATCHWEEKS + n;
}

export interface CupSlot {
  round: string;
  week: number;
  /** 1 or 2 on a two-legged tie; absent on a single match. */
  leg?: 1 | 2;
}

/**
 * Which division a career is playing in.
 *
 * Only the two the game actually runs a season for. The Lineups picker's own
 * `Division` (lib/star/clubs.ts) is a different and wider thing — it also
 * names the promotion pool and the two European competitions, none of which
 * a career ever plays a league season IN.
 */
export type CareerDivision =
  | "premier" | "championship" | "league_one" | "league_two" | "national_league"
  | "national_league_north" | "national_league_south";

/**
 * Top to bottom. League One, League Two and the National League are real
 * 24-club divisions — structurally identical in size to the Championship —
 * extended 18 September 2026 from being simulated/background-only tiers into
 * genuinely playable careers, reusing the Championship's own 46-round season
 * shape rather than inventing a new one (see the file note on
 * CHAMPIONSHIP_MATCHWEEKS below).
 *
 * This is the straight ladder, one division per rung, which is what the wage
 * curve and every "each rung below is smaller" check is built on. National
 * League North and South (Harry, 1 Oct 2026, P62) are the rung under it, and
 * they are SIDE BY SIDE rather than one above the other, so they are not in
 * this list: they share rank 5 (`divisionRank`) and are listed with the rest
 * in ALL_DIVISIONS.
 */
export const DIVISION_ORDER: CareerDivision[] =
  ["premier", "championship", "league_one", "league_two", "national_league"];

/** Every playable division, top to bottom, North before South. */
export const ALL_DIVISIONS: CareerDivision[] =
  [...DIVISION_ORDER, "national_league_north", "national_league_south"];

/** The two regional divisions at the foot of the ladder. */
export const REGIONAL_DIVISIONS: readonly CareerDivision[] = ["national_league_north", "national_league_south"];

/** Six clubs play off for the last place up, 2nd to 7th, one match a tie: the National League and its two regions (P18). */
export function sixClubPlayOffs(division: CareerDivision): boolean {
  return division === "national_league" || isRegionalDivision(division);
}

export function isRegionalDivision(division: CareerDivision): boolean {
  return division === "national_league_north" || division === "national_league_south";
}

/**
 * How far down the ladder, 0 for the Premier League. North and South are
 * one rung, so they share a rank (5) — moving between them is sideways, not
 * a promotion or a relegation.
 */
export function divisionRank(division: CareerDivision): number {
  return isRegionalDivision(division) ? DIVISION_ORDER.length : DIVISION_ORDER.indexOf(division);
}

/** The division directly above this one on the English ladder, or null for
 *  the Premier League itself. North and South both answer the National
 *  League. */
/** How many clubs go down from this division (promotion.ts BOUNDARIES;
 *  North/South send four to Step 3). The Premier League's three included. */
export function relegationPlaces(division: CareerDivision): number {
  switch (division) {
    case "league_one": case "national_league": case "national_league_north": case "national_league_south": return 4;
    case "league_two": return 2;
    default: return 3;
  }
}

export function divisionAbove(division: CareerDivision): CareerDivision | null {
  const i = divisionRank(division);
  return i > 0 ? DIVISION_ORDER[i - 1] : null;
}

/** The division directly below this one, or null at the bottom (North and
 *  South). Below the National League there are two; this answers North,
 *  which is only ever used where any one rung down will do (youth loans). */
export function divisionBelow(division: CareerDivision): CareerDivision | null {
  if (isRegionalDivision(division)) return null;
  if (division === "national_league") return "national_league_north";
  const i = divisionRank(division);
  return i >= 0 && i < DIVISION_ORDER.length - 1 ? DIVISION_ORDER[i + 1] : null;
}

/**
 * Which division a career is in, for anything that has to ask.
 *
 * The ONE place `CareerState.division` is read, so "a save from before the
 * Championship existed is a Premier League save" is stated once instead of
 * being re-derived — and correctly — at every call site. Takes the field
 * structurally rather than the whole CareerState so this file goes on
 * importing nothing.
 */
export function divisionOf(career: { division?: CareerDivision }): CareerDivision {
  return career.division ?? "premier";
}

/**
 * Has anybody actually signed this career yet?
 *
 * The one question that separates a `makeIdentity` career from an
 * `attachClub` one (careerFlow.ts): during a trial a real, saveable
 * CareerState exists with no club on it — no league, no fixtures, an empty
 * squad — and the screens that would break on that need a single place to
 * ask, rather than each inventing its own test (`!player.club`,
 * `!league.length`, `contract.club === ""` — three checks that agree today
 * and drift apart the first time one of them gets a special case).
 *
 * Wants BOTH: a club name with no division to play in is broken in exactly
 * the way callers need told about, because every screen that breaks on a
 * clubless career (the fixture list, the table, the squad) breaks on the
 * missing table rather than the missing name.
 *
 * Lives here, beside `divisionOf`, for the same reason that one does — this
 * file imports nothing, so `storage.ts` and the `/api/star/career` server
 * route can both ask it without dragging the whole career engine into their
 * bundles.
 */
export function hasClub(career: { player?: { club?: string }; league?: unknown[] }): boolean {
  return !!career.player?.club && (career.league?.length ?? 0) > 0;
}

/** What the division is called, on a screen or on a trophy. */
export function leagueNameFor(division: CareerDivision): string {
  switch (division) {
    case "premier": return "Premier League";
    case "championship": return "Championship";
    case "league_one": return "League One";
    case "league_two": return "League Two";
    case "national_league": return "National League";
    case "national_league_north": return "National League North";
    case "national_league_south": return "National League South";
  }
}

/** A Championship season is forty-six games, because it is twenty-four
 *  clubs — and so are League One, League Two and the National League, all
 *  real 24-club divisions reusing the exact same season shape. */
export const CHAMPIONSHIP_MATCHWEEKS = 46;

export function matchweeksFor(division: CareerDivision): number {
  return division === "premier" ? MATCHWEEKS : CHAMPIONSHIP_MATCHWEEKS;
}

/** Is this a week after the league has finished? */
export function isPostSeason(week: number, division: CareerDivision = "premier"): boolean {
  return week > matchweeksFor(division);
}

// ── Dates ───────────────────────────────────────────────────────────────────

/**
 * The season opens on the first Saturday on or after the 15th of August.
 *
 * For 2026 that is the 15th itself, which is what the real fixture list does.
 * Anchoring to a date rather than to "the third Saturday" keeps it in the right
 * fortnight every year without ever landing midweek.
 */
export const OPENING_DAY = { month: 7, day: 15 } as const;   // month is 0-based

const DAY_MS = 86_400_000;

export function openingSaturday(year: number): Date {
  const d = new Date(Date.UTC(year, OPENING_DAY.month, OPENING_DAY.day));
  // 6 is Saturday. Adding this many days lands on the next one, or stays put.
  return new Date(d.getTime() + ((6 - d.getUTCDay() + 7) % 7) * DAY_MS);
}

/**
 * Which calendar year a season kicks off in.
 *
 * `startYear` is the FIFA edition the career began in — 2027 means the 2026/27
 * season, which starts in August 2026. Each season after that is a year on.
 */
export function seasonStartYear(startYear: number, season: number): number {
  return startYear - 1 + Math.max(0, season - 1);
}

/** Which day of the week a fixture is played on. */
export type MatchDay = "saturday" | "tuesday" | "wednesday";

// ── The Championship's own shape ────────────────────────────────────────────

/**
 * FORTY-SIX ROUNDS INTO THIRTY-EIGHT WEEKENDS.
 *
 * A Championship season is eight games longer than a Premier League one and
 * runs across the same August-to-May stretch, so eight of its rounds have to
 * be played in midweek. That is exactly what the real division does.
 *
 * The eight are on TUESDAY, always, and that is a guarantee rather than a
 * preference: both domestic cups are drawn on Wednesday (see `dayFor`), and
 * a Championship club playing Europe is rare enough (see below) that the
 * eight weekends were simply chosen clear of it too — so a midweek league
 * round can never collide with a cup tie OR a European fixture, by
 * construction, without anybody having to check the lists against each
 * other at runtime.
 *
 * The weeks below were chosen to spread the extra games across the season,
 * to sit clear of the cup weekends either side of them, AND clear of
 * `EURO_LEAGUE_PHASE_WEEKS`/`EURO_KO_SLOTS_*` — weekend 7 was originally
 * one of these and is also a European league-phase weekend, so a
 * Championship club that has somehow retained a European place (won a
 * qualifying trophy the season it went down — see the file note on
 * `fixtureDate`'s `kind` parameter) would otherwise have its own extra
 * league round and its European tie land on the exact same Tuesday. Moved
 * to weekend 6, which nothing else uses — verified this only changes which
 * two of the forty-six ROUND numbers fall on that Tuesday (8 and 9), and
 * neither is referenced by CHAMPIONSHIP_LEAGUE_CUP_SLOTS/
 * CHAMPIONSHIP_FA_CUP_SLOTS, so every existing cup-round-to-weekend mapping
 * is unaffected.
 *
 * Weekend 2's Tuesday moved to weekend 1 (B13, 20 Oct 2026). The FA Cup
 * Round of 64 is the Wednesday of weekend 2, so every club in these divisions
 * played on Tuesday 25 August and again on Wednesday 26 August. The Tuesday
 * after the opening Saturday is free of everything. Only rounds 2 and 3 swap
 * days; every round from weekend 3 on keeps its weekend.
 */
const CHAMPIONSHIP_MIDWEEK_WEEKS = [1, 6, 10, 14, 19, 24, 27, 33];

interface RoundSlot {
  /** The PLAYING weekend this round belongs to (1 = the opening weekend;
   *  in a division that stops for international breaks, a break weekend is
   *  not a playing weekend — see `playingSaturday`). */
  calendarWeek: number;
  day: MatchDay;
}

function buildRounds(saturdays: number, midweeks: number[]): RoundSlot[] {
  const midweek = new Set(midweeks);
  const out: RoundSlot[] = [];
  for (let w = 1; w <= saturdays; w++) {
    out.push({ calendarWeek: w, day: "saturday" });
    if (midweek.has(w)) out.push({ calendarWeek: w, day: "tuesday" });
  }
  return out;
}

/**
 * Round number (1-46) to the day it is actually played on, for League One,
 * League Two and the National Leagues, which play through international
 * breaks: thirty-eight Saturdays and eight Tuesdays.
 *
 * Saturday first in each calendar week, then that week's midweek round if it
 * has one — which is also the order they fall in on the clock, since
 * `fixtureDate` offsets Tuesday three days past its Saturday.
 */
const CHAMPIONSHIP_ROUNDS: RoundSlot[] = buildRounds(MATCHWEEKS, CHAMPIONSHIP_MIDWEEK_WEEKS);

/**
 * INTERNATIONAL BREAKS (Mikey, 12 Oct 2026: "leave club games out on break
 * weekends, Premier League, Championship — yes, like real life").
 *
 * The Premier League and the Championship play nothing on the four weekends
 * inside FIFA's windows (two in the Sep–Oct double window, one in November,
 * one in March — lib/star/intl/windows.ts). To still finish on the same
 * weekend as before, both play more midweek rounds, as the real divisions
 * do: the Premier League four Tuesdays (December to February, weekends 17,
 * 19, 21 and 24, clear of every cup and European midweek), the Championship
 * twelve (clear of the cups and of Europe). League One and below play
 * through the breaks.
 *
 * The Championship's weekend-2 Tuesday moved to weekend 1 (B13, 20 Oct
 * 2026), for the same reason as CHAMPIONSHIP_MIDWEEK_WEEKS above: it was the
 * day before the FA Cup Round of 64. Its weekend-4 Tuesday had also moved to
 * weekend 18 (early January), to leave weekend 4 free for a Championship club
 * in Europe's FA Cup Round of 32. With the ten-round FA Cup (Mikey, 19 Oct
 * 2026) weekend 18 is the Championship's Third Round, the day after that
 * Tuesday (5 Jan / 6 Jan 2027, 5 clashes), so the Tuesday is back on weekend
 * 4 (the merge of the two). Only a Championship club in Europe with an OLD
 * six-round cup (FA_CUP_SLOTS_V1) loses the free weekend 4 again; that club is
 * already the known limit in tests/star/fixtureClashes.mts.
 *
 * A pre-break weekend (the last Saturday before a FIFA window) changes with
 * the year — 5, 6, 10, 11, 28 or 29 — so a midweek on one of those weekends
 * would fall inside the window. `fixtureDate` moves such a game to the
 * Wednesday after the window instead (see `outOfBreak`).
 */
const PREMIER_MIDWEEK_WEEKS = [17, 19, 21, 24];
const CHAMPIONSHIP_BREAK_MIDWEEK_WEEKS = [1, 4, 6, 10, 14, 17, 19, 20, 21, 24, 27, 33];
const PREMIER_ROUNDS: RoundSlot[] = buildRounds(MATCHWEEKS - PREMIER_MIDWEEK_WEEKS.length, PREMIER_MIDWEEK_WEEKS);
const CHAMPIONSHIP_BREAK_ROUNDS: RoundSlot[] = buildRounds(
  CHAMPIONSHIP_MATCHWEEKS - CHAMPIONSHIP_BREAK_MIDWEEK_WEEKS.length, CHAMPIONSHIP_BREAK_MIDWEEK_WEEKS);

/** Does this division stop for international breaks? */
export function stopsForBreaks(division: CareerDivision): boolean {
  return division === "premier" || division === "championship";
}

function roundsFor(division: CareerDivision): RoundSlot[] {
  if (division === "premier") return PREMIER_ROUNDS;
  if (division === "championship") return CHAMPIONSHIP_BREAK_ROUNDS;
  return CHAMPIONSHIP_ROUNDS;
}

/** The last playing weekend with a league Saturday. */
function lastLeagueWeekend(division: CareerDivision): number {
  const r = roundsFor(division);
  return r[r.length - 1].calendarWeek;
}

/**
 * Which playing weekend a fixture's `week` falls on.
 *
 *  - A league fixture's week is a ROUND: the division's table says which
 *    weekend (and which day).
 *  - Past the league (cup finals, play-offs): one weekend each after the
 *    last league weekend.
 *  - Europe: always a plain weekend number (its own continental calendar).
 *  - The Premier League's cups: a plain weekend number. Every other
 *    division's cups: a round (see the cup slot tables below).
 */
function playingWeekendOf(week: number, division: CareerDivision, kind?: string): number {
  const league = !kind || kind === "league";
  const rounds = roundsFor(division);
  const playOff = kind === "playoff" ? PLAY_OFF_DAYS.get(week) : undefined;
  if (playOff) return lastLeagueWeekend(division) + playOff.weekendsAfter;
  if (kind !== "europe" && week > rounds.length) return lastLeagueWeekend(division) + (week - rounds.length);
  if (kind === "europe") return week;
  if (league || division !== "premier") {
    const slot = rounds[week - 1];
    return slot ? slot.calendarWeek : week;
  }
  return week;
}

/**
 * The week NUMBER whose Saturday falls on a given playing weekend: a league
 * round, or the weekend itself when no league Saturday falls on it.
 */
export function weekOnWeekend(division: CareerDivision, calendarWeek: number): number {
  const i = roundsFor(division).findIndex(r => r.calendarWeek === calendarWeek && r.day === "saturday");
  return i >= 0 ? i + 1 : calendarWeek;
}


/** A week number past the end of the Championship season. */
export function CHAMPIONSHIP_POST_SEASON(n: number): number {
  return CHAMPIONSHIP_MATCHWEEKS + n;
}

export function postSeasonFor(division: CareerDivision, n: number): number {
  return division === "premier" ? POST_SEASON(n) : CHAMPIONSHIP_POST_SEASON(n);
}

/**
 * The summer tournament's five weeks, relative to whichever season actually
 * just finished — `TOURNAMENT_WEEKS` above is hardcoded to `POST_SEASON`,
 * which is a Premier League club's post-season. A Championship call-up used
 * to land on those same Premier-League-relative weeks regardless, running
 * either before that division's own season had actually finished or with a
 * needless gap after it. `postSeasonFor` already carries the "which
 * division's post-season" distinction everywhere else — this just applies it
 * to the same five week-offsets `TOURNAMENT_WEEKS` uses.
 */
export function tournamentWeeksFor(division: CareerDivision): number[] {
  return [3, 4, 5, 6, 7].map(n => postSeasonFor(division, n));
}

/**
 * When a fixture is actually played.
 *
 * League football on Saturday. Everything else in the midweek that FOLLOWS that
 * Saturday, which is where English football puts it — the cup tie belongs to the
 * week it interrupts, not to the one before.
 *
 * Europe takes Tuesday and the domestic cups take Wednesday, and that split is
 * doing real work rather than being decorative: week 5 has a European matchday
 * and an FA Cup round, week 25 has a European leg and a League Cup semi-final
 * leg. Put them on the same day and the fixture list has you playing twice in an
 * evening.
 *
 * `kind` matters for one specific reason: a Championship week number is a
 * ROUND, remapped onto a real weekend via `championshipCalendarWeek` (eight
 * of the forty-six rounds share a weekend with the one before them). A
 * European fixture's `week` was never a round in the first place — `seedEurope`/
 * `euroTieFixture` (competitions.ts) hand out the same plain weekend-offset
 * numbers (5, 7, 25, 26…) regardless of which division the club plays in,
 * because Europe runs on its own continental calendar, not on whatever
 * domestic round-numbering scheme happens to apply that season. Reported
 * directly: a Championship club that retained a European place after
 * relegation (won a qualifying trophy, went down anyway) had its Euro
 * fixtures land on nonsense real dates — the round-remapping was being
 * applied to a number that was never a round to begin with. `kind` is the
 * one thing that tells `fixtureDate` which case it's looking at; every
 * existing caller that doesn't pass one keeps the old (league/cup) behaviour.
 */
export function fixtureDate(
  startYear: number, season: number, week: number, day: MatchDay,
  division: CareerDivision = "premier", kind?: string,
): Date {
  const year = seasonStartYear(startYear, season);
  const opening = openingSaturday(year);
  // An international on its own real date (lib/star/intl): the week is
  // INTL_DAY_BASE plus the number of days after the opening Saturday.
  if (week >= INTL_DAY_BASE) return new Date(opening.getTime() + (week - INTL_DAY_BASE) * DAY_MS);
  // Pre-season sits in the week BEFORE the opening Saturday, which is what
  // week 0 means: the Community Shield is played the weekend before it starts.
  const saturday = week < 1
    ? opening.getTime() + (week - 1) * 7 * DAY_MS
    : playingSaturday(year, playingWeekendOf(week, division, kind), division);
  const offset = day === "saturday" ? 0 : day === "tuesday" ? 3 : 4;
  const date = saturday + offset * DAY_MS;
  if (offset > 0 && week >= 1 && stopsForBreaks(division)) return new Date(outOfBreak(year, date));
  return new Date(date);
}

/**
 * A midweek game in the Premier League or the Championship that would fall
 * inside a FIFA window is played on the Wednesday after the window instead
 * (B13, 20 Oct 2026).
 *
 * The midweek follows its Saturday, and the last Saturday before a break is
 * followed straight away by the window (it opens on the Monday). In 2026/27
 * that put a Champions League night on Tue 10 November, two days before
 * England played, and a Championship round on Tue 22 September. Which
 * weekend is the last before a break moves with the year (5, 6, 10, 11, 28
 * or 29), so this is decided on the real date, not in the tables.
 *
 * Every window ends on a Tuesday, so the Wednesday after it is 3 days after
 * the last international (a Sunday) and 3 days before the next Saturday. No
 * table puts a game on that Wednesday, and no club has two midweek games on
 * one weekend (except a Championship club deep in Europe, the known limit in
 * tests/star/fixtureClashes.mts), so nothing clashes with it.
 */
function outOfBreak(year: number, date: number): number {
  // A career with no start year has no real dates (NaN): leave it alone.
  // Without this the Wednesday search below never ended.
  if (!Number.isFinite(date) || !Number.isFinite(year)) return date;
  for (const w of seasonWindows(year)) {
    if (w.kind === "jun") continue;
    const start = w.start.getTime(), end = w.end.getTime();
    if (!(date >= start && date <= end)) continue;
    let t = end + DAY_MS;
    for (let i = 0; i < 7 && new Date(t).getUTCDay() !== 3; i++) t += DAY_MS;
    return t;
  }
  return date;
}

/**
 * An international's fixture week: its real date, as days after the season's
 * opening Saturday, on top of INTL_DAY_BASE. Far above every club week, so
 * nothing mistakes it for a league round; `fixtureDate` turns it back into
 * the date.
 */
export const INTL_DAY_BASE = 1000;

export function intlWeek(startYear: number, season: number, date: Date): number {
  const opening = openingSaturday(seasonStartYear(startYear, season));
  // Floor, not round: matches are at noon, and rounding a half day up put
  // every international on the day after it was played (found 12 Oct 2026).
  return INTL_DAY_BASE + Math.floor((date.getTime() - opening.getTime()) / DAY_MS);
}

/** Is this a fixture week that carries its own real date (an international)? */
export function isDatedWeek(week: number): boolean {
  return week >= INTL_DAY_BASE;
}

/**
 * The Saturday of a playing weekend. A division that stops for international
 * breaks skips the break Saturdays (lib/star/intl/windows.ts), so its n-th
 * playing weekend is a little later in the autumn and spring.
 */
function playingSaturday(year: number, weekend: number, division: CareerDivision): number {
  const opening = openingSaturday(year).getTime();
  if (!stopsForBreaks(division)) return opening + (weekend - 1) * 7 * DAY_MS;
  const breaks = new Set(breakSaturdays(year));
  let t = opening, k = 0;
  for (let guard = 0; guard < 200; guard++, t += 7 * DAY_MS) {
    if (breaks.has(t)) continue;
    if (++k === weekend) return t;
  }
  return t;
}

/**
 * Which day a competition plays on. See fixtureDate.
 *
 * Everything left over after the league has finished goes back to Saturday —
 * the cup finals and the summer tournament are occasions, and there is no
 * league fixture left for them to be squeezed around.
 */
export function dayFor(
  kind: string | undefined, week: number, division: CareerDivision = "premier",
): MatchDay {
  const league = !kind || kind === "league";
  // Some league rounds are midweek (Tuesday): eight of a 46-round season,
  // twelve in the Championship, four in the Premier League — see the round
  // tables above.
  const rounds = roundsFor(division);
  if (league && week >= 1 && week <= rounds.length) return rounds[week - 1].day;
  if (league) return "saturday";
  const playOff = kind === "playoff" ? PLAY_OFF_DAYS.get(week) : undefined;
  if (playOff) return playOff.day;
  // The Community Shield is the Saturday a week before the league starts, so
  // a club that also plays the Super Cup (Tuesday) has two clear days between
  // them. It was a Wednesday, the day after the Super Cup (B13).
  if (week < 1 && kind !== "europe") return "saturday";
  if (isPostSeason(week, division)) return "saturday";
  if (kind === "europe") return "tuesday";
  return "wednesday";
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Sat 15 Aug". What goes on a fixture row. */
export function formatDate(d: Date): string {
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "Sat 15 Aug 2026". For anywhere the year is not obvious from context. */
export function formatDateFull(d: Date): string {
  return `${formatDate(d)} ${d.getUTCFullYear()}`;
}

/** "22/08/26" — day/month/year, zero-padded. A real calendar date rather
 *  than a fixture row (see formatDate/formatDateFull for that) — for
 *  anywhere that wants to read like an actual phone. */
export function formatDateNumeric(d: Date): string {
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yy = String(d.getUTCFullYear() % 100).padStart(2, "0");
  return `${dd}/${mm}/${yy}`;
}

/**
 * The date a fixture is played, as a string, straight off the fixture.
 *
 * The one function every screen actually wants.
 */
export function fixtureDateLabel(
  startYear: number,
  season: number,
  week: number,
  kind?: string,
  division: CareerDivision = "premier",
): string {
  return formatDate(fixtureDate(startYear, season, week, dayFor(kind, week, division), division, kind));
}

/** The day it is played, in full: "Saturday" (someone saying it out loud, story.ts). */
export function fixtureWeekday(startYear: number, season: number, week: number, kind?: string, division: CareerDivision = "premier"): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][fixtureDate(startYear, season, week, dayFor(kind, week, division), division, kind).getUTCDay()];
}

/**
 * A real, sortable moment in time for a fixture — the one thing a fixture
 * list actually orders by, and the one thing `week` alone can't give you.
 *
 * Replaced a `(week, KIND_ORDER)` tiebreak that ranked a cup fixture ahead of
 * a European one sharing a week, backwards from which is actually played
 * first — reported directly, after a 15th's Champions League tie was shown
 * below the 16th's League Cup tie in the fixture list. Comparing real dates
 * makes the ordering correct by construction rather than by a hand-maintained
 * priority table.
 */
export function fixtureTimestamp(
  startYear: number,
  season: number,
  week: number,
  kind: string | undefined,
  division: CareerDivision = "premier",
): number {
  return fixtureDate(startYear, season, week, dayFor(kind, week, division), division, kind).getTime();
}

// ── The Championship's cups, and the play-offs ──────────────────────────────

/**
 * The same two cups on the same real weekends as the Premier League's, in
 * Championship round numbers rather than Premier League ones.
 *
 * They have to be restated rather than shared: week 8 is the eighth weekend
 * of a Premier League season and the eighth ROUND of a Championship one, and
 * by the eighth round the Championship is only into its sixth weekend. Each
 * number below is the round whose weekend matches the Premier League slot it
 * mirrors — round 4 sits on weekend 3, round 10 on weekend 8, and so on.
 */
export const CHAMPIONSHIP_LEAGUE_CUP_SLOTS: CupSlot[] = [
  { round: "Round of 32", week: 4 },        // weekend 3
  { round: "Round of 16", week: 10 },       // weekend 8
  { round: "Quarter-Final", week: 20 },     // weekend 16
  { round: "Semi-Final", week: 31, leg: 1 },// weekend 25
  { round: "Semi-Final", week: 35, leg: 2 },// weekend 28
  { round: "Final", week: CHAMPIONSHIP_POST_SEASON(1) },
];

/**
 * Round 2 (weekend 2 — see the CHAMPIONSHIP_ROUNDS table) is genuinely free:
 * not used by CHAMPIONSHIP_LEAGUE_CUP_SLOTS (round 4, weekend 3) or the rest
 * of CHAMPIONSHIP_FA_CUP_SLOTS (round 6, weekend 5) — and it lands on the
 * SAME real weekend as the Premier League's own new week-2 Round of 64
 * slot (FA_CUP_SLOTS above), matching this file's own existing convention
 * that every round mirrors the same real weekend in both divisions.
 *
 * Now round 3 (B13, 20 Oct 2026): the midweek round moved from weekend 2 to
 * weekend 1, so weekend 2's Saturday is round 3. Same Wednesday as before
 * (26 August 2026), but no longer the day after a Tuesday league round.
 */
export const CHAMPIONSHIP_FA_CUP_SLOTS_V1: CupSlot[] = [
  { round: "Round of 64", week: 3 },        // weekend 2
  { round: "Round of 32", week: 6 },        // weekend 5
  { round: "Round of 16", week: 15 },       // weekend 12
  { round: "Quarter-Final", week: 27 },     // weekend 22
  { round: "Semi-Final", week: 37 },        // weekend 30
  { round: "Final", week: CHAMPIONSHIP_POST_SEASON(2) },
];

/** The ten-round FA Cup on the weekends of a division without breaks: each
 *  Premier League cup week as that division's round on the same weekend. */
export const CHAMPIONSHIP_FA_CUP_SLOTS: CupSlot[] = FA_CUP_SLOTS.map(s => (
  s.week > MATCHWEEKS ? { ...s, week: CHAMPIONSHIP_POST_SEASON(2) } : { ...s, week: weekOnWeekend("league_one", s.week) }
));

/**
 * THE PLAY-OFFS.
 *
 * Third through sixth, for the one promotion place the automatic two leave
 * behind: 3rd v 6th and 4th v 5th over two legs, then a single final. The
 * play-off final is the last match of the English season, every year.
 *
 * The days (B13, 20 Oct 2026), counted from the last league Saturday (L):
 *
 *   L      last league round (Sat)
 *   L+4    semi-final, first leg (Wed)      North/South: qualifier
 *   L+7    League Cup final (Sat)
 *   L+11   semi-final, second leg (Wed)     North/South: semi-final
 *   L+14   FA Cup final (Sat)
 *   L+21   play-off final (Sat)
 *
 * They were three Saturdays after the FA Cup final, which put the final on
 * Sat 5 June 2027, after the end of May and, in some years, inside FIFA's
 * June window (it opens on 29 May in 2028). L+21 is always before both. A
 * club in the League Cup final, the FA Cup final and the play-offs has at
 * least two clear days before every game, as real clubs do. The week numbers
 * are unchanged; PLAY_OFF_DAYS says which day each one is.
 */
export const PLAY_OFF_SLOTS: CupSlot[] = [
  { round: "Play-Off Semi-Final", week: CHAMPIONSHIP_POST_SEASON(3), leg: 1 },
  { round: "Play-Off Semi-Final", week: CHAMPIONSHIP_POST_SEASON(4), leg: 2 },
  { round: "Play-Off Final", week: CHAMPIONSHIP_POST_SEASON(5) },
];

/** Each play-off week's day: how many weekends after the last league
 *  Saturday, and which day of that week. See PLAY_OFF_SLOTS. */
const PLAY_OFF_DAYS = new Map<number, { weekendsAfter: number; day: MatchDay }>([
  [CHAMPIONSHIP_POST_SEASON(3), { weekendsAfter: 0, day: "wednesday" }],
  [CHAMPIONSHIP_POST_SEASON(4), { weekendsAfter: 1, day: "wednesday" }],
  [CHAMPIONSHIP_POST_SEASON(5), { weekendsAfter: 3, day: "saturday" }],
]);

/**
 * The League Cup stays exactly what it always was — a Premier League/
 * Championship competition — regardless of League One/League Two/the
 * National League becoming playable divisions. Reported directly and
 * corrected: an earlier pass had reasoned from real life (League One/Two
 * clubs genuinely do enter the real EFL Cup) and given them League Cup
 * slots too, but that's not what was wanted here — "the League Cup should
 * not have changed since we added in those three leagues... it is not a
 * competition available to be played by those clubs." A career started in
 * any of the three new divisions never opens a League Cup at all (see
 * competitions.ts's `seedCups`, which skips it outright when this returns
 * an empty list) — same as the National League already correctly had.
 */
export function leagueCupSlotsFor(division: CareerDivision, inEurope: InEurope = false): CupSlot[] {
  if (division === "premier") return inEurope === "old" ? LEAGUE_CUP_SLOTS_IN_EUROPE_OLD : inEurope ? LEAGUE_CUP_SLOTS_IN_EUROPE : LEAGUE_CUP_SLOTS;
  if (division === "championship") return asRounds(LEAGUE_CUP_SLOTS, CHAMPIONSHIP_LEAGUE_CUP_SLOTS, division);
  return [];
}

/**
 * A Championship club in Europe (a relegated cup winner) plays the FA Cup
 * Round of 32 on weekend 4 instead of 5, the weekend of the first European
 * night (B13, 20 Oct 2026). Everything else stays: such a club needs about 38
 * midweeks and a season has 34, so a deep run in Europe and the cups still
 * meets a clash (tests/star/fixtureClashes.mts lists them). Weekend 4's
 * Tuesday league round moved to weekend 18 to make the room.
 */
const FA_CUP_WEEKENDS_CHAMPIONSHIP_IN_EUROPE_V1: CupSlot[] = FA_CUP_SLOTS_V1.map(s =>
  s.round === "Round of 32" ? { ...s, week: 4 } : s);

/**
 * The Premier League's cup weekends, as this division's round numbers: each
 * tie on the round whose Saturday shares the Premier League tie's weekend
 * (the cups are on the same real dates in every division). The finals keep
 * their post-season number. Since the Championship's twelve-midweek table
 * (international breaks) its rounds differ from League One's, so they are
 * worked out rather than written down.
 */
function asRounds(premier: CupSlot[], fallback: CupSlot[], division: CareerDivision): CupSlot[] {
  if (!stopsForBreaks(division) || division === "premier") return fallback;
  return premier.map((s, i) => (s.week > MATCHWEEKS ? fallback[i] : { ...s, week: weekOnWeekend(division, s.week) }));
}

/** Every one of the five divisions enters the FA Cup (real life). */
export function faCupSlotsFor(division: CareerDivision, inEurope: InEurope = false): CupSlot[] {
  if (division === "premier") return inEurope === "old" ? FA_CUP_SLOTS_IN_EUROPE_OLD : inEurope ? FA_CUP_SLOTS_IN_EUROPE : FA_CUP_SLOTS;
  return asRounds(FA_CUP_SLOTS, CHAMPIONSHIP_FA_CUP_SLOTS, division);
}

// ── The Lower League Trophy ─────────────────────────────────────────────────

/** The five divisions whose clubs play the Lower League Trophy. */
export const LOWER_LEAGUE_TROPHY_DIVISIONS: readonly CareerDivision[] = [
  "league_one", "league_two", "national_league", "national_league_north", "national_league_south",
];

export function inLowerLeagueTrophy(division: CareerDivision): boolean {
  return LOWER_LEAGUE_TROPHY_DIVISIONS.includes(division);
}

/**
 * The Lower League Trophy's seven midweeks (20 Oct 2026), as playing
 * weekends: the tie is on that weekend's Wednesday.
 *
 * All five divisions play the same 46-round table (38 Saturdays, 8 Tuesdays
 * on weekends 1, 6, 10, 14, 19, 24, 27, 33) and the FA Cup on the Wednesdays
 * of weekends 4, 7, 9 and 12 (the ten-round cup's early rounds, which these
 * divisions play: 3rd and 4th Qualifying, First and Second Round). These
 * seven weekends are none of those, so a Trophy tie never shares a day with a
 * league or FA Cup game, and is never the day after a Tuesday league round.
 * Round 1 was weekend 4 until the ten-round FA Cup put the 3rd Qualifying
 * Round (North/South clubs) on the same Wednesday (merge, 21 Oct 2026):
 *
 *   Round 1 early Sep · Round of 64 early Oct · Round of 32 late Nov ·
 *   Round of 16 early Jan · Quarter-final late Jan · Semi-final late Feb ·
 *   Final early Apr (a midweek too, still inside the season)
 */
export const LOWER_LEAGUE_TROPHY_WEEKENDS: { round: string; weekend: number }[] = [
  { round: "Round 1", weekend: 5 },
  { round: "Round of 64", weekend: 8 },
  { round: "Round of 32", weekend: 16 },
  { round: "Round of 16", weekend: 21 },
  { round: "Quarter-Final", weekend: 25 },
  { round: "Semi-Final", weekend: 29 },
  { round: "Final", weekend: 34 },
];

/**
 * The Trophy's slots in this division's own week numbers: a round number for
 * every division but the Premier League (whose cup weeks are plain weekends).
 * Every division gets slots, not only the five that play it: a career in the
 * Premier League or the Championship still sees the Trophy played out round
 * by round on the same real dates (competitions.ts advanceEliminatedCups).
 */
export function lowerLeagueTrophySlotsFor(division: CareerDivision): CupSlot[] {
  return LOWER_LEAGUE_TROPHY_WEEKENDS.map(({ round, weekend }) => ({
    round,
    week: division === "premier" ? weekend : weekOnWeekend(division, weekend),
  }));
}

/** The old six-round FA Cup's weeks, for a cup drawn before the ten-round one. */
export function faCupSlotsV1For(division: CareerDivision, inEurope: InEurope = false): CupSlot[] {
  if (division === "premier") return inEurope ? FA_CUP_SLOTS_IN_EUROPE_V1 : FA_CUP_SLOTS_V1;
  if (division === "championship" && inEurope) {
    return asRounds(FA_CUP_WEEKENDS_CHAMPIONSHIP_IN_EUROPE_V1, CHAMPIONSHIP_FA_CUP_SLOTS_V1, division);
  }
  return asRounds(FA_CUP_SLOTS_V1, CHAMPIONSHIP_FA_CUP_SLOTS_V1, division);
}

// ── Months, for the award ───────────────────────────────────────────────────

/**
 * Which calendar month a matchweek falls in.
 *
 * Player of the Month used to divide the season into ten equal blocks of four
 * weeks and call them August to May. That was close enough while a week was an
 * abstraction; now that a week has a date it is simply wrong — week 24 is not
 * "January" because 24 divided by 4 is 6.
 *
 * Returns a 0-based calendar month (0 = January), read off the real date.
 */
export function calendarMonthOf(
  startYear: number, season: number, week: number,
  division: CareerDivision = "premier",
): number {
  return fixtureDate(startYear, season, week, "saturday", division).getUTCMonth();
}

// ── Transfer windows ────────────────────────────────────────────────────────

/**
 * Real dates, not a fraction of the season — the same reasoning as the rest
 * of this file. Summer: open from kick-off through the 30th of September,
 * shut the moment October 1st arrives. January: open the whole month, shut
 * the moment February 1st arrives. Both are UTC calendar months read straight
 * off `fixtureDate`, so "shuts on October 1st" falls out of the boundary
 * between month 8 (September) and month 9 (October) rather than a day
 * counted by hand — precise at exactly the boundary that matters, and every
 * week within a month is either fully open or fully closed, which is the
 * only precision a week-at-a-time career actually needs.
 */
export type TransferWindow = "summer" | "january" | null;

export function transferWindowFor(
  startYear: number, season: number, week: number,
  division: CareerDivision = "premier",
): TransferWindow {
  // The day this league round is really played (B13): a Championship
  // Tuesday round that falls in a FIFA window is played on the Wednesday
  // after it (fixtureDate), which can be the next month.
  const month = fixtureDate(startYear, season, week, dayFor("league", week, division), division, "league").getUTCMonth(); // 0 = January
  if (month === 0) return "january";
  if (month === 7 || month === 8) return "summer";       // August, September
  return null;
}

export function transferWindowOpen(
  startYear: number, season: number, week: number,
  division: CareerDivision = "premier",
): boolean {
  return transferWindowFor(startYear, season, week, division) !== null;
}
