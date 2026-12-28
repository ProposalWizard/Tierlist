/**
 * WHAT THE CAST WEARS ON TOP: Dad's and Len's long coats, a flat cap, glasses, an apron, a scarf … The game's clothes
 * (style3d/toon/clothes) stop at a jacket; these go over them once somebody is dressed. Everything one person wears is
 * ONE mesh on his own skeleton with the ink line round it (2 draws), in the accessories' toon material.
 *
 * How a coat is made: the body and its clothes are cut level by level (Solid.slice: how far out he is at every angle);
 * the coat's skirt starts on the jacket's own surface, just above its hem, and falls to a wider hem of its own shape.
 * The hips carry it and, lower down, more and more the thigh of its side, so it swings when he walks and lies on his
 * lap when he sits. What it hides (the jacket's hem, the top of the trousers) is taken away, so nothing pokes through.
 * Caps and glasses are the game's own (style3d/fit/rigid.ts), measured on each head.
 *
 * No browser needed to look at them: npx tsx scripts/story-mode/bench/figure.mts --who=dad,len --clip=walk
 */
import { inkWithout, wearUnder } from "../style3d/toon/clothes/layers";
import type * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ActorLook } from "../cutscene/types";
import type { Person3D } from "../people3d";
import { accessoryInk, accessoryMaterial } from "../style3d/toon/accessories";
import { bindJoint, bodyFit, sharesToSkin } from "../style3d/fit/attach";
import { coverHead } from "../style3d/fit/cover";
import { CAP, buildCrown, buildGlasses, crownPress, fitCrown, paint, paramSurface, type CrownSpec } from "../style3d/fit/rigid";

type Three = typeof import("three");
type V = THREE.Vector3;
type Skin = [number[], number[]];

export type Extra =
  /** `long`: how far below the hips it hangs (metres). `open`: it is not done up. */
  | { kind: "coat"; color: string; trim?: string; zipped?: boolean; padded?: boolean; open?: boolean; belt?: string; long?: number; sits?: boolean; shirt?: string; tie?: string; hood?: boolean }
  /** A suit's own shoulders, lapels and collar, for the heads whose clothes start far out on the shoulders. */
  | { kind: "collar"; color: string; shirt: string; tie?: string }
  | { kind: "flat-cap" | "cap"; color: string; color2?: string }
  | { kind: "sliders"; color: string }
  | { kind: "glasses" | "sunglasses-up"; color?: string }
  | { kind: "scarf"; color: string; color2: string }
  /** `phone`: his phone in a freezer bag, sticking out of the apron's top pocket. */
  | { kind: "apron"; color: string; color2?: string; sits?: boolean; phone?: boolean }
  | { kind: "lanyard" | "strap"; color: string };

const TAU = Math.PI * 2, N = 48, EL = 29, DOWN = (-72 * Math.PI) / 180, STEP = (4 * Math.PI) / 180, ARM = /Arm|Hand|Thumb|Index|Middle|Ring|Pinky/i;
/** A garment's own collar piece (clothes/build.ts: how far past its neck edge a point is). */
const COLLAR = 0.25;
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

