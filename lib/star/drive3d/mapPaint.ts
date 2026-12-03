/**
 * THE MAP'S PAINT (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "The map").
 *
 * Harry, 3 Dec: "I don't like how flat the map is, let's give it some textures."
 *
 * One painter for three things: the mini-map, the flat full map (weak phones) and the top of the 3D map's
 * board (./map3d.ts). Everything is drawn in code on a 2D canvas: grass with patches of light and dark, parks
 * and fields, roads with a pale kerb and a centre line on the main roads, every building as a small block
 * with a shadow, tree dots. And the place ICONS (a house, a cone, a bag, a die, a stadium …): no letters.
 *
 * No three.js, no React, no files. North is up; +x of the world is to the LEFT (the game's left is +x).
 */
import type { DriveMapData } from "./scene";
import type { MapPlace } from "./mapPlaces";
import type { PlaceIconId } from "./placeDefs";
import { cellMid, FOG_CELL, type Fog } from "../towns/fog";

export const MAP_PAD_M = 28;

export interface PaintedMap { cv: HTMLCanvasElement; s: number; x0: number; z0: number; x1: number; z1: number; w: number; h: number }

export interface PaintOpts {
  /** Pixels per metre. */
  s: number;
  /** Draw each building as a block (the flat maps). The 3D board stands real pieces there: it wants only the shadows. */
  blocks?: boolean;
  /** Extra margin round the roads (m). */
  pad?: number;
  /** A pale inlaid line round the edge (the 3D board). */
  border?: boolean;
  /** Towns (../towns/fog.ts): grey over what you have not seen. */
  fog?: Fog;
}

// ───────────────────────── the fog (towns, 3 Dec 2026) ─────────────────────────

/** Where a painted map is: what the fog needs to lie on it. */
export interface PaintFrame { x1: number; z1: number; s: number; w: number; h: number }

/**
 * The fog over a painted map, as its own canvas (the same size): the parts of town you have not seen are a flat
 * grey-green with their streets drawn faint grey; what you have seen is cut out of it with soft edges. The
 * mini-map keeps this canvas and cuts more out of it as you pass (`eraseFogCell`): that is the reveal.
 */
export function fogLayer(data: Pick<DriveMapData, "lines" | "island">, f: PaintFrame, fog: Fog): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = f.w; cv.height = f.h;
  const g = cv.getContext("2d")!;
  const X = (x: number) => (f.x1 - x) * f.s, Y = (z: number) => (f.z1 - z) * f.s;
  g.fillStyle = "#59625b"; g.fillRect(0, 0, f.w, f.h);
  // a little grain, so it reads as paper, not a hole
  const r = rng(4242), n = Math.min(9000, Math.round((f.w * f.h) / 90));
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; g.fillRect(r() * f.w, r() * f.h, 1.4, 1.4); }
  // the streets, faint: you can see there is a town, not what is in it
  g.lineCap = "round"; g.lineJoin = "round";
  for (const l of data.lines) {
    if (l.reach === false) continue;
    g.strokeStyle = l.main ? "rgba(196,202,198,.62)" : "rgba(176,184,180,.5)";
    g.lineWidth = Math.max(l.main ? 2.4 : 1.6, l.w * f.s * (l.main ? 0.85 : 0.7));
    g.beginPath(); for (let i = 0; i + 1 < l.pts.length; i += 2) { if (i) g.lineTo(X(l.pts[i]), Y(l.pts[i + 1])); else g.moveTo(X(l.pts[i]), Y(l.pts[i + 1])); } g.stroke();
  }
  g.strokeStyle = "rgba(196,202,198,.5)"; g.lineWidth = Math.max(1.2, 1.2 * f.s);
  g.beginPath(); g.arc(X(data.island.x), Y(data.island.z), data.island.r * f.s, 0, 6.3); g.stroke();
  for (const i of fog.cells()) eraseFogCell(g, f, i, 1);
  return cv;
}

/** Cut one seen square out of the fog: a soft round hole `k` (0 to 1) of its full size. */
export function eraseFogCell(g: CanvasRenderingContext2D, f: PaintFrame, i: number, k: number) {
  const [mx, mz] = cellMid(i);
  const x = (f.x1 - mx) * f.s, y = (f.z1 - mz) * f.s, R = FOG_CELL * 0.95 * f.s * Math.max(0.05, k);
  g.save();
  g.globalCompositeOperation = "destination-out";
  const gr = g.createRadialGradient(x, y, R * 0.55, x, y, R);
  gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 6.3); g.fill();
  g.restore();
}

