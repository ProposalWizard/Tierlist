/** Round 3: one item each, second jumps, the pebble coat, warm wind, wheels, chimes, hidden rooms, the bell, and what a late friend is told. */
import assert from "node:assert/strict";
import { LEVELS, WALK } from "../../lib/mb/levels"; import { finished, fresh, tidy } from "../../lib/mb/save";
import { LIVES, REST, RING_WAIT, World, liftAt, type Input } from "../../lib/mb/sim";
const mk = (lv = 0, foes = false) => { const w = new World({ ...LEVELS[lv], foes: foes ? LEVELS[lv].foes : [] }, [0, 1], 2); for (const p of w.p) { p.held = p.ranHeld = false; p.y = w.lv.start.y; } return w; }, go = (w: World, s: number, a: Partial<Input> = {}, b: Partial<Input> = {}) => { for (let i = 0; i < s * 120; i++) w.step((n) => ({ ...REST, ...(n ? b : a) })); }, put = (w: World, i: number, x: number, y: number) => { const p = w.p[i]; p.x = x; p.y = y; p.vx = p.vy = 0; p.ground = false; };
// A pot gives both of them one, and only one.
let w = mk(8); const pot = (() => { for (let y = 0; y < w.lv.h; y++) for (let x = 0; x < w.lv.w; x++) if (w.lv.g[y][x] === "C") return { x, y }; throw 0; })(); w.mark(`p${pot.x},${pot.y}`);
put(w, 0, pot.x + 0.5, pot.y - 0.5); go(w, 0.05); assert.equal(w.p[0].lives, LIVES + 1); assert.equal(w.items.size, 1, "still there for the friend"); go(w, 0.1); assert.equal(w.p[0].lives, LIVES + 1); put(w, 1, pot.x + 0.5, pot.y - 0.5); go(w, 0.05); assert.equal(w.p[1].lives, LIVES + 1); assert.equal(w.items.size, 0); /* a real friend: two out of the pot, one each, gone on both screens when taken */
// Second jump: once, until he lands.
w = mk(); let p = w.p[0]; p.power = "hopper"; put(w, 0, 6, 9); w.step(() => REST); go(w, 0.05, { jump: true }); assert.ok(p.vy > 12, "hops in the air"); go(w, 0.1); go(w, 0.05, { jump: true }); assert.ok(p.vy < 12, "only once");
// Pebble coat: thorns do nothing.
for (const power of ["", "pebble"] as const) { w = mk(9); p = w.p[0]; let t = -1; for (let x = 0; x < w.lv.w && t < 0; x++) if (w.lv.g[4][x] === "^") t = x; p.hearts = 2; p.power = power; put(w, 0, t + 0.5, 4.2); go(w, 0.2); assert.equal(p.hearts, power ? 2 : 1, power || "bare"); }
// Warm wind lifts, and holding down sinks through it.
w = mk(9); const v = w.lv.winds[0]; put(w, 0, v.x + v.w / 2, v.y + 0.5); go(w, 1); assert.ok(w.p[0].y > v.y + 4, `lifted to ${w.p[0].y}`); go(w, 1, { down: true }); assert.ok(w.p[0].y < v.y + 1, "slams down through it");
// Standing on a wheel carries you round.
w = mk(8); const l = w.lv.lifts[0], o = liftAt(l, 0); put(w, 0, o.x + l.n / 2, o.y + 0.02); go(w, 2); const o2 = liftAt(l, w.t); assert.ok(Math.abs(w.p[0].y - o2.y) < 0.05 && w.p[0].x > o2.x - 0.4 && w.p[0].x < o2.x + l.n + 0.4, "rides the wheel");
// The chime: too slow = nothing, then again; all of them = a life each.
w = mk(8); const r = w.lv.rushes[0]; put(w, 0, r.x + 0.5, r.y); go(w, 0.05); assert.ok(w.live(0)); put(w, 0, 5, 4); go(w, r.secs + 0.2); assert.ok(!w.live(0) && !w.rush[0].done); put(w, 0, r.x + 0.5, r.y); go(w, 0.05); assert.equal(w.rush[0].n, 2); r.drops.forEach((d, i) => { put(w, i % 2, d.x + 0.5, d.y); go(w, 0.03); }); assert.ok(w.rush[0].done); assert.deepEqual(w.p.map((q) => q.lives), [LIVES + 1, LIVES + 1]);
// Can one person do it? A plain run and jump, no powers.
for (const [n, lv] of LEVELS.entries()) for (const c of lv.rushes) { const span = c.drops[c.drops.length - 1].x - c.x; assert.ok(span / 7 < c.secs, `${n + 1}: ${span} long in ${c.secs}s`); }
// Hidden rooms are empty inside and solid above.
for (const lv of LEVELS) for (const h of lv.hollows) { let open = 0; for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) if (lv.g[y][x] !== "#") open++; assert.equal(open, h.w * h.h, lv.name); assert.ok("#Q".includes(lv.g[h.y + h.h][h.x + 3]), lv.name) /* or a hatch */; }
// The bell: how high you ring it, waiting for the friend, and ringing it together.
const G = (w: World) => w.lv.goal; w = mk(); put(w, 0, G(w).x, G(w).y + 3.4); go(w, 0.05); assert.equal(w.p[0].rang, 3); assert.equal(w.p[0].lives, LIVES + 1); assert.ok(!w.won, "waits"); put(w, 1, G(w).x, G(w).y); go(w, 0.05); assert.equal(w.p[1].rang, 1); assert.ok(w.both); assert.equal(w.drops, 15 + 5 + 10); go(w, 1); assert.ok(w.won);
w = mk(); put(w, 0, G(w).x, G(w).y); go(w, RING_WAIT - 1); assert.ok(!w.won); go(w, 1.5); assert.ok(w.won && !w.both, "does not wait for ever"); w = new World(LEVELS[0], [0], 1); put(w, 0, G(w).x, G(w).y); go(w, 1); assert.ok(w.won, "alone, straight away");
// Five stomps without landing is a life.
w = new World({ ...LEVELS[0], foes: LEVELS[0].foes.map((f) => ({ ...f })) }, [0, 1], 2); p = w.p[0]; for (let i = 0; i < 5; i++) { const f = w.lv.foes.findIndex((q, j) => q.kind === "dozer" && !w.deadAt.has(j)); w.lv.foes[f] = { ...w.lv.foes[f], a: 30, b: 30.01, y: 12 }; put(w, 0, 30, w.lv.foes[f].y + 0.6); p.inv = 0; p.vy = -3; w.step(() => REST); } assert.equal(p.lives, LIVES + 1, "five in a row");
// A friend who joins late is told all of it and ends up the same.
w = mk(8); w.mark("c0,1,50"); w.mark("e0,1,1"); w.mark(`p${pot.x},${pot.y}`); w.mark(`i${pot.x},${pot.y},0`); w.mark("g0,3"); const z = new World(LEVELS[8], [1], 2); z.t = w.t; z.replay = true; for (const a of w.all()) z.mark(a); z.replay = false; assert.equal(z.drops, w.drops); assert.equal(z.items.size, 1, "one taken, one left"); assert.equal(z.p[0].rang, 3); assert.equal(z.rush[0].got.size, 1); assert.equal(z.p[1].lives, LIVES);
// Old saves keep everything; the far places never move the first eight on.
const old = tidy({ open: 5, seeds: [7, 1], best: [60], hero: 1, solo: { done: 3, n: 9, at: 2 }, tally: { solo: { lives: 3, conts: 2, bank: 9 } } }); assert.equal(old.seeds.length, LEVELS.length); assert.equal(old.open, 5); assert.equal(old.worlds[0].chars[1].t.conts, 2); assert.equal(old.worlds[0].me, "h1"); assert.equal(old.worlds[0].trip.done, 3); assert.equal(old.wide, false); assert.equal(finished(fresh(), 10, 1, 50).open, 0); assert.equal(finished(fresh(), 7, 1, 50).open, WALK - 1);
console.log("mb round 3: ok"); process.exit(0);
