/**
 * Can you get past a man? A simple thumb plays the test page's own chances.  npx tsx scripts/carry-bots.mts [N]
 * PLAIN steers for goal and round the nearest man in front, to the side he leaves, 0.2 s late, and does no trick.
 * FLICK is the same thumb with one snap of it as the first man comes.
 * STRAIGHT runs at the goal and does nothing at all.
 * HAND is a real one: it sees everything 0.35 s late, holds a way for half a second, is up to 25 degrees out, and only bends round him from 5 m.
 * Past him = goalside of the first man who came near, and still on the ball half a second later.
 */
import { servedChances } from "../lib/star/fhr/servedChances";
import * as now from "../lib/star/carry";
import { INPUTS } from "../lib/star/skillInputs";
import { mulberry32 } from "../lib/star/season";
const K: typeof now = process.env.OLD ? await import(process.env.OLD) : now;
if (process.env.BTUNE) Object.assign((await import("../lib/star/carryBrain")).BRAIN, JSON.parse(process.env.BTUNE));
if (process.env.TUNE) Object.assign(K.CARRY, JSON.parse(process.env.TUNE));
const { newCarry, stepCarry, flickCarry, fillTeams, carryMates } = K, N = Number(process.argv[2]) || 300;
const far = !process.env.OLD, all = servedChances({ count: far ? 900 : 300, seed: 29 }).filter((c) => (far ? ["long_range", "through_ball", "midfield_pass", "buildup"] : ["long_range", "through_ball"]).includes(c.sc.kind) && (c.sc.facing ?? "up") === "up" && c.sc.ball.y >= 23);
const good = (K as { roomToRun?: (sc: never) => boolean }).roomToRun, pool = good && !process.env.ALL ? all.filter((c) => good(c.sc as never)) : all;
/** MOVE=elastico: FLICK does this one every time (the first stroke's own move if he has not got it). */
const MOVE = INPUTS.find((i) => i.id === process.env.MOVE);
const med = (a: number[]) => [...a].sort((p, q) => p - q)[a.length >> 1]?.toFixed(1) ?? "-";
const start = pool.map((c) => c.sc.ball.y), ahead = pool.map((c) => Math.min(...c.sc.defenders.filter((d) => d.y < c.sc.ball.y).map((d) => Math.hypot(d.x - c.sc.ball.x, d.y - c.sc.ball.y))));
console.log(`${pool.length} of ${all.length} chances; ball ${med(start)} m out (middle one), nearest man in front ${med(ahead)} m`);
for (const bot of (process.env.BOTS ?? "straight,plain,flick,hand").split(",")) for (const [who, technique, pace] of ([["Weak", 40, 50], ["Middle", 65, 65], ["Strong", 90, 85]] as const).filter(([n]) => !process.env.WHO || n === process.env.WHO)) for (const [men, opp] of [["Easy", 45], ["Normal", 65], ["Top", 85]] as const) {
  let past = 0, shot = 0, near = 0, went = 0, dive = 0, ran = 0, keep = 0, two = 0, all = 0; const on: number[] = [], sp: number[] = [], gap: number[] = [];
  for (let i = 0; i < N; i++) {
    const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)); fillTeams(sc, mulberry32(700 + i));
    const c = newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique, pace, opp }, rng: mulberry32(i * 31 + 7) });
    const late: now.Carry["p"][] = []; let flicked = false, side = 0, sideT = -9, first = -1, by = -1; const h = mulberry32(i * 17 + 3); let hold = { x: 0, y: -1 }, holdT = -9;
    for (let k = 0; k < 60 * 14 && !c.end; k++) {
      const goal = { x: (34 - c.p.x) / Math.max(8, c.p.y), y: -1 }; let w = goal, m: now.CarryMan | null = null, d = 7;
      for (const q of c.men) { const l = Math.hypot(q.o.x - c.p.x, q.o.y - c.p.y); if (q.o.y < c.p.y + 0.3 && l < d && q.phase !== "down") { d = l; m = q; } }
      if (m) {
        if (c.t - sideT > 0.7) { const s = m.o.x + m.v.x * 0.25 > c.p.x ? -1 : 1; if (s !== side) { side = s; sideT = c.t; } }
        const wall = c.p.x < 5 ? 1 : c.p.x > 63 ? -1 : side; w = { x: wall * (d < 4.5 ? 1.2 : 0.6), y: -1 };
        if (bot === "flick" && !flicked && d < 3.6 && c.t > 0.5) flicked = MOVE ? K.skillCarry(c, { input: MOVE, side: wall > 0 ? 1 : -1, off: 0 }) : flickCarry(c, { x: wall, y: -0.7 });
      }
      if (first < 0) first = c.men.findIndex((q) => q.near); else if (by < 0 && c.men[first].past) by = c.t;
      if (bot === "straight") w = goal;
      if (bot === "hand") {
        if (c.t - holdT > 0.5) { holdT = c.t; const e = (h() - 0.5) * 0.87, a = Math.atan2(w.y, w.x) + e; hold = m && d < 5 ? { x: Math.cos(a), y: Math.sin(a) } : { x: Math.sin(e) + goal.x * 0.5, y: -Math.cos(e) }; }
        w = hold;
      }
      late.push(w); const u = late[Math.max(0, late.length - (bot === "hand" ? 22 : 13))], l = Math.hypot(u.x, u.y); c.stick = c.t < 0.2 ? null : { x: u.x / l, y: u.y / l };
      const was = c.men.map((q) => q.phase);
      stepCarry(c, 1 / 60); c.men.forEach((q, j) => { if (q.phase === "lunge" && was[j] !== "lunge") went++; }); all++; if (c.men.filter((q) => Math.hypot(q.o.x - c.p.x, q.o.y - c.p.y) < 3.5).length > 1) two++; sp.push(Math.hypot(c.v.x, c.v.y)); gap.push(Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y));
      if (c.p.y < 14) { shot++; break; }
    }
    if (c.men.some((q) => q.near)) near++; if (c.end) { if (c.end.by < 0) keep++; else if (c.men[c.end.by].phase === "lunge") dive++; else ran++; }
    if (by >= 0 && (!c.end || c.t - by > 0.5)) past++; on.push(c.t);
  }
  console.log(`${bot} ${who.padEnd(6)} v ${men.padEnd(6)}: past the first man ${Math.round((past / N) * 100)}/100, to the box ${Math.round((shot / N) * 100)}, on the ball ${med(on)} s, ${med(sp)} m/s, ball ${med(gap)} m off (most ${Math.max(...gap).toFixed(1)}); two men within 3.5 m ${Math.round((two / all) * 100)}% of the time; ${(went / N).toFixed(1)} tackles tried a run; lost to a tackle ${Math.round((dive / N) * 100)}, ran into a man or lost the ball ${Math.round((ran / N) * 100)}, keeper ${Math.round((keep / N) * 100)}`);
}
