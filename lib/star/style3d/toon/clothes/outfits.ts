/**
 * THE OUTFITS: where each garment is cut (landmarks of the body's own rest pose, metres), what SHAPE it has of its
 * own (build.ts GarmentSpec.shape: lofted legs and sleeves, swept torso, with each garment's ease and drop), and
 * which colours it takes (read from the uniforms dressPerson3d already set, so kit data, nation kits and people
 * presets drive them unchanged). Landmarks: the neck ring and collar line, the shoulder seam, the sleeve end the
 * file's kit measured (sleeveT), the wrist, the waist, the hem, the shorts end (shortsLoY), the sock top (sockY),
 * the boot top (bootY), the ankle.
 *
 * Silhouettes (Harry: "suits shouldn't look the same as hoodies"): kit = close; shirt = a little loose, hangs from
 * the chest; suit coat = structured shoulders, straight drop to below the hip; training jacket and hoodie = boxy,
 * the hoodie loosest with a hood; trousers = straight legs wider than the thigh, jeans slimmer, joggers tapered.
 */
import { NEW_HEADS } from "../newHeads";
import type * as THREE from "three";
import type { PersonMeta } from "../../../people3d";
import type { GarmentSpec } from "./build";
import type { ClothSlot } from "./index";

export type ClothKind = "kit" | "gym" | "tracksuit" | "press" | "suit" | "polo" | "fan" | "hoodie" | "tee" | "shirt";
type V3 = [number, number, number];
type U = Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
const NONE = -1;
const OFF = { neck: 1, sleeve: 1, hem: 1, leg: 1 };

/**
 * Where a collar sits: the height at which the neck leaves the shoulders (the body about 20 cm wide), measured on each man's file,
 * 25 Dec 2026. The painted collar line the files came with is up to 6 cm lower on the suit heads, where the body is 44 cm
 * wide: every collar stood out over the shoulders like a yoke, and swung with them when an arm went up.
 */
/** A body file's name in the table: a head of tools/heads3d stands on its base head's body. */
const bodyOf = (file?: string) => { const k = /toon-(mgr\d?|p\d+)/.exec(String(file ?? ""))?.[1] ?? "", b = NEW_HEADS[k.replace("p", "h")]?.base; return b ? b.replace("h", "p") : k; };
const NECK_BASE: Record<string, number> = { p1: 1.486, p2: 1.492, p3: 1.513, p4: 1.5, p5: 1.505, p6: 1.526, p7: 1.511, p8: 1.513, p9: 1.516, mgr: 1.452, mgr2: 1.482, mgr3: 1.482 };
/** The height a collar sits at on this file (undefined: not measured). */
export const collarLine = (file?: string): number | undefined => NECK_BASE[bodyOf(file)];
/** The painted match shirt's edge at the back of the neck, above that line (measured in each file's own picture, 30 Dec 2026). */
const NECK_BACK: Record<string, number> = { p1: 0.012, p2: 0.018, p4: 0.018, p5: 0.018, p6: 0.006 };
export const collarBack = (file?: string): number => NECK_BACK[bodyOf(file)] ?? 0.012;
/** Every cut line, from this body's own joints and kit lines. */
export function landmarks(meta: PersonMeta) {
  const j = (n: string) => (meta.joints[n] ?? [0, 0, 0]) as V3;
  const neck = j("neck"), hips = j("Hips"), sh = j("LeftArm");
  const mk = meta.kit as PersonMeta["kit"] & { collarY?: number; shortsLoY?: number; sleeveT?: number };
  const collarY = NECK_BASE[bodyOf((meta as PersonMeta & { file?: string }).file)] ?? mk.collarY ?? neck[1] - 0.03;
  const upperArm = Math.hypot(...([0, 1, 2].map((k) => j("LeftForeArm")[k] - sh[k]) as V3));
  const LM = {
    neck, hips, collarY, upperArm, ease: (meta as PersonMeta & { heavier?: boolean }).heavier ? 0.3 : undefined, level: isWoman(meta), chestY: sh[1] - 0.09,
    sleeveShort: (mk.sleeveT ?? 0.62) + 0.04,
    wrist: 1.86,
    hem: hips[1] - 0.025,
    waist: hips[1] + 0.035,
    tuck: hips[1] + 0.015,
    shortsEnd: (mk.shortsLoY ?? 0.65) - 0.015,
    // below this, a leg of shorts or trousers faces the other leg (GarmentSpec.innerLegs)
    crotch: j("LeftUpLeg")[1] - 0.06,
    sockTop: meta.kit.sockY + 0.02,
    // (over the boot's top, not short of it: a ragged ring of bare skin showed between them)
    sockEnd: meta.kit.bootY - 0.014,
    shoeTop: meta.kit.bootY + 0.004,
    ankle: meta.kit.bootY + 0.03,
    seamX: Math.abs(sh[0]) - 0.035,
  };
  /** The neck opening: a ring round the neck's base, a low line lower at the front, never above the collar line; a V. */
  const neckRing = (pt: THREE.Vector3, rx: number, rzB: number, rzF: number, lift: number, vDepth = 0, vW = 0.07, drop = 0.035) => {
    const dx = pt.x - neck[0], dz = pt.z - (neck[2] + 0.012);
    const e = Math.hypot(dx / rx, dz / (dz > 0 ? rzF : rzB));
    const ring = (1 - e) * Math.min(rx, rzB);
    const front0 = Math.max(0, Math.min(1, (pt.z - neck[2]) / 0.06));
    const yLow = collarY + lift - drop * front0;
    const top = collarY - 0.004;
    let f = Math.max(Math.min(ring, pt.y - yLow), pt.y - top);
    if (vDepth > 0) {
      const front = Math.max(0, Math.min(1, (pt.z - neck[2]) / 0.05));
      const yV = top - vDepth * front * Math.max(0, 1 - Math.abs(dx) / vW);
      f = Math.max(f, (pt.y - yV) * 0.7);
    }
    return f;
  };
  return { LM, neckRing };
}
type LMs = ReturnType<typeof landmarks>["LM"];
type Ring = ReturnType<typeof landmarks>["neckRing"];

