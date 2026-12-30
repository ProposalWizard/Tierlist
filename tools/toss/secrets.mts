/**
 * Can every hidden thing be hit? Kicks at random, then homes in the way somebody who has spotted it would.
 *   npx tsx tools/toss/secrets.mts [ids of levels] [--json: the kick for each, on stderr]
 * "by luck": out of random kicks. "aimed": out of small wobbles round the best kick (how fussy it is once you know).
 */
import { pull } from "../../lib/toss/aim";
import { leg } from "../../lib/toss/legs";
import { SECRETS } from "../../lib/toss/secrets";
import { Sim } from "../../lib/toss/sim";
import { LEVELS } from "../../lib/toss/worlds";
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--")); let bad = 0;
for (const S of SECRETS.filter((s) => !ids.length || ids.includes(s.level))) {
  const l = leg(LEVELS.find((x) => x.id === S.level)!, 0), id = `secret-${S.id}`; let s = 7; const R = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const go = (dx: number, dy: number) => { const k = pull(l, dx, dy); if (!k) return { d: 9, t: 0, won: false }; const sim = new Sim(l, true), c = sim.toy(id)!.parts[0].f.p; sim.kick(k); let d = 9; while (sim.phase !== "over" && sim.air < 4) { sim.step(); const p = sim.ball.p; d = Math.min(d, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z)); } const e = sim.events.find((x) => x.e === "does" && x.toy === id); return { d: e ? 0 : d, t: e && "t" in e ? e.t : 0, won: sim.events.some((x) => x.e === "in") }; };
  let n = 0, lucky = 0, both = 0, best = { x: 0, y: 0, d: 9, t: 0 }; const t0 = Date.now(), take = (x: number, y: number) => { const r = go(x, y); if (r.d < best.d) best = { x, y, d: r.d, t: r.t }; return r; };
  for (; n < 600 && Date.now() - t0 < 5000; n++) { const len = (0.12 + 0.88 * R()) * 0.235, a = (R() - 0.5) * 1.6, r = take(Math.sin(a) * len, Math.cos(a) * len); if (!r.d) { lucky++; if (r.won) both++; } }
  for (let w = 0.02, i = 0; best.d && i < 160; i++, w *= 0.985) take(best.x + (R() - 0.5) * w, best.y + (R() - 0.5) * w);
  let ok = 0; const N = 40, mid = { ...best }; for (let i = 0; i < N; i++) if (!go(mid.x + (R() - 0.5) * 0.012, mid.y + (R() - 0.5) * 0.012).d) ok++;
  console.log(`${S.level} ${S.name} (${S.as}): by luck ${((100 * lucky) / n).toFixed(1)}%, aimed ${Math.round((100 * ok) / N)}%${both ? `, ${both} also scored` : ""}${best.d ? `  NOBODY HIT IT (closest ${best.d.toFixed(2)} m)` : ""}`); if (best.d) bad++; if (process.argv.includes("--json")) console.error(`${S.level} ${best.x.toFixed(4)},${best.y.toFixed(4)} after ${best.t.toFixed(2)} s`);
}
process.exit(bad ? 1 : 0);
