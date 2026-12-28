import type { CareerState, SquadPlayer } from "./types";
import { resolveSeasonWinners } from "./careerFlow";
import { divisionOf, leagueNameFor } from "./calendar";
import { leagueMultiplierFor } from "./clubLeagues";
import { mulberry32 } from "./season";
import { intlSeason, intlTallyOf, tallyKey, type IntlSeason } from "./intl/scorers";
import { nationFor } from "./intl/nations";

/**
 * THE BALLON D'OR SHORTLIST.
 *
 * Requested directly, after the first ceremony: trophies should count, the
 * other candidates should be judged off real numbers wherever this game
 * actually has them, and a season in a weaker league should not weigh the
 * same as one in the Premier League, LaLiga, the Bundesliga, Ligue 1 or
 * Serie A. And the reveal itself should build the way the real ceremony
 * does — a nomination first, then a countdown, then the top two held back
 * for a real reveal — the same shape as this game's OWN separate Ballon
 * d'Or game mode (components/ballon-dor/BDCeremony.tsx) already uses,
 * scaled from a top 25 down to a top 10.
 *
 * ── Where each candidate's numbers actually come from ──
 *
 * You: real. Goals, assists, average match rating and Star Man count are
 * all read straight off `career.seasonStats` — the actual season you just
 * played.
 *
 * A rival from your OWN division (`career.leagueSquads`): also real. This
 * career already simulates every match in the division and credits real
 * goals/assists to real named players (see `playLeagueWeek` in season.ts) —
 * the same numbers the Golden Boot and Assist King already use (see
 * seasonAwards.ts). There is no real match-by-match RATING for anyone but
 * you, though, so a rival's "average rating" here is a proxy built off his
 * squad `overall` — honest about being an estimate, not a measured number.
 *
 * A rival from outside your division (`career.externalSquads` — the
 * Champions League/Europa League/Other clubs the international transfer
 * window already reads from): nobody simulates a season for these clubs at
 * all, so there is nothing real to read. Each club's own best-rated player
 * gets a SIMULATED season instead — deterministic, seeded off his own id,
 * not `Math.random()`, so the same save reveals the same shortlist twice —
 * shaped by his real overall and his position (a striker's simulated
 * season leans on goals, a centre-back's barely has any). Doesn't have to
 * be accurate; it has to be a real name in a real shirt with a plausible
 * season behind him, the same spirit the original "top player + a number"
 * version already had.
 *
 * Trophies count for everyone the same way, using `resolveSeasonWinners` —
 * the same club/country-wide resolution `advanceSeason` itself uses at
 * rollover, called here instead at Ballon d'Or time (`endSeason` in
 * app/star-dev/page.tsx), BEFORE rollover has touched any of it.
 */

// ── Trophies ─────────────────────────────────────────────────────────────

export type TrophyTier = "major" | "medium" | "minor" | "small";

/**
 * Major: the Champions League, your own league's title (Premier League or
 * Championship — whichever you actually play; the league multiplier below
 * is what makes a Championship title worth less overall, not a smaller
 * point value here), and any international tournament (World Cup, European
 * Championship — the only trophy on this list that belongs to a NATION
 * rather than a club, see playerTrophyPoints).
 * Medium: the Europa League, the FA Cup.
 * Minor: the League Cup.
 * Small: the Super Cup, the Community Shield — real, but genuinely
 * insignificant next to the rest.
 */
const TROPHY_POINTS: Record<string, number> = {
  "Champions League": 50, "Premier League": 50, "Championship": 50,
  "World Cup": 50, "European Championship": 50,
  "Europa League": 30, "FA Cup": 30,
  "League Cup": 15,
  "Super Cup": 5, "Community Shield": 5,
};

export function trophyTierOf(competition: string): TrophyTier | null {
  const pts = TROPHY_POINTS[competition];
  if (pts === undefined) return null;
  if (pts >= 50) return "major";
  if (pts >= 30) return "medium";
  if (pts >= 15) return "minor";
  return "small";
}

