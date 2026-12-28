/**
 * EVERY CLUB HAS A TEAM THE MOMENT YOU SIGN (card H6, lib/star/standInSquads.ts).
 * On slow signal the first team sheet said "Unable to scout opponent's team".
 */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { divisionOf } from "../../lib/star/calendar";
import { clubsForDivision } from "../../lib/star/scoutOffers";
import { matchdayFor } from "../../lib/star/teamsheet";
import { withStandInSquads, swapInSquads, isStandIn } from "../../lib/star/standInSquads";
import { inventedSquadFor, addFullRoster } from "../../lib/star/leagueSquads";
import type { CareerState, LeagueSquad, PlayerProfile } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

for (const division of ["national_league_north", "national_league_south", "championship"] as const) {
  const clubs = [...clubsForDivision(division)];
  const player = { firstName: "Sam", lastName: "Carter", age: 16, nation: "England", position: "ST", club: clubs[0], startYear: 2026 } as unknown as PlayerProfile;
  const c = { ...makeInitialCareer(player, clubs, division), leagueSquads: [] } as CareerState;
  const filled = withStandInSquads(c);
  check(filled.leagueSquads!.length === c.league.length, `${division}: every club has a squad`);
  check(filled.leagueSquads!.every(isStandIn), `${division}: all made on the phone`);
  check(withStandInSquads(filled) === filled, `${division}: nothing to do the second time`);
  const first = filled.fixtures.find(f => (f.kind ?? "league") === "league")!;
  const m = matchdayFor(filled, first, true)!;
  check(m.home.xi.length === 11 && m.away.xi.length === 11, `${division}: both elevens on the first team sheet (${m.home.xi.length} v ${m.away.xi.length})`);

  // A goal is scored before the download lands.
  const scorer = filled.leagueSquads![1];
  const scored: CareerState = { ...filled, leagueSquads: filled.leagueSquads!.map(s => s === scorer ? { ...s, players: s.players.map((p, i) => i === 11 ? { ...p, goals: 2 } : p) } : s) };
  const real = (club: string): LeagueSquad => ({ club, players: inventedSquadFor(club).players.map((p, i) => ({ ...p, id: `${club}-${i}`, overall: 80 })) });
  // Nothing stored for this club: the same squad comes back, his goals stay.
  const same = swapInSquads(scored, c.league.map(t => inventedSquadFor(t.name)));
  check(same.leagueSquads!.find(s => s.club === scorer.club)!.players[11].goals === 2, `${division}: goals survive the download`);
  // Real players stored: they take over.
  const swapped = swapInSquads(scored, [real(clubs[2]), real("Nowhere Town")]);
  check(swapped.leagueSquads!.find(s => s.club === clubs[2])!.players[0].id === `${clubs[2]}-0`, `${division}: real players swap in`);
  check(!swapped.leagueSquads!.some(s => s.club === "Nowhere Town"), `${division}: a club outside the league is not added`);
  check(divisionOf(swapped) === division && swapped.league.length === c.league.length, `${division}: the table is untouched`);
  // …but never over a squad the career already has for real.
  const again = swapInSquads(swapped, [{ ...real(clubs[2]), players: [] }, inventedSquadFor(clubs[2])]);
  check(again.leagueSquads!.find(s => s.club === clubs[2])!.players[0].id === `${clubs[2]}-0`, `${division}: a real squad is never replaced`);
  // Your own club's full register takes over the stand-ins, it does not join them.
  check(addFullRoster(real(clubs[0]), inventedSquadFor(clubs[0]), []).players.every(p => !p.id.startsWith("gen:")), `${division}: no made-up man left at your own club`);
}

if (problems.length) { console.log("FAIL"); for (const p of problems) console.log("  ✗ " + p); process.exit(1); }
console.log("PASS  every club has a team the moment you sign, and the download only takes over the stand-ins");
