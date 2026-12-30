/**
 * A HEAD WITHOUT THE STRAP OR BEARD PAINTED INTO IT (26 Dec 2026, RUL-3D-017). Never near a mouth: which heads lose what,
 * and what covers the place, is faceIdApply.ts coveredBeard. Eight of the men's head files have a beard, or its
 * shadow, in their picture. A shaved man still showed where it had been: a bare patch of jaw with a hard line round it, and a
 * bearded one had a hard black chinstrap under his own. So a man seen up close wears a copy of his file's picture in which
 * the beard's own texels, and nothing else, are filled with the skin that lies round them (each spot takes the skin
 * nearest to it, near first, far last: the painting's light and shade run on across). The eyes, brows, nose, lips, ears and
 * hair are the file's own, untouched.
 *
 * Built once per head file (a few tens of ms), shared by everyone who wears that head; nothing per frame, no draw call.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import { TOON_FACE_LANDMARKS, type ToonFaceLandmarks } from "./faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./faceFileLandmarks";
import type { ToonHead } from "./bodies";
import { BEARD_FIT } from "./beardFit";

type Three = typeof THREE;

interface Clean { map: THREE.Texture; mask: THREE.Texture; /** Whose head. */ head?: string }
const CACHE = new Map<string, Clean | null>();
/**
 * A match is over: the heads its men wore go (about 8 MB each of picture kept in the page), all but yours, which Home and
 * the shop dress next. A man still wearing one keeps it; the next match makes its own again, a few ms at a time.
 */
export function dropCleaned(yours?: string): void {
  CACHE.forEach((c, k) => { if (yours && (c?.head === yours || k.replace("+", "") === yours)) return; CACHE.delete(k); c?.mask.dispose(); if (!k.endsWith("+")) c?.map.dispose(); });
}

function pixels(img: CanvasImageSource & { width: number; height: number }): { d: Uint8ClampedArray; w: number; h: number; cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined" || !img || !img.width) return null;
  const cv = document.createElement("canvas");
  cv.width = img.width; cv.height = img.height;
  const g = cv.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0);
  return { d: g.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height, cv, g };
}
const lin = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };

export interface BeardPlace { chinY: number; browY: number; eyeY: number; noseY: number; noseZ: number; mouthX: number; mouthY: number; mouthW: number; collarY: number; earZ: number; high?: boolean; strap?: boolean }
/** What a spot of the head is to a painted beard: 0 not its business (the eyes, nose, lips, ears, hair, neck's back), 1 where a beard may lie, 2 the lips and nostrils beside it (never read as skin either), 4 the ear and 5 the line of the mouth, whose shade was painted as hair. */
export function beardPlace(r: readonly [number, number, number], F: BeardPlace): 0 | 1 | 2 | 4 | 5 {
  const [x, y, z] = r, ax = Math.abs(x);
  // (a close haircut that ends above the ear: the hair in front of it is that beard's sideburn)
  if (F.high && ax > 0.055 && y >= F.eyeY - 0.03 && y < F.eyeY + 0.012 && z > F.earZ - 0.03 && z < F.earZ + 0.045) return 1;
  if (y < F.collarY + 0.004 || y > F.eyeY - 0.012) return 0;
  if (Math.hypot((z - (F.earZ - 0.022)) / 0.033, (y - (F.eyeY - 0.014)) / 0.045) < 1 && ax > 0.06) return y < F.eyeY + 0.004 ? 4 : 0;  // the ear
  if (z < F.earZ - (y < F.chinY ? 0.045 : 0.012)) return 0;
  const dy = y - F.mouthY;
  // (nothing is painted out near a mouth: its corners run on past the lips, and his smile is in them)
  if (Math.abs(x - F.mouthX) < F.mouthW + (F.strap ? 0.006 : 0.016) && dy > (F.strap ? -0.017 : -0.0085) && dy < (F.strap ? 0.03 : 0.0085)) return F.strap ? 2 : Math.abs(dy) < 0.003 && Math.abs(x - F.mouthX) < F.mouthW + 0.004 ? 5 : 2;
  if (Math.hypot((x - F.mouthX) / (F.mouthW + 0.003), dy / (dy > 0 ? 0.0078 : 0.0108)) < 1) return Math.abs(dy) < 0.003 ? 5 : 2;     // the lips (5: the line between them)
  if (y > F.noseY - 0.0125 && ax < 0.031 && z > F.noseZ - 0.06) return 2;                                                // the nose and its shade
  return 1;
}

