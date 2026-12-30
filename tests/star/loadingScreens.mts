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
  // THE STUCK SCREEN (sweep fix, 28 Nov 2026: house -> home gym -> back left an invisible screen up 60 s+, holding
  // tips, pop-ups and the match). The screen's own loop, as LoadingCurtain.tsx runs it (curtainStep on each tick,
  // a timer to `next`), with the page blocked: the place builds for `block` ms in one go, so no timer runs until
  // it is ready. Every case must end with nothing on the phone and nothing left to wait for.
  const { curtainStep } = await import("../../lib/star/loading/noFlash");
  // the old code: a never-shown screen first looked at when already ready said "fading", with no next look
  check(curtainView({ t0: 0, shownAt: null, readyAt: 5300 }, 5300) === "fading", "(the trap: the view alone says fading here)");
  // `free`: timers run until then; then the place blocks the page for `block` ms and the first thing after is "ready"
  const run = (free: number, block: number, covered: (t: number) => boolean) => {
    const c = { t0: 0, shownAt: null as number | null, readyAt: null as number | null };
    let t = 0, next: number | null = 0, view = "none", guard = 0;
    const look = (now: number) => { const st = curtainStep(c, now, covered(now)); c.shownAt = st.shownAt; view = st.view; next = st.next; };
    look(0);
    while (next !== null && next <= free && guard++ < 1000) { t = next; look(t); }
    t = free + block; c.readyAt = t; look(t);
    while (next !== null && guard++ < 1000) { t = next; look(t); }
    return { view, next, shownAt: c.shownAt };
  };
  const clips = [["no clip", () => false], ["under a clip", () => true], ["a clip that left at 3 s", (t: number) => t < 3000]] as const;
  for (const free of [0, 100, 399, 400, 2000])
    for (const block of [0, 200, 401, 1000, 1700, 5300, 60_000])
      for (const [name, cov] of clips) {
        const r = run(free, block, cov);
        check(r.view === "none" && r.next === null, `${name}, free ${free} ms then blocked ${block} ms: the screen ends (${r.view}, next ${r.next})`);
        // never looked at while still loading and uncovered: it never comes up at all
        if (free < N.delay && name !== "a clip that left at 3 s") check(r.shownAt === null, `${name}, free ${free} then blocked ${block}: never came up (came up at ${r.shownAt})`);
      }
  // a screen that did come up (the page free): unchanged, at least minShown + fade
  {
    const c = { t0: 0, shownAt: null as number | null, readyAt: null as number | null };
    let st = curtainStep(c, 400, false); c.shownAt = st.shownAt;
    check(st.view === "on" && c.shownAt === 400, "free page: comes up at 400 ms");
    c.readyAt = 900; st = curtainStep(c, 900, false);
    check(st.view === "on" && st.next === 1600, `free page: held to 1.6 s (${st.next})`);
    st = curtainStep(c, 1600, false); check(st.view === "fading" && st.next === 1900, "then fades");
    st = curtainStep(c, 1900, false); check(st.view === "none" && st.next === null, "then gone");
  }
  // the screen runs on curtainStep, not on curtainView alone
  check(/curtainStep\(s, now, covered\)/.test(fs.readFileSync(path.join(root, "components/star/loading/LoadingCurtain.tsx"), "utf8")), "LoadingCurtain uses curtainStep");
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
  // the crest went with the old trophy pictures (28 Dec 2026, card B2): every opening now has its own cup and a title that lands
  check(/<LiftMotion /.test(boot) && /<RoarMotion /.test(boot) && /lc-intro-finale/.test(boot), "the opening plays the intro (the picture, last beat)");
  // Harry, 30 Dec 2026 (card B4): "doesnt need click to skip as well as click to start"
  check(!/>[^<]*\bskip\b[^<]*</i.test(boot) && !/intro-skip/.test(boot + fs.readFileSync(path.join(root, "components/star/loading/curtain.css"), "utf8")) && !/\b(tap|click) to skip\b/i.test(fs.readFileSync(path.join(root, "components/star/loading/TrophyMotion.tsx"), "utf8")), "no opening shows a skip prompt");
  check(/introStage\(clock, now\)/.test(page) && /<BootScreen stage=\{stage\} onTap=\{tap\} \/>/.test(page), "the game's Boot runs the intro clock");
}

