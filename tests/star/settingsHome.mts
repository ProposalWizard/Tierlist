/**
 * SETTINGS (card C4; Harry, 29 Dec 2026: "settings needs a complete overhaul anyway").
 *
 *  1. Every row the old Settings had (all three tabs) has a home, and that home is on a page you can get to.
 *  2. Every switch, choice and slider reads what the old Settings saved, saves what you pick, and what it saved is what
 *     the game reads. Turning one never moves another.
 *  3. Test switches are on Team tools only: no player page names one, and Team tools shows only to testers and admins.
 *  4. Every row in the lists is really drawn, and every page has a title.
 *  5. The look he picked (30 Dec 2026: "use picture tiles but for the account and saves screen use 'your ground' version"):
 *     Account and saves is Your ground, every other page is Picture tiles, and all three ways in open this page.
 *     Delete my account is not in the game.
 */
import { existsSync, readFileSync } from "node:fs";

const store = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
} as Storage;
Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { localStorage, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), location: { search: "", pathname: "/star-dev" } }) });

const { DEVICE, TEST_ROWS, testSwitchesMoved, testSwitchesBack, cameraMoved, resetCamera } = await import("../../lib/star/settings/device");
const { ON_PAGE, IN_MATCH, OLD_ROWS, PAGE_TITLE } = await import("../../lib/star/settings/pages");
const { lookOf, DELETE_ACCOUNT_READY } = await import("../../lib/star/settings/look");
const { LOOK_ROWS, setLookRow } = await import("../../lib/star/lookRows");
const { TEXTURE_PACKS } = await import("../../lib/star/style3d/texturePack");

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const src = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const rows = src("components/star/settings/rows.tsx"), home = src("components/star/settings/SettingsHome.tsx"), inCareer = src("components/star/SettingsScreen.tsx");

// ── 1. every old row has a home ──
const onPlayerPages = new Set<string>(Object.values(ON_PAGE).flat());
check(OLD_ROWS.length >= 50, `the list of old rows shrank to ${OLD_ROWS.length}`);
for (const r of OLD_ROWS) {
  if (r.now !== "team") check(onPlayerPages.has(r.now), `"${r.was}" (${r.asked}) went to ${r.now}, which is on no page`);
  check(!(r.who === "team" && r.now !== "team" && r.now !== "careers"), `"${r.was}" was for the team and is now on a player's page`);
}
// every test switch the game has is on Team tools
for (const id of Object.keys(LOOK_ROWS)) check(id === "skin" || TEST_ROWS.includes(id as never), `the ${id} switch is on no page`);
check(src("components/star/UpdatesPanel.tsx").includes("LeoUpdateCard"), "Leo's update card left the Updates panel, which is all Team tools shows of it");
for (const part of ["<SpeedReadoutRow", 'label="Transition clips"', "<UpdatesPanel"]) check(inCareer.slice(inCareer.indexOf("export function TeamTools"), inCareer.indexOf("function DevTools")).includes(part), `Team tools lost ${part}`);
check(/<TeamTools><DevTools \{\.\.\.p\} \/><\/TeamTools>/.test(inCareer), "Team tools lost the developer tools");

// ── 2. what was saved is what you see, and what you pick is saved ──
const KEYS: Partial<Record<keyof typeof DEVICE, { key: string; saved: string; reads: unknown }>> = {
  sound: { key: "star-sfx-on", saved: "off", reads: false },
  vibration: { key: "kib-vibration", saved: "off", reads: false },
  match3d: { key: "star-look-match-3d", saved: "off", reads: false },
  quality3d: { key: "star-3d-quality", saved: "low", reads: "low" },
  afterPass: { key: "star-after-pass", saved: "stick", reads: "stick" },
};
for (const [id, k] of Object.entries(KEYS)) {
  store.set(k!.key, k!.saved);
  const got = DEVICE[id as keyof typeof DEVICE].get();
  check(got === k!.reads, `${id}: an old phone's saved "${k!.saved}" reads ${JSON.stringify(got)}`);
}
store.clear();
/** Where the game has always kept each one. A changed name here would lose what people saved. */
const STORED: Record<keyof typeof DEVICE, string> = {
  sound: "star-sfx-on", music: "star-game-music", vibration: "kib-vibration", match3d: "star-look-match-3d", names: "star-face-style", skipLineup: "star-skip-lineup",
  afterPass: "star-after-pass", camDistance: "star-3d-cam-zoom", camHeight: "star-3d-cam-height-test", simple: "kib-simple-mode", quality3d: "star-3d-quality", skin: "star-ui-skin", texture: "star-3d-texture-pack",
};
type Any = { kind: string; get: () => unknown; set: (v: unknown) => void; options?: readonly (readonly [string, string])[]; min?: number; max?: number };
const all = Object.entries(DEVICE) as unknown as [string, Any][];
let writes = 0;
for (const [id, d] of all) {
  const others = () => JSON.stringify(all.filter(([o]) => o !== id).map(([o, x]) => [o, x.get()]));
  const values = d.kind === "switch" ? [true, false, true] : d.kind === "slider" ? [d.min!, d.max!, (d.min! + d.max!) / 2] : id === "texture" ? [...TEXTURE_PACKS] : d.options!.map(([v]) => v);
  check(values.length > 1, `${id} has nothing to choose from`);
  const before = others(), had = new Set(store.keys());
  for (const v of values) {
    d.set(v); writes++;
    const got = d.get();
    check(typeof v === "number" ? Math.abs((got as number) - v) < 0.06 : got === v, `${id}: set ${v}, read ${got}`);
  }
  const fresh = [...store.keys()].filter((k) => !had.has(k));
  check(fresh.join() === STORED[id as keyof typeof DEVICE], `${id}: saved under ${fresh.join() || "nothing"}, the game keeps it under ${STORED[id as keyof typeof DEVICE]}`);
  check(others() === before, `${id}: changing it changed another setting`);
}
DEVICE.camDistance.set(DEVICE.camDistance.max); check(cameraMoved(), "a moved camera must offer Reset camera");
resetCamera(); check(!cameraMoved(), "Reset camera did not put it back");

