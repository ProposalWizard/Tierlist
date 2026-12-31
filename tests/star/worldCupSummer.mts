import { nextBigThing } from "../../lib/star/nextBig";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { LEAGUE_ONE_CLUBS } from "../../lib/star/clubs";
import type { StarPlayer } from "../../lib/star/types";

/** THE SUMMER ON HOME (P12): once the league is played, Home never says "0 games to hold on". */
const c = makeInitialCareer({ firstName: "Test", lastName: "Player", age: 20, skinTone: "light", club: LEAGUE_ONE_CLUBS[0], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer, [...LEAGUE_ONE_CLUBS], "league_one");
const at = (left: number) => nextBigThing({ ...c, careerStats: { ...c.careerStats, goals: 51 }, league: c.league.map((t) => ({ ...t, played: 2 * (c.league.length - 1) - left, points: t.name === c.player.club ? 95 : 50 })) });
if (at(4)?.id !== "promotion") { console.error("FAIL worldCupSummer: four games left should still count down", at(4)); process.exit(1); }
if (at(0)?.id !== "goals") { console.error("FAIL worldCupSummer: the league is over", at(0)); process.exit(1); }
console.log("PASS worldCupSummer");
