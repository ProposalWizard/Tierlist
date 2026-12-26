/** LIVE MATCH: whole matches with no screen. Are they football? */
import { newMatch, step } from "../../lib/star/live/sim";
import { matchFor } from "../../lib/star/live/teams";
import { STEP } from "../../lib/star/live/base";
const N = Number(process.argv[2] ?? 6), seed0 = Number(process.argv[3] ?? 1);
const sum: Record<string, number> = {}; const add = (k: string, v: number) => { sum[k] = (sum[k] ?? 0) + v; };
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const S = newMatch(matchFor({ seed: seed0 + i, style: "striker", name: "You" })); let steps = 0; const kinds: Record<string, number> = {};
  while (S.phase !== "end" && steps < 60 * 3000) { step(S, STEP); steps++; for (const e of S.ev) kinds[e.k] = (kinds[e.k] ?? 0) + 1; S.ev.length = 0; for (const m of S.men) if (!Number.isFinite(m.x + m.y + m.vx)) throw new Error("lost a man"); if (!Number.isFinite(S.ball.x + S.ball.z)) throw new Error("lost the ball"); }
  if (S.phase !== "end") throw new Error("the match never ended");
  for (const t of [0, 1] as const) for (const [k, v] of Object.entries(S.stats[t])) add(k, v as number);
  for (const [k, v] of Object.entries(kinds)) add("ev:" + k, v); add("simSeconds", S.t); add("yourShots", S.me.shots);
  if (process.argv[4]) console.log(i, S.score.join("-"), "shots", S.stats[0].shots, S.stats[1].shots, "t", S.t.toFixed(0), "energy", (S.men.reduce((a, m) => a + m.energy, 0) / 22).toFixed(2));
}
for (const k of Object.keys(sum)) sum[k] = +(sum[k] / N).toFixed(2);
console.log(JSON.stringify(sum), "pass%", (sum.passOk / sum.passes * 100).toFixed(0), "save%", ((1 - sum.goals / sum.on) * 100).toFixed(0), "ms/match", ((Date.now() - t0) / N).toFixed(0));

// Is it football? Wide limits on the average of N matches (use 5 or more).
if (N >= 5) {
  const bad: string[] = []; const inside = (n: string, v: number, lo: number, hi: number) => { if (!(v >= lo && v <= hi)) bad.push(`${n} ${v.toFixed(2)} is outside ${lo} to ${hi}`); };
  inside("shots a match", sum.shots, 9, 30); inside("goals a match", sum.goals, 0.8, 6); inside("pass %", sum.passOk / sum.passes * 100, 70, 93); inside("save %", (1 - sum.goals / sum.on) * 100, 40, 85); inside("fouls", sum.fouls, 5, 30); inside("red cards", sum["ev:red"] ?? 0, 0, 1);
  if (bad.length) { console.error("FAIL " + bad.join("; ")); process.exitCode = 1; } else console.log("ok: it is football");
}
