/** Read the Game: the days, every question, the marking, the football IQ, the links, old saves. npx tsx tests/readTheGame.mts (about 20 seconds) */
import assert from "node:assert/strict";
import fs from "node:fs";
import type { ChanceQ, GoalQ } from "../lib/readTheGame/facts";
import { ALL, cardsOf, LETTER, ROUNDS, SKILLS, type Round } from "../lib/readTheGame/kinds";
import { openDare, packDare } from "../lib/readTheGame/link";
import { slot } from "../lib/readTheGame/load";
import { bestSpot, ENDS, endOf, iq, mark, onGrid, pairUp, rank, RANKS, SQUARES, tone, type Answer } from "../lib/readTheGame/marks";
import { ballAt, LAST, manAt, readMoment, type Moment } from "../lib/readTheGame/moment";
import { average, bring, daySkills, finish, fresh, played, skills, streak } from "../lib/readTheGame/save";
import { shotOf } from "../lib/readTheGame/shot";
import type { Spot } from "../lib/readTheGame/view";
import { bendFlight, bounceOf, crossing, endOf as shotEnd, inView, landFlight, near, penFlight, trickEnd, trickFlight, whichFlights, type YardQ } from "../lib/readTheGame/yard/quiz";

const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y), mid = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)], mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const F = "public/read-the-game/", lines = Object.fromEntries("PKSN".split("").map((k) => [k, fs.readFileSync(`${F}real-${k}.txt`, "utf8").split("\n")])) as Record<string, string[]>;
const facts = JSON.parse(fs.readFileSync(`${F}facts.json`, "utf8")) as { goal: GoalQ[]; chance: ChanceQ[] }, yard = JSON.parse(fs.readFileSync(`${F}yard.json`, "utf8")) as Record<string, YardQ[]>;
const real = Object.fromEntries(Object.entries(lines).map(([k, L]) => [k, L.map((l) => readMoment(l))])) as Record<string, Moment[]>, words = new Set<string>(), size = (k: Round) => (LETTER[k] ? lines[LETTER[k]!].length : (facts as unknown as Record<string, unknown[]>)[k]?.length ?? yard[k].length);

// 1. the days: five different kinds, three from real matches, none that yesterday had, and no question twice within three weeks
for (const daily of [true, false]) {
  let before: Round[] = []; const seen = new Map<string, number>(); let same = 0;
  for (let n = 1; n <= 730; n++) {
    const c = cardsOf(n, daily), k = c.map((x) => x.kind), at = `${daily ? "test" : "extra"} ${n}: ${k.join(" ")}`;
    assert.equal(c.length, 5, at); assert.equal(new Set(k).size, 5, `${at}: two of a kind`); assert.ok(k.filter((x) => ROUNDS[x].real).length >= 3, `${at}: too few real rounds`); assert.ok(!k.some((x) => before.includes(x)), `${at}: same kind as the day before`);
    assert.ok(k.every((x, i) => !i || ROUNDS[x].hard >= ROUNDS[k[i - 1]].hard), `${at}: easy first`); assert.ok(!(k.includes("skill") && k.includes("name")), at); if (before.length && [...k].sort().join() === [...before].sort().join()) same++;
    for (const x of c) { const id = `${x.kind} ${slot(x.i, size(x.kind))}`; assert.ok(!seen.has(id) || n - seen.get(id)! > 21, `${at}: ${id} again after ${n - seen.get(id)!} days`); seen.set(id, n); } before = k;
  }
  assert.equal(same, 0);
}
{ const off = Array.from({ length: 60 }, (_, i) => cardsOf(i + 1, true)).filter((c) => c.some((x) => ["trick", "bounce", "skill", "name", "tackle"].includes(x.kind))).length; assert.ok(off >= 40, `only ${off} of 60 days have a trick, a skill or a bounce`); }
assert.deepEqual(cardsOf(9, true), cardsOf(9, true)); assert.ok(ALL.every((k) => ROUNDS[k].ask.endsWith("?") && size(k) >= 28)); assert.equal(new Set(ALL.map((k) => ROUNDS[k].skill)).size, SKILLS.length);

