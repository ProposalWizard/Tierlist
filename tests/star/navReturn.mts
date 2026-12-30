import { readFileSync } from "node:fs";
import { openFrom, backFrom, backLabelFor, settingsSpotOk, shopPhaseFor, type NavEntry, type NavSpot, underSettings } from "../../lib/star/navReturn";

/** Back goes back (navigation round 1): a screen returns to where it was opened from. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const PHONE: NavSpot = { phase: "media", nav: "media" };
const RELATIONS: NavSpot = { phase: "skills", nav: "life", trainingTab: "life" };
const STATS: NavSpot = { phase: "dashboard", nav: "home", homePage: 0 };

// Phone → Owner → Back = the Phone.
let s: NavEntry[] = openFrom([], PHONE, "ownership");
let b = backFrom(s, "ownership");
check(b.spot?.phase === "media", "Phone → Owner → Back should land on the Phone");
check(b.rest.length === 0, "the stack is empty after going back");

// Owner → Reputation is inside Ownership: Back from Reputation's own screen is
// Ownership's job; Back from Ownership still knows the Phone.
check(backFrom(s, "rule-book").spot?.phase === "media", "Ownership's inner screens share its way out");

// Reputation goes back to whichever screen opened it (K9).
b = backFrom(openFrom(s, { phase: "ownership", nav: "media" }, "reputation"), "reputation");
check(b.spot?.phase === "ownership", "Ownership → Reputation → Back should land on Ownership");
check(backFrom(b.rest, "ownership").spot?.phase === "media", "and Ownership still knows the Phone");
b = backFrom(openFrom([], { ...PHONE, phoneApp: "relationships" }, "reputation"), "reputation");
check(b.spot?.phoneApp === "relationships", "Relationships → Reputation → Back should land on Relationships");
check(backFrom([], "reputation").spot === null, "Reputation from Home goes back Home");

// Garden → casino → Back = the garden, and the button says so; from the Phone it says Phone (U4).
s = openFrom(openFrom([], PHONE, "garden"), { phase: "garden", nav: "media" }, "casino-3d");
b = backFrom(s, "casino-3d");
check(b.spot?.phase === "garden" && backLabelFor(b.spot) === "Garden", "Garden → casino → Back should say and be the Garden");
check(backFrom(b.rest, "garden").spot?.phase === "media" && backFrom(s, "garden").spot?.phase === "media", "and the garden still knows the Phone, by Back or by the casino's doors");
check(backLabelFor(backFrom(openFrom([], PHONE, "casino-3d"), "casino-3d").spot) === "Phone", "Phone → casino → Back says Phone");

// Phone → Shop → Store (the rail) → Back = Shop → Back = Phone.
s = openFrom([], PHONE, "shop-kib");
s = openFrom(s, { phase: "shop-kib", nav: "home" }, "store");
b = backFrom(s, "store");
check(b.spot?.phase === "shop-kib", "Store opened from the Shop rail goes back to the Shop");
b = backFrom(b.rest, "shop-boots");
check(b.spot?.phase === "media", "the Shop (any tab) opened from the Phone goes back to the Phone");

// Relations → Sponsors → negotiation: Back from either = Relations.
s = openFrom([], RELATIONS, "sponsors");
check(backFrom(s, "sponsor-negotiation").spot?.trainingTab === "life", "Sponsors from Relations go back to Relations");

// Stats → Trophies → Back = Stats.
s = openFrom([], STATS, "trophies");
check(backFrom(s, "trophies").spot?.homePage === 0, "Trophies from Stats go back to Stats");

// A screen nobody pushed (League's own Back) still goes Home and clears stale entries.
s = openFrom([], PHONE, "casino-menu");
b = backFrom(s, "league");
check(b.spot === null && b.rest.length === 0, "an unrelated Back goes Home and drops stale entries");

// Moving between tabs of one family does not stack.
s = openFrom([], PHONE, "shop-kib");
s = openFrom(s, { phase: "shop-kib" }, "shop-boots");
check(s.length === 1, "switching shop tabs does not add a way back");

// Opening the same screen again from elsewhere replaces the old way back.
s = openFrom([], PHONE, "settings");
s = openFrom(s, RELATIONS, "settings");
check(s.length === 1 && backFrom(s, "settings").spot?.phase === "skills", "the newest way back wins");

// Settings from the Shop goes back to the Shop, and the Shop still knows the Phone (K8, K22).
s = openFrom([], PHONE, "shop-kib");
s = openFrom(s, { phase: shopPhaseFor("cars"), nav: "home", shop: { cat: "cars", id: "car", level: 2 } }, "settings");
b = backFrom(s, "settings");
check(b.spot?.phase === "shop-lifestyle" && b.spot.shop?.cat === "cars", "Settings from the Shop's cars goes back to the cars");
check(backFrom(b.rest, "shop-lifestyle").spot?.phase === "media", "after Settings, the Shop still goes back to the Phone");
check(shopPhaseFor("cans") === "shop-kib" && shopPhaseFor("boots") === "shop-boots", "cans and boots have their own shop screens");

// Settings from the youth team goes back there, but only while you are still in it.
b = backFrom(openFrom([], { phase: "youth", nav: "home" }, "settings"), "settings");
check(b.spot?.phase === "youth" && settingsSpotOk(b.spot, { club: true, youth: true }), "Settings from the youth team goes back to it");
check(!settingsSpotOk({ phase: "youth" }, { club: true, youth: false }), "no longer in the youth team: Home");
check(!settingsSpotOk({ phase: "manager-talk" }, { club: true, youth: false }), "a signed player never returns to a trial screen");
check(settingsSpotOk({ phase: "wage-talk" }, { club: false, youth: false }), "the first contract talk is still there to go back to");

// Settings → Your look → the barber (card F7): Back from the chair is Settings, and Settings still knows its own way back
let st = openFrom(openFrom([], { phase: "dashboard", nav: "home", homePage: 0 }, "settings"), { phase: "settings", nav: "home" }, "barber-3d");
b = backFrom(st, "barber-3d");
check(b.spot?.phase === "settings", "Back from the barber returns to Settings");
st = b.rest;
check(backFrom(st, "settings").spot?.homePage === 0, "and Settings' Back still returns to where the gear was pressed");
check(backFrom([], "barber-3d").spot === null, "through the street's door the barber's Back is the street");

// A refresh in Settings comes back to the screen under it (cards K20, K21)
const talks = openFrom([], { phase: "transfer-request-talk" }, "settings");
check(underSettings(talks, "settings") === "transfer-request-talk", "a refresh in Settings keeps the summer talks");
check(underSettings(talks, "face-editor") === "transfer-request-talk", "and one screen deeper too");
check(underSettings([], "settings", "contract-renewal") === "contract-renewal", "Settings from the main menu keeps the renewal under it");
check(underSettings([], "settings") === "settings" && underSettings(talks, "season-awards") === "season-awards", "any other screen is itself");

// W2 (30 Dec 2026): the ways in that used to forget. Each opens from any screen, so each remembers the one on show.
const TRAINING: NavSpot = { phase: "skills", nav: "skills", trainingTab: "training" };
check(backFrom(openFrom([], TRAINING, "shop-kib"), "shop-kib").spot?.trainingTab === "training", "the energy can on Training goes back to Training");
check(backFrom(openFrom([], { phase: "league", nav: "league" }, "achievements"), "achievements").spot?.phase === "league", "See all achievements on the League goes back to the League");
check(backFrom(openFrom([], { phase: "youth" }, "league"), "league").spot?.phase === "youth", "the League from the youth team goes back to the youth team");
check(backLabelFor(backFrom(openFrom([], { phase: "garden" }, "casino-3d"), "casino-3d").spot) === "Garden", "the casino's Back says Garden when you walked in from it");
const page = readFileSync(new URL("../../app/star-dev/page.tsx", import.meta.url), "utf8");
for (const to of ["shop-kib", "shop-boots", "shop-lifestyle", "store", "trophies", "ownership", "reputation"])
  check(!page.includes(`setPhase("${to}")`) || (to === "ownership" && page.split(`setPhase("${to}")`).length === 2), `${to} is opened without remembering where from`);

if (problems.length) {
  console.log("FAIL");
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log("PASS — Back returns to the Phone, Relations, Stats or the Shop it was opened from");
