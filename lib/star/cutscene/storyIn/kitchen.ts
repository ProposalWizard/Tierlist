/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE ROOKS' KITCHEN: where Mum cuts hair on a stool in the middle of the floor, a sheet under it, and everything in
 * the story is talked about sideways. Warm, small, never quite dry: rain on the window, steam inside it, the team's
 * kit over your head. Options: `time` ("evening" (default) | "dawn" | "day"), `rain` (1), `hair` (0: the sheet is not
 * down), `tap`, `kettle` (steam). Acts: `tap`, `kettle`.
 * The window wall is −z, the camera's side +z; the camera stands in the near left corner (RUL-3D-012: a chair and the
 * washing close to it, the people, the units and the fridge, then the yard, the houses over the way, the mill).
 */
import type { StyleKit } from "../../style3d/kit";
import type { BuiltSet, SetOpts } from "../locations3d";
import { rng } from "../math";
import { photo, storyPhotos, hand } from "../storyMesh";
import { buildStoryProp } from "../storyProps";
import { Room, SANS, SERIF, bottle, cell, chair, disc, drape, frame, mix, mugOn, over, paint, rect, specks, surface, tone, type Ctx, type P3 } from "./room";
import { View, type Hour } from "./view";

export const KITCHEN = {
  x0: -2, x1: 2, z0: -1.75, z1: 2.3, h: 2.42,
  table: { x: 0.7, z: 0.3, w: 1.14, d: 0.74, top: 0.752 },
  stool: { x: -0.72, z: 0.46, top: 0.45 },
  counter: { x0: -0.72, x1: 1.4, z: -1.17, top: 0.905 },
  fridge: { x: 1.7, z: -1.44, w: 0.56, d: 0.58, h: 1.72 },
  /** The school photograph on the fridge door: its middle. */
  photo: [1.61, 1.45, -1.14] as P3,
  bag: [-0.74, 0, -0.93] as P3,
} as const;

/** The photograph before the real one has come: two boys, one kit. */
function drawBoys(g: Ctx, x: number, y: number, w: number, h: number) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); rect(g, "#b9c9d6", x, y, w, h); rect(g, "#6f9a58", x, y + h * 0.62, w, h * 0.38);
  for (const [k, hair, sk, up] of [[0.32, "#2b1b12", "#dba47c", 0.1], [0.68, "#b4531c", "#f0c3a6", 0]] as const) {
    const cx = x + w * k, cy = y + h * (0.36 + up); g.fillStyle = "#26407a"; g.beginPath(); g.moveTo(cx - w * 0.17, y + h); g.quadraticCurveTo(cx - w * 0.18, cy + h * 0.2, cx, cy + h * 0.17); g.quadraticCurveTo(cx + w * 0.18, cy + h * 0.2, cx + w * 0.17, y + h); g.fill(); rect(g, "#f0ece0", cx - w * 0.02, cy + h * 0.17, w * 0.04, h);
    disc(g, sk, cx, cy, w * 0.095, h * 0.15); g.fillStyle = hair; g.beginPath(); g.ellipse(cx, cy - h * 0.06, w * 0.105, h * 0.12, 0, Math.PI, 0); g.fill(); disc(g, "#20140e", cx - w * 0.035, cy, 1.6); disc(g, "#20140e", cx + w * 0.035, cy, 1.6); g.strokeStyle = "#8a4a3a"; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy + h * 0.045, w * 0.03, 0.2, 2.9); g.stroke();
  }
  g.restore();
}