// 2. every real tracked moment can be played, and is fair
for (const [k, L] of Object.entries(real)) { assert.equal(new Set(lines[k].map((l) => l.split("|").slice(10, 12).join())).size, L.length, `${k}: a moment twice`); for (const m of L) {
    const at = `${m.kind} ${m.match} ${m.minute}`;
    assert.ok(m.match && m.comp && +m.minute > 0 && "DS".includes(m.from), at);
    assert.ok(m.men.length >= 15 && m.men.length <= 23, `${at}: ${m.men.length} men`);
    assert.ok(m.t > 0.3 && m.go >= m.t && m.go <= LAST, at);
    for (let k = 0; k <= 20; k++) { const b = ballAt(m, k * 0.2); assert.ok(b.x > -3 && b.x < 71 && b.y > -3 && b.y < 80 && b.z >= 0 && b.z < 12, `${at}: ball at ${b.x} ${b.y} ${b.z}`); }
    if (m.kind === "P") { const p = Object.entries(m.marks!); assert.ok(p.length >= 3 && p.length <= 10, at); assert.equal(m.marks![m.pass!.to].pts, 100, at); assert.equal(p.filter(([, v]) => v.pts === 100).length, 1, at); assert.ok(!m.marks![m.man], `${at}: he cannot pass to himself`); }
    if (m.kind === "S") { assert.ok(m.find!.length >= 4 && m.find!.length <= 6, at); const side = new Set(m.find!.map((i) => m.men[i].side)); assert.equal(side.size, 1, at); }
    if (m.grid) { const b = bestSpot(m), g = onGrid(m, b); assert.ok(g.pts >= 85, `${at}: the best spot is only worth ${g.pts}`); }
    if (m.kind === "N") { assert.ok(m.player && ENDS.includes(endOf(m)), at); words.add(mark(m, { spots: [], man: 0 }).why); }
    assert.equal(m.kind, k);
} }
{ const e = ENDS.map((x) => real.N.filter((m) => endOf(m) === x).length); assert.ok(e.every((n) => n >= 5), `what happens next: ${ENDS.map((x, i) => `${x} ${e[i]}`).join(", ")}`); }
const pros = real.K.map((m) => m.pro!); assert.ok(mid(pros) >= 75, `the real keepers' middle mark is ${mid(pros)}`);
for (const m of real.K) m.grid!.does.forEach((d, i) => { if (d === 1 && m.grid!.pts[i] >= 0) assert.ok(m.grid!.pts[i] >= 0.58, `${m.match} ${m.minute}: a saved shot marked ${m.grid!.pts[i]}`); });
// the same moment the other way about is marked the same
lines.K.forEach((l, i) => { const a = real.K[i], b = readMoment(l, true), p = bestSpot(a); assert.ok(Math.abs(onGrid(a, p).pts - onGrid(b, { x: 68 - p.x, y: p.y }).pts) <= 1, `${a.match}: turned round it is marked differently`); });
// lights out: any red counts, and the order of your taps does not matter
for (const m of real.S) { const reds = m.men.flatMap((o, i) => (o.side === m.men[m.find![0]].side ? [i] : [])), pick = [...reds].reverse().slice(0, m.find!.length); assert.equal(mark(m, { spots: pick.map((i) => manAt(m, i, m.go)) }).pts, 100, m.match); }
{ const r = [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }], q = pairUp([{ x: 9, y: 0 }, { x: 1, y: 0 }], r); assert.equal(q[0].real, r[2]); assert.equal(q[1].real, r[0]); }
for (const m of real.K) { const s = shotOf(m, { man: m.men.findIndex((p) => p.side === "keeper"), at: bestSpot(m) }, 12); assert.ok(s.at >= LAST && s.at < LAST + 3, `${m.match}: the shot takes ${s.at}`); }

// the picture never says something else than the words: a goal goes in, a save is made at the goal, a miss goes past it
for (const m of real.N) { const kp = m.men.findIndex((p) => p.side === "keeper"), s = shotOf(m, kp < 0 ? null : { man: kp, at: manAt(m, kp, LAST) }, 1.35), b = s.ball(s.at), at = `${m.match} ${m.minute} ${m.outcome}`; assert.equal(s.end, { Goal: "goal", Saved: "saved", "Off T": "wide", Post: "post" }[m.outcome], at); if (s.end === "saved") assert.ok((b.y > 1.2 ? gap(b, manAt(m, kp, LAST)) < 3.6 : Math.abs(b.x - 34) < 4) && b.z < 2.6, `${at}: ${b.x} ${b.y} ${b.z}`); if (s.end === "goal") assert.ok(Math.abs(b.x - 34) < 3.66 && b.z < 2.44, at); if (s.end === "wide") assert.ok(Math.abs(b.x - 34) > 3.7 || b.z > 2.5, `${at}: ${b.x} ${b.z}`); }

