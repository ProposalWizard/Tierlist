/**
 * LAYERS OF CLOTHES (25 Dec 2026). Each garment is shaped on its own from the body under it, so where two overlap (a
 * hoodie over a waistband, a jacket over trousers, a tabard over a tee, a coat's skirt over the jacket) nothing said which
 * is outside: the inner one came through in a torn line, worst when he sat or bent, because the two were also carried by
 * slightly different bones. Here the inner layer is laid just inside the outer one, and from there on moves with the very
 * same bones as the cloth over it, so it stays inside in every pose. Test: tests/star/clothLayers.mts.
 */
import type * as THREE from "three";

/** How far under the outer cloth the inner one lies, and how far past its edge it takes to come back to its own shape. */
export const LAYER_GAP = 0.007, LAYER_FADE = 0.035;
const DEEPER = 0.02, CELL = 0.025, REACH = 0.06;

export interface Hit { a: number; b: number; c: number; u: number; v: number; w: number; n: [number, number, number]; at: [number, number, number]; d: number }

/** The outer cloth as something to look up: the nearest place on it, facing the same way. Collars, ties and turned-in lips are not part of it. */
export class OuterCloth {
  private cells = new Map<number, number[]>();
  private tris: Uint32Array; private face: Float32Array; private seen: Uint32Array; private look = 0;
  lo = [9, 9, 9]; hi = [-9, -9, -9];
  constructor(readonly pos: ArrayLike<number>, readonly nor: ArrayLike<number>, index: ArrayLike<number>, skip?: (i: number) => boolean) {
    const keep: number[] = [];
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2];
      if (skip && (skip(a) || skip(b) || skip(c))) continue;
      const k = keep.length / 3; keep.push(a, b, c);
      const lo = [0, 0, 0], hi = [0, 0, 0];
      for (let q = 0; q < 3; q++) { const x = pos[a * 3 + q], y = pos[b * 3 + q], z = pos[c * 3 + q]; const l = Math.min(x, y, z), h = Math.max(x, y, z); lo[q] = Math.floor(l / CELL); hi[q] = Math.floor(h / CELL); this.lo[q] = Math.min(this.lo[q], l); this.hi[q] = Math.max(this.hi[q], h); }
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const key = this.key(x, y, z), l = this.cells.get(key); if (l) l.push(k); else this.cells.set(key, [k]); }
    }
    this.tris = Uint32Array.from(keep); this.seen = new Uint32Array(keep.length / 3); this.face = new Float32Array(keep.length);
    for (let t = 0; t < keep.length; t += 3) for (let q = 0; q < 3; q++) this.face[t + q] = nor[keep[t] * 3 + q] + nor[keep[t + 1] * 3 + q] + nor[keep[t + 2] * 3 + q];
  }
  /** Its triangles (corners by number). */
  list(): number[] { return Array.from(this.tris); }
  private key(x: number, y: number, z: number) { return (x + 200) * 1000000 + (y + 200) * 1000 + (z + 200); }
  /** The nearest place to a point whose cloth faces the way `n` does (never the other leg, or his back). */
  near(x: number, y: number, z: number, nx: number, ny: number, nz: number, reach = REACH): Hit | null {
    if (x < this.lo[0] - reach || x > this.hi[0] + reach || y < this.lo[1] - reach || y > this.hi[1] + reach || z < this.lo[2] - reach || z > this.hi[2] + reach) return null;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL), R = Math.ceil(reach / CELL), P = this.pos, F = this.face, T = this.tris, tag = ++this.look;
    let bd = reach * reach, bt = -1, bu = 0, bv = 0, bw = 0;
    for (let r = 0; r <= R; r++) {
      if (r > 1 && bd < ((r - 1) * CELL) ** 2) break;
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const side = i === -r || i === r || j === -r || j === r; for (let k = -r; k <= r; k += side || r === 0 ? 1 : 2 * r) {
        const l = this.cells.get(this.key(cx + i, cy + j, cz + k)); if (!l) continue;
        for (let e = 0; e < l.length; e++) {
          const t = l[e]; if (this.seen[t] === tag) continue; this.seen[t] = tag;
          // (the underside of a fold has nothing under it)
          if (F[t * 3 + 1] < -2.5 || F[t * 3] * nx + F[t * 3 + 1] * ny + F[t * 3 + 2] * nz < 0.6) continue;
          const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; bary(P, a * 3, b * 3, c * 3, x, y, z);
          const qx = P[a * 3] * B[0] + P[b * 3] * B[1] + P[c * 3] * B[2] - x, qy = P[a * 3 + 1] * B[0] + P[b * 3 + 1] * B[1] + P[c * 3 + 1] * B[2] - y, qz = P[a * 3 + 2] * B[0] + P[b * 3 + 2] * B[1] + P[c * 3 + 2] * B[2] - z, d2 = qx * qx + qy * qy + qz * qz;
          if (d2 < bd) { bd = d2; bt = t; bu = B[0]; bv = B[1]; bw = B[2]; }
        }
      } }
    }
    let best: Hit | null = null;
    if (bt >= 0) {
      const N = this.nor, a = T[bt * 3], b = T[bt * 3 + 1], c = T[bt * 3 + 2], mix = (A: ArrayLike<number>, e: number) => A[a * 3 + e] * bu + A[b * 3 + e] * bv + A[c * 3 + e] * bw, n0 = mix(N, 0), n1 = mix(N, 1), n2 = mix(N, 2), l = Math.hypot(n0, n1, n2) || 1;
      best = { a, b, c, u: bu, v: bv, w: bw, n: [n0 / l, n1 / l, n2 / l], at: [mix(P, 0), mix(P, 1), mix(P, 2)], d: 0 };
    }
    if (best) best.d = (x - best.at[0]) * best.n[0] + (y - best.at[1]) * best.n[1] + (z - best.at[2]) * best.n[2];
    return best;
  }
}
/** The nearest point of a triangle, as shares of its corners (left in B: it is asked for some hundred thousand times). */
const B = new Float64Array(3);
function bary(P: ArrayLike<number>, a: number, b: number, c: number, x: number, y: number, z: number): void {
  const ax = P[a], ay = P[a + 1], az = P[a + 2], bx = P[b] - ax, by = P[b + 1] - ay, bz = P[b + 2] - az, cx = P[c] - ax, cy = P[c + 1] - ay, cz = P[c + 2] - az, px = x - ax, py = y - ay, pz = z - az;
  const d1 = bx * px + by * py + bz * pz, d2 = cx * px + cy * py + cz * pz; if (d1 <= 0 && d2 <= 0) { B[0] = 1; B[1] = 0; B[2] = 0; return; }
  const qx = px - bx, qy = py - by, qz = pz - bz, d3 = bx * qx + by * qy + bz * qz, d4 = cx * qx + cy * qy + cz * qz; if (d3 >= 0 && d4 <= d3) { B[0] = 0; B[1] = 1; B[2] = 0; return; }
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3 || 1); { B[0] = 1 - v; B[1] = v; B[2] = 0; return; } }
  const rx = px - cx, ry = py - cy, rz = pz - cz, d5 = bx * rx + by * ry + bz * rz, d6 = cx * rx + cy * ry + cz * rz; if (d6 >= 0 && d5 <= d6) { B[0] = 0; B[1] = 0; B[2] = 1; return; }
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6 || 1); { B[0] = 1 - w; B[1] = 0; B[2] = w; return; } }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); { B[0] = 0; B[1] = 1 - w; B[2] = w; return; } }
  const k = 1 / (va + vb + vc || 1); B[0] = 1 - vb * k - vc * k; B[1] = vb * k; B[2] = vc * k;
}

