/**
 * The admins' test career (lib/star/testCareer.ts, Harry 28 Nov 2026: "a test account … that always has
 * everything unlocked"). Checks: everything is open, it stays open after a save/load, it lives in its own
 * slot and never touches a real save, the OFF-for-players switches read ON only while it is on screen,
 * and an old save loads unchanged.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(),
};
// the flags read the address bar; a bare window with no query
(globalThis as { window?: unknown }).window = { location: { search: "" } };
let fetched = 0;
(globalThis as { fetch?: unknown }).fetch = async () => { fetched++; return { ok: false, json: async () => null }; };

const T = await import("../../lib/star/testCareer");
const S = await import("../../lib/star/storage");
const { makeInitialCareer } = await import("../../lib/star/careerFlow");
const { isOpen, appInstalled, APP_STORE } = await import("../../lib/star/unlocks");
const { placesOpen, PLACES } = await import("../../lib/star/places/placeList");
const { homeTierOf } = await import("../../lib/star/home3d/homes");
const { gardenLevelOf, gardenProgress, GARDEN_MAX_LEVEL } = await import("../../lib/star/gardenLevels");
const { driveToTrainingOn } = await import("../../lib/star/drive3d/careerFlag");
const { gardenLevelsOn } = await import("../../lib/star/garden3d/levelsFlag");
const { transitionsOn } = await import("../../lib/star/transitions/flag");
const { lifeInCareer } = await import("../../lib/star/life/flag");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs");
import type { StarPlayer } from "../../lib/star/types";

// ── a new test career: everything open ──
const t = T.newTestCareer();
check(t.testCareer === true, "marked as the test career");
check(t.unlocks === undefined, "no unlock chain: every feature open");
for (const f of ["league", "stats", "play", "shop", "achievements", "relations", "phone", "sponsors", "training"] as const) check(isOpen(t, f), `feature open: ${f}`);
for (const a of APP_STORE) check(appInstalled(t, a.id), `app installed: ${a.id}`);
const exists = PLACES.filter((p) => p.exists).map((p) => p.id);
check(placesOpen(t).length === exists.length, `every 3D place enterable (${placesOpen(t).join(",")})`);
check(homeTierOf(t.ownedItems) === "estate", `top house level (${homeTierOf(t.ownedItems)})`);
check(t.ownedItems.some((i) => i.category === "vehicle"), "owns a car");
check(gardenLevelOf(gardenProgress(t).xp).level === GARDEN_MAX_LEVEL, "top garden level");
check(!!t.horse, "owns a horse");
check(t.money >= T.TEST_MONEY && (t.coins ?? 0) >= T.TEST_COINS, "money and coins");
check((t.starPassClaimed ?? []).length > 0 && (t.ownedRewards ?? []).length > 0, "Star Pass cards claimed");
check((t.ownedAccessories ?? []).length > 0 && (t.ownedAnimations ?? []).length > 0, "every accessory and run-up");
check(JSON.stringify(T.everythingUnlocked(t)) === JSON.stringify(t), "running it twice changes nothing");

// ── its own slot: save, reload, never in the cloud ──
const ACC = "admin-1";
const p = (n: string) => ({ firstName: n, lastName: "Real", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2027, skinTone: "light", clubBadge: null } as StarPlayer);
const real = makeInitialCareer(p("Real"), [...PREMIER_LEAGUE_CLUBS], "premier");
S.saveCareer(real, S.slotScope(ACC, 1));
const realBefore = store.get(`star-career-v2::${ACC}`);
S.saveCareer(t, S.slotScope(ACC, T.TEST_SLOT));
check(store.get(`star-career-v2::${ACC}`) === realBefore, "the test career never touches slot 1");
check(S.listSaveSlots(ACC).every((s) => s.slot <= S.MAX_SAVE_SLOTS), "the test slot is not one of the three saves");
check(S.listSaveSlots(ACC)[0].playerName === "Real Real", "slot 1 still the real career");
S.saveActiveSlot(ACC, T.TEST_SLOT);
check(S.loadActiveSlot(ACC) === T.TEST_SLOT, "the test slot is remembered across a reload");
S.saveActiveSlot(ACC, 7);
check(S.loadActiveSlot(ACC) === 1, "any other out-of-range slot still falls back to 1");
const back = S.loadCareer(S.slotScope(ACC, T.TEST_SLOT));
check(!!back && back.testCareer === true, "the test career loads back");
// something closed again (as a later feature might) is re-opened on load
const reopened = T.everythingUnlocked({ ...back!, unlocks: { open: ["league"], seen: [], drills: 0, pointsAtStart: 0, apps: [] }, money: 5 });
check(reopened.unlocks === undefined && reopened.money >= T.TEST_MONEY, "re-applied on load: locks and money put back");
fetched = 0;
await S.saveCareerToCloud(t, T.TEST_SLOT, { scope: S.slotScope(ACC, T.TEST_SLOT) });
check((await S.loadCareerFromCloud(T.TEST_SLOT)) === null, "never read from the cloud");
await S.clearCareerFromCloud(T.TEST_SLOT);
check(fetched === 0, `never sent to the cloud (${fetched} calls)`);

// ── signed out, opening it for the first time leaves Save 1 alone and starts its own player (card D11) ──
store.clear();
S.saveCareer(real, S.slotScope(S.ANON_SCOPE, 1));
const anonBefore = store.get(`star-career-v2::${S.ANON_SCOPE}`);
const opened = await S.reconcileCareerLoad(S.ANON_SCOPE, T.TEST_SLOT);
check(opened.kind === "career" && opened.career === null, "signed out: the test slot opens empty, not as Save 1");
const own = T.everythingUnlocked((opened.kind === "career" ? opened.career : null) ?? T.newTestCareer());
check(`${own.player.firstName} ${own.player.lastName}` === "Test Career", "it is its own player, Test Career");
check(store.get(`star-career-v2::${S.ANON_SCOPE}`) === anonBefore, "Save 1 is untouched by opening it");
S.saveCareer(real, S.slotScope(ACC, 1));

// ── the door: only an admin ever lands in it (Harry, 28 Dec 2026: "test career shouldn't even show for others") ──
{
  const { openingSlot } = await import("../../lib/star/testCareerDoor");
  const says = (admin: boolean, sure = true) => async () => ({ admin, sure });
  S.saveActiveSlot("p-1", T.TEST_SLOT);
  check((await openingSlot("p-1", says(true))) === T.TEST_SLOT, "an admin comes back into the test career");
  check((await openingSlot("p-1", says(false, false))) === 1 && S.loadActiveSlot("p-1") === T.TEST_SLOT, "no signal to ask: Save 1, and it is still remembered");
  check((await openingSlot("p-1", says(false))) === 1 && S.loadActiveSlot("p-1") === 1, "not an admin: Save 1, and the memory is put right");
  S.saveActiveSlot("p-1", 2);
  let asked = 0;
  check((await openingSlot("p-1", async () => { asked++; return { admin: false, sure: true }; })) === 2 && asked === 0, "an ordinary save opens as before, nobody is asked");
  const { readFileSync } = await import("node:fs");
  const read = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  for (const f of ["app/star-dev/page.tsx", "components/star/legacy/LegacyStarDevPage.tsx"]) {
    check(!/\bloadActiveSlot\(/.test(read(f)) && (read(f).match(/await openingSlot\(/g) ?? []).length === 2, `${f}: both starts ask the door`);
    check(/showPlayArea=\{everyoneIsTeam\(\)\}/.test(read(f)), `${f}: the Play Area link is for the team's own copies`);
  }
  check(/const admin = useIsAdmin\(\);\s*if \(!admin\) return null;/.test(read("components/star/TestCareerCard.tsx")), "its card draws nothing for anyone but an admin");
  check(/team=\{isTester \? <TeamTools><DevTools/.test(read("components/star/SettingsScreen.tsx")) && /team=\{isTester \? <TeamTools/.test(read("components/star/GlobalSettingsScreen.tsx")), "Settings' developer tools (Team tools): testers and admins only");
  // who counts as the team, in each kind of build (read at build time, so each is loaded fresh)
  const kinds: [string, Record<string, string>, boolean][] = [
    ["the live site", { NODE_ENV: "production" }, false],
    ["the live site with the test flag left on by mistake", { NODE_ENV: "production", NEXT_PUBLIC_STAR_OFFLINE_DEV: "1", NEXT_PUBLIC_KIB_LIVE_SITE: "1" }, false],
    ["the phone app", { NODE_ENV: "production", NEXT_PUBLIC_KIB_APP: "1" }, false],
    ["the phone app's robot test build", { NODE_ENV: "production", NEXT_PUBLIC_KIB_APP: "1", NEXT_PUBLIC_STAR_OFFLINE_DEV: "1" }, false],
    ["a developer's copy", { NODE_ENV: "development" }, true],
  ];
  const { execFileSync } = await import("node:child_process");
  const root = new URL("../..", import.meta.url).pathname;
  for (const [name, env, want] of kinds) {
    const base = { ...process.env }; for (const k of ["NEXT_PUBLIC_STAR_OFFLINE_DEV", "NEXT_PUBLIC_KIB_LIVE_SITE", "NEXT_PUBLIC_KIB_APP"]) delete base[k];
    const out = execFileSync("npx", ["tsx", "-e", 'import("./lib/star/devMode").then((m) => console.log((m.everyoneIsTeam ?? m.default.everyoneIsTeam)()))'], { cwd: root, env: { ...base, ...env } as NodeJS.ProcessEnv }).toString().trim();
    check(out === String(want), `${name}: everyone is team = ${want} (said ${out})`);
  }
  check(/VERCEL_ENV === "production" \? "1" : ""/.test(read("next.config.mjs")), "the live site is marked by Vercel's own word");
  check(/NEXT_PUBLIC_STAR_OFFLINE_DEV: TEST \? "1" : "0"/.test(read("mobile/scripts/build-www.mjs")), "an app for players is always built with the test helpers off");
}

// ── the switches: OFF for real players, ON only while the test career is on screen ──
T.setTestCareerOn(false);
check(!driveToTrainingOn() && !gardenLevelsOn() && !transitionsOn() && !lifeInCareer(), "real career: drive, garden levels, transitions, stories all OFF");
T.setTestCareerOn(true);
check(driveToTrainingOn() && gardenLevelsOn() && transitionsOn() && lifeInCareer(), "test career: all ON");
T.setTestCareerOn(false);
check(!driveToTrainingOn() && !lifeInCareer(), "back to a real career: OFF again");
check(!T.isTestCareer(real), "a real career is never the test career");

// ── an old save loads unchanged ──
const oldStore = S.loadCareer(S.slotScope(ACC, 1))!;
check(oldStore.testCareer === undefined && oldStore.unlocks !== undefined, "a real save keeps its unlock chain and has no test mark");

if (problems.length) { console.error(`testCareer: ${problems.length} problem(s)`); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("testCareer: all held");
