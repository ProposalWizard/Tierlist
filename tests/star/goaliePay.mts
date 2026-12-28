/** Goalie Mode's pay (card M59, lib/star/goaliePay.ts): one paid go a week, a tenth of the wage, about 1.2 weeks' wages at best. */
import { GOALIE_TOP_STREAK, goaliePaidLeft, goaliePays, goalieStake, spendGoalieGo } from "../../lib/star/goaliePay";
import type { CareerState } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const stake = goalieStake(6340);
check(stake === 634, `a £6,340 week stakes £634 (${stake})`);
check(GOALIE_TOP_STREAK === 12, `twelve saves reach the top (${GOALIE_TOP_STREAK})`);
check(goaliePays(stake, 12) === 7608 && goaliePays(stake, 500) === 7608, "the top prize is 12 stakes, however long the run");
check(goaliePays(goalieStake(400000), 99) <= 400000 * 1.2, "never more than 1.2 weeks' wages");
check(goalieStake(0) === 0 && goalieStake(NaN) === 0, "no wage, no stake");

let c = { season: 2, week: 7, money: 5 } as CareerState;
check(goaliePaidLeft(c), "an old save has this week's go");
c = spendGoalieGo(c);
check(!goaliePaidLeft(c), "used once");
check(goaliePaidLeft({ ...c, week: 8 }) && goaliePaidLeft({ ...c, season: 3 }), "back next week, and in the same week of the next season");

if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log("goaliePay: all checks pass");
