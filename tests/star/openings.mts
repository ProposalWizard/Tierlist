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

// ── its pictures: a tall one for a phone and a wide one for a computer, each small ──
for (const v of LOAD_VARIANTS["first-load"].filter((x) => x.look === "trophy")) for (const src of firstLoadImages(v)) for (const f of [src, src.replace(".webp", "-wide.webp")]) {
  const p = path.join(root, "public", f);
  check(fs.existsSync(p), `${f} missing (scripts/loading-stills/intro-trophy.mjs)`);
  if (fs.existsSync(p)) check(fs.statSync(p).size < 150_000, `${f} is ${Math.round(fs.statSync(p).size / 1024)} KB`);
}
const css = read("components/star/loading/curtain.css"), page = read("app/star-dev/page.tsx"), settings = read("components/star/DeviceSettings.tsx");
check(/min-aspect-ratio: 1\/1\) \{ \.lc-tr-bg \{ background-image: var\(--wide\)/.test(css), "a computer gets the wide pictures (his head was cut off)");
check(/<OpeningPicker \/>/.test(settings), "Settings has the picker");
check(/opening: onHomePage && waits && openingNews\(openings\)/.test(page) && /<OpeningUnlocked /.test(page), "Home says so once, in its turn");

if (problems.length) { console.error(`openings: ${problems.length} problem(s)\n  ` + problems.join("\n  ")); process.exit(1); }
console.log("openings: ok");
