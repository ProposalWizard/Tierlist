/**
 * THE OPENINGS YOU UNLOCK (card B2; lib/star/loading/openings.ts, components/star/loading/BootScreen.tsx).
 *   npx tsx tests/star/openings.mts
 * Everyone starts with Icon; your first trophy unlocks Trophy lift, the Golden Ball unlocks Trophy roar; a career
 * already played counts at once; a locked one can never play; and the little script that runs before the page is
 * drawn always agrees with the game.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
const O = await import("../../lib/star/loading/openings");
const { LOAD_VARIANTS, firstLoadImages, firstLoadPool } = await import("../../lib/star/loading/pick");
const { goldenBalls } = await import("../../lib/star/menu/mainMenu");
const { sampleMenuCareer } = await import("../../lib/star/menu/sampleCareers");

const problems: string[] = [];
const check = (ok: unknown, what: string) => { if (!ok) problems.push(what); };
const root = path.resolve(import.meta.dirname, "../..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");

// ── the three, and what each needs ──
check(O.OPENINGS.map((o) => o.name).join() === "Icon,Trophy lift,Trophy roar", "the three openings");
check(O.OPENINGS.every((o) => LOAD_VARIANTS["first-load"].some((v) => v.id === o.id)), "each is an opening the game can draw");
check(firstLoadPool()[0].id === O.FIRST_OPENING, "everyone starts with the icon");
check(O.openingsEarned({ trophies: 0, goldenBalls: 0 }).length === 0, "nothing won, nothing unlocked");
check(O.openingsEarned({ trophies: 1, goldenBalls: 0 }).join() === "boot-trophy-lift", "a first trophy: Trophy lift");
check(O.openingsEarned({ trophies: 0, goldenBalls: 1 }).join() === "boot-trophy-roar", "the Golden Ball: Trophy roar");

// ── an old save that has won both: unlocked the moment it is opened, told once each, still playing Icon until picked ──
const of = (id: "nonleague" | "championship" | "legend") => { const c = sampleMenuCareer(id)!; return { trophies: c.trophies.length, goldenBalls: goldenBalls(c) }; };
check(O.currentOpening() === O.FIRST_OPENING, "a new phone plays Icon");
O.noteOpenings(of("nonleague"));
check(!store.has(O.OPENING_KEY), "a career with nothing won writes nothing");
O.pickOpening("boot-trophy-roar");
check(O.currentOpening() === O.FIRST_OPENING, "a locked opening cannot be picked");
O.noteOpenings(of("legend"));
const got = () => O.readOpenings(store.get(O.OPENING_KEY) ?? null);
check(got().got.join() === "boot-trophy-lift,boot-trophy-roar", `an old legend's save unlocks both at once (${got().got})`);
check(O.currentOpening() === O.FIRST_OPENING, "unlocking changes nothing by itself");
check(O.openingNews(got()) === "boot-trophy-lift", "the first one is told first");
O.openingTold("boot-trophy-lift");
check(O.openingNews(got()) === "boot-trophy-roar", "then the next");
O.openingTold("boot-trophy-roar");
O.noteOpenings(of("legend"), of("championship"));
check(O.openingNews(got()) === null && got().got.length === 2, "told once: opening the save again says nothing");
O.pickOpening("boot-trophy-roar");
check(O.currentOpening() === "boot-trophy-roar" && got().pick === "boot-trophy-roar", "your pick plays from now on");
O.noteOpenings(of("nonleague"));
check(O.currentOpening() === "boot-trophy-roar", "a new career never takes a reward away");

// ── the script in the page agrees with the game, whatever is stored ──
const played = (raw: string | null) => {
  let set = "";
  vm.runInNewContext(O.openingScript, { document: { currentScript: { parentNode: { setAttribute: (_: string, v: string) => { set = v; } } } }, localStorage: { getItem: () => raw }, JSON, Array });
  return set;
};
for (const raw of [null, "", "{", "null", "[]", "7", '{"pick":"boot-trophy-lift"}', '{"pick":"boot-trophy-lift","got":["boot-trophy-lift"]}', '{"pick":"boot-trophy-roar","got":["boot-trophy-lift"]}', '{"pick":"nope","got":["nope"]}', '{"pick":"boot-icon-motion","got":[]}', '{"pick":"boot-trophy-roar","got":"boot-trophy-roar"}', store.get(O.OPENING_KEY)!]) {
  check(played(raw) === O.openingToPlay(O.readOpenings(raw)), `stored ${raw}: the page draws ${played(raw)}, the game says ${O.openingToPlay(O.readOpenings(raw))}`);
}

// ── your club's colour, for the shirt and the ribbons: kept beside the choice, only ever a colour, and the script agrees ──
{
  const worn = (kit: string | null) => {
    let k = "";
    vm.runInNewContext(O.openingScript, { document: { currentScript: { parentNode: { setAttribute: () => {}, style: { setProperty: (_: string, v: string) => { k = v; } } } } }, localStorage: { getItem: (n: string) => (n === O.OPENING_KIT_KEY ? kit : null) }, JSON, Array });
    return k;
  };
  check(O.openingKit() === null && worn(null) === "", "no career yet: the pictures' own white");
  O.noteOpeningKit(null); O.noteOpeningKit("red"); O.noteOpeningKit("#fff;background:url(x)");
  check(!store.has(O.OPENING_KIT_KEY), "only a colour is ever kept");
  O.noteOpeningKit("#d71920");
  check(O.openingKit() === "#d71920" && worn("#d71920") === "#d71920", "your club's shirt");
  for (const bad of ["red", "#d7192", "#d71920;x", ""]) { store.set(O.OPENING_KIT_KEY, bad); check(O.openingKit() === null && worn(bad) === "", `a broken note (${bad}): white`); }
  check(/noteOpeningKit\(homeShirt\)/.test(read("app/star-dev/page.tsx")), "the open career writes it down");
}

// ── the pictures of the two you win: about the weight of the icon's, and only fetched for the one on show ──
const kb = (f: string) => fs.statSync(path.join(root, "public", f)).size / 1024;
for (const v of LOAD_VARIANTS["first-load"].filter((x) => x.look === "trophy")) {
  const all = firstLoadImages(v);
  for (const f of all) check(fs.existsSync(path.join(root, "public", f)), `${f} missing (scripts/loading-stills/intro-openings.py)`);
  const sum = all.reduce((n, f) => n + kb(f), 0);
  check(sum > 60 && sum <= 150, `${v.id}: its pictures are ${Math.round(sum)} KB together (150 at most, like the icon's)`);
  check(!all.some((f) => read("components/star/loading/TrophyMotion.tsx").includes(` src="${f}"`)), "no picture asked for before it is known which one plays");
}
const motion = read("components/star/loading/TrophyMotion.tsx"), css = read("components/star/loading/trophies.css"), page = read("app/star-dev/page.tsx"), settings = read("components/star/settings/SettingsHome.tsx");
check(!/<img src=/.test(motion) && /<img data-src=/.test(motion), "their pictures carry data-src: only the opening on show is downloaded");
{ // the page's own script: wakes the one on show, leaves the other alone
  const script = /const wakeScript = `([^`]+)`/.exec(motion)?.[1] ?? "";
  const wake = async (shown: string, me: string) => {
    const imgs = [1, 2, 3].map((n) => ({ src: "", getAttribute: () => `pic-${n}`, decode: () => Promise.resolve() }));
    const at: Record<string, string> = { "data-v": me };
    let up = 0;
    const r = { parentNode: { getAttribute: () => shown }, getAttribute: (k: string) => at[k], hasAttribute: (k: string) => k in at, setAttribute: (k: string, v: string) => { at[k] = v; }, querySelectorAll: () => imgs };
    vm.runInNewContext(script, { document: { currentScript: { parentNode: r } }, window: { __kibIntroUp: () => { up++; } }, setTimeout: () => 0, Promise });
    await new Promise((f) => setTimeout(f, 5));
    return { fetched: imgs.filter((i) => i.src).length, ready: "data-ready" in at, up };
  };
  const on = await wake("boot-trophy-lift", "boot-trophy-lift"), off = await wake("boot-icon-motion", "boot-trophy-lift");
  check(on.fetched === 3 && on.ready, "the opening on show gets its pictures, then its lights");
  check(off.fetched === 0 && !off.ready && off.up === 0, "one that is not on show downloads nothing");
}
// framing: the man is sized by the height of the screen alone and stands in the middle, so a phone and a computer both
// see all of him (his head was once cut off on a computer)
check(/--h: calc\(var\(--vh\) \* \.95\)/.test(css) && /\.lc-mo-hero \{[^}]*width: var\(--h\); height: var\(--h\); left: calc\(50% - var\(--h\) \/ 2\)/.test(css), "all of him in the picture on any screen");
check(/prefers-reduced-motion: reduce\) \{\s*\.lc-mo \*[^}]*animation-delay: 0s !important/.test(css), "less motion: the last picture straight away");
check(/<OpeningPicker \/>/.test(settings), "Settings has the picker");
check(/opening: onHomePage && waits && openingNews\(openings\)/.test(page) && /<OpeningUnlocked /.test(page), "Home says so once, in its turn");

if (problems.length) { console.error(`openings: ${problems.length} problem(s)\n  ` + problems.join("\n  ")); process.exit(1); }
console.log("openings: ok");
