import assert from "node:assert";
import * as runups from "../../lib/star/runupStyles";
import * as store from "../../lib/star/store/catalogue";
import * as rewards from "../../lib/star/rewardCatalogue";
import * as gems from "../../lib/star/gemShop";
/** Nothing you can buy or win carries a real player's name (O48, 24 and 30 Dec 2026: selling a name is a legal risk). */
const NAME = /messi|ronaldo|beckham|juninho|pirlo|roberto carlos|neymar|\bbale\b|maddison|\btrent\b|cristiano|\bcr7\b|panenka|jorginho|haaland|mbapp/i;
const bad: string[] = [], seen = new Set<unknown>();
let words = 0;
const walk = (v: unknown, at: string): void => {
  if (typeof v === "string") { words++; if (NAME.test(v)) bad.push(`${at}: ${v}`); }
  else if (v && typeof v === "object" && !seen.has(v)) { seen.add(v); for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`); }
};
walk({ ...runups }, "run-ups"); walk({ ...store }, "store"); walk({ ...rewards }, "rewards"); walk({ ...gems }, "gems");
assert(words > 200, `read ${words} texts`);
assert.deepEqual(bad, [], "a real player's name on something you buy or win");
console.log(`sellNoNames: ${words} texts read, no real player's name`);
