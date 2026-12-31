/** How your player moves in the build-up before the ball reaches him: does he hold a place and make one run, or follow the ball about?
 *  npx tsx scripts/chase-measure.mts [count] */
import { servedChances } from "../lib/star/fhr/servedChances";
import { fhrBuildUpFor } from "../lib/star/fhr/buildUp";
const style = process.argv[3] as "long" | "tiki" | "carry" | undefined;
const bad: string[] = [];
const rows: Record<string, number[][]> = {};
for (const c of servedChances({ count: Number(process.argv[2] ?? 150), seed: 29 })) {
  const L = fhrBuildUpFor(JSON.parse(JSON.stringify(c.sc)), c.moment, undefined, style ? { style } : {}); if (!L) continue;
  const dt = 0.1; let run = 0, toBall = 0, moving = 0, turns = 0, near = 0, n = 0, top = 0, hx = 0, hy = 0, has = false;
  const p0 = L.posAt("you", 0), p1 = L.posAt("you", L.durS);
  for (let t = dt; t <= L.durS - 1.2; t += dt) {
    const a = L.posAt("you", t - dt)!, b = L.posAt("you", t)!, q = L.ballAt(t) as { x: number; y: number }; if (!a || !b) continue;
    const vx = b.x - a.x, vy = b.y - a.y, d = Math.hypot(vx, vy), bx = q.x - b.x, by = q.y - b.y, l = Math.hypot(bx, by); n++;
    run += d; top = Math.max(top, d / dt); if (l < 5) near++;
    if (d / dt > 1.5) { moving++; if ((vx * bx + vy * by) / (d * l || 1) > 0.7) toBall++;
      if (has && (vx * hx + vy * hy) / d < 0.5) turns++; hx = vx / d; hy = vy / d; has = true; }
  }
  const net = Math.hypot(p1!.x - p0!.x, p1!.y - p0!.y);
  if (moving > 4 && toBall / moving > 0.6) bad.push(`${c.sc.kind} ${L.signature} owners ${L.owners.join(">")} run ${run.toFixed(0)} m, ${moving} moving, near ${near}/${n}, tries ${L.tries}, passes ${L.acts.filter((a) => a.type === "pass").map((a) => a.t0.toFixed(1) + "-" + a.t1.toFixed(1)).join(" ")} dur ${L.durS.toFixed(1)}`);
  if (n > 5) (rows[c.sc.kind] ??= []).push([L.durS, run, run / Math.max(1, net), (100 * toBall) / Math.max(1, moving), (100 * near) / n, turns, top]);
}
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return [s[s.length >> 1], s[Math.floor(s.length * 0.9)]].map((v) => v.toFixed(1)).join(" / "); };
console.log("typical / worst tenth".padEnd(24), "seconds | metres run | run ÷ net | % of run at the ball | % within 5 m | sharp turns | top speed");
for (const [k, r] of Object.entries(rows)) console.log(k.padEnd(16), String(r.length).padEnd(5), [0, 1, 2, 3, 4, 5, 6].map((i) => med(r.map((x) => x[i]))).join(" | "));

console.log(`\nstill mostly at the ball: ${bad.length}`); for (const b of bad.slice(0, 14)) console.log("  " + b);
