/** Eleven footballers, one for each shirt number: always the same man, on his card and on the grass. */
import type { Extra, Kind } from "@/lib/cuprun/cards";
import { ball, dot, limb, line, path, type P } from "./ink";
export interface Look { skin: string; hair: string; cut: "crop" | "afro" | "long" | "bald" | "curls" | "quiff" | "mop" | "band" | "bun" | "side" | "fade"; beard?: boolean; tash?: boolean }
export const MEN: Record<number, Look> = {
  1: { skin: "#e2a77c", hair: "#5b3218", cut: "mop", tash: true }, 2: { skin: "#6b3f26", hair: "#17110e", cut: "fade" }, 3: { skin: "#e9b48c", hair: "#c9702a", cut: "crop", beard: true }, 4: { skin: "#d59a6c", hair: "#1c1410", cut: "side" }, 5: { skin: "#8a5433", hair: "#17110e", cut: "bald", beard: true }, 6: { skin: "#efc09b", hair: "#e3b04b", cut: "mop" },
  7: { skin: "#e2a77c", hair: "#2b1a10", cut: "long" }, 8: { skin: "#5a3420", hair: "#17110e", cut: "afro" }, 9: { skin: "#e9b48c", hair: "#1c1410", cut: "quiff" }, 10: { skin: "#b87748", hair: "#1c1410", cut: "curls" }, 11: { skin: "#efc09b", hair: "#d99a3c", cut: "band" },
};
const DARK = "#1c1613", shade = ` opacity=".3"`;
interface Pose { hip: P; neck: P; head: P; tilt?: number; fk: P; ff: P; fa?: number; nk: P; nf: P; na?: number; fe: P; fh: P; ne: P; nh: P }
/** Drawn facing right. f = the far side, n = the near side; k knee, f foot, e elbow, h hand. */
const POSE: Record<string, Pose> = {
  pass: { hip: [52, 80], neck: [56, 44], head: [60, 29], tilt: 10, fk: [48, 103], ff: [42, 129], fa: 0, nk: [70, 99], nf: [79, 122], na: -12, fe: [72, 58], fh: [83, 70], ne: [38, 58], nh: [30, 74] },
  dribble: { hip: [50, 82], neck: [63, 48], head: [71, 35], tilt: 16, fk: [71, 98], ff: [70, 124], fa: -6, nk: [48, 106], nf: [27, 120], na: 55, fe: [80, 62], fh: [95, 58], ne: [44, 60], nh: [29, 52] },
  cross: { hip: [50, 80], neck: [44, 45], head: [44, 29], tilt: -6, fk: [44, 104], ff: [40, 130], fa: 0, nk: [72, 88], nf: [94, 98], na: -40, fe: [62, 52], fh: [76, 42], ne: [27, 52], nh: [13, 62] },
  shot: { hip: [54, 80], neck: [46, 46], head: [49, 31], tilt: 6, fk: [54, 104], ff: [46, 129], fa: 0, nk: [78, 80], nf: [103, 72], na: -62, fe: [66, 54], fh: [80, 60], ne: [28, 46], nh: [14, 36] },
};
const boot = (at: P, turn: number, c: string) => `<g transform="translate(${at[0]} ${at[1]}) rotate(${turn})"><path d="M-6-5C-7 1-6.500 4-5.500 5.500H11C13.500 5.500 14 2.500 11.500 1.200 8 0 5.500-1.500 4.500-5Z" fill="${c}"/><path d="M-5.500 5.500H12l-.5 2H-5Z" fill="${DARK}"/><path d="M1-2.500 5 .5" stroke="#f7f0e6" stroke-width="1.300"/></g>`;
function head(l: Look, at: P, tilt: number, keeper = false): string {
  const h = l.hair; let s = path("M-8.500-1C-9-12 7-13 8.800-4.500L9-2.200 12 2.300 9.400 3.400 9.600 6.400 8.200 11 2 12.500-2.500 8C-6.500 7-8.300 3.500-8.500-1Z", l.skin) + path("M-8.500-1C-8.300 3.500-6.500 7-2.500 8L2 12.500 5 12C1 9-1 5-1.500-1Z", DARK, shade);
  if (l.beard) s += path("M-3 2.500C-3 7-1 11.500 2.500 13.500L8.600 12.500 9.900 6.800 5.500 6.500 4.500 4 1 4.500-1.500 1Z", h); if (l.tash) s += path("M4.500 5.200 10.600 4 10 7.200 5 7.500Z", h);
  s += path("M4.200-2.600 8.200-3 8-1 5-.8Z", DARK) + path("M3.500-4.800 9-5 8.800-3.700 4-3.400Z", h === "#e3b04b" || h === "#d99a3c" ? "#8d5a1c" : h);
  const cut: Record<Look["cut"], string> = {
    crop: path("M-9.500 1.500C-12-13 6-16 9.500-5 5-7 0-7-2-3.500L-3 1.500-6.500 3Z", h), fade: path("M-9-3C-10-14 8-15 9-5 3-6.500-3-6.500-9-3Z", h), side: path("M-10 2C-13-14 8-18 11-6 6-5 2-8-1-7L-3 1.500-6 3.500Z", h), quiff: path("M-9.500 1.500C-12-12-2-17 5-15 10-14 14-11 11-6 5-8 0-7-2-3.500L-3 1.500-6.500 3Z", h),
    mop: path("M-10.500 3.500C-15-13 4-19 10.500-8L10-3.500C6-5.500 1-5.500-1-2.500L-2 4-6 6.500Z", h), long: path("M-10 2C-14-14 6-18 10-6 6-7 1-7-1-3.500L-1.500 4C-2 10-5 15-14 16-10 12-10.500 7-10 2Z", h), afro: dot(-1.500, -6.500, 13, h) + path("M1.500-5C3-7 7-7 8.700-5L9 0 2 0Z", l.skin) + path("M4.200-2.600 8.200-3 8-1 5-.8Z", DARK) + path("M3.500-4.800 9-5 8.800-3.700 4-3.400Z", h),
    curls: [[-8, 0], [-10, -5], [-7, -10], [-2, -12.500], [3.500, -12], [8, -8.500], [-4, -6], [1, -8]].map(([x, y]) => dot(x, y, 4, h)).join(""), bald: path("M-9-2C-9-6-7-8-5-8.500L-4-1-6.500 2Z", h, ` opacity=".7"`) + path("M-2-10C2-11.500 5-10 6-8", "none", `stroke="#f7f0e6" stroke-width="1.500" opacity=".5" stroke-linecap="round"`),
    band: path("M-10 2C-14-14 6-18 10-6 6-7 1-7-1-3.500L-1.500 4C-2 9-5 12-11 13-9 9-10.500 6-10 2Z", h) + path("M-10.500-6.500 9.800-8.500 10-5.200-11-3Z", "#f7f0e6"), bun: "",
  };
  return `<g transform="translate(${at[0]} ${at[1]}) rotate(${tilt}) scale(1.060)">${s}${cut[l.cut]}${keeper ? path("M-10.500-6C-9-15 8-16 9.500-6.500L17-4.500 16.500-2.800 8-4Z", "#1c1613") : ""}${path("M-4.500-.5C-6.500-2-7-.5-6 2-5 3.500-3.500 3-3.500 1Z", l.skin)}</g>`;
}
export interface Kit { shirt: string; trim: string; shorts: string; socks: string }
export const kitFrom = (k: readonly [string, string]): Kit => ({ shirt: k[0], trim: k[1], shorts: k[1], socks: k[0] });
/** A footballer in the middle of what his card says. ViewBox 0 0 120 140. */
export function man(num: number, kind: Kind, kit: Kit, extra?: Extra): string {
  const l = MEN[num], p = POSE[kind], keeper = num === 1, K = keeper ? { ...kit, shirt: "#3d7f52", trim: "#f7f0e6", shorts: "#1c1613", socks: "#1c1613" } : kit, bootC = extra === "gold" ? "#ffc933" : "#1c1613";
  const leg = (k: P, f: P, a: number, far: boolean) => { const cut: P = [k[0] + (f[0] - k[0]) * 0.12, k[1] + (f[1] - k[1]) * 0.12]; return limb(p.hip, k, 17, 12.5, l.skin) + limb(cut, f, 11.5, 7.5, K.socks) + limb([k[0] + (f[0] - k[0]) * 0.18, k[1] + (f[1] - k[1]) * 0.18], [k[0] + (f[0] - k[0]) * 0.26, k[1] + (f[1] - k[1]) * 0.26], 12, 12, K.trim) + boot(f, a, bootC) + (far ? limb(p.hip, k, 17, 12.5, DARK, shade) + limb(k, f, 12, 8, DARK, shade) : limb([p.hip[0] - 4, p.hip[1]], [k[0] - 3, k[1]], 7, 5, DARK, shade) + limb([cut[0] - 3, cut[1]], [f[0] - 2, f[1] - 2], 5, 3, DARK, shade)); };
  const arm = (e: P, h: P, far: boolean) => { const s: P = [p.neck[0] + (far ? 5 : -5), p.neck[1] + 7], mid: P = [e[0] + (h[0] - e[0]) * 0.05, e[1] + (h[1] - e[1]) * 0.05]; return (keeper ? limb(e, h, 8, 7, K.shirt) : limb(e, h, 8, 5.5, l.skin)) + dot(h[0], h[1], keeper ? 6 : 3.900, keeper ? "#f7f0e6" : l.skin) + limb(s, mid, 12, 9.5, K.shirt) + (keeper ? "" : limb([s[0] + (mid[0] - s[0]) * 0.86, s[1] + (mid[1] - s[1]) * 0.86], mid, 10, 10, K.trim)) + (far ? limb(s, e, 12, 9.5, DARK, shade) + limb(e, h, 8, 5.5, DARK, shade) : "") + (!far && extra === "armband" ? limb([s[0] + (e[0] - s[0]) * 0.4, s[1] + (e[1] - s[1]) * 0.4], [s[0] + (e[0] - s[0]) * 0.62, s[1] + (e[1] - s[1]) * 0.62], 13, 13, "#ffc933") : ""); };
  const [hx, hy] = p.hip, [nx, ny] = p.neck, body = `M${nx - 9} ${ny + 1}C${nx - 13} ${ny + 6} ${hx - 14} ${hy - 20} ${hx - 11} ${hy + 1}L${hx + 11} ${hy + 1}C${hx + 14} ${hy - 18} ${nx + 14} ${ny + 8} ${nx + 9} ${ny + 1}Z`;
  const short = (k: P, far: boolean) => { const e: P = [hx + (k[0] - hx) * 0.62, hy + (k[1] - hy) * 0.62]; return limb([hx, hy], e, 21, 19, K.shorts) + (far ? limb([hx, hy], e, 21, 19, DARK, shade) : ""); };
  return arm(p.fe, p.fh, true) + leg(p.fk, p.ff, p.fa ?? 0, true) + short(p.fk, true) + limb([nx, ny + 4], [p.head[0] - 2, p.head[1] + 8], 9, 8, l.skin) + leg(p.nk, p.nf, p.na ?? 0, false) + short(p.nk, false) + path(body, K.shirt)
    + path(`M${nx - 9} ${ny + 1}C${nx - 13} ${ny + 6} ${hx - 14} ${hy - 20} ${hx - 11} ${hy + 1}L${hx - 2} ${hy + 1}C${hx - 6} ${hy - 18} ${nx - 4} ${ny + 10} ${nx - 2} ${ny + 1}Z`, DARK, shade) + path(`M${nx - 6} ${ny}L${nx + 7} ${ny} ${nx + 2} ${ny + 7}Z`, K.trim) + head(l, p.head, p.tilt ?? 0, keeper) + arm(p.ne, p.nh, false)
    + (extra === "sponsor" ? `<g transform="translate(${(nx + hx) / 2 + 3} ${(ny + hy) / 2 + 2})"><rect x="-8" y="-5.500" width="16" height="11" fill="#f7f0e6"/><text y="4.200" text-anchor="middle" font-family="CrAnton,Impact,sans-serif" font-size="11" fill="#1c1613">£</text></g>` : "");
}
/** Where the ball is on each card, and the mark it leaves in the air. */
export function flight(kind: Kind, on: string): string {
  if (kind === "pass") return line("M92 127H116", on, 3, `stroke-dasharray="5 6"`) + ball(93, 122, 9);
  if (kind === "dribble") return line("M8 108C16 100 20 116 28 108", on, 3, `stroke-dasharray="5 6" opacity=".9"`) + ball(90, 122, 9);
  if (kind === "cross") return line("M104 90C110 70 113 50 104 26", on, 3, `stroke-dasharray="5 6"`) + ball(101, 20, 9);
  return path("M106 62 118 48 113 62 120 64 112 68 116 78Z", on, `opacity=".95"`) + ball(108, 50, 9);
}

