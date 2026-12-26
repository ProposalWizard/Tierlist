/**
 * A BALD HEAD IS A SKULL (25 Dec 2026).
 *
 * Every Style A head is modelled WITH its haircut: the hair stands 4 to 8 mm off the skull and ends in a ledge all
 * round, over the forehead, at the temples and above the ears. On a bald or shaved man the hair is painted as skin
 * (uHairCut), and that ledge was left: a scalloped ridge across his forehead, "a skin-coloured hat".
 *
 * This smooths the ledge out of his own copy of the mesh: the points above the brow and round the back settle between
 * their neighbours, again and again, without the head shrinking (each step in is followed by a slightly bigger step
 * out). The face, the ears and the neck are not touched. The paint still reads the file's own rest pose (aRest).
 *
 *   evenScalp(T, p);    // applyToonFaceId calls it for a scalp with no hair of its own
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { ToonFaceLandmarks } from "./faceLandmarks";

type Three = typeof THREE;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function evenScalp(T: Three, p: Person3D, lm: ToonFaceLandmarks): boolean {
  const geo0 = p.body.geometry;
  if ((geo0.userData as { scalp?: boolean }).scalp || !geo0.index) return false;
  const pos0 = geo0.getAttribute("position"), nor0 = geo0.getAttribute("normal"), rest = geo0.getAttribute("aRest") ?? pos0;
  const n = pos0.count, headZ = p.meta.joints.Head?.[2] ?? 0.045, eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2;
  // how much of the smoothing each point takes: all of it over the brow and round the back of the skull, none at the ears
  const W = new Float32Array(n);
  let some = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.abs(rest.getX(i)), y = rest.getY(i), z = rest.getZ(i);
    if (y < lm.mouth[1]) continue;
    const top = smooth(lm.browY + 0.012, lm.browY + 0.03, y), back = smooth(headZ - 0.035, headZ - 0.06, z) * smooth(lm.nose[1] - 0.02, lm.nose[1] + 0.01, y);
    const temple = smooth(0.056, 0.066, x) * smooth(eyeY + 0.004, eyeY + 0.016, y) * smooth(headZ + 0.016, headZ + 0.03, z);
    W[i] = Math.max(top, back, temple); if (W[i]) some++;
  }
  if (!some) return false;
  // points that share a place (the picture's seams) move as one
  const key = new Map<string, number>(), at = new Int32Array(n).fill(-1), P: number[] = [], w: number[] = [];
  for (let i = 0; i < n; i++) {
    if (rest.getY(i) < lm.mouth[1] - 0.03) continue;
    const k = `${Math.round(pos0.getX(i) * 2e4)},${Math.round(pos0.getY(i) * 2e4)},${Math.round(pos0.getZ(i) * 2e4)}`;
    let v = key.get(k);
    if (v === undefined) { v = w.length; key.set(k, v); P.push(pos0.getX(i), pos0.getY(i), pos0.getZ(i)); w.push(W[i]); }
    at[i] = v; w[v] = Math.max(w[v], W[i]);
  }
  const m = w.length, near: Set<number>[] = Array.from({ length: m }, () => new Set<number>()), tris: number[] = [];
  const ix = geo0.index.array;
  for (let t = 0; t < ix.length; t += 3) {
    const a = at[ix[t]], b = at[ix[t + 1]], c = at[ix[t + 2]];
    if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue;
    if (!(w[a] || w[b] || w[c])) continue;
    near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); tris.push(a, b, c);
  }
  const list = near.map((s) => Array.from(s)), cur = Float64Array.from(P), D = new Float64Array(m * 3);
  for (let it = 0; it < 28; it++) {
    const k = it % 2 ? -0.52 : 0.5;
    for (let v = 0; v < m; v++) {
      const l = list[v]; if (!w[v] || l.length < 3) continue;
      let x = 0, y = 0, z = 0, s = 0;
      // (a far neighbour pulls less: the triangles are long and thin along the old ledge)
      for (const o of l) { const d = 1 / (Math.hypot(cur[o * 3] - cur[v * 3], cur[o * 3 + 1] - cur[v * 3 + 1], cur[o * 3 + 2] - cur[v * 3 + 2]) + 0.002); x += cur[o * 3] * d; y += cur[o * 3 + 1] * d; z += cur[o * 3 + 2] * d; s += d; }
      D[v * 3] = (x / s - cur[v * 3]) * k * w[v]; D[v * 3 + 1] = (y / s - cur[v * 3 + 1]) * k * w[v]; D[v * 3 + 2] = (z / s - cur[v * 3 + 2]) * k * w[v];
    }
    for (let i = 0; i < m * 3; i++) { cur[i] += D[i]; D[i] = 0; }
  }
  // THE CROWN IS ROUND (25 Dec 2026: "his bald head is cut flat on top with a hard edge"): hair hides a flat skull, a bald one
  // shows it. What is over the forehead's middle is drawn towards the dome that stands on the head's own width and depth there.
  {
    const y0 = lm.browY + 0.034; let rx = 0, z0 = Infinity, z1 = -Infinity, top = 0;
    for (let v = 0; v < m; v++) {
      if (w[v] < 0.9) continue;
      const y = cur[v * 3 + 1]; top = Math.max(top, y);
      if (Math.abs(y - y0) < 0.012) { rx = Math.max(rx, Math.abs(cur[v * 3])); z0 = Math.min(z0, cur[v * 3 + 2]); z1 = Math.max(z1, cur[v * 3 + 2]); }
    }
    const zc = (z0 + z1) / 2, rz = (z1 - z0) / 2, ry = Math.max(top - y0 + 0.004, 0.74 * rx);
    if (rx > 0.04 && rz > 0.04) for (let v = 0; v < m; v++) {
      const y = cur[v * 3 + 1] - y0, k = 0.8 * w[v] * smooth(0.0, 0.03, y);
      if (!(k > 0)) continue;
      const x = cur[v * 3], z = cur[v * 3 + 2] - zc, d = Math.hypot(x / rx, y / ry, z / rz); if (d < 0.3) continue;
      const g = 1 + (1 / d - 1) * k;
      cur[v * 3] = x * g; cur[v * 3 + 1] = y0 + y * g; cur[v * 3 + 2] = zc + z * g;
    }
  }
  const N = new Float64Array(m * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t] * 3, tris[t + 1] * 3, tris[t + 2] * 3];
    const ux = cur[b] - cur[a], uy = cur[b + 1] - cur[a + 1], uz = cur[b + 2] - cur[a + 2], vx = cur[c] - cur[a], vy = cur[c + 1] - cur[a + 1], vz = cur[c + 2] - cur[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; }
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = at[i], k = v < 0 ? 0 : smooth(0, 0.5, w[v]);
    pos[i * 3] = pos0.getX(i); pos[i * 3 + 1] = pos0.getY(i); pos[i * 3 + 2] = pos0.getZ(i);
    let nx = nor0.getX(i), ny = nor0.getY(i), nz = nor0.getZ(i);
    if (k > 0) {
      pos.set([cur[v * 3], cur[v * 3 + 1], cur[v * 3 + 2]], i * 3);
      const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
      nx += (N[v * 3] / l - nx) * k; ny += (N[v * 3 + 1] / l - ny) * k; nz += (N[v * 3 + 2] / l - nz) * k;
      const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
    }
    nor.set([nx, ny, nz], i * 3);
  }
  const geo = geo0.clone();
  if (!geo0.getAttribute("aRest")) { const r = new Float32Array(n * 3); for (let i = 0; i < n; i++) r.set([pos0.getX(i), pos0.getY(i), pos0.getZ(i)], i * 3); geo.setAttribute("aRest", new T.BufferAttribute(r, 3)); }
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
  geo.userData = { ...geo0.userData, scalp: true };
  p.body.geometry = geo; p.outline.geometry = geo;
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (mat.defines?.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
  return true;
}
