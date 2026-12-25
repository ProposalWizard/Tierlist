/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC": WHAT IS LYING ABOUT IN IT (recLook.ts says why). Near: a muddy ball, boots left out, a
 * bike, leaves stuck to the wet stones. Middle: a shed with its tools, the small goal he practises at, a bench, a line
 * of washing, a vegetable bed. Every painted thing is one draw, the washing and the nets one, everything that grows low
 * one, the soft shadow under all of it one. Nothing here blocks the path or changes size with the rest of the garden.
 */
import { Bag, Decals, mixHex, rand, tone, type P3 } from "../cutscene/storyOutKit";
import { bench, wheelieBin } from "../cutscene/storyOutTown";
import { cell, grow, type CellName, type GrowName } from "./recPaint";
import { LIT, PaintBag } from "./recTown";
import type { RecLook } from "./recLook";

/** Where the people of recPeople.ts sit and stand, so they and the things agree. */
export const SPOTS = {
  /** The bench by the path: its middle, and which way it faces (0 = +z). */
  bench: { x: -2.42, z: 8.35, yaw: 1.42 },
  /** The washing line: from post to post, and how high it runs. */
  line: { a: [-2.0, 4.62] as [number, number], b: [-6.05, 3.95] as [number, number], y: 1.96 },
  washer: { x: -3.12, z: 5.02, yaw: 2.9 },
  shed: { x: -4.75, z: 1.7, w: 2.3, d: 1.9 },
  goal: { x: -5.25, z: 10.7, w: 2.4, h: 1.5, d: 0.9 },
  ball: { x: -0.98, z: 12.98 },
};
/** Flower beds [middle x, z, wide, deep, how many plants]; pots by the path [x, z, size]; shrubs and clumps [plant, x, z, wide, high]. */
export const BEDS: [number, number, number, number, number][] = [[-2.02, 12.5, 0.62, 3.0, 15], [2.02, 14.9, 0.7, 2.6, 14], [2.0, 9.9, 0.5, 1.7, 8], [-1.98, 6.5, 0.5, 1.7, 8], [1.98, 4.2, 0.6, 2.4, 11], [-1.98, 2.3, 0.6, 2.2, 10], [4.1, 0.35, 1.2, 0.5, 7], [-4.1, -0.2, 1.2, 0.45, 6], [6.6, 4.3, 0.7, 2.0, 8], [-18.0, 14.6, 0.9, 5.0, 12], [18.0, 14.6, 0.9, 5.0, 12], [-3.4, -8.2, 1.6, 0.4, 7], [3.4, -8.2, 1.6, 0.4, 7]];
export const POTS: [number, number, number][] = [[1.66, 10.7, 1], [1.95, 11.05, 0.72], [-1.72, 11.1, 0.85], [-1.6, 2.6, 0.9]];
export const CLUMPS: [GrowName, number, number, number, number][] = [["shrub", 2.55, 14.75, 1.5, 0.98], ["lavender", 1.95, 15.75, 0.72, 0.56], ["lavender", 1.92, 14.2, 0.66, 0.5], ["fern", 2.05, 16.9, 0.8, 0.62], ["shrub", -2.5, 15.2, 1.4, 0.9], ["fern", -1.95, 14.0, 0.8, 0.6], ["lavender", -1.95, 13.4, 0.62, 0.5], ["daisy", -1.85, 12.4, 0.6, 0.4], ["shrub", 3.7, 0.75, 1.05, 0.72], ["lavender", 1.9, 4.45, 0.7, 0.54], ["fern", -1.95, 1.55, 0.8, 0.62], ["shrub", -6.6, -7.9, 1.6, 1.1], ["fern", -5.6, -8.4, 0.9, 0.7], ["shrub", 7.4, -8.6, 1.5, 1.05], ["lavender", 6.9, 4.9, 0.8, 0.55], ["shrub", 16.6, 3.0, 1.6, 1.3], ["shrub", 16.8, 9.0, 1.3, 1.0]];
/** Where you cannot walk: boxes [x0, x1, z0, z1] and circles [x, z, r]. */
export const SOLIDS: { boxes: [number, number, number, number][]; circles: [number, number, number][] } = {
  boxes: [[-6.0, -3.5, 0.65, 2.75], [-2.8, -2.05, 7.45, 9.25], [-6.3, -5.2, 9.4, 12.0], [2.15, 3.45, 7.0, 9.6], [1.82, 2.1, 12.3, 13.8],
    ...BEDS.map(([x, z, w, d]): [number, number, number, number] => [x - w / 2 + 0.06, x + w / 2 - 0.06, z - d / 2, z + d / 2])],
  circles: [[-2.0, 4.62, 0.16], [-6.05, 3.95, 0.16], [-3.0, 1.1, 0.4], [-3.0, 0.4, 0.4], [2.75, 5.5, 0.55],
    // the lanterns, with room for the ball under his arm; pots and shrubs
    ...[-7.2, 6, 13].flatMap((z): [number, number, number][] => [[-1.65, z, 0.32], [1.65, z, 0.32]]), ...POTS.map(([x, z, k]): [number, number, number] => [x, z, 0.24 * k]), ...CLUMPS.map(([, x, z, w]): [number, number, number] => [x, z, Math.min(0.44, w * 0.3)])],
};

export interface ThingBags { paint: PaintBag; soft: PaintBag; green: Bag; marks: Decals }

