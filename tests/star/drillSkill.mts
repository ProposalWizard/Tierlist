/** Every 3D drill grows its skill a little; a tired player earns nothing (U6). */
import assert from "node:assert";
import { DRILLS } from "../../lib/star/play3d/drills";
import { DRILL_SKILL, withTraining } from "../../lib/star/drillSkill";
import { applyLevelResult, starsOf } from "../../lib/star/trainingLevels";
import type { CareerState } from "../../lib/star/types";
const fresh = () => ({ skills: { pace: 40, power: 40, technique: 40, vision: 40, freeKick: 40, aerial: 40 }, trainingStars: {} }) as unknown as CareerState;
const out = (won: boolean) => ({ won, gain: 0, line: "Full time." }) as any;
for (const d of DRILLS) {
  const skill = DRILL_SKILL[d.id];
  assert(skill, `${d.id} trains a skill`);
  if (d.id === "pace") continue; // banks its own stars, by time
  const won = withTraining(fresh(), d.id, out(true), true), lost = withTraining(fresh(), d.id, out(false), true);
  assert.deepEqual([won.train.skill, won.train.level, won.train.stars, lost.train.stars], [skill, 1, 2, 1]);
  assert(/\+\d|a little better/.test(won.line), won.line);
  assert.equal(withTraining(fresh(), d.id, out(true), false).train, undefined, `${d.id}: tired, no stars`);
}
const pace = { won: true, gain: 0, line: "30 m in 4.31 s · level 3 ★★☆. Pace +1.", train: { skill: "pace", level: 3, stars: 2 } } as any;
assert.equal(withTraining(fresh(), "pace", pace, true), pace);
const tired = withTraining(fresh(), "pace", pace, false);
assert(tired.train === undefined && !/Pace \+/.test(tired.line), "a tired sprint banks no stars and does not say it did");
// 60 sessions: drills only, against perfect normal training
let a = fresh(), b = fresh();
for (let i = 1; i <= 60; i++) { const t = withTraining(a, "two-touch", out(true), true).train; if (t) a = applyLevelResult(a, t.skill, t.level, t.stars).career; b = applyLevelResult(b, "technique", i, 3).career; }
console.log(`60 sessions: drills won every time ${a.skills.technique}, perfect normal training ${b.skills.technique} (levels passed ${starsOf(a, "technique").filter(Boolean).length})`);
assert(a.skills.technique < b.skills.technique && a.skills.technique > 60);
console.log("drillSkill: all checks pass");