// 3. real goals and real chances
for (const q of facts.goal) { const at = `${q.who} ${q.home} ${q.away}`; assert.equal(q.options.length, 4, at); assert.equal(new Set(q.options).size, 4, at); assert.ok(q.options.includes(q.who), at); assert.ok(q.score[0] + q.score[1] <= q.final[0] + q.final[1] && q.score[0] <= q.final[0] && q.score[1] <= q.final[1], `${at}: ${q.score} then ${q.final}`); assert.ok(q.move.length >= 2 && q.move.every((m, i) => !i || m[0] >= q.move[i - 1][0]) && q.secs >= q.move[q.move.length - 1][0], at); }
for (const q of facts.chance) { const x = q.shots.map((s) => s.xg).sort((a, b) => b - a); assert.equal(x.length, 3); assert.ok(x[0] >= x[1] * 1.6, `${q.shots[0].who}: no clear best chance (${x})`); }

// 4. every ball question: played again here, it has one clear answer, on the screen, and the answer is not always in the same place
const spread = (k: string, a: number[], n: number) => { for (let i = 0; i < n; i++) assert.ok(a.filter((x) => x === i).length >= a.length * 0.12, `${k}: answer ${i} is right only ${a.filter((x) => x === i).length} times of ${a.length}`); };
const ends: number[] = [], ins: number[] = [], ways: number[] = [];
for (const [k, L] of Object.entries(yard)) for (const q of L) {
  assert.equal(q.k, k); if (q.real) assert.ok(k === "pen" || k === "bend", `${k} says it is real`); else assert.ok(k !== "pen" && k !== "bend", `${k} must name its match`);
  if (q.k === "trick") { const e = trickEnd(q, trickFlight(q)); assert.ok(e >= 0, "a trick shot that lands nowhere"); ends.push(e); }
  else if (q.k === "which") { const e = whichFlights(q).map(shotEnd), i = e.indexOf("in"); assert.equal(e.filter((x) => x === "in").length, 1, `three kicks: ${e}`); ins.push(i); }
  else if (q.k === "land") { const f = landFlight(q); assert.ok(f.land && f.land.t > q.stop + 0.3); assert.ok(inView(q.cam, f.land.p, 0.95)); }
  else if (q.k === "bend") { const c = crossing(bendFlight(q)); assert.ok(c && Math.abs(c.x) < 3.66 && c.y < 2.44, `${q.real!.who}: his free kick must go in`); }
  else if (q.k === "pen") { const f = penFlight(q), c = crossing(f)!; assert.ok(c && shotEnd(f) === "in", q.real!.who); const w = Math.abs(c.x) < 1.25 ? 1 : c.x < 0 ? 0 : 2; ways.push(w); assert.equal(["left", "middle", "right"][w], q.way, `${q.real!.who}: hit ${q.way}, went to ${c.x.toFixed(1)}`); }
  else if (q.k === "bounce") { const b = bounceOf(q); assert.ok(b.top > 0.1 && b.top < q.from); }
  else if (q.k === "name") { assert.equal(new Set(q.options).size, 4); assert.ok(q.options!.includes(q.move)); }
  else if (q.k === "line") { assert.equal(q.over.length, 3); assert.ok(q.over.every((o) => Math.abs(o) >= 0.02)); }
  else if (q.k === "flag") assert.ok(q.past.every((o) => Math.abs(o) >= 0.15), "an offside nobody could see");
}
spread("trick", ends, 3); spread("which", ins, 3); assert.ok(ways.filter((w) => w === 0).length > 8 && ways.filter((w) => w === 2).length > 8);

