/**
 * Can you take every kick from where you are standing? For every kick of every level: is the ball low in the
 * picture, the target above it, nothing in between, and the camera not inside something? Second kicks are checked from many places
 * the first one can really leave the ball.
 *   npx tsx tools/toss/views.mts            every level
 *   npx tsx tools/toss/views.mts p03 --v    one level, every landing written out
 */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { pull } from "../../lib/toss/aim";
import { leg, legFrom, legsOf } from "../../lib/toss/legs";
import { moves, play } from "../../lib/toss/play";
import { BALL_R, type Sim } from "../../lib/toss/sim";
import type { Kick, Level } from "../../lib/toss/types";
import { eyesOf, judge, Sight } from "../../lib/toss/view";
import { LEVELS } from "../../lib/toss/worlds";

/** Different first kicks that all worked, spread out over where they leave the ball. */
export function landings(l: Level, n: number, secs: number): { sim: Sim; secs: number; kick: Kick; wait: number }[] {
  let s = 4242; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, t0 = Date.now(), a = leg(l, 0), all: { sim: Sim; secs: number; kick: Kick; wait: number }[] = [];
  for (let i = 0; i < 40000 && all.length < n && Date.now() - t0 < secs * 1000; i++) {
    const L = (0.12 + 0.88 * R()) * 0.235, an = (R() - 0.5) * 1.6, k = pull(a, Math.sin(an) * L, Math.cos(an) * L), w = moves(a) ? 60 + Math.floor(R() * 500) : 0; if (!k || !play(a, k, w, undefined, true).in) continue;
    const r = play(a, k, w); if (!r.sim.lost) all.push({ kick: k, wait: w, sim: r.sim, secs: r.sim.air - (r.sim.events.find((e) => e.e === "in")?.t ?? 0) });
  }
  return all;
}
export const look = (g: Level) => { const S = new Sight(g), b = { x: g.ball[0], y: g.ball[1] + BALL_R, z: g.ball[2] }; return judge(S, eyesOf(g.cam), b, g.aim ? { x: g.aim[0], y: g.aim[1], z: g.aim[2] } : S.toys.find((t) => t.id === g.target)!.mouth()!.p, g.target, g.on); };
if (!isMainThread && workerData?.views) {
  const l = LEVELS.find((x) => x.id === workerData.views)!, out: string[] = []; let bad = 0; const one = look(leg(l, 0)); if (!one.ok) { bad++; out.push(`${l.id}: ${one.why.join(", ")}`); }
  if (legsOf(l) > 1) { const rows = landings(l, workerData.n, workerData.secs); let no = 0, ms = 0, longest = 0; for (const r of rows) { const t0 = performance.now(), g = legFrom(l, 1, r.sim); ms = Math.max(ms, performance.now() - t0); const j = look(g); longest = Math.max(longest, r.secs); if (!j.ok) no++; if (!j.ok || workerData.v) out.push(`   ${g.ball.map((x) => x.toFixed(2)).join(",")} from ${g.cam.at.map((x) => x.toFixed(1)).join(",")} fov ${g.cam.fov.toFixed(0)}: ${j.why.join(", ") || "ok"} (rolled ${r.secs.toFixed(1)} s)`); } out.push(`${l.id} kick 2: ${rows.length} landings, ${no} poor views, longest roll ${longest.toFixed(1)} s, worked out in at most ${ms.toFixed(0)} ms`); bad += no; }
  parentPort!.postMessage({ out, bad });
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2).filter((x) => !x.startsWith("--")), v = process.argv.includes("--v"), todo = LEVELS.filter((l) => !ids.length || ids.includes(l.id) || ids.includes(l.set)).map((l) => l.id); let bad = 0;
  await Promise.all([0, 1, 2].map(async () => { for (let id = todo.shift(); id; id = todo.shift()) await new Promise<void>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { views: id, n: 24, secs: 15, v } }); w.on("error", no); w.on("exit", () => ok()); w.on("message", (m) => { bad += m.bad; for (const x of m.out) console.log(x); }); }); }));
  console.log(bad ? `${bad} poor views` : "views: ok"); process.exit(bad ? 1 : 0);
}
