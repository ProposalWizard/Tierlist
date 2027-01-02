/**
 * Second kicks start from wherever the first one really stopped. This takes many different first
 * kicks that worked and checks the second can be won from where each of them left the ball.
 *   npx tsx tools/toss/landings.mts            every level with a second kick
 *   npx tsx tools/toss/landings.mts s10 --v    one level, every landing written out
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { pull } from "../../lib/toss/aim";
import { leg, legFrom, legsOf } from "../../lib/toss/legs";
import { moves, play } from "../../lib/toss/play";
import { LEVELS } from "../../lib/toss/worlds";
import type { Level } from "../../lib/toss/types";

const HOW_MANY = 16, KICKS = 260, SECS = 40;
if (!isMainThread) {
  const l = LEVELS.find((x) => x.id === workerData)!; let s = 4242; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, t0 = Date.now();
  const any = (g: Level) => { const L = (0.12 + 0.88 * R()) * 0.235, a = (R() - 0.5) * 1.6, k = pull(g, Math.sin(a) * L, Math.cos(a) * L); return k && { k, w: moves(g) ? 60 + Math.floor(R() * 500) : 0 }; };
  const a = leg(l, 0), rows: { at: number[]; secs: number; won: number[] }[] = []; let lost = 0;
  for (let i = 0; i < 9000 && rows.length < HOW_MANY && Date.now() - t0 < SECS * 1000; i++) {
    const q = any(a); if (!q || !play(a, q.k, q.w, undefined, true).in) continue; const r = play(a, q.k, q.w), g = legFrom(l, 1, r.sim); if (r.sim.lost) { lost++; continue; }
    const won = [0, 0, 0]; let n = 0; for (; n < KICKS; n++) { const z = any(g); if (z) play(g, z.k, z.w, undefined, true).stars.forEach((x, j) => { if (x) won[j]++; }); }
    rows.push({ at: g.ball, secs: r.sim.air - (r.sim.events.find((e) => e.e === "in")?.t ?? 0), won: won.map((x) => (100 * x) / n) });
  }
  parentPort!.postMessage({ id: l.id, name: l.name, rows, lost });
} else {
  const ids = process.argv.slice(2).filter((x) => !x.startsWith("--")), v = process.argv.includes("--v"), todo = LEVELS.filter((l) => legsOf(l) > 1 && (!ids.length || ids.includes(l.id))).map((l) => l.id);
  await Promise.all([0, 1, 2, 3].map(async () => { for (let id = todo.shift(); id; id = todo.shift()) await new Promise<void>((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: id }); w.on("exit", () => ok()); w.on("message", (m) => {
    const f = (g: (r: (typeof m.rows)[0]) => number) => m.rows.map(g) as number[], no = [0, 1, 2].map((j) => f((r) => r.won[j]).filter((x) => !x).length), mid = [0, 1, 2].map((j) => (f((r) => r.won[j]).reduce((p, c) => p + c, 0) / m.rows.length).toFixed(1));
    console.log(`${m.id} ${m.name}: ${m.rows.length} landings, ${m.lost} ran away, stops after ${(f((r) => r.secs).reduce((p, c) => p + c, 0) / m.rows.length).toFixed(1)} s (longest ${Math.max(...f((r) => r.secs)).toFixed(1)}) · random kicks that win ${mid.join("% ")}% · landings nobody won from ${no.join(" ")}`);
    if (v) for (const r of m.rows) console.log("   ", r.at.map((x: number) => x.toFixed(1)).join(","), r.secs.toFixed(1), r.won.map((x: number) => x.toFixed(1)).join(" "));
  }); }); }));
}
