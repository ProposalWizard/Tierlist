/**
 * Everything beyond the three fences: next door both ways, the gardens over the back, and the houses they belong to.
 * It is there in every level and on the map, so wherever a wide screen looks there is ground with something standing on it.
 * All of it is three drawings (grass, wood and leaves, bricks), worked out once from a few numbers.
 */
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { beyond } from "../../scene/beyond";
import { type Look, LOOKS, surface } from "../../scene/materials";
import { dress, type Kit } from "../../scene/toys";

type C3 = [number, number, number];
const dice = (s: number) => () => (s = (s * 48271) % 2147483647) / 2147483647;
/** The evening over the town, drawn sharp from edge to edge. */
export const evening = (kit: Pick<Kit, "u" | "own">) => beyond(kit, { top: [0.10, 0.21, 0.56], low: [0.95, 0.72, 0.50], cloud: [1.5, 1.02, 0.66], leaf: [0.13, 0.15, 0.04], field: [0.26, 0.24, 0.08], frost: 0, air: 0.55, lit: 0.3, face: 1 });

export class Yards {
  readonly group = new T.Group(); private geos: T.BufferGeometry[] = [];
  constructor(kit: Kit) {
    const R = dice(23), lot: Record<string, T.BufferGeometry[]> = {}, put = (k: string, g: T.BufferGeometry) => void (lot[k] ??= []).push(g.index ? g.toNonIndexed() : g);
    /** A box with its picture laid on in metres (`m` metres to one picture). `up`: the planks stand. */
    const box = (k: string, w: number, h: number, d: number, x: number, y: number, z: number, tint: C3, m = 1.5, o: { open?: number; up?: boolean; yaw?: number; pitch?: number } = {}) => {
      const g = new T.BoxGeometry(w, h, d), u = g.getAttribute("uv"), n = g.getAttribute("normal"), a = R(), b = R(); for (let i = 0; i < u.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), U = u.getX(i) * (nx > 0.5 ? d : w) / m + a, V = u.getY(i) * (ny > 0.5 ? d : h) / m + b; if (o.up) u.setXY(i, V, U); else u.setXY(i, U, V); }
      dress(g, tint, o.open ?? 1); if (o.pitch) g.rotateX(o.pitch); if (o.yaw) g.rotateY(o.yaw); g.translate(x, y, z); put(k, g);
    };
    const wood = (k: number): C3 => { const a = R(); return [(0.72 + 0.2 * a) * k, (0.66 + 0.2 * a) * k, (0.58 + 0.26 * a) * k]; };
    /** A run of fence: panels between posts, each a little different. */
    const fence = (x0: number, z0: number, x1: number, z1: number, h = 1.8) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.9)), yaw = -Math.atan2(z1 - z0, x1 - x0), tone = 0.75 + R() * 0.4; for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; box("wood", 0.1, h + 0.08, 0.1, x, h / 2 + 0.04, z, wood(0.8), 0.6, { up: true }); if (i < n) { const e = (i + 0.5) / n, q = tone * (0.9 + R() * 0.25); box("wood", L / n - 0.08, h - 0.04, 0.035, x0 + (x1 - x0) * e, h / 2, z0 + (z1 - z0) * e, wood(q), 0.95, { up: true, yaw, open: 0.85 }); box("wood", L / n, 0.05, 0.08, x0 + (x1 - x0) * e, h, z0 + (z1 - z0) * e, wood(q * 1.1), 0.9, { yaw }); } } };
    /** Leaves: a dark middle and hundreds of small blades over it, each lit as if it were part of the round. */
    const crown = (x: number, y: number, z: number, r: number, c: C3, n: number, tall = 1) => {
      const P: number[] = [], N: number[] = [], C: number[] = [], size = Math.max(0.055, r * 0.085), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), p = new T.Vector3(), lobes = Array.from({ length: 9 }, (_, i) => { const t = i * 2.4 + R(), h = R() * 1.3 - 0.35, w = 0.3 + R() * 0.32; return new T.Vector3(Math.cos(t) * w, h * 0.6, Math.sin(t) * w); });
      for (let i = 0; i < n; i++) {
        const q = lobes[i % 9], s = R() * 2 - 1, t = R() * 6.283, k = Math.sqrt(1 - s * s), deep = 0.35 + 0.7 * Math.sqrt(R()); v.set(Math.cos(t) * k, s, Math.sin(t) * k); p.copy(v).multiplyScalar(0.5 * deep).add(q); const out = p.length(); a.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(v).normalize().multiplyScalar(size * (0.7 + R() * 0.7)); b.copy(v).cross(a).normalize().multiplyScalar(size * (0.5 + R() * 0.5)).addScaledVector(v, size * (R() - 0.3) * 0.8);
        const lit = Math.min(1, 0.3 + 0.7 * deep * Math.min(1, out)) * (0.72 + R() * 0.5) * (0.75 + 0.25 * v.y), px = x + p.x * r, py = y + p.y * r * tall, pz = z + p.z * r, yel = R() > 0.86 ? 1.5 : 1; v.addScaledVector(p, 0.8).normalize();
        for (const [s1, s2] of [[-1, -0.6], [1, -0.6], [0, 1.1]]) { P.push(px + a.x * s1 + b.x * s2, py + a.y * s1 + b.y * s2, pz + a.z * s1 + b.z * s2); N.push(v.x, v.y, v.z); } for (let j = 0; j < 3; j++) C.push(c[0] * lit * yel, c[1] * lit * (yel > 1 ? 1.15 : 1), c[2] * lit);
      }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); dress(g, [1, 1, 1], 0.95); const t = g.getAttribute("color_1"); for (let i = 0; i < t.count; i++) t.setXYZ(i, C[i * 3] / 1.6, C[i * 3 + 1] / 1.6, C[i * 3 + 2] / 1.6); put("leaves", g);
      const m = dress(new T.IcosahedronGeometry(1, 1), [c[0] * 0.22, c[1] * 0.22, c[2] * 0.22], 0.3); m.scale(r * 0.46, r * 0.42 * tall, r * 0.46); m.translate(x, y, z); put("leaves", m);
    };
    const GREEN: C3[] = [[0.115, 0.175, 0.045], [0.15, 0.17, 0.04], [0.09, 0.15, 0.055], [0.21, 0.145, 0.035]], green = () => GREEN[Math.floor(R() * R() * 4)];
    const bush = (x: number, z: number, r: number, n = 420) => crown(x, r * 0.72, z, r, green(), n, 0.9);
    const tree = (x: number, z: number, h: number, r: number, c = green(), n = 620) => { const g = dress(new T.CylinderGeometry(0.07 + r * 0.03, 0.12 + r * 0.06, h, 7, 1, true), [0.05, 0.038, 0.027]); g.translate(x, h / 2, z); put("leaves", g); crown(x, h + r * 0.45, z, r, c, n, 1.05); };
    const lawn = (x0: number, x1: number, z0: number, z1: number) => { const k = 1.15 + R() * 0.6, warm = R() * 0.25; box("grass", x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, -0.06, (z0 + z1) / 2, [(0.95 + warm) * k, k, 0.9 * k], 2.1); };
    const shed = (x: number, z: number, face: number) => { const t = R() > 0.5 ? ([0.24, 0.3, 0.24] as C3) : wood(0.7), P = R() * 0.1; box("wood", 2.1, 2.0, 1.7, x, 1.0, z, t, 0.95, { up: true }); box("felt", 2.4, 0.07, 2.05, x, 2.08, z, [0.9, 0.9, 0.95], 1.2, { pitch: face * (0.13 + P) }); box("plain", 0.75, 1.7, 0.03, x + 0.35, 0.88, z + face * 0.865, [t[0] * 0.55, t[1] * 0.55, t[2] * 0.55]); box("plain", 0.5, 0.42, 0.03, x - 0.55, 1.35, z + face * 0.865, [0.05, 0.06, 0.07]); };
    /** One garden: lawn, path, a border, whatever the people there have put in it. `far`: nobody will ever see it from close by. */
    const plot = (x0: number, x1: number, z0: number, z1: number, back: number, far = false) => {
      lawn(x0, x1, z0, z1); const w = x1 - x0, px = x0 + 0.9 + R() * 0.5; box("slab", 0.75, 0.05, z1 - z0 - 2, px, -0.03, (z0 + z1) / 2, [0.8, 0.78, 0.74], 1.3); const end = back < 0 ? z0 : z1; if (R() > 0.25) shed(x0 + w * (0.3 + R() * 0.45), end - back * 1.5, -back);
      for (let i = 0; i < (far ? 3 : 5); i++) bush(x1 - 0.6 - R() * 0.5, z0 + 1 + ((z1 - z0 - 2) * (i + R() * 0.7)) / 5, 0.4 + R() * 0.5, far ? 200 : 420); if (R() > 0.45) tree(x0 + w * (0.25 + R() * 0.5), z0 + (z1 - z0) * (0.3 + R() * 0.45), 1.5 + R() * 1.1, 1.1 + R() * 0.7, green(), far ? 700 : 1500);
    };
    /** A pair of houses. `face`: 1 = its back windows look towards us down the gardens from far off (+z), -1 = the other way. */
    const house = (x0: number, x1: number, zf: number, face: number, eave: number, ridge: number, tone: number, wins = 4) => {
      const w = x1 - x0, deep = 7.5, zm = zf - face * deep / 2, c: C3 = [tone, tone * 0.97, tone * 0.95], cx = (x0 + x1) / 2; box("brick", w, eave, deep, cx, eave / 2, zm, c, 1.5); const rise = ridge - eave, half = deep / 2, sl = Math.hypot(rise, half + 0.3), a = Math.atan2(rise, half);
      for (const s of [-1, 1]) box("felt", w + 0.3, 0.09, sl, cx, eave + rise / 2 - 0.04, zm + s * (half + 0.3) / 2, [1.5, 1.35, 1.4], 1.3, { pitch: s * a });
      for (const s of [-1, 1]) { const g = new T.BufferGeometry(), X = cx + s * (w / 2 - 0.001), q = [[X, eave - 0.02, zm - half], [X, eave - 0.02, zm + half], [X, ridge - 0.06, zm]]; if (s > 0) q.reverse(); g.setAttribute("position", new T.Float32BufferAttribute(q.flat(), 3)); g.setAttribute("uv", new T.Float32BufferAttribute(q.flatMap((p) => [p[2] / 1.5, p[1] / 1.5]), 2)); g.computeVertexNormals(); put("brick", dress(g, c)); }
      box("plain", w + 0.3, 0.15, 0.07, cx, eave - 0.08, zf + face * 0.25, [0.6, 0.58, 0.54]); box("brick", 1.1, 1.7, 0.62, cx, ridge + 0.4, zm, [tone * 0.9, tone * 0.9, tone * 0.9], 1.5); for (let i = 0; i < 3; i++) box("plain", 0.2, 0.4, 0.2, cx - 0.33 + i * 0.33, ridge + 1.42, zm, [0.36, 0.16, 0.09]);
      for (let i = 0; i < wins; i++) for (const [y0, y1] of [[3.1, 4.3], [0.9, 2.2]]) { const wx = x0 + (w * (i + 0.5)) / wins, z = zf + face * 0.02, on = R() > 0.78, h = y1 - y0; if (on) box("glow", 1.2, h, 0.03, wx, (y0 + y1) / 2, z, [0.2, 0.125, 0.055]); else box("plain", 1.2, h, 0.03, wx, (y0 + y1) / 2, z, [0.035, 0.04, 0.045]); for (const [bw, bh, dx, y] of [[1.36, 0.08, 0, y0 - 0.04], [1.36, 0.08, 0, y1 + 0.04], [0.07, h, -0.63, (y0 + y1) / 2], [0.07, h, 0.63, (y0 + y1) / 2], [0.05, h, 0.1, (y0 + y1) / 2]]) box("plain", bw, bh, 0.06, wx + dx, y, z + face * 0.02, [0.62, 0.6, 0.56]); }
    };
    // the ground under all of it, as far as you can see
    box("plain", 240, 0.1, 190, 0, -0.2, -62, [0.10, 0.125, 0.04]);
    // next door, both ways, and their houses in a row with ours
    const W = 8.4, B = -6.2, F = 6.5; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (4.2 + i * W), b = s * (4.2 + (i + 1) * W), x0 = Math.min(a, b), x1 = Math.max(a, b); plot(x0 + 0.05, x1 - 0.05, B, F, -1, i > 1); fence(b, B, b, F); fence(x0, B, x1, B); house(x0 + 0.06 + (s > 0 ? 0.25 : 0), x1 - 0.06 - (s < 0 ? 0.25 : 0), F, -1, 5.3, 7.6, 0.72 + ((i * 3 + (s > 0 ? 1 : 0)) % 4) * 0.1, 3); }
    // the path behind, then the gardens over the back and their houses; the three that were always there stand at 3.6, -24.5 and -9 (tools/toss/garden.py)
    box("slab", 76, 0.05, 1.5, 0, -0.05, -7.1, [0.55, 0.5, 0.42], 1.3); for (let i = 0; i < 11; i++) { const x0 = -30.8 + i * 5.6; plot(x0 + 0.05, x0 + 5.55, -24.6, -8, 1, Math.abs(x0 + 2.8) > 15); fence(x0, -24.6, x0, -8); fence(x0, -8, x0 + 5.6, -8); }
    house(19.5, 29.3, -25, 1, 5.1, 7.9, 0.85); house(-36.5, -27, -25, 1, 5.1, 7.9, 0.8); for (let i = 0; i < 10; i++) { const x0 = -40 + i * 8; lawn(x0, x0 + 7.9, -46.5, -26); fence(x0, -46, x0, -33.5); if (i % 2) bush(x0 + 2 + R() * 4, -30 - R() * 8, 0.9 + R() * 0.6, 200); } for (const x of [12, 24, -38]) house(x, x + 9.8, -47, 1, 5.1, 8, 0.8);
    // tall trees: where the corners are, and a line of them behind everything
    for (const [x, z, h, r, c] of [[-13.4, -10.2, 2.2, 1.5, 1], [11.2, -10.6, 2.6, 1.7, 0], [-17, -21, 2.6, 1.9, 0], [1.2, -21, 3.2, 2.1, 3], [-4.8, -16.5, 2.4, 1.6, 2], [16.5, -17, 3.8, 2.4, 1], [-11.5, 3.2, 2.8, 1.8, 0], [12.9, 0.8, 3, 1.9, 1]] as const) tree(x, z, h, r, GREEN[c], 2600);
    for (let i = 0; i < 34; i++) tree(-82 + i * 5 + R() * 3, -56 - R() * 14, 2.5 + R() * 2, 2.6 + R() * 1.8, green(), 420);
    const LOOK: Record<string, Look> = { grass: { pic: "lawn_d", rough: 0.95, shine: 0.1 }, leaves: { rough: 0.8, shine: 0.25, def: ["THIN"], two: true } };
    const own = (k: string) => (k === "glow" ? kit.mat(k) : kit.own(`yard ${k}`, () => surface(kit.u, kit.pics, false, { ...(LOOK[k] ?? LOOKS[k]), def: [...(LOOK[k]?.def ?? (k === "wood" ? ["PAINT"] : [])), "OPEN"] })));
    for (const k of Object.keys(lot)) { for (const g of lot[k]) for (const n of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color", "color_1"].includes(n)) g.deleteAttribute(n); const g = mergeGeometries(lot[k])!; for (const x of lot[k]) x.dispose(); this.geos.push(g); const m = new T.Mesh(g, own(k)); m.matrixAutoUpdate = false; m.frustumCulled = false; this.group.add(m); }
  }
  get tris() { return this.geos.reduce((n, g) => n + g.getAttribute("position").count / 3, 0); }
  dispose() { for (const g of this.geos) g.dispose(); }
}
