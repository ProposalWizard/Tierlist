/** The football: npx tsx tests/club/pitch.mts. The first clubs can be beaten on the first morning, work on the training pitch wins harder ones, drills end, nothing ever sticks. */
import assert from "node:assert/strict";
import { Match, STEP } from "../../lib/club/pitch/match";
import { drill, drillCost, goesFor, mine, theirs, topWork } from "../../lib/club/pitch/teams";
import { Thumb } from "../../lib/club/pitch/bots";
import { FOES } from "../../lib/club/foes";
let n = 0; const ok = (what: string, f: () => void) => { f(); n++; console.log(`ok  ${what}`); };
const run = (m: Match, seed: number) => { const t = new Thumb(seed); let i = 0; while (m.phase !== "done" && i++ < 80 * 200) { t.step(m); m.step(); } assert.equal(m.phase, "done", "stuck"); return m; };
const win = (foe: number, work: number, all = false, N = 160) => { let w = 0, a = 0, b = 0; for (let k = 0; k < N; k++) { const m = run(new Match(mine(Array(5).fill(work)), theirs(foe, FOES.length), k * 77 + 5, goesFor(all)), k); w += +(m.score[0] > m.score[1]); a += m.score[0]; b += m.score[1]; } console.log(`    club ${foe + 1}, work ${work}${all ? ", all shut" : ""}: win ${Math.round((w / N) * 100)}%, ${(a / N).toFixed(2)} to ${(b / N).toFixed(2)}`); return w / N; };
ok("the ladder gets harder and training answers it", () => {
  const first = win(0, 0), fresh = [9, 19, 29].map((f) => win(f, 0)), fit = win(9, topWork(2)), mid = win(19, topWork(5)), last = win(29, topWork(8)); assert(first > 0.5, "the first club should fall to a new player more often than not"); assert(fresh[0] > fresh[2], "no harder"); assert(fresh[2] < 0.3, "the last club falls to beginners"); assert(fit > fresh[0] && mid > fresh[1] + 0.15 && last > fresh[2] + 0.2, "training does nothing"); assert(win(9, 6, true) > win(9, 6), "shutting everything is worth nothing"); });
ok("every drill ends, and can be done well and badly", () => { for (let i = 0; i < 5; i++) for (const work of [0, 12, 27]) { const w = Array(5).fill(work), d = drill(i, w), got = [0, 0, 0, 0]; for (let k = 0; k < 80; k++) { const m = run(new Match(d.us, d.them, k * 31 + 7, Array(3).fill(d.good === "goal")), k); got[m.list.filter((g) => (g.end === "goal") === (d.good === "goal")).length]++; } console.log(`    ${d.name}, work ${work}: none ${got[0]}, one ${got[1]}, two ${got[2]}, all three ${got[3]} of 80`); assert(got[2] + got[3] > 6, `${d.name} is too hard`); assert(got[3] < 74, `${d.name} is a gift`); } });
ok("a drill always costs more than the last", () => { for (let w = 1; w < topWork(8); w++) assert(drillCost(w) > drillCost(w - 1)); });
console.log(`${n} checks passed`);
