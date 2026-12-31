/**
 * CLOTHES AS CLOTH, the builder (Harry, 20 Nov 2026: "the kits look … painted on with blobs"; research and
 * proof: docs/research/clothes-and-necks-2026-11-20.md). A garment is the body's own surface cut along smooth
 * fields measured from landmarks of the rest pose (neck ring, shoulder seam, sleeve end, wrist, waist, hem,
 * shorts end, sock top, ankle), pushed off the skin, given a lip at every open edge, and skinned to the SAME
 * skeleton with the body's own weights. The body under it is cut away. Collars, lapels and ties are their own
 * pieces on the neck loop. All garments are merged into ONE geometry (aGarment = which slot), so a dressed
 * person is 4 draws: body, body ink, cloth, cloth ink. Pure geometry, no textures; outfits.ts says what to cut.
 */
import { inkWithout, layOn, layUnder, outerOf, tuck, type OuterCloth } from "./layers";
import type * as THREE from "three";

type Three = typeof import("three");
type V3 = [number, number, number];

export interface Rig {
  /** rest-pose joints (metres, the body's own frame; +z front) */
  j: (n: string) => V3;
  /** per bone index: which part it moves */
  part: string[];
}

export interface FieldsAt {
  neck: number; sleeve: number; hem: number; leg: number;
  /** any other cut (a panel seam: the sleeve's armhole, a side panel); no band is drawn from it */
  cut?: number;
}

export type CollarKind = "crew" | "shirt" | "polo" | "lapel" | "hood";

export interface GarmentSpec {
  name: string;
  /** distance-like fields (metres, negative inside) for a rest point; each garment picks which count */
  fields: (p: THREE.Vector3, arm: number, armS: number, leg: number, legS: number, side: number) => FieldsAt;
  offset: number;                 // metres off the skin
  lip: number;                    // thickness shown at an open edge
  edge?: number;                  // how much the open edges are smoothed (default 10; more where the body's triangles were made smaller, finer())
  /** a collar piece built on the neck edge loop: crew (a ribbed band), shirt / polo (a stand that folds down, points at
   *  the front), lapel (a coat: a stand at the back, lapels lying open down the V) */
  collar?: { kind?: CollarKind; h: number; out: number; fold?: number; color?: string; /** a shirt under a coat: its fold lies flat at the back, inside the coat's own neck */ tuck?: boolean };
  /** legs as a smooth tube: fills the hollow under any bump the body has (the old shorts modelled into its thighs) */
  tube?: boolean;
  /** a top that hangs over what is under it (a hoodie, a jacket, a coat); not set: tucked in, the waistband lies over it (layers.ts) */
  over?: boolean;
  /** a tie down the front of this garment (drawn in the material's second trim colour) */
  tie?: { top: number; bottom: number; w: number; under?: number };
  /**
   * INNER THIGHS (Harry: "legs like squeezing past each other"): below `belowY`, the side of each leg that faces the
   * other sits only (1 - k) of `offset` off the skin. Two shorts legs 1.4 cm off the skin each went up to 1.6 cm into
   * each other at the hem as the thighs passed in a walk (scripts/walk3d/measure.mts); real cloth presses flat there.
   */
  innerLegs?: { k: number; belowY: number };
  /** shell relax: point passes, normal passes */
  relax?: [number, number];
  /** extra smoothing passes on the sleeves only (a jacket or shirt sleeve: no biceps showing through) */
  armSmooth?: number;
  /** How far up from its hem a top is smoothed over what is modelled into the body there (his shirt's hem and the seat of his shorts showed on a hoodie's back as a line and a slit), metres. */
  hemSmooth?: number;
  /** A top that hangs over the trousers on a heavier woman: its points follow her hips and legs as one sheet (Out.evenSkin), so its hem lies on her thighs when she sits. */
  drape?: boolean;
  /** Trouser legs that end in one level ring (Out.ankles): a woman's; the men's hems are as they were. */
  level?: boolean;
  /** a long sleeve is one even taper from the upper arm to the cuff, whatever is modelled under it (a kit's short sleeve left a step) */
  taper?: boolean;
  /**
   * THE GARMENT'S OWN SHAPE (Harry: "why does every type of trouser and top keep the outline and shorts outline —
   * suits shouldn't look the same as hoodies"). Not an offset of the muscular body: legs and sleeves are lofted tubes
   * along the limb with their own radius profile, the torso is swept elliptical sections from the hem up to the
   * armpits with its own ease; each is made big enough to hold the body at every angle, so no pec, bicep or the old
   * shorts shape shows through. Shoulders, neck and seat blend back to the (smoothed) body.
   */
  shape?: {
    /** trouser legs: width as a multiple of the leg's own (smoothed) size at the thigh and at the hem; straight =
     *  never narrower than anything below (drapes over knee and calf) */
    legs?: { top: number; hem: number; straight?: boolean; cuff?: number; /** how far down (metres) the seat runs into the leg: a taper from a heavier woman's hips to her knees, not a step */ ease?: number };
    /** sleeves: width as a multiple of the arm's own size at the shoulder end and at the cuff */
    arms?: { top: number; cuff: number };
    /** shoes: a flat sole (the football boot's studs flattened to the ground); "flat": a trainer's sole, the studs
     *  pressed right down into one flat sole (the gym) */
    shoe?: boolean | "flat";
    /** torso: the body's smoothed size times k at each height t (0 = hem line, 1 = armpits): [t, across, front-back];
     *  boxy 0..1 = held at the chest's size below it; pad = a structured shoulder (metres out and up) */
    torso?: { knots: [number, number, number][]; boxy?: number; pad?: number; hem?: number; hold?: boolean; /** it hangs: follows her down to her widest, then falls nearly straight to the hem (a tabard), never in between the legs */ hang?: boolean };
  };
}

/** Bone index → "torso" | "neck" | "head" | "armL" | "armR" | "legL" | "legR" and the segment (u upper, f fore, h hand). */
export function rigOf(T: Three, body: THREE.SkinnedMesh, joints: Record<string, V3>): Rig {
  const part = body.skeleton.bones.map((b) => {
    const n = b.name;
    const side = /Left/i.test(n) ? "L" : /Right/i.test(n) ? "R" : "";
    if (/Hand|Thumb|Index|Middle|Ring|Pinky|Little/i.test(n)) return `arm${side}:h`;
    if (/ForeArm/i.test(n)) return `arm${side}:f`;
    if (/Arm/i.test(n)) return `arm${side}:u`;
    if (/Shoulder/i.test(n)) return "torso";
    if (/UpLeg/i.test(n)) return `leg${side}:u`;
    if (/Leg/i.test(n)) return `leg${side}:f`;
    if (/Foot|Toe/i.test(n)) return `leg${side}:h`;
    if (/Head/i.test(n)) return "head";
    if (/neck/i.test(n)) return "neck";
    return "torso";
  });
  void T;
  return { j: (n) => joints[n] ?? [0, 0, 0], part };
}

/** Where a point sits along a limb: 0 at the top joint, 1 at the middle joint, 2 at the end joint. */
function along(p: THREE.Vector3, a: V3, b: V3, c: V3): number {
  const seg = (s: V3, e: V3) => {
    const dx = e[0] - s[0], dy = e[1] - s[1], dz = e[2] - s[2];
    const L2 = dx * dx + dy * dy + dz * dz;
    const t = ((p.x - s[0]) * dx + (p.y - s[1]) * dy + (p.z - s[2]) * dz) / L2;
    const q = [s[0] + dx * Math.max(0, Math.min(1, t)), s[1] + dy * Math.max(0, Math.min(1, t)), s[2] + dz * Math.max(0, Math.min(1, t))];
    return { t, d: Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]) };
  };
  const u = seg(a, b), f = seg(b, c);
  return u.d <= f.d ? Math.min(u.t, 1) : 1 + Math.max(0, f.t);
}

export interface Built { cloth: THREE.BufferGeometry; ink: THREE.BufferGeometry; body: THREE.BufferGeometry; stats: Record<string, number> }

/** The same body with smaller triangles where `near` says (the long edges split in half, twice): a neckline cut through a
 *  body's few big triangles there came out as a zigzag. */
export function finer(T: Three, g: THREE.BufferGeometry, near: (x: number, y: number, z: number) => boolean, longest = 0.007): THREE.BufferGeometry {
  let geo = g;
  for (let pass = 0; pass < 2; pass++) {
    const P = geo.getAttribute("position"), N = geo.getAttribute("normal"), UV = geo.getAttribute("uv"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight"), R = (geo.getAttribute("aRest") as THREE.BufferAttribute | undefined) ?? P;
    const idx = geo.index!, o = new Out(T), mid = new Map<string, number>(), hit = new Uint8Array(P.count);
    for (let i = 0; i < P.count; i++) { o.copy(P, N, UV, SI, SW, R, i, i); hit[i] = near(R.getX(i), R.getY(i), R.getZ(i)) ? 1 : 0; }
    const half = (a: number, b: number) => {
      if (!hit[a] && !hit[b] || Math.hypot(R.getX(a) - R.getX(b), R.getY(a) - R.getY(b), R.getZ(a) - R.getZ(b)) < longest) return -1;
      const [x, y] = a < b ? [a, b] : [b, a], k = `${x}_${y}`; let m = mid.get(k); if (m === undefined) { m = o.lerp(P, N, UV, SI, SW, R, x, y, 0.5, k); mid.set(k, m); } return m;
    };
    for (let t = 0; t < idx.count; t += 3) {
      const v = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)], m = [half(v[0], v[1]), half(v[1], v[2]), half(v[2], v[0])], n = m.filter((q) => q >= 0).length;
      if (!n) { o.tri(v[0], v[1], v[2]); continue; }
      if (n === 3) { o.tri(v[0], m[0], m[2]); o.tri(m[0], v[1], m[1]); o.tri(m[2], m[1], v[2]); o.tri(m[0], m[1], m[2]); continue; }
      const poly: number[] = []; for (let e = 0; e < 3; e++) { poly.push(v[e]); if (m[e] >= 0) poly.push(m[e]); }
      const at = poly.findIndex((q) => m.includes(q)); for (let k = 1; k + 1 < poly.length; k++) o.tri(poly[at], poly[(at + k) % poly.length], poly[(at + k + 1) % poly.length]);
    }
    geo = o.geometry(T, true);
  }
  return geo;
}

/**
 * Cut, shell and bind. `garments` are drawn outermost last; the body keeps only what no garment covers.
 * `seamsCut`: no skin is kept under a panel seam (`cut`) either, where two pieces meet and cover it between them
 * (a 3 cm strip of it came through a shirt with other-coloured sleeves when an arm went right up).
 */
