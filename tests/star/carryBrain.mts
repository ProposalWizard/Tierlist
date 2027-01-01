/** How their ten and your nine think while you run with the ball (lib/star/carryBrain.ts).  npx tsx tests/star/carryBrain.mts */
import assert from "node:assert";
import { newCarry, stepCarry, fillTeams, carryMates, type Carry } from "../../lib/star/carry";
import { BRAIN, FIELD, beatenBy, fallsFor, offsideAt } from "../../lib/star/carryBrain";
import { servedChances } from "../../lib/star/fhr/servedChances";
import { mulberry32 } from "../../lib/star/season";
const pool = servedChances({ count: 200, seed: 29 }).filter((c) => (c.sc.kind === "long_range" || c.sc.kind === "through_ball") && c.sc.ball.y > 30), N = 36;
assert(pool.length > 8);
type V = { x: number; y: number };
const far = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y);
const fresh = (i: number, opp = 65, seed = i + 9): Carry => { const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)); fillTeams(sc, mulberry32(i)); return newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique: 65, pace: 65, opp }, rng: mulberry32(seed) }); };
const run = (c: Carry, s: number, stick: (t: number) => V, f?: (k: number) => void) => { for (let k = 0; k < s * 60 && !c.end && c.p.y > 12; k++) { c.stick = stick(c.t); stepCarry(c, 1 / 60); f?.(k); } };
const wander = (i: number) => { const r = mulberry32(i); let at = -1, d: V = { x: 0, y: -1 }; return (t: number) => { if (t > at) { at = t + 0.5; const a = (r() - 0.5) * 2; d = { x: Math.sin(a), y: -Math.cos(a) }; } return d; }; };
const hold = (t: number): V => ({ x: Math.cos(t * 1.3) * 0.35, y: Math.sin(t * 1.3) * 0.2 });

