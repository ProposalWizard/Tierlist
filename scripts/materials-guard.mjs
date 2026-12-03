#!/usr/bin/env node
/**
 * MATERIALS GUARD (report only) — which 3D areas take their surfaces from the house materials
 * (lib/star/houseLook/materials.ts) and which still paint their own. The sibling of scripts/look-guard.mjs
 * (that one is about light; this one is about grass, tarmac, floors and walls).
 * Plain English: docs/plans/HOUSE_MATERIALS.md. The audit behind it: docs/plans/TEXTURE_AUDIT.md.
 *
 * It reads every .ts / .tsx under lib/, components/ and app/ and finds files that call one of the old
 * surface painters (the lawn, gravel, floor, wall, tarmac ... canvases) or build a ground from a flat
 * colour list below. It prints each file as:
 *   on house materials        calls loadHouseMaterials and no old surface painter
 *   part moved                calls loadHouseMaterials and still calls old painters (named)
 *   to move                   old painters only
 *   left alone on purpose     frozen or a test scene (the FROZEN list)
 * It also counts the private copies of the "make a texture" helper (CanvasTexture + colour space + repeat).
 *
 * SCENERY (3 Dec 2026): the same count for what stands behind the play area. A file is "on house scenery"
 * when it calls houseScenery (lib/star/houseLook/scenery.ts: the sky, the trees, the far backdrop), and has
 * "its own" when it still paints a sky or builds trees itself (named). Report only, as the rest.
 *
 * IT NEVER FAILS THE BUILD (exit 0 always). When most areas have moved, turn the "to move" list into a
 * list that may only shrink, as look-guard does.
 *
 * Run: `npm run materials:guard`.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIRS = ["lib", "components", "app"];

/** The old painters of a SURFACE (not signs, posters, labels, skies). name → the house material that replaces it. */
const PAINTERS = {
  lawnCanvas: "lawn", lawnCanvasSoft: "lawn", stripeCanvas: "pitch", turfCanvas: "lawn", pitchCanvas: "pitch",
  meadowCanvas: "meadow", gravelCanvas: "tarmacYard / paving", asphaltCanvas: "tarmacRoad", roadCanvas: "tarmacRoad",
  carParkCanvas: "tarmacYard", pavingCanvas: "paving", slabCanvas: "paving", brickCanvas: "brick",
  wallCanvas: "plaster", renderCanvas: "plaster", floorCanvas: "boards / tile / carpet", carpetCanvas: "carpet",
  rubberCanvas: "rubber", concreteCanvas: "concrete", boardsCanvas: "boards", timberCanvas: "boards",
};
/** Files where the painters are DEFINED (not areas), and the house materials themselves. */
const SOURCES = [
  "lib/star/houseLook/", "lib/star/garden3d/textures.ts", "lib/star/street3d/textures.ts", "lib/star/home3d/textures.ts",
  "lib/star/casino3d/textures.ts", "lib/star/world3d/storyPlaces/canvases.ts",
];
/** Left alone on purpose. */
const FROZEN = {
  "lib/star/garden3d/sceneOld.ts": "frozen: the Old garden, never restyled",
  "lib/star/world3d/testScene.ts": "the world kit's test scene: moves with the compound (step 3)",
  "components/star/legacy/": "frozen: the Old UI",
  "lib/star/loading/": "the loading screens: not a 3D area",
};
/** Areas whose ground or floor is a flat colour with no picture (the audit's list): nothing to grep for, so they are named. */
const FLAT = {
  "lib/star/farewell3d.ts": "pitch: one flat green",
  "lib/star/ovation3d.ts": "pitch: one flat green",
  "lib/star/training3d/scene.ts": "crossbar pitch: two flat greens",
  "lib/star/awardsNight3d.ts": "floor and walls: flat colours",
  "lib/star/ballonDor3d.ts": "floor and walls: flat colours",
  "lib/star/signing3dScene.ts": "floor and walls: flat colours",
};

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
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

