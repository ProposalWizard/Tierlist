/**
 * A FACE BENT INTO A HEAD (people/faces.ts, 28 Dec 2026). The head file's own model is moved, its paint and masks go with it (they are
 * read from the file's rest pose, `aRest`, as on every reshaped body), so the painted eyes, lips and hairline stay where they belong on
 * the new shape. One copy for each head file and face, shared by everybody who has both; the crown, the shoulders and the shirt never move,
 * so nobody is taller or wider (RUL-3D-006).
 */
import { collarLine } from "./clothes/outfits";
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { FaceMould } from "../../people/faces";
import type { ToonFaceLandmarks } from "./faceLandmarks";
import { TOON_FACE_LANDMARKS } from "./faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./faceFileLandmarks";
import { BEARD_FIT } from "./beardShell";
import { faceById } from "../../people/faces";

type Three = typeof THREE;
type V = [number, number, number];
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How wide open its painted eyes are: two of the files stare on a grown man. */
const CALM: Partial<Record<string, number>> = { h1: 0.94, h11: 0.94, h2: 0.9, h13: 0.9, h14: 0.92, h17: 0.9, h21: 0.88 };
/** How each file's own painted mouth sits: the corners brought level first, so a face's own smile starts from a calm one. */
const LEVEL: Partial<Record<string, number>> = { h1: -0.0032, h2: -0.0062, h5: -0.0034, h11: -0.0032, h13: -0.006, h14: -0.0062, h17: -0.0062, h21: -0.006 };

/**
 * How far the years have pulled a man's face down, 0 at 42 … 1 at 61 (his own rate: people/age.ts), in quarters so one bent copy serves
 * many men. The same on every face: folds from nose to mouth, thinner lips, jowls, a slack underside, the outer lids hanging.
 */
export const facePull = (looks: number | undefined): number => (looks === undefined ? 0 : Math.round(sm(42, 61, looks) * 4) / 4);

