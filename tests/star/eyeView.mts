/** A ball that comes to you, from your own eyes (style3d/eyeView.ts, ballTypes.ts): npx tsx tests/star/eyeView.mts */
import { EYE, eyeBall, eyeBallT, eyeCam, type EyeBall, EDGE, eyeClear, eyeFade, eyeSees } from "../../lib/star/style3d/eyeView";
import { BALL_TYPES, ballPath } from "../../lib/star/style3d/ballTypes";
import { AIR_TAP_POWER, airTapAimX } from "../../lib/star/airTap";
import { airStrike, eyesStrike } from "../../lib/star/airControl";

let n = 0, bad = 0;
const ok = (v: boolean, w: string) => { n++; if (!v) { bad++; if (bad < 12) console.log("  BAD", w); } };
const RAD = Math.PI / 180, wrap = (a: number) => ((a + 540) % 360) - 180, ASP = 366 / 752, DT = 1 / 60;
const lines: string[] = [];
for (const b of BALL_TYPES) for (const side of [1, -1] as const) for (const level of [0, 1]) {
  let gone = 0, half = 0, goal = 0, deep = 0;
  for (const [x, y] of [[28, 9], [34, 9], [40, 13], [44.5, 10], [24, 12]]) {
    const p = ballPath(b, { x, y }, side, level), id = `${b.id} ${side} level ${level} (${x},${y})`;
    ok(Math.hypot(p.at(p.durS).x - x, p.at(p.durS).y - y) < 1e-6, id + ": reaches you");
    for (const calm of [false, true]) {
      let last: number | null = null, out = 0, fast = 0;
      for (let t = -EYE.preS; t <= p.durS + 0.08; t += DT) {
        const a: EyeBall = { t, D: p.durS, spot: { x, y }, from: p.at(0), at: p.at, feel: b.eye }, v = eyeCam(a, 0.15, calm, undefined, ASP), q = eyeBall(a);
        ok(Number.isFinite(v.pos[0] + v.pos[2] + v.look[1] + v.fov), id + ": real numbers");
        // (28 Dec 2026: a header is hit at the top of your jump, so there your eyes go up, only up and only by EYE.jump)
        ok(b.kind === "header" ? v.pos[1] >= EYE.up && v.pos[1] <= EYE.up + EYE.jump + 1e-9 && (t > p.durS * 0.6 || v.pos[1] === EYE.up) : v.pos[1] <= EYE.up && v.pos[1] >= EYE.up - (b.eye.down ?? 0) - 1e-9 && (t > p.durS * 0.6 || v.pos[1] === EYE.up), id + ": your eyes are at your height, or your jump's, or as low as you reach for it");
        { // up and down the picture (share from the top): the ball always in it, the far line of the pitch never low (stands), the bar in as you hit it
          const pi = Math.asin(Math.max(-1, Math.min(1, v.look[1] - v.pos[1]))), hv = Math.tan((v.fov / 2) * RAD), fr = (d: number, h: number) => 0.5 - (0.5 * Math.tan(Math.atan2(h - v.pos[1], d) - pi)) / hv;
          const bf = fr(Math.hypot(q.x - v.pos[0], q.y - v.pos[2]), q.z + 0.15);
          ok(bf > 0.1 && bf < 0.8, id + `: the ball is in the picture, top to bottom (${bf.toFixed(2)})`);
          ok(0.5 + (0.5 * Math.tan(pi)) / hv < 0.52, id + ": stands and sky never take more than half");
          // (30 Dec 2026, Harry: "there's too much crowd in alot of these shots": the foot of the boards, 4 m off the pitch, along the middle of the picture)
          { const yw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]), dx = Math.sin(yw), dy = -Math.cos(yw), away = Math.min(dx > 0 ? (72 - v.pos[0]) / dx : (-4 - v.pos[0]) / Math.min(-1e-9, dx), dy > 0 ? (108.6 - v.pos[2]) / dy : (-3.6 - v.pos[2]) / Math.min(-1e-9, dy)); if (t >= 0 && q.z < 1.1) ok(fr(away, 0) < 0.26, id + `: stands and boards are at most a quarter while the ball is low (${fr(away, 0).toFixed(2)})`); }
          if (Math.abs(t - p.durS) < DT / 2) { ok(0.5 + (0.5 * Math.tan(pi)) / hv < 0.35, id + ": as you hit it, the grass starts a third of the way down at most"); ok(fr(v.pos[2], 2.44) > 0.04, id + ": the bar is in as you hit it"); }
        }
        ok(Math.hypot(v.pos[0] - q.x, v.pos[2] - q.y) > 1.2, id + ": the ball never goes through you");
        const yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]) / RAD;
        if (last !== null) { const w = Math.abs(wrap(yaw - last)) / DT; fast = Math.max(fast, w); ok(w <= (calm ? EYE.rate : EYE.rateMax) + 0.6, id + ": head turns no faster than it may"); }
        last = yaw;
        if (calm) continue;
        const across = (X: number, Y: number) => { const d = wrap(Math.atan2(X - v.pos[0], v.pos[2] - Y) / RAD - yaw); return Math.abs(d) > 85 ? 9 : Math.abs(Math.tan(d * RAD)) / (Math.tan((v.fov / 2) * RAD) * ASP); };
        const w = across(q.x, q.y);
        if (w > 1) { out += DT; ok(t < p.durS - 0.35, id + `: in the picture for the last 0.35 s (${(t - p.durS).toFixed(2)})`); }
        if (t > p.durS / 2) { half = Math.max(half, w); if (level === 0) ok(w <= 0.7, id + `: in the middle 70% from half way (${w.toFixed(2)})`); }
        if (Math.abs(t - p.durS) < DT / 2) { const g = Math.max(across(30.34, 0), across(37.66, 0)); goal = Math.max(goal, g); if (fast > EYE.rate + 0.6) ok(Math.min(across(30.34, 0), across(37.66, 0)) < 1 && g < 1.35, id + `: a faster head only to have the goal in (${g.toFixed(2)})`); if (level === 0) ok(g < 0.99, id + `: both posts in as you hit it (${g.toFixed(2)})`); }
      }
      if (!calm) { gone = Math.max(gone, out); deep = Math.max(deep, p.durS); }
    }
  }
  lines.push(`${b.name}, ${side > 0 ? "right" : "left"}, ${level ? "top" : "bottom"}: ${ballPath(b, { x: 34, y: 10 }, side, level).durS.toFixed(2)} s, out of the picture ${gone.toFixed(2)} s at most, from half way within ${(half * 100).toFixed(0)}%, posts ${(goal * 100).toFixed(0)}%`);
}
// the match's own crosses (30 Dec 2026: 112 of 400 headers had no goal in the picture at the hit): from behind you, close in, any side
for (const flip of [false, true]) for (const [x, y, fx, fy] of [[40, 4, 66, 3], [40, 6, 65, 16], [41, 6, 66, 16], [28, 6, 64, 17], [27, 8, 58, 17], [29, 12, 58, 17], [27, 11, 57, 17], [42, 7, 56, 7]]) {
  const X = (v: number) => (flip ? 68 - v : v), from = { x: X(fx), y: fy }, spot = { x: X(x), y }, D = Math.hypot(fx - x, fy - y) / 17, at = (u: number) => { const k = Math.max(0, Math.min(1, u / D)); return { x: from.x + (spot.x - from.x) * k, y: fy + (y - fy) * k, z: 0.3 + 1.6 * k + 6 * k * (1 - k) }; };
  let out = 0;
  for (let t = -EYE.preS; t <= D + 1e-6; t += DT) {
    const a: EyeBall = { t, D, spot, from, at }, v = eyeCam(a, 0.15, false, undefined, ASP), q = eyeBall(a), yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]) / RAD;
    const across = (px: number, py: number) => { const d = wrap(Math.atan2(px - v.pos[0], v.pos[2] - py) / RAD - yaw); return Math.abs(d) > 85 ? 9 : Math.abs(Math.tan(d * RAD)) / (Math.tan((v.fov / 2) * RAD) * ASP); }, id = `served (${spot.x},${y}) from (${from.x},${fy})`;
    if (t > D / 2 && across(q.x, q.y) > 1) { out += DT; ok(t < D - 0.35, id + ": the ball is in for the last 0.35 s"); }
    if (t > D - DT) ok(Math.min(across(30.34, 0), across(37.66, 0)) < 1, id + ": the goal is in the picture as you hit it");
    ok(v.pos[2] > 0.5, id + ": your eyes are on the pitch");
  }
  ok(out <= 0.32, `served (${spot.x},${y}): out of the picture ${out.toFixed(2)} s`);
}
// a man near you: off the picture's edge as you hit it if 2 m is enough, never further from where he is, never sliding
let cut = 0, clear = 0;
for (const b of BALL_TYPES) for (const side of [1, -1] as const) {
  const spot = { x: 34, y: 10 }, p = ballPath(b, spot, side, 0), a = { t: p.durS, D: p.durS, spot, from: p.at(0), at: p.at, feel: b.eye }, v = eyeCam(a, 0.15, false, { yaw: 0, pitch: 0 }, ASP), yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]);
  for (let x = 24; x <= 44; x += 0.23) for (let y = 3; y < 14; y += 0.37) {
    const [q] = eyeClear([{ x, y }], a, 0.15, ASP), m = { x: x + (q?.x ?? 0), y: y + (q?.y ?? 0) }, dx = m.x - v.pos[0], dy = v.pos[2] - m.y, fw = dx * Math.sin(yaw) + dy * Math.cos(yaw), sd = Math.abs(dx * Math.cos(yaw) - dy * Math.sin(yaw)), lim = Math.tan((v.fov / 2) * RAD) * ASP * fw;
    if (q) ok(Math.hypot(q.x, q.y) <= 2, b.id + ": nobody is drawn more than 2 m from where he is");
    const line = (X: number, Y: number) => Math.sign((34 - v.pos[0]) * (Y - v.pos[2]) + v.pos[2] * (X - v.pos[0]));
    ok(line(x, y) === line(m.x, m.y), b.id + ": nobody is drawn across the line from you to the goal");
    if (fw > 0.4 && Math.hypot(fw, sd) < EDGE.near && Math.abs(sd - lim) < EDGE.half - 1e-6) cut++; else clear++;
    for (const t of [-0.5, 0.2 * p.durS, 0.6 * p.durS]) { const [w] = eyeClear([{ x, y }], { ...a, t }, 0.15, ASP); ok(Math.hypot((w?.x ?? 0) - (q?.x ?? 0), (w?.y ?? 0) - (q?.y ?? 0)) < 1e-9, b.id + ": he does not slide while you wait"); if (x > 24.5) break; }
  }
}
ok(cut / (cut + clear) < 0.03, `cut by the edge at the hit: ${cut} of ${cut + clear} spots`);
lines.push(`Cut by the edge as you hit it (2 m was not enough): ${cut} of ${cut + clear} spots`);
// two men: nobody is drawn on another, or passes in front of or behind one he was not in front of or behind
{ // no two kinds look the same as you hit them (30 Dec 2026): the ball's height, its side of the picture, or the tilt of your head
  const look = BALL_TYPES.map((b) => { const spot = { x: 34, y: 11 }, p = ballPath(b, spot, 1, 1), a: EyeBall = { t: p.durS, D: p.durS, spot, from: p.at(0), at: p.at, feel: b.eye }, v = eyeCam(a, 0.15, false, undefined, ASP), q = eyeBall(a), h = Math.tan((v.fov / 2) * RAD);
    const yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]), pit = Math.asin(v.look[1] - v.pos[1]), dx = q.x - v.pos[0], dy = v.pos[2] - q.y, dz = q.z + 0.15 - v.pos[1], f = dx * Math.sin(yaw) + dy * Math.cos(yaw), r = dx * Math.cos(yaw) - dy * Math.sin(yaw), far = f * Math.cos(pit) + dz * Math.sin(pit);
    ok(eyeCam(a, 0.15, true, undefined, ASP).roll === 0, b.id + ": reduced motion never tilts");
    return { id: b.id, x: 0.5 + (0.5 * r) / (far * h * ASP), y: 0.5 - (0.5 * (dz * Math.cos(pit) - f * Math.sin(pit))) / (far * h), roll: v.roll }; });
  for (const [i, A] of look.entries()) for (const B of look.slice(i + 1)) if (!(A.id === "corner" && B.id === "headcross")) { const d = Math.hypot((A.x - B.x) * 1.0, (A.y - B.y) * 2, (A.roll - B.roll) / 40); ok(d > 0.18, `${A.id} and ${B.id} look different as you hit them (${d.toFixed(2)})`); }
}
{ const b = BALL_TYPES[0], spot = { x: 34, y: 10 }, p = ballPath(b, spot, 1, 0), a = { t: 0.5, D: p.durS, spot, from: p.at(0), at: p.at, feel: b.eye }, v = eyeCam({ ...a, t: a.D }, 0.15, false, { yaw: 0, pitch: 0 }, ASP), yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]);
  const see = (m: { x: number; y: number }) => { const dx = m.x - v.pos[0], dy = v.pos[2] - m.y; return [dx * Math.sin(yaw) + dy * Math.cos(yaw), dx * Math.cos(yaw) - dy * Math.sin(yaw)]; };
  for (let k = 0; k < 4000; k++) { const R = (n: number) => { const s = Math.sin((k + 1) * n) * 43758.5; return s - Math.floor(s); }, men = [0, 1, 2, 3].map((i) => ({ x: 28 + 12 * R(12.9 + i * 3.1), y: 4 + 14 * R(78.2 + i * 5.7) })), o = eyeClear(men, a, 0.15, ASP), at = men.map((m, i) => ({ x: m.x + (o[i]?.x ?? 0), y: m.y + (o[i]?.y ?? 0) }));
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) { const was = Math.hypot(men[i].x - men[j].x, men[i].y - men[j].y), now = Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y); ok(now >= Math.min(EDGE.apart, was) - 1e-6, "two men on one spot"); const A = see(at[i]), B = see(at[j]), a0 = see(men[i])[0] - see(men[j])[0]; if ((o[i] || o[j]) && Math.abs(A[1] - B[1]) < EDGE.wide) ok(a0 * (A[0] - B[0]) >= 0, "one man in front of another he was behind"); } } }
// you tap early: he goes for it at once, never a jolt, and meets the ball from exactly where he would have
for (const b of BALL_TYPES) { const spot = { x: 34, y: 10 }, p = ballPath(b, spot, 1, 0), D = p.durS;
  for (const go of [0.1, D - 0.9, D - 0.45, D - 0.15]) { const at = (t: number, g?: number, calm = false) => eyeCam({ t, D, spot, from: p.at(0), at: p.at, feel: b.eye, go: g }, 0.15, calm, undefined, ASP);
    for (const t of [go, D]) ok(at(t, go).pos.every((v, i) => Math.abs(v - at(t).pos[i]) < 1e-9) && at(t, go).look.every((v, i) => Math.abs(v - at(t).look[i]) < 1e-9), b.id + ": the same picture as you tap and as he meets it");
    ok(at(go + 0.1, go).pos[1] < at(go + 0.1).pos[1] - (D - go > 0.3 ? 0.05 : 0.005), `${b.id}: something happens within a tenth of a second (${go.toFixed(2)})`);
    for (let t = go; t < D; t += DT) ok(Math.abs(at(t + DT, go).pos[1] - at(t, go).pos[1]) < 0.045, b.id + ": no jolt");
    ok(at(go + 0.1, go, true).pos[1] === at(go + 0.1, undefined, true).pos[1], b.id + ": reduced motion never bobs"); } }
