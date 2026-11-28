/**
 * THE LOADING SCREENS (components/star/loading/, Harry 27 Nov 2026).
 *  - every section has several screens, and the pick never repeats the last one
 *  - every backdrop still a screen names is on disk, and small
 *  - the matchday programme is built from the real fixture (no invented words)
 *  - the progress ring never goes backwards and never claims done before the place does
 */
import fs from "node:fs";
import path from "node:path";
import { LOAD_VARIANTS, pickVariant, readLast, writeLast, progressOf, type LoadSection } from "../../lib/star/loading/pick";
import { programmeFor } from "../../lib/star/loading/programme";
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { nextFixtureFor } from "../../lib/star/competitions";
import type { StarPlayer } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const root = path.resolve(new URL(".", import.meta.url).pathname, "../..");

// ── several per section, never twice in a row ──
for (const section of Object.keys(LOAD_VARIANTS) as LoadSection[]) {
  const vs = LOAD_VARIANTS[section];
  check(vs.length >= 2, `${section}: only ${vs.length} screen(s)`);
  let last: string | null = null;
  const seen = new Set<string>();
  for (let i = 0; i < 400; i++) {
    const v = pickVariant(section, last, ((i * 0.6180339887) % 1));
    check(v.id !== last, `${section}: ${v.id} twice in a row`);
    seen.add(v.id);
    last = v.id;
  }
  check(seen.size === vs.length, `${section}: only ${seen.size} of ${vs.length} ever shown`);
  for (const v of vs) {
    if (!v.still) continue;
    const f = path.join(root, "public/star/loading", `${v.still}.webp`);
    check(fs.existsSync(f), `${v.id}: no still ${v.still}.webp (node scripts/loading-stills/shoot.mjs)`);
    if (fs.existsSync(f)) check(fs.statSync(f).size < 90_000, `${v.still}.webp is ${Math.round(fs.statSync(f).size / 1024)} KB (keep it under 90)`);
  }
}
check(pickVariant("garden", null, 1).id !== undefined, "rnd = 1 still picks one");
check(pickVariant("garden", null, NaN).id !== undefined, "a bad rnd still picks one");
check(pickVariant("match", null, 0.5, (v) => v.kind === "tunnel").kind === "tunnel", "only narrows the list");
check(pickVariant("match", "tunnel", 0.5, (v) => v.kind === "tunnel").id === "tunnel", "one allowed: shown even if it was last");
for (const f of ["ball", "boot", "tunnel-1", "tunnel-2"]) check(fs.existsSync(path.join(root, "public/star/loading", `${f}.webp`)), `public/star/loading/${f}.webp missing`);

// ── the memory ──
{
  const a = writeLast(null, "garden", "keepie-garden-day");
  const b = writeLast(a, "match", "tunnel");
  check(readLast(b, "garden") === "keepie-garden-day" && readLast(b, "match") === "tunnel", "memory keeps each section");
  check(readLast("not json", "garden") === null && readLast(writeLast("[1]", "shop", "x"), "shop") === "x", "a broken memory starts again");
}

// ── the programme ──
{
  const player = { firstName: "Test", lastName: "Player", age: 19, skinTone: "medium", club: "Arsenal", clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as unknown as StarPlayer;
  const c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS], "premier");
  const f = nextFixtureFor(c)!;
  check(!!f, "a new career has a next fixture");
  const p = programmeFor(c, f);
  const names = [p.home.name, p.away.name];
  check(names.includes("Arsenal") && names.includes(f.opponent), `programme clubs: ${names.join(" v ")}`);
  // a new Arsenal career opens with the Community Shield (competitions.ts seedPreSeason): its own name, never "League"
  check(p.comp.length > 3 && p.comp !== "League", `competition: ${p.comp}`);
  const lg = c.fixtures.find((x) => !x.kind || x.kind === "league")!;
  check(programmeFor(c, lg).comp === "Premier League", `a league game says the league: ${programmeFor(c, lg).comp}`);
  check(/^[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2}/.test(p.date) || p.date.length > 4, `date: "${p.date}"`);
  check(/^#[0-9a-f]{6}$/i.test(p.home.shirt) && /^#[0-9a-f]{6}$/i.test(p.away.shirt), "kits are colours");
  check(p.form.length === 0, "no form before a game is played");
  check(p.you.line !== undefined && p.you.stats.length === 4, "player in focus: no games yet says so");
  check(!JSON.stringify(p).includes("undefined") && !JSON.stringify(p).includes("NaN"), "no undefined/NaN words");
  // after a win, a draw and a loss the form reads them in order
  const played = c.fixtures.filter((x) => !x.kind || x.kind === "league").slice(0, 3);
  const scores: [number, number][] = [[2, 0], [1, 1], [0, 3]];
  played.forEach((x, i) => { x.played = true; const [us, them] = scores[i]; x.homeScore = x.home ? us : them; x.awayScore = x.home ? them : us; });
  const p2 = programmeFor(c, nextFixtureFor(c)!);
  check(p2.form.join("") === "WDL", `form after W, D, L: ${p2.form.join("")}`);
}