export function buildClothes(T: Three, body: THREE.SkinnedMesh, rig: Rig, garments: GarmentSpec[], seamsCut = false): Built {
  const g = body.geometry;
  const P = g.getAttribute("position"), N = g.getAttribute("normal"), UV = g.getAttribute("uv");
  const SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight");
  const REST = (g.getAttribute("aRest") as THREE.BufferAttribute | undefined) ?? P;
  const idx = g.index ? Array.from(g.index.array as ArrayLike<number>) : Array.from({ length: P.count }, (_, i) => i);
  const nV = P.count;

  // per vertex: rest point, arm/leg membership and where along the limb
  const rp = new T.Vector3();
  const L = (n: string) => rig.j(n);
  const armL = [L("LeftArm"), L("LeftForeArm"), L("LeftHand")] as const, armR = [L("RightArm"), L("RightForeArm"), L("RightHand")] as const;
  const legL = [L("LeftUpLeg"), L("LeftLeg"), L("LeftFoot")] as const, legR = [L("RightUpLeg"), L("RightLeg"), L("RightFoot")] as const;
  const vf: { arm: number; armS: number; leg: number; legS: number; side: number }[] = [];
  for (let i = 0; i < nV; i++) {
    rp.fromBufferAttribute(REST as THREE.BufferAttribute, i);
    let aL = 0, aR = 0, lL = 0, lR = 0;
    for (let k = 0; k < 4; k++) {
      const w = SW.getComponent(i, k); if (!w) continue;
      const pt = rig.part[SI.getComponent(i, k)] ?? "torso";
      if (pt.startsWith("armL")) aL += w; else if (pt.startsWith("armR")) aR += w;
      else if (pt.startsWith("legL")) lL += w; else if (pt.startsWith("legR")) lR += w;
    }
    const side = rp.x >= 0 ? 1 : -1;
    const armW = Math.max(aL, aR), legW = Math.max(lL, lR);
    const A = aL >= aR ? armL : armR, Lg = lL >= lR ? legL : legR;
    vf.push({ arm: armW, armS: armW > 0.02 ? along(rp, A[0], A[1], A[2]) : 0, leg: legW, legS: legW > 0.02 ? along(rp, Lg[0], Lg[1], Lg[2]) : 0, side });
  }

  const stats: Record<string, number> = { bodyTris: idx.length / 3 };
  const geos: THREE.BufferGeometry[] = [];
  const fieldOf = (gm: GarmentSpec, i: number) => {
    rp.fromBufferAttribute(REST as THREE.BufferAttribute, i);
    const v = vf[i];
    return gm.fields(rp, v.arm, v.armS, v.leg, v.legS, v.side);
  };
  const maxF = (f: FieldsAt) => Math.max(f.neck, f.sleeve, f.hem, f.leg, f.cut ?? -1);

  // a welded id per vertex (UV seams split vertices; the edges of a garment must not open at a seam)
  const weld = new Int32Array(nV);
  { const m = new Map<string, number>(); for (let i = 0; i < nV; i++) { const k = `${Math.round(P.getX(i) * 1000)},${Math.round(P.getY(i) * 1000)},${Math.round(P.getZ(i) * 1000)}`; const w = m.get(k); if (w === undefined) { m.set(k, i); weld[i] = i; } else weld[i] = w; } }

  /** Clip every triangle to the part where `keep(i) <= 0`, cutting edges at the zero line; returns a new geometry. */
  const clip = (val: Float32Array, extra?: (o: Out, i: number) => void, extraLerp?: (o: Out, a: number, b: number, t: number) => void) => {
    const out = new Out(T);
    const map = new Map<number, number>(), edgeMap = new Map<string, number>();
    const vert = (i: number) => { let o = map.get(i); if (o === undefined) { o = out.copy(P, N, UV, SI, SW, REST, i, weld[i]); extra?.(out, i); map.set(i, o); } return o; };
    const cut = (a: number, b: number) => {
      const [x, y] = weld[a] < weld[b] ? [a, b] : [b, a];
      const key = `${weld[x]}_${weld[y]}`;
      let o = edgeMap.get(key);
      if (o === undefined) {
        const t = val[x] / (val[x] - val[y]);
        o = out.lerp(P, N, UV, SI, SW, REST, x, y, t, `${key}`);
        extraLerp?.(out, x, y, t);
        edgeMap.set(key, o);
      }
      return o;
    };
    for (let t = 0; t < idx.length; t += 3) {
      const tri = [idx[t], idx[t + 1], idx[t + 2]];
      const ins = tri.map((i) => val[i] <= 0);
      const n = ins.filter(Boolean).length;
      if (n === 0) continue;
      if (n === 3) { out.tri(vert(tri[0]), vert(tri[1]), vert(tri[2])); continue; }
      // walk the triangle's edges (Sutherland–Hodgman against one plane-like field)
      const poly: number[] = [];
      for (let e = 0; e < 3; e++) {
        const a = tri[e], b = tri[(e + 1) % 3];
        if (ins[e]) poly.push(vert(a));
        if (ins[e] !== ins[(e + 1) % 3]) poly.push(cut(a, b));
      }
      for (let k = 1; k + 1 < poly.length; k++) out.tri(poly[0], poly[k], poly[k + 1]);
    }
    return out;
  };

  // the body keeps what no garment covers (the garment's edge minus a 1.5 cm margin, hidden under its lip)
  const MARGIN = 0.015;
  const bodyVal = new Float32Array(nV).fill(-1);
  for (let i = 0; i < nV; i++) {
    let covered = Infinity;
    for (const gm of garments) { const f = fieldOf(gm, i); covered = Math.min(covered, maxF(seamsCut ? { ...f, cut: undefined } : f)); }
    // keep where covered > -MARGIN  →  field = -(covered + MARGIN) <= 0
    bodyVal[i] = -(covered + MARGIN);
  }
  const bodyOut = clip(bodyVal);
  const trimmedBody = bodyOut.geometry(T, true);
  stats.bodyTrisAfter = trimmedBody.index!.count / 3;

  // the body's own size along each limb and up the torso (used to size garments so they hold it)
  let bodyStats: BodyStats | undefined;
  const bodyProfile = (): BodyStats => {
    const LRl: number[][][] = [0, 1].map(() => Array.from({ length: BIN }, () => [] as number[])), ARl: number[][][] = [0, 1].map(() => Array.from({ length: BIN }, () => [] as number[]));
    const tor = { a: new Float64Array(BIN), f: new Float64Array(BIN), b: new Float64Array(BIN), cz: new Float64Array(BIN), n: new Float64Array(BIN) };
    const y0 = L("Hips")[1] - 0.35, y1 = L("LeftArm")[1];
    for (let i = 0; i < nV; i++) {
      rp.fromBufferAttribute(REST as THREE.BufferAttribute, i);
      const v = vf[i];
      if (v.leg > 0.5 && v.legS < 1.97) { const A = rp.x >= 0 === (legL[0][0] >= 0) ? legL : legR, k = A === legL ? 0 : 1; const b = Math.min(BIN - 1, Math.max(0, Math.floor((v.legS / 2) * BIN))); LRl[k][b].push(perp(rp, A, v.legS)); }
      if (v.arm > 0.5 && v.armS < 1.97) { const A = rp.x >= 0 === (armL[0][0] >= 0) ? armL : armR, k = A === armL ? 0 : 1; const b = Math.min(BIN - 1, Math.max(0, Math.floor((v.armS / 2) * BIN))); ARl[k][b].push(perp(rp, A, v.armS)); }
      if (v.arm < 0.5 && rp.y > y0 && rp.y < y1) { const b = Math.min(BIN - 1, Math.floor(((rp.y - y0) / (y1 - y0)) * BIN)); tor.cz[b] += rp.z; tor.n[b]++; }
    }
    for (let b = 0; b < BIN; b++) tor.cz[b] = tor.n[b] ? tor.cz[b] / tor.n[b] : 0;
    for (let i = 0; i < nV; i++) {
      rp.fromBufferAttribute(REST as THREE.BufferAttribute, i);
      const v = vf[i];
      if (v.arm < 0.5 && rp.y > y0 && rp.y < y1) { const b = Math.min(BIN - 1, Math.floor(((rp.y - y0) / (y1 - y0)) * BIN)); tor.a[b] = Math.max(tor.a[b], Math.abs(rp.x)); const dz = rp.z - tor.cz[b]; if (dz > 0) tor.f[b] = Math.max(tor.f[b], dz); else tor.b[b] = Math.max(tor.b[b], -dz); }
    }
    // each slice's size: the 55th percentile of the distances (a stray seat or armpit point does not set it)
    const p90 = (L2: number[][][]) => L2.map((bins) => Float64Array.from(bins.map((v) => { if (!v.length) return 0; v.sort((x, y) => x - y); return v[Math.floor(v.length * 0.55)]; })));
    return { legR: p90(LRl), armR: p90(ARl), tor, y0, y1, crotch: L("LeftUpLeg")[1] - 0.06, armpit: L("LeftArm")[1] - 0.09 };
  };

  for (const gm of garments) {
    const val = new Float32Array(nV), fN = new Float32Array(nV), fS = new Float32Array(nV), fH = new Float32Array(nV), fL = new Float32Array(nV);
    for (let i = 0; i < nV; i++) { const f = fieldOf(gm, i); val[i] = maxF(f); fN[i] = f.neck; fS[i] = f.sleeve; fH[i] = f.hem; fL[i] = f.leg; }
    // a shirt under a coat stops 4 cm inside it (it came through the coat's shoulders as white specks when an arm moved)
    const over = gm.name === "shirt" ? garments.slice(garments.indexOf(gm) + 1).find((q) => q.name === "coat") : undefined;
    if (over) for (let i = 0; i < nV; i++) val[i] = Math.max(val[i], -(maxF(fieldOf(over, i)) + 0.04));
    const o = clip(val,
      (out, i) => out.band.push(fN[i], fS[i], fH[i], fL[i]),
      (out, a, b, t) => out.band.push(fN[a] + (fN[b] - fN[a]) * t, fS[a] + (fS[b] - fS[a]) * t, fH[a] + (fH[b] - fH[a]) * t, fL[a] + (fL[b] - fL[a]) * t));
    // average the normals over welded points (no cracks where the file's UV seams split a vertex)
    o.smoothNormals(); o.oneSkin();
    o.relax(gm.relax?.[0] ?? 3, 0.5, gm.relax?.[1] ?? 6);
    // A SLEEVE FALLS AS A SLEEVE (round 3, Harry: the suit sleeves showed his biceps): the arm's surface under the
    // sleeve smoothed (points only ever move outwards, so it never goes into the arm; still skinned to the same
    // bones, so it bends with the arm, unlike a rigid tube that poked through a bent elbow)
    if (gm.armSmooth) o.relax(gm.armSmooth, 0.6, 4, (i) => { let a = 0; for (let q = 0; q < 4; q++) if ((rig.part[o.si[i * 4 + q]] ?? "").startsWith("arm")) a += o.sw[i * 4 + q]; return a > 0.5; });
    if (gm.taper) {
      const boneOf = (part: string) => Math.max(0, Object.values(rig.part).indexOf(part));
      for (const A of [armL, armR]) {
        const sg = Math.sign(A[0][0]) || 1, rec: { i: number; s: number; c: number[]; d: number[]; r: number; w: number }[] = [], at: [number[], number[]] = [[], []];
        for (let i = 0; i < o.n; i++) {
          let a = 0; for (let q = 0; q < 4; q++) if ((rig.part[o.si[i * 4 + q]] ?? "").startsWith("arm")) a += o.sw[i * 4 + q];
          if (a < 0.5 || Math.sign(o.pos[i * 3]) !== sg) continue;
          rp.set(o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2]);
          const s = along(rp, A[0], A[1], A[2]), k = s <= 1 ? 0 : 1, t = s - k, c = [0, 1, 2].map((q) => A[k][q] + (A[k + 1][q] - A[k][q]) * t), d = [rp.x - c[0], rp.y - c[1], rp.z - c[2]], rr = Math.hypot(d[0], d[1], d[2]);
          if (rr < 1e-4) continue;
          if (s > 0.95 && s < 1.2) at[0].push(rr); if (s > 1.6 && s < 1.9) at[1].push(rr);
          rec.push({ i, s, c, d, r: rr, w: ss(0.16, 0.42, s) });
        }
        const med = (v: number[]) => { v.sort((x, y) => x - y); return v[Math.floor(v.length / 2)] ?? 0; }, end = med(at[1]) * 1.08, top = Math.max(end * 1.12, Math.min(end * 1.22, med(at[0]) * 1.1));
        // (it bends at the elbow over a hand's width, not in a step)
        for (const q of rec) if (q.s > 0.5 && q.s < 1.5) {
          let iu = -1, jf = -1, sum = 0;
          for (let k = 0; k < 4; k++) { const pt = rig.part[o.si[q.i * 4 + k]] ?? "", w = o.sw[q.i * 4 + k]; if (!w) continue; if (/^arm[LR]:u/.test(pt)) { iu = k; sum += w; } else if (/^arm[LR]:f/.test(pt)) { jf = k; sum += w; } }
          if (iu < 0 && jf < 0) continue;
          const f = ss(0.78, 1.22, q.s), side = rig.part[o.si[q.i * 4 + (iu >= 0 ? iu : jf)]].slice(0, 4), spare = [0, 1, 2, 3].find((k) => !o.sw[q.i * 4 + k]);
          if (iu < 0 && f < 1 && spare !== undefined) { iu = spare; o.si[q.i * 4 + iu] = boneOf(`${side}:u`); } else if (jf < 0 && f > 0 && spare !== undefined) { jf = spare; o.si[q.i * 4 + jf] = boneOf(`${side}:f`); }
          if (iu < 0 || jf < 0) continue;
          o.sw[q.i * 4 + iu] = sum * (1 - f); o.sw[q.i * 4 + jf] = sum * f;
        }
        if (top > 0 && end > 0) for (const q of rec) { const want = top + (end - top) * Math.max(0, Math.min(1, (q.s - 0.5) / 1.3)), R = q.r + (want * 0.95 + 0.05 * Math.min(q.r, want * 1.15) - q.r) * q.w; for (let k = 0; k < 3; k++) o.pos[q.i * 3 + k] = q.c[k] + (q.d[k] / q.r) * R; }
      }
      o.faceNormals(); o.relax(6, 0.5, 8, (i) => { let a = 0; for (let q = 0; q < 4; q++) if ((rig.part[o.si[i * 4 + q]] ?? "").startsWith("arm")) a += o.sw[i * 4 + q]; return a > 0.5; });
    }
    if (gm.shape) shapeGarment(o, gm.shape, { rig, legL, legR, armL, armR, stats: bodyStats ??= bodyProfile() });
    if (gm.drape) {
      const top = L("LeftArm")[1] - 0.12, is = (w: string) => (b: number) => (rig.part[b] ?? "").startsWith(w), arm = is("arm");
      o.evenSkin(40, (i) => { let a = 0; for (let q = 0; q < 4; q++) if (arm(o.si[i * 4 + q])) a += o.sw[i * 4 + q]; return o.pos[i * 3 + 1] < top && a < (o.pos[i * 3 + 1] < top - 0.14 ? 0.6 : 0.3); }, // (below her armpit a point of her side that followed her arm stood out as a barb)
        { is: is("leg"), arm, low: L("Hips")[1] + 0.02, keep: (up) => 0.95 - 0.65 * ss(0, 0.16, up), top, bend: 0.09 });
    }
    if (gm.hemSmooth) {
      // his shirt's hem is a pleat in the body, pressed flat: the cloth slides there till it is open, then goes back out to the size it had (a soft
      // average of how far out it was, by height and direction)
      const armOf = (i: number) => { let a = 0; for (let q = 0; q < 4; q++) if ((rig.part[o.si[i * 4 + q]] ?? "").startsWith("arm")) a += o.sw[i * 4 + q]; return a; };
      const H = rig.j("Hips"), at = (i: number, k: number) => o.pos[i * 3 + k], polar = (i: number) => { const x = at(i, 0) - H[0], z = at(i, 2) - H[2]; return [Math.atan2(x, z), at(i, 1), Math.hypot(x, z)]; };
      let low = 9; for (let i = 0; i < o.n; i++) if (armOf(i) < 0.2) low = Math.min(low, at(i, 1));
      const top = low + gm.hemSmooth, near = Uint8Array.from({ length: o.n }, (_, i) => (at(i, 1) < top && armOf(i) < 0.2 ? 1 : 0)), was: number[][] = [];
      for (let i = 0; i < o.n; i++) if (at(i, 1) < top + 0.04 && armOf(i) < 0.2) was.push(polar(i));
      const old = o.pos.slice(); o.relax(30, 0.6, 0, (i) => near[i] > 0, true);
      for (let i = 0; i < o.n; i++) if (near[i]) {
        const [t, y, r] = polar(i); let R = 0, W = 0; for (const q of was) { let d = Math.abs(q[0] - t); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.5) continue; const w = Math.exp(-((d / 0.16) ** 2) - ((q[1] - y) / 0.018) ** 2); R += q[2] * w; W += w; }
        if (W < 1e-6 || r < 1e-4) continue; const k = 1 + (R / W / r - 1) * ss(top + 0.012, top, y); o.pos[i * 3] = H[0] + (at(i, 0) - H[0]) * k; o.pos[i * 3 + 2] = H[2] + (at(i, 2) - H[2]) * k;
      }
      o.faceNormals(); o.relax(4, 0.5, 8, (i) => near[i] > 0);
      // (its place in the cloth slides with it: a pattern drawn by place was still pleated)
      for (let i = 0; i < o.n * 3; i++) if (near[Math.floor(i / 3)]) o.rest[i] += o.pos[i] - old[i];
    }
    // (between the legs the two tubes met in a crumple: a dark smudge at the top of the trousers)
    if (gm.shape?.legs) { const cy = L("LeftUpLeg")[1] - 0.05; o.faceNormals(); o.relax(14, 0.55, 10, (i) => Math.abs(o.pos[i * 3]) < 0.075 && Math.abs(o.pos[i * 3 + 1] - cy) < 0.1); }
    if (gm.tube) {
      // per leg, per slice along the leg: the radius from the leg's own axis; each slice is raised to a smoothed
      // envelope of its neighbours' radii (never lowered), so a step in the body becomes a gentle taper
      const BINS = 48, ax = (s: number, A: readonly V3[]) => { const k = s <= 1 ? 0 : 1, t = s <= 1 ? s : s - 1; return [0, 1, 2].map((q) => A[k][q] + (A[k + 1][q] - A[k][q]) * Math.max(0, Math.min(1, t))); };
      for (const [A, sg] of [[legL, Math.sign(legL[0][0]) || 1], [legR, Math.sign(legR[0][0]) || -1]] as [readonly V3[], number][]) {
        const rec: { i: number; b: number; d: number[]; r: number }[] = [];
        const env = new Float64Array(BINS);
        for (let i = 0; i < o.n; i++) {
          const rx = o.rest[i * 3], ry = o.rest[i * 3 + 1], rz = o.rest[i * 3 + 2];
          if (Math.sign(rx) !== sg || ry > A[0][1] - 0.02) continue;
          rp.set(rx, ry, rz);
          const s = along(rp, A[0], A[1], A[2]);
          const c = ax(s, A), d = [o.pos[i * 3] - c[0], 0, o.pos[i * 3 + 2] - c[2]];
          const r = Math.hypot(d[0], d[2]); if (r < 1e-4) continue;
          const b = Math.max(0, Math.min(BINS - 1, Math.floor((s / 2) * BINS)));
          if (s < 0.4) continue;      // the upper thigh and seat keep their own shape
          rec.push({ i, b, d: [d[0] / r, 0, d[2] / r], r });
        }
        // each slice's typical radius (the 75th percentile), then a smoothed envelope along the leg
        for (let b = 0; b < BINS; b++) { const rs = rec.filter((q) => q.b === b).map((q) => q.r).sort((x, y) => x - y); env[b] = rs.length ? rs[Math.floor(rs.length * 0.75)] : 0; }
        const sm = new Float64Array(BINS);
        for (let b = 0; b < BINS; b++) { let m = 0, w = 0; for (let k = -4; k <= 4; k++) { const v = env[b + k]; if (v) { m += v; w++; } } sm[b] = w ? m / w : 0; }
        // (with innerLegs: never on the side that faces the other leg, where filling put the two shorts legs into each other)
        for (const q of rec) { const free = gm.innerLegs ? Math.max(0, Math.min(1, 0.5 + q.d[0] * sg * 2)) : 1, r2 = Math.max(q.r, Math.min(sm[q.b], q.r + 0.018 * free)); o.pos[q.i * 3] += q.d[0] * (r2 - q.r); o.pos[q.i * 3 + 2] += q.d[2] * (r2 - q.r); }
      }
    }
    o.skin = { P, idx };
    o.level = !!gm.level;
    o.shell(gm.offset, gm.lip, gm.collar ? { ...gm.collar, neck: rig.j("neck") } : undefined, gm.innerLegs, gm.edge);
    if (gm.level) o.ankles();   // (once more: pushed off the skin along its own slope, the edge was uneven again)
    // where the body under it had a ledge (its painted shorts' end) the leg's tube doubled back over itself, and the layer in between
    // showed its dark inside: black marks on the thigh. It is turned to face out like the cloth round it (taking it away left holes)
    if (gm.shape?.legs) for (let t = 0; t < o.ind.length; t += 3) {
      const [a, b, c] = [o.ind[t], o.ind[t + 1], o.ind[t + 2]];
      if (o.lip[a] || o.lip[b] || o.lip[c] || Math.max(o.pos[a * 3 + 1], o.pos[b * 3 + 1], o.pos[c * 3 + 1]) > L("LeftUpLeg")[1] + 0.03) continue;   // (the legs only)
      const P = (i: number, q: number) => o.pos[i * 3 + q], u = [0, 1, 2].map((q) => P(b, q) - P(a, q)), v = [0, 1, 2].map((q) => P(c, q) - P(a, q)), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (n.reduce((d, x, q) => d + x * (o.nor[a * 3 + q] + o.nor[b * 3 + q] + o.nor[c * 3 + q]), 0) < 0) { o.ind[t + 1] = c; o.ind[t + 2] = b; }
    }
    if (gm.tie) o.addTie(gm.tie);
    const geo = o.geometry(T, false);
    stats[`${gm.name}Tris`] = geo.index!.count / 3;
    geos.push(geo);
  }
  // which lies over which (layers.ts): the inner one is laid inside the outer and moves with it; the skin inside every open edge too
  const lower = (q: GarmentSpec) => q.name === "trousers" || q.name === "shorts", upper = (q: GarmentSpec) => !lower(q) && q.name !== "socks" && q.name !== "shoes" && q.name !== "sleeves";
  const covers = geos.map((q) => new Uint8Array(q.getAttribute("position").count)), outs = garments.map((_, k) => { let O: OuterCloth | undefined; return () => (O ??= outerOf(geos[k])); });
  const lay = (under: number, over: number) => { tuck(geos[under], geos[over], outs[over](), covers[under]); };
  const coatAt = garments.findIndex((q) => q.name === "coat");
  if (coatAt > 0) lay(garments.findIndex((q) => q.name === "shirt"), coatAt);
  garments.forEach((up, i) => { if (upper(up)) garments.forEach((lo, j) => { if (lower(lo)) { if (up.over) lay(j, i); else if (coatAt < 0) lay(i, j); } }); });
  { const so = garments.findIndex((q) => q.name === "socks"), sh = garments.findIndex((q) => q.name === "shorts"); if (so >= 0 && sh >= 0) lay(so, sh); }
  // (and the sock over a shoe goes up inside the trouser leg: at the heel it came out through the hem)
  { const sh = garments.findIndex((q) => q.name === "shoes"), tr = garments.findIndex((q) => q.name === "trousers"); if (sh >= 0 && tr >= 0) tuck(geos[sh], geos[tr], outs[tr](), covers[sh], 0.004, 0.012); }
  // (the arm goes on slimmer for a finger's breadth past the cuff: the wrist came out through the sleeve's end in teeth)
  { const bi = trimmedBody.getAttribute("skinIndex"), bw = trimmedBody.getAttribute("skinWeight"), onArm = (i: number) => { let a = 0; for (let q = 0; q < 4; q++) if ((rig.part[bi.getComponent(i, q)] ?? "").startsWith("arm")) a += bw.getComponent(i, q); return a > 0.6; }; geos.forEach((q, k) => { if (upper(garments[k]) || garments[k].name === "sleeves") layUnder(trimmedBody, q, outs[k](), 0.004, 0.016, onArm, undefined, 0.02); }); }
  geos.forEach((q, k) => { if (garments[k].name !== "socks" && garments[k].name !== "shoes") layUnder(trimmedBody, q, outs[k](), 0.003, 0, undefined, undefined, 0.015); });
  const covered = new Uint8Array(covers.reduce((s, q) => s + q.length, 0)); { let at = 0; for (const q of covers) { covered.set(q, at); at += q.length; } }
  const cloth = mergeGarments(T, geos);
  // the ink line skips the collar pieces, the tie and the hem lips: thin strips drew black flecks along every edge
  const ink = cloth.clone();
  { const B = cloth.getAttribute("aBand"), Lp = cloth.getAttribute("aLip"), I = cloth.index!.array, keep: number[] = [];
    const GI = cloth.getAttribute("aGarment"), under = garments.some((q) => q.name === "coat") ? garments.findIndex((q) => q.name === "shirt") : -1;     // (nor the shirt under a coat: black slits down its front)
    const thin = (v: number) => (GI && GI.getX(v) === under) || B.getX(v) > 0.45 || B.getW(v) > 0.25 || Lp.getX(v) > 0.75;
    for (let t = 0; t < I.length; t += 3) if (!thin(I[t]) && !thin(I[t + 1]) && !thin(I[t + 2])) keep.push(I[t], I[t + 1], I[t + 2]);
    ink.setIndex(inkWithout(keep, covered)); }
  stats.clothTris = cloth.index!.count / 3;
  return { cloth, ink, body: trimmedBody, stats };
}

