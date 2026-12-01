/**
 * lib/fansFc/play.ts — play one Fans FC matchday (Harry, 1 Dec 2026). SERVER
 * and tests only (it loads the career's season code).
 *
 * ONE ENGINE: nothing here is a new match model. A matchday is played exactly
 * the way the career plays every game you are not in:
 *   - the score:   simulateFixtureScore (lib/star/season.ts), the same call
 *                  playLeagueWeek makes for the rest of the division;
 *   - the scorers: pickGoalIds (lib/star/leagueSquads.ts), the career's own
 *                  "who scored, who made it" pick, weighted by position;
 *   - the fixtures: buildSeasonFixtures (lib/star/season.ts).
 * The rest of the round is played the same way, so the table is a real league.
 * Watching the match (later) must mount EnginePlay (RUL-ENG-002).
 */
import { buildSeasonFixtures, mulberry32, simulateFixtureScore } from "@/lib/star/season";
import { pickGoalIds } from "@/lib/star/leagueSquads";
import type { LeaguePlayer, LeagueSquad } from "@/lib/star/types";
import { FANS, LEAGUE_CLUBS, MATCHDAYS, fixtureFor, opponentStrength } from "./league";
import type { FansGoal, FansMatch, FansPlayer, OtherResult } from "./types";

export const FIXTURES = buildSeasonFixtures([...LEAGUE_CLUBS]);

/** How each Fans FC position reads to the career's scorer pick. */
const AS_CAREER: Record<FansPlayer["position"], LeaguePlayer["position"]> = { GK: "GK", DEF: "CB", MID: "CM", FWD: "ST" };
const XI_SHAPE: [FansPlayer["position"], number][] = [["GK", 1], ["DEF", 4], ["MID", 4], ["FWD", 2]];

/** The approved squad as a career squad: a 1-4-4-2 first, then the bench. Everyone at the club's rating. */
export function asLeagueSquad(players: readonly FansPlayer[], strength: number): LeagueSquad {
  const pool = players.filter((p) => p.status === "approved");
  const xi: FansPlayer[] = [];
  for (const [pos, n] of XI_SHAPE) xi.push(...pool.filter((p) => p.position === pos).slice(0, n));
  for (const p of pool) if (xi.length < 11 && !xi.includes(p)) xi.push(p);
  const order = [...xi, ...pool.filter((p) => !xi.includes(p))];
  return {
    club: FANS,
    players: order.map((p) => ({ id: p.id, name: p.display_name, position: AS_CAREER[p.position], overall: strength, goals: 0, assists: 0 })),
  };
}

export interface PlayInput { day: number; strength: number; squad: readonly FansPlayer[]; seed: number }

/** Play matchday `day`. Null when the season has no such day. Deterministic for a seed. */
export function playMatchday({ day, strength, squad, seed }: PlayInput): FansMatch | null {
  if (!Number.isInteger(day) || day < 1 || day > MATCHDAYS) return null;
  const ours = fixtureFor(day, FIXTURES);
  if (!ours) return null;
  const rng = mulberry32(seed);
  const oppStr = opponentStrength(ours.opponent);
  const sc = ours.home ? simulateFixtureScore(strength, oppStr, rng) : simulateFixtureScore(oppStr, strength, rng);
  const gf = ours.home ? sc.home : sc.away;
  const ga = ours.home ? sc.away : sc.home;

  const picked = pickGoalIds(asLeagueSquad(squad, strength), gf, rng);
  const scorers: FansGoal[] = picked.map((g) => ({ side: "us", minute: g.m, squad_id: g.id, name: g.name, ...(g.assist ? { assist: g.assist } : {}) }));
  // A squad with nobody in it yet: the goal still counts, scored by a trialist.
  while (scorers.length < gf) scorers.push({ side: "us", minute: 2 + Math.floor(rng() * 88), squad_id: null, name: null });
  const theirs: FansGoal[] = Array.from({ length: ga }, () => ({ side: "them" as const, minute: 2 + Math.floor(rng() * 88), squad_id: null, name: null }));
  const goals = [...scorers, ...theirs].sort((a, b) => a.minute - b.minute);

  const others: OtherResult[] = [];
  for (const f of FIXTURES) {
    if (f.week !== day || f.home === FANS || f.away === FANS) continue;
    const s = simulateFixtureScore(opponentStrength(f.home), opponentStrength(f.away), rng);
    others.push({ home: f.home, away: f.away, hs: s.home, as: s.away });
  }

  return {
    day, opponent: ours.opponent, home: ours.home, goals_for: gf, goals_against: ga,
    scorers: scorers.sort((a, b) => a.minute - b.minute),
    events: { goals, others, seed, strength, opponentStrength: oppStr },
  };
}

/** Our fixture for a day (for "Today: v Red Lion FC (home)"). */
export const todaysFixture = (day: number) => fixtureFor(day, FIXTURES);
