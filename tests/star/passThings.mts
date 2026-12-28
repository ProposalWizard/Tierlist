import fs from "node:fs";
/**
 * EVERY STAR PASS REWARD IS REAL (list item O37, 25 Dec 2026). Nineteen of the fifty used to be a picture marked
 * "Soon". Now each one does something in the game, says what in one line, and what it says is true.
 */
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k), get length() { return store.size; }, key: (i: number) => [...store.keys()][i] ?? null };
(globalThis as any).window = { localStorage: (globalThis as any).localStorage, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } };

const { BUILT_IN_CATALOGUE, DEFAULT_PASS_LEVELS, COMING_SOON_IDS, findCard } = await import("../../lib/star/rewardCatalogue");
const { claimLevel, equipCard, stopUsing, isUsing, showsInGame, useOf, claimableLevels } = await import("../../lib/star/starPassClaim");
const { PASS_THINGS, passItem, handOver, prizeIdsOf, paintOf, giftPic } = await import("../../lib/star/passThings");
const { SHOP_ITEMS, afterBuying, baseIdOf, isPassGift, isTopThing, mineOf, ownsAsGood } = await import("../../lib/star/shopData");
const { whatCardDoes, cardFame } = await import("../../lib/star/passCardText");
const { BALL_DESIGNS, ballDesign, ballPicture, setBallCard } = await import("../../lib/star/ballDesign");
const { fameOf } = await import("../../lib/star/fame");
const { ownedWearables, wornExtras, nightSuitOf, wearing } = await import("../../lib/star/wearables");
const { carsOf, casualSetsFor, outfitOf } = await import("../../lib/star/home3d/outfits");
const { homeTierOf, roomsFor } = await import("../../lib/star/home3d/homes");
const { homeStuffOf } = await import("../../lib/star/home3d/rooms");
const { homeRest } = await import("../../lib/star/energy");
const { makeInitialCareer, advanceSeason } = await import("../../lib/star/careerFlow");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs");
const S = await import("../../lib/star/storage");
type Career = import("../../lib/star/types").CareerState;

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const player = { firstName: "Test", lastName: "Star", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2027, skinTone: "light", clubBadge: null } as never;
const fresh = (): Career => ({ ...makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier"), stars: 100, ownedItems: [], ownedRewards: [], starPassClaimed: [] });
const card = (id: string) => findCard(id, BUILT_IN_CATALOGUE)!;
const levelOfCard = (id: string) => Number(Object.keys(DEFAULT_PASS_LEVELS).find((n) => DEFAULT_PASS_LEVELS[+n] === id));
const claim = (c: Career, id: string) => claimLevel(c, levelOfCard(id), card(id), 100);

// ── 1. All fifty: real, and each says what it does ──
const road = Object.entries(DEFAULT_PASS_LEVELS).map(([n, id]) => ({ level: +n, card: card(id) }));
check(road.length === 50 && road.every((r) => !!r.card), "fifty rewards on the road");
for (const { level, card: c } of road) {
  check(!c.comingSoon && !COMING_SOON_IDS.has(c.id) && showsInGame(c), `level ${level} ${c.name}: it does something in the game`);
  const line = whatCardDoes(c, { ownedItems: [] });
  check(line.length >= 15 && line.length <= 80 && /\.$/.test(line) && !/Yours to keep/.test(line), `level ${level} ${c.name} says what it does in one line ("${line}")`);
}
{
  let c = fresh();
  for (const { level, card: k } of road) c = claimLevel(c, level, k, 100);
  check(claimableLevels(c, DEFAULT_PASS_LEVELS, 100).length === 0, "all fifty claimed");
  for (const { level, card: k } of road) check(isUsing(equipCard(c, k), k), `level ${level} ${k.name}: "Use" puts it to use`);
  check((c.ownedItems ?? []).length === 15 && new Set((c.ownedItems ?? []).map((i) => i.id)).size === 15, `fifteen things handed over, once each (${c.ownedItems?.length})`);
}

// ── 2. A thing you win is the thing you get ──
for (const id of Object.keys(PASS_THINGS)) {
  const it = passItem(id)!, base = baseIdOf(it), sold = SHOP_ITEMS.find((s) => baseIdOf(s) === base);
  check(!!card(id) && card(id).grant.kind === "thing", `${id} is a card that hands over a thing`);
  check(isPassGift(it) && it.seasonsLeft === undefined, `${it.name} is marked as won and never wears out`);
  check(!isTopThing(it), `${it.name} pays no star points back`);
  if (sold) check(it.price === sold.price && it.lifestyleValue === sold.lifestyleValue && it.category === sold.category, `${it.name} is worth what the shop's ${sold.name} is worth`);
  else check(!!PASS_THINGS[id].own && it.lifestyleValue > 0, `${it.name} is only on the Star Pass: its own worth and fame`);
  check(fs.existsSync(`public${giftPic(it)}`), `${it.name} has its picture (${giftPic(it)})`);
  const before = fresh(), after = claim(before, id);
  check(after.ownedItems!.some((o) => o.id === it.id), `claiming ${it.name} puts it with your things`);
  check(fameOf(after) >= fameOf(before) && Number(cardFame(card(id), before)) > 0, `${it.name} adds fame (${cardFame(card(id), before)})`);
  check(handOver(after) === after, `${it.name} is not handed over twice`);
  // a card claimed when it was only a picture
  const old = { ...before, ownedRewards: [id], starPassClaimed: [levelOfCard(id)] };
  check(handOver(old).ownedItems!.some((o) => o.id === it.id), `an old save that has the ${it.name} card gets the thing`);
}
check(prizeIdsOf(["pass-supercar", "acc-tape-white"]).has("car-4-pass") && prizeIdsOf(["acc-tape-white"]).size === 0, "the save check knows a prize costs no money");

// ── 3. Won and bought live side by side ──
{
  const shopCar = SHOP_ITEMS.find((i) => baseIdOf(i) === "car-4")!, won = claim(fresh(), "pass-supercar");
  const both = afterBuying(won.ownedItems, shopCar);
  check(both.length === 2 && both.some((i) => isPassGift(i)) && both.some((i) => i.id === shopCar.id), "buying the same car keeps the one you won");
  check(afterBuying(both, shopCar).length === 2, "buying it again replaces only the bought one");
  check(ownsAsGood(mineOf(won.ownedItems, "car-4"), shopCar), "the shop does not sell you a supercar you already won");
  check(afterBuying(won.ownedItems, SHOP_ITEMS.find((i) => baseIdOf(i) === "tv")!).length === 2, "buying something else leaves it alone");
}
// a new season never takes a prize away
{
  const c = claim(claim(fresh(), "pass-red-sports-car"), "pass-mansion");
  const n = advanceSeason(c, false).career;
  check(n.ownedItems.some((i) => i.id === "car-3-pass") && n.ownedItems.some((i) => i.id === "house-2-pass"), "next season you still have the car and the mansion");
}
// saved and opened again, from a save that only has the cards
{
  const c = { ...fresh(), ownedRewards: ["pass-used-hatchback", "pass-iced-chain", "pass-star-ball"], starPassClaimed: [20, 28, 54] };
  S.saveCareer(c, "o37");
  const back = S.loadCareer("o37");
  check(!!back && back.ownedItems.some((i) => i.id === "car-2-pass") && back.ownedItems.some((i) => i.id === "iced-chain-pass"), "opening an old save hands over what its cards promised");
  check(back?.ownedItems.length === 2, "a match ball is not a thing on your shelf");
}

// ── 4. What it says it does, it does ──
const cars = (c: Career) => carsOf(c).map((x) => x.id);
check(cars(claim(fresh(), "pass-used-hatchback")).includes("car-2"), "the hatchback is on your drive");
check(paintOf({ id: "car-2-pass" }) === carsOf(claim(fresh(), "pass-used-hatchback"))[0].paint && !!paintOf({ id: "car-3-pass" }), "in the card's colour, not the shop's");
check(carsOf({ ownedItems: [SHOP_ITEMS.find((i) => baseIdOf(i) === "car-3")!] })[0].paint === undefined, "a bought car keeps the shop's colour");
check(homeTierOf(claim(fresh(), "pass-penthouse").ownedItems) === "penthouse", "you live in the penthouse");
check(homeTierOf(claim(claim(fresh(), "pass-penthouse"), "pass-mansion").ownedItems) === "villa", "then in the mansion");
check(homeRest(claim(fresh(), "pass-mansion").ownedItems) > homeRest(claim(fresh(), "pass-penthouse").ownedItems), "the mansion rests you more than the penthouse");
{
  const est = { ...fresh(), ownedItems: [SHOP_ITEMS.find((i) => baseIdOf(i) === "estate")!] };
  check(homeTierOf(claim(est, "pass-penthouse").ownedItems) === "estate", "a smaller home you win never moves you down");
  check(/still live/.test(whatCardDoes(card("pass-penthouse"), est)), "and the card says so");
}
for (const [id, k] of [["pass-private-jet", "jet"], ["pass-trophy-wall", "trophyWall"], ["pass-hof-plaque", "plaque"], ["pass-golden-set", "goldenSet"]] as const) {
  check(!homeStuffOf(fresh())[k] && !!homeStuffOf(claim(fresh(), id))[k], `${card(id).name} is at your house once you win it, not before`);
}
check(roomsFor("house", "new", true, { jet: true }).includes("gardenTerrace") && !roomsFor("house", "new", true).includes("gardenTerrace"), "a jet gives the house its door to the lawn");
for (const id of ["pass-steel-watch", "pass-gold-watch", "pass-diamond-watch", "pass-gold-aviators", "pass-iced-chain"]) {
  const c = claim(fresh(), id), it = passItem(id)!, k = card(id);
  check(useOf(k) === "on" && ownedWearables(c).some((w) => w.id === it.id), `${it.name} can be worn`);
  const on = equipCard(c, k), off = stopUsing(on, k);
  check(isUsing(on, k) && wearing(on, it.id) && wornExtras(on, outfitOf(on).extras).length === 1, `${it.name}: "Use" puts it on you`);
  check(!isUsing(off, k) && wornExtras(off, outfitOf(off).extras).length === 0, `${it.name}: and off again`);
}
{
  const two = claim(claim(fresh(), "pass-steel-watch"), "pass-diamond-watch");
  const on = equipCard(two, card("pass-steel-watch"));
  check(isUsing(on, card("pass-steel-watch")) && !isUsing(on, card("pass-diamond-watch")), "one watch at a time");
  const suit = claim(fresh(), "pass-night-suit"), wear = equipCard(suit, card("pass-night-suit"));
  check(!!nightSuitOf(suit) && !nightSuitOf(fresh()), "on Golden Ball night you are in the suit once you own it");
  check(casualSetsFor(suit).some((x) => /night suit/i.test(x.label)) && isUsing(wear, card("pass-night-suit")), "and it hangs in your wardrobe");
  check(!isUsing(stopUsing(wear, card("pass-night-suit")), card("pass-night-suit")), "and comes off again");
}
for (const id of ["pass-used-hatchback", "pass-mansion", "pass-golden-set"]) check(useOf(card(id)) === "home", `${card(id).name} needs no "Use" button`);

// ── 5. The four match balls ──
check(Object.keys(BALL_DESIGNS).length === 4, "four balls");
check(ballDesign() === null && ballPicture() === "/star/ball.webp", "no choice: the plain ball");
for (const id of Object.keys(BALL_DESIGNS)) {
  const c = equipCard(claim(fresh(), id), card(id));
  setBallCard(c.equippedRewards?.ball);
  check(ballDesign() === BALL_DESIGNS[id], `${card(id).name}: the match plays with it`);
  check(fs.existsSync(`public${ballPicture()}`), `${card(id).name} has its big picture (${ballPicture()})`);
  setBallCard(stopUsing(c, card(id)).equippedRewards?.ball);
  check(ballDesign() === null, `${card(id).name}: put away, the plain ball is back`);
}
for (const f of ["components/star/ContactBall.tsx", "components/star/FirstPersonRoam.tsx", "components/star/FirstPersonDribble.tsx"]) check(/ballPicture\(\)/.test(fs.readFileSync(f, "utf8")), `${f} draws the ball you chose`);
for (const f of ["lib/star/matchBall.ts", "lib/star/three3d/realBall.ts"]) check(/ballDesign\(\)/.test(fs.readFileSync(f, "utf8")), `${f} draws the ball you chose`);

if (problems.length) { console.error(`passThings: ${problems.length} problem(s)`); for (const p of problems) console.error("  ✗ " + p); process.exit(1); }
console.log("passThings: 50 rewards, every one real, every line true");