// ── 3. test switches ──
for (const id of TEST_ROWS) check(!onPlayerPages.has(id), `the ${id} test switch is on a player's page`);
const moved = TEST_ROWS.find((id) => id !== "ui")!;
check(!testSwitchesMoved(), "a new phone must have no test switch moved");
setLookRow(moved, LOOK_ROWS[moved].standard === "new" ? "old" : "new");
check(testSwitchesMoved(), `${moved} was turned and Match does not offer the way back`);
testSwitchesBack(); check(!testSwitchesMoved(), "the way back left a test switch on");
for (const f of ["components/star/SettingsScreen.tsx", "components/star/GlobalSettingsScreen.tsx"]) check(/team=\{isTester \? <TeamTools/.test(src(f)), `${f}: Team tools must be for testers and admins only`);
check(/teamTools: \(c\) => \(c\.slots\?\.team \?/.test(rows), "the Team tools button must show only when there is a team page");

// ── 4. everything on a page is drawn ──
for (const id of [...onPlayerPages, ...IN_MATCH]) check(id in DEVICE || new RegExp(`\\n  ${id}: \\(`).test(rows), `${id} is on a page but nothing draws it`);
for (const id of Object.keys(DEVICE)) check(onPlayerPages.has(id) || id === "texture", `${id} is a setting with no page`);
check(rows.includes("DEVICE") && home.includes('if (page === "packs") return <Packs />'), "the texture packs have no page");
for (const p of Object.keys(PAGE_TITLE)) check(p === "first" || home.includes(`page === "${p}"`), `the page ${p} is never drawn`);
for (const pic of ["match", "graphics", "help"]) check(existsSync(new URL(`../../public/star/settings/${pic}.webp`, import.meta.url)), `the ${pic} picture is missing`);

// ── 5. the look he picked, everywhere Settings opens ──
const css = src("components/star/settings/settings.css");
for (const p of Object.keys(PAGE_TITLE) as (keyof typeof PAGE_TITLE)[]) {
  const saves = p === "account" || p === "code" || p === "delete";
  check(lookOf(p) === (saves ? "ground" : "pictures"), `the ${p} page has the ${lookOf(p)} look`);
}
check(home.includes('"data-look": lookOf(page)') && home.includes('lookOf(page) === "pictures" && <div className="kst-banner">'), "the page does not take its look from lookOf");
check(/<Backdrop career/.test(home) && !/&& <Backdrop/.test(home), "the ground must be there before Account and saves opens, or it flashes");
check(css.includes('[data-look="pictures"]') && css.includes('[data-look="ground"]') && !/colours/.test(css + home + rows), "a look he did not pick is still in the code");
check(/<SettingsInGame place="career"/.test(inCareer) && /<SettingsInGame place="title"/.test(src("components/star/GlobalSettingsScreen.tsx")) && /<SettingsHome place="match"/.test(src("components/star/Match3DLayer.tsx")), "one of the three ways into Settings opens something else");
check(home.includes('data-fs-toggle={id === "fullScreen"'), "the full screen switch must be left alone by the tap that brings full screen back (ImmersiveToggle)");
check(!DELETE_ACCOUNT_READY && !/fetch\(|supabase/i.test(src("components/star/settings/DeleteAccount.tsx")), "Delete my account must do nothing yet, and stay out of the game");

if (problems.length) { console.error(`settingsHome: ${problems.length} PROBLEMS\n- ${problems.join("\n- ")}`); process.exit(1); }
console.log(`settingsHome: ${OLD_ROWS.length} old rows all have a home; ${all.length} settings read, save and keep apart (${writes} changes); ${TEST_ROWS.length} test switches on Team tools only.`);
