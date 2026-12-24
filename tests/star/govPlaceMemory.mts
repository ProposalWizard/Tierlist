/**
 * THE GOVERNOR REMEMBERS EACH PLACE ACROSS SESSIONS (lag plan item G, 28 Nov 2026).
 *
 * A phone that only keeps up on rung 3 in the garden used to open the garden on rung 1 every new
 * day and spend its first seconds stepping down. Now the garden opens on the rung it last ended on.
 * This test drives the governor with a fake clock and a fake phone and measures the seconds of
 * slow frames on the second day's first visit: before (session memory only) and after.
 *   npx tsx tests/star/govPlaceMemory.mts
 */
const store = new Map<string, string>();
const mkStorage = (m: Map<string, string>) => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); }, clear: () => m.clear() });
const session = new Map<string, string>();
(globalThis as any).localStorage = mkStorage(store);
(globalThis as any).sessionStorage = mkStorage(session);

const { Governor, noteSettledRung, placeRung, notePlaceRung, sessionStartTier, PLACE_RUNG_KEY, PLACE_RUNG_DAYS, rememberedStartRung } = await import("../../lib/star/three3d/governor");
const { shippedStartRung } = await import("../../lib/star/three3d/startRungs");

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

/** A phone: slow (40 ms frames) above rung `keepsUpAt`, full rate at or below it. Returns the seconds of slow frames in the visit's first 10 s. */
function visit(place: string, keepsUpAt: number, slowFloor = 4): { slowSeconds: number; endRung: number; startRung: number } {
  let now = 1000;
  const g = new Governor({ start: "medium", name: place, remember: true, slowFloor, now: () => now });
  const startRung = g.index;
  let slowMs = 0;
  for (let i = 0; i < 2000; i++) {
    const ms = g.index >= keepsUpAt ? 16.7 : 40;
    if (ms > 20 && now < 1000 + 10_000) slowMs += ms; // the first 10 s of the visit (later, the climb-back tries are the same either way)
    now += ms;
    g.frame(now);
  }
  g.dispose();
  return { slowSeconds: slowMs / 1000, endRung: g.index, startRung };
}
const newDay = () => { session.clear(); noteSettledRung(null); };

// ── before: session memory only (the place memory wiped) ──
store.clear(); newDay();
const day1 = visit("garden", 3);
newDay(); store.delete(PLACE_RUNG_KEY);
const beforeDay2 = visit("garden", 3);
// ── after: the place memory kept ──
store.clear(); newDay();
visit("garden", 3);
newDay();
const afterDay2 = visit("garden", 3);
console.log(`garden on a phone that keeps up only at rung 3: day 1 slow ${day1.slowSeconds.toFixed(1)} s; day 2 before ${beforeDay2.slowSeconds.toFixed(1)} s (opens rung ${beforeDay2.startRung}), after ${afterDay2.slowSeconds.toFixed(1)} s (opens rung ${afterDay2.startRung})`);
check(day1.endRung === 3, `day 1 settles on rung 3 (got ${day1.endRung})`);
check(beforeDay2.startRung === 1 && beforeDay2.slowSeconds > 4, `before: day 2 opens on rung 1 and stutters (got rung ${beforeDay2.startRung}, ${beforeDay2.slowSeconds.toFixed(1)} s)`);
check(afterDay2.startRung === 3 && afterDay2.slowSeconds === 0, `after: day 2 opens on rung 3 with no slow frames (got rung ${afterDay2.startRung}, ${afterDay2.slowSeconds.toFixed(1)} s)`);

// ── per place: the garden's memory does not lower the shop (a new session) ──
newDay();
const shop = visit("shop", 1);
check(shop.startRung === 1 && shop.slowSeconds === 0, `the shop is not lowered by the garden's memory (opened rung ${shop.startRung})`);

// ── a place that keeps up climbs back, and the memory follows it up ──
store.clear(); newDay();
notePlaceRung("garden", 3);
newDay();
const fast = visit("garden", 0, 4);
check(fast.startRung === 3 && fast.endRung === 1, `a remembered low rung climbs back to the tier when frames are fast (start ${fast.startRung}, end ${fast.endRung})`);
check(placeRung("garden") === 1, `the memory follows the climb (got ${placeRung("garden")})`);

// ── forgotten after PLACE_RUNG_DAYS, and on another graphics chip ──
store.clear(); newDay();
notePlaceRung("garden", 3, Date.now() - (PLACE_RUNG_DAYS + 1) * 86_400_000);
check(placeRung("garden") === null, "an old memory is forgotten");
notePlaceRung("garden", 3);
check(placeRung("garden") === 3, "a fresh memory is read");
store.set("star-3d-quality-auto", JSON.stringify({ v: 9, gpu: "Mali-G77", hint: "medium" }));
check(placeRung("garden") === null, "a different chip forgets the memory");

// ── sessionStartTier reads the place ──
store.clear(); newDay();
notePlaceRung("casino", 4);
check(sessionStartTier("medium", "casino") === "low", "the casino builds at Low when it last ended on rung 4");
check(sessionStartTier("medium", "garden") === "medium", "another place is untouched");
check(sessionStartTier("medium") === "medium", "no place: exactly as before");

// ── the shipped table: empty today (no samples yet), read when present ──
check(shippedStartRung("android-mid", "garden") === null, "the shipped table is empty until the speed recorder has samples");
check(shippedStartRung("android-mid", "garden", { made: "x", samples: 10, rungs: { "android-mid": { garden: 3 } } }) === 3, "a filled table is read");
check(rememberedStartRung("nowhere") === null, "nothing remembered: null");

// ── no storage at all: no throw, as before ──
(globalThis as any).localStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
try { notePlaceRung("garden", 2); check(placeRung("garden") === null, "blocked storage reads null"); } catch { problems.push("blocked storage threw"); }

if (problems.length) { console.log("FAIL\n - " + problems.join("\n - ")); process.exit(1); }
console.log("govPlaceMemory: all checks passed");