const BIN = 40;
interface BodyStats { legR: Float64Array[]; armR: Float64Array[]; tor: { a: Float64Array; f: Float64Array; b: Float64Array; cz: Float64Array; n: Float64Array }; y0: number; y1: number; crotch: number; armpit: number }
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The point on a limb's axis at s (0 top joint, 1 middle, 2 end). */
function axisAt(A: readonly V3[], s: number): V3 { const k = s <= 1 ? 0 : 1, t = Math.max(0, Math.min(1, s <= 1 ? s : s - 1)); return [0, 1, 2].map((q) => A[k][q] + (A[k + 1][q] - A[k][q]) * t) as V3; }
function axisDir(A: readonly V3[], s: number): V3 { const k = s <= 1 ? 0 : 1; const d = [0, 1, 2].map((q) => A[k + 1][q] - A[k][q]); const l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; }
/** Distance from a point to the limb's axis, across the limb. */
function perp(p: THREE.Vector3, A: readonly V3[], s: number): number {
  const c = axisAt(A, s), d = axisDir(A, s);
  const v = [p.x - c[0], p.y - c[1], p.z - c[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
  return Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t);
}
/** Re-shape a cut garment to its own silhouette (see GarmentSpec.shape). Edits base points before the shell. */
function shapeGarment(o: Out, sh: NonNullable<GarmentSpec["shape"]>, k: { rig: Rig; legL: readonly V3[]; legR: readonly V3[]; armL: readonly V3[]; armR: readonly V3[]; stats: BodyStats }) {
  const { rig, legL, legR, armL, armR, stats: S } = k;
  const p = { x: 0, y: 0, z: 0 } as THREE.Vector3;
  // ONE straight tube per limb: on the line from the top joint to the end joint (hip → ankle, shoulder → wrist),
  // radius a straight taper from top to hem (a trouser leg's inner and outer edges are straight lines; no knee pinch,
  // no calf bulge, no rings at the elbow). The size comes from the limb's own slices, averaged.
  const sizeAt = (R: Float64Array, s: number) => { let m = 0, n = 0; for (let q = -3; q <= 3; q++) { const b = Math.floor(((s + q * 0.03) / 2) * BIN); if (b >= 0 && b < BIN && R[b]) { m += R[b]; n++; } } return n ? m / n : 0.05; };
  const tube = (R: Float64Array, sTop: number, sMid: number, sEnd: number, kTop: number, kHem: number, straight: boolean, cuff?: number) => {
    const top = sizeAt(R, sTop) * kTop;
    const hem = Math.max(sizeAt(R, sEnd) * kHem, straight ? sizeAt(R, sMid) * kTop * 0.92 : 0);
    return (u: number) => { const r = top + (hem - top) * u; return cuff && u > 0.9 ? r + (sizeAt(R, sEnd) * cuff - r) * ss(0.9, 0.99, u) : r; };
  };
  const legLine = sh.legs ? [0, 1].map((i) => tube(S.legR[i], 0.55, 1.3, 1.88, sh.legs!.top, sh.legs!.hem, sh.legs!.straight ?? false, sh.legs!.cuff)) : null;
  const armLine = sh.arms ? [0, 1].map((i) => tube(S.armR[i], 0.45, 1.2, 1.85, sh.arms!.top, sh.arms!.cuff, false)) : null;
  /** The straight limb line: param u (0 top joint .. 1 end joint), the point on it and the way across (from `off`, x and z beside the line, if told). */
  const onLine = (A: readonly V3[], q: number[], off?: (t: number) => readonly [number, number]) => {
    const a = A[0], b = A[2], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
    const t = ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1] + (q[2] - a[2]) * d[2]) / L2;
    const m = off?.(t), c = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], r = [q[0] - c[0] - (m ? m[0] : 0), q[1] - c[1], q[2] - c[2] - (m ? m[1] : 0)], rl = Math.hypot(r[0], r[1], r[2]) || 1;
    return { u: Math.max(0, Math.min(1, t)), c, r: [r[0] / rl, r[1] / rl, r[2] / rl], s: t * 2 };
  };
  // the torso's ellipse per slice: the body's extents, smoothed into an envelope; boxy = held at the chest's size below it
  const T0 = S.tor;
  const env = (arr: Float64Array) => {
    const o2 = new Float64Array(BIN); for (let b = 0; b < BIN; b++) { let m = 0; for (let q = -1; q <= 1; q++) m = Math.max(m, arr[b + q] ?? 0); o2[b] = m; }
    const o3 = new Float64Array(BIN); for (let b = 0; b < BIN; b++) { let m = 0, n = 0; for (let q = -3; q <= 3; q++) { const v = o2[b + q]; if (v) { m += v; n++; } } o3[b] = n ? m / n : 0; }
    return o3;
  };
  const ea = env(T0.a), ef = env(T0.f), eb = env(T0.b);
  const czS = new Float64Array(BIN); for (let b = 0; b < BIN; b++) { let m = 0, n = 0; for (let q = -4; q <= 4; q++) { const v = T0.cz[b + q]; if (T0.n[b + q]) { m += v; n++; } } czS[b] = n ? m / n : 0; }
  const chestBin = Math.floor(((S.armpit - S.y0) / (S.y1 - S.y0)) * BIN);
  const lerpBin = (arr: Float64Array, y: number) => { const fb = Math.min(BIN - 1.001, Math.max(0, ((y - S.y0) / (S.y1 - S.y0)) * BIN - 0.5)), b = Math.floor(fb), t = fb - b; return arr[b] * (1 - t) + arr[b + 1] * t; };
  const hemLine = sh.torso?.hem ?? (S.crotch + 0.02);
  const knot = (t: number): [number, number] => {
    const K = sh.torso?.knots ?? [[0, 1.05, 1.05], [1, 1.05, 1.05]];
    if (t <= K[0][0]) return [K[0][1], K[0][2]];
    for (let q = 1; q < K.length; q++) if (t <= K[q][0]) { const u = (t - K[q - 1][0]) / (K[q][0] - K[q - 1][0]); return [K[q - 1][1] + (K[q][1] - K[q - 1][1]) * u, K[q - 1][2] + (K[q][2] - K[q - 1][2]) * u]; }
    const L2 = K[K.length - 1]; return [L2[1], L2[2]];
  };
  const sliceAt = (y: number) => {
    const box = sh.torso?.boxy ?? 0, cb = Math.min(BIN - 1, Math.max(0, chestBin));
    const t = (y - hemLine) / (S.armpit - hemLine);
    const [kx, kz] = knot(t);
    const a = Math.max(lerpBin(ea, y), box * ea[cb]) * kx, f = Math.max(lerpBin(ef, y), box * ef[cb]) * kz, bk = Math.max(lerpBin(eb, y), box * eb[cb]) * kz;
    return { a, f, bk, cz: lerpBin(czS, y) };
  };
  // A PIECE THAT HANGS (a tabard): one smooth surface round her, how far out it is by direction and height. It goes out where she does, and
  // under her bust, belly and seat it falls nearly straight, never in between her legs.
  const HA = 40, HB = 40, hy0 = Math.min(hemLine, S.crotch) - 0.06, hy1 = S.armpit + 0.1, hz = czS[chestBin] || 0;
  const hangR = sh.torso?.hang ? (() => {
    let R = new Float64Array(HA * HB); const at = (a: number, b: number) => b * HA + ((a % HA) + HA) % HA;
    for (let i = 0; i < o.n; i++) {
      let arm = 0; for (let q = 0; q < 4; q++) if ((rig.part[o.si[i * 4 + q]] ?? "").startsWith("arm")) arm += o.sw[i * 4 + q]; if (arm >= 0.3) continue;
      const x = o.pos[i * 3], z = o.pos[i * 3 + 2] - hz, b = Math.floor(((o.pos[i * 3 + 1] - hy0) / (hy1 - hy0)) * HB); if (b < 0 || b >= HB) continue;
      const k = at(Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * HA), b); R[k] = Math.max(R[k], Math.hypot(x, z));
    }
    for (let it = 0; it < 60; it++) { const N = R.slice(); let gap = false; for (let b = 0; b < HB; b++) for (let a = 0; a < HA; a++) if (!R[at(a, b)]) { const n = [R[at(a - 1, b)], R[at(a + 1, b)], b ? R[at(a, b - 1)] : 0, b + 1 < HB ? R[at(a, b + 1)] : 0].filter((v) => v); if (n.length) N[at(a, b)] = n.reduce((t, v) => t + v, 0) / n.length; else gap = true; } R = N; if (!gap) break; }
    const step = (hy1 - hy0) / HB; for (let b = HB - 2; b >= 0; b--) if (hy0 + b * step < S.armpit - 0.02) for (let a = 0; a < HA; a++) R[at(a, b)] = Math.max(R[at(a, b)], R[at(a, b + 1)] - 0.2 * step);
    for (let it = 0; it < 7; it++) { const N = R.slice(); for (let b = 0; b < HB; b++) for (let a = 0; a < HA; a++) { let t = 0, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const v = b + y; if (v < 0 || v >= HB) continue; const k = (2 - Math.abs(x)) * (2 - Math.abs(y)); t += R[at(a + x, v)] * k; w += k; } N[at(a, b)] = t / w; } R = N; }
    return (x: number, y: number, z: number) => { const f = ((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * HA - 0.5, a = Math.floor(f), u = f - a, g = Math.max(0, Math.min(HB - 1.001, ((y - hy0) / (hy1 - hy0)) * HB - 0.5)), b = Math.floor(g), v = g - b; return (R[at(a, b)] * (1 - u) + R[at(a + 1, b)] * u) * (1 - v) + (R[at(a, b + 1)] * (1 - u) + R[at(a + 1, b + 1)] * u) * v; };
  })() : null;
  // the middle of the leg ITSELF beside that line, slice by slice: behind the knee the whole leg lies in front of the line, so
  // the way across, taken from the line, sent the back of the knee to the front and the tube folded in (30 Dec 2026)
  const LS = 24, midOf = (A: readonly V3[], side: string) => {
    const at: number[][] = Array.from({ length: LS + 1 }, () => [1e9, -1e9, 1e9, -1e9]), H = A[0][1] - A[2][1] || 1;
    for (let i = 0; i < o.n; i++) {
      let w = 0; for (let q = 0; q < 4; q++) if ((rig.part[o.si[i * 4 + q]] ?? "").startsWith(side)) w += o.sw[i * 4 + q]; if (w <= 0.5) continue;
      const t = (A[0][1] - o.pos[i * 3 + 1]) / H, b0 = Math.round(t * LS), x = o.pos[i * 3] - (A[0][0] + (A[2][0] - A[0][0]) * t), z = o.pos[i * 3 + 2] - (A[0][2] + (A[2][2] - A[0][2]) * t);
      for (let b = Math.max(0, b0 - 1); b <= Math.min(LS, b0 + 1); b++) { const e = at[b]; e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); e[2] = Math.min(e[2], z); e[3] = Math.max(e[3], z); }
    }
    const mid = at.map((e) => (e[0] > e[1] ? null : [(e[0] + e[1]) / 2, (e[2] + e[3]) / 2])), even = mid.map((_, b) => { let x = 0, z = 0, n = 0; for (let k = -2; k <= 2; k++) { const v = mid[b + k]; if (v) { x += v[0]; z += v[1]; n++; } } return [n ? x / n : 0, n ? z / n : 0] as const; });
    return (t: number) => { const f = Math.max(0, Math.min(LS - 1e-6, t * LS)), b = Math.floor(f), k = f - b, w = ss(0.22, 0.42, t); /* (the top of the thigh stays on the line: there it runs into the seat) */ return [(even[b][0] + (even[b + 1][0] - even[b][0]) * k) * w, (even[b][1] + (even[b + 1][1] - even[b][1]) * k) * w] as const; };
  };
  const legMid = legLine ? [midOf(legL, "legL"), midOf(legR, "legR")] : null;
  for (let i = 0; i < o.n; i++) {
    p.x = o.rest[i * 3]; p.y = o.rest[i * 3 + 1]; p.z = o.rest[i * 3 + 2];
    let aL = 0, aR = 0, lL = 0, lR = 0;
    for (let q = 0; q < 4; q++) { const w = o.sw[i * 4 + q]; if (!w) continue; const pt = rig.part[o.si[i * 4 + q]] ?? "torso"; if (pt.startsWith("armL")) aL += w; else if (pt.startsWith("armR")) aR += w; else if (pt.startsWith("legL")) lL += w; else if (pt.startsWith("legR")) lR += w; }
    const base = [o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2]];
    const P0 = base.slice();
    let target: number[] | null = null, w = 0;
    // the torso: on the ray from the slice's centre, out to the ellipse
    let torsoT: number[] | null = null, wt = 0;
    const armW = Math.max(aL, aR);
    if (sh.torso && armW < 0.3) {
      const sl = sliceAt(p.y);
      const dx = base[0], dz = base[2] - sl.cz, bb = dz > 0 ? sl.f : sl.bk;
      const kk = 1 / (Math.hypot(dx / sl.a, dz / bb) || 1);
      torsoT = [dx * kk, base[1], sl.cz + dz * kk];
      // an outer garment never goes inside the body's own surface (what is under it must stay under it)
      if (sh.torso.hold && kk < 1) torsoT = base;
      wt = 1 - ss(S.armpit - 0.02, S.armpit + 0.07, p.y);
      if (hangR) { const z = base[2] - hz, r = Math.hypot(dx, z) || 1, k = hangR(dx, base[1], z) / r; torsoT = [dx * k, base[1], hz + z * k]; wt = 1 - ss(S.armpit, S.armpit + 0.09, p.y); }
    }
    if (legLine && Math.max(lL, lR) > 0.5) {
      const A = lL >= lR ? legL : legR, ki = A === legL ? 0 : 1;
      const L3 = onLine(A, base, legMid![ki]);
      // the leg is the garment's own tube (the body under it is cut away, so a muscle or the old shorts edge never shows)
      let R = legLine[ki](L3.u);
      const ease = sh.legs!.ease ?? 0, dn = ease ? (S.crotch + 0.02 - p.y) / ease : 1;
      if (dn < 1) {
        // (how far the seat is from the leg's own middle this way, where the leg begins; none of it between the legs)
        const sl = sliceAt(S.crotch + 0.02), inward = Math.max(0, -L3.r[0] * Math.sign(L3.c[0])); let lo = 0, hi = 0.4;
        for (let it = 0; it < 18; it++) { const m = (lo + hi) / 2, z = L3.c[2] + L3.r[2] * m - sl.cz; if (Math.hypot((L3.c[0] + L3.r[0] * m) / sl.a, z / (z > 0 ? sl.f : sl.bk)) < 1) lo = m; else hi = m; }
        R += Math.max(0, lo - R) * (1 - ss(0, 0.6, inward)) * Math.pow(1 - Math.max(0, dn), 1.25);
      }
      // never past the body's middle line (the two legs stay two legs)
      if (L3.r[0] * Math.sign(L3.c[0]) < -0.05) R = Math.min(R, (Math.abs(L3.c[0]) - 0.006) / Math.abs(L3.r[0]));
      const legT = [L3.c[0] + L3.r[0] * R, L3.c[1] + L3.r[1] * R, L3.c[2] + L3.r[2] * R];
      const wl = 1 - ss(S.crotch - 0.08, S.crotch + 0.02, p.y);
      target = torsoT ? legT.map((x, q) => torsoT![q] + (x - torsoT![q]) * wl) : legT;
      w = torsoT ? Math.max(wl, wt) : wl;
    } else if (armLine && armW >= 0.3) {
      const A = aL >= aR ? armL : armR, ki = A === armL ? 0 : 1;
      const L3 = onLine(A, base);
      const R = armLine[ki](L3.u);
      target = [L3.c[0] + L3.r[0] * R, L3.c[1] + L3.r[1] * R, L3.c[2] + L3.r[2] * R];
      w = ss(0.04, 0.16, L3.u) * ss(0.3, 0.55, armW);
    } else if (torsoT) { target = torsoT; w = wt; }
    if (target) for (let q = 0; q < 3; q++) o.pos[i * 3 + q] = P0[q] + (target[q] - P0[q]) * w;
    // a structured shoulder (a suit): the top of the shoulder lifted and squared out
    if (sh.torso?.pad && p.y > S.armpit && Math.abs(p.x) > 0.08) { const k2 = ss(S.armpit, S.armpit + 0.08, p.y) * ss(0.08, 0.2, Math.abs(p.x)); o.pos[i * 3] += Math.sign(p.x) * sh.torso.pad * k2; o.pos[i * 3 + 1] += sh.torso.pad * 0.5 * k2; }
  }
  if (sh.shoe === "flat") {
    // each shoe's footprint (its own points, per side): the sole is pressed flat and stands 4 mm proud of the upper
    // all round, a trainer's cupsole (a lip, never taller: his height stays the same)
    const box = [[1e9, -1e9, 1e9, -1e9], [1e9, -1e9, 1e9, -1e9]];
    for (let i = 0; i < o.n; i++) { const b = box[o.pos[i * 3] < 0 ? 0 : 1], x = o.pos[i * 3], z = o.pos[i * 3 + 2]; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); }
    for (let i = 0; i < o.n; i++) {
      const y = o.pos[i * 3 + 1];
      if (y >= 0.03) continue;
      o.pos[i * 3 + 1] = 0.002 + y * 0.1;
      const b = box[o.pos[i * 3] < 0 ? 0 : 1], cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2;
      const dx = (o.pos[i * 3] - cx) / ((b[1] - b[0]) / 2 || 1), dz = (o.pos[i * 3 + 2] - cz) / ((b[3] - b[2]) / 2 || 1), l = Math.hypot(dx, dz) || 1;
      const k = 0.004 * Math.min(1, l);
      o.pos[i * 3] += (dx / l) * k; o.pos[i * 3 + 2] += (dz / l) * k;
    }
  }
  else if (sh.shoe) for (let i = 0; i < o.n; i++) { const y = o.pos[i * 3 + 1]; if (y < 0.035) { o.pos[i * 3 + 1] = Math.max(0.002, (y - 0.0) * 0.4); const sx = Math.sign(o.pos[i * 3]); o.pos[i * 3] += sx * 0.004; } }
  o.faceNormals();
  o.relax(0, 0.5, 12);
}