/** Fill the marked texels from the skin round them: averages of the known ones, near first (a pyramid, down and up again). */
export function fillFrom(d: Uint8ClampedArray, w: number, h: number, known: Uint8Array, hole: Uint8Array, box: [number, number, number, number]): void {
  const [x0, y0, x1, y1] = box, W0 = x1 - x0 + 1, H0 = y1 - y0 + 1;
  type L = { w: number; h: number; c: Float32Array; k: Float32Array };
  const base: L = { w: W0, h: H0, c: new Float32Array(W0 * H0 * 3), k: new Float32Array(W0 * H0) };
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const i = (y + y0) * w + x + x0, o = y * W0 + x; if (known[i]) { base.k[o] = 1; for (let q = 0; q < 3; q++) base.c[o * 3 + q] = d[i * 4 + q]; } }
  const pyr = [base];
  while (Math.max(pyr[pyr.length - 1].w, pyr[pyr.length - 1].h) > 1) {
    const a = pyr[pyr.length - 1], b: L = { w: Math.ceil(a.w / 2), h: Math.ceil(a.h / 2), c: new Float32Array(Math.ceil(a.w / 2) * Math.ceil(a.h / 2) * 3), k: new Float32Array(Math.ceil(a.w / 2) * Math.ceil(a.h / 2)) };
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      let k = 0; const c = [0, 0, 0];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const X = x * 2 + i, Y = y * 2 + j; if (X >= a.w || Y >= a.h) continue; const o = Y * a.w + X; k += a.k[o]; for (let q = 0; q < 3; q++) c[q] += a.c[o * 3 + q] * a.k[o]; }
      const o = y * b.w + x; if (k > 0) for (let q = 0; q < 3; q++) b.c[o * 3 + q] = c[q] / k; b.k[o] = Math.min(1, k);
    }
    pyr.push(b);
  }
  for (let l = pyr.length - 2; l >= 0; l--) {
    const a = pyr[l], b = pyr[l + 1];
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const o = y * a.w + x, k = a.k[o]; if (k >= 1) continue;
      const fx = Math.max(0, Math.min(b.w - 1, (x - 0.5) / 2)), fy = Math.max(0, Math.min(b.h - 1, (y - 0.5) / 2)), X = Math.floor(fx), Y = Math.floor(fy), X1 = Math.min(b.w - 1, X + 1), Y1 = Math.min(b.h - 1, Y + 1), tx = fx - X, ty = fy - Y;
      for (let q = 0; q < 3; q++) {
        const v = (b.c[(Y * b.w + X) * 3 + q] * (1 - tx) + b.c[(Y * b.w + X1) * 3 + q] * tx) * (1 - ty) + (b.c[(Y1 * b.w + X) * 3 + q] * (1 - tx) + b.c[(Y1 * b.w + X1) * 3 + q] * tx) * ty;
        a.c[o * 3 + q] = a.c[o * 3 + q] * k + v * (1 - k);
      }
      a.k[o] = 1;
    }
  }
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const i = (y + y0) * w + x + x0; if (hole[i]) for (let q = 0; q < 3; q++) d[i * 4 + q] = base.c[(y * W0 + x) * 3 + q]; }
}

/** The heads whose own picture has a beard in it. */
export const TOON_PAINTED_BEARD: readonly ToonHead[] = ["h6", "m1", "m2", "m3"];
/** Set on uHairCut.y once a head's beard has been taken off its picture: nothing left to paint out, and still clean-shaven. */
const TAKEN_OFF = -1e-4;
/**
 * HIS BEARD IS THE ONE HE WAS SCULPTED WITH, OR NONE (RUL-3D-026, people/allowedLooks.ts): whether he wears it is his haircut's
 * `beard`, and nothing is ever sewn or painted on. Every man is dressed through here (people3d.ts dressPerson3d), so a picture, a
 * match and a room show the same face; called again when a face goes on or your barber has been.
 */
