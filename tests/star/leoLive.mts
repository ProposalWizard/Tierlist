/**
 * THE LIVE PARTS (lib/star/leoUpdate.ts LEO_LIVE; Harry, 25 Dec 2026): on for
 * every player whatever the switch, the saved list or the device says. Every
 * other part stays off until the admin switch turns it on.
 *
 * Run: npx tsx tests/star/leoLive.mts
 */
import { LEO_FEATURES, LEO_LIVE, LEO_UPDATE_KEY, adoptLeoUpdate, keeperLookChoice, leoUpdateLocal, leoUpdateOn, setLeoFeature, setLeoUpdate } from "../../lib/star/leoUpdate";

const problems: string[] = [];
let checks = 0;
const check = (ok: boolean, msg: string) => { checks++; if (!ok) problems.push(msg); };

check(LEO_LIVE.includes("bugFixes") && LEO_LIVE.includes("feedSpeed"), "bug fixes and the fast feed are live");
check(LEO_LIVE.includes("keeperCatch") && keeperLookChoice() === "natural", "keeper catches and dives are live, in the Natural look (M37)");
check(LEO_LIVE.includes("weather"), "the weather is shown to everyone (M1)");
const rest = LEO_FEATURES.map(f => f.id).filter(id => !LEO_LIVE.includes(id));
const liveOn = (when: string) => { for (const id of LEO_LIVE) check(leoUpdateOn(id), `${when}: ${id} is on`); };
const restAre = (on: boolean, when: string) => { for (const id of rest) check(leoUpdateOn(id) === on, `${when}: ${id} is ${on ? "on" : "off"}`); };

// No browser (the server, the tests).
check(typeof window === "undefined", "no window here");
liveOn("no browser");
restAre(false, "no browser");
check(!leoUpdateOn(), "no browser: the switch itself is off");

// A phone.
const store = new Map<string, string>();
/* eslint-disable @typescript-eslint/no-explicit-any */
(globalThis as any).window = {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } },
  dispatchEvent: () => true,
};

liveOn("never set");
restAre(false, "never set");
check(!leoUpdateOn(), "never set: the switch is off");

setLeoUpdate(false);
liveOn("switch off");
restAre(false, "switch off");

setLeoUpdate(true);
liveOn("switch on");
restAre(true, "switch on");

for (const id of LEO_LIVE) setLeoFeature(id, false);
liveOn("listed in off");
restAre(true, "listed in off");

// An old career's save carrying {on:false}: live parts on, the setting kept.
adoptLeoUpdate({ on: false, off: ["weather", "bugFixes"], at: 5 });
liveOn("old save, on:false");
restAre(false, "old save, on:false");
check(JSON.stringify(leoUpdateLocal()) === JSON.stringify({ on: false, off: ["weather", "bugFixes"], at: 5 }), "the save's setting is kept as it was");

store.set(LEO_UPDATE_KEY, "not json");
liveOn("broken setting");
restAre(false, "broken setting");

if (problems.length) { console.error(problems.join("\n")); console.error(`leoLive: ${problems.length} of ${checks} checks FAILED`); process.exit(1); }
console.log(`leoLive: all ${checks} checks passed`);
