/**
 * A BEARD THAT IS PART OF THE FACE (28 Dec 2026, RUL-3D-034). The bearded head files all carry the same beard: a hard strap with one
 * straight edge up to the ear. A man with a face of his own (people/faces.ts) wears his own instead: the soft uneven shape the shader
 * draws (faceIdShader.ts, uFiBeard: jaw, chin, moustache, cheek line) and, here, its thickness: the same points of the jaw, chin and
 * lip pushed out by as much as it has grown. No triangle, no draw call, nothing per frame. Grown again: worked out again from bare.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { FaceId } from "./faceId";
import type { ToonFaceLandmarks } from "./faceLandmarks";
import { BEARD_FIT } from "./beardFit";

type Three = typeof THREE;
export type BeardWorn = Pick<FaceId, "beardStyle" | "beardCheek" | "beardChin" | "beardMous" | "beardDensity" | "beardLen" | "beardLine" | "beardStrap" | "beardSoul">;
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** How much beard stands at a point of the head as its file has it, 0..1 (the shader's own shape, a little inside its edge). */
export function beardFieldAt(x: number, y: number, z: number, lm: ToonFaceLandmarks, ear: number, chin: number, b: BeardWorn): number {
  const mx = Math.abs(x - lm.nose[0]), my = lm.mouth[1], mw = Math.min(0.03, Math.max(0.022, lm.mouth[2])), eyeY = (lm.eyes[0][1] + lm.eyes[1][1]) / 2, bw = Math.atan2(mx, Math.max(z - (ear - 0.024), 1e-4)) / 1.2915;
  if (y > eyeY || y < chin - 0.035 || z < ear - 0.004) return 0;
  const off = sm(lm.nose[2] - 0.1, lm.nose[2] - 0.075, z + mx * mx * 9), top = mix(mix(my + 0.002, my + 0.026, b.beardLine), eyeY + 0.002, sm(0.28, 0.9, bw) ** 1.7) - 0.006 * Math.sin(3.1416 * sm(0.22, 0.84, bw));
  const jaw = mix(chin + 0.002, my + 0.014, sm(0.374, 0.9, bw)), under = sm(jaw - 0.026, jaw - 0.006, y) * off;
  const cheek = (1 - sm(top - 0.02, top - 0.002, y)) * sm(0.1, 0.2, bw) * (1 - sm(0.78, 0.96, bw)) * under * b.beardCheek;
  const mwb = mw + 0.0085, tG = (y - chin) / Math.max(my - chin, 0.01), wG = mwb * (1 - 0.42 * Math.min(1, Math.max(0, 1 - tG)) ** 1.6), inG = 1 - sm(wG - 0.006, wG + 0.002, mx);
  const low = my - 0.0095, c = inG * (1 - sm(low - 0.008, low - 0.001, y)) * under * b.beardChin;
  const tm = lm.nose[1] - 0.018 - 0.0075 * Math.min(mx / mwb, 1.2) ** 2, m = inG * (1 - sm(tm - 0.003, tm, y)) * sm(my + 0.0055, my + 0.009, y) * b.beardMous * 0.45;
  return Math.max(cheek * 0.75, c, m);
}
interface Kept { pos: Float32Array; len: number; key: string }
/** The thickness of his beard (`len` 0 stubble … 1 a month and a half … 1.5): 0 takes it off again. */
export function growBeard(T: Three, p: Person3D, lm: ToonFaceLandmarks, b: BeardWorn): void {
  const geo0 = p.body.geometry, U = geo0.userData as { beardKept?: Kept }, L = b.beardStyle === "none" ? 0 : Math.max(0, b.beardLen - 0.12), key = `${b.beardStyle}|${b.beardLine.toFixed(2)}|${b.beardCheek}|${L.toFixed(3)}`;
  if (!p.toonHead || (!U.beardKept && L <= 0) || U.beardKept?.key === key) return;
  const a = geo0.getAttribute("position"), rest = geo0.getAttribute("aRest") ?? a, nor = geo0.getAttribute("normal"), n = a.count, fit = BEARD_FIT[p.toonHead], ear = fit?.ear ?? 0.05, chin = fit?.chin ?? lm.chinY;
  const from = U.beardKept?.pos ?? Float32Array.from({ length: n * 3 }, (_, i) => [a.getX((i / 3) | 0), a.getY((i / 3) | 0), a.getZ((i / 3) | 0)][i % 3]);
  // (points that share a place move together, by their mean facing: a seam never opens)
  const mean = new Map<string, number[]>(), at: [number, string, number][] = [];
  for (let i = 0; i < n; i++) {
    const y = rest.getY(i); if (y < chin - 0.035 || y > lm.browY || rest.getZ(i) < ear - 0.004) continue;
    const d = L > 0 ? beardFieldAt(rest.getX(i), y, rest.getZ(i), lm, ear, chin, b) : 0, k = `${Math.round(rest.getX(i) * 1e4)},${Math.round(y * 1e4)},${Math.round(rest.getZ(i) * 1e4)}`, m = mean.get(k) ?? [0, 0, 0];
    m[0] += nor.getX(i); m[1] += nor.getY(i); m[2] += nor.getZ(i); mean.set(k, m); at.push([i, k, d]);
  }
  const out = new Float32Array(from), t = 0.0015 + 0.0085 * Math.min(1.5, L);
  if (L > 0) for (const [i, k, d] of at) {
    if (d <= 0) continue;
    const m = mean.get(k)!, l = Math.hypot(m[0], m[1], m[2]) || 1, x = rest.getX(i), y = rest.getY(i), z = rest.getZ(i), tuft = 0.86 + 0.28 * Math.sin(x * 420 + y * 130) * Math.sin(y * 510 - z * 160 + 1), s = t * d * tuft, chinK = Math.exp(-((x / 0.03) ** 2)) * (1 - sm(chin + 0.004, lm.mouth[1] - 0.008, y));
    out[i * 3] += (m[0] / l) * s; out[i * 3 + 1] += (m[1] / l) * s * (m[1] < 0 ? 0.2 : 0.7) - chinK * d * (0.0022 * Math.min(0.8, L) + 0.022 * Math.max(0, L - 0.82)); out[i * 3 + 2] += (m[2] / l) * s;
  }
  const geo = geo0.clone(); geo.setAttribute("position", new T.BufferAttribute(out, 3)); if (!geo0.getAttribute("aRest")) geo.setAttribute("aRest", a);
  geo.userData = { ...geo0.userData, beardKept: { pos: from, len: L, key } satisfies Kept };
  p.body.geometry = geo; p.outline.geometry = geo;
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (mat.defines?.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
}
