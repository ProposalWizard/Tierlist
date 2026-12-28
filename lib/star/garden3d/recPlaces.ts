/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * GARDEN LEVELS 2 TO 5, EACH A PLACE OF ITS OWN (Harry, 25 Dec 2026: "each level needs its own first view and its own big
 * thing"; RUL-3D-015). The garden itself is level 1's (./rec.ts); this is what the new areas west of it look like, and
 * where you stand when you come out: a level's own place, not the gate.
 *
 *   2  first light: the stable yard, wet setts, lamps still on, a groom at the horse's head
 *   3  a breezy noon: the riding field on a show day, a striped marquee, a windmill turning, a girl on a pony at the jump
 *   4  the last gold of the day: the race track, a full grandstand, five horses coming round
 *   5  dusk: a hot-air balloon standing lit in the corner of the field, strings of bulbs, more balloons up already
 *
 * Doors, fences, jumps, rails and the horse stay ./levelZones.ts's own. The light of each is ./recLook.ts PLACES.
 */
import { Bag, bodyRings, Decals, Glows, Limbs, loftGeo, Loop, mixHex, passer, rand, tone, type Joint, type LimbAdd, type P3 } from "../cutscene/storyOutKit";
import { BARN, FIELD, TRACK, trackPoint, ZONE_A } from "./levelLayout";
import { barrow, shrub } from "./recThings";
import { cell } from "./recPaint";
import { LIT, PaintBag } from "./recTown";
import type { RecLook } from "./recLook";

/** Where you stand at each level when you come out from Home, and which way you look. (Out of a door: that door, as before.) */
export const PLACE_START: Record<number, { x: number; z: number; yaw: number }> = {
  2: { x: -30.9, z: 1.9, yaw: Math.PI + 0.1 },
  3: { x: -48.6, z: -1.8, yaw: Math.atan2(-16, -11.5) },
  4: { x: -49.0, z: -1.8, yaw: Math.atan2(-15, -21) },
  5: { x: -50.2, z: 13.4, yaw: Math.PI + 0.07 },
};
const POLES3: [number, number][] = [[FIELD[1] - 1.2, -6.4], [-54.5, -12.6], [-61.5, -17.6], [-71, -18.8], [-81, -18.8]];
/** Lanterns stood either side of the way to the balloon. */
export const LANTERNS5: [number, number][] = [[-51.9, 9.6], [-48.5, 9.6], [-51.1, 5.2], [-48.4, 5.2], [-50.9, -9.4], [-49, -9.4], [-51.6, -13.2], [-49.4, -13.2]];
const BULBS5: [number, number][][] = [[[-47.3, 10.4], [-47.2, 5.6], [-47.2, 0.9], [-47.2, -5.4], [-47.3, -10], [-47.8, -14.8]], [[-60.4, 8.7], [-56.3, 3.6], [-55.8, -1.6], [-57.2, -6.4], [-58, -17.4]]];
/** Where you cannot walk out there, [x0, x1, z0, z1] (on foot; the horse keeps its own). */
export function placeSolids(level: number): [number, number, number, number][] {
  if (level < 2) return [];
  const at = (x: number, z: number, r: number): [number, number, number, number] => [x - r, x + r, z - r, z + r], cx = (BARN.x0 + BARN.x1) / 2, out = [cx - 4.1, cx + 1.75, cx + 4.05].map((x) => at(x, BARN.z1 + 0.52, 0.33));
  out.push(at(-28.7, -3.3, 0.55), at(-33.35, -6.7, 0.3), at(-32.95, -5.8, 0.4), at(-28.1, -5.6, 0.2));
  if (level === 3) out.push(...POLES3.map(([x, z]) => at(x, z, 0.12)), [-81, -56, -19.8, -17.8]);
  if (level === 4) out.push([-69, -57, -19.9, -18.6]);
  if (level >= 5) out.push(...LANTERNS5.map(([x, z]) => at(x, z, 0.14)), ...BULBS5.flat().map(([x, z]) => at(x, z, 0.12)), at(-52.6, -17.6, 1.9), [-55.6, -49.5, -16, -14.3]);
  return out;
}
export interface PlaceBags { /** The yard's own things, apart, so they are not drawn when you look the other way. */ yard: PaintBag; /** The open country past the last hedge. */ hills: PaintBag; land: Bag; paint: PaintBag; soft: PaintBag; green: Bag; marks: Decals; town: { brick: Bag; slate: Bag; paint: PaintBag } }
export interface Place { movers: any[]; update(t: number, dt: number, seen: (x: number, y: number, z: number, r: number) => boolean, you: { x: number; z: number } | null): void; dispose(): void }

/** Open country past the last hedge: slopes going up and off into the haze, and trees on them. */
function country(G: Bag, L: RecLook, level: number) {
  const r = rand(5), far = level >= 3, C = far ? [-80, 0] : [-35, 0], hx = far ? 39 : 17, hz = far ? 27 : 19, N = 26, a0 = far ? 0.2 : 0.3;
  const R = [0, 7, 16, 28, 44, 66], H = [0, 0.5, 2.4, 5.4, 8.6, 12.5], at = (i: number, j: number): P3 => { const a = (a0 + (2 - 2 * a0) * (i / N)) * Math.PI, w = Math.sin(i * 0.9) * 0.5 + Math.sin(i * 0.37 + j) * 0.5; return [C[0] + Math.cos(a) * (hx + R[j]), H[j] * (1 + 0.32 * w) - (j ? 0 : 0.03), C[1] + Math.sin(a) * (hz + R[j])]; };
  // the slopes wear one picture (recPaint.ts hillsPicture): fields, hedgerows, sheep, a lane, all going off into the haze
  const V = [512, 446, 352, 236, 122, 4].map((v) => 1 - v / 768), U = (i: number) => (i / N) * 2;
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { G.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), "#ffffff", { cell: [U(i), V[j], U(i + 1), V[j + 1]] }); }
  // and trees stood on them: near clumps low down, hazier ones along the top
  for (let k = 0; k < 44; k++) { const back = k % 5 < 2, j = back ? 4 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3), i = Math.floor(((k + r() * 0.8) / 44) * N), p = at(i, Math.min(j, 5)), q = at(i + 1, Math.min(j, 5)), t = r(), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t - 0.25, z = p[2] + (q[2] - p[2]) * t, w = back ? 13 + r() * 5 : 8 + r() * 4, a = Math.atan2(C[0] - x, C[1] - z), dx = Math.cos(a) * w * 0.5, dz = -Math.sin(a) * w * 0.5, c = Math.floor(r() * 8), u0 = (c * 256 + 3) / 2048, u1 = (c * 256 + 253) / 2048, v0 = 1 - (512 + (back ? 128 : 0) + 126) / 768, v1 = 1 - (512 + (back ? 128 : 0) + 3) / 768;
    G.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + w * 0.5, z + dz], [x - dx, y + w * 0.5, z - dz], "#ffffff", { cell: [u0, v0, u1, v1] }); }
}