/** Long trousers: straight legs of their own (ease at thigh and hem), a waist that holds a tucked shirt. */
/** Long trousers: legs of their own (width × the leg's own size at thigh and hem; straight = drapes over knee and calf),
 *  a seat and waist shaped from the body (a touch over a tucked shirt). */
/** `top`: where the waistband sits (default just above the waist line); lower under a top that hangs over them. */
const trousers = (LM: LMs, k: [number, number], straight = false, seat = 1.06, cuff?: number, top = LM.waist + 0.01): GarmentSpec => ({ name: "trousers", offset: 0.004, lip: 0.004,
  fields: (pt, arm, _a, leg) => ({ neck: arm > 0.5 ? 1 : pt.y - top, sleeve: NONE, hem: NONE, leg: leg > 0.35 ? LM.ankle - pt.y : NONE }),
  level: LM.level, relax: [4, 10], shape: { legs: { top: k[0], hem: k[1], straight, cuff, ease: LM.ease }, torso: { knots: [[0, seat, seat], [1, seat, seat]], hold: true } } });
/** The sock showing over a shoe: under a short trouser leg his bare ankle showed. */
const SOCK = 0.05;
const shoes = (LM: LMs): GarmentSpec => ({ name: "shoes", offset: 0.005, lip: 0.003,
  fields: (pt, arm, _a, leg) => (leg > 0.5 && arm < 0.5 ? { neck: pt.y - LM.shoeTop - SOCK, sleeve: NONE, hem: NONE, leg: -pt.y - 0.001 } : OFF),
  relax: [2, 6], shape: { shoe: true } });
/** A heavier woman's top worn over her trousers falls from her bust and belly in one sheet, as her tabard does (31 Dec 2026: it was drawn in under
 *  each of them, and sitting down it stood out in a spike at her side and hung in a point between her legs). A coat or hoodie keeps its own cut. */
const drapes = (LM: LMs, o: { hem: number; shape: GarmentSpec["shape"] }): Pick<GarmentSpec, "shape" | "drape"> =>
  !LM.ease || o.hem >= LM.tuck - 0.002 ? { shape: o.shape } : { drape: true, shape: o.shape ?? { torso: { knots: [[0, 1, 1], [1, 1, 1]], hang: true } } };