/** How far past the outer cloth's edge the point is, along the cloth (0: it has cloth over it). */
export function pastEdge(h: Hit, x: number, y: number, z: number): number {
  return Math.hypot(x - h.at[0] - h.n[0] * h.d, y - h.at[1] - h.n[1] * h.d, z - h.at[2] - h.n[2] * h.d);
}

export const outerOf = (g: THREE.BufferGeometry, garment?: number): OuterCloth => {
  const B = g.getAttribute("aBand"), L = g.getAttribute("aLip"), G = g.getAttribute("aGarment");
  return new OuterCloth(g.getAttribute("position").array, g.getAttribute("normal").array, g.index?.array ?? Uint32Array.from({ length: g.getAttribute("position").count }, (_, i) => i), (i) => (garment !== undefined && G && Math.round(G.getX(i)) !== garment) || (B && (B.getX(i) > 0.25 || B.getW(i) > 0.25)) || (L && L.getX(i) > 0.75));
};

/**
 * Lay the inner layer inside the outer one (rest pose), and give it the outer cloth's bones there. Changes `under` in
 * place. `fade` 0: only what has cloth over it moves (skin at a cuff). `only`: which of its points. Returns which points
 * have cloth over them (their ink line is not drawn: it stood out through the cloth as dark nicks).
 */
