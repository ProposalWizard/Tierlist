import { retirementCheck, canChooseToRetire, retire, EARLY_RETIREMENT_AGE, CAREER_SEASONS } from "../../lib/star/retirement";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { LEAGUE_TWO_CLUBS } from "../../lib/star/clubs";
import type { CareerState, StarPlayer } from "../../lib/star/types";

/** EARLY RETIREMENT (R6): your choice from 33, only when the season ends, and it can be taken back. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const at = (age: number, season: number, more: Partial<CareerState> = {}): CareerState => ({
  ...makeInitialCareer({ firstName: "Test", lastName: "Player", age, skinTone: "light", club: LEAGUE_TWO_CLUBS[3], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer, [...LEAGUE_TWO_CLUBS], "league_two"),
  season, ...more });
check(!canChooseToRetire(at(EARLY_RETIREMENT_AGE - 1, 17)), "32: no choice yet");
check(canChooseToRetire(at(EARLY_RETIREMENT_AGE, 18)), "33: the choice is there");
check(!canChooseToRetire(at(35, CAREER_SEASONS!)), "the last season ends the career anyway: no button");
check(!retirementCheck(at(33, 18)).mustRetire, "33 and nothing chosen: you play on");
const going = at(33, 18, { retireAfter: 18 });
check(retirementCheck(going).mustRetire, "chosen: the career ends with the season");
check(!retirementCheck({ ...going, retireAfter: undefined }).mustRetire, "taken back: you play on");
check(retirementCheck(at(34, 19)).finalSeasonNext && !retirementCheck(at(34, 19, { retireAfter: 19 })).finalSeasonNext, "season 19: the one more season notice only if you play one more");
check(!retirementCheck(at(34, 19, { retireAfter: 18 })).mustRetire, "an old choice never ends a later season");
check(retirementCheck(at(35, 20)).mustRetire, "season 20 is still the limit");
check(retire(going).retired === true && retire(going).seasonHistory?.some((r) => r.season === 18) === true, "the season is counted in the career");
if (problems.length) { console.error(`FAIL earlyRetirement\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS earlyRetirement");
