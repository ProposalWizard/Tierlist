/**
 * THE MUSEUM'S MEASUREMENTS (look A), in metres, the same as tools/hall/museum.py: where he stands, where his trophies
 * stand, and the camera. The still picture, the player and trophies laid over it, and the live 3D all use these, so the
 * 3D comes in on top of the still with nothing moving. Pure (tests/star/hallLooks.mts).
 */
export const PITCH = 2.9;
export const PLINTH_TOP = 0.72, CASE = { y: -1.02, top: 0.336, wide: 1.30, front: -1.27 };

/** The strip of light round his arch (museum.py glowstrip): half its width, where the curve starts, how far back it is. */
export const ARCH = { half: 0.74 * 0.955, spring: 2.42, back: 1.300 };

export interface View { eye: [number, number, number]; at: [number, number, number]; fov: number; pic: string; picAspect: number }
/** Blender's way up: x across, y away from us, z up. */
export const TALL: View = { eye: [0, -6.6, 1.72], at: [0, 0, 1.06], fov: 33, pic: "tall", picAspect: 1240 / 1950 };
export const WIDE: View = { eye: [0, -7.6, 1.62], at: [0, 0, 1.36], fov: 28, pic: "wide", picAspect: 1920 / 1080 };
/** A phone held up sees one bay; anything wider sees the ones beside it. */
export const viewFor = (w: number, h: number): View => (w / Math.max(1, h) <= TALL.picAspect ? TALL : WIDE);

/**
 * A spot in the hall on a picture that fills the height: x and y as parts of the HEIGHT (x from the middle), and how
 * many heights one metre is there.
 */
export function spot(v: View, x: number, y: number, z: number): { x: number; y: number; m: number } {
  const f = [v.at[0] - v.eye[0], v.at[1] - v.eye[1], v.at[2] - v.eye[2]], n = Math.hypot(...f), [fx, fy, fz] = f.map((c) => c / n);
  // (no turn left or right: the camera's right is +x, its up is right x forward)
  const r = Math.hypot(fx, fy), rx = fy / r, ry = -fx / r, ux = ry * fz, uy = -rx * fz, uz = rx * fy - ry * fx;
  const d = [x - v.eye[0], y - v.eye[1], z - v.eye[2]], deep = d[0] * fx + d[1] * fy + d[2] * fz, k = 1 / (2 * Math.tan((v.fov * Math.PI) / 360) * deep);
  return { x: (d[0] * rx + d[1] * ry) * k, y: 0.5 - (d[0] * ux + d[1] * uy + d[2] * uz) * k, m: k };
}

/** Where up to seven trophies stand in the case: the first in the middle, then out to each side, a little further back. */
export function caseSpots(n: number): { x: number; y: number }[] {
  const many = Math.min(7, n), gap = Math.min(0.30, CASE.wide / Math.max(1, many));
  return Array.from({ length: many }, (_, i) => { const side = Math.ceil(i / 2) * (i % 2 ? -1 : 1); return { x: side * gap + (many % 2 ? 0 : gap / 2), y: CASE.y - 0.05 + (i ? 0.07 : 0) }; });
}
/** How tall a trophy one step tall (TROPHY_TALL 1) stands in the case. */
export const TROPHY_METRES = 0.40;
