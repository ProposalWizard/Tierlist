/** Makes the rival's run of a race level and writes it down (lib/toss/race.json). Do it again whenever the level changes.  npx tsx tools/toss/race.mts t11 [--side=-1.1] [--miss=1] [--wait=1.7] */
import { readFileSync, writeFileSync } from "node:fs";
import { pull } from "../../lib/toss/aim";
import { leg, legFrom, legsOf } from "../../lib/toss/legs";
import { BALL_R, Sim, STEP } from "../../lib/toss/sim";
import type { Kick, Level, P3 } from "../../lib/toss/types";
import { LEVELS } from "../../lib/toss/worlds";
const id = process.argv[2], arg = (n: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d), side = arg("side", -1.1), missOn = arg("miss", 1), wait = arg("wait", 2.5), whole = LEVELS.find((l) => l.id === id)!;
let s = 11; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, at: P3[] = [], legs: number[] = []; let t = 0, last = 0;
const run = (l: Level, k: Kick) => { const sim = new Sim(l), path: P3[] = []; sim.kick(k); let n = 0, inn = -1, near = 1e9; const m = () => sim.toy(l.target)!.mouth()!; while (sim.phase !== "over" && n < 12 / STEP) { sim.step(); const b = sim.ball.p; if (n % Math.round(0.05 / STEP) === 0) path.push([b.x, b.y, b.z]); const q = m(); near = Math.min(near, Math.hypot(b.x - q.p.x, b.y - q.p.y, b.z - q.p.z)); n++; if (inn < 0 && sim.events.some((e) => e.e === "in")) inn = sim.air; } return { sim, path, inn, near }; };
const put = (p: P3) => at.push(p.map((x) => +x.toFixed(2)) as P3), still = (p: P3, secs: number) => { for (let i = 0; i < secs * 20; i++) put(p); t += secs; };
let l: Level = { ...leg(whole, 0) }; l = { ...l, ball: [l.ball[0] + side, l.ball[1], l.ball[2]] };
for (let k = 0; k < legsOf(whole); k++) {
  const spot: P3 = [l.ball[0], l.ball[1] + BALL_R, l.ball[2]], kicks: ReturnType<typeof run>[] = []; let good: ReturnType<typeof run> | null = null, miss: ReturnType<typeof run> | null = null; const t0 = Date.now();
  while (Date.now() - t0 < 25000 && (!good || (k === missOn && !miss))) { const L = (0.1 + 0.9 * R()) * 0.235, a = (R() - 0.5) * 1.5, q = pull(l, Math.sin(a) * L, Math.cos(a) * L); if (!q) continue; const r = run(l, q); if (r.inn >= 0) good ??= r; else if (r.near < 1.6 && r.path.length < 90) miss ??= r; }
  if (!good) { console.log(`leg ${k + 1}: they never found a way in`); process.exit(1); }
  if (k === missOn && miss) { still(spot, wait); const shown = miss.path.slice(0, 44); shown.forEach(put); t += shown.length / 20; }
  still(spot, wait); last = t; const own = k === legsOf(whole) - 1 ? good.path : good.path; own.forEach(put); legs.push(+(t + good.inn).toFixed(2)); t += own.length / 20; kicks.push(good); console.log(`leg ${k + 1}: in at ${legs[k]}s`);
  if (k < legsOf(whole) - 1) { const n = legFrom(whole, k + 1, good.sim), a = own[own.length - 1], b: P3 = [n.ball[0], n.ball[1] + BALL_R, n.ball[2]]; for (let i = 1; i <= 12; i++) put([a[0] + ((b[0] - a[0]) * i) / 12, a[1] + ((b[1] - a[1]) * i) / 12, a[2] + ((b[2] - a[2]) * i) / 12]); t += 0.6; l = n; }
}
const f = "lib/toss/race.json", all = JSON.parse(readFileSync(f, "utf8")); all[id] = { at, legs, last: +last.toFixed(2) }; writeFileSync(f, JSON.stringify(all) + "\n"); console.log(`${id}: finishes at ${legs[legs.length - 1]}s, last kick at ${last.toFixed(1)}s, ${at.length} places`);
