// Write the run sheet for the video (PRACTICE war; the real one is built the same way after Harry records).
// node runsheet.mjs [seed=5001] [out=runsheet.json]
import fs from "fs"; import path from "path";
import { buildPlan, fmt } from "./plan.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const seed = +(process.argv[2] || 5001), out = process.argv[3] || path.join(here, "runsheet.json");
const { segments, summary } = buildPlan(seed);
const strip = ({ slot3d, steal, picks, ...s }) => ({ at: fmt(s.t), ...s, ...(slot3d ? { slot3d: { what: slot3d.what, finish: slot3d.finish, foot: slot3d.foot, min: slot3d.min, name: slot3d.name } } : {}) });
fs.writeFileSync(out, JSON.stringify({ note: "PRACTICE WAR - not the real result. Seed " + seed + " is a practice seed; the locked war is never read here.",
  rules: "Times assume every YOUR CALL pause is held in full (the version Harry records against). 'cut' says what the edit may trim.", summary, segments: segments.map(strip) }, null, 1));
console.log(JSON.stringify(summary, null, 1));