/** Where a point of the head goes. `ear`: the ear's middle (z); `low`: the shirt's neck. */
export function mouldPoint(p: V, m: FaceMould, lm: ToonFaceLandmarks, ear: number, low: number, level = 0, calm = 1, old = 0): V {
  let [x, y, z] = p; const x0 = x, y0 = y, z0 = z, s = x < 0 ? -1 : 1, ax = Math.abs(x), [mx, my, mw, mz] = lm.mouth, [, ny, nz] = lm.nose, ch = lm.chinY, eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2, by = lm.browY, front = sm(0.02, 0.09, z);
  const g = (cx: number, cy: number, cz: number, a: number, b: number, c: number) => Math.exp(-(((ax - cx) / a) ** 2) - ((y0 - cy) / b) ** 2 - ((z0 - cz) / c) ** 2);
  if (front > 0) for (const e of lm.eyes) {
    const w = Math.exp(-(((x0 - e[0]) / (e[2] * 1.9)) ** 4) - ((y0 - e[1]) / (e[3] * 2.3)) ** 4) * front; if (w < 1e-3) continue;
    const o = Math.sign(e[0]);
    x += w * ((x0 - e[0]) * ((m.eyeW ?? 1) - 1) + o * (m.eyeX ?? 0)); y += w * ((y0 - e[1]) * ((m.eyeH ?? 1) * calm - 1) + ((m.eyeTilt ?? 0) * o * (x0 - e[0])) / e[2]);
  }
  // the mouth
  const mo = Math.exp(-(((x0 - mx) / (mw * 1.7)) ** 4) - ((y0 - my) / 0.017) ** 4) * sm(mz - 0.075, mz - 0.045, z0);
  if (mo > 1e-3) { const u = Math.min(1.6, ((x0 - mx) / mw) ** 2); y += mo * ((y0 - my) * ((m.lipH ?? 1) * (1 - 0.32 * old) - 1) + ((m.smile ?? 0) + level - 0.0016 * old) * u); x += mo * (x0 - mx) * ((m.mouthW ?? 1) - 1); }
  // outwards: jaw, fuller cheeks, nostrils, cheekbones, chin
  x += s * ((m.jaw ?? 0) * g(0.06, my - 0.01, mz - 0.085, 0.03, 0.022, 0.05) + (m.full ?? 0) * g(0.058, my + 0.004, mz - 0.07, 0.03, 0.03, 0.05) + (m.nose ?? 0) * g(0.016, ny - 0.004, nz - 0.012, 0.011, 0.011, 0.02)
    + (m.cheek ?? 0) * g(0.07, eyeY - 0.03, 0.11, 0.022, 0.014, 0.035) + (m.chinW ?? 0) * g(0.022, ch + 0.006, mz - 0.02, 0.016, 0.014, 0.04));
  // down: chin, the whole lower face, a fuller underside
  y -= (m.chin ?? 0) * g(0, ch, mz - 0.03, 0.04, 0.016, 0.05) + (m.long ?? 0) * (1 - sm(ch + 0.01, eyeY - 0.01, y0)) * sm(ch - 0.03, ch - 0.004, y0) * sm(-0.01, 0.05, z0) + Math.max(0, m.full ?? 0) * 0.9 * g(0.012, ch - 0.012, mz - 0.075, 0.04, 0.016, 0.04);
  y += (m.noseUp ?? 0) * g(0, ny, nz, 0.016, 0.014, 0.02);
  // forward: lips, brow ridge, nose tip and bridge
  z += (m.lips ?? 0) * g(0, my, mz, 0.024, 0.01, 0.02) + (m.ridge ?? 0) * g(0.03, by, lm.eyeZ + 0.01, 0.035, 0.01, 0.03) + (m.noseLen ?? 0) * g(0, ny, nz, 0.014, 0.016, 0.018) + (m.bridge ?? 0) * g(0, (ny + eyeY) / 2 + 0.004, nz - 0.022, 0.011, 0.018, 0.02);
  if (old > 0) {
    // the fold: a soft groove from the nostril's wing to past the mouth's corner, the cheek hanging over it
    const ax0 = 0.021, ay0 = ny + 0.003, bx0 = mw + 0.011, by0 = my - 0.006, dx = bx0 - ax0, dy = by0 - ay0, l2 = dx * dx + dy * dy, t = Math.min(1, Math.max(0, ((ax - ax0) * dx + (y0 - ay0) * dy) / l2));
    const px = ax - ax0 - dx * t, py = y0 - ay0 - dy * t, side = (px * -dy + py * dx) / Math.sqrt(l2), d = Math.hypot(px, py), f = sm(mz - 0.075, mz - 0.045, z0) * old * sm(0, 0.15, t);
    z += f * (-0.0013 * Math.exp(-((d / 0.006) ** 2)) + (side > 0 ? 0.002 * Math.exp(-(((d - 0.009) / 0.006) ** 2)) : 0));
    // the jowl beside the chin, and the slack from the chin back to the neck
    const jw = old * g(0.045, my - 0.022, mz - 0.055, 0.017, 0.015, 0.035), sl = old * g(0, ch - 0.016, mz - 0.075, 0.03, 0.018, 0.035);
    x += s * 0.0042 * jw; z += 0.004 * sl * sm(low + 0.012, low + 0.035, y0);   // (none of it at the collar: it came through the shirt)
    y -= (0.0045 * jw + 0.003 * sl) * Math.max(0, 1 - Math.max(0, m.full ?? 0) / 0.011);   // (a heavy face hangs low already: lower, and it was in his collar)
    // the outer lid and the brow's end hang; the nose's tip drops
    y -= old * (0.0026 * g(0.056, (eyeY + by) / 2 + 0.002, lm.eyeZ, 0.018, 0.01, 0.03) + 0.0014 * g(0, ny, nz, 0.016, 0.012, 0.02));
  }
  const up = sm(ch - 0.02, ch + 0.015, y0);
  x *= 1 + ((m.face ?? 1) - 1) * up;
  // the skull: its sides, its back, the forehead's slope (the crown's height never moves)
  const sk = sm(eyeY + 0.01, eyeY + 0.05, y0); x *= 1 + ((m.skullW ?? 1) - 1) * sk;
  z -= (m.back ?? 0) * sm(ear - 0.01, ear - 0.08, z0) * sm(ch + 0.03, eyeY + 0.01, y0) + (m.slope ?? 0) * sm(by + 0.012, by + 0.075, y0) * sm(0.06, 0.12, z0);
  // the ears: bigger from where they are rooted, and out
  const er = sm(0.081, 0.09, ax) * Math.exp(-(((y0 - (eyeY - 0.016)) / 0.042) ** 4) - ((z0 - (ear - 0.018)) / 0.036) ** 4);
  if (er > 1e-3) { const k = (m.ear ?? 1) - 1; x += er * s * ((ax - 0.086) * k + (m.earOut ?? 0) * sm(0.084, 0.1, ax)); y += er * (y0 - (eyeY - 0.014)) * k; z += er * (z0 - (ear - 0.004)) * k; }
  // the neck: rounder, never under the shirt
  if (m.neck && m.neck !== 1) { const k = (m.neck - 1) * sm(low + 0.004, low + 0.03, y0) * (1 - sm(ch - 0.012, ch + 0.012, y0)); x *= 1 + k; z += (z0 - 0.02) * k * 0.6; }
  return [x, y, z];
}

