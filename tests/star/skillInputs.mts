/** The skill stick (lib/star/skillInputs.ts): every drawing, drawn 100 times the way a thumb draws it. */
import assert from "node:assert/strict";
import { INPUTS, INPUT, drawDown, drawMove, drawRest, drawUp, forHim, keyPress, mirrorWay, readDrawing, type Drawing, type Read, type SkillInput, type Way } from "../../lib/star/skillInputs";
import { sideFor } from "../../lib/star/carry";
import { mulberry32 } from "../../lib/star/season";
const W = 390, gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
/** A thumb: each stroke up to 16 degrees off, 0.13 to 0.3 of the phone long, bowed, corners rounded, slow or quick, jittery, a wait at some corners. */
export function human(i: SkillInput, side: 1 | -1, r: () => number, run = 0, wild = 1) {
  const ways = side < 0 ? i.strokes : i.strokes.map(mirrorWay), size = W * (0.13 + 0.15 * r()), pts: { x: number; y: number }[] = [{ x: 0, y: 0 }], tilt = gauss(r) * 6 * wild;
  const at = (deg: number, l: number) => { const a = ((deg + tilt + run) * Math.PI) / 180, e = pts[pts.length - 1]; pts.push({ x: e.x + Math.sin(a) * l, y: e.y - Math.cos(a) * l }); };
  if (i.round) { const fat = 0.7 + 0.6 * r(), turn = side; for (let k = 0; k < 30; k++) { const a = (k / 29) * 180, x = turn * Math.sin((a * Math.PI) / 180) * fat, y = -Math.cos((a * Math.PI) / 180); at((Math.atan2(x, -(-y)) * 180) / Math.PI, (size * 2.2) / 30); } }
  else for (const w of ways) { const deg = w * 45 + gauss(r) * 7 * wild, bow = gauss(r) * 14 * wild, l = size * (0.7 + 0.6 * r()); for (let k = 0; k < 14; k++) at(deg + bow * (k / 13 - 0.5) * 2, l / 14); }
  // round the corners, then time it
  const soft = pts.map((_, k) => { const a = pts[Math.max(0, k - 2)], b = pts[k], c = pts[Math.min(pts.length - 1, k + 2)]; return { x: (a.x + 2 * b.x + c.x) / 4, y: (a.y + 2 * b.y + c.y) / 4 }; });
  const ms = (90 + 170 * r()) * (i.round ? 2.2 : ways.length), stop = ways.length > 1 && !i.round && r() < 0.4 ? 40 + 130 * r() : 0, out: { x: number; y: number; t: number }[] = [];
  let l = 0; const all = soft.slice(1).reduce((s, p, k) => s + Math.hypot(p.x - soft[k].x, p.y - soft[k].y), 0);
  soft.forEach((p, k) => { if (k) l += Math.hypot(p.x - soft[k - 1].x, p.y - soft[k - 1].y); out.push({ x: 260 + p.x + gauss(r) * 0.8, y: 500 + p.y + gauss(r) * 0.8, t: 1000 + (l / all) * ms + (k > 14 ? stop : 0) }); });
  return { path: out, corner: ways.length > 1 ? out[Math.min(14, out.length - 1)].t : 0 };
}
/** Through the live reader, a picture every 16 ms: everything it asked for, and when. */
export function live(path: { x: number; y: number; t: number }[]) {
  const got: { r: Read; t: number }[] = [], add = (r: Read | null, t: number) => { if (r) got.push({ r, t }); }, d: Drawing = drawDown(path[0]); let i = 1; const end = path[path.length - 1].t;
  for (let t = path[0].t + 8; t < end + 300; t += 8) { let m = null; while (i < path.length && path[i].t <= t) m = path[i++]; if (m && i < path.length) add(drawMove(d, m, W), t); if (i >= path.length && d.down) add(drawUp(d, path[path.length - 1], W), t); add(drawRest(d, t), t); }
  return got;
}
if (process.argv[1]?.includes("skillInputs")) {
  const r = mulberry32(5); let all = 0, right = 0; const lat: number[] = [], after: number[] = [], miss: Record<string, number> = {};
  for (const i of INPUTS) { let ok = 0; for (let k = 0; k < 100; k++) {
    const side = (r() < 0.5 ? 1 : -1) as 1 | -1, h = human(i, side, r), g = live(h.path), e = g[g.length - 1]; all++;
    const sym = i.strokes.every((w) => mirrorWay(w) === w), hit = e && e.r.input === i && (sym || e.r.side === side); if (hit) { ok++; right++; } else miss[`${i.id} > ${e?.r.input.id ?? "nothing"}`] = (miss[`${i.id} > ${e?.r.input.id ?? "nothing"}`] ?? 0) + 1;
    if (g[0]) lat.push(g[0].t - h.path[0].t); if (hit && i.strokes.length > 1) after.push(e.t - h.path[h.path.length - 1].t);
  } console.log(`${i.name.padEnd(18)} ${ok}/100`); if (!process.env.LOOK) assert(ok >= 92, i.name); }
  const med = (a: number[], q = 0.5) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
  console.log(`right ${right}/${all}; from the thumb setting off to his first step asked for: ${med(lat)} ms (9 in 10: ${med(lat, 0.9)}); the bigger move asked for, against the lift: ${med(after)} ms (9 in 10: ${med(after, 0.9)})`, miss);
  assert(right / all >= 0.95);
  // a phone that lags: a point only every 50 ms
  { let ok = 0; for (let k = 0; k < 520; k++) { const i = INPUTS[k % INPUTS.length], h = human(i, -1, r).path; let t = -99; const few = h.filter((p, j) => (j === 0 || j === h.length - 1 || p.t - t >= 50) && ((t = p.t), true)), g = live(few); if (g[g.length - 1]?.r.input === i) ok++; } console.log(`a point every 50 ms: ${ok}/520 right`); assert(ok >= 440); }
  // up is up the screen, whichever way he runs: the move has the drawing's name, and he leaves to the side it was drawn
  const c0 = (deg: number) => ({ x: Math.sin((deg * Math.PI) / 180), y: -Math.cos((deg * Math.PI) / 180) });
  for (const i of INPUTS.filter((q) => q.exit)) for (const side of [-1, 1] as const) {
    assert.equal(sideFor(c0(0), side, i.exit), side); // straight up: as drawn
    for (let deg = -180; deg < 180; deg += 5) {
      const s = sideFor(c0(deg), side, i.exit), leaves = ((deg + s * i.exit) * Math.PI) / 180;
      if (Math.abs(Math.abs(deg) - 90) <= 5 && Math.abs(i.exit - 90) < 10) assert(Math.cos(leaves) > 0.9, `${i.id} ${deg}: across the pitch, it turns him up it`);
      assert.equal(sideFor(c0(-deg), -side as 1 | -1, i.exit) + s, 0, `${i.id} ${deg}`); // (a mirror of itself)
    }
  }
  assert.equal(sideFor(c0(180), -1, 32), 1); // running back down the screen, a drawing to the left still leaves to the screen's left
  // not got it yet: the easy one of its first stroke, always something
  for (const i of INPUTS) for (const t of [40, 65, 90]) { const f = forHim({ input: i, side: -1, off: 0 }, t); assert(f.input.needs <= t); if (t >= i.needs) assert.equal(f.input, i); else assert.equal(f.input.strokes.length, 1); }
  assert.equal(forHim({ input: INPUTS.find((i) => i.id === "elastico")!, side: -1, off: 0 }, 40).side, 1); // (his foot goes out that way: that is the part he can do)
  // the keys
  for (const i of INPUTS) for (const side of [-1, 1] as const) {
    const ways = side < 0 ? i.strokes : i.strokes.map(mirrorWay), st = { ways: [] as Way[], t: 0, more: false }; let e: Read | null = null, t = 1000;
    for (const w of ways) { if (w % 2) { keyPress(st, ((w + 7) % 8) as Way, t); e = keyPress(st, ((w + 1) % 8) as Way, t + 20); } else e = keyPress(st, w, t); t += 180; }
    assert.equal(e!.input, i, `${i.id} on the keys`); assert(i.strokes.every((w) => mirrorWay(w) === w) ? e!.side === 0 : e!.side === side);
  }
  assert(readDrawing([{ x: 0, y: 0 }, { x: 0, y: -50 }], true)!.input.id === "stepover" && INPUT.waitMs === 250);
  console.log("skillInputs: ok");
}
