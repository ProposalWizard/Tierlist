/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KINGSMOOR CITY'S DRESSING ROOM (story mode): long, narrow and cold. One tube on the ceiling, one window up high
 * with the rain on it, pipes with bibs drying on them, twenty names on strips of tape. Near you: a net of balls, a skip
 * full of boots. In the middle: whoever is talking, on the benches. At the far end: Vic's board, the showers, steam.
 *
 *   options   day "training" | "match" (shirts up, bottles, half a banana on the floor) · lads 0..5 (the others) ·
 *             sheet 1 on the door, 0 on the floor (an act: it falls off) · note 1 (folded, on your peg) · steam 0..1
 */
import type { StyleKit } from "../../style3d/kit";
import type { BuiltSet, SetOpts } from "../locations3d";
import { rng } from "../math";
import { hand } from "../storyMesh";
import { Extras, type Extra } from "./extras";
import { shirtOn } from "./kitchen";
import { Room, SANS, disc, frame, loft, mix, paint, rect, specks, surface, tone, type P3, type Parts } from "./room";
import { View } from "./view";

export const DRESSING = {
  x0: -1.85, x1: 1.85, z0: -3.7, z1: 2.7, h: 2.62,
  /** The benches: how far from the middle, the seat's top. */
  bench: { x: 1.47, top: 0.46, w: 0.36, z0: -3.2, z1: 1.35 },
  peg: { y: 1.66, z0: -2.95, gap: 0.55, mine: 6 },
  couch: { x: 0.62, z: -1.75, w: 0.58, d: 1.5, top: 0.7 },
  door: { x: -0.85, w: 0.84, h: 2.04 },
  board: { x: 0.52, y: 1.5, w: 1.7, h: 1.02 },
  skip: { x: 0.86, z: 1.12, w: 0.86, d: 0.62, h: 0.66 },
} as const;
/** The middle of peg i, on the left wall (−1) or the right. */
export const pegAt = (i: number, s = -1): P3 => [s * 1.8, DRESSING.peg.y, DRESSING.peg.z0 + i * DRESSING.peg.gap];

/** A boot lying or standing: its sole at the origin, toe to +z, about 90 triangles. */
export function smallBoot(P: Parts, col: string, sole: string, put: { at: P3; rot?: P3 }) {
  P.in(put, () => {
    const ring = (z: number, w: number, y0: number, y1: number): P3[] => Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * Math.PI * 2; return [Math.cos(a) * w, y0 + ((1 + Math.sin(a)) / 2) * (y1 - y0), z]; });
    P.add(loft(P.T, [ring(-0.13, 0.02, 0.03, 0.085), ring(-0.12, 0.034, 0.016, 0.115), ring(-0.05, 0.036, 0.014, 0.112), ring(-0.005, 0.036, 0.014, 0.078), ring(0.07, 0.045, 0.014, 0.062), ring(0.125, 0.034, 0.018, 0.044), ring(0.14, 0.012, 0.024, 0.034)]), (_x, y, z) => (y < 0.026 ? sole : z < -0.02 && y > 0.1 ? "#17181b" : col));
    for (const [x, z] of [[-0.02, 0.09], [0.02, 0.09], [0, 0.03], [0, -0.1]]) P.box(0.012, 0.014, 0.012, x, 0.008, z, sole);
  });
}

const NAMES = ["DIALLO", "PRYCE", "OKORO", "WREN", "GARRITY", "CRANE", "ROOK", "HOBBS", "SILLS", "MARTINS", "KEANE", "BALE-SMITH", "TODD", "ADEYEMI", "LOWE", "FINCH"];
const NUMS = ["1", "2", "6", "3", "5", "9", "39", "16", "4", "8", "7", "11", "10", "17", "14", "21"];