/** The body and the clothes on it in the bind pose, without the arms: how far out he is at a height and an angle. */
class Solid {
  readonly p: Float32Array; readonly si: Uint16Array; readonly sw: Float32Array; readonly tri: Uint32Array; readonly part: Uint8Array;
  private readonly cuts = new Map<string, Float32Array>();
  constructor(T: Three, person: Person3D) {
    const own = (person.body.parent?.children ?? []).filter((o): o is THREE.SkinnedMesh => (o as THREE.SkinnedMesh).isSkinnedMesh && (o === person.body || o.name === "Cloth" || /^Woman-(tabard|scarf)$/.test(o.name)));
    const kind = person.body.skeleton.bones.map((b) => (ARM.test(b.name) ? 1 : /Head/i.test(b.name) ? 2 : /Left(UpLeg|Leg|Foot|Toe)/.test(b.name) ? 3 : /Right(UpLeg|Leg|Foot|Toe)/.test(b.name) ? 4 : 0));
    const P: number[] = [], SI: number[] = [], SW: number[] = [], TR: number[] = [], K: number[] = [], v = new T.Vector3(), m = new T.Matrix4();
    for (const o of own) {
      const g = o.geometry, pa = g.getAttribute("position") as THREE.BufferAttribute, si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), base = K.length, ix = g.index, same = o.bindMatrix.equals(person.body.bindMatrix);
      if (!same) m.copy(person.body.bindMatrixInverse).multiply(o.bindMatrix);
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i); if (!same) v.applyMatrix4(m);
        P.push(v.x, v.y, v.z);
        const w = [0, 0, 0, 0, 0];
        for (let q = 0; q < 4; q++) { const b = si.getComponent(i, q), s = sw.getComponent(i, q); SI.push(b); SW.push(s); w[kind[b] ?? 0] += s; }
        K.push(w.indexOf(Math.max(...w)));
      }
      const band = g.getAttribute("aBand");
      for (let f = 0, n = ix ? ix.count : pa.count; f < n; f += 3) { const q = [0, 1, 2].map((e) => (ix ? ix.getX(f + e) : f + e)); if (!band || !q.every((i) => band.getX(i) >= COLLAR)) TR.push(...q.map((i) => base + i)); }
    }
    this.p = Float32Array.from(P); this.si = Uint16Array.from(SI); this.sw = Float32Array.from(SW); this.tri = Uint32Array.from(TR); this.part = Uint8Array.from(K);
  }
  /** At height y, round (cx, cz): the furthest he reaches at each of N angles (0 = in front, going to his left), evened out `soft` times. `leg`: that leg alone. */
  slice(y: number, cx: number, cz: number, soft = 0, leg = 0): Float32Array {
    const key = `${y.toFixed(3)}|${cx.toFixed(3)}|${cz.toFixed(3)}|${soft}|${leg}`, had = this.cuts.get(key);
    if (had) return had;
    const R = soft ? this.slice(y, cx, cz, soft - 1, leg).slice() : new Float32Array(N);
    if (soft) { const a = R.slice(); for (let i = 0; i < N; i++) R[i] = Math.max(a[i], (a[(i + N - 1) % N] + 2 * a[i] + a[(i + 1) % N]) / 4); }
    else this.cut(R, y, cx, cz, leg);
    this.cuts.set(key, R);
    return R;
  }
  private cut(R: Float32Array, y: number, cx: number, cz: number, leg: number) {
    const P = this.p, t = this.tri, ends: number[] = [];
    for (let f = 0; f < t.length; f += 3) {
      const a = t[f], b = t[f + 1], c = t[f + 2], ya = P[a * 3 + 1], yb = P[b * 3 + 1], yc = P[c * 3 + 1];
      if ((ya > y && yb > y && yc > y) || (ya <= y && yb <= y && yc <= y)) continue;
      const k = this.part[a];
      if (k === 1 || k === 2 || (leg && k !== leg)) continue;
      ends.length = 0;
      for (const [i, j] of [[a, b], [b, c], [c, a]]) { const yi = P[i * 3 + 1], yj = P[j * 3 + 1]; if ((yi > y) === (yj > y)) continue; const u = (y - yi) / (yj - yi); ends.push(P[i * 3] + (P[j * 3] - P[i * 3]) * u - cx, P[i * 3 + 2] + (P[j * 3 + 2] - P[i * 3 + 2]) * u - cz); }
      const [x0, z0, x1, z1] = ends, A = Math.atan2(x0, z0);
      let d = Math.atan2(x1, z1) - A; d -= TAU * Math.round(d / TAU);
      for (let q = Math.ceil((Math.min(A, A + d) / TAU) * N - 1e-6); q <= Math.floor((Math.max(A, A + d) / TAU) * N + 1e-6); q++) {
        const h = (q / N) * TAU, s = Math.sin(h), co = Math.cos(h), ex = x1 - x0, ez = z1 - z0, den = s * ez - co * ex, w = ((q % N) + N) % N;
        const r = Math.abs(den) < 1e-9 ? Math.max(Math.hypot(x0, z0), Math.hypot(x1, z1)) : (x0 * ez - z0 * ex) / den;
        if (r > R[w]) R[w] = r;
      }
    }
    // (an angle where nothing was seen takes its neighbours')
    for (let pass = 0; pass < N && R.some((r) => !r) && R.some((r) => r > 0); pass++) { const a = R.slice(); for (let i = 0; i < N; i++) if (!a[i]) R[i] = Math.max(a[(i + 1) % N], a[(i + N - 1) % N]); }
  }
  /**
   * Seen from a point inside his neck: how far out he is that way (`h` round him, `el` up), as steps of 7.5° round and
   * 4° up from DOWN. For what lies on his shoulders: their tops are nearly level, so a level cut says little there.
   */
  dome(c: V): Float32Array {
    const P = this.p, t = this.tri, R = new Float32Array(N * EL), a = [0, 0, 0], b = [0, 0, 0], d = [0, 0, 0];
    for (let f = 0; f < t.length; f += 3) {
      const [i, j, k] = [t[f], t[f + 1], t[f + 2]];
      if (this.part[i] === 2 || this.part[i] > 2 || Math.abs(P[i * 3 + 1] - c.y) > 0.25 || Math.hypot(P[i * 3] - c.x, P[i * 3 + 2] - c.z) > 0.3) continue;
      const v = [i, j, k].map((q) => [P[q * 3] - c.x, P[q * 3 + 1] - c.y, P[q * 3 + 2] - c.z]), az = v.map((q) => Math.atan2(q[0], q[2])), el = v.map((q) => Math.atan2(q[1], Math.hypot(q[0], q[2])));
      for (const q of [1, 2]) az[q] -= TAU * Math.round((az[q] - az[0]) / TAU);
      for (let e = 0; e < 3; e++) { a[e] = v[1][e] - v[0][e]; b[e] = v[2][e] - v[0][e]; }
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], w = n[0] * v[0][0] + n[1] * v[0][1] + n[2] * v[0][2];
      for (let y = Math.max(0, Math.ceil((Math.min(...el) - DOWN) / STEP)); y <= Math.min(EL - 1, Math.floor((Math.max(...el) - DOWN) / STEP)); y++) for (let x = Math.ceil((Math.min(...az) / TAU) * N); x <= Math.floor((Math.max(...az) / TAU) * N); x++) {
        const E = DOWN + y * STEP, h = (x / N) * TAU; d[0] = Math.sin(h) * Math.cos(E); d[1] = Math.sin(E); d[2] = Math.cos(h) * Math.cos(E);
        const den = n[0] * d[0] + n[1] * d[1] + n[2] * d[2], r = Math.abs(den) < 1e-9 ? 0 : w / den, at = y * N + (((x % N) + N) % N);
        if (r <= 0 || r > 0.3 || r <= R[at]) continue;
        // inside the triangle?
        const q = [d[0] * r - v[0][0], d[1] * r - v[0][1], d[2] * r - v[0][2]], aa = a[0] * a[0] + a[1] * a[1] + a[2] * a[2], bb = b[0] * b[0] + b[1] * b[1] + b[2] * b[2], ab = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], qa = q[0] * a[0] + q[1] * a[1] + q[2] * a[2], qb = q[0] * b[0] + q[1] * b[1] + q[2] * b[2], D = aa * bb - ab * ab || 1e-12, s = (bb * qa - ab * qb) / D, u = (aa * qb - ab * qa) / D;
        if (s >= -0.02 && u >= -0.02 && s + u <= 1.02) R[at] = r;
      }
    }
    // gaps take the row above, then the whole is evened out
    for (let y = EL - 2; y >= 0; y--) for (let x = 0; x < N; x++) if (!R[y * N + x]) R[y * N + x] = R[(y + 1) * N + x];
    for (let pass = 0; pass < 3; pass++) { const o = R.slice(); for (let y = 0; y < EL; y++) for (let x = 0; x < N; x++) { const g = (yy: number, xx: number) => o[Math.max(0, Math.min(EL - 1, yy)) * N + ((xx + N) % N)]; R[y * N + x] = (2 * g(y, x - 1) + 2 * g(y, x + 1) + g(y - 1, x) + g(y + 1, x) + 3 * o[y * N + x]) / 9; } }
    return R;
  }
  /** The shares of the nearest point of his clothes or skin (never an arm's, unless `arms`). */
  near(x: number, y: number, z: number, arms = false): Skin {
    const P = this.p;
    let best = 0, d0 = Infinity;
    for (let i = 0; i < this.part.length; i++) {
      if ((this.part[i] === 1 && !arms) || this.part[i] === 2) continue;
      const dy = P[i * 3 + 1] - y; if (dy > 0.06 || dy < -0.06) continue;
      const d = (P[i * 3] - x) ** 2 + dy * dy + (P[i * 3 + 2] - z) ** 2;
      if (d < d0) { d0 = d; best = i; }
    }
    return [Array.from(this.si.slice(best * 4, best * 4 + 4)), Array.from(this.sw.slice(best * 4, best * 4 + 4))];
  }
}
/** A ring's radius between two of its angles. */
const on = (R: ArrayLike<number>, h: number) => { const f = ((((h / TAU) % 1) + 1) % 1) * N, i = Math.floor(f), k = f - i; return R[i % N] * (1 - k) + R[(i + 1) % N] * k; };
const mixSkin = (a: Skin, b: Skin, k: number): Skin => {
  const m = new Map<number, number>();
  for (const [[si, sw], w] of [[a, 1 - k], [b, k]] as [Skin, number][]) si.forEach((s, q) => { if (sw[q] * w > 0) m.set(s, (m.get(s) ?? 0) + sw[q] * w); });
  const top = Array.from(m).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((s, e) => s + e[1], 0) || 1, out: Skin = [[0, 0, 0, 0], [0, 0, 0, 0]];
  top.forEach(([s, w], q) => { out[0][q] = s; out[1][q] = w / sum; });
  if (!top.length) out[1][0] = 1;
  return out;
};