export function wearOwnBeard(T: Three, p: Person3D): void {
  const u = p.u as Record<string, { value: any }>, lm = p.toonHead ? TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead] : undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!lm || !p.toonHead || !u.uHairCut) return;
  const off = u.uHairCut.value.y >= 0.5 || u.uHairCut.value.y < 0;
  if (p.meta.softHair) u.uHairCut.value.y = off ? 1 : 0;   // (its skin is clean under the beard: the shader takes the hair off)
  else if (TOON_PAINTED_BEARD.includes(p.toonHead) && cleanBeard(T, p, lm, !off)) u.uHairCut.value.y = off ? TAKEN_OFF : 0;
  u.uHairCut.value.z = 0;
  if (u.uFiBeard) u.uFiBeard.value.set(0, 0, 0, 0);
}

/** His file's own picture and mask, before either copy was put on him (a man may lose his beard and grow it back). */
const OWN = new WeakMap<Person3D, Clean>();

/** Swap this man's picture and mask for his head file's copy without the painted beard (`keep`: with it, tidied). False when it cannot (no DOM, no picture). */
export function cleanBeard(T: Three, p: Person3D, lm: ToonFaceLandmarks, keep = false): boolean {
  const mat = p.body.material as THREE.MeshStandardMaterial;
  const u = p.u as Record<string, { value: THREE.Texture }>;
  if (!mat.map || !u.uMask?.value) return false;
  const key = `${String(p.meta.file ?? p.toonHead)}${keep ? "+" : ""}`;
  let clean = CACHE.get(key);
  let own = OWN.get(p);
  if (!own) OWN.set(p, own = { map: mat.map, mask: u.uMask.value });
  if (clean === undefined) { clean = build(T, p, lm, own.map, own.mask, keep); if (clean) clean.head = p.toonHead; CACHE.set(key, clean); }
  if (!clean) return false;
  if (mat.map === clean.map && u.uMask.value === clean.mask) return true;
  mat.map = clean.map;
  u.uMask.value = clean.mask;
  mat.needsUpdate = true;
  return true;
}

/** All of it now. */
function build(...a: Parameters<typeof steps>): Clean | null {
  const g = steps(...a);
  for (;;) { const s = g.next(); if (s.done) return s.value; }
}

/** Being made ahead: a second ask waits for the first. */
const AHEAD = new Map<string, Promise<void>>();
/**
 * The same work for a man still to come (0.1 to 0.3 s for a head's first man, in one block), a few ms at a time with a turn for
 * the page between: made once for each head, so dressing him then finds it done. `beard`: his haircut's (HairCut.beard).
 */
export function cleanBeardAhead(T: Three, p: Person3D, beard: number): Promise<void> {
  const u = p.u as Record<string, { value: any }>, mat = p.body.material as THREE.MeshStandardMaterial; // eslint-disable-line @typescript-eslint/no-explicit-any
  const lm = p.toonHead ? TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead] : undefined;
  if (!lm || !p.toonHead || p.meta.softHair || !TOON_PAINTED_BEARD.includes(p.toonHead) || !mat.map || !u.uMask?.value) return Promise.resolve();
  const keep = !(beard >= 0.5 || beard < 0), key = `${String(p.meta.file ?? p.toonHead)}${keep ? "+" : ""}`, own = OWN.get(p);
  if (CACHE.has(key)) return Promise.resolve();
  const had = AHEAD.get(key);
  if (had) return had;
  const job = (async () => {
    const g = steps(T, p, lm, own?.map ?? mat.map!, own?.mask ?? u.uMask.value, keep);
    for (;;) {
      const t = performance.now();
      let s = g.next();
      while (!s.done && performance.now() - t < 8) s = g.next();
      if (s.done) { if (s.value) s.value.head = p.toonHead; if (!CACHE.has(key)) CACHE.set(key, s.value); else { s.value?.mask.dispose(); if (!keep) s.value?.map.dispose(); } return; }
      await new Promise((ok) => setTimeout(ok, 0));
    }
  })().finally(() => { AHEAD.delete(key); });
  AHEAD.set(key, job);
  return job;
}