export function recThings(b: ThingBags, L: RecLook, kit: { shirt: string; trim: string }, low: boolean) {
  const P = b.paint, S = b.soft, r = rand(77), blob = (x: number, z: number, w: number, d: number, k = 0.55, yaw = 0) => b.marks.floor("blob", x, z, w, d, "#12150f", k, yaw, 0.011);
  shed(b, blob); goal(b, blob); washing(b, blob);
  // ── the bench, its slats dark with rain ──
  const B = SPOTS.bench; bench(P, { at: [B.x, 0, B.z], rot: [0, B.yaw, 0] }, { wood: "#66503a", iron: "#2a2e2c", w: 1.75 }); blob(B.x, B.z, 0.95, 2.1, 0.6, B.yaw - Math.PI / 2);
  // his boots under it, and one that never made it that far
  boot(P, -2.0, 0, 9.02, 1.9, 0, "#d8d8d4", kit.shirt, true); boot(P, -2.12, 0, 9.24, 1.55, 0, "#d8d8d4", kit.shirt, true); blob(-2.06, 9.13, 0.42, 0.5, 0.5);
  boot(P, 1.5, 0.045, 11.75, 0.75, 1.45, "#d8d8d4", kit.shirt); blob(1.5, 11.75, 0.4, 0.3, 0.55);
  // ── the ball, where it rolled to: the edge of the big puddle ──
  const q = SPOTS.ball; P.add(footballGeo(P.T, 14, 9), "#ffffff", { at: [q.x, 0.108, q.z], rot: [0.5, 0.7, 0.3] }, { cell: true }); blob(q.x, q.z, 0.4, 0.36, 0.8);
  for (const [x, z, a] of [[-5.55, 10.1, 1.1], [-4.7, 11.5, 2.2]] as [number, number, number][]) { P.add(footballGeo(P.T, 10, 7), "#ffffff", { at: [x, 0.1, z], rot: [a, a * 2, 0] }, { cell: true }); blob(x, z, 0.36, 0.34, 0.7); }
  // cones, where he had them
  for (const [x, z] of [[-3.75, 9.75], [-3.3, 10.5], [-3.65, 11.35], [-2.75, 11.9]] as [number, number][]) { P.add(new P.T.CylinderGeometry(0.03, 0.115, 0.2, 8, 1, true), "#e0632a", { at: [x, 0.1, z] }, { shade: [0.7, 1.05] }); P.box(0.25, 0.018, 0.25, x, 0.009, z, "#c9541f"); blob(x, z, 0.36, 0.36, 0.5); }
  // ── the vegetable bed: sleepers, wet earth, canes with beans up them ──
  const vx = 2.8, vz = 8.3;
  sleepers(P, vx, vz, 1.15, 2.4, 0.38); blob(vx, vz, 1.9, 3.1, 0.55);
  for (let i = 0; i < 4; i++) { const z = vz - 0.9 + i * 0.58; for (const s of [-1, 1]) P.rod([vx + s * 0.4, 0.35, z], [vx + s * 0.03, 1.72, z + 0.02], 0.011, "#a58f5c", 4); } P.rod([vx, 1.68, vz - 1.0], [vx, 1.68, vz + 0.95], 0.011, "#a58f5c", 4);
  // the barrow, half full of rain and weeds
  barrow(P, 2.75, 5.5, 0.55); blob(2.75, 5.5, 1.0, 1.3, 0.5);
  // his bike against the lantern
  bike(P, 1.95, 13.05, 0.1, mixHex(kit.shirt, "#1c1f22", 0.25)); blob(1.93, 13.05, 0.5, 1.8, 0.5);
  // pots by the path
  for (const [x, z, s] of POTS) { pot(P, x, z, s); blob(x, z, 0.62 * s, 0.62 * s, 0.6); shrub(b.green, r() < 0.5 ? "lavender" : "fern", x, 0.3 * s, z, 0.62 * s, 0.5 * s, r() * 3, L.season === "winter" ? "#8f8b6c" : "#ffffff"); }
  // the pole outside the back fence, and its wires out over everything
  pole(P, L.fog.color);
  if (L.weather === "sun") brolly(P, kit, blob); // shut and stood against the bench till the next shower
  greens(b, L, low);
}

/** A football: a round body whose own join at the back carries the picture's two edges, so no triangle is stretched over all of it. */
export function footballGeo(T: any, w: number, h: number): any {
  const g = new T.SphereGeometry(0.11, w, h), U = g.attributes.uv, [u0, v0, u1, v1] = cell("ball");
  for (let i = 0; i < U.count; i++) U.setXY(i, u0 + (u1 - u0) * (0.004 + 0.992 * U.getX(i)), v0 + (v1 - v0) * (0.01 + 0.98 * U.getY(i)));
  return g;
}

