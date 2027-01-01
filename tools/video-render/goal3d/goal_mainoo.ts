// Kobbie Mainoo's goal for Manchester United v Manchester City, FA Cup final, 25 May 2024 (39th minute): his own pass out, Rashford's long switch, Garnacho, Fernandes first time, Mainoo.
// Everybody plays back his own movement, read from two TV angles (move_mainoo.json). World time w = TV time - 5.8; the strike is w 12.94. Generic men: no badges, makers or sponsors.
import type { Actor } from "./goal_rashford"; import MOVE from "./move_mainoo.json"; import BK from "./ball_mainoo.json"; import POS from "./pos_mainoo.json"; import CAM from "./cam_mainoo.json"; import CEL from "./cel_mainoo.json";
export type { Actor };
const C1 = 13.8, C2 = 19.4, C3 = 21.0, C4 = 26.1;
export const DUR = 29.4, CUTS = [0, C1, C2, C3, C4], STR = 12.94;
export const GOAL = { follow: 1, ring: 1.0, strike: STR, at: [-6.5, 0.14, 9.8], net: 13.56, netAt: [2.41, 0.3, -1.4], pinFrom: 1.0, pinStay: true, ballRing: true, pin: 12.8, count: 21.55, beat: 0.82, reveal: 24.1, ask: 28.4, real: C3, ownCel: true, askY: 1660, pics: "hero_mai", who: "KOBBIE MAINOO", game: "MAN CITY 1–2 MAN UNITED", when: "FA CUP FINAL, MAY 2024, 39TH MINUTE", ball: [[250, 250, 250], [222, 52, 110]], ground: { band: 0x8a1a22, glow: 0x4a0c11, wall: 0x3a0d12, board: "#8f0f1a", flash: "#e0303a" } };
export function world(t: number) { if (t < C1) return t; if (t < C2) return 12.22 + ((t - C1) / (C2 - C1)) * 1.04; if (t < C3) return 13.26 + (t - C2) * 0.44; if (t < C4) return STR; return 100 + (t - C4); }
export function ballAt(w: number): number[] { if (w > 50) return [0, 0.115, 60]; const K = BK as number[][]; let i = 0, j = K.length - 2; while (i < j) { const m = (i + j + 1) >> 1; if (K[m][0] <= w) i = m; else j = m - 1; } const a = K[i], b = K[i + 1], u = Math.min(1, Math.max(0, (w - a[0]) / (b[0] - a[0] || 1))); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u); }
const UTD = { kit: { shirt: "#cf1f2c", trim: "#15161c", shorts: "#15161c", socks: "#15161c" }, k: 4, dark: "#15161c", num: "#f6f6f6" }, CTY = { kit: { shirt: "#7db7ea", trim: "#f4f6fa", shorts: "#f1f4f8", socks: "#7db7ea" }, k: 4, dark: "#2b4f86", num: "#1b2f5c" };
const W1 = "#dba888", W2 = "#c98f6e", B1 = "#4a2e20", B2 = "#8a5d40";
/** a run through measured spots [t, x, z]: he faces where he goes, or the ball when he is slow; the clip follows his speed. Where his own movement was read, that plays instead */
function run(id: string, team: object, n: string, skin: string, spec: object, extra: object = {}, before: number[][] = []): Actor {
  const K = [...before, ...((POS as any)[id] as number[][]).filter((q) => !before.length || q[0] > before[before.length - 1][0] + 0.3)], caps = ((MOVE as any)[id] ?? []).map((c: any) => ({ ...c, t0: c.t0 < 0 ? c.t0 - 0.004 : c.t0, in: c.t0 < 0.05 ? 0.001 : 0.18, out: 0.18 }));
  const at = (t: number) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  const sm = (t: number) => { let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const q = at(t + k * 0.11); x += q[0] / 7; z += q[1] / 7; } return [x, z]; }; const path: number[][] = [], segs: Actor["segs"] = []; let h = 0;
  for (let t = -0.6; t <= 15; t += 0.3) { const p = sm(t), q = sm(t + 0.12), v = [(q[0] - p[0]) / 0.12, (q[1] - p[1]) / 0.12], s = Math.hypot(v[0], v[1]), bl = ballAt(Math.max(0, t)), f = Math.atan2(bl[0] - p[0], bl[2] - p[1]), g = Math.atan2(v[0], v[1]); let d = g - f; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.min(1, Math.max(0, (s - 1.0) / 1.6)); let nh = f + d * k; if (path.length) nh = h + Math.atan2(Math.sin(nh - h), Math.cos(nh - h)) * 0.7; h = (extra as any).face ?? nh; path.push([t, p[0], p[1], h]);
    const c = s > 5.2 ? "sprint" : s > 2.3 ? "run" : s > 1.3 ? "jog" : s > 0.55 ? "walk" : "idle"; if (!segs.length || (segs[segs.length - 1].c !== c && t - segs[segs.length - 1].t > 0.55)) segs.push({ t, c, o: segs.length ? 0 : (id.charCodeAt(id.length - 1) * 0.37) % 1, f: 0.3 }); }
  return { id, ...(team as any), n, skin, spec, path, segs, caps, ...extra }; }
