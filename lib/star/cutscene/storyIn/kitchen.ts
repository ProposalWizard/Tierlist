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
import { Room, SANS, SERIF, bottle, cell, chair, disc, drape, frame, mix, mugOn, over, paint, rect, specks, surface, tone, type Ctx, type P3, type Parts } from "./room";
import { View, type Hour } from "./view";

export const KITCHEN = {
  x0: -2, x1: 2, z0: -1.75, z1: 2.3, h: 2.62,
  table: { x: 0.7, z: 0.3, w: 1.14, d: 0.74, top: 0.752 },
  stool: { x: -0.72, z: 0.46, top: 0.45 },
  counter: { x0: -0.72, x1: 1.4, z: -1.17, top: 0.905 },
  fridge: { x: 1.7, z: -1.44, w: 0.56, d: 0.58, h: 1.72 },
  /** The clothes airer on its pulley: over our heads, the team's shirts on it. */
  airer: { x: -0.4, y: 2.44, z: 1.5, w: 1.86 },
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

/** The Feathers' backs, six of them side by side and below: faded navy, a cream hem and a number that has been through the wash. */
const teamShirts = (nums: string[]) => paint(512, 384, (g) => {
  const R = rng(31), W = 512 / 3, H = 192;
  nums.forEach((n, i) => {
    const x = (i % 3) * W, y = Math.floor(i / 3) * H, gr = g.createLinearGradient(x, 0, x + W, 0); gr.addColorStop(0, "#2c3750"); gr.addColorStop(0.3, "#3b4868"); gr.addColorStop(0.7, "#3b4868"); gr.addColorStop(1, "#2c3750"); g.fillStyle = gr; g.fillRect(x, y, W, H);
    for (let k = 0; k < 9; k++) { const px = x + R.next() * W, w = 6 + R.next() * 16, f = g.createLinearGradient(px - w, 0, px + w, 0), dk = k % 2; f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(0.5, dk ? "rgba(14,18,34,0.32)" : "rgba(170,184,214,0.1)"); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(Math.max(x, px - w), y + H * 0.2, Math.min(w * 2, x + W - px + w), H); }
    rect(g, "#b9b5a6", x, y + H - 8, W, 5); g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = "#cbc7b8"; g.font = `900 ${n.length > 1 ? 74 : 84}px ${SANS}`; g.textAlign = "center"; g.fillText(n, x + W / 2, y + 112);
    for (let k = 0; k < 26; k++) rect(g, "rgba(58,71,103,0.75)", x + 40 + R.next() * 92, y + 46 + R.next() * 68, 1 + R.next() * 5, 1 + R.next() * 1.6); g.restore(); // the print is cracking
  });
});
/** One of them hung by the shoulders at the origin, its back to +z: body and two short sleeves. `n`: which. */
export function shirtOn(P: Parts, n: number, col: string, put: { at: P3; rot: P3 }, s0: number, sheet = { cols: 3, rows: 2 }) {
  const c = [n % sheet.cols, Math.floor(n / sheet.cols)], uv = (x: number, y: number): [number, number] => [(c[0] + 0.5 + x / 0.522) / sheet.cols, 1 - (c[1] + Math.min(0.995, -y / 0.7)) / sheet.rows], fold = (x: number, y: number) => 0.013 * Math.sin(x * 21 + s0 + y * 2) * Math.min(1, -y * 3) + 0.03 * Math.cos(x * 5.4) - 0.02;
  P.in(put, () => {
    const at = (u: number, v: number): P3 => { const k = 1 - v, half = 0.225 + 0.02 * k, x = (u - 0.5) * 2 * half, top = -0.075 * Math.abs(u - 0.5) * 2 - 0.045 * Math.exp(-Math.pow((u - 0.5) / 0.13, 2)), y = top + (-0.68 + 0.012 * Math.sin(u * 9 + s0) - top) * k; return [x, y, fold(x, y)]; };
    P.add(surface(P.T, 12, 8, at, (u, v) => { const p = at(u, v); return uv(p[0], p[1]); }), col);
    for (const s of [-1, 1]) { const arm = (u: number, v: number): P3 => { const k = 1 - v, q = s > 0 ? u : 1 - u, a = 0.62 + 0.1 * Math.sin(s0 + s), x = 0.215 + q * 0.2 * Math.cos(a) - k * 0.12 * Math.sin(a), y = -0.07 - q * 0.2 * Math.sin(a) - k * (0.17 - 0.02 * q) * Math.cos(a) * 0.95; return [s * x, y, fold(s * 0.2, y) - 0.012 * q + 0.01 * Math.sin(k * 7 + s0)]; }; P.add(surface(P.T, 4, 4, arm, (u, v) => { const q = s > 0 ? u : 1 - u; return q > 0.86 ? uv(0, -0.683) : uv(s * (0.24 - 0.03 * q), -0.12 - (1 - v) * 0.2); }), tone(col, -0.1)); }
  });
}

/** "The van's on the drive. The windows are steamed up." Its side, close to the window, somebody's lamp on in it. */
function dadsVan(V: View, eve: boolean) {
  const P = V.P, c = V.c("#e9e7df"), z = -4.7, fog = mix("#f2c98a", "#c9d0d4", eve ? 0.25 : 0.75), box = (w: number, h: number, x: number, y: number, col: string, dz = 0) => P.rbox(w, h, 0.05, 0.02, x, y, z + dz, col);
  P.rbox(3.3, 1.55, 1.7, 0.12, 0.9, 1.12, z - 0.86, c, undefined, [0.78, 1], 2); P.rbox(1.05, 0.95, 1.66, 0.16, -1.05, 0.78, z - 0.86, c, undefined, [0.78, 1], 2);
  P.add(new V.r.T.PlaneGeometry(0.95, 0.72), fog, { at: [-0.98, 1.5, z - 0.3], rot: [0, -0.5, 0] });
  // the cab's window and the one behind it, white with breath; one wiped with a sleeve
  box(0.98, 0.62, -0.06, 1.5, V.c("#23262b")); box(0.86, 0.5, -0.06, 1.5, fog, 0.03); box(0.24, 0.16, 0.08, 1.46, mix(fog, "#1b2230", 0.55), 0.06);
  box(2.1, 0.035, 1.35, 1.12, V.c("#8f9392")); box(0.02, 1.2, 0.5, 1.15, V.c("#9a9c98")); box(0.02, 1.2, 1.75, 1.15, V.c("#9a9c98")); box(0.16, 0.05, 0.36, 1.08, V.c("#33363b"), 0.02); box(3.4, 0.22, 0.6, 0.42, V.c("#5b5d5c"));
  P.box(3.0, 0.03, 0.05, 1.0, 1.94, z - 0.2, V.c("#8d9094")); P.box(2.4, 0.05, 0.05, 1.0, 2.02, z - 0.4, V.c("#b0874a"));
  for (const x of [-0.95, 1.9]) P.cyl(0.3, 0.3, 0.2, x, 0.3, z - 0.06, "#17191c", 16, [Math.PI / 2, 0, 0]);
}

export function buildKitchen(T: any, kit: StyleKit, o: SetOpts): BuiltSet {
  const time = (["dawn", "day"].includes(String(o.options?.time)) ? String(o.options!.time) : "evening") as Hour, K = KITCHEN;
  const r = new Room(T, kit, "kitchen", o, { tap: 0, kettle: time === "dawn" ? 0 : 1 }, { tap: 0.15, kettle: 1.2 });
  const { x0, x1, z0, z1, h } = K, C = K.counter, WIN: [number, number, number, number] = [-0.6, 0.84, 1.08, 2.1], WX0 = (WIN[0] + WIN[1]) / 2, WY = (WIN[2] + WIN[3]) / 2, WW = WIN[1] - WIN[0], WH = WIN[3] - WIN[2];
  const rain = o.options?.rain !== 0 && o.options?.rain !== false, eve = time === "evening";

  // ── the room: old paper painted over once, a floor that has been walked on for thirty years ──
  const lino = r.tex(paint(256, 256, (g) => {
    const s = 128, R = rng(6); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { rect(g, (i + j) % 2 ? "#96583a" : "#c9bc9c", i * s, j * s, s, s); for (let k = 0; k < 26; k++) { const x = i * s + R.next() * s, y = j * s + R.next() * s, q = 6 + R.next() * 20; g.save(); g.beginPath(); g.rect(i * s, j * s, s, s); g.clip(); const gr = g.createRadialGradient(x, y, 0, x, y, q), dk = R.next() < 0.55; gr.addColorStop(0, dk ? "rgba(70,58,40,0.13)" : "rgba(255,250,232,0.12)"); gr.addColorStop(1, "rgba(120,110,90,0)"); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); } }
    specks(g, 256, 256, 420, ["rgba(60,45,28,0.16)", "rgba(255,248,228,0.16)", "rgba(90,74,50,0.14)"], 5, 3); g.strokeStyle = "rgba(58,46,32,0.42)"; g.lineWidth = 2; for (const v of [0, 128]) { g.strokeRect(v, -4, 128, 264); g.strokeRect(-4, v, 264, 128); }
  }), [1, 1]);
  const paper = r.tex(paint(256, 256, (g) => {
    rect(g, "#ffffff", 0, 0, 256, 256); const R = rng(4);
    const sprig = (x: number, y: number, f: number) => { g.save(); g.translate(x, y); g.scale(f, 1); g.strokeStyle = "rgba(112,104,66,0.3)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-7, 6, 3, -14); g.stroke(); for (const [a, b, c] of [[-9, 8, 0.7], [8, -1, -0.6], [-5, -8, 0.8]]) { g.save(); g.translate(a, b); g.rotate(c); disc(g, "rgba(118,118,74,0.26)", 0, 0, 3, 7.5); g.restore(); } for (let i = 0; i < 5; i++) disc(g, "rgba(176,104,62,0.27)", 3 + Math.cos(i * 1.26) * 5.4, -19 + Math.sin(i * 1.26) * 5.4, 4); disc(g, "rgba(206,160,62,0.45)", 3, -19, 2.8); g.restore(); };
    for (const [x, y, f] of [[64, 64, 1], [192, 192, -1], [192, 64, 0.72], [64, 192, -0.72]] as const) sprig(x, y, f);
    for (let i = 0; i < 40; i++) { const x = R.next() * 256, y = R.next() * 256, q = 16 + R.next() * 40, dk = R.next() < 0.6, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, dk ? "rgba(96,72,38,0.07)" : "rgba(255,255,255,0.2)"); gr.addColorStop(1, "rgba(120,96,60,0)"); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    rect(g, "rgba(90,70,40,0.12)", 0, 0, 1.5, 256);
  }), [1, 1]);
  const wall = "#d9cfae", above = "#d3cab6"; r.shell({ x0, x1, z0, z1, h, ext: 3, wall: { b: above, l: above, r: above, f: above }, dado: { h: 2.26, colour: wall, rail: "#cfc7b4" }, paper: { map: paper, k: [1.55, 1.55] }, ceil: "#e4ddcb", skirt: "#cfc6b2", holes: { b: [WIN], l: [[-1.3, -0.48, 0, 2.02]] }, floor: { map: lino, k: 1.55 } });
  // the lamps: one over the table, a round one on the ceiling for the hair, the bulb in the hall, the hour outside
  const LW = "#ffcf96", win = { evening: ["#6688e6", 0.95], dawn: ["#ffbe9c", 1.3], day: ["#dfe8ee", 2.4], night: ["#6688e6", 0.5] }[time] as [string, number], on = time === "day" ? 0.62 : 1;
  r.glow([K.table.x, 1.86, K.table.z], LW, 1.9 * on, { reach: 1.35, up: 0.36, soft: 0.12 }); r.glow([-0.62, h - 0.34, 0.34], "#ffe9cc", 1.05 * on, { reach: 2.3, up: 0.62, soft: 0.16 }); r.glow([x0 - 0.5, 1.95, -0.92], "#ffb871", 0.9 * on, { reach: 1.2 });
  r.pane([WX0, WY, z0 + 0.02], WW, WH, [0, 0, 1], win[0], win[1], 2.4); r.dim(eve ? "#b9bccb" : time === "dawn" ? "#c9b9bd" : "#d3d8d8", eve ? "#cdbb9e" : "#b9b2a2", time === "day" ? 0.44 : 0.33);
  r.block(K.table.x, K.table.z, K.table.w, K.table.d, 0.035, K.table.top - 0.035); r.block((C.x0 + 1.4) / 2, (z0 + C.z) / 2, 1.4 - C.x0, C.z - z0, C.top); r.block(K.fridge.x, K.fridge.z, K.fridge.w, K.fridge.d, K.fridge.h); r.block(-1.68, 1.02, 0.58, 0.58, 0.85);

  // ── outside: the yard, the backs of the houses over the way, somebody's telly, the mill ──
  const V = new View(r, time, rain);
  V.sky([6, -2, -90], 190, 70); V.ground(-14, 22, -16, z0 - 0.15, -0.16); V.wall(-7, 9, -6.2, 1.95, [2.1, 3.05, "#4d6a58"]);
  if (o.options?.van) dadsVan(V, eve);
  V.row(-13, 8, -17, { lit: (i, k) => (eve ? [0.95, 0, 0.8, 0, 0.9, 0.35, 0, 1][(i * 3 + k) % 8] : time === "dawn" ? [0.9, 0, 0, 0, 0, 0.8, 0, 0][(i * 3 + k) % 8] : [0.5, 0, 0, 0, 0, 0, 0, 0][(i * 3 + k) % 8]), seed: 5 }); V.town(-4.5, -74);
  V.line([-3.4, 2.1, -4.9], [5.6, 2.25, -5.6], [[0.42, 0.5, 0.62, "#d9d5c8"], [0.56, 0.46, 0.55, "#5f7396"]]);
  V.P.cyl(0.045, 0.05, 2.5, -3.4, 1.05, -4.9, V.c("#6d6a62"), 7); V.done(); V.fall([1.2, -0.4, z0 - 1.1], 7, 4.4, 0, 3, 1.5); V.glass([WX0, WY, z0 - 0.07], WW, WH, 0, { steam: 0.72, drops: 70 });
  if (eve) { const t = r.parts(); t.panel(0.95, 0.85, -13 + 4.4 * 3 + 4.4 - 1.25, 1.62, -14.18, "#9fc4ff"); const m = r.flat(t, { pass: true, name: "their telly" }); r.on((s) => { const k = 0.55 + 0.25 * Math.sin(s * 7.3) * Math.sin(s * 2.9) + 0.2 * Math.sign(Math.sin(s * 1.7 + Math.sin(s * 0.9) * 2)); m.material.color.setRGB(k * 0.8, k * 0.9, k); }); }

  // ── everything painted: one mesh of joinery, one of things ──
  const J = r.parts(), P = r.parts(), M = r.parts(); // wood and paint; things; bright metal
  const white = "#ddd6c4", cup = "#bcc3b2", cupD = tone(cup, -0.1), knob = "#8d6a3a", sill = WIN[2] - 0.0175;
  // the window: reveal, frame, a middle bar, the sill
  J.in({ at: [WX0, WY, z0] }, () => { const w = WW, hh = WH; for (const s of [-1, 1]) { J.box(0.05, hh, 0.14, s * (w / 2), 0, -0.06, white); J.box(w, 0.05, 0.14, 0, s * (hh / 2), -0.06, white); } J.box(0.048, hh, 0.045, 0.12, 0, -0.06, white); J.box(w * 0.55, 0.034, 0.04, -0.3, 0.22, -0.06, white); frame(J, w + 0.05, hh + 0.05, 0.06, 0.025, white); J.rbox(w + 0.26, 0.035, 0.19, 0.01, 0, -hh / 2 - 0.035, 0.07, white); });
  // the back door: its glass is frosted, the light of the yard behind it; the cat flap nobody uses; the bolt
  const DX = -1.38, DC = "#6d857b";
  J.in({ at: [DX, 0, z0] }, () => {
    frame(J, 0.8, 4.04, 0.07, 0.035, white); J.box(0.8, 2.02, 0.03, 0, 1.01, 0.012, DC, undefined, [0.7, 1]);
    J.box(0.62, 0.72, 0.012, 0, 0.44, 0.031, tone(DC, -0.14)); J.box(0.56, 0.66, 0.012, 0, 0.44, 0.034, DC, undefined, [0.75, 1]); J.box(0.24, 0.26, 0.014, 0.04, 0.3, 0.041, "#c9c3b2"); J.box(0.19, 0.2, 0.014, 0.04, 0.29, 0.046, "#8d897c");
    J.rbox(0.03, 0.14, 0.012, 0.004, 0.33, 1.02, 0.033, "#c9a24a"); J.box(0.6, 0.03, 0.02, 0, 0.9, 0.035, tone(DC, -0.1)); J.box(0.03, 0.98, 0.02, 0, 1.42, 0.035, tone(DC, -0.1)); J.box(0.56, 0.03, 0.02, 0, 1.5, 0.035, tone(DC, -0.1));
  });
  M.in({ at: [DX, 0, z0] }, () => { M.cyl(0.011, 0.011, 0.1, 0.29, 1.04, 0.07, "#c9a24a", 8, [0, 0, Math.PI / 2]); M.cyl(0.01, 0.01, 0.04, 0.33, 1.04, 0.05, "#c9a24a", 8, [Math.PI / 2, 0, 0]); M.box(0.02, 0.11, 0.014, 0.34, 1.7, 0.036, "#a9adb3"); });
  { const F = r.parts(true), c = r.tex(paint(64, 96, (g) => { const gr = g.createLinearGradient(0, 0, 0, 96), a = eve ? ["#33456b", "#4b577a"] : time === "dawn" ? ["#8d8aa0", "#d3ab93"] : ["#aebac0", "#c8cfce"]; gr.addColorStop(0, a[0]); gr.addColorStop(1, a[1]); g.fillStyle = gr; g.fillRect(0, 0, 64, 96); rect(g, "rgba(30,28,40,0.3)", 0, 58, 64, 38); for (let x = 0; x < 64; x += 4) { rect(g, "rgba(255,255,255,0.07)", x, 0, 1.6, 96); rect(g, "rgba(0,0,0,0.09)", x + 2.4, 0, 1.2, 96); } })); F.add(new T.PlaneGeometry(0.56, 0.98), "#ffffff", { at: [DX, 1.42, z0 + 0.029] }); r.flat(F, { map: c, name: "door glass" }); }
  // a wet anorak on the back of it
  P.in({ at: [DX - 0.2, 0, z0 + 0.09] }, () => { P.add(surface(T, 14, 8, (u, v) => { const a = (u - 0.5) * Math.PI * 1.15, k = 1 - v, w = 0.06 + 0.13 * Math.min(1, k * 1.7); return [Math.sin(a) * w, 1.66 - k * 0.72, Math.cos(a) * (0.03 + 0.05 * k) + 0.008 * Math.sin(u * 22) * k]; }), "#5c6b45"); P.ball(0.03, 0, 1.67, 0.01, "#4a5838", 8); });
  P.rbox(0.8, 0.014, 0.46, 0.006, DX, 0.008, z0 + 0.36, (x, y, z) => (Math.abs(x) > 0.36 || Math.abs(z) > 0.19 ? "#3f3022" : "#6d5238"));

  // the units under the window, the cooker, the worktop
  const CK = 1.14, uE = CK - 0.26;
  const unit = (a: number, b: number, y0: number, y1: number, zf: number) => { const w = b - a, n = Math.max(1, Math.round(w / 0.46)); J.box(w, y1 - y0, zf - z0, (a + b) / 2, (y0 + y1) / 2, (zf + z0) / 2, cupD, undefined, [0.7, 1]); for (let i = 0; i < n; i++) { const c = a + (w / n) * (i + 0.5), wonk = i === 1 && y0 < 0.5 ? 0.012 : 0; J.rbox(w / n - 0.02, y1 - y0 - 0.03, 0.018, 0.006, c, (y0 + y1) / 2 - wonk * 0.4, zf + 0.009, cup, [0, 0, wonk], [0.8, 1]); J.box(w / n - 0.15, y1 - y0 - 0.16, 0.004, c, (y0 + y1) / 2, zf + 0.0195, tone(cup, -0.06), [0, 0, wonk]); P.ball(0.014, c + (i % 2 ? -1 : 1) * (w / n / 2 - 0.06), y0 < 0.5 ? y1 - 0.12 : y0 + 0.12, zf + 0.03, knob, 8); } };
  J.box(C.x1 - C.x0 - 0.02, 0.09, 0.5, (C.x0 + C.x1) / 2, 0.045, z0 + 0.27, "#3b3529");
  unit(C.x0, uE, 0.09, 0.865, C.z); unit(CK - 0.24, CK + 0.26, 1.52, 2.18, z0 + 0.31);
  // the cooker: white, four rings, a glass door, a tea towel on its handle
  P.rbox(0.5, 0.9, 0.57, 0.012, CK, 0.45, C.z - 0.285, "#d9d4c6", undefined, [0.75, 1]); P.box(0.4, 0.3, 0.008, CK, 0.42, C.z + 0.004, "#1d1a1a"); P.box(0.46, 0.07, 0.01, CK, 0.83, C.z + 0.005, "#c8c2b2"); for (let i = 0; i < 5; i++) P.cyl(0.016, 0.016, 0.02, CK - 0.18 + i * 0.09, 0.83, C.z + 0.016, "#2b2a2c", 10, [Math.PI / 2, 0, 0]);
  M.cyl(0.009, 0.009, 0.4, CK, 0.63, C.z + 0.035, "#c3c7cc", 8, [0, 0, Math.PI / 2]); P.box(0.46, 0.006, 0.5, CK, 0.905, C.z - 0.29, "#232226"); for (const [x, z] of [[-0.11, -0.16], [0.11, -0.16], [-0.11, -0.4], [0.11, -0.4]]) P.ring(0.066, 0.008, CK + x, 0.913, C.z + z, "#4a484c", [Math.PI / 2, 0, 0], Math.PI * 2, 14);
  // a big pan, a wooden spoon left in it
  M.lathe([[0.001, 0], [0.095, 0], [0.1, 0.006], [0.1, 0.13], [0.104, 0.134], [0.096, 0.134], [0.095, 0.12], [0.001, 0.118]], CK + 0.11, 0.918, C.z - 0.4, "#b0b4ba", 18); P.cyl(0.011, 0.012, 0.19, CK - 0.03, 1.02, C.z - 0.33, "#26262a", 8, [0, 0.7, Math.PI / 2]); P.cyl(0.007, 0.007, 0.26, CK + 0.16, 1.08, C.z - 0.42, "#b98a55", 6, [0.2, 0, -0.5]);

  const top = r.tex(paint(128, 128, (g) => { rect(g, "#a3967c", 0, 0, 128, 128); specks(g, 128, 128, 700, ["rgba(80,60,38,0.35)", "rgba(236,224,196,0.36)", "rgba(110,86,56,0.3)"], 2.4, 9); }), [3, 1]);
  { const Q = r.parts(true), w = uE - C.x0 + 0.02; Q.rbox(w, 0.04, 0.62, 0.012, (C.x0 + uE) / 2, C.top - 0.02, z0 + 0.31, "#ffffff"); r.solid(Q, { map: top, rough: 0.5, name: "worktop" }); }
  // tiles behind it
  const tiles = r.tex(paint(128, 128, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const odd = (i * 5 + j * 3) % 11 === 4; rect(g, ["#e2d9c2", "#dcd2b9", "#e6dec9"][(i + j * 2) % 3], i * 32, j * 32, 32, 32); if (odd) { disc(g, "#b87f3a", i * 32 + 16, j * 32 + 16, 6); for (let k = 0; k < 4; k++) disc(g, "#7a9058", i * 32 + 16 + Math.cos(k * 1.57 + 0.78) * 9, j * 32 + 16 + Math.sin(k * 1.57 + 0.78) * 9, 3); } g.strokeStyle = "rgba(120,104,78,0.75)"; g.lineWidth = 2; g.strokeRect(i * 32, j * 32, 32, 32); } }), [1, 1]);
  { const Q = r.parts(true), y0 = C.top, yw = WIN[2] - 0.07, y1 = 1.52, k = 1 / 0.44, xr = K.fridge.x - 0.28; Q.add(r.sheetGeo(xr - C.x0, yw - y0, k), "#ffffff", { at: [(C.x0 + xr) / 2, (y0 + yw) / 2, z0 + 0.008] }); Q.add(r.sheetGeo(xr - 0.94, y1 - yw, k, 0, yw - y0), "#ffffff", { at: [(0.94 + xr) / 2, (yw + y1) / 2, z0 + 0.008] }); r.solid(Q, { map: tiles, rough: 0.35, cast: false, name: "tiles" }); }
  // the sink, its drainer, the tap: a tall bent one
  const SX = 0.06, zw = z0; M.box(0.86, 0.012, 0.44, SX - 0.2, C.top + 0.003, zw + 0.32, "#b3b8bd"); P.box(0.38, 0.004, 0.32, SX, C.top + 0.011, zw + 0.31, "#5f656d"); P.box(0.32, 0.004, 0.26, SX, C.top + 0.0125, zw + 0.31, "#3f444b"); for (let i = 0; i < 6; i++) M.box(0.34, 0.006, 0.008, SX - 0.4, C.top + 0.011, zw + 0.18 + i * 0.05, "#959aa1");
  M.cyl(0.022, 0.026, 0.03, SX, C.top + 0.02, zw + 0.13, "#d3d6da", 12); M.tube([[SX, C.top + 0.02, zw + 0.13], [SX, C.top + 0.2, zw + 0.13], [SX, C.top + 0.27, zw + 0.18], [SX, C.top + 0.25, zw + 0.26], [SX, C.top + 0.21, zw + 0.275]], 0.011, "#d3d6da", 24, 8); for (const s of [-1, 1]) { M.cyl(0.013, 0.015, 0.05, SX + s * 0.07, C.top + 0.03, zw + 0.13, "#d3d6da", 10); P.ball(0.016, SX + s * 0.07, C.top + 0.062, zw + 0.13, s < 0 ? "#b7352c" : "#2f62b8", 8); }
  { const w = r.parts(); w.cyl(0.0075, 0.006, 0.2, 0, -0.1, 0, "#e9f3fa", 8); w.cyl(0.022, 0.012, 0.012, 0, -0.196, 0, "#ffffff", 10); const s = r.flat(w, { transparent: true, opacity: 0.75, name: "water" }); s.position.set(SX, C.top + 0.212, zw + 0.275); r.on((t) => { const v = r.acts.get("tap"); s.visible = v > 0.05; s.scale.set(0.5 + 0.5 * v, 1, 0.5 + 0.5 * v); s.rotation.y = t * 9; }); }

  // on the worktop: washing up, the kettle, toast, tea things
  bottle(P, SX + 0.25, C.top, zw + 0.12, 0.23, 0.032, "#6b9a48", "#e2ddcf", "#d8d2c2");
  for (let i = 0; i < 4; i++) P.cyl(0.1, 0.1, 0.008, SX - 0.5 + i * 0.045, C.top + 0.115, zw + 0.33, i % 2 ? "#e3ddcf" : "#94abb8", 18, [0, 0, Math.PI / 2 - 0.16]); mugOn(P, SX - 0.28, C.top + 0.01, zw + 0.22, "#b8573b", false, 2); mugOn(P, SX - 0.21, C.top + 0.01, zw + 0.4, "#5d7f8c", false, 0.4);
  // the kettle: cream, a black handle; it steams
  P.in({ at: [0.62, C.top, zw + 0.36], rot: [0, 0.7, 0] }, () => { P.cyl(0.085, 0.09, 0.02, 0, 0.01, 0, "#26262a", 18); P.lathe([[0.001, 0.02], [0.084, 0.02], [0.086, 0.03], [0.07, 0.2], [0.062, 0.215], [0.03, 0.226], [0.001, 0.228]], 0, 0, 0, "#d9d0b8", 18); P.ball(0.012, 0, 0.236, 0, "#26262a", 8); P.tube([[0.062, 0.2, 0], [0.12, 0.2, 0], [0.13, 0.13, 0], [0.105, 0.06, 0], [0.085, 0.055, 0]], 0.011, "#26262a", 18, 7); P.add(new T.ConeGeometry(0.028, 0.07, 10), "#d9d0b8", { at: [-0.082, 0.185, 0], rot: [0, 0, 0.9], scale: [0.7, 1, 1] }); });
  r.steam([0.55, C.top + 0.22, zw + 0.42], 0.22, 0.8, () => r.acts.get("kettle"));
  for (const [x, z, c] of [[0.76, 0.1, "#b87f3a"], [0.81, 0.17, "#7f4631"], [0.7, 0.11, "#66817a"]] as const) { P.cyl(0.042, 0.042, 0.1, x, C.top + 0.05, zw + z, c, 14); P.cyl(0.044, 0.044, 0.014, x, C.top + 0.106, zw + z, "#d8ccb0", 14); }
  P.rbox(0.27, 0.17, 0.15, 0.035, -0.56, C.top + 0.095, zw + 0.19, "#b5b1a6", undefined, [0.8, 1], 2); for (const z of [-0.025, 0.025]) P.box(0.2, 0.006, 0.022, -0.56, C.top + 0.18, zw + 0.19 + z, "#2a2523");
  // the sill: the radio with its aerial up and its dial lit, a plant that is hanging on
  P.in({ at: [-0.36, sill, zw + 0.085], rot: [0, 0.16, 0] }, () => { P.rbox(0.25, 0.145, 0.07, 0.014, 0, 0.0745, 0, "#94402f", undefined, [0.85, 1.05], 2); P.box(0.11, 0.1, 0.004, -0.055, 0.073, 0.036, "#2a2220"); for (let i = 0; i < 6; i++) P.box(0.1, 0.004, 0.005, -0.055, 0.032 + i * 0.0165, 0.038, "#6e6258"); for (const x of [0.035, 0.085]) P.cyl(0.015, 0.015, 0.014, x, 0.05, 0.041, "#d8ccb0", 12, [Math.PI / 2, 0, 0]); P.tube([[-0.09, 0.15, 0], [0.0, 0.155, 0.02], [0.09, 0.15, 0]], 0.006, "#d8ccb0", 10, 6); });
  { const L = r.parts(); L.in({ at: [-0.36, sill, zw + 0.085], rot: [0, 0.16, 0] }, () => { L.box(0.085, 0.03, 0.004, 0.06, 0.1, 0.036, "#ffd27a"); L.box(0.004, 0.028, 0.006, 0.074, 0.1, 0.038, "#b2301f"); }); r.flat(L, { name: "dial" }); }
  M.cyl(0.0022, 0.0022, 0.36, -0.19, sill + 0.29, zw + 0.07, "#c3c7cc", 5, [0, 0, -0.42]);
  P.in({ at: [0.56, sill, zw + 0.085] }, () => { P.cyl(0.05, 0.038, 0.085, 0, 0.0425, 0, "#a5583a", 14); P.cyl(0.046, 0.046, 0.006, 0, 0.083, 0, "#3a2a1c", 12); const R = rng(5); for (let i = 0; i < 16; i++) { const a = i * 2.4, l = 0.07 + R.next() * 0.07; P.add(new T.SphereGeometry(0.03, 7, 5), i % 3 ? "#54783a" : "#6d9046", { at: [Math.sin(a) * l * 0.62, 0.1 + l * 0.9, Math.cos(a) * l * 0.42], rot: [0.4, a, 0.3], scale: [1, 0.24, 0.62] }); } });
  // gingham curtains, tied back
  const ging = r.tex(paint(64, 64, (g) => { rect(g, "#e2d9c6", 0, 0, 64, 64); g.fillStyle = "rgba(158,74,56,0.46)"; g.fillRect(0, 0, 32, 64); g.fillRect(0, 0, 64, 32); }), [1, 1]);
  { const Q = r.parts(true); for (const s of [-1, 1]) Q.add(surface(T, 18, 9, (u, v) => { const k = 1 - v, pinch = 1 - 0.55 * Math.exp(-Math.pow((k - 0.62) / 0.24, 2)), a = (u - (s > 0 ? 1 : 0)) * 0.36 * pinch; return [WX0 + s * (WW / 2 + 0.1) + a, WIN[3] + 0.06 - k * 1.1, z0 + 0.055 + 0.02 * Math.sin(u * 26) * (0.5 + 0.5 * k)]; }, (u, v) => [u * 5, v * 7]), "#ffffff"); Q.add(surface(T, 40, 3, (u, v) => [WX0 + (u - 0.5) * (WW + 0.26), WIN[3] + 0.1 - (1 - v) * 0.2, z0 + 0.085 + 0.016 * Math.sin(u * 70)], (u, v) => [u * 14, v * 1.6]), "#ffffff"); r.solid(Q, { map: ging, side: T.DoubleSide, rough: 0.95, name: "curtains" }); }

  // ── the fridge: magnets, the takeaway's menu, the fixture list, two boys in one kit ──
  const F = K.fridge, ff = F.z + F.d / 2; P.rbox(F.w, F.h, F.d, 0.03, F.x, F.h / 2 + 0.01, F.z, "#d6d1c2", undefined, [0.8, 1], 2); if (win[1] > 0.4) P.box(0.004, F.h - 0.08, F.d - 0.07, F.x - F.w / 2 - 0.001, F.h / 2 + 0.01, F.z, ((x: number, y: number, z: number) => mix("#cfccc2", eve ? "#6f8fd8" : win[0], (eve ? 0.95 : 0.5) * Math.max(0, 1 - Math.abs(y - 1.2) / 1.1) * (0.55 + 0.45 * Math.max(0, Math.min(1, (F.z + 0.29 - z) / 0.5))))) as never); P.box(F.w + 0.002, 0.008, 0.02, F.x, 1.14, ff - 0.006, "#7d786b"); M.rbox(0.018, 0.26, 0.026, 0.006, F.x - 0.235, 1.3, ff + 0.014, "#c3c7cc"); M.rbox(0.018, 0.3, 0.026, 0.006, F.x - 0.235, 0.92, ff + 0.014, "#c3c7cc");
  const bits = paint(512, 512, () => undefined), bg = bits.getContext("2d")!, bt = r.tex(bits);
  const drawBits = (im: HTMLImageElement | null) => {
    const g = bg; rect(g, "#d6d1c2", 0, 0, 512, 512);
    // the photograph (0,0 160×128), white edge
    rect(g, "#f3efe4", 0, 0, 160, 128); if (!im || !photo(g, im, "school", 8, 8, 144, 104)) drawBoys(g, 8, 8, 144, 104); g.fillStyle = "#3a3f55"; g.font = `italic 600 11px ${SERIF}`; g.textAlign = "center"; g.fillText("one kit between them", 80, 123);
    // the takeaway menu (170,0 100×150)
    rect(g, "#b03a2c", 170, 0, 100, 150); g.fillStyle = "#f5d98a"; g.font = `900 19px ${SANS}`; g.fillText("GOLDEN", 220, 30); g.fillText("FRY", 220, 52); for (let i = 0; i < 8; i++) { rect(g, "rgba(255,240,205,0.75)", 182, 68 + i * 9, 50 + (i % 3) * 6, 3); rect(g, "rgba(255,240,205,0.75)", 246, 68 + i * 9, 12, 3); }
    // the fixture list (280,0 110×150)
    rect(g, "#efebdf", 280, 0, 110, 150); rect(g, "#32405f", 280, 0, 110, 24); g.fillStyle = "#fff"; g.font = `900 12px ${SANS}`; g.fillText("THE FEATHERS", 335, 17); for (let i = 0; i < 9; i++) { rect(g, "#4a4e5a", 290, 34 + i * 12, 12, 4); rect(g, "#7a7e8a", 308, 34 + i * 12, 40 + (i * 7) % 24, 4); } g.strokeStyle = "#1f3f9e"; g.lineWidth = 2; g.beginPath(); g.ellipse(334, 72, 46, 8, 0.03, 0, 7); g.stroke();
    // his shifts, on a calendar (400,0 112×150)
    rect(g, "#f1ede1", 400, 0, 112, 150); rect(g, "#6d8f84", 400, 0, 112, 62); g.fillStyle = "#4f7150"; g.beginPath(); g.moveTo(400, 62); g.lineTo(436, 24); g.lineTo(462, 46); g.lineTo(486, 18); g.lineTo(512, 50); g.lineTo(512, 62); g.fill(); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { g.strokeStyle = "#b0ab9c"; g.lineWidth = 1; g.strokeRect(404 + i * 15, 68 + j * 16, 15, 16); } g.strokeStyle = "#b03a2c"; g.lineWidth = 2; for (const [i, j] of [[0, 1], [3, 1], [4, 2], [1, 3]]) { g.beginPath(); g.moveTo(406 + i * 15, 71 + j * 16); g.lineTo(417 + i * 15, 82 + j * 16); g.moveTo(417 + i * 15, 71 + j * 16); g.lineTo(406 + i * 15, 82 + j * 16); g.stroke(); }
    // a clock's face (0,160 128×128): the hands are their own, they move
    disc(g, "#94402f", 64, 224, 62); disc(g, "#ece5d2", 64, 224, 53); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; rect(g, "#2a2523", 62 + Math.sin(a) * 44, 222 - Math.cos(a) * 44, 5, 5); }
    // how tall they were: pencil on the wall (140,160 120×250)
    g.clearRect(140, 160, 120, 250); g.strokeStyle = "rgba(70,58,44,0.85)"; g.lineWidth = 2; const J2 = [396, 352, 314, 278, 246, 222], M2 = [388, 338, 296, 252, 214, 182]; J2.forEach((y, i) => { g.beginPath(); g.moveTo(152, y); g.lineTo(188, y - 1); g.stroke(); hand(g, String(7 + i * 2), 156, y - 4, { size: 11, colour: "rgba(70,58,44,0.8)", wobble: 0.6, seed: i }); }); M2.forEach((y, i) => { g.beginPath(); g.moveTo(208, y); g.lineTo(246, y + 1); g.stroke(); hand(g, String(7 + i * 2), 214, y - 4, { size: 11, colour: "rgba(70,58,44,0.8)", wobble: 0.6, seed: 9 + i }); }); hand(g, "JAMIE", 148, 408, { size: 12, colour: "rgba(70,58,44,0.9)", wobble: 0.6, seed: 2 }); hand(g, "MARV", 208, 408, { size: 12, colour: "rgba(70,58,44,0.9)", wobble: 0.6, seed: 4 });
    // a drawing by a small boy (270,160 110×90), a red bill (390,160 90×120)
    rect(g, "#f1ede0", 270, 160, 110, 90); rect(g, "#719a48", 274, 218, 102, 28); disc(g, "#e0b43a", 358, 178, 10); g.strokeStyle = "#2f5a9e"; g.lineWidth = 4; g.beginPath(); g.moveTo(312, 196); g.lineTo(312, 222); g.moveTo(312, 204); g.lineTo(328, 198); g.moveTo(312, 222); g.lineTo(302, 238); g.moveTo(312, 222); g.lineTo(324, 236); g.stroke(); disc(g, "#d8a582", 312, 188, 9); disc(g, "#2a2523", 340, 236, 6); g.strokeStyle = "#8a8a88"; g.lineWidth = 3; g.strokeRect(276, 192, 22, 34);
    rect(g, "#efebdf", 390, 160, 90, 120); rect(g, "#b03a2c", 390, 160, 90, 26); g.fillStyle = "#fff"; g.font = `900 13px ${SANS}`; g.fillText("REMINDER", 435, 178); for (let i = 0; i < 7; i++) rect(g, "#9a978c", 400, 198 + i * 10, 40 + (i * 13) % 32, 3); g.textAlign = "left";
    // a tea towel (270,290 90×150), the washing powder (370,290 90×120)
    rect(g, "#ddd3bb", 270, 290, 90, 150); for (let i = 0; i < 5; i++) { rect(g, "#54788f", 270, 300 + i * 30, 90, 6); rect(g, "#54788f", 280 + i * 18, 290, 4, 150); }
    rect(g, "#365f9e", 370, 290, 90, 120); disc(g, "#eeeae0", 415, 345, 36); g.fillStyle = "#c9482f"; g.font = `900 25px ${SANS}`; g.textAlign = "center"; g.fillText("WHIZZ", 415, 354);
    // the team's shirts, as they hang (0,300 and 0,404, 128×104): faded navy, a pale number
    for (const [y, n] of [[300, "4"], [404, "11"]] as const) { rect(g, "#3a4767", 0, y, 128, 104); rect(g, "#c4c0b0", 0, y + 95, 128, 5); g.fillStyle = "rgba(20,26,44,0.35)"; for (const x of [20, 58, 97]) g.fillRect(x, y, 7, 104); g.fillStyle = "#d2cdbc"; g.font = `900 62px ${SANS}`; g.fillText(n, 64, y + 78); }
    g.textAlign = "left"; rect(g, "#d6cfbf", 270, 450, 100, 60); rect(g, "#a9624c", 270, 492, 100, 6); rect(g, "#a9624c", 270, 482, 100, 3); // a towel
  };
  drawBits(null); r.wait(storyPhotos().then((im) => { if (im) { drawBits(im); bt.needsUpdate = true; } }));
  {
    const Q = r.parts(true), put = (part: [number, number, number, number], w: number, hh: number, at: P3, rot: P3 = [0, 0, 0]) => Q.add(r.cut(w, hh, part, 512, 512), "#ffffff", { at, rot });
    const z = ff + 0.0022; put([0, 0, 160, 128], 0.165, 0.132, [K.photo[0], K.photo[1], z + 0.001], [0, 0, 0.05]); put([170, 0, 100, 150], 0.105, 0.158, [1.81, 1.4, z], [0, 0, -0.07]); put([280, 0, 110, 150], 0.125, 0.17, [1.65, 0.96, z], [0, 0, 0.03]); put([270, 160, 110, 90], 0.15, 0.123, [1.83, 0.98, z], [0, 0, -0.05]); put([390, 160, 90, 120], 0.09, 0.12, [1.84, 1.22, z], [0, 0, 0.04]);
    // on the right wall: the calendar; the tea towel on the oven's handle; the powder on the machine
    put([400, 0, 112, 150], 0.32, 0.43, [x1 - 0.006, 1.5, 0.18], [0, -Math.PI / 2, 0.02]); put([270, 290, 90, 150], 0.2, 0.34, [CK - 0.08, 0.475, C.z + 0.047]); put([370, 290, 90, 120], 0.16, 0.21, [-1.86, 0.962, 0.93], [0, 1.2, 0]);
    r.solid(Q, { map: bt, rough: 0.8, cast: false, name: "bits" });
    const D = r.parts(true), cg = new T.CylinderGeometry(0.15, 0.15, 0.03, 26); { const uv = cg.attributes.uv, n = cg.attributes.normal; for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, (uv.getX(i) * 128) / 512, 1 - (160 + (1 - uv.getY(i)) * 128) / 512); else uv.setXY(i, 0.03, 1 - 224 / 512); } D.add(cg, "#ffffff", { at: [x1 - 0.016, 1.96, 0.18], rot: [0, 0, Math.PI / 2] }); r.solid(D, { map: bt, rough: 0.6, cast: false, name: "clock" });
    const H2 = r.parts(true); H2.add(r.cut(0.4, 0.83, [140, 160, 120, 250], 512, 512), "#ffffff", { at: [x0 + 0.004, 1.3, 0.28], rot: [0, Math.PI / 2, 0] }); r.flat(H2, { map: bt, transparent: true, opacity: 0.8, pass: true, name: "how tall they were" });
    // the clock's hands: it is 8:52, or ten past seven, and the red one goes round
    const hm = time === "dawn" ? [7, 10] : [8, 52], hd = r.group([x1 - 0.034, 1.96, 0.18]); hd.rotation.y = -Math.PI / 2; const Hh = r.parts(); Hh.box(0.012, 0.075, 0.003, 0, 0.03, 0, "#1c1816"); r.solid(Hh, { parent: hd, cast: false, name: "hour" }).rotation.z = -((hm[0] + hm[1] / 60) / 12) * 6.2832; const Hm = r.parts(); Hm.box(0.008, 0.11, 0.003, 0, 0.045, 0.003, "#1c1816"); r.solid(Hm, { parent: hd, cast: false, name: "minute" }).rotation.z = -(hm[1] / 60) * 6.2832; const Hs = r.parts(); Hs.box(0.004, 0.13, 0.002, 0, 0.04, 0.006, "#b03a2c"); const sec = r.solid(Hs, { parent: hd, cast: false, name: "second" }); r.on((t) => { const s = Math.floor(t), k = Math.min(1, (t - s) * 9); sec.rotation.z = -((s - 1 + k * (1.15 - 0.15 * k)) / 60) * 6.2832; });
  }
  for (const [x, y, c] of [[1.61, 1.505, "#2f5a9e"], [1.81, 1.47, "#e0b43a"], [1.65, 1.035, "#b03a2c"], [1.83, 1.03, "#5d7f3e"], [1.84, 1.27, "#c9762c"], [1.77, 1.62, "#b03a2c"], [1.53, 1.25, "#5d7f3e"], [1.56, 1.63, "#6d4a8a"]] as const) P.cyl(0.011, 0.011, 0.008, x, y, ff + 0.006, c, 8, [Math.PI / 2, 0, 0]);
  // on the fridge: cereal, a small cup somebody won once
  P.box(0.19, 0.28, 0.07, 1.58, F.h + 0.15, F.z - 0.05, "#b98a35", [0, 0.25, 0]); P.box(0.19, 0.1, 0.002, 1.588, F.h + 0.17, F.z - 0.013, "#e2d8c0", [0, 0.25, 0]); P.box(0.16, 0.24, 0.06, 1.81, F.h + 0.13, F.z - 0.1, "#46705a", [0, -0.2, 0]);
  M.in({ at: [1.77, F.h + 0.01, F.z + 0.13] }, () => { M.box(0.06, 0.035, 0.06, 0, 0.0175, 0, "#2a2220"); M.lathe([[0.001, 0.035], [0.02, 0.036], [0.007, 0.055], [0.008, 0.075], [0.03, 0.1], [0.036, 0.145], [0.032, 0.145], [0.026, 0.105], [0.001, 0.095]], 0, 0, 0, "#c9a03a", 14); for (const s of [-1, 1]) M.ring(0.017, 0.0035, s * 0.036, 0.12, 0, "#c9a03a", [0, 0, 0], Math.PI * 2, 12); });
  // the house phone nobody knew still worked: on the wall by the fridge, its lead in curls
  P.in({ at: [x1 - 0.03, 1.42, -0.62], rot: [0, -Math.PI / 2, 0] }, () => { P.rbox(0.1, 0.21, 0.05, 0.012, 0, 0, 0, "#c4b48c", undefined, undefined, 2); P.rbox(0.058, 0.23, 0.036, 0.016, 0, 0.012, 0.048, "#d2c39c", undefined, undefined, 2); for (const s of [-1, 1]) P.rbox(0.06, 0.062, 0.05, 0.018, 0, 0.012 + s * 0.088, 0.046, "#d2c39c", undefined, undefined, 2); const pts: P3[] = []; for (let i = 0; i <= 90; i++) { const k = i / 90, a = i * 1.5, sag = Math.sin(k * Math.PI) * 0.3; pts.push([-0.035 + k * 0.07 + Math.cos(a) * 0.006, -0.1 - sag, 0.045 + Math.sin(a) * 0.006]); } P.tube(pts, 0.0028, "#b9a97f", 180, 3); });

  // ── the hall through the open doorway ──
  const HZ = -0.89; J.in({ at: [x0, 0, HZ], rot: [0, Math.PI / 2, 0] }, () => { frame(J, 0.82, 4.04, 0.07, 0.03, white); J.box(0.05, 2.02, 0.12, -0.41, 1.01, -0.06, white); J.box(0.05, 2.02, 0.12, 0.41, 1.01, -0.06, white); });
  { const H = r.parts(), hx = x0 - 1.75, q = "#8f7446"; H.panel(1.1, 2.42, hx, 1.21, HZ, q, [0, Math.PI / 2, 0]); H.panel(1.75, 2.42, x0 - 0.875, 1.21, HZ - 0.55, tone(q, -0.08), [0, 0, 0]); H.panel(1.75, 2.42, x0 - 0.875, 1.21, HZ + 0.55, tone(q, -0.08), [0, Math.PI, 0]); H.panel(1.75, 1.1, x0 - 0.875, 0.003, HZ, "#4d302a", [-Math.PI / 2, 0, 0]); H.panel(1.75, 1.1, x0 - 0.875, 2.4, HZ, "#8f8060", [Math.PI / 2, 0, 0]); r.flat(H, { name: "hall" });
    // the front door, its coloured glass, coats on the pegs
    J.in({ at: [hx + 0.01, 0, HZ], rot: [0, Math.PI / 2, 0] }, () => { J.box(0.84, 2.0, 0.03, 0, 1.0, 0.01, "#7a2f2a"); J.box(0.6, 0.7, 0.01, 0, 0.5, 0.03, tone("#7a2f2a", -0.2)); });
    const L = r.parts(); for (const [i, c] of [[-1, "#c98c3a"], [0, "#6d9a8a"], [1, "#c98c3a"]] as const) L.box(0.17, 0.62, 0.006, hx + 0.03, 1.5, HZ + i * 0.19, tone(c, eve ? -0.3 : 0.1), [0, Math.PI / 2, 0]); r.flat(L, { name: "coloured glass" });
    for (const [x, c, l] of [[-2.35, "#24304f", 0.95], [-2.62, "#4d5c3a", 0.85], [-2.88, "#8a8f98", 0.75]] as const) P.add(new T.ConeGeometry(0.15, l, 9, 1, true), c, { at: [x, 1.72 - l / 2, HZ - 0.47], scale: [1, 1, 0.5] }, [0.6, 1]); }
  // the washing machine against the left wall, going round; the basket on it: navy, amber, a sock over the edge
  const WX = -1.68, WZ = 1.02; P.rbox(0.58, 0.84, 0.56, 0.015, WX, 0.43, WZ, "#d6d1c4", [0, Math.PI / 2, 0], [0.75, 1]); P.in({ at: [WX + 0.285, 0.42, WZ], rot: [0, Math.PI / 2, 0] }, () => { P.ring(0.165, 0.022, 0, 0, 0.002, "#b3afa2", [0, 0, 0], Math.PI * 2, 24); P.box(0.5, 0.07, 0.008, 0, 0.36, 0.002, "#c0bbad"); P.cyl(0.024, 0.024, 0.02, 0.18, 0.36, 0.01, "#5a5f68", 12, [Math.PI / 2, 0, 0]); });
  { const w = r.parts(), R = rng(3); w.add(new T.CircleGeometry(0.152, 24), "#242c36"); for (let i = 0; i < 9; i++) { const a = i * 0.7 + R.next() * 0.3, d = 0.05 + R.next() * 0.07; w.add(new T.CircleGeometry(0.045 + R.next() * 0.02, 10), ["#3a4767", "#d2cdbc", "#4a5878", "#c9762c", "#8a8f98"][i % 5], { at: [Math.cos(a) * d, Math.sin(a) * d, 0.001 + i * 0.0004], scale: [1, 0.7, 1], rot: [0, 0, a] }); } const drum = r.solid(w, { cast: false, name: "drum" }); drum.position.set(WX + 0.291, 0.42, WZ); drum.rotation.order = "YXZ"; drum.rotation.y = Math.PI / 2; r.on((t) => { drum.rotation.z = -(t * 2.6 + 0.5 * Math.sin(t * 2.6)); }); }
  P.in({ at: [WX + 0.02, 0.852, WZ + 0.1], rot: [0, 0.2, 0] }, () => { P.add(surface(T, 26, 4, (u, v) => { const a = u * Math.PI * 2, k = 0.86 + 0.14 * v; return [Math.sin(a) * 0.23 * k, v * 0.22, Math.cos(a) * 0.17 * k]; }), (x, y) => (Math.sin(Math.atan2(x, 0.2) * 30) > 0.4 && y > 0.04 && y < 0.18 ? "#577894" : "#7597b0")); P.ring(0.215, 0.012, 0, 0.22, 0, "#88a5ba", [Math.PI / 2, 0, 0], Math.PI * 2, 24); const R = rng(14); for (let i = 0; i < 13; i++) P.add(new T.SphereGeometry(0.09, 9, 6), ["#3a4767", "#d2cdbc", "#3a4767", "#8a8f98", "#b87f3a"][i % 5], { at: [(R.next() - 0.5) * 0.26, 0.2 + R.next() * 0.09, (R.next() - 0.5) * 0.17], rot: [R.next(), R.next() * 3, R.next()], scale: [1.1, 0.5, 0.75] }); });

  // ── the right wall: a radiator with socks on it ──
  P.in({ at: [x1 - 0.06, 0.42, 1.12], rot: [0, -Math.PI / 2, 0] }, () => { P.rbox(0.92, 0.56, 0.05, 0.01, 0, 0, 0, "#d8d0bc"); for (let i = 0; i < 12; i++) P.rbox(0.05, 0.52, 0.03, 0.012, -0.42 + i * 0.0765, 0, 0.03, "#e0d8c4"); for (const [x, c, l] of [[-0.3, "#32405f", 0.3], [-0.2, "#32405f", 0.27], [0.02, "#dcd7ca", 0.24], [0.12, "#dcd7ca", 0.26], [0.32, "#8a8f98", 0.34]] as const) { P.rbox(0.08, l, 0.014, 0.006, x, 0.285 - l / 2, 0.056, c); P.rbox(0.08, 0.03, 0.09, 0.008, x, 0.288, 0.02, c); if (c === "#32405f") P.box(0.082, 0.02, 0.016, x, 0.24, 0.056, "#c4c0b0"); } });

  // ── the table: a plastic cloth, tea, sauce, crumbs, the post nobody has opened ──
  const B = K.table; J.box(B.w - 0.06, 0.03, B.d - 0.06, B.x, B.top - 0.03, B.z, "#7d5636"); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) J.cyl(0.028, 0.022, B.top - 0.03, B.x + sx * (B.w / 2 - 0.08), (B.top - 0.03) / 2, B.z + sz * (B.d / 2 - 0.08), "#7d5636", 10, undefined, [0.5, 1]);
  const cloth = r.tex(paint(128, 128, (g) => { rect(g, "#e2dccb", 0, 0, 128, 128); g.fillStyle = "rgba(78,116,132,0.4)"; for (let i = 0; i < 2; i++) { g.fillRect(i * 64, 0, 32, 128); g.fillRect(0, i * 64, 128, 32); } for (const [x, y] of [[48, 48], [112, 112]]) { disc(g, "#b9533b", x, y, 6); disc(g, "#dcae3a", x, y, 2.5); } }), [1, 1]);
  { const Q = r.parts(true), k = 1 / 0.26, dr = 0.17; Q.add(r.sheetGeo(B.w, B.d, k), "#ffffff", { at: [B.x, B.top, B.z], rot: [-Math.PI / 2, 0, 0] });
    for (const [w, x, z, ry, n] of [[B.w, 0, B.d / 2, 0, 5], [B.w, 0, -B.d / 2, Math.PI, 5], [B.d, B.w / 2, 0, Math.PI / 2, 3], [B.d, -B.w / 2, 0, -Math.PI / 2, 3]] as const) drape(Q, w, dr, n, 0.014, "#e6dfd0", (u, v) => [u * w * k, v * dr * k], { at: [B.x + x, B.top, B.z + z], rot: [0, ry, 0] });
    r.solid(Q, { map: cloth, side: T.DoubleSide, rough: 0.35, name: "tablecloth" }); }
  const y = B.top + 0.001; mugOn(P, B.x - 0.42, y, B.z - 0.2, "#b8573b", true, -0.4); mugOn(P, B.x + 0.33, y, B.z - 0.17, "#4f7488", true, 2.2);
  // the teapot in its cosy
  P.in({ at: [B.x + 0.06, y, B.z - 0.2], rot: [0, 0.5, 0] }, () => { P.lathe([[0.001, 0], [0.088, 0], [0.1, 0.03], [0.098, 0.09], [0.07, 0.145], [0.026, 0.17], [0.001, 0.172]], 0, 0, 0, (_, yy) => (Math.floor(yy / 0.021) % 2 ? "#7f4631" : "#bd8c42"), 20); P.ball(0.02, 0, 0.182, 0, "#7f4631", 10); P.add(new T.ConeGeometry(0.026, 0.09, 10), "#5b3423", { at: [-0.118, 0.085, 0], rot: [0, 0, 0.95] }); P.ring(0.034, 0.009, 0.105, 0.075, 0, "#5b3423", [0, 0, -Math.PI / 2], Math.PI, 12); });
  bottle(P, B.x + 0.23, y, B.z - 0.27, 0.19, 0.028, "#4a2418", "#c9a85a", "#a5352a"); P.cyl(0.018, 0.022, 0.07, B.x + 0.3, y + 0.035, B.z - 0.3, "#e3ddcf", 10); P.cyl(0.018, 0.022, 0.07, B.x + 0.35, y + 0.035, B.z - 0.31, "#5a4a40", 10);
  P.cyl(0.085, 0.06, 0.012, B.x - 0.17, y + 0.006, B.z - 0.03, "#e3ddcf", 20); P.box(0.07, 0.014, 0.035, B.x - 0.19, y + 0.018, B.z - 0.03, "#b5824a", [0, 0.5, 0]); P.box(0.05, 0.014, 0.03, B.x - 0.14, y + 0.018, B.z - 0.05, "#a56c3a", [0, -0.7, 0]);
  P.box(0.21, 0.004, 0.105, B.x + 0.42, y + 0.003, B.z + 0.18, "#e9e4d6", [0, 0.35, 0]); P.box(0.21, 0.004, 0.105, B.x + 0.4, y + 0.007, B.z + 0.2, "#cfc0a2", [0, 0.05, 0]); P.box(0.05, 0.0045, 0.03, B.x + 0.46, y + 0.0075, B.z + 0.175, "#a5352a", [0, 0.05, 0]);
  { const ty = B.top + 0.003; r.under(B.x + 0.06, B.z - 0.2, 0.34, 0.34, 1, ty); r.under(B.x - 0.42, B.z - 0.2, 0.17, 0.17, 0.8, ty); r.under(B.x + 0.33, B.z - 0.17, 0.17, 0.17, 0.8, ty); r.mark("crumbs", B.x - 0.13, B.z + 0.06, 0.2, 0.16, 20, "#8a5f38", 0.9, ty); r.mark("ring", B.x - 0.3, B.z - 0.06, 0.1, 0.1, 40, "#7a4a28", 0.45, ty); r.mark("crumbs", B.x + 0.24, B.z + 0.1, 0.16, 0.14, 80, "#8a5f38", 0.6, ty); r.mark("ring", B.x + 0.16, B.z + 0.22, 0.095, 0.095, 200, "#7a4a28", 0.35, ty); }

  // ── three odd chairs; the third is near us, turned to the stool, with Mum's clippers and combs on it and her towel ──
  P.in({ at: [B.x - 0.24, 0, B.z - 0.63] }, () => chair(P, "ladder", "#587a90", "#64869c"));
  P.in({ at: [B.x + 0.84, 0, B.z + 0.02], rot: [0, -Math.PI / 2 - 0.08, 0] }, () => chair(P, "spindle", "#8f683f", "#835832"));
  for (const [x, z] of [[B.x - 0.24, B.z - 0.63], [B.x + 0.84, B.z]]) r.under(x, z, 0.5, 0.5, 0.9);
  const NC: P3 = [-0.42, 0, 1.86], NR = 2.72; P.in({ at: NC, rot: [0, NR, 0] }, () => {
    chair(P, "vinyl", "#a9adb3", "#5a7478");
    P.box(0.2, 0.05, 0.09, -0.06, 0.475, 0.04, "#23262c", [0, 0.4, 0]); P.box(0.05, 0.035, 0.03, 0.05, 0.47, 0.1, "#b0b4ba", [0, 0.4, 0]); P.tube([[-0.16, 0.47, 0.0], [-0.2, 0.46, -0.08], [-0.12, 0.456, -0.14], [-0.19, 0.44, -0.2]], 0.004, "#23262c", 14, 5); // the clippers
    for (const [x, z, c, a] of [[0.12, 0.02, "#b9533b", 0.9], [0.09, -0.05, "#23262c", 1.2]] as const) P.box(0.16, 0.006, 0.028, x, 0.454, z, c, [0, a, 0]); // combs
    P.cyl(0.028, 0.03, 0.12, 0.11, 0.51, -0.12, "#a9c3cf", 12); P.cyl(0.012, 0.018, 0.04, 0.11, 0.59, -0.12, "#23262c", 8); P.box(0.05, 0.015, 0.02, 0.125, 0.612, -0.12, "#23262c"); // the spray
  }); r.under(NC[0], NC[2], 0.56, 0.56, 1);
  { const Q = r.parts(true); Q.in({ at: NC, rot: [0, NR, 0] }, () => { over(Q, 0.27, 0.27, 0.36, "#ffffff", cell([274, 452, 92, 56], 512, 512), { at: [-0.035, 0.87, -0.235], rot: [-0.1, 0, 0.02] }, 0.034, 0.012); over(Q, 0.15, 0.16, 0.44, "#23242a", cell([274, 460, 6, 6], 512, 512), { at: [0.13, 0.876, -0.238], rot: [-0.1, 0, -0.05] }, 0.037, 0.02); });
    r.solid(Q, { map: bt, side: T.DoubleSide, rough: 0.95, name: "towel" }); }

  // over our heads: the airer on its pulley, the whole Sunday team's shirts on it. Dad runs the team; somebody washes the kit
  {
    const { x: AX, y: AY, z: AZ, w: AW } = K.airer, rail = [0.24, 0.08, -0.08, -0.24], R = rng(19), nums = ["8", "4", "11", "2", "6", "10"], kitTex = r.tex(teamShirts(nums)), Q = r.parts(true);
    // the near rail: three backs to us; behind them, the others, in the dark between the rails
    for (const [x, d, n, k, turn] of [[-0.62, 0, 0, 0.16, 0.04], [0.0, 0, 1, 0.1, -0.03], [0.61, 0, 2, 0.18, 0.05], [-0.33, 1, 3, 0.4, -0.05], [0.31, 1, 4, 0.36, 0.03], [-0.66, 2, 5, 0.5, 0.05], [0.02, 2, 0, 0.52, -0.04], [0.63, 2, 1, 0.5, 0.02], [-0.3, 3, 4, 0.6, 0.04], [0.36, 3, 3, 0.6, -0.03]] as const) shirtOn(Q, n, tone("#ffffff", -k), { at: [AX + x, AY - 0.012, AZ + rail[d]], rot: [0.03 * (d % 2 ? 1 : -1), turn, 0.02 * Math.sin(x * 9)] }, R.next() * 6);
    r.solid(Q, { map: kitTex, side: T.DoubleSide, rough: 0.95, cast: false, name: "the team's shirts" });
    const wood = "#8a6c48"; for (const dz of rail) J.box(AW + 0.12, 0.024, 0.016, AX, AY, AZ + dz, wood); for (const s of [-1, 1]) { const ex = AX + s * (AW / 2 + 0.03); J.box(0.016, 0.036, 0.54, ex, AY, AZ, "#34363b"); J.tube([[ex, AY, AZ - 0.24], [ex, h - 0.06, AZ], [ex, AY, AZ + 0.24]], 0.004, "#a89a7a", 8, 4); J.box(0.05, 0.05, 0.05, ex, h - 0.025, AZ, "#6d4b30"); }
    J.tube([[AX - AW / 2 - 0.03, h - 0.04, AZ], [x0 + 0.05, h - 0.05, AZ], [x0 + 0.02, h - 0.3, AZ + 0.01], [x0 + 0.02, 1.5, AZ + 0.02], [x0 + 0.03, 1.32, AZ]], 0.0045, "#a89a7a", 24, 4);
    // socks and the pegs
    for (const [k, c] of [[0.3, "#b9b4a6"], [0.34, "#3a4767"], [0.67, "#3a4767"], [0.71, "#b9b4a6"]] as const) { const x = AX - AW / 2 + k * AW; P.rbox(0.07, 0.24, 0.016, 0.007, x, AY - 0.13, AZ + 0.25, tone(c, -0.15)); P.rbox(0.07, 0.045, 0.11, 0.007, x, AY - 0.255, AZ + 0.29, tone(c, -0.15)); }
    for (const x of [-0.8, -0.44, -0.18, 0.18, 0.43, 0.79]) P.box(0.014, 0.075, 0.03, AX + x, AY - 0.01, AZ + rail[0] + 0.004, "#b99462");
  }

  // ── the stool, the old sheet round it, the hair ──
  const S = K.stool; P.cyl(0.17, 0.162, 0.032, S.x, S.top - 0.016, S.z, "#6d8a72", 22); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; P.cyl(0.015, 0.018, S.top - 0.02, S.x + Math.sin(a) * 0.135, (S.top - 0.02) / 2, S.z + Math.cos(a) * 0.135, "#66806a", 8, [Math.cos(a) * 0.1, 0, -Math.sin(a) * 0.1], [0.55, 1]); } P.ring(0.142, 0.008, S.x, 0.17, S.z, "#8d9199", [Math.PI / 2, 0, 0], Math.PI * 2, 20);
  const down = o.options?.hair !== 0 && o.options?.hair !== false;
  if (down) {
    const bed = r.tex(paint(128, 128, (g) => { rect(g, "#c4c4be", 0, 0, 128, 128); for (let i = 0; i < 4; i++) { rect(g, "#8ea1b0", i * 32 + 4, 0, 9, 128); rect(g, "#ab7a72", i * 32 + 18, 0, 3, 128); } const R = rng(2); for (let i = 0; i < 26; i++) { const x = R.next() * 128, y = R.next() * 128, q = 8 + R.next() * 22, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, i % 2 ? "rgba(60,56,60,0.12)" : "rgba(255,255,255,0.12)"); gr.addColorStop(1, "rgba(128,128,128,0)"); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); } }), [1, 1]);
    const Q = r.parts(true), W2 = 1.5, D2 = 1.42; Q.add(surface(T, 20, 18, (u, v) => { const x = (u - 0.5) * W2, z = (0.5 - v) * D2, e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2, w = 0.014 * Math.sin(x * 9 + z * 5) * Math.sin(z * 7 - x * 3) * (0.35 + e * 0.9); return [x + 0.03 * Math.sin(z * 4), 0.013 + Math.max(0, w) + (e > 0.95 ? -0.004 : 0), z + 0.03 * Math.sin(x * 5)]; }, (u, v) => [u * 3.4, v * 3.2]), "#ffffff", { at: [S.x, 0, S.z], rot: [0, 0.22, 0] }); r.solid(Q, { map: bed, rough: 0.95, cast: false, name: "sheet" }); r.under(S.x, S.z, 1.76, 1.72, 0.7, 0.005);
    const R = rng(31), Hh = r.parts(); for (let i = 0; i < 120; i++) { const a = R.next() * 6.28, d = 0.16 + Math.pow(R.next(), 1.4) * 0.5, c = i % 5 < 2 ? "#9a4a22" : i % 5 < 4 ? "#2b1b12" : "#7d7872", l = 0.03 + R.next() * 0.035; Hh.add(new T.TorusGeometry(l, 0.0042, 3, 6, 1.4 + R.next()), c, { at: [S.x + Math.sin(a) * d, 0.022, S.z - 0.06 + Math.cos(a) * d * 0.86], rot: [Math.PI / 2 + (R.next() - 0.5) * 0.3, R.next() * 6, 0] }); } r.solid(Hh, { rough: 0.95, cast: false, name: "hair" });
  }

  // ── what the floor has been through ──
  r.marks(x0, x1, z0, 3.1, (m) => {
    m.blob(SX, -0.86, 0.75, 0.34, "60,42,26", 0.42); m.blob(CK, -0.9, 0.5, 0.3, "56,40,26", 0.36); m.blob(DX, -0.95, 0.62, 0.5, "52,40,28", 0.5); m.blob(-1.2, -0.2, 0.6, 0.8, "64,48,32", 0.26, 0.5); m.blob(-0.1, 1.5, 1.1, 0.55, "70,52,36", 0.22, 0.3); m.blob(0.7, 0.35, 0.8, 0.6, "50,38,26", 0.24);
    for (const [x, z, a, b] of [[-1.95, 1.0, 0.14, 2.2], [1.95, 1.0, 0.16, 2.2], [0.3, C.z + 0.02, 1.2, 0.1]]) m.blob(x, z, a, b, "44,32,22", 0.5); // where the mop does not get to
    m.blob(0.36, 1.28, 0.62, 0.34, "255,226,176", eve ? 0.18 : 0.1, -0.5); m.blob(-0.3, -0.45, 0.8, 0.26, time === "day" ? "226,236,242" : eve ? "120,150,206" : "255,206,176", time === "day" ? 0.34 : 0.24); // the lamp and the window in it
    m.scuffs(0.1, 0.9, 0.9, 0.6, 26, "rgba(50,38,26,0.35)"); m.scuffs(-1.2, 0.1, 0.5, 0.8, 16, "rgba(50,38,26,0.3)"); m.scuffs(0.5, -0.75, 0.9, 0.25, 14, "rgba(50,38,26,0.3)");
  });
  // in from the yard: mud by the door, wet all the way to the table
  r.mark("stain", DX + 0.05, -0.82, 0.7, 0.5, 20, "#3f3022", 0.75); r.steps([[DX + 0.02, -0.98], [-1.24, -0.2], [-1.5, 0.75]], "#38291a", 0.72, 0.1); r.steps([[DX + 0.14, -0.9], [-0.5, -0.72], [0.12, -0.62]], "#4a4238", 0.5, 0.14); r.mark("drops", -1.02, -0.6, 0.4, 0.34, 0, eve ? "#6f7480" : "#aeb4b4", 0.5);
  r.mark("crumbs", 0.36, 0.72, 0.3, 0.24, 30, "#e0c69a", 0.8); r.mark("crumbs", 1.1, 0.86, 0.26, 0.2, 100, "#4a3826", 0.6); r.mark("scuffs", 0.55, 1.34, 0.6, 0.4, 15, "#3f3222", 0.55); r.mark("scuffs", 0.1, 2.2, 0.55, 0.4, 70, "#3f3222", 0.5); r.mark("wear", -0.1, -0.7, 0.8, 0.5, 0, "#e0d6bc", 0.45); r.mark("wear", 0.9, 1.6, 0.9, 0.6, 30, "#5a4a34", 0.4); r.mark("stain", 1.3, 1.5, 0.4, 0.32, 50, "#5a4630", 0.4);
  if (down) for (const [x, z, a, c] of [[-0.02, 0.86, 10, "#8a4320"], [-0.35, 1.42, 80, "#2b1b12"], [-1.45, 0.62, 140, "#2b1b12"], [-0.9, 1.52, 200, "#8a4320"], [0.1, 1.2, 300, "#2b1b12"], [-0.62, 1.32, 30, "#4a3a34"]] as const) r.mark("hair", x, z, 0.16, 0.16, a, c, 0.95);
  // a ball where it always is, the broom against the wall
  { const ball = buildStoryProp(T, kit, { id: "kitchen-ball", kind: "ball", state: "muddy" } as never, {} as never); if (ball) { ball.group.position.set(-1.22, 0.11, 1.62); ball.group.rotation.set(0.5, 0.9, 0.2); r.G.add(ball.group); r.own(ball); } }
  r.under(-1.22, 1.62, 0.3, 0.3, 1.4);
  P.in({ at: [1.86, 0, 0.62], rot: [0, 0.2, 0.09] }, () => { P.cyl(0.012, 0.012, 1.25, 0, 0.75, 0, "#a5835a", 7); P.box(0.05, 0.05, 0.26, 0, 0.12, 0, "#94402f"); P.box(0.045, 0.1, 0.25, 0, 0.05, 0, "#4a4034", undefined, [0.6, 1]); });

  // ── the lamps you see: the one over the table, the round one on the ceiling ──
  P.tube([[B.x, h, B.z], [B.x, h - 0.3, B.z], [B.x, 1.98, B.z]], 0.005, "#2a2523", 6, 5); P.cyl(0.035, 0.05, 0.05, B.x, h - 0.02, B.z, white, 14); P.cyl(0.1, 0.11, 0.03, -0.62, h - 0.015, 0.34, "#b0a78f", 18);
  { const Q = r.parts(); Q.lathe([[0.04, 0.155], [0.07, 0.15], [0.19, 0.0]], B.x, 1.84, B.z, "#66786e", 24); r.solid(Q, { side: T.DoubleSide, rough: 0.5, cast: false, name: "shade" }); const L = r.parts(); L.ball(0.045, B.x, 1.885, B.z, "#fff1cf", 12); L.lathe([[0.186, 0.004], [0.06, 0.146]], B.x, 1.838, B.z, "#e6b98a", 24); L.ball(0.1, -0.62, h - 0.06, 0.34, "#ffe9c4", 14, [1, 0.6, 1]); r.flat(L, { name: "lamps lit" }); }
  r.lamp(0.72 * on, 4.6, 1.3, [B.x, 1.74, B.z], LW); r.lamp(0.62 * on, 5.4, 1.2, [-0.62, 2.1, 0.95], "#ffe0b8");
  // the evening at the window: it touches the sink, the side of the fridge, the back of whoever stands there
  r.lamp(time === "day" ? 1.5 : 1.7, 2.6, 1.4, [WX0 + 0.1, 1.55, z0 + 0.35], { evening: "#7ea2ff", night: "#7ea2ff", dawn: "#ffb48a", day: "#dfeaf4" }[time]);
  r.sky(time === "day" ? "#e8ecee" : "#e6dcc8", time === "day" ? "#8a7a66" : "#6d5640", time === "day" ? 0.55 : 0.34);

  r.solid(J, { rough: 0.6, name: "joinery" }); r.solid(P, { rough: 0.7, name: "things" }); r.solid(M, { rough: 0.3, metal: 0.55, name: "metal" });
  return r.done();
}