/** A wall of boards from one floor point to another, `h` high, seen from its right-hand side as you walk along it. */
export function boardWall(P: PaintBag, x0: number, z0: number, x1: number, z1: number, y0: number, h: number, paint: string) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.2)), [u0, v0, u1, v1] = cell("boards");
  for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, p = (k: number, y: number): P3 => [x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k]; P.quad(p(a, y0), p(c, y0), p(c, y0 + h), p(a, y0 + h), paint, { cell: [i % 2 ? u1 : u0, v0, i % 2 ? u0 : u1, v0 + (v1 - v0) * Math.min(1, h / 1.95)] }); }
}
function shed(b: ThingBags, blob: (x: number, z: number, w: number, d: number, k?: number, yaw?: number) => void) {
  const P = b.paint, { x, z, w, d } = SPOTS.shed, X0 = x - w / 2, X1 = x + w / 2, Z0 = z - d / 2, Z1 = z + d / 2, H = 1.82, T = 2.32, wood = "#d3cabb";
  P.box(w + 0.16, 0.1, d + 0.16, x, 0.05, z, "#6d6a62");
  boardWall(P, X0, Z1, X1, Z1, 0.08, H, wood); boardWall(P, X1, Z1, X1, Z0, 0.08, H, "#b9b0a1"); boardWall(P, X0, Z0, X0, Z1, 0.08, H, "#b9b0a1"); boardWall(P, X1, Z0, X0, Z0, 0.08, H, wood);
  const [u0, v0, u1, v1] = cell("boards"); // the gables, front and back
  P.quad([X0, H + 0.08, Z1], [X1, H + 0.08, Z1], [x, T, Z1], [x, T, Z1], wood, { cell: [u0, v0 + (v1 - v0) * 0.5, u1, v1] }); P.quad([X1, H + 0.08, Z0], [X0, H + 0.08, Z0], [x, T, Z0], [x, T, Z0], wood, { cell: [u0, v0 + (v1 - v0) * 0.5, u1, v1] });
  for (const s of [-1, 1]) { const e = s * (w / 2 + 0.16), y0 = H - 0.02, f = cell("felt"); const A: P3 = [x + e, y0, Z1 + 0.18], C: P3 = [x + e, y0, Z0 - 0.14], D: P3 = [x, T + 0.09, Z0 - 0.14], E: P3 = [x, T + 0.09, Z1 + 0.18]; if (s > 0) P.quad(A, C, D, E, "#ffffff", { cell: f }); else P.quad(C, A, E, D, "#ffffff", { cell: f }); P.rod([x + e, y0 - 0.03, Z1 + 0.17], [x, T + 0.05, Z1 + 0.17], 0.035, "#5d5142", 4); }
  // the door, a hand open: dark inside with its own bulb, and what he keeps in it
  P.quad([x + 0.1, 0.1, Z1 + 0.012], [x + 0.95, 0.1, Z1 + 0.012], [x + 0.95, 1.78, Z1 + 0.012], [x + 0.1, 1.78, Z1 + 0.012], "#1d1812"); P.quad([x + 0.14, 0.1, Z1 + 0.016], [x + 0.42, 0.1, Z1 + 0.016], [x + 0.42, 1.76, Z1 + 0.016], [x + 0.14, 1.76, Z1 + 0.016], "#c98f4e", { lit: LIT.shed, shade: [0.35, 1] });
  P.in({ at: [x + 0.97, 0, Z1 + 0.03], rot: [0, 0.42, 0] }, () => { P.quad([-0.86, 0.12, 0], [0, 0.12, 0], [0, 1.78, 0], [-0.86, 1.78, 0], "#9fae9c", { cell: [u0, v0, u0 + (u1 - u0) * 0.75, v1] }); for (const y of [0.4, 1.5]) P.box(0.84, 0.09, 0.025, -0.43, y, 0.018, "#6f7b6c"); P.box(0.05, 0.12, 0.04, -0.79, 0.95, 0.03, "#2b2b2a"); });
  P.panel(0.62, 0.56, x - 0.56, 1.24, Z1 + 0.02, "#ffffff", { cell: cell("dark0") }); P.box(0.74, 0.05, 0.07, x - 0.56, 0.94, Z1 + 0.04, "#6b5b48");
  blob(x, z, w + 1.3, d + 1.3, 0.62); blob(x, Z1 + 0.25, w + 0.5, 0.9, 0.5);
  // leaning on it: a spade, a fork, a rake, the ladder along its side
  const lean = (lx: number, h: number, head: () => void, rot = 0.17) => P.in({ at: [lx, 0, Z1 + 0.32], rot: [-rot, 0, (lx % 0.3) * 0.3] }, () => { P.rod([0, 0.22, 0], [0, h, 0], 0.016, "#8d7450", 5); head(); });
  lean(x - 1.02, 1.28, () => { P.cbox(0.17, 0.27, 0.02, 0.008, 0, 0.14, 0, "#6c7072"); P.box(0.11, 0.024, 0.024, 0, 1.29, 0, "#7d6442"); });
  lean(x - 0.22, 1.5, () => { P.box(0.36, 0.03, 0.03, 0, 0.2, 0, "#4d5658"); for (let i = 0; i < 6; i++) P.box(0.014, 0.09, 0.014, -0.16 + i * 0.064, 0.15, 0.02, "#4d5658"); });
  P.in({ at: [X1 + 0.2, 0, z - 0.1], rot: [0, 0, 0.09] }, () => { for (const s of [-0.19, 0.19]) P.box(0.045, 2.35, 0.07, 0, 1.17, s, "#a7a9a6"); for (let i = 0; i < 8; i++) P.box(0.03, 0.03, 0.38, 0, 0.22 + i * 0.28, 0, "#8f918e"); });
  // the water butt under the gutter, and the bins
  P.cyl(0.3, 0.27, 0.9, X0 - 0.02, 0.62, Z1 + 0.42, "#2f4a3a", 12, { shade: [0.7, 1] }); P.cyl(0.31, 0.31, 0.05, X0 - 0.02, 1.08, Z1 + 0.42, "#26392e", 12); P.box(0.5, 0.17, 0.5, X0 - 0.02, 0.09, Z1 + 0.42, "#7c776c"); blob(X0, Z1 + 0.42, 1.0, 1.0, 0.5);
  wheelieBin(P, { at: [-3.0, 0, 1.12], rot: [0, 1.35, 0] }, "#38463d"); wheelieBin(P, { at: [-3.02, 0, 0.42], rot: [0, 1.75, 0] }, "#3d4d6a"); blob(-3.0, 0.78, 1.1, 1.7, 0.6);
  // pots stacked on their sides, a bag of compost
  for (let i = 0; i < 4; i++) P.add(new P.T.CylinderGeometry(0.1, 0.07, 0.17, 9), i % 2 ? "#a4583c" : "#b0674a", { at: [x - 0.72 + i * 0.1, 0.1, Z1 + 0.6], rot: [0, 0, Math.PI / 2 - 0.05] }); P.cbox(0.62, 0.18, 0.38, 0.07, x + 1.35, 0.09, Z1 + 0.62, (_x, y) => (y > 0.02 ? "#5b7a3c" : "#dad6c8"), { rot: [0, 0.4, 0] }); blob(x + 1.35, Z1 + 0.62, 0.9, 0.65, 0.5);
}
function goal(b: ThingBags, blob: (x: number, z: number, w: number, d: number, k?: number, yaw?: number) => void) {
  const P = b.paint, { x, z, w, h, d } = SPOTS.goal, z0 = z - w / 2, z1 = z + w / 2, xb = x - d, W = "#dcdcd4";
  for (const q of [z0, z1]) { P.rod([x, 0, q], [x, h, q], 0.034, (_a, y) => (y < -h * 0.38 ? "#8f8874" : W), 8); P.rod([x, 0.03, q], [xb, 0.03, q], 0.026, "#b9b5a6", 6); P.rod([x, h, q], [x - 0.3, h, q], 0.022, W, 6); P.rod([x - 0.3, h, q], [xb, 0.03, q], 0.02, "#c6c4b8", 6); blob(x - 0.4, q, 1.1, 0.24, 0.42); }
  P.rod([x, h, z0 - 0.034], [x, h, z1 + 0.034], 0.034, W, 8); P.rod([xb, 0.03, z0], [xb, 0.03, z1], 0.026, "#b9b5a6", 6);
  const n = cell("mesh"), S = b.soft, net = "#e4e6e0";
  for (const [p, q] of [[z0, z], [z, z1]]) { S.quad([xb, 0.03, q], [xb, 0.03, p], [x - 0.3, h, p], [x - 0.3, h, q], net, { cell: n }); S.quad([x - 0.3, h, q], [x - 0.3, h, p], [x, h, p], [x, h, q], net, { cell: [n[0], n[1], n[2], n[1] + (n[3] - n[1]) * 0.3] }); }
  for (const q of [z0, z1]) S.quad([x, 0.03, q], [xb, 0.03, q], [x - 0.3, h, q], [x, h, q], net, { cell: [n[0], n[1], n[0] + (n[2] - n[0]) * 0.8, n[3]] });
}
function washing(b: ThingBags, blob: (x: number, z: number, w: number, d: number, k?: number, yaw?: number) => void) {
  const { a, b: e, y } = SPOTS.line, P = b.paint, S = b.soft, L = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / L, uz = (e[1] - a[1]) / L;
  const sag = (k: number) => y - Math.sin(k * Math.PI) * 0.09, at = (k: number, up: number): P3 => [a[0] + (e[0] - a[0]) * k, up, a[1] + (e[1] - a[1]) * k];
  for (const q of [a, e]) { P.rod([q[0], 0, q[1]], [q[0], y + 0.07, q[1]], 0.034, "#6f7a74", 7); P.rod([q[0] - uz * 0.3, y, q[1] + ux * 0.3], [q[0] + uz * 0.3, y, q[1] - ux * 0.3], 0.022, "#6f7a74", 6); blob(q[0], q[1], 0.5, 0.5, 0.55); }
  for (let i = 0; i < 10; i++) P.rod(at(i / 10, sag(i / 10)), at((i + 1) / 10, sag((i + 1) / 10)), 0.006, "#d9dcd6", 3);
  // from the path end: his shirt, a gap where somebody is taking one down, the rest of the family's
  const hang: [CellName, number, number, number][] = [["shirt", 0.5, 0.74, 0.78], ["shirt2", 1.98, 0.74, 0.78], ["shorts", 2.62, 0.52, 0.46], ["towel", 3.16, 0.56, 0.86], ["socks", 3.62, 0.22, 0.48], ["shirt", 0.0, 0, 0]];
  for (const [n, s, w, h] of hang) {
    if (!w) continue; const [u0, v0, u1, v1] = cell(n), rows = 3, cols = 2;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const p = (c: number, q: number): P3 => { const k = (s - w / 2 + w * c) / L; return at(k, sag(k) - 0.005 - h * q); }; const c0 = i / cols, c1 = (i + 1) / cols, q0 = j / rows, q1 = (j + 1) / rows, U = (c: number) => u1 - (u1 - u0) * c, V = (q: number) => v1 + (v0 - v1) * q; S.quad(p(c1, q1), p(c0, q1), p(c0, q0), p(c1, q0), "#ffffff", { cell: [U(c1), V(q1), U(c0), V(q0)] }); }
    for (const c of n.startsWith("shirt") ? [0.25, 0.75] : [0.12, 0.88]) { const k = (s - w / 2 + w * c) / L, [px, , pz] = at(k, 0); P.box(0.014, 0.07, 0.02, px, sag(k) + 0.005, pz, ["#d64d3f", "#e2c04a", "#4b8fbd"][Math.floor(c * 7 + s) % 3]); }
  }
  // the basket, what is already in it
  const bx = SPOTS.washer.x - 0.52, bz = SPOTS.washer.z + 0.12; P.add(new P.T.CylinderGeometry(0.3, 0.23, 0.27, 12, 1, true), "#3f86a6", { at: [bx, 0.135, bz], scale: [1.15, 1, 0.85] }, { shade: [0.7, 1.05] }); P.add(new P.T.TorusGeometry(0.3, 0.02, 4, 12), "#5aa0bf", { at: [bx, 0.27, bz], rot: [Math.PI / 2, 0, 0], scale: [1.15, 0.85, 1] }); P.ball(0.24, bx, 0.2, bz, "#dfe2de", 8, [1.1, 0.55, 0.8]); P.ball(0.15, bx + 0.1, 0.29, bz - 0.04, tone(HOLD.color, 0), 7, [1.2, 0.5, 0.9]); blob(bx, bz, 0.95, 0.75, 0.65);
}
/** The colour of what is on top of the basket: set to the shirt's by recThings' caller. */
export const HOLD = { color: "#c8372d" };