export function layUnder(under: THREE.BufferGeometry, over: THREE.BufferGeometry, O: OuterCloth, gap = LAYER_GAP, fade = LAYER_FADE, only?: (i: number) => boolean, covered: Uint8Array = new Uint8Array(under.getAttribute("position").count), reach = REACH, moved?: Uint8Array): Uint8Array {
  const P = under.getAttribute("position"), N = under.getAttribute("normal"), SI = under.getAttribute("skinIndex"), SW = under.getAttribute("skinWeight"), oi = over.getAttribute("skinIndex"), ow = over.getAttribute("skinWeight");
  // the outer cloth's open edges: from a little way in, where nobody can see it, the inner layer lies deeper still (a fold at the hip as he sits takes up two centimetres)
  const lip = over.getAttribute("aLip"), op = over.getAttribute("position"), edge: number[] = [];
  if (lip && gap >= LAYER_GAP) for (let e = 0; e < lip.count; e++) if (lip.getX(e) > 0.4 && lip.getX(e) < 0.75) edge.push(op.getX(e), op.getY(e), op.getZ(e));
  const deeper = (x: number, y: number, z: number) => { if (!edge.length) return 0; let m = 1; for (let e = 0; e < edge.length; e += 3) { const q = (edge[e] - x) ** 2 + (edge[e + 1] - y) ** 2 + (edge[e + 2] - z) ** 2; if (q < m) m = q; } const t = Math.min(1, Math.max(0, (Math.sqrt(m) - 0.008) / 0.032)); return DEEPER * t; };
  for (let i = 0; i < P.count; i++) {
    if (only && !only(i)) continue;
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = O.near(x, y, z, N.getX(i), N.getY(i), N.getZ(i), reach);
    if (!h) continue;
    const past = pastEdge(h, x, y, z), k = past < 0.002 ? 1 : fade > 0 ? Math.max(0, 1 - past / fade) : 0;
    if (k <= 0) continue;
    covered[i] = past < 0.002 || covered[i] === 1 ? 1 : 2;     // (2: near its edge)
    const s = k * k * (3 - 2 * k), push = Math.max(0, h.d + gap + (k === 1 ? deeper(h.at[0], h.at[1], h.at[2]) : 0)) * s;
    if (moved) moved[i] = push > 0 ? 1 : 0;
    if (push > 0) P.setXYZ(i, x - h.n[0] * push, y - h.n[1] * push, z - h.n[2] * push);
    // the bones of the cloth over it
    const m = new Map<number, number>(), put = (A: typeof oi, W: typeof ow, v: number, q: number) => { for (let e = 0; e < 4; e++) { const w = W.getComponent(v, e) * q; if (w > 0) m.set(A.getComponent(v, e), (m.get(A.getComponent(v, e)) ?? 0) + w); } };
    if (s < 1) put(SI, SW, i, 1 - s);
    put(oi, ow, h.a, h.u * s); put(oi, ow, h.b, h.v * s); put(oi, ow, h.c, h.w * s);
    const top = Array.from(m).sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((p, q) => p + q[1], 0) || 1;
    for (let e = 0; e < 4; e++) { SI.setComponent(i, e, top[e]?.[0] ?? 0); SW.setComponent(i, e, (top[e]?.[1] ?? 0) / sum); }
  }
  return covered;
}