/** The work itself; each yield is a place where the page may take its turn. */
function* steps(T: Three, p: Person3D, lm: ToonFaceLandmarks, map: THREE.Texture, mask: THREE.Texture, keep: boolean): Generator<void, Clean | null, void> {
  const C = pixels(map.image as HTMLImageElement);
  yield;
  const M = pixels(mask.image as HTMLImageElement);
  yield;
  if (!C || !M) return null;
  const geo = p.body.geometry;
  const rest = (geo.getAttribute("aRest") ?? geo.getAttribute("position")) as THREE.BufferAttribute;
  const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
  const index = geo.index;
  if (!uv || !index) return null;
  const F: BeardPlace = {
    chinY: lm.chinY, browY: lm.browY, eyeY: (lm.eyes[0][1] + lm.eyes[1][1]) / 2, noseY: lm.nose[1], noseZ: lm.nose[2], mouthX: lm.mouth[0], mouthY: lm.mouth[1], mouthW: Math.min(0.034, Math.max(0.024, lm.mouth[2])),
    collarY: (p.meta.kit as { collarY?: number }).collarY ?? p.meta.face.chinY - 0.03, earZ: (p.toonHead && BEARD_FIT[p.toonHead]?.ear) ?? 0.05,
    strap: ["h3", "h7", "h8", "h9"].includes(p.toonHead ?? ""),
    high: ["h3", "h7", "h8", "h9"].includes(p.toonHead ?? ""),
  };
  const S = p.meta.skinAvg, avg = 0.2126 * S[0] + 0.7152 * S[1] + 0.0722 * S[2];
  const tri = (a: number, b: number, cc: number, img: { w: number; h: number }, onPx: (i: number, r: [number, number, number]) => void) => {
    const u0 = uv.getX(a) * img.w, v0 = uv.getY(a) * img.h, u1 = uv.getX(b) * img.w, v1 = uv.getY(b) * img.h, u2 = uv.getX(cc) * img.w, v2 = uv.getY(cc) * img.h;
    const den = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2);
    if (Math.abs(den) < 0.2) return;
    // A STITCH IS NOT SKIN: where the clothes cut the body (clothes/), a few triangles join points that lie far apart
    // in the picture. Painted, each one drew a line of bare skin clean across it: the "crack with a red dot" up the
    // front of every short haircut (Harry's lead, 25 Dec 2026)
    const e0 = Math.hypot(u1 - u2, v1 - v2), e1 = Math.hypot(u2 - u0, v2 - v0), e2 = Math.hypot(u0 - u1, v0 - v1);
    const far = (i: number, j: number) => Math.hypot(rest.getX(i) - rest.getX(j), rest.getY(i) - rest.getY(j), rest.getZ(i) - rest.getZ(j));
    if (Math.max(e0, e1, e2) > 6 + (6 * img.w * Math.max(far(b, cc), far(cc, a), far(a, b))) / 1.2) return;
    // a texel and a half past each edge, so the seam's filtering never reads the old paint
    const x0 = Math.max(0, Math.floor(Math.min(u0, u1, u2) - 2)), x1 = Math.min(img.w - 1, Math.ceil(Math.max(u0, u1, u2) + 2));
    const y0 = Math.max(0, Math.floor(Math.min(v0, v1, v2) - 2)), y1 = Math.min(img.h - 1, Math.ceil(Math.max(v0, v1, v2) + 2));
    // (measured across each edge in texels: a thin triangle's tolerance was as long as the triangle)
    const k0 = -1.6 * e0 / Math.abs(den), k1 = -1.6 * e1 / Math.abs(den), k2 = -1.6 * e2 / Math.abs(den);
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const qx = px + 0.5, qy = py + 0.5;
      const w0 = ((v1 - v2) * (qx - u2) + (u2 - u1) * (qy - v2)) / den;
      const w1 = ((v2 - v0) * (qx - u2) + (u0 - u2) * (qy - v2)) / den;
      const w2 = 1 - w0 - w1;
      if (w0 < k0 || w1 < k1 || w2 < k2) continue;
      const r: [number, number, number] = [
        rest.getX(a) * w0 + rest.getX(b) * w1 + rest.getX(cc) * w2,
        rest.getY(a) * w0 + rest.getY(b) * w1 + rest.getY(cc) * w2,
        rest.getZ(a) * w0 + rest.getZ(b) * w1 + rest.getZ(cc) * w2,
      ];
      onPx(py * img.w + px, r);
    }
  };
  // place: 0 not looked at, 1 a beard may lie here, 2 lips and nose, 3 elsewhere on him; hole: painted beard
  const n = C.w * C.h, place = new Uint8Array(n), hole = new Uint8Array(n), known = new Uint8Array(n), shade = new Uint8Array(n), dark = new Uint8Array(n);
  let x0 = C.w, y0 = C.h, x1 = 0, y1 = 0;
  for (let t = 0; t < index.count; t += 3) {
    if (t % 384 === 0) yield;
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    const ymax = Math.max(rest.getY(a), rest.getY(b), rest.getY(c)), ymin = Math.min(rest.getY(a), rest.getY(b), rest.getY(c));
    const near = !(ymax < F.collarY || ymin > F.eyeY + 0.05);
    tri(a, b, c, C, (i, r) => {
      if (!near) { if (!place[i]) place[i] = 3; return; }     // (the rest of him: used, so never taken for the picture's padding)
      const k = beardPlace(r, F);
      if (place[i] === 0 || k > 0) place[i] = k || 3;
      const px = i % C.w, py = (i - px) / C.w, mi = (Math.min(M.h - 1, Math.floor((py / C.h) * M.h)) * M.w + Math.min(M.w - 1, Math.floor((px / C.w) * M.w))) * 4;
      const l = 0.2126 * lin(C.d[i * 4]) + 0.7152 * lin(C.d[i * 4 + 1]) + 0.0722 * lin(C.d[i * 4 + 2]);
      const kit = M.d[mi] > 128;
      // (hair painted over the lip or under the nose is beard too; the lips and the nose themselves stay)
      // (the shade under the beard's edge, and between the sideburn and the temple)
      if (keep && !kit && ((k === 1 && l < avg * 0.5 && r[1] < F.mouthY - 0.024) || (l < avg * 0.6 && r[2] < F.earZ + 0.056 && Math.abs(r[0]) > 0.05 && Math.abs(r[0]) < 0.094 && r[1] > F.eyeY - 0.012 && r[2] > F.earZ - 0.034)
        // (the gap between the haircut and the sideburn, over the ear: a brown patch in a grey head)
        || (l < avg * 0.88 && Math.abs(r[0]) > 0.058 && r[1] > F.eyeY + 0.008 && r[1] < F.eyeY + 0.05 && r[2] > F.earZ - 0.036 && r[2] < F.earZ + 0.05
          && (Math.abs(r[0]) < 0.088 || r[1] > F.eyeY + 0.02 || Math.hypot((r[2] - (F.earZ - 0.022)) / 0.033, (r[1] - (F.eyeY - 0.014)) / 0.045) > 1.05))
        // (brows painted black and not as hair, navy blue in the light: they are hair, in his own colour)
        || (l < avg * 0.5 && Math.abs(r[1] - F.browY - 0.006) < 0.021 && r[1] > F.eyeY + 0.014 && Math.abs(r[0]) > 0.008 && Math.abs(r[0]) < 0.096 && r[2] > F.noseZ - 0.1))) dark[i] = 1;
      // (and a fleck of it past the corner of the mouth, which read as a mole)
      if (k === 2 && !F.strap && !kit && (M.d[mi + 2] > 90 || (l < avg * 0.75 && r[1] < F.noseY - 0.0125 && Math.abs(r[0] - F.mouthX) > F.mouthW + 0.004))) hole[i] = 1;
      if ((k === 4 || k === 5) && !kit && M.d[mi + 2] > 40) shade[i] = k;
      if (k !== 1) return;
      if (!kit && (M.d[mi + 2] > 26 || l < avg * 0.6)) hole[i] = 1;
      else if (!kit) known[i] = 1;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    });
  }
  if (x1 <= x0) return null;
  if (keep) {
    // the beard stays: only the shadow under its edge, painted brown as skin, joins it (it stayed brown under a grey beard)
    const outM = new Uint8ClampedArray(M.d);
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
      const i = Math.min(C.h - 1, Math.floor(((y + 0.5) / M.h) * C.h)) * C.w + Math.min(C.w - 1, Math.floor(((x + 0.5) / M.w) * C.w));
      if (dark[i]) { const o = (y * M.w + x) * 4; outM[o] = 0; outM[o + 1] = 0; outM[o + 2] = 255; }
    }
    return { map, mask: texOf(T, M, outM, mask) };
  }
  x0 = Math.max(0, x0 - 12); y0 = Math.max(0, y0 - 12); x1 = Math.min(C.w - 1, x1 + 12); y1 = Math.min(C.h - 1, y1 + 12);
  // the beard's own drawn edge goes with it: the hole grows a few texels, over beard ground only (and into the picture's unused padding)
  const wide = Math.max(3, Math.round(C.w / 95));
  for (let s = 0; s < wide + 8; s++) {
    yield;
    const add: number[] = [];
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { const i = y * C.w + x; if (hole[i] || !(place[i] === 0 || (s < wide && place[i] === 1))) continue; if (hole[i - 1] || hole[i + 1] || hole[i - C.w] || hole[i + C.w]) add.push(i); }
    for (const i of add) { hole[i] = 1; known[i] = 0; }
  }
  const outC = new Uint8ClampedArray(C.d), outM = new Uint8ClampedArray(M.d);
  // (the ear's hollow and the mouth's line were painted as HAIR, so they turned grey or ginger with it: skin in shade now)
  for (let i = 0; i < n; i++) if (shade[i]) hole[i] = 1;
  yield;
  fillFrom(outC, C.w, C.h, known, hole, [x0, y0, x1, y1]);
  yield;
  for (let i = 0; i < n; i++) if (shade[i]) {
    const l0 = (C.d[i * 4] + C.d[i * 4 + 1] + C.d[i * 4 + 2]) / 3, l1 = Math.max(1, (outC[i * 4] + outC[i * 4 + 1] + outC[i * 4 + 2]) / 3), k = Math.min(1, Math.max(shade[i] === 5 ? 0.5 : 0.66, l0 / l1));
    outC[i * 4] *= Math.pow(k, 0.85); outC[i * 4 + 1] *= k; outC[i * 4 + 2] *= Math.pow(k, 1.05);
  }
  for (let y = Math.floor((y0 / C.h) * M.h); y <= Math.min(M.h - 1, Math.ceil((y1 / C.h) * M.h)); y++) for (let x = Math.floor((x0 / C.w) * M.w); x <= Math.min(M.w - 1, Math.ceil((x1 / C.w) * M.w)); x++) {
    const i = Math.min(C.h - 1, Math.floor(((y + 0.5) / M.h) * C.h)) * C.w + Math.min(C.w - 1, Math.floor(((x + 0.5) / M.w) * C.w));
    if (hole[i]) { const o = (y * M.w + x) * 4; outM[o] = 0; outM[o + 1] = 255; outM[o + 2] = 0; }
  }
  yield;
  const cleanMap = texOf(T, C, outC, map);
  yield;
  return { map: cleanMap, mask: texOf(T, M, outM, mask) };
}

/** A picture of these pixels, set up as the one it stands in for. */
function texOf(T: Three, src: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; w: number; h: number }, data: Uint8ClampedArray, like: THREE.Texture): THREE.Texture {
  src.g.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, src.w, src.h), 0, 0);
  const t = new T.CanvasTexture(src.cv);
  t.flipY = like.flipY; t.colorSpace = like.colorSpace; t.wrapS = like.wrapS; t.wrapT = like.wrapT;
  t.minFilter = like.minFilter; t.magFilter = like.magFilter; t.anisotropy = like.anisotropy; t.channel = like.channel;
  t.needsUpdate = true;
  return t;
}
