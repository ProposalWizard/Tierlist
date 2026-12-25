/**
 * LONG HAIR HANGS IN LOCKS (25 Dec 2026: "from week 11 the hair turns into a hard helmet with a straight cut edge and a
 * square block at the ear"). From about nine weeks a man's own hair (hairGrow.ts) gets loose locks round its whole edge:
 * tapered, each its own length, over the ears, on the neck and broken up across the forehead, with a second, shorter row
 * higher up so the hair lies in layers. They are part of his own mesh: no file, no draw call, LOCK_TRIS triangles, and
 * only on a man whose hair is that long (yours always has room for them, so the barber can show them).
 */
import type * as THREE from "three";

const LOW = 54, HIGH = 34, ROWS = 5;                       // round the edge, higher up; points down each lock (the last is its tip)
export const LOCKS = LOW + HIGH;
const PER = (ROWS - 1) * 3 + 1;
export const LOCK_POINTS = LOCKS * PER;
export const LOCK_TRIS = LOCKS * ((ROWS - 2) * 4 + 2);
/** The hair length (metres) they start at, and are all there at. */
export const LOCKS_FROM = [0.0135, 0.027] as const;

export interface HeadSurface { P: Float32Array; tris: readonly number[]; /** How much hair is on a point, 0..1. */ w: readonly number[]; headZ: number; browY: number; mouthY: number; collarY: number }
/** Where a lock's points go, and the point of the head (its number in P) each takes its colour, bones and place in the picture from. */
export interface LocksLaid { pos: Float32Array; nor: Float32Array; from: Int32Array }

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export function lockIndex(first: number): number[] {
  const o: number[] = [];
  for (let l = 0; l < LOCKS; l++) {
    const b = first + l * PER;
    for (let r = 0; r < ROWS - 2; r++) for (let c = 0; c < 2; c++) { const a = b + r * 3 + c, d = a + 3; o.push(a, d, d + 1, a, d + 1, a + 1); }
    const e = b + (ROWS - 2) * 3, t = b + (ROWS - 1) * 3;
    o.push(e, t, e + 1, e + 1, t, e + 2);
  }
  return o;
}

/** Lay the locks on this head for hair this long (metres). */
export function layLocks(s: HeadSurface, L: number): LocksLaid {
  const pos = new Float32Array(LOCK_POINTS * 3), nor = new Float32Array(LOCK_POINTS * 3), from = new Int32Array(LOCK_POINTS);
  const { P, tris, w, headZ } = s, size = smooth(LOCKS_FROM[0], LOCKS_FROM[1], L);
  // how far out the head (or his hair) is, that way round at that height: the furthest thing hit from the middle of the head
  const hit = (a: number, y: number, hairOnly = false): { r: number; v: number } | null => {
    const dx = Math.sin(a), dz = Math.cos(a); let best = 0, v = -1;
    for (let t = 0; t < tris.length; t += 3) {
      const i = tris[t] * 3, j = tris[t + 1] * 3, k = tris[t + 2] * 3;
      const y0 = P[i + 1], y1 = P[j + 1], y2 = P[k + 1];
      if ((y0 > y && y1 > y && y2 > y) || (y0 < y && y1 < y && y2 < y)) continue;
      if (hairOnly && w[tris[t]] + w[tris[t + 1]] + w[tris[t + 2]] < 1.5) continue;
      // (across the way we look, and along it)
      const u0 = P[i] * dz - (P[i + 2] - headZ) * dx, u1 = P[j] * dz - (P[j + 2] - headZ) * dx, u2 = P[k] * dz - (P[k + 2] - headZ) * dx;
      const det = (u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0);
      if (Math.abs(det) < 1e-12) continue;
      const b = ((0 - u0) * (y2 - y0) - (u2 - u0) * (y - y0)) / det, c = ((u1 - u0) * (y - y0) - (0 - u0) * (y1 - y0)) / det;
      if (b < -1e-4 || c < -1e-4 || b + c > 1.0001) continue;
      const f = (q: number) => P[q] * dx + (P[q + 2] - headZ) * dz, r = f(i) * (1 - b - c) + f(j) * b + f(k) * c;
      if (r > best) { best = r; v = [tris[t], tris[t + 1], tris[t + 2]].sort((m, n) => w[n] - w[m])[0]; }
    }
    return v < 0 ? null : { r: best, v };
  };
  const top = s.browY + 0.085;
  /** The lowest hair that way round. */
  const edge = (a: number): number | null => { let y = top, last: number | null = null; for (; y > s.browY - 0.07; y -= 0.005) { if (hit(a, y, true)) last = y; else if (last !== null) break; } return last; };
  const edges = new Map<number, number | null>(), N = 72;
  const edgeAt = (a: number) => { const k = ((Math.round((a / (2 * Math.PI)) * N) % N) + N) % N; if (!edges.has(k)) edges.set(k, edge((k / N) * 2 * Math.PI)); return edges.get(k)!; };
  for (let l = 0; l < LOCKS; l++) {
    const low = l < LOW, n = low ? LOW : HIGH, q = low ? l : l - LOW;
    let a = ((q + 0.5 + 0.5 * (rnd(l, 1) - 0.5)) / n) * 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI;
    const A = Math.abs(a), front = 1 - smooth(0.75, 1.15, A), nape = smooth(1.9, 2.5, A), e = edgeAt(a), base = l * PER;
    if (e === null || size <= 0) continue;
    const root = Math.min(top + 0.004, e + (low ? 0.013 + 0.008 * rnd(l, 2) : 0.034 + 0.016 * rnd(l, 2)));
    // how low it may hang: a fringe stops over the brows, at the temple it may pass the eye, behind it stops over the collar
    const floor = Math.max(s.collarY + 0.016, (s.browY + 0.012 + 0.012 * rnd(l, 3)) * front + (s.mouthY + 0.004 - 0.02 * nape) * (1 - front));
    const long = (low ? 0.017 + L * (0.35 + 0.95 * rnd(l, 4)) : 0.03 + L * (0.1 + 0.5 * rnd(l, 4))) * (0.35 + 0.65 * size) * (1 + 0.45 * smooth(0.7, 1, A) * (1 - smooth(1.6, 2, A)));
    const tipY = Math.max(floor, root - long); if (root - tipY < 0.008) continue;
    // a fringe is swept to one side; the rest lies a little back
    const lean = (front * 0.3 + (1 - front) * 0.09 * -Math.sign(a) * -1 + 0.12 * (rnd(l, 5) - 0.5)) * Math.min(1, (root - tipY) / 0.04);
    const half = (low ? 0.0072 : 0.0085) * (0.75 + 0.5 * rnd(l, 6)), lift = low ? 0.0016 + 0.0016 * rnd(l, 7) : 0.0024;
    let was = 0, src = -1;
    for (let r = 0; r < ROWS; r++) {
      const t = r / (ROWS - 1), y = root + (tipY - root) * t, at = a + lean * t * t, h = hit(at, y);
      if (r === 0) { const o = hit(a, root, true) ?? h; src = o ? o.v : -1; }
      if (src < 0) break;
      // it hangs: it can come in only slowly, and never through what is under it
      const dy = (root - tipY) / (ROWS - 1), rad = Math.max((h?.r ?? 0) + (r === 0 ? -0.0015 : lift + 0.0012 * t), was - dy * (0.25 + 0.35 * nape)); was = rad;
      const wide = r === ROWS - 1 ? [0] : [-1, 0, 1], taper = half * (r === 0 ? 0.85 : 1 - 0.55 * t * t);
      wide.forEach((c, m) => {
        const i = base + r * 3 + m, aa = at + (c * taper) / rad, side = Math.abs(c), rr = rad - side * 0.0016;
        pos[i * 3] = Math.sin(aa) * rr; pos[i * 3 + 1] = y; pos[i * 3 + 2] = headZ + Math.cos(aa) * rr;
        const nx = Math.sin(at + c * 0.55), nz = Math.cos(at + c * 0.55), ny = 0.32 - 0.5 * t, ll = Math.hypot(nx, ny, nz);
        nor[i * 3] = nx / ll; nor[i * 3 + 1] = ny / ll; nor[i * 3 + 2] = nz / ll;
        from[i] = src;
      });
    }
    if (src < 0) { pos.fill(0, base * 3, (base + PER) * 3); }
  }
  return { pos, nor, from };
}