// ── THE CHEER ON THE TAP (card B3): up while the opening fades, gone about 2 s into the menu, once ──
{
  const { TAP_CHEER: C, tapCheerLevel, playTapCheer, prepareTapCheer } = await import("../../lib/star/loading/introCheer");
  const { INTRO: I } = await import("../../lib/star/loading/intro");
  check(tapCheerLevel(0) === 0 && tapCheerLevel(C.up) === C.peak && C.up * 1000 <= I.fade, "the crowd is at its loudest as the fade ends");
  check(tapCheerLevel(1.7) < C.peak && tapCheerLevel(C.up + C.hold + C.away) === 0 && tapCheerLevel(9) === 0, "then it dies away over the menu");
  let prev = C.peak; for (let t = C.up + C.hold; t < 4; t += 0.05) { const v = tapCheerLevel(t); check(v <= prev + 1e-9 && v >= 0, `the cheer rises again at ${t.toFixed(2)} s`); prev = v; }
  prepareTapCheer(); playTapCheer(); // no window: silent, never throws
  const page = fs.readFileSync(path.join(root, "app/star-dev/page.tsx"), "utf8");
  check((page.match(/playTapCheer\(\)/g) ?? []).length === 2 && !/startIntroCheer/.test(page), "the tap and the keys both set it off, and nothing starts it before");
}

