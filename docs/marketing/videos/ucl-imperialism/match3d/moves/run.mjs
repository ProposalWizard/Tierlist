// node run.mjs <specs.json | builtin> [outDir] : generate tracks for moment specs, write <id>.json, print a summary.
import fs from "node:fs";
import path from "node:path";
import { makeMoment, trackOf } from "./generate.mjs";
import { CACHE } from "./lib.mjs";
export const TEST = [
  { id: "left-foot", type: "goal", finish: "placed", foot: "left", buildUp: "cutback", passes: 3 },
  { id: "finesse", type: "goal", finish: "finesse", buildUp: "cut_inside", passes: 3 },
  { id: "long-shot", type: "goal", finish: "long_shot", buildUp: "lay_off", passes: 3 },
  { id: "diving-header", type: "goal", finish: "diving_header", buildUp: "low_cross", passes: 3 },
  { id: "bicycle", type: "goal", finish: "bicycle", buildUp: "cross", passes: 3 },
  { id: "own-goal", type: "ownGoal", finish: "deflection", passes: 3 },
  { id: "big-save", type: "save", finish: "fingertip_over", passes: 3 },
  { id: "woodwork", type: "woodwork", finish: "post", passes: 3 },
  { id: "red-card", type: "red", finish: "two_footed_slide", passes: 2 },
];
if (import.meta.url === `file://${process.argv[1]}`) {
const arg = process.argv[2] ?? "builtin";
const out = process.argv[3] || path.join(CACHE, "tracks");
fs.mkdirSync(out, { recursive: true });
const specs = arg === "builtin" ? TEST : JSON.parse(fs.readFileSync(arg, "utf8"));
const only = process.argv[4];
for (const s0 of specs) {
  if (only && !only.split(",").includes(s0.id)) continue;
  const s = { seed: "reel1", att: "Stuttgart", def: "PSV", ...s0 };
  const M = makeMoment(s);
  const tr = trackOf(M, 30);
  fs.writeFileSync(path.join(out, `${s.id}.json`), JSON.stringify(tr));
  console.log(s.id, `${tr.frames.length}f ${(tr.frames.at(-1).t).toFixed(1)}s`, tr.beats.map((b) => `${b.t.toFixed(1)}:${b.kind}`).join(" "), M.notes.join(";"));
}
}
