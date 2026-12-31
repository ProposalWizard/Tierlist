/** Shots at the end of a run with the ball, defenders stopping dead after the kick against running out of their pace, and that during your swing too.  npx tsx scripts/carry-goals.mts [N] */
import { servedChances } from "../lib/star/fhr/servedChances";
import { newCarry, stepCarry, flickCarry, fillTeams, carryMates, manAhead, runOut } from "../lib/star/carry";
import { stepDefenders, stepKeeper, stepReactions, stepBall, launch } from "../lib/star/canvasEngine";
import { mulberry32 } from "../lib/star/season";
const N = Number(process.argv[2]) || 400, pool = servedChances({ count: 300, seed: 29 }).filter((c) => ["long_range", "through_ball"].includes(c.sc.kind));
for (const [who, technique, pace] of [["weak", 40, 50], ["middle", 65, 65], ["strong", 90, 85]] as const) for (const [out, hold] of [[false, 0], [true, 0], [true, 7]] as const) {
  const res: Record<string, number> = {}; let shots = 0;
  for (let i = 0; i < N; i++) {
    const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)), r = mulberry32(500 + i), h = mulberry32(90 + i), z = mulberry32(7 + i);
    fillTeams(sc, r);
    const c = newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique, pace, opp: 65 }, rng: r });
    const till = 15 + h() * 7; let at = 0;
    for (let k = 0; k < 720 && !c.end && c.p.y > till; k++) {
      const m = manAhead(c); c.stick = { x: (34 - c.p.x) * 0.05, y: -1 };
      if (m && Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) < 3.4 && c.t > at) { const s = m.o.x > c.p.x ? -1 : 1, a = (30 + h() * 65) * Math.PI / 180; flickCarry(c, { x: s * Math.sin(a), y: -Math.cos(a) }); at = c.t + 0.8; }
      stepCarry(c, 1 / 60);
    }
    if (c.end) continue;
    shots++; c.aiming = true; for (let k = 0; k < 28 && !c.end; k++) stepCarry(c, 1 / 60);
    if (c.end) { res.tackled = (res.tackled ?? 0) + 1; continue; }
    const men = c.men.map((m) => ({ o: m.o, v: { ...m.v } })), x = 34 + (h() < 0.5 ? -1 : 1) * 2.7;
    const ball = launch(sc, { x: x - sc.ball.x, y: -sc.ball.y }, 0.8, { cx: 0, cy: -0.05 } as never, { technique, power: 65 } as never, z);
    const shot = { from: { x: sc.ball.x, y: sc.ball.y }, dir: { x: x - sc.ball.x, y: -sc.ball.y } };
    for (let k = 0; k < hold; k++) runOut(men, shot, 1 / 60); // (while his leg comes through, 0.12 s)
    let o = null; for (let k = 0; k < 480 && !o; k++) { if (out) runOut(men, shot, 1 / 60); stepDefenders(sc, 1 / 60, ball.pos, false, ball); stepKeeper(sc, 1 / 60); stepReactions(sc, ball, 1 / 60, z); o = stepBall(ball, sc, z, 1 / 60); }
    res[o ?? "none"] = (res[o ?? "none"] ?? 0) + 1;
  }
  console.log(who, hold ? "and during the swing" : out ? "run out  " : "stop dead", `shots ${shots}: goals per 100 ${((100 * ((res.goal ?? 0) + (res.rebound ?? 0))) / shots).toFixed(1)}`, JSON.stringify(res));
}
