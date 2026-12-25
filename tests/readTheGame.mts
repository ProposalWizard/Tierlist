/** Read the Game: the moments, the marking, the football IQ, the links. npx tsx tests/readTheGame.mts (about 10 seconds) */
import assert from "node:assert/strict";
import fs from "node:fs";
import { bestSpot, iq, mark, onGrid, pairUp, rank, RANKS, SKILL, SQUARES, tone, type Answer } from "../lib/readTheGame/marks";
import { ballAt, LAST, manAt, ORDER, PACK, placeOf, readMoment, type Moment } from "../lib/readTheGame/moment";
import { shotOf } from "../lib/readTheGame/shot";
import { openDare, packDare } from "../lib/readTheGame/link";
import { fresh, skills, streak } from "../lib/readTheGame/save";
import type { Spot } from "../lib/readTheGame/view";

const files = Array.from({ length: Math.ceil((PACK.days + PACK.more) / PACK.per) }, (_, i) => fs.readFileSync(`public/read-the-game/t${String(i).padStart(2, "0")}.txt`, "utf8").split("\n"));
const test = (n: number, daily = true): Moment[] => { const p = placeOf(n - 1, daily); return files[p.file].slice(p.row, p.row + 5).map((l) => readMoment(l, p.flip)); };
const all: Moment[][] = [...Array.from({ length: PACK.days }, (_, i) => test(i + 1)), ...Array.from({ length: PACK.more }, (_, i) => test(i + 1, false))];
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y), mid = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)], mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const words = new Set<string>();

// 1. every moment can be played
all.forEach((t, n) => {
  assert.deepEqual(t.map((m) => m.kind), ORDER, `test ${n + 1} asks the five questions in order`);
  assert.equal(new Set(t.map((m) => `${m.match} ${m.minute}`)).size, 5, `test ${n + 1} shows five different moments`);
  for (const m of t) {
    const at = `test ${n + 1} ${m.kind} ${m.match} ${m.minute}`;
    assert.ok(m.match && m.comp && +m.minute > 0 && "DS".includes(m.from), at);
    assert.ok(m.men.length >= 15 && m.men.length <= 23, `${at}: ${m.men.length} men`);
    assert.ok(m.t > 0.3 && m.go >= m.t && m.go <= LAST, at);
    for (let k = 0; k <= 20; k++) { const b = ballAt(m, k * 0.2); assert.ok(b.x > -3 && b.x < 71 && b.y > -3 && b.y < 80 && b.z >= 0 && b.z < 12, `${at}: ball at ${b.x} ${b.y} ${b.z}`); }
    if (m.kind === "P") { const p = Object.entries(m.marks!); assert.ok(p.length >= 3 && p.length <= 10, at); assert.equal(m.marks![m.pass!.to].pts, 100, at); assert.equal(p.filter(([, v]) => v.pts === 100).length, 1, at); assert.ok(!m.marks![m.man], `${at}: he cannot pass to himself`); }
    if (m.kind === "S") { assert.ok(m.find!.length >= 4 && m.find!.length <= 6, at); const side = new Set(m.find!.map((i) => m.men[i].side)); assert.equal(side.size, 1, at); }
    if (m.grid) { const b = bestSpot(m), g = onGrid(m, b); assert.ok(g.pts >= 85, `${at}: the best spot is only worth ${g.pts}`); }
  }
});
assert.ok(new Set(all.flat().map((m) => m.match)).size >= 20, "moments from many matches");