const HOUSE = /\bloadHouseMaterials\s*\(|\bmats\.(lawn|pitch|meadow|tarmacRoad|tarmacYard|paving|brick|plaster|boards|tile|carpet|rubber|concrete|kerb)\s*\(/;
const HELPER = /=\s*\([^)]*\)\s*(?::\s*[\w.<>[\]| ]+)?\s*=>\s*\{\s*const\s+\w+\s*=\s*new\s+[\w.]+\.CanvasTexture\s*\(/;

/** Own skies and trees: what a file calls → what it is. */
const OWN_SCENERY = {
  skyCanvas: "a painted sky", buildPlantZones: "its own trees (the garden's zones)", addTree: "its own low-poly trees", addCardTree: "its own leaf-card trees",
  loadCardAtlas: "its own leaf-card trees", makeTree: "its own photo-leaf trees", housesBackCanvas: "a picture of far houses",
};
const SCENERY_SOURCES = ["lib/star/garden3d/lowPolyTrees.ts", "lib/star/garden3d/cardTrees.ts", "lib/star/garden3d/plantZones.ts", "lib/star/garden3d/realNature.ts"];
const HOUSE_SCENERY = /\bhouseScenery\s*\(/;
const scnOn = [], scnPart = [], scnTodo = [], scnFrozen = [];
const on = [], part = [], todo = [], frozen = [], helpers = [];
for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  if (SOURCES.some((s) => rel.startsWith(s))) continue;
  const src = strip(fs.readFileSync(f, "utf8"));
  // a painter counts when it is CALLED (an unused import, or one kept as a fallback name, does not)
  const calls = src.replace(/function\s+\w+\s*\(/g, " ");
  const old = Object.keys(PAINTERS).filter((p) => new RegExp(`\\b${p}\\s*\\(`).test(calls));
  const house = HOUSE.test(src);
  if (HELPER.test(src)) helpers.push(rel);
  const ice = Object.keys(FROZEN).find((k) => rel.startsWith(k));
  if (!SCENERY_SOURCES.includes(rel)) {
    const own = Object.keys(OWN_SCENERY).filter((p) => new RegExp(`\\b${p}\\s*\\(`).test(calls));
    const what = Array.from(new Set(own.map((p) => OWN_SCENERY[p]))).join("; ");
    if (ice) { if (own.length) scnFrozen.push([rel, FROZEN[ice]]); }
    else if (HOUSE_SCENERY.test(src) && !own.length) scnOn.push([rel, ""]);
    else if (HOUSE_SCENERY.test(src)) scnPart.push([rel, what]);
    else if (own.length) scnTodo.push([rel, what]);
  }
  if (ice) { if (old.length || FLAT[rel]) frozen.push([rel, FROZEN[ice]]); continue; }
  if (house && !old.length) on.push([rel, ""]);
  else if (house) part.push([rel, old.join(", ")]);
  else if (old.length) todo.push([rel, old.map((p) => `${p} → ${PAINTERS[p]}`).join("; ")]);
  else if (FLAT[rel]) todo.push([rel, FLAT[rel]]);
}

const quiet = process.argv.includes("--quiet");
const show = (title, rows) => { if (quiet) return; console.log(`\n${title}: ${rows.length}`); for (const [rel, why] of rows.sort()) console.log(`  ${rel}${why ? `\n      ${why}` : ""}`); };
if (!quiet) console.log(`\nMATERIALS GUARD — who paints their own grass, tarmac, floors and walls (report only)`);
show("On house materials", on);
show("Part moved (house materials, and still these old painters)", part);
show("To move", todo);
show("Left alone on purpose", frozen);
if (!quiet) { console.log(`\nPrivate copies of the "make a texture" helper: ${helpers.length}`); for (const h of helpers.sort()) console.log(`  ${h}`); console.log(""); }
if (!quiet) console.log(`SCENERY — who paints their own sky and builds their own trees (report only)`);
show("On house scenery", scnOn);
show("Part moved (house scenery, and still these of its own)", scnPart);
show("Own sky or trees, to move", scnTodo);
show("Left alone on purpose", scnFrozen);
if (!quiet) console.log("");
console.log(`scenery: ${scnOn.length} file(s) on house scenery, ${scnPart.length} part moved, ${scnTodo.length} with their own sky or trees, ${scnFrozen.length} left alone on purpose. Report only: never fails.`);
console.log(`materials-guard: ${on.length} file(s) on house materials, ${part.length} part moved, ${todo.length} to move, ${frozen.length} left alone on purpose; ${helpers.length} private "make a texture" helper(s). Report only: never fails.`);
