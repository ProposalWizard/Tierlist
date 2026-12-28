/**
 * HIS BOOTS STAY FLAT WHEN HE CELEBRATES (28 Dec 2026, Home: a tap, and his left boot lay on its side with the black
 * sole facing you). three3d/standing.ts LEVEL_FEET_CLIPS: in every clip done on the spot, a boot that is down is level
 * (under 5 degrees of roll) and its toe cap does not point up at the sky (under 8). Every celebration Home can choose is one.
 */
import { personOf } from "../../scripts/people3d/kneeLine.mts";
import { footRoll } from "../../scripts/people3d/footRoll.mts";
import { LEVEL_FEET_CLIPS } from "../../lib/star/three3d/standing";
import { HOME_CHEERS } from "../../lib/star/homeIdle";

const bad: string[] = [];
for (const c of HOME_CHEERS) if (!LEVEL_FEET_CLIPS.has(c)) bad.push(`Home's ${c} is not in LEVEL_FEET_CLIPS`);
for (const body of ["h1", "h3"]) {
  const p = await personOf(body, undefined);
  for (const c of Array.from(LEVEL_FEET_CLIPS)) {
    const r = footRoll(p, c);
    if (!r) { bad.push(`${body}: no clip ${c}`); continue; }
    r.forEach((f, i) => { if (Math.abs(f.roll) > 5 || f.pitch > 8) bad.push(`${body} ${c}: ${i ? "right" : "left"} boot rolled ${f.roll.toFixed(0)}, toe cap up ${f.pitch.toFixed(0)} degrees`); });
  }
}
if (bad.length) { console.error("levelFeet:\n  " + bad.join("\n  ")); process.exit(1); }
console.log(`levelFeet: all ${LEVEL_FEET_CLIPS.size} clips flat on two bodies`);
