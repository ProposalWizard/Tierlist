/** The magnet: close to the target, the ball is drawn in. Everything it hits on the way it still hits. */
import { STEP, type Sim } from "./sim";
const NEAR = 1.7;
/** Once a step, before the ball moves. It only ever turns the ball: walls, lids and bars still stop it. */
export function draw(s: Sim) {
  if (s.phase !== "fly") return; const m = s.toy(s.level.target)?.mouth(); if (!m) return;
  const { p, v } = s.ball, side = (p.x - m.p.x) * m.n.x + (p.y - m.p.y) * m.n.y + (p.z - m.p.z) * m.n.z; if (side < -0.05) return; // behind it or under it: too late
  // aim over the mouth until the ball is above it, then straight in
  const flat = Math.hypot(p.x - m.p.x - m.n.x * side, p.y - m.p.y - m.n.y * side, p.z - m.p.z - m.n.z * side), far = Math.hypot(flat, side); if (far > NEAR * 1.5 || flat > NEAR) return;
  const lift = flat > m.r * 0.6 ? Math.min(0.5, 0.16 + flat * 0.4) : -0.12, tx = m.p.x + m.n.x * lift - p.x, ty = m.p.y + m.n.y * lift - p.y, tz = m.p.z + m.n.z * lift - p.z, d = Math.hypot(tx, ty, tz) || 1;
  const wide = m.n.y > 0.5 && m.r > 0.6 /* a skylight wants breaking, not a tap */, sp = Math.min(wide ? 14 : 6, Math.max(wide ? 8 : 2.2, Math.hypot(v.x, v.y, v.z))), k = 1 - Math.exp(-STEP * 13);
  v.x += ((tx / d) * sp - v.x) * k; v.y += ((ty / d) * sp - v.y) * k + 9.8 * s.gk * STEP * 0.8; v.z += ((tz / d) * sp - v.z) * k;
}