// ── progress ──
{
  let prev: number | null = null;
  const seq = [[0, 2, 0], [1, 4, 0], [1, 9, 0], [5, 9, 0], [9, 9, 0]];
  for (const [d, a, e] of seq) {
    const p = progressOf(d, a, e, prev);
    check(p !== null && p >= (prev ?? 0), `progress went back: ${prev} → ${p}`);
    check(p !== null && p <= 0.95, `progress ${p} claims done before the place`);
    prev = p;
  }
  check(progressOf(0, 0, 0, null) === null, "nothing asked: no ring");
  check(Math.abs((progressOf(5, 5, 20, null) ?? 0) - 0.25) < 1e-9, "against last time's count: 5 of 20");
}

// ── nothing over or under a loading screen (coordinator, 28 Nov 2026: the first-match energy tip
//    showed over the programme as it faded out) ──
{
  const { curtainUp, curtainShowing } = await import("../../lib/star/loading/state");
  check(!curtainShowing(), "no screen up at the start");
  const a = curtainUp(), b = curtainUp();
  check(curtainShowing(), "a screen is up");
  a(); a();
  check(curtainShowing(), "one of two lifted (twice): the other still up");
  b();
  check(!curtainShowing(), "both lifted: nothing up");
  const src = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
  const tour = src("components/star/PointerTour.tsx");
  check(/useCurtainUp\(\)/.test(tour) && /\|\| loadingUp\) return null/.test(tour), "a tutorial tip waits while a loading screen is up");
  const m3 = src("components/star/Match3DLayer.tsx");
  check(/hold: settingsOpen \|\| hold \|\| curtainOn/.test(m3), "the match is held (clock, first tip) while its programme is up");
  const cur = src("components/star/loading/LoadingCurtain.tsx"), css = src("components/star/loading/curtain.css");
  check(/return curtainUp\(\)/.test(cur), "the loading screen says it is up");
  // NO FLASH (Harry, 28 Nov 2026: "sometimes they flash up quickly"): no fade IN (opaque from its first frame);
  // the fade OUT comes only after its 1.2 s, and tips stay held through it (curtainUp until the view is "none")
  check(!/lc-new/.test(cur + css) && !/@keyframes lc-in[^}]*\}[^}]*\}\s*\.lc-root\s*\{[^}]*animation:\s*lc-in/.test(css), "no fade in");
  check(/\.lc-root\.lc-out\s*\{[^}]*opacity: 0/.test(css) && /view === "fading" \? "lc-out"/.test(cur), "the fade out is the lc-out class, set only while fading");
  check(/const showing = view !== "none"/.test(cur) && /if \(!showing\) return;\s*return curtainUp\(\)/.test(cur), "tips held while up and while it fades");
  check(/curtainUp\(\)/.test(src("app/star-dev/page.tsx")), "the first load's opening says it is up");
  check(/\.lc-root \{[^}]*background: #[0-9a-f]{6}/.test(css), "the screen has an opaque background");
}

// ── NO FLASH (lib/star/loading/noFlash.ts) ──
{
  const { curtainView, nextChange, NO_FLASH: N } = await import("../../lib/star/loading/noFlash");
  // ready in 300 ms: never on the phone
  for (let t = 0; t <= 3000; t += 10) check(curtainView({ t0: 0, shownAt: null, readyAt: 300 }, t) === "none", `ready at 300 ms: showed at ${t}`);
  check(nextChange({ t0: 0, shownAt: null, readyAt: 300 }, 350) === null, "ready at 300 ms: nothing more to wait for");
  // ready at 500 ms (just after it came up at 400): on until 1600, fading until 1900, then gone
  const c = { t0: 0, shownAt: 400, readyAt: 500 };
  check(curtainView(c, 399) === "none" && curtainView(c, 400) === "on", "comes up at 400 ms");
  check(curtainView(c, 1599) === "on" && curtainView(c, 1600) === "fading" && curtainView(c, 1899) === "fading" && curtainView(c, 1900) === "none", "on 1.2 s at least, then a 0.3 s fade");
  // every case: once up, on the phone at least minShown + fade
  for (const ready of [410, 700, 1500, 2600, 5000]) {
    const cc = { t0: 0, shownAt: N.delay, readyAt: ready };
    let on = 0; for (let t = 0; t < 9000; t += 5) if (curtainView(cc, t) !== "none") on += 5;
    check(on >= N.minShown + N.fade, `ready at ${ready}: up only ${on} ms`);
    check(on <= Math.max(ready - N.delay, N.minShown) + N.fade + 10, `ready at ${ready}: held too long (${on} ms)`);
  }
  // still loading: stays on, nothing scheduled until news
  check(curtainView({ t0: 0, shownAt: 400, readyAt: null }, 60_000) === "on" && nextChange({ t0: 0, shownAt: 400, readyAt: null }, 500) === null, "still loading: stays up");
  // a transition clip over the phone (lib/star/transitions): the place's screen waits under it
  const { transitionUp, transitionShowing, placeLoading, placeStillLoading } = await import("../../lib/star/loading/state");
  const up = transitionUp(); check(transitionShowing(), "a clip says it is up"); up(); up(); check(!transitionShowing(), "a clip lifted (twice): none up");
  const w = placeLoading(); check(placeStillLoading(), "a place loading is counted"); w(); w(); check(!placeStillLoading(), "and uncounted once");
  check(/useTransitionUp\(\)/.test(fs.readFileSync(path.join(root, "components/star/loading/LoadingCurtain.tsx"), "utf8")), "the loading screen stays down under a clip");
}

