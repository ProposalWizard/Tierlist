/**
 * How often a long shot goes in, by player and keeper (card M17).
 *   npx tsx scripts/chances/longShots.mts [shots per cell] [kind]
 * The shot lab's human thumb (tests/star/shotLab.ts) on served long shots.
 */
import { shoot } from "../../tests/star/shotLab";
import type { ScenarioKind } from "../../lib/star/canvasEngine";
const N = Number(process.argv[2] ?? 1000), kind = (process.argv[3] ?? "long_range") as ScenarioKind;
const LEVELS = [["new player", 40], ["decent", 55], ["good", 70], ["top", 90]] as const;
const KEEPERS = (process.argv[4] ?? "62").split(",").map(Number);
for (const ks of KEEPERS) for (const [name, s] of LEVELS) {
  let g = 0, on = 0, bl = 0, sv = 0, d = 0;
  for (let i = 0; i < N; i++) {
    const r = shoot(kind, 1000 + i * 7919, { keeper: ks, skills: { power: s, technique: s } });
    if (r.goal) g++; if (r.onTarget) on++; if (r.blocked) bl++; if (r.save) sv++; d += r.dist ?? 0;
  }
  console.log(`${kind} keeper ${ks}  ${name.padEnd(10)} ${s}  goals ${(100 * g / N).toFixed(1)}  on target ${(100 * on / N).toFixed(0)}  blocked ${(100 * bl / N).toFixed(0)}  saves ${(100 * sv / N).toFixed(0)}  avg ${(d / N).toFixed(1)} m`);
}
