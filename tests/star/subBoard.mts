import { mateNumber, pickReplacement, subWords, tiredWarning } from "../../lib/star/subBoard";
import { readFileSync } from "node:fs";
import { hookCheck, HOOK_LEGS_FLOOR, SUB_TIRED_FROM, TIRED_WARNING_FROM } from "../../lib/star/selection";

/** The board when you are taken off (M9): the man, the number and the reason. */
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.error("FAIL " + what); } };

const bench = [{ role: "GK", overall: 90 }, { role: "CB", overall: 85 }, { role: "LW", overall: 70 }, { role: "ST", overall: 66 }] as const;
check(pickReplacement([...bench] as never[], "ST") === (bench[3] as never), "a striker for a striker");
check(pickReplacement([...bench] as never[], "RW") === (bench[2] as never), "a winger for a winger, before a better centre-back");
check(pickReplacement([bench[0]] as never[], "ST") === null, "never the keeper");
for (let i = 0; i < 300; i++) { const n = mateNumber(`sf_${i}`, 20); if (n === 20 || n < 12 || n > 59) check(false, `number ${n}`); if (n !== mateNumber(`sf_${i}`, 20)) check(false, "his number moved"); }

const base = { mode: "high" as const, factor: 1, startEnergy: 100, minutesToPlay: 90, rating: 5.9, lead: 0 };
const legs = subWords({ ...base, reason: "legs", energy: 0 });
console.log(legs.title, "|", legs.text);
check(/hit empty/.test(legs.text) && /Medium would have lasted/.test(legs.text), "High from full: Medium lasts");
check(/Low would have lasted/.test(subWords({ ...base, reason: "legs", energy: 12, startEnergy: 70 }).text), "from 70, only Low lasts");
check(/Start fresher/.test(subWords({ ...base, mode: "low", reason: "legs", energy: 12, startEnergy: 30 }).text), "nothing would have lasted");
check(/5\.9/.test(subWords({ ...base, reason: "form", energy: 60 }).text) && /3 goals up/.test(subWords({ ...base, reason: "rested", lead: 3, energy: 60 }).text), "form and rested say why");
check(subWords({ ...base, reason: "rested", planned: true, energy: 60 }).title === "A planned change", "a friendly's planned change");
check(tiredWarning(25, "high").includes("25") && !tiredWarning(25, "low").includes("Slow down"), "the warning");

// The warning's number is where the risk starts, never above it.
let above = 0, below = 0;
for (let i = 0; i < 4000; i++) { const r = Math.random; const a = { minute: 80, startMinute: 0, liveRating: 7, scoreDiff: 0, rng: r };
  if (hookCheck({ ...a, liveEnergy: HOOK_LEGS_FLOOR }).hooked) above++; if (hookCheck({ ...a, liveEnergy: 5 }).hooked) below++; }
check(above === 0 && below > 0, `risk starts under ${HOOK_LEGS_FLOOR} (${above} at it, ${below} at 5)`);

// One warning for everybody at 25 (card M9): a substitute used to hear nothing until 10.
check(TIRED_WARNING_FROM === 25 && TIRED_WARNING_FROM >= HOOK_LEGS_FLOOR && TIRED_WARNING_FROM >= SUB_TIRED_FROM, "the warning comes at 25, before anyone can be taken off for his legs");
check(/tiredWarning\(TIRED_WARNING_FROM,/.test(readFileSync("components/star/CanvasMatch.tsx", "utf8")), "the match warns at that number");

if (bad) process.exit(1);
console.log("PASS sub board");
