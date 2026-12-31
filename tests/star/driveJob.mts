/** The boots mission (lib/star/drive3d/job.ts): the clock is fair in every town, and each ending is reached. */
import assert from "node:assert/strict";
import { BOOTS, answerJob, clockOf, dropJob, leftOf, newJob, stepJob, timeFor } from "../../lib/star/drive3d/job";
const go = (took: number, one = 300) => { let j = answerJob(newJob(), true, 10, one); assert.equal(j.stage, "fetch"); j = stepJob(j, { t: 30, bagM: null, atGround: false }); assert.equal(j.stage, "fetch", "driving past does not pick it up"); j = stepJob(j, { t: 30, bagM: 5, atGround: false }); assert.equal(j.stage, "fetch"); j = stepJob(j, { t: 30, bagM: 1, atGround: true }); assert.equal(j.stage, "back"); return stepJob(j, { t: 10 + took, bagM: null, atGround: true }); };
const a = timeFor(300);
assert.equal(go(a).end, "starts"); assert.equal(go(a + 1).end, "bench"); assert.equal(go(a + BOOTS.grace + 1).end, "another");
assert.equal(stepJob(answerJob(newJob(), true, 0, 300), { t: 5, bagM: null, atGround: true }).stage, "fetch", "no boots, no finish");
assert.equal(answerJob(newJob(), false, 0, 300).end, "borrowed"); assert.equal(dropJob(answerJob(newJob(), true, 0, 300)).end, "borrowed");
for (const m of [120, 300, 600, 1200]) { const need = (2 * m) / 15 + 14; assert.ok(timeFor(m) > need && timeFor(m) < need * 1.6, `${m} m: ${timeFor(m)} s for a clean run of ${need.toFixed(0)}`); }
assert.equal(clockOf(75), "1:15"); assert.equal(Math.round(leftOf(answerJob(newJob(), true, 10, 300), 20)), a - 10);
console.log("driveJob: ok");