/** One person being dressed: what the makers below draw on. */
class Rack {
  readonly parts: THREE.BufferGeometry[] = [];
  readonly undo: (() => void)[] = [];
  readonly solid: Solid;
  readonly hips: V; readonly neck: V;
  /** The middle of him at the hips. */
  readonly cx: number; readonly cz: number;
  /** Away from the middle of him: which way a surface faces. */
  readonly out = (p: V) => new this.T.Vector3(p.x - this.cx, 0, p.z - this.cz);
  readonly cloth = (v: V) => this.solid.near(v.x, v.y, v.z);
  constructor(readonly T: Three, readonly p: Person3D) {
    this.solid = new Solid(T, p);
    this.hips = this.J("Hips"); this.neck = this.J("neck");
    this.cx = this.hips.x;
    const R = this.solid.slice(this.hips.y + 0.05, this.cx, this.hips.z);
    this.cz = this.hips.z + (R[0] - R[N / 2]) / 2;
  }
  J(name: string): V { return bindJoint(this.T, this.p, name) ?? new this.T.Vector3(); }
  bone(...names: [string, number][]): Skin { return sharesToSkin(this.p, names); }
  /** How far out he is there, clothes and all. */
  far(h: number, y: number, soft = 2) { return on(this.solid.slice(y, this.cx, this.cz, soft), h); }
  point(h: number, r: number, y: number): V { return new this.T.Vector3(this.cx + Math.sin(h) * r, y, this.cz + Math.cos(h) * r); }
  /** The point of a surface that is `x` metres to his left at that height. */
  face(x: number, y: number, r: (h: number) => number): V { let h = 0; for (let i = 0; i < 5; i++) h = Math.asin(Math.max(-0.96, Math.min(0.96, x / r(h)))); return this.point(h, r(h), y); }
  /** Painted, with whose bones carry each point. */
  add(g: THREE.BufferGeometry, color: string, skin: Skin | ((v: V) => Skin), o: { ink?: number; shine?: number; tint?: (v: V) => string | null; inkAt?: (v: V) => number } = {}) {
    const T = this.T, q = paint(T, g, twice(T, color), o.shine ?? 0, o.ink ?? 1), P = q.getAttribute("position") as THREE.BufferAttribute, n = P.count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4), v = new T.Vector3(), memo = new Map<string, Skin>();
    const C = q.getAttribute("color") as THREE.BufferAttribute, I = q.getAttribute("aInk") as THREE.BufferAttribute, tints = new Map<string, THREE.Color>();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i);
      let s: Skin;
      if (typeof skin === "function") { const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; s = memo.get(k) ?? skin(v); memo.set(k, s); } else s = skin;
      for (let k = 0; k < 4; k++) { SI[i * 4 + k] = s[0][k]; SW[i * 4 + k] = s[1][k]; }
      if (o.inkAt) I.setX(i, o.inkAt(v));
      const t = o.tint?.(v);
      if (t) { let c = tints.get(t); if (!c) { c = new T.Color(t); tints.set(t, c); } C.setXYZ(i, c.r, c.g, c.b); }
    }
    q.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4)); q.setAttribute("skinWeight", new T.BufferAttribute(SW, 4));
    this.parts.push(q);
  }
  /** A piece that has its own colours already. */
  keep(g: THREE.BufferGeometry, s: Skin) {
    const n = g.getAttribute("position").count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { SI[i * 4 + k] = s[0][k]; SW[i * 4 + k] = s[1][k]; }
    g.setAttribute("skinIndex", new this.T.Uint16BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new this.T.BufferAttribute(SW, 4));
    this.parts.push(g);
  }
  /** What hangs from the waist: the hips have it, and lower down the thigh of its side. */
  hang(top: number, sits = false): (v: V) => Skin {
    const legY = Math.min(this.J("LeftUpLeg").y, this.J("RightUpLeg").y), most = sits ? 0.96 : 0.8;
    return (v) => {
      const down = most * ease((legY + 0.05 - v.y) / (sits ? 0.16 : 0.3)), left = ease((v.x - this.cx) / 0.2 + 0.5), k = ease((top - 0.035 - v.y) / 0.13);
      const low = this.bone(["Hips", 1 - down], ["LeftUpLeg", down * left], ["RightUpLeg", down * (1 - left)]);
      return k >= 1 ? low : mixSkin(this.cloth(v), low, k);
    };
  }
  /** Takes away the clothes between two heights (nobody sees them under a coat), the arms left alone (`only`: of the outermost garment), and their collars. */
  hide(y0: number, y1: number, only: boolean, collars = false, y2 = y1) {
    const T = this.T, p = this.p, arm = p.body.skeleton.bones.map((b) => ARM.test(b.name));
    for (const o of p.body.parent!.children as THREE.SkinnedMesh[]) {
      if (!o.isSkinnedMesh || (o.name !== "Cloth" && o.name !== "ClothInk")) continue;
      const g = o.geometry, P = g.getAttribute("position"), si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), G = g.getAttribute("aGarment"), B = g.getAttribute("aBand"), ix = g.index;
      if (!ix) continue;
      let outer = -1;
      if (only && G) { let z = -Infinity; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y1) < 0.02 && Math.abs(P.getX(i) - this.cx) < 0.05 && P.getZ(i) > z) { z = P.getZ(i); outer = G.getX(i); } }
      const gone = new Uint8Array(P.count);
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i);
        if (collars && B && B.getX(i) >= COLLAR) { gone[i] = 1; continue; }
        if (y < y0 || y > y1 || (outer >= 0 && G && Math.abs(G.getX(i) - outer) > 0.1)) continue;
        let a = 0; for (let k = 0; k < 4; k++) if (arm[si.getComponent(i, k)]) a += sw.getComponent(i, k);
        if (a < 0.4) gone[i] = 1;
      }
      const stay: number[] = [];
      for (let f = 0; f < ix.count; f += 3) { const a = ix.getX(f), b = ix.getX(f + 1), c = ix.getX(f + 2); if (!(gone[a] && gone[b] && gone[c])) stay.push(a, b, c); }
      const cut = new T.BufferGeometry();
      for (const [name, a] of Object.entries(g.attributes)) cut.setAttribute(name, a as THREE.BufferAttribute);
      cut.setIndex(P.count > 65535 ? new T.Uint32BufferAttribute(stay, 1) : new T.Uint16BufferAttribute(stay, 1));
      // what stays near either end lies well inside the coat (the last row of it came through in a torn line when he sat or bent), and its ink is not drawn
      if (y2 > y1) {
        const A = P.clone() as THREE.BufferAttribute, sunk = new Uint8Array(P.count);
        for (let i = 0; i < P.count; i++) {
          const y = P.getY(i); if (y > y2 || y < y0 - 0.1 || (outer >= 0 && G && Math.abs(G.getX(i) - outer) > 0.1)) continue;
          let a = 0; for (let k = 0; k < 4; k++) if (arm[si.getComponent(i, k)]) a += sw.getComponent(i, k);
          const k = 0.03 * ease((y2 - y) / 0.045) * ease((y - (y0 - 0.1)) / 0.05) * (1 - ease((a - 0.1) / 0.3)); if (k <= 0) continue;
          const x = P.getX(i) - this.cx, z = P.getZ(i) - this.cz, l = Math.hypot(x, z) || 1; A.setXYZ(i, P.getX(i) - (x / l) * k, y, P.getZ(i) - (z / l) * k); if (k > 0.004) sunk[i] = 1;
        }
        cut.setAttribute("position", A);
        if (o.name === "ClothInk") { const line = inkWithout(stay, sunk); cut.setIndex(line); }
      }
      cut.boundingSphere = g.boundingSphere; cut.boundingBox = g.boundingBox;
      o.geometry = cut;
      this.undo.push(() => { cut.dispose(); });
    }
  }
}
const shade = (T: Three, hex: string, k: number) => `#${new T.Color(hex).multiplyScalar(k).getHexString()}`;
/** (rigid.ts `paint` darkens a colour once too often: three has already done it. Given like this, it comes out as asked.) */
const twice = (T: Three, hex: string) => `#${new T.Color(hex).convertLinearToSRGB().getHexString()}`;

