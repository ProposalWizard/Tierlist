/** Round 13 (Mikey, 30 Dec 2026, "keep working"): the new pieces of World 2, each tried by hand. npx tsx tests/mb/round13.mts */
import assert from "node:assert/strict"; import { Make } from "../../lib/mb/make"; import { LEVELS } from "../../lib/mb/levels"; import { hotAt, liftAt, World, type Input } from "../../lib/mb/sim";
const REST: Input = { x: 0, jump: false, run: false, down: false, spin: false } as Input;
const flat = (f: (m: Make) => void) => { const m = new Make(40); m.land(120, 3); f(m); m.goal = { x: 118.5, y: 3 }; return new World(m.done(0, "t", "cave"), [0], 1); };
const go = (w: World, secs: number, k: (t: number) => Partial<Input> = () => ({})) => { const n = Math.round(secs * 120); for (let i = 0; i < n; i++) w.step(() => ({ ...REST, ...k(i / 120) })); };
const at = (w: World, x: number, y = 3) => { const p = w.p[0]; Object.assign(p, { x, y, vx: 0, vy: 0, ground: true, inv: 0, out: 0, lift: -1 }); return p; };
// The sea: safe on its floor while it is out, not when it comes in; and it always comes in slowly enough to be seen.
{ const w = flat((m) => m.sea(30, 20, 1.8, 4, 8)), p = at(w, 40); w.t = 80; go(w, 3); assert.ok(!p.out, "safe while it is out"); go(w, 2.5); assert.ok(p.out || p.drift || p.x !== 40, "caught by it"); let was = hotAt(w.lv.hots![0], 0), top = 0; for (let t = 0; t < 8; t += 0.01) { const y = hotAt(w.lv.hots![0], t); top = Math.max(top, Math.abs(y - was) / 0.01); was = y; } assert.ok(top < 6, `no faster than you can jump: ${top.toFixed(1)}`); }
// A slab on it carries you up and never dips you in.
{ const w = flat((m) => m.sea(30, 20, 1.8, 10, 9).float(38, 4, 3.5)), p = at(w, 40, 3.5); w.t = 90; let high = 0; for (let i = 0; i < 18; i++) { go(w, 0.5); high = Math.max(high, p.y); assert.ok(!p.out, "never burnt on it"); } assert.ok(high > 11.5, `carried to ${high}`); }
// A lid on a geyser: up, and the jump off the top is a full one.
{ const w = flat((m) => m.cap(40, 3, 8, 5, 0.5)), p = at(w, 41.5, 3.5); w.t = 50; go(w, 1.2); assert.ok(Math.abs(p.y - 11.5) < 0.1, `lid at ${p.y}`); let high = 0; go(w, 0.8, () => { high = Math.max(high, p.y); return { jump: true }; }); assert.ok(high > 15, `off the top to ${high}`); }
// The wind: a jump with it goes much further than without, one against it hardly anywhere, and whoever ducks is not pushed.
{ const far = (push: number) => { const w = flat((m) => { if (push) m.gust(0, 0, 120, 30, push); }), p = at(w, 60); let k = 0; go(w, 0.4, () => ({ x: 1, run: true })); const x = p.x; go(w, 1.6, () => { if (p.ground && k++ > 2) p.vx = 0; return { x: p.ground && k > 2 ? 0 : 1, run: true, jump: k < 3 }; }); return p.x - x; }; const [a, b, c] = [far(0), far(7), far(-7)]; assert.ok(b > a + 3.5 && c < a - 3.5, `${a} ${b} ${c}`);
  const w = flat((m) => m.gust(0, 0, 120, 30, 9)), p = at(w, 60); go(w, 1); assert.ok(p.x > 62, "pushed along the ground"); at(w, 60); go(w, 0.3, () => ({ down: true })); const x = p.x; go(w, 1, () => ({ down: true })); assert.ok(Math.abs(p.x - x) < 0.1, "not when you duck"); }
// A rock on a chain: you stay on it, and leave with its speed.
{ const w = flat((m) => m.hang(60, 25, 16, 4, 5.4)), p = at(w, 60); w.t = 5.4 * 20.25; const X = () => { const o = liftAt(w.lv.lifts[0], w.t); return { x: o.x + 2, y: o.y }; }; Object.assign(p, X()); for (let i = 0; i < 40; i++) { go(w, 0.25); assert.ok(Math.abs(p.x - X().x) < 0.4 && p.lift === 0, "stays on"); } while (X().x < 60 || X().x > 61 || liftAt(w.lv.lifts[0], w.t + 0.01).x < liftAt(w.lv.lifts[0], w.t).x) go(w, 1 / 120); go(w, 1 / 60); const v0 = p.vx; go(w, 1 / 30, () => ({ jump: true })); assert.ok(p.vx - v0 > 8, `leaves with ${p.vx.toFixed(1)}`); }
// The dark place: dark until the lever, then lit for good.
{ const lv = LEVELS[29], w = new World({ ...lv, foes: [] }, [0], 1), q = lv.pulls![lv.lit!]; assert.equal(w.lit(), 0); at(w, q.x + 1, q.y); go(w, 2); assert.equal(w.lit(), 1); }
// Nobody is ever asked to wait long: every sea is out at least 3 seconds, every geyser and swing comes round within 9.
for (const lv of LEVELS.slice(24, 32)) { for (const h of lv.hots ?? []) if (h.sea) assert.ok(h.sea.every * 0.46 > 3, lv.name); for (const l of lv.lifts) if (l.cap || l.hang) assert.ok(l.every <= 9, lv.name); }
console.log("mb round13: ok");