/** A place you have not found yet: a grey disc with a dashed rim and a "?". */
export function drawUnknownBadge(g: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  g.save();
  g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.arc(cx + r * 0.12, cy + r * 0.2, r * 1.02, 0, 6.3); g.fill();
  const gr = g.createLinearGradient(cx, cy - r, cx, cy + r); gr.addColorStop(0, "#c9ced4"); gr.addColorStop(1, "#7d8590");
  g.globalAlpha = 0.9; g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill(); g.globalAlpha = 1;
  g.lineWidth = Math.max(1.1, r * 0.15); g.strokeStyle = "rgba(8,10,16,.85)"; g.setLineDash([r * 0.5, r * 0.36]);
  g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#1f252d"; g.font = `900 ${Math.round(r * 1.25)}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("?", cx, cy + r * 0.06);
  g.restore();
}

const rng = (seed: number) => { let a = seed >>> 0 || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

const AREA_FILL: Record<string, string> = {
  grass: "#5f9a4a", park: "#62a34c", pitch: "#4f9a44", wood: "#35683a", farmland: "#9a9b4f", meadow: "#7ba552", parking: "#6d7178", yard: "#8f8672", water: "#3f86c4",
};
const ROOFS = ["#b9573d", "#8c8f99", "#c98a5a", "#a2493a", "#70757f", "#d0b08a"];

/** The whole map, painted once. */
export function paintMap(data: DriveMapData, o: PaintOpts): PaintedMap {
  const pad = o.pad ?? MAP_PAD_M, s = o.s;
  const x0 = data.bounds[0] - pad, z0 = data.bounds[1] - pad, x1 = data.bounds[2] + pad, z1 = data.bounds[3] + pad;
  const cv = document.createElement("canvas");
  cv.width = Math.ceil((x1 - x0) * s); cv.height = Math.ceil((z1 - z0) * s);
  const W = cv.width, H = cv.height;
  const g = cv.getContext("2d")!;
  const X = (x: number) => (x1 - x) * s, Y = (z: number) => (z1 - z) * s;
  const r = rng(977);

  // ── the ground: a green that is not one green ──
  g.fillStyle = "#4c8a3f"; g.fillRect(0, 0, W, H);
  const blobs = Math.round((W * H) / (90 * 90 * s * s / 1.6));
  for (let i = 0; i < blobs; i++) {
    const bx = r() * W, by = r() * H, br = (18 + r() * 46) * s;
    const light = r() < 0.5;
    const gr = g.createRadialGradient(bx, by, 0, bx, by, br);
    gr.addColorStop(0, light ? "rgba(150,200,96,.26)" : "rgba(28,74,40,.28)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  // fine grain: short flecks, light and dark
  const flecks = Math.min(26000, Math.round(W * H / 55));
  for (let i = 0; i < flecks; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(190,230,130,.16)" : "rgba(16,50,26,.18)";
    g.fillRect(r() * W, r() * H, 1 + r() * 1.6, 1 + r() * 1.6);
  }

  // ── parks, fields, woods, car parks ──
  const ring = (pts: number[]) => { g.beginPath(); for (let i = 0; i + 1 < pts.length; i += 2) { if (i) g.lineTo(X(pts[i]), Y(pts[i + 1])); else g.moveTo(X(pts[i]), Y(pts[i + 1])); } g.closePath(); };
  for (const a of data.areas ?? []) {
    if (a.ring.length < 6) continue;
    ring(a.ring);
    g.fillStyle = AREA_FILL[a.kind] ?? AREA_FILL.grass; g.globalAlpha = a.kind === "grass" ? 0.55 : 0.82; g.fill(); g.globalAlpha = 1;
    if (a.kind === "farmland" || a.kind === "pitch" || a.kind === "wood") {
      // a field's furrows, a pitch's mown stripes, a wood's canopy dots
      g.save(); g.clip();
      let mnx = 1e9, mnz = 1e9, mxx = -1e9, mxz = -1e9;
      for (let i = 0; i + 1 < a.ring.length; i += 2) { mnx = Math.min(mnx, a.ring[i]); mxx = Math.max(mxx, a.ring[i]); mnz = Math.min(mnz, a.ring[i + 1]); mxz = Math.max(mxz, a.ring[i + 1]); }
      if (a.kind === "wood") {
        const n = Math.min(260, Math.round((mxx - mnx) * (mxz - mnz) / 45));
        for (let i = 0; i < n; i++) { const tx = X(mnx + r() * (mxx - mnx)), ty = Y(mnz + r() * (mxz - mnz)), tr = (2.2 + r() * 2) * s; g.fillStyle = r() < 0.5 ? "rgba(22,58,34,.6)" : "rgba(86,140,70,.5)"; g.beginPath(); g.arc(tx, ty, tr, 0, 6.3); g.fill(); }
      } else {
        const step = (a.kind === "pitch" ? 5 : 3.2) * s;
        g.fillStyle = a.kind === "pitch" ? "rgba(255,255,255,.1)" : "rgba(70,60,20,.2)";
        for (let px = X(mxx), k = 0; px < X(mnx); px += step, k++) if (k % 2 === 0) g.fillRect(px, Y(mxz), a.kind === "pitch" ? step : step * 0.35, Y(mnz) - Y(mxz));
      }
      g.restore();
    }
    ring(a.ring); g.strokeStyle = "rgba(20,48,26,.35)"; g.lineWidth = Math.max(1, 0.5 * s); g.stroke();
  }

  // ── buildings: the shadow first (it falls down-right), then the block ──
  const bl = data.bldg ?? [];
  const sh = Math.max(1.2, 1.5 * s);
  g.fillStyle = "rgba(10,24,14,.42)";
  for (const b of bl) { g.save(); g.translate(sh, sh * 1.15); ring(b.ring); g.fill(); g.restore(); }
  if (o.blocks !== false) {
    bl.forEach((b, i) => {
      ring(b.ring);
      g.fillStyle = ROOFS[(b.tint ?? i) % ROOFS.length]; g.fill();
      g.strokeStyle = "rgba(255,244,220,.5)"; g.lineWidth = Math.max(0.8, 0.45 * s); g.stroke();
    });
  }

  // ── trees ──
  const tr = data.trees ?? [];
  for (let i = 0; i + 1 < tr.length; i += 2) {
    const tx = X(tr[i]), ty = Y(tr[i + 1]), rad = Math.max(1.3, 2.3 * s);
    g.fillStyle = "rgba(10,30,16,.35)"; g.beginPath(); g.arc(tx + rad * 0.45, ty + rad * 0.5, rad, 0, 6.3); g.fill();
    g.fillStyle = "#2f6b37"; g.beginPath(); g.arc(tx, ty, rad, 0, 6.3); g.fill();
    g.fillStyle = "rgba(150,205,110,.55)"; g.beginPath(); g.arc(tx - rad * 0.3, ty - rad * 0.3, rad * 0.45, 0, 6.3); g.fill();
  }

  // ── roads: kerb, tarmac, then the main roads' centre line ──
  g.lineCap = "round"; g.lineJoin = "round";
  const line = (pts: number[]) => { g.beginPath(); for (let i = 0; i + 1 < pts.length; i += 2) { if (i) g.lineTo(X(pts[i]), Y(pts[i + 1])); else g.moveTo(X(pts[i]), Y(pts[i + 1])); } g.stroke(); };
  const wOf = (l: DriveMapData["lines"][number]) => Math.max(l.main ? 3.2 : 2, l.w * s * (l.main ? 1 : 0.9));
  const kerb = Math.max(1.1, 0.9 * s);
  const soft = (l: DriveMapData["lines"][number]) => l.kind === "track" || l.kind === "service";
  // a dark line under everything, so a road looks cut into the ground
  g.strokeStyle = "rgba(12,28,16,.45)";
  for (const l of data.lines) if (l.reach !== false) { g.lineWidth = wOf(l) + kerb * 2 + Math.max(1, 0.8 * s); g.save(); g.translate(0, Math.max(0.6, 0.5 * s)); line(l.pts); g.restore(); }
  for (const main of [false, true]) {
    // a street you cannot get to from your own road is drawn faint, with no kerb
    for (const l of data.lines) if (l.main === main) {
      if (l.reach === false) { g.strokeStyle = "rgba(60,84,58,.9)"; g.lineWidth = wOf(l); line(l.pts); continue; }
      g.strokeStyle = soft(l) ? "#b9ad8c" : "#e8e2cf"; g.lineWidth = wOf(l) + kerb * 2; line(l.pts);
    }
    for (const l of data.lines) if (l.main === main && l.reach !== false) {
      g.strokeStyle = l.main ? "#59606c" : soft(l) ? "#9c8f72" : "#69707c"; g.lineWidth = wOf(l); line(l.pts);
    }
  }
  g.strokeStyle = "#f6e7a6"; g.lineWidth = Math.max(0.9, 0.42 * s); g.setLineDash([3.2 * s, 3.4 * s]); g.lineCap = "butt";
  for (const l of data.lines) if (l.main && l.kind !== "ring") line(l.pts);
  g.setLineDash([]); g.lineCap = "round";

  // the roundabout's island: grass, a kerb, a bush
  { const ix = X(data.island.x), iy = Y(data.island.z), ir = data.island.r * s;
    g.fillStyle = "#e8e2cf"; g.beginPath(); g.arc(ix, iy, ir + kerb * 0.6, 0, 6.3); g.fill();
    g.fillStyle = "#58a04a"; g.beginPath(); g.arc(ix, iy, ir, 0, 6.3); g.fill();
    g.fillStyle = "#2f6b37"; g.beginPath(); g.arc(ix, iy, ir * 0.45, 0, 6.3); g.fill(); }

  // towns: the parts of town you have not been to, grey, their streets faint
  if (o.fog) g.drawImage(fogLayer(data, { x1, z1, s, w: W, h: H }, o.fog), 0, 0);

  if (o.border) {
    const m = pad * 0.32 * s;
    g.strokeStyle = "rgba(246,231,166,.8)"; g.lineWidth = Math.max(2, 1.1 * s); g.strokeRect(m, m, W - m * 2, H - m * 2);
    g.strokeStyle = "rgba(14,40,22,.55)"; g.lineWidth = Math.max(1, 0.5 * s); g.strokeRect(m + 1.6 * s, m + 1.6 * s, W - (m + 1.6 * s) * 2, H - (m + 1.6 * s) * 2);
  }
  return { cv, s, x0, z0, x1, z1, w: W, h: H };
}

// ───────────────────────── the icons ─────────────────────────

/** A place's picture, drawn in a box 2r across round (cx, cy), in one colour. No letters. */
export function drawPlaceIcon(g: CanvasRenderingContext2D, id: PlaceIconId | "star" | "car" | "clock", cx: number, cy: number, r: number, ink = "#0b0d12") {
  g.save(); g.translate(cx, cy); g.scale(r, r);
  g.fillStyle = ink; g.strokeStyle = ink; g.lineJoin = "round"; g.lineCap = "round";
  const P = (...p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) { if (i) g.lineTo(p[i], p[i + 1]); else g.moveTo(p[i], p[i + 1]); } g.closePath(); };
  switch (id) {
    case "home": // a house: a roof, walls, a door left open (the gap)
      P(0, -0.82, 0.86, -0.06, 0.6, -0.06, 0.6, 0.72, 0.2, 0.72, 0.2, 0.22, -0.2, 0.22, -0.2, 0.72, -0.6, 0.72, -0.6, -0.06, -0.86, -0.06); g.fill();
      break;
    case "compound": // a training cone on its base, a stripe cut out, a ball beside it
      P(-0.28, -0.8, -0.02, -0.8, 0.16, -0.3, -0.46, -0.3); g.fill();
      P(-0.54, -0.1, 0.24, -0.1, 0.44, 0.44, -0.74, 0.44); g.fill();
      g.fillRect(-0.9, 0.52, 1.5, 0.24);
      g.beginPath(); g.arc(0.62, 0.02, 0.27, 0, 6.3); g.fill();
      break;
    case "highstreet": // a shopping bag with a handle
      g.lineWidth = 0.17; g.beginPath(); g.arc(0, -0.3, 0.3, Math.PI, 0); g.stroke();
      P(-0.62, -0.3, 0.62, -0.3, 0.72, 0.78, -0.72, 0.78); g.fill();
      break;
    case "casino": { // a die: a rounded square and three pips
      const q = 0.72, c = 0.2;
      g.beginPath(); g.moveTo(-q + c, -q); g.lineTo(q - c, -q); g.quadraticCurveTo(q, -q, q, -q + c); g.lineTo(q, q - c); g.quadraticCurveTo(q, q, q - c, q); g.lineTo(-q + c, q); g.quadraticCurveTo(-q, q, -q, q - c); g.lineTo(-q, -q + c); g.quadraticCurveTo(-q, -q, -q + c, -q); g.closePath(); g.lineWidth = 0.2; g.stroke();
      for (const [px, py] of [[-0.34, -0.34], [0, 0], [0.34, 0.34]]) { g.beginPath(); g.arc(px, py, 0.17, 0, 6.3); g.fill(); }
      break;
    }
    case "stadium": // a bowl from above: a thick oval, the pitch a bar in the middle
      g.lineWidth = 0.3; g.beginPath(); g.ellipse(0, 0, 0.72, 0.5, 0, 0, 6.3); g.stroke();
      g.fillRect(-0.3, -0.14, 0.6, 0.28);
      break;
    case "kart-track": // a chequered flag
      g.fillRect(-0.7, -0.8, 0.16, 1.6);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) g.fillRect(-0.5 + i * 0.4, -0.76 + j * 0.34, 0.4, 0.34);
      g.lineWidth = 0.08; g.strokeRect(-0.5, -0.76, 1.2, 1.02);
      break;
    case "cage-pitch": // a goal: the frame and its net
      g.lineWidth = 0.2; g.beginPath(); g.moveTo(-0.72, 0.66); g.lineTo(-0.72, -0.5); g.lineTo(0.72, -0.5); g.lineTo(0.72, 0.66); g.stroke();
      g.lineWidth = 0.08; for (const v of [-0.24, 0.24]) { g.beginPath(); g.moveTo(v, -0.5); g.lineTo(v, 0.6); g.stroke(); }
      for (const v of [-0.1, 0.3]) { g.beginPath(); g.moveTo(-0.72, v); g.lineTo(0.72, v); g.stroke(); }
      break;
    case "the-rec": // a tree
      g.beginPath(); g.arc(0, -0.26, 0.58, 0, 6.3); g.fill();
      g.fillRect(-0.12, 0.2, 0.24, 0.62);
      break;
    case "town-mural": // a paint roller
      g.fillRect(-0.74, -0.76, 1.3, 0.46);
      g.lineWidth = 0.13; g.beginPath(); g.moveTo(0.56, -0.53); g.lineTo(0.8, -0.53); g.lineTo(0.8, -0.02); g.lineTo(-0.02, -0.02); g.lineTo(-0.02, 0.2); g.stroke();
      g.fillRect(-0.15, 0.2, 0.28, 0.62);
      break;
    case "statue-plinth": // a figure with an arm up, on a block
      g.beginPath(); g.arc(0, -0.66, 0.18, 0, 6.3); g.fill();
      P(-0.2, -0.44, 0.2, -0.44, 0.16, 0.24, -0.16, 0.24); g.fill();
      g.lineWidth = 0.15; g.beginPath(); g.moveTo(0.14, -0.36); g.lineTo(0.5, -0.78); g.stroke();
      g.fillRect(-0.5, 0.3, 1, 0.5);
      break;
    case "studio": // a clapperboard: the striped arm tipped up, the slate under it
      g.save(); g.translate(-0.7, -0.3); g.rotate(-0.26); g.fillRect(0, -0.3, 1.5, 0.26); g.restore();
      g.fillRect(-0.7, -0.22, 1.4, 0.2);
      g.lineWidth = 0.16; g.strokeRect(-0.62, 0.06, 1.24, 0.66);
      g.fillRect(-0.4, 0.28, 0.8, 0.1); g.fillRect(-0.4, 0.48, 0.5, 0.1);
      break;
    case "office": // a tall block with rows of windows cut out
      g.lineWidth = 0.16; g.strokeRect(-0.5, -0.76, 1, 1.5);
      for (let i = 0; i < 3; i++) for (const x of [-0.3, 0.08]) g.fillRect(x, -0.56 + i * 0.36, 0.22, 0.2);
      g.fillRect(-0.12, 0.5, 0.24, 0.24);
      break;
    case "restaurant": // a fork and a knife
      g.lineWidth = 0.13;
      for (const x of [-0.56, -0.38, -0.2]) { g.beginPath(); g.moveTo(x, -0.8); g.lineTo(x, -0.3); g.stroke(); }
      g.beginPath(); g.moveTo(-0.56, -0.3); g.quadraticCurveTo(-0.38, -0.02, -0.2, -0.3); g.stroke();
      g.lineWidth = 0.17; g.beginPath(); g.moveTo(-0.38, -0.14); g.lineTo(-0.38, 0.8); g.stroke();
      g.beginPath(); g.moveTo(0.4, 0.8); g.lineTo(0.4, -0.8); g.quadraticCurveTo(0.74, -0.5, 0.62, 0.06); g.lineTo(0.4, 0.06); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0.4, 0.06); g.lineTo(0.4, 0.8); g.stroke();
      break;
    case "hospital": // a cross
      g.fillRect(-0.24, -0.76, 0.48, 1.52); g.fillRect(-0.76, -0.24, 1.52, 0.48);
      break;
    case "hotel": // a bed: the headboard, the pillow, the cover
      g.fillRect(-0.8, -0.5, 0.17, 1.2); g.fillRect(-0.8, 0.14, 1.6, 0.26); g.fillRect(0.63, 0.14, 0.17, 0.56);
      g.beginPath(); g.arc(-0.36, -0.1, 0.2, 0, 6.3); g.fill();
      P(-0.08, -0.22, 0.5, -0.22, 0.63, 0.1, -0.08, 0.1); g.fill();
      break;
    case "park": // two trees and a bench
      g.beginPath(); g.arc(-0.36, -0.3, 0.44, 0, 6.3); g.fill(); g.fillRect(-0.44, 0.06, 0.16, 0.7);
      g.beginPath(); g.arc(0.42, -0.02, 0.32, 0, 6.3); g.fill(); g.fillRect(0.36, 0.24, 0.12, 0.52);
      break;
    case "clock": // a clock face: the ring and two hands
      g.lineWidth = 0.22; g.beginPath(); g.arc(0, 0, 0.8, 0, 6.3); g.stroke();
      g.lineWidth = 0.2; g.beginPath(); g.moveTo(0, -0.5); g.lineTo(0, 0); g.lineTo(0.36, 0.2); g.stroke();
      break;
    case "star": {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.42 : 1; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      g.closePath(); g.fill();
      break;
    }
    case "car": // your car: an arrow
      P(0, -1, 0.72, 0.8, 0, 0.4, -0.72, 0.8); g.fill();
      break;
  }
  g.restore();
}

