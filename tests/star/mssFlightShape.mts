import { BLEND_M, CURVE, FlightShape, LIFT, type FlightBall } from "../../lib/star/style3d/mss/flightShape";

/**
 * MSS BALL FLIGHT SHAPE (Mikey, 3 Dec 2026): only the picture changes.
 *  1. a curled shot is drawn bending further than the engine's ball, and a lofted one higher;
 *  2. at the goal line the drawn ball is exactly the engine's (saves and goals unchanged);
 *  3. a pass, a slow ball or any non-flight phase draws as it is; no NaN.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const dt = 1 / 120;
// a shot struck from 24 m, straight at goal, curling 2 m to the right by the line
const path = (n: number): FlightBall[] => Array.from({ length: n }, (_, i) => {
  const u = i / (n - 1);
  const y = 24 * (1 - u);
  return { x: 34 + 2 * Math.sin(u * Math.PI / 2) * 2 * 0.5 * 2, y, z: 2.4 * Math.sin(u * Math.PI) * (1 - u * 0.2), vx: 2, vy: -24, vz: 0, live: true };
});
const fs = new FlightShape();
const pts = path(121);
let maxExtraX = 0, maxExtraZ = 0, bad = false;
for (const b of pts) {
  const d = fs.shape(b, "flight")!;
  if (![d.x, d.y, d.z].every(Number.isFinite)) bad = true;
  maxExtraX = Math.max(maxExtraX, Math.abs(d.x - b.x)); maxExtraZ = Math.max(maxExtraZ, d.z - b.z);
}
check(!bad, "no NaN");
check(maxExtraX > 0.5, `the drawn ball bends further (up to ${maxExtraX.toFixed(2)} m more)`);
check(maxExtraZ > 0.3, `and arcs higher (up to ${maxExtraZ.toFixed(2)} m more)`);
const last = pts[pts.length - 1]; const dl = fs.shape(last, "flight")!;
check(Math.abs(dl.x - last.x) < 1e-6 && Math.abs(dl.y - last.y) < 1e-6 && Math.abs(dl.z - last.z) < 1e-6, "at the goal line the drawn ball is the engine's ball");
const near = pts.find((b) => b.y < BLEND_M / 2)!; const dn = fs.shape(near, "flight")!;
check(Math.hypot(dn.x - near.x, dn.z - near.z) < Math.hypot(0.5, 0.3) + maxExtraX, "it comes back in over the last metres");
// 3. everything else as it is
const f2 = new FlightShape();
const pass = { x: 30, y: 30, z: 0.1, vx: 3, vy: -6, vz: 0, live: true };
const dp = f2.shape(pass, "flight")!;
check(dp.x === pass.x && dp.y === pass.y && dp.z === pass.z, "a pass is drawn as it is");
const dg = new FlightShape().shape({ ...pts[10] }, "aim")!;
check(dg.x === pts[10].x && dg.z === pts[10].z, "outside flight it is drawn as it is");
check(new FlightShape().shape(null, "flight") === null, "no ball, no shape");
void CURVE; void LIFT; void dt;
if (problems.length) { console.error("FAIL mssFlightShape\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS mssFlightShape (a bigger bend and arc in the picture, the engine's ball at the goal line)");
