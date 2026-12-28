/** A ball that comes to you, from your own eyes (style3d/eyeView.ts, ballTypes.ts): npx tsx tests/star/eyeView.mts */
import { EYE, eyeBall, eyeBallT, eyeCam, type EyeBall } from "../../lib/star/style3d/eyeView";
import { BALL_TYPES, ballPath } from "../../lib/star/style3d/ballTypes";
import { AIR_TAP_POWER, airTapAimX } from "../../lib/star/airTap";
import { airStrike, eyesStrike } from "../../lib/star/airControl";

let n = 0, bad = 0;
const ok = (v: boolean, w: string) => { n++; if (!v) { bad++; if (bad < 12) console.log("  BAD", w); } };
const RAD = Math.PI / 180, wrap = (a: number) => ((a + 540) % 360) - 180, ASP = 366 / 752, DT = 1 / 60;
const lines: string[] = [];
for (const b of BALL_TYPES) for (const side of [1, -1] as const) {
  let gone = 0, longest = 0;
  for (const [x, y] of [[28, 9], [34, 9], [40, 13], [44.5, 10], [24, 12]]) {
    const p = ballPath(b, { x, y }, side), id = `${b.id} ${side} (${x},${y})`;
    ok(Math.hypot(p.at(p.durS).x - x, p.at(p.durS).y - y) < 1e-6, id + ": reaches you");
    for (const calm of [false, true]) {
      let last: number | null = null, out = 0;
      for (let t = -EYE.preS; t <= p.durS + 0.08; t += DT) {
        const a: EyeBall = { t, D: p.durS, spot: { x, y }, from: p.at(0), at: p.at }, v = eyeCam(a, 0.15, calm), q = eyeBall(a);
        ok(Number.isFinite(v.pos[0] + v.pos[2] + v.look[1] + v.fov), id + ": real numbers");
        ok(v.pos[1] === EYE.up, id + ": your eyes stay at your height");
        ok(Math.hypot(v.pos[0] - q.x, v.pos[2] - q.y) > 1.2, id + ": the ball never goes through you");
        const yaw = Math.atan2(v.look[0] - v.pos[0], v.pos[2] - v.look[2]) / RAD;
        if (last !== null) ok(Math.abs(wrap(yaw - last)) / DT <= (calm ? EYE.calmRate : EYE.rate) + 0.6, id + ": head turns no faster than it may");
        last = yaw;
        const across = (X: number, Y: number) => { const d = wrap(Math.atan2(X - v.pos[0], v.pos[2] - Y) / RAD - yaw); return Math.abs(d) > 85 ? 9 : Math.abs(Math.tan(d * RAD)) / (Math.tan((v.fov / 2) * RAD) * ASP); };
        if (!calm) { if (across(q.x, q.y) > 1) { out += DT; ok(t < p.durS - 0.3, id + `: in the picture for the last 0.3 s (${(t - p.durS).toFixed(2)})`); } if (Math.abs(t - p.durS) < DT / 2) ok(across(34, 0) < 0.9, id + ": the goal is in the picture as you hit it"); }
      }
      if (!calm) { gone += out / 5; longest = Math.max(longest, out); }
    }
  }
  lines.push(`${b.name} ${side > 0 ? "right" : "left"}: ${ballPath(b, { x: 34, y: 10 }, side).durS.toFixed(2)} s, out of the picture ${gone.toFixed(2)} s (most ${longest.toFixed(2)})`);
}
// the drawn clock: 0 at 0, there at D, only ever forward
for (const D of [0.6, 1, 1.5, 2.2]) { ok(Math.abs(eyeBallT(D, D) - D) < 1e-9 && eyeBallT(0, D) === 0, "clock ends"); let l = -1; for (let t = 0; t < D + 0.3; t += 0.01) { const u = eyeBallT(t, D); ok(u >= l && u - l < 0.05 || l < 0, "clock runs on"); l = u; } }
// the same timing as today's volley and header: same dt, same aim, same power = the same strike
for (const kind of ["volley", "header"] as const) for (const aerial of [40, 60, 90]) for (let dt = -0.35; dt <= 0.3; dt += 0.01) for (const cx of [-0.8, -0.3, 0, 0.5]) {
  const ball = { x: 34, y: 9 }, e = eyesStrike(kind, ball, cx, 0, dt, aerial), s = airStrike({ kind, ball, aimX: airTapAimX(cx), power: AIR_TAP_POWER[kind], dt, meantCy: kind === "header" ? -0.3 : -0.1, aerial });
  ok(JSON.stringify(e) === JSON.stringify(s), `${kind} ${dt.toFixed(2)}: the same strike`);
}
console.log(lines.join("\n"));
console.log(`${bad ? "FAIL" : "PASS"} eyeView (${n} checks, ${bad} bad)`);
process.exit(bad ? 1 : 0);
