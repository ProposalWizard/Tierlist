/**
 * One club, one strength: the season-1 cup and European games are made before the real
 * squads arrive, and must take the table's numbers once they do (28 Dec 2026).
 */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { clubStrengthNow, withLiveOpponents } from "../../lib/star/opponentStrength";
import type { CareerState, StarPlayer } from "../../lib/star/types";

let bad = 0;
const check = (ok: boolean, m: string) => { console.log(`  ${ok ? "✓" : "✗"} ${m}`); if (!ok) bad++; };
const p = { firstName: "A", lastName: "B", age: 18, skinTone: "light", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
let c: CareerState = makeInitialCareer(p, [...PREMIER_LEAGUE_CLUBS], "premier");
const shield = (x: CareerState) => x.fixtures.find((f) => f.competition === "Community Shield")!;
check(shield(c).opponent === "Manchester City", "season 1's Community Shield is against Manchester City");
// The real squads arrive: the table is put right (page.tsx, syncLeagueStrengthFromSquads).
c = { ...c, league: c.league.map((t, i) => ({ ...t, strength: t.name === "Manchester City" ? 85 : t.name === "Arsenal" ? 87 : 74 + (i % 8) })) };
const now = withLiveOpponents(c);
check(shield(now).opponentStrength === 85, `Community Shield: City are ${shield(now).opponentStrength}, 85 in the league`);
const off = now.fixtures.filter((f) => !f.played && f.kind === "cup" && f.opponentStrength !== undefined && f.opponentStrength !== clubStrengthNow(now, f.opponent));
check(off.length === 0, `every cup game carries the club's own strength (${off.map((f) => f.opponent).join(", ")})`);
if (now.euroState) check(now.euroState.clubs.every((e) => e.strength === clubStrengthNow(now, e.name)), "every club in your European field too, yours included");
check(withLiveOpponents(now) === now, "nothing to change: the same career comes back");
const played: CareerState = { ...c, fixtures: c.fixtures.map((f) => ({ ...f, played: true })) };
check(withLiveOpponents(played).fixtures.every((f, i) => f === played.fixtures[i]), "a played game keeps the number it was played with");
if (bad) process.exit(1);