interface WorldTrophy { club: string; competition: string }

/** Every club trophy this season actually produced, whoever won it. Not
 *  the international one — that belongs to a nation, not a club, and is
 *  added separately, only ever to the player, in candidatePool below. */
function worldClubTrophies(career: CareerState): WorldTrophy[] {
  const winners = resolveSeasonWinners(career);
  const leagueName = leagueNameFor(divisionOf(career));
  const out: WorldTrophy[] = [];
  if (winners.league) out.push({ club: winners.league, competition: leagueName });
  if (winners.faCup) out.push({ club: winners.faCup, competition: "FA Cup" });
  if (winners.leagueCup) out.push({ club: winners.leagueCup, competition: "League Cup" });
  if (winners.championsLeague) out.push({ club: winners.championsLeague, competition: "Champions League" });
  if (winners.europaLeague) out.push({ club: winners.europaLeague, competition: "Europa League" });
  // Community Shield/Super Cup only ever resolve when your own club played
  // them this season — see seasonAwards.ts's trophyWinners for the same
  // honest limit applied there.
  for (const t of career.trophies ?? []) {
    if (t.season !== career.season) continue;
    if (t.competition === "Community Shield" || t.competition === "Super Cup") out.push(t);
  }
  return out;
}

function trophyPointsFor(club: string, world: WorldTrophy[]): { points: number; names: string[] } {
  const won = world.filter(t => t.club === club);
  return { points: won.reduce((sum, t) => sum + (TROPHY_POINTS[t.competition] ?? 0), 0), names: won.map(t => t.competition) };
}

// ── Candidates ───────────────────────────────────────────────────────────

export interface BallonDorEntry {
  rank: number;
  isPlayer: boolean;
  /** Your rival (goldenRival.ts): the list says so beside his name. */
  isRival?: boolean;
  name: string;
  club: string;
  goals: number;
  assists: number;
  rating: number;
  /** True average rating for you; an overall-based estimate for everyone
   *  else — see the file header. The UI can use this to say so. */
  ratingIsReal: boolean;
  trophies: string[];
  score: number;
  /** Of `goals`/`assists`, how many were for his country this season. */
  intlGoals?: number;
  intlAssists?: number;
  /** His real photo, when the database has one — see LeaguePlayer.image.
   *  Your own is `career.player.portrait`. Absent for a generated squad or
   *  an unphotographed player; the UI falls back to the silhouette. */
  image?: string;
}

interface Candidate {
  name: string; club: string; overall: number;
  goals: number; assists: number;
  rating: number; ratingIsReal: boolean;
  /** International goals and assists this season (already inside goals/assists). */
  intlGoals: number; intlAssists: number;
  /** A World Cup or Euro won with his nation this season (rivals; yours is in career.trophies). */
  nationTrophy?: string;
  isPlayer: boolean;
  isRival?: boolean;
  image?: string;
}

function ratingProxy(overall: number): number {
  // ~50 overall reads as a 5.0, ~95 as an 8.6 — the same rough shape a
  // real match rating takes without ever pretending to be one.
  return 5 + Math.max(0, overall - 50) / 50 * 4;
}

const ATTACK_WEIGHT: Record<SquadPlayer["position"], number> = {
  ST: 1, LW: 0.85, RW: 0.85, CAM: 0.8,
  CM: 0.45, CDM: 0.3,
  LB: 0.2, RB: 0.2, CB: 0.12,
  GK: 0.02,
};

/** Overall from which a rival's season gets the superstar boost, and what
 *  each point above it adds (goals: this to twice this; assists: likewise). */
const ELITE_FROM = 85;
const ELITE_GOALS = 2;
const ELITE_ASSISTS = 1;

/** A plausible, DETERMINISTIC season for a player this career never
 *  actually simulates a match for — see the file header. Seeded off his
 *  own id and the season number, never Math.random(): the same save
 *  reveals the same shortlist every time the ceremony is shown. */