export function buildDressing(T: any, kit: StyleKit, o: SetOpts): BuiltSet {
  const D = DRESSING, match = String(o.options?.day ?? "training") === "match", lads = Number(o.options?.lads ?? (match ? 4 : 2));
  const r = new Room(T, kit, "city-dressing-room", o, { sheet: 1, note: 0, steam: match ? 0.35 : 0.8 }, { sheet: 0.75 });
  const { x0, x1, z0, z1, h } = D, B = D.bench, BD = D.board, amber = "#f0a11f", ink = "#1b1c20", R = rng(12);
  const SH: [number, number, number, number] = [-1.62, -0.78, 0, 2.02], WIN: [number, number, number, number] = [-0.42, 1.46, 2.16, 2.5];

  // ── the room: painted blocks, gloss paint to shoulder height, a rubber floor nobody can keep clean ──
  const blocks = r.tex(paint(256, 256, (g) => {
    rect(g, "#ffffff", 0, 0, 256, 256); const q = rng(3);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 128 + (j % 2) * 64, y = j * 64, k = q.next(); rect(g, k < 0.5 ? `rgba(60,66,64,${k * 0.1})` : `rgba(255,255,255,${k * 0.2})`, x + 2, y + 2, 124, 60); rect(g, "rgba(40,46,46,0.24)", x, y, 128, 2.4); rect(g, "rgba(40,46,46,0.2)", x, y, 2.4, 64); rect(g, "rgba(255,255,255,0.5)", x + 2, y + 2.4, 124, 1.6); }
    specks(g, 256, 256, 700, ["rgba(40,44,42,0.1)", "rgba(255,255,255,0.2)"], 3, 5); for (let i = 0; i < 9; i++) { const x = q.next() * 256, y = q.next() * 256; g.strokeStyle = "rgba(40,40,38,0.16)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12 + q.next() * 26, y + q.next() * 9); g.stroke(); }
  }), [1, 1]);
  const rubber = r.tex(paint(256, 256, (g) => { rect(g, "#6d7678", 0, 0, 256, 256); const q = rng(9); for (let i = 0; i < 60; i++) { const x = q.next() * 256, y = q.next() * 256, a = 14 + q.next() * 40, gr = g.createRadialGradient(x, y, 0, x, y, a), dk = q.next() < 0.6; gr.addColorStop(0, dk ? "rgba(44,42,38,0.2)" : "rgba(190,200,200,0.13)"); gr.addColorStop(1, "rgba(90,90,86,0)"); g.fillStyle = gr; g.fillRect(x - a, y - a, a * 2, a * 2); } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { disc(g, "rgba(255,255,255,0.1)", i * 32 + 15, j * 32 + 15, 5.5); disc(g, "rgba(30,34,36,0.16)", i * 32 + 17, j * 32 + 17, 5.5); } specks(g, 256, 256, 600, ["rgba(88,66,42,0.3)", "rgba(210,214,210,0.12)", "rgba(30,30,30,0.16)"], 3, 7); }), [1, 1]);
  r.shell({ x0, x1, z0, z1, h, ext: 2.4, wall: { b: "#cfd1c6", l: "#c9cbc0", r: "#c9cbc0" }, dado: { h: 1.24, colour: "#6f7f80", rail: "#c88f33" }, paper: { map: blocks, k: [1.1, 1.1] }, ceil: "#d9dad0", skirt: "#3b4144", holes: { b: [SH, WIN] }, floor: { map: rubber, k: 0.9 }, shadow: 0.3 });
  const tube = "#eef4ee"; for (const z of [1.0, -1.5]) r.glow([0, h - 0.2, z], tube, 1.16, { reach: 2.1, up: 0.5, soft: 0.3 });
  r.pane([0.52, 2.33, z0 + 0.02], 1.9, 0.34, [0, 0, 1], "#c4d6e2", 1.1, 1.8); r.glow([-1.2, 1.9, z0 - 0.5], "#f6e2bd", 0.8, { reach: 1.5 }); r.dim("#c3ccd0", "#aeb1a8", 0.34);
  r.lamp(0.8, 5.6, 1.2, [0, h - 0.25, 0.9], "#f4f6ee"); r.lamp(0.62, 5.4, 1.2, [0, h - 0.25, -1.7], "#eef3f0"); r.lamp(0.5, 3, 1.4, [-1.2, 1.9, z0 + 0.3], "#ffdca8"); r.sky("#b9c4cc", "#6b6a62", 0.4);
  for (const s of [-1, 1]) r.block(s * B.x, (B.z0 + B.z1) / 2, B.w, B.z1 - B.z0, 0.06, B.top - 0.06); r.block(D.couch.x, D.couch.z, D.couch.w, D.couch.d, 0.12, D.couch.top - 0.12); r.block(D.skip.x, D.skip.z, D.skip.w, D.skip.d, D.skip.h);

  const J = r.parts(), P = r.parts(), M = r.parts(), wood = "#94704a", E = r.parts();

  // ── the ceiling: strips between the tiles, two tubes (the near one is tired), the pipe with the bibs on it ──
  for (let x = -1.2; x < 1.3; x += 0.6) J.box(0.022, 0.008, z1 + 2.4 - z0, x, h - 0.005, (z0 + z1 + 2.4) / 2, "#b3b4aa"); for (let z = z0 + 0.6; z < z1 + 2; z += 0.6) J.box(x1 - x0, 0.007, 0.022, 0, h - 0.004, z, "#b3b4aa");
  for (const z of [1.0, -1.5]) { J.box(0.2, 0.05, 1.56, 0, h - 0.05, z, "#c6c8c0"); for (const s of [-1, 1]) { E.cyl(0.017, 0.017, 1.46, s * 0.045, h - 0.095, z, "#ffffff", 8, [Math.PI / 2, 0, 0]); J.box(0.17, 0.05, 0.03, 0, h - 0.09, z + s * 0.75, "#aeb0a8"); } }
  { const t = r.flat(E, { pass: true, name: "tubes" }); r.on((s) => { const f = Math.sin(s * 1.9) > 0.985 ? 0.72 : 1; t.material.color.setRGB(1.5 * f, 1.56 * f, 1.48 * f); }); }
  for (const [x, y, q] of [[-1.3, h - 0.2, 0.034], [-1.46, h - 0.17, 0.026]] as const) { J.cyl(q, q, z1 + 2 - z0, x, y, (z0 + z1 + 2) / 2, "#a9aaa0", 9, [Math.PI / 2, 0, 0]); for (let z = z0 + 0.5; z < z1 + 1; z += 1.35) J.box(q * 2.6, h - y + q, 0.026, x, y + (h - y) / 2 - q / 2, z, "#7a7c76"); }
  { const Q = r.parts(); for (const [z, c, a] of [[1.62, "#d8882b", 0.5], [1.3, "#d8882b", 0.44], [0.98, "#c9cf4e", 0.5], [0.62, "#d8882b", 0.47], [0.3, "#c9cf4e", 0.42], [-0.1, "#d8882b", 0.45]] as const) Q.add(surface(T, 7, 7, (u, v) => { const k = 1 - v, w = 0.3 * (1 - 0.12 * Math.sin(k * 3)); return [-1.3 + (k < 0.12 ? 0 : 0.036) + 0.018 * Math.sin(u * 14 + z * 7) * k, h - 0.165 - k * a - 0.03 * Math.pow(u * 2 - 1, 2) * (k > 0.8 ? 1 : 0), z + (u - 0.5) * w]; }), (_x, y) => tone(c, -0.12 - (h - y) * 0.16)); r.solid(Q, { side: T.DoubleSide, rough: 0.95, cast: false, name: "bibs" }); }

  // ── the benches, the pegs, everybody's name on a strip of tape ──
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) J.rbox(0.108, 0.034, B.z1 - B.z0, 0.008, s * (B.x - 0.12 + i * 0.12), B.top - 0.017, (B.z0 + B.z1) / 2, (_x, _y, z) => mix(wood, "#6b4d30", 0.25 + 0.25 * Math.sin(z * 5 + i * 2 + s)));
    for (let z = B.z0 + 0.12; z < B.z1; z += 1.07) { J.box(0.34, 0.035, 0.05, s * B.x, B.top - 0.052, z, "#40474b"); J.box(0.05, B.top - 0.06, 0.05, s * (B.x - 0.13), (B.top - 0.06) / 2, z, "#40474b"); J.box(0.3, 0.03, 0.03, s * (B.x + 0.02), 0.14, z, "#40474b"); }
    J.box(0.026, 0.13, 4.6, s * 1.836, D.peg.y, -0.92, wood); J.box(0.3, 0.026, 4.6, s * 1.7, 2.04, -0.92, tone(wood, -0.08)); for (let z = -3; z < 1.4; z += 1.45) J.box(0.24, 0.16, 0.024, s * 1.73, 1.95, z, "#40474b");
    for (let i = 0; i < 8; i++) { const [x, y, z] = pegAt(i, s); M.tube([[x, y - 0.01, z], [x - s * 0.05, y - 0.02, z], [x - s * 0.085, y + 0.025, z]], 0.008, "#a9aeb2", 6, 5); }
  }
  // the names, the sheet, the board, the notices: one picture
  const S = 1024, art = r.tex(paint(S, S, (g) => {
    rect(g, "#e9e7dc", 0, 0, S, S); const q = rng(2);
    // names: 16 strips, 4 across
    NAMES.forEach((n, i) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 44, mine = n === "ROOK"; rect(g, mine ? "#ece6cf" : "#26282c", x, y, 256, 44); if (mine) { for (let k = 0; k < 9; k++) rect(g, "rgba(120,110,80,0.16)", x, y + q.next() * 44, 256, 1.4); hand(g, "ROOK 39", x + 34, y + 34, { size: 25, colour: "#1f3f8f", width: 3.6 } as never); } else { g.fillStyle = "#e9e4d4"; g.font = `800 27px ${SANS}`; g.textAlign = "center"; g.fillText(n, x + 128, y + 32); } });
    // the board: 1024 × 614 from y 176
    const y0 = 180; rect(g, "#edeee9", 0, y0, S, 614); for (let i = 0; i < 16; i++) rect(g, "rgba(90,110,120,0.05)", q.next() * 900, y0 + q.next() * 560, 60 + q.next() * 160, 12 + q.next() * 26);
    g.strokeStyle = "#2f7a4a"; g.lineWidth = 6; g.strokeRect(46, y0 + 60, 560, 490); g.beginPath(); g.moveTo(46, y0 + 305); g.lineTo(606, y0 + 305); g.stroke(); g.beginPath(); g.arc(326, y0 + 305, 62, 0, 7); g.stroke(); for (const y of [y0 + 60, y0 + 462]) g.strokeRect(196, y, 260, 88);
    for (const [x, y, c] of [[326, 512, 1], [120, 440, 1], [250, 452, 1], [400, 452, 1], [530, 440, 1], [180, 350, 1], [326, 372, 1], [470, 350, 1], [140, 210, 1], [326, 170, 1], [510, 214, 1], [326, 100, 0], [250, 150, 0], [404, 152, 0], [200, 262, 0], [452, 262, 0]] as const) { disc(g, c ? amber : "#c23a36", x, y0 + y, 19); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 2; g.stroke(); }
    g.strokeStyle = "#1f3f8f"; g.lineWidth = 7; g.beginPath(); g.moveTo(148, y0 + 196); g.bezierCurveTo(200, y0 + 120, 250, y0 + 130, 296, y0 + 118); g.stroke(); g.beginPath(); g.moveTo(276, y0 + 100); g.lineTo(300, y0 + 118); g.lineTo(276, y0 + 134); g.stroke();
    const pen = { colour: "#1f3f8f", size: 40, width: 6 } as never, red = { colour: "#b5312c", size: 40, width: 6 } as never; hand(g, "CORNERS", 650, y0 + 96, red); hand(g, "STU = BIG LAD", 650, y0 + 160, pen); hand(g, "STAND NEAR", 650, y0 + 224, pen); hand(g, "HIM", 650, y0 + 284, pen); hand(g, "THROWS: LONG", 650, y0 + 384, pen); hand(g, "NO FOULS!", 650, y0 + 466, red); hand(g, "10 MIN. DRINK.", 650, y0 + 556, pen);
    // the team sheet (0, 800, 200 × 224), the notice, the clock, the note
    rect(g, "#f3f0e6", 0, 800, 200, 224); g.fillStyle = "#20242c"; g.font = `800 17px ${SANS}`; g.textAlign = "left"; g.fillText("KINGSMOOR CITY v STANMERE", 8, 822, 184); g.font = `600 14px ${SANS}`; ["1 Diallo", "2 Pryce", "3 Wren", "4 Sills", "5 Garrity", "6 Okoro", "7 Keane", "8 Martins", "9 CRANE", "10 Todd", "11 Bale-Smith"].forEach((n, i) => g.fillText(n, 12, 843 + i * 14)); g.font = `700 14px ${SANS}`; g.fillText("Subs", 112, 843); ["13 Lowe", "14 Finch", "16 Hobbs", "17 Adeyemi", "39 ROOK"].forEach((n, i) => { g.fillStyle = "#20242c"; g.fillText(n, 112, 860 + i * 16, 84); }); g.strokeStyle = "#1f3f8f"; g.lineWidth = 3; g.beginPath(); g.ellipse(146, 920, 43, 12, -0.06, 0, 6.6); g.stroke();
    rect(g, "#d9d4c4", 210, 800, 250, 130); rect(g, "#b5312c", 210, 800, 250, 34); g.fillStyle = "#fff"; g.font = `800 23px ${SANS}`; g.textAlign = "center"; g.fillText("NO BOOTS", 335, 826); g.fillStyle = "#23262c"; g.font = `800 27px ${SANS}`; g.fillText("IN THE", 335, 870); g.fillText("SHOWERS", 335, 904); hand(g, "that means you Stu", 236, 924, { colour: "#1f3f8f", size: 13, width: 2 } as never);
    disc(g, "#2a2c30", 560, 890, 88); disc(g, "#efede4", 560, 890, 78); g.strokeStyle = "#1c1d20"; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.lineWidth = i % 3 ? 4 : 8; g.beginPath(); g.moveTo(560 + Math.sin(a) * 60, 890 - Math.cos(a) * 60); g.lineTo(560 + Math.sin(a) * 71, 890 - Math.cos(a) * 71); g.stroke(); } const mt = match ? 53 : 52, hr = match ? 15 : 8; for (const [a, l, w] of [[((hr % 12) + mt / 60) / 12, 38, 9], [mt / 60, 60, 6]] as const) { g.lineWidth = w; g.beginPath(); g.moveTo(560, 890); g.lineTo(560 + Math.sin(a * 6.283) * l, 890 - Math.cos(a * 6.283) * l); g.stroke(); }
    rect(g, "#f3efe2", 670, 800, 100, 130); rect(g, "rgba(0,0,0,0.12)", 670, 862, 100, 4);
    // the skip's stencil
    rect(g, "#1f2226", 780, 800, 244, 130); g.fillStyle = "#e4a233"; g.font = `900 50px ${SANS}`; g.textAlign = "center"; g.fillText("K.C.F.C.", 902, 858); g.font = `800 29px ${SANS}`; g.fillText("BOOTS", 902, 902);
  }));
  const Q = r.parts(true), at = (part: [number, number, number, number], w: number, hh: number, p: P3, rot: P3 = [0, 0, 0], c = "#ffffff") => Q.add(r.cut(w, hh, part, S, S), c, { at: p, rot });
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const [x, y, z] = pegAt(i, s), n = i + (s > 0 ? 8 : 0); at([(n % 4) * 256, Math.floor(n / 4) * 44, 256, 44], 0.3, 0.052, [x - s * -0.021 - s * 0.042, y + 0.036, z], [0, -s * (Math.PI / 2), n === 6 ? 0.05 : 0]); }
  at([0, 180, 1024, 614], BD.w, BD.h, [BD.x, BD.y, z0 + 0.034]); J.in({ at: [BD.x, BD.y, z0] }, () => { frame(J, BD.w, BD.h, 0.035, 0.05, "#a4a9ab"); J.box(BD.w, 0.02, 0.07, 0, -BD.h / 2 - 0.03, 0.06, "#8f9496"); for (const [x, c] of [[-0.5, "#b5312c"], [-0.3, "#1f3f8f"], [0.1, "#222"]] as const) J.cyl(0.008, 0.008, 0.12, x, -BD.h / 2 - 0.012, 0.065, c, 6, [0, 0, Math.PI / 2]); });
  at([210, 800, 250, 130], 0.36, 0.19, [-0.6, 1.72, z0 + 0.012]); at([472, 802, 176, 176], 0.3, 0.3, [1.6, 2.32, z0 + 0.03]);

  // ── the far end: the shower room through its doorway, a light left on, steam, somebody's towel ──
  { const F = r.parts(true), tiles = r.tex(paint(128, 128, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { rect(g, ["#c3d0cc", "#b9c8c4", "#ccd7d2"][(i * 2 + j) % 3], i * 32, j * 32, 32, 32); } g.strokeStyle = "rgba(70,84,82,0.55)"; g.lineWidth = 2; for (let v = 0; v <= 128; v += 32) { g.strokeRect(v, -2, 128, 140); g.strokeRect(-2, v, 140, 128); } specks(g, 128, 128, 90, ["rgba(60,70,60,0.2)"], 2, 4); }), [1, 1]), k = 2;
    const zb = z0 - 1.9, xa = -2.5, xb = -0.4; F.add(r.sheetGeo(xb - xa, 2.5, k), "#ffe9c4", { at: [(xa + xb) / 2, 1.25, zb] }); F.add(r.sheetGeo(1.9, 2.5, k), "#cdbf9f", { at: [xa, 1.25, z0 - 0.95], rot: [0, Math.PI / 2, 0] }); F.add(r.sheetGeo(1.9, 2.5, k), "#c4b797", { at: [xb, 1.25, z0 - 0.95], rot: [0, -Math.PI / 2, 0] }); F.add(r.sheetGeo(xb - xa, 1.9, k), "#8d938a", { at: [(xa + xb) / 2, 0.002, z0 - 0.95], rot: [-Math.PI / 2, 0, 0] }); F.add(r.sheetGeo(xb - xa, 1.9, k), "#b5a88a", { at: [(xa + xb) / 2, 2.5, z0 - 0.95], rot: [Math.PI / 2, 0, 0] }); r.flat(F, { map: tiles, name: "showers" });
    J.in({ at: [(SH[0] + SH[1]) / 2, SH[3] / 2, z0] }, () => frame(J, SH[1] - SH[0], SH[3], 0.06, 0.03, "#8c9698")); for (const x of [-1.9, -1.35, -0.85]) { M.tube([[x, 2.2, zb + 0.02], [x, 2.2, zb + 0.16], [x, 2.12, zb + 0.24]], 0.012, "#b7bdc0", 8, 6); M.cyl(0.02, 0.05, 0.05, x, 2.09, zb + 0.25, "#c5cacc", 10, [0.5, 0, 0]); M.cyl(0.012, 0.012, 1.05, x, 1.65, zb + 0.02, "#a8aeb1", 6); }
    P.add(surface(T, 6, 6, (u, v) => [-0.83 + 0.012 * Math.sin(u * 15), 1.72 - (1 - v) * 0.8, z0 - 0.35 + (u - 0.5) * 0.34]), "#d5cbb2"); r.steam([-1.25, 0.1, z0 - 0.9], 1.5, 2.3, () => r.acts.get("steam"), 0.09); }
  // the high window: grey, wired glass, the rain
  { const V = new View(r, "day", true); V.P.panel(2.1, 0.5, 0.52, 2.33, z0 - 0.4, "#aab8bf"); V.P.panel(0.5, 0.5, 1.25, 2.3, z0 - 0.39, "#7e8b8f"); V.done(); V.glass([0.52, 2.33, z0 - 0.05], 1.88, 0.34, 0, { steam: 0.6, drops: 60 }); J.in({ at: [0.52, 2.33, z0] }, () => { frame(J, 1.88, 0.34, 0.04, 0.03, "#8c9698"); for (const x of [-0.47, 0, 0.47]) J.box(0.026, 0.34, 0.05, x, 0, -0.02, "#8c9698"); }); }

  // ── what hangs on the pegs ──
  const G = { cols: 4, rows: 4 }, tops = r.tex(paint(512, 512, (g) => {
    const q = rng(31); NUMS.forEach((n, i) => {
      const x = (i % 4) * 128, y = Math.floor(i / 4) * 128, base = match ? amber : "#25272c", dk = match ? "#c97e12" : "#17181c", gr = g.createLinearGradient(x, 0, x + 128, 0); gr.addColorStop(0, dk); gr.addColorStop(0.3, base); gr.addColorStop(0.7, base); gr.addColorStop(1, dk); g.fillStyle = gr; g.fillRect(x, y, 128, 128);
      for (let k = 0; k < 7; k++) { const px = x + 8 + q.next() * 112, w = 4 + q.next() * 9; rect(g, k % 2 ? "rgba(20,14,6,0.14)" : "rgba(255,240,210,0.1)", px, y + 26, w, 102); }
      rect(g, match ? ink : amber, x, y + 121, 128, 4); if (!match) { rect(g, amber, x, y + 9, 128, 4); } g.fillStyle = match ? ink : "#e9e2cd"; g.font = `900 ${match ? 62 : 34}px ${SANS}`; g.textAlign = "center"; g.fillText(n, x + 64, y + (match ? 78 : 58));
    });
  }));
  { const K = r.parts(true); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const n = i + (s > 0 ? 8 : 0), [, y, z] = pegAt(i, s); if (!match && n !== D.peg.mine && [1, 9, 12, 15].includes(n)) continue; shirtOn(K, n, tone("#ffffff", -0.02 - R.next() * 0.1), { at: [s * 1.735, y - 0.02, z], rot: [0, -s * Math.PI / 2 + (R.next() - 0.5) * 0.14, 0] }, n * 1.9, G); } r.solid(K, { map: tops, side: T.DoubleSide, rough: 0.95, cast: false, name: "tops" }); }
  // coats and towels over some of them; bags, boots and shin pads under and over
  const cloth = (s: number, z: number, y: number, w: number, l: number, c: string, d = 0.12) => P.add(surface(T, 9, 6, (u, v) => { const a = (u - 0.5) * Math.PI, k = 1 - v, q = (0.35 + 0.65 * Math.min(1, k * 2.2)); return [s * (1.8 - Math.cos(a) * d * q - 0.008 * Math.sin(u * 20) * k), y - k * l, z - s * Math.sin(a) * w * 0.5 * q]; }), (_x, yy) => tone(c, -0.04 - (y - yy) * 0.18));
  if (!match) { cloth(-1, pegAt(1)[2], 1.66, 0.42, 0.86, "#3c4a5c"); cloth(1, pegAt(1, 1)[2], 1.66, 0.4, 0.8, "#54604a"); cloth(1, pegAt(4, 1)[2], 1.66, 0.4, 0.9, "#6b4a33"); cloth(1, pegAt(7, 1)[2], 1.66, 0.44, 0.92, "#31343c"); }
  cloth(1, pegAt(2, 1)[2] + 0.2, 1.64, 0.24, 0.6, "#d8d3c4", 0.07); cloth(-1, pegAt(3)[2] + 0.2, 1.64, 0.24, 0.62, "#b9c3c6", 0.07);
  const holdall = (x: number, y: number, z: number, yaw: number, c: string, k = 1) => P.in({ at: [x, y, z], rot: [0, yaw, 0], scale: k }, () => { P.add(loft(T, [-0.27, -0.24, 0, 0.24, 0.27].map((q, j) => Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, m = j === 0 || j === 4 ? 0.6 : 1; return [q, 0.13 + Math.sin(a) * 0.13 * m, -Math.cos(a) * 0.14 * m] as P3; }))), (_x, yy) => tone(c, yy * 0.5 - 0.12)); for (const s of [-1, 1]) P.tube([[-0.12, 0.2, s * 0.09], [-0.1, 0.31, s * 0.05], [0.1, 0.31, s * 0.05], [0.12, 0.2, s * 0.09]], 0.009, amber, 10, 4); P.box(0.4, 0.008, 0.012, 0, 0.262, 0, "#8d9296"); });
  holdall(-1.5, 0.0, 0.42, 1.5, "#2a2d33"); holdall(1.52, 0, -0.2, 1.62, "#26282d"); holdall(1.5, 0, -2.35, 1.4, "#2f3b52", 0.95); holdall(-1.52, 0, -1.5, 1.7, "#26282d", 0.95); holdall(-1.62, 2.055, -2.3, 1.55, "#2a2d33", 0.8); holdall(1.64, 2.055, 0.7, 1.55, "#5b2a2c", 0.8);
  const C1 = ["#d9d4c4", "#c4372f", "#2a2c30", "#cfd83e", "#2f6fb0", "#e8892a", "#e9e7e1"]; for (const [s, z, c] of [[-1, 0.0, 2], [-1, -0.55, 6], [-1, -1.95, 1], [1, 0.72, 4], [1, 0.3, 6], [1, -0.9, 2], [1, -1.6, 5], [1, -2.9, 3]] as const) for (const d of [0, 0.1]) smallBoot(P, C1[c], "#1f2023", { at: [s * (1.34 + (d ? 0.02 : 0)), 0.0, z + d], rot: [0, -s * (1.45 + d * 2), 0] });
  for (const [s, z, c] of [[-1, -0.6, "#8d6a44"], [-1, 0.55, "#40566b"], [1, -1.2, "#8d6a44"], [1, -0.55, "#5b5f58"]] as const) P.rbox(0.24, 0.13, 0.34, 0.01, s * 1.68, 2.12, z, c); P.ball(0.108, -1.66, 2.165, 0.98, "#e2dfd4", 14);
  // Ellis's two shin pads, side by side, dead straight
  for (const d of [0, 0.11]) P.rbox(0.19, 0.012, 0.085, 0.005, -1.44, B.top + 0.008, -0.02 + d, "#e9e7e1");

  // ── the couch: strapping, scissors, a sponge, Vic's bucket ──
  const C = D.couch; P.rbox(C.w, 0.075, C.d, 0.03, C.x, C.top - 0.037, C.z, "#3d5f74", undefined, [0.75, 1], 2); P.rbox(C.w - 0.08, 0.06, 0.4, 0.025, C.x, C.top + 0.1, C.z - C.d / 2 + 0.2, "#3d5f74", [0.42, 0, 0], undefined, 2); for (const x of [-1, 1]) for (const z of [-1, 1]) M.cyl(0.018, 0.018, C.top - 0.07, C.x + x * (C.w / 2 - 0.05), (C.top - 0.07) / 2, C.z + z * (C.d / 2 - 0.1), "#aeb3b6", 8); for (const x of [-1, 1]) M.cyl(0.012, 0.012, C.d - 0.2, C.x + x * (C.w / 2 - 0.05), 0.2, C.z, "#9aa0a3", 6, [Math.PI / 2, 0, 0]);
  { const y = C.top + 0.002, zz = C.z + 0.5; for (const [x, z, c, n] of [[-0.18, 0.12, "#e6e0cf", 2], [-0.08, 0.14, "#d9b48a", 1], [-0.17, 0.0, "#c94a3f", 1]] as const) for (let i = 0; i < n; i++) { P.cyl(0.036, 0.036, 0.036, C.x + x, y + 0.019 + i * 0.037, zz + z, c, 12); P.cyl(0.02, 0.02, 0.002, C.x + x, y + 0.0385 + i * 0.037, zz + z, "#6d5b45", 8); } P.cyl(0.032, 0.034, 0.17, C.x + 0.02, y + 0.085, zz + 0.05, "#dfe7e6", 12); P.cyl(0.014, 0.02, 0.05, C.x + 0.02, y + 0.19, zz + 0.05, "#c4372f", 10); P.rbox(0.12, 0.05, 0.08, 0.02, C.x - 0.05, y + 0.025, zz - 0.18, "#d8b04a"); P.rbox(0.3, 0.05, 0.22, 0.02, C.x + 0.06, y + 0.025, C.z - 0.1, "#ddd8ca", [0, 0.2, 0]); r.under(C.x - 0.1, zz + 0.08, 0.34, 0.3, 0.8, y + 0.002); }
  if (match) { const bx = C.x + 0.16, bz = C.z + 0.56, y = C.top; P.cyl(0.13, 0.1, 0.22, bx, y + 0.11, bz, "#3b4a55", 16); M.tube([[bx - 0.13, y + 0.2, bz], [bx - 0.1, y + 0.3, bz + 0.05], [bx + 0.1, y + 0.3, bz + 0.05], [bx + 0.13, y + 0.2, bz]], 0.005, "#b7bdc0", 12, 5); for (let i = 0; i < 7; i++) P.rbox(0.07, 0.145, 0.009, 0.004, bx - 0.05 + (i % 4) * 0.034, y + 0.19, bz - 0.04 + (i % 3) * 0.035, ["#17181b", "#e6e4de", "#34507a", "#17181b"][i % 4], [0.2 * Math.sin(i * 3), i, 0.24 * Math.cos(i * 2)]); }

  // ── near you: the skip with everybody's spare boots, a net of balls over your head ──
  const K = D.skip; P.in({ at: [K.x, 0, K.z], rot: [0, -0.1, 0] }, () => {
    const w = K.w / 2, d = K.d / 2, wk = (x: number, y: number, z: number) => mix("#8a6539", "#5d4021", 0.5 + 0.5 * Math.sin(y * 190) * Math.cos((x + z) * 60)); for (const s of [-1, 1]) { P.add(new T.BoxGeometry(K.w, K.h, 0.035, 14, 11, 1), wk, { at: [0, K.h / 2, s * d] }); P.add(new T.BoxGeometry(0.035, K.h, K.d, 1, 11, 10), wk, { at: [s * w, K.h / 2, 0] }); P.cyl(0.026, 0.026, K.w + 0.05, 0, K.h, s * d, "#7a5730", 7, [0, 0, Math.PI / 2]); P.cyl(0.026, 0.026, K.d + 0.03, s * w, K.h, 0, "#7a5730", 7, [Math.PI / 2, 0, 0]); }
    P.box(K.w - 0.05, 0.02, K.d - 0.05, 0, K.h * 0.6, 0, "#1c1511"); const q = rng(8); for (let i = 0; i < 26; i++) smallBoot(P, ["#2a2c30", "#d9d4c4", "#c4372f", "#2a2c30", "#2f6fb0", "#cfd83e", "#6d4c30", "#e8892a"][i % 8], i % 3 ? "#1f2023" : "#cfcabb", { at: [-w + 0.13 + q.next() * (K.w - 0.26), K.h - 0.16 + (i / 26) * 0.17 + (i > 17 ? 0.02 : 0), -d + 0.12 + q.next() * (K.d - 0.24)], rot: [(q.next() - 0.5) * 1.7, q.next() * 6.3, (q.next() - 0.5) * 2.2] });
  });
  Q.add(r.cut(0.44, 0.234, [780, 800, 244, 130], S, S), "#ffffff", { at: [K.x, 0.33, K.z + K.d / 2 + 0.026], rot: [0, -0.1, 0] }); Q.add(r.cut(0.38, 0.2, [780, 800, 244, 130], S, S), "#dddddd", { at: [K.x - K.w / 2 - 0.022, 0.34, K.z + 0.04], rot: [0, -Math.PI / 2 - 0.1, 0] });
  { const N = r.parts(), nx = 0.27, nz = 1.36, ny = h - 0.5, q = rng(4), b: P3[] = [[0, -0.2, 0], [0.13, -0.03, 0.07], [-0.13, -0.04, 0.06], [0.02, -0.02, -0.14], [0.1, 0.15, -0.03], [-0.09, 0.16, 0.05], [0.0, 0.3, 0.0]]; b.forEach((p, i) => N.add(new T.IcosahedronGeometry(0.108, 2), (x, y, z) => { const f = Math.max(...[[0, 1, 0], [0.89, 0.45, 0], [0.28, 0.45, 0.85], [-0.72, 0.45, 0.53], [-0.72, 0.45, -0.53], [0.28, 0.45, -0.85]].map(([a, bb, c]) => Math.abs(a * x + bb * y + c * z) / 0.108)); return f > 0.93 ? (i % 3 === 1 ? "#a0522a" : "#2a2c31") : tone("#dcd8cb", -0.05 - 0.12 * (0.5 - y * 4) * (i % 2)); }, { at: p, rot: [q.next() * 6, q.next() * 6, 0] }));
    for (let k = 0; k < 10; k++) for (const s of [-1, 1]) N.tube(Array.from({ length: 9 }, (_, j) => { const v = j / 8, a = (k / 10) * 6.283 + s * v * 2.2, w = 0.02 + 0.235 * Math.pow(Math.sin(Math.min(1, 0.04 + v * 0.98) * Math.PI), 0.62); return [Math.cos(a) * w, -0.32 + v * 0.8, Math.sin(a) * w] as P3; }), 0.0034, "#39424a", 16, 3); N.cyl(0.006, 0.006, 0.12, 0, 0.5, 0, "#39424a", 5); const me = r.solid(N, { rough: 0.7, cast: false, name: "a net of balls" }); me.position.set(nx, ny, nz); r.on((t) => { me.rotation.z = 0.025 * Math.sin(t * 0.9); me.rotation.x = 0.02 * Math.sin(t * 0.7 + 1); }); }

  // ── the door behind you (seen only from inside) with the team on it, and a note on your peg ──
  { const X = D.door.x, F = z1 - 0.004, back: P3 = [0, Math.PI, 0]; J.panel(D.door.w + 0.16, D.door.h + 0.08, X, (D.door.h + 0.08) / 2, F, "#8c9698", back); J.panel(D.door.w, D.door.h, X, D.door.h / 2, F - 0.006, "#4d6268", back); J.panel(0.2, 0.52, X + 0.2, 1.42, F - 0.01, "#aebabd", back); J.panel(D.door.w - 0.02, 0.24, X, 0.13, F - 0.01, "#a9aeb0", back); J.panel(0.07, 0.2, X - 0.33, 1.05, F - 0.012, "#c3c7c9", back);
    const sh = new T.Group(), Z = r.parts(true); Z.add(r.cut(0.3, 0.336, [0, 800, 200, 224], S, S), "#ffffff", { rot: back }); r.solid(Z, { map: art, side: T.DoubleSide, rough: 0.9, name: "team sheet", parent: sh, cast: false }); r.G.add(sh);
    r.on(() => { const k = 1 - r.acts.get("sheet"); sh.position.set(X - 0.08 + 0.2 * Math.sin(k * 5), 1.5 - 1.488 * k * (0.4 + 0.6 * k), F - 0.016 - 0.62 * k); sh.rotation.set(-1.56 * Math.min(1, k * 1.15), 0.5 * k, 0.55 * Math.sin(k * 6.3) * (1 - k)); });
    const note = r.parts(true), [px, py, pz] = pegAt(D.peg.mine); note.add(r.cut(0.105, 0.075, [670, 800, 100, 130], S, S), "#ffffff", { at: [px + 0.2, py - 0.05, pz + 0.02], rot: [0, Math.PI / 2, 0.06] }); const me = r.solid(note, { map: art, side: T.DoubleSide, rough: 0.9, name: "a note", cast: false }); r.on(() => { me.visible = r.acts.get("note") > 0.5; }); }

  r.solid(Q, { map: art, rough: 0.85, cast: false, name: "names and notices" });

  // ── the floor: mud off forty studs, wet feet from the showers, tape, and on match days half a banana ──
  r.marks(x0, x1, z0, z1, (m) => {
    m.blob(0, -0.2, 0.75, 3.0, "196,204,204", 0.2); for (let i = 0; i < 13; i++) m.blob(-1 + m.R.next() * 2, -3.3 + m.R.next() * 5.8, 0.12 + m.R.next() * 0.3, 0.1 + m.R.next() * 0.24, "74,54,34", 0.24 + m.R.next() * 0.2, m.R.next() * 3); m.blob(-1.05, -3.1, 0.5, 0.6, "30,42,48", 0.42); m.blob(-0.7, -2.4, 0.24, 0.4, "30,42,48", 0.3);
    for (const [x, z, a, b] of [[-0.62, 0.62, 0.24, 0.14], [0.28, 0.1, 0.17, 0.1], [-0.4, -1.2, 0.2, 0.12]]) { m.blob(x, z, a * 1.2, b * 1.3, "24,32,38", 0.5); m.blob(x + 0.05, z - 0.02, a * 0.6, b * 0.4, "226,236,236", 0.35); }
    m.crumbs(-0.75, 0.1, 0.5, 1.6, 170, ["#4f3a25", "#6a4f33", "#3f2e1d"], 0.017); m.crumbs(0.8, 0.0, 0.4, 1.6, 130, ["#4f3a25", "#6a4f33", "#5b7036"], 0.016); m.scuffs(0, 0.4, 1, 2, 60, "rgba(30,32,34,0.3)");
  });
  // (a stud leaves a plug of mud with the grass still on it)
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * (0.35 + R.next() * 0.8), z = -2.8 + R.next() * 4.6; P.add(new T.IcosahedronGeometry(0.011 + R.next() * 0.013, 0), i % 5 === 0 ? "#59702f" : i % 2 ? "#553d26" : "#463220", { at: [x, 0.008, z], scale: [1.5, 0.6, 1.2], rot: [0, R.next() * 6, 0] }); }
  r.steps([[-1.15, -3.3], [-0.55, -2.3], [-0.35, -0.7], [-0.75, 0.35]], "#26333a", 0.6, 0.06); r.steps([[-0.7, 2.4], [-0.35, 1.2], [-0.62, 0.3]], "#4a3521", 0.75, 0.05); r.steps([[0.1, 1.9], [0.32, 0.4], [0.8, -0.5]], "#4a3521", 0.6, 0.05);
  for (const [x, z, yaw, w] of [[-0.18, 0.95, 20, 0.5], [0.42, 0.72, 100, 0.4], [-0.75, -0.55, 60, 0.42]]) r.mark("wear", x, z, w, w * 0.8, yaw, "#c7cccb", 0.5); r.mark("drops", -0.35, 1.45, 0.5, 0.4, 10, "#25313a", 0.7); r.mark("drops", 0.1, -2.6, 0.5, 0.5, 70, "#25313a", 0.6); r.mark("streak", 0.02, 0.62, 0.42, 1.7, 0, "#e8efec", 0.3); r.mark("streak", 0.02, -1.9, 0.36, 1.5, 0, "#e8efec", 0.26);
  J.box(0.3, 0.006, 0.3, -0.05, 0.004, -0.55, "#4d5456"); for (let i = 0; i < 5; i++) J.box(0.24, 0.004, 0.02, -0.05, 0.0085, -0.65 + i * 0.05, "#23282a");
  for (const [x, z, a, c] of [[0.36, 1.35, 0.5, "#e6e0cf"], [-0.55, 1.05, 2, "#e6e0cf"], [0.5, -0.2, 1.1, "#d9b48a"]] as const) P.tube([[x, 0.012, z], [x + 0.05 * Math.cos(a), 0.03, z + 0.05 * Math.sin(a)], [x + 0.1, 0.012, z + 0.03], [x + 0.14 * Math.cos(a), 0.02, z + 0.09]], 0.009, c, 10, 4);
  P.add(surface(T, 8, 6, (u, v) => [-0.15 + (u - 0.5) * 0.4 + 0.03 * Math.sin(v * 9), 0.012 + 0.028 * Math.abs(Math.sin(u * 8 + v * 3)), -2.35 + (v - 0.5) * 0.3 + 0.03 * Math.sin(u * 7)]), "#d5cbb2");
  if (match) {
    // half a banana, its skin half down
    P.in({ at: [-0.32, 0.02, 0.72], rot: [0, 0.7, 0] }, () => { P.tube([[-0.055, 0.004, 0], [0, 0.004, 0.017], [0.05, 0.004, 0.012]], 0.0165, "#efe2b4", 10, 7); P.tube([[-0.05, 0.002, 0.001], [-0.1, 0.004, -0.018], [-0.135, 0.008, -0.05]], 0.018, "#e3b936", 8, 7); for (const [a, b] of [[0.6, 0.05], [2.4, -0.02], [-0.7, 0.03]]) P.tube([[-0.05, 0.004, 0], [-0.03, -0.004, 0.04 * Math.sin(a)], [0.01 + b, -0.01, 0.075 * Math.sin(a)]], 0.008, "#d9a92c", 6, 4); P.ball(0.011, -0.138, 0.01, -0.053, "#4a3a1c", 6); }); r.under(-0.34, 0.72, 0.24, 0.14, 0.9);
    for (const [x, z, y, rz] of [[-1.12, 0.05, 0, 0], [1.05, -0.35, 0, 0], [0.12, 0.2, 0.034, 1.57], [1.42, -1.42, B.top, 0], [-1.45, -1.25, B.top, 0]]) { P.cyl(0.031, 0.033, 0.18, x, y + (rz ? 0 : 0.09), z, "#cfdfe4", 10, [rz, 0.6, 0]); if (!rz) P.cyl(0.013, 0.02, 0.045, x, y + 0.2, z, "#c4372f", 8); }
  }
  for (const s of [-1, 1]) r.under(s * B.x, (B.z0 + B.z1) / 2, 0.5, B.z1 - B.z0 + 0.1, 0.7); r.under(C.x, C.z, 0.7, 1.6, 0.8); r.under(K.x, K.z, 1.05, 0.84, 1);

  // ── the others ──
  const skins = ["#8a5a3a", "#d9a27c", "#c98f68", "#6b432b", "#e0ae8a"], lad = (i: number, x: Partial<Extra> & Pick<Extra, "at" | "yaw" | "pose">): Extra => ({ sit: B.top, h: 1.76 + (i % 3) * 0.05, skin: skins[i % 5], hair: (["short", "curly", "short", "bald", "short"] as const).map((c, k) => [c, ["#17120f", "#5a3a20", "#2b1b12", "#1b1512", "#a07a45"][k]] as Extra["hair"])[i % 5], top: match ? ["kit", amber, ink] : ["track", "#25272c", amber], legs: match ? ink : "#25272c", shorts: match, socks: amber, shoes: match ? C1[(i * 2) % 7] : "#e4e1d8", ...x });
  const all: Extra[] = [
    lad(0, { at: [B.x - 0.05, 0, -1.95], yaw: -90, pose: "elbows", down: 0.1, lively: 0.4 }), lad(1, { at: [-B.x + 0.05, 0, -1.62], yaw: 90, pose: "bottle", to: "drink", holds: "bottle", every: 11 }),
    lad(2, { at: [-B.x + 0.05, 0, -3.0], yaw: 90, pose: "elbows" }),
    lad(3, { at: [B.x - 0.05, 0, -2.72], yaw: -90, pose: match ? "bottle" : "laces", to: match ? "drink" : undefined, holds: match ? "bottle" : undefined, every: 14 }), lad(4, { at: [-0.62, 0, -3.25], yaw: 60, sit: undefined, pose: "hips", lively: 0.7 }),
  ];
  if (lads > 0) new Extras(r, all.slice(0, lads));

  r.solid(J, { rough: 0.65, name: "benches" }); r.solid(P, { rough: 0.85, side: T.DoubleSide, name: "things" }); r.solid(M, { rough: 0.35, metal: 0.5, name: "metal" });
  return r.done();
}
