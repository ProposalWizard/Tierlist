/**
 * KEY ITEMS (job S, 28 Nov 2026; lib/star/life/keyItems.ts).
 *
 *  1. The registry: every key item (kind "key") has a row in KEY_ITEMS that opens a real unlock.
 *  2. The pocket: a key given by a story is stamped (week, club, giver), kept for good, never trimmed.
 *  3. keyReady waits for its condition: a season on, the same club, the giver still in your life.
 *  4. Using a key opens its thing once and marks it used; the key stays in the pocket.
 *  5. End to end: On commentary's last day gives the brass key; a season on "The old club room" can start;
 *     "Show him the key" opens the room (old-club-room), and the reply only shows while you hold it.
 *  6. The checker fails a key nothing uses, a key no story gives, and a story that uses a key it never checks.
 *  7. Old saves: a key with no stamp reads as given at week 0, anywhere, by nobody.
 *
 *   npx tsx tests/star/lifeKeys.mts
 */
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0 } as Storage;

const A = await import("../../lib/star/life/arcs.ts");
const UL = await import("../../lib/star/life/unlocks.ts");
const K = await import("../../lib/star/life/keyItems.ts");
const { holds } = await import("../../lib/star/life/cond.ts");
const { ctxFor, factsOf } = await import("../../lib/star/life/facts.ts");
const { freshLife, lifeWeek, meet, ROLE_ID } = await import("../../lib/star/life/people.ts");
const BOOK = await import("../../lib/star/life/arcBook.ts");
const { keyItemProblems } = await import("../../lib/star/life/validateArcs.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs.ts");
const { STORY_PLACES } = await import("../../lib/star/world3d/storyPlaces/plan.ts");
const { momentById, momentProblems } = await import("../../lib/star/world3d/storyStage.ts");
const { placeFor } = await import("../../lib/star/life/places.ts");
import type { CareerState, StarPlayer } from "../../lib/star/types";
import type { LifeArc } from "../../lib/star/life/types";

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) { fails++; console.log("FAIL", msg); } else if (process.env.V) console.log("ok  ", msg); };

