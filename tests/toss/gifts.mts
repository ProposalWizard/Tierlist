/** npx tsx tests/toss/gifts.mts: each gift beats the one before, nobody is sent back, and day one is only for playing. */
import assert from "node:assert/strict";
import { dayOf, gift, giftDue, giftsOn, LOOKS, worth } from "../../lib/toss/gifts";
for (let w = 0; w < 6; w++) for (let d = 1; d < 7; d++) assert.ok(worth(gift(w * 7 + d)) > worth(gift(w * 7 + d - 1)), `week ${w + 1} day ${d + 1} is not better than the day before`);
for (let w = 0; w < 6; w++) for (let d = 0; d < 6; d++) assert.ok(worth(gift(w * 7 + 6)) >= 1.5 * worth(gift(w * 7 + d)), `week ${w + 1}: day 7 is not the big one`);
const won = Array.from({ length: 21 }, (_, i) => gift(i).ball).filter(Boolean); assert.equal(new Set(won).size, LOOKS.length - 1, "three weeks give every ball once"); assert.equal(won.length, 9);
const new_ = { since: "2026-12-30", last: "", taken: 0 };
assert.equal(giftsOn(new_, "2026-12-30", 40), false, "nothing on the first day, however much is done"); assert.equal(giftsOn(new_, "2026-12-31", 2), false, "nor before a few levels"); assert.equal(giftDue(new_, "2026-12-31", 3), true);
const some = { since: "2026-12-30", last: "2027-01-04", taken: 3 }; assert.equal(giftDue(some, "2027-01-04", 9), false, "one a day"); assert.equal(giftDue(some, "2027-01-03", 9), false, "putting the clock back wins nothing"); assert.equal(giftDue(some, "2027-02-20", 9), true, "it waits as long as you like");
assert.equal(dayOf(new Date(2026, 11, 31), 1), "2027-01-01"); console.log("gifts: all good;", Array.from({ length: 7 }, (_, i) => worth(gift(i))).join(" < "));
