/** Playing with no buttons: every swipe does the one thing it should, wrong ones do nothing, and thousands of wobbly thumbs are read right. Then the real game is played with them. Run: npx tsx tests/mb/thumbs.mts */
import assert from "node:assert/strict";
import { FEEL, STILL, Thumbs, type Did, type Now } from "../../lib/mb/thumbs";
import { LEVELS } from "../../lib/mb/levels";
import { World, type Input } from "../../lib/mb/sim";
const W = 844, R = 640; let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, off = (a: number) => (rnd() - 0.5) * 2 * a;
type P = [ms: number, x: number, y: number];
/** One hand and a clock: plays the fingers and writes down every press that came out. */
class Hand {
  t = 1000; th = new Thumbs(); said: Did[] = []; now: Now = { ...STILL }; ups: Record<string, number> = {}; last: Input = { x: 0, jump: false, run: false, down: false }; on: Record<string, number> = {}; frame: number; n = 1;
  constructor(frame = 1000 / 60, now: Partial<Now> = {}) { this.frame = frame; Object.assign(this.now, now); this.th.on = (d) => { if (d !== "move") this.said.push(d); }; this.look(); }
  look() { const k = this.th.read(this.t, this.now) as unknown as Record<string, boolean>; for (const b of ["jump", "down", "spin", "act", "fire", "puff"]) { if (k[b] && !(this.last as unknown as Record<string, boolean>)[b]) this.ups[b] = (this.ups[b] ?? 0) + 1; if (k[b]) this.on[b] = (this.on[b] ?? 0) + this.t - this.seen; } this.seen = this.t; this.last = k as unknown as Input; if (k.act && !this.heldAct && !k.fire && !this.now.carry && this.now.near) this.now.carry = true; else if (this.now.carry && (k.spin || (k.act && !this.heldAct))) this.now.carry = false; this.heldAct = !!k.act; }
  heldAct = false; seen = 1000;
  wait(ms: number) { for (const e = this.t + ms; this.t < e; ) { this.t += this.frame; this.look(); } }
  /** a finger's whole way, in steps of about 8 ms like a real screen */ draw(p: P[], lift = true, id = this.n++) { let [, x, y] = p[0]; this.th.start(id, x, y, this.t, W); let clock = 0; for (let i = 1; i < p.length; i++) { const [ms, x1, y1] = p[i], n = Math.max(1, Math.round(ms / 8)); for (let k = 1; k <= n; k++) { this.t += ms / n; clock += ms / n; this.th.move(id, x + ((x1 - x) * k) / n, y + ((y1 - y) * k) / n, this.t); if (clock >= this.frame) { clock = 0; this.look(); } } x = x1; y = y1; } if (lift) { this.th.end(id, this.t); this.wait(400); } return id; }
}
const only = (h: Hand, want: Record<string, number>, what: string) => assert.deepEqual(h.ups, want, `${what}: ${JSON.stringify(h.ups)} ${h.said}`);
const FRAMES = [1000 / 120, 1000 / 60, 1000 / 30, 90];
for (const f of FRAMES) {
  let h = new Hand(f); h.draw([[0, R, 250], [70, R + 6, 190]]); only(h, { jump: 1 }, `swipe up at ${f}`); assert(h.on.jump >= Math.max(f, 100 - f * 2), `a real jump ${h.on.jump} at ${f}`);
  h = new Hand(f); h.draw([[0, R, 250], [60, R, 195], [500, R, 195]]); only(h, { jump: 1 }, "up and hold"); assert(h.on.jump > 480 - f * 2, "held");
  h = new Hand(f); h.draw([[0, R, 150], [70, R - 5, 210], [600, R - 5, 210]]); only(h, { down: 1 }, "down and hold"); assert(h.on.down > 560 - f * 2);
  h = new Hand(f); h.draw([[0, R, 200], [80, R + 60, 205]]); only(h, { spin: 1 }, "sideways");
  h = new Hand(f, { power: true }); h.draw([[0, R, 200], [80, R + 2, 203]]); only(h, { act: 1, fire: 1 }, "tap");
  h = new Hand(f); h.draw([[0, R, 200], [80, R + 2, 203]]); only(h, {}, "tap with nothing to throw");
  h = new Hand(f, { near: true }); const id = h.draw([[0, R, 200], [420, R + 1, 201]], false); only(h, { act: 1 }, "hold picks up"); assert(h.now.carry); h.th.end(id, h.t); h.wait(300); only(h, { act: 2 }, "let go puts down"); assert(!h.now.carry);
  h = new Hand(f, { near: true }); h.draw([[0, R, 200], [420, R + 1, 201], [60, R + 1, 150]]); only(h, { act: 1, spin: 1 }, "flick as you let go throws, no jump"); h = new Hand(f, { near: true }); h.draw([[0, R, 200], [420, R + 1, 201], [130, R + 4, 125]]); only(h, { act: 1, spin: 1 }, "a slow flick too");
  h = new Hand(f, { near: true }); { const i = h.draw([[0, R, 200], [420, R, 200], [60, R, 150], [500, R, 150]], false); only(h, { act: 1, jump: 1 }, "swipe up and stay: jump with them"); assert(h.now.carry); h.th.end(i, h.t); h.wait(300); only(h, { act: 2, jump: 1 }, "then put down"); }
  h = new Hand(f); for (let k = 0; k < 4; k++) h.draw([[0, R, 250], [50, R, 200]], true); only(h, { jump: 4 }, "four quick swipes, four jumps");
  h = new Hand(f, { carry: true }); h.draw([[0, R, 200], [60, R, 200]]); only(h, { act: 1 }, "a tap puts down a friend no finger is holding");
  h = new Hand(f); { h.th.start(90, 150, 200, h.t, W); h.th.start(91, R, 200, h.t + 20, W); h.t += 90; h.th.end(90, h.t); h.t += 20; h.th.end(91, h.t); h.wait(200); only(h, { puff: 1 }, "both thumbs"); }
  h = new Hand(f, { near: true }); { h.th.start(5, R, 200, h.t, W); h.wait(FEEL.holdMs + f); h.th.end(5, h.t); h.wait(400); assert(!h.now.carry, "let go at once: put down again"); }
}
// One finger, two moves: up then down without lifting slams; and coming back slowly from a jump does nothing.
{ let h = new Hand(); h.draw([[0, R, 250], [60, R, 190], [250, R, 190], [70, R, 260]]); only(h, { jump: 1, down: 1 }, "up, then down"); h = new Hand(); h.draw([[0, R, 250], [60, R, 190], [500, R, 235]]); only(h, { jump: 1 }, "drifting back"); h = new Hand(); h.draw([[0, R, 200], [2500, R + 25, 160]]); only(h, {}, "a slow drift is not a swipe"); }
// The stick: still in the middle, faster the further, full at the edge and past it, always rising; turning back is quick; the left never jumps.
{ const at = (d: number) => { const t = new Thumbs(); t.start(1, 150, 200, 0, W); t.move(1, 150 + d, 200, 400); const k = t.read(420, STILL); return k.x * (k.run ? 9.4 : 6); }; let was = 0; for (let d = 0; d <= 120; d++) { const v = at(d); assert(v >= was - 1e-9 && v - was < (was ? 0.45 : 1.8), `smooth at ${d}: ${was} ${v}`); assert(Math.abs(at(-d) + v) < 1e-9); was = v; } assert.equal(at(4), 0); assert(at(6) > 1.2 && at(12) < 4); assert(Math.abs(at(FEEL.edge) - 9.4) < 0.01); assert(Math.abs(at(300) - 9.4) < 0.01);
  const h = new Hand(); h.draw([[0, 150, 200], [150, 260, 200], [300, 260, 200], [70, 230, 200]], false); assert(h.th.x < -0.4, `turned at once: ${h.th.x}`); const g = new Hand(); g.draw([[0, 150, 250], [60, 150, 150]]); only(g, {}, "left thumb up"); }
