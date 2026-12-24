import {
  orderQueue, positionOf, nextWave, wavesAway, foundingFlags, referralCounts, joinedAtFor,
  newCode, normaliseCode, CODE_ALPHABET, REFERRAL_BONUS, type QueueRow,
} from "../../lib/beta/queue";

/** The beta queue's maths (Harry, 28 Nov 2026): places, referral bonus, waves, Founding Players, codes. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const day = (n: number) => new Date(Date.UTC(2026, 10, 1 + n)).toISOString();
const rows: QueueRow[] = Array.from({ length: 30 }, (_, i) => ({ user_id: `u${String(i + 1).padStart(2, "0")}`, joined_at: day(i), bonus: 0, status: "queued" }));

// Plain order: who joined first.
check(positionOf(rows, "u01") === 1 && positionOf(rows, "u30") === 30, "no bonus: join order");
check(positionOf(rows, "nobody") === null, "not queued → null");

// +10 places for one friend: number 20 becomes number 10, and the old 10..19 each move down one.
const withBonus = rows.map((r) => (r.user_id === "u20" ? { ...r, bonus: REFERRAL_BONUS } : r));
check(positionOf(withBonus, "u20") === 10, `one friend moves 20 → 10 (got ${positionOf(withBonus, "u20")})`);
check(positionOf(withBonus, "u10") === 11, "the person it passed moves down one");
check(positionOf(withBonus, "u09") === 9, "people ahead are untouched");
// A big bonus never goes below number 1.
const huge = rows.map((r) => (r.user_id === "u30" ? { ...r, bonus: 500 } : r));
check(positionOf(huge, "u30") === 1, "a huge bonus → number 1");
// Ties: the one who moved up goes first (so +10 is exactly 10 places); two movers → the bigger mover.
const tie = rows.map((r) => (r.user_id === "u11" ? { ...r, bonus: 10 } : r)); // effective 1, ties u01
check(orderQueue(tie)[0].user_id === "u11" && orderQueue(tie)[1].user_id === "u01", "tie → the mover first");
const two = rows.map((r) => (r.user_id === "u12" || r.user_id === "u22" ? { ...r, bonus: r.user_id === "u12" ? 10 : 20 } : r)); // both effective 2
check(orderQueue(two)[1].user_id === "u22" && orderQueue(two)[2].user_id === "u12", "two movers tie → the bigger mover first");

// Invited people leave the queue; places close up.
const someIn = rows.map((r, i) => (i < 5 ? { ...r, status: "invited" as const } : r));
check(positionOf(someIn, "u06") === 1, "after 5 let in, u06 is number 1");
check(positionOf(someIn, "u01") === null, "let in → no place");

// Waves take the front of the queue.
check(nextWave(rows, 25).length === 25 && nextWave(rows, 25)[0] === "u01" && nextWave(rows, 25)[24] === "u25", "wave of 25 = first 25");
check(nextWave(withBonus, 10).includes("u20") && !nextWave(withBonus, 10).includes("u10"), "a bonus gets you into an earlier wave");
check(nextWave(rows, 100).length === 30, "a wave bigger than the queue takes everyone");
check(nextWave(rows, 0).length === 0, "size 0 → nobody");

check(wavesAway(1) === 1 && wavesAway(25) === 1 && wavesAway(26) === 2 && wavesAway(143) === 6, "waves away (25 a wave)");

// Founding Player: the first 100 let in overall.
check(foundingFlags(0, 25).every(Boolean), "first wave all founding");
const f = foundingFlags(90, 25);
check(f.filter(Boolean).length === 10 && f[9] && !f[10], "90 in already: 10 more are founding");
check(foundingFlags(100, 5).every((x) => !x), "after 100: nobody");

// Referral: counts once for a new account, never yourself, never with no owner.
check(referralCounts("a", "b") === true, "friend's link counts");
check(referralCounts("a", "a") === false, "never yourself");
check(referralCounts("a", null) === false && referralCounts("a", undefined) === false, "no owner → no bonus");

// The email list keeps its early place.
check(joinedAtFor(day(10), day(2)) === day(2), "earlier email sign-up wins");
check(joinedAtFor(day(10), null) === day(10), "no email sign-up → now");
check(joinedAtFor(day(10), day(12)) === day(10), "a later email row never pushes you back");

// Codes.
const seen = new Set<string>();
for (let i = 0; i < 2000; i++) { const c = newCode(8); seen.add(c); check([...c].every((ch) => CODE_ALPHABET.includes(ch)), "alphabet"); }
check(seen.size > 1995, "codes are (almost) all different");
check(newCode(4, () => 0) === "AAAA", "fixed random → fixed code");
check(normaliseCode(" ab-cd 23 ") === "ABCD23", "case, spaces and dashes forgiven");
check(normaliseCode("AB0D") === null && normaliseCode("ABC") === null && normaliseCode(5) === null, "bad codes → null");

if (problems.length) { console.error(`betaQueue: ${problems.length} problem(s)\n - ${problems.join("\n - ")}`); process.exit(1); }
console.log("betaQueue: all checks passed");