/** A growing mesh: positions, normals, uv, skin, rest point, band fields; welded ids for edges. */
class Out {
  /** The bare body he is dressed on (addCollar: how thick the neck is where the collar stands). */
  skin?: { P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; idx: number[] };
  pos: number[] = []; nor: number[] = []; uv: number[] = []; si: number[] = []; sw: number[] = []; rest: number[] = []; band: number[] = []; lip: number[] = [];
  wid: string[] = []; ind: number[] = [];
  constructor(private T: Three) {}
  get n() { return this.pos.length / 3; }
  copy(P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, N: typeof P, UV: typeof P, SI: typeof P, SW: typeof P, R: typeof P, i: number, w: number) {
    this.pos.push(P.getX(i), P.getY(i), P.getZ(i)); this.nor.push(N.getX(i), N.getY(i), N.getZ(i));
    this.uv.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0);
    for (let k = 0; k < 4; k++) { this.si.push(SI.getComponent(i, k)); this.sw.push(SW.getComponent(i, k)); }
    this.rest.push(R.getX(i), R.getY(i), R.getZ(i)); this.lip.push(0);
    this.wid.push(`v${w}`);
    return this.n - 1;
  }
  lerp(P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, N: typeof P, UV: typeof P, SI: typeof P, SW: typeof P, R: typeof P, a: number, b: number, t: number, key: string) {
    const l = (A: typeof P, c: (i: number) => number[]) => { const x = c(a), y = c(b); return x.map((v, k) => v + (y[k] - v) * t); void A; };
    this.pos.push(...l(P, (i) => [P.getX(i), P.getY(i), P.getZ(i)]));
    this.nor.push(...l(N, (i) => [N.getX(i), N.getY(i), N.getZ(i)]));
    this.uv.push(...(UV ? l(UV, (i) => [UV.getX(i), UV.getY(i)]) : [0, 0]));
    this.rest.push(...l(R, (i) => [R.getX(i), R.getY(i), R.getZ(i)]));
    // skin: the two vertices' influences mixed, the four strongest kept, summing to one
    const inf = new Map<number, number>();
    for (let k = 0; k < 4; k++) {
      inf.set(SI.getComponent(a, k), (inf.get(SI.getComponent(a, k)) ?? 0) + SW.getComponent(a, k) * (1 - t));
      inf.set(SI.getComponent(b, k), (inf.get(SI.getComponent(b, k)) ?? 0) + SW.getComponent(b, k) * t);
    }
    const top = Array.from(inf.entries()).sort((x, y) => y[1] - x[1]).slice(0, 4);
    const s = top.reduce((q, e) => q + e[1], 0) || 1;
    for (let k = 0; k < 4; k++) { this.si.push(top[k]?.[0] ?? 0); this.sw.push((top[k]?.[1] ?? 0) / s); }
    this.lip.push(0);
    this.wid.push(`e${key}`);
    return this.n - 1;
  }
  tri(a: number, b: number, c: number) { this.ind.push(a, b, c); }
  dup(i: number) {
    const p3 = (arr: number[], k: number) => arr.push(...arr.slice(i * k, i * k + k));
    p3(this.pos, 3); p3(this.nor, 3); p3(this.uv, 2); p3(this.si, 4); p3(this.sw, 4); p3(this.rest, 3); p3(this.band, 4); this.lip.push(0); this.wid.push(`${this.wid[i]}'`);
    return this.n - 1;
  }
  /** Cloth bridges the body's small bumps (muscle, rib, the generated mesh's lumps): relax the shell's points and
   *  normals over their welded neighbours. Edges stay put so the cut line keeps its shape. */
  /** The bones each point follows, evened out along the cloth (a tabard hangs as one sheet: with each point on the leg or the hip right under it,
   *  it broke at her belly and tore between her legs when she stood on one hip). `only`: the points that change. */
  evenSkin(iters: number, only: (i: number) => boolean, /** and how much of a leg's swing the cloth takes, by its height over the hem (the rest stays with her hips) */ leg?: { is: (bone: number) => boolean; arm: (bone: number) => boolean; low: number; keep: (up: number) => number; top: number; bend: number }) {
    const at = new Map<string, number>(), id: number[] = []; for (let i = 0; i < this.n; i++) { let k = at.get(this.wid[i]); if (k === undefined) { k = at.size; at.set(this.wid[i], k); } id[i] = k; }
    const slot = new Map<number, number>(); for (const b of this.si) if (!slot.has(b)) slot.set(b, slot.size);
    const N = at.size, B = slot.size, bones = Array.from(slot.keys()), nb = Array.from({ length: N }, () => new Set<number>()), move = new Uint8Array(N); let W = new Float64Array(N * B);
    for (let t = 0; t < this.ind.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[this.ind[t + e]], b = id[this.ind[t + (e + 1) % 3]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
    for (let i = 0; i < this.n; i++) { const k = id[i]; for (let q = 0; q < B; q++) W[k * B + q] = 0; for (let q = 0; q < 4; q++) W[k * B + slot.get(this.si[i * 4 + q])!] += this.sw[i * 4 + q]; if (only(i)) move[k] = 1; }
    for (let it = 0; it < iters; it++) { const M = W.slice(); for (let k = 0; k < N; k++) if (move[k] && nb[k].size) for (let q = 0; q < B; q++) { let t = 0; nb[k].forEach((o) => { t += W[o * B + q]; }); M[k * B + q] = 0.4 * W[k * B + q] + 0.6 * (t / nb[k].size); } W = M; }
    if (leg) {
      const sum = new Float64Array(B); for (let i = 0; i < this.n; i++) if (this.pos[i * 3 + 1] < leg.low) for (let q = 0; q < B; q++) if (!leg.is(bones[q])) sum[q] += W[id[i] * B + q];
      const up = new Float64Array(N), hem = this.pos.reduce((t, v, i) => (i % 3 === 1 ? Math.min(t, v) : t), 9); for (let i = 0; i < this.n; i++) up[id[i]] = this.pos[i * 3 + 1] - hem;
      const hip = sum.indexOf(Math.max(...Array.from(sum)));
      for (let k = 0; k < N; k++) if (move[k]) for (let q = 0; q < B; q++) if (leg.is(bones[q])) { const w = W[k * B + q] * (1 - leg.keep(up[k])); W[k * B + q] -= w; W[k * B + hip] += w; }
    }
    if (leg) {
      // (her back and hip bones: by height alone, over a hand's breadth, so the cloth bends in one curve however fine the body is there)
      const H = 0.02, y = new Float64Array(N); for (let i = 0; i < this.n; i++) y[id[i]] = this.pos[i * 3 + 1];
      const y0 = y.reduce((a, b) => Math.min(a, b), 9), bins = Math.ceil((y.reduce((a, b) => Math.max(a, b), -9) - y0) / H) + 2, raw = new Float64Array(bins * B), all = new Float64Array(bins * B);
      for (let k = 0; k < N; k++) { let a = 0; for (let q = 0; q < B; q++) if (leg.arm(bones[q])) a += W[k * B + q]; if (a >= 0.3) continue; const b = Math.floor((y[k] - y0) / H); for (let q = 0; q < B; q++) if (!leg.is(bones[q])) raw[b * B + q] += W[k * B + q]; }
      for (let b = 0; b < bins; b++) { const S = raw.subarray(b * B, b * B + B).reduce((t, x) => t + x, 0) || 1; for (let q = 0; q < B; q++) raw[b * B + q] /= S; }
      for (let b = 0; b < bins; b++) for (let c = 0; c < bins; c++) { const g = Math.exp(-(((b - c) * H / leg.bend) ** 2) / 2); for (let q = 0; q < B; q++) all[b * B + q] += raw[c * B + q] * g; }
      for (let k = 0; k < N; k++) if (move[k]) {
        const f = Math.max(0, (y[k] - y0) / H - 0.5), b = Math.min(bins - 2, Math.floor(f)), u = f - b, m = 1 - ss(leg.top - 0.16, leg.top, y[k]); let own = 0, S = 0;
        const v = bones.map((bn, q) => { if (leg.is(bn)) return 0; own += W[k * B + q]; const x = all[b * B + q] * (1 - u) + all[(b + 1) * B + q] * u; S += x; return x; });
        for (let q = 0; q < B; q++) if (!leg.is(bones[q])) W[k * B + q] += (v[q] / (S || 1) * own - W[k * B + q]) * m;
      }
    }
    for (let i = 0; i < this.n; i++) if (move[id[i]]) {
      // (four bones at most: the fifth one's share comes off them all, so where one bone takes over from another there is no step)
      const all = bones.map((b, q) => [b, W[id[i] * B + q]]).sort((x, y) => y[1] - x[1]), cut = all[4]?.[1] ?? 0, best = all.slice(0, 4).map(([b, w]) => [b, w - cut]), S = best.reduce((t, x) => t + x[1], 0) || 1;
      for (let q = 0; q < 4; q++) { this.si[i * 4 + q] = best[q]?.[0] ?? 0; this.sw[i * 4 + q] = (best[q]?.[1] ?? 0) / S; }
    }
  }
  relax(iters: number, lambda: number, normalIters: number, only?: (i: number) => boolean, /** the points may slide too: a pleat pressed flat opens out only that way */ free = false) {
    // (flat number lists, not sets and strings: the same sums in the same order, several times quicker)
    const at = new Map<string, number>(), id = new Int32Array(this.n);
    for (let i = 0; i < this.n; i++) { let k = at.get(this.wid[i]); if (k === undefined) { k = at.size; at.set(this.wid[i], k); } id[i] = k; }
    const N = at.size, nb: number[][] = Array.from({ length: N }, () => []), cnt = new Map<number, number>();
    for (let t = 0; t < this.ind.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = id[this.ind[t + e]], b = id[this.ind[t + (e + 1) % 3]], k = a < b ? a * N + b : b * N + a, c = cnt.get(k);
      if (c === undefined) { nb[a].push(b); if (a !== b) nb[b].push(a); cnt.set(k, 1); } else cnt.set(k, c + 1);
    }
    const edge = new Uint8Array(N);
    cnt.forEach((c, k) => { if (c === 1) { edge[Math.floor(k / N)] = 1; edge[k % N] = 1; } });
    const from = new Int32Array(N + 1); for (let k = 0; k < N; k++) from[k + 1] = from[k] + nb[k].length;
    const to = new Int32Array(from[N]); for (let k = 0; k < N; k++) to.set(nb[k], from[k]);
    const P = new Float64Array(N * 3), Nn = new Float64Array(N * 3);
    for (let i = 0; i < this.n; i++) { const k = id[i] * 3; for (let c = 0; c < 3; c++) { P[k + c] = this.pos[i * 3 + c]; Nn[k + c] += this.nor[i * 3 + c]; } }
    // only: the points that may move (the sleeves' smoothing); the rest are held as they are
    const held = only ? new Uint8Array(N).fill(1) : null;
    if (held) for (let i = 0; i < this.n; i++) if (only!(i)) held[id[i]] = 0;
    const step = (A: Float64Array, B: Float64Array, lam: number, keepEdge: boolean, keep: Uint8Array | null) => {
      B.set(A);
      for (let k = 0; k < N; k++) {
        if ((keepEdge && edge[k]) || (keep && keep[k])) continue;
        let x = 0, y = 0, z = 0; const end = from[k + 1], n = end - from[k] || 1, q = k * 3;
        for (let j = from[k]; j < end; j++) { const o = to[j] * 3; x += A[o]; y += A[o + 1]; z += A[o + 2]; }
        B[q] = A[q] + lam * (x / n - A[q]); B[q + 1] = A[q + 1] + lam * (y / n - A[q + 1]); B[q + 2] = A[q + 2] + lam * (z / n - A[q + 2]);
      }
      return B;
    };
    const run = (first: Float64Array, times: number, lam: number, keepEdge: boolean, keep: Uint8Array | null) => { let A = first, B = new Float64Array(N * 3), C = new Float64Array(N * 3); for (let i = 0; i < times; i++) { A = step(A, B, lam, keepEdge, keep); const x = B; B = C; C = x; } return A; };
    const Q = run(P, iters, lambda, true, held), M = run(Nn, normalIters, 0.7, false, null);
    for (let i = 0; i < this.n; i++) {
      const k = id[i];
      if (held && held[k]) continue;
      const l = Math.hypot(M[k * 3], M[k * 3 + 1], M[k * 3 + 2]) || 1;
      // the relaxed point moves only along the normal (in or out): a sideways slide would drag the trim lines and
      // decals, which are drawn from each vertex's own rest point, into zigzags
      const n0 = [M[k * 3] / l, M[k * 3 + 1] / l, M[k * 3 + 2] / l];
      const d = (Q[k * 3] - P[k * 3]) * n0[0] + (Q[k * 3 + 1] - P[k * 3 + 1]) * n0[1] + (Q[k * 3 + 2] - P[k * 3 + 2]) * n0[2];
      if (free) { for (let c = 0; c < 3; c++) { this.pos[i * 3 + c] = Q[k * 3 + c]; this.nor[i * 3 + c] = n0[c]; } continue; }
      const dd = Math.max(0, d);           // only ever outwards: cloth bridges hollows, never sinks into the body
      for (let c = 0; c < 3; c++) { this.pos[i * 3 + c] = P[k * 3 + c] + n0[c] * dd; this.nor[i * 3 + c] = n0[c]; }
    }
  }
  /** Normals from the faces (after re-shaping), averaged over welded points. */
  faceNormals() {
    const acc = new Map<string, number[]>();
    for (let t = 0; t < this.ind.length; t += 3) {
      const a = this.ind[t], b = this.ind[t + 1], c = this.ind[t + 2];
      const ux = this.pos[b * 3] - this.pos[a * 3], uy = this.pos[b * 3 + 1] - this.pos[a * 3 + 1], uz = this.pos[b * 3 + 2] - this.pos[a * 3 + 2];
      const vx = this.pos[c * 3] - this.pos[a * 3], vy = this.pos[c * 3 + 1] - this.pos[a * 3 + 1], vz = this.pos[c * 3 + 2] - this.pos[a * 3 + 2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const v of [a, b, c]) { const k = this.wid[v]; const q = acc.get(k) ?? [0, 0, 0]; q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; acc.set(k, q); }
    }
    for (let i = 0; i < this.n; i++) {
      const q = acc.get(this.wid[i]); if (!q) continue;
      let l = Math.hypot(q[0], q[1], q[2]) || 1;
      // keep the file's facing (outwards): flip if the faces wind the other way
      if (q[0] * this.nor[i * 3] + q[1] * this.nor[i * 3 + 1] + q[2] * this.nor[i * 3 + 2] < 0) l = -l;
      this.nor[i * 3] = q[0] / l; this.nor[i * 3 + 1] = q[1] / l; this.nor[i * 3 + 2] = q[2] / l;
    }
  }
  /** Points of one place move with one set of bones (split by the file's picture seams they had two, and the seam opened in a row of pale dots as an arm moved). */
  oneSkin() {
    const first = new Map<string, number>();
    for (let i = 0; i < this.n; i++) { const f = first.get(this.wid[i]); if (f === undefined) { first.set(this.wid[i], i); continue; } for (let q = 0; q < 4; q++) { this.si[i * 4 + q] = this.si[f * 4 + q]; this.sw[i * 4 + q] = this.sw[f * 4 + q]; } }
  }
  /** A sleeve's end moves as one ring (its points followed the arm, the shoulder and the chest by turns: the ring came apart behind the arm into two edges). */
  cuffs(ring: [number, number][]) {
    for (const side of [1, -1]) {
      const at = new Set<number>(); for (const e of ring) for (const v of e) if (Math.abs(this.band[v * 4 + 1]) < 0.004 && Math.sign(this.pos[v * 3]) === side) at.add(v);
      if (at.size < 8) continue;
      // (and it lies in one flat plane: a point left where three edges met made a notch in the cuff)
      const c = [0, 0, 0], nn = [0, 0, 0]; at.forEach((v) => { for (let k = 0; k < 3; k++) c[k] += this.pos[v * 3 + k] / at.size; });
      for (const [a, b] of ring) if (at.has(a) && at.has(b)) { const A = [0, 1, 2].map((k) => this.pos[a * 3 + k] - c[k]), B = [0, 1, 2].map((k) => this.pos[b * 3 + k] - c[k]); for (let k = 0; k < 3; k++) nn[k] += A[(k + 1) % 3] * B[(k + 2) % 3] - A[(k + 2) % 3] * B[(k + 1) % 3]; }
      const nl = Math.hypot(nn[0], nn[1], nn[2]);
      // (an armhole is no ring to flatten: pulled part of the way, a tabard's came out in nicks)
      let off = 0; at.forEach((v) => { let d = 0; for (let k = 0; k < 3; k++) d += (this.pos[v * 3 + k] - c[k]) * nn[k] / (nl || 1); off = Math.max(off, Math.abs(d)); });
      if (nl > 1e-6 && off < 0.012) at.forEach((v) => { let d = 0; for (let k = 0; k < 3; k++) d += (this.pos[v * 3 + k] - c[k]) * nn[k] / nl; d = Math.max(-0.012, Math.min(0.012, d)); for (let k = 0; k < 3; k++) this.pos[v * 3 + k] -= nn[k] / nl * d; });
      const m = new Map<number, number>(); at.forEach((v) => { for (let q = 0; q < 4; q++) { const w = this.sw[v * 4 + q]; if (w) m.set(this.si[v * 4 + q], (m.get(this.si[v * 4 + q]) ?? 0) + w); } });
      const top = Array.from(m).sort((a, b) => b[1] - a[1]).slice(0, 2), t = top.reduce((a, [, w]) => a + w, 0) || 1, P = Array.from(at, (v) => [this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]]);
      for (let i = 0; i < this.n0; i++) {
        if (Math.sign(this.pos[i * 3]) !== side || this.band[i * 4 + 1] < -0.12) continue;
        let d = 9; for (const q of P) d = Math.min(d, Math.hypot(q[0] - this.pos[i * 3], q[1] - this.pos[i * 3 + 1], q[2] - this.pos[i * 3 + 2]));
        const k = 1 - ss(0.012, 0.075, d); if (k <= 0) continue;
        const w = new Map<number, number>(); for (let q = 0; q < 4; q++) { const v = this.sw[i * 4 + q]; if (v) w.set(this.si[i * 4 + q], (w.get(this.si[i * 4 + q]) ?? 0) + v * (1 - k)); } for (const [b, v] of top) w.set(b, (w.get(b) ?? 0) + (v / t) * k);
        const best = Array.from(w).sort((a, b) => b[1] - a[1]).slice(0, 4), S = best.reduce((a, [, v]) => a + v, 0) || 1;
        for (let q = 0; q < 4; q++) { this.si[i * 4 + q] = best[q]?.[0] ?? 0; this.sw[i * 4 + q] = (best[q]?.[1] ?? 0) / S; }
      }
    }
  }
  level = false;
  /** A trouser leg's end is one level ring (it was cut across her file's own triangles and came out in steps of up to 12 mm); the cloth just above it goes with it. */
  ankles(ring?: [number, number][]) {
    for (const side of [1, -1]) {
      const at = new Set<number>(), all = ring ? ring.flat() : Array.from({ length: this.n }, (_, i) => i); for (const v of all) if (Math.abs(this.band[v * 4 + 3]) < (ring ? 0.025 : 0.004) && this.pos[v * 3 + 1] < 0.3 && this.pos[v * 3 + 1] > 0.04 && Math.sign(this.pos[v * 3]) === side) at.add(v);
      if (at.size < 8) continue;
      let y = 0; at.forEach((v) => { y += this.pos[v * 3 + 1] / at.size; });
      const R = Array.from(at, (v) => [this.pos[v * 3], this.pos[v * 3 + 1], this.pos[v * 3 + 2]]);
      for (let i = 0; i < this.n; i++) {
        if (Math.sign(this.pos[i * 3]) !== side || this.pos[i * 3 + 1] > y + 0.08) continue;
        if (at.has(i)) { this.pos[i * 3 + 1] = y; if (ring) this.band[i * 4 + 3] = 0; continue; }
        let d = 9, by = y; for (const q of R) { const e = Math.hypot(q[0] - this.pos[i * 3], q[2] - this.pos[i * 3 + 2]); if (e < d) { d = e; by = q[1]; } }
        this.pos[i * 3 + 1] = Math.max(y + 0.001, this.pos[i * 3 + 1] + (y - by) * (1 - ss(0.01, 0.06, Math.abs(this.pos[i * 3 + 1] - by))));
      }
      if (!ring) continue;
      // (and it is round: the leg's last 8 cm run from its own soft outline up there to one at the hem; a spur stood out on her inner ankle)
      const line = (from: number, to: number) => {
        const Q: number[][] = []; for (let i = 0; i < this.n; i++) if (Math.sign(this.pos[i * 3]) === side && this.pos[i * 3 + 1] >= from && this.pos[i * 3 + 1] <= to) Q.push([this.pos[i * 3], this.pos[i * 3 + 2]]);
        if (Q.length < 8) return null; const lo = [0, 1].map((k) => Math.min(...Q.map((q) => q[k]))), hi = [0, 1].map((k) => Math.max(...Q.map((q) => q[k]))), c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], N = 24, r = new Array<number>(N).fill(0), m = new Array<number>(N).fill(0);
        for (const q of Q) { const b = Math.floor(((Math.atan2(q[0] - c[0], q[1] - c[1]) + Math.PI) / (2 * Math.PI)) * N) % N; r[b] += Math.hypot(q[0] - c[0], q[1] - c[1]); m[b]++; }
        const known = r.map((v, b) => (m[b] ? v / m[b] : 0)), some = known.filter((v) => v), mean = some.reduce((t, v) => t + v, 0) / some.length, co = [1, 2].map((h) => { let A = 0, B = 0; known.forEach((v, b) => { const t = ((b + 0.5) / N) * 2 * Math.PI, d = (v || mean) - mean; A += d * Math.cos(h * t); B += d * Math.sin(h * t); }); return [(A * 2) / N, (B * 2) / N]; });
        return { c, r: (x: number, z: number) => { const t = Math.atan2(x - c[0], z - c[1]) + Math.PI; return mean + co.reduce((v, [A, B], h) => v + A * Math.cos((h + 1) * t) + B * Math.sin((h + 1) * t), 0); } };
      };
      // (and it hangs from the shin: part of the hem moved with the foot, and was pulled out in a spur as she stood)
      const m = new Map<number, number>(); for (let i = 0; i < this.n; i++) if (Math.sign(this.pos[i * 3]) === side && this.pos[i * 3 + 1] > y + 0.08 && this.pos[i * 3 + 1] < y + 0.16) for (let q = 0; q < 4; q++) m.set(this.si[i * 4 + q], (m.get(this.si[i * 4 + q]) ?? 0) + this.sw[i * 4 + q]);
      const shin = Array.from(m).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (shin !== undefined) for (let i = 0; i < this.n; i++) {
        const k = 1 - ss(0.07, 0.13, this.pos[i * 3 + 1] - y); if (Math.sign(this.pos[i * 3]) !== side || k <= 0) continue;
        const w = new Map<number, number>([[shin, k]]); for (let q = 0; q < 4; q++) { const v = this.sw[i * 4 + q] * (1 - k); if (v) w.set(this.si[i * 4 + q], (w.get(this.si[i * 4 + q]) ?? 0) + v); }
        const best = Array.from(w).sort((a, b) => b[1] - a[1]).slice(0, 4), S = best.reduce((t, [, v]) => t + v, 0) || 1; for (let q = 0; q < 4; q++) { this.si[i * 4 + q] = best[q]?.[0] ?? 0; this.sw[i * 4 + q] = (best[q]?.[1] ?? 0) / S; }
      }
      const low = line(y - 0.001, y + 0.012), high = line(y + 0.07, y + 0.11); if (!low || !high) continue;
      for (let i = 0; i < this.n; i++) {
        const u = (this.pos[i * 3 + 1] - y) / 0.09; if (Math.sign(this.pos[i * 3]) !== side || u < -0.01 || u > 1) continue;
        const x = this.pos[i * 3], z = this.pos[i * 3 + 2], c = [0, 1].map((k) => low.c[k] + (high.c[k] - low.c[k]) * u), a = [x - c[0], z - c[1]], own = Math.hypot(a[0], a[1]) || 1, want = low.r(low.c[0] + a[0], low.c[1] + a[1]) * (1 - u) + high.r(high.c[0] + a[0], high.c[1] + a[1]) * u, k = 1 - ss(0.45, 1, u);
        for (const q of [0, 1]) this.pos[i * 3 + q * 2] += (a[q] / own) * (want - own) * k;
      }
    }
  }
  smoothNormals() {
    const acc = new Map<string, number[]>();
    for (let i = 0; i < this.n; i++) { const a = acc.get(this.wid[i]) ?? [0, 0, 0]; a[0] += this.nor[i * 3]; a[1] += this.nor[i * 3 + 1]; a[2] += this.nor[i * 3 + 2]; acc.set(this.wid[i], a); }
    for (let i = 0; i < this.n; i++) { const a = acc.get(this.wid[i])!; const l = Math.hypot(a[0], a[1], a[2]) || 1; this.nor[i * 3] = a[0] / l; this.nor[i * 3 + 1] = a[1] / l; this.nor[i * 3 + 2] = a[2] / l; }
  }
  /** Push off the skin; a thickness lip down to the skin at every open edge; a collar piece on the neck edge loop. */
  shell(off: number, lip: number, collar?: { kind?: CollarKind; h: number; out: number; fold?: number; tuck?: boolean; neck: V3 }, innerLegs?: { k: number; belowY: number }, smooth = 10) {
    const n0 = this.n;
    this.n0 = n0;
    // (a leg's inner side, facing the other leg, closer to the skin: GarmentSpec.innerLegs)
    const offAt = (i: number) => {
      if (!innerLegs || this.pos[i * 3 + 1] > innerLegs.belowY) return off;
      const inward = Math.max(0, -Math.sign(this.pos[i * 3]) * this.nor[i * 3]);
      return off * (1 - innerLegs.k * Math.min(1, inward * 1.4));
    };
    const offs = Array.from({ length: n0 }, (_, i) => offAt(i));
    for (let i = 0; i < n0; i++) for (let k = 0; k < 3; k++) this.pos[i * 3 + k] += this.nor[i * 3 + k] * offs[i];
    // open edges: an edge used once (on welded ids)
    const count = new Map<string, number>(), dir = new Map<string, [number, number]>();
    for (let t = 0; t < this.ind.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = this.ind[t + e], b = this.ind[t + (e + 1) % 3];
      const ka = this.wid[a], kb = this.wid[b];
      const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      count.set(key, (count.get(key) ?? 0) + 1); dir.set(key, [a, b]);
    }
    const ring: [number, number][] = [];
    count.forEach((c, k) => { if (c === 1) ring.push(dir.get(k)!); });
    // an open edge (a lapel's V, a cuff, a hem) runs in one even line, not along the zigzag of the body's triangles
    { const ad = new Map<string, Set<string>>(), at = new Map<string, number[]>();
      for (const [a, b] of ring) { const ka = this.wid[a], kb = this.wid[b]; for (const [u, v, i] of [[ka, kb, a], [kb, ka, b]] as const) { if (!ad.has(u)) { ad.set(u, new Set()); at.set(u, [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]]); } ad.get(u)!.add(v); } }
      const was = new Map(Array.from(at, ([k, v]) => [k, v.slice()]));
      for (let it = 0; it < smooth; it++) { const nx = new Map<string, number[]>(); at.forEach((p0, k) => { const nb = Array.from(ad.get(k)!); if (nb.length !== 2) { nx.set(k, smooth > 10 && nb.length > 2 ? p0.map((v, q) => v * 0.5 + nb.reduce((t, n) => t + at.get(n)![q], 0) * (0.5 / nb.length)) : p0); return; } const A = at.get(nb[0])!, B = at.get(nb[1])!; nx.set(k, p0.map((v, q) => v * 0.5 + (A[q] + B[q]) * 0.25)); }); nx.forEach((v, k) => at.set(k, v)); }
      for (let i = 0; i < n0; i++) { const q = at.get(this.wid[i]); if (!q) continue; const w = was.get(this.wid[i])!; if (Math.hypot(q[0] - w[0], q[1] - w[1], q[2] - w[2]) < (smooth > 10 ? 0.05 : 0.02)) for (let k = 0; k < 3; k++) this.pos[i * 3 + k] += q[k] - w[k]; } }
    this.cuffs(ring); if (this.level) this.ankles(ring);
    const neckEdge = ring.filter(([a, b]) => Math.abs(this.band[a * 4]) < 0.004 && Math.abs(this.band[b * 4]) < 0.004);
    // A TRIM IS AS WIDE AS IT SAYS (30 Dec 2026): how far each point is from the finished edge, measured, not taken from the formula the edge
    // was cut with (the edge has been smoothed since, and the formula runs unevenly over a shoulder or a bust: ragged white bands)
    { const FAR = 0.06, CELL = 0.06, cell = (x: number, y: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
      for (let ch = 0; ch < 4; ch++) {
        const segs = ring.filter(([a, b]) => Math.abs(this.band[a * 4 + ch]) < 0.004 && Math.abs(this.band[b * 4 + ch]) < 0.004); if (!segs.length) continue;
        const grid = new Map<string, number[]>(); segs.forEach(([a], i) => { for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const k = cell(this.pos[a * 3] + x * CELL, this.pos[a * 3 + 1] + y * CELL, this.pos[a * 3 + 2] + z * CELL); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); } });
        for (let i = 0; i < n0; i++) {
          const px = this.pos[i * 3], py = this.pos[i * 3 + 1], pz = this.pos[i * 3 + 2]; let d2 = FAR * FAR;
          for (const q of grid.get(cell(px, py, pz)) ?? []) {
            const a = segs[q][0] * 3, b = segs[q][1] * 3, dx = this.pos[b] - this.pos[a], dy = this.pos[b + 1] - this.pos[a + 1], dz = this.pos[b + 2] - this.pos[a + 2], t = Math.max(0, Math.min(1, ((px - this.pos[a]) * dx + (py - this.pos[a + 1]) * dy + (pz - this.pos[a + 2]) * dz) / (dx * dx + dy * dy + dz * dz || 1e-9)));
            d2 = Math.min(d2, (px - this.pos[a] - dx * t) ** 2 + (py - this.pos[a + 1] - dy * t) ** 2 + (pz - this.pos[a + 2] - dz * t) ** 2);
          }
          const d = Math.sqrt(d2); if (d < FAR) this.band[i * 4 + ch] = -d; else if (this.band[i * 4 + ch] > -FAR) this.band[i * 4 + ch] = -FAR;
        }
      } }
    // which way is off the edge (out of the cloth, along its surface), shared by the points of the edge: the lip under a sleeve's end or a hem
    // goes straight in to the skin, never past the edge (it hung below it as a second white band, and as a smear on the arm)
    const offEdge = new Map<string, number[]>();
    { const opp = new Map<string, number>(); for (let t = 0; t < this.ind.length; t += 3) for (let e = 0; e < 3; e++) opp.set(`${this.ind[t + e]}|${this.ind[t + (e + 1) % 3]}`, this.ind[t + (e + 2) % 3]);
      const nb2 = new Map<string, Set<string>>();
      for (const [a, b] of ring) {
        const c = opp.get(`${a}|${b}`); if (c === undefined) continue;
        const A = [0, 1, 2].map((k) => this.pos[a * 3 + k]), B = [0, 1, 2].map((k) => this.pos[b * 3 + k]), D = [0, 1, 2].map((k) => B[k] - A[k]), M = [0, 1, 2].map((k) => (A[k] + B[k]) / 2 - this.pos[c * 3 + k]), L2 = D[0] ** 2 + D[1] ** 2 + D[2] ** 2 || 1, u = (M[0] * D[0] + M[1] * D[1] + M[2] * D[2]) / L2;
        const w = M.map((v, k) => v - D[k] * u), l = Math.hypot(w[0], w[1], w[2]) || 1;
        for (const [v, o] of [[a, b], [b, a]]) { const q = offEdge.get(this.wid[v]) ?? [0, 0, 0]; for (let k = 0; k < 3; k++) q[k] += w[k] / l; offEdge.set(this.wid[v], q); (nb2.get(this.wid[v]) ?? nb2.set(this.wid[v], new Set()).get(this.wid[v])!).add(this.wid[o]); }
      }
      for (let it = 0; it < 6; it++) { const was = new Map(Array.from(offEdge, ([k, v]) => [k, v.slice()])); offEdge.forEach((v, k) => { nb2.get(k)?.forEach((o) => { const q = was.get(o); if (q) for (let j = 0; j < 3; j++) v[j] += q[j] * 0.5; }); const l = Math.hypot(v[0], v[1], v[2]) || 1; for (let j = 0; j < 3; j++) v[j] /= l; }); } }
    const inner = new Map<number, number>();
    for (const [a, b] of ring) {
      for (const v of [a, b]) if (!inner.has(v)) {
        const d = this.dup(v), len = (v < n0 ? offs[v] : off) + lip + 0.003, w = [0, 1, 2].map((k) => -this.nor[v * 3 + k] * len), e = offEdge.get(this.wid[v]);
        if (e) { const over = w[0] * e[0] + w[1] * e[1] + w[2] * e[2] + 0.0015; if (over > 0) for (let k = 0; k < 3; k++) w[k] -= e[k] * over; }
        for (let k = 0; k < 3; k++) this.pos[d * 3 + k] += w[k];
        this.lip[d] = 1; this.lip[v] = Math.max(this.lip[v], 0.5);
        inner.set(v, d);
      }
      this.ind.push(a, inner.get(a)!, b, b, inner.get(a)!, inner.get(b)!);
    }
    if (collar) this.addCollar(neckEdge, collar, inner);
  }
  n0 = 0;
  /** The collar as its own piece: the neck edge walked into one ordered loop, resampled evenly and smoothed (so its
   *  width and height are even whatever the triangles did), then a profile swept along it. Skinned like the nearest edge point. */
  addCollar(edges: [number, number][], c: { kind?: CollarKind; h: number; out: number; fold?: number; tuck?: boolean; neck: V3 }, inner?: Map<number, number>) {
    if (edges.length < 4) return;
    const adj = new Map<string, Set<string>>(), rep = new Map<string, number>();
    for (const [a, b] of edges) {
      const ka = this.wid[a], kb = this.wid[b];
      if (!adj.has(ka)) adj.set(ka, new Set()); if (!adj.has(kb)) adj.set(kb, new Set());
      adj.get(ka)!.add(kb); adj.get(kb)!.add(ka); rep.set(ka, a); rep.set(kb, b);
    }
    // walk the longest path from the back of the neck (lowest z) both ways
    let start = Array.from(rep.keys())[0];
    for (const k of Array.from(rep.keys())) if (this.pos[rep.get(k)! * 3 + 2] < this.pos[rep.get(start)! * 3 + 2]) start = k;
    const walk = (from: string, not: Set<string>) => { const out: string[] = []; let cur: string | undefined = from; while (cur) { out.push(cur); not.add(cur); cur = Array.from(adj.get(cur) ?? []).find((n) => !not.has(n)); } return out; };
    const seen = new Set<string>([start]);
    const nb = Array.from(adj.get(start) ?? []);
    // (round a whole ring the first walk comes back to the start's other neighbour: walked twice, the ring never closed and stood open at the back)
    const left = nb[0] ? walk(nb[0], seen) : [], right = nb[1] && !seen.has(nb[1]) ? walk(nb[1], seen) : [];
    const chain = [...left.reverse(), start, ...right].map((k) => rep.get(k)!);
    let closed = chain.length > 6 && (adj.get(this.wid[chain[0]])?.has(this.wid[chain[chain.length - 1]]) ?? false);
    // resample by arc length, then smooth (the cut edge zigzags a little across triangles)
    const P = chain.map((i) => [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]]);
    if (closed) { P.push(P[0]); chain.push(chain[0]); }
    const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    const N = Math.max(12, Math.round(L[L.length - 1] / 0.006));
    let S: { p: number[]; src: number; k?: number }[] = [];
    let ringSkin: [number, number][][] | null = null;
    const pushed: number[] = [];   // (how far the ring was moved out to clear a thick neck, by angle)
    const skinAs = (i: number, k: number) => { ringSkin?.[k]?.forEach(([b, w], q) => { this.si[i * 4 + q] = b; this.sw[i * 4 + q] = w; }); };
    for (let k = 0; k <= N; k++) {
      const t = (L[L.length - 1] * k) / N; let i = 1; while (i < L.length - 1 && L[i] < t) i++;
      const u = (t - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
      S.push({ p: [0, 1, 2].map((q) => P[i - 1][q] + (P[i][q] - P[i - 1][q]) * u), src: u < 0.5 ? chain[i - 1] : chain[i] });
    }
    for (let it = 0; it < 4; it++) S = S.map((s, k) => {
      const a = S[k - 1] ?? (closed ? S[S.length - 2] : s), b = S[k + 1] ?? (closed ? S[1] : s);
      return { p: s.p.map((v, q) => v * 0.5 + (a.p[q] + b.p[q]) * 0.25), src: s.src };
    });
    const kind = c.kind ?? "crew";
    const C = c.neck;
    // A COAT'S EDGE IS ONE LINE (30 Dec 2026: teeth down both lapels): the line is smoothed over some 7 cm and the coat's own cut edge, with
    // its lip, is put on it (the foot of the V keeps its place)
    if (kind === "lapel") {
      const foot = Math.min(...S.map((s) => s.p[1]));
      for (let it = 0; it < 45; it++) S = S.map((s, k) => {
        const a = S[k - 1] ?? (closed ? S[S.length - 2] : s), b = S[k + 1] ?? (closed ? S[1] : s), g = Math.min(1, Math.max(0, (s.p[1] - foot - 0.005) / 0.03)) * 0.5;
        return { p: s.p.map((v, q) => v * (1 - g) + (a.p[q] + b.p[q]) * 0.5 * g), src: s.src };
      });
      const names = new Set<string>(), by = new Map<string, number[]>(); for (const [a, b] of edges) { names.add(this.wid[a]); names.add(this.wid[b]); }
      for (let i = 0; i < this.n0; i++) if (names.has(this.wid[i])) {
        let d = by.get(this.wid[i]);
        if (!d) {
          const p = [this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]]; let bd = 9; d = [0, 0, 0];
          for (let k = 0; k + 1 < S.length; k++) { const A = S[k].p, B = S[k + 1].p, D = B.map((v, q) => v - A[q]), L2 = D[0] ** 2 + D[1] ** 2 + D[2] ** 2 || 1e-9, t = Math.max(0, Math.min(1, D.reduce((m, v, q) => m + v * (p[q] - A[q]), 0) / L2)), to = A.map((v, q) => v + D[q] * t - p[q]), l = Math.hypot(to[0], to[1], to[2]); if (l < bd) { bd = l; d = to; } }
          if (bd > 0.03) d = [0, 0, 0];
          by.set(this.wid[i], d);
        }
        const lip = inner?.get(i); for (let q = 0; q < 3; q++) { this.pos[i * 3 + q] += d[q]; if (lip !== undefined) this.pos[lip * 3 + q] += d[q]; }
      }
    }
    // how far the bare body reaches from the middle of the neck, by angle (96) and height (5 mm rows, 6 cm either side of the neck's own height)
    let neckAt: ((k: number, y: number) => number) | null = null;
    if (this.skin && (kind === "shirt" || kind === "polo" || kind === "lapel")) {
      const { P: BP, idx } = this.skin, ROW = 24, far = new Float32Array(96 * ROW), v = [0, 1, 2].map(() => [0, 0, 0]);
      for (let i = 0; i < idx.length; i += 3) {
        let near = true;
        for (let q = 0; q < 3; q++) { const n = idx[i + q]; v[q][0] = BP.getX(n) - C[0]; v[q][1] = BP.getY(n) - C[1]; v[q][2] = BP.getZ(n) - C[2]; if (Math.abs(v[q][1]) > 0.09 || Math.abs(v[q][0]) > 0.11) near = false; }
        if (!near) continue;
        for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) {
          const p = [0, 1, 2].map((q) => (v[0][q] * a + v[1][q] * b + v[2][q] * (6 - a - b)) / 6), k = Math.min(95, Math.floor(((Math.atan2(p[0], p[2]) + Math.PI) / (2 * Math.PI)) * 96)), y = Math.floor((p[1] + 0.06) / 0.005);
          if (y >= 0 && y < ROW) far[k * ROW + y] = Math.max(far[k * ROW + y], Math.hypot(p[0], p[2]));
        }
      }
      neckAt = (k, y) => { const q = Math.floor((y - C[1] + 0.06) / 0.005); let m = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (q + b >= 0 && q + b < ROW) m = Math.max(m, far[((k + a + 96) % 96) * ROW + q + b]); return m; };
    }
    // a coat's collar goes outside a thick neck and the shirt collar on it, as far as the shirt's own had to
    if (kind === "lapel" && neckAt) {
      const ang = (x: number, z: number) => Math.min(95, Math.floor(((Math.atan2(x - C[0], z - C[2]) + Math.PI) / (2 * Math.PI)) * 96)), need = new Array<number>(96).fill(0);
      for (const s of S) { const k = ang(s.p[0], s.p[2]), side = Math.max(0, Math.min(1, (C[2] + 0.055 - s.p[2]) / 0.03)); let m = 0; for (let t = 0; t <= 4; t++) m = Math.max(m, neckAt(k, s.p[1] + (c.h * t) / 4)); need[k] = Math.max(need[k], Math.min(0.014, m + 0.011 - Math.hypot(s.p[0] - C[0], s.p[2] - C[2])) * side); }
      const wide = need.map((_, k) => { let m = 0; for (let q = -4; q <= 4; q++) m = Math.max(m, need[(k + q + 96) % 96]); return m; }), out = wide.map((_, k) => { let m = 0; for (let q = -4; q <= 4; q++) m += wide[(k + q + 96) % 96] / 9; return m; });
      const shift = (p: number[] | null, i: number) => { const x = p ? p[0] : this.pos[i], z = p ? p[2] : this.pos[i + 2], l = Math.hypot(x - C[0], z - C[2]) || 1, o = out[ang(x, z)]; const dx = ((x - C[0]) / l) * o, dz = ((z - C[2]) / l) * o; if (p) { p[0] += dx; p[2] += dz; } else { this.pos[i] += dx; this.pos[i + 2] += dz; } };
      if (out.some((o) => o > 0.0005)) {
        const done = new Set<number>(), names = new Set<string>(); for (const [a, b] of edges) { names.add(this.wid[a]); names.add(this.wid[b]); }
        for (let i = 0; i < this.wid.length; i++) if (names.has(this.wid[i])) { if (!done.has(i)) { done.add(i); shift(null, i * 3); } const lip = inner?.get(i); if (lip !== undefined && !done.has(lip)) { done.add(lip); shift(null, lip * 3); } }
        for (const s of S) shift(s.p, 0);
      }
    }
    // ROUND THE NECK BY ANGLE (round 3): on a lumpy head file the neck edge is several pieces (the walk above stops at
    // the first fork), so the collar came out in strips with the neck showing between them. A collar that goes all
    // the way round is laid by angle instead: every edge point binned by its angle round the neck, each bin's mean,
    // empty bins filled from their neighbours, smoothed round the ring. Shirt, polo and (25 Dec 2026: its edge was
    // torn on every head) the kit's crew collar, and the hood; the lapel (open at the V) keeps the walk.
    if (kind === "shirt" || kind === "polo" || kind === "crew" || kind === "hood") {
      const NB = 96, bins: { p: number[]; n: number; src: number; d: number }[] = Array.from({ length: NB }, () => ({ p: [0, 0, 0], n: 0, src: -1, d: 1e9 }));
      const all = new Set<number>(); for (const [a, b] of edges) { all.add(a); all.add(b); }
      for (const i of Array.from(all)) {
        const x = this.pos[i * 3], y = this.pos[i * 3 + 1], z = this.pos[i * 3 + 2];
        const k = Math.min(NB - 1, Math.floor(((Math.atan2(x - C[0], z - C[2]) + Math.PI) / (2 * Math.PI)) * NB));
        const B = bins[k]; B.p[0] += x; B.p[1] += y; B.p[2] += z; B.n++;
        const dd = Math.abs(y - B.p[1] / B.n); if (dd < B.d) { B.d = dd; B.src = i; }
      }
      const filled = bins.filter((b) => b.n).length;
      if (filled >= NB * 0.5) {
        let P2 = bins.map((b) => (b.n ? b.p.map((v) => v / b.n) : null));
        const src = bins.map((b) => b.src);
        for (let k = 0; k < NB; k++) if (!P2[k]) {
          let a = k, b = k; while (!P2[(a + NB) % NB]) a--; while (!P2[b % NB]) b++;
          const A2 = P2[(a + NB) % NB]!, B2 = P2[b % NB]!, t = (k - a) / (b - a);
          P2[k] = A2.map((v, q) => v + (B2[q] - v) * t); src[k] = src[(a + NB) % NB] >= 0 ? src[(a + NB) % NB] : src[b % NB];
        }
        // THE LINE IS DRAWN, NOT FOLLOWED (25 Dec 2026, Harry: the collars are "disgraceful"): smoothing the edge's own
        // points kept its bumps. Its distance from the neck and its height are each written as one smooth curve round the
        // neck (the first few waves of it), taken at the outer side of the points so it never cuts into what it goes round.
        const rad = P2.map((p0) => Math.hypot(p0![0] - C[0], p0![2] - C[2])), hi = rad.map((_, k) => { let m = 0; for (let q = -3; q <= 3; q++) m = Math.max(m, rad[(k + q + NB) % NB]); return m; });
        const wave = (v: number[], H: number) => { const co: number[][] = []; for (let h = 0; h <= H; h++) { let a = 0, b = 0; v.forEach((x, k) => { const t = ((k + 0.5) / NB) * 2 * Math.PI; a += x * Math.cos(h * t); b += x * Math.sin(h * t); }); co.push([(a * (h ? 2 : 1)) / NB, (b * 2) / NB]); } return v.map((_, k) => { const t = ((k + 0.5) / NB) * 2 * Math.PI; return co.reduce((m, [a, b], h) => m + a * Math.cos(h * t) + (h ? b * Math.sin(h * t) : 0), 0); }); };
        const R2 = wave(hi, 4), Y2 = wave(P2.map((p0) => p0![1]), 4);
        // (and never inside the neck itself: one body's neck is thicker than the edge its shirt was cut to, and came through the collar in
        // torn scraps, 30 Dec 2026. How far the bare neck reaches at the collar's height, each way round, and the ring goes outside it)
        if (this.skin && (kind === "shirt" || kind === "polo")) {
          const { P: BP, idx } = this.skin, need = new Array<number>(NB).fill(0), v = [0, 1, 2].map(() => [0, 0, 0]);
          for (let i = 0; i < idx.length; i += 3) {
            let near = true;
            for (let q = 0; q < 3; q++) { const n = idx[i + q]; v[q][0] = BP.getX(n) - C[0]; v[q][1] = BP.getY(n); v[q][2] = BP.getZ(n) - C[2]; if (Math.abs(v[q][1] - C[1]) > 0.09 || Math.abs(v[q][0]) > 0.11) near = false; }
            if (!near) continue;
            for (let a = 0; a <= 6; a++) for (let b = 0; a + b <= 6; b++) {
              const p = [0, 1, 2].map((q) => (v[0][q] * a + v[1][q] * b + v[2][q] * (6 - a - b)) / 6), k = Math.min(NB - 1, Math.floor(((Math.atan2(p[0], p[2]) + Math.PI) / (2 * Math.PI)) * NB)), up = (p[1] - Y2[k]) / c.h;
              if (up > -0.5 && up < 1.1) need[k] = Math.max(need[k], Math.hypot(p[0], p[2]) + 0.0025 + c.out * 0.5 * Math.max(0, up) - R2[k]);
            }
          }
          const wide = need.map((_, k) => { let m = 0; for (let q = -4; q <= 4; q++) m = Math.max(m, need[(k + q + NB) % NB]); return Math.min(0.012, m); });
          for (let k = 0; k < NB; k++) { let m = 0; for (let q = -4; q <= 4; q++) m += wide[(k + q + NB) % NB] / 9; R2[k] += m; pushed[k] = m; }
        }
        P2 = P2.map((_, k) => { const t = ((k + 0.5) / NB) * 2 * Math.PI - Math.PI; return [C[0] + Math.sin(t) * R2[k], Y2[k], C[2] + Math.cos(t) * R2[k]]; });
        // and it moves as one piece: each point's bones shared with its neighbours' (taken one by one from a lumpy edge
        // they differed from point to point, and a clean ring tore again as soon as an arm or the head moved)
        const own = src.map((i) => { const m = new Map<number, number>(); for (let q = 0; q < 4; q++) { const w = this.sw[i * 4 + q]; if (w) m.set(this.si[i * 4 + q], (m.get(this.si[i * 4 + q]) ?? 0) + w); } return m; });
        ringSkin = own.map((_, k) => {
          const m = new Map<number, number>(); let W = 0;
          for (let q = -14; q <= 14; q++) { const g = 1 - Math.abs(q) / 15; W += g; own[(k + q + NB) % NB].forEach((w, b) => m.set(b, (m.get(b) ?? 0) + w * g)); }
          const top = Array.from(m).sort((a, b) => b[1] - a[1]).slice(0, 4), t = top.reduce((a, [, w]) => a + w, 0) || W;
          return Array.from({ length: 4 }, (_, q) => [top[q]?.[0] ?? 0, (top[q]?.[1] ?? 0) / t] as [number, number]);
        });
        // start at the back (angle ±π) and go round, closed
        S = P2.map((p0, k) => ({ p: p0!, src: src[k], k }));
        S.push({ p: S[0].p.slice(), src: S[0].src, k: 0 });
        closed = true;
        // the garment's own cut edge follows the collar's even line too (it zigzagged across the body's triangles and
        // showed above and below the collar as torn cloth), and so does the lip under it
        const on = new Map<string, number[]>(), at = new Map<string, number>();
        for (const i of Array.from(all)) {
          const w = this.wid[i]; if (on.has(w)) continue;
          const x = this.pos[i * 3], y = this.pos[i * 3 + 1], z = this.pos[i * 3 + 2];
          const f = ((Math.atan2(x - C[0], z - C[2]) + Math.PI) / (2 * Math.PI)) * NB - 0.5, k0 = (Math.floor(f) + NB) % NB, t = f - Math.floor(f);
          const to = [0, 1, 2].map((q) => P2[k0]![q] + (P2[(k0 + 1) % NB]![q] - P2[k0]![q]) * t), d = [to[0] - x, to[1] - y, to[2] - z];
          const far = Math.hypot(d[0], d[1], d[2]);
          // (cloth pulled up from a deep neckline goes BEHIND the collar: level with it, it came through as red slits)
          if (far > 0.018) { const c = Math.min(1, (far - 0.018) / 0.02) * 0.009, rx = to[0] - C[0], rz = to[2] - C[2], rl = Math.hypot(rx, rz) || 1; d[0] -= (rx / rl) * c; d[2] -= (rz / rl) * c; d[1] -= c * 0.5; }
          if (far < 0.12) { on.set(w, d); at.set(w, (Math.round(f) + NB) % NB); }
        }
        const move = (i: number, d: number[]) => { for (let q = 0; q < 3; q++) this.pos[i * 3 + q] += d[q]; };
        for (let i = 0; i < this.n0; i++) { const d = on.get(this.wid[i]); if (!d) continue; const k = at.get(this.wid[i])!; move(i, d); skinAs(i, k); const lip = inner?.get(i); if (lip !== undefined) { move(lip, d); skinAs(lip, k); } }
        // nothing of the garment stands above its own collar (a deep-necked file's folds came through it as slits)
        for (let i = 0; i < this.wid.length; i++) {
          if (on.has(this.wid[i])) continue;
          const x = this.pos[i * 3] - C[0], z = this.pos[i * 3 + 2] - C[2], rr = Math.hypot(x, z), k = Math.min(NB - 1, Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * NB));
          // (and the cloth just under it stays outside the neck: the neck came through between them as a dot of skin)
          const low = Y2[k] - this.pos[i * 3 + 1];
          if (neckAt && low > 0.002 && low < 0.05 && rr > 0.02 && rr < R2[k] + 0.02) { const go = Math.min(0.012, neckAt(k, this.pos[i * 3 + 1]) + 0.004 - rr) * Math.min(1, (0.05 - low) / 0.015); if (go > 0) { this.pos[i * 3] += (x / rr) * go; this.pos[i * 3 + 2] += (z / rr) * go; } }
          if (rr < R2[k] + 0.03 && this.pos[i * 3 + 1] > Y2[k] - 0.003) { const f = Math.max(0, Math.min(1, (R2[k] + 0.03 - rr) / 0.015)); this.pos[i * 3 + 1] += (Y2[k] - 0.003 - this.pos[i * 3 + 1]) * f; }
        }
      }
    }
    const rows: number[][] = [];
    // A HOOD LYING DOWN (30 Dec 2026: it was a square block with a slot down it, like a rucksack): a soft roll round the
    // neck, thin at the throat, full behind; then a pouch with a round foot, laid on the cloth of the upper back.
    const lying = kind === "hood" ? this.layer((i) => this.wid[i] !== "" && Math.abs(this.pos[i * 3] - C[0]) < 0.26 && this.pos[i * 3 + 1] > C[1] - 0.3) : null;
    const pouchSkin = new Map<number[], [number, number][]>();
    const hoodRow = (k: number): number[][] => {
      const [x, y, z] = S[k].p, R = Math.hypot(x - C[0], z - C[2]) || 1, ux = (x - C[0]) / R, uz = (z - C[2]) / R, cb = -uz, b = ss(-0.8, 0.45, cb), g = Math.max(0, cb);
      const out: number[][] = [], put = (o: number, u: number) => out.push([x + ux * o, y + u, z + uz * o]);
      const w = 0.007 + 0.03 * b, h = 0.008 + 0.024 * b;
      put(0.001, -0.004);
      for (const t of [0.12, 0.3, 0.5, 0.7, 0.88]) { const a = Math.PI * t; put(w * (0.5 - 0.5 * Math.cos(a)), h * Math.sin(a) + 0.002); }
      // the pouch: from the roll's outside down to a round foot, 1.9 cm thick, thinning to nothing at the foot and at the throat
      const x0 = x + ux * w, z0 = z + uz * w, X = (R + 0.05) * ux * (0.96 + 0.04 * b), D = 0.006 + 0.142 * Math.pow(g, 0.62);
      const M = 9;
      for (let q = 1; q <= M; q++) {
        const f = q / M, p = [x0 + (C[0] + X - x0) * Math.sin((f * Math.PI) / 2), y - D * f, z0], full = 0.003 + 0.018 * b;
        const th = q === M ? -0.004 : full * Math.sqrt(Math.max(0, 1 - Math.pow(f, 5))) * (1 + 0.25 * Math.sin(f * Math.PI)), at = lying!(p, th);
        // (just under the roll it still leaves the roll's own side)
        const mix = ss(0, 0.3, f) * ss(-0.2, 0.25, cb), stay = [x + ux * (w + 0.004), y - (0.006 + 0.01 * b) * Math.min(1, f * 2), z + uz * (w + 0.004)];
        const pt = at.p.map((v, i) => stay[i] + (v - stay[i]) * mix); if (mix > 0.5) pouchSkin.set(pt, at.skin); out.push(pt);
      }
      return out;
    };
    // (the whole hood is laid first, then smoothed as one soft piece: laid point by point it kept every lump of the cloth under it)
    const hoods = kind === "hood" ? S.slice(0, -1).map((_, k) => hoodRow(k)) : [];
    if (hoods.length) {
      const NR = hoods.length, NC = hoods[0].length;
      for (let it = 0; it < 14; it++) {
        const was = hoods.map((rw) => rw.map((p) => p.slice()));
        for (let k = 0; k < NR; k++) for (let c1 = 2; c1 < NC - 1; c1++) for (let q = 0; q < 3; q++) hoods[k][c1][q] = was[k][c1][q] * 0.4 + (was[(k + 1) % NR][c1][q] + was[(k + NR - 1) % NR][c1][q]) * 0.2 + (c1 < 7 ? was[k][c1][q] * 0.2 : (was[k][c1 - 1][q] + was[k][c1 + 1][q]) * 0.1);
      }
      hoods.push(hoods[0]);
    }
    const coat = kind === "lapel" ? this.layer((i) => Math.abs(this.pos[i * 3] - C[0]) < 0.26 && this.pos[i * 3 + 1] > C[1] - 0.36 && this.pos[i * 3 + 1] < C[1] + 0.12) : null;
    // A SHIRT COLLAR'S FLAP LIES ON THE SHIRT (30 Dec 2026: hung point by point off the body's triangles its lower edge was torn and went into
    // the chest): its foot and its middle are laid on the cloth, then evened along the neck, each side of the throat by itself
    const shirtOn = kind === "shirt" && c.fold !== 0 ? this.layer((i) => Math.abs(this.pos[i * 3] - C[0]) < 0.2 && this.pos[i * 3 + 1] > C[1] - 0.2 && this.pos[i * 3 + 1] < C[1] + 0.06) : null;
    const flaps: { mid: number[]; low: number[] }[] = [];
    if (shirtOn) {
      for (const s of S) {
        const [x, y, z] = s.p, hl = Math.hypot(C[0] - x, C[2] - z) || 1, ix = (C[0] - x) / hl, iz = (C[2] - z) / hl, front = Math.max(0, Math.min(1, (z - C[2]) / 0.06)), tk = c.tuck ? Math.min(1, front * 1.7) : 1;
        // (at the shoulders long enough to cover the shirt's own cut edge: a scrap of it hung out there)
        const w = Math.max(c.tuck ? 0.006 : 0.02, (c.fold ?? 0.012) + (c.tuck ? 0 : 0.011) + (c.tuck ? 0.018 : 0.008) * front * front - (pushed[s.k ?? -1] ?? 0) * (c.tuck ? 1.7 : 0.6)), tip = 0.05 * Math.exp(-(((Math.abs(x - C[0]) - 0.026) / 0.014) ** 2)) * front, drop = 0.02 * front * front + tip;
        const raw = [x - ix * w * 0.6 * tk, y - 0.004 + (1 - tk) * 0.006 - drop * 0.3, z - iz * w * 0.6 * tk + 0.003 * front], on = shirtOn(raw, 0.0055).p, low = raw.map((v, q) => v + (on[q] - v) * tk);
        const top = [x + ix * (c.out * 0.46 - 0.0046), y + c.h * 0.92, z + iz * (c.out * 0.46 - 0.0046)], m0 = top.map((v, q) => (v + low[q]) / 2), m1 = shirtOn(m0, 0.0065).p, R = (p: number[]) => Math.hypot(p[0] - C[0], p[2] - C[2]);
        flaps.push({ mid: R(m1) > R(m0) ? m0.map((v, q) => v + (m1[q] - v) * tk) : m0, low });
      }
      const n = flaps.length, by = (k: number, d: number) => { const q = closed ? (k + d + n - 1) % (n - 1) : Math.max(0, Math.min(n - 1, k + d)); return S[k].p[2] > C[2] && (S[q].p[0] - C[0]) * (S[k].p[0] - C[0]) < 0 ? k : q; };
      for (let it = 0; it < 4; it++) { const was = flaps.map((f) => ({ mid: f.mid.slice(), low: f.low.slice() })); flaps.forEach((f, k) => { const a = was[by(k, -1)], b = was[by(k, 1)]; for (let q = 0; q < 3; q++) { f.mid[q] = was[k].mid[q] * 0.5 + (a.mid[q] + b.mid[q]) * 0.25; f.low[q] = was[k].low[q] * 0.5 + (a.low[q] + b.low[q]) * 0.25; } }); }
    }
    for (let si = 0; si < S.length; si++) {
      const s = S[si], [x, y, z] = s.p;
      let ix = C[0] - x, iz = C[2] - z; const hl = Math.hypot(ix, iz) || 1; ix /= hl; iz /= hl;
      const front = Math.max(0, Math.min(1, (z - C[2]) / 0.06));
      const n = [this.nor[s.src * 3], this.nor[s.src * 3 + 1], this.nor[s.src * 3 + 2]];
      const pts: number[][] = [[x, y, z]];
      if (kind === "hood") {
        pts.length = 0; pts.push(...hoods[s.k ?? 0]);
      } else if (kind === "lapel") {
        // behind, a stand that turns over; down the front a lapel lying open on the coat, widest at the top, nothing at the V's foot; the one
        // runs into the other (two shapes met in a torn step at the shoulder)
        const side = Math.sign(x - C[0]) || 1, m = ss(0.2, 0.65, front), th = 0.003;
        const wl = (c.fold ?? 0.05) * Math.max(0, Math.min(1, (y - (C[1] - 0.32)) / 0.12)) * (0.45 + 0.55 * ss(0.4, 0.85, front));
        const up = [[x + ix * c.out * 0.25, y + c.h * 0.55, z + iz * c.out * 0.25], [x + ix * c.out * 0.5, y + c.h, z + iz * c.out * 0.5], [x - ix * 0.006, y + c.h * 0.85, z - iz * 0.006]];
        const w = Math.max(0.006, (c.fold ?? 0.05) * 0.6), low = [x - ix * w * 0.6 + n[0] * 0.006, y - 0.004 + Math.max(0, n[1]) * 0.006, z - iz * w * 0.6 + n[2] * 0.006];
        const open = [0.15, 0.4, 0.7, 1].map((f, q) => coat!([x + side * wl * f, y + 0.012 * f, z - wl * 0.25 * f], q === 3 ? th : 0.007).p);
        [up[0], up[1], up[2], low].forEach((q, k) => pts.push(q.map((v, j) => v + (open[k][j] - v) * m)));
      } else {
        const lean = kind === "crew" ? c.out : c.out * 0.5;
        // it has a thickness: up the outside, over a rounded top, a little way down inside
        const th = kind === "crew" ? 0.0045 : 0.0035, sx = Math.sign(x - C[0]) || 1;
        const at_ = (t: number, o: number): number[] => {
          // (a shirt's collar opens in a small V at the throat)
          const v = kind === "shirt" || kind === "polo" ? 0.014 * t * Math.pow(Math.max(0, 1 - Math.abs(x - C[0]) / 0.04), 1.5) * (front > 0.6 ? 1 : 0) : 0;
          return [x + ix * (lean * t - o) + sx * v, y + c.h * t, z + iz * (lean * t - o)];
        };
        {
          pts[0] = [x - ix * th * 0.4, y - 0.004, z - iz * th * 0.4];
          pts.push(at_(0.5, th), at_(0.88, th), at_(1, th * 0.5), at_(0.9, -0.001), at_(0.15, -0.0015));
        }
        if ((kind === "shirt" || kind === "polo") && c.fold !== 0) {
          // (a ring that was moved out folds that much less far: its corners came out through the coat's collar)
          const w = Math.max(0.006, (c.fold ?? 0.012) + (kind === "shirt" ? 0.018 * front * front : 0.006 * front) - (pushed[s.k ?? -1] ?? 0) * 1.7);
          const tk = c.tuck ? front : 1;
          // (and it comes down to a point on each side of the throat: 25 Dec 2026, a round-ended collar read as a bib)
          const tip = kind === "shirt" ? 0.05 * Math.exp(-(((Math.abs(x - C[0]) - 0.026) / 0.014) ** 2)) * front : 0;
          const drop = kind === "shirt" ? 0.02 * front * front + tip : 0.005 * front;
          // the fold rests on the garment just outside the edge (lifted off it along the edge's own normal): hung a
          // collar's height down it went into the shirt's sloping front and the shoulders and came out as a ruff
          const lift = 0.006;
          pts.length = 0; pts.push(at_(0.15, -0.0015), at_(0.9, -0.001), at_(1, th * 0.5), at_(0.92, th * 1.3));
          if (flaps.length) pts.push(flaps[si].mid, flaps[si].low);
          else pts.push([x - ix * w * 0.6 * tk + n[0] * lift * tk, y - 0.004 + (1 - tk) * 0.006 - drop * 0.3 + Math.max(0, n[1]) * lift * tk, z - iz * w * 0.6 * tk + n[2] * lift * tk + 0.003 * front]);
        }
      }
      const row: number[] = [];
      for (const q of pts) { const d = this.dup(s.src); this.pos[d * 3] = q[0]; this.pos[d * 3 + 1] = q[1]; this.pos[d * 3 + 2] = q[2]; this.band[d * 4] = 0.5; this.lip[d] = 0; if (kind === "hood") for (let v = 0; v < 3; v++) this.rest[d * 3 + v] = q[v]; /* (its own place: every point down the hood had the neckline's, and a cloth drawn by place, the garden's knit, came out as stripes) */ const own = pouchSkin.get(q); if (own) own.forEach(([b, w], j) => { this.si[d * 4 + j] = b; this.sw[d * 4 + j] = w; }); else if (s.k !== undefined) skinAs(d, s.k); row.push(d); }
      row.push(front);
      rows.push(row);
    }
    const gap = kind === "shirt" || kind === "polo" ? 0.0075 : 0;
    const i0 = this.ind.length;
    for (let k = 0; k + 1 < rows.length; k++) {
      const A = rows[k], B = rows[k + 1];
      const cols = Math.min(A.length, B.length) - 1;
      // the shirt collar opens at the front: no quad across the middle
      if (gap && A[A.length - 1] > 0.6 && Math.abs(this.pos[A[0] * 3] - C[0]) < gap && Math.abs(this.pos[B[0] * 3] - C[0]) < gap) continue;
      for (let r = 0; r + 1 < cols; r++) this.ind.push(A[r], B[r], A[r + 1], A[r + 1], B[r], B[r + 1]);
    }
    // the collar's own normals, from its own faces and facing away from the neck (round 3: it kept the body's normal
    // at each edge point it was swept from, so a toon light cut it into flat white and grey plates, "jagged shards")
    const acc = new Map<number, number[]>();
    for (let t = i0; t < this.ind.length; t += 3) {
      const a = this.ind[t], b = this.ind[t + 1], c2 = this.ind[t + 2];
      const ux = this.pos[b * 3] - this.pos[a * 3], uy = this.pos[b * 3 + 1] - this.pos[a * 3 + 1], uz = this.pos[b * 3 + 2] - this.pos[a * 3 + 2];
      const vx = this.pos[c2 * 3] - this.pos[a * 3], vy = this.pos[c2 * 3 + 1] - this.pos[a * 3 + 1], vz = this.pos[c2 * 3 + 2] - this.pos[a * 3 + 2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(n[0], n[1], n[2]) || 1;
      for (const v of [a, b, c2]) { const q = acc.get(v) ?? [0, 0, 0]; q[0] += n[0] / l; q[1] += n[1] / l; q[2] += n[2] / l; acc.set(v, q); }
    }
    // (its first row is its last one again: one soft piece, no line down it where the two were lit apart)
    if (kind === "hood" && rows.length > 2) rows[0].slice(0, -1).forEach((v, c1) => { const w = rows[rows.length - 1][c1], a = acc.get(v), b = acc.get(w); if (a && b) { const m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; acc.set(v, m); acc.set(w, m.slice()); } });
    // (a closed collar has an outside and an inside: all its faces wind one way, so one sign, from its outside, does for all)
    let face = 0; if (rows.length) { for (const rw of rows) { const v = rw[kind === "hood" ? 7 : kind === "crew" || c.fold === 0 ? 1 : Math.max(0, rw.length - 2)], q = acc.get(v); if (q) face += q[0] * (this.pos[v * 3] - C[0]) + q[2] * (this.pos[v * 3 + 2] - C[2]); } } face = face < 0 ? -1 : 1;
    // (and the faces are wound to agree: wound the other way, the light took the outside of a white collar for its shaded inside, a dirty grey)
    if (closed && face < 0) for (let t = i0; t < this.ind.length; t += 3) { const v = this.ind[t]; this.ind[t] = this.ind[t + 1]; this.ind[t + 1] = v; }
    acc.forEach((q, v) => {
      const ox = this.pos[v * 3] - C[0], oz = this.pos[v * 3 + 2] - C[2];
      const sg = closed ? face : q[0] * ox + q[2] * oz < 0 ? -1 : 1, l = Math.hypot(q[0], q[1], q[2]) || 1;
      this.nor[v * 3] = (sg * q[0]) / l; this.nor[v * 3 + 1] = (sg * q[1]) / l; this.nor[v * 3 + 2] = (sg * q[2]) / l;
    });
  }
  /** This garment's own surface as something to lay a piece on: a point goes to `th` metres outside the cloth nearest to it, with that cloth's bones. */
  layer(which: (i: number) => boolean) {
    const at: number[] = []; for (let i = 0; i < this.n0; i++) if (which(i)) at.push(i);
    return layOn(this.pos, this.nor, this.si, this.sw, at);
  }
  /** A tie down the centre front, laid on this garment's outer surface (skinned like the surface under it). */
  addTie(t: { top: number; bottom: number; w: number; /** where the coat closes over it: from here down it goes in behind (it came through the coat in torn scraps) */ under?: number }) {
    const rows: number[][] = [], zs: number[] = [];
    const steps = Math.max(6, Math.round((t.top - t.bottom) / 0.012));
    for (let k = 0; k <= steps; k++) {
      const y = t.top - ((t.top - t.bottom) * k) / steps;
      let best = -1, bz = -1e9;
      for (let i = 0; i < this.n0; i++) { const px = this.pos[i * 3], py = this.pos[i * 3 + 1], pz = this.pos[i * 3 + 2]; if (Math.abs(px) < 0.03 && Math.abs(py - y) < 0.012 && pz > bz) { bz = pz; best = i; } }
      if (best < 0) continue;
      const f = k / steps;
      const w = k === 0 ? t.w * 0.9 : k === 1 ? t.w * 0.55 : f > 0.96 ? 0.001 : t.w * (0.6 + 0.6 * f);
      const z = bz + 0.006, row: number[] = []; zs.push(z);
      for (const sx of [-1, 1]) { const d = this.dup(best); this.pos[d * 3] = sx * w; this.pos[d * 3 + 1] = y; this.pos[d * 3 + 2] = z; this.nor[d * 3] = 0; this.nor[d * 3 + 1] = 0; this.nor[d * 3 + 2] = 1; this.band[d * 4] = -1; this.band[d * 4 + 3] = 0.5; this.lip[d] = 0; row.push(d); }
      rows.push(row);
    }
    // (it hangs in one line: laid on the nearest point of a lumpy shirt it zigzagged seen from the side)
    let Z = zs; for (let it = 0; it < 12; it++) Z = Z.map((v, k) => (k && k + 1 < Z.length ? v * 0.5 + (Z[k - 1] + Z[k + 1]) * 0.25 : v));
    const up = Math.max(0, ...zs.map((v, k) => v - Z[k])) * 0.6;
    rows.forEach((rw, k) => rw.forEach((d) => { this.pos[d * 3 + 2] = Z[k] + up - (t.under === undefined ? 0 : 0.016 * (1 - ss(t.under + 0.002, t.under + 0.022, this.pos[d * 3 + 1]))); }));
    // the knot goes up between the collar's points (it hung under them with a slip of shirt in the notch)
    if (rows.length > 2) {
      const top = rows[0].map((d, k) => { const e = this.dup(d); this.pos[e * 3] = (k ? 1 : -1) * t.w * 0.72; this.pos[e * 3 + 1] = this.pos[d * 3 + 1] + 0.017; this.pos[e * 3 + 2] = this.pos[d * 3 + 2] - 0.003; this.nor[e * 3] = 0; this.nor[e * 3 + 1] = 0.3; this.nor[e * 3 + 2] = 0.95; this.band[e * 4] = -1; this.band[e * 4 + 3] = 0.5; this.lip[e] = 0; return e; });
      rows.unshift(top);
    }
    for (let k = 0; k + 1 < rows.length; k++) this.ind.push(rows[k][0], rows[k + 1][0], rows[k][1], rows[k][1], rows[k + 1][0], rows[k + 1][1]);
  }
  geometry(T: Three, plain: boolean) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(this.si, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(this.sw, 4));
    g.setAttribute("aRest", new T.Float32BufferAttribute(this.rest, 3));
    if (!plain) { g.setAttribute("aBand", new T.Float32BufferAttribute(this.band, 4)); g.setAttribute("aLip", new T.Float32BufferAttribute(this.lip, 1)); }
    g.setIndex(this.ind);
    void this.T;
    return g;
  }
}