{ // the same seed and the same thumb: the same run, to the last metre
  const go = () => { const c = fresh(3); run(c, 3, wander(3)); return JSON.stringify([c.p, c.men.map((m) => m.o), c.mates.map((m) => m.o), c.keeper]); }; assert.equal(go(), go());
}
{ // REAL LEGS: no jumps, no slides, nobody inside anybody, everybody on the grass
  let hard = 0, all = 0;
  for (let i = 0; i < N; i++) { const c = fresh(i), who = [...c.men, ...c.mates]; let was = who.map((m) => ({ o: { ...m.o }, v: { ...m.v } }));
    run(c, 5, wander(i), () => { who.forEach((m, j) => { all++; if (far(m.v, was[j].v) * 60 > 9.5) hard++; assert(far(m.o, was[j].o) < 0.45, `nobody jumps: ${far(m.o, was[j].o).toFixed(2)}`); assert(Math.hypot(m.v.x, m.v.y) < 8.8, "nor runs faster than a man can"); assert(m.o.x > FIELD.left - 0.5 && m.o.x < FIELD.right + 0.5); });
      for (let a = 0; a < who.length; a++) for (let b = a + 1; b < who.length; b++) assert(far(who[a].o, who[b].o) > 0.7, "nobody inside anybody"); was = who.map((m) => ({ o: { ...m.o }, v: { ...m.v } })); }); }
  assert(hard / all < 0.06, `only a tackle is that sudden: ${((100 * hard) / all).toFixed(1)}%`);
}
{ // THEY WORK TOGETHER: one takes you on, one behind him, the line on one line; hold it and nobody dives in at once
  let n = 0, two = 0, both = 0, cover = 0, flat = 0, early = 0;
  for (let i = 0; i < N; i++) { const c = fresh(i); let lunged = 9; run(c, 3.6, hold, (k) => { if (c.men.filter((m) => m.phase === "wind" || m.phase === "lunge").length > 1) both++; if (lunged > 8 && c.men.some((m) => m.phase === "wind")) lunged = c.t; if (k < 130 || k % 6) return; n++;
      if (c.men.filter((m) => m.o.y < c.p.y && far(m.o, c.p) < 3).length > 1) two++;
      const f = c.men[c.brain.press], b = c.men[c.brain.cover]; if (far(b.o, { x: FIELD.mid, y: 0 }) < far(f.o, { x: FIELD.mid, y: 0 })) cover++;
      const ys = c.men.filter((_, j) => c.brain.man[j] === "line").map((m) => m.o.y); if (Math.max(...ys) - Math.min(...ys) < 4) flat++; }); if (lunged < 1.4) early++; }
  assert(both < 5, `never two going in at once: ${both}`); assert(two / n < 0.12, `one at a time: ${two} of ${n}`); assert(cover / n > 0.85, `somebody behind him: ${cover} of ${n}`); assert(flat / n > 0.7, `a line: ${flat} of ${n}`); assert(early < N * 0.5, `he holds you up: ${early}`);
}
{ // the line goes back when you run at it, and comes out when you turn away
  let back = 0, out = 0, k0 = 0; for (let i = 0; i < 20; i++) { const c = fresh(i); run(c, 0.8, hold); const a = c.brain.line; run(c, 1.2, () => ({ x: 0, y: -1 })); if (c.brain.line < a - 1) back++; const d = fresh(i); run(d, 1.5, hold); const b = d.brain.line; run(d, 1.6, () => ({ x: 0.2, y: 1 })); if (!d.end) { k0++; if (d.brain.line > b + 0.5) out++; } }
  assert(back > 15, `back: ${back} of 20`); assert(k0 < 3 || out > k0 * 0.7, `out: ${out} of ${k0}`);
}
{ // better men are harder to get past
  const past = (opp: number) => { let n = 0; for (let i = 0; i < 90; i++) { const c = fresh(i, opp, i * 7 + 1); run(c, 6, wander(i + 400)); if (c.beaten && !(c.end && c.t - (c.pastT ?? 0) < 0.5)) n++; } return n; }, weak = past(40), top = past(90);
  assert(weak > top + 8, `weak men ${weak}, top men ${top} of 90`);
}
{ // YOUR MEN: apart, onside, out of your way, somebody free and somebody behind you; and somebody goes in behind
  let n = 0, tight = 0, off = 0, mates = 0, way = 0, back = 0, runs = 0;
  for (let i = 0; i < N; i++) { const c = fresh(i); let went = false; run(c, 5, wander(i), (k) => { const g = c.brain.go; if (g.on && g.who >= 0 && c.mates[g.who].v.y < -3) went = true; if (k < 90 || k % 6) return; n++; const ln = offsideAt(c);
      if (c.mates.some((m, a) => c.mates.some((q, b) => b > a && far(m.o, q.o) < 3))) tight++;
      for (const m of c.mates) { mates++; if (m.o.y < ln - 0.5) off++; const x = m.o.x - c.p.x, y = m.o.y - c.p.y, on = x * c.head.x + y * c.head.y; if (on > 0 && on < 8 && Math.abs(x * c.head.y - y * c.head.x) < 1.2) way++; }
      if (c.mates.some((m) => m.o.y > c.p.y + 2 && far(m.o, c.p) < 18)) back++; }); if (went) runs++; }
  assert(tight / n < 0.12, `not in a bunch: ${tight} of ${n}`); assert(off / mates < 0.06, `onside: ${off} of ${mates}`); assert(way / n < 0.12, `out of your way: ${way} of ${n}`); assert(back / n > 0.7, `one behind you: ${back} of ${n}`); assert(runs > N * 0.5, `a run in behind: ${runs} of ${N}`);
}
{ // past a man near the box: somebody comes for the pull-back
  let n = 0, there = 0; for (let i = 0; i < 60; i++) { const c = fresh(i, 40); run(c, 7, (t) => ({ x: c.p.x < FIELD.mid ? -0.45 : 0.45, y: -1 })); if (c.end || c.p.y > 13 || !c.beaten) continue; n++; if (c.mates.some((m) => m.o.y > c.p.y - 2 && m.o.y < 25 && Math.abs(m.o.x - FIELD.mid) < 13 && far(m.o, c.p) > 5)) there++; }
  assert(n > 5 && there / n > 0.7, `the pull-back is on: ${there} of ${n}`);
}
{ // THE MAN ON THE BALL HAS HIS ROOM: none of his own runs over the ball or by his elbow, whichever way he turns
  let n = 0, close = 0, over = 0, hit = 0; for (let i = 0; i < 60; i++) { const c = fresh(i); let m = 9; run(c, 5, wander(i + 900), (k) => { if (k < 30) return; n++; for (const q of c.mates) { const d = far(q.o, c.p); m = Math.min(m, d); if (d < 3) close++; if (far(q.o, c.ball) < 1.2) over++; } }); if (m < 1.5) hit++; }
  assert(close / n < 0.04, `nearer than 3 m: ${((100 * close) / n).toFixed(1)}%`); assert(over / n < 0.003, `over the ball: ${over} of ${n}`); assert(hit <= 2, `by his elbow in ${hit} of 60`);
}
{ // THE RIGHT MOVE: a feint beats a man coming in, a stop and turn one running with you, a push past one flat on his feet; a wrong one hardly ever works
  const one = (v: V, m: V, phase: "holds" | "lunge" = "holds") => { const c = newCarry({ you: { x: 34, y: 40 }, ball: { x: 34, y: 39 }, v, men: [{ x: 34.5, y: 37 }], mates: [], keeper: { x: 34, y: 1 }, test: { technique: 65, pace: 65, opp: 65 }, rng: mulberry32(2) }); c.v = { ...v }; c.men[0].v = { ...m }; c.men[0].phase = phase; return { c, m: c.men[0] }; };
  for (const [a, want, right, wrong] of [[one({ x: 0, y: -5 }, { x: 0, y: 3 }), "feint", "stepover", "knock"], [one({ x: 0, y: -5 }, { x: 0, y: 0 }, "lunge"), "feint", "bodyfeint", "dragback"], [one({ x: 0, y: -6 }, { x: 0, y: -5.5 }), "stop", "cruyff", "stepover"], [one({ x: 0, y: -6 }, { x: 0, y: -0.5 }), "push", "knock", "chop"]] as const) {
    assert.equal(beatenBy(a.c, a.m), want); assert(fallsFor(a.c, a.m, right) > 3 * fallsFor(a.c, a.m, wrong), `${want}: ${fallsFor(a.c, a.m, right)} ${fallsFor(a.c, a.m, wrong)}`);
  }
}
{ // THE KEEPER: across with you, near his line while anybody is in the way, out when you are clean through
  const c = newCarry({ you: { x: 20, y: 24 }, ball: { x: 20, y: 23 }, v: { x: 0, y: -4 }, men: [{ x: 29, y: 6 }, { x: 24.5, y: 12 }, { x: 40, y: 10 }], mates: [], keeper: { x: 34, y: 1 }, test: { technique: 65, pace: 65, opp: 65 }, rng: mulberry32(2) });
  for (let k = 0; k < 40; k++) { c.stick = { x: 0, y: -0.1 }; stepCarry(c, 1 / 60); } assert(c.keeper.x < 33.7 && c.keeper.y < 4, `on your side: ${c.keeper.x.toFixed(1)}, ${c.keeper.y.toFixed(1)}`);
  const d = newCarry({ you: { x: 34, y: 22 }, ball: { x: 34, y: 21 }, v: { x: 0, y: -5 }, men: [{ x: 50, y: 30 }], mates: [], keeper: { x: 34, y: 1 }, test: { technique: 65, pace: 65, opp: 65 }, rng: mulberry32(2) });
  for (let k = 0; k < 70 && !d.end; k++) { d.stick = { x: 0, y: -1 }; stepCarry(d, 1 / 60); } assert(d.keeper.y > 3.5, `out to you: ${d.keeper.y.toFixed(1)}`);
}
assert(BRAIN.room > 4); console.log("carryBrain: ok");
