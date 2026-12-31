/** The thumb on the run (lib/star/carryThumb.ts): flicks are found, slow and quick, and plain steering does not set one off. */
import assert from "node:assert";
import { stickRest, swipeDown, swipeMove, snapOffBall, swipeOnBall, thumbDown, thumbMove, thumbUp, THUMB } from "../../lib/star/carryThumb";
import { mulberry32 } from "../../lib/star/season";
const W = 390, R = THUMB.ring * W, ease = (u: number) => u * u * u * (10 - 15 * u + 6 * u * u); // a hand sets off and stops gently
type P = { x: number; y: number };
/** From a to b in `ms`, a touch every 1/60 s; how many flicks came of it. */
const slide = (st: ReturnType<typeof thumbDown>, a: P, b: P, ms: number, t0: number, w = 0) => { let n = 0; const k = Math.max(2, Math.round(ms / 16.7)); for (let i = 1; i <= k; i++) { const u = ease(i / k), bow = Math.sin(u * Math.PI) * w; if (thumbMove(st, { x: a.x + (b.x - a.x) * u + bow, y: a.y + (b.y - a.y) * u + bow, t: t0 + i * 16.7 }, W)) n++; } return n; };
// flicks from the stick, in every direction, quick to slow, with a thumb's own length
const miss = [0, 0], tried = [0, 0]; let got = 0, twice = 0, all = 0; const r = mulberry32(4);
for (let i = 0; i < 400; i++) {
  const st = thumbDown({ x: 100, y: 600, t: 0 }), a0 = r() * 6.28, from = { x: 100 + Math.cos(a0) * R * 0.8, y: 600 + Math.sin(a0) * R * 0.8 }; slide(st, { x: 100, y: 600 }, from, 300, 0);
  const a = r() * 6.28, l = 70 + r() * 60, ms = 90 + r() * 170; let n = slide(st, from, { x: from.x + Math.cos(a) * l, y: from.y + Math.sin(a) * l }, ms, 700); all++; const back = Math.cos(a - a0) < -0.5 ? 1 : 0; tried[back]++; if (n) got++; else miss[back]++; if (n > 1) twice++;
}
// straight back over the middle and off the glass: always
let off = 0; for (let i = 0; i < 100; i++) { const l = 60 + r() * 60, ms = 90 + r() * 140, st = thumbDown({ x: 100, y: 600, t: 0 }); slide(st, { x: 100, y: 600 }, { x: 100, y: 560 }, 300, 0); const n = slide(st, { x: 100, y: 560 }, { x: 100, y: 560 + l }, ms, 700); if (n || thumbUp(st, { x: 100, y: 560 + l, t: 700 + ms + 16 }, W)) off++; }
assert(off >= 97, `back and off: ${off}`);
// a swipe on its own: down, across, up
let own = 0; for (let i = 0; i < 200; i++) { const a = r() * 6.28, l = 34 + r() * 70, ms = 90 + r() * 260, st = thumbDown({ x: 200, y: 600, t: 0 }), b = { x: 200 + Math.cos(a) * l, y: 600 + Math.sin(a) * l }, n = slide(st, { x: 200, y: 600 }, b, ms, 0); if (n || thumbUp(st, { ...b, t: ms + 16 }, W)) own++; if (n > 1) twice++; }
// on the ball: a quick swipe is a move, a pull is a kick
assert(swipeOnBall(120, 80, -20, W) && swipeOnBall(240, -70, 10, W) && swipeOnBall(140, 5, 80, W)); assert(!swipeOnBall(230, 5, 80, W) && !swipeOnBall(320, 80, 0, W) && !swipeOnBall(90, 8, 8, W));
{ const go = (dx: number, dy: number, ms: number, rest = 0) => { const q = [{ x: 0, y: 0, t: 0 }, { x: 0, y: -30, t: 300 }]; for (let i = 1; i <= 8; i++) q.push({ x: dx * i / 8, y: -30 + dy * i / 8, t: 500 + ms * i / 8 }); return !!snapOffBall(q, 500 + ms + rest, W); };
  assert(go(100, 0, 130) && go(-70, -40, 150)); assert(!go(20, 120, 130) && !go(80, 80, 150) && !go(100, 0, 500) && !go(100, 0, 130, 250)); }
// the other thumb: any swipe, slow or quick, is one move; two in one touch are two
for (const ms of [80, 200, 450, 900]) for (const a of [0, 1, 2.5, 4]) { const s = swipeDown({ x: 300, y: 500, t: 0 }); let n = 0, dir = 0; const k = Math.max(3, Math.round(ms / 16.7)); for (let i = 1; i <= k; i++) { const f = swipeMove(s, { x: 300 + Math.cos(a) * 90 * ease(i / k), y: 500 + Math.sin(a) * 90 * ease(i / k), t: i * 16.7 }, W); if (f) { n++; dir = Math.atan2(f.y, f.x); } } assert.equal(n, 1, `${ms} ms`); assert(Math.cos(dir - a) > 0.99); }
{ const s = swipeDown({ x: 300, y: 500, t: 0 }); let n = 0, t = 0; for (const [x0, x1] of [[300, 220], [220, 310]]) { for (let i = 1; i <= 10; i++) if (swipeMove(s, { x: x0 + (x1 - x0) * ease(i / 10), y: 500, t: (t += 16.7) }, W)) n++; t += 120; } assert.equal(n, 2, "there and back"); }
{ const q = stickRest(390, 740); assert(q.x - q.r >= 10 && q.x + q.r < 145, "clear of the edge and of the man in the middle"); }
// steering: a thumb that wanders the ring, sweeps across it and circles it. Seconds of it, and what it set off
let wrong = 0, secs = 0;
for (let i = 0; i < 60; i++) {
  let t = 0, p = { x: 100, y: 600 }; const st = thumbDown({ ...p, t });
  for (let k = 0; k < 14; k++) { const a = r() * 6.28, q = R * (0.6 + r() * 0.7), b = { x: 100 + Math.cos(a) * q, y: 600 + Math.sin(a) * q }, ms = 220 + r() * 380; wrong += slide(st, p, b, ms, t, (r() - 0.5) * 16); t += ms + 40 + r() * 300; p = b; }
  secs += t / 1000;
}
console.log(`flicks from the stick found ${got}/${all}  (back over the middle: ${tried[1] - miss[1]}/${tried[1]}); swipes alone ${own}/200; counted twice ${twice}; steering set off ${wrong} in ${secs.toFixed(0)} s`);
assert((tried[0] - miss[0]) / tried[0] > 0.95); assert((tried[1] - miss[1]) / tried[1] > 0.5); assert(own >= 196); assert.equal(twice, 0); assert(wrong / secs < 1 / 25, `false ones: ${wrong}`);