/** Her shirt and polo are worn out, over her trousers: tucked in at a line under her belly the hem was a ragged edge with a spike. (The shirt under a coat, `sleeve: false`, stays in.) */
const worn = <O extends { hem: number; sleeve?: number | false }>(LM: LMs, o: O): O => (LM.ease && o.sleeve !== false && o.hem > LM.waist - 0.04 ? { ...o, hem: LM.waist - 0.04 } : o);
const longTop = (name: string, LM: LMs, ring: Ring, o: { off: number; neck: [number, number, number, number, number?, number?, number?]; hem: number; wrist?: number; shape: GarmentSpec["shape"]; collar?: GarmentSpec["collar"]; sleeve?: false }): GarmentSpec => (o = worn(LM, o), {
  name, over: o.hem < LM.tuck - 0.002, offset: o.off, lip: 0.005, relax: [3, 10], collar: o.collar, ...drapes(LM, o), taper: o.sleeve !== false,
  // (the body under it has its kit's short sleeve modelled in: without this a long sleeve had a step at the elbow, "a t-shirt over it", 25 Dec 2026)
  armSmooth: 40,
  fields: (pt, arm, armS) => ({ neck: ring(pt, o.neck[0], o.neck[1], o.neck[2], o.neck[3], o.neck[4] ?? 0, o.neck[5] ?? 0.07, o.neck[6] ?? 0.035), sleeve: arm > 0.5 ? (armS - (o.wrist ?? LM.wrist)) * LM.upperArm : NONE, hem: arm > 0.5 ? NONE : o.hem - pt.y, leg: NONE }),
});
const shortTop = (name: string, LM: LMs, ring: Ring, o: { off: number; hem: number; sleeve: number; shape: GarmentSpec["shape"]; collar?: GarmentSpec["collar"]; neck?: [number, number, number, number, number?, number?, number?] }): GarmentSpec => (o = worn(LM, o), {
  name, over: o.hem < LM.tuck - 0.002, offset: o.off, lip: 0.004, relax: [3, 10], collar: o.collar, ...drapes(LM, o),
  fields: (pt, arm, armS) => ({ neck: o.neck ? ring(pt, o.neck[0], o.neck[1], o.neck[2], o.neck[3], o.neck[4] ?? 0, o.neck[5] ?? 0.07, o.neck[6] ?? 0.035) : ring(pt, 0.075, 0.066, 0.095, -0.028), sleeve: arm > 0.5 ? (armS - o.sleeve) * LM.upperArm : NONE, hem: arm > 0.5 ? NONE : o.hem - pt.y, leg: NONE }),
});

/**
 * A WOMAN'S CUT (docs/plans/WOMEN_REBUILD.md, 3 Dec 2026; Harry: "the clothes … very bad"): on a woman's body file
 * (meta.woman, tools/women3d/build_women.mjs) a top is cut close (it follows her waist and bust instead of hanging
 * straight from the chest like a man's), sleeves a little shorter, the polo with a smaller collar and an open placket,
 * trousers slimmer through the leg. The men's cut is unchanged.
 */
const isWoman = (meta: PersonMeta) => !!(meta as PersonMeta & { woman?: unknown }).woman;
/** A body with its own file (a woman, or a kid: lib/star/people/kids.ts) and its own shape. */
const ownBody = (meta: PersonMeta) => isWoman(meta) || !!(meta as PersonMeta & { kid?: unknown }).kid;
/** Jeans under a top that hangs over them, on her (or a kid's) own body: the waistband 1.5 cm under the top's
 *  hem, not 5 cm over it (at the waist line the two shells crossed in the fold under a fuller middle and the hem
 *  came out in teeth: w2 and the kids, 3 Dec 2026). The men's are unchanged. */
const underTop = (meta: PersonMeta, LM: LMs) => (ownBody(meta) ? LM.waist - 0.025 : undefined);
const womanTop = (meta: PersonMeta, off: number) => (isWoman(meta) ? Math.min(off, 0.011) : off);
/** A suit coat's hem: 13 cm under the hip joint; on her, just above where her legs part (8 to 10 cm under it). Lower, it was cut out of two
 *  legs, not one skirt, and hung torn behind (30 Dec 2026). Her coat's V is wider too: her front has no points down the breastbone to cut at. */
export const coatHem = (meta: PersonMeta, hipsY: number) => hipsY - (!isWoman(meta) ? 0.13 : meta.joints.LeftUpLeg[0] > 0.08 ? 0.04 : 0.07);   // (the fuller body parts higher, behind)
const womanLegs = (meta: PersonMeta, k: [number, number]): [number, number] => (isWoman(meta) ? [Math.min(k[0], 1.02), Math.min(k[1], 1.1)] : k);