/** Leaves along a clipped hedge, so its top is not a ruled line. */
function hedgeTop(g: Bag, x0: number, z0: number, x1: number, z1: number, L: RecLook, seed: number) {
  const r = rand(seed), len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.25), yaw = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i < n; i++) { const k = (i + r()) / n; shrub(g, "shrub", x0 + (x1 - x0) * k, 1.02 + r() * 0.2, z0 + (z1 - z0) * k, 1.5 + r() * 0.7, 0.9 + r() * 0.35, yaw + (r() - 0.5) * 0.7, L.shrubs[i % L.shrubs.length], false); }
}

/** Little flags on a string from a to b, sagging. */
function bunting(S: PaintBag, a: P3, b: P3, sag: number, cols: string[], size = 0.26) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(len / (size * 1.55))), at = (k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
  for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 0.8) / n), m: P3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - size * 1.15, (p[2] + q[2]) / 2]; S.quad(p, m, m, q, cols[i % cols.length]); }
  for (let i = 0; i < 6; i++) S.rod(at(i / 6), at((i + 1) / 6), 0.008, "#e9e4d6", 3);
}
function flag(P: PaintBag, x: number, y: number, z: number, h: number, col: string, w = 0.9) {
  P.rod([x, y, z], [x, y + h, z], 0.025, "#e8e4da", 4); const n = 4, p = (i: number, v: number): P3 => [x + (w * i) / n, y + h - v * 0.5 - i * 0.02, z + Math.sin(i * 1.6) * 0.07];
  for (let i = 0; i < n; i++) P.quad(p(i, 1), p(i + 1, 1), p(i + 1, 0), p(i, 0), i % 2 ? tone(col, -0.08) : col);
}

/** A horse at the gallop with somebody up, about 700 triangles: his silks take the colour. Faces +z. */
function racer(T: any, coat: string, o: { pony?: boolean } = {}): (add: LimbAdd) => void {
  return (add) => {
    const dark = tone(coat, -0.62), k = o.pony ? 0.8 : 1, silk = "kit";
    const along = (rings: [number, number, number, number][], sides: number, c: string, j?: Joint) => add(loftGeo(T, rings.map(([z, y, rx, ry]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [Math.cos(a) * rx * k, (y + Math.sin(a) * ry) * k, z * k] as P3; }))), c, j);
    along([[-0.86, 1.22, 0.1, 0.13], [-0.72, 1.2, 0.24, 0.27], [-0.4, 1.17, 0.28, 0.31], [0, 1.12, 0.29, 0.32], [0.4, 1.14, 0.27, 0.34], [0.66, 1.2, 0.2, 0.28], [0.8, 1.28, 0.12, 0.18]], 8, coat);
    along([[0.56, 1.3, 0.11, 0.24], [0.86, 1.52, 0.09, 0.19], [1.08, 1.7, 0.075, 0.14], [1.16, 1.78, 0.07, 0.11]], 6, coat); // neck
    along([[1.06, 1.76, 0.075, 0.1], [1.2, 1.78, 0.088, 0.12], [1.4, 1.68, 0.066, 0.085], [1.58, 1.58, 0.055, 0.062], [1.62, 1.565, 0.03, 0.035]], 6, coat); // head
    along([[0.62, 1.52, 0.018, 0.08], [0.9, 1.74, 0.018, 0.08], [1.1, 1.9, 0.018, 0.06]], 5, dark); // mane
    for (const s of [-1, 1]) { const e = new T.ConeGeometry(0.035, 0.13, 4); e.translate(s * 0.05, 1.94, 1.1); e.scale(k, k, k); add(e, coat); }
    const tl = new T.TubeGeometry(new T.CatmullRomCurve3([[0, 1.3, -0.84], [0, 1.3, -1.1], [0.02, 1.12, -1.34], [0.03, 0.9, -1.5]].map((p) => new T.Vector3(p[0] * k, p[1] * k, p[2] * k))), 7, 0.06 * k, 5); add(tl, dark);
    for (const s of [-1, 1]) for (const [z, ph] of [[0.5, s > 0 ? 0.5 : 0], [-0.62, s > 0 ? 3.4 : 2.9]] as [number, number][]) {
      const f = z > 0, X = s * 0.15 * k, hip: [number, number, number, number] = [1.02 * k, z * k, -0.85, ph], kn: [number, number, number, number] = [0.55 * k, z * k, f ? 0.8 : -0.75, ph + 1.3];
      add(bodyRings(T, ([[0.52, 0.055, 0.07, z], [0.8, 0.085, 0.12, z], [1.06, 0.1, 0.17, z]] as [number, number, number, number][]).map(([y, a, b, c]) => [y * k, a * k, b * k, c * k] as [number, number, number, number]), 6, X), coat, { a: hip, rest: [0, 0] });
      add(bodyRings(T, ([[0.0, 0.055, 0.075, z + 0.02], [0.09, 0.045, 0.06, z + 0.01], [0.3, 0.036, 0.045, z], [0.55, 0.055, 0.062, z]] as [number, number, number, number][]).map(([y, a, b, c]) => [y * k, a * k, b * k, c * k] as [number, number, number, number]), 6, X), dark, { a: hip, b: kn, rest: [0, f ? 0.55 : -0.35] });
    }
    // the rider: up out of the saddle, flat along the neck (on the pony she sits up)
    const up = o.pony ? 0.12 : 0.5, y0 = 1.62 * k, body = (rings: [number, number, number][], c: string) => add(loftGeo(T, rings.map(([d, rx, ry]) => { const cy = y0 + d * Math.cos(up * 1.9), cz = -0.12 + d * Math.sin(up * 1.9); return Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, u = Math.sin(a) * ry; return [Math.cos(a) * rx, cy - u * Math.sin(up * 1.9), cz + u * Math.cos(up * 1.9)] as P3; }); })), c);
    body([[-0.08, 0.13, 0.12], [0.04, 0.15, 0.12]], "#f2efe6"); body([[0.02, 0.145, 0.11], [0.28, 0.18, 0.12], [0.42, 0.16, 0.1], [0.5, 0.06, 0.06]], silk);
    const hy = y0 + 0.64 * Math.cos(up * 1.7), hz = -0.12 + 0.64 * Math.sin(up * 1.7), hd = new T.SphereGeometry(0.115, 8, 6); hd.translate(0, hy, hz); add(hd, "#c48f70"); const cap = new T.SphereGeometry(0.135, 8, 5, 0, Math.PI * 2, 0, 1.7); cap.translate(0, hy + 0.03, hz - 0.01); add(cap, o.pony ? "#1d2230" : silk);
    for (const s of [-1, 1]) {
      const rod = (a: P3, b: P3, r0: number, c: string) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r0, r0 * 1.15, d.length(), 6); g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1))); add(g, c); };
      rod([s * 0.13, y0 - 0.02, -0.14], [s * 0.3 * k, y0 - 0.12, 0.24], 0.075, "#f2efe6"); rod([s * 0.3 * k, y0 - 0.12, 0.24], [s * 0.31 * k, y0 - 0.52, 0.02], 0.055, "#17181b");
      const sy = y0 + 0.4 * Math.cos(up * 1.9), sz = -0.12 + 0.4 * Math.sin(up * 1.9); rod([s * 0.17, sy, sz], [s * 0.09, y0 + 0.06, sz + 0.3], 0.045, silk);
    }
  };
}

