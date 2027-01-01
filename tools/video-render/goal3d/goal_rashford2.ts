// Marcus Rashford's goal for Manchester United v Sunderland, 30 Dec 2026 (2nd minute): Maguire's pass, Mbeumo's turn and run, Rashford's first-time finish.
// Everybody plays back his own movement, read from a sharp angle behind the play (move_rashford2.json). World time w = clip time - 22; the strike is w 11.135. Generic men: no badges, makers or sponsors.
import type { Actor } from "./goal_rashford"; import MOVE from "./move_rashford2.json"; import BK from "./ball_rashford2.json"; import POS from "./pos_rashford2.json"; import CAM from "./cam_rashford2.json";
export type { Actor };
const C1 = 12.0, C2 = 17.6, C3 = 19.2, C4 = 90;
export const DUR = 25.9, CUTS = [0, C1, C2, C3, C4], STR = 11.135;
export const GOAL = { follow: 1, ring: 1.0, strike: STR, at: [-5.2, 0.12, 13.0], net: 11.78, netAt: [-2.81, 2.03, -1.95], pinFrom: 10.05, pin: 11.0, count: 19.75, beat: 0.82, reveal: 22.3, ask: 24.0, photo: { src: "/_/ras_photo.png", x: 870, top: 52, at: 585, k: 0.97 }, who: "MARCUS RASHFORD", game: "MAN UNITED 2–0 SUNDERLAND", when: "PREMIER LEAGUE, DECEMBER 2026, 2ND MINUTE", ball: [[255, 224, 20], [40, 44, 52]], ground: { band: 0x8a1a22, glow: 0x4a0c11, wall: 0x3a0d12, board: "#8f0f1a", flash: "#e0303a" } };
export function world(t: number) { if (t < C1) return t; if (t < C2) return 10.42 + ((t - C1) / (C2 - C1)) * 1.04; if (t < C3) return 11.46 + (t - C2) * 0.44; if (t < C4) return STR; return 100 + (t - C4); }
export function ballAt(w: number): number[] { if (w > 50) return [0, 0.115, 60]; const K = BK as number[][]; let i = 0, j = K.length - 2; while (i < j) { const m = (i + j + 1) >> 1; if (K[m][0] <= w) i = m; else j = m - 1; } const a = K[i], b = K[i + 1], u = Math.min(1, Math.max(0, (w - a[0]) / (b[0] - a[0] || 1))); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u); }
const UTD = { kit: { shirt: "#d62733", trim: "#f4f4f4", shorts: "#f3f3f3", socks: "#111216" }, k: 4, dark: "#7d0a12", num: "#f6f6f6" }, SUN = { kit: { shirt: "#1a2446", trim: "#0f1630", shorts: "#1a2446", socks: "#1a2446" }, k: 4, dark: "#10182f", num: "#eef0f4" };
const W1 = "#dba888", W2 = "#c98f6e", B1 = "#4a2e20", B2 = "#8a5d40";
/** a run through measured spots [t, x, z]: he faces where he goes, or the ball when he is slow; the clip follows his speed. Where his own movement was read, that plays instead */
function run(id: string, team: object, n: string, skin: string, spec: object, extra: object = {}, before: number[][] = []): Actor {
  const K = [...before, ...((POS as any)[id] as number[][]).filter((q) => !before.length || q[0] > before[before.length - 1][0] + 0.3)], caps = ((MOVE as any)[id] ?? []).map((c: any) => ({ ...c, t0: c.t0 < 0 ? c.t0 - 0.004 : c.t0, in: c.t0 < 0.05 ? 0.001 : 0.18, out: 0.18 }));
  const at = (t: number) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  const sm = (t: number) => { let x = 0, z = 0; for (let k = -3; k <= 3; k++) { const q = at(t + k * 0.11); x += q[0] / 7; z += q[1] / 7; } return [x, z]; }; const path: number[][] = [], segs: Actor["segs"] = []; let h = 0;
  for (let t = -0.6; t <= 13; t += 0.3) { const p = sm(t), q = sm(t + 0.12), v = [(q[0] - p[0]) / 0.12, (q[1] - p[1]) / 0.12], s = Math.hypot(v[0], v[1]), bl = ballAt(Math.max(0, t)), f = Math.atan2(bl[0] - p[0], bl[2] - p[1]), g = Math.atan2(v[0], v[1]); let d = g - f; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.min(1, Math.max(0, (s - 1.0) / 1.6)); let nh = f + d * k; if (path.length) nh = h + Math.atan2(Math.sin(nh - h), Math.cos(nh - h)) * 0.7; h = nh; path.push([t, p[0], p[1], h]);
    const c = s > 5.2 ? "sprint" : s > 2.3 ? "run" : s > 1.3 ? "jog" : s > 0.55 ? "walk" : "idle"; if (!segs.length || (segs[segs.length - 1].c !== c && t - segs[segs.length - 1].t > 0.55)) segs.push({ t, c, o: segs.length ? 0 : (id.charCodeAt(id.length - 1) * 0.37) % 1, f: 0.3 }); }
  return { id, ...(team as any), n, skin, spec, path, segs, caps, ...extra }; }
