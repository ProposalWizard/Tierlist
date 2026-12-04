#!/usr/bin/env node
/**
 * LOOK GUARD — every 3D area gets its look from ONE place (Harry, 3 Dec 2026: "the look should always
 * look similar in 3D areas ... stopping obvious bloom/lighting bugs").
 *
 * The house look is lib/star/houseLook/baseline.ts, put on a renderer by startArea3d
 * (lib/star/houseLook/startArea3d.ts). An area that wants something else declares it there:
 * `own: { exposure: 1.12, reason: "..." }`. Plain English: docs/plans/LOOK_FOUNDATION.md.
 *
 * This guard reads every .ts / .tsx under lib/, components/ and app/ and finds files that set their
 * look by hand:
 *   tone      renderer.toneMapping = ...
 *   exposure  renderer.toneMappingExposure = ...
 *   pass      makes a finishing pass (bloom): makeHPost, enhanceH, makeStylePost, createRealLook, a Bloom pass
 *   lights    builds its own sky light or sun (new THREE.HemisphereLight / DirectionalLight)
 *
 * A file that does any of these must be on one of the four lists below, with exactly the things it sets:
 *   MACHINERY  the shared look itself (the pass, the helper's parts). Not areas.
 *   OWN_LOOK   keeps its own look ON PURPOSE (a person decided). Frozen Old looks are here.
 *   TO_MOVE    today's areas, built before the helper. This list may only SHRINK: move an area onto
 *              startArea3d, then delete its line. The count is printed ("still to move").
 *   BENCH      test benches and tools (not places a player goes).
 * Anything else FAILS: a new area that sets its own tone curve, exposure, bloom or lights without the
 * helper cannot pass. So does a listed file that starts setting something it did not set before.
 *
 * Run: `npm run look:guard`. NOT in `npm run build` yet (see the plan's last section for the one line).
 * Never edit scripts/one-engine-guard.mjs for this: the two guards are separate on purpose.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIRS = ["lib", "components", "app"];

const KINDS = {
  tone: /\.toneMapping\s*=(?!=)/,
  exposure: /\.toneMappingExposure\s*=(?!=)/,
  pass: /\b(makeHPost|enhanceH|makeStylePost|createRealLook)\s*\(|new\s+[\w.]*Bloom\w*Pass\s*\(/,
  lights: /new\s+[\w.]+\.(HemisphereLight|DirectionalLight)\s*\(/,
};
const HELPER = /houseLook\/startArea3d|\bstartArea3d\s*\(/;
const OWN = /\bown:\s*\{[\s\S]{0,300}?reason:\s*(["'`])((?:(?!\1).)+)\1/g;

/** The shared look itself. */
const MACHINERY = {
  "lib/star/houseLook/startArea3d.ts": "tone exposure pass lights",
  "lib/star/style3d/real/post.ts": "tone exposure pass",
  "lib/star/style3d/real/enhance.ts": "tone pass",
  "lib/star/style3d/real/look.ts": "tone exposure pass lights",
  "lib/star/style3d/post.ts": "tone exposure pass",
  "lib/star/style3d/kit.ts": "pass lights",
  "lib/star/three3d/perf.ts": "tone exposure lights",
  "lib/star/three3d/safeCompile.ts": "tone",
  "lib/star/style3d/real/play3dH.ts": "pass",
};

/** Keeps its own look on purpose. file → [what it sets, who decided and why]. */
const OWN_LOOK = {
  "components/star/Podium3D.tsx": ["tone exposure lights", "Harry's decision: the podium keeps its own studio look (AgX curve, strong reflections)"],
  "lib/star/garden3d/sceneOld.ts": ["tone exposure lights", "frozen: the Old garden, never restyled"],
  "lib/star/casino3d/games3d.ts": ["lights", "the horse race on the casino's big screen: a small daylit track drawn into a picture (a render target), not a place you stand in; the casino room around it is on the house look"],
  "lib/star/signing3dScene.ts": ["tone exposure lights", "signing room and manager's office: face close-ups. Tried on the house look 3 Dec 2026 (docs/plans/look-moves/office-*-house-tried*): the toon faces went flat and pale on High and yellow on Low, so it keeps three's own ACES until the house grade handles faces"],
  "lib/star/crowd3d/cards.ts": ["lights", "the crowd kit's card bake (docs/plans/CROWD.md): a few crowd people photographed once under a plain studio light into a picture (a render target), not a place you stand in; the cards then take each scene's brightness from a number"],
  "lib/star/drive3d/map3d.ts": ["lights", "the full-screen map: a table-top model under studio light (Harry, 3 Dec 2026: \"that Ocarina 3D vibe\"); drawn by the drive's own renderer, so the tone curve and brightness stay the drive's"],
};
/** Whole folders that are frozen (the Old UI). */
const OWN_FOLDERS = ["components/star/legacy/"];

