/**
 * HAIR THAT GROWS (25 Dec 2026; Harry: "the whole hair growth thing we had just doesn't really exist").
 *
 * Until now a haircut stayed as it was for six weeks and then became another haircut. Now the hair on a man's own head
 * gets longer every week: the points of his head that carry hair move out from the skull and, on straight, wavy and
 * curly hair, down over the ears, the nape and the forehead; coily hair stands out evenly all round. It gets lumpier as
 * it goes, so a neat cut slowly loses its edge (the painted edge does the same: faceIdShader.ts uFiHair). No triangle, no
 * draw call, nothing per frame: his own copy of the mesh, worked out when he is dressed.
 *
 *   growHair(T, p, lm, weeks, coily);      // applyToonFaceId calls it, before the beard; again with other weeks: re-done
 *   growHairMesh(geo, weeks, coily, …);    // the same for a modelled hairstyle worn on top (hair.ts)
 *
 * Team-mates and managers have their own cut dates (people/grooming.ts); yours is the barber's (barber.ts).
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { ToonFaceLandmarks } from "./faceLandmarks";
import { BEARD_FIT } from "./beardFit";
import { layLocks, LOCKS_FROM, putLocks, roomForLocks } from "./hairLocks";

type Three = typeof THREE;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Hair grows this much a week (metres on a toon head), and stops showing more after this many weeks. */
export const HAIR_WEEK = 0.0019;
export const HAIR_FULL_WEEKS = 22;
export const hairLength = (weeks: number) => HAIR_WEEK * Math.min(HAIR_FULL_WEEKS, Math.max(0, weeks));

export interface HairGrown { weeks: number; coily: number }
type Grown = Person3D & { hairOn?: HairGrown | null };
interface Kept { n: number; pos: Float32Array; nor: Float32Array; weeks: number; /** The first of the points kept for loose locks (hairLocks.ts); unset: no room for them. */ locks?: number }

/** Lumps: a cheap smooth noise round the head, 0..1. */
const lump = (a: number, y: number) => 0.5 + 0.25 * Math.sin(a * 9 + y * 60) + 0.15 * Math.sin(a * 17 - y * 110 + 1.7) + 0.1 * Math.sin(a * 31 + y * 190 + 0.6);

/** Where one point of hair goes: `h` how much hair is there (0..1). */
function move(out: number[], x: number, y: number, z: number, nx: number, ny: number, nz: number, L: number, coily: number, h: number, headZ: number, floor: number) {
  const a = Math.atan2(x, z - headZ), k = lump(a, y), side = 1 - smooth(0.3, 0.85, ny);
  // coily: straight out, evenly. The rest: out a little, and down by its own weight, in locks
  // (long enough, it parts into locks with their own ends: some hang far, some short; and it lies out over the ears)
  const long = smooth(0.014, 0.034, L), lock = Math.pow(Math.abs(Math.sin(a * 6.5 + 0.9 * Math.sin(a * 2.6 + 1) + y * 14)), 0.8), ear = Math.exp(-(((Math.abs(a) - 1.45) / 0.45) ** 2)) * side * long;
  // (coily hair grows in clumps, a rough outline all round)
  const clump = Math.sin(x * 210 + y * 95) * Math.sin(y * 230 - z * 120 + 1.3) * Math.sin(z * 205 + x * 90 + 0.7);
  const push = L * (coily * (0.66 + 0.1 * k + 0.2 * clump * smooth(0.006, 0.02, L)) + (1 - coily) * (0.42 + 0.42 * k) * (1 - 0.25 * side + 0.35 * ear) * (1 - 0.34 * long));   // (long hair is heavy: it lies down, it does not stand off like a hat)
  const down = L * (1 - coily) * side * ((0.75 + 0.75 * k) * (1 - long) + long * (0.55 + 1.75 * lock));
  out[0] = x + nx * push * h; out[1] = y + (ny * push - down) * h; out[2] = z + nz * push * h;
  // (at the nape it lies on the neck: a little longer, never a flap standing off it)
  const nape = 1 - smooth(floor - 0.075, floor - 0.02, y);
  if (nape > 0 && z < headZ) { out[0] = x + (out[0] - x) * (1 - 0.6 * nape); out[1] = y + (out[1] - y) * (1 - 0.45 * nape); out[2] = z + (out[2] - z) * (1 - 0.7 * nape); }
  // a fringe never comes down over the eyes
  // (and where it is held there its ends are not in one line: each lock stops at its own height)
  if (z > headZ + 0.05 && y > floor) out[1] = Math.max(out[1], floor + long * (1 - coily) * (0.004 + 0.02 * lump(a * 1.7 + 0.4, 0)));
}