/** Room for the locks at the end of this mesh (before any beard): every attribute grown, the triangles added, nothing drawn yet. */
export function roomForLocks(T: typeof THREE, geo: THREE.BufferGeometry): void {
  const n = geo.getAttribute("position").count, ix = geo.index!;
  for (const [name, a] of Object.entries(geo.attributes) as [string, THREE.BufferAttribute][]) {
    const C = a.array.constructor as new (n: number) => Float32Array, f = new C((n + LOCK_POINTS) * a.itemSize);
    for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.normalized ? a.getComponent(i, k) : (a as THREE.BufferAttribute).getComponent(i, k);
    if (a.normalized) { const b = new T.BufferAttribute(f, a.itemSize, true); for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) b.setComponent(i, k, a.getComponent(i, k)); geo.setAttribute(name, b); }
    else geo.setAttribute(name, new T.BufferAttribute(f, a.itemSize));
  }
  for (const [name, list] of Object.entries(geo.morphAttributes) as [string, THREE.BufferAttribute[]][]) geo.morphAttributes[name as "position"] = list.map((a) => { const f = new Float32Array((n + LOCK_POINTS) * a.itemSize); for (let i = 0; i < n * a.itemSize; i++) f[i] = a.array[i]; const b = new T.BufferAttribute(f, a.itemSize); b.name = a.name; return b; });
  const t = ix.count, all = n + LOCK_POINTS > 65535 ? new Uint32Array(t + LOCK_TRIS * 3) : new Uint16Array(t + LOCK_TRIS * 3);
  for (let i = 0; i < t; i++) all[i] = ix.getX(i);
  all.set(lockIndex(n), t);
  geo.setIndex(new T.BufferAttribute(all, 1));
}

/** Put the laid locks in their room (`first`: its first point), each point taking the rest from the hair it grows out of. */
export function putLocks(geo: THREE.BufferGeometry, first: number, laid: LocksLaid, idOf: readonly number[], hide: readonly [number, number, number]): void {
  const pos = geo.getAttribute("position") as THREE.BufferAttribute, nor = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let l = 0; l < LOCKS; l++) {
    const b = l * PER, on = laid.pos[b * 3 + 1] !== 0;
    for (let k = 0; k < PER; k++) {
      const i = b + k, o = first + i;
      // (one that is not there is a dot inside his head)
      if (!on) { pos.setXYZ(o, hide[0], hide[1], hide[2]); nor.setXYZ(o, 0, 1, 0); continue; }
      pos.setXYZ(o, laid.pos[i * 3], laid.pos[i * 3 + 1], laid.pos[i * 3 + 2]); nor.setXYZ(o, laid.nor[i * 3], laid.nor[i * 3 + 1], laid.nor[i * 3 + 2]);
      const src = idOf[laid.from[i]];
      for (const [name, a] of Object.entries(geo.attributes) as [string, THREE.BufferAttribute][]) {
        if (name === "position" || name === "normal" || name === "aBeard") continue;
        for (let c = 0; c < a.itemSize; c++) a.setComponent(o, c, a.getComponent(src, c));
        a.needsUpdate = true;
      }
    }
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
}