// Two thumbs at once: running all the while.
{ const h = new Hand(); h.th.start(50, 150, 200, h.t, W); h.th.move(50, 200, 200, h.t + 30); h.draw([[0, R, 250], [60, R, 190]]); only(h, { jump: 1 }, "jump while running"); assert(h.last.run && h.last.x === 1); }
// The real game, played by fingers: two friends, and everything they do together.
{ const w = new World({ ...LEVELS[0], foes: [] }, [0, 1], 2), a = w.p[0], b = w.p[1], th = new Thumbs(); let t = 0; const REST: Input = { x: 0, jump: false, run: false, down: false };
  const go = (ms: number) => { let hi = 0, slam = 0; const y0 = a.y; for (const e = t + ms; t < e; ) { t += 1000 / 60; const k = th.read(t, w.can(a)); w.run(1 / 60, (i) => (i ? REST : k)); hi = Math.max(hi, a.y - y0); slam = Math.max(slam, a.slam); } return { hi, slam }; };
  const from = (x = 6) => { a.x = x; b.x = x + 0.9; for (const q of w.p) { q.y = 3; q.vx = q.vy = 0; q.inv = 0; q.carry = false; q.up = false; q.power = ""; } go(900); assert(a.ground && b.ground, "standing"); };
  const swipe = (id: number, dx: number, dy: number, ms = 60, stay = 0) => { th.start(id, R, 200, t, W); for (let i = 1; i <= 4; i++) { go(ms / 4); th.move(id, R + (dx * i) / 4, 200 + (dy * i) / 4, t); } const r = go(stay); return r; };
  from(); swipe(1, 0, -50); th.end(1, t); const low = go(900).hi, high = (from(), swipe(2, 0, -50, 60, 900).hi); th.end(2, t); go(300); assert(low < high - 0.8 && low > 1.5, `a flick is a low jump, holding is a high one: ${low} ${high}`);
  from(); swipe(3, 0, -50, 60, 220); for (let i = 1; i <= 4; i++) { go(15); th.move(3, R, 150 + i * 18, t); } assert(go(500).slam > 0, "up, then down without lifting: slam"); th.end(3, t); go(500);
  from(); swipe(4, 0, 50, 60, 300); assert(a.duck, "held down: ducking"); th.end(4, t); go(300); assert(!a.duck, "let go: up again");
  from(); th.start(5, R, 200, t, W); go(400); assert(a.carry && b.up, "held: picked up"); go(1500); assert(a.carry, "still held"); for (let i = 1; i <= 4; i++) { th.move(5, R, 200 - i * 13, t); go(15); } assert(go(300).hi > 1.5 && a.carry, "jumped with them"); go(900); th.end(5, t); go(300); assert(!a.carry && !b.up, "let go: put down");
  from(); th.start(6, R, 200, t, W); go(400); for (let i = 1; i <= 4; i++) { th.move(6, R, 200 - i * 13, t); go(12); } th.end(6, t); const y = b.y; let far = 0, me = 0; for (let i = 0; i < 30; i++) { go(16); far = Math.max(far, b.y - y); me = Math.max(me, a.y - 3); } assert(!a.carry && far > 0.5 && me < 0.2, `thrown, and no jump: ${far} ${me}`); go(900);
  from(); a.power = "chilli"; const n = a.throws; th.start(7, R, 200, t, W); go(70); th.end(7, t); go(300); assert(a.throws === n + 1 && !a.carry, "a tap throws a seed and never picks the friend up"); th.start(8, R, 200, t, W); go(400); assert(a.carry, "holding still picks up"); th.end(8, t); go(300); assert(!a.carry);
  from(); b.x = 2; th.start(9, 150, 200, t, W); th.move(9, 162, 200, t + 20); go(500); const walk = a.vx; th.end(9, t); from(); b.x = 2; th.start(9, 150, 200, t, W); th.move(9, 200, 200, t + 20); go(700); assert(walk > 1.5 && walk < 4.5 && a.vx > 9, `a little push walks, a big one runs: ${walk} ${a.vx}`); th.end(9, t); go(700); assert(Math.abs(a.vx) < 0.1, `stops ${a.vx}`); }
