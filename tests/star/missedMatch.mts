/**
 * WATCHED FROM THE STANDS (card L3): every goal of a match you missed belongs
 * to somebody on the sheet, the tallies move once, never you, and the reason
 * you were out is the one the manager really used.
 */
import { makeInitialCareer, simulateMissedFixture } from "../../lib/star/careerFlow";
import { missedMatchGoals, whyOut } from "../../lib/star/missedMatch";
import { nextFixtureFor } from "../../lib/star/competitions";
import { selectionFor } from "../../lib/star/selection";
import { inventedSquadFor } from "../../lib/star/leagueSquads";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import type { StarPlayer, CareerState } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) problems.push(what); };

function player(): StarPlayer {
  return {
    firstName: "Test", lastName: "Player", age: 22, skinTone: "light",
    club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027,
  } as StarPlayer;
}
const fresh = makeInitialCareer(player(), [...PREMIER_LEAGUE_CLUBS]);
const base: CareerState = { ...fresh, leagueSquads: PREMIER_LEAGUE_CLUBS.map((club) => inventedSquadFor(club)) };
let c: CareerState = base, goals = 0, named = 0, mine = 0, minutesOk = true, played = 0;
const tally = (x: CareerState) => (x.squad ?? []).reduce((a, p) => a + p.seasonGoals, 0);
const before = tally(c);
let ourGoals = 0;
for (let i = 0; i < 20; i++) {
  const f = nextFixtureFor(c); if (!f) break;
  const r = simulateMissedFixture(c, f); played++;
  const us = r.goals!.goalEvents, them = r.goals!.oppGoalEvents;
  goals += r.homeScore + r.awayScore; named += us.length + them.length; ourGoals += us.length;
  mine += us.filter((g) => g.isUserGoal || g.scorer.includes("Test")).length;
  const at = [...us, ...them].map((g) => g.minute);
  if (new Set(at).size !== at.length || at.some((m) => m < 1 || m > 90)) minutesOk = false;
  if (us.length > r.homeScore || them.length > r.awayScore) problems.push("more names than goals");
  c = r.career;
}
check(played === 20 && goals > 20, `${played} matches watched, ${goals} goals`);
check(named / goals > 0.95, `${named} of ${goals} goals have a name`);
check(mine === 0, "none of them is yours");
check(minutesOk, "every goal has its own minute, 1 to 90");
check(tally(c) - before === ourGoals, `your team-mates' season goals went up by ${tally(c) - before} (${ourGoals} scored)`);
const f0 = nextFixtureFor(base)!;
check(JSON.stringify(missedMatchGoals(base, f0, 2, 1)) === JSON.stringify(missedMatchGoals(base, f0, 2, 1)), "the same match names the same men");

// ── why you were out ──
const out = (o: Partial<CareerState>): CareerState => ({ ...base, energy: 100, matchFitness: 90, starRating: 2.5, form: [], relationships: { ...base.relationships, boss: 60 }, ...o });
const say = (x: CareerState) => { const w = whyOut(x); console.log(`       ${selectionFor(x).status}: ${w ? `${w.why} / ${w.back}` : "-"}`); return w; };
check(say(out({})) === null, "in the side: nothing to explain");
check(/energy/.test(say(out({ energy: 5 }))?.why ?? ""), "out of energy: says so");
check(/manager/.test(say(out({ relationships: { ...base.relationships, boss: 2 }, matchFitness: 40, starRating: 1 }))?.why ?? ""), "the manager: says so");
check(/averaged 3\.4/.test(say(out({ form: [3.2, 3.5, 3.5], relationships: { ...base.relationships, boss: 30 }, matchFitness: 40, starRating: 1 }))?.why ?? ""), "poor games: says the average");
check(/injured/.test(say(out({ injury: { weeksRemaining: 3, note: "Knock — expected back in 3 weeks" } }))?.why ?? ""), "injured: says so");
check(/next one/.test(say(out({ injury: { weeksRemaining: 1, note: "Knock — expected back in 1 week" } }))?.back ?? ""), "last week out: back for the next one");
if (problems.length) { console.log(`${problems.length} problem(s)`, problems); process.exit(1); }
console.log("watched from the stands: all good");