// 5. how hard it is: four kinds of player take a year of daily tests. The moments you point at are really played;
// for the rest, "right" is how often we think he gets it, and "off" how far out his guess is (metres). Guesses of ours, not measured on people.
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28319 * rnd()), off = (p: Spot, e: number): Spot => ({ x: p.x + bell() * e, y: p.y + bell() * e });
type Level = "guess" | "fan" | "good" | "expert";
const E = { fan: { pass: 0.45, keep: 0.8, reds: 0.6, sure: 1.1 }, good: { pass: 0.58, keep: 0.55, reds: 0.8, sure: 0.9 }, expert: { pass: 0.72, keep: 0.35, reds: 0.95, sure: 0.7 } };
const RIGHT: Partial<Record<Round, number[]>> = { goal: [0.25, 0.5, 0.66, 0.85], next: [0.33, 0.45, 0.55, 0.65], pen: [0.33, 0.52, 0.66, 0.82], chance: [0.33, 0.6, 0.78, 0.92], trick: [0.33, 0.55, 0.7, 0.85], which: [0.33, 0.52, 0.66, 0.8], skill: [0.25, 0.5, 0.66, 0.82], name: [0.25, 0.6, 0.8, 0.95], line: [0.5, 0.72, 0.84, 0.93], flag: [0.5, 0.68, 0.8, 0.9], tackle: [0.35, 0.62, 0.78, 0.92] };
const OFF: Partial<Record<Round, [number, number, number[]]>> = { bend: [0.28, 1.35, [2.6, 1.15, 0.75, 0.45]], land: [0.6, 3, [6, 2.6, 1.7, 1]], bounce: [0.12, 0.6, [1.5, 0.62, 0.42, 0.25]] };
function play(m: Moment, who: Level): Answer {
  const e = who === "guess" ? null : E[who], b = ballAt(m, m.go); void b;
  if (m.kind === "P") { const ids = Object.keys(m.marks!).map(Number); if (e && rnd() < e.pass) return { spots: [], man: m.pass!.to }; if (!e) return { spots: [], man: ids[Math.floor(rnd() * ids.length)] }; const rest = ids.filter((i) => i !== m.pass!.to).sort((x, y) => m.marks![y].pts - m.marks![x].pts); return { spots: [], man: rest[Math.min(rest.length - 1, Math.floor(rnd() * rnd() * rest.length))] }; }
  if (m.kind === "K") { if (!e) return { spots: [{ x: 29 + rnd() * 10, y: 0.4 + rnd() * 6 }] }; const s = ballAt(m, LAST), d = gap(s, { x: 34, y: 0 }), out = who === "fan" ? 1.7 : Math.min(3.2, 1.2 + d * 0.11), q = { x: 34 + ((s.x - 34) / d) * out, y: (s.y / d) * out }; return { spots: [{ x: q.x + bell() * e.keep, y: Math.max(0.3, q.y + bell() * e.keep) }] }; }
  const reds = m.find!.map((i) => manAt(m, i, m.go)); return { spots: reds.map((r) => (e ? off(r, rnd() < e.reds ? e.sure : 4.5) : { x: m.c!.x + (rnd() - 0.5) * 26, y: m.c!.y + (rnd() - 0.5) * 24 })) };
}
const LEVELS: Level[] = ["guess", "fan", "good", "expert"], out = {} as Record<Level, number>, YEAR = 365;
LEVELS.forEach((who, l) => {
  const per = new Map<Round, number[]>(), q = Array.from({ length: YEAR }, (_, d) => iq(cardsOf(d + 1, true).reduce((s, c) => {
    let pts: number; if (c.kind === "pass" || c.kind === "keeper" || c.kind === "dark") { const L = real[LETTER[c.kind]!], m = L[slot(c.i, L.length)], v = mark(m, play(m, who)); words.add(v.why.replace(/[\d.]+/g, "#")); pts = v.pts; }
    else if (OFF[c.kind]) { const [free, scale, e] = OFF[c.kind]!; pts = near(Math.hypot(bell(), c.kind === "bounce" ? 0 : bell()) * e[l] * 0.8, free, scale); }
    else if (c.kind === "line" || c.kind === "flag") pts = Math.round(([0, 1, 2].filter(() => rnd() < RIGHT[c.kind]![l]).length * 100) / 3); else if (c.kind === "tackle") pts = Math.round(100 * Math.min(1, Math.max(0, RIGHT.tackle![l] + bell() * 0.22))); else pts = rnd() < RIGHT[c.kind]![l] ? 100 : 10;
    per.set(c.kind, [...(per.get(c.kind) ?? []), pts]); return s + pts; }, 0))), s = [...q].sort((a, b) => a - b), tot = mean([...per.values()].flat()) * 5;
  out[who] = mean(q); console.log(who.padEnd(7), [...per].map(([k, v]) => `${k} ${Math.round(mean(v))}`).join("  "), "| total", Math.round(tot), "| IQ average", Math.round(out[who]), "one day in ten under", s[Math.floor(YEAR * 0.1)], "one in ten over", s[Math.floor(YEAR * 0.9)]);
});
const between = (who: Level, lo: number, hi: number) => assert.ok(out[who] >= lo && out[who] <= hi, `${who}: average IQ ${out[who].toFixed(1)}, wanted ${lo} to ${hi}`);
between("guess", 64, 80); between("fan", 96, 108); between("good", 112, 125); between("expert", 128, 143);