const C = (T: { r: number; g: number; b: number } | undefined, fb: [number, number, number]) => ({ r: T?.r ?? fb[0], g: T?.g ?? fb[1], b: T?.b ?? fb[2] });
type RGB = ReturnType<typeof C>;
function col(three: typeof THREE.Color, c: RGB, k = 1) { return new three(c.r * k, c.g * k, c.b * k); }
const same = (a: RGB, b: RGB) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.05;
/** The shoe, its sole (gum under a white trainer, white under a coloured one, dark under a black or leather shoe) and the sock over it. */
const shoeSlot = (u: U, Color: typeof THREE.Color, fb: [number, number, number] = [0.02, 0.02, 0.02]): ClothSlot => {
  const c = C(u.uShoes?.value, fb), l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b, white = l > 0.45, dark = l < 0.05;
  return { color: col(Color, c), trim: white ? new Color(0.3, 0.17, 0.08) : dark ? new Color(0.012, 0.011, 0.01) : new Color(0.72, 0.7, 0.65), trim2: white ? new Color(0.42, 0.42, 0.43) : new Color(0.035, 0.036, 0.042), fabric: "cotton", bands: [-SOCK, 0, 0, white || !dark ? 0.02 : 0.012] };
};

export interface OutfitDef {
  garments(meta: PersonMeta, variant: string): GarmentSpec[];
  slots(u: U, variant: string, Color: typeof THREE.Color, meta: PersonMeta): ClothSlot[];
  /** A change to the bare body left showing (once, on the built body geometry, rest pose, metres). */
  body?(geo: THREE.BufferGeometry, meta: PersonMeta): void;
}

/**
 * Smooth the bare skin between two heights (Taubin smoothing: no shrinking), the legs only. The Style A bodies
 * have the long sock's top modelled in (a ridge under the knee): hidden by a long sock, it shows on a bare calf.
 * Each welded point moves to its neighbours' average, faded in over 1.5 cm at each end; normals follow.
 */
