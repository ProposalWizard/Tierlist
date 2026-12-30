/** npx tsx tools/toss/magnet.mts [levels…]: how often a rough kick goes in, without and with the magnet (lib/toss/help.ts). Rough = a winning kick, up to 12% off in power and 5 degrees off in aim. */
import { readFileSync } from "node:fs";
import { draw } from "../../lib/toss/help"; import { legsOf } from "../../lib/toss/legs"; import { Sim, STEP } from "../../lib/toss/sim"; import type { Kick } from "../../lib/toss/types"; import { LEVELS } from "../../lib/toss/worlds";
const W = JSON.parse(readFileSync(new URL("./wins.json", import.meta.url), "utf8")) as Record<string, ({ kick: Kick; wait: number } | null)[]>, want = process.argv.slice(2);
let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1, N = 24; let a = 0, b = 0, n = 0; const weak: string[] = [];
for (const l of LEVELS.filter((l) => legsOf(l) === 1 && W[l.id]?.[0] && (!want.length || want.includes(l.id)))) { const w = W[l.id][0]!; let x = 0, y = 0;
  for (let i = 0; i < N; i++) { const k = { ...w.kick, power: Math.min(1, Math.max(0, w.kick.power + rnd() * 0.12)), yaw: w.kick.yaw + rnd() * 0.087 }; for (const pull of [false, true]) { const m = new Sim(l, true); for (let t = 0; t < w.wait - 1e-6; t += STEP) m.step(); m.kick(k); while (m.phase === "fly") { if (pull) draw(m); m.step(); } if (m.phase === "in") { if (pull) y++; else x++; } } }
  a += x; b += y; n += N; if (y < N * 0.5 || y <= x) weak.push(`${l.id} ${x}>${y}`); }
console.log(`of ${n} rough kicks: ${((a / n) * 100).toFixed(0)}% in without, ${((b / n) * 100).toFixed(0)}% with. Weakest (of ${N}): ${weak.join(", ") || "none"}`);
