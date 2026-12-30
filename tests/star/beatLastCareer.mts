import { lastCareerTargets } from "../../lib/star/hallRecords";
import type { HallEntry } from "../../lib/star/hallOfFame";

/** BEAT YOUR LAST CAREER (R9): the last career you retired, real numbers only, nothing when there is none. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const entry = (name: string, addedAt: number, card: object, best = 0) =>
  ({ id: name, addedAt, card: { name, goals: 0, assists: 0, trophies: 0, ballonDors: 0, ...card }, career: { careerBests: best ? { mostGoalsSeason: { goals: best, season: 9 } } : {} } }) as unknown as HallEntry;
check(lastCareerTargets([]) === null, "no retired career: nothing");
check(lastCareerTargets([entry("A", 1, {})]) === null, "a career with nothing in it: nothing");
const t = lastCareerTargets([entry("Old", 1, { goals: 900 }), entry("New", 2, { goals: 210, trophies: 4 }, 38)]);
check(t?.name === "New" && t.targets.map((x) => x.value).join() === "210,38,4", `the last one, not the best (${JSON.stringify(t)})`);
check(!lastCareerTargets([entry("B", 1, { goals: 7 })])!.targets.some((x) => x.value === 0), "no target of nothing");
if (problems.length) { console.error(`FAIL beatLastCareer\n  - ${problems.join("\n  - ")}`); process.exit(1); }
console.log("PASS beatLastCareer");
