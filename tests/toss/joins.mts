/** Every way from one world into the next starts and ends where it should, and the locks, saves and order of the levels hold together. */
import assert from "node:assert/strict";
import type { Save } from "../../components/toss/save";
(globalThis as unknown as { __TOSS_GAME: number }).__TOSS_GAME = 1; // the real game's rules, not the test page's
const { drop, JOINS } = await import("../../lib/toss/joins"), { after, LEVELS, WORLDS } = await import("../../lib/toss/worlds"), { easiest, isOpen, locked, loadSave, starsOf, towards } = await import("../../components/toss/save");
for (let i = 0; i < WORLDS.length; i++) { const n = after(i); if (WORLDS[i].secret || !WORLDS[i].levels.length || n < 0) continue; const J = JOINS[WORLDS[i].id], l = WORLDS[n].levels[0], way = J?.into ?? drop(l.ball, l.cam.at), end = way.hops[way.hops.length - 1].to; assert.ok(J, `${WORLDS[i].id}: no way out of it`); assert.ok(Math.hypot(end[0] - l.ball[0], end[2] - l.ball[2]) < 0.02 && Math.abs(end[1] - l.ball[1] - 0.11) < 0.02, `into ${l.id}: the ball lands at ${end}, the level starts at ${l.ball}`); const secs = way.hops.reduce((a, h) => a + h.secs, 0) + (J!.out.drives?.secs ?? J!.out.hops.reduce((a, h) => a + h.secs, 0)); assert.ok(secs < 9.5, `${WORLDS[i].id}: ${secs.toFixed(1)} s is a long film`); }
// ---- the lock
const store = new Map<string, string>(); (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
const save = (stars: Save["stars"], more: Partial<Save> = {}) => ({ ...loadSave(), stars, ...more }), g = WORLDS[0], last = LEVELS.indexOf(g.levels[g.levels.length - 1]), next = LEVELS.indexOf(WORLDS[1].levels[0]), T = true, F = false;
const some = (n: number): Save["stars"] => Object.fromEntries(g.levels.slice(0, -1).map((l) => { const k = Math.min(3, n); n -= k; return [l.id, [k > 0, k > 1, k > 2]]; })) as Save["stars"];
assert.ok(!isOpen(save(some(g.lock! - 1)), last)); assert.ok(locked(save(some(g.lock! - 1)), last)); assert.ok(isOpen(save(some(g.lock!)), last)); assert.equal(towards(save(some(g.lock!)), 0), 1);
const one = Object.fromEntries(g.levels.slice(0, -1).map((l) => [l.id, [T, F, F]])) as Save["stars"], e = easiest(save(one), 0); assert.ok(e >= 0 && e < last && !starsOf(save(one), LEVELS[e].id).every(Boolean), "the button leads to a star that can still be won");
assert.ok(!isOpen(save({ [g.levels[0].id]: [T, T, T] }), 2), "one at a time");
store.set("mind-the-window:v1", JSON.stringify({ v: 1, stars: { [g.levels[0].id]: [T, T, T], [g.levels[1].id]: [T, T, T], [g.levels[2].id]: [T, T, F] } })); assert.deepEqual(loadSave().worlds, [WORLDS[1].id], "a world that was open stays open"); store.clear();
{ // a phone that had everything before the Stadium was built keeps the secret world, and can go on into the Stadium
  const { SECRETS } = await import("../../lib/toss/secrets"), before = LEVELS.filter((l) => l.set !== "stadium" && !WORLDS.find((w) => w.id === l.set)!.secret), all = Object.fromEntries(before.map((l) => [l.id, [T, T, T]])), found = SECRETS.filter((x) => x.world !== "stadium").map((x) => x.id), moon = LEVELS.findIndex((l) => l.set === "moon"), t01 = LEVELS.findIndex((l) => l.id === "t01");
  const put = (s: object) => { store.set("mind-the-window:v1", JSON.stringify({ v: 1, ...s })); const r = loadSave(); store.clear(); return r; };
  for (const worlds of [undefined, ["playground", "street", "rooftops"]]) { const s = put({ stars: all, found, worlds }); assert.ok(isOpen(s, moon), "the secret world stays open"); assert.ok(isOpen(s, t01), "and the Stadium opens"); assert.equal(starsOf(s, "g01").filter(Boolean).length, 3); }
  assert.ok(!isOpen(put({ stars: all, found: found.slice(1), worlds: [] }), moon), "but it was not open yet with one still hidden"); assert.ok(!isOpen(put({ stars: all, found, worlds: [], way: 5 }), moon), "and a phone that starts today has to do the Stadium too");
}
{ // and the same again for a phone that had everything up to the Stadium before the Dam was built
  const { SECRETS } = await import("../../lib/toss/secrets"), all = Object.fromEntries(LEVELS.filter((l) => l.set !== "dam" && l.set !== "moon").map((l) => [l.id, [T, T, T]])), found = SECRETS.filter((x) => x.world !== "dam").map((x) => x.id), moon = LEVELS.findIndex((l) => l.set === "moon"), d01 = LEVELS.findIndex((l) => l.id === "d01");
  const put = (s: object) => { store.set("mind-the-window:v1", JSON.stringify({ v: 1, worlds: [], ...s })); const r = loadSave(); store.clear(); return r; };
  const s = put({ stars: all, found, way: 5 }); assert.ok(isOpen(s, moon), "the Moon stays open when the Dam is new"); assert.ok(isOpen(s, d01), "and the Dam opens"); assert.ok(isOpen(put({ stars: {}, found: [], worlds: ["moon"], way: 5 }), moon), "a Moon written down as open stays open");
  assert.ok(!isOpen(put({ stars: all, found: found.slice(1), way: 5 }), moon), "one still hidden: not yet"); assert.ok(!isOpen(put({ stars: all, found, way: 6 }), moon), "a phone that starts today has to do the Dam too");
}
assert.ok(isOpen(save({ [LEVELS[last].id]: [T, F, F] }), last), "a last level that was landed stays open"); assert.ok(isOpen(save({ [LEVELS[last].id]: [T, F, F] }), next), "landing it opens the next world");
console.log("joins: ok");