function boot(P: PaintBag, x: number, y: number, z: number, yaw: number, roll: number, body: string, flash: string, plain = false) {
  P.in({ at: [x, y, z], rot: [0, yaw, roll] }, () => {
    if (plain) { P.box(0.092, 0.024, 0.27, 0, 0.016, 0, "#23262a"); P.box(0.086, 0.06, 0.25, 0, 0.056, 0.002, body); P.box(0.078, 0.06, 0.12, 0, 0.108, -0.062, tone(body, -0.06)); P.box(0.09, 0.035, 0.11, 0, 0.065, 0.02, flash); return; }
    P.cbox(0.092, 0.02, 0.27, 0.008, 0, 0.02, 0, "#23262a"); P.cbox(0.088, 0.06, 0.255, 0.024, 0, 0.058, 0.002, body); P.cbox(0.08, 0.062, 0.12, 0.022, 0, 0.1, -0.062, tone(body, -0.06)); P.box(0.012, 0.035, 0.12, 0.043, 0.065, 0.02, flash); P.box(0.012, 0.035, 0.12, -0.043, 0.065, 0.02, flash);
    P.cyl(0.032, 0.036, 0.012, 0, 0.133, -0.066, "#17181a", 8); for (const [a, c] of [[-0.03, 0.09], [0.03, 0.09], [-0.03, 0.03], [0.03, 0.03], [-0.028, -0.09], [0.028, -0.09]]) P.box(0.012, 0.016, 0.012, a, 0.004, c, "#c7ccd0"); P.cbox(0.094, 0.018, 0.15, 0.007, 0, 0.034, 0.05, "#5a4430");
  });
}
/** The club umbrella, shut: leaning on the free end of the bench. */
function brolly(P: PaintBag, kit: { shirt: string; trim: string }, blob: (x: number, z: number, w: number, d: number, k?: number, yaw?: number) => void) {
  const B = SPOTS.bench; blob(B.x + 0.6, B.z - 0.64, 0.4, 0.4, 0.6);
  P.in({ at: [B.x, 0, B.z], rot: [0, B.yaw, 0] }, () => P.in({ at: [0.72, 0.02, 0.5], rot: [-0.33, 0, -0.06] }, () => {
    P.rod([0, 0, 0], [0, 0.12, 0], 0.007, "#9da2a2", 5); const n = 8, at = (i: number, y: number, r: number): P3 => { const a = (i / n) * Math.PI * 2 + y * 1.1; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) { const c = tone(kit.shirt, i % 2 ? -0.22 : 0); P.quad(at(i + 1, 0.1, 0.014), at(i, 0.1, 0.014), at(i, 0.42, 0.042), at(i + 1, 0.42, 0.042), c); P.quad(at(i + 1, 0.42, 0.042), at(i, 0.42, 0.042), at(i, 0.8, 0.03), at(i + 1, 0.8, 0.03), c); }
    P.rod([0, 0.78, 0], [0, 0.86, 0], 0.01, "#9da2a2", 5); P.rod([0, 0.85, 0], [0, 1.0, 0], 0.017, "#2a241f", 7);
  }));
}
export function pot(P: PaintBag, x: number, z: number, s: number) { P.add(new P.T.CylinderGeometry(0.19 * s, 0.13 * s, 0.3 * s, 11, 1, true), "#a85f42", { at: [x, 0.15 * s, z] }, { shade: [0.62, 1] }); P.add(new P.T.CylinderGeometry(0.215 * s, 0.205 * s, 0.06 * s, 11, 1, true), "#b56a4b", { at: [x, 0.29 * s, z] }); P.add(new P.T.CircleGeometry(0.21 * s, 9), "#2f2419", { at: [x, 0.3 * s + 0.012, z], rot: [-Math.PI / 2, 0, 0] }); }
export function sleepers(P: PaintBag, x: number, z: number, w: number, d: number, h: number) {
  for (const s of [-1, 1]) { for (const y of [h * 0.25, h * 0.75]) { P.box(0.13, h * 0.47, d, x + s * (w / 2 - 0.06), y, z, y < h / 2 ? "#5c4a37" : "#6d5842"); P.box(w - 0.26, h * 0.47, 0.13, x, y, z + s * (d / 2 - 0.065), y < h / 2 ? "#57462f" : "#6a553d"); } }
  P.quad([x - w / 2 + 0.1, h - 0.05, z + d / 2 - 0.1], [x + w / 2 - 0.1, h - 0.05, z + d / 2 - 0.1], [x + w / 2 - 0.1, h - 0.05, z - d / 2 + 0.1], [x - w / 2 + 0.1, h - 0.05, z - d / 2 + 0.1], "#33261a");
}
export function barrow(P: PaintBag, x: number, z: number, yaw: number) {
  P.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => {
    const tray = (y: number, k: number, c: string) => { const w0 = 0.2 + k * 0.1, f = 0.42 + k * 0.14, q = -0.3 - k * 0.06; P.quad([-w0, y, q], [-w0, y, f], [w0, y, f], [w0, y, q], c); };
    const lo: P3[] = [[-0.2, 0.3, -0.28], [0.2, 0.3, -0.28], [0.2, 0.3, 0.36], [-0.2, 0.3, 0.36]], hi: P3[] = [[-0.33, 0.58, -0.4], [0.33, 0.58, -0.4], [0.3, 0.6, 0.6], [-0.3, 0.6, 0.6]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.quad(lo[j], lo[i], hi[i], hi[j], "#3d6650", { shade: [0.7, 1] }); P.quad(lo[i], lo[j], hi[j], hi[i], "#2c4a3b", { shade: [0.5, 0.8] }); P.rod(hi[i], hi[j], 0.014, "#4a7a60", 5); } tray(0.5, 0.6, "#4a3a28");
    for (const s of [-1, 1]) { P.rod([s * 0.24, 0.3, 0.62], [s * 0.24, 0.33, -0.2], 0.017, "#2b2f2e", 5); P.rod([s * 0.24, 0.33, -0.2], [s * 0.27, 0.6, -0.85], 0.017, "#2b2f2e", 5); P.rod([s * 0.24, 0.32, -0.12], [s * 0.26, 0, -0.32], 0.015, "#2b2f2e", 5); P.rod([s * 0.27, 0.56, -0.76], [s * 0.272, 0.62, -0.9], 0.024, "#1a1b1c", 6); }
    P.add(new P.T.TorusGeometry(0.15, 0.045, 6, 12), "#1d1e20", { at: [0, 0.195, 0.72], rot: [0, Math.PI / 2, 0] }); P.cyl(0.05, 0.05, 0.09, 0, 0.195, 0.72, "#8f938f", 8, { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) P.rod([s * 0.06, 0.195, 0.72], [s * 0.24, 0.3, 0.55], 0.013, "#2b2f2e", 5);
  });
}
/** A lad's bike, leaning on whatever is at its left. */
export function bike(P: PaintBag, x: number, z: number, yaw: number, color: string) {
  P.in({ at: [x, 0, z], rot: [0, yaw, 0.16] }, () => {
    const R = 0.29, A = 0.5, m = "#a9adad";
    for (const s of [-1, 1]) { P.add(new P.T.TorusGeometry(R, 0.024, 3, 14), "#1b1c1e", { at: [0, R + 0.024, s * A], rot: [0, Math.PI / 2, 0] }); P.add(new P.T.TorusGeometry(R - 0.03, 0.01, 3, 10), m, { at: [0, R + 0.024, s * A], rot: [0, Math.PI / 2, 0] }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; P.rod([0, R + 0.024 + Math.sin(a) * (R - 0.03), s * A + Math.cos(a) * (R - 0.03)], [0, R + 0.024 - Math.sin(a) * (R - 0.03), s * A - Math.cos(a) * (R - 0.03)], 0.0028, "#8d9292", 3); } P.cyl(0.022, 0.022, 0.09, 0, R + 0.024, s * A, m, 7, { rot: [0, 0, Math.PI / 2] }); }
    const bb: P3 = [0, 0.29, -0.06], st: P3 = [0, 0.66, -0.2], hd: P3 = [0, 0.7, 0.3], rear: P3 = [0, R + 0.024, -A], t = 0.017;
    P.rod(bb, st, t, color); P.rod(st, hd, t, color); P.rod(bb, [0, 0.62, 0.32], t + 0.003, color); for (const s of [-0.045, 0.045]) { P.rod([s * 0.4, 0.29, -0.08], [s, rear[1], rear[2]], 0.01, color, 5); P.rod([s * 0.3, 0.6, -0.19], [s, rear[1], rear[2]], 0.009, color, 5); P.rod([s, 0.58, 0.34], [s, R + 0.024, A], 0.013, m, 5); }
    P.rod([0, 0.56, 0.34], [0, 0.86, 0.27], 0.017, "#2a2c2e"); for (const [p, q] of [[[-0.29, 0.93, 0.17], [-0.12, 0.88, 0.27]], [[-0.12, 0.88, 0.27], [0.12, 0.88, 0.27]], [[0.12, 0.88, 0.27], [0.29, 0.93, 0.17]]] as [P3, P3][]) P.rod(p, q, 0.012, "#2a2c2e", 5); for (const s of [-1, 1]) P.rod([s * 0.24, 0.915, 0.195], [s * 0.31, 0.935, 0.155], 0.019, "#17181a", 6);
    P.rod(st, [0, 0.78, -0.235], 0.013, m, 5); P.cbox(0.12, 0.05, 0.25, 0.022, 0, 0.805, -0.24, "#1c1d1f"); P.cyl(0.075, 0.075, 0.012, 0.045, 0.29, -0.06, "#33373a", 14, { rot: [0, 0, Math.PI / 2] }); P.rod([0.06, 0.29, -0.06], [0.06, 0.16, 0.03], 0.011, m, 5); P.box(0.09, 0.02, 0.06, 0.11, 0.155, 0.035, "#1c1d1f"); P.rod([-0.06, 0.29, -0.06], [-0.06, 0.42, -0.15], 0.011, m, 5); P.box(0.09, 0.02, 0.06, -0.11, 0.425, -0.155, "#1c1d1f");
  });
}
function pole(P: PaintBag, haze: string) {
  const x = -12.6, z = -21.6, h = 8.6, wire = mixHex("#2a2d2e", haze, 0.42); P.cyl(0.11, 0.16, h, x, h / 2, z, "#5a4a3a", 8, { shade: [0.75, 1] }); P.cyl(0.2, 0.2, 0.12, x, h - 0.7, z, "#4b4f50", 10); for (let i = 0; i < 6; i++) P.box(0.24, 0.02, 0.03, x, 2.6 + i * 0.75, z + 0.12, "#3a3d3e");
  const to: P3[] = [[-6.2, 6.2, -12.6], [-31, 5.5, -27.7], [-21.6, 5.5, -27.7], [-2.8, 5.5, -27.7], [-39.6, 5.6, -8], [18.6, 6.1, 6.0]];
  for (const e of to) { const n = 7, L = Math.hypot(e[0] - x, e[2] - z); let p: P3 = [x, h - 0.62, z]; for (let i = 1; i <= n; i++) { const t = i / n, q: P3 = [x + (e[0] - x) * t, h - 0.62 + (e[1] - h + 0.62) * t - Math.sin(t * Math.PI) * L * 0.028, z + (e[2] - z) * t]; P.rod(p, q, 0.017, wire, 3); p = q; } }
  // starlings sat along the wire to the shop, waiting for it to stop
  for (const [t, turn] of [[0.3, 0.4], [0.37, -0.5], [0.41, 0.2], [0.58, 2.8], [0.63, 0.1], [0.78, -0.3]]) { const e = to[0], L = Math.hypot(e[0] - x, e[2] - z), bx = x + (e[0] - x) * t, by = h - 0.62 + (e[1] - h + 0.62) * t - Math.sin(t * Math.PI) * L * 0.028, bz = z + (e[2] - z) * t; P.add(new P.T.OctahedronGeometry(0.085), "#23272a", { at: [bx, by + 0.09, bz], scale: [0.85, 1.35, 0.95] }); P.add(new P.T.OctahedronGeometry(0.052), "#23272a", { at: [bx + Math.sin(turn) * 0.03, by + 0.21, bz + Math.cos(turn) * 0.03], rot: [0, turn, 0] }); P.quad([bx - 0.02, by + 0.03, bz - 0.05], [bx + 0.02, by + 0.03, bz - 0.05], [bx + 0.025, by - 0.12, bz - 0.09], [bx - 0.025, by - 0.12, bz - 0.09], "#23272a"); }
}

