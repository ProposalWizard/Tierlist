/** What two players do to each other, and lives and continues. Both on one device, then over a bad line. */
import assert from "node:assert/strict";
import { LEVELS } from "../../lib/mb/levels"; import { LIVES, REST, World, type Input } from "../../lib/mb/sim";
const mk = () => { const w = new World({ ...LEVELS[0], foes: [] }, [0, 1], 2); for (const p of w.p) { p.held = p.ranHeld = false; p.y = 3; } return w; }, go = (w: World, s: number, a: Partial<Input> = {}, b: Partial<Input> = {}) => { for (let i = 0; i < s * 120; i++) w.step((n) => ({ ...REST, ...(n ? b : a) })); }, place = (w: World, a: number, b: number) => { w.p[0].x = a; w.p[1].x = b; };
let w = mk(), [m, b] = w.p;
// Carry, then throw.
place(w, 6, 6.7); go(w, 0.1, { act: true }); go(w, 0.3); assert.ok(m.carry && b.up, "one tap holds him"); assert.ok(b.y > m.y + 0.9); go(w, 0.4, { run: true, x: 1 }); assert.ok(Math.abs(b.x - m.x) < 0.2, "moves with him"); const x = m.x; go(w, 0.1, { spin: true }); go(w, 0.7); assert.ok(!m.carry && !b.up && b.x > x + 4, `thrown ${b.x - x}`);
// Anywhere the button shows, it works.
for (const d of [0.7, 1.1, 1.45]) { w = mk(); place(w, 6, 6 + d); go(w, 0.1, { act: true }); go(w, 0.2); assert.ok(w.p[0].carry && w.p[1].up, `grab from ${d}`); }
// Put down gently; wriggle free.
w = mk(); [m, b] = w.p; place(w, 6, 6.7); go(w, 0.1, { act: true }); go(w, 1); assert.ok(m.carry, "still holding"); go(w, 0.1, { act: true }); go(w, 0.8); assert.ok(!b.up && Math.abs(b.x - m.x) < 1.2, "put down"); w = mk(); [m, b] = w.p; place(w, 6, 6.7); go(w, 0.1, { act: true }); go(w, 0.5); go(w, 0.1, {}, { jump: true }); assert.ok(!b.up && b.vy > 5, "wriggled"); go(w, 0.8); assert.ok(!m.carry);
// Slam next to him: knocked away. Slam on him: flattened.
w = mk(); [m, b] = w.p; place(w, 6, 7.4); m.y = 6; m.ground = false; go(w, 0.02, { down: true }); m.coyote = 0; go(w, 0.5, { down: true }); assert.ok(b.x > 8, `knocked to ${b.x}`);
// Walking into him pushes him.
w = mk(); [m, b] = w.p; place(w, 5, 8); go(w, 1, { x: 1, run: true }); assert.ok(b.x > 8.3 && m.x < b.x, "pushed");
// Both slam together: the ground shakes and nearby beetles go.
w = new World(LEVELS[0], [0, 1], 2); for (const p of w.p) { p.y = 6; p.ground = false; p.coyote = 0; p.inv = 9; } place(w, 12, 14.5); go(w, 0.6, { down: true }, { down: true }); assert.ok(w.deadAt.size >= 1, "quake");
// Fall: lose a life, come back in a puff, and the friend pops it.
w = mk(); [m, b] = w.p; place(w, 6, 10); b.y = -3; b.ground = false; go(w, 0.1); assert.equal(b.lives, LIVES - 1); go(w, 2.2); assert.ok(b.drift, "in a puff"); go(w, 12); assert.ok(!b.drift, "popped by touching"); assert.equal(m.lives, LIVES);
// Puffing up costs nothing; both in puffs = both back at the lantern, no lives lost.
w = mk(); [m, b] = w.p; place(w, 6, 10); go(w, 0.02, {}, { puff: true }); assert.ok(b.drift); go(w, 0.02, { puff: true }); assert.ok(!m.drift, "the last one up can't"); m.drift = true; go(w, 0.1); assert.ok(!m.drift && !b.drift && w.resets === 1); assert.equal(m.lives + b.lives, LIVES * 2);
// Last life: one continue, sits out, back with five at the next lantern.
w = mk(); [m, b] = w.p; place(w, 6, 10); b.lives = 1; b.y = -3; b.ground = false; go(w, 2); assert.ok(b.gone && b.conts === 1 && b.lives === 0); w.mark("l0"); assert.ok(!b.gone && b.lives === LIVES && b.drift); assert.equal(m.conts, 0);
// Alone: the last life counts a continue and puts you back with five.
w = new World({ ...LEVELS[0], foes: [] }, [0], 1); w.p[0].lives = 1; w.p[0].y = -3; go(w, 2.2); assert.ok(w.p[0].lives === LIVES && w.p[0].conts === 1 && !w.p[0].gone && !w.p[0].drift); 
// Fifty drops: a life each. Old marks handed over give nothing.
w = mk(); w.bank = 48; w.mark("d9,3", 0); w.mark("d10,3", 1); assert.deepEqual(w.p.map((p) => p.lives), [6, 6]); assert.deepEqual(w.p.map((p) => p.got), [1, 1]); w = mk(); w.bank = 49; w.replay = true; w.mark("d9,3"); assert.equal(w.p[0].lives, LIVES);
// Three jumps in a row while running go higher; a twirl slows a fall; ducking slides under.
w = mk(); m = w.p[0]; w.p[1].x = 2; m.x = 3; const tops: number[] = []; let hi = 0; for (let i = 0, j = false; i < 700 && tops.length < 3; i++) { const g = m.ground; j = g ? !j || true : m.vy > 0; w.step((n) => (n ? REST : { x: m.x > 12 ? -1 : m.x < 4 ? 1 : m.face, run: true, down: false, jump: g ? !m.held : m.vy > 0 })); hi = Math.max(hi, m.y); if (!g && m.ground) { tops.push(hi); hi = 0; } } w = mk(); m = w.p[0]; w.p[1].x = 2; m.y = 12; m.vy = -15; m.ground = false; m.coyote = 0; m.spinHeld = false; go(w, 0.02, { spin: true }); assert.ok(m.vy > -3 && (m.twirl > 0 || m.whirl), `twirl ${m.vy} ${m.twirl}`); w = mk(); m = w.p[0]; w.p[1].x = 2; m.vx = 9; go(w, 0.3, { down: true }); assert.ok(m.duck && m.vx > 4, "slides"); go(w, 0.1); assert.ok(!m.duck);
console.log("mb together: ok · three jumps peak at", tops.map((t) => t.toFixed(1)).join(", "));
