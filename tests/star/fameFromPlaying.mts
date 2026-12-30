import { makeInitialCareer, advanceSeason } from "../../lib/star/careerFlow";
import { fameForSeason, DIVISION_FAME_LEVEL } from "../../lib/star/fame";
import { LEAGUE_TWO_CLUBS } from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";

/** PLAYING WELL RAISES FAME, SLOWLY (V19). */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const base = makeInitialCareer({ firstName: "Test", lastName: "Player", age: 20, skinTone: "light", club: LEAGUE_TWO_CLUBS[3], clubBadge: null, position: "CB", nationality: "England", startYear: 2027 } as StarPlayer, [...LEAGUE_TWO_CLUBS], "league_two");
const season = (c: CareerState, rating: number, apps = 46): CareerState => ({ ...c, fame: 5, seasonStats: { ...c.seasonStats, appearances: apps, ratingCount: apps, totalRating: rating * apps } });
const why = (rating: number, apps?: number) => (advanceSeason(season(base, rating, apps), false).career.fameNews ?? []).find((l) => /played well/.test(l)) ?? "";
check(why(6.5) === "", "an ordinary season pays nothing");
check(why(7.0).startsWith("+1"), "7.0: one"); check(why(7.4).startsWith("+2"), "7.4: two"); check(why(8.1).startsWith("+3"), "8.1: three");
check(why(8.1, 15) === "", "fifteen games are not a season");
check(fameForSeason(9, 46, 46, DIVISION_FAME_LEVEL.league_two, "league_two") === 1, "a name as big as his league gets one at most");
if (problems.length) { console.error(`FAIL fameFromPlaying\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS fameFromPlaying");