// 2. fair marking: the real men do well where the real men did well, and the shot he would have stopped is never a bad mark
const pros = all.map((t) => t[3].pro!); assert.ok(mid(pros) >= 75, `the real keepers' middle mark is ${mid(pros)}`);
for (const t of all) for (const m of [t[2], t[3]]) m.grid!.does.forEach((d, i) => { if (m.kind === "K" && d === 1 && m.grid!.pts[i] >= 0) assert.ok(m.grid!.pts[i] >= 0.58, `${m.match} ${m.minute}: a saved shot marked ${m.grid!.pts[i]}`); });
// the same moment the other way about is marked the same
for (let n = 1; n <= PACK.days; n += 7) { const a = test(n), b = test(n + PACK.days); a.forEach((m, i) => { assert.equal(m.match, b[i].match); assert.ok(b[i].flip && !m.flip); const turn = (p: Spot) => ({ x: 68 - p.x, y: p.y }), c = m.grid ? { x: m.grid.c.x + 1.3, y: m.grid.c.y + 0.7 } : { x: ballAt(m, m.go).x + 2, y: ballAt(m, m.go).y + 1 }; if (m.kind !== "P" && m.kind !== "S") assert.ok(Math.abs(mark(m, { spots: [c] }).pts - mark(b[i], { spots: [turn(c)] }).pts) <= 1, `${m.match} ${m.kind}`); }); }
// lights out: any red counts, and the order of your taps does not matter
for (const t of all) { const m = t[4], reds = m.men.flatMap((o, i) => (o.side === m.men[m.find![0]].side ? [i] : [])), pick = [...reds].reverse().slice(0, m.find!.length), v = mark(m, { spots: pick.map((i) => manAt(m, i, m.go)) }); assert.equal(v.pts, 100, `${m.match}: any red counts`); assert.equal(mark(m, { spots: [] }).pts, 0); }
{ const r = [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }], q = pairUp([{ x: 9, y: 0 }, { x: 1, y: 0 }], r); assert.equal(q[0].real, r[2]); assert.equal(q[1].real, r[0]); }
// a shot ends the way it ended, or the way your keeper made it end
{ let ends = new Set<string>(); for (const t of all) { const m = t[3], g = m.men.findIndex((p) => p.side === "keeper"), s = shotOf(m, { man: g, at: bestSpot(m) }, 12); ends.add(s.end); assert.ok(s.at >= LAST && s.at < LAST + 3, `${m.match}: the shot takes ${s.at - LAST}`); const b = s.ball(s.at + 1); assert.ok(Number.isFinite(b.x + b.y + b.z)); if (m.outcome === "Off T") assert.notEqual(s.end, "goal"); } assert.ok(ends.has("saved") && ends.has("goal"), [...ends].join(" ")); }

// 3. how hard it is: four kinds of player take all 120 daily tests
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28319 * rnd()), off = (p: Spot, e: number): Spot => ({ x: p.x + bell() * e, y: p.y + bell() * e });
type Level = "guess" | "fan" | "good" | "expert";
const E = { fan: { ball: 3.9, pass: 0.45, stand: 1.6, keep: 0.8, reds: 0.6, sure: 1.1 }, good: { ball: 2.4, pass: 0.58, stand: 1.2, keep: 0.55, reds: 0.8, sure: 0.9 }, expert: { ball: 1.2, pass: 0.72, stand: 0.8, keep: 0.35, reds: 0.95, sure: 0.7 } };
function play(m: Moment, who: Level): Answer {
  const b = ballAt(m, m.go), e = who === "guess" ? null : E[who];
  if (m.kind === "B") return { spots: [e ? off(b, e.ball) : { x: m.c!.x + (rnd() - 0.5) * 26, y: m.c!.y + (rnd() - 0.5) * 26 }] };
  if (m.kind === "P") { const ids = Object.keys(m.marks!).map(Number); if (e && rnd() < e.pass) return { spots: [], man: m.pass!.to }; if (!e) return { spots: [], man: ids[Math.floor(rnd() * ids.length)] }; const rest = ids.filter((i) => i !== m.pass!.to).sort((x, y) => m.marks![y].pts - m.marks![x].pts); return { spots: [], man: rest[Math.min(rest.length - 1, Math.floor(rnd() * rnd() * rest.length))] }; }
  if (m.kind === "D") {
    const c = m.grid!.c; if (!e) { const a = rnd() * 6.283, r = 5.6 * Math.sqrt(rnd()); return { spots: [{ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }] }; }
    if (who !== "fan" && rnd() < (who === "expert" ? 0.8 : 0.45)) return { spots: [off(bestSpot(m), e.stand)] };
    // goal-side of the white shirt nearest to him, a metre and a half away
    const w = m.men.flatMap((o, i) => (o.side === "mate" || o.side === "you" ? [manAt(m, i, m.go)] : [])).filter((p) => gap(p, b) > 3).sort((p, q) => gap(p, c) - gap(q, c))[0] ?? b, g = { x: 34, y: 0 }, d = gap(w, g), q = off({ x: w.x + ((g.x - w.x) / d) * 1.5, y: w.y + ((g.y - w.y) / d) * 1.5 }, e.stand), k = Math.min(1, 5.6 / Math.max(0.01, gap(q, c))); return { spots: [{ x: c.x + (q.x - c.x) * k, y: c.y + (q.y - c.y) * k }] };
  }
  if (m.kind === "K") { if (!e) return { spots: [{ x: 29 + rnd() * 10, y: 0.4 + rnd() * 6 }] }; const s = ballAt(m, LAST), d = gap(s, { x: 34, y: 0 }), out = who === "fan" ? 1.7 : Math.min(3.2, 1.2 + d * 0.11), q = { x: 34 + ((s.x - 34) / d) * out, y: (s.y / d) * out }; return { spots: [{ x: q.x + bell() * e.keep, y: Math.max(0.3, q.y + bell() * e.keep) }] }; }
  const reds = m.find!.map((i) => manAt(m, i, m.go)); return { spots: reds.map((r) => (e ? off(r, rnd() < e.reds ? e.sure : 4.5) : { x: m.c!.x + (rnd() - 0.5) * 26, y: m.c!.y + (rnd() - 0.5) * 24 })) };
}
const LEVELS: Level[] = ["guess", "fan", "good", "expert"], out = {} as Record<Level, number>;
for (const who of LEVELS) {
  const rows = Array.from({ length: PACK.days * 3 }, (_, i) => test((i % PACK.days) + 1).map((m) => { const v = mark(m, play(m, who)); words.add(v.why.replace(/[\d.]+/g, "#")); return v.pts; })), q = rows.map((r) => iq(r.reduce((a, b) => a + b, 0)));
  out[who] = mean(q); const s = [...q].sort((a, b) => a - b);
  console.log(who.padEnd(7), "rounds", ORDER.map((_, k) => `${ORDER[k]} ${Math.round(mean(rows.map((r) => r[k])))}`).join("  "), "| total", Math.round(mean(rows.map((r) => r.reduce((a, b) => a + b, 0)))), "| IQ average", Math.round(out[who]), "one day in ten under", s[Math.floor(s.length * 0.1)], "over", s[Math.floor(s.length * 0.9)], rank(Math.round(out[who])).name);
}
const between = (who: Level, lo: number, hi: number) => assert.ok(out[who] >= lo && out[who] <= hi, `${who}: average IQ ${out[who].toFixed(1)}, wanted ${lo} to ${hi}`);
between("guess", 64, 78); between("fan", 97, 108); between("good", 113, 125); between("expert", 129, 141);

