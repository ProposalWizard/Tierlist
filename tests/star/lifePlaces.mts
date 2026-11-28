/**
 * EVERY STORY SCENE IN FULL 3D (job H, Harry 28 Nov 2026: "I don't know why there's just this image of a
 * tree on 95% of the stories" … "just needs everything to be in FULL 3D"). Fails if:
 *  - any scene would show a flat drawn backdrop (a drawn-place module, the old garden/stadium stills
 *    as a stand-in, or a component under components/star/life that imports one);
 *  - more than MAX_WRONG beats name a place no row of lib/star/life/places.ts is;
 *  - the garden is shown for anything but a garden.
 * Prints the count of scenes per 3D area (talks in person, phone beats where you stand with the phone,
 * video calls), and every place with no 3D area yet with what it needs.
 *
 *   npx tsx tests/star/lifePlaces.mts
 */
import fs from "node:fs";
import path from "node:path";
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import { PLACES, areaName, placeFor, isVideoCall, whereYouAre } from "../../lib/star/life/places";
import { NO_3D_BODY } from "../../lib/star/life/talk3d";

const MAX_WRONG = 5;
let fails = 0;
const fail = (m: string) => { fails++; console.error("FAIL", m); };

// 1. No flat drawn scene anywhere in the story screens.
const DIR = path.join(process.cwd(), "components/star/life");
for (const f of fs.readdirSync(DIR).filter((x) => /\.tsx?$/.test(x))) {
  const src = fs.readFileSync(path.join(DIR, f), "utf8");
  if (/from "\.\/PlaceScene"|PlaceScene\b.*<svg|bg-garden-dusk|bg-garden-van|bg-stadium-night/.test(src)) fail(`${f} shows a flat drawn backdrop (a drawn place or an empty still)`);
}
if (fs.existsSync(path.join(DIR, "PlaceScene.tsx"))) fail("components/star/life/PlaceScene.tsx (flat drawn places) is back");

// 2. Every scene's 3D area.
const perArea = new Map<string, number>();
const add = (k: string) => perArea.set(k, (perArea.get(k) ?? 0) + 1);
const missing = new Map<string, number>();
const wrong: string[] = [];
let scenes = 0, video = 0, withoutHer = 0;
for (const arc of ALL_ARCS) {
  const roles = Object.fromEntries(arc.cast.map((c) => [c.slot, c.pick]));
  for (const b of arc.beats) {
    const e = b.event;
    const role = String(({ ...roles, ...Object.fromEntries((e.cast ?? []).map((c) => [c.slot, c.pick])) } as Record<string, string>)[e.speaker ?? arc.cast[0]?.slot] ?? "");
    for (const place of [e.place, ...(e.variants ?? []).map((v) => v.place).filter((p): p is string => !!p)]) {
      scenes++;
      const p = placeFor(place);
      if (p.fallback) wrong.push(`${arc.id}/${b.id}: "${place}" is no row of places.ts`);
      if (p.def.kind === "garden" && place !== "home:garden") fail(`${arc.id}/${b.id}: the garden for "${place}"`);
      const r = role === "squad" ? "teammate" : role;
      if (e.template === "phone-call" && isVideoCall(e.template, place, r, (e.setup ?? []).join(" "))) { video++; add("video call (him: cut-scene set; you: your house or car)"); continue; }
      const inPerson = e.template === "talk-scene" && b.stage !== "phone" && b.stage !== "screen";
      if (b.stage === "screen" && b.gameScreen && b.gameScreen !== "game") { add(`game screen: ${b.gameScreen}`); continue; }
      const area = inPerson ? p.def.area : whereYouAre(place);
      if (!area) { missing.set(p.def.kind, (missing.get(p.def.kind) ?? 0) + 1); add("none yet (no picture)"); continue; }
      add(`${areaName(area)}${inPerson ? "" : " · you with your phone"}`);
      if (inPerson && NO_3D_BODY.has(r)) withoutHer++;
    }
  }
}
console.log(`Scenes (beats and their place variants): ${scenes}. Per 3D area:`);
for (const [k, n] of [...perArea.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
console.log(`Video calls: ${video}. In-person scenes with a woman (her place in 3D, she has no 3D body yet): ${withoutHer}.`);
if (missing.size) {
  console.log("Places with no 3D area yet (shown with no picture, never drawn):");
  for (const [k, n] of [...missing.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}: ${PLACES.find((x) => x.kind === k)?.need}`);
}
for (const p of PLACES) if (!p.area && !p.need) fail(`${p.kind} has no 3D area and no word on what it needs`);
if (wrong.length) console.log(`Place words with no row (${wrong.length}):\n  ${wrong.join("\n  ")}`);
if (wrong.length > MAX_WRONG) fail(`${wrong.length} beats name a place places.ts does not know (at most ${MAX_WRONG})`);
if (fails) { console.error(`life places: ${fails} failed`); process.exit(1); }
console.log("life places: all passed");