// ── a coat ──

/** How far out a coat is at an angle and a height: his jacket's own surface at the top, its own shape at the hem. */
function coatShape(r: Rack, top: number, hem: number, flare: number) {
  const seat = r.hips.y - 0.03, wide = Math.max(r.far(Math.PI / 2, seat), r.far(-Math.PI / 2, seat)), front = r.far(0, seat), back = r.far(Math.PI, seat), n = 2.35;
  return (h: number, y: number) => {
    const t = Math.max(0, Math.min(1, (top - y) / (top - hem))), X = wide + 0.012 + flare * t, Z = (Math.cos(h) > 0 ? front + flare * 1.15 * t : back + flare * 1.75 * t) + 0.014;
    const own = 1 / Math.pow(Math.pow(Math.abs(Math.sin(h)) / X, n) + Math.pow(Math.abs(Math.cos(h)) / Z, n), 1 / n) + 0.005 * t * Math.sin(h * 7 + 0.6);
    const k = ease((top - y) / 0.17);
    return Math.max((r.far(h, top, 1) + 0.0015) * (1 - k) + own * k, r.far(h, Math.max(y, hem), 2) + 0.0015 + 0.012 * k);
  };
}
function coat(r: Rack, e: Extract<Extra, { kind: "coat" }>) {
  const T = r.T, long = e.long ?? 0.42, top = r.hips.y + (e.padded ? 0.26 : 0.055), hem = Math.max(r.J("LeftLeg").y - 0.12, r.hips.y - long), R = coatShape(r, top, hem, long < 0.3 ? 0.02 : 0.05), hang = r.hang(top, e.sits), dark = shade(T, e.color, 0.55);
  // (dark buttons on a dark coat are not there at all: his are horn)
  const dim = Math.max(...new T.Color(e.color).toArray()) < 0.16;
  const skin = (h: number, y: number) => (y > top ? r.far(h, y, 1) : R(h, y));
  collar(r, e);
  // the way the front falls open: from nothing at the waist to a hand's width at the hem
  const gap = (y: number) => (e.open ? 0.12 + 0.34 * ease((top - y) / (top - hem)) : 0);
  // a padded one is sewn across every 7 cm, and swells between the seams
  const ROW = 0.07, swell = (y: number) => (e.padded ? 0.011 * Math.pow(Math.abs(Math.sin(((top - y) / ROW) * Math.PI)), 0.6) * ease((top - y) / 0.03) : 0);
  // cloth that hangs: long soft folds that open towards the hem, and a seam down each side, so a dark coat is not one flat shape
  const fold = (h: number, y: number) => (e.padded ? 0 : Math.sin(h * 7 + 1.1 * Math.sin(h * 2 + 0.7) + (top - y) * 2.5) * ease((top - 0.03 - y) / 0.26));
  const wall = (k: number, flip: boolean) => paramSurface(T, e.padded ? 60 : 84, e.padded && !flip ? 56 : 12, (u, v) => { const y = top + (hem - top) * v, g = gap(y), h = g + u * (TAU - 2 * g); return r.point(h, R(h, y) + swell(y) * (flip ? 0 : 1) + 0.0045 * (1 + fold(h, y)) * ease((top - 0.03 - y) / 0.2) - k, y); }, { flip, wrapU: !e.open, out: r.out });
  r.add(wall(0, false), e.color, hang, { inkAt: (v) => ease((top - 0.02 - v.y) / 0.05), tint: e.padded ? (v) => (Math.abs(Math.sin(((top - v.y) / ROW) * Math.PI)) < 0.2 ? shade(T, e.color, 0.45) : null) : (v) => { const h = Math.atan2(v.x - r.cx, v.z - r.neck.z), side = Math.abs(Math.abs(h) - 1.62) < 0.055 && v.y < top - 0.02; return shade(T, e.color, side ? 0.62 : 1 + 0.2 * fold(h, v.y)); } });
  r.add(wall(0.006, true), shade(T, e.color, 0.5), hang, { ink: 0 });
  r.hide(hem + 0.07, top - 0.035, !!e.open, true, top);
  const strip = (h: number, w: number, y0: number, y1: number, off: number) => paramSurface(T, 3, 14, (u, v) => { const y = y0 + (y1 - y0) * v, a = h + (u - 0.5) * (w / 0.17); return r.point(a, skin(a, y) + off + (y < top ? swell(y) : 0), y); }, { out: r.out });
  if (e.zipped) r.add(strip(0, 0.012, top + 0.02, hem + 0.01, 0.004), dark, hang, { ink: 0 });
  else if (!e.open) r.add(strip(0.16, 0.007, top, hem + 0.004, 0.009), dark, hang, { ink: 0 });
  // two pockets, and big buttons down the front
  for (const s of [-1, 1]) r.add(paramSurface(T, 5, 3, (u, v) => { const y = r.hips.y - 0.045 - 0.042 * v + 0.012 * (u - 0.5), h = s * (0.62 + 0.62 * u); return r.point(h, R(h, y) + 0.005 + 0.003 * Math.sin(v * Math.PI) + 0.006, y); }, { out: r.out }), shade(T, e.color, dim ? 1.35 : 0.86), hang, { ink: 0.5 });
  if (!e.zipped && !e.open) for (const y of [r.hips.y + 0.115, r.hips.y - 0.02, r.hips.y - 0.15]) {
    const c = r.point(0.05, skin(0.05, y) + (y < top ? 0.012 : 0.006), y), b = new T.CylinderGeometry(0.0125, 0.0125, 0.006, 14); b.rotateX(Math.PI / 2); b.translate(c.x, c.y, c.z);
    r.add(b, dim ? "#8d7c66" : shade(T, e.color, 0.4), hang(c), { ink: 0.35, shine: 0.4 });
  }
  if (e.belt) {
    const y0 = r.hips.y + 0.085, y1 = r.hips.y + 0.04, B = (h: number) => Math.max(r.far(h, y0), r.far(h, y1), R(h, y1));
    r.add(paramSurface(T, 48, 4, (u, v) => r.point(u * TAU, B(u * TAU) + 0.004 + 0.006 * Math.sin(v * Math.PI), y0 + (y1 - y0) * v), { wrapU: true, out: r.out }), e.belt, r.cloth, { ink: 0.6 });
    const c = r.point(0.06, B(0.06) + 0.012, (y0 + y1) / 2), k = new T.BoxGeometry(0.05, 0.05, 0.01); k.translate(c.x, c.y, c.z);
    r.add(k, shade(T, e.belt, 0.55), r.cloth(c), { ink: 0.5, shine: 0.4 });
  }
}

/**
 * A coat's shoulders and collar. The clothes' own neck line can lie far out on the shoulders (on the older men's heads);
 * a coat's cloth goes up to the neck: a yoke on his shoulders' own shape, then the collar, folded down over it round the
 * back and open at the front (with his shirt's collar inside it), or standing and zipped to the chin.
 */