/**
 * LOCS, BRAIDS AND LONG HAIR GET LONGER, NOT LUMPIER (RUL-3D-034, 28 Dec 2026): what hangs is drawn out downwards from where it starts to
 * where it ends (metres over the eyes), and the hair on the head itself only lifts a little at the roots.
 */
export const HANGS: Partial<Record<string, { from: number; to: number; lift: number }>> = {
  h12: { from: 0.10, to: 0.0, lift: 0.12 }, h13: { from: 0.02, to: -0.12, lift: 0.1 }, h15: { from: 0.05, to: -0.10, lift: 0.22 }, h19: { from: 0.04, to: -0.03, lift: 0.14 }, h4: { from: 0.03, to: -0.08, lift: 0.25 }, h25: { from: 0.03, to: -0.12, lift: 0.22 }, h18: { from: -0.4, to: -0.5, lift: 0.14 },
};
function hang(out: number[], x: number, y: number, z: number, nx: number, ny: number, nz: number, L: number, w: number, H: { from: number; to: number; lift: number }, eyeY: number, headZ: number) {
  const t = 1 - smooth(eyeY + H.to, eyeY + H.from, y), behind = 1 - smooth(headZ - 0.03, headZ + 0.09, z), uneven = 0.85 + 0.3 * Math.abs(Math.sin(Math.atan2(x, z - headZ) * 7));
  const d = L * 1.9 * t * uneven * (H.from > 0.08 ? 0.45 : behind), push = L * H.lift * (1 - 0.6 * t);
  out[0] = x + nx * push * w; out[1] = y + (ny * push - d) * w; out[2] = z + (nz * push - 0.35 * d * behind) * w;   // (off his back, not into it)
}

/** Heads whose hair is many separate curls standing on the scalp. */
const CURLS = new Set(["h11", "h14", "h23"]);

/** The last week a head's hair still looks good grown out (seen on the growth sheets, 28 Dec 2026): it stops there until the barber. */
const LAST_WEEK: Partial<Record<string, number>> = { h1: 16, h10: 6, h11: 10 };

const HAIR_AT = new Map<string, Float32Array>();
/** How much hair each point of this head carries, read from the head's own picture. */
function hairAt(p: Person3D, lm: ToonFaceLandmarks, n: number): Float32Array | null {
  const key = `${p.meta.file ?? p.toonHead}|${n}`, had = HAIR_AT.get(key);
  if (had) return had;
  const mat = p.body.material as THREE.MeshStandardMaterial, u = p.u as Record<string, { value: THREE.Texture }>;
  const read = (t: THREE.Texture | null | undefined) => {
    const im = t?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
    if (!im?.width || typeof document === "undefined") return null;
    // (a quarter of its size: each point then reads the patch round it, not one texel)
    const cv = document.createElement("canvas"), w = (cv.width = 256), hh = (cv.height = 256), g = cv.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(im, 0, 0, w, hh);
    const d = g.getImageData(0, 0, w, hh).data;
    return (a: number, b: number) => { const i = (Math.min(hh - 1, Math.max(0, Math.floor(b * hh))) * w + Math.min(w - 1, Math.max(0, Math.floor(a * w)))) * 4; return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]; };
  };
  const mask = read(u.uMask?.value), uv = p.body.geometry.getAttribute("uv");
  if (!mask || !mat.map || !uv) return null;
  const geo = p.body.geometry, rest = geo.getAttribute("aRest") ?? geo.getAttribute("position");
  const eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2, ear = (p.toonHead && BEARD_FIT[p.toonHead]?.ear) ?? 0.05;
  const W = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const y = rest.getY(i), z = rest.getZ(i);
    if (y < lm.mouth[1] - 0.02 && !(HANGS[p.toonHead ?? ""] && z < 0.0)) continue;   // (locs and braids hang past his collar)
    if (y < lm.browY + 0.02 && z > ear + 0.03) continue;                                                     // the face, the brows, the beard
    if (y < eyeY + 0.004 && z > ear - 0.02) continue;
    if (Math.hypot((z - (ear - 0.022)) / 0.031, (y - (eyeY - 0.014)) / 0.043) < 0.95) continue;               // the ear
    const m = mask(uv.getX(i), uv.getY(i));
    W[i] = smooth(0.35, 0.8, m[2]);
  }
  HAIR_AT.set(key, W);
  return W;
}

