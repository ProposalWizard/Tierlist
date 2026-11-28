/**
 * WHERE EACH BEAT IS SHOWN (job H, Harry 28 Nov 2026: "I don't know why there's just this image of a
 * tree on 95% of the stories"). Every beat of every story is shown in the place its words name
 * (lib/star/life/places.ts). Fails if more than a handful (MAX_WRONG) would show a place that is not
 * what the words say, or if the garden is shown for anything but a garden; prints how many beats each
 * place shows, and how many 3D beats get a real 3D set.
 *
 *   npx tsx tests/star/lifePlaces.mts
 */
import { ALL_ARCS } from "../../lib/star/life/arcBook";
import { placeFor, isVideoCall } from "../../lib/star/life/places";
import { roleOf } from "../../lib/star/life/people";
import { NO_3D_BODY } from "../../lib/star/life/talk3d";

const MAX_WRONG = 5;
let fails = 0;
const fail = (m: string) => { fails++; console.error("FAIL", m); };

const shown = new Map<string, number>();
const wrong: string[] = [];
let beats = 0, in3d = 0, drawn3d = 0, video = 0, calls = 0;
for (const arc of ALL_ARCS) {
  const roles = Object.fromEntries(arc.cast.map((c) => [c.slot, c.pick]));
  for (const b of arc.beats) {
    const e = b.event;
    const role = String(({ ...roles, ...Object.fromEntries((e.cast ?? []).map((c) => [c.slot, c.pick])) } as Record<string, string>)[e.speaker ?? arc.cast[0]?.slot] ?? "");
    for (const place of [e.place, ...(e.variants ?? []).map((v) => v.place).filter((p): p is string => !!p)]) {
      beats++;
      if (e.template === "phone-call") { calls++; if (isVideoCall(e.template, place, role === "squad" ? "teammate" : role, (e.setup ?? []).join(" "))) video++; }
      if (e.template !== "talk-scene") continue; // texts and posts are the phone itself
      const p = placeFor(place);
      shown.set(p.def.label, (shown.get(p.def.label) ?? 0) + 1);
      if (p.fallback) wrong.push(`${arc.id}/${b.id}: "${place}" shown as ${p.def.label}`);
      if (p.def.kind === "garden" && place !== "home:garden") fail(`${arc.id}/${b.id}: the garden for "${place}"`);
      if (b.stage === "3d") {
        const woman = NO_3D_BODY.has(role) || NO_3D_BODY.has(roleOf(role));
        if (p.def.set3d && !woman) in3d++; else drawn3d++;
      }
    }
  }
}
console.log(`Beats (with place variants): ${beats}. Places shown for talks:`);
for (const [k, n] of [...shown.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)}  ${k}`);
console.log(`3d beats: ${in3d} in a real 3D set with the person, ${drawn3d} in a drawn place (no 3D set there, or no woman's 3D body yet).`);
console.log(`Calls: ${calls}, of which ${video} are video calls (driving or at home, someone close).`);
if (wrong.length) console.log(`Shown as the nearest place (${wrong.length}):\n  ${wrong.join("\n  ")}`);
if (wrong.length > MAX_WRONG) fail(`${wrong.length} beats show a place their words do not name (at most ${MAX_WRONG})`);
if (fails) { console.error(`life places: ${fails} failed`); process.exit(1); }
console.log("life places: all passed");