/** One balloon: gores of cloth in the club's colours, a gold band, its skirt, basket and ropes. `lit`: glows from inside. */
function balloon(P: PaintBag, x: number, y: number, z: number, R: number, cols: string[], n: number, m: number, haze: string, k: number, near = false) {
  const prof = (t: number): [number, number] => { const a = t * Math.PI * 0.86, w = Math.sin(a) ** 0.92; return [Math.max(0.12, w * (t > 0.62 ? 1 - (t - 0.62) * 0.32 : 1)), Math.cos(a)]; };
  const at = (i: number, j: number): P3 => { const [w, h] = prof(j / m), a = (i / n) * Math.PI * 2, bulge = near ? 1 + 0.018 * Math.sin((i % 2) * Math.PI + 0.0) : 1; return [x + Math.cos(a) * w * R * bulge, y + h * R * 1.12, z + Math.sin(a) * w * R * bulge]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const band = j === Math.round(m * 0.46), c = band ? cols[2] : cols[i % 2]; P.quad(at(i + 1, j + 1), at(i, j + 1), at(i, j), at(i + 1, j), mixHex(tone(c, i % 2 ? 0 : -0.03), haze, k), { lit: LIT.balloon }); }
  const yb = at(0, m)[1], b = R * 0.17, by = near ? 0.62 : yb - R * 0.55, wick = mixHex("#8a5a30", haze, k);
  P.box(b * 1.7, near ? 1.1 : b * 1.3, b * 1.7, x, by, z, wick, { shade: [0.7, 1.05] }); const top = by + (near ? 0.55 : b * 0.65); if (near) { P.box(b * 1.9, 0.12, b * 1.9, x, top, z, "#4a2c18"); for (let q = 0; q < 4; q++) P.box(b * 1.74, 0.03, b * 1.74, x, by - 0.4 + q * 0.24, z, "#a8713c"); }
  for (let q = 0; q < (near ? 8 : 4); q++) { const a = ((q + 0.5) / (near ? 8 : 4)) * Math.PI * 2, w = prof(1)[0] * R; P.rod([x + Math.sign(Math.cos(a)) * b * 0.8, top, z + Math.sign(Math.sin(a)) * b * 0.8], [x + Math.cos(a) * w, yb, z + Math.sin(a) * w], near ? 0.018 : 0.03, mixHex("#3a3230", haze, k), 3); }
  return { yb, top };
}

