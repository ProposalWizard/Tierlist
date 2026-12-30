import assert from "node:assert";
import { afterChance, newKickRun } from "../../lib/star/kickabout";
/** Kickabout's streak: goals in a row, the best one kept (O47). */
const play = (best: number | undefined, ...o: string[]) => o.reduce((k, outcome) => afterChance(k, { outcome }), newKickRun(best));
assert.deepEqual(play(undefined, "goal", "goal", "saved", "goal"), { goals: 3, chances: 4, run: 1, best: 2 }, "a miss ends the row, the best stays");
assert.equal(play(5, "goal", "goal").best, 5, "a kept best is not lost to a shorter row");
assert.equal(play(1, "goal", "goal").best, 2, "a longer row is the new best");
const k = play(undefined, "goal");
assert.equal(afterChance(k, { outcome: "saved", autoKick: "them" }), k, "their penalty is not your miss");
assert.equal(afterChance(k, { outcome: "offside", buildUp: true }), k, "a move stopped before your kick is not your miss");
assert.equal(newKickRun(NaN).best, 0, "a broken number in a save starts at 0");
console.log("kickabout: ok");
