/** The away day: npx tsx tests/club/awayday.mts. The ground can be got into with all five, everything in the way catches, more men win more, nothing ever sticks. */
import assert from "node:assert/strict";
import { GROUNDS } from "../../lib/club/awayday/ground";
import { DT, GetIn } from "../../lib/club/awayday/getin";
import { Match, STEP, stars, type End } from "../../lib/club/awayday/match";
import { MINE, THEIRS } from "../../lib/club/awayday/teams";
import { Runner, Thumb } from "../../lib/club/awayday/bots";
let n = 0; const ok = (what: string, f: () => void) => { f(); n++; console.log(`ok  ${what}`); };
const go = (g: GetIn, f: (g: GetIn) => void) => { let i = 0; while (!g.over && i++ < 90 / DT) { f(g); g.step(); } assert(g.over, "never ended"); return g; };
ok("both ways round get men in, on every ground, and the short one is quicker", () => { for (const d of GROUNDS) { const r = [0, 1].map((w) => { const b = new Runner(w), g = new GetIn(d); let ran = 0, was = [g.lead!.x, g.lead!.y]; go(g, (q) => { const l = q.lead; if (l) { ran += Math.hypot(l.x - was[0], l.y - was[1]); was = [l.x, l.y]; } b.step(q); }); console.log(`    ${d.club} ${d.ways[w].name}: ${g.got.length} in, ${ran.toFixed(0)} m, ${g.t.toFixed(1)} s, caught by ${g.men.filter((m) => m.by).map((m) => m.by).join(" ") || "nobody"}`); assert(g.got.length >= 4); return ran; }); assert(r[0] < r[1]); } });
ok("a man left standing in each thing is caught by it", () => {
  const put = (x: number, y: number) => { const g = new GetIn(GROUNDS[0], 1); g.men[0].x = x; g.men[0].y = y; const seen = go(g, () => undefined); return seen.men[0].by; }, G = GROUNDS[0];
  G.stewards.forEach((s, i) => assert.equal(put((s.path[0][0] + s.path[1][0]) / 2, (s.path[0][1] + s.path[1][1]) / 2), "torch", `steward ${i}`)); G.sprinklers.forEach((s, i) => assert.equal(put(s.at[0], s.at[1]), "water", `sprinkler ${i}`)); assert.equal(put(-7.6, 12), "gate"); assert.equal(put(2, 30), "time", "the store is a dead end, not a trap"); });
ok("the door is shut until somebody stands on its button", () => { const g = new GetIn(GROUNDS[0], 1); g.men[0].x = -5.6; g.men[0].y = 33.6; for (let i = 0; i < 60; i++) { g.push = [0, 1]; g.step(); if (g.men[0].y > 34.4) assert.fail("walked through"); } });
ok("the same thumb always gives the same day", () => { const r = [0, 1].map(() => { const b = new Runner(1), g = go(new GetIn(GROUNDS[0]), (q) => b.step(q)); return JSON.stringify(g.men); }); assert.equal(r[0], r[1]); });
/** whoever got in: a different few each time */
const who = (men: number, seed: number) => { const out = new Set<number>(); for (let k = seed * 7 + 3; out.size < 5 - men; k = k * 31 + 11) out.add(Math.abs(k >> 2) % 5); return MINE.filter((_, i) => !out.has(i)); };
const day = (men: number, seed: number) => { const m = new Match(who(men, seed), THEIRS(seed), seed * 77 + 5), t = new Thumb(seed); let real = 0, i = 0; while (m.phase !== "done" && i++ < 60 * 200) { t.step(m); m.step(); real += STEP / m.rate; } assert.equal(m.phase, "done", "stuck"); return { m, real }; };
ok("more men win more; nothing sticks in 1500 matches", () => {
  const w: number[] = [], N = 300; for (const men of [5, 4, 3, 2, 1]) { let win = 0, three = 0, us = 0, them = 0, s = 0; const a: Partial<Record<End, number>> = {}, d: Partial<Record<End, number>> = {}; for (let k = 0; k < N; k++) { const { m, real } = day(men, k); s += real; us += m.score[0]; them += m.score[1]; const q = stars(men, m.score[0], m.score[1]); if (q >= 2) win++; if (q === 3) three++; m.list.forEach((g) => { const o = g.mine ? a : d; o[g.end!] = (o[g.end!] ?? 0) + 1; }); } w.push(win / N); const say = (o: typeof a, of: number) => Object.entries(o).sort((p, q) => q[1] - p[1]).map(([k2, v]) => `${k2} ${Math.round((v / of) * 100)}%`).join(", "); console.log(`    ${men} men: win ${Math.round((win / N) * 100)}%, three stars ${Math.round((three / N) * 100)}%, ${(us / N).toFixed(2)} to ${(them / N).toFixed(2)}, ${(s / N).toFixed(0)} s\n      yours: ${say(a, N * 3)}\n      theirs: ${say(d, N * 2)}`); }
  assert(w[0] > w[1] && w[1] > w[2] && w[2] >= w[4]); assert(w[0] - w[2] > 0.15); });
console.log(`${n} checks passed`);