function collar(r: Rack, e: { color: string; trim?: string; shirt?: string; zipped?: boolean; tie?: string; hood?: boolean; open?: boolean }) {
  const T = r.T, c = new T.Vector3(r.neck.x, r.neck.y - 0.012, r.neck.z + 0.006), D = r.solid.dome(c), low = (r.p.meta.kit.collarY ?? r.neck.y - 0.03) - 0.022;
  const far = (h: number, el: number) => { const y = Math.max(0, Math.min(EL - 1.001, (el - DOWN) / STEP)), j = Math.floor(y), k = y - j; return on(D.subarray(j * N, j * N + N), h) * (1 - k) + on(D.subarray((j + 1) * N, (j + 1) * N + N), h) * k; };
  const point = (h: number, el: number, off: number) => { const R = far(h, el) + off; return new T.Vector3(c.x + Math.sin(h) * Math.cos(el) * R, c.y + Math.sin(el) * R, c.z + Math.cos(h) * Math.cos(el) * R); };
  // the way down to a height: how far to look down for it, at each angle
  const downTo = (h: number, y: number) => { let el = 0.6; while (el > DOWN && c.y + Math.sin(el) * far(h, el) > y) el -= 0.02; return el; };
  const memo = new Map<string, number>(), look = (h: number, y: number) => { const q = Math.round((h / TAU) * 96), k = `${((q % 96) + 96) % 96}|${y.toFixed(3)}`; let v = memo.get(k); if (v === undefined) { v = downTo((q / 96) * TAU, y); memo.set(k, v); } return v; };
  const smoothLook = (h: number, y: number) => { const f = (h / TAU) * 96, i = Math.floor(f), k = f - i, g = (j: number) => look((j / 96) * TAU, y); return g(i) * (1 - k) + g(i + 1) * k; };
  const base = (h: number) => r.neck.y + 0.004 - 0.016 * Math.cos(h), body = (v: V) => r.solid.near(v.x, v.y, v.z, true), away = (v: V) => new T.Vector3(v.x - c.x, (v.y - c.y) * 1.5, v.z - c.z);
  const yoke = (h0: number, h1: number, off: number, y1: (h: number) => number, color: string, ink: number) => r.add(paramSurface(T, Math.max(12, Math.round(((h1 - h0) / TAU) * 56)), 9, (u, v) => { const h = h0 + (h1 - h0) * u, a = smoothLook(h, base(h)), b = smoothLook(h, y1(h)); return point(h, a + (b - a) * v, off * (1 - 0.35 * v * v)); }, { out: away, wrapU: h1 - h0 > TAU - 0.01 }), color, body, { ink });
  // round the neck at a height above the yoke's edge, leaning out by `lean`
  const stand = (h: number, up: number, lean: number) => { const p = point(h, smoothLook(h, base(h)), 0.006 + lean); p.y += up; return p; };
  const neckSkin = (v: V) => mixSkin(body(v), r.bone(["neck", 1]), 0.35), dark = shade(T, e.color, 0.8);
  // `along`: a point that far down the yoke from its top edge
  const along = (h: number, s: number, off: number) => { let el = smoothLook(h, base(h)), p = point(h, el, off), left = s; for (let i = 0; i < 40 && left > 0; i++) { const q = point(h, el - 0.05, off), d = q.distanceTo(p); if (d >= left) return p.lerp(q, left / d); left -= d; el -= 0.05; p = q; } return p; };
  if (e.hood) {
    // a parka's: the hood lies on his back in one soft fold, fur round its edge
    const g0 = 0.75, w = (u: number) => g0 + (TAU - 2 * g0) * u;
    yoke(0, TAU, 0.008, (h) => low - 0.012 - 0.03 * Math.max(0, Math.cos(h)), e.color, 0.3);
    r.add(paramSurface(T, 40, 12, (u, v) => { const h = w(u), back = Math.pow(0.5 - 0.5 * Math.cos(h), 1.6), p = stand(h, 0.012 + 0.012 * back, 0.008).lerp(along(h, 0.05 + 0.13 * back, 0.012), v); return p.add(new T.Vector3(Math.sin(h), 0.55, Math.cos(h)).multiplyScalar((0.012 + 0.05 * back) * Math.pow(Math.sin(Math.min(1, v * 1.02) * Math.PI), 0.6))); }, { out: (v) => away(v).setY(0.05) }), e.color, body, { ink: 0.8 });
    r.add(paramSurface(T, 60, 7, (u, v) => { const h = w(u), a = v * TAU, back = 0.5 - 0.5 * Math.cos(h), q = 0.017 + 0.007 * back + 0.0025 * Math.sin(u * 150), m = stand(h, 0.02 + 0.014 * back, 0.016 + 0.01 * back); return m.add(new T.Vector3(Math.sin(h) * Math.cos(a) * q, Math.sin(a) * q, Math.cos(h) * Math.cos(a) * q)); }, { out: (v) => { const h = Math.atan2(v.x - c.x, v.z - c.z), back = 0.5 - 0.5 * Math.cos(h); return v.clone().sub(stand(h, 0.02 + 0.014 * back, 0.016 + 0.01 * back)); } }), e.trim ?? "#c2a57a", neckSkin, { ink: 0.7 });
    return;
  }
  if (e.zipped) {
    const high = 0.056;
    yoke(0, TAU, 0.009, () => low, e.color, 0.4);
    r.add(paramSurface(T, 48, 7, (u, v) => stand(u * TAU, (high + 0.012) * v - 0.012, 0.002 + 0.006 * v), { wrapU: true, out: away }), e.color, neckSkin, { ink: 0.7 });
    r.add(paramSurface(T, 48, 3, (u, v) => stand(u * TAU, high * (1 - 0.8 * v), 0.006 * (1 - v) - 0.007 * v), { wrapU: true, flip: true, out: away }), shade(T, e.color, 0.6), neckSkin, { ink: 0 });
    r.add(paramSurface(T, 2, 6, (u, v) => stand((u - 0.5) * 0.14, 0.001 + (high - 0.003) * v, 0.0045 + 0.006 * v), { out: away }), shade(T, e.color, 0.5), neckSkin, { ink: 0 });
    return;
  }
  const a0 = 0.62, shirt = e.shirt ?? "#7d8794";
  // (his shirt all the way down the V, narrowing with it: where a short piece ended over the cloth there was a ragged line)
  const front_ = paramSurface(T, 18, 14, (u, v) => { const h = (u - 0.5) * 2 * (0.62 - 0.58 * v), a = smoothLook(h, base(h)), b = smoothLook(h, low - 0.13); return point(h, a + (b - a) * v, 0.0118 - 0.002 * v); }, { out: away });
  // (one smooth front to the light: the lumps of the chest under it broke the shade on his shirt into a dark torn patch)
  { const N = front_.getAttribute("normal"), Q = front_.getAttribute("position"); for (let i = 0; i < N.count; i++) { const x = Q.getX(i) * 5, l = Math.hypot(x, 0.3, 1); N.setXYZ(i, x / l, 0.3 / l, 1 / l); } }
  r.add(front_, shirt, body, { ink: 0 });
  yoke(a0 + 0.12, TAU - a0 - 0.12, 0.011, () => low, e.color, 0.4);
  // his shirt's collar: two points at the front
  r.add(paramSurface(T, 40, 5, (u, v) => { const h = 0.025 + (TAU - 0.05) * u, tip = Math.exp(-Math.pow(Math.min(h, TAU - h) / 0.5, 2)), fall = 0.02 + 0.022 * tip; return v < 0.3 ? stand(h, 0.022 * (v / 0.3), 0.001) : stand(h, 0.022 - fall * ((v - 0.3) / 0.7) * 1.05, 0.002 + 0.012 * ((v - 0.3) / 0.7)); }, { out: away }), shade(T, shirt, 1.12), neckSkin, { ink: 0.35 });
  if (e.tie) {
    const y0 = base(0) + 0.004, y1 = low - 0.155, front = (x: number, y: number) => { const h = Math.asin(Math.max(-0.9, Math.min(0.9, x / 0.09))); return point(h, smoothLook(h, y), 0.0165); };
    r.add(paramSurface(T, 2, 8, (u, v) => front((u - 0.5) * (v > 0.8 ? 0.0404 * (1 - (v - 0.8) / 0.2) : 0.026 + 0.018 * v), y0 + (y1 - y0) * v), { out: away }), e.tie, body, { ink: 0.3 });
    r.add(paramSurface(T, 4, 4, (u, v) => { const p = front((u - 0.5) * (0.036 - 0.012 * v), y0 + 0.004 - 0.03 * v); p.z += 0.007 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI); return p; }, { out: away }), shade(T, e.tie, 0.8), body, { ink: 0.3 });
  }
  // the coat's: up at the back of the neck, over, and down onto the yoke; its ends run out along the front
  const roll = (h: number, v: number) => {
    const back = 0.5 - 0.5 * Math.cos(h), up = 0.012 + 0.028 * back, over = 0.062 - 0.012 * back;
    if (v < 0.35) return stand(h, up * Math.sin((v / 0.35) * (Math.PI / 2)), 0.007);
    const k = (v - 0.35) / 0.65;
    return stand(h, up, 0.007).lerp(along(h, over, 0.017), k).add(new T.Vector3(Math.sin(h), 0.35, Math.cos(h)).multiplyScalar(0.012 * Math.sin(k * Math.PI)));
  };
  r.add(paramSurface(T, 44, 9, (u, v) => roll(a0 + (TAU - 2 * a0) * u, v), { out: away }), dark, neckSkin, { ink: 0.8 });
  // the lapels: along the edge of the opening (clothes/outfits.ts: a V 27 cm deep, 11 cm to each side), widest near the top, with their notch
  const y1 = low + 0.04, y0 = low + 0.018 - 0.262;
  // where the two fronts cross under the V: one clean overlap down to the skirt (his shirt came through the join in scraps)
  const foot = r.hips.y + 0.04;
  if (!e.open) r.add(paramSurface(T, 5, 14, (u, v) => { const y = y0 + 0.03 + (foot - y0 - 0.03) * v, w = 0.012 + 0.024 * ease(v / 0.2); return r.face((u - 0.5) * 2 * w, y, (h) => r.far(h, y, 2) + 0.006); }, { out: r.out }), e.color, body, { ink: 0.35 });
  for (const s of [-1, 1]) r.add(paramSurface(T, 4, 16, (u, v) => {
    const y = y0 + (y1 - y0) * v, edge = 0.11 * Math.min(1, 1 - (low + 0.018 - y) / 0.27) - 0.004 - 0.016 * ease((v - 0.8) / 0.2), wide = 0.058 * Math.pow(v, 0.7) * (v > 0.9 ? 1 - (v - 0.9) * 4 : 1);
    return r.face(s * (edge + wide * u), y, (h) => r.far(h, y, 2) + 0.007 + 0.004 * Math.sin(u * Math.PI));
  }, { out: r.out }), dark, body, { ink: 0.7 });
}