/** Built before the helper. MAY ONLY SHRINK. file → [what it sets, the area's name]. */
const TO_MOVE = {
  // walk-around places already on Look H by hand (enhanceH): the look is right, the wiring is their own
  "lib/star/garden3d/scene.ts": ["tone exposure pass lights", "garden"],
  "lib/star/street3d/scene.ts": ["tone exposure pass lights", "street"],
  "lib/star/home3d/scene.ts": ["tone exposure pass lights", "house"],
  // no finishing pass at all
  "lib/star/barber3d/scene.ts": ["tone exposure lights", "barber"],
  "lib/star/drive3d/scene.ts": ["tone exposure lights", "drive"],
  "lib/star/world3d/testScene.ts": ["tone exposure lights", "compound, reception, canteen, world-kit house (the gym is on the house look)"],
  "lib/star/world3d/compoundPlace.ts": ["lights", "training compound"],
  "lib/star/world3d/roomsPlace.ts": ["lights", "reception, canteen"],
  "lib/star/world3d/keyItems3d.ts": ["tone exposure lights", "key items"],
  "lib/star/awardsNight3d.ts": ["tone exposure lights", "awards night"],
  "lib/star/ballonDor3d.ts": ["tone exposure lights", "Ballon d'Or night"],
  // (the drills' own pitch is on the house look; only the bare scene, which Look H's stadium fills, still starts its own tone curve)
  "lib/star/play3d/scene.ts": ["tone exposure", "3D drills: the bare scene only (Look H callers)"],
  "lib/star/style3d/engineView.ts": ["tone exposure pass lights", "match 3D view"],
  // cut scenes: their own pass (the style kit) and moods
  "lib/star/cutscene/director.ts": ["tone exposure pass lights", "cut-scene director"],
  "lib/star/cutscene/locations3d.ts": ["lights", "cut-scene sets"],
  "lib/star/cutscene/transitionSets.ts": ["lights", "transition clips"],
  "components/star/ToonHomePlayer.tsx": ["tone exposure lights", "Home screen player"],
};

/** Test benches and tools. */
const BENCH = {
  "app/star-3d-bench-dev/body/page.tsx": "tone lights",
  "app/star-3d-bench-dev/face/page.tsx": "pass lights",
  "app/star-3d-bench-dev/hair/page.tsx": "tone lights",
  "app/star-3d-bench-dev/people/page.tsx": "tone lights",
  "app/star-3d-bench-dev/wearables/page.tsx": "tone lights",
  "app/star-life-dev/portrait/page.tsx": "tone lights",
  "app/star-people-women-dev/page.tsx": "tone lights",
  "lib/star/cutscene/peopleBench.ts": "tone exposure lights",
  "lib/star/headshot3d/maker.ts": "tone exposure lights",
  "lib/star/sceneEdits/walkEdit.ts": "exposure",
  "lib/star/style3d/animGrid3d.ts": "lights",
  "lib/star/style3d/gameplay.ts": "pass",
};

// ───────────────────────────────────────────────────────────────────────────

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".d.ts")) out.push(p);
  }
}
const files = [];
for (const d of DIRS) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d), files);

/** Comments out, so a sentence about `renderer.toneMapping = ...` is not a finding. */
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

