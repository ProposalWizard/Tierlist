/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * YOUR STREET, TO THE GARDEN'S STANDARD (driving 1a, 30 Dec 2026; Harry: "the streets/houses don't look like the new 3d").
 *
 * It is made of what the garden is made of: its bricks, slates, windows (curtains, plants, somebody in), its flowers
 * and grass, its light (garden3d/recPaint.ts, recTown.ts, recLook.ts; cutscene/storyOutKit.ts). Nothing here is
 * downloaded: every picture is painted when the drive opens.
 *
 * Six sorts of front, never the same one next door or opposite: a terrace of three, bay-fronted semis, 1930s semis,
 * a double-fronted villa, a painted cottage, and one corner shop. Sizes are real ones (STREET_SIZES, checked in
 * tests/star/street.mts against a 1.8 m man).
 *
 * Draws: brick, slate, painted things (the drive's own plain props go in with them), what grows, and ONE sheet lying
 * on the ground with the sun's shadows, patched tarmac, manholes and puddles in it.
 */
import { Bag, brickTile, mixHex, paintMat, rand, slateTile, tex, tone, litBank, type P3, type Paint, type PieceOpts } from "../cutscene/storyOutKit";
import { cell, grow, growPicture, townPicture, type CellName, type GrowName } from "../garden3d/recPaint";
import { PaintBag } from "../garden3d/recTown";
import { recLook } from "../garden3d/recLook";
import { offsetAt, ROAD_HALF, at, type Route } from "./route";
import { boxSolid, type Solid } from "./walkGround";
import type { UpkeepStep } from "./upkeep";

/** Metres. A brick is 0.225 x 0.075 with its mortar; a man is 1.8. */
export const STREET_SIZES = { brick: [0.225, 0.075], door: [0.95, 2.1], window: [1.1, 1.4], bay: 1.55, sill: 0.85, eaves: 5.3, ridge: 7.8, wall: 0.85, kerb: 0.12 } as const;

/** The sun over the street: the garden's own summer day, low, from behind your left shoulder as you pull away. */
export const STREET_LIGHT = (() => { const L = recLook(8, "sun", "day"); return { sun: "#ffbb6e", sunI: 5, hemi: ["#bcbfe8", "#80684c", 0.86] as [string, string, number], exposure: 0.98, env: 0.26, dir: [0.55, 0.55, -0.63] as P3, grass: L.grass }; })();

/** How far the front walls stand from the pavement (metres), and half a house's depth. */
export const FRONT_GARDEN = 3.6, HALF_DEEP = 3.75;
/** Off the middle of the road: a house's middle. */
export const HOUSE_OFF = ROAD_HALF + 2.2 + FRONT_GARDEN + HALF_DEEP;
/** A neighbour's car stands beside the house on its drive: along the lot (in the house's own frame), out from its front. */
export const CAR_AT = { x: 4.55, z: 0.75 };

export type FrontKind = "terrace" | "bays" | "thirties" | "villa" | "cottage" | "shop" | "hall";
const ORDER: FrontKind[] = ["bays", "cottage", "terrace", "villa", "thirties"];
const WIDTH: Record<FrontKind, number> = { terrace: 12.3, bays: 10.6, thirties: 10.8, villa: 9.2, cottage: 9, shop: 10, hall: 12 };
/** Which front stands on the i-th lot of a side (+1 left, −1 right). `car`: a car stands on its drive, so no bay in the way. */
export function frontAt(i: number, side: number, o: { mine?: boolean; car?: boolean; shop?: boolean } = {}): FrontKind {
  if (o.shop) return "shop";
  if (o.mine) return "villa";
  const k = ORDER[(i * 2 + (side > 0 ? 3 : 0)) % ORDER.length];
  if (o.car) return side > 0 ? "villa" : "cottage"; // the narrow ones: the drive runs beside them
  return k;
}

export interface Lot { i: number; s: number; side: number; x: number; z: number; ry: number; kind: FrontKind; mine?: boolean; car?: boolean; /** a shop of the high street (SHOPS); none: the corner shop */ shop?: number; /** a hall, a shed, a church (kind "hall"): the map's own sizes */ hall?: { hx: number; hz: number; levels: number; use: number }; /** a shop's end walls that can be seen: 1 left, 2 right */ ends?: number; /** not a building: a stretch of the lane's verge (8 m), the roundabout's island (its radius) */ plot?: "verge" | "island"; r?: number }
export interface StreetOptions {
  R: Route; lots: Lot[]; from: number; to: number; seed: number; step: UpkeepStep; low: boolean; aniso: number;
  /** Your club's colours: your front door and the flag. */
  kit?: { shirt: string; trim: string };
  boarded: number; toLet: number;
  /** A side street comes in here. */
  mouth: (x: number, z: number, r: number) => boolean;
  /** Lamp posts (their shadows lie on the ground): along the road, off it. */
  lamps: [number, number][];
  /** A model for the town (./town.ts): made once, stood all over it. It has a back, a back fence, and no sheet of its own. */
  model?: boolean;
}
export interface Street {
  /** Plain painted things of the drive go in here too: one draw. */
  paint: PaintBag;
  /** A hedge of the lane (its corners laid out in 1.1 m tiles), in the same draw as the bricks. */
  leaves: (geo: any, tint: string) => void;
  solids: Solid[];
  /** Trees to plant (x, z, height), for the drive's own card trees. */
  trees: number[];
  /** Paths, drives and the shop's forecourt, in the pavement's draw: positions and normals. */
  paving: { pos: number[]; nrm: number[] };
  /** Triangles so far: what tiles, painted things, plants. */
  tris: () => [number, number, number];
  finish: (scene: any) => void;
  /** After `finish`: what the tiles, the painted things and the plants are drawn with (the town borrows them). */
  mats: () => { built: any; paint: any; green: any; sign: (map: any) => any };
  /** A model's own points: tiles, paint, plants, shop signs; and how far the house goes, and its garden, in each (index counts). */
  model: () => { bags: { pos: number[]; nor: number[]; col: number[]; lit: number[]; uv: number[]; ix: number[] }[]; house: number[]; garden: number[] };
  dispose: () => void;
}

// ═════════════════════════════════ the picture: the garden's, with the street's own doors and shop in place of the washing ═════════════════════════════════

const DOORS = ["#1f3f6e", "#7c2230", "#1f5a41", "#23262b", "#d39a26", "#2f8a94", "#b8476a"];
const at1024 = (x: number, y: number, w: number, h: number): [number, number, number, number] => [(x + 1.5) / 1024, 1 - (y + h - 1.5) / 1024, (x + w - 1.5) / 1024, 1 - (y + 1.5) / 1024];
const CELLS = {
  door: (k: number) => at1024((k % 8) * 110, 420, 110, 220),
  sign: at1024(0, 648, 560, 72), glassA: at1024(0, 730, 230, 200), glassB: at1024(236, 730, 230, 200), garage: at1024(472, 730, 220, 200), toLet: at1024(0, 938, 120, 84), awning: at1024(130, 938, 330, 84), board: at1024(630, 652, 60, 70),
};

function streetPicture(kit: { shirt: string; trim: string }): HTMLCanvasElement {
  const c = townPicture({ ...kit, number: 9 }), g = c.getContext("2d")!, r = rand(17);
  g.clearRect(0, 418, 880, 230); g.clearRect(0, 646, 702, 378);
  // ── front doors: a white frame, a light over, four panels, a letterbox, a knocker ──
  [...DOORS, kit.shirt].forEach((col, k) => {
    const x = k * 110, y = 420; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 110, 220); g.clip();
    g.fillStyle = "#efebe0"; g.fillRect(0, 0, 110, 220); g.fillStyle = "rgba(60,50,40,0.35)"; g.fillRect(9, 7, 92, 213);
    const sky = g.createLinearGradient(0, 8, 40, 48); sky.addColorStop(0, k % 3 === 0 ? "#fff0c4" : "#b9cbd2"); sky.addColorStop(1, k % 3 === 0 ? "#eab066" : "#3c4a52"); g.fillStyle = sky; g.fillRect(12, 10, 86, 34);
    g.fillStyle = "#efebe0"; g.fillRect(53, 10, 4, 34); g.fillRect(9, 44, 92, 7);
    g.fillStyle = col; g.fillRect(12, 52, 86, 168);
    const l = g.createLinearGradient(12, 0, 98, 0); l.addColorStop(0, "rgba(255,255,255,0.16)"); l.addColorStop(1, "rgba(0,0,0,0.16)"); g.fillStyle = l; g.fillRect(12, 52, 86, 168);
    const glass = k % 2 === 1;
    for (const [px, py, h] of [[20, 62, 62], [58, 62, 62], [20, 148, 60], [58, 148, 60]]) {
      if (glass && py < 100) { const q = g.createLinearGradient(px, py, px + 20, py + h); q.addColorStop(0, "#a9bcc4"); q.addColorStop(1, "#2f3c44"); g.fillStyle = q; g.fillRect(px, py, 32, h); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 2; g.strokeRect(px, py, 32, h); continue; }
      g.fillStyle = "rgba(0,0,0,0.26)"; g.fillRect(px, py, 32, h); g.fillStyle = "rgba(255,255,255,0.13)"; g.fillRect(px + 3, py + 4, 29, h - 4); g.fillStyle = col; g.fillRect(px + 4, py + 5, 25, h - 9);
    }
    g.fillStyle = "#e0b64e"; g.fillRect(38, 131, 34, 8); g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(41, 134, 28, 2); g.fillStyle = "#e0b64e"; g.beginPath(); g.arc(88, 134, 4, 0, 7); g.fill(); g.fillRect(53, 92, 5, 14);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(12, 52, 86, 4); g.restore();
  });
  // ── the corner shop: its board, two windows full of things, the awning ──
  g.fillStyle = "#1f4a38"; g.fillRect(0, 648, 560, 72); g.strokeStyle = "#e2bd62"; g.lineWidth = 3; g.strokeRect(7, 655, 546, 58);
  g.fillStyle = "#f6e3b0"; g.font = "bold 42px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("THE CORNER SHOP", 280, 686, 500);
  for (const k of [0, 1]) {
    const x = k * 236, y = 730; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 230, 200); g.clip();
    const l = g.createRadialGradient(115, 50, 8, 115, 90, 170); l.addColorStop(0, "#fff1c8"); l.addColorStop(0.5, "#f3bd6c"); l.addColorStop(1, "#8a5228"); g.fillStyle = l; g.fillRect(0, 0, 230, 200);
    const COL = ["#d8402e", "#2f66b8", "#f0c84a", "#3f9a5a", "#e58a4a", "#f1ece0", "#86509a"];
    for (let s = 0; s < 3; s++) { const sy = 74 + s * 40; g.fillStyle = "#6b4126"; g.fillRect(8, sy, 214, 5); for (let q = 0, px = 12; px < 214; q++) { const w = 8 + r() * 11, h = 13 + r() * 17; g.fillStyle = COL[Math.floor(r() * COL.length)]; if (k && s === 2) { g.beginPath(); g.arc(px + 6, sy - 7, 7, 0, 7); g.fill(); px += 14; } else { g.fillRect(px, sy - h, w, h); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(px + 1, sy - h + 4, w - 2, 4); px += w + 2; } } }
    g.fillStyle = "#4b2f1c"; g.fillRect(0, 158, 230, 42); for (let i = 0; i < 6; i++) { g.fillStyle = ["#d8402e", "#7aa83a", "#f0a53a"][i % 3]; for (let q = 0; q < 14; q++) { g.beginPath(); g.arc(12 + i * 37 + r() * 28, 168 + r() * 14, 5, 0, 7); g.fill(); } g.fillStyle = "#a8794a"; g.fillRect(8 + i * 37, 182, 33, 14); }
    g.fillStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.moveTo(30, 0); g.lineTo(92, 0); g.lineTo(20, 200); g.lineTo(-30, 200); g.fill();
    g.fillStyle = "#1f4a38"; g.fillRect(0, 0, 230, 8); g.fillRect(0, 192, 230, 8); g.fillRect(0, 0, 8, 200); g.fillRect(222, 0, 8, 200); g.fillRect(112, 0, 6, 200); g.restore();
  }
  // ── a garage door, the let board, the striped awning, plywood ──
  g.fillStyle = "#e9e5da"; g.fillRect(472, 730, 220, 200); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { g.fillStyle = "rgba(70,60,50,0.22)"; g.fillRect(480 + i * 42, 738 + j * 47, 36, 40); g.fillStyle = "#f3f0e6"; g.fillRect(482 + i * 42, 741 + j * 47, 33, 36); }
  g.fillStyle = "#f7f4ea"; g.fillRect(0, 938, 120, 84); g.fillStyle = "#c8322b"; g.fillRect(0, 990, 120, 32); g.fillStyle = "#24282e"; g.font = "bold 30px Arial, sans-serif"; g.fillText("TO LET", 60, 966); g.fillStyle = "#fff"; g.fillRect(16, 1002, 88, 6);
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#f4eedd" : "#23694c"; g.fillRect(130 + i * 27.5, 938, 28, 84); }
  g.fillStyle = "#bd945c"; g.fillRect(630, 652, 60, 70); g.strokeStyle = "rgba(90,60,30,0.4)"; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(630, 654 + i * 5); g.bezierCurveTo(650, 650 + i * 5 + r() * 6, 670, 656 + i * 5 - r() * 6, 690, 654 + i * 5); g.stroke(); }
  return c;
}

