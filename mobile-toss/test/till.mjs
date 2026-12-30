// node test/till.mjs: every way a purchase can go.
import assert from "node:assert/strict";
import { PRODUCT, till } from "../src/till.js";
const mem = (o = {}) => ({ o, async get({ key }) { return { value: o[key] ?? null }; }, async set({ key, value }) { o[key] = value; } });
const make = (over = {}, android = false, m = mem()) => { let hear; const s = { async getPurchases() { return { purchases: [] }; }, async getProducts() { return { products: [{ identifier: PRODUCT, priceString: "£2.99" }] }; }, async restorePurchases() {}, async addListener(_, f) { hear = f; }, async purchaseProduct() { return { productIdentifier: PRODUCT, purchaseState: "1" }; }, ...over }; return { t: till(s, { android, inapp: "inapp", store: m }), hear: (x) => hear(x), m }; };
const no = (message, code) => async () => { throw Object.assign(new Error(message), { code }); }, mine = { productIdentifier: PRODUCT, purchaseState: "1" };
{ const { t, m } = make(); await t.open(); assert.equal(t.price(), "£2.99"); assert.equal(t.owned(), false); assert.equal(await t.buy(), "yes"); assert.equal(t.owned(), true); assert.equal(m.o.owned, "1"); }
{ const { t } = make({ purchaseProduct: no("User cancelled") }); assert.equal(await t.buy(), "no"); assert.equal(t.owned(), false); }
{ const { t } = make({ purchaseProduct: no("x", "USER_CANCELED") }, true); assert.equal(await t.buy(), "no"); }
{ const { t, hear } = make({ purchaseProduct: no("Transaction pending") }); await t.open(); assert.equal(await t.buy(), "waiting"); assert.equal(t.owned(), false); hear(mine); assert.equal(t.owned(), true, "a late yes opens it"); hear({ ...mine, revocationDate: "2027-01-01" }); assert.equal(t.owned(), false, "money back closes it"); }
{ const { t } = make({ purchaseProduct: no("already owned"), getPurchases: async () => ({ purchases: [mine] }) }, true); assert.equal(await t.buy(), "yes"); }
{ const { t } = make({ getPurchases: async () => ({ purchases: [{ ...mine, purchaseState: "2" }] }) }, true); await t.open(); assert.equal(t.owned(), false, "a purchase still waiting does not open it"); }
{ const { t } = make({ getPurchases: no("no signal"), getProducts: no("no signal"), purchaseProduct: no("no signal"), restorePurchases: no("no signal") }, false, mem({ owned: "1" })); await t.remember(); await t.open(); assert.equal(t.owned(), true, "no signal: still yours"); assert.equal(await t.restore(), "failed"); }
{ const { t } = make({ getPurchases: async () => ({ purchases: [mine] }) }); assert.equal(await t.restore(), "yes"); }
{ const { t } = make(); assert.equal(await t.restore(), "none"); }
{ const { t } = make({ getPurchases: async () => ({ purchases: [] }) }, false, mem({ owned: "1" })); await t.remember(); await t.open(); assert.equal(t.owned(), false, "the store has the last word"); }
console.log("till: ok");