// 4. the scale itself
for (let t = 1; t <= 500; t++) assert.ok(iq(t) >= iq(t - 1), `IQ goes down at ${t}`);
assert.equal(iq(0), 50); assert.equal(iq(500), 160); assert.equal(rank(iq(500)).name, "Football genius"); assert.equal(rank(iq(500)).next, null); assert.equal(rank(iq(0)).name, RANKS[0][1]);
for (let q = 50; q <= 160; q++) { const r = rank(q); assert.ok(r.part >= 0 && r.part <= 1); }
assert.equal(SQUARES.length, tone(100) + 1); assert.equal(tone(0), 0);
assert.ok([...words].every((w) => w.length <= 34 && !/undefined|NaN/.test(w)), `a verdict is too long: ${[...words].sort((a, b) => b.length - a.length)[0]}`);
assert.ok(ORDER.every((k) => SKILL[k].ask.endsWith("?")));

// 5. links and streaks
for (const d of [{ daily: true, n: 1, pts: [0, 100, 7, 64, 99], from: "Zoë O'Neil" }, { daily: false, n: 20, pts: [1, 2, 3, 4, 5], from: "" }, { daily: true, n: 4000, pts: [100, 100, 100, 100, 100], from: "🧤 No1" }]) { const o = openDare(packDare(d))!; assert.deepEqual({ ...o, from: "" }, { ...d, from: "" }); assert.ok(o.from.length > 0 && !/[<>&]/.test(o.from)); }
for (const bad of [null, "", "1d", "1dAB", "2dABAAAAAAAAAA~x", "1dAB__________~x", "1dABAAAAAAAAAA~%E0%A4%A", packDare({ daily: true, n: 5, pts: [1, 2, 3, 4, 5], from: "a" }).slice(0, 9)]) assert.equal(openDare(bad), null, String(bad));
{ const s = { ...fresh(), days: { 1: [1, 1, 1, 1, 1], 3: [2, 2, 2, 2, 2], 4: [3, 3, 3, 3, 3] } }; assert.equal(streak(s, 4), 2); assert.equal(streak(s, 5), 2, "today not played yet"); assert.equal(streak(s, 6), 0); assert.equal(skills(s).length, 5); assert.equal(skills(s)[0], 2); assert.equal(skills(fresh())[0], null); }
console.log("Read the Game: all good,", all.length, "tests,", words.size, "different verdicts");
