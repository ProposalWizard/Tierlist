/** Every kind of thing in the shop does one real thing besides fame (V14). */
import assert from "node:assert";
import { SHOP_ITEMS, baseIdOf } from "../../lib/star/shopData";
import { BRAND_CATEGORIES } from "../../lib/star/sponsorDeals";
import { homeRest } from "../../lib/star/energy";
import { whatItDoes, giveCells } from "../../lib/star/shopUses";
const get = (b: string) => ({ ...SHOP_ITEMS.find((i) => baseIdOf(i) === b)!, seasonsLeft: 2 });
const career = (owned: any[]) => ({ relationships: { fans: 20 }, seasonStats: { starMan: 0 }, careerStats: { starMan: 0 }, ownedItems: owned }) as any;
const fits = (cat: string, owned: any[]) => BRAND_CATEGORIES.find((c) => c.category === cat)!.fits(career(owned));
for (const i of SHOP_ITEMS) assert(whatItDoes(i), `${i.name} says what it does`);
assert(!fits("Casual Clothing", []) && fits("Casual Clothing", [get("cap")]) && fits("Casual Clothing", [get("rolex")]), "drip brings clothing brands");
assert(!fits("Casual Clothing", [{ ...get("cap"), seasonsLeft: 0 }]), "worn out drip does not");
assert(!fits("Video Game", []) && fits("Video Game", [get("console")]) && fits("Video Game", [get("gaming-pc")]), "a console brings game brands");
const villa = get("villa"), jet = get("jet");
assert(homeRest([villa, jet]) > homeRest([villa]), "a jet adds rest on top of a home");
assert.equal(homeRest([{ ...jet, seasonsLeft: 0 }]), 0, "a worn out jet adds none");
assert(giveCells(jet, "+1").some((c) => c.small === "energy a rest day" && c.big === "+0.5"), "and the shop says how much");
assert(giveCells(get("estate"), "+1", { owned: [villa, jet] }).some((c) => c.big === "+1"), "a better home still shows only its own gain");
console.log("shopUses: all checks pass");