const MADE = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
function bend(T: Three, g0: THREE.BufferGeometry, key: string, f: (p: V) => V, low: number): THREE.BufferGeometry {
  let by = MADE.get(g0); if (!by) MADE.set(g0, (by = new Map()));
  const had = by.get(key); if (had) return had;
  const P = g0.getAttribute("position"), N = g0.getAttribute("normal"), R = g0.getAttribute("aRest") ?? P, n = P.count, p = new Float32Array(n * 3), nn = new Float32Array(n * 3), E = 3e-4;
  for (let i = 0; i < n; i++) {
    const at: V = [P.getX(i), P.getY(i), P.getZ(i)], q: V = [R.getX(i), R.getY(i), R.getZ(i)]; let nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    if (q[1] < low || Math.abs(q[0]) > 0.2) { p.set(at, i * 3); nn.set([nx, ny, nz], i * 3); continue; }
    const o = f(q); p.set([at[0] + o[0] - q[0], at[1] + o[1] - q[1], at[2] + o[2] - q[2]], i * 3);
    // the normal: two steps along the skin, moved, crossed
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    let t: V = Math.abs(ny) < 0.9 ? [nz, 0, -nx] : [0, nz, -ny]; const tl = Math.hypot(...t) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl];
    const b: V = [ny * t[2] - nz * t[1], nz * t[0] - nx * t[2], nx * t[1] - ny * t[0]], A = f([q[0] + t[0] * E, q[1] + t[1] * E, q[2] + t[2] * E]), B = f([q[0] + b[0] * E, q[1] + b[1] * E, q[2] + b[2] * E]);
    const ax = A[0] - o[0], ay = A[1] - o[1], az = A[2] - o[2], bx = B[0] - o[0], byy = B[1] - o[1], bz = B[2] - o[2];
    let cx = ay * bz - az * byy, cy = az * bx - ax * bz, cz = ax * byy - ay * bx; const cl = Math.hypot(cx, cy, cz) || 1, sg = cx * nx + cy * ny + cz * nz < 0 ? -1 : 1;
    cx *= sg / cl; cy *= sg / cl; cz *= sg / cl; nn.set([cx, cy, cz], i * 3);
  }
  const g = new T.BufferGeometry(); for (const [k, a] of Object.entries(g0.attributes)) g.setAttribute(k, a);
  g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(nn, 3)); if (!g0.getAttribute("aRest")) g.setAttribute("aRest", P);
  g.setIndex(g0.index); for (const q of g0.groups) g.addGroup(q.start, q.count, q.materialIndex);
  g.boundingBox = g0.boundingBox; g.boundingSphere = g0.boundingSphere; g.userData = { ...g0.userData };
  by.set(key, g); return g;
}

type Moulded = Person3D & { mould?: { id: string; old: number; file: THREE.BufferGeometry } };
/** Give him this face (undefined: the file's own). Asked again with the same face it does nothing. Men's heads only. `old`: facePull of his age. */
export function wearMould(T: Three, p: Person3D, id: string | undefined, old = 0): void {
  const q = p as Moulded, was = q.mould?.id, wasOld = q.mould?.old ?? 0;
  if (!id) old = 0;
  if ((was === id && wasOld === old) || !p.toonHead || /^toon-[wk]\d/.test(String(p.meta.file ?? ""))) return;
  const lm0 = TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead], file = q.mould?.file ?? p.body.geometry;
  if (!lm0) return;
  // (the chin's real underside: the painted one is 5 cm too high on the suit heads)
  const lm = { ...lm0, chinY: BEARD_FIT[p.toonHead]?.chin ?? lm0.chinY }, ear = BEARD_FIT[p.toonHead]?.ear ?? 0.05, level = LEVEL[p.toonHead] ?? 0, calm = CALM[p.toonHead] ?? 1;
  const low = Math.min((p.meta.kit as { collarY?: number }).collarY ?? lm.chinY - 0.05, lm.chinY - 0.03);
  // (nothing moves where a collar stands: a thick neck came through a shirt in white scraps)
  const cut = collarLine(String(p.meta.file ?? "")) ?? low;
  const shaped = (k: string | undefined, o: number) => { const m = faceById(k); return m ? bend(T, file, `${m.id}@${o}`, (v) => { const q = mouldPoint(v, m, lm, ear, low, level, calm, o), k = sm(cut - 0.002, cut + 0.018, v[1]); return k >= 1 ? q : [v[0] + (q[0] - v[0]) * k, v[1] + (q[1] - v[1]) * k, v[2] + (q[2] - v[2]) * k]; }, low) : file; }, m = faceById(id);
  let geo = shaped(id, old); const now = p.body.geometry, before = shaped(was, wasOld);
  if (now !== before) {
    // (something else has changed his body since, clothes pressed over it, hair grown: only the difference between the two faces goes on)
    const A = before.getAttribute("position"), B = geo.getAttribute("position"), C = now.getAttribute("position"), n = Math.min(A.count, C.count), out = new Float32Array(C.count * 3);
    for (let i = 0; i < C.count; i++) { const k = i < n ? 1 : 0; out[i * 3] = C.getX(i) + (k && B.getX(i) - A.getX(i)); out[i * 3 + 1] = C.getY(i) + (k && B.getY(i) - A.getY(i)); out[i * 3 + 2] = C.getZ(i) + (k && B.getZ(i) - A.getZ(i)); }
    geo = now.clone(); geo.setAttribute("position", new T.BufferAttribute(out, 3)); if (!now.getAttribute("aRest")) geo.setAttribute("aRest", C);
  }
  p.body.geometry = geo; p.outline.geometry = geo; q.mould = id ? { id, old, file } : undefined;
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (m && mat.defines?.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
}
export const mouldAgeOf = (p: Person3D) => (p as Moulded).mould?.old ?? 0;
export const mouldOf = (p: Person3D) => (p as Moulded).mould?.id;