// ── an apron, a lanyard, a scarf, a strapped knee ──

/** A flat band along a line on his front. */
function ribbon(r: Rack, line: (k: number) => V, w: number, n = 10): THREE.BufferGeometry {
  const T = r.T;
  return paramSurface(T, 1, n, (u, v) => { const p = line(v), along = line(Math.min(1, v + 0.02)).sub(line(Math.max(0, v - 0.02))).normalize(), across = new T.Vector3().crossVectors(along, r.out(p).normalize()).normalize(); return p.addScaledVector(across, (u - 0.5) * w); }, { out: r.out });
}
function apron(r: Rack, e: { color: string; color2?: string; sits?: boolean; phone?: boolean }) {
  const T = r.T, waist = r.hips.y + 0.07, hem = r.hips.y - 0.36, chest = r.hips.y + 0.33, R = coatShape(r, waist, hem - 0.05, 0.02), hang = r.hang(waist, e.sits), low = (v: V) => (v.y < waist ? hang(v) : r.cloth(v)), tape = e.color2 ?? shade(T, e.color, 0.8);
  const half = (y: number) => (y > waist ? 0.105 + 0.075 * (1 - ease((y - waist) / 0.12)) : 0.18), face = (x: number, y: number) => r.face(x, y, (h) => (y > waist ? r.far(h, y, 3) : R(h, y)) + 0.009);
  r.add(paramSurface(T, 14, 18, (u, v) => { const y = chest + (hem - chest) * v; return face((u * 2 - 1) * half(y), y); }, { out: r.out }), e.color, low, { ink: 0.8 });
  r.add(paramSurface(T, 40, 2, (u, v) => r.point(u * TAU, r.far(u * TAU, waist) + 0.005 + 0.003 * Math.sin(v * Math.PI), waist + 0.008 - 0.016 * v), { wrapU: true, out: r.out }), tape, low, { ink: 0.3 });
  // a pocket on the chest, a wide one at the waist
  const patch = (x: number, y: number, w: number, h: number, off: number) => paramSurface(T, 6, 4, (u, v) => { const p = face(x + (u - 0.5) * w, y - v * h), q = r.out(p).normalize(); return p.addScaledVector(q, off); }, { out: r.out });
  r.add(patch(0.045, chest - 0.05, 0.085, 0.09, 0.005), tape, low, { ink: 0.4 }); r.add(patch(0, waist - 0.075, 0.26, 0.12, 0.006), tape, low, { ink: 0.4 });
  if (e.phone) { r.add(patch(0.045, chest + 0.012, 0.074, 0.075, 0.0035), "#dfe7ea", low, { ink: 0.5, shine: 0.5 }); r.add(patch(0.045, chest - 0.006, 0.046, 0.05, 0.0045), "#1b1d22", low, { ink: 0.2, shine: 0.6 }); }
  for (const s of [-1, 1]) r.add(ribbon(r, (k) => face(s * (0.095 - 0.03 * k), Math.min(chest + (r.neck.y + 0.005 - chest) * k, r.neck.y - 0.01)), 0.016), tape, low, { ink: 0.3 });
}
function lanyard(r: Rack, e: { color: string }) {
  const T = r.T, y0 = r.neck.y - 0.015, y1 = r.neck.y - 0.3, face = (x: number, y: number) => r.face(x, y, (h) => r.far(h, y) + 0.008);
  for (const s of [-1, 1]) r.add(ribbon(r, (k) => face(s * (0.072 * (1 - k) + 0.006), y0 + (y1 - y0) * k), 0.012), e.color, r.cloth, { ink: 0.25 });
  const c = face(0, y1 - 0.045), card = new T.BoxGeometry(0.058, 0.086, 0.004), pic = new T.BoxGeometry(0.03, 0.034, 0.002);
  card.translate(c.x, c.y, c.z + 0.004); pic.translate(c.x, c.y + 0.012, c.z + 0.0075);
  r.add(card, "#f2f1ea", r.cloth(c), { ink: 0.5 }); r.add(pic, shade(T, e.color, 0.7), r.cloth(c), { ink: 0 });
}
function scarf(r: Rack, e: { color: string; color2: string }) {
  const T = r.T, y = r.neck.y + 0.012, nx = r.neck.x, nz = r.neck.z, S = r.solid.slice(y - 0.01, nx, nz, 3), rad = (h: number) => Math.min(0.105, on(S, h)) + 0.02, dip = (h: number) => 0.022 * (0.5 + 0.5 * Math.cos(h)), stripe = (k: number) => (Math.floor(k) % 2 ? e.color2 : e.color);
  // round the neck: a fat roll, lower in front; then its two ends down his chest
  r.add(paramSurface(T, 44, 10, (u, v) => { const h = u * TAU, a = v * TAU, rr = rad(h) + 0.021 * Math.cos(a); return new T.Vector3(nx + Math.sin(h) * rr, y - dip(h) + 0.036 * Math.sin(a), nz + Math.cos(h) * rr); }, { wrapU: true, out: (p) => { const h = Math.atan2(p.x - nx, p.z - nz), rr = rad(h); return new T.Vector3(p.x - nx - Math.sin(h) * rr, p.y - y + dip(h), p.z - nz - Math.cos(h) * rr); } }),
    e.color, (v) => mixSkin(r.cloth(v), r.bone(["neck", 1]), 0.45), { tint: (v) => stripe((Math.atan2(v.x - nx, v.z - nz) / TAU + 1) * 10) });
  for (const [x, len] of [[0.05, 0.34], [-0.035, 0.27]]) r.add(paramSurface(T, 4, 14, (u, v) => { const yy = y - 0.03 - len * v; return r.face(x + (u - 0.5) * 0.072, yy, (h) => r.far(h, yy) + 0.016); }, { out: r.out }), e.color, r.cloth, { tint: (v) => stripe((y - v.y) / 0.045) });
}
function strap(r: Rack, e: { color: string }) {
  const T = r.T, K = r.J("LeftLeg"), y0 = K.y + 0.075, y1 = K.y - 0.05;
  r.add(paramSurface(T, 28, 5, (u, v) => { const y = y0 + (y1 - y0) * v, h = u * TAU, rr = Math.min(0.12, on(r.solid.slice(y, K.x, K.z, 1, 3), h)) + 0.004 + 0.003 * Math.sin(v * Math.PI); return new T.Vector3(K.x + Math.sin(h) * rr, y, K.z + Math.cos(h) * rr); }, { wrapU: true, out: (p) => new T.Vector3(p.x - K.x, 0, p.z - K.z) }),
    e.color, (v) => { const k = ease((y0 - v.y) / (y0 - y1)); return r.bone(["LeftUpLeg", 1 - k], ["LeftLeg", k]); }, { ink: 0.6 });
}

