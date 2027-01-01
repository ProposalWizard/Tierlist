// Kylian Mbappé's second in the 2022 World Cup final (81st minute, 2-2), version 2: the whole move, from Coman winning the ball.
// Nearly everybody plays back his own movement from the TV clip (move_mbappe.json). World time w = clip time - 7.25; the strike is w 4.49.
import type { Actor } from "./goal_rashford"; import CAP from "./cap_mbappe.json"; import MOVE from "./move_mbappe.json"; import BK from "./ball_mbappe.json"; import POS from "./pos_mbappe.json";
export type { Actor };
export const DUR = 28.5, CUTS = [0, 12.9, 18.5, 20.1, 25.2], STR = 4.49;
export const GOAL = { follow: 1, ring: 1.0, strike: STR, at: [-8.5, 0.5, 14.05], net: 5.25, netAt: [3.3, 0.5, -1.5], pin: 9.0, count: 20.65, beat: 0.82, reveal: 23.2, ask: 25.9, who: "KYLIAN MBAPPÉ", game: "ARGENTINA 2–2 FRANCE", when: "WORLD CUP FINAL, DECEMBER 2022, 81ST MINUTE", ball: [[246, 240, 226], [176, 134, 58]] };
export function world(t: number) { if (t < 12.9) return t - 7.25; if (t < 18.5) return 3.72 + ((t - 12.9) / 5.6) * 1.26; if (t < 20.1) return 4.68 + (t - 18.5) * 0.44; if (t < 25.2) return 4.5; return 100 + (t - 25.2); }
const B: [number, number, number, number, string][] = [
  [1.92, -11.34, 1.63, 23.63, "air"], [2.44, -6.67, 0.115, 22.98, "air"], [3.12, -2.5, 0.62, 22.65, "air"], [STR, -8.5, 0.5, 14.05, "shot"],
  [4.84, -1.7, 0.115, 4.0, "line"], [4.88, -1.2, 0.34, 3.45, "air"], [5.2, 2.95, 0.5, 0, "line"], [5.27, 3.35, 0.42, -1.5, "drop"], [5.6, 3.15, 0.115, -1.2, "roll"], [7, 2.9, 0.115, -0.9, "roll"]];