/** The high street's shops: made-up ones, each with its own colours, sign and window. */
export const SHOPS: { name: string; paint: string; trim: string; ink: string; door: number; awning?: [string, string]; crates?: boolean; pole?: boolean; wash?: string; goods: "fruit" | "bread" | "books" | "hair" | "tools" | "cakes" | "fish" }[] = [
  { name: "GREEN & SONS", paint: "#23694c", trim: "#e2bd62", ink: "#f6e3b0", door: 2, awning: ["#2f8a5e", "#f6f0de"], crates: true, goods: "fruit" },
  { name: "THE WARM LOAF", paint: "#a8521f", trim: "#f0d9a4", ink: "#fff0cc", door: 4, awning: ["#d9822b", "#fff4df"], wash: "#f3e6c8", goods: "bread" },
  { name: "HARBOUR FISH BAR", paint: "#1f5f96", trim: "#f2efe6", ink: "#ffffff", door: 0, awning: ["#2a78bd", "#ffffff"], goods: "fish" },
  { name: "SHARP'S BARBERS", paint: "#8c2430", trim: "#f2efe6", ink: "#ffffff", door: 1, pole: true, goods: "hair" },
  { name: "THE PAGE TURNER", paint: "#5a3a7c", trim: "#e2bd62", ink: "#f8e7b8", door: 6, wash: "#e8d3b0", goods: "books" },
  { name: "TILLY'S CAFE", paint: "#1f7f86", trim: "#ffe9c2", ink: "#fff6df", door: 5, awning: ["#25a0a6", "#fff6df"], wash: "#f2d3c0", goods: "cakes" },
  { name: "NUTS & BOLTS", paint: "#c0341f", trim: "#f0c84a", ink: "#ffe27a", door: 3, goods: "tools" },
];
/** Where a shop's sign, windows and awning are in the shops' picture (1024 x 1024). */
const shopCells = (k: number) => ({ sign: at1024(0, k * 74, 600, 72), awning: at1024(610, k * 74, 330, 72), a: at1024((k % 4) * 250, 526 + Math.floor(k / 4) * 248, 122, 122), b: at1024((k % 4) * 250 + 124, 526 + Math.floor(k / 4) * 248, 122, 122) });
export function shopPicture(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const g = c.getContext("2d")!, r = rand(29); g.fillStyle = "#fff"; g.fillRect(1000, 1000, 24, 24);
  SHOPS.forEach((s, k) => {
    const y = k * 74; g.fillStyle = s.paint; g.fillRect(0, y, 600, 72); g.strokeStyle = s.trim; g.lineWidth = 3; g.strokeRect(7, y + 7, 586, 58);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.font = "bold 44px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s.name, 302, y + 41, 540); g.fillStyle = s.ink; g.fillText(s.name, 300, y + 38, 540);
    if (s.awning) for (let i = 0; i < 12; i++) { g.fillStyle = s.awning[i % 2]; g.fillRect(610 + i * 27.5, y, 28, 72); }
    for (const m of [0, 1]) {
      const x = (k % 4) * 250 + m * 124, yy = 526 + Math.floor(k / 4) * 248; g.save(); g.translate(x, yy); g.beginPath(); g.rect(0, 0, 122, 122); g.clip();
      const l = g.createRadialGradient(61, 26, 4, 61, 55, 100); l.addColorStop(0, "#fff3cf"); l.addColorStop(0.5, "#f3c47c"); l.addColorStop(1, "#8a5228"); g.fillStyle = l; g.fillRect(0, 0, 122, 122);
      const shelf = (sy: number) => { g.fillStyle = "#6b4126"; g.fillRect(5, sy, 112, 4); }, pick = (a: string[]) => a[Math.floor(r() * a.length)], dot = (px: number, py: number, q: number, col: string) => { g.fillStyle = col; g.beginPath(); g.arc(px, py, q, 0, 7); g.fill(); };
      if (s.goods === "fruit") for (const sy of [46, 76, 106]) { shelf(sy); const col = [pick(["#d8402e", "#f0a53a"]), pick(["#7aa83a", "#e8d24a"]), pick(["#86509a", "#f07a3a"])]; for (let q = 0; q < 26; q++) dot(10 + (q % 13) * 8.4, sy - 5 - (q > 12 ? 7 : 0), 4.6, col[Math.floor((q % 13) / 4.4)]); }
      else if (s.goods === "bread" || s.goods === "cakes") for (const sy of [46, 76, 106]) { shelf(sy); for (let q = 0; q < 6; q++) { const px = 17 + q * 17.5; if (s.goods === "cakes") { g.fillStyle = pick(["#f7c6cf", "#fff1da", "#8a4a2c", "#bfe0d6"]); g.fillRect(px - 7, sy - 13, 14, 13); g.fillStyle = "#fff8ec"; g.fillRect(px - 7, sy - 15, 14, 5); dot(px, sy - 17, 2.6, "#d8402e"); } else { g.fillStyle = pick(["#c9853c", "#a8621f", "#dda452"]); g.beginPath(); g.ellipse(px, sy - 6, 8, 6.5, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(255,235,190,0.7)"; g.lineWidth = 1.4; for (const e of [-3, 1, 5]) { g.beginPath(); g.moveTo(px + e - 2, sy - 10); g.lineTo(px + e, sy - 4); g.stroke(); } } } }
      else if (s.goods === "books") for (const sy of [40, 72, 104]) { shelf(sy); for (let px = 7; px < 112; ) { const w = 4 + r() * 4, h = 16 + r() * 9; g.fillStyle = pick(["#b8322b", "#2f66b8", "#2f8a5e", "#e0a63a", "#6a4a8a", "#f1ece0", "#20262c"]); g.fillRect(px, sy - h, w, h); g.fillStyle = "rgba(255,240,200,0.6)"; g.fillRect(px + 1, sy - h + 4, w - 2, 1.5); px += w + 0.8; } }
      else if (s.goods === "hair") { g.fillStyle = "#6d8a96"; g.fillRect(12, 18, 98, 52); g.fillStyle = "#d6e8ec"; g.fillRect(16, 22, 40, 44); g.fillRect(64, 22, 42, 44); g.fillStyle = "#1f2328"; for (const px of [36, 86]) { g.fillRect(px - 11, 62, 22, 26); g.fillRect(px - 14, 82, 28, 8); g.fillRect(px - 3, 88, 6, 20); } g.fillStyle = "#c8322b"; for (const px of [36, 86]) g.fillRect(px - 9, 66, 18, 14); }
      else if (s.goods === "tools") { for (let q = 0; q < 9; q++) { const px = 12 + q * 12.5; g.fillStyle = "#7a5430"; g.fillRect(px, 14, 3, 36); g.fillStyle = pick(["#9aa4aa", "#c8322b", "#2f66b8"]); g.fillRect(px - 4, 12, 11, 7); } for (const sy of [78, 108]) { shelf(sy); for (let q = 0; q < 6; q++) { g.fillStyle = pick(["#f0c84a", "#d8402e", "#2f66b8", "#3f9a5a", "#e8e4da"]); g.fillRect(9 + q * 18, sy - 17, 14, 17); g.fillStyle = "rgba(255,255,255,0.65)"; g.fillRect(9 + q * 18, sy - 12, 14, 5); } } }
      else { g.fillStyle = "#e9f4f7"; g.fillRect(8, 66, 106, 34); g.fillStyle = "#b9d6de"; g.fillRect(8, 66, 106, 5); for (let q = 0; q < 6; q++) { const px = 20 + q * 17; g.fillStyle = "#d99a3c"; g.beginPath(); g.ellipse(px, 84, 7.5, 4, -0.4, 0, 7); g.fill(); } g.fillStyle = "#1c3f60"; g.fillRect(14, 14, 94, 38); g.fillStyle = "#ffffff"; for (let q = 0; q < 4; q++) { g.fillRect(20, 20 + q * 8, 44 + r() * 14, 2.6); g.fillRect(90, 20 + q * 8, 12, 2.6); } }
      g.fillStyle = "rgba(255,255,255,0.13)"; g.beginPath(); g.moveTo(18, 0); g.lineTo(50, 0); g.lineTo(12, 122); g.lineTo(-18, 122); g.fill();
      g.fillStyle = s.paint; g.fillRect(0, 0, 122, 4); g.fillRect(0, 118, 122, 4); g.fillRect(0, 0, 4, 122); g.fillRect(118, 0, 4, 122); g.fillRect(59, 0, 4, 122); g.restore();
    }
  });
  return c;
}

/** A hedge's own leaves, tiling: 256 pixels to 1.1 m. */
function hedgeTile(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!, r = rand(41);
  g.fillStyle = "#1c3014"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const x = r() * 256, y = r() * 256, q = 4 + r() * 5.5, a = r() * 6.3, e = i / 2600, col = `hsl(${82 + r() * 24},${38 + r() * 20}%,${13 + e * 17 + r() * 10}%)`;
    for (const ox of x < 12 ? [0, 256] : x > 244 ? [0, -256] : [0]) for (const oy of y < 12 ? [0, 256] : y > 244 ? [0, -256] : [0]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q * 0.9, q, 0); g.quadraticCurveTo(0, q * 0.9, -q, 0); g.fill(); g.restore(); }
  }
  return c;
}

// ═════════════════════════════════ building ═════════════════════════════════

const BRICK: [number, number] = [1 / 1.8, 1 / 1.2], SLATE: [number, number] = [1 / 1.6, 1 / 1.6];
/** Bricks and slates lie level along whatever they are on, whichever way it faces. */
const lay = ([mu, mv]: [number, number]) => (x: number, y: number, z: number, nx: number, ny: number, nz: number): [number, number] => {
  const h = Math.hypot(nx, nz); if (h < 0.02) return [x * mu, z * mv];
  return [((x * nz - z * nx) / h) * mu, ((-ny * nx * x + h * h * y - ny * nz * z) / h) * mv];
};
const LAYB = lay(BRICK), LAYS = lay(SLATE);
const REDS = ["#c4694a", "#b85c42", "#cc7650", "#b36a50", "#c97048", "#a9573f"], SLATES = ["#7d8790", "#727b84", "#8a8f92", "#6b757f"], TILES = ["#b4583a", "#a34d35"], WASH = ["#f3e6c8", "#e8d3b0", "#d6e3dc", "#f2d3c0", "#efece0"];
const STONE = "#d8ccb0", WHITE = "#f1ede2", IRON = "#23282b";
/** The strengths of the lit windows' group. */
const LIT = 1;

export function buildStreet(T: any, o: StreetOptions): Street {
  const { R, low } = o, r = rand(o.seed * 31 + 7), own: any[] = [];
  /** One bag for everything that tiles: bricks (0), slates (1), a hedge's leaves (2). */
  class Layer extends Bag { constructor(private to: Bag, private k: number) { super(T); } add(geo: any, paint?: Paint, put?: any, o2: PieceOpts = {}): this { this.to.add(geo, paint, put, { ...o2, lit: this.k }); return this; } }
  /** Things fixed to a front or standing before it: nobody sees a box's back or its underside (8 triangles, not 12). */
  class Fronts extends PaintBag {
    box(w: number, h: number, d: number, x: number, y: number, z: number, paint: Paint, o2: PieceOpts = {}): this {
      const g = new T.BoxGeometry(w, h, d); g.setIndex(Array.from(g.index.array as Uint16Array).filter((_, i) => { const f = Math.floor(i / 6); return f !== 5 && f !== 3 && !(d < 0.07 && f !== 4) && !(w < 0.05 && f < 2); }));
      return this.add(g, paint, { at: [x, y, z] }, o2);
    }
  }
  const B = new Bag(T), S = new Layer(B, 1), P = new Fronts(T), G = new Bag(T), H = new Layer(B, 2);
  /** Shop signs, windows and awnings of the high street: their own picture (./town.ts). */
  const Q = new PaintBag(T), used: { house: number[]; garden: number[] } = { house: [], garden: [] };
  const solids: Solid[] = [], trees: number[] = [], paving = { pos: [] as number[], nrm: [] as number[] };
  const lit = litBank(); lit.value[LIT] = 0.55;
  const any = <X,>(a: readonly X[]) => a[Math.floor(r() * a.length)];
  const flowers = o.step >= 2, poor = o.step === 0;
  /** Footprints that throw a shadow: along the road, off it, half sizes, height, ridge height. */
  const blocks: { s: number; o: number; hs: number; ho: number; h: number; top?: number }[] = [];
  const inAll = (put: any, fn: () => void) => B.in(put, () => P.in(put, () => G.in(put, () => Q.in(put, fn))));

  // ── pieces, in the house's own frame: x along the front, y up, z out to the road, the front wall at z = 0 ──
  type Wall = { c: string; wash?: boolean };
  const quad = (w: Wall, a: P3, b: P3, c: P3, d: P3, k: [number, number]) => (w.wash ? P.quad(a, b, c, d, w.c, { shade: k }) : B.quad(a, b, c, d, w.c, { uv: LAYB, shade: k }));
  /** A wall from one corner to another: dark at its foot and under the roof, as corners are. */
  let washed = false; // the wall last put up is a painted one
  const wall = (w: Wall, a: [number, number], b: [number, number], y0: number, y1: number, k = 1, eaves = true) => {
    washed = !!w.wash;
    const ys = y1 - y0 > 2 ? [y0, y0 + 0.5, y1 - (eaves ? 0.6 : 0.01), y1] : [y0, y1], ks = ys.length > 2 ? [0.66, 1, 1, eaves ? 0.66 : 1] : [y0 < 0.2 ? 0.7 : 0.94, 1];
    for (let i = 0; i + 1 < ys.length; i++) quad(w, [a[0], ys[i], a[1]], [b[0], ys[i], b[1]], [b[0], ys[i + 1], b[1]], [a[0], ys[i + 1], a[1]], [ks[i] * k, ks[i + 1] * k]);
  };
  const paneOf = (): CellName => { const q = r(); return q < 0.1 ? "lit0" : q < 0.17 ? "lit1" : q < 0.23 ? "lit2" : any(["dark0", "dark1", "dark2"] as const); };
  const glass = (c: CellName): PieceOpts & { cell: [number, number, number, number] } => ({ cell: cell(c), lit: c.startsWith("lit") ? LIT : 0 });
  const window_ = (x: number, y: number, w: number, h: number, head = STONE, name: CellName = paneOf(), z = 0) => {
    if (r() < o.boarded) { P.panel(w + 0.1, h + 0.1, x, y, z + 0.05, "#ffffff", { cell: CELLS.board }); return; }
    // set back in the wall: a dark edge all round it
    P.panel(w + 0.12, h + 0.12, x, y, z + 0.012, washed ? "#8c8270" : "#4a3428"); P.panel(w, h, x, y, z + 0.025, "#ffffff", glass(name));
    if (low) { P.panel(w + 0.3, 0.16, x, y - h / 2 - 0.08, z + 0.06, head); P.panel(w + 0.3, 0.2, x, y + h / 2 + 0.11, z + 0.05, head); return; }
    P.box(w + 0.3, 0.16, 0.16, x, y - h / 2 - 0.08, z + 0.07, head); // the sill
    P.panel(w + 0.3, 0.2, x, y + h / 2 + 0.11, z + 0.05, head); // the lintel
    P.panel(w + 0.24, 0.24, x, y - h / 2 - 0.28, z + 0.014, washed ? "#c2b69c" : "#5d3a2c"); // and the sill's own shadow
  };
  const door = (x: number, k: number, z = 0, y = 0.16) => { if (r() < o.boarded) { P.panel(1, 2.1, x, y + 1.05, z + 0.05, "#ffffff", { cell: CELLS.board }); return; } P.panel(1.1, 2.18, x, y + 1.06, z + 0.014, "#4a3428"); P.panel(0.98, 2.12, x, y + 1.06, z + 0.03, "#ffffff", { cell: CELLS.door(k) }); P.box(1.3, y, 0.7, x, y / 2, z + 0.35, "#b9b0a0"); };
  const gable = (w: Wall, x: number, side: 1 | -1, y: number, top: number, z0: number, z1: number) => { const zm = (z0 + z1) / 2, a: P3 = [x, y, side > 0 ? z1 : z0], b: P3 = [x, y, side > 0 ? z0 : z1]; quad(w, a, b, [x, top, zm], [x, top, zm], [0.94, 1]); };
  /** Two slopes, their ridge along the front; white boards at the ends, a gutter in front. */
  const roof = (x0: number, x1: number, y: number, up: number, D: number, c: string, o2: { over?: number } = {}) => {
    const e = o2.over ?? 0.28, f = 0.36, t = y + up;
    S.quad([x0 - e, y - 0.1, f], [x1 + e, y - 0.1, f], [x1 + e, t, -D / 2], [x0 - e, t, -D / 2], c, { uv: LAYS, shade: [0.86, 1.06] });
    S.quad([x1 + e, y - 0.1, -D - f], [x0 - e, y - 0.1, -D - f], [x0 - e, t, -D / 2], [x1 + e, t, -D / 2], tone(c, -0.04), { uv: LAYS });
    P.box(x1 - x0 + e * 2, 0.13, 0.2, (x0 + x1) / 2, t + 0.03, -D / 2, tone(c, -0.18)); // ridge tiles
    P.box(x1 - x0 + e * 2, 0.12, 0.12, (x0 + x1) / 2, y - 0.12, f + 0.02, IRON); P.box(x1 - x0 + e, 0.2, 0.05, (x0 + x1) / 2, y - 0.2, f - 0.08, WHITE);
    if (!low) for (const [x, s] of [[x0 - e, -1], [x1 + e, 1]]) for (const q of [[f, -D / 2], [-D - f, -D / 2]]) { const a: P3 = [x + s * 0.01, y - 0.3, q[0]], b: P3 = [x + s * 0.01, t - 0.2, q[1]], c2: P3 = [x + s * 0.01, t + 0.02, q[1]], d: P3 = [x + s * 0.01, y - 0.06, q[0]]; P.quad(a, b, c2, d, WHITE); }
  };
  /** Four slopes. */
  const hip = (x0: number, x1: number, y: number, up: number, D: number, c: string) => {
    const e = 0.4, a = x0 - e, b = x1 + e, f = e, k = -D - e, t = y + up, in_ = Math.min((b - a) / 2 - 0.4, D / 2), p = a + in_, q = b - in_, m = -D / 2;
    S.quad([a, y - 0.1, f], [b, y - 0.1, f], [q, t, m], [p, t, m], c, { uv: LAYS, shade: [0.86, 1.06] }); S.quad([b, y - 0.1, k], [a, y - 0.1, k], [p, t, m], [q, t, m], c, { uv: LAYS });
    S.quad([b, y - 0.1, f], [b, y - 0.1, k], [q, t, m], [q, t, m], tone(c, -0.03), { uv: LAYS }); S.quad([a, y - 0.1, k], [a, y - 0.1, f], [p, t, m], [p, t, m], tone(c, -0.03), { uv: LAYS });
    P.box(q - p + 0.2, 0.13, 0.2, (p + q) / 2, t + 0.03, m, tone(c, -0.18)); P.box(b - a, 0.12, 0.12, (a + b) / 2, y - 0.12, f, IRON); P.box(b - a - 0.1, 0.03, 0.4, (a + b) / 2, y - 0.17, 0.2, WHITE);
  };
  const stack = (x: number, y: number, z: number, c: string, w = 0.62, d = 1.25, h = 1.7) => { B.box(w, h, d, x, y + h / 2 - 0.5, z, tone(c, -0.1), { uv: LAYB }); P.box(w + 0.14, 0.14, d + 0.14, x, y + h - 0.45, z, STONE); if (!low) for (const q of [-d / 4, d / 4]) P.add(new T.CylinderGeometry(0.1, 0.13, 0.42, 6, 1, true), "#c9714e", { at: [x, y + h - 0.2, z + q] }); };
  /** A bay window: three sides of glass on a low wall, one floor or two. */
  const bay = (w: Wall, x: number, wd: number, floors: number, lid: string, head = STONE) => {
    const d = 0.78, c = 0.5, p: [number, number][] = [[x - wd / 2, 0], [x - wd / 2 + c, d], [x + wd / 2 - c, d], [x + wd / 2, 0]], n = [paneOf(), paneOf(), paneOf()];
    let y = 0;
    for (let f = 0; f < floors; f++) {
      const sill = f ? y + 0.75 : 0.8, topY = sill + STREET_SIZES.bay;
      for (let i = 0; i < 3; i++) {
        const a = p[i], b = p[i + 1], k = i === 1 ? 1 : 0.94;
        quad(f ? { c: WHITE, wash: true } : w, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], sill, b[1]], [a[0], sill, a[1]], [f ? 0.9 : 0.66, k]);
        if (i === 1 && wd > 1.9) { const m = (a[0] + b[0]) / 2; for (const [e, g, nm] of [[a[0], m, n[1]], [m, b[0], n[2]]] as const) P.quad([e, sill, a[1]], [g, sill, a[1]], [g, topY, a[1]], [e, topY, a[1]], "#ffffff", glass(nm)); }
        else P.quad([a[0], sill, a[1]], [b[0], sill, b[1]], [b[0], topY, b[1]], [a[0], topY, a[1]], "#ffffff", glass(n[i]));
        for (const [yy, hh, out] of [[sill - 0.07, 0.14, 0.09], [topY + 0.1, 0.22, 0.05]]) { const nx = b[1] - a[1], nz = -(b[0] - a[0]), L = Math.hypot(nx, nz), ox = (-nx / L) * out * -1, oz = (-nz / L) * out; P.quad([a[0] + ox, yy - hh / 2, a[1] + oz], [b[0] + ox, yy - hh / 2, b[1] + oz], [b[0] + ox, yy + hh / 2, b[1] + oz], [a[0] + ox, yy + hh / 2, a[1] + oz], head); if (yy < topY) P.quad([a[0] + ox, yy + hh / 2, a[1] + oz], [b[0] + ox, yy + hh / 2, b[1] + oz], [b[0], yy + hh / 2, b[1]], [a[0], yy + hh / 2, a[1]], tone(head, 0.05)); }
      }
      y = topY + 0.2;
    }
    if (lid === "gable") return y;
    // its own little roof
    const e = 0.14, q: [number, number][] = [[p[0][0] - e, 0], [p[1][0] - e / 2, d + e], [p[2][0] + e / 2, d + e], [p[3][0] + e, 0]], t = y + 0.62;
    const back: P3[] = [[x - wd / 2 + 0.3, t, 0], [x - wd / 2 + 0.55, t, 0.02], [x + wd / 2 - 0.55, t, 0.02], [x + wd / 2 - 0.3, t, 0]];
    for (let i = 0; i < 3; i++) S.quad([q[i][0], y, q[i][1]], [q[i + 1][0], y, q[i + 1][1]], back[i + 1], back[i], lid, { uv: LAYS });
    return y;
  };
  const pipe = (x: number, h: number, c: string) => (low ? P.panel(0.09, h, x, h / 2, 0.08, c) : P.box(0.09, h, 0.09, x, h / 2, 0.08, c));
  const card = (n: GrowName, x: number, y: number, z: number, w: number, h: number, yaw = r() * 3, tint = "#ffffff", crossed = !low) => { for (let i = 0; i < (crossed ? 2 : 1); i++) { const a = (crossed ? yaw : (r() - 0.5) * 0.7) + i * 1.5, c = (Math.cos(a) * w) / 2, s = (Math.sin(a) * w) / 2; G.quad([x - c, y, z + s], [x + c, y, z - s], [x + c, y + h, z - s], [x - c, y + h, z + s], tint, { cell: grow(n), shade: [0.55, 1.08] }); } };
  const FLOWERS: GrowName[] = ["red", "gold", "purple", "lavender", "daisy"];
  const bed = (x0: number, x1: number, z: number, deep: number) => { P.quad([x0, 0.03, z + deep / 2], [x1, 0.03, z + deep / 2], [x1, 0.03, z - deep / 2], [x0, 0.03, z - deep / 2], "#4a3020"); const n = Math.round((x1 - x0) / (low ? 0.85 : 0.5)), f = Math.floor(r() * 5); for (let i = 0; i < n; i++) { const h = 0.34 + r() * 0.24, k = flowers ? FLOWERS[(f + Math.floor((i / n) * 2.6)) % 5] : any(["tuft0", "tuft2", "fern"] as const); card(k, x0 + ((i + 0.5) / n) * (x1 - x0), 0, z + (r() - 0.5) * deep * 0.5, h * 1.35, h); } };
  const pave = (x0: number, x1: number, z0: number, z1: number, lot: Lot, dx = lot.car ? SHIFT : 0) => { x0 += dx; x1 += dx; const c = Math.cos(lot.ry), s = Math.sin(lot.ry), F = 3.75, w = (x: number, z: number): P3 => [lot.x + c * x + s * (z + F), 0.028, lot.z - s * x + c * (z + F)]; const q = [w(x0, z1), w(x1, z1), w(x1, z0), w(x0, z0)]; for (const i of [0, 1, 2, 0, 2, 3]) { paving.pos.push(...q[i]); paving.nrm.push(0, 1, 0); } };
  const bin = (x: number, z: number, c: string) => { P.box(0.56, 0.92, 0.66, x, 0.54, z, c, { shade: [0.6, 1] }); P.box(0.62, 0.09, 0.76, x, 1.04, z + 0.02, tone(c, 0.1)); P.box(0.5, 0.05, 0.05, x, 1.0, z - 0.4, IRON); };

  // ── the fronts ──
  /** A house with a drive beside it stands to one side of its lot. */
  const SHIFT = -1.65;
  function house(L: Lot) {
    const W = WIDTH[L.kind], D = 7.5, br = any(REDS), sl = any(SLATES), h0 = STREET_SIZES.eaves, brick: Wall = { c: poor ? tone(br, -0.12) : br }, wash = (c = any(WASH)): Wall => ({ c: poor ? mixHex(c, "#8d8674", 0.45) : c, wash: true });
    const x0 = -W / 2, x1 = W / 2, body = (w: Wall, h: number, up: number, hipped = false) => { wall(w, [x1, 0], [x1, -D], 0, h, 0.94, false); wall(w, [x0, -D], [x0, 0], 0, h, 0.94, false); wall(w, [x1, -D], [x0, -D], 0, h, 0.9, false); if (!hipped) { gable(w, x1, 1, h, h + up, -D, 0); gable(w, x0, -1, h, h + up, -D, 0); } };
    const dk = () => Math.floor(r() * DOORS.length);
    let doors: number[] = [];
    if (L.plot) { if (L.plot === "verge") verge(); else island(L.r ?? 10); return doors; }
    if (L.hall) { hall(L.hall); return doors; }
    if (L.kind === "terrace") {
      const n = 3, w1 = W / n; let first = dk();
      for (let i = 0; i < n; i++) {
        const a = x0 + i * w1, w: Wall = i === 1 && r() < 0.8 ? wash() : { c: tone(any(REDS), 0) }; wall(w, [a, 0], [a + w1, 0], 0, h0);
        window_(a + 1.25, 1.72, 1.25, 1.5, STONE); door(a + 3.15, (first + i * 2) % DOORS.length); doors.push(a + 3.15); P.box(1.35, 0.13, 0.55, a + 3.15, 2.5, 0.27, WHITE); if (!low) for (const q of [-0.56, 0.56]) P.box(0.08, 0.28, 0.4, a + 3.15 + q, 2.3, 0.2, WHITE);
        window_(a + 1.1, 4.1, 1.0, 1.35, STONE); window_(a + 3.05, 4.1, 1.0, 1.35, STONE); pipe(a + 0.12, h0, i % 2 ? IRON : WHITE);
      }
      P.box(W, 0.16, 0.06, 0, 2.95, 0.03, STONE); body(brick, h0, 2.5); roof(x0, x1, h0, 2.5, D, sl); stack(x0 + w1, h0 + 2.5, -D / 2, br); stack(x0 + 2 * w1, h0 + 2.5, -D / 2, tone(br, 0.06)); first++;
    } else if (L.kind === "bays") {
      wall(brick, [x0, 0], [x1, 0], 0, h0); const k = dk();
      [-1, 1].forEach((m, i) => { const bx = m * 3.5, dx = m * 0.98, y = bay(brick, bx, 2.3, 1, sl); void y; window_(bx - 0.62, 4.15, 0.95, 1.4, STONE, undefined); window_(bx + 0.62, 4.15, 0.95, 1.4, STONE); window_(dx + m * 0.05, 4.15, 0.85, 1.4, STONE); door(dx, (k + i * 3) % DOORS.length); doors.push(dx);
        // a pitched hood over the door on two brackets
        P.quad([dx - 0.75, 2.48, 0.75], [dx + 0.75, 2.48, 0.75], [dx + 0.75, 2.86, 0], [dx - 0.75, 2.86, 0], tone(sl, -0.05)); P.box(1.5, 0.08, 0.07, dx, 2.45, 0.74, WHITE); if (!low) for (const q of [-0.7, 0.7]) P.box(0.07, 0.45, 0.6, dx + q, 2.3, 0.32, WHITE); });
      P.box(W, 0.14, 0.05, 0, 3.28, 0.02, tone(br, -0.2)); pipe(0, h0, IRON); body(brick, h0, 2.5); roof(x0, x1, h0, 2.5, D, sl); stack(0, h0 + 2.5, -D / 2, br, 0.95, 1.1, 1.9); if (!low) stack(x1 - 0.5, h0 + 2.2, -D / 2, br, 0.6, 0.9, 1.5);
    } else if (L.kind === "thirties") {
      // brick below, cream above, two floors of bay with a boarded gable, red tiles
      const up = wash(any(["#f0e4c6", "#efece0"])), til = any(TILES), k = dk(); wall(brick, [x0, 0], [x1, 0], 0, 2.75, 1, false); wall(up, [x0, 0], [x1, 0], 2.75, h0); P.box(W, 0.12, 0.08, 0, 2.75, 0.04, tone(br, -0.1));
      body(up, h0, 2.7, true); hip(x0, x1, h0, 2.7, D, til);
      [-1, 1].forEach((m, i) => { const bx = m * 3.6, dx = m * 1.05, y = bay(brick, bx, 2.5, 2, "gable", WHITE), t = y + 1.25;
        P.quad([bx - 1.35, y, 0.86], [bx + 1.35, y, 0.86], [bx, t, 0.86], [bx, t, 0.86], "#f0e4c6"); for (const q of [-0.7, 0, 0.7]) P.box(0.1, 1.1 - Math.abs(q) * 0.9, 0.04, bx + q, y + (1.1 - Math.abs(q) * 0.9) / 2, 0.88, "#3a2a20"); P.box(2.6, 0.12, 0.05, bx, y + 0.05, 0.88, "#3a2a20");
        for (const s of [-1, 1]) { S.quad(s < 0 ? [bx - 1.6, y - 0.16, -1.6] : [bx + 1.6, y - 0.16, 1.05], s < 0 ? [bx - 1.6, y - 0.16, 1.05] : [bx + 1.6, y - 0.16, -1.6], [bx, t + 0.08, s < 0 ? 1.05 : -1.6], [bx, t + 0.08, s < 0 ? -1.6 : 1.05], til, { uv: LAYS }); P.quad([bx + s * 1.6, y - 0.32, 1.06], [bx + s * 1.6, y - 0.12, 1.06], [bx, t + 0.12, 1.06], [bx, t - 0.12, 1.06], WHITE); }
        // the porch: an arch of brick with the door back in its shade
        P.panel(1.3, 2.35, dx, 1.3, 0.012, "#2c1f1a"); door(dx, (k + i * 2 + 1) % DOORS.length, 0.02); doors.push(dx); P.add(new T.TorusGeometry(0.72, 0.11, 4, low ? 6 : 10, Math.PI), tone(br, -0.12), { at: [dx, 2.36, 0.05] }); window_(dx, 4.15, 0.95, 1.15, WHITE); });
      stack(0, h0 + 2.7, -D / 2, br, 0.95, 1.1, 1.6);
    } else if (L.kind === "villa") {
      const w: Wall = L.mine ? brick : r() < 0.5 ? wash() : brick; wall(w, [x0, 0], [x1, 0], 0, h0 + 0.2); body(w, h0 + 0.2, 2.6);
      for (const m of [-1, 1]) { bay(w, m * 2.95, 2.3, 1, sl); window_(m * 2.95, 4.25, 1.25, 1.45, STONE); }
      window_(0, 4.25, 0.95, 1.45, STONE); door(0, L.mine ? 7 : dk()); doors = [0];
      // the porch: two white posts, a pediment
      for (const m of [-0.85, 0.85]) P.cyl(0.09, 0.1, 2.35, m, 1.2, 0.95, WHITE, 8); P.box(2.05, 0.2, 1.15, 0, 2.46, 0.52, WHITE); P.prism([[-1.08, 0], [1.08, 0], [0, 0.6]], 1.15, WHITE, { at: [0, 2.56, 0.52] }); P.box(2.0, 0.14, 1.2, 0, 0.07, 0.6, "#c6bca8");
      if (!w.wash && !low) for (const m of [-1, 1]) for (let y = 0.2; y < h0; y += 0.62) P.box(y % 1.24 < 0.6 ? 0.5 : 0.34, 0.3, 0.05, m * (W / 2 - (y % 1.24 < 0.6 ? 0.25 : 0.17)), y + 0.15, 0.02, STONE);
      roof(x0, x1, h0 + 0.2, 2.6, D, sl); for (const m of [-1, 1]) stack(m * (W / 2 - 0.4), h0 + 2.3, -D / 2, br, 0.7, 1.1, 1.8);
    } else if (L.kind === "cottage") {
      // painted, one gable facing you, a garage beside
      const w = wash(), gx = -1.9, gw = 4.6; wall(w, [x0, 0], [x1, 0], 0, 4.7); body(w, 4.7, 2.7); wall(w, [gx - gw / 2, 0.45], [gx + gw / 2, 0.45], 0, 4.7, 1, false); wall(w, [gx + gw / 2, 0.45], [gx + gw / 2, 0], 0, 4.7, 0.86, false); quad(w, [gx - gw / 2, 4.7, 0.45], [gx + gw / 2, 4.7, 0.45], [gx, 7.2, 0.45], [gx, 7.2, 0.45], [1, 1]);
      roof(x0, x1, 4.7, 2.7, D, sl); const e = 0.3; for (const s of [-1, 1]) { const xo = gx + s * (gw / 2 + e), yo = 4.7 - e * 1.08; S.quad(s < 0 ? [xo, yo, -3.75] : [xo, yo, 0.8], s < 0 ? [xo, yo, 0.8] : [xo, yo, -3.75], [gx, 7.28, s < 0 ? 0.8 : -3.75], [gx, 7.28, s < 0 ? -3.75 : 0.8], tone(sl, 0.03), { uv: LAYS }); P.quad([xo, yo - 0.2, 0.82], [xo, yo + 0.02, 0.82], [gx, 7.32, 0.82], [gx, 7.06, 0.82], WHITE); }
      window_(gx, 1.75, 1.9, 1.45, WHITE, undefined, 0.45); window_(gx, 4.25, 1.5, 1.3, WHITE, undefined, 0.45); if (!low) for (const m of [-1, 1]) for (const [y, h, q] of [[1.75, 1.5, 1.2], [4.25, 1.34, 1.0]]) P.box(0.38, h, 0.05, gx + m * q, y, 0.48, poor ? "#5d6a62" : "#3f7466");
      door(1.25, dk()); doors = [1.25]; P.quad([0.45, 2.45, 0.9], [2.05, 2.45, 0.9], [2.05, 3.0, 0], [0.45, 3.0, 0], sl); for (const q of [0.52, 1.98]) P.box(0.09, 2.45, 0.09, q, 1.22, 0.82, "#5b4030");
      P.panel(2.2, 2.05, 3.3, 1.05, 0.03, "#ffffff", { cell: CELLS.garage }); P.box(2.4, 0.18, 0.09, 3.3, 2.16, 0.04, WHITE); window_(1.4, 4.0, 0.95, 1.1, WHITE); window_(3.35, 4.0, 1.1, 1.1, WHITE); stack(x1 - 0.6, 6.9, -D / 2, br);
    } else if (L.shop !== undefined) highShop(L.shop, x0, x1, brick, body, sl, br);
    else {
      // the corner shop: the board, two lit windows, the striped awning, crates of fruit; somebody lives over it
      wall(brick, [x0, 0], [x1, 0], 2.9, h0 + 0.3); body(brick, h0 + 0.3, 2.5); P.box(W, 2.95, 0.12, 0, 1.47, 0, "#1f4a38", { shade: [0.75, 1] }); P.box(W, 0.55, 0.16, 0, 0.27, 0.05, "#173a2c");
      for (const m of [-1, 1]) { P.panel(3.1, 1.85, m * 2.75, 1.5, 0.075, "#ffffff", { cell: m < 0 ? CELLS.glassA : CELLS.glassB, lit: LIT }); P.box(0.22, 2.9, 0.12, m * (W / 2 - 0.12), 1.45, 0.08, "#e2bd62", { shade: [0.7, 1] }); } door(0, 2, 0.06); doors = [0];
      P.panel(W - 0.5, 0.72, 0, 3.02, 0.2, "#ffffff", { cell: CELLS.sign }); P.box(W, 0.86, 0.14, 0, 3.02, 0.1, "#173a2c"); P.box(W + 0.1, 0.1, 0.34, 0, 3.5, 0.15, "#e2bd62");
      P.quad([x0 + 0.2, 2.2, 1.35], [x1 - 0.2, 2.2, 1.35], [x1 - 0.2, 2.66, 0.18], [x0 + 0.2, 2.66, 0.18], "#ffffff", { cell: CELLS.awning }); P.quad([x0 + 0.2, 1.98, 1.36], [x1 - 0.2, 1.98, 1.36], [x1 - 0.2, 2.2, 1.36], [x0 + 0.2, 2.2, 1.36], "#ffffff", { cell: CELLS.awning });
      for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { const x = m * (1.5 + i * 1.02), c = ["#d8402e", "#f0a53a", "#7aa83a", "#e8d24a", "#b8476a", "#f07a3a"][(i + (m > 0 ? 3 : 0)) % 6]; P.box(0.92, 0.5, 0.6, x, 0.3, 0.5, "#a8794a", { shade: [0.7, 1] }); for (let q = 0; q < (low ? 3 : 6); q++) P.add(new T.OctahedronGeometry(0.11), c, { at: [x - 0.36 + (q % 4) * 0.24, 0.6, 0.36 + Math.floor(q / 4) * 0.26] }); }
      window_(-3, 4.65, 1.15, 1.4, STONE, "lit1"); window_(0, 4.65, 1.15, 1.4, STONE); window_(3, 4.65, 1.15, 1.4, STONE, "lit0"); roof(x0, x1, h0 + 0.3, 2.5, D, sl); stack(x1 - 0.5, h0 + 2.8, -D / 2, br, 0.8); if (!low) { P.box(0.62, 0.9, 0.04, 2.2, 0.55, 2.5, "#23282b", { rot: [-0.2, 0.3, 0] }); P.box(0.52, 0.76, 0.02, 2.2, 0.56, 2.54, "#e9e2cc", { rot: [-0.2, 0.3, 0] }); }
    }
    if (o.model && L.shop !== undefined) { for (const m of [-1, 1]) if ((L.ends ?? 3) & (m < 0 ? 1 : 2)) inAll({ at: [(m * W) / 2, 0, -D / 2], rot: [0, (m * Math.PI) / 2, 0] }, () => shopEnd(L.shop! + (m < 0 ? 0 : 1), L.shop!)); }
    else if (o.model) for (const m of [-1, 1]) inAll({ at: [(m * W) / 2, 0, -D / 2], rot: [0, (m * Math.PI) / 2, 0] }, () => { window_(L.kind === "cottage" ? 0.4 : 0.7, 4.15, 0.75, 1.15, STONE); if (L.kind !== "terrace") window_(-1.5, 1.8, 0.8, 1.1, STONE); pipe(-2.6, 5, IRON); }); // its ends: a landing window, a small one below
    if (o.model) inAll({ at: [0, 0, -D], rot: [0, Math.PI, 0] }, () => { // its back: the kitchen, the bathroom, a back door
      const n = L.kind === "terrace" ? 3 : 2, w = W / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w; window_(x - w * 0.22, 1.75, 1.15, 1.2, STONE); if (i !== 1 || n === 3) P.panel(0.92, 2.05, x + w * 0.24, 1.1, 0.03, ["#e9e5da", "#3b5a4c", "#5a4636"][i], {}); window_(x - w * 0.2, 4.05, 1.05, 1.25, STONE); window_(x + w * 0.25, 4.05, 0.8, 1.05, STONE); if (i) pipe(x0 + i * w, 5, IRON); }
    });
    if (!low && L.kind !== "shop" && r() < 0.6) { const x = x0 + 0.6 + r(); P.rod([x, h0 + 3.1, -D / 2], [x, h0 + 4.5, -D / 2], 0.025, "#5a5f63", 3); for (let i = 0; i < 4; i++) P.box(0.6 - i * 0.07, 0.03, 0.03, x, h0 + 4.4, -D / 2 - 0.3 + i * 0.16, "#7c8388"); }
    return doors;
  }

  /** Long grass and wild flowers at the foot of a hedge: 8 m of it along x, its middle at 0. */
  function verge() {
    for (let i = 0; i < (low ? 9 : 20); i++) { const x = -4 + ((i + r()) / (low ? 9 : 20)) * 8, h = 0.24 + r() * 0.3, f = r(); card(f < 0.62 ? any(["tuft0", "tuft1", "tuft2"] as const) : f < 0.75 ? "fern" : any(["daisy", "gold", "red", "lavender"] as const), x, 0, -3.75 + (r() - 0.5) * 0.7, h * 1.4, h, r() * 3, "#ffffff", false); }
  }
  /** The roundabout: flower beds, a low brick wall round a stone football. */
  function island(rad: number) {
    const Z = -3.75, n = low ? 12 : 18, W = rad * 0.36, ring = (k: number, q: number): [number, number] => [Math.sin((k / n) * Math.PI * 2) * q, Z + Math.cos((k / n) * Math.PI * 2) * q];
    for (let i = 0; i < n; i++) {
      const [ax, az] = ring(i, W), [bx, bz] = ring(i + 1, W), [cx, cz] = ring(i, W - 0.34), [dx, dz] = ring(i + 1, W - 0.34), [ex, ez] = ring(i, W + 0.07), [fx, fz] = ring(i + 1, W + 0.07);
      B.quad([ax, 0, az], [bx, 0, bz], [bx, 0.62, bz], [ax, 0.62, az], tone(REDS[1], -0.04), { uv: LAYB, shade: [0.66, 1] }); P.quad([ex, 0.7, ez], [fx, 0.7, fz], [dx, 0.7, dz], [cx, 0.7, cz], STONE); P.quad([ex, 0.6, ez], [fx, 0.6, fz], [fx, 0.7, fz], [ex, 0.7, ez], tone(STONE, -0.06));
      P.quad([cx, 0.56, cz], [dx, 0.56, dz], [0, 0.6, Z], [0, 0.6, Z], "#4a3020"); // earth inside it
    }
    const F = FLOWERS, many = low ? 26 : 60; for (let i = 0; i < many; i++) { const a = (i / many) * 6.283, q = i % 2 ? W - 0.7 : W - 1.25, h = 0.42 + r() * 0.14; card(F[Math.floor(i / (many / 10)) % 5], Math.sin(a) * q, 0.56, Z + Math.cos(a) * q, h * 1.4, h); }
    const out = low ? 24 : 54; for (let i = 0; i < out; i++) { const a = (i / out) * 6.283, h = 0.34 + r() * 0.2; card(i % 4 === 0 ? "tuft1" : F[Math.floor(i / 9) % 5], Math.sin(a) * (W + 0.5), 0, Z + Math.cos(a) * (W + 0.5), h * 1.4, h); }
    // the plinth and the ball: twelve black panels on white stone
    P.cyl(0.95, 1.1, 0.9, 0, 0.95, Z, STONE, low ? 8 : 12, { shade: [0.8, 1] }); P.cyl(1.15, 1.15, 0.14, 0, 1.45, Z, tone(STONE, 0.05), low ? 8 : 12);
    const ico = new T.IcosahedronGeometry(1, 0).attributes.position, tips: P3[] = []; for (let i = 0; i < ico.count; i++) tips.push([ico.getX(i), ico.getY(i), ico.getZ(i)]);
    P.add(new T.IcosahedronGeometry(1.35, low ? 3 : 6), (x: number, y: number, z: number) => (Math.max(...tips.map((t) => (t[0] * x + t[1] * y + t[2] * z) / 1.35)) > 0.915 ? "#2a2d33" : "#f3eee0"), { at: [0, 2.78, Z], rot: [0.3, 0.5, 0] });
  }
  /** A hall, a church, a shed, a barn: the map's own size, in the street's bricks and slates. */
  function hall(q: { hx: number; hz: number; levels: number; use: number }) {
    const { hx, hz } = q, D = hz * 2, church = q.use === 4, shed = q.use === 3, h = shed ? 2.5 : church ? 5.4 : Math.max(1, q.levels) * 2.75 + 0.4, w: Wall = church ? { c: "#d9c7a0", wash: true } : { c: any(REDS) }, up = shed ? 1.1 : church ? hz * 1.25 : Math.min(2.8, hz * 0.62), sl = any(SLATES);
    const face = (len: number) => { // one wall's windows and way in
      if (shed) { P.panel(Math.min(2.3, len - 0.5), 2.05, 0, 1.05, 0.03, "#ffffff", { cell: CELLS.garage }); return; }
      const n = Math.max(1, Math.floor((len - 1) / (church ? 3.4 : 3.1)));
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (len / n); if (church) { window_(x, 2.9, 1.0, 2.6, WHITE, "lit1"); continue; } for (let f = 0; f < Math.max(1, q.levels); f++) { if (!f && i === n >> 1) { P.panel(1.7, 2.3, x, 1.2, 0.03, "#2f4f6b"); P.box(2.3, 0.14, 0.9, x, 2.55, 0.42, WHITE); continue; } window_(x, 1.75 + f * 2.75, Math.min(1.7, len / n - 0.8), 1.35, STONE); } }
    };
    for (const [ry, len, out] of [[0, hx * 2, 0], [Math.PI, hx * 2, 0], [Math.PI / 2, D, 1], [-Math.PI / 2, D, 1]] as const) inAll({ at: [ry === Math.PI / 2 ? hx : ry === -Math.PI / 2 ? -hx : 0, 0, ry === 0 ? 0 : ry === Math.PI ? -D : -hz], rot: [0, ry, 0] }, () => { wall(w, [-len / 2, 0], [len / 2, 0], 0, h); if (!(shed && ry !== 0)) if (!out || len > 6) face(len); });
    gable(w, hx, 1, h, h + up, -D, 0); gable(w, -hx, -1, h, h + up, -D, 0); roof(-hx, hx, h, up, D, sl);
    if (church) { const t = Math.min(3.6, D * 0.45), T0 = h + up + 2.5; for (const [ry, a, b] of [[0, 0, t / 2], [Math.PI / 2, t / 2, 0], [Math.PI, 0, -t / 2], [-Math.PI / 2, -t / 2, 0]] as const) inAll({ at: [hx + a, 0, -hz + b], rot: [0, ry, 0] }, () => { wall(w, [-t / 2, 0], [t / 2, 0], 0, T0); window_(0, T0 - 2, 0.9, 1.7, WHITE, "dark1"); }); const e = t / 2 + 0.2, c: P3 = [hx, T0 + 3.4, -hz]; for (const [a, b] of [[[-e, e], [e, e]], [[e, e], [e, -e]], [[e, -e], [-e, -e]], [[-e, -e], [-e, e]]]) S.quad([hx + a[0], T0 - 0.05, -hz + a[1]], [hx + b[0], T0 - 0.05, -hz + b[1]], c, c, sl, { uv: LAYS }); }
  }
  /** A shop of the high street: the corner shop's own build with its own colours, sign and windows; somebody lives over it. */
  function highShop(k: number, x0: number, x1: number, brick: Wall, body: (w: Wall, h: number, up: number) => void, sl: string, br: string) {
    const s = SHOPS[k % SHOPS.length], c = shopCells(k % SHOPS.length), W = x1 - x0, dark = tone(s.paint, -0.06), h0 = STREET_SIZES.eaves + 0.3, w: Wall = s.wash ? { c: s.wash, wash: true } : brick;
    wall(w, [x0, 0], [x1, 0], 2.9, h0); body(brick, h0, 2.5); P.box(W, 2.95, 0.12, 0, 1.47, 0, s.paint, { shade: [0.75, 1] }); P.box(W, 0.55, 0.16, 0, 0.27, 0.05, dark);
    for (const m of [-1, 1]) { Q.panel(3.1, 1.85, m * 2.75, 1.5, 0.075, "#ffffff", { cell: m < 0 ? c.a : c.b, lit: LIT }); P.box(0.22, 2.9, 0.12, m * (W / 2 - 0.12), 1.45, 0.08, s.trim, { shade: [0.7, 1] }); } door(0, s.door, 0.06);
    Q.panel(W - 0.5, 0.72, 0, 3.02, 0.2, "#ffffff", { cell: c.sign }); P.box(W, 0.86, 0.14, 0, 3.02, 0.1, dark); P.box(W + 0.1, 0.1, 0.34, 0, 3.5, 0.15, s.trim);
    if (s.awning) { Q.quad([x0 + 0.2, 2.2, 1.15], [x1 - 0.2, 2.2, 1.15], [x1 - 0.2, 2.66, 0.18], [x0 + 0.2, 2.66, 0.18], "#ffffff", { cell: c.awning }); Q.quad([x0 + 0.2, 1.98, 1.16], [x1 - 0.2, 1.98, 1.16], [x1 - 0.2, 2.2, 1.16], [x0 + 0.2, 2.2, 1.16], "#ffffff", { cell: c.awning }); }
    if (s.crates) for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { const x = m * (1.5 + i * 1.02), col = ["#d8402e", "#f0a53a", "#7aa83a", "#e8d24a", "#b8476a", "#f07a3a"][(i + (m > 0 ? 3 : 0)) % 6]; P.box(0.92, 0.5, 0.5, x, 0.3, 0.42, "#a8794a", { shade: [0.7, 1] }); for (let q = 0; q < (low ? 3 : 6); q++) P.add(new T.OctahedronGeometry(0.11), col, { at: [x - 0.36 + (q % 4) * 0.24, 0.6, 0.3 + Math.floor(q / 4) * 0.24] }); }
    if (s.pole) for (let i = 0; i < 6; i++) P.cyl(0.09, 0.09, 0.16, x1 - 0.5, 1.7 + i * 0.16, 0.36, i % 3 === 0 ? "#c8322b" : i % 3 === 1 ? "#f4f1e8" : "#2a4f9a", 7);
    window_(-3, 4.65, 1.15, 1.4, STONE, "lit1"); window_(0, 4.65, 1.15, 1.4, STONE); window_(3, 4.65, 1.15, 1.4, STONE); roof(x0, x1, h0, 2.5, 7.5, sl); stack(x1 - 0.5, h0 + 2.5, -3.75, br, 0.8);
  }

  /** The end wall of a row of shops, never bare: a painted board for the shop, ivy, or a side window under its own little awning. */
  function shopEnd(n: number, k: number) {
    const s = SHOPS[k % SHOPS.length], c = shopCells(k % SHOPS.length), sort = n % 3;
    if (sort === 0) { // the board: the shop's colours, its name, what it sells
      P.panel(5.7, 2.9, 0, 3.35, 0.03, s.trim); P.panel(5.45, 2.65, 0, 3.35, 0.045, s.paint); Q.panel(5.1, 0.72, 0, 4.15, 0.06, "#ffffff", { cell: c.sign });
      for (const m of [-1, 1]) { P.panel(1.72, 1.52, m * 1.35, 2.92, 0.055, s.trim); Q.panel(1.56, 1.36, m * 1.35, 2.92, 0.07, "#ffffff", { cell: m < 0 ? c.a : c.b, lit: LIT * 0.6 }); }
      pipe(-3.3, 5, IRON);
    } else if (sort === 1) { // ivy, climbing from one corner, with a window it leaves alone
      window_(1.6, 4.15, 0.95, 1.2, STONE); window_(1.6, 1.7, 1.15, 1.2, STONE);
      const uv = lay([1 / 1.1, 1 / 1.1]), step = low ? 0.9 : 0.5; let h = 5.6;
      for (let x = -3.7; x < 3.6; x += step) { const top = Math.max(0.5, x > 0.7 ? Math.min(h, x < 2.5 ? 0.85 : 1.4) : h), nx = Math.min(3.65, x + step), z = 0.07 + r() * 0.08; h = Math.max(0.7, h - step * (0.1 + r() * 0.75) + (r() < 0.25 ? 0.5 : 0)); H.quad([x - 0.06, 0, z + 0.06], [nx + 0.06, 0, z + 0.06], [nx + 0.03, top * (0.9 + r() * 0.12), z], [x, top, z], "#ffffff", { uv, shade: [0.6, 1.1] }); if (!low) card("fern", (x + nx) / 2, top - 0.28, z + 0.06, 0.6, 0.45, 0, "#ffffff", false); }
    } else { // a side window of the shop
      Q.panel(3.1, 1.85, 0.6, 1.5, 0.05, "#ffffff", { cell: c.a, lit: LIT }); P.box(3.4, 0.14, 0.2, 0.6, 0.5, 0.08, s.trim); P.box(3.4, 0.3, 0.14, 0.6, 2.6, 0.08, s.paint); for (const m of [-1, 1]) P.box(0.14, 2.1, 0.1, 0.6 + m * 1.62, 1.5, 0.06, s.paint);
      if (s.awning) { Q.quad([-1.1, 2.15, 0.9], [2.3, 2.15, 0.9], [2.3, 2.55, 0.1], [-1.1, 2.55, 0.1], "#ffffff", { cell: c.awning }); Q.quad([-1.1, 1.97, 0.91], [2.3, 1.97, 0.91], [2.3, 2.15, 0.91], [-1.1, 2.15, 0.91], "#ffffff", { cell: c.awning }); }
      for (const x of [-1.7, 1.3]) window_(x, 4.3, 0.95, 1.2, STONE); pipe(-3.3, 5, IRON);
    }
  }

  // ── the front garden: what divides it from the pavement, the path, beds, bins, a tree ──
  const EDGE = FRONT_GARDEN - 0.4, KERB = FRONT_GARDEN + 0.03;
  function garden(L: Lot, doors: number[]) {
    const c = Math.cos(L.ry), s = Math.sin(L.ry), F = 3.75, DX = L.car ? SHIFT : 0, world = (x: number, z: number): [number, number] => [L.x + c * (x + DX) + s * (z + F), L.z - s * (x + DX) + c * (z + F)], half = 6.22;
    if (L.shop !== undefined || L.hall || L.plot) return;
    if (L.kind === "shop") { pave(-half, half, 0, KERB, L); bin(4.6, 2.9, "#2b2e33"); if (!low) for (const x of [-4.6, -3.4]) { P.cyl(0.34, 0.27, 0.5, x, 0.27, 3.1, "#8e8b84", 8); card("red", x, 0.45, 3.1, 0.8, 0.6); } solids.push(boxSolid(...world(-3, 0.5), 1.6, 0.4, L.ry), boxSolid(...world(3, 0.5), 1.6, 0.4, L.ry)); return; }
    const gate = L.mine ? 0 : doors[doors.length > 1 && r() < 0.5 ? doors.length - 1 : 0], gw = L.mine ? 0.8 : 0.58, style = L.mine ? 1 : L.kind === "cottage" ? 2 : L.kind === "thirties" ? 0 : (L.i + (L.side > 0 ? 1 : 0)) % 3 === 0 ? 0 : 1;
    // the ways in: from the pavement to every door
    if (L.car) pave(3.05, 6.1, -3.2, KERB, L, 0); pave(gate - 0.6, gate + 0.6, 0, KERB, L);
    for (const d of doors) { if (Math.abs(d - gate) < 0.7) continue; pave(Math.min(d, gate) - 0.5, Math.max(d, gate) + 0.5, 0.75, 1.65, L); }
    const side = (a: number, b: number) => {
      if (b - a < 0.5) return; const m = (a + b) / 2, len = b - a, [wx, wz] = world(m, EDGE); if (o.mouth(wx, wz, 2.4)) { if (len > 3) { side(a, m); side(m, b); } return; }
      { const deep = style === 2 ? 0 : 0.25, [sx, sz] = world(m, EDGE - deep); solids.push(boxSolid(sx, sz, len / 2 - 0.12, 0.3 + deep, L.ry)); } // (the hedge behind the wall is solid too; the gate keeps a clear way in)
      if (style === 2) { // white pickets
        for (const y of [0.3, 0.72]) P.box(len, 0.07, 0.04, m, y, EDGE, WHITE); for (let x = a + 0.08; x < b; x += low ? 0.36 : 0.17) P.quad([x - 0.045, 0.06, EDGE + 0.04], [x + 0.045, 0.06, EDGE + 0.04], [x + 0.045, 0.95, EDGE + 0.04], [x - 0.045, 0.95, EDGE + 0.04], WHITE); return;
      }
      const wh = style === 1 ? 0.8 : 0.42; B.box(len, wh, 0.24, m, wh / 2, EDGE, tone(any(REDS), -0.08), { uv: LAYB, shade: [0.66, 1] }); P.box(len + 0.06, 0.09, 0.34, m, wh + 0.04, EDGE, STONE);
      for (const x of low ? [gate < m ? a + 0.18 : b - 0.18] : [a + 0.18, b - 0.18]) { B.box(0.36, wh + 0.34, 0.36, x, (wh + 0.34) / 2, EDGE, tone(REDS[1], -0.06), { uv: LAYB, shade: [0.66, 1] }); P.box(0.46, 0.12, 0.46, x, wh + 0.4, EDGE, STONE); }
      hedge(a + 0.1, b - 0.1, EDGE - 0.55, style === 1 ? 1.15 : 1.4, 0.62);
    };
    if (L.car) { side(-half + 0.05 - SHIFT, gate - gw); side(gate + gw, 2.95 - SHIFT); } else { side(-half + 0.05, gate - gw); side(gate + gw, half - 0.05); }
    if (!low && !L.car && !L.mine && style !== 2) { P.box(1.0, 0.06, 0.04, gate, 0.85, EDGE, IRON); P.box(1.0, 0.06, 0.04, gate, 0.2, EDGE, IRON); for (let x = -0.45; x < 0.5; x += low ? 0.3 : 0.15) P.box(0.03, 0.8, 0.03, gate + x, 0.5, EDGE, IRON); }
    // between you and next door
    if (r() < 0.8 && !low) { hedge(half - 0.28 - DX, half + 0.28 - DX, 1.1, 1.05, 2.9, true); const [x, z] = world(half - DX, 1.1); solids.push(boxSolid(x, z, 0.3, 1.47, L.ry)); }
    // under the windows, and round the edges
    const gap = (a: number, b: number) => doors.every((d) => b < d - 0.75 || a > d + 0.75), bz = L.kind === "bays" || L.kind === "villa" || L.kind === "thirties" ? 1.15 : 0.45;
    for (const [a, b] of L.kind === "terrace" ? [[-5.8, -3.9], [-1.6, 0.2], [2.5, 4.3]] : [[-4.9, -2], [2, 4.9]]) if (gap(a, b)) bed(a, b, bz, 0.7);
    if (!L.mine && !L.car) { const bx = half - 0.8; bin(bx, 0.7, any(["#2f6a40", "#2b2e33", "#2a5590"])); if (r() < 0.6) bin(bx - 0.7, 0.75, "#2b2e33"); }
    for (let i = 0; i < (low ? 4 : 14); i++) { const x = -half + r() * half * 2, z = r() < 0.5 ? EDGE + 0.2 + r() * 0.1 : 0.1 + r() * 0.2, h = 0.14 + r() * 0.2; if (Math.abs(x - gate) < gw + 0.2) continue; card(any(["tuft0", "tuft1", "tuft2"] as const), x, 0, z, h * 1.3, h); }
    if (flowers && !low && L.kind !== "cottage") for (const d of doors) if (r() < 0.6) { P.cyl(0.2, 0.15, 0.34, d + 0.85, 0.33, 0.35, "#c26a44", 8); card(any(FLOWERS), d + 0.85, 0.42, 0.35, 0.6, 0.5); }
    if (r() < o.toLet && !L.mine) { const [px, pz] = world(-4.6, 2.2); P.box(0.08, 2.4, 0.08, -4.6, 1.2, 2.2, "#e7e4dc"); P.panel(0.95, 0.66, -4.6, 2.1, 2.26, "#ffffff", { cell: CELLS.toLet }); solids.push({ k: "circle", x: px, z: pz, r: 0.08 }); }
    if (!L.car && !L.mine && (L.i + (L.side > 0 ? 0 : 1)) % 2 === 0) { const tx = gate > 0 ? -6 : 6, [x, z] = world(tx, 1.7); if (!o.mouth(x, z, 2)) { trees.push(x, z, 4.6 + r() * 1.6); solids.push({ k: "circle", x, z, r: 0.25 }); blocks.push({ s: L.s + along(L, tx), o: L.side * (HOUSE_OFF - HALF_DEEP - 1.7), hs: -1.5, ho: 1.5, h: 4.2 }); } }
  }
  const along = (L: Lot, x: number) => { const h = at(R, L.s).h; return x * (Math.cos(L.ry) * Math.sin(h) - Math.sin(L.ry) * Math.cos(h)); };
  /** Clipped leaves: a body with rounded shoulders, a ragged top. */
  function hedge(a: number, b: number, z: number, h: number, deep: number, thin = false) {
    const q = deep / 2, n = thin || low ? 1 : Math.max(1, Math.round((b - a) / 1.5)), tint = "#ffffff", uv = lay([1 / 1.1, 1 / 1.1]);
    for (let i = 0; i < n; i++) {
      const x0 = a + ((b - a) * i) / n, x1 = a + ((b - a) * (i + 1)) / n, hh = h * (0.95 + r() * 0.1), t = 0.12, u = 0.16, e = { uv, shade: [0.42, 0.96] as [number, number] };
      H.quad([x0, 0, z + q], [x1, 0, z + q], [x1, hh - u, z + q], [x0, hh - u, z + q], tint, e); if (!low) H.quad([x1, 0, z - q], [x0, 0, z - q], [x0, hh - u, z - q], [x1, hh - u, z - q], tint, e);
      H.quad([x0, hh - u, z + q], [x1, hh - u, z + q], [x1 - (i === n - 1 ? t : 0), hh, z + q - t], [x0 + (i ? 0 : t), hh, z + q - t], tint, { uv }); H.quad([x0 + (i ? 0 : t), hh, z + q - t], [x1 - (i === n - 1 ? t : 0), hh, z + q - t], [x1 - (i === n - 1 ? t : 0), hh, z - q + t], [x0 + (i ? 0 : t), hh, z - q + t], "#ffffff", { uv });
      if (i === 0) H.quad([x0, 0, z - q], [x0, 0, z + q], [x0, hh - u, z + q], [x0, hh - u, z - q], tint, e); if (i === n - 1) H.quad([x1, 0, z + q], [x1, 0, z - q], [x1, hh - u, z - q], [x1, hh - u, z + q], tint, e);
    }
  }

  const far = (L: Lot) => L.hall?.hz ?? HALF_DEEP, count = () => [B.tris, P.tris, G.tris, Q.tris].map((n) => n * 3);
  for (const L of o.lots) {
    const dx = L.car ? SHIFT : 0, hx = L.x + Math.cos(L.ry) * dx, hz = L.z - Math.sin(L.ry) * dx, hs = L.s + along(L, dx);
    inAll({ at: [hx + Math.sin(L.ry) * far(L), 0, hz + Math.cos(L.ry) * far(L)], rot: [0, L.ry, 0] }, () => {
      const d = house(L); used.house = count(); garden(L, d); used.garden = count();
      // the back garden's fence, seen between two houses
      if (o.model && !L.hall && !L.plot) { const z = -7.5 - 5.6, c = "#8a6a48"; P.quad([-6.2, 0, z], [6.2, 0, z], [6.2, 1.75, z], [-6.2, 1.75, z], c, { shade: [0.7, 1] }); P.quad([6.2, 0, z], [6.2, 0, -7.5], [6.2, 1.75, -7.5], [6.2, 1.75, z], tone(c, -0.05), { shade: [0.7, 1] }); }
    });
    const W = WIDTH[L.kind]; solids.push(boxSolid(hx, hz, W / 2, HALF_DEEP, L.ry));
    blocks.push({ s: hs, o: L.side * HOUSE_OFF, hs: W / 2, ho: 3.75, h: STREET_SIZES.eaves, top: STREET_SIZES.ridge }); blocks.push({ s: L.s, o: L.side * (HOUSE_OFF - HALF_DEEP - EDGE), hs: 6, ho: 0.2, h: 0.9 });
  }

  // ═════════════════════════════════ the sheet on the ground ═════════════════════════════════
  const s0 = Math.max(0, o.from - 1), s1 = o.to + 2, OFF = 17;
  function sheet(): HTMLCanvasElement {
    const W = low ? 1024 : 2048, Hh = low ? 320 : 640, px = W / (s1 - s0), py = Hh / (OFF * 2), c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d")!, q = rand(o.seed + 91);
    const X = (s: number) => (s - s0) * px, Y = (off: number) => (OFF - off) * py;
    const RH = ROAD_HALF, PV = RH + 2.2;
    // the gutter's dirt and what the tyres leave
    for (const m of [-1, 1]) { const l = g.createLinearGradient(0, Y(m * RH), 0, Y(m * (RH - 0.45))); l.addColorStop(0, "rgba(38,30,22,0.42)"); l.addColorStop(1, "rgba(38,30,22,0)"); g.fillStyle = l; g.fillRect(0, Math.min(Y(m * RH), Y(m * (RH - 0.45))), W, 0.45 * py); }
    // patches: a trench dug and filled, squares of newer tarmac, their black joints
    const patch = (s: number, off: number, l: number, w: number, col: string) => { g.fillStyle = col; g.fillRect(X(s), Y(off + w), l * px, w * py); for (let i = 0; i < l * w * 60; i++) { g.fillStyle = q() > 0.5 ? "rgba(255,250,240,0.1)" : "rgba(0,0,0,0.2)"; g.fillRect(X(s + q() * l), Y(off + q() * w), 1.4, 1.4); } g.strokeStyle = "rgba(12,12,14,0.5)"; g.lineWidth = 1.2; g.strokeRect(X(s), Y(off + w), l * px, w * py); };
    const many = poor ? 9 : o.step === 1 ? 7 : o.step === 2 ? 4 : 2; for (let i = 0; i < many; i++) { const s = s0 + 5 + ((i + q() * 0.7) / many) * (s1 - s0 - 12), m = q() < 0.5 ? 1 : -1, l = 1.4 + q() * 4.5, w = 0.9 + q() * 1.3; patch(s, m > 0 ? 0.5 + q() * 0.8 : -0.5 - w - q() * 0.8, l, w, q() < 0.6 ? "rgba(34,34,38,0.4)" : "rgba(128,126,124,0.3)"); }
    patch(s0 + 16.4, -RH, 0.55, RH * 2, "rgba(30,30,34,0.66)"); patch(s0 + 58, 0.2, 0.6, RH - 0.2, "rgba(30,30,34,0.6)");
    // cracks
    g.strokeStyle = "rgba(14,13,14,0.42)"; for (let i = 0; i < (poor ? 30 : 12); i++) { let s = s0 + q() * (s1 - s0), off = -RH + q() * RH * 2, a = q() * 6.3; g.lineWidth = low ? 0.5 : 0.7; g.beginPath(); g.moveTo(X(s), Y(off)); for (let k = 0; k < 16; k++) { const b = a + (q() - 0.5) * 2.2; s += Math.cos(b) * 0.17; off = Math.max(-RH, Math.min(RH, off + Math.sin(b) * 0.17)); g.lineTo(X(s), Y(off)); } g.stroke(); }
    // iron: manholes down the middle of a lane, drains in the gutter
    for (let s = s0 + 9; s < s1; s += 23) { const off = (Math.floor(s) % 2 ? 1 : -1) * 1.5; g.fillStyle = "rgba(30,30,32,0.9)"; g.beginPath(); g.ellipse(X(s), Y(off), 0.36 * px, 0.36 * py, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(170,162,150,0.8)"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(X(s), Y(off), 0.29 * px, 0.29 * py, 0, 0, 7); g.stroke(); g.strokeStyle = "rgba(150,142,130,0.55)"; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(X(s - 0.2), Y(off + k * 0.09)); g.lineTo(X(s + 0.2), Y(off + k * 0.09)); g.stroke(); } }
    for (let s = s0 + 14; s < s1; s += 26) for (const m of [-1, 1]) { g.fillStyle = "rgba(20,20,22,0.92)"; g.fillRect(X(s), Y(m * (RH - 0.24)) - 0.16 * py, 0.52 * px, 0.32 * py); g.fillStyle = "rgba(150,144,134,0.7)"; for (let k = 0; k < 5; k++) g.fillRect(X(s + 0.05 + k * 0.1), Y(m * (RH - 0.24)) - 0.13 * py, 1.2, 0.26 * py); }
    // oil, and damp on the pavement by the walls
    for (let i = 0; i < 26; i++) { const s = s0 + q() * (s1 - s0), off = (q() - 0.5) * PV * 2, w = 0.2 + q() * 0.7, l = g.createRadialGradient(X(s), Y(off), 0, X(s), Y(off), w * px); l.addColorStop(0, `rgba(24,20,18,${0.2 + q() * 0.25})`); l.addColorStop(1, "rgba(24,20,18,0)"); g.fillStyle = l; g.fillRect(X(s) - w * px, Y(off) - w * px, w * px * 2, w * px * 2); }
    // puddles after the shower: a wet dark edge, the sky lying in the middle
    const pools: [number, number, number, number][] = [[s0 + 12.5, -RH + 0.55, 1.7, 0.42], [s0 + 27, RH - 0.5, 2.2, 0.4], [s0 + 52, -RH + 0.5, 2.4, 0.42], [s0 + 71, RH - 0.55, 1.6, 0.45], [s0 + 23, RH + 1.2, 0.8, 0.34]];
    for (const [s, off, l, w] of pools) { if (s > s1 - 4) continue; const blob = (k: number) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, e = k * (0.86 + 0.1 * Math.sin(a * 2 + s) + 0.05 * Math.sin(a * 5 + off * 9)); const x = X(s + Math.cos(a) * l * e), y = Y(off + Math.sin(a) * w * e); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }; g.fillStyle = "rgba(28,26,28,0.45)"; blob(1.25); g.fill(); const sky = g.createLinearGradient(X(s - l), 0, X(s + l), 0); sky.addColorStop(0, "rgba(66,84,108,0.72)"); sky.addColorStop(0.45, "rgba(116,146,176,0.78)"); sky.addColorStop(0.62, "rgba(178,196,210,0.8)"); sky.addColorStop(1, "rgba(62,80,104,0.72)"); g.fillStyle = sky; blob(1); g.fill(); }
    // ── the shadows: everything's outline pushed along the ground away from the sun, drawn small and laid on soft ──
    const k = low ? 1 : 0.5, d = document.createElement("canvas"); d.width = W * k; d.height = Hh * k; const h = d.getContext("2d")!; h.scale(k, k); h.fillStyle = "#000";
    const [lx, ly, lz] = STREET_LIGHT.dir;
    const cast = (s: number, y: number): [number, number] => { const a = at(R, s).h; return [(-(lx * Math.sin(a) + lz * Math.cos(a)) / ly) * y, (-(lx * Math.cos(a) - lz * Math.sin(a)) / ly) * y]; };
    const hull = (p: [number, number][]) => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (l: [number, number][]) => { const u: [number, number][] = []; for (const v of l) { while (u.length > 1 && (u[u.length - 1][0] - u[u.length - 2][0]) * (v[1] - u[u.length - 2][1]) - (u[u.length - 1][1] - u[u.length - 2][1]) * (v[0] - u[u.length - 2][0]) <= 0) u.pop(); u.push(v); } u.pop(); return u; }; return [...half(p), ...half([...p].reverse())]; };
    const fill = (p: [number, number][]) => { h.beginPath(); hull(p).forEach(([s, off], i) => (i ? h.lineTo(X(s), Y(off)) : h.moveTo(X(s), Y(off)))); h.fill(); };
    for (const b of blocks) {
      if (b.hs < 0) { const [a, e] = cast(b.s, 1); for (let i = 0; i < 90; i++) { const y = 1.7 + q() * (b.h - 1.2), w = b.ho * Math.sqrt(q()) * (1 - Math.abs(y / b.h - 0.55) * 0.5), t = q() * 6.3, x = b.s + Math.cos(t) * w + a * y, f = b.o + Math.sin(t) * w + e * y, z = 0.16 + q() * 0.3; h.beginPath(); h.ellipse(X(x), Y(f), z * px, z * py, 0, 0, 7); h.fill(); } fill([[b.s - 0.09, b.o], [b.s + 0.09, b.o], [b.s - 0.09 + a * 2.4, b.o + e * 2.4], [b.s + 0.09 + a * 2.4, b.o + e * 2.4]]); continue; }
      const [a, e] = cast(b.s, b.h), c4: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [b.s + u * b.hs, b.o + v * b.ho]), p: [number, number][] = [...c4, ...c4.map(([s, off]) => [s + a, off + e] as [number, number])];
      if (b.top) { const [a2, e2] = cast(b.s, b.top); for (const u of [-1, 1]) p.push([b.s + u * b.hs + a2, b.o + e2]); }
      fill(p);
    }
    for (const [s, off] of o.lamps) { const [a, e] = cast(s, 6); fill([[s - 0.05, off], [s + 0.05, off], [s - 0.05 + a, off + e], [s + 0.05 + a, off + e]]); }
    // the dark where a wall meets the ground
    for (const b of blocks) if (b.hs > 0) for (const [w, al] of [[0.9, 0.16], [0.5, 0.2], [0.22, 0.24]]) { h.globalAlpha = al; h.fillRect(X(b.s - b.hs - w), Y(b.o + b.ho + w), (b.hs + w) * 2 * px, (b.ho + w) * 2 * py); } h.globalAlpha = 1;
    // the sky's blue in the shade, never black
    h.globalCompositeOperation = "source-in"; h.fillStyle = "#141634"; h.fillRect(0, 0, W, Hh); g.globalAlpha = 0.58; g.imageSmoothingEnabled = true; g.drawImage(d, 0, 0, W, Hh); g.globalAlpha = 1;
    // it fades out where the street ends
    g.globalCompositeOperation = "destination-out"; for (const m of [0, 1]) { const f = 5 * px, l = g.createLinearGradient(m ? W : 0, 0, m ? W - f : f, 0); l.addColorStop(0, "rgba(0,0,0,1)"); l.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = l; g.fillRect(m ? W - f : 0, 0, f, Hh); }
    return c;
  }
  function sheetMesh(): any {
    const pos: number[] = [], uv: number[] = [], nor: number[] = [], bands: [number, number, number][] = [[-OFF, -ROAD_HALF - 2.2, 0.036], [-ROAD_HALF - 2.2, -ROAD_HALF, 0.132], [-ROAD_HALF, ROAD_HALF, 0.012], [ROAD_HALF, ROAD_HALF + 2.2, 0.132], [ROAD_HALF + 2.2, OFF, 0.036]], n = Math.ceil((s1 - s0) / 4);
    for (const [a, b, y] of bands) for (let i = 0; i < n; i++) {
      const u0 = s0 + ((s1 - s0) * i) / n, u1 = s0 + ((s1 - s0) * (i + 1)) / n, q = [[u0, b], [u0, a], [u1, b], [u1, a]].map(([s, off]) => { const p = offsetAt(R, s, off); return [p.x, y, p.z, (s - s0) / (s1 - s0), (off + OFF) / (OFF * 2)]; });
      for (const k of [0, 1, 2, 1, 3, 2]) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3], q[k][4]); nor.push(0, 1, 0); }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const t = tex(T, sheet(), { aniso: o.aniso }), m = new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); own.push(t, m, g);
    const me = new T.Mesh(g, m); me.renderOrder = 1; me.name = "street-sheet"; return me;
  }

  let made: { built: any; paint: any; green: any; sign: (map: any) => any } | null = null;
  return {
    mats: () => made!,
    model: () => ({ bags: [B, P, G, Q].map((b) => b.data()), house: used.house, garden: used.garden }),
    paint: P, leaves: (g, tint) => { H.add(g, tint); }, solids, trees, paving,
    tris: () => [B.tris, P.tris, G.tris],
    finish(scene) {
      // brick, paint and leaves are dull: the plain light model, a good deal cheaper a pixel. It knows nothing of the
      // sky's picture, so what that adds in the shade is added here
      const sky = (sh: any) => { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.2, 0.17, 0.18);"); };
      const skied = (m: any) => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh: any) => { was.call(m, sh); sky(sh); }; const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${k}-street`; return m; };
      const kit: any = { mat: (color: string, k: any = {}) => { const m = new T.MeshLambertMaterial({ color }); for (const n of ["map", "side", "alphaTest"]) if (k[n] !== undefined) m[n] = k[n]; own.push(m); return m; } };
      const pic = (c: HTMLCanvasElement, repeat = true) => { const t = tex(T, c, { repeat, aniso: o.aniso }); own.push(t); return t; };
      const put = (b: Bag, m: any, name: string) => { if (b.empty) return; const me = b.mesh(m, { cast: false, name }); own.push(me.geometry); me.matrixAutoUpdate = false; scene.add(me); };
      // brick, slate and hedge are one draw: three tiles in one stack of pictures, each corner knowing which is its own
      const layers = [brickTile(), slateTile(), hedgeTile()], data = new Uint8Array(256 * 256 * 4 * 3); layers.forEach((c, i) => data.set(c.getContext("2d")!.getImageData(0, 0, 256, 256).data, i * 256 * 256 * 4));
      const stackT = new T.DataArrayTexture(data, 256, 256, 3); stackT.colorSpace = T.SRGBColorSpace; stackT.wrapS = stackT.wrapT = T.RepeatWrapping; stackT.magFilter = T.LinearFilter; stackT.minFilter = T.LinearMipmapLinearFilter; stackT.generateMipmaps = true; stackT.anisotropy = o.aniso; stackT.needsUpdate = true; own.push(stackT);
      const built = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); own.push(built);
      built.onBeforeCompile = (sh: any) => { sh.uniforms.tStack = { value: stackT }; sh.vertexShader = `attribute float aLit;\nvarying vec3 vStack;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vStack = vec3(uv, aLit);"); sh.fragmentShader = `precision highp sampler2DArray;\nuniform sampler2DArray tStack;\nvarying vec3 vStack;\n${sh.fragmentShader}`.replace("#include <map_fragment>", "diffuseColor.rgb *= texture(tStack, vec3(vStack.x, 1.0 - vStack.y, floor(vStack.z + 0.5))).rgb;"); sky(sh); };
      built.customProgramCacheKey = () => "street-built"; put(B, built, "street-built");
      const painted = skied(paintMat(kit, lit, { map: pic(streetPicture(o.kit ?? { shirt: "#b8322b", trim: "#f2efe6" }), false), side: T.DoubleSide })); put(P, painted, "street-paint");
      const green = skied(paintMat(kit, lit, { map: pic(growPicture(1.35), false), side: T.DoubleSide, alphaTest: 0.36, card: true })); put(G, green, "street-green");
      made = { built, paint: painted, green, sign: (map) => { own.push(map); return skied(paintMat(kit, lit, { map, side: T.DoubleSide })); } };
      scene.add(sheetMesh());
    },
    dispose() { for (const x of own) x.dispose(); },
  };
}
