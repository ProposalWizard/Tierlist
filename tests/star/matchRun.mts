/** The new dribble in a normal match (RUL-3D-053): every one starts with room, both teams full, and only that chance is a run. */
import { runChance } from "../../lib/star/runChance";
import { carryTest, fillTeams, newCarry, carryMates, roomToRun, setCarryTest, setMatchRun, stepCarry } from "../../lib/star/carry";
import { dribblePitch, DRIBBLE_PITCH } from "../../lib/star/dribblePitch";
import { careerBuildUp } from "../../lib/star/leadInGen";
import { mulberry32 } from "../../lib/star/season";

let bad = 0; const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? "  ✓" : "  ✗"} ${what}`); };
const N = 200; let found = 0, room = 0, full = 0, lead = 0, moved = 0;
for (let i = 0; i < N; i++) {
  const sc = runChance(mulberry32(i * 911 + 5), { keeper: 65, team: 65, vision: 60 }); if (!sc) continue; found++;
  if (roomToRun(sc)) room++;
  fillTeams(sc, mulberry32(i)); if (sc.defenders.length === 10) full++;
  if (careerBuildUp(sc, { opening: false, fresh: true, seed: i } as never)) lead++;
  const c = newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique: 60, pace: 60, opp: 65 }, rng: mulberry32(i) }), y = c.p.y;
  c.stick = { x: 0, y: -1 }; for (let f = 0; f < 60 && !c.end; f++) stepCarry(c, 1 / 60); if (y - c.p.y > 2) moved++;
}
check(found === N, `a start every time (${found} of ${N})`);
check(room === found && full === found, "grass in front, and ten of theirs on the pitch");
check(lead > N * 0.97, `the pass to you is played first (${lead} of ${N})`);
check(moved > N * 0.95, `and you are away with it: 2 m or more in the first second (${moved} of ${N})`);
setMatchRun(null); check(!carryTest() && dribblePitch() === 1, "an ordinary chance: no run, the match's own pitch");
setMatchRun({ technique: 50, pace: 50, opp: 60 }); check(carryTest()?.technique === 50 && dribblePitch() === DRIBBLE_PITCH, "the chance that is a run: your numbers, the bigger pitch");
setCarryTest({ technique: 90, pace: 90, opp: 60 }); check(carryTest()?.technique === 90, "the test page's numbers win on the test page");
setCarryTest(null); setMatchRun(null); check(!carryTest(), "and off again after it");
console.log(bad ? `\n${bad} FAILED` : "\nall good"); process.exit(bad ? 1 : 0);