const WHITE = { heritage: { caucasian: 0.9 } }, AFR = { heritage: { african: 0.9 } };
const hero: Actor = { ...run("mai", UTD, "37", "#6b4433", { height: 1.85, hair: "crop", build: -0.02, muscle: 0.34, heritage: { african: 0.95 }, facialHair: "none" }), hero: true, scale: 0.946, hair: "#0d0907", boots: "#c9ccd2" } as any;
hero.path.push([99, 8.35, 41.0, 3.46], [100, 7.3, 37.7, 3.46], [101.7, 5.52, 32.2, 3.46], [103.4, 3.74, 26.7, 3.46]); (hero as any).caps.push(CEL); hero.segs.push({ t: 99, c: "run", o: 0.1, k: 0.94, f: 0.1 });
const all = { cut: [0, 1, 3] }, one = { cut: [0] };
export const ACTORS: Actor[] = [hero,
  run("uras", UTD, "10", B2, { height: 1.85, hair: "crop", ...AFR }, { ...one, boots: "#f4f4f4" }), run("ugar", UTD, "17", W2, { height: 1.8, hair: "short", ...WHITE }, { ...one, boots: "#f4f4f4" }),
  run("uwb", UTD, "29", B1, { height: 1.83, hair: "crop", ...AFR }, { ...one, boots: "#ff8a6a" }), run("ubru", UTD, "8", W2, { height: 1.79, hair: "short", ...WHITE }, { ...one, boots: "#9df25a" }),
  run("umct", UTD, "39", W1, { height: 1.93, hair: "short", ...WHITE }, { ...one, to: 12.9, boots: "#d8f25a" }), run("uamr", UTD, "4", W2, { height: 1.85, hair: "none", ...WHITE }, { ...one, to: 6, boots: "#d8f25a" }),
  run("s2", CTY, "2", B2, { height: 1.83, hair: "crop", ...AFR }, { cut: [0, 1], boots: "#ff7a3a" }), run("s3", CTY, "5", W1, { height: 1.88, hair: "short", ...WHITE }, all), run("s6", CTY, "6", B1, { height: 1.8, hair: "crop", ...AFR }, one),
  run("s24", CTY, "24", W1, { height: 1.85, hair: "short", ...WHITE }, one), run("s8", CTY, "47", W1, { height: 1.75, hair: "short", ...WHITE }, one), run("s16", CTY, "16", W2, { height: 1.89, hair: "short", ...WHITE }, { ...one, boots: "#d8f25a" }),
  run("s17", CTY, "9", W1, { height: 1.92, hair: "side", ...WHITE }, one), run("s20", CTY, "20", W2, { height: 1.73, hair: "short", ...WHITE }, { ...one, to: 6 }),
  { ...run("ref", CTY, "", W1, { height: 1.82, hair: "short", ...WHITE }, one), k: 0, kit: { shirt: "#dcef2a", trim: "#111", shorts: "#111", socks: "#111" } },
  { ...run("gk", CTY, "18", W1, { height: 1.86, hair: "short", outfit: "keeper", ...WHITE }, { }), id: "keeper", k: 0, dark: "#0d5a30", num: "#f2f2f2", kit: { shirt: "#1f9a55", trim: "#0d5a30", shorts: "#1f9a55", socks: "#1f9a55" }, hair: "#3a2415", boots: "#ffffff" }];
// ── cameras: [video time, x, y, z, look x, y, z, lens]
export const CAMS = [CAM as number[][],
  [[C1, -3.7, 0.6, 7.6, -7.2, 1.0, 12.6, 47], [15.9, -3.6, 0.58, 7.0, -7.1, 1.0, 11.5, 46], [17.9, -3.45, 0.56, 6.6, -6.95, 0.98, 10.4, 46], [C2, -3.4, 0.56, 6.5, -6.75, 0.95, 10.0, 45]],
  [[C2, -1.4, 1.1, -6.4, -1.8, 1.0, 0, 58], [20.2, -1.0, 1.05, -6.3, -1.2, 0.95, 0, 57], [C3, -0.6, 1.0, -6.2, -0.6, 0.95, 0, 55]],
  [[C3, -3.3, 0.6, 6.5, -6.85, 1.0, 10.15, 46], [24.1, -3.8, 0.58, 7.0, -6.85, 1.02, 10.15, 45], [C4, -4.9, 1.2, 8.1, -6.85, 1.2, 10.15, 42]],
  [[C4, 5.85, 1.15, 33.5, 7.25, 1.3, 37.6, 48], [26.9, 4.95, 1.05, 30.45, 6.25, 1.42, 34.4, 46], [27.3, 4.45, 1.0, 28.95, 5.95, 1.46, 33.5, 46], [27.75, 4.35, 1.05, 28.65, 5.65, 1.36, 32.6, 46], [28.4, 4.45, 1.2, 29.1, 5.5, 1.32, 32.2, 44], [DUR, 4.6, 1.3, 29.5, 5.4, 1.4, 31.9, 43]]];
export const CAPS = [
  { t: 2.3, e: 3.9, y: 360, a: "FA CUP FINAL", b: "39TH MINUTE, 1–0 UP" }, { t: 4.3, e: 5.9, y: 1490, a: "THE SWITCH", b: "RIGHT ACROSS THE PITCH" }, { t: 8.3, e: 9.9, y: 360, a: "HE STARTED IT", b: "AND KEPT ON RUNNING" }, { t: 12.98, e: 13.75, y: 360, a: "SIDE FOOT", b: "INTO THE CORNER" }, { t: 14.0, e: 15.5, y: 360, a: "HE WAS 19", b: "IN A WEMBLEY FINAL" },
  { t: 15.7, e: 17.2, y: 360, a: "FIRST TEENAGERS", b: "TO SCORE SINCE RONALDO IN 2004" }, { t: 17.4, e: 19.1, y: 360, a: "PLAYER OF THE MATCH", b: "HE WON THAT TOO" }, { t: 19.5, e: 20.9, y: 360, a: "THE WINNER", b: "IT FINISHED 2–1" }, { t: 21.1, e: 22.6, y: 360, a: "ACADEMY BOY", b: "BORN IN STOCKPORT" }];
