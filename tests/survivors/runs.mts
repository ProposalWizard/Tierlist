/** Whole runs by a computer's thumb. `npx tsx tests/survivors/runs.mts curve|moves|rules [runs]` (no word: all three). Each part is about a minute. */
import assert from "node:assert/strict";
import { FULL, MOVE_IDS, MOVES, type MoveId } from "../../lib/survivors/data";
import { bank, buy, costOf, fresh, gifts, read } from "../../lib/survivors/save";
import { Run } from "../../lib/survivors/run";
import { Thumb } from "../../lib/survivors/thumb";

const part = process.argv[2] ?? "all", N = Number(process.argv[3] ?? 0), none = gifts(fresh()), some = { ...none, power: 0.18, pace: 0.07, stamina: 0.26, quick: 0.07, touch: 0.36 };
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];
function go(seed: number, skill: number, g: typeof none, start: MoveId = "strike", likes: MoveId[] = []) {
  const r = new Run(seed, { start, gifts: g }), th = new Thumb(skill, seed, likes); let k = 0;
  while (r.phase !== "over") { assert(k++ < FULL * 60 + 9000, `run ${seed} never ends: ${r.phase} at ${r.t}`); th.step(r); r.heard = 0; r.step(); if (k % 300 === 0) { const h = r.hero; assert([h.x, h.y, h.hp, h.vx].every(Number.isFinite), "lost the player"); for (let i = 0; i < r.n; i++) assert(Number.isFinite(r.men[i].x + r.men[i].y + r.men[i].hp), "lost a man"); } } return r;
}
if (part === "rules" || part === "all") {
  const a = go(4, 0.6, none), b = go(4, 0.6, none); assert.deepEqual([a.t, a.downs, a.goals, a.hero.x, a.hero.hp], [b.t, b.downs, b.goals, b.hero.x, b.hero.hp], "the same seed is the same run");
  let s = fresh(); const out = bank(s, a.took); assert(out.cash > 0 && out.played === 1); s = { ...out, cash: 99999 }; let n = 0; for (const id of ["stamina", "power", "pace", "quick", "touch", "luck"] as const) while (costOf(s, id) !== null) { const q: typeof s = buy(s, id); assert(q.cash < s.cash); s = q; n++; } assert.equal(n, 30); assert.deepEqual(read(JSON.stringify(s)), s); assert.equal(read("{rubbish").played, 0);
  // a one-two has to pass from man to man, and the work it does has to go down as its own
  { const r = new Run(3, { start: "onetwo", gifts: none }), th = new Thumb(0.45, 3, ["onetwo"]); while (r.t < 60 && r.phase !== "over") { th.step(r); r.heard = 0; r.hero.hp = r.hero.max; r.step(); assert(r.moves.some((m) => m.id === "strike") || !r.hits.strike, "work done by a move nobody has"); }
    const q = new Run(3, { start: "onetwo", gifts: none }) as unknown as { step(): void; heard: number; hero: { hp: number; max: number }; t: number; phase: string; take(i: number): void; carryOn(): void; shots: { on: boolean; kind: string; left: number }[] }; let most = 0; while (q.t < 25) { if (q.phase === "level") q.take(0); else if (q.phase === "bag") q.carryOn(); q.heard = 0; q.hero.hp = q.hero.max; q.step(); for (const s of q.shots) if (s.on && s.kind === "onetwo") most = Math.max(most, s.left); } assert(most >= 3, `a pass has ${most} men to find`); }
  const still = new Run(2, { start: "strike", gifts: none }); let k = 0; while (still.phase !== "over" && k++ < 40000) { if (still.phase === "level") still.take(0); else if (still.phase === "bag") still.carryOn(); still.heard = 0; still.step(); } assert(!still.took.won && still.t < 240, `standing still lasts ${still.t}`); console.log(`rules ok; standing still lasts ${still.t.toFixed(0)} s`);
}
if (part === "curve" || part === "all") {
  const n = N || 15, line = (name: string, skill: number, g: typeof none) => { const t = Array.from({ length: n }, (_, i) => go(100 + i, skill, g)), m = median(t.map((r) => r.t)); console.log(name.padEnd(26), `median ${m.toFixed(0)} s, wins ${t.filter((r) => r.took.won).length}/${n}, goals ${median(t.map((r) => r.goals))}, all: ${t.map((r) => r.t.toFixed(0)).sort((x, y) => +x - +y).join(" ")}`); return m; };
  const poor = line("first go, poor player", 0.05, none), ok = line("first go, decent player", 0.45, none), up = line("decent, a few upgrades", 0.45, some); assert(poor > 150 && poor < 450, "a poor first go"); assert(ok >= poor * 0.8 && up >= ok * 0.95 && up > 400, "it gets better with practice and cash");
}
if (part === "moves" || part === "all") {
  // everybody starts with the same strike and then goes for one move: what share of the work does it do, and how long do they last?
  const n = N || 6, rows = MOVE_IDS.map((id) => { const t = Array.from({ length: n }, (_, i) => go(300 + i, 0.45, some, id, [id, MOVE_IDS[(MOVE_IDS.indexOf(id) + 3) % MOVE_IDS.length], MOVE_IDS[(MOVE_IDS.indexOf(id) + 5) % MOVE_IDS.length]])), mean = t.reduce((s, r) => s + r.t, 0) / n, share = t.reduce((s, r) => s + (r.hits[id] ?? 0) / Math.max(1, Object.values(r.hits).reduce((a, b) => a + (b as number), 0)), 0) / n; console.log(MOVES[id].name.padEnd(14), `lasts ${mean.toFixed(0)} s on average, wins ${t.filter((r) => r.took.won).length}/${n}, does ${(share * 100).toFixed(0)}% of the work`); return { id, mean, share }; }), all = rows.reduce((s, r) => s + r.mean, 0) / rows.length;
  for (const r of rows) { assert(r.mean > all * 0.68 && r.mean < all * 1.35, `${r.id} is out of line: ${r.mean.toFixed(0)} against ${all.toFixed(0)}`); // the close ones (header, slide, keepie-uppies) keep men off more than they finish them: how long you last is what counts
    assert(r.share > 0.025, `${r.id} does nothing`); }
}
console.log("ok");
