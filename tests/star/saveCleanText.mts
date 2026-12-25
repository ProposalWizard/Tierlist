/**
 * HALF AN EMOJI MUST NEVER STOP A CAREER SAVING (25 Dec 2026).
 * The database refuses the whole save ("Empty or invalid json") for one half
 * character, and refuses a zero character too. lib/star/cleanText.ts.
 *
 * Run: npx tsx tests/star/saveCleanText.mts
 */
import { gzipSync } from "node:zlib";
import { readSaveBody } from "../../lib/star/saveBodyServer";
import { SAVE_BODY_HEADER } from "../../lib/star/saveBody";
import { initialsOf } from "../../lib/star/media/grammar";
import { selfAccount } from "../../lib/star/media/accounts";
import { makeInitialCareer, creditMatchResult } from "../../lib/star/careerFlow";
import { nextFixtureFor } from "../../lib/star/competitions";
import { generateForMatch } from "../../lib/star/media/feed";
import { setMediaUpdate } from "../../lib/star/media/updateFlags";
import { NATIONAL_LEAGUE_NORTH_CLUBS } from "../../lib/star/clubs";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

/** True when the database will take it: no half character, no zero character. */
function sound(v: unknown): boolean {
  if (typeof v === "string") return (v as unknown as { isWellFormed(): boolean }).isWellFormed() && !v.includes("\u0000");
  if (Array.isArray(v)) return v.every(sound);
  if (v && typeof v === "object") return Object.entries(v).every(([k, x]) => sound(k) && sound(x));
  return true;
}

// 1. A career with both faults, sent the two ways the game sends it.
const fire = "🔥", front = fire[0], back = fire[1];
const career = {
  season: 3, money: 12.5, done: false, gone: null, empty: "", list: [1, [], {}],
  player: { firstName: "Sam", lastName: "Kean", nickname: "The 🔥 Kid" },
  media: { posts: [{ text: "whole 🔥 flag 🇪🇸 family 👨‍👩‍👧 kept", author: { initials: "G" + front } },
    { thread: [{ initials: back + "N", text: "zero\u0000here" }] }] },
  ["odd" + front + "key"]: "v\u0000",
};
const wanted = {
  season: 3, money: 12.5, done: false, gone: null, empty: "", list: [1, [], {}],
  player: { firstName: "Sam", lastName: "Kean", nickname: "The 🔥 Kid" },
  media: { posts: [{ text: "whole 🔥 flag 🇪🇸 family 👨‍👩‍👧 kept", author: { initials: "G" } },
    { thread: [{ initials: "N", text: "zerohere" }] }] },
  oddkey: "v",
};
const json = JSON.stringify(career);
const plain = new Request("http://x/", { method: "POST", headers: { "content-type": "application/json" }, body: json });
const squeezed = new Request("http://x/", { method: "POST", headers: { [SAVE_BODY_HEADER]: "gzip" }, body: gzipSync(json) });
for (const [name, req] of [["plain", plain], ["squeezed", squeezed]] as const) {
  const got = await readSaveBody(req);
  check(sound(got), `${name} upload: still holds a half or zero character`);
  check(JSON.stringify(got) === JSON.stringify(wanted), `${name} upload: something else in the save changed`);
}

// 2. The places that made the half characters.
for (const n of ["Goals Ranked 🔢", "Kit Drop Leaks 👕", "🔥 Sam", "Rico 🎮⚽", "A🔥", "🇪🇸"]) {
  check(sound(initialsOf(n)), `initials of "${n}" are cut through an emoji`);
}
check(initialsOf("Sam Kean") === "SK" && initialsOf("@sportsdesk") === "SP", "ordinary initials changed");

const club = "Hednesford Town";
const start = makeInitialCareer({ firstName: "Test", lastName: "Player", age: 17, skinTone: "light", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as never, [...NATIONAL_LEAGUE_NORTH_CLUBS], "national_league_north");
check(sound(selfAccount({ ...start, player: { ...start.player, firstName: "🔥Sam" } })), "your own account is cut through an emoji");

// 3. The real thing: one match with the Football Twitter feed on.
setMediaUpdate({ labelFixes: false, goalOfMonth: false, yourGoalVideo: false, footballTwitter: true });
const next = nextFixtureFor(start)!;
const stats = { chances: 5, goals: 2, assists: 1, passes: 28, rating: 7.2, starMan: true, bossChange: 0, teamChange: 0, fansChange: 0, wage: 1, goalBonus: 1, sponsorPay: 0, totalCash: 2, homeScore: next.home ? 3 : 1, awayScore: next.home ? 1 : 3, minutes: 90 };
const after = creditMatchResult(start, next, stats as never).career;
after.media = generateForMatch(start, after, next, stats as never);
check(after.media.posts.length > 0, "the match made no posts, so nothing was checked");
check(sound(after), "after one match with Football Twitter on, the save holds a half character");

if (problems.length) { console.log("FAIL\n  " + problems.join("\n  ")); process.exit(1); }
console.log("PASS: half and zero characters never reach the database");