export function ballAt(w: number): number[] { if (w > 50) return [0, 0.115, 60]; if (w < 1.92) { const K = BK as number[][]; let i = 0; while (i < K.length - 2 && w >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = Math.min(1, Math.max(0, (w - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * u); } let i = 0; while (i < B.length - 2 && w >= B[i + 1][0]) i++; const a = B[i], b = B[i + 1], D = b[0] - a[0], u = Math.min(1, Math.max(0, (w - a[0]) / D)), s = u * D; let y = a[2] + (b[2] - a[2]) * u;
  if (a[4] === "air" || a[4] === "shot") y += 0.5 * 9.8 * s * (D - s); if (a[4] === "drop") y = Math.max(0.115, a[2] + (0.115 - a[2]) * u * u); return [a[1] + (b[1] - a[1]) * u, y, a[3] + (b[3] - a[3]) * u]; }
const ARG = { kit: { shirt: "#f6f7f8", trim: "#15181d", shorts: "#f4f5f6", socks: "#f4f5f6" }, k: 3, dark: "#74b6e2", num: "#14161c" }, FRA = { kit: { shirt: "#182353", trim: "#c9a24a", shorts: "#182353", socks: "#182353" }, k: 4, dark: "#1a2450", num: "#d8b257" };
const W1 = "#dba888", W2 = "#c98f6e", B1 = "#4a2e20", B2 = "#7c5238";
/** a run through measured spots [t, x, z]: he faces where he goes, or the ball when he is slow; the clip follows his speed */
function run(id: string, team: object, n: string, skin: string, spec: object, K0: number[][] | null, extra: object = {}): Actor {
  const K = K0 ?? (POS as any)[id] as number[][], caps = ((MOVE as any)[id] ?? []).map((c: any) => ({ ...c, t0: c.t0 < -7.2 ? c.t0 - 0.004 : c.t0, in: c.t0 < -7.2 ? 0.001 : 0.18, out: 0.18 })), T0 = Math.max(-7.6, K[0][0] - 2.5);
  const at = (t: number) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = Math.min(1.15, Math.max(-0.3, (t - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  const sm = (t: number) => { let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const q = at(t + k * 0.11); x += q[0] / 7; z += q[1] / 7; } return [x, z]; }; const path: number[][] = [], segs: Actor["segs"] = []; let h = 0;
  for (let t = T0; t <= 5.71; t += 0.3) { const p = sm(t), q = sm(t + 0.12), v = [(q[0] - p[0]) / 0.12, (q[1] - p[1]) / 0.12], s = Math.hypot(v[0], v[1]), bl = ballAt(t), f = Math.atan2(bl[0] - p[0], bl[2] - p[1]), g = Math.atan2(v[0], v[1]); let d = g - f; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.min(1, Math.max(0, (s - 1.0) / 1.6)); let nh = f + d * k; if (path.length) nh = h + Math.atan2(Math.sin(nh - h), Math.cos(nh - h)) * 0.7; h = nh; path.push([t, p[0], p[1], h]);
    const c = s > 5.2 ? "sprint" : s > 2.3 ? "run" : s > 1.3 ? "jog" : s > 0.55 ? "walk" : "idle"; if (!segs.length || (segs[segs.length - 1].c !== c && t - segs[segs.length - 1].t > 0.55)) segs.push({ t, c, o: segs.length ? 0 : (n.charCodeAt(0) * 0.37) % 1, f: 0.3 }); }
  return { id, ...(team as any), n, skin, spec, path, segs, caps, ...extra }; }
const hero: Actor = { ...run("hero", FRA, "10", "#8a5f45", { height: 1.78, hair: "buzz", build: -0.05, muscle: 0.3, heritage: { african: 0.6 }, facialHair: "none" }, [[-7.25, -8.6, 41.5], [-5.6, -7.6, 32.6], ...(POS as any).hero.slice(0, -1), [4.1, -10.9, 15.9], [4.5, -9.25, 14.0], [5.0, -9.1, 12.8], [5.3, -8.7, 11.9], [5.8, -7.4, 10.0]]), hero: true, hair: "#0d0907", boots: "#d9b45a" };
{ // his volley from two angles; after he lands he gets up at his own pace, not at once
  const C = CAP as any, n = C.hips.length, k0 = Math.round((4.82 - C.t0) / C.dt), ix: number[] = []; for (let i = 0; i < k0; i++) ix.push(i); for (let i = 0; i < 60; i++) ix.push(k0 + 2 * (1 - Math.exp(-i / 9))); /* from 4.9 the marked joints drift off the grass, so he stays down */
  const at = (A: any, u: number): any => { const i = Math.floor(u), f = u - i, m = (a: any, b: any): any => (Array.isArray(a) ? a.map((q: any, j: number) => m(q, b[j])) : a + (b - a) * f); return m(A[i], A[Math.min(n - 1, i + 1)]); }; hero.caps!.push({ ...C, hips: ix.map((u) => at(C.hips, u)), j: ix.map((u) => at(C.j, u)), in: 0.2, out: 0.3 }); }
hero.path.push([99, 8.35, 41.0, 3.46], [100, 7.3, 37.7, 3.46], [101.7, 5.52, 32.2, 3.46], [103.4, 3.74, 26.7, 3.46]); hero.segs.push({ t: 99, c: "run", o: 0.1, k: 0.94, f: 0.1 });
const WHITE = { heritage: { caucasian: 0.9 } }, AFR = { heritage: { african: 0.9 } };
const messi: Actor = { ...run("messi", ARG, "10", W1, { height: 1.7, hair: "short", ...WHITE }, [[-7.3, 31.75, 53.5], [-6.6, 31.7, 53.1], [-5.8, 31.2, 51.4], [-4.5, 30.9, 48.5]]), segs: [{ t: -7.25, c: "poke_tackle", o: 0.09, r: 1, at: [31.75, 53.5, Math.PI + 0.3] }, { t: -6.5, c: "jog", f: 0.35 }], to: -4.2 };
export const ACTORS: Actor[] = [hero, messi,
  run("coman", FRA, "20", B2, { height: 1.8, hair: "curly", ...AFR }, null, { cut: [0], boots: "#e8323a", to: 0.3 }),
  run("thuram", FRA, "26", B1, { height: 1.92, hair: "crop", muscle: 0.4, ...AFR }, null),
  run("rabiot", FRA, "14", W1, { height: 1.88, hair: "side", ...WHITE }, null, { cut: [0] }),
  run("tch", FRA, "8", B1, { height: 1.87, hair: "crop", ...AFR }, null, { cut: [0], from: -1.35 }),
  run("kounde", FRA, "5", B2, { height: 1.8, hair: "crop", ...AFR }, null, { cut: [0], from: -0.4 }),
  run("kolo", FRA, "12", B2, { height: 1.87, hair: "crop", ...AFR }, null),
  run("molina", ARG, "26", W2, { height: 1.75, hair: "short", ...WHITE }, null),
  run("enzo", ARG, "24", W1, { height: 1.78, hair: "short", ...WHITE }, null, { cut: [0], to: 2.4 }),
  run("mac", ARG, "20", W1, { height: 1.76, hair: "short", ...WHITE }, null),
  run("romero", ARG, "13", W1, { height: 1.85, hair: "short", ...WHITE }, null),
  run("ota", ARG, "19", W2, { height: 1.83, hair: "side", ...WHITE }, null),
  run("acuna", ARG, "8", W1, { height: 1.72, hair: "short", ...WHITE }, null),
  run("tag", ARG, "3", W1, { height: 1.72, hair: "crop", ...WHITE }, null),
  run("depaul", ARG, "7", W2, { height: 1.8, hair: "curly", ...WHITE }, null, { cut: [0], boots: "#58d6c9" }),
  { ...run("ref", ARG, "", W1, { height: 1.84, hair: "bald", ...WHITE }, null, { cut: [0] }), k: 0, kit: { shirt: "#e8333c", trim: "#111", shorts: "#111", socks: "#111" } },
  { id: "keeper", ...ARG, k: 0, n: "23", kit: { shirt: "#a9f02c", trim: "#5f9a10", shorts: "#a9f02c", socks: "#a9f02c" }, skin: W2, hair: "#2a1a10", boots: "#ffffff", spec: { height: 1.95, hair: "short", outfit: "keeper", ...WHITE }, path: [[0, 1.2, 1.9, 0.1], [2.4, 0.5, 2.3, -0.2], [3.15, -0.06, 2.55, -0.45], [3.83, -0.9, 2.3, -0.55], [4.19, -1.75, 2.4, -0.55], [4.47, -1.98, 2.55, -0.52], [4.85, -2.0, 2.7, -0.5], [6, -2.0, 2.8, -0.5]], segs: [{ t: 0, c: "shuffle_r", r: 0.5 }, { t: 4.52, c: "dive_left_low", o: 0.05, r: 1, f: 0.12 }] }];
// ── cameras: [video time, x, y, z, look x, y, z, lens]
export const CAMS = [
  [[0, 36.5, 1.1, 53.5, 30.3, 1.08, 52.5, 46], [0.7, 36.3, 1.12, 53.3, 30.0, 1.08, 50.9, 46], [1.3, 35.7, 1.18, 52.0, 29.6, 1.1, 48.0, 47], [1.9, 34.6, 1.25, 50.3, 29.1, 1.1, 44.9, 47], [3.0, 33.6, 1.3, 45.0, 29.2, 1.1, 37.9, 47], [4.0, 32.2, 1.35, 41.2, 28.6, 1.1, 34.3, 47], [5.0, 30.2, 1.4, 40.9, 26.3, 1.1, 32.6, 48], [5.36, 29.0, 1.42, 40.6, 24.7, 1.1, 32.5, 48], [5.85, 23.4, 1.45, 42.2, 15.9, 1.1, 35.4, 48], [6.4, 16.6, 1.45, 42.6, 11.4, 1.15, 36.4, 47], [7.3, 15.0, 1.4, 42.2, 9.0, 1.3, 35.2, 47], [7.9, 12.6, 1.5, 40.6, 4.4, 2.2, 33.2, 47], [8.6, 5.6, 1.6, 33.6, -6.6, 2.0, 25.6, 44], [9.17, -3.9, 1.45, 28.9, -10.5, 1.3, 23.7, 38], [9.75, -0.6, 1.5, 28.9, -6.9, 1.12, 23.0, 43], [10.4, 1.9, 1.45, 26.9, -5.4, 1.1, 21.4, 45], [10.9, -2.4, 1.3, 24.0, -10.2, 1.15, 18.2, 45], [11.35, -6.3, 1.05, 21.6, -10.4, 1.05, 15.2, 46], [11.75, -7.5, 0.95, 20.2, -8.6, 0.98, 12.8, 47], [12.3, -7.8, 1.05, 20.6, -7.9, 1.0, 8.0, 51], [12.9, -7.9, 1.15, 21.0, -7.7, 1.0, 6.0, 52]],
  [[12.90, -7.2, 0.62, 9.6, -12.0, 1.2, 16.9, 47], [14.30, -6.5, 0.6, 9.2, -10.9, 1.15, 15.7, 47], [16.30, -5.9, 0.58, 8.9, -9.1, 1.05, 14.0, 46], [17.30, -5.6, 0.56, 8.8, -9.0, 0.9, 13.4, 45], [18.50, -5.5, 0.56, 8.9, -9.0, 0.85, 12.9, 44]],
  [[18.50, 1.5, 1.1, -6.6, 0.4, 1.45, 0, 58], [19.20, 2.3, 1.05, -6.5, 1.5, 1.3, 0, 57], [20.10, 2.9, 1.0, -6.4, 2.7, 1.2, 0, 55]],
  [[20.10, -4.7, 0.6, 9.5, -9.0, 1.1, 14.0, 46], [23.20, -6.1, 0.58, 8.3, -9.0, 1.12, 14.0, 45], [25.20, -6.8, 0.6, 8.2, -9.0, 1.12, 14.0, 44]],
  [[25.20, 5.0, 0.95, 31.0, 7.3, 1.22, 38, 46], [26.80, 3.4, 0.95, 26.2, 5.6, 1.22, 33, 46], [28.50, 1.8, 0.95, 21.2, 3.8, 1.22, 27.7, 46]]];
export const CAPS = [
  { t: 2.3, e: 3.9, y: 1465, a: "81ST MINUTE", b: "HIS TEAM ARE 2–1 DOWN" }, { t: 4.3, e: 5.9, y: 1465, a: "THE BUILD-UP", b: "HE HASN'T TOUCHED IT YET" }, { t: 7.5, e: 8.95, y: 360, a: "28-YARD PASS", b: "OVER THE MIDFIELD" }, { t: 9.3, e: 10.85, y: 360, a: "ONE-TWO", b: "HE STARTS IT WITH HIS HEAD" }, { t: 11.85, e: 12.9, y: 360, a: "ON THE VOLLEY", b: "FALLING AS HE HITS IT" }, { t: 13.1, e: 14.6, y: 360, a: "97 SECONDS", b: "AFTER HIS FIRST GOAL" },
  { t: 14.8, e: 16.3, y: 360, a: "HAT-TRICK", b: "HE SCORED AGAIN IN EXTRA TIME" }, { t: 16.5, e: 18.2, y: 360, a: "GOLDEN BOOT", b: "8 GOALS AT THE TOURNAMENT" }, { t: 18.6, e: 20.0, y: 360, a: "HE STILL LOST", b: "4–2 ON PENALTIES" }, { t: 20.2, e: 21.7, y: 360, a: "WORLD CUP FINAL", b: "DECEMBER 2022" }];
