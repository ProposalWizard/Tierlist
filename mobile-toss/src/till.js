// The till: one thing, bought once. Kept apart from the phone's own code so it can be tested without a phone (test/till.mjs).
export const PRODUCT = "uk.co.knowitball.mindthewindow.allworlds";
const KEY = "owned";

export function till(store, { android, inapp, store: memory }) {
  let owned = false, price = null; const ears = new Set(), tell = () => ears.forEach((f) => f());
  const set = (v) => { if (v !== owned) { owned = v; tell(); } void memory.set({ key: KEY, value: v ? "1" : "0" }).catch(() => undefined); };
  // A purchase counts when it is ours, has gone through (Android says "1") and has not been given back.
  const good = (t) => !!t && t.productIdentifier === PRODUCT && !t.revocationDate && (!android || String(t.purchaseState) === "1");
  const look = async () => { const { purchases } = await store.getPurchases({ productType: inapp, onlyCurrentEntitlements: true }); set(purchases.some(good)); return owned; };
  const prices = async () => { const { products } = await store.getProducts({ productIdentifiers: [PRODUCT], productType: inapp }); const p = products.find((x) => x.identifier === PRODUCT); if (p && p.priceString !== price) { price = p.priceString; tell(); } };
  return {
    price: () => price, owned: () => owned,
    on(f) { ears.add(f); if (price === null) prices().catch(() => undefined); return () => ears.delete(f); },
    /** What we knew last time, at once, so a paid world is open with no signal. */
    async remember() { try { owned = (await memory.get({ key: KEY })).value === "1"; } catch { /* first time */ } },
    /** Then ask the store: a new phone finds an old purchase by itself, and a parent's late yes arrives by itself. */
    async open() {
      try { await store.addListener("transactionUpdated", (t) => { if (t.productIdentifier === PRODUCT) { if (good(t)) set(true); else if (t.revocationDate) set(false); } }); } catch { /* Android has none */ }
      await Promise.allSettled([look(), prices()]);
    },
    async buy() {
      try { const t = await store.purchaseProduct({ productIdentifier: PRODUCT, productType: inapp, quantity: 1 }); if (good(t)) { set(true); return "yes"; } return (await look()) ? "yes" : "failed"; }
      catch (e) {
        const why = `${e?.code ?? ""} ${e?.message ?? e}`;
        if (/pending/i.test(why)) return "waiting"; if (/cancel/i.test(why)) return "no";
        try { if (await look()) return "yes"; } catch { /* no store */ } return "failed"; // "you already own this" lands here
      }
    },
    async restore() { try { await store.restorePurchases(); return (await look()) ? "yes" : "none"; } catch (e) { return /cancel/i.test(String(e?.message ?? e)) ? "no" : "failed"; } },
  };
}