/** His hair grown out by this many weeks since its cut (0: as cut). Again with another number: worked out again from the cut. */
export function growHair(T: Three, p: Person3D, lm: ToonFaceLandmarks, weeks: number, coily: number): void {
  weeks = Math.min(weeks, LAST_WEEK[p.toonHead ?? ""] ?? weeks);
  (p as Grown).hairOn = { weeks, coily };
  const L = hairLength(weeks), geo0 = p.body.geometry;
  const kept = (geo0.userData as { hairKept?: Kept }).hairKept;
  if (!kept && L <= 0) return;
  if (kept && kept.weeks === weeks) return;
  const beard = (geo0.userData as { beard?: { points: number } }).beard;
  const n = kept?.n ?? beard?.points ?? geo0.getAttribute("position").count;
  const W = hairAt(p, lm, n), ix = geo0.index;
  if (!W || !ix) return;
  let geo = geo0, keep = kept;
  if (!keep) {
    geo = geo0.clone();
    const a = geo0.getAttribute("position"), b = geo0.getAttribute("normal"), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); nor.set([b.getX(i), b.getY(i), b.getZ(i)], i * 3); }
    const all = a.count, f = new Float32Array(all * 3), fn = new Float32Array(all * 3), rest = geo0.getAttribute("aRest");
    for (let i = 0; i < all; i++) { f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); fn.set([b.getX(i), b.getY(i), b.getZ(i)], i * 3); }
    if (!rest) geo.setAttribute("aRest", new T.BufferAttribute(f.slice(), 3));
    geo.setAttribute("position", new T.BufferAttribute(f, 3)); geo.setAttribute("normal", new T.BufferAttribute(fn, 3));
    keep = { n, pos, nor, weeks: 0 };
    // (loose locks: on hair long enough for them, and on yours, which the barber changes while you watch; coily hair has none)
    if (coily < 0.5 && !beard && !HANGS[p.toonHead ?? ""] && (p.you || L > LOCKS_FROM[0]) && /^[hm]\d/.test(p.toonHead ?? "")) { keep.locks = all; roomForLocks(T, geo); }
  }
  // points that share a place move as one
  const at = new Int32Array(n).fill(-1), key = new Map<string, number>(), id: number[] = [], w: number[] = [], N: number[] = [];
  const H = HANGS[p.toonHead ?? ""], eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2, low = lm.mouth[1] - (H ? 0.3 : 0.05);
  for (let i = 0; i < n; i++) {
    const x = keep.pos[i * 3], y = keep.pos[i * 3 + 1], z = keep.pos[i * 3 + 2];
    if (y < low) continue;
    const k = `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`;
    let v = key.get(k);
    if (v === undefined) { v = id.length; key.set(k, v); id.push(i); w.push(0); N.push(0, 0, 0); }
    at[i] = v; w[v] = Math.max(w[v], W[i]);
    for (let q = 0; q < 3; q++) N[v * 3 + q] += keep.nor[i * 3 + q];
  }
  // (a top of separate curls: each rides outwards whole with the scalp it stands on. Grown from its own faces it stayed where it was and the scalp swelled up through it)
  if (CURLS.has(p.toonHead ?? "")) for (let v = 0; v < id.length; v++) { const i = id[v] * 3; N[v * 3] = keep.pos[i]; N[v * 3 + 1] = keep.pos[i + 1] - eyeY - 0.045; N[v * 3 + 2] = keep.pos[i + 2] - 0.037; }
  const m = id.length, near: Set<number>[] = Array.from({ length: m }, () => new Set<number>()), tris: number[] = [];
  for (let t = 0; t < ix.count; t += 3) {
    const [i, j, k] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
    if (i >= n || j >= n || k >= n) continue;
    const a = at[i], b = at[j], c = at[k];
    if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue;
    near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b); tris.push(a, b, c);
  }
  // the first ring inside the edge stands a little lower: the hair rises out of the skin, it does not step up
  const w2 = w.map((v, i) => { if (!v) return 0; let s = 0, q = 0; near[i].forEach((o) => { s += w[o]; q++; }); return v * (0.45 + 0.55 * (q ? s / q : 1)); });
  const headZ = p.meta.joints.Head?.[2] ?? 0.045, floor = lm.browY + 0.016;
  const P = new Float32Array(m * 3), out = [0, 0, 0];
  for (let v = 0; v < m; v++) {
    const i = id[v] * 3, x = keep.pos[i], y = keep.pos[i + 1], z = keep.pos[i + 2], l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1;
    if (w2[v] > 0 && L > 0) { if (H) hang(out, x, y, z, N[v * 3] / l, N[v * 3 + 1] / l, N[v * 3 + 2] / l, L, w[v], H, eyeY, headZ); else move(out, x, y, z, N[v * 3] / l, N[v * 3 + 1] / l, N[v * 3 + 2] / l, L, coily, w2[v], headZ, floor); P.set(out, v * 3); } else P.set([x, y, z], v * 3);
  }
  // (coily hair grows as one round mass: each point takes some of its neighbours' growth, so no single point stands up as a spike,
  // and at the hairline the growth fades to nothing instead of dragging the skin's own paint out with it)
  if (coily >= 0.5 && !H && L > 0) {
    let D = new Float32Array(m * 3);
    for (let v = 0; v < m; v++) for (let q = 0; q < 3; q++) D[v * 3 + q] = P[v * 3 + q] - keep.pos[id[v] * 3 + q];
    for (let pass = 0; pass < 3; pass++) {
      const E = D.slice();
      for (let v = 0; v < m; v++) {
        if (!w2[v] || !near[v].size) continue;
        for (let q = 0; q < 3; q++) { let s = 0; near[v].forEach((o) => { s += D[o * 3 + q]; }); E[v * 3 + q] = 0.4 * D[v * 3 + q] + 0.6 * (s / near[v].size); }
      }
      D = E;
    }
    for (let v = 0; v < m; v++) if (w2[v]) { const f = smooth(0.35, 0.8, w2[v]); for (let q = 0; q < 3; q++) P[v * 3 + q] = keep.pos[id[v] * 3 + q] + D[v * 3 + q] * f; }
  }
  const F = new Float64Array(m * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t] * 3, tris[t + 1] * 3, tris[t + 2] * 3];
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { F[i] += x; F[i + 1] += y; F[i + 2] += z; }
  }
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, nor = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const v = at[i]; if (v < 0 || !w2[v]) continue;
    pos.setXYZ(i, P[v * 3], P[v * 3 + 1], P[v * 3 + 2]);
    const l = Math.hypot(F[v * 3], F[v * 3 + 1], F[v * 3 + 2]) || 1, k = L > 0 && !CURLS.has(p.toonHead ?? "") ? 0.85 * Math.min(1, w2[v] * 1.6) : 0;
    let nx = keep.nor[i * 3] * (1 - k) + (F[v * 3] / l) * k, ny = keep.nor[i * 3 + 1] * (1 - k) + (F[v * 3 + 1] / l) * k, nz = keep.nor[i * 3 + 2] * (1 - k) + (F[v * 3 + 2] / l) * k;
    const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
    nor.setXYZ(i, nx, ny, nz);
  }
  if (keep.locks !== undefined) {
    const lay = layLocks({ P, tris, w, headZ, browY: lm.browY, mouthY: lm.mouth[1], collarY: p.meta.kit.collarY ?? lm.chinY - 0.06 }, coily < 0.5 ? L : 0);
    putLocks(geo, keep.locks, lay, id, [0, lm.browY + 0.03, headZ]);
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  geo.userData = { ...geo0.userData, hairKept: { ...keep, weeks } satisfies Kept };
  if (geo !== geo0) { p.body.geometry = geo; p.outline.geometry = geo; }
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (mat.defines?.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
}

/** A modelled hairstyle (hair.ts) grown out: every point is hair; the loose ends hang lower. */
export function growHairMesh(geo: THREE.BufferGeometry, base: { pos: Float32Array; nor: Float32Array }, weeks: number, coily: number, headZ: number, floor: number): void {
  const L = hairLength(weeks) * 0.85, pos = geo.getAttribute("position") as THREE.BufferAttribute, sw = geo.getAttribute("aSwing"), out = [0, 0, 0];
  // (points that share a place but not a facing move by the place's own mean facing, or the hair would split)
  const mean = new Map<string, number[]>(), kOf = (i: number) => `${Math.round(base.pos[i * 3] * 1e4)},${Math.round(base.pos[i * 3 + 1] * 1e4)},${Math.round(base.pos[i * 3 + 2] * 1e4)}`;
  for (let i = 0; i < pos.count; i++) { const k = kOf(i), m = mean.get(k) ?? [0, 0, 0]; for (let q = 0; q < 3; q++) m[q] += base.nor[i * 3 + q]; mean.set(k, m); }
  for (let i = 0; i < pos.count; i++) {
    const m = mean.get(kOf(i))!, l = Math.hypot(m[0], m[1], m[2]) || 1, loose = sw ? sw.getX(i) : 0;
    move(out, base.pos[i * 3], base.pos[i * 3 + 1], base.pos[i * 3 + 2], m[0] / l, m[1] / l, m[2] / l, L * (1 - 0.7 * loose), coily, 1, headZ, floor);
    pos.setXYZ(i, out[0], out[1] - L * 1.3 * loose, out[2]);
  }
  pos.needsUpdate = true;
}

/** How far this man's hair has grown (null: not a face that keeps count). */
export const hairGrownOf = (p: Person3D): HairGrown | null => (p as Grown).hairOn ?? null;
/** After his mesh was swapped (clothes): his length put back. */
export function keepHair(T: Three, p: Person3D, lm: ToonFaceLandmarks | undefined): void {
  const h = (p as Grown).hairOn;
  if (h && lm && h.weeks > 0 && !(p.body.geometry.userData as { hairKept?: Kept }).hairKept) growHair(T, p, lm, h.weeks, h.coily);
}