// ── THE OPENING INTRO (lib/star/loading/intro.ts; Harry, 28 Nov 2026: "I don't want a 0.3 second opening intro") ──
{
  const { INTRO: I, introStage, canSkip, nextIntroChange } = await import("../../lib/star/loading/intro");
  const upFor = (readyAt: number | null, skippedAt: number | null = null) => { let on = 0; for (let t = 0; t < 30_000; t += 5) if (introStage({ readyAt, skippedAt }, t) !== "gone") on += 5; return on; };
  // ready at once: still the full intro, its last beat and the fade
  for (const ready of [0, 300, 1000]) check(upFor(ready) >= I.minHold + I.fade, `ready at ${ready} ms: up only ${upFor(ready)} ms (min ${I.minHold + I.fade})`);
  check(introStage({ readyAt: 300, skippedAt: null }, I.minHold - I.finale - 1) === "intro" && introStage({ readyAt: 300, skippedAt: null }, I.minHold - I.finale) === "finale", "ready early: the last beat at minHold - finale");
  // loading longer: keeps going until ready, then the last beat and the fade
  check(introStage({ readyAt: null, skippedAt: null }, 20_000) === "intro" && nextIntroChange({ readyAt: null, skippedAt: null }, 20_000) === null, "still loading: the intro carries on");
  check(introStage({ readyAt: 6000, skippedAt: null }, 5999) === "intro" && introStage({ readyAt: 6000, skippedAt: null }, 6000) === "finale" && introStage({ readyAt: 6000, skippedAt: null }, 6000 + I.finale) === "fading" && introStage({ readyAt: 6000, skippedAt: null }, 6000 + I.finale + I.fade) === "gone", "ready at 6 s: last beat, fade, gone");
  // skip: never before 1 s; after it, straight to the last beat (when ready), never before ready
  check(!canSkip(999) && canSkip(1000), "a tap skips only after 1 s");
  check(upFor(200, 500) === upFor(200), "a tap before 1 s changes nothing");
  check(introStage({ readyAt: 200, skippedAt: 1200 }, 1200) === "finale" && upFor(200, 1200) === 1200 + I.finale + I.fade, "a tap at 1.2 s (ready): the last beat at once");
  check(introStage({ readyAt: 4000, skippedAt: 1500 }, 3999) === "intro" && introStage({ readyAt: 4000, skippedAt: 1500 }, 4000) === "finale", "a tap while still loading: the last beat the moment it is ready");
  // never a blink: the shortest it can ever be on the phone (a skip at 1 s, ready) is still over 2 s
  check(upFor(0, I.skipAfter) >= 2000, `shortest intro ${upFor(0, I.skipAfter)} ms`);
  const boot = fs.readFileSync(path.join(root, "components/star/loading/BootScreen.tsx"), "utf8"), page = fs.readFileSync(path.join(root, "app/star-dev/page.tsx"), "utf8");
  check(/lc-intro-crest/.test(boot) && /lc-intro-skip/.test(boot) && /lc-intro-finale/.test(boot), "the opening plays the intro (crest, skip hint, last beat)");
  check(/introStage\(clock, now\)/.test(page) && /<BootScreen stage=\{stage\} onTap=\{tap\} \/>/.test(page), "the game's Boot runs the intro clock");
}

if (problems.length) {
  console.error(`loadingScreens: ${problems.length} problem(s)\n  ` + problems.join("\n  "));
  process.exit(1);
}
console.log("loadingScreens: ok");