/** Sliders: a flat sole under each foot and one wide strap over it. (His socks are the boots' own shape in the socks' colour.) */
function sliders(r: Rack, e: { color: string }) {
  const T = r.T, S = r.solid;
  // (the sock ends where a boot would begin: up to there the foot is sock too, or a ring of bare skin shows round each ankle)
  const lines = r.p.u?.uLines as { value: THREE.Vector4 } | undefined; if (lines) { lines.value = lines.value.clone(); lines.value.z += 0.03; }
  for (const leg of [3, 4]) {
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
    for (let i = 0; i < S.part.length; i++) if (S.part[i] === leg && S.p[i * 3 + 1] < 0.06) { x0 = Math.min(x0, S.p[i * 3]); x1 = Math.max(x1, S.p[i * 3]); z0 = Math.min(z0, S.p[i * 3 + 2]); z1 = Math.max(z1, S.p[i * 3 + 2]); }
    if (x1 < x0) continue;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2 + 0.005, Z = (z1 - z0) / 2 + 0.008, rim = (a: number) => { const s = Math.sin(a), c = Math.cos(a), k = 1 / Math.pow(Math.pow(Math.abs(s), 2.6) + Math.pow(Math.abs(c), 2.6), 1 / 2.6); return [cx + s * k * X * (c > 0 ? 1 : 0.88), cz + c * k * Z]; };
    const mid = new T.Vector3(cx, 0.01, cz), out = (p: V) => p.clone().sub(mid);
    r.add(paramSurface(T, 36, 6, (u, v) => { const [x, z] = rim(u * TAU), k = v < 0.2 ? v / 0.2 : v > 0.8 ? (1 - v) / 0.2 : 1, y = v < 0.2 ? -0.011 : v > 0.8 ? 0.02 : -0.011 + 0.031 * ((v - 0.2) / 0.6); return new T.Vector3(cx + (x - cx) * k, y, cz + (z - cz) * k); }, { wrapU: true, out }), shade(T, e.color, 0.8), r.cloth, { ink: 0.7 });
    // how high the foot is under the strap, by angle over it
    const zc = z1 - 0.1, B = 14, over = new Float32Array(B + 1).fill(0.03);
    for (let i = 0; i < S.part.length; i++) if (S.part[i] === leg && Math.abs(S.p[i * 3 + 2] - zc) < 0.045 && S.p[i * 3 + 1] < 0.16) { const x = S.p[i * 3] - cx, y = Math.max(0, S.p[i * 3 + 1] - 0.01), b = Math.round((Math.atan2(y, x) / Math.PI) * B); over[b] = Math.max(over[b], Math.hypot(x, y)); }
    const g = (a: number) => { const f = (a / Math.PI) * B, i = Math.min(B - 1, Math.floor(f)), k = f - i; return over[i] * (1 - k) + over[i + 1] * k; };
    r.add(paramSurface(T, 16, 5, (u, v) => { const a = Math.PI * u, R = (g(Math.max(0, a - 0.2)) + g(a) + g(Math.min(Math.PI, a + 0.2))) / 3 + 0.006 + 0.003 * Math.sin(v * Math.PI); return new T.Vector3(cx + Math.cos(a) * R, 0.01 + Math.sin(a) * R, zc - 0.038 + 0.076 * v); }, { out: (p) => new T.Vector3(p.x - cx, p.y - 0.01, 0) }), e.color, r.cloth, { ink: 0.7 });
  }
}

// ── on the head ──

