/** The run with the ball, measured without a picture: a plain thumb plays N chances from the match's own list.  npx tsx scripts/carry-measure.mts [N] */
import { servedChances } from "../lib/star/fhr/servedChances";
import { newCarry, stepCarry, flickCarry, fillTeams, carryMates, manAhead } from "../lib/star/carry";
import { mulberry32 } from "../lib/star/season";
const N = Number(process.argv[2]) || 40, KINDS = ["long_range", "through_ball"];
const pool = servedChances({ count: 300, seed: 29 }).filter((c) => KINDS.includes(c.sc.kind));
const med = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1]?.toFixed(2);
for (const [who, technique, pace] of [["weak", 40, 50], ["middle", 65, 65], ["strong", 90, 85]] as const) for (const opp of [45, 85]) {
  const did: Record<string, number> = {}, past: number[] = [], whole: number[] = [], v0: number[] = [], top: number[] = [], beat: number[] = []; let lost = 0, shot = 0, twice = 0; const by: Record<string, number> = {};
  for (let i = 0; i < N; i++) {
    const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)), r = mulberry32(500 + i), h = mulberry32(90 + i);
    fillTeams(sc, r);
    const c = newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique, pace, opp }, rng: r });
    let at = 0, side = h() < 0.5 ? 1 : -1;
    const vs: number[] = [];
    const late = Number(process.env.LATE) || 0;
    for (let k = 0; k < 60 * 12 && !c.end; k++) {
      if (c.t < late) { stepCarry(c, 1 / 60); continue; }
      const m = manAhead(c), goalward = { x: (34 - c.p.x) * 0.05, y: -1 };
      c.stick = m && Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < 4.2 && !process.env.STRAIGHT ? { x: goalward.x * 0.5, y: -0.55 } : goalward;
      if (m && Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < 3.4 && c.t > at && !process.env.STRAIGHT) { side = h() < 0.75 ? (m.o.x + m.v.x * 0.3 > c.p.x ? -1 : 1) : -side; const a = (30 + h() * 65) * Math.PI / 180; flickCarry(c, { x: side * Math.sin(a), y: -Math.cos(a) }); at = c.t + 0.7 + h() * 0.4; }
      stepCarry(c, 1 / 60); vs.push(Math.hypot(c.v.x, c.v.y));
      if (c.p.y < 13 + h() * 0.2) { shot++; break; }
    }
    c.did.forEach((d, j) => { did[d] = (did[d] ?? 0) + 1; if (j && d === c.did[j - 1] && d !== "knock") twice++; });
    if (c.end) { if (process.env.WHY && c.end.by >= 0) { const m = c.men[c.end.by]; console.log(who, opp, `t ${c.t.toFixed(2)} flick ${(c.t - at + 0.9).toFixed(1)}s ago, did ${c.did.length}`, c.move ? `in ${c.move.id} ${(c.move.t / c.move.len).toFixed(2)}` : c.burstT > 0 ? `burst ${c.burstT.toFixed(2)}` : 'run', `man ${(m.o.x - c.p.x).toFixed(1)},${(m.o.y - c.p.y).toFixed(1)} from ${m.near ? 'front' : 'side'} v ${Math.hypot(m.v.x, m.v.y).toFixed(1)} home y ${m.home.y.toFixed(0)}`); } lost++; const n = c.end.by < 0 ? "keeper" : c.men[c.end.by].phase; by[n] = (by[n] ?? 0) + 1; } if (c.pastT !== null) past.push(c.pastT); whole.push(c.t); v0.push(vs.reduce((a, b) => a + b, 0) / vs.length); top.push(Math.max(...vs)); beat.push(c.beaten);
  }
  const n = Object.values(did).reduce((a, b) => a + b, 0);
  console.log(`${who} v ${opp}: to a shot ${shot}/${N}, lost ${lost} ${JSON.stringify(by)}; first man passed ${med(past)} s (${past.length} runs); whole ${med(whole)} s; average ${med(v0)} m/s, top ${med(top)}; men beaten ${med(beat)}; moves ${Object.keys(did).length}, most ${Math.round(100 * Math.max(...Object.values(did)) / n)}% of ${n}, same twice ${twice}`);
  if (who === "middle" && opp === 45) console.log("  ", JSON.stringify(did));
}