const found = new Map(); // rel → Set(kind)
const onHelper = []; // { rel, owns: [reason] }
for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  const src = strip(fs.readFileSync(f, "utf8"));
  const kinds = Object.entries(KINDS).filter(([, re]) => re.test(src)).map(([k]) => k);
  if (kinds.length) found.set(rel, new Set(kinds));
  if (HELPER.test(src) && !rel.startsWith("lib/star/houseLook/")) onHelper.push({ rel, owns: [...src.matchAll(OWN)].map((m) => m[2]) });
}

const listOf = (rel) => {
  if (MACHINERY[rel]) return ["machinery", MACHINERY[rel]];
  if (OWN_LOOK[rel]) return ["own look", OWN_LOOK[rel][0]];
  if (OWN_FOLDERS.some((d) => rel.startsWith(d))) return ["own look", "tone exposure pass lights"];
  if (TO_MOVE[rel]) return ["to move", TO_MOVE[rel][0]];
  if (BENCH[rel]) return ["bench", BENCH[rel]];
  return [null, ""];
};

const rows = [], problems = [], stale = [];
for (const [rel, kinds] of [...found].sort()) {
  const [list, allowed] = listOf(rel);
  const ok = new Set(allowed.split(" ").filter(Boolean));
  const extra = [...kinds].filter((k) => !ok.has(k));
  rows.push([rel, [...kinds].join(" "), list ?? "NOT DECLARED"]);
  if (!list) problems.push(`${rel} sets its own ${[...kinds].join(", ")} without the house look.\n      → build the area with startArea3d (lib/star/houseLook/startArea3d.ts); a deliberate difference goes in its \`own: { ..., reason: "..." }\`.`);
  else if (extra.length) problems.push(`${rel} (${list}) now also sets ${extra.join(", ")}: it did not before.\n      → take it from startArea3d, or, if a person decided it, add the word to its line in scripts/look-guard.mjs.`);
}
for (const rel of [...Object.keys(TO_MOVE), ...Object.keys(BENCH), ...Object.keys(OWN_LOOK)]) {
  if (!fs.existsSync(path.join(ROOT, rel))) stale.push(`${rel} is gone: delete its line in scripts/look-guard.mjs.`);
  else if (!found.has(rel)) stale.push(`${rel} sets nothing by hand now: delete its line in scripts/look-guard.mjs.`);
}

const w0 = Math.max(...rows.map((r) => r[0].length), 4), w1 = Math.max(...rows.map((r) => r[1].length), 4);
const quiet = process.argv.includes("--quiet");
if (!quiet) {
  console.log(`\nLOOK GUARD — files that set a 3D look by hand\n`);
  console.log(`${"file".padEnd(w0)}  ${"sets".padEnd(w1)}  list`);
  for (const r of rows) console.log(`${r[0].padEnd(w0)}  ${r[1].padEnd(w1)}  ${r[2]}`);
  console.log(`\nOn the house look (startArea3d): ${onHelper.length}`);
  for (const h of onHelper) console.log(`  ${h.rel}${h.owns.length ? `\n${h.owns.map((r) => `      own look on purpose: ${r}`).join("\n")}` : "  (plain house look)"}`);
  console.log(`\nOwn look on purpose (whole file):`);
  for (const [rel, [, why]] of Object.entries(OWN_LOOK)) console.log(`  ${rel}: ${why}`);
  for (const d of OWN_FOLDERS) console.log(`  ${d}**: frozen, the Old UI`);
  console.log("");
}
for (const s of stale) console.log(`look-guard: ${s}`);
if (problems.length) {
  console.error(`\nLOOK GUARD: ${problems.length} file(s) set a 3D look outside the house look:`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  console.error(`\nWhy: docs/plans/LOOK_FOUNDATION.md. The lists are in scripts/look-guard.mjs (TO_MOVE may only shrink).\n`);
  process.exit(1);
}
const benchN = Object.keys(BENCH).length;
console.log(`look-guard: ${onHelper.length} area file(s) on the house look, ${Object.keys(TO_MOVE).length} still to move, ${Object.keys(OWN_LOOK).length + OWN_FOLDERS.length} keep their own look on purpose, ${benchN} test bench file(s).`);