// 6. the scale itself
for (let t = 1; t <= 500; t++) assert.ok(iq(t) >= iq(t - 1), `IQ goes down at ${t}`);
assert.equal(iq(0), 50); assert.equal(iq(500), 160); assert.equal(rank(iq(500)).name, "Football genius"); assert.equal(rank(iq(500)).next, null); assert.equal(rank(iq(0)).name, RANKS[0][1]);
for (let q = 50; q <= 160; q++) { const r = rank(q); assert.ok(r.part >= 0 && r.part <= 1); }
assert.equal(SQUARES.length, tone(100) + 1); assert.equal(tone(0), 0);
assert.ok([...words].every((w) => w.length <= 34 && !/undefined|NaN/.test(w)), `a verdict is too long: ${[...words].sort((a, b) => b.length - a.length)[0]}`);
// 7. links and streaks
for (const d of [{ daily: true, n: 1, pts: [0, 100, 7, 64, 99], from: "Zoë O'Neil" }, { daily: false, n: 20, pts: [1, 2, 3, 4, 5], from: "" }, { daily: true, n: 4000, pts: [100, 100, 100, 100, 100], from: "🧤 No1" }]) { const o = openDare(packDare(d))!; assert.deepEqual({ ...o, from: "" }, { ...d, from: "" }); assert.ok(o.from.length > 0 && !/[<>&]/.test(o.from)); }
for (const bad of [null, "", "2d", "2dAB", "1dABAAAAAAAAAA~x", "2dAB__________~x", "2dABAAAAAAAAAA~%E0%A4%A", packDare({ daily: true, n: 5, pts: [1, 2, 3, 4, 5], from: "a" }).slice(0, 9)]) assert.equal(openDare(bad), null, String(bad));
{ const s = { ...fresh(), days: { 1: [1, 1, 1, 1, 1], 3: [2, 2, 2, 2, 2], 4: [3, 3, 3, 3, 3] } }; assert.equal(streak(s, 4), 2); assert.equal(streak(s, 5), 2, "today not played yet"); assert.equal(streak(s, 6), 0); assert.equal(skills(s).length, 5); assert.equal(skills(s)[0], 2); assert.equal(skills(fresh())[0], null); }

// 8. a save from the first version (four days played, one half done, two extra tests) keeps its days, streak, name and IQ
{ const old = { v: 1 as const, days: { 1: [80, 60, 40, 20, 100], 2: [50, 50, 50, 50, 50], 3: [10, 20, 30, 40, 50] }, half: { n: 4, pts: [70, 80] }, practice: 3, extra: { B: [100, 2], P: [120, 2], D: [140, 2], K: [160, 2], S: [180, 2] } as Record<string, [number, number]>, sound: false, me: "Jo" };
  const s = bring(old); assert.deepEqual(s.days, old.days); assert.equal(streak(s, 3), 3); assert.equal(streak(s, 4), 3); assert.equal(s.half, null, "the half-played test had other questions"); assert.equal(s.me, "Jo"); assert.equal(s.sound, false); assert.equal(s.practice, 3); assert.equal(played(s), 5);
  assert.equal(Math.round(average(s)), Math.round(((300 + 250 + 150 + 700) / 25) * 5), "the average IQ is worked out from the same marks"); assert.deepEqual(daySkills(s, 1).map((r) => r.title), ["The ball", "The pass", "The defender", "The keeper", "Lights out"]); assert.ok(skills(s).filter((x) => x !== null).length === 3);
  const again = bring(JSON.parse(JSON.stringify(s))); assert.deepEqual(again, s, "opened twice it stays the same");
  const t = finish(s, true, 4, [1, 2, 3, 4, 5]); assert.equal(streak(t, 4), 4); assert.deepEqual(t.kinds[4], cardsOf(4, true).map((c) => c.kind)); assert.deepEqual(finish(t, true, 4, [9, 9, 9, 9, 9]).days[4], [1, 2, 3, 4, 5], "a day counts once"); assert.equal(played(finish(t, false, 3, [50, 50, 50, 50, 50])), 7);
  assert.deepEqual(bring({ ...s, half: { n: 4, pts: [70], mix: 2 } }).half, { n: 4, pts: [70], mix: 2 }); }
console.log("Read the Game: all good,", ALL.map((k) => `${k} ${size(k)}`).join(", "), "|", words.size, "different verdicts");
