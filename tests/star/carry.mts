/** Running with the ball in the chance itself (lib/star/carry.ts). */
import assert from "node:assert";
import { newCarry, stepCarry, stepLost, flickCarry, fillTeams, carryMates, bowOf, skillCarry, CARRY } from "../../lib/star/carry";
import { servedChances } from "../../lib/star/fhr/servedChances";
import { INPUTS } from "../../lib/star/skillInputs";
import { mulberry32 } from "../../lib/star/season";
const pool = servedChances({ count: 120, seed: 29 }).filter((c) => c.sc.kind === "long_range" || c.sc.kind === "through_ball");
assert(pool.length > 8);
const fresh = (i: number) => {
  const sc = JSON.parse(JSON.stringify(pool[i % pool.length].sc)); fillTeams(sc, mulberry32(i));
  return { sc, c: newCarry({ you: sc.player, ball: sc.ball, men: sc.defenders, mates: carryMates(sc), keeper: sc.keeper, test: { technique: 65, pace: 65, opp: 65 }, rng: mulberry32(i + 9) }) };
};
let lost = 0;
for (let i = 0; i < 30; i++) {
  const { sc, c } = fresh(i);
  assert.equal(sc.defenders.length, 10); assert(carryMates(sc).length >= 9, "everybody is there");
  let b0 = { ...c.ball };
  for (let k = 0; k < 240 && !c.end && c.p.y > 8; k++) {
    if (k % 50 === 25) flickCarry(c, { x: k % 100 === 25 ? 1 : -1, y: -0.6 });
    stepCarry(c, 1 / 60);
    const v = Math.hypot(c.v.x, c.v.y);
    assert(v <= c.burst + 0.01, `never faster than his burst: ${v}`);
    assert(Math.hypot(c.ball.x - b0.x, c.ball.y - b0.y) < 0.6, "the ball never jumps"); b0 = { ...c.ball };
    assert(Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) < 3, "the ball stays his");
    for (const m of c.men) assert(Math.hypot(m.o.x - c.p.x, m.o.y - c.p.y) > CARRY.body - 0.12, "nobody inside you");
  }
  if (c.end && c.end.by >= 0) { lost++; const w = c.men[c.end.by]; for (let k = 0; k < 60; k++) stepLost(c, 1 / 60); assert(Math.hypot(c.ball.x - w.o.x, c.ball.y - w.o.y) < 1.4, "the ball goes with the winner"); }
}
assert(lost > 3, "you can lose it");
{ // aiming slows the clock, at once
  const { c } = fresh(3); for (let k = 0; k < 30; k++) stepCarry(c, 1 / 60);
  c.aiming = true; for (let k = 0; k < 6; k++) stepCarry(c, 1 / 60);
  assert(c.rate < 0.4, `slow in a tenth of a second: ${c.rate}`);
}
{ // THE SAME INPUT IS THE SAME MOVE (RUL-3D-050), man near or not, whatever he did before; not got it: the easy one; both sides
  const run = (technique: number) => { const c = newCarry({ you: { x: 34, y: 80 }, ball: { x: 34, y: 79.2 }, v: { x: 0, y: -5 }, men: [], mates: [], keeper: { x: 34, y: 1 }, test: { technique, pace: 65, opp: 65 }, rng: mulberry32(5) }); c.stick = { x: 0, y: -1 }; for (let k = 0; k < 40; k++) stepCarry(c, 1 / 60); return c; };
  for (const technique of [40, 65, 90]) for (const input of INPUTS) for (const side of [-1, 1] as const) {
    const c = run(technique); let up = 0, far = 0; const secs: number[] = [];
    for (let i = 0; i < 3; i++) {
      c.stick = null; assert(skillCarry(c, { input, side, off: 0 })); let k = 0; const n = c.did.length;
      for (; k < 150; k++) { stepCarry(c, 1 / 60); up = Math.max(up, c.air?.z ?? 0); far = Math.max(far, Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y)); if (c.did.length >= n && c.move) secs[i] = c.move.len; }
      assert.equal(c.did.length, i + 1, `${input.id} ${technique}: one move`);
    }
    const did = new Set(c.did); assert.equal(did.size, 1, `${input.id}: ${c.did}`);
    if (technique >= input.needs) assert(did.has(input.id)); else assert(INPUTS.find((q) => did.has(q.id))!.strokes.length === 1);
    if (did.has("rainbow")) { assert(up > 1.95 && up < 3.4, `over a head: ${up}`); assert(far > 0.8 && far < 4, `it goes on ahead of him, never out of his reach: ${far}`); assert(Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) < 2.2, "and has it again"); } else assert.equal(up, 0);
  }
  // the first stroke starts at once and turns into the bigger one, one move in all
  const q = (id: string) => INPUTS.find((i) => i.id === id)!;
  for (const [a, b] of [["stopgo", "dragback"], ["stopgo", "rainbow"], ["stepover", "fakeshot"], ["ballroll", "elastico"]]) { const c = run(90); skillCarry(c, { input: q(a), side: 1, off: 0 }); stepCarry(c, 1 / 60); assert.equal(c.move!.id, a); for (let k = 0; k < 9; k++) stepCarry(c, 1 / 60); skillCarry(c, { input: q(b), side: 1, off: 0 }, true); assert.equal(c.move!.id, b); assert.deepEqual(c.did, [b]); }
  // better: the same move, quicker
  const len = (t: number) => { const c = run(t); skillCarry(c, { input: q("stepover"), side: 1, off: 0 }); return c.move!.len; }; assert(len(90) < len(65) && len(65) < len(40));
  const c = run(65), n = c.did.length;
  flickCarry(c, { x: 0.7, y: -0.7 }); for (let k = 0; k < 8; k++) stepCarry(c, 1 / 60); flickCarry(c, { x: -0.7, y: -0.7 }); for (let k = 0; k < 60; k++) stepCarry(c, 1 / 60); assert.equal(c.did.length, n + 2, "one into the next");
}
// HE HAS A WEIGHT, and the ball is only his when a boot meets it. On his own on the grass:
const alone = (technique: number, pace: number) => newCarry({ you: { x: 34, y: 70 }, ball: { x: 34, y: 69 }, v: { x: 0, y: -5 }, men: [], mates: [], keeper: { x: 34, y: 1 }, test: { technique, pace, opp: 65 }, rng: mulberry32(5) });
const go = (c: ReturnType<typeof alone>, s: { x: number; y: number }, t: number, f?: () => void) => { c.stick = s; for (let k = 0; k < t * 60; k++) { stepCarry(c, 1 / 60); f?.(); } };
// the pass that reaches him to one side, or behind, with him moving the other way: he has it in half a second, and it stays his
for (const [bx, by, vx, vy] of [[1.5, -0.4, -2.4, 0], [-1.4, 0.3, 2, -3], [0.2, 1.2, 0, -5], [0.6, -1.6, 0, -1], [-1.6, -0.5, 3, -4]]) for (const s of [{ x: 0, y: -1 }, { x: 0.8, y: -0.6 }]) {
  const c = newCarry({ you: { x: 34, y: 50 }, ball: { x: 34 + bx, y: 50 + by }, v: { x: vx, y: vy }, men: [], mates: [], keeper: { x: 34, y: 1 }, test: { technique: 65, pace: 65, opp: 65 }, rng: mulberry32(3) });
  go(c, s, 0.55); assert(c.touches > 0, `met in half a second: ${bx},${by}`); go(c, s, 1.5, () => assert(Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y) < 2.2, "and kept"));
}
/** Running flat out, then round by `deg`: how wide he goes (m), how slow he gets, and how much his shoulders have turned a tenth of a second in. */
const bend = (technique: number, deg: number) => {
  const c = alone(technique, 65); go(c, { x: 0, y: -1 }, 1.2);
  const x0 = c.p.x, y0 = c.p.y, a = (deg * Math.PI) / 180, to = { x: Math.sin(a), y: -Math.cos(a) }; let slow = 99, far = 0, on = 0, k = 0;
  go(c, to, 1.4, () => { slow = Math.min(slow, Math.hypot(c.v.x, c.v.y)); far = Math.max(far, y0 - c.p.y); if (++k === 6) on = c.move?.turn ? 90 : (Math.atan2(c.head.x, -c.head.y) * 180) / Math.PI; /* the boot is going down */ });
  return { slow, far, on, x: c.p.x - x0, end: (Math.atan2(c.v.x, -c.v.y) * 180) / Math.PI };
};
const soft = bend(65, 30), sharp = bend(65, 90), back = bend(65, 178);
assert(soft.slow > 6 && sharp.slow < 5 && back.slow < sharp.slow, `a sharp turn costs pace, a bend does not: ${soft.slow.toFixed(1)} ${sharp.slow.toFixed(1)} ${back.slow.toFixed(1)}`);
assert(sharp.on > 25, `seen in a tenth of a second: ${sharp.on.toFixed(0)}`);
assert(Math.abs(sharp.end - 90) < 12 && Math.abs(Math.abs(back.end) - 178) < 14, `and he gets there: ${sharp.end.toFixed(0)} ${back.end.toFixed(0)}`);
assert(bend(30, 90).far > bend(95, 90).far + 0.3, `technique turns tighter: ${bend(30, 90).far.toFixed(2)} ${bend(95, 90).far.toFixed(2)}`);
/** On a run that bends to and fro: how far ahead the ball is (m) as a rule and at its worst, and how many touches a second. */
const dribble = (technique: number) => { const c = alone(technique, 65), d: number[] = []; for (let i = 0; i < 8; i++) go(c, { x: i % 2 ? 0.8 : -0.8, y: -0.7 }, 0.8, () => d.push(Math.hypot(c.ball.x - c.p.x, c.ball.y - c.p.y))); d.sort((a, b) => a - b); return { mid: d[d.length >> 1], worst: d[d.length - 1], n: c.touches / c.t }; };
const poor = dribble(30), fine = dribble(95);
assert(poor.mid > fine.mid + 0.15 && poor.worst > fine.worst + 0.3, `technique keeps it close: ${JSON.stringify([poor, fine])}`);
assert(fine.n > 2 && fine.n < 8, `it is touched, not glued: ${fine.n.toFixed(1)} a second`);
const slowMan = alone(65, 30), quick = alone(65, 95); go(slowMan, { x: 0, y: -1 }, 2); go(quick, { x: 0, y: -1 }, 2); assert(slowMan.p.y - quick.p.y > 1.8, `pace gets away: ${(slowMan.p.y - quick.p.y).toFixed(1)} m in 2 s`);
{ const c = alone(65, 65); go(c, { x: 0, y: -1 }, 1); const v = Math.hypot(c.v.x, c.v.y); c.stick = null; for (let k = 0; k < 60; k++) stepCarry(c, 1 / 60); assert(Math.hypot(c.v.x, c.v.y) < v * 0.7, "thumb off: he eases down"); }
assert.equal(bowOf([{ x: 0, y: 0 }, { x: 0, y: 30 }, { x: 0, y: 60 }, { x: 0, y: 90 }]), 0);
assert(bowOf([{ x: 0, y: 0 }, { x: 20, y: 30 }, { x: 20, y: 60 }, { x: 0, y: 90 }]) * bowOf([{ x: 0, y: 0 }, { x: -20, y: 30 }, { x: -20, y: 60 }, { x: 0, y: 90 }]) < 0);
{ // NO RUN LASTS FOR EVER: nothing pressed, straight on to the goal line, along a touchline, round and round
  const ways: [string, (t: number) => { x: number; y: number } | null][] = [["nothing", () => null], ["forward", () => ({ x: 0, y: -1 })], ["left", () => ({ x: -1, y: 0 })], ["right and up", () => ({ x: 1, y: -1 })], ["round", (t) => ({ x: Math.cos(t), y: Math.sin(t) })], ["back", () => ({ x: 0, y: 1 })]];
  const out: string[] = [];
  for (const [name, way] of ways) { let most = 0, slide = 0; for (let i = 0; i < 12; i++) { const { c } = fresh(i); let k = 0;
    for (; k < 60 * 40 && !c.end; k++) { const was = c.men.map((m) => ({ ...m.o })); c.stick = way(k / 60); stepCarry(c, 1 / 60); c.men.forEach((m, j) => { slide = Math.max(slide, Math.hypot(m.o.x - was[j].x, m.o.y - was[j].y) * 60); }); }
    assert(c.end, `${name} (${i}) never ends`); most = Math.max(most, k / 60); }
    out.push(`${name} ${most.toFixed(1)}s`); void slide; }
  console.log("  the longest run, by what you do:", out.join(", "));
}
console.log("carry: ok");
