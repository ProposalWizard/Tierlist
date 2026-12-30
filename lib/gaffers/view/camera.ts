/** lib/gaffers/view/camera.ts — fits the whole cage on any screen, leaving room for the score above and the hand below. */
import type * as THREE from "three";
import { HALF_L, HALF_W } from "../sim";

export const TILT = 0.95; // radians above the pitch: high enough to place players, low enough to see their faces
export const FOV = 27;
export interface Fit { x: number; y: number; z: number; look: [number, number, number] }

/** top/bottom: share of the screen's height kept clear for the bar and the hand. */
export function frame(cam: THREE.PerspectiveCamera, W: number, H: number, top = 0.075, bottom = 0.2): Fit {
  cam.fov = FOV; cam.aspect = W / H; cam.updateProjectionMatrix();
  const c = Math.cos(TILT), s = Math.sin(TILT), k = Math.tan((FOV * Math.PI) / 360);
  // Corners that must stay in view (a little of the boards too).
  const P: [number, number, number][] = [[-HALF_W - 0.45, 0.9, HALF_L], [HALF_W + 0.45, 0.9, HALF_L], [-HALF_W - 0.45, 0.9, -HALF_L], [HALF_W + 0.45, 0.9, -HALF_L], [0, 2.4, -HALF_L - 1], [0, 0, HALF_L + 1.5]];
  let best: Fit = { x: 0, y: 40, z: 20, look: [0, 0, 0] };
  // Walk back until everything fits between the two margins, sliding the aim to centre it.
  for (let d = 26; d < 130; d += 0.5) {
    let lo = -1e9, hi = 1e9, ok = true;
    // Aim point (0,0,az): find az so the picture sits between the margins.
    for (let az = -8; az <= 12; az += 0.25) {
      const cy = d * s, cz = az + d * c; let t = -9, b = 9, side = 0;
      for (const [x, y, z] of P) { const ry = y - cy, rz = z - cz, depth = -(ry * s + rz * c), up = ry * c - rz * s; const v = up / (depth * k), h = x / (depth * k * cam.aspect); t = Math.max(t, v); b = Math.min(b, v); side = Math.max(side, Math.abs(h)); }
      if (side <= 0.985 && t <= 1 - top * 2 && b >= -1 + bottom * 2) { lo = Math.max(lo, az); hi = Math.min(hi, az); }
    }
    ok = lo > -1e8; if (!ok) continue;
    const az = (lo + hi) / 2; best = { x: 0, y: d * s, z: az + d * c, look: [0, 0, az] }; break;
  }
  cam.position.set(best.x, best.y, best.z); cam.lookAt(best.look[0], best.look[1], best.look[2]); cam.updateMatrixWorld(); return best;
}