/** An upright card of the grow picture, its foot at y, `w` wide and `h` high. */
export function shrub(g: Bag, n: GrowName, x: number, y: number, z: number, w: number, h: number, yaw: number, tint: string, crossed = true) {
  for (let i = 0; i < (crossed ? 2 : 1); i++) { const a = yaw + i * 1.45, c = (Math.cos(a) * w) / 2, s = (Math.sin(a) * w) / 2; g.quad([x - c, y, z + s], [x + c, y, z - s], [x + c, y + h, z - s], [x - c, y + h, z + s], tint, { cell: grow(n), shade: [0.55, 1.05] }); }
}
function greens(b: ThingBags, L: RecLook, low: boolean) {
  const G = b.green, r = rand(41), T3: GrowName[] = ["tuft0", "tuft1", "tuft2"], less = low ? 0.55 : 0.86, jit = (k: number) => (r() - 0.5) * k;
  const tint = () => tone(mixHex("#ffffff", L.grass.base, 0.08 + r() * 0.16), -r() * 0.1);
  // the grass standing up along every path's edge, never in a row
  const edge = (x0: number, z0: number, x1: number, z1: number, every: number, size = 1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round((len / every) * less), nx = -(z1 - z0) / len, nz = (x1 - x0) / len; for (let i = 0; i < n; i++) { const t = (i + r()) / n, off = jit(0.34), h = (0.1 + r() * r() * 0.3) * size; shrub(G, T3[Math.floor(r() * 3)], x0 + (x1 - x0) * t + nx * off, -0.01, z0 + (z1 - z0) * t + nz * off, h * (0.8 + r() * 0.5), h, r() * 3, tint()); } };
  edge(-1.4, 0.6, -1.4, 18.4, 0.24); edge(1.4, 0.6, 1.4, 18.4, 0.24); edge(-4.3, -9, -4.3, -2.6, 0.4); edge(4.3, -5.2, 4.3, -2.6, 0.4); edge(1.5, 1.25, 7, 1.25, 0.4); edge(1.5, 3.15, 7, 3.15, 0.4); edge(1.4, 5.85, 16, 5.85, 0.5); edge(1.4, 7.35, 16, 7.35, 0.5); edge(4.4, -5.2, 12, -5.2, 0.5); edge(-10.8, -1.0, -2.8, -1.0, 0.45); edge(-10.8, -2.6, -2.8, -2.6, 0.45);
  // what the mower missed: round the shed, the goal, the bench, the posts, the bed, the gazebo, the lanterns
  for (const [x, z, w, d, n] of [[-4.75, 1.7, 2.5, 2.1, 26], [-5.7, 10.7, 1.1, 2.7, 18], [-2.42, 8.35, 0.8, 1.8, 14], [2.8, 8.3, 1.3, 2.6, 22], [9.4, 2.2, 4.7, 6.1, 30], [2.75, 5.5, 0.7, 1.0, 8]] as number[][]) for (let i = 0; i < n * less; i++) { const e = r() * 4, s = r() - 0.5, px = e < 1 ? x + s * w : e < 2 ? x + s * w : e < 3 ? x - w / 2 : x + w / 2, pz = e < 1 ? z - d / 2 : e < 2 ? z + d / 2 : z + s * d, h = 0.14 + r() * 0.24; shrub(G, T3[Math.floor(r() * 3)], px + jit(0.12), -0.01, pz + jit(0.12), h, h, r() * 3, tint()); }
  for (const [x, z] of [[-1.65, 6], [1.65, 6], [-1.65, 13], [1.65, 13], [-2, 4.62], [-6.05, 3.95]]) for (let i = 0; i < 4; i++) shrub(G, T3[i % 3], x + jit(0.3), -0.01, z + jit(0.3), 0.26, 0.24 + r() * 0.14, r() * 3, tint());
  // the lawn, not all one length
  for (let i = 0; i < 120 * less; i++) { const x = -18 + r() * 36, z = -8 + r() * 26; if (Math.abs(x) < 1.8 || (x < -6 && z > 0.5 && z < 12.8) || (x > 5.3 && z > 9) || (x > 7 && x < 12 && z > -0.8 && z < 5.4) || Math.hypot(x, z + 2.2) < 4.4) continue; const h = 0.09 + r() * 0.13; shrub(G, T3[Math.floor(r() * 3)], x, -0.01, z, h * 1.5, h, r() * 3, tint(), false); }
  // borders: a few shrubs, lavender, ferns, in clumps with gaps you can see through
  const S = L.shrubs, faded = L.season === "winter" ? "#8f8b6c" : L.season === "autumn" ? "#c2b594" : "#ffffff", clump = (n: GrowName, x: number, z: number, w: number, h: number) => { shrub(G, n, x, -0.03, z, w, h, r() * 3, n === "shrub" ? S[Math.floor(r() * S.length)] : n === "fern" ? "#ffffff" : faded); b.marks.floor("blob", x, z, w * 0.95, w * 0.8, "#10140c", 0.5, 0, 0.011); };
  for (const [n, x, z, w, h] of CLUMPS) clump(n, x, z, w, h);
  // flower beds down both sides of the path, by the back door and under the shop's windows: red, gold and purple in drifts
  if (L.flowers) for (const [x, z, w, d, n] of BEDS) {
    b.marks.floor("blob", x, z, w * 1.7, d * 1.35, "#2a1c10", 0.72, 0, 0.0105);
    const first = Math.floor(r() * 3), many = Math.round(n * L.flowers * (low ? 0.6 : 1)), long = d > w;
    for (let i = 0; i < many; i++) { const t = (i + r() * 0.8) / many, u = jit(0.8), px = long ? x + u * w : x - w / 2 + t * w, pz = long ? z - d / 2 + t * d : z + u * d, h = 0.3 + r() * 0.2; shrub(G, (["red", "gold", "purple"] as GrowName[])[(first + Math.floor(t * 3.2 + r() * 0.5)) % 3], px, -0.03, pz, h * 1.15, h, r() * 3, tone("#ffffff", -r() * 0.1)); }
  }
  // beans up the canes, greens in the bed, weeds in the barrow
  for (let i = 0; i < 5; i++) shrub(G, i % 2 ? "ivy" : "shrub", 2.8 + jit(0.1), 0.34, 7.45 + i * 0.44, 0.66, 0.95 + r() * 0.35, 0.3 + jit(0.5), S[i % S.length]); for (let i = 0; i < 7; i++) shrub(G, i % 3 ? "fern" : "shrub", 2.45 + r() * 0.75, 0.33, 7.35 + r() * 1.9, 0.34, 0.24, r() * 3, "#dfeac4"); shrub(G, "tuft2", 2.7, 0.5, 5.55, 0.36, 0.26, 1, "#ffffff");
  // the foot of every fence: long grass, nettles, ferns; ivy over the top here and there
  const B = 18.86; for (const side of [0, 1, 2, 3]) for (let i = 0; i < 44 * less; i++) { const t = -18.4 + ((i + r()) / (44 * less)) * 36.8; if (side === 2 && Math.abs(t) < 2.4) continue; const [x, z] = side === 0 ? [t, -B] : side === 1 ? [-B, t] : side === 2 ? [t, B] : [B, t]; if (side === 3 && t > 3.6 && t < 9.6) continue; const e = r(), n: GrowName = e < 0.6 ? T3[Math.floor(r() * 3)] : e < 0.85 ? "fern" : "shrub", h = n === "shrub" ? 0.9 + r() * 0.6 : 0.34 + r() * 0.42, inn = 0.1 + r() * 0.35; shrub(G, n, x - Math.sign(x) * (side % 2 ? inn : 0), -0.02, z - Math.sign(z) * (side % 2 ? 0 : inn), n === "shrub" ? h * 1.35 : h * 1.2, h, (side % 2 ? Math.PI / 2 : 0) + jit(0.8), n === "shrub" ? S[i % S.length] : tint(), false); }
  for (const [x, z, w, h, side] of [[-13.4, -18.94, 3.0, 2.0, 0], [-9.2, -18.94, 1.9, 1.5, 0], [-3.2, -18.94, 2.4, 1.8, 0], [16.6, -18.94, 2.6, 1.9, 0], [-18.94, 14.2, 2.8, 1.9, 1], [-18.94, -7.4, 2.2, 1.7, 1], [18.94, -4.2, 3.0, 2.0, 3], [18.94, 14.6, 2.4, 1.8, 3], [8.4, 18.94, 3.2, 1.9, 2], [-9.6, 18.94, 2.8, 1.8, 2]] as number[][]) { const v = side % 2, e = v ? -Math.sign(x) * 0.07 : 0, f = v ? 0 : -Math.sign(z) * 0.07; if (v) G.quad([x + e, 0, z - (w / 2) * Math.sign(x)], [x + e, 0, z + (w / 2) * Math.sign(x)], [x + e, h, z + (w / 2) * Math.sign(x)], [x + e, h, z - (w / 2) * Math.sign(x)], S[0], { cell: grow("ivy"), shade: [0.6, 1.05] }); else G.quad([x + (w / 2) * Math.sign(z), 0, z + f], [x - (w / 2) * Math.sign(z), 0, z + f], [x - (w / 2) * Math.sign(z), h, z + f], [x + (w / 2) * Math.sign(z), h, z + f], S[0], { cell: grow("ivy"), shade: [0.6, 1.05] }); }
  // leaves: most where the wind leaves them, along the edges and under the trees
  const near = Math.round(L.leaves * less); for (let i = 0; i < near; i++) {
    const e = r(), x = e < 0.5 ? jit(2.7) : e < 0.72 ? (r() < 0.5 ? -1 : 1) * (1.1 + r() * 1.6) : -7 + r() * 14, z = e < 0.72 ? 0.8 + r() * 17 : -7 + r() * 24, s = 0.045 + r() * 0.045, a = r() * 6.3, c = Math.cos(a) * s, d = Math.sin(a) * s, y = 0.008 + r() * 0.012, l1 = r() * 0.02, l2 = r() * 0.02;
    G.quad([x - c + d, y, z + d + c], [x + c + d, y + l1, z - d + c], [x + c - d, y + l2, z - d - c], [x - c - d, y, z + d - c], tone(L.leafColours[Math.floor(r() * L.leafColours.length)], jit(0.25)), { cell: grow((["leaf0", "leaf1", "leaf2", "leaf3"] as GrowName[])[Math.floor(r() * 4)]) });
  }
}