// a corner: two of three men near you are where you see them, if 2 m does it
{ const b = BALL_TYPES.find((q) => q.id === "corner")!, spot = { x: 34, y: 9 }, p = ballPath(b, spot, 1, 0), a: EyeBall = { t: 0, D: p.durS, spot, from: p.at(0), at: p.at, feel: b.eye };
  const men = [{ x: 33, y: 6.5 }, { x: 30.5, y: 5 }, { x: 37.5, y: 5 }], o = eyeClear(men, a, 0.15, ASP), n2 = eyeSees(men.map((m, i) => ({ x: m.x + (o[i]?.x ?? 0), y: m.y + (o[i]?.y ?? 0) })), a, 0.15, ASP).filter(Boolean).length; ok(n2 >= 2, `corner: two in view (${n2})`); }
ok(eyeFade(3) === 1 && eyeFade(1) === EDGE.fade && eyeFade(1.8) > EDGE.fade && eyeFade(1.8) < 1, "a man in your face is part see-through, one further off is solid");
// the drawn clock: 0 at 0, there at D, only ever forward
for (const D of [0.6, 1, 1.5, 2.2]) { ok(Math.abs(eyeBallT(D, D) - D) < 1e-9 && eyeBallT(0, D) === 0, "clock ends"); let l = -1; for (let t = 0; t < D + 0.3; t += 0.01) { const u = eyeBallT(t, D); ok(u >= l && u - l < 0.05 || l < 0, "clock runs on"); l = u; } }
// the same timing as today's volley and header: same dt, same aim, same power = the same strike
for (const kind of ["volley", "header"] as const) for (const aerial of [40, 60, 90]) for (let dt = -0.35; dt <= 0.3; dt += 0.01) for (const cx of [-0.8, -0.3, 0, 0.5]) {
  const ball = { x: 34, y: 9 }, e = eyesStrike(kind, ball, cx, 0, dt, aerial, { early: 1.7, late: 1.7 }), s = airStrike({ kind, ball, aimX: airTapAimX(cx), power: AIR_TAP_POWER[kind], dt, meantCy: kind === "header" ? -0.3 : -0.1, aerial, windowK: 1.7 });
  ok(JSON.stringify(e) === JSON.stringify(s), `${kind} ${dt.toFixed(2)}: the same strike`);
}
console.log(lines.join("\n"));
console.log(`${bad ? "FAIL" : "PASS"} eyeView (${n} checks, ${bad} bad)`);
process.exit(bad ? 1 : 0);
