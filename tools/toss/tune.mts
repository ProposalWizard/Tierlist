/**
 * Where should this toy stand? Moves one toy about and counts, over the same few hundred kicks, how often each star
 * (and all three in one go) comes. For drawing a level; the robot still has to prove it afterwards.
 *   npx tsx tools/toss/tune.mts p02 hopper 0:0 0:-0.5 0:-1 …      dx:dz[:dy] for each place to try
 *   npx tsx tools/toss/tune.mts p02 reach 3:9 2:12                other reaches     (loft works the same way)
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { pull } from "../../lib/toss/aim";
import { leg } from "../../lib/toss/legs";
import { moves, play } from "../../lib/toss/play";
import type { Level } from "../../lib/toss/types";
import { LEVELS } from "../../lib/toss/worlds";
const [id, what, ...tries] = isMainThread ? process.argv.slice(2) : workerData.args as string[], N = Number(process.env.N ?? 700);
if (!isMainThread) {
  const [k0, k] = [id.split(".")[0], Number(id.split(".")[1] ?? 1) - 1], base = leg(LEVELS.find((x) => x.id === k0)!, k), v = (workerData.one as string).split(":").map(Number), add = (a: readonly number[]) => [a[0] + v[0], a[1] + (v[2] ?? 0), a[2] + v[1]];
  const l = (what === "reach" || what === "loft" ? { ...base, [what]: v } : what === "ball" ? { ...base, ball: add(base.ball), cam: { ...base.cam, at: add(base.cam.at) } } : { ...base, toys: base.toys.map((t) => (what.split("+").includes(t.id) ? { ...t, ..."at" in t ? { at: add(t.at as number[]) } : { from: add((t as { from: number[] }).from), to: add((t as { to: number[] }).to) } } : t)) }) as Level;
  let s = 99; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, n = [0, 0, 0, 0], live = moves(l); let best: number[] = [];
  for (let i = 0; i < N; i++) { const L = (0.12 + 0.88 * R()) * 0.235, a = (R() - 0.5) * 1.1, w = live ? 60 + Math.floor(R() * 900) : 0, q = pull(l, Math.sin(a) * L, Math.cos(a) * L); if (!q) continue; const r = play(l, q, w, undefined, true).stars; r.forEach((x, j) => { if (x) n[j]++; }); if (r.every(Boolean)) { n[3]++; best = [q.power, q.yaw]; } }
  parentPort!.postMessage(`${(workerData.one as string).padEnd(16)} ${n.map((x) => `${((x / N) * 100).toFixed(1)}%`.padStart(7)).join("")}   ${best.map((x) => x.toFixed(2)).join(" ")}`);
} else { const todo = tries.map((one, i) => ({ one, i })), out: string[] = []; await Promise.all([0, 1, 2, 3].map(async () => { for (let t = todo.shift(); t; t = todo.shift()) await new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { args: process.argv.slice(2), one: t!.one } }); w.on("message", (m) => { out[t!.i] = m; }); w.on("error", no); w.on("exit", () => ok()); }); })); console.log(`${id} ${what}: 1st 2nd 3rd all`); console.log(out.join("\n")); }