export function buildKitchen(T: any, kit: StyleKit, o: SetOpts): BuiltSet {
  const time = (["dawn", "day"].includes(String(o.options?.time)) ? String(o.options!.time) : "evening") as Hour, K = KITCHEN;
  const r = new Room(T, kit, "kitchen", o, { tap: 0, kettle: time === "dawn" ? 0 : 1 }, { tap: 0.15, kettle: 1.2 });
  const { x0, x1, z0, z1, h } = K, C = K.counter, WIN: [number, number, number, number] = [-0.6, 0.84, 1.08, 2.1], WX0 = (WIN[0] + WIN[1]) / 2, WY = (WIN[2] + WIN[3]) / 2, WW = WIN[1] - WIN[0], WH = WIN[3] - WIN[2];
  const rain = o.options?.rain !== 0 && o.options?.rain !== false, eve = time === "evening";

  // ── the room: old paper painted over once, a floor that has been walked on for thirty years ──
  const lino = r.tex(paint(256, 256, (g) => {
    const s = 128, R = rng(6); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { rect(g, (i + j) % 2 ? "#8f8a72" : "#cbc3ab", i * s, j * s, s, s); for (let k = 0; k < 26; k++) { const x = i * s + R.next() * s, y = j * s + R.next() * s, q = 6 + R.next() * 20; g.save(); g.beginPath(); g.rect(i * s, j * s, s, s); g.clip(); const gr = g.createRadialGradient(x, y, 0, x, y, q), dk = R.next() < 0.55; gr.addColorStop(0, dk ? "rgba(70,58,40,0.13)" : "rgba(255,250,232,0.12)"); gr.addColorStop(1, "rgba(120,110,90,0)"); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } }
    specks(g, 256, 256, 420, ["rgba(60,45,28,0.16)", "rgba(255,248,228,0.16)", "rgba(90,74,50,0.14)"], 5, 3); g.strokeStyle = "rgba(58,46,32,0.42)"; g.lineWidth = 2; for (const v of [0, 128]) { g.strokeRect(v, -4, 128, 264); g.strokeRect(-4, v, 264, 128); }
  }), [1, 1]);
  const paper = r.tex(paint(256, 256, (g) => {
    rect(g, "#ffffff", 0, 0, 256, 256); const R = rng(4);
    const sprig = (x: number, y: number, f: number) => { g.save(); g.translate(x, y); g.scale(f, 1); g.strokeStyle = "rgba(112,104,66,0.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-7, 6, 3, -14); g.stroke(); for (const [a, b, c] of [[-9, 8, 0.7], [8, -1, -0.6], [-5, -8, 0.8]]) { g.save(); g.translate(a, b); g.rotate(c); disc(g, "rgba(118,118,74,0.26)", 0, 0, 3, 7.5); g.restore(); } for (let i = 0; i < 5; i++) disc(g, "rgba(176,104,62,0.27)", 3 + Math.cos(i * 1.26) * 5.4, -19 + Math.sin(i * 1.26) * 5.4, 4); disc(g, "rgba(206,160,62,0.45)", 3, -19, 2.8); g.restore(); };
    for (const [x, y, f] of [[64, 64, 1], [192, 192, -1], [192, 64, 0.72], [64, 192, -0.72]] as const) sprig(x, y, f);
    for (let i = 0; i < 40; i++) { const x = R.next() * 256, y = R.next() * 256, q = 16 + R.next() * 40, dk = R.next() < 0.6, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, dk ? "rgba(96,72,38,0.07)" : "rgba(255,255,255,0.2)"); gr.addColorStop(1, "rgba(120,96,60,0)"); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    rect(g, "rgba(90,70,40,0.12)", 0, 0, 1.5, 256);
  }), [1, 1]);
  const wall = "#d9c79a"; r.shell({ x0, x1, z0, z1, h, ext: 3, wall: { b: wall, l: "#d3c08f", r: "#d3c08f", f: wall }, paper: { map: paper, k: [1.55, 1.55] }, ceil: "#ddd3bd", skirt: "#e0d5bd", holes: { b: [WIN], l: [[-1.3, -0.48, 0, 2.02]] }, floor: { map: lino, k: 1.55 } });
  // the lamps: one over the table, a round one on the ceiling for the hair, the bulb in the hall, the hour outside
  const LW = "#ffcf96", win = { evening: ["#7f97c8", 0.16], dawn: ["#ffc6a2", 0.55], day: ["#dfe8ee", 1.15], night: ["#7f97c8", 0.1] }[time] as [string, number], on = time === "day" ? 0.62 : 1;
  r.glow([K.table.x, 1.86, K.table.z], LW, 1.05 * on, { reach: 1.15, up: 0.34, soft: 0.12 }); r.glow([-0.62, 2.3, 0.34], "#ffdcae", 0.62 * on, { reach: 1.7, up: 1, soft: 0.1 }); r.glow([x0 - 0.5, 1.95, -0.92], "#ffb871", 0.5 * on, { reach: 1.2 });
  r.pane([WX0, WY, z0 + 0.02], WW, WH, [0, 0, 1], win[0], win[1], 2.4); r.dim(time === "day" ? "#d3d8d8" : "#d8c3a4", time === "day" ? "#a59d8c" : "#a17c56", time === "day" ? 0.2 : 0.135);
  r.block(K.table.x, K.table.z, K.table.w, K.table.d, 0.035, K.table.top - 0.035); r.block((C.x0 + 1.4) / 2, (z0 + C.z) / 2, 1.4 - C.x0, C.z - z0, C.top); r.block(K.fridge.x, K.fridge.z, K.fridge.w, K.fridge.d, K.fridge.h); r.block(-1.68, 1.02, 0.58, 0.58, 0.85);

  // ── outside: the yard, the backs of the houses over the way, somebody's telly, the mill ──
  const V = new View(r, time, rain);
  V.sky([6, -2, -90], 190, 70); V.ground(-14, 22, -16, z0 - 0.15, -0.16); V.wall(-7, 9, -6.2, 1.95, [2.1, 3.05, "#4d6a58"]);
  V.row(-13, 8, -17, { lit: (i, k) => (eve ? [0.95, 0, 0.8, 0, 0.9, 0.35, 0, 1][(i * 3 + k) % 8] : time === "dawn" ? [0.9, 0, 0, 0, 0, 0.8, 0, 0][(i * 3 + k) % 8] : [0.5, 0, 0, 0, 0, 0, 0, 0][(i * 3 + k) % 8]), seed: 5 }); V.town(-4.5, -74);
  V.line([-3.4, 2.1, -4.9], [5.6, 2.25, -5.6], [[0.42, 0.5, 0.62, "#d9d5c8"], [0.56, 0.46, 0.55, "#5f7396"]]);
  V.P.cyl(0.045, 0.05, 2.5, -3.4, 1.05, -4.9, V.c("#6d6a62"), 7); V.done(); V.fall([1.2, -0.4, z0 - 1.1], 7, 4.4, 0, 3, 1.5); V.glass([WX0, WY, z0 - 0.07], WW, WH, 0, { steam: 0.72, drops: 70 });
  if (eve) { const t = r.parts(); t.panel(0.95, 0.85, -13 + 4.4 * 3 + 4.4 - 1.25, 1.62, -14.18, "#9fc4ff"); const m = r.flat(t, { pass: true, name: "their telly" }); r.on((s) => { const k = 0.55 + 0.25 * Math.sin(s * 7.3) * Math.sin(s * 2.9) + 0.2 * Math.sign(Math.sin(s * 1.7 + Math.sin(s * 0.9) * 2)); m.material.color.setRGB(k * 0.8, k * 0.9, k); }); }

  // ── everything painted: one mesh of joinery, one of things ──
  const J = r.parts(), P = r.parts(), M = r.parts(); // wood and paint; things; bright metal
  const white = "#f0e9d6", cup = "#dfe3cf", cupD = tone(cup, -0.09), knob = "#8d6a3a";
  // the window: reveal, frame, a middle bar, the sill
  J.in({ at: [WX0, WY, z0] }, () => { const w = WW, hh = WH; for (const s of [-1, 1]) { J.box(0.05, hh, 0.14, s * (w / 2), 0, -0.06, white); J.box(w, 0.05, 0.14, 0, s * (hh / 2), -0.06, white); } J.box(0.048, hh, 0.045, 0.12, 0, -0.06, white); J.box(w * 0.55, 0.034, 0.04, -0.3, 0.22, -0.06, white); frame(J, w + 0.05, hh + 0.05, 0.06, 0.025, white); J.rbox(w + 0.26, 0.035, 0.19, 0.01, 0, -hh / 2 - 0.035, 0.07, white); });
  // the back door: its glass is frosted, the light of the yard behind it; the cat flap nobody uses
  J.in({ at: [-1.38, 0, z0] }, () => {
    frame(J, 0.8, 4.04, 0.07, 0.035, white); J.box(0.8, 2.02, 0.03, 0, 1.01, 0.012, "#6f8f86", undefined, [0.75, 1]);
    J.box(0.62, 0.72, 0.012, 0, 0.44, 0.031, tone("#6f8f86", -0.14)); J.box(0.56, 0.66, 0.012, 0, 0.44, 0.034, "#6f8f86"); J.box(0.24, 0.26, 0.014, 0.04, 0.3, 0.041, "#d9d4c4"); J.box(0.19, 0.2, 0.014, 0.04, 0.29, 0.046, "#9a968a");
    J.rbox(0.03, 0.14, 0.012, 0.004, 0.33, 1.02, 0.033, "#c9a24a");
  });
  M.in({ at: [-1.38, 0, z0] }, () => { M.cyl(0.011, 0.011, 0.1, 0.29, 1.04, 0.07, "#c9a24a", 8, [0, 0, Math.PI / 2]); M.cyl(0.01, 0.01, 0.04, 0.33, 1.04, 0.05, "#c9a24a", 8, [Math.PI / 2, 0, 0]); });
  { const F = r.parts(true), c = r.tex(paint(64, 96, (g) => { const gr = g.createLinearGradient(0, 0, 0, 96), a = time === "evening" ? ["#33456b", "#4b577a"] : time === "dawn" ? ["#a9a0a8", "#dcb79c"] : ["#c8d3da", "#dfe4e4"]; gr.addColorStop(0, a[0]); gr.addColorStop(1, a[1]); g.fillStyle = gr; g.fillRect(0, 0, 64, 96); specks(g, 64, 96, 500, ["rgba(255,255,255,0.12)", "rgba(0,0,0,0.08)"], 4, 6); })); F.add(new T.PlaneGeometry(0.56, 0.98), "#ffffff", { at: [-1.38, 1.42, z0 + 0.029] }); r.flat(F, { map: c }); }
  J.box(0.6, 0.03, 0.02, -1.38, 0.9, z0 + 0.035, "#5f7d74"); J.box(0.03, 0.98, 0.02, -1.38, 1.42, z0 + 0.035, "#5f7d74"); J.box(0.56, 0.03, 0.02, -1.38, 1.5, z0 + 0.035, "#5f7d74");
  P.rbox(0.78, 0.014, 0.46, 0.006, -1.38, 0.008, -1.56, (x, y, z) => (Math.abs(x) > 0.35 || Math.abs(z) > 0.19 ? "#4a3626" : "#7d5c3a")); r.under(-1.38, -1.56, 0.95, 0.62, 0.5);

  // the units under the window, the cooker, the worktop
  const unit = (a: number, b: number, y0: number, y1: number, zf: number) => { const w = b - a, n = Math.max(1, Math.round(w / 0.46)); J.box(w, y1 - y0, zf - z0, (a + b) / 2, (y0 + y1) / 2, (zf + z0) / 2, cupD, undefined, [0.8, 1]); for (let i = 0; i < n; i++) { const c = a + (w / n) * (i + 0.5); J.rbox(w / n - 0.02, y1 - y0 - 0.03, 0.018, 0.006, c, (y0 + y1) / 2, zf + 0.009, cup, undefined, [0.86, 1]); J.box(w / n - 0.15, y1 - y0 - 0.16, 0.004, c, (y0 + y1) / 2, zf + 0.0195, tone(cup, -0.05)); P.ball(0.014, c + (i % 2 ? -1 : 1) * (w / n / 2 - 0.06), y0 < 0.5 ? y1 - 0.12 : y0 + 0.12, zf + 0.03, knob, 8); } };
  J.box(C.x1 - C.x0 - 0.02, 0.09, 0.5, (C.x0 + C.x1) / 2, 0.045, -1.62, "#4b4438");
  unit(C.x0, 0.84, 0.09, 0.865, C.z); unit(0.86, 1.36, 1.5, 2.16, z0 + 0.31);
  r.under((C.x0 + C.x1) / 2, C.z, C.x1 - C.x0 + 0.1, 0.34, 0.9);
  // the cooker: white, four rings, a glass door with a tea towel on its handle
  P.rbox(0.5, 0.9, 0.57, 0.012, 1.1, 0.45, C.z - 0.285, "#ece7da", undefined, [0.8, 1]); P.box(0.4, 0.3, 0.008, 1.1, 0.42, C.z + 0.004, "#1d1a1a"); P.box(0.46, 0.07, 0.01, 1.1, 0.83, C.z + 0.005, "#d8d2c2"); for (let i = 0; i < 5; i++) P.cyl(0.016, 0.016, 0.02, 0.92 + i * 0.09, 0.83, C.z + 0.016, "#2b2a2c", 10, [Math.PI / 2, 0, 0]);
  M.cyl(0.009, 0.009, 0.4, 1.1, 0.63, C.z + 0.035, "#c3c7cc", 8, [0, 0, Math.PI / 2]); P.box(0.46, 0.006, 0.5, 1.1, 0.905, C.z - 0.29, "#232226"); for (const [x, z] of [[0.99, -0.16], [1.21, -0.16], [0.99, -0.4], [1.21, -0.4]]) { P.ring(0.066, 0.008, x, 0.913, C.z + z, "#4a484c", [Math.PI / 2, 0, 0], Math.PI * 2, 16); }
  // a pan on the back ring
  M.lathe([[0.001, 0], [0.085, 0], [0.09, 0.006], [0.09, 0.1], [0.093, 0.104], [0.086, 0.104], [0.085, 0.09], [0.001, 0.09]], 1.21, 0.918, C.z - 0.4, "#b9bdc3", 18); P.cyl(0.011, 0.012, 0.19, 1.21 - 0.13, 1.0, C.z - 0.33, "#26262a", 8, [0, 0.7, Math.PI / 2]);

  const top = r.tex(paint(128, 128, (g) => { rect(g, "#b9ab8e", 0, 0, 128, 128); specks(g, 128, 128, 700, ["rgba(90,66,40,0.35)", "rgba(250,240,215,0.4)", "rgba(120,92,60,0.3)"], 2.4, 9); }), [3, 1]);
  { const Q = r.parts(true); const w = 0.84 - C.x0 + 0.02; Q.rbox(w, 0.04, 0.62, 0.012, (C.x0 + 0.84) / 2, C.top - 0.02, z0 + 0.31, "#ffffff"); r.solid(Q, { map: top, rough: 0.5, name: "worktop" }); }
  // tiles behind it
  const tiles = r.tex(paint(128, 128, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const odd = (i * 5 + j * 3) % 11 === 4; rect(g, ["#f4ecd8", "#f0e6cf", "#f6f0df"][(i + j * 2) % 3], i * 32, j * 32, 32, 32); if (odd) { disc(g, "#c98a3a", i * 32 + 16, j * 32 + 16, 6); for (let k = 0; k < 4; k++) disc(g, "#7f9a5a", i * 32 + 16 + Math.cos(k * 1.57 + 0.78) * 9, j * 32 + 16 + Math.sin(k * 1.57 + 0.78) * 9, 3); } g.strokeStyle = "rgba(150,132,100,0.7)"; g.lineWidth = 2; g.strokeRect(i * 32, j * 32, 32, 32); } }), [1, 1]);
  { const Q = r.parts(true); const y0 = C.top, yw = WIN[2] - 0.05, y1 = 1.5, k = 1 / 0.44; Q.add(r.sheetGeo(x1 - C.x0 - 0.56, yw - y0, k), "#ffffff", { at: [(C.x0 + x1 - 0.56) / 2, (y0 + yw) / 2, z0 + 0.008] }); Q.add(r.sheetGeo(x1 - 0.56 - 0.76, y1 - yw, k, 0, yw - y0), "#ffffff", { at: [(0.76 + x1 - 0.56) / 2, (yw + y1) / 2, z0 + 0.008] }); r.solid(Q, { map: tiles, rough: 0.35, cast: false, name: "tiles" }); }
  // the sink, its drainer, the tap: a tall bent one
  const SX = -0.02; M.box(0.86, 0.012, 0.44, SX - 0.2, C.top + 0.003, z0 + 0.32, "#c3c7cc"); P.box(0.38, 0.004, 0.32, SX, C.top + 0.011, z0 + 0.31, "#5f656d"); P.box(0.32, 0.004, 0.26, SX, C.top + 0.0125, z0 + 0.31, "#474c54"); for (let i = 0; i < 6; i++) M.box(0.34, 0.006, 0.008, SX - 0.4, C.top + 0.011, z0 + 0.18 + i * 0.05, "#a4a9b0");
  M.cyl(0.022, 0.026, 0.03, SX, C.top + 0.02, z0 + 0.13, "#d3d6da", 12); M.tube([[SX, C.top + 0.02, z0 + 0.13], [SX, C.top + 0.2, z0 + 0.13], [SX, C.top + 0.27, z0 + 0.18], [SX, C.top + 0.25, z0 + 0.26], [SX, C.top + 0.21, z0 + 0.275]], 0.011, "#d3d6da", 24, 8); for (const s of [-1, 1]) { M.cyl(0.013, 0.015, 0.05, SX + s * 0.07, C.top + 0.03, z0 + 0.13, "#d3d6da", 10); P.ball(0.016, SX + s * 0.07, C.top + 0.062, z0 + 0.13, s < 0 ? "#b7352c" : "#2f62b8", 8); }
  { const w = r.parts(); w.cyl(0.0075, 0.006, 0.2, 0, -0.1, 0, "#e9f3fa", 8); w.cyl(0.022, 0.012, 0.012, 0, -0.196, 0, "#ffffff", 10); const s = r.flat(w, { transparent: true, opacity: 0.75, name: "water" }); s.position.set(SX, C.top + 0.212, z0 + 0.275); r.on((t) => { const v = r.acts.get("tap"); s.visible = v > 0.05; s.scale.set(0.5 + 0.5 * v, 1, 0.5 + 0.5 * v); s.rotation.y = t * 9; }); }

  // on the worktop: washing up, the kettle, toast, tea things
  bottle(P, SX + 0.27, C.top, z0 + 0.12, 0.23, 0.032, "#6fae3f", "#f2efe4", "#e8e4d6");
  for (let i = 0; i < 4; i++) P.cyl(0.1, 0.1, 0.008, SX - 0.5 + i * 0.045, C.top + 0.115, z0 + 0.33, i % 2 ? "#f3efe4" : "#a9c2cf", 20, [0, 0, Math.PI / 2 - 0.16]); mugOn(P, SX - 0.28, C.top + 0.01, z0 + 0.22, "#cf5b3a", false, 2);
  // the kettle (0.62): cream, a black handle; it steams
  P.in({ at: [0.56, C.top, z0 + 0.36], rot: [0, 0.7, 0] }, () => { P.cyl(0.085, 0.09, 0.02, 0, 0.01, 0, "#26262a", 20); P.lathe([[0.001, 0.02], [0.084, 0.02], [0.086, 0.03], [0.07, 0.2], [0.062, 0.215], [0.03, 0.226], [0.001, 0.228]], 0, 0, 0, "#e7dfc8", 20); P.ball(0.012, 0, 0.236, 0, "#26262a", 8); P.tube([[0.062, 0.2, 0], [0.12, 0.2, 0], [0.13, 0.13, 0], [0.105, 0.06, 0], [0.085, 0.055, 0]], 0.011, "#26262a", 20, 7); P.add(new T.ConeGeometry(0.028, 0.07, 10), "#e7dfc8", { at: [-0.082, 0.185, 0], rot: [0, 0, 0.9], scale: [0.7, 1, 1] }); });
  r.steam([0.49, C.top + 0.22, z0 + 0.42], 0.2, 0.62, () => r.acts.get("kettle"));
  for (const [i, c] of [[0, "#c98a3a"], [1, "#8c4a32"], [2, "#6f8f86"]] as const) { P.cyl(0.042, 0.042, 0.1, 0.72 + i * 0.05 - (i === 2 ? 0.1 : 0), C.top + 0.05, z0 + (i === 2 ? 0.22 : 0.1), c, 14); P.cyl(0.044, 0.044, 0.014, 0.72 + i * 0.05 - (i === 2 ? 0.1 : 0), C.top + 0.106, z0 + (i === 2 ? 0.22 : 0.1), "#e8dcc0", 14); }
  // the toaster, a loaf in its bag
  P.rbox(0.27, 0.17, 0.15, 0.035, -0.66, C.top + 0.095, z0 + 0.17, "#c8c4ba", undefined, [0.8, 1], 2); for (const z of [-0.025, 0.025]) P.box(0.2, 0.006, 0.022, -0.66, C.top + 0.18, z0 + 0.17 + z, "#2a2523");
  // the sill: the radio with its aerial up, a plant that is hanging on
  P.in({ at: [-0.36, 1.143, z0 + 0.075], rot: [0, 0.16, 0] }, () => { P.rbox(0.25, 0.145, 0.07, 0.014, 0, 0.0745, 0, "#a5432f", undefined, [0.85, 1.05], 2); P.box(0.11, 0.1, 0.004, -0.055, 0.073, 0.036, "#2a2220"); for (let i = 0; i < 6; i++) P.box(0.1, 0.004, 0.005, -0.055, 0.032 + i * 0.0165, 0.038, "#6e6258"); P.box(0.085, 0.03, 0.004, 0.06, 0.1, 0.036, "#f2e2b0"); P.box(0.004, 0.028, 0.006, 0.074, 0.1, 0.038, "#c43a2a"); for (const x of [0.035, 0.085]) P.cyl(0.015, 0.015, 0.014, x, 0.05, 0.041, "#e8dcc0", 12, [Math.PI / 2, 0, 0]); P.tube([[-0.09, 0.15, 0], [0.0, 0.155, 0.02], [0.09, 0.15, 0]], 0.006, "#e8dcc0", 10, 6); });
  M.cyl(0.0022, 0.0022, 0.34, -0.2, 1.42, z0 + 0.06, "#d3d6da", 5, [0, 0, -0.42]);
  P.in({ at: [0.42, 1.143, z0 + 0.075] }, () => { P.cyl(0.05, 0.038, 0.085, 0, 0.0425, 0, "#b5633d", 14); P.cyl(0.046, 0.046, 0.006, 0, 0.083, 0, "#3a2a1c", 12); const R = rng(5); for (let i = 0; i < 16; i++) { const a = i * 2.4, l = 0.07 + R.next() * 0.07; P.add(new T.SphereGeometry(0.03, 7, 5), i % 3 ? "#5d8a3e" : "#7da64c", { at: [Math.sin(a) * l * 0.62, 0.1 + l * 0.9, Math.cos(a) * l * 0.42], rot: [0.4, a, 0.3], scale: [1, 0.24, 0.62] }); } });
  // gingham curtains, tied back
  const ging = r.tex(paint(64, 64, (g) => { rect(g, "#f6ecd6", 0, 0, 64, 64); g.fillStyle = "rgba(196,74,52,0.55)"; g.fillRect(0, 0, 32, 64); g.fillRect(0, 0, 64, 32); }), [1, 1]);
  { const Q = r.parts(true); for (const s of [-1, 1]) Q.add(surface(T, 20, 10, (u, v) => { const k = 1 - v, pinch = 1 - 0.55 * Math.exp(-Math.pow((k - 0.62) / 0.24, 2)); const side = s * 0.72, a = (u - (s > 0 ? 1 : 0)) * 0.4 * pinch; return [0.04 + side + a, 2.12 - k * 1.02, z0 + 0.05 + 0.02 * Math.sin(u * 26) * (0.5 + 0.5 * k)]; }, (u, v) => [u * 5, v * 7]), "#ffffff"); Q.add(surface(T, 40, 3, (u, v) => [0.04 + (u - 0.5) * 1.5, 2.16 - (1 - v) * 0.2, z0 + 0.075 + 0.016 * Math.sin(u * 70)], (u, v) => [u * 13, v * 1.6]), "#ffffff"); r.solid(Q, { map: ging, side: T.DoubleSide, rough: 0.95, name: "curtains" }); }

  // ── the fridge: magnets, the takeaway's menu, the fixture list, two boys in one kit ──
  const F = K.fridge, ff = F.z + F.d / 2; P.rbox(F.w, F.h, F.d, 0.03, F.x, F.h / 2 + 0.01, F.z, "#eae6d8", undefined, [0.82, 1], 2); P.box(F.w + 0.002, 0.008, 0.02, F.x, 1.14, ff - 0.006, "#8d887a"); M.rbox(0.018, 0.26, 0.026, 0.006, F.x - 0.235, 1.3, ff + 0.014, "#c3c7cc"); M.rbox(0.018, 0.3, 0.026, 0.006, F.x - 0.235, 0.92, ff + 0.014, "#c3c7cc"); r.under(F.x, F.z + 0.06, 0.7, 0.72, 1.4);
  const bits = paint(512, 512, () => undefined), bg = bits.getContext("2d")!, bt = r.tex(bits);
  const drawBits = (im: HTMLImageElement | null) => {
    const g = bg; rect(g, "#eae6d8", 0, 0, 512, 512);
    // the photograph (0,0 160×128), white edge
    rect(g, "#fbf8ef", 0, 0, 160, 128); if (!im || !photo(g, im, "school", 8, 8, 144, 104)) drawBoys(g, 8, 8, 144, 104); g.fillStyle = "#3a3f55"; g.font = `italic 600 11px ${SERIF}`; g.textAlign = "center"; g.fillText("one kit between them", 80, 123);
    // the takeaway menu (170,0 100×150)
    rect(g, "#c23a2b", 170, 0, 100, 150); g.fillStyle = "#ffe08a"; g.font = `900 19px ${SANS}`; g.fillText("GOLDEN", 220, 30); g.fillText("FRY", 220, 52); for (let i = 0; i < 8; i++) { rect(g, "rgba(255,240,205,0.75)", 182, 68 + i * 9, 50 + (i % 3) * 6, 3); rect(g, "rgba(255,240,205,0.75)", 246, 68 + i * 9, 12, 3); }
    // the fixture list (280,0 110×150)
    rect(g, "#f7f3e8", 280, 0, 110, 150); rect(g, "#1f2f57", 280, 0, 110, 24); g.fillStyle = "#fff"; g.font = `900 12px ${SANS}`; g.fillText("THE FEATHERS", 335, 17); g.fillStyle = "#2a2c33"; g.font = `700 9px ${SANS}`; for (let i = 0; i < 9; i++) { rect(g, "#4a4e5a", 290, 34 + i * 12, 12, 4); rect(g, "#7a7e8a", 308, 34 + i * 12, 40 + (i * 7) % 24, 4); } g.strokeStyle = "#1f3f9e"; g.lineWidth = 2; g.beginPath(); g.ellipse(334, 72, 46, 8, 0.03, 0, 7); g.stroke();
    // his shifts, on a calendar (400,0 112×150)
    rect(g, "#fbf8ef", 400, 0, 112, 150); rect(g, "#6f9a8c", 400, 0, 112, 62); g.fillStyle = "#4f7a50"; g.beginPath(); g.moveTo(400, 62); g.lineTo(436, 24); g.lineTo(462, 46); g.lineTo(486, 18); g.lineTo(512, 50); g.lineTo(512, 62); g.fill(); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { g.strokeStyle = "#b8b3a4"; g.lineWidth = 1; g.strokeRect(404 + i * 15, 68 + j * 16, 15, 16); } g.strokeStyle = "#c23a2b"; g.lineWidth = 2; for (const [i, j] of [[0, 1], [3, 1], [4, 2], [1, 3]]) { g.beginPath(); g.moveTo(406 + i * 15, 71 + j * 16); g.lineTo(417 + i * 15, 82 + j * 16); g.moveTo(417 + i * 15, 71 + j * 16); g.lineTo(406 + i * 15, 82 + j * 16); g.stroke(); }
    // a clock (0,160 128×128)
    disc(g, "#a5432f", 64, 224, 62); disc(g, "#f7f1e0", 64, 224, 53); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; rect(g, "#2a2523", 62 + Math.sin(a) * 44, 222 - Math.cos(a) * 44, 5, 5); } g.strokeStyle = "#1c1816"; g.lineCap = "round"; const hm = time === "dawn" ? [6, 10] : [8, 52]; for (const [a, l, w] of [[((hm[0] % 12) + hm[1] / 60) / 12, 26, 6], [hm[1] / 60, 40, 4]]) { g.lineWidth = w; g.beginPath(); g.moveTo(64, 224); g.lineTo(64 + Math.sin(a * 6.283) * l, 224 - Math.cos(a * 6.283) * l); g.stroke(); }
    // how tall they were: pencil on the wall (140,160 120×250)
    rect(g, "#ecd08a", 140, 160, 120, 250); g.strokeStyle = "rgba(70,58,44,0.85)"; g.lineWidth = 2; const J2 = [396, 352, 314, 278, 246, 222], M2 = [388, 338, 296, 252, 214, 182]; J2.forEach((y, i) => { g.beginPath(); g.moveTo(152, y); g.lineTo(188, y - 1); g.stroke(); hand(g, String(7 + i * 2), 156, y - 4, { size: 11, colour: "rgba(70,58,44,0.8)", wobble: 0.6, seed: i }); }); M2.forEach((y, i) => { g.beginPath(); g.moveTo(208, y); g.lineTo(246, y + 1); g.stroke(); hand(g, String(7 + i * 2), 214, y - 4, { size: 11, colour: "rgba(70,58,44,0.8)", wobble: 0.6, seed: 9 + i }); }); hand(g, "JAMIE", 148, 408, { size: 12, colour: "rgba(70,58,44,0.9)", wobble: 0.6, seed: 2 }); hand(g, "MARV", 208, 408, { size: 12, colour: "rgba(70,58,44,0.9)", wobble: 0.6, seed: 4 });
    // a drawing by a small boy (270,160 110×90), a red bill (390,160 90×120)
    rect(g, "#fdfaf0", 270, 160, 110, 90); rect(g, "#79b04a", 274, 218, 102, 28); disc(g, "#f3c33a", 358, 178, 10); g.strokeStyle = "#2f62b8"; g.lineWidth = 4; g.beginPath(); g.moveTo(312, 196); g.lineTo(312, 222); g.moveTo(312, 204); g.lineTo(328, 198); g.moveTo(312, 222); g.lineTo(302, 238); g.moveTo(312, 222); g.lineTo(324, 236); g.stroke(); disc(g, "#e8b08c", 312, 188, 9); disc(g, "#2a2523", 340, 236, 6); g.strokeStyle = "#8a8a88"; g.lineWidth = 3; g.strokeRect(276, 192, 22, 34);
    rect(g, "#fbf8ef", 390, 160, 90, 120); rect(g, "#c23a2b", 390, 160, 90, 26); g.fillStyle = "#fff"; g.font = `900 13px ${SANS}`; g.fillText("REMINDER", 435, 178); for (let i = 0; i < 7; i++) rect(g, "#9a978c", 400, 198 + i * 10, 40 + (i * 13) % 32, 3); g.textAlign = "left";
    // a tea towel (270,290 90×150), the washing powder (370,290 90×120)
    rect(g, "#f4ecd8", 270, 290, 90, 150); for (let i = 0; i < 5; i++) { rect(g, "#4a7a9a", 270, 300 + i * 30, 90, 6); rect(g, "#4a7a9a", 280 + i * 18, 290, 4, 150); }
    rect(g, "#2f62b8", 370, 290, 90, 120); disc(g, "#ffffff", 415, 345, 36); g.fillStyle = "#e0492e"; g.font = `900 25px ${SANS}`; g.textAlign = "center"; g.fillText("WHIZZ", 415, 354); g.textAlign = "left";
  };
  drawBits(null); r.wait(storyPhotos().then((im) => { if (im) { drawBits(im); bt.needsUpdate = true; } }));
  {
    const Q = r.parts(true), put = (part: [number, number, number, number], w: number, hh: number, at: P3, rot: P3 = [0, 0, 0]) => Q.add(r.cut(w, hh, part, 512, 512), "#ffffff", { at, rot });
    const z = ff + 0.0022; put([0, 0, 160, 128], 0.165, 0.132, [K.photo[0], K.photo[1], z + 0.001], [0, 0, 0.05]); put([170, 0, 100, 150], 0.105, 0.158, [1.8, 1.4, z], [0, 0, -0.07]); put([280, 0, 110, 150], 0.125, 0.17, [1.64, 0.96, z], [0, 0, 0.03]); put([270, 160, 110, 90], 0.15, 0.123, [1.82, 0.98, z], [0, 0, -0.05]); put([390, 160, 90, 120], 0.09, 0.12, [1.83, 1.22, z], [0, 0, 0.04]);
    // on the right wall: the clock, the calendar; by the hall: how tall they were
    put([400, 0, 112, 150], 0.3, 0.4, [x1 - 0.006, 1.55, 0.02], [0, -Math.PI / 2, 0]); put([140, 160, 120, 250], 0.4, 0.83, [x0 + 0.004, 1.3, 0.06], [0, Math.PI / 2, 0]);
    // the tea towel on the oven's handle, the powder on the machine
    put([270, 290, 90, 150], 0.2, 0.34, [1.02, 0.475, C.z + 0.047]); put([370, 290, 90, 120], 0.16, 0.21, [-1.62, 0.985, 1.291], [0, 2.75, 0]);
    r.solid(Q, { map: bt, rough: 0.8, cast: false, name: "bits" });
    const D = r.parts(true), cg = new T.CylinderGeometry(0.15, 0.15, 0.03, 26); { const uv = cg.attributes.uv, n = cg.attributes.normal; for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, (0 + uv.getX(i) * 128) / 512, 1 - (160 + (1 - uv.getY(i)) * 128) / 512); else uv.setXY(i, 0.03, 1 - 224 / 512); } D.add(cg, "#ffffff", { at: [x1 - 0.016, 2.04, 0.02], rot: [0, 0, Math.PI / 2] }); r.solid(D, { map: bt, rough: 0.6, cast: false, name: "clock" });
  }
  for (const [x, y, c] of [[1.6, 1.505, "#2f62b8"], [1.8, 1.47, "#f3c33a"], [1.64, 1.035, "#c23a2b"], [1.82, 1.03, "#5d8a3e"], [1.83, 1.27, "#e78a2c"], [1.76, 1.62, "#c23a2b"], [1.52, 1.25, "#5d8a3e"], [1.55, 1.63, "#7a4fa0"]] as const) P.cyl(0.011, 0.011, 0.008, x, y, ff + 0.006, c, 10, [Math.PI / 2, 0, 0]);
  // on the fridge: cereal, a small cup somebody won once
  P.box(0.19, 0.28, 0.07, 1.58, F.h + 0.15, F.z - 0.05, "#e0a02c", [0, 0.25, 0]); P.box(0.19, 0.1, 0.002, 1.588, F.h + 0.17, F.z - 0.013, "#f6ecd6", [0, 0.25, 0]); P.box(0.16, 0.24, 0.06, 1.8, F.h + 0.13, F.z - 0.1, "#3f7a52", [0, -0.2, 0]);
  M.in({ at: [1.76, F.h + 0.01, F.z + 0.13] }, () => { M.box(0.06, 0.035, 0.06, 0, 0.0175, 0, "#2a2220"); M.lathe([[0.001, 0.035], [0.02, 0.036], [0.007, 0.055], [0.008, 0.075], [0.03, 0.1], [0.036, 0.145], [0.032, 0.145], [0.026, 0.105], [0.001, 0.095]], 0, 0, 0, "#e0b13a", 14); for (const s of [-1, 1]) M.ring(0.017, 0.0035, s * 0.036, 0.12, 0, "#e0b13a", [0, 0, 0], Math.PI * 2, 12); });

  // ── the hall through the open doorway ──
  J.in({ at: [x0, 0, -0.95], rot: [0, Math.PI / 2, 0] }, () => { frame(J, 0.82, 4.04, 0.07, 0.03, white); J.box(0.05, 2.02, 0.12, -0.41, 1.01, -0.06, white); J.box(0.05, 2.02, 0.12, 0.41, 1.01, -0.06, white); });
  { const H = r.parts(), hx = x0 - 1.75; H.panel(1.1, 2.42, hx, 1.21, -0.95, "#c59f5c", [0, Math.PI / 2, 0]); H.panel(1.75, 2.42, x0 - 0.875, 1.21, -1.5, "#bb9552", [0, 0, 0]); H.panel(1.75, 2.42, x0 - 0.875, 1.21, -0.4, "#bb9552", [0, Math.PI, 0]); H.panel(1.75, 1.1, x0 - 0.875, 0.003, -0.95, "#6f3f34", [-Math.PI / 2, 0, 0]); H.panel(1.75, 1.1, x0 - 0.875, 2.4, -0.95, "#d3bd8c", [Math.PI / 2, 0, 0]); r.solid(H, { cast: false, name: "hall" });
    // the front door, its coloured glass, coats on the pegs
    J.in({ at: [hx + 0.01, 0, -0.95], rot: [0, Math.PI / 2, 0] }, () => { J.box(0.84, 2.0, 0.03, 0, 1.0, 0.01, "#7a2f2a"); J.box(0.6, 0.7, 0.01, 0, 0.5, 0.03, tone("#7a2f2a", -0.2)); });
    const L = r.parts(); for (const [i, c] of [[-1, "#e8a23a"], [0, "#7fb0a0"], [1, "#e8a23a"]] as const) L.box(0.17, 0.62, 0.006, hx + 0.03, 1.5, -0.95 + i * 0.19, tone(c, time === "evening" ? -0.15 : 0.25), [0, Math.PI / 2, 0]); r.flat(L);
    for (const [x, c, l] of [[-2.35, "#24304f", 0.95], [-2.62, "#4d5c3a", 0.85], [-2.88, "#8a8f98", 0.75]] as const) P.add(new T.ConeGeometry(0.15, l, 9, 1, true), c, { at: [x, 1.72 - l / 2, -1.42], scale: [1, 1, 0.5] }, [0.6, 1]); }
  // the washing machine by the hall door's front side, the basket on it: navy, amber, a sock
  const WX = -1.68, WZ = 1.36; P.rbox(0.58, 0.84, 0.56, 0.015, WX, 0.43, WZ, "#ebe7dc", [0, Math.PI / 2, 0], [0.8, 1]); r.under(WX, WZ, 0.78, 0.78, 1.2); P.in({ at: [WX + 0.285, 0.42, WZ], rot: [0, Math.PI / 2, 0] }, () => { P.ring(0.165, 0.022, 0, 0, 0.002, "#c9c5b8", [0, 0, 0], Math.PI * 2, 26); P.cyl(0.155, 0.155, 0.012, 0, 0, 0.004, "#33404f", 24, [Math.PI / 2, 0, 0]); P.box(0.5, 0.07, 0.008, 0, 0.36, 0.002, "#d5d0c2"); P.cyl(0.024, 0.024, 0.02, 0.18, 0.36, 0.01, "#5a5f68", 12, [Math.PI / 2, 0, 0]); });
  P.in({ at: [WX, 0.852, WZ + 0.0], rot: [0, 0.2, 0] }, () => { P.add(surface(T, 28, 4, (u, v) => { const a = u * Math.PI * 2, k = 0.86 + 0.14 * v; return [Math.sin(a) * 0.25 * k, v * 0.22, Math.cos(a) * 0.19 * k]; }), (x, y) => (Math.sin(Math.atan2(x, 0.2) * 30) > 0.4 && y > 0.04 && y < 0.18 ? "#6d93b5" : "#8fb3d0")); P.ring(0.235, 0.012, 0, 0.22, 0, "#a5c4de", [Math.PI / 2, 0, 0], Math.PI * 2, 26); const R = rng(14); for (let i = 0; i < 13; i++) P.add(new T.SphereGeometry(0.09, 9, 6), ["#1f2f57", "#f0ece0", "#1f2f57", "#8a8f98", "#c98a3a"][i % 5], { at: [(R.next() - 0.5) * 0.28, 0.2 + R.next() * 0.09, (R.next() - 0.5) * 0.2], rot: [R.next(), R.next() * 3, R.next()], scale: [1.1, 0.5, 0.75] }); });

  // ── the right wall: a radiator with socks on it ──
  P.in({ at: [x1 - 0.06, 0.42, 1.02], rot: [0, -Math.PI / 2, 0] }, () => { P.rbox(0.92, 0.56, 0.05, 0.01, 0, 0, 0, "#efe8d6"); for (let i = 0; i < 12; i++) P.rbox(0.05, 0.52, 0.03, 0.012, -0.42 + i * 0.0765, 0, 0.03, "#f4eede"); for (const [x, c, l] of [[-0.3, "#1f2f57", 0.3], [-0.2, "#1f2f57", 0.27], [0.02, "#f4f1e8", 0.24], [0.12, "#f4f1e8", 0.26], [0.32, "#8a8f98", 0.34]] as const) { P.rbox(0.08, l, 0.014, 0.006, x, 0.285 - l / 2, 0.056, c); P.rbox(0.08, 0.03, 0.09, 0.008, x, 0.288, 0.02, c); if (c === "#1f2f57") P.box(0.082, 0.02, 0.016, x, 0.24, 0.056, "#f0ece0"); } }); r.under(x1 - 0.14, 1.02, 0.4, 1.1, 0.8);

  // ── the table: a plastic cloth, tea, sauce, the post nobody has opened ──
  const B = K.table; J.box(B.w - 0.06, 0.03, B.d - 0.06, B.x, B.top - 0.03, B.z, "#8a5f3a"); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) J.cyl(0.028, 0.022, B.top - 0.03, B.x + sx * (B.w / 2 - 0.08), (B.top - 0.03) / 2, B.z + sz * (B.d / 2 - 0.08), "#8a5f3a", 10, undefined, [0.55, 1]); r.under(B.x, B.z, B.w + 0.3, B.d + 0.35, 1.3);
  const cloth = r.tex(paint(128, 128, (g) => { rect(g, "#f7f0de", 0, 0, 128, 128); g.fillStyle = "rgba(84,130,150,0.42)"; for (let i = 0; i < 2; i++) { g.fillRect(i * 64, 0, 32, 128); g.fillRect(0, i * 64, 128, 32); } for (const [x, y] of [[48, 48], [112, 112]]) { disc(g, "#d2573c", x, y, 6); disc(g, "#f3c33a", x, y, 2.5); } }), [1, 1]);
  { const Q = r.parts(true), k = 1 / 0.26, dr = 0.17; Q.add(r.sheetGeo(B.w, B.d, k), "#ffffff", { at: [B.x, B.top, B.z], rot: [-Math.PI / 2, 0, 0] });
    for (const [w, x, z, ry, n] of [[B.w, 0, B.d / 2, 0, 5], [B.w, 0, -B.d / 2, Math.PI, 5], [B.d, B.w / 2, 0, Math.PI / 2, 3], [B.d, -B.w / 2, 0, -Math.PI / 2, 3]] as const) drape(Q, w, dr, n, 0.014, "#f2ecdf", (u, v) => [u * w * k, v * dr * k], { at: [B.x + x, B.top, B.z + z], rot: [0, ry, 0] });
    r.solid(Q, { map: cloth, side: T.DoubleSide, rough: 0.35, name: "tablecloth" }); }
  const y = B.top + 0.001; mugOn(P, B.x - 0.42, y, B.z - 0.2, "#cf5b3a", true, -0.4); mugOn(P, B.x + 0.33, y, B.z - 0.17, "#4f7f98", true, 2.2);
  // the teapot in its cosy
  P.in({ at: [B.x + 0.06, y, B.z - 0.2], rot: [0, 0.5, 0] }, () => { P.lathe([[0.001, 0], [0.088, 0], [0.1, 0.03], [0.098, 0.09], [0.07, 0.145], [0.026, 0.17], [0.001, 0.172]], 0, 0, 0, (_, yy) => (Math.floor(yy / 0.021) % 2 ? "#8c4a32" : "#e0a94a"), 20); P.ball(0.02, 0, 0.182, 0, "#8c4a32", 10); P.add(new T.ConeGeometry(0.026, 0.09, 10), "#5b3423", { at: [-0.118, 0.085, 0], rot: [0, 0, 0.95] }); P.ring(0.034, 0.009, 0.105, 0.075, 0, "#5b3423", [0, 0, -Math.PI / 2], Math.PI, 12); });
  bottle(P, B.x + 0.23, y, B.z - 0.27, 0.19, 0.028, "#4a2418", "#d8b45a", "#b7352c"); P.cyl(0.018, 0.022, 0.07, B.x + 0.3, y + 0.035, B.z - 0.3, "#f3efe4", 10); P.cyl(0.018, 0.022, 0.07, B.x + 0.35, y + 0.035, B.z - 0.31, "#5a4a40", 10);
  P.cyl(0.085, 0.06, 0.012, B.x - 0.17, y + 0.006, B.z - 0.03, "#f3efe4", 22); P.box(0.07, 0.014, 0.035, B.x - 0.19, y + 0.018, B.z - 0.03, "#c98a4a", [0, 0.5, 0]); P.box(0.05, 0.014, 0.03, B.x - 0.14, y + 0.018, B.z - 0.05, "#b97a3a", [0, -0.7, 0]);
  P.box(0.21, 0.004, 0.105, B.x + 0.42, y + 0.003, B.z + 0.18, "#f7f3e8", [0, 0.35, 0]); P.box(0.21, 0.004, 0.105, B.x + 0.4, y + 0.007, B.z + 0.2, "#e2d3b4", [0, 0.05, 0]); P.box(0.05, 0.0045, 0.03, B.x + 0.46, y + 0.0075, B.z + 0.175, "#c23a2b", [0, 0.05, 0]);

  // ── three odd chairs ──
  P.in({ at: [B.x - 0.24, 0, B.z - 0.63] }, () => chair(P, "ladder", "#5f86a0", "#6f96b0"));
  P.in({ at: [B.x + 0.84, 0, B.z + 0.02], rot: [0, -Math.PI / 2 - 0.08, 0] }, () => chair(P, "spindle", "#b07a45", "#a06a38"));
  P.in({ at: [B.x + 0.14, 0, B.z + 0.72], rot: [0, Math.PI + 0.34, 0] }, () => chair(P, "vinyl", "#a9adb3", "#b7452f"));
  for (const [x, z] of [[B.x - 0.24, B.z - 0.63], [B.x + 0.84, B.z], [B.x + 0.14, B.z + 0.72]]) r.under(x, z, 0.6, 0.6, 0.8);

  // ── the stool, the old sheet round it, the hair ──
  const S = K.stool; P.cyl(0.17, 0.162, 0.032, S.x, S.top - 0.016, S.z, "#7f9a7c", 24); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; P.cyl(0.015, 0.018, S.top - 0.02, S.x + Math.sin(a) * 0.135, (S.top - 0.02) / 2, S.z + Math.cos(a) * 0.135, "#769174", 8, [Math.cos(a) * 0.1, 0, -Math.sin(a) * 0.1], [0.6, 1]); } P.ring(0.142, 0.008, S.x, 0.17, S.z, "#8d9199", [Math.PI / 2, 0, 0], Math.PI * 2, 22);
  if (o.options?.hair !== 0 && o.options?.hair !== false) {
    const bed = r.tex(paint(128, 128, (g) => { rect(g, "#e7e6e0", 0, 0, 128, 128); for (let i = 0; i < 4; i++) { rect(g, "#a9bccb", i * 32 + 4, 0, 9, 128); rect(g, "#c98f86", i * 32 + 18, 0, 3, 128); } }), [1, 1]);
    const Q = r.parts(true), W2 = 1.62, D2 = 1.5; Q.add(surface(T, 22, 20, (u, v) => { const x = (u - 0.5) * W2, z = (0.5 - v) * D2, e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2, w = 0.012 * Math.sin(x * 9 + z * 5) * Math.sin(z * 7 - x * 3) * (0.35 + e * 0.9); return [x + 0.03 * Math.sin(z * 4), 0.013 + Math.max(0, w) + (e > 0.95 ? -0.004 : 0), z + 0.03 * Math.sin(x * 5)]; }, (u, v) => [u * 3.4, v * 3.2]), "#ffffff", { at: [S.x, 0, S.z], rot: [0, 0.14, 0] }); r.solid(Q, { map: bed, rough: 0.95, cast: false, name: "sheet" }); r.under(S.x, S.z, 1.95, 1.85, 0.7, 0.005);
    const R = rng(31), Hh = r.parts(); for (let i = 0; i < 120; i++) { const a = R.next() * 6.28, d = 0.16 + Math.pow(R.next(), 1.4) * 0.52, c = i % 5 < 2 ? "#a8481a" : i % 5 < 4 ? "#2b1b12" : "#8f8a84"; const l = 0.03 + R.next() * 0.035; Hh.add(new T.TorusGeometry(l, 0.0042, 4, 6, 1.4 + R.next()), c, { at: [S.x + Math.sin(a) * d, 0.022, S.z - 0.06 + Math.cos(a) * d * 0.86], rot: [Math.PI / 2 + (R.next() - 0.5) * 0.3, R.next() * 6, 0] }); } r.solid(Hh, { rough: 0.95, cast: false, name: "hair" });
  }

  // ── the lamp over the table ──
  P.tube([[B.x, h, B.z], [B.x, h - 0.3, B.z], [B.x, 1.98, B.z]], 0.005, "#2a2523", 6, 5); P.cyl(0.035, 0.05, 0.05, B.x, h - 0.02, B.z, white, 14);
  { const Q = r.parts(); Q.lathe([[0.04, 0.155], [0.07, 0.15], [0.19, 0.0]], B.x, 1.84, B.z, "#d9683f", 26); r.solid(Q, { side: T.DoubleSide, rough: 0.5, cast: false, name: "shade" }); const L = r.parts(); L.ball(0.045, B.x, 1.885, B.z, "#fff3d2", 12); r.flat(L); }
  r.lamp(2.3, 4.6, 1.35, [B.x, 1.72, B.z]); r.lamp(1.35, 5.5, 1.3, [-0.9, 2.05, 1.1], mix(o.lamps.color, "#ffffff", 0.35));
  r.sky("#fff0d2", "#8a5f3c", 0.42);

  r.solid(J, { rough: 0.6, name: "joinery" }); r.solid(P, { rough: 0.7, name: "things" }); r.solid(M, { rough: 0.3, metal: 0.55, name: "metal" });
  return r.done();
}