/** A flat cap: low, wider than the head, falling forward to a short stiff peak it nearly covers (in the crown's own frame). */
const FLAT: CrownSpec = { ...CAP, prof: (u) => Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, u), 2.2)), 1 / 2.2), hScale: 0.94, maxH: 1.05, frontUpFH: 0.13, clear: 0.005 };
/** (the hair and skull under it are pressed in a little lower than its top) */
const FLAT_PRESS: CrownSpec = { ...FLAT, prof: (u) => 0.92 * FLAT.prof(u / 0.84) };
function flatCap(r: Rack, e: { color: string; color2?: string }) {
  const T = r.T, fit = bodyFit(r.p);
  if (!fit) return;
  const f = fitCrown(T, fit.head, FLAT), head = r.bone(["Head", 1]), up = new T.Vector3(0, 1, 0);
  const ring = (a: number) => { const s = Math.sin(a), c = Math.cos(a), k = 1 / Math.pow(Math.pow(Math.abs(s), 2.4) + Math.pow(Math.abs(c), 2.4), 1 / 2.4); return [s * k, c * k]; };
  const roof = (z: number) => 0.93 - 0.08 * Math.max(0, -z) - 0.42 * Math.pow(Math.max(0, z), 2), TUCK = 0.16;
  const dome = (a: number, v: number) => {
    const [x, z] = ring(a), wide = 1.075 + 0.14 * Math.max(0, z), k = v < TUCK ? v / TUCK : 1, th = v < TUCK ? 0 : (((v - TUCK) / (1 - TUCK)) * Math.PI) / 2, grow = v < TUCK ? 1 + (wide - 1) * k : wide * Math.pow(Math.cos(th), 0.8), Z = z * grow;
    return new T.Vector3(x * grow, roof(Math.min(1.1, Z)) * (0.16 * k + 0.84 * Math.pow(Math.sin(th), 0.92)), Z);
  };
  const peak = (x: number, t: number, under: number) => { const [bx, bz] = ring(x * 1.02), len = 0.36 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.6)), 0.6) * t; return new T.Vector3(bx + Math.sin(x) * 0.12 * len, 0.1 - 0.22 * len - 0.14 * x * x * t - under, bz + len); };
  // a check in the tweed: two shades, square by square
  const two = e.color2 ?? shade(T, e.color, 0.84), q = new T.Vector3(), check = (v: V) => { q.copy(v).applyMatrix4(f.inv); return (Math.floor((q.x + 4) * 5) + Math.floor((q.z + 4) * 5)) % 2 ? two : null; };
  const put = (g: THREE.BufferGeometry, color: string, tweed: boolean) => { g.applyMatrix4(f.m); r.add(g, color, head, tweed ? { tint: check } : {}); };
  put(paramSurface(T, 48, 14, (u, v) => dome(u * TAU, v), { wrapU: true, up }), e.color, true);
  put(paramSurface(T, 24, 6, (u, v) => peak(u * 2 - 1, v, 0), { out: () => up }), e.color, true);
  put(paramSurface(T, 24, 6, (u, v) => peak(u * 2 - 1, v, 0.05), { flip: true, out: () => up }), shade(T, e.color, 0.6), false);
  r.undo.push(coverHead(T, r.p, crownPress(T, FLAT_PRESS, f)).undo);
}
function cap(r: Rack, e: { color: string; color2?: string }) {
  const T = r.T, fit = bodyFit(r.p), b = fit && buildCrown(T, fit.head, CAP, { main: twice(T, e.color), second: twice(T, shade(T, e.color, 0.6)), detail: twice(T, e.color2 ?? "#f2efe6"), shine: 0 });
  if (!b) return;
  r.keep(b.geo, r.bone(["Head", 1]));
  r.undo.push(coverHead(T, r.p, crownPress(T, CAP, b.fit)).undo);
}
const CLEAR = "#ff00fe";
/** Glasses you can see his eyes through: the game's own, without the dark lenses. `up`: pushed up on his hair. */
function glasses(r: Rack, up: boolean, color = up ? "#1b1d22" : "#4a3422") {
  const T = r.T, fit = bodyFit(r.p);
  if (!fit) return;
  const H = fit.head, eyeY = (r.p.meta as { face?: { eyeY?: number } }).face?.eyeY ?? H.eye[1] / 1000, b = buildGlasses(T, H, eyeY, { frame: twice(T, color), lens: up ? twice(T, "#20242c") : CLEAR, arm: twice(T, color), shine: up ? 0.8 : 0.3 });
  if (!b) return;
  if (!up) { r.keep(without(T, b.geo, CLEAR), sharesToSkin(r.p, H.fw)); return; }
  // off his nose and onto the front of his hair, tipped back
  const [ox, oy, oz] = b.rigid.o;
  b.geo.applyMatrix4(new T.Matrix4().makeTranslation(ox, H.c[1] / 1000 + 0.105, oz - 0.052).multiply(new T.Matrix4().makeRotationX(-0.62)).multiply(new T.Matrix4().makeTranslation(-ox, -oy, -oz)));
  r.keep(b.geo, r.bone(["Head", 1]));
}
/** Without the triangles of one colour. */
function without(T: Three, g: THREE.BufferGeometry, hex: string): THREE.BufferGeometry {
  const c = new T.Color(hex).convertSRGBToLinear(), C = g.getAttribute("color") as THREE.BufferAttribute, stay: number[] = [], out = new T.BufferGeometry();
  for (let i = 0; i < C.count; i += 3) if (Math.abs(C.getX(i) - c.r) + Math.abs(C.getY(i) - c.g) + Math.abs(C.getZ(i) - c.b) > 0.01) stay.push(i, i + 1, i + 2);
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const A = new Float32Array(stay.length * a.itemSize); stay.forEach((s, i) => { for (let k = 0; k < a.itemSize; k++) A[i * a.itemSize + k] = a.getComponent(s, k); }); out.setAttribute(name, new T.BufferAttribute(A, a.itemSize)); }
  g.dispose();
  return out;
}

/** For ActorLook.extras: puts them on once he is dressed. */
export function wearExtras(list: Extra[]): NonNullable<ActorLook["extras"]> {
  return (three, p) => {
    const T = three as Three;
    try {
      const r = new Rack(T, p);
      for (const e of list) switch (e.kind) {
        case "coat": coat(r, e); break;
        case "collar": collar(r, e); r.hide(9, 9, false, true); break;
        case "flat-cap": flatCap(r, e); break;
        case "cap": cap(r, e); break;
        case "glasses": case "sunglasses-up": glasses(r, e.kind === "sunglasses-up", e.color); break;
        case "apron": apron(r, e); break;
        case "lanyard": lanyard(r, e); break;
        case "scarf": scarf(r, e); break;
        case "strap": strap(r, e); break;
        case "sliders": sliders(r, e); break;
      }
      const g = r.parts.length ? mergeGeometries(r.parts, false) : null;
      r.parts.forEach((x) => x.dispose());
      if (!g) return null;
      g.computeBoundingSphere();
      // his own clothes lie inside a coat or an apron, and move with it (style3d/toon/clothes/layers.ts)
      if (list.some((e) => e.kind === "coat" || e.kind === "apron")) {
        const own = (n: string) => p.body.parent!.children.find((o) => o.name === n) as THREE.SkinnedMesh | undefined, cloth = own("Cloth"), line = own("ClothInk");
        if (cloth && line) { const u = wearUnder(T, cloth.geometry, line.geometry, g, 0.006, 0); cloth.geometry = u.cloth; line.geometry = u.ink; r.undo.push(() => { u.cloth.dispose(); u.ink.dispose(); }); }
      }
      const under = (p.body.parent!.children.find((o) => o.name === "Cloth") as THREE.Mesh | undefined)?.material as THREE.Material | undefined, mat = accessoryMaterial(T, list.some((e) => e.kind === "coat" || e.kind === "collar") ? under?.userData.cloth : undefined), mesh = new T.SkinnedMesh(g, mat);
      mesh.name = "StoryWear"; mesh.frustumCulled = false; mesh.castShadow = p.body.castShadow;
      p.body.parent!.add(mesh);
      mesh.bind(p.body.skeleton, p.body.bindMatrix);
      const ink = accessoryInk(T, mesh);
      return { dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); (ink?.material as THREE.Material | undefined)?.dispose(); r.undo.forEach((f) => f()); } };
    } catch (err) { console.info("[story] he goes without:", list.map((e) => e.kind).join(" "), String(err)); return null; }
  };
}
