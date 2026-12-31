import fs from "node:fs";
import { SHOP_ITEMS, LIFESTYLE_ALL_LEVELS, BOOTS_ALL_LEVELS, baseIdOf, isOneOfEach, isTopThing, ownsAsGood } from "../../lib/star/shopData";
import { fameGainFromBuying, freshItem, ownedFame } from "../../lib/star/fame";
import { levelName, styleGroupOf, STYLE_GROUPS } from "../../lib/star/lifestyleLevels";
import { giveCells, whatItDoes } from "../../lib/star/shopUses";
import { HOME_REST_STEPS, homeRest, homeRestOf } from "../../lib/star/energy";
import { homeStuffOf } from "../../lib/star/home3d/rooms";
import { homeTierOf } from "../../lib/star/home3d/homes";
import { NOT_WORN, WEARABLE_ITEMS, designerSuitLevel, ownedWearables } from "../../lib/star/wearables";
import { gardenTier } from "../../lib/star/gardenLevel";
import { DRIVE_IN_GAME } from "../../lib/star/drive3d/careerFlag";
import type { OwnedItem } from "../../lib/star/types";

/**
 * ONE OF EACH (Harry, 28 Nov 2026: "instead of 5 tiers of every item — 1 for a lot of them, just DIFFERENT items that
 * cost more or less"). The shop sells one of every thing. A dearer thing always gives more fame, an old career keeps
 * what it has, and the line under each thing is true: what it says it does, the game does.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const thing = (base: string) => SHOP_ITEMS.find((i) => baseIdOf(i) === base)!;
const own = (...bases: string[]): OwnedItem[] => bases.map((b) => freshItem(thing(b)));

// ── 1. The list ──
const families = new Set(LIFESTYLE_ALL_LEVELS.map(baseIdOf));
check(SHOP_ITEMS.length === 33 && new Set(SHOP_ITEMS.map(baseIdOf)).size === 33, `33 things, one of each (got ${SHOP_ITEMS.length})`);
for (const f of families) check(!!thing(f), `the old list's ${f} is still sold, as one thing`);
for (const i of SHOP_ITEMS) {
  check(isOneOfEach(i) && families.has(baseIdOf(i)), `${i.id} is one of each, of a family the game knows`);
  check(!/\bL?[1-5]$|level/i.test(i.name), `${i.name} is a name, not a level`);
  check(STYLE_GROUPS.some((g) => g.id === styleGroupOf(i)), `${i.name} is on a shelf`);
  check(levelName(i) === i.name, `${i.name} says its own name everywhere`);
}
const ladder = [...SHOP_ITEMS].sort((a, b) => a.price - b.price);
for (let n = 1; n < ladder.length; n++) {
  const [a, b] = [ladder[n - 1], ladder[n]];
  check(b.price > a.price && b.lifestyleValue > a.lifestyleValue, `${b.name} costs more than ${a.name}, so it gives more fame`);
  check(b.price <= a.price * 2.6, `the next thing up is within reach (${a.name} £${a.price} to ${b.name} £${b.price})`);
}
for (const g of STYLE_GROUPS) check(SHOP_ITEMS.filter((i) => styleGroupOf(i) === g.id).length >= 3, `${g.label} has at least three things`);
check(ladder[0].price <= 100 && ladder.filter((i) => i.price <= 1_000).length >= 8, "a non-league player has eight things to save for");
check(!isTopThing(thing("suv")) && isTopThing(thing("classic")), "£100,000 is where the top of the range starts");

// ── 2. An old career keeps what it has ──
check(LIFESTYLE_ALL_LEVELS.length === 32 * 5 + 1, `the old levels still exist, for old careers (${LIFESTYLE_ALL_LEVELS.length}; the phone was always one)`);
for (const was of LIFESTYLE_ALL_LEVELS) {
  const mine = freshItem(was), it = thing(baseIdOf(was));
  check(ownsAsGood(mine, it) === mine.lifestyleValue >= it.lifestyleValue, `an old ${levelName(mine)} against the new ${it.name}: only a better one is for sale`);
  if (!ownsAsGood(mine, it)) check(fameGainFromBuying([mine], it) > 0, `swapping an old ${levelName(mine)} for the ${it.name} adds fame`);
}
check(!ownsAsGood({ ...own("tv")[0], seasonsLeft: 0 }, thing("tv")), "a worn-out TV can be bought again");
check(ownsAsGood(own("tv")[0], thing("tv")), "a TV you have is not sold to you twice");
check(ownedFame(own("cap", "tv")) > ownedFame(own("tv")), "every thing you add adds fame");

// ── 3. What it says it does, it does ──
const none = { ownedItems: [] as OwnedItem[] };
for (const i of SHOP_ITEMS) {
  const b = baseIdOf(i), line = whatItDoes(i), cells = giveCells(i, "+1");
  check(line.length > 10 && line.length <= 62, `${i.name} says what it does in one line (${line.length} letters: "${line}")`);
  check(cells.length >= 2 && cells.length <= 3 && cells[0].small === "fame", `${i.name} shows its fame and how long it lasts`);
  if (!DRIVE_IN_GAME) check(!/drive|training/i.test(line), `${i.name} promises no drive to training: the game has none yet`);
  if (WEARABLE_ITEMS[b]) {
    if (b === "suit") check(designerSuitLevel({ ownedItems: own(b) }) > 0 && /wardrobe/.test(line), "the suit is in your wardrobe");
    else check(ownedWearables({ ownedItems: own(b) }).length === 1 && /wear/.test(line), `${i.name}: you wear it`);
  }
  if (i.category === "property") check((HOME_REST_STEPS[b] ?? 0) > 0 && cells.some((c) => c.small === "energy a rest day"), `${i.name} rests you more, and says so`);
  else if (b === "jet") check(cells.some((c) => c.small === "energy a rest day"), "the jet rests you more, and says so (V14)");
  else check(!cells.some((c) => /energy/.test(c.small)), `${i.name} is no home: no rest`);
}
const shows: [string, keyof ReturnType<typeof homeStuffOf>][] = [["tv", "tv"], ["console", "console"], ["gaming-pc", "pc"], ["music", "speakers"], ["tablet", "tablet"], ["art", "art"], ["jet", "jet"], ["bike", "bike"], ["suit", "suit"]];
for (const [b, k] of shows) {
  check(!homeStuffOf(none)[k] && !!homeStuffOf({ ownedItems: own(b) })[k], `${thing(b).name} shows at home once you own it, not before`);
  check(!homeStuffOf({ ownedItems: [{ ...own(b)[0], seasonsLeft: 0 }] })[k], `a worn-out ${thing(b).name} is gone from the house`);
}
for (const b of NOT_WORN) if (b !== "phone") check(shows.some(([x]) => x === b), `${b} is not worn, so it stands in the house`);
const rooms = fs.readFileSync("lib/star/home3d/livingRooms.ts", "utf8"), things = fs.readFileSync("lib/star/home3d/boughtThings.ts", "utf8");
for (const k of ["speakers", "console", "pc", "tablet"]) check(things.includes(`stuff.${k}`), `the house builds your ${k}`);
check((rooms.match(/boughtThings\(c/g) ?? []).length === 2 && (rooms.match(/boughtPainting\(c/g) ?? []).length === 3, "in the starter flat and in every lounge; the painting on three walls");

// ── 4. Homes: a better one gives more rest, and you never move down ──
const homes = SHOP_ITEMS.filter((i) => i.category === "property" && baseIdOf(i) !== "stable").sort((a, b) => a.price - b.price);
for (let n = 1; n < homes.length; n++) check(homeRestOf(homes[n]) > homeRestOf(homes[n - 1]), `${homes[n].name} rests you more than ${homes[n - 1].name}`);
check(homeRest(own("flat-1", "house-1")) === homeRestOf(thing("house-1")), "two homes: you rest in the better one");
check(/still live in your Gated House/.test(whatItDoes(thing("flat-1"), own("house-1"))), "a smaller home says you would not move into it");
check(!giveCells(thing("flat-1"), "+1", { owned: own("house-1") }).some((c) => /energy/.test(c.small)), "and claims no rest");
check(homeTierOf(own("villa")) !== homeTierOf(own("flat-1")), "the villa is a bigger home inside");
check(gardenTier(own("island")) >= gardenTier(own("house-1")) && gardenTier(own("villa")) >= gardenTier(own("house-1")), "a villa or an island has no smaller garden than a house");

// ── 5. A picture for every thing and every pair of boots ──
for (const i of SHOP_ITEMS) check(fs.existsSync(`public/star/shop2d/one/${baseIdOf(i)}.webp`), `${i.name} has its picture`);
for (const b of new Set(BOOTS_ALL_LEVELS.map(baseIdOf))) check(fs.existsSync(`public/star/shop2d/one/boot-${b}.webp`), `boots ${b} have their picture`);
const size = fs.readdirSync("public/star/shop2d/one").reduce((n, f) => n + fs.statSync(`public/star/shop2d/one/${f}`).size, 0);
check(size < 1_400_000, `all the pictures together stay under 1.4 MB (${(size / 1e6).toFixed(2)} MB)`);

if (problems.length) { console.error("oneOfEach FAILED:\n  " + problems.join("\n  ")); process.exit(1); }
console.log(`oneOfEach: all passed (33 things, £${ladder[0].price} to £${ladder[ladder.length - 1].price.toLocaleString("en-GB")})`);