export function smoothSkin(geo: THREE.BufferGeometry, y0: number, y1: number, maxAbsX = 0.3, iters = 14) {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, nor = geo.getAttribute("normal") as THREE.BufferAttribute | undefined;
  const idx = geo.index;
  if (!idx) return;
  const n = pos.count, id = new Int32Array(n), keys = new Map<string, number>(), first: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(pos.getX(i) * 1e3)}|${Math.round(pos.getY(i) * 1e3)}|${Math.round(pos.getZ(i) * 1e3)}`;
    let w = keys.get(k);
    if (w === undefined) { w = first.length; keys.set(k, w); first.push(i); }
    id[i] = w;
  }
  const W = first.length, P = new Float64Array(W * 3);
  for (let w = 0; w < W; w++) { P[w * 3] = pos.getX(first[w]); P[w * 3 + 1] = pos.getY(first[w]); P[w * 3 + 2] = pos.getZ(first[w]); }
  const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wt = new Float64Array(W);
  for (let w = 0; w < W; w++) { const y = P[w * 3 + 1]; wt[w] = Math.abs(P[w * 3]) > maxAbsX ? 0 : ss(y0, y0 + 0.015, y) * (1 - ss(y1 - 0.015, y1, y)); }
  const nb: Set<number>[] = [];
  const tris: number[] = [];
  for (let t = 0; t < idx.count; t += 3) {
    const a = id[idx.getX(t)], b = id[idx.getX(t + 1)], c = id[idx.getX(t + 2)];
    if (!(wt[a] || wt[b] || wt[c])) continue;
    tris.push(a, b, c);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { (nb[u] ??= new Set()).add(v); (nb[v] ??= new Set()).add(u); }
  }
  const step = (lam: number) => {
    const out = new Float64Array(P);
    for (let w = 0; w < W; w++) {
      if (!wt[w] || !nb[w]?.size) continue;
      let x = 0, y = 0, z = 0;
      nb[w].forEach((v) => { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; });
      const k = nb[w].size, f = lam * wt[w];
      out[w * 3] += (x / k - P[w * 3]) * f; out[w * 3 + 1] += (y / k - P[w * 3 + 1]) * f; out[w * 3 + 2] += (z / k - P[w * 3 + 2]) * f;
    }
    P.set(out);
  };
  for (let i = 0; i < iters; i++) { step(0.5); step(-0.53); }
  // normals of the moved skin: area-weighted from its faces
  const N = new Float64Array(W * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const [a, b, c] = [tris[t], tris[t + 1], tris[t + 2]];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz; }
  }
  for (let i = 0; i < n; i++) {
    const w = id[i];
    if (!wt[w]) continue;
    pos.setXYZ(i, P[w * 3], P[w * 3 + 1], P[w * 3 + 2]);
    if (nor && wt[w] > 0.5) { const l = Math.hypot(N[w * 3], N[w * 3 + 1], N[w * 3 + 2]) || 1; nor.setXYZ(i, N[w * 3] / l, N[w * 3 + 1] / l, N[w * 3 + 2] / l); }
  }
  pos.needsUpdate = true; if (nor) nor.needsUpdate = true;
  geo.computeBoundingSphere();
}

export const OUTFITS: Record<ClothKind, OutfitDef> = {
  kit: {
    garments(meta, variant) {
      const { LM, neckRing } = landmarks(meta);
      const shape: GarmentSpec["shape"] = undefined;  // the kit as approved: close to the body
      const torso = (pt: THREE.Vector3, arm: number, armS: number) => ({
        neck: neckRing(pt, 0.075, 0.066, 0.095, -0.028),
        sleeve: arm > 0.5 ? (armS - LM.sleeveShort) * LM.upperArm : NONE,
        hem: arm > 0.5 ? NONE : LM.tuck - pt.y, leg: NONE,
      });
      const g: GarmentSpec[] = [];
      if (variant === "kit-sleeves") {
        g.push({ name: "shirt", offset: 0.007, lip: 0.004, shape, collar: { kind: "crew", h: 0.016, out: 0.010 }, fields: (pt, a, s) => ({ ...torso(pt, a, s), cut: Math.abs(pt.x) - LM.seamX }) });
        g.push({ name: "sleeves", offset: 0.007, lip: 0.004, shape, fields: (pt, a, s) => ({ ...torso(pt, a, s), cut: LM.seamX - Math.abs(pt.x) }) });
      } else g.push({ name: "shirt", offset: 0.007, lip: 0.004, shape, collar: { kind: "crew", h: 0.016, out: 0.010 }, fields: torso });
      g.push({ name: "shorts", offset: 0.014, lip: 0.005, innerLegs: { k: 0.8, belowY: LM.crotch },
        fields: (pt, arm, _a, leg) => ({ neck: arm > 0.5 ? 1 : pt.y - LM.waist, sleeve: NONE, hem: NONE, leg: leg > 0.35 ? LM.shortsEnd - pt.y : NONE }) });
      g.push({ name: "socks", offset: 0.004, lip: 0.003, relax: [2, 8],
        fields: (pt, arm, _a, leg) => (leg > 0.5 && arm < 0.5 ? { neck: pt.y - LM.sockTop, sleeve: NONE, hem: LM.sockEnd - pt.y, leg: NONE } : OFF) });
      return g;
    },
    slots(u, variant, Color, meta) {
      const shirt = C(u.uShirt?.value, [0.6, 0.05, 0.05]), trim = C(u.uTrim?.value, [1, 1, 1]), shorts = C(u.uShorts?.value, [1, 1, 1]), socks = C(u.uSocks?.value, [0.6, 0.05, 0.05]);
      const code = Math.round(u.uPattern?.value?.x ?? 0), p2 = C(u.uPat2?.value, [1, 1, 1]);
      const { LM } = landmarks(meta);
      const pattern = code === 1 || code === 2 ? { kind: code as 1 | 2, color: col(Color, p2), width: code === 1 ? 0.045 : 0.05, centre: LM.chestY } : undefined;
      const s: ClothSlot[] = [{ color: col(Color, shirt), trim: col(Color, trim), fabric: "poly", bands: [0, variant === "kit-sleeves" ? 0 : 0.016, 0, 0], pattern }];
      if (variant === "kit-sleeves") s.push({ color: col(Color, p2), trim: col(Color, same(p2, shirt) ? trim : shirt), fabric: "poly", bands: [0, 0.016, 0, 0] });
      s.push({ color: col(Color, shorts), trim: col(Color, shorts, 0.82), fabric: "poly", bands: [0.03, 0, 0, 0] });
      s.push({ color: col(Color, socks), trim: col(Color, same(socks, trim) ? shirt : trim), fabric: "cotton", bands: [0.022, 0, 0, 0] });
      return s;
    },
  },
  // the gym (Harry, 27 Nov 2026: "they should wear trainers and short socks"): the kit's own shirt and shorts, ankle
  // socks (6 cm over the shoe) and the tracksuit's trainers (the flat-soled shoe). Same pieces, same sizes.
  gym: {
    garments(meta, variant) {
      const { LM } = landmarks(meta);
      const g = OUTFITS.kit.garments(meta, variant === "gym-sleeves" ? "kit-sleeves" : "kit").filter((x) => x.name !== "socks");
      g.push({ name: "socks", offset: 0.004, lip: 0.003, relax: [2, 8],
        fields: (pt, arm, _a, leg) => (leg > 0.5 && arm < 0.5 ? { neck: pt.y - (LM.shoeTop + 0.06), sleeve: NONE, hem: LM.sockEnd - pt.y, leg: NONE } : OFF) });
      g.push({ ...shoes(LM), shape: { shoe: "flat" } });
      return g;
    },
    slots(u, variant, Color, meta) {
      // a trainer: a thick light rubber sole (3.3 cm showing) whatever the upper (the football boot's is a thin dark edge)
      return [...OUTFITS.kit.slots(u, variant === "gym-sleeves" ? "kit-sleeves" : "kit", Color, meta), { ...shoeSlot(u, Color, [0.85, 0.84, 0.8]), trim: new Color(0.8, 0.79, 0.76), trim2: new Color(0.7, 0.7, 0.7), bands: [-SOCK, 0, 0, 0.038] }];
    },
    // the bare calf: the long sock's modelled top smoothed away (from the ankle sock up to over the old sock top)
    body(geo, meta) { const { LM } = landmarks(meta); smoothSkin(geo, LM.shoeTop + 0.04, LM.sockTop + 0.07, 0.3, 30); },
  },
  tracksuit: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        longTop("jacket", LM, neckRing, { off: 0.012, neck: [0.074, 0.064, 0.085, -0.016], hem: LM.hips[1] - 0.075, collar: { kind: "crew", h: 0.04, out: 0.004 }, shape: { torso: { knots: [[-0.3, 1.07, 1.06], [0, 1.06, 1.05], [1, 1.04, 1.03]], boxy: 0.6, hem: LM.hips[1] - 0.075, hold: true } } }),
        trousers(LM, [1.07, 1.45], false, 1.05, 1.15), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      const coat = C(u.uSuit?.value ? u.uSuitCoat?.value : u.uShirt?.value, [0.12, 0.13, 0.18]);
      let trim = C(u.uTrim?.value, [1, 1, 1]);
      if (same(trim, coat) || Math.abs(trim.r - coat.r) + Math.abs(trim.g - coat.g) + Math.abs(trim.b - coat.b) < 0.08) trim = { r: Math.min(1, coat.r * 2.6 + 0.08), g: Math.min(1, coat.g * 2.6 + 0.08), b: Math.min(1, coat.b * 2.6 + 0.08) };
      return [
        { color: col(Color, coat), trim: col(Color, trim), fabric: "poly", bands: [0, 0.035, 0.03, 0] },
        { color: col(Color, coat), trim: col(Color, coat, 0.8), fabric: "poly", bands: [0.028, 0, 0, 0.035] },
        shoeSlot(u, Color),
      ];
    },
  },
  press: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        longTop("shirt", LM, neckRing, { off: 0.004, neck: [0.07, 0.062, 0.08, -0.012], hem: LM.tuck, collar: { kind: "shirt", h: 0.022, out: 0.006, fold: 0.014 }, shape: undefined }),
        trousers(LM, [1.04, 1.3], false, 1.03), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      const suit = !!u.uSuit?.value;
      const shirt = suit ? C(u.uSuitShirt?.value, [0.62, 0.72, 0.84]) : { r: 0.62, g: 0.72, b: 0.84 };
      const tr = suit ? C(u.uSuitTrousers?.value, [0.04, 0.045, 0.055]) : { r: 0.04, g: 0.045, b: 0.055 };
      return [
        { color: col(Color, shirt), trim: col(Color, shirt, 0.85), fabric: "cotton", bands: [0, 0.03, 0, 0] },
        { color: col(Color, tr), trim: new Color(0.03, 0.018, 0.01), fabric: "cotton", bands: [0.03, 0, 0, 0] },
        shoeSlot(u, Color),
      ];
    },
  },
  suit: {
    garments(meta, variant) {
      const { LM, neckRing } = landmarks(meta);
      return [
        { ...longTop("shirt", LM, neckRing, { sleeve: false, off: 0.006, neck: [0.064, 0.058, 0.072, -0.004, 0, 0.07, 0.02], hem: LM.tuck, wrist: LM.wrist + 0.11, collar: { kind: "shirt", tuck: true, h: 0.026, out: 0.004, fold: 0.012 }, shape: { torso: { knots: [[0, 0.95, 0.96], [0.5, 0.97, 0.98], [1, 0.99, 0.99]] } } }),
          relax: [0, 8], armSmooth: 40, ...(variant === "suit-open" ? {} : { tie: { top: LM.collarY - 0.022, bottom: LM.collarY - 0.274 - 0.03, w: 0.022, under: LM.collarY - 0.274 } }) },
        { ...longTop("coat", LM, neckRing, { sleeve: false, off: 0.009, wrist: LM.wrist - 0.04, neck: [0.085, 0.072, 0.1, -0.03, 0.27, isWoman(meta) ? 0.155 : 0.11], hem: coatHem(meta, LM.hips[1]), collar: { kind: "lapel", h: 0.024, out: 0.004, fold: 0.055 }, shape: { torso: { knots: [[-0.25, 1.08, 1.06], [0.0, 1.06, 1.05], [0.32, 1.02, 1.03], [1, 1.05, 1.04]], pad: 0.02, hem: LM.hips[1] - (isWoman(meta) ? 0.035 : 0.06), hold: true } } }), armSmooth: 40 },
        trousers(LM, [1.05, 1.35], true, 1.03), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      const coat = C(u.uSuitCoat?.value, [0.03, 0.035, 0.06]), tr = C(u.uSuitTrousers?.value, [0.03, 0.035, 0.06]);
      const shirt = C(u.uSuitShirt?.value, [0.9, 0.9, 0.88]), tie = C(u.uSuitTie?.value, [0.2, 0.02, 0.03]);
      return [
        // the collar a shade under the shirt (white on white read as no collar at all; a real collar's fold is in shadow)
        { color: col(Color, shirt), trim: col(Color, shirt, 0.86), trim2: col(Color, tie), fabric: "cotton" },
        { color: col(Color, coat), trim: col(Color, coat, 1.9), fabric: "wool" },
        { color: col(Color, tr), trim: col(Color, tr, 0.75), fabric: "cotton", bands: [0.025, 0, 0, 0] },
        shoeSlot(u, Color, [0.01, 0.01, 0.01]),
      ];
    },
  },
  polo: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        isWoman(meta)
          ? shortTop("polo", LM, neckRing, { off: 0.015, hem: LM.waist - 0.005, sleeve: LM.sleeveShort + 0.03, neck: [0.068, 0.06, 0.085, -0.022, 0.055, 0.03], collar: { kind: "polo", h: 0.015, out: 0.004, fold: 0.01 }, shape: undefined })
          : shortTop("polo", LM, neckRing, { off: 0.018, hem: LM.waist - 0.035, sleeve: LM.sleeveShort, collar: { kind: "polo", h: 0.02, out: 0.006, fold: 0.012 }, shape: undefined }),
        trousers(LM, womanLegs(meta, [1.04, 1.3]), false, isWoman(meta) ? 1.0 : 1.03), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      const club = C(u.uShirt?.value, [0.4, 0.05, 0.05]), trim = C(u.uTrim?.value, [1, 1, 1]);
      return [
        { color: col(Color, club, 0.55), trim: col(Color, trim), fabric: "cotton", bands: [0, 0.012, 0, 0] },
        { color: new Color(0.42, 0.34, 0.2), trim: new Color(0.3, 0.24, 0.14), fabric: "cotton", bands: [0.025, 0, 0, 0] },
        shoeSlot(u, Color, [0.12, 0.07, 0.04]),
      ];
    },
  },
  fan: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        shortTop("shirt", LM, neckRing, { off: womanTop(meta, 0.018), hem: LM.waist - 0.04, sleeve: LM.sleeveShort + (isWoman(meta) ? 0.03 : 0.08), collar: { kind: "crew", h: 0.016, out: 0.010 }, shape: undefined }),
        trousers(LM, womanLegs(meta, [1.03, 1.22]), false, 1.03, undefined, underTop(meta, LM)), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      const shirt = C(u.uShirt?.value, [0.6, 0.05, 0.05]), trim = C(u.uTrim?.value, [1, 1, 1]);
      return [
        { color: col(Color, shirt), trim: col(Color, trim), fabric: "poly", bands: [0, 0.016, 0, 0] },
        { color: new Color(0.045, 0.1, 0.22), trim: new Color(0.03, 0.06, 0.14), fabric: "cotton", bands: [0.025, 0, 0, 0] },
        shoeSlot(u, Color, [0.8, 0.78, 0.74]),
      ];
    },
  },
  // ── off the pitch at home (21 Nov 2026: "put them in houses") ──
  // tee: the fan's cut (crew collar, short sleeves, loose over the jeans), plain cotton, no crest.
  tee: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        shortTop("tee", LM, neckRing, { off: womanTop(meta, 0.016), hem: LM.waist - 0.04, sleeve: LM.sleeveShort + (isWoman(meta) ? 0.03 : 0.06), collar: { kind: "crew", h: 0.012, out: 0.008 }, shape: undefined, ...(isWoman(meta) ? { neck: [0.08, 0.068, 0.125, -0.03, 0, 0.07, 0.05] as [number, number, number, number, number, number, number] } : {}) }),
        trousers(LM, womanLegs(meta, [1.03, 1.22]), false, 1.03, undefined, underTop(meta, LM)), shoes(LM),
      ];
    },
    slots(_u, _v, Color) {
      return [
        { color: new Color(0.86, 0.85, 0.82), trim: new Color(0.74, 0.73, 0.7), fabric: "cotton", bands: [0.01, 0.012, 0, 0] },
        { color: new Color(0.045, 0.1, 0.22), trim: new Color(0.03, 0.06, 0.14), fabric: "cotton", bands: [0.025, 0, 0, 0] },
        shoeSlot(_u, Color, [0.8, 0.78, 0.74]),
      ];
    },
  },
  // shirt: the press shirt's cut (folded collar, long sleeves, tucked), chinos, shoes; no lanyard.
  shirt: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        longTop("shirt", LM, neckRing, { off: 0.004, neck: [0.07, 0.062, 0.08, -0.012], hem: LM.tuck, collar: { kind: "shirt", h: 0.022, out: 0.006, fold: 0.014 }, shape: undefined }),
        trousers(LM, [1.04, 1.3], false, 1.03), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      return [
        { color: new Color(0.6, 0.69, 0.82), trim: new Color(0.51, 0.59, 0.7), fabric: "cotton", bands: [0, 0.03, 0, 0] },
        { color: new Color(0.48, 0.38, 0.22), trim: new Color(0.34, 0.27, 0.16), fabric: "cotton", bands: [0.03, 0, 0, 0] },
        shoeSlot(u, Color, [0.07, 0.035, 0.015]),
      ];
    },
  },
  hoodie: {
    garments(meta) {
      const { LM, neckRing } = landmarks(meta);
      return [
        { hemSmooth: 0.16, ...longTop("hoodie", LM, neckRing, { off: 0.006, neck: [0.08, 0.07, 0.09, -0.02], hem: LM.hem - 0.02, wrist: LM.wrist - 0.02, collar: { kind: "hood", h: 0.035, out: -0.004 }, shape: { torso: { knots: [[0, 1.07, 1.07], [0.12, 1.11, 1.1], [0.6, 1.1, 1.08], [1, 1.07, 1.05]], boxy: 0.6 } } }) },
        // (their waistband just inside the hoodie's hem: where the two crossed at the waist the hem came out in teeth)
        trousers(LM, [1.06, 1.3], false, 1.02, 1.12, LM.hem + 0.025), shoes(LM),
      ];
    },
    slots(u, _v, Color) {
      const club = C(u.uSuit?.value ? u.uSuitCoat?.value : u.uShirt?.value, [0.35, 0.36, 0.38]);
      return [
        { color: col(Color, club), trim: col(Color, club, 0.8), fabric: "cotton", bands: [0, 0.04, 0.05, 0] },
        { color: new Color(0.06, 0.065, 0.075), trim: new Color(0.04, 0.045, 0.05), fabric: "cotton", bands: [0.03, 0, 0, 0.04] },
        shoeSlot(u, Color, [0.8, 0.78, 0.74]),
      ];
    },
  },
};