/* ---------- on the grass, seen from behind ---------- */
export type Step = "run1" | "run2" | "stand" | "kick" | "joy";
const BACK: Record<Step, { lk: P; lf: P; rk: P; rf: P; le: P; lh: P; re: P; rh: P; up?: number }> = {
  stand: { lk: [-6, 70], lf: [-7, 92], rk: [6, 70], rf: [7, 92], le: [-17, 40], lh: [-15, 55], re: [17, 40], rh: [15, 55] },
  run1: { lk: [-7, 68], lf: [-6, 92], rk: [7, 65], rf: [9, 78], le: [-18, 38], lh: [-12, 48], re: [17, 40], rh: [21, 30] },
  run2: { lk: [-7, 65], lf: [-9, 78], rk: [7, 68], rf: [6, 92], le: [-17, 40], lh: [-21, 30], re: [18, 38], rh: [12, 48] },
  kick: { lk: [-6, 70], lf: [-5, 92], rk: [11, 62], rf: [15, 77], le: [-22, 34], lh: [-33, 28], re: [17, 41], rh: [24, 50] },
  joy: { lk: [-7, 68], lf: [-12, 87], rk: [7, 68], rf: [12, 87], le: [-18, 20], lh: [-21, 3], re: [18, 20], rh: [21, 3] },
};
/** One man from behind, number on his back. ViewBox -36 -6 72 106. */
export function back(num: number, step: Step, kit: Kit, faded = false): string {
  const l = MEN[num], p = BACK[step], keeper = num === 1, K = keeper ? { ...kit, shirt: "#3d7f52", trim: "#f7f0e6", shorts: "#1c1613", socks: "#1c1613" } : kit;
  const leg = (h: P, k: P, f: P) => limb(h, k, 11, 9, l.skin) + limb([k[0], k[1] + 2], f, 8.5, 6.5, K.socks) + path(`M${f[0] - 5} ${f[1] - 2}h10l1 6h-12Z`, "#1c1613") + limb(h, [(h[0] + k[0]) / 2, (h[1] + k[1]) / 2 + 3], 14, 13, K.shorts), arm = (s: P, e: P, h: P) => limb(e, h, 6.5, 5, l.skin) + limb(s, e, 9.5, 8, K.shirt) + dot(h[0], h[1], 3.2, l.skin);
  const hair = l.cut === "afro" ? dot(0, 6, 11.5, l.hair) : l.cut === "bald" ? dot(0, 8, 8.5, l.skin) + path("M-8.500 9C-7 14 7 14 8.500 9L8.500 12-8.500 12Z", l.hair) : l.cut === "long" ? path("M-9.500 7C-10-6 10-6 9.500 7L10 20H-10Z", l.hair) : l.cut === "band" ? path("M-9.500 7C-10-6 10-6 9.500 7L9 17H-9Z", l.hair) + path("M-9.600 4H9.600v3.500H-9.600Z", "#f7f0e6") : l.cut === "curls" || l.cut === "mop" ? path("M-10 9C-12-7 12-7 10 9 9 14 5 15 0 15-5 15-9 14-10 9Z", l.hair) : path("M-9 8C-9.500-4 9.500-4 9 8 8 12 4 12.500 0 12.500-4 12.500-8 12-9 8Z", l.hair);
  const s = arm([-12, 24], p.le, p.lh) + arm([12, 24], p.re, p.rh) + leg([-5.500, 53], p.lk, p.lf) + leg([5.500, 53], p.rk, p.rf) + limb([0, 14], [0, 20], 8, 9, l.skin) + dot(0, 8, 8.500, l.skin) + hair + path("M-9 18C-15 19-17 22-16.500 27L-12.500 30-11.500 55H11.500L12.500 30 16.500 27C17 22 15 19 9 18Z", K.shirt) + path("M5 18.500 9 18C15 19 17 22 16.500 27L12.500 30 11.500 55H4C8 44 8 30 5 18.500Z", "#1c1613", ` opacity=".2"`)
    + `<text y="46" text-anchor="middle" font-family="CrAnton,Impact,sans-serif" font-size="25" fill="${K.trim}" stroke="${K.shirt}" stroke-width=".6">${num}</text>`;
  return faded ? `<g opacity=".5">${s}</g>` : s;
}
/** A defender from the front: they face you. */
export function rival(kit: readonly [string, string], skin: string, hair: string): string {
  const [a, b] = kit, limbSkin = (h: P, k: P, f: P) => limb(h, k, 11, 9, skin) + limb([k[0], k[1] + 2], f, 8.5, 6.5, b) + path(`M${f[0] - 5} ${f[1] - 3}h10l1.500 7h-13Z`, "#1c1613") + limb(h, [(h[0] + k[0]) / 2, (h[1] + k[1]) / 2 + 3], 14, 13, b), arm = (s: P, e: P, h: P) => limb(e, h, 6.5, 5, skin) + limb(s, e, 9.5, 8, a) + dot(h[0], h[1], 3.2, skin);
  return arm([-12, 24], [-21, 36], [-27, 47]) + arm([12, 24], [21, 36], [27, 47]) + limbSkin([-5.500, 53], [-9, 69], [-12, 91]) + limbSkin([5.500, 53], [9, 69], [12, 91]) + limb([0, 14], [0, 20], 8, 9, skin) + dot(0, 8, 8.500, skin) + path("M-9 7C-10-5 10-5 9 7 7 1-6 1-9 7Z", hair) + path("M-5.500 6.500h4v2h-4ZM1.500 6.500h4v2h-4ZM-3 12.500h6v1.400h-6Z", "#1c1613")
    + path("M-9 18C-15 19-17 22-16.500 27L-12.500 30-11.500 55H11.500L12.500 30 16.500 27C17 22 15 19 9 18L0 23Z", a) + path("M-9 18 0 23 9 18 7 17 0 20-7 17Z", b) + path("M5 20 9 18C15 19 17 22 16.500 27L12.500 30 11.500 55H4C8 44 8 30 5 20Z", "#1c1613", ` opacity=".2"`);
}
/** Their keeper. ready: arms out on his line. dive: full stretch to the right (turn him round for the left). */
export function keeper(pose: "ready" | "dive" | "beaten", c = "#e8792b"): string {
  const skin = "#e2a77c", glove = (x: number, y: number) => dot(x, y, 6.5, "#f7f0e6") + path(`M${x - 3} ${y - 6}h2v5h-2ZM${x + 1} ${y - 6}h2v5h-2Z`, "#1c1613");
  if (pose === "dive") return `<g transform="translate(0 50) rotate(74)">${limb([-5, 12], [-10, 30], 12, 9, "#1c1613")}${limb([-10, 30], [-6, 48], 9, 7, c)}${limb([5, 12], [8, 32], 12, 9, "#1c1613")}${limb([8, 32], [10, 52], 9, 7, c)}${limb([-10, -20], [-8, -38], 10, 8, c)}${limb([-8, -38], [-5, -54], 8, 7, c)}${limb([10, -20], [11, -38], 10, 8, c)}${limb([11, -38], [7, -54], 8, 7, c)}${path("M-12-22C-14-10-11 8-11 14H11C11 8 14-10 12-22Z", c)}${dot(0, -33, 9, skin)}${path("M-9-33C-10-45 10-45 9-33 5-39-5-39-9-33Z", "#1c1613")}${glove(-5, -58)}${glove(7, -58)}</g>`;
  const up = pose === "beaten"; return limb([-5, 53], [-12, 70], 13, 10, "#1c1613") + limb([-12, 70], [-13, 91], 9, 7, c) + limb([5, 53], [12, 70], 13, 10, "#1c1613") + limb([12, 70], [13, 91], 9, 7, c) + path("M-19 89h11l1 7h-13ZM8 89h11l1 7H7Z", "#1c1613") + (up ? limb([-12, 24], [-20, 40], 11, 9, c) + limb([-20, 40], [-10, 56], 8, 7, c) + limb([12, 24], [20, 40], 11, 9, c) + limb([20, 40], [10, 56], 8, 7, c) + glove(-9, 58) + glove(9, 58) : limb([-12, 24], [-28, 30], 11, 9, c) + limb([-28, 30], [-36, 16], 8, 7, c) + limb([12, 24], [28, 30], 11, 9, c) + limb([28, 30], [36, 16], 8, 7, c) + glove(-37, 12) + glove(37, 12))
    + limb([0, 14], [0, 20], 8, 9, skin) + dot(0, 8, 8.500, skin) + path("M-9.500 4C-9-7 9-7 9.500 4L14 6H-14Z", "#1c1613") + path("M-5 7h3.500v2H-5ZM1.500 7H5v2H1.500ZM-3 13h6v1.300h-6Z", "#1c1613") + path("M-9 18C-15 19-17 22-16.500 27L-12.500 30-12 56H12L12.500 30 16.500 27C17 22 15 19 9 18Z", c) + path("M-12.300 38H12.300V43H-12.300Z", "#1c1613", ` opacity=".85"`);
}