function career(club = "Sunderland"): CareerState {
  const player = { firstName: "Sam", lastName: "Carter", age: 24, skinTone: "light", club, clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as StarPlayer;
  const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
  return { ...c, season: 3, week: 10, energy: 80, weekActions: 3, money: 50_000, life: c.life ?? freshLife() };
}
const on = (c: CareerState, cond: string) => holds(cond, ctxFor(c, c.life!, {}, factsOf(c)));
const give = (c: CareerState, id: string, giver: string): CareerState => {
  const life = JSON.parse(JSON.stringify(c.life));
  meet(life, giver, lifeWeek(c));
  const added = UL.grantUnlocks(life, [id]);
  K.stampKeys(life, added, { week: lifeWeek(c), club: UL.clubSlug(c.player.club), giver });
  return { ...c, life };
};

// ── 1. The registry ──
{
  const keys = UL.UNLOCKS.filter((u) => u.kind === "key");
  check(keys.length >= 3, `at least 3 key items (${keys.length})`);
  for (const u of keys) {
    const k = K.KEY_BY_ID.get(u.id);
    check(!!k, `${u.id} has a KEY_ITEMS row`);
    check(!!k && !!UL.UNLOCK_BY_ID.get(k.opens) && UL.UNLOCK_BY_ID.get(k.opens)!.kind !== "key", `${u.id} opens a real unlock (${k?.opens})`);
    check(!!UL.ITEM_WORDS[u.id], `${u.id} has its card words`);
    check(!!k && k.hint.length > 20 && !k.hint.toLowerCase().includes(UL.UNLOCK_BY_ID.get(k.opens)!.name.toLowerCase()), `${u.id}'s hint does not name what it opens`);
  }
  check(new Set(UL.UNLOCKS.map((u) => u.code)).size === UL.UNLOCKS.length, "every unlock code is unique");
  for (const p of ["old-club-room", "legends-lounge"] as const) check(STORY_PLACES[p]?.unlock === p, `${p} is a story place opened by its unlock`);
  for (const m of ["the-key-turns", "the-watch-at-the-door"]) { const mm = momentById(m); check(!!mm && momentProblems(mm, Object.keys(STORY_PLACES[mm.place].spots)).length === 0, `moment ${m} is clean`); }
  check(placeFor("club:old-club-room").def.area?.kind === "story" && placeFor("stadium:lounge").def.kind === "legends-lounge", "the place words reach the new rooms in 3D");
}

// ── 2-4. The pocket, the wait, the use ──
{
  let c = career();
  c = give(c, "item-brass-key", ROLE_ID.legend);
  const now = lifeWeek(c), club = UL.clubSlug(c.player.club);
  const st = K.stampsOf(c.life).get("item-brass-key");
  check(!!st && st.week === now && st.club === "sunderland" && st.giver === ROLE_ID.legend && !st.used, "the brass key is stamped: week, club, giver");
  check(on(c, "has(item-brass-key)"), "has(item-brass-key) reads it");
  check(!on(c, "keyReady(item-brass-key)"), "not ready the same season");
  check(K.pocketOf(c.life, now, club)[0]?.state === "waiting", "the pocket says it is waiting");
  const later = { ...c, season: c.season + 1 };
  check(on(later, "keyReady(item-brass-key)"), "ready a season on, at the same club, the legend remembered");
  check(!on({ ...later, player: { ...later.player, club: "Arsenal" } }, "keyReady(item-brass-key)"), "not ready at another club");
  const forgot = JSON.parse(JSON.stringify(later.life)); delete forgot.people[ROLE_ID.legend];
  check(!on({ ...later, life: forgot }, "keyReady(item-brass-key)"), "not ready once the legend is forgotten");
  const life = JSON.parse(JSON.stringify(later.life));
  const opened = K.turnKey(life, "item-brass-key", { now: lifeWeek(later), club });
  check(opened?.id === "old-club-room" && UL.unlocksOf(life).has("old-club-room"), "using it opens the old club room");
  check(!!K.stampsOf(life).get("item-brass-key")?.used && UL.unlocksOf(life).has("item-brass-key"), "the key is marked used and stays in the pocket");
  check(K.turnKey(life, "item-brass-key", { now: lifeWeek(later), club }) === null, "a used key opens nothing twice");
  check(K.pocketOf(life, lifeWeek(later), club)[0]?.state === "used", "the pocket says used");
  // never trimmed: 40 more unlocks later, the key and its stamp are still there
  UL.grantUnlocks(life, UL.UNLOCKS.filter((u) => u.kind !== "key").map((u) => u.id));
  check(UL.unlocksOf(life).has("item-brass-key") && K.stampsOf(life).has("item-brass-key"), "kept for good (never trimmed)");
  check((life.ki ?? "").length < 120, `the pocket is small in the save (${(life.ki ?? "").length} bytes)`);
  // the ball bag: ready only with the garden corner
  let d = give(career(), "item-dens-ball-bag", ROLE_ID.kitman);
  check(!on(d, "keyReady(item-dens-ball-bag)"), "the ball bag waits for the garden corner");
  const dl = JSON.parse(JSON.stringify(d.life)); UL.grantUnlocks(dl, ["hundred-balls-corner"]); d = { ...d, life: dl };
  check(on(d, "keyReady(item-dens-ball-bag)"), "with the corner it is ready");
}

// ── 5. End to end: the story gives it, the sequel opens the room ──
{
  const arc = BOOK.arcById("arc-the-old-club-room");
  check(!!arc, "The old club room is in the book");
  const com = BOOK.arcById("arc-on-commentary")!;
  const gives = com.beats.flatMap((b) => b.event.choices.flatMap((ch) => ch.outcomes)).filter((o) => o.give === "item-brass-key").map((o) => o.arc?.end);
  check(gives.includes("his-last-commentary") && gives.includes("he-changed-his-tune"), "On commentary's last day gives the brass key (two endings)");
  let c = career();
  const f = A.forceBeat(c, "arc-the-old-club-room", "ocr-1-door");
  check(!!f, "the first beat opens");
  if (f) {
    const node = f.live.event.talk!.nodes.a;
    const show = node.replies!.find((r) => r.id === "show")!;
    check(!on(f.career, show.requires![0]), "without the key, \"Show him the key\" is not offered");
    c = give(f.career, "item-brass-key", f.live.cast.legend);
    check(on(c, show.requires![0]), "with the key it is");
    const r = A.playEnding(c, { ...f.live, lastReply: show } as typeof f.live, "opened", { rng: () => 0.5 });
    check(UL.unlocksOf(r.career.life).has("old-club-room"), "showing him the key opens the old club room");
    check(!!K.stampsOf(r.career.life).get("item-brass-key")?.used, "and the key is used");
    check((r.extras.unlocked ?? []).some((u) => u.name === "The old club room"), "the ending card says Unlocked · The old club room");
  }
  // the start: a season after the key, at that club
  const base = career();
  const lb = JSON.parse(JSON.stringify(base.life));
  lb.fin = undefined;
  check(arc!.start!.when!.some((w) => w.includes("keyReady(item-brass-key)")), "the story waits on keyReady(item-brass-key)");
}

// ── 6. The checker ──
{
  check(keyItemProblems(BOOK.ALL_ARCS).length === 0, `the book's key items are clean (${keyItemProblems(BOOK.ALL_ARCS).map((p) => p.problem).join("; ")})`);
  const noOpener = BOOK.ALL_ARCS.filter((a) => a.id !== "arc-the-old-club-room");
  check(keyItemProblems(noOpener).some((p) => p.id === "item-brass-key"), "a key whose story is gone fails (every key must open something)");
  const noGiver = BOOK.ALL_ARCS.map((a) => JSON.parse(JSON.stringify(a)) as LifeArc).map((a) => { for (const b of a.beats) for (const ch of b.event.choices) for (const o of ch.outcomes) if (o.give === "item-stopped-watch") delete o.give; return a; });
  check(keyItemProblems(noGiver).some((p) => p.id === "item-stopped-watch" && /no story gives/.test(p.problem)), "a key no story gives fails");
  const sneaky = BOOK.ALL_ARCS.map((a) => JSON.parse(JSON.stringify(a)) as LifeArc).map((a) => { if (a.id === "arc-the-old-club-room") { a.start!.when = a.start!.when!.filter((w) => !w.includes("item-brass-key")); } if (a.id === "arc-the-old-club-room") for (const b of a.beats) for (const n of Object.values(b.event.talk?.nodes ?? {})) for (const r of n.replies ?? []) delete r.requires; return a; });
  check(keyItemProblems(sneaky).some((p) => /never checks has/.test(p.problem)), "a story that uses a key it never checks fails");
}

// ── 7. Old saves ──
{
  const c = career();
  const life = JSON.parse(JSON.stringify(c.life));
  life.got = ["item:dens-ball-bag"]; // the old word: no stamp, no ul
  const p = K.pocketOf(life, lifeWeek(c), "sunderland");
  check(p.length === 1 && p[0].stamp.week === 0 && p[0].key.id === "item-dens-ball-bag", "an old save's ball bag is in the pocket, stamped week 0");
  check(c.life!.ki === undefined, "a fresh career has no pocket field (old saves load byte for byte)");
}

console.log(fails ? `${fails} FAILED` : "key items: all good");
process.exit(fails ? 1 : 0);