/** Decal pictures: a crest and a number, drawn big on a canvas so they stay sharp (no texel blobs). */
export function crestTexture(T: Three, a: string, b: string, letters: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.clearRect(0, 0, 256, 256);
  x.beginPath(); x.moveTo(28, 20); x.lineTo(228, 20); x.lineTo(228, 120); x.quadraticCurveTo(228, 200, 128, 240); x.quadraticCurveTo(28, 200, 28, 120); x.closePath();
  x.fillStyle = b; x.fill(); x.lineWidth = 14; x.strokeStyle = a; x.stroke();
  x.fillStyle = a; x.font = "bold 96px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(letters, 128, 118);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function numberTexture(T: Three, n: string, fill: string, edge: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const x = c.getContext("2d")!;
  x.font = "bold 380px Arial Black, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
  x.lineWidth = 22; x.strokeStyle = edge; x.strokeText(n, 256, 276); x.fillStyle = fill; x.fillText(n, 256, 276);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
export function wordTexture(T: Three, s: string, fill: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256;
  const x = c.getContext("2d")!;
  x.font = "bold 150px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = fill; x.fillText(s, 512, 136);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** A lanyard and pass: two straps from the neck to a card (drawn sharp, laid on the shirt front). */
export function lanyardTexture(T: Three, strap: string, word: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = 512; c.height = 768;
  const x = c.getContext("2d")!;
  x.strokeStyle = strap; x.lineWidth = 26; x.lineCap = "round";
  x.beginPath(); x.moveTo(40, 0); x.lineTo(236, 430); x.moveTo(472, 0); x.lineTo(276, 430); x.stroke();
  x.fillStyle = "#fafafa"; x.strokeStyle = "#9aa3ad"; x.lineWidth = 6;
  x.fillRect(146, 420, 220, 300); x.strokeRect(146, 420, 220, 300);
  x.fillStyle = strap; x.fillRect(146, 420, 220, 80);
  x.fillStyle = "#ffffff"; x.font = "bold 54px Arial, sans-serif"; x.textAlign = "center"; x.fillText(word, 256, 480);
  x.fillStyle = "#c9ced6"; x.fillRect(176, 530, 80, 100); x.fillStyle = "#6b7280"; x.fillRect(270, 545, 70, 14); x.fillRect(270, 575, 70, 14); x.fillRect(270, 605, 50, 14);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** A zip down the front: a line in the trim colour with a pull at the top. */
export function zipTexture(T: Three, col: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = 64; c.height = 1024;
  const x = c.getContext("2d")!;
  x.fillStyle = col; x.fillRect(26, 0, 12, 1024); x.fillRect(18, 10, 28, 60);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Every garment's geometry in one, with `aGarment` (its slot) on each vertex. */
function mergeGarments(T: Three, geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const names = ["position", "normal", "uv", "skinIndex", "skinWeight", "aRest", "aBand", "aLip"];
  const out: Record<string, number[]> = Object.fromEntries(names.map((n) => [n, []]));
  const gid: number[] = [], ind: number[] = [];
  let base = 0;
  geos.forEach((g, k) => {
    for (const n of names) { const a = g.getAttribute(n).array as ArrayLike<number>, o = out[n]; for (let i = 0; i < a.length; i++) o.push(a[i]); }
    const cnt = g.getAttribute("position").count;
    for (let i = 0; i < cnt; i++) gid.push(k);
    for (const i of Array.from(g.index!.array as ArrayLike<number>)) ind.push(i + base);
    base += cnt;
  });
  const m = new T.BufferGeometry();
  const size: Record<string, number> = { position: 3, normal: 3, uv: 2, skinIndex: 4, skinWeight: 4, aRest: 3, aBand: 4, aLip: 1 };
  for (const n of names) m.setAttribute(n, n === "skinIndex" ? new T.Uint16BufferAttribute(out[n], 4) : new T.Float32BufferAttribute(out[n], size[n]));
  m.setAttribute("aGarment", new T.Float32BufferAttribute(gid, 1));
  m.setIndex(ind);
  return m;
}