// Thousands of real-ish thumbs: arcs, slants, wobble, every size and speed. How many are read wrong?
const N = 4000, bad = { up: 0, down: 0, side: 0, tap: 0, hold: 0 };
for (const k of Object.keys(bad) as (keyof typeof bad)[]) for (let i = 0; i < N; i++) {
  const h = new Hand(FRAMES[i % 3], { power: true }), x = R + off(80), y = 200 + off(60), l = 32 + rnd() * 80, ms = 45 + rnd() * 120, a = off(0.42); let p: P[];
  // a thumb turns about its joint, so an upward swipe bends inwards
  if (k === "up") p = [[0, x, y], [ms / 2, x + Math.sin(a) * l * 0.5 + off(3), y - Math.cos(a) * l * 0.5], [ms / 2, x + Math.sin(a) * l - rnd() * l * 0.2, y - Math.cos(a) * l]]; else if (k === "down") p = [[0, x, y], [ms / 2, x + Math.sin(a) * l * 0.5 + off(3), y + Math.cos(a) * l * 0.5], [ms / 2, x + Math.sin(a) * l, y + Math.cos(a) * l]]; else if (k === "side") { const s = i % 2 ? 1 : -1, b = off(0.3); p = [[0, x, y], [ms / 2, x + s * l * 0.5, y + b * l * 0.4 + off(2)], [ms / 2, x + s * l, y + b * l]]; } else if (k === "tap") p = [[0, x, y], [30 + rnd() * 140, x + off(5), y + off(6)]]; else p = [[0, x, y], [260 + rnd() * 900, x + off(7), y + off(8)]];
  if (k === "side" && l < 40) { p = p.map(([m, q, r]) => [m, x + (q - x) * 1.4, r]) as P[]; } h.draw(p); const want = { up: "up", down: "down", side: "side", tap: "tap", hold: "hold" }[k]; if (h.said.length !== 1 || h.said[0] !== want) bad[k]++;
}
for (const [k, n] of Object.entries(bad)) assert(n / N < 0.01, `${k}: ${n} of ${N} read wrong`);
console.log(`ok thumbs: every move at 120, 60, 30 and 11 pictures a second; read wrong out of ${N} each: ${Object.entries(bad).map(([k, n]) => `${k} ${n}`).join(", ")}`);