export interface BadgeState { dest?: boolean; picked?: boolean; far?: boolean }

/** A place's marker: a coloured disc with a lit top, a rim, its picture. Not built yet: grey and see-through. A
 *  story wants you there: a gold star on its shoulder. A temporary place (a mission): a small clock on the other. */
export function drawBadge(g: CanvasRenderingContext2D, p: Pick<MapPlace, "icon" | "colour" | "built" | "wanted" | "temp">, cx: number, cy: number, r: number, st: BadgeState = {}) {
  g.save();
  // the shadow it throws on the map
  g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.arc(cx + r * 0.12, cy + r * 0.2, r * 1.02, 0, 6.3); g.fill();
  const ghost = !p.built;
  g.globalAlpha = ghost ? 0.78 : st.far && !st.dest ? 0.88 : 1;
  const gr = g.createLinearGradient(cx, cy - r, cx, cy + r);
  if (ghost) { gr.addColorStop(0, "#c5cbd3"); gr.addColorStop(1, "#7c8591"); } else { gr.addColorStop(0, lighten(p.colour, 0.38)); gr.addColorStop(0.55, p.colour); gr.addColorStop(1, lighten(p.colour, -0.28)); }
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.fill();
  g.globalAlpha = 1;
  g.lineWidth = st.dest || st.picked ? Math.max(2, r * 0.26) : Math.max(1.1, r * 0.15);
  g.strokeStyle = st.dest ? "#fde047" : st.picked ? "#ffffff" : "rgba(8,10,16,.9)";
  if (ghost && !st.dest && !st.picked) g.setLineDash([r * 0.5, r * 0.36]);
  g.beginPath(); g.arc(cx, cy, r, 0, 6.3); g.stroke(); g.setLineDash([]);
  drawPlaceIcon(g, p.icon, cx, cy + r * 0.02, r * 0.62, ghost ? "#2b323c" : "#0b0d12");
  if (p.temp) {
    const sx = cx - r * 0.8, sy = cy - r * 0.76, sr = Math.max(4, r * 0.5);
    g.fillStyle = "#0b0d12"; g.beginPath(); g.arc(sx, sy, sr + 1.4, 0, 6.3); g.fill();
    g.fillStyle = "#fff7ed"; g.beginPath(); g.arc(sx, sy, sr, 0, 6.3); g.fill();
    drawPlaceIcon(g, "clock", sx, sy, sr * 0.82, "#c2410c");
  }
  if (p.wanted) {
    const sx = cx + r * 0.78, sy = cy - r * 0.78, sr = Math.max(4.2, r * 0.62);
    drawPlaceIcon(g, "star", sx, sy, sr + 1.5, "#0b0d12"); drawPlaceIcon(g, "star", sx, sy, sr, "#fde047");
  }
  g.restore();
}

function lighten(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
