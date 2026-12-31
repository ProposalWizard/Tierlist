/**
 * NO DEAD SWIPES (RUL-3D-050): 100 drawings at random moments of real runs, drawn the way a thumb draws, read as the glass
 * reads them. From the thumb going down to the move starting.  npx tsx scripts/skill-wait.mts [N]
 */
import { servedChances } from "../lib/star/fhr/servedChances";
import { newCarry, stepCarry, skillCarry, fillTeams, carryMates, roomToRun } from "../lib/star/carry";
import { INPUTS, drawDown, drawMove, drawRest, drawUp, runWay, type Read } from "../lib/star/skillInputs";
import { mulberry32 } from "../lib/star/season";
import { human } from "../tests/star/skillInputs.mts";
const N = Number(process.argv[2]) || 100, pool = servedChances({ count: 900, seed: 29 }).filter((c) => ["long_range", "through_ball", "midfield_pass", "buildup"].includes(c.sc.kind) && roomToRun(c.sc));
const waits: { s: number; at: string }[] = []; let never = 0, runs = 0, cut = 0;
for (let i = 0; waits.length + never < N && i < 5000; i++) {
  const r = mulberry32(i * 77 + 3), sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)), technique = [40, 65, 90][i % 3]; fillTeams(sc, mulberry32(700 + i)); runs++;
  const c = newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique, pace: 65, opp: [45, 65, 85][(i >> 2) % 3] }, rng: mulberry32(i + 5) });
  let way = 0; const step = () => { if (r() < 0.02) way = (r() - 0.5) * 2.4; c.stick = r() < 0.001 ? null : { x: Math.sin(way), y: -Math.cos(way) }; stepCarry(c, 1 / 60); };
  for (let j = 0; j < 6 && waits.length + never < N; j++) {
    for (let k = 0; k < 3 + r() * 80 && !c.end; k++) step();
    if (c.end || c.p.y < 6) break;
    const h = human(INPUTS[Math.floor(r() * INPUTS.length)], r() < 0.5 ? 1 : -1, r).path, t0 = h[0].t, d = drawDown(h[0], runWay(c.was[0].h)), n0 = c.shown?.n ?? 0, far = Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y), at = c.air ? "ball in the air" : c.move ? "in a move" : !c.touches ? "pass not met yet" : far > 1.4 ? "ball ahead" : "on the ball";
    let p = 1, s = -1, done = false; const ask = (q: Read | null, more: boolean) => { if (q) skillCarry(c, q, more); };
    for (let k = 1; k < 240 && !c.end; k++) {
      const now = t0 + (k * 1000) / 60; let m = null; while (p < h.length && h[p].t <= now) m = h[p++];
      const had = !!d.got; if (m && p < h.length) ask(drawMove(d, m, 390), had); if (p >= h.length && !done) { done = true; ask(drawUp(d, h[h.length - 1], 390), had); } ask(drawRest(d, now), true);
      step(); if (s < 0 && (c.shown?.n ?? 0) > n0 && !c.shown!.turn) { s = k / 60; } if (s >= 0 && done) break;
    }
    if (s >= 0) { waits.push({ s, at }); } else if (c.end) cut++; else never++;
  }
}
const all = waits.map((w) => w.s).sort((a, b) => a - b), q = (u: number) => all[Math.min(all.length - 1, Math.floor(all.length * u))].toFixed(2);
console.log(`${all.length + never} drawings in ${runs} runs (${cut} more were cut off by a tackle or the run ending)`);
console.log(`started inside 0.3 s of the thumb going down: ${all.filter((s) => s <= 0.3).length}; middle one ${q(0.5)} s, 9 in 10 ${q(0.9)} s, longest ${q(1)} s; never: ${never}`);
for (const k of [...new Set(waits.map((w) => w.at))]) { const w = waits.filter((x) => x.at === k).map((x) => x.s).sort((a, b) => a - b); console.log(`  ${k.padEnd(18)} ${w.length}: inside 0.3 s ${w.filter((s) => s <= 0.3).length}, longest ${w[w.length - 1].toFixed(2)} s`); }
