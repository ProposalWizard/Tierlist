/**
 * EVERY CLUB HAS A TEAM THE MOMENT IT IS IN YOUR LEAGUE (card H6).
 *
 * The first team sheet waited for a download: on slow signal the other half
 * said "Unable to scout opponent's team". Careers start in the National League
 * North or South, where no club has real players stored, so the download only
 * ever brought back the invented squads this phone can make by itself.
 *
 * So: `withStandInSquads` puts the invented squads in at once, and
 * `swapInSquads` lets a download take over only the clubs still on them. A club
 * the career already holds keeps its goals, transfers and growth.
 */
import type { CareerState, LeagueSquad } from "./types";
import { divisionOf } from "./calendar";
import { inventedSquadFor, mergeLeagueSquadStats, syncLeagueStrengthFromSquads } from "./leagueSquads";

/** Still the squad this phone made up: nobody in it came from the database. */
export function isStandIn(s: LeagueSquad): boolean {
  return s.players.length > 0 && s.players.every(p => p.id.startsWith("gen:"));
}

const withSquads = (c: CareerState, leagueSquads: LeagueSquad[]): CareerState =>
  ({ ...c, leagueSquads, league: syncLeagueStrengthFromSquads(c.league, leagueSquads, divisionOf(c)) });

/** Give every club in the league table with no squad an invented one, now. */
export function withStandInSquads(c: CareerState): CareerState {
  const have = new Set((c.leagueSquads ?? []).map(s => s.club));
  const missing = c.league.map(t => t.name).filter(n => !have.has(n));
  return missing.length ? withSquads(c, [...(c.leagueSquads ?? []), ...missing.map(inventedSquadFor)]) : c;
}

/**
 * The download has arrived. A club still on its stand-ins takes the fetched
 * squad (goals carried over by id), a club with no squad gets it, and every
 * other club is left alone. Clubs no longer in the league are dropped.
 */
export function swapInSquads(c: CareerState, fresh: LeagueSquad[]): CareerState {
  const league = new Set(c.league.map(t => t.name));
  const got = new Map(fresh.filter(s => league.has(s.club)).map(s => [s.club, s]));
  const current = c.leagueSquads ?? [];
  const kept = current.map(s => {
    const f = got.get(s.club);
    got.delete(s.club);
    return f && isStandIn(s) ? mergeLeagueSquadStats([f], [s])[0] : s;
  });
  return withSquads(c, [...kept, ...Array.from(got.values())]);
}