export function recPlace(T: any, kit: any, level: number, L: RecLook, c: { shirt: string; trim: string }, low: boolean, b: PlaceBags): Place {
  let P = b.yard; const S = b.soft, r = rand(410 + level), movers: any[] = [], own: any[] = [], blob = (x: number, z: number, w: number, d: number, k = 0.55, yaw = 0) => b.marks.floor("blob", x, z, w, d, "#12150f", k, yaw, 0.014);
  const gold = "#f2bf32", white = "#f4efe2", trim = c.trim.toLowerCase() === c.shirt.toLowerCase() ? white : c.trim, runs: ((t: number, dt: number, seen: any, you: any) => void)[] = [];
  const put = (o: any) => { own.push(o); movers.push(o.mesh ?? o); return o; };
  country(b.land, L, level);

  // ── the yard (levels 2 up): a clock turret, roses up the stable's front, tubs, straw, everything a stable has against its wall ──
  const cx = (BARN.x0 + BARN.x1) / 2, fz = BARN.z1;
  P.box(1.25, 1.1, 1.25, cx, BARN.ridge + 0.45, (BARN.z0 + BARN.z1) / 2, white, { shade: [0.85, 1] }); P.add(new P.T.ConeGeometry(1.12, 1.15, 4), "#4d5a60", { at: [cx, BARN.ridge + 1.56, (BARN.z0 + BARN.z1) / 2], rot: [0, Math.PI / 4, 0] });
  P.add(new P.T.CylinderGeometry(0.4, 0.4, 0.06, 16), "#fdf4d8", { at: [cx, BARN.ridge + 0.5, (BARN.z0 + BARN.z1) / 2 + 0.64], rot: [Math.PI / 2, 0, 0] }, { lit: LIT.window }); for (const [a, l] of [[0.5, 0.3], [2.4, 0.2]]) P.rod([cx, BARN.ridge + 0.5, (BARN.z0 + BARN.z1) / 2 + 0.69], [cx + Math.sin(a) * l, BARN.ridge + 0.5 + Math.cos(a) * l, (BARN.z0 + BARN.z1) / 2 + 0.69], 0.018, "#26231f", 4);
  P.rod([cx, BARN.ridge + 2.1, (BARN.z0 + BARN.z1) / 2], [cx, BARN.ridge + 2.9, (BARN.z0 + BARN.z1) / 2], 0.02, "#2b2724", 4); P.box(0.6, 0.05, 0.03, cx, BARN.ridge + 2.5, (BARN.z0 + BARN.z1) / 2, gold); P.prism([[-0.35, 0], [0.32, 0.02], [0.4, 0.3], [0.2, 0.18], [-0.1, 0.2], [-0.3, 0.34]], 0.03, gold, { at: [cx, BARN.ridge + 2.85, (BARN.z0 + BARN.z1) / 2] });
  const climb = L.season === "winter" ? "#6f7048" : "#ffffff";
  for (const x of [BARN.x0 + 0.35, cx - 1.4, cx + 1.4, BARN.x1 - 0.3]) for (let i = 0; i < 9; i++) { const y = 0.3 + i * 0.34, w = 0.75 + r() * 0.5; if (i > 6 && Math.abs(x - cx) < 2) continue; shrub(b.green, i % 3 === 1 && L.flowers > 0.3 ? "red" : "ivy", x + (r() - 0.5) * 0.35, y, fz + 0.1 + r() * 0.07, w, 0.62, (r() - 0.5) * 0.25, climb, false); }
  for (const x of [cx - 4.1, cx + 1.75, cx + 4.05]) { P.add(new P.T.CylinderGeometry(0.33, 0.27, 0.46, 10, 1, true), "#6b4326", { at: [x, 0.23, fz + 0.52] }, { shade: [0.6, 1] }); for (const y of [0.1, 0.36]) P.add(new P.T.CylinderGeometry(0.335, 0.325, 0.045, 10, 1, true), "#2d2b29", { at: [x, y, fz + 0.52] }); blob(x, fz + 0.52, 1.0, 0.9, 0.75); for (const [n, w] of [["red", 0.75], ["purple", 0.62], ["gold", 0.6]] as const) shrub(b.green, L.flowers > 0.3 ? n : "fern", x + (r() - 0.5) * 0.2, 0.42, fz + 0.52 + (r() - 0.5) * 0.16, w, 0.55, r() * 3, "#ffffff"); }
  // forks, a broom, buckets, a barrow of straw, a coil of rope, a saddle on its rail
  for (const [x, h, col] of [[cx - 1.05, 1.5, "#a5794a"], [cx + 0.98, 1.55, "#8d6a42"], [cx + 1.12, 1.4, "#a5794a"]] as [number, number, string][]) { P.rod([x, 0.04, fz + 0.34], [x + 0.08, h, fz + 0.08], 0.018, col, 5); P.box(0.26, 0.2, 0.05, x, 0.1, fz + 0.35, "#5b5f60"); }
  for (const [x, z, col] of [[-33.1, -5.7, c.shirt], [-32.7, -5.95, "#2f5f8a"], [-28.1, -5.6, c.shirt]] as [number, number, string][]) { P.add(new P.T.CylinderGeometry(0.17, 0.12, 0.28, 10, 1, true), col, { at: [x, 0.15, z] }, { shade: [0.65, 1.05] }); P.add(new P.T.CircleGeometry(0.15, 10), "#7fa6b8", { at: [x, 0.23, z], rot: [-Math.PI / 2, 0, 0] }); blob(x, z, 0.55, 0.5, 0.7); }
  barrow(P, -28.7, -3.3, 0.9); blob(-28.7, -3.3, 1.1, 1.6, 0.6); P.add(new P.T.IcosahedronGeometry(0.42, 1), "#d9b45a", { at: [-28.7, 0.68, -3.3], scale: [1, 0.55, 1.2] }, { shade: [0.6, 1.1] });
  for (let i = 0; i < 70; i++) { const x = -35 + r() * 8, z = fz + 0.4 + r() * r() * 5, a = r() * 3; P.quad([x, 0.02, z], [x + Math.cos(a) * 0.22, 0.02, z + Math.sin(a) * 0.22], [x + Math.cos(a) * 0.22 + 0.02, 0.022, z + Math.sin(a) * 0.22 - 0.02], [x + 0.02, 0.022, z - 0.02], r() < 0.5 ? "#e0bd62" : "#c79c44"); }
  blob(-35.7, 3.55, 1.7, 1.1, 0.6); blob(BARN.x1 + 0.9, BARN.z1 - 1.2, 1.7, 2.9, 0.6); b.marks.floor("blob", cx, fz + 0.35, 10.4, 1.7, "#12150f", 0.55, 0, 0.013);
  // hens about the yard: four, pecking
  const hen = put(new Limbs(T, kit, (add) => { add(bodyRings(T, [[0.14, 0.05, 0.08], [0.2, 0.085, 0.13], [0.28, 0.08, 0.13], [0.34, 0.035, 0.07, -0.03]], 7), "kit"); add(bodyRings(T, [[0.27, 0.045, 0.05, 0.09], [0.38, 0.03, 0.035, 0.13], [0.44, 0.034, 0.04, 0.14], [0.48, 0.012, 0.02, 0.14]], 6), "kit", { a: [0.27, 0.08, 0, 0], head: true }); const cb = new T.BoxGeometry(0.012, 0.05, 0.06); cb.translate(0, 0.495, 0.135); add(cb, "#d3202a", { a: [0.27, 0.08, 0, 0], head: true }); const bk = new T.ConeGeometry(0.014, 0.045, 4); bk.rotateX(Math.PI / 2); bk.translate(0, 0.435, 0.2); add(bk, "#e2a02c", { a: [0.27, 0.08, 0, 0], head: true }); const tl = new T.ConeGeometry(0.07, 0.17, 5); tl.rotateX(-0.7); tl.translate(0, 0.36, -0.13); add(tl, "#2b1f1a"); for (const s of [-1, 1]) { const g = new T.CylinderGeometry(0.009, 0.009, 0.15, 4); g.translate(s * 0.035, 0.075, 0.01); add(g, "#d9962e", { a: [0.15, 0, -0.6, s > 0 ? 0 : Math.PI] }); } }, 5, ["#b5622a", "#e9e0cd", "#8a4520", "#c98a3a", "#5a3a2a"], { lean: 0, bob: 0.01 }));
  const hens = [[-29.6, -2.4], [-29.0, -1.5], [-32.2, -3.4], [-33.4, -1.2], [-27.6, 0.4]];
  runs.push((t, _dt, seen) => { if ((hen.mesh.visible = seen(-30.5, 0.3, -1.5, 5))) hens.forEach(([x, z], i) => { const q = t * 0.22 + i * 1.7, w = Math.sin(q) + 0.4 * Math.sin(q * 2.3), go = Math.abs(Math.cos(q)) > 0.75 ? 1 : 0; hen.set(i, { x: x + w * 0.5, z: z + Math.cos(q * 0.7 + i) * 0.4, yaw: i * 2.1 + Math.sin(q) * 1.2, gone: go * t * 0.6, go: go * 0.8, head: go ? 0 : Math.max(0, Math.sin(t * 3.1 + i * 2)) * 1.5 }, 0.24); }); });

  const E = FIELD[1]; P = b.paint; // from here on: the field
  if (level >= 3) { hedgeTop(b.green, FIELD[1], FIELD[2], FIELD[0], FIELD[2], L, 3); hedgeTop(b.green, FIELD[1], FIELD[3], FIELD[0], FIELD[3], L, 4); hedgeTop(b.green, FIELD[0], FIELD[2], FIELD[0], FIELD[3], L, 5); }
  else { for (const [x0, z0, x1, z1] of [[ZONE_A[0] + 0.4, ZONE_A[2], -37, ZONE_A[2]], [ZONE_A[0] + 0.4, ZONE_A[3], -37, ZONE_A[3]]]) for (let i = 0; i < 9; i++) shrub(b.green, i % 2 ? "tuft1" : "tuft2", x0 + ((x1 - x0) * (i + r())) / 9, 0, z0, 0.9, 0.6, r(), "#ffffff"); }

  if (level === 3) {
    // the marquee behind the north hedge: two peaks, red and white stripes down to a scalloped edge, flags on top
    const mx = -68, mz = -28.5, w = 19, d = 8, eave = 3.1, pk = 7.4, n = 22;
    const top = (k: number): [number, number] => { const u = k * 2 - Math.floor(Math.min(1.999, k * 2)), q = 1 - Math.abs(u * 2 - 1); return [mx - w / 2 + k * w, eave + 0.7 + (pk - eave - 0.7) * q ** 1.5]; };
    for (let i = 0; i < n; i++) { const a = i / n, e = (i + 1) / n, col = i % 2 ? c.shirt : white, [xa, ya] = top(a), [xb, yb] = top(e); for (const s of [1, -1]) { const A: P3 = [xa, eave, mz + s * d / 2], B2: P3 = [xb, eave, mz + s * d / 2], C2: P3 = [xb, yb, mz], D: P3 = [xa, ya, mz]; if (s > 0) P.quad(A, B2, C2, D, col); else P.quad(B2, A, D, C2, tone(col, -0.12)); } P.quad([xa, eave - 0.55, mz + d / 2 + 0.03], [xb, eave - 0.55, mz + d / 2 + 0.03], [xb, eave, mz + d / 2], [xa, eave, mz + d / 2], i % 2 ? white : c.shirt); P.quad([xa, 0, mz + d / 2], [xb, 0, mz + d / 2], [xb, eave, mz + d / 2], [xa, eave, mz + d / 2], i > 8 && i < 13 ? "#6a4a2c" : tone(col, -0.06)); }
    for (const s of [0.25, 0.75]) flag(P, mx - w / 2 + s * w, pk - 0.1, mz, 1.7, s < 0.5 ? gold : c.shirt, 1.3);
    // a smaller one beside it, and the ice cream van's roof… the judges' box on legs
    P.box(2.6, 1.9, 1.9, -88.5, 3.0, -23.6, white, { shade: [0.85, 1] }); P.add(new P.T.ConeGeometry(2.1, 1.1, 4), c.shirt, { at: [-88.5, 4.5, -23.6], rot: [0, Math.PI / 4, 0] }); P.box(2.0, 0.9, 0.06, -88.5, 3.2, -22.62, "#3c4a52"); for (const s of [-1, 1]) P.box(0.14, 2.1, 0.14, -88.5 + s * 1.1, 1.05, -22.8, white);
    // bunting on white poles, from the field gate round to the marquee
    const pole = POLES3; pole.forEach(([x, z]) => { P.rod([x, 0, z], [x, 3.3, z], 0.045, white, 6); P.add(new P.T.SphereGeometry(0.09, 7, 5), gold, { at: [x, 3.36, z] }); blob(x, z, 0.5, 0.5, 0.7); }); for (let i = 0; i + 1 < pole.length; i++) bunting(S, [pole[i][0], 3.2, pole[i][1]], [pole[i + 1][0], 3.2, pole[i + 1][1]], 0.45, [c.shirt, gold, "#2f7fc4", white, "#3f9a4a"], 0.34);
    // straw bales to sit on along the rope, flowers at every jump's feet
    for (let i = 0; i < 7; i++) { const x = -58 - i * 3.1, z = -19.1 + Math.sin(i) * 0.3; P.box(1.15, 0.5, 0.55, x, 0.25, z, i % 2 ? "#d9b050" : "#cfa446", { rot: [0, Math.sin(i * 2) * 0.2, 0], shade: [0.65, 1.05] }); blob(x, z, 1.7, 1.1, 0.65); }
    for (const [x, z] of [[-62, -10.8], [-62, -6.7], [-68, 3.7], [-68, 7.8], [-74, -10.8], [-74, -6.7]]) { P.box(0.9, 0.26, 0.4, x + 0.75, 0.13, z, "#fdfaf0"); blob(x + 0.75, z, 1.5, 0.9, 0.6); for (const n2 of ["red", "gold", "purple"] as const) shrub(b.green, n2, x + 0.5 + r() * 0.5, 0.2, z + (r() - 0.5) * 0.15, 0.6, 0.55, r() * 3, "#ffffff"); }
    // the windmill on the hill: its sails go round
    const wx = -101, wz = -46, wy = 6.4; const W2 = b.hills; W2.add(new T.CylinderGeometry(1.9, 3.1, 11, 10), mixHex(white, L.fog.color, 0.1), { at: [wx, wy + 5.5, wz] }, { shade: [0.8, 1] }); W2.add(new T.SphereGeometry(2.15, 10, 6, 0, Math.PI * 2, 0, 1.6), mixHex("#39424a", L.fog.color, 0.12), { at: [wx, wy + 10.9, wz] }); for (const y of [2.5, 6]) W2.box(0.9, 1.2, 0.1, wx + 1.0, wy + y, wz + 2.45 - y * 0.08, mixHex("#3c4a52", L.fog.color, 0.15));
    const sb = new PaintBag(T); for (let i = 0; i < 4; i++) sb.in({ rot: [0, 0, (i * Math.PI) / 2] }, () => { sb.box(0.22, 7.6, 0.16, 0, 3.8, 0, "#f3eee2"); sb.panel(1.35, 5.9, 0.75, 4.4, 0.05, "#fbf7ec"); for (let q = 0; q < 6; q++) sb.box(1.4, 0.07, 0.05, 0.75, 1.6 + q * 1.1, 0.1, "#b7a98e"); });
    const sails = sb.mesh(kit.mat("#ffffff", { side: T.DoubleSide }), { cast: false, name: "rec-sails" }); sails.material.vertexColors = true; sails.position.set(wx + 1.1, wy + 10.4, wz + 2.7); sails.rotation.y = 0.45; movers.push(sails); own.push(sails.geometry, sails.material); runs.push((t) => { sails.rotation.z = -t * 0.55; });
    // people along the rope
    const watch = put(new Limbs(T, kit, passer(T, { hair: "#4a3020" }), low ? 5 : 10, ["#e2574a", "#2f7fc4", "#f0c040", "#e9e4d6", "#3f9a5a", "#d77fae", "#7a58b0"], { lean: 0 })); const wp = Array.from({ length: 10 }, (_, i) => [-57 - i * 2.35 + r(), -18.1 - (i % 3) * 0.35]);
    runs.push((t, _d, seen) => { if ((watch.mesh.visible = seen(-68, 1, -18, 13))) for (let i = 0; i < watch.count; i++) watch.set(i, { x: wp[i][0], z: wp[i][1], yaw: Math.sin(t * 0.4 + i) * 0.35 + Math.sin(i * 3) * 0.4, gone: 0, go: 0 }, 1, i % 4 === 2 ? 0.66 : 1); });
    // the girl on the pony: round and over the jump, and she pulls out of the way for good once you go into the field and look away
    const pony = put(new Limbs(T, kit, racer(T, "#a86a3a", { pony: true }), 1, [gold], { lean: 0, bob: 0.07 })), ring = new Loop([[-52.8, -9.6], [-57, -8.9], [-62, -8.75], [-68, -8.9], [-71, -11.6], [-68.5, -15], [-60, -15.4], [-54, -13.4]]); let gone = 20, left = false;
    runs.push((_t, dt, seen, you) => { const p = ring.at(gone); if (you && you.x < E - 5 && !seen(p.x, 1, p.z, 2)) left = true; if (you && you.x > E) left = false; if (!(pony.mesh.visible = !left)) return; gone += dt * 5.2; const u = Math.abs(p.x + 62), y = p.z > -11.5 && u < 2.4 ? 1.0 * Math.cos((u / 2.4) * Math.PI / 2) : 0; pony.set(0, { x: p.x, z: p.z, yaw: p.yaw, gone, go: y > 0.1 ? 0.7 : 0.85, y }, 2.6); });
  }

  if (level === 4) {
    // ── the grandstand along the north side: nine steps of people under a roof on white posts ──
    const x0 = -84, x1 = -56, len = x1 - x0, mx = (x0 + x1) / 2, z0 = -22.6, rows = 8, up = 0.5, back = 0.85, navy = mixHex(c.shirt, "#1a2234", 0.35);
    P.box(len, 1.5, 0.3, mx, 0.75, z0, navy, { shade: [0.75, 1] }); P.panel(len * 0.62, 0.9, mx, 0.95, z0 + 0.17, white); for (let i = 0; i < 11; i++) P.panel(0.7, 0.62, mx - 6.6 + i * 1.32, 0.95, z0 + 0.19, i % 2 ? gold : c.shirt);
    for (let i = 0; i < rows; i++) { const y = 1.3 + i * up, z = z0 - 0.3 - i * back; P.quad([x0, y - up, z], [x1, y - up, z], [x1, y, z], [x0, y, z], "#a59a8a", { shade: [0.7, 1] }); P.quad([x0, y, z], [x1, y, z], [x1, y, z - back], [x0, y, z - back], "#8a8073"); }
    const zb = z0 - 0.3 - rows * back, yb = 1.3 + rows * up; P.box(len, 4.4, 0.3, mx, yb + 1.4, zb, "#8d6248", { shade: [0.8, 1] });
    // its back wall: boarded bays between posts, club banners, lit doors in, a rail of lamps along the top
    for (let i = 0; i < 7; i++) { const x = x0 + (len * (i + 0.5)) / 7, zf = zb + 0.17; P.panel(len / 7 - 0.1, 3.3, x, yb + 1.45, zf, "#d9a57c", { cell: cell("boards") }); P.box(0.22, 3.6, 0.16, x - len / 14, yb + 1.5, zf, "#5a3a2a");
      if (i % 2) { P.panel(1.15, 2.1, x, yb + 1.05, zf + 0.03, "#ffffff", { cell: cell("doorLit"), lit: LIT.window }); for (const s2 of [-1.25, 1.25]) P.panel(0.85, 1.0, x + s2, yb + 1.5, zf + 0.03, "#ffffff", { cell: cell(s2 < 0 ? "lit0" : "lit1"), lit: LIT.window }); }
      else { const q = [c.shirt, gold, "#2f5fa8", c.shirt][i / 2]; P.panel(1.7, 2.2, x, yb + 1.75, zf + 0.04, q); P.panel(1.7, 0.18, x, yb + 2.6, zf + 0.06, white); P.panel(1.7, 0.18, x, yb + 0.92, zf + 0.06, white); P.add(new T.CircleGeometry(0.46, 14), i % 4 ? c.shirt : white, { at: [x, yb + 1.76, zf + 0.06] }); P.add(new T.CircleGeometry(0.3, 5), i % 4 ? white : q, { at: [x, yb + 1.76, zf + 0.08] }); } }
    P.box(len, 0.14, 0.14, mx, yb + 3.2, zb + 0.24, "#f0e6d0"); for (const x of [x0, x1]) P.quad([x, 0, z0], [x, 0, zb], [x, yb + 3.6, zb], [x, 1.4, z0], "#7a5442");
    P.quad([x0 - 0.8, yb + 3.1, z0 + 1.0], [x1 + 0.8, yb + 3.1, z0 + 1.0], [x1 + 0.8, yb + 4.5, zb - 0.6], [x0 - 0.8, yb + 4.5, zb - 0.6], "#55616a"); P.quad([x0 - 0.8, yb + 4.45, zb - 0.6], [x1 + 0.8, yb + 4.45, zb - 0.6], [x1 + 0.8, yb + 3.05, z0 + 1.0], [x0 - 0.8, yb + 3.05, z0 + 1.0], "#8d6a4c");
    const teeth = 40; for (let i = 0; i < teeth; i++) { const a = x0 - 0.8 + ((len + 1.6) * i) / teeth, e = a + (len + 1.6) / teeth; P.quad([a, yb + 2.5, z0 + 1.05], [e, yb + 2.5, z0 + 1.05], [e, yb + 3.2, z0 + 1.05], [a, yb + 3.2, z0 + 1.05], i % 2 ? c.shirt : white); P.quad([a, yb + 2.5, z0 + 1.05], [(a + e) / 2, yb + 2.2, z0 + 1.05], [(a + e) / 2, yb + 2.2, z0 + 1.05], [e, yb + 2.5, z0 + 1.05], i % 2 ? c.shirt : white); }
    for (let i = 0; i <= 7; i++) { const x = x0 + (len * i) / 7; P.rod([x, 1.4, z0 + 0.1], [x, yb + 3.2, z0 + 0.6], 0.09, white, 6); flag(P, x, yb + 4.4, zb, 2.2, [c.shirt, gold, "#2f5fa8"][i % 3], 1.3); }
    for (let i = 0; i < 9; i++) P.add(new T.SphereGeometry(0.17, 8, 5), "#fff0c4", { at: [x0 + 1.6 + i * 3.1, yb + 2.55, z0 - 1.6] }, { lit: LIT.window });
    // eight rows of them, each a painted strip (they sway a little with the flags); never walked up to
    for (let i = 0; i < rows; i++) for (const q of [0, 1]) { const n = cell((i + q) % 2 ? "crowdA" : "crowdB"), w2 = (len - 0.7) / 2, u: [number, number, number, number] = (i >> 1) % 2 ? [n[2], n[1], n[0], n[3]] : n; S.panel(w2, w2 * 0.1, x0 + 0.35 + w2 * (q + 0.5) + ((i % 3) - 1) * 0.16, 1.3 + i * up + w2 * 0.05, z0 - 0.72 - i * back, ["#e6ddd8", "#ddd3ce", "#d3c8c4", "#c8bdba"][i >> 1], { cell: u }); }
    // the winning post: a big red and white hoop with the finish line's own colours; the tote board
    P.box(5.2, 2.6, 0.3, -52.2, 4.4, -23.4, "#20302a"); P.box(5.6, 0.22, 0.5, -52.2, 5.8, -23.4, gold); for (const s of [-1, 1]) P.box(0.2, 3.2, 0.2, -52.2 + s * 2, 1.6, -23.4, white); for (let i = 0; i < 5; i++) { P.panel(0.42, 0.36, -54.2, 5.3 - i * 0.45, -23.22, [c.shirt, gold, "#2f5fa8", "#3f9a4a", white][i]); P.panel(2.0, 0.16, -52.7, 5.3 - i * 0.45, -23.22, "#ffe9a8", { lit: LIT.window }); P.panel(0.5, 0.24, -50.6, 5.3 - i * 0.45, -23.22, "#ffb347", { lit: LIT.window }); }
    // hats off by the rail
    const rail = put(new Limbs(T, kit, passer(T, { hat: "#5a4632" }), low ? 4 : 7, ["#6a4a30", "#2f4a6a", "#c8a24a", "#7a2f2a", "#e2d8c0"], { lean: 0 }));
    const spot = (i: number): [number, number] => [-57.5 - i * 1.7 - (i % 2) * 0.4, -19.3 + (i % 3) * 0.3];
    runs.push((t, _d, seen) => { if ((rail.mesh.visible = seen(-63, 1, -19, 8))) for (let i = 0; i < rail.count; i++) { const [x, z] = spot(i); rail.set(i, { x, z, yaw: Math.sin(t * 0.5 + i) * 0.3, gone: 0, go: 0 }, 1); } });
    // five of them, coming round (gone for good once you are out on the field and look away, so nobody rides through you)
    const field = put(new Limbs(T, kit, racer(T, "#6e3f22"), low ? 3 : 5, [c.shirt, gold, "#2f6fc4", "#f4efe2", "#3f9a4a"], { lean: 0, bob: 0.09 })), lap = 2 * (TRACK.cE - TRACK.cW) + 2 * Math.PI * 15; let s = 0.03 * lap, left = false; const off = [[0, 0.9], [2.4, -0.6], [3.1, 1.1], [5.2, 0.2], [7.6, -0.9]];
    runs.push((_t, dt, seen, you) => { const m = trackPoint((s / lap) % 1, 15); if (you && you.x < E - 5 && !seen(m[0], 1, m[1], 8)) left = true; if (you && you.x > E) left = false; if (!(field.mesh.visible = !left)) return; s += dt * 11.5; for (let i = 0; i < field.count; i++) { const g = s - off[i][0], k = (((g / lap) % 1) + 1) % 1, a = trackPoint(k, 15 + off[i][1]), q = trackPoint((k + 0.002) % 1, 15 + off[i][1]); field.set(i, { x: a[0], z: a[1], yaw: Math.atan2(q[0] - a[0], q[1] - a[1]), gone: g + i * 1.3, go: 1 }, 5.2); } });
  }

  if (level >= 5) {
    // ── the balloon in the north-east corner of the field, outside the track: its cloth lit from inside, breathing with the burner ──
    const bx = -52.6, bz = -17.6, cols = [c.shirt, mixHex(trim, "#fff3d8", 0.3), gold], hot = balloon(P, bx, 8.7, bz, 4.2, cols, 16, 10, L.fog.color, 0, true);
    P.box(0.5, 0.16, 0.5, bx, hot.top + 1.35, bz, "#c9ccd1"); for (const s of [-1, 1]) for (const q of [-1, 1]) P.rod([bx + s * 0.8, hot.top, bz + q * 0.8], [bx + s * 0.2, hot.top + 1.3, bz + q * 0.2], 0.025, "#c9ccd1", 4);
    P.add(new T.ConeGeometry(0.2, 1.5, 7), "#ffa23e", { at: [bx, hot.top + 2.1, bz] }, { lit: LIT.flame }); blob(bx, bz, 5.2, 5.2, 0.8);
    for (const [x, z] of [[-48.6, -13.9], [-56.6, -14.4], [-48.4, -20.2], [-57, -20.3]]) { P.rod([bx + Math.sign(x - bx) * 0.8, 1.1, bz + Math.sign(z - bz) * 0.8], [x, 0.05, z], 0.015, "#e2d6b8", 3); P.rod([x, 0, z], [x + 0.05, 0.3, z], 0.03, "#5b3a22", 4); }
    // sandbags, a wicker step, a painted board
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4; P.add(new T.SphereGeometry(0.2, 7, 5), "#b89a68", { at: [bx + Math.cos(a) * 1.75, 0.12, bz + Math.sin(a) * 1.75], scale: [1.15, 0.65, 0.9] }, { shade: [0.6, 1] }); } P.box(0.8, 0.28, 0.45, bx + 0.2, 0.14, bz + 1.45, "#7a5230");
    // more of them, up already
    for (const [x, y, z, R, k, a] of [[-79, 20, -78, 4.6, 0.12, 0], [-40, 26, -92, 4.8, 0.2, 1], [-62, 32, -118, 5.0, 0.32, 2], [-96, 24, -66, 4.4, 0.18, 3], [-24, 24, -112, 4.8, 0.34, 4]]) balloon(b.hills, x, y, z, R, [["#e0512f", "#ffe0a0", "#2f6fa8"], ["#2f8f8a", "#fff0c8", "#e2a02c"], ["#c23a6a", "#ffd9a0", "#5a3a8a"], [c.shirt, "#ffe9b8", "#2f3a6a"], ["#7a4ab0", "#ffd070", "#e0512f"]][a], 10, 6, L.fog.color, k);
    // bulbs on wires: from the field gate along both sides to the balloon
    const line = (pts: [number, number][]) => { pts.forEach(([x, z]) => { P.rod([x, 0, z], [x, 3.1, z], 0.05, "#4a3424", 6); blob(x, z, 0.5, 0.5, 0.7); }); for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [ex, ez] = pts[i + 1], n = Math.round(Math.hypot(ex - ax, ez - az) / 0.62), at = (k: number): P3 => [ax + (ex - ax) * k, 3.02 - 1.9 * k * (1 - k), az + (ez - az) * k]; for (let q = 0; q < 5; q++) P.rod(at(q / 5), at((q + 1) / 5), 0.009, "#2a221c", 3); for (let q = 1; q < n; q++) { const p = at(q / n); P.add(new T.OctahedronGeometry(0.075, 0), q % 4 === 0 ? "#ff9a5a" : "#ffe2a0", { at: [p[0], p[1] - 0.07, p[2]] }, { lit: LIT.bulb }); } } };
    for (const l of BULBS5) line(l);
    for (const [x, z] of LANTERNS5) { P.box(0.17, 0.3, 0.17, x, 0.17, z, "#f07a1e", { lit: LIT.bulb }); for (const q of [-1, 1]) for (const w of [-1, 1]) P.rod([x + q * 0.1, 0.02, z + w * 0.1], [x + q * 0.1, 0.34, z + w * 0.1], 0.018, "#2b2724", 3); P.box(0.02, 0.1, 0.12, x, 0.42, z, "#2b2724"); P.box(0.25, 0.04, 0.25, x, 0.34, z, "#2b2724"); P.box(0.25, 0.04, 0.25, x, 0.02, z, "#2b2724"); }
    const gl = new Glows(T, 12); for (const [x, z] of LANTERNS5) gl.add([x, 0.22, z], 1.7, "#ff8a2c", 1.1); const fl = gl.add([bx, hot.top + 2.1, bz], 3.2, "#ff9a3a", 0.7); gl.flush(); movers.push(gl.mesh); own.push(gl);
    // the ones going up next, and the one on the ropes
    const q = put(new Limbs(T, kit, passer(T, { hair: "#3a2418" }), low ? 3 : 6, [gold, "#2f7fc4", "#e2574a", "#e9e4d6", "#3f9a5a", "#b05a9a"], { lean: 0 })), qp = [[-51.1, -15.2, 3.3], [-50.4, -14.6, 3.6], [-54.4, -15.4, 2.7], [-49.9, -15.6, 4.2], [-55.2, -14.7, 2.4], [-54.7, -14.5, 2.5]];
    runs.push((t, _d, seen) => { const burn = Math.max(0, Math.sin(t * 0.9)) ** 3; kit.lit.value[LIT.balloon] = L.balloon * (0.78 + 0.3 * burn + 0.02 * Math.sin(t * 31) * burn); kit.lit.value[LIT.flame] = 0.4 + 2.2 * burn; fl.k = 0.16 + 0.7 * burn; gl.flush(); if ((q.mesh.visible = seen(-52.6, 1, -15, 4))) for (let i = 0; i < q.count; i++) q.set(i, { x: qp[i][0], z: qp[i][1], yaw: qp[i][2] + Math.sin(t * 0.5 + i) * 0.15, gone: 0, go: 0 }, 1, i === 1 || i === 5 ? 0.64 : 1); });
  }
  return {
    movers,
    update(t, dt, seen, you) { for (const f of runs) f(t, dt, seen, you); },
    dispose() { for (const o of own) o.dispose?.(); },
  };
}
