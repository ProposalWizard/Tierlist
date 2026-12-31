/**
 * LIVE MATCH: the Moments mode, start to report, a robot playing. Every moment must end by itself
 * and the run must reach its report.   npx tsx tests/star/liveMoments.mts [runs] [first seed]
 */
import { Session, type Report } from "../../lib/star/live/session";
import { noView, robot } from "./liveSits.mts";
const N = Number(process.argv[2] ?? 3), from = Number(process.argv[3] ?? 1);
for (let i = 0; i < N; i++) {
  const s = new Session({ mode: "moments", style: "striker", name: "You", level: 1, rain: 0, seed: from * 100 + i, cam: "close", minutes: 8 }); s.view = noView();
  let end: Report | null = null, t = 0, since = 0, done = 0; s.onEnd = (r) => { end = r; }; const m = { wait: 0.3 }, seen: string[] = [];
  while (!end && t < 600) {
    robot(s, m, 1 / 60); s.frame(1 / 60); t += 1 / 60; since += 1 / 60; const h = s as unknown as { verdict: unknown };
    if (h.verdict && since > 0.5) { done++; seen.push(since.toFixed(0)); s.next(); since = 0; }
  }
  if (!end || done !== 8) { console.error(`FAIL run ${i}: ${done} moments, report ${!!end}`); process.exitCode = 1; }
  console.log(`moments run ${i}: ${done} played in ${(t / 60).toFixed(1)} min, won ${(s as unknown as { sitWon: number }).sitWon}, seconds each ${seen.join(" ")}`);
}
