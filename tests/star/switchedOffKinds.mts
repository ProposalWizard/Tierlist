/**
 * SWITCHED-OFF CHANCE KINDS (lib/star/switchedOffKinds.ts).
 *
 * Harry, 24 Sep 2026, switched volley and header off; B10 (20 Oct 2026)
 * switched them back on; Mikey, 30 Nov 2026, took them out again ("remove
 * headers and volleys from the game ... still keep everything saved").
 * Headers came back on 25 Dec 2026 (M25), hit on the pitch.
 * This checks that "off" really means off everywhere a chance is picked — a
 * hidden-match request, the highlights pool and the even mix — and that the
 * swap turns a switched-off kind into a chance that is still on.
 */
import { SCENARIO_KINDS, type ScenarioKind } from "../../lib/star/canvasEngine";
import { kindsForZone } from "../../lib/star/hiddenMatch";
import { SWITCHED_OFF_KINDS, isSwitchedOff, playableKind, withoutSwitchedOff } from "../../lib/star/switchedOffKinds";
import { allKinds, loadKinds } from "../../lib/star/highlightStore";
import { EVEN_KINDS } from "../../lib/star/kindMix";
import { mulberry32 } from "../../lib/star/season";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const AIR: ScenarioKind[] = ["volley"];

check(SWITCHED_OFF_KINDS.size === 1, `the list is not just volley: ${[...SWITCHED_OFF_KINDS].join(", ")}`);
for (const k of AIR) check(isSwitchedOff(k), `${k} is still on`);

// 1. Every other kind passes through the swap untouched, without drawing from the rng.
for (const k of SCENARIO_KINDS) {
  if (AIR.includes(k)) continue;
  let draws = 0;
  const counting = () => { draws++; return 0.5; };
  check(playableKind(k, counting) === k && draws === 0, `${k} was changed or drew from the rng`);
}
// 2. A header or volley always becomes a kind that is on.
for (let i = 0; i < 500; i++) {
  const rng = mulberry32(i);
  for (const k of AIR) check(!isSwitchedOff(playableKind(k, rng)), `${k} swapped to a kind that is off`);
}
// 3. A request's kinds never carry one.
for (const zone of ["own_box", "defensive", "middle", "attacking", "box"] as const) {
  for (const lane of ["left", "centre", "right"] as const) {
    check(!withoutSwitchedOff(kindsForZone(zone, lane)).some((k) => AIR.includes(k)), `${zone}/${lane}: a header or volley got through`);
  }
}
// 4. The highlights pool and the even mix have none.
for (const k of AIR) {
  check(!allKinds().includes(k), `the highlights 'All' pool has ${k}`);
  check(!loadKinds().includes(k), `the highlights saved pool has ${k}`);
  check(!EVEN_KINDS.includes(k), `the even mix has ${k}`);
}

check(allKinds().includes("header") && EVEN_KINDS.includes("header"), "headers are not back in the pools");

if (problems.length) { console.log("FAIL"); for (const p of problems) console.log("  - " + p); process.exit(1); }
console.log("PASS — volleys are off everywhere a chance is picked, headers are on");
