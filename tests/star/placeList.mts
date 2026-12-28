/**
 * THE PLACE LIST: Home preloads only the places you can enter, plus the one next place
 * (lag plan item C, 28 Nov 2026). Also prints the bytes Home's preload asks for at each
 * stage of a career, before (all four places for everyone) and after.
 *   npx tsx tests/star/placeList.mts
 */
import { statSync } from "node:fs";
import { homePreloadList, placesOpen, nextPlace, PLACES } from "../../lib/star/places/placeList";
import { freshUnlocks } from "../../lib/star/unlocks";
import { SCENE_ASSETS } from "../../lib/star/three3d/perf";
import { people3dFiles } from "../../lib/star/people3d";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const eq = (a: string[], b: string[]) => a.join(",") === b.join(",");

const played = (n: number) => ({ careerStats: { appearances: n } as any, fixtures: [] });
const fresh = { unlocks: freshUnlocks(), money: 0, ...played(0) };
const twoGames = { unlocks: freshUnlocks(), money: 60, ...played(2) };
const shopOpen = { unlocks: { ...freshUnlocks(), open: ["league", "play", "shop"] }, money: 20, ...played(3) };
const shopSaving = { ...shopOpen, money: 80 };
const phone = { unlocks: { ...shopOpen.unlocks, apps: ["kickabout", "home-3d"] }, money: 400, ...played(8) };
const phoneSaving = { ...phone, money: 1800 };
const casino = { unlocks: { ...phone.unlocks, apps: [...phone.unlocks.apps, "casino-menu"] }, money: 2600, ...played(60) };
// Card K7 (25 Dec 2026): the garden is a free gift after season 1, and the casino needs its app and age 18.
const man = (age: number) => ({ age } as any);
const garden = { unlocks: { ...phone.unlocks, apps: [...phone.unlocks.apps, "garden"] }, money: 0, ...played(80), season: 3, player: man(19) };
const gifted = { ...garden, unlocks: { ...garden.unlocks, seen: ["garden-gift"] }, season: 2 };
const casinoYear2 = { ...casino, season: 2, player: man(18) };
const all = { unlocks: { ...casino.unlocks, apps: [...casino.unlocks.apps, "garden"] }, money: 0, ...played(90) };
const oldSave = { unlocks: undefined } as { unlocks: undefined };

check(eq(placesOpen(fresh), []), `a new player can enter no 3D place (got ${placesOpen(fresh)})`);
check(nextPlace(fresh) === "shop", `a new player's next place is the shop (got ${nextPlace(fresh)})`);
check(eq(homePreloadList(fresh), []), `a brand-new player preloads no 3D at all (got ${homePreloadList(fresh)})`);
check(eq(homePreloadList(twoGames), ["shop"]), `two games played: the shop is one game away, so it is fetched (got ${homePreloadList(twoGames)})`);
check(eq(homePreloadList(shopOpen), ["shop"]), `shop open, phone money not half saved: the shop only (got ${homePreloadList(shopOpen)})`);
check(eq(homePreloadList(shopSaving), ["shop", "home"]), `half the phone saved: + the house (got ${homePreloadList(shopSaving)})`);
check(eq(homePreloadList(phone), ["shop", "home"]), `phone bought, little money: shop and house (got ${homePreloadList(phone)})`);
check(eq(homePreloadList(phoneSaving), ["shop", "casino", "home"]), `half the casino saved: + the casino (got ${homePreloadList(phoneSaving)})`);
check(eq(homePreloadList(casino), ["shop", "casino", "home"]), `casino bought in season 1: no garden yet, however much money (got ${homePreloadList(casino)})`);
check(eq(homePreloadList(casinoYear2), ["garden", "shop", "casino", "home"]), `casino bought, season 2: + the garden, about to be given (got ${homePreloadList(casinoYear2)})`);
check(eq(homePreloadList(garden), ["garden", "shop", "casino", "home"]), `a garden paid for before K7: its casino doors make the casino reachable (got ${homePreloadList(garden)})`);
check(eq(homePreloadList(gifted), ["garden", "shop", "home"]), `a garden given free: its casino doors are shut without the app (got ${homePreloadList(gifted)})`);
check(eq(homePreloadList({ ...garden, player: man(17) }), ["garden", "shop", "home"]), "under 18: no casino through the garden");
check(eq(homePreloadList(all), ["garden", "shop", "casino", "home"]), "everything open: all four, in the old order");
check(eq(homePreloadList(oldSave), ["garden", "shop", "casino", "home"]), `an old save (no unlocks) preloads all four as before (got ${homePreloadList(oldSave)})`);
check(eq(homePreloadList(null), []), "no career: nothing");
check(homePreloadList(phone).length <= placesOpen(phone).length + 1, "never more than one place beyond what is open");
check(PLACES.every((p) => p.id in SCENE_ASSETS), "every place is a SCENE_ASSETS name");

// ── bytes Home's preload asks for (a device that has never opened a place: the fixed lists + the shared people) ──
const sz = (u: string) => { try { return statSync("public" + u).size; } catch { return 0; } };
const people = people3dFiles();
const bytesFor = (places: string[]) => {
  if (!places.length) return 0;
  const files = new Set<string>(people);
  for (const p of places) for (const f of SCENE_ASSETS[p as keyof typeof SCENE_ASSETS]) files.add(f);
  return Array.from(files).reduce((a, f) => a + sz(f), 0);
};
const before = bytesFor(["garden", "shop", "casino", "home"]);
for (const [name, c] of [["new player", fresh], ["2 games", twoGames], ["shop open", shopOpen], ["phone bought", phone], ["saving casino", phoneSaving], ["casino bought", casino], ["everything", all]] as const) {
  const after = bytesFor(homePreloadList(c));
  console.log(`${name.padEnd(14)} before ${(before / 1024).toFixed(0).padStart(5)} KB  after ${(after / 1024).toFixed(0).padStart(5)} KB  (${homePreloadList(c).join(", ") || "nothing"})`);
}

if (problems.length) { console.log("FAIL\n - " + problems.join("\n - ")); process.exit(1); }
console.log("placeList: all checks passed");