const WHITE = { heritage: { caucasian: 0.9 } }, AFR = { heritage: { african: 0.9 } };
// he is in one early TV frame 37 m out (w 5.94), then runs into the box
const hero: Actor = { ...run("ras", UTD, "9", "#9c6a4a", { height: 1.85, hair: "crop", build: -0.08, muscle: 0.3, heritage: { african: 0.7 }, facialHair: "none" }, {}, [[-1, -2.0, 66], [2, -3.6, 54], [5.94, -4.7, 36.6], [8.6, -4.0, 26.0], [10.2, -3.8, 19.0]]), hero: true, hair: "#0d0907", boots: "#f2f2f2" };
hero.path.push([99, 8.35, 41.0, 3.46], [100, 7.3, 37.7, 3.46], [101.7, 5.52, 32.2, 3.46], [103.4, 3.74, 26.7, 3.46]); hero.segs.push({ t: 99, c: "run", o: 0.1, k: 0.94, f: 0.1 });
const all = { cut: [0, 1, 3] };
export const ACTORS: Actor[] = [hero,
  run("mag", UTD, "5", W1, { height: 1.94, hair: "short", muscle: 0.4, ...WHITE }, { cut: [0], to: 6.5, boots: "#f4f4f4" }),
  run("mbe", UTD, "19", B2, { height: 1.73, hair: "none", muscle: 0.3, ...AFR }, { cut: [0], boots: "#f6f6f6" }),
  run("u3", UTD, "3", B2, { height: 1.8, hair: "crop", ...AFR }, { cut: [0], to: 7 }), run("u17", UTD, "17", W2, { height: 1.8, hair: "short", ...WHITE }, { cut: [0], to: 7 }),
  run("u18", UTD, "18", B2, { height: 1.85, hair: "crop", ...AFR }, { cut: [0, 1, 3] }), run("u8", UTD, "8", W1, { height: 1.79, hair: "short", ...WHITE }, all),
  run("s29", SUN, "29", W1, { height: 1.87, hair: "short", ...WHITE }, { cut: [0], to: 7 }), run("s57", SUN, "57", W1, { height: 1.8, hair: "side", ...WHITE }, { cut: [0], to: 9, boots: "#ff9fb0" }),
  run("s17", SUN, "17", B2, { height: 1.8, hair: "crop", ...AFR }, { cut: [0], boots: "#ff5a2a" }), run("s13", SUN, "13", W2, { height: 1.89, hair: "short", ...WHITE }, { cut: [0] }), run("s27", SUN, "27", W2, { height: 1.83, hair: "short", ...WHITE }, { cut: [0] }),
  run("s4", SUN, "4", B1, { height: 1.9, hair: "crop", ...AFR }, { ...all, boots: "#49b6f2" }), run("s20", SUN, "20", B1, { height: 1.88, hair: "buzz", ...AFR }, all), run("s32", SUN, "32", W1, { height: 1.85, hair: "short", ...WHITE }, { ...all, boots: "#e6f25a" }),
  { ...run("ref", SUN, "", W1, { height: 1.84, hair: "short", ...WHITE }, all), k: 0, kit: { shirt: "#5db4e6", trim: "#111", shorts: "#111", socks: "#111" } },
  { ...run("gk", SUN, "22", W1, { height: 1.92, hair: "short", outfit: "keeper", ...WHITE }, {}), id: "keeper", k: 0, dark: "#a89a10", num: "#1a1a1a", kit: { shirt: "#f1e02a", trim: "#b8a90e", shorts: "#f1e02a", socks: "#f1e02a" }, hair: "#3a2415", boots: "#ffffff" }];
// ── cameras: [video time, x, y, z, look x, y, z, lens]
export const CAMS = [CAM as number[][],
  [[C1, -8.9, 0.6, 9.6, -4, 1.1, 18, 47], [14.2, -8.6, 0.58, 9.0, -4.5, 1.1, 15.5, 46], [16.2, -8.2, 0.56, 8.7, -5, 1.05, 13.3, 46], [C2, -8.0, 0.56, 8.5, -5.3, 1.0, 12.5, 45]],
  [[C2, 0.2, 1.2, -6.6, -1.2, 1.5, 0, 58], [18.4, 0.5, 1.15, -6.5, -1.6, 1.55, 0, 57], [C3, 0.8, 1.1, -6.4, -1.9, 1.55, 0, 55]],
  [[C3, -8.6, 0.6, 9.6, -5.2, 1.08, 13.3, 46], [22.3, -7.4, 0.58, 8.6, -5.2, 1.1, 13.3, 45], [24.3, -6.9, 0.6, 8.4, -5.2, 1.1, 13.3, 45]],
  [[C4, 5.0, 0.95, 31.0, 7.3, 1.22, 38, 46], [C4 + 1.6, 3.4, 0.95, 26.2, 5.6, 1.22, 33, 46], [C4 + 3.3, 1.8, 0.95, 21.2, 3.8, 1.22, 27.7, 46]]];
export const CAPS = [
  { t: 2.3, e: 3.9, y: 360, a: "2ND MINUTE", b: "THE SCORE IS 0–0" }, { t: 4.3, e: 5.9, y: 1465, a: "THE BUILD-UP", b: "HE HASN'T TOUCHED IT YET" }, { t: 7.2, e: 8.8, y: 1465, a: "WATCH THE RUN", b: "35 METRES WITH HIS MAN ON HIM" }, { t: 11.15, e: 12.0, y: 360, a: "FIRST TIME", b: "WITH HIS LEFT FOOT" }, { t: 12.2, e: 13.7, y: 360, a: "101 SECONDS", b: "AFTER KICK-OFF" },
  { t: 13.9, e: 15.4, y: 360, a: "ONE TOUCH", b: "THAT'S ALL HE NEEDED" }, { t: 15.6, e: 17.3, y: 360, a: "HE ALSO SET UP", b: "THE SECOND GOAL" }, { t: 17.7, e: 19.1, y: 360, a: "TOP CORNER", b: "OVER THE KEEPER'S DIVE" }, { t: 19.3, e: 20.8, y: 360, a: "OUT ON LOAN", b: "LAST SEASON" }];