/** The whole of it: laid inside, looked at again where the push landed it under another fold, and the last few strays drawn in to their neighbours. */
export function tuck(under: THREE.BufferGeometry, over: THREE.BufferGeometry, O: OuterCloth, covered: Uint8Array, gap = LAYER_GAP, fade = LAYER_FADE, only?: (i: number) => boolean): void {
  const moved = new Uint8Array(covered.length);
  layUnder(under, over, O, gap, fade, only, covered, undefined, moved);
  for (let k = 0; k < 3; k++) layUnder(under, over, O, gap, fade, (i) => moved[i] > 0, covered, undefined, moved);
  dropStrays(under, O, covered);
}
/** The few points a crease still holds outside after that: drawn in to their neighbours; what is out even then has cloth all over it and is taken away. */
function dropStrays(under: THREE.BufferGeometry, O: OuterCloth, covered: Uint8Array): void {
  const P = under.getAttribute("position"), N = under.getAttribute("normal"), out = new Uint8Array(P.count); let any = false;
  const look = () => { out.fill(0); any = false; for (let i = 0; i < P.count; i++) if (covered[i] === 1) { const h = O.near(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); if (h && h.d > -0.001) { out[i] = 1; any = true; } } };
  look(); if (!any) return;
  const I = under.index!.array, key = (i: number) => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`, near = new Map<string, Set<number>>(), was = new Map<number, string>();
  for (let i = 0; i < P.count; i++) if (out[i]) { was.set(i, key(i)); near.set(key(i), new Set()); }
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const l = near.get(key(I[t + e])); if (l) for (const q of [I[t], I[t + 1], I[t + 2]]) if (!out[q]) l.add(q); }
  was.forEach((k, i) => { const l = near.get(k)!; if (!l.size) return; let x = 0, y = 0, z = 0; l.forEach((q) => { x += P.getX(q); y += P.getY(q); z += P.getZ(q); }); P.setXYZ(i, x / l.size, y / l.size, z / l.size); });
  look(); if (!any) return;
  const keep: number[] = [];
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if ((out[a] || out[b] || out[c]) && covered[a] && covered[b] && covered[c]) continue; keep.push(a, b, c); }
  under.setIndex(keep);
}

/** The clothes she has on already, laid inside a piece worn over them (a tabard over a tee and trousers). New geometry; the shared one is left alone. */
export function wearUnder(T: typeof import("three"), cloth: THREE.BufferGeometry, ink: THREE.BufferGeometry, over: THREE.BufferGeometry, gap = LAYER_GAP, fade = LAYER_FADE, cut = 0): { cloth: THREE.BufferGeometry; ink: THREE.BufferGeometry } {
  const g = new T.BufferGeometry();
  for (const [n, a] of Object.entries(cloth.attributes)) g.setAttribute(n, n === "position" || n === "skinIndex" || n === "skinWeight" ? (a as THREE.BufferAttribute).clone() : a);
  g.setIndex(cloth.index);
  const O = outerOf(over), covered: Uint8Array = new Uint8Array(cloth.getAttribute("position").count), i = new T.BufferGeometry();
  for (const [n, a] of Object.entries(g.attributes)) i.setAttribute(n, a);
  // (which of her own two garments lies inside the other, before anything is pressed: a top over trousers, or tucked into them)
  const G = cloth.getAttribute("aGarment") as THREE.BufferAttribute | undefined, P0 = cloth.getAttribute("position"), N0 = cloth.getAttribute("normal"), low = new Map<number, number>();
  if (G) for (let k = 0; k < G.count; k++) { const q = Math.round(G.getX(k)); low.set(q, Math.min(low.get(q) ?? 9, P0.getY(k))); }
  const by = Array.from(low).sort((a, b) => b[1] - a[1]), top = by.find(([, y]) => y > 0.3)?.[0], legs = by.find(([, y]) => y <= 0.3 && y > 0.02)?.[0];
  let inner = -1, outer = -1;
  if (G && top !== undefined && legs !== undefined) {
    const share = (u: number, o: number) => { const on = outerOf(cloth, o); let n = 0, m = 0; for (let k = 0; k < G.count; k++) if (Math.round(G.getX(k)) === u) { const h = on.near(P0.getX(k), P0.getY(k), P0.getZ(k), N0.getX(k), N0.getY(k), N0.getZ(k)); if (h && pastEdge(h, P0.getX(k), P0.getY(k), P0.getZ(k)) < 0.002) { n++; if (h.d < 0) m++; } } return n ? m / n : 0; };
    if (share(legs, top) >= share(top, legs)) { inner = legs; outer = top; } else { inner = top; outer = legs; }
  }
  tuck(g, over, O, covered, gap, fade);
  // (pressed in under a close tabard the two came to lie on one line: the inner one is laid inside the other again)
  if (inner >= 0) tuck(g, g, outerOf(g, outer), new Uint8Array(covered.length), 0.004, 0.012, (k) => Math.round(G!.getX(k)) === inner);
  // (the last `cut` metres of her top under it are taken away where the piece covers them: with her thighs up that hem came out as a white line)
  if (cut && G && top !== undefined && g.index) {
    const Q = over.getAttribute("position"), I = g.index.array, keep: number[] = []; let end = 9; for (let k = 0; k < Q.count; k++) end = Math.min(end, Q.getY(k));
    for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; if (!v.every((k) => Math.round(G.getX(k)) === top && covered[k] === 1 && P0.getY(k) < end + cut)) keep.push(...v); }
    g.setIndex(keep);
  }
  i.setIndex(inkWithout(ink.index!.array, covered));
  return { cloth: g, ink: i };
}

/** The ink line's triangles without those that have cloth over them. */
export function inkWithout(index: ArrayLike<number>, covered: Uint8Array): number[] {
  const keep: number[] = [];
  for (let t = 0; t < index.length; t += 3) if (covered[index[t]] !== 1 && covered[index[t + 1]] !== 1 && covered[index[t + 2]] !== 1) keep.push(index[t], index[t + 1], index[t + 2]);
  return keep;
}

/**
 * A PIECE LAID ON CLOTH (a hood's pouch, a scarf's ends): puts a point `th` metres outside the cloth nearest to it and
 * gives it that cloth's bones, so it moves with it. `at`: the cloth's points that count.
 */
export function layOn(pos: ArrayLike<number>, nor: ArrayLike<number>, si: ArrayLike<number>, sw: ArrayLike<number>, at: number[]) {
  return (p: number[], th: number): { p: number[]; skin: [number, number][] } => {
    const cur = p.slice(), bones = new Map<number, number>(), K = Math.min(10, at.length);
    for (let pass = 0; pass < 3; pass++) {
      const near: { i: number; d: number }[] = at.map((i) => ({ i, d: Math.hypot(pos[i * 3] - cur[0], pos[i * 3 + 1] - cur[1], pos[i * 3 + 2] - cur[2]) }));
      near.sort((a, b) => a.d - b.d); near.length = K;
      const n = [0, 0, 0], reach = (near[K - 1]?.d ?? 0) * 1.02 + 1e-5; let gap = 0, W = 0; bones.clear();
      for (const { i, d } of near) {
        const w = (1 - d / reach) ** 2 + 1e-4; let g = 0; W += w;
        for (let q = 0; q < 3; q++) { n[q] += nor[i * 3 + q] * w; g += (cur[q] - pos[i * 3 + q]) * nor[i * 3 + q]; }
        gap += g * w;
        for (let q = 0; q < 4; q++) { const s = sw[i * 4 + q]; if (s) bones.set(si[i * 4 + q], (bones.get(si[i * 4 + q]) ?? 0) + s * w); }
      }
      const l = Math.hypot(n[0], n[1], n[2]) || 1; for (let q = 0; q < 3; q++) cur[q] += (n[q] / l) * (th - gap / (W || 1));
    }
    const top = Array.from(bones).sort((a, b) => b[1] - a[1]).slice(0, 4), t = top.reduce((a, [, w]) => a + w, 0) || 1;
    return { p: cur, skin: Array.from({ length: 4 }, (_, q) => [top[q]?.[0] ?? 0, (top[q]?.[1] ?? 0) / t] as [number, number]) };
  };
}