function simulatedSeasonFor(p: { id: string; overall: number; position: SquadPlayer["position"] }, season: number): { goals: number; assists: number } {
  const rng = mulberry32(clubNameHash(p.id) + season * 7919);
  const quality = clamp((p.overall - 58) / 37, 0, 1);
  const weight = ATTACK_WEIGHT[p.position] ?? 0.3;
  // The world's best have world-class seasons (Harry, 5 Oct 2026: "make
  // ballon dor way harder"). Before, a 93-rated striker topped out near 30
  // goals while your Premier League seasons ran to ~25 goals and ~30
  // assists, so you outscored the world almost every year. From 86 overall
  // up, each point adds a superstar's extra goals and assists: a 90 striker
  // now has 29-55 goals, a 93 striker 37-70.
  const elite = Math.max(0, p.overall - ELITE_FROM);
  const goals = Math.round(quality * weight * (16 + rng() * 16) + elite * weight * (ELITE_GOALS + rng() * ELITE_GOALS));
  const assists = Math.round(quality * (weight * 0.7 + 0.15) * (8 + rng() * 12) + elite * (weight * 0.7 + 0.15) * ELITE_ASSISTS * (1 + rng()));
  return { goals, assists };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function clubNameHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function you(career: CareerState, intl: IntlSeason | null): Candidate {
  const stats = career.seasonStats;
  const avgRating = stats.ratingCount > 0 ? stats.totalRating / stats.ratingCount : 0;
  const ig = intl?.you.goals ?? 0, ia = intl?.you.assists ?? 0;
  return {
    name: `${career.player.firstName} ${career.player.lastName}`,
    club: career.player.club,
    overall: 0, // unused — you always get your real rating, never the proxy
    goals: stats.goals + ig, assists: stats.assists + ia,
    rating: avgRating, ratingIsReal: stats.ratingCount > 0,
    intlGoals: ig, intlAssists: ia,
    isPlayer: true,
    image: career.player.portrait,
  };
}

/** A rival's international season: his goals and assists for his country,
 *  and a World Cup or Euro if his nation won one with him in the squad. */
function intlPart(intl: IntlSeason | null, nation: string | undefined, name: string): Pick<Candidate, "intlGoals" | "intlAssists" | "nationTrophy"> {
  if (!intl) return { intlGoals: 0, intlAssists: 0 };
  const t = intlTallyOf(intl, nation, name);
  const n = nation ? nationFor(nation)?.name : undefined;
  const comp = n ? intl.champions.get(n) : undefined;
  const won = comp && n && intl.championSquads.has(tallyKey(n, name)) ? comp : undefined;
  return { intlGoals: t.goals, intlAssists: t.assists, ...(won ? { nationTrophy: won } : {}) };
}

function domesticRivals(career: CareerState, intl: IntlSeason | null): Candidate[] {
  const out: Candidate[] = [];
  for (const sq of career.leagueSquads ?? []) {
    if (sq.club === career.player.club) continue; // that is you, above
    for (const p of sq.players) {
      const ip = intlPart(intl, p.nation, p.name);
      out.push({
        name: p.name, club: sq.club, overall: p.overall,
        goals: p.goals + ip.intlGoals, assists: p.assists + ip.intlAssists,
        rating: ratingProxy(p.overall), ratingIsReal: false,
        ...ip, isPlayer: false,
        image: p.image,
      });
    }
  }
  return out;
}

/** The rival who arrived with your first Premier League season (goldenRival.ts). */
function yourRival(career: CareerState): Candidate[] {
  const r = career.goldenRival;
  if (!r || r.now.season !== career.season) return [];
  return [{
    name: r.name, club: r.club, overall: 88, goals: r.now.goals, assists: r.now.assists,
    rating: ratingProxy(82), ratingIsReal: false, intlGoals: 0, intlAssists: 0, isPlayer: false, isRival: true,
  }];
}

/** The other nineteen's OWN best XI is real too — a teammate on your bench
 *  is not a Ballon d'Or contender, but the real names on the other clubs'
 *  team sheets are exactly the rivals the shortlist should be full of. */
function internationalRivals(career: CareerState, season: number, intl: IntlSeason | null): Candidate[] {
  const out: Candidate[] = [];
  for (const sq of career.externalSquads ?? []) {
    const best = [...sq.players].sort((a, b) => b.overall - a.overall)[0];
    if (!best) continue;
    const sim = simulatedSeasonFor({ id: `${sq.club}:${best.id}`, overall: best.overall, position: best.position }, season);
    const ip = intlPart(intl, best.nation, best.name);
    out.push({
      name: best.name, club: sq.club, overall: best.overall,
      goals: sim.goals + ip.intlGoals, assists: sim.assists + ip.intlAssists,
      rating: ratingProxy(best.overall), ratingIsReal: false,
      ...ip, isPlayer: false,
      image: best.image,
    });
  }
  return out;
}

// ── Scoring ──────────────────────────────────────────────────────────────

/**
 * goals × 4  +  assists × 2  +  average rating × 10  +  trophy points, all
 * multiplied by the club's league strength. Goals and assists are club and
 * country together (intl/scorers.ts names every international goal in the
 * world, so rivals' count the same way yours do).
 *
 * Star Man is not in it (Mikey, 12 Oct 2026: "you are the only player that
 * can receive Starman … it just is a favour to you"). It was × 3.
 *
 * The international trophy — a World Cup or a European Championship — is
 * the one exception folded in separately here rather than in
 * worldClubTrophies: it belongs to the PLAYER, not to a club, so a
 * team-mate on your domestic bench does not get credit for a tournament he
 * was never part of, and neither does anyone else on this shortlist.
 */
function scoreOf(c: Candidate, world: WorldTrophy[], internationalPoints: number): { score: number; trophyNames: string[] } {
  const club = trophyPointsFor(c.club, world);
  const nation = c.isPlayer ? internationalPoints : c.nationTrophy ? TROPHY_POINTS[c.nationTrophy] ?? 0 : 0;
  const trophyPoints = club.points + nation;
  const base = c.goals * 4 + c.assists * 2 + c.rating * 10 + trophyPoints;
  return { score: base * leagueMultiplierFor(c.club), trophyNames: c.nationTrophy ? [...club.names, c.nationTrophy] : club.names };
}

export interface BallonDorResult {
  entries: BallonDorEntry[];
  playerRank: number; // 0 when not nominated
  playerNominated: boolean;
}

const SHORTLIST_SIZE = 10;

/**
 * WHO CAN WIN IT FROM WHERE. Harry, 5 Oct 2026: "No one in the history of the
 * game has ever won the Ballon d'Or in the Championship. Unless you score the
 * most goals in world football and you win a World Cup with your country from
 * the Championship, you should not be winning the Ballon d'Or." The pacing
 * audit (3 Oct) had players winning it from League Two in seasons 1-2.
 *
 *   Premier League                       → can win, with a major trophy
 *                                          that season (BALLON_DOR_MAJORS)
 *   Championship                         → shortlisted; wins only as the top
 *                                          scorer on the list AND a World Cup
 *                                          winner this season
 *   League One and below                 → not on the shortlist
 */
export type BallonDorReach = "win" | "shortlist" | "none";

/**
 * The trophies a Ballon d'Or winner needs one of, that season. Harry, 5 Oct
 * 2026: "we defo need to make ballon dor way harder". Real winners almost
 * always won the league, the Champions League or an international tournament
 * that year; a 30-goal season for a mid-table side does not win it. The
 * 5 Oct re-measure had a Championship start winning it in season 3 in 19 of
 * 20 careers, the same season they reached the Premier League.
 */
export const BALLON_DOR_MAJORS = ["Premier League", "Champions League", "World Cup", "European Championship"] as const;

export function wonMajorThisSeason(career: CareerState): boolean {
  return (career.trophies ?? []).some(t =>
    t.season === career.season && (BALLON_DOR_MAJORS as readonly string[]).includes(t.competition));
}

export function ballonDorReach(career: CareerState, pool: { isPlayer: boolean; goals: number }[]): BallonDorReach {
  const division = divisionOf(career);
  if (division === "championship") {
    const you = pool.find(c => c.isPlayer);
    const topScorer = !!you && pool.every(c => c.isPlayer || c.goals < you.goals);
    const wonWorldCup = (career.trophies ?? []).some(t => t.season === career.season && t.competition === "World Cup");
    return topScorer && wonWorldCup ? "win" : "shortlist";
  }
  if (division === "premier") return wonMajorThisSeason(career) ? "win" : "shortlist";
  return "none";
}

export function computeBallonDorShortlist(career: CareerState): BallonDorResult {
  const world = worldClubTrophies(career);
  const yourInternationalTrophies = (career.trophies ?? [])
    .filter(t => t.season === career.season && (t.competition === "World Cup" || t.competition === "European Championship"));
  const internationalTrophyPoints = yourInternationalTrophies
    .reduce((sum, t) => sum + (TROPHY_POINTS[t.competition] ?? 0), 0);

  // Every international goal this season, named (intl/scorers.ts). A save
  // with no international world yet (or a broken one) simply adds nothing.
  let intl: IntlSeason | null = null;
  try { intl = intlSeason(career); } catch { intl = null; }
  const pool: Candidate[] = [
    you(career, intl),
    ...yourRival(career),
    ...domesticRivals(career, intl),
    ...internationalRivals(career, career.season, intl),
  ];

  const reach = ballonDorReach(career, pool);
  const scored = pool
    .filter(c => !(c.isPlayer && reach === "none"))
    .map(c => {
      const { score, trophyNames } = scoreOf(c, world, internationalTrophyPoints);
      return { c, score, trophyNames };
    });
  // Win a big trophy and outscore your rival, and he never finishes above you.
  const me = scored.find(s => s.c.isPlayer), rival = scored.find(s => s.c.isRival);
  if (me && rival && rival.score >= me.score && me.c.goals > rival.c.goals && wonMajorThisSeason(career)) rival.score = me.score - 1;
  scored.sort((a, b) => b.score - a.score);
  // Nominated but not allowed to win: the best rival takes it, you are second.
  // (With nobody else on the list at all, see `cannotWin` below.)
  if (reach === "shortlist" && scored[0]?.c.isPlayer && scored.length > 1) {
    [scored[0], scored[1]] = [scored[1], scored[0]];
  }
  const cannotWin = reach === "shortlist" && scored.length === 1 && scored[0]?.c.isPlayer;

  const top = scored.slice(0, SHORTLIST_SIZE);
  const entries: BallonDorEntry[] = top.map((t, i) => ({
    rank: i + 1,
    isPlayer: t.c.isPlayer,
    ...(t.c.isRival ? { isRival: true } : {}),
    name: t.c.name,
    club: t.c.club,
    goals: t.c.goals,
    assists: t.c.assists,
    rating: t.c.rating,
    ratingIsReal: t.c.ratingIsReal,
    trophies: t.c.isPlayer
      ? [...t.trophyNames, ...yourInternationalTrophies.map(tr => tr.competition)]
      : t.trophyNames,
    score: Math.round(t.score),
    intlGoals: t.c.intlGoals, intlAssists: t.c.intlAssists,
    image: t.c.image,
  }));

  const playerIdx = entries.findIndex(e => e.isPlayer);
  // Alone on the list but not allowed to win: no award, not first.
  if (cannotWin) return { entries, playerRank: 0, playerNominated: false };
  return {
    entries,
    playerRank: playerIdx + 1,
    playerNominated: playerIdx >= 0,
  };
}