// ── THE OPENING'S SOUND (card B3; Harry, 28 Dec 2026: "no sound in the opening"): with the picture where the browser
//    allows it, never late, never out of step, nothing downloaded where it is refused ──
{
  const vm = await import("node:vm");
  const { INTRO_SOUND: I, OPENING_MUSIC, introSoundUrl, introSoundScript } = await import("../../lib/star/loading/introSound");
  const { OPENINGS } = await import("../../lib/star/loading/openings");
  for (const o of OPENINGS) {
    const f = path.join(root, "public", introSoundUrl(o.id));
    check(fs.existsSync(f), `${introSoundUrl(o.id)} missing (scripts/loading-stills/opening-music.py)`);
    if (fs.existsSync(f)) check(fs.statSync(f).size < 100_000, `${o.name}'s sound is ${Math.round(fs.statSync(f).size / 1024)} KB`);
  }
  // Harry, 30 Dec 2026 (card B1): "music needs changing for the opening". Three to pick from, the first one kept
  check(OPENING_MUSIC !== "first" && introSoundUrl("boot-icon-motion") === `/star/loading/intro-music-${OPENING_MUSIC}-icon.mp3`, "the opening plays new music");
  for (const o of ["icon", "lift", "roar"]) for (const f of [`music-piano-${o}`, `music-choir-${o}`, `music-drums-${o}`, `sound-${o}`]) check(fs.existsSync(path.join(root, `public/star/loading/intro-${f}.mp3`)), `intro-${f}.mp3 missing`);
  const boot = fs.readFileSync(path.join(root, "components/star/loading/BootScreen.tsx"), "utf8"), css = fs.readFileSync(path.join(root, "components/star/loading/curtain.css"), "utf8");
  check(/stage === "fading" \|\| stage === "gone"\) stopIntroMusic\(INTRO\.fade\)/.test(boot) && I.tapLength <= 1, "the opening's music goes with the picture: none of it over the menu");
  check(!/gameMusic"|musicInGame/.test(fs.readFileSync(path.join(root, "lib/star/loading/introSound.ts"), "utf8")), "taking music out of the game does not silence the opening (card B6)");
  // the hit is where the title lands: its punch starts at .95 s and hits its size 70 % of the way through 620 ms
  check(/lc-im-punch 620ms [^;]* \.95s/.test(css) && Math.abs(0.95 + 0.62 * 0.7 - I.hit) < 0.05 && I.join < I.hit, "the hit lands with the title");
  check(I.flash >= I.length && I.length <= 9.2, "the last beat's flash is its own piece of the file");

  // the page's own script, in a pretend browser: what it plays, and when
  const run = async (o: { state: "running" | "suspended"; store?: Record<string, string>; opening?: string; up: number; runsAt?: number }) => {
    let now = 0; const asked: string[] = [], played: number[] = []; let made = 0, change: () => void = () => {};
    const wait = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
    class Ctx {
      state = o.state; currentTime = 0; destination = {};
      constructor() { made++; }
      addEventListener(_: string, f: () => void) { change = f; }
      createBufferSource() { return { buffer: null, connect() {}, start: (_w: number, from: number) => played.push(+from.toFixed(2)) }; }
      createGain() { return { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }; }
      decodeAudioData(_d: unknown, ok: (b: unknown) => void) { ok({}); }
    }
    const win: Record<string, unknown> = { AudioContext: Ctx };
    const el = { getAttribute: () => o.opening ?? "boot-icon-motion" };
    vm.runInNewContext(introSoundScript, {
      window: win, localStorage: { getItem: (k: string) => o.store?.[k] ?? null }, navigator: {}, document: { querySelector: () => el }, performance: { now: () => now },
      fetch: (u: string) => { asked.push(u); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve({}) }); }, Promise,
    });
    await wait();
    const events: [number, () => void][] = [[o.up, () => (win.__kibIntroUp as (() => void) | undefined)?.()]];
    if (o.runsAt != null) events.push([o.runsAt, () => { (win.__kibAudio as Ctx).state = "running"; change(); }]);
    for (const [t, f] of events.sort((a, b) => a[0] - b[0])) { now = t; f(); await wait(); }
    return { made, asked, played };
  };
  const off = await run({ state: "running", store: { "star-sfx-on": "off" }, up: 300 });
  check(off.made === 0 && !off.asked.length && !off.played.length, "Sound effects off: nothing at all");
  const old = await run({ state: "running", store: { "star-ui-version": "old" }, up: 300 });
  check(old.made === 0 && !old.played.length, "the Old UI stays silent");
  const yes = await run({ state: "running", up: 300, opening: "boot-trophy-roar" });
  check(yes.asked.join() === introSoundUrl("boot-trophy-roar") && yes.played.join() === "0", `allowed: its own track, from the start, with the picture (${yes.asked} ${yes.played})`);
  const no = await run({ state: "suspended", up: 300 });
  check(!no.asked.length && !no.played.length, "refused: silent, and nothing downloaded for it");
  const mid = await run({ state: "suspended", up: 300, runsAt: 900 });
  check(mid.played.join() === "0.6", `allowed 0.6 s in: it joins where the picture is (${mid.played})`);
  const late = await run({ state: "suspended", up: 300, runsAt: 1500 });
  check(!late.played.length && !late.asked.length, "allowed too late for the hit: it stays silent");
  // the picture never waits for it, and only the opening on show calls it in
  check(!/await|decodeAudio|introSound/.test(/const ICON_READY = `[^`]+`/.exec(boot)?.[0] ?? "await") && /getAttribute\("data-opening"\)==="boot-icon-motion"&&window\.__kibIntroUp/.test(boot), "the picture tells the sound, never the other way round");
  // a silent opening: the tap brings the hit with the crowd; a heard one brings only the crowd
  const cheer = fs.readFileSync(path.join(root, "lib/star/loading/introCheer.ts"), "utf8"), snd = fs.readFileSync(path.join(root, "lib/star/loading/introSound.ts"), "utf8");
  check(/playTapHit\(running\)/.test(cheer) && /export function playTapHit[^{]*\{\s*if \(!hit \|\| introHeard\(\)\) return;/.test(snd), "the tap's hit only after a silent opening");
}

// ── THE APP ICON AS A MOTION GRAPHIC (boot-icon-motion; Harry, 28 Nov 2026, 13:25) ──
{
  const { FIRST_LOAD_LOOK, firstLoadPool, firstLoadImages } = await import("../../lib/star/loading/pick");
  const { INTRO: I, introStage } = await import("../../lib/star/loading/intro");
  const icon = LOAD_VARIANTS["first-load"].find((v) => v.id === "boot-icon-motion");
  check(!!icon && icon.look === "icon", "the icon motion graphic is a first-load opening");
  // a choice in code: Harry picked the icon (28 Nov 2026, 14:05: "Yes that intro is great")
  check(FIRST_LOAD_LOOK === "icon", `FIRST_LOAD_LOOK: ${FIRST_LOAD_LOOK} (Harry picked the icon)`);
  check(firstLoadPool("trophy").every((v) => v.look === "trophy") && firstLoadPool("trophy").length === 2, "the trophy pool: the lift and the roar");
  check(firstLoadPool("icon").map((v) => v.id).join() === "boot-icon-motion", "the icon pool: the motion graphic");
  check(firstLoadPool("nope").length === 1, "an unknown look still opens with something");
  // its pictures: small, on disk, in public/ (never the JS bundle, never the 7 MB master)
  let kb = 0;
  for (const src of firstLoadImages(icon!)) {
    const f = path.join(root, "public", src);
    check(fs.existsSync(f), `${src} missing (scripts/loading-stills/intro-icon.py)`);
    if (fs.existsSync(f)) kb += fs.statSync(f).size / 1024;
  }
  check(kb > 20 && kb <= 150, `the icon's pictures are ${Math.round(kb)} KB (keep them at 150 or under)`);
  const boot = fs.readFileSync(path.join(root, "components/star/loading/BootScreen.tsx"), "utf8"), css = fs.readFileSync(path.join(root, "components/star/loading/curtain.css"), "utf8");
  check(!/app-icon-master/.test(boot + css), "the master icon is never shipped");
  check(!/import[^\n]*\.webp/.test(boot), "no picture imported into the JS");
  // the same clock as the trophy lift: holds >= 2.8 s, skip after 1 s, never a blink (it is the one intro clock)
  check(/data-v="boot-icon-motion"/.test(boot) && /stage === "finale"/.test(boot), "it plays inside the one opening (the intro clock)");
  let on = 0; for (let t = 0; t < 10_000; t += 5) if (introStage({ readyAt: 0, skippedAt: null }, t) !== "gone") on += 5;
  check(on >= I.minHold + I.fade, `icon intro up ${on} ms`);
  // light: a dark frame until both pictures are decoded, then the lights come up (never a pop, never a blink)
  check(/data-ready/.test(boot) && /decode\(\)/.test(boot) && /setTimeout\(go, ?2500\)/.test(boot), "it waits on the pictures decoding (2.5 s at most)");
  check(/\.lc-im-dark \{[^}]*opacity: 1/.test(css) && /\.lc-im\[data-ready\] \.lc-im-dark \{[^}]*opacity: 0/.test(css), "dark until ready, then the dark lifts");
  check(/\.lc-im-word \{[^}]*opacity: 0/.test(css) && /\.lc-im\[data-ready\] \.lc-im-word \{[^}]*animation: lc-im-punch/.test(css), "the title punches in only once the picture is up");
  check(/\.lc-root\.lc-intro-finale \.lc-im-burst/.test(css), "its last beat is a gold flash");
  check(/\.lc-intro-fade \.lc-where[^{}]*\{ visibility: hidden/.test(css), "Getting the game ready does not come back as it fades after the tap");
  // the title arrives once and stays: a shine that redrew the letters made it drop out for single frames (28 Dec 2026)
  check(/<Title \/>/.test(boot) && !/background-position/.test(css.slice(css.indexOf(".lc-im-word {"), css.indexOf(".lc-im-burst {"))) && /@keyframes lc-mo-shine \{[^\n]*translate3d/.test(css), "the title's shine only slides, it never redraws the letters");
  // the game only fetches the chosen opening's pictures
  check(/BOOT_IMAGES = POOL\.flatMap\(firstLoadImages\)/.test(boot) && /IDS\.includes\(id\)/.test(boot), "only the chosen opening is drawn and preloaded");
}

if (problems.length) {
  console.error(`loadingScreens: ${problems.length} problem(s)\n  ` + problems.join("\n  "));
  process.exit(1);
}
console.log("loadingScreens: ok");
