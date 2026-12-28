/**
 * THE GARDEN "LIKE THE REC": EVERYTHING IT IS PAINTED WITH (recLook.ts says why it exists). Pictures made in code, so
 * nothing is downloaded: the flagstones, the gravel, the map that says which ground is where, the windows and washing
 * (one picture), and what grows low (one picture). Only pictures here: nothing in this file moves or draws a frame.
 */
import { cv, grassTile, mixHex, mudTile, noiseCanvas, panorama, patch, rand, tone } from "../cutscene/storyOutKit";
import type { RecLook } from "./recLook";

/** A picture as its bytes: red, green, blue and a fourth number (never multiplied into the colour, as a canvas would). */
import { BARN, COURSE, LANE, TRACK, trackPoint, YARD, type Rect } from "./levelLayout";

export interface Bytes { data: Uint8Array; w: number; h: number }

/** Draw something that must tile: again at the far side where it hangs over an edge. */
function wrapped(S: number, x: number, y: number, r: number, fn: (x: number, y: number) => void) {
  for (const dx of x < r ? [0, S] : x > S - r ? [0, -S] : [0]) for (const dy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) fn(x + dx, y + dy);
}

// ═════════════════════════════════ the flagstones ═════════════════════════════════

/** One tile of the flagstones is this many metres across. */
export const FLAG_METRES = 4.2;
/**
 * Old York stone, laid random: slabs of 0.3 to 0.9 m, no two the same shade, moss and grass in the joins, a few
 * cracked, lichen on them. The fourth number is how high the stone stands (0 in a joint): water lies in the low ones.
 */
export function flagTile(S = 1024, seed = 11): Bytes {
  const [c, g] = cv(S, S), [hc, h] = cv(S, S), r = rand(seed), N = 14, u = S / N, k = S / 1024;
  // the joints: wet earth, then moss
  g.fillStyle = "#33361f"; g.fillRect(0, 0, S, S); h.fillStyle = "#000"; h.fillRect(0, 0, S, S);
  const dab = (x: number, y: number, q: number) => { const e = r(); g.fillStyle = e < 0.24 ? `rgba(38,31,22,${0.4 + r() * 0.4})` : `hsla(${72 + r() * 30},${28 + r() * 22}%,${15 + r() * 21}%,${0.5 + r() * 0.45})`; g.beginPath(); g.ellipse(x, y, q, q * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); };
  for (let i = 0; i < 9000; i++) dab(r() * S, r() * S, (1.2 + r() * 3.2) * k);
  // lay the slabs: the biggest that fits, picked at random
  const used = new Uint8Array(N * N), at = (i: number, j: number) => (((j % N) + N) % N) * N + (((i % N) + N) % N);
  const sizes: [number, number][] = [[2, 2], [2, 3], [3, 2], [2, 2], [3, 3], [2, 1], [1, 2], [3, 2], [2, 3], [1, 1]];
  const slabs: [number, number, number, number][] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (used[at(i, j)]) continue;
    const s0 = Math.floor(r() * 9);
    for (let n = 0; n < 10; n++) {
      const [w, d] = n === 9 ? [1, 1] : sizes[(s0 + n) % 9]; let ok = true;
      for (let b = 0; b < d && ok; b++) for (let a = 0; a < w; a++) if (used[at(i + a, j + b)]) { ok = false; break; }
      if (!ok) continue;
      for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) used[at(i + a, j + b)] = 1;
      slabs.push([i, j, w, d]); break;
    }
  }
  const SHADES = ["#97907f", "#83817a", "#a39985", "#787a75", "#8d8475", "#8f8b84", "#a89d88", "#71746f", "#9a8f7c", "#857f74"];
  for (const [i, j, w, d] of slabs) {
    const base = SHADES[Math.floor(r() * SHADES.length)], jn = (2.6 + r() * 2.6) * k, x0 = i * u + jn, y0 = j * u + jn, W = w * u - jn * 2, D = d * u - jn * 2;
    const j4 = Array.from({ length: 8 }, () => (r() - 0.35) * 6 * k), rr = (3 + r() * 9) * k, top = 178 + r() * 70, tilt = r() * 6.28, cracked = r() < 0.045, sd = Math.floor(r() * 1e6), lich = r() < 0.35 ? 1 + Math.floor(r() * 4) : 0;
    const path = (q: CanvasRenderingContext2D, x: number, y: number, inset: number) => {
      const p: [number, number][] = [[x + j4[0] + inset, y + j4[1] + inset], [x + W - j4[2] - inset, y + j4[3] + inset], [x + W - j4[4] - inset, y + D - j4[5] - inset], [x + j4[6] + inset, y + D - j4[7] - inset]];
      q.beginPath();
      for (let n = 0; n < 4; n++) { const a = p[n], b = p[(n + 1) % 4], z = p[(n + 3) % 4], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lz = Math.hypot(z[0] - a[0], z[1] - a[1]), e = Math.min(rr, la / 3, lz / 3); const A: [number, number] = [a[0] + ((z[0] - a[0]) / lz) * e, a[1] + ((z[1] - a[1]) / lz) * e], B: [number, number] = [a[0] + ((b[0] - a[0]) / la) * e, a[1] + ((b[1] - a[1]) / la) * e]; if (n === 0) q.moveTo(...A); else q.lineTo(...A); q.quadraticCurveTo(a[0], a[1], ...B); }
      q.closePath();
    };
    for (const ox of i + w > N ? [0, -S] : [0]) for (const oy of j + d > N ? [0, -S] : [0]) {
      const q = rand(sd + 1), x = x0 + ox, y = y0 + oy, cx = x + W / 2, cy = y + D / 2, L = Math.hypot(W, D) / 2, dx = Math.cos(tilt), dy = Math.sin(tilt);
      g.save(); path(g, x, y, 0); g.fillStyle = base; g.fill(); g.clip();
      const l = g.createLinearGradient(cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L); l.addColorStop(0, "rgba(255,250,236,0.12)"); l.addColorStop(1, "rgba(20,20,24,0.16)"); g.fillStyle = l; g.fillRect(x, y, W, D);
      // the stone's own blotches and layers
      for (let n = 0; n < 9 + w * d * 3; n++) { const bx = x + q() * W, by = y + q() * D, br = (8 + q() * 46) * k, e = g.createRadialGradient(bx, by, 0, bx, by, br), dk = q() > 0.45; const col = dk ? "42,40,36" : q() > 0.5 ? "196,184,158" : "150,128,98"; e.addColorStop(0, `rgba(${col},${0.08 + q() * 0.13})`); e.addColorStop(1, `rgba(${col},0)`); g.fillStyle = e; g.fillRect(bx - br, by - br, br * 2, br * 2); }
      g.lineWidth = 1.1 * k;
      for (let n = 0; n < w * d * 0.5; n++) { const by = y + q() * D, am = (3 + q() * 9) * k, ph = q() * 7, a = q() * W * 0.6, len = W * (0.25 + q() * 0.5); g.strokeStyle = q() > 0.5 ? "rgba(30,28,26,0.13)" : "rgba(232,224,204,0.12)"; g.beginPath(); for (let e = 0; e <= 10; e++) { const px = x + a + (len * e) / 10, py = by + Math.sin(ph + e * 0.7) * am; if (e) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); }
      for (let n = 0; n < 130 * w * d; n++) { g.fillStyle = q() > 0.5 ? `rgba(24,23,22,${0.08 + q() * 0.2})` : `rgba(238,230,212,${0.05 + q() * 0.14})`; const e = (0.8 + q() * 1.6) * k; g.fillRect(x + q() * W, y + q() * D, e, e); }
      // lichen: pale, ragged rounds
      for (let n = 0; n < lich; n++) { const bx = x + q() * W, by = y + q() * D, br = (5 + q() * 13) * k; for (let m = 0; m < 26; m++) { const a = q() * 7, e = Math.sqrt(q()) * br; g.fillStyle = q() > 0.35 ? "rgba(196,198,170,0.3)" : "rgba(150,158,116,0.3)"; g.beginPath(); g.arc(bx + Math.cos(a) * e, by + Math.sin(a) * e, (1.4 + q() * 2.6) * k, 0, 7); g.fill(); } }
      if (cracked) { g.strokeStyle = "rgba(44,40,32,0.5)"; g.lineWidth = 0.9 * k; g.beginPath(); let px = x + W * (0.25 + q() * 0.5), py = y - 2; g.moveTo(px, py); while (py < y + D + 2) { px += (q() - 0.5) * 22 * k; py += (8 + q() * 16) * k; g.lineTo(px, py); } g.stroke(); }
      // muck comes in from the edges, and the edges are worn: lit along the top and left, dark along the bottom and right
      g.lineJoin = "round"; g.strokeStyle = "rgba(48,46,30,0.2)"; g.lineWidth = 15 * k; path(g, x, y, 0); g.stroke(); g.strokeStyle = "rgba(42,42,26,0.26)"; g.lineWidth = 7 * k; path(g, x, y, 0); g.stroke();
      g.strokeStyle = "rgba(255,250,232,0.3)"; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(x + 3 * k, y + D - 5 * k); g.lineTo(x + 3 * k, y + 3 * k); g.lineTo(x + W - 5 * k, y + 3 * k); g.stroke();
      g.strokeStyle = "rgba(10,10,8,0.5)"; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(x + 5 * k, y + D - 2 * k); g.lineTo(x + W - 2 * k, y + D - 2 * k); g.lineTo(x + W - 2 * k, y + 5 * k); g.stroke();
      g.restore();
      // how high it stands: each a little different and a little tipped, its edge rounded off
      for (const [ins, m] of [[0, 0.62], [2.2 * k, 0.84], [4.6 * k, 1]] as [number, number][]) { const e = h.createLinearGradient(cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L), a = Math.round((top + 14) * m), b = Math.round((top - 34) * m); e.addColorStop(0, `rgb(${a},${a},${a})`); e.addColorStop(1, `rgb(${b},${b},${b})`); h.fillStyle = e; path(h, x, y, ins); h.fill(); }
      h.save(); path(h, x, y, 5 * k); h.clip(); for (let n = 0; n < 5 * w * d; n++) { const bx = x + q() * W, by = y + q() * D, br = (6 + q() * 26) * k, e = h.createRadialGradient(bx, by, 0, bx, by, br); e.addColorStop(0, `rgba(0,0,0,${0.05 + q() * 0.13})`); e.addColorStop(1, "rgba(0,0,0,0)"); h.fillStyle = e; h.fillRect(bx - br, by - br, br * 2, br * 2); } h.restore();
    }
    // moss creeping over its edges, and the odd blade of grass standing out of the joint
    const per = 2 * (W + D);
    for (let n = 0; n < per * 0.085 / k; n++) { let e = r() * per, x = x0, y = y0; if (e < W) x += e; else if ((e -= W) < D) { x += W; y += e; } else if ((e -= D) < W) { x += W - e; y += D; } else y += D - (e - W); const q = (1.4 + r() * r() * 7.5) * k; wrapped(S, ((x % S) + S) % S, ((y % S) + S) % S, 10 * k, (a, b) => { dab(a + (r() - 0.5) * 3 * k, b + (r() - 0.5) * 3 * k, q); h.fillStyle = "rgba(40,40,40,0.5)"; h.beginPath(); h.arc(a, b, q * 0.8, 0, 7); h.fill(); }); }
    for (let n = 0; n < 3; n++) { if (r() > 0.5) continue; const x = (((x0 + r() * W) % S) + S) % S, y = (((y0 + (r() > 0.5 ? D : 0)) % S) + S) % S; for (let m = 0; m < 7; m++) { const a = r() * 6.28, len = (6 + r() * 15) * k; g.strokeStyle = `hsla(${74 + r() * 22},${36 + r() * 16}%,${26 + r() * 20}%,0.85)`; g.lineWidth = (1 + r()) * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 - 2, x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); } }
  }
  const a = g.getImageData(0, 0, S, S).data, b = h.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4);
  void c; void hc;
  for (let i = 0; i < S * S * 4; i += 4) { out[i] = a[i]; out[i + 1] = a[i + 1]; out[i + 2] = a[i + 2]; out[i + 3] = b[i]; }
  return { data: out, w: S, h: S };
}

/** Wet gravel for the car park and the yard: pebbles, buff and grey, with grit between. */
export function gravelTile(S = 512, seed = 5): HTMLCanvasElement {
  const [c, g] = cv(S, S), r = rand(seed);
  g.fillStyle = "#5b554a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) {
    const x = r() * S, y = r() * S, q = 2.2 + r() * r() * 6.5, a = r() * 3, e = 0.6 + r() * 0.35, l = 34 + r() * 30, hue = r() < 0.7 ? 34 + r() * 10 : 210;
    wrapped(S, x, y, 12, (p, o) => { g.fillStyle = "rgba(20,18,14,0.5)"; g.beginPath(); g.ellipse(p + 0.9, o + 1.3, q, q * e, a, 0, 7); g.fill(); g.fillStyle = `hsl(${hue},${hue > 100 ? 4 : 12}%,${l}%)`; g.beginPath(); g.ellipse(p, o, q, q * e, a, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.13)"; g.beginPath(); g.ellipse(p - q * 0.25, o - q * 0.25, q * 0.5, q * e * 0.4, a, 0, 7); g.fill(); });
  }
  return c;
}
export { grassTile, mudTile };

// ═════════════════════════════════ which ground is where ═════════════════════════════════

/** The map's place in the garden: x0, z0, wide, deep (metres). One pixel is 4 cm at 1024. */
export const MAP_RECT: [number, number, number, number] = [-20, -20, 40, 40];
export interface Puddle { x: number; z: number; rx: number; rz: number; turn?: number; k?: number }
/** Where water lies. The first is what you see at your feet as you come in from the gate. */
export const PUDDLES: Puddle[] = [
  { x: -0.1, z: 14.15, rx: 1.12, rz: 0.84, turn: 0.2, k: 1 }, { x: 0.75, z: 7.5, rx: 0.9, rz: 0.6, turn: -0.4 }, { x: -0.6, z: 5.0, rx: 1.05, rz: 0.62, turn: 0.2 }, { x: 0.6, z: 2.3, rx: 1.0, rz: 0.6 },
  { x: -0.9, z: 10.6, rx: 0.55, rz: 0.4, turn: 0.5 }, { x: -2.6, z: -5.2, rx: 1.3, rz: 0.7, turn: 0.2 }, { x: 1.9, z: -7.3, rx: 1.2, rz: 0.6, turn: -0.2 },
  // the worn patch in front of his goal, the paddock's gateway, the car park
  { x: -4.35, z: 10.75, rx: 0.62, rz: 0.98, turn: 0.15 }, { x: -6.5, z: 6.6, rx: 0.95, rz: 0.55, turn: 1.2 }, { x: 7.3, z: 10.9, rx: 1.5, rz: 0.75, turn: 0.3 }, { x: 13.2, z: 11.3, rx: 1.2, rz: 0.8, turn: -0.5 },
];
/** Red: mud. Green: water. Blue: flagstones. Fourth: gravel. */
export function groundMap(S = 1024): Bytes {
  const [x0, z0, wd] = MAP_RECT, M = S / wd, X = (x: number) => (x - x0) * M, Z = (z: number) => (z - z0) * M, out = new Uint8Array(S * S * 4);
  const layer = (n: number, draw: (g: CanvasRenderingContext2D) => void) => { const [, g] = cv(S, S); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); draw(g); const d = g.getImageData(0, 0, S, S).data; for (let i = 0; i < S * S; i++) out[i * 4 + n] = d[i * 4]; };
  const soft = (g: CanvasRenderingContext2D, ax: number, az: number, bx: number, bz: number, v = 1, blur = 0.16) => { g.save(); g.filter = `blur(${blur * M}px)`; g.fillStyle = `rgba(255,255,255,${v})`; g.fillRect(X(ax), Z(az), (bx - ax) * M, (bz - az) * M); g.restore(); };
  const worn = (g: CanvasRenderingContext2D, pts: [number, number][], wide: number, v: number) => { g.save(); g.filter = `blur(${0.22 * M}px)`; g.strokeStyle = `rgba(255,255,255,${v})`; g.lineWidth = wide * M; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(X(a), Z(b)) : g.moveTo(X(a), Z(b)))); g.stroke(); g.restore(); };
  layer(0, (g) => {
    const p = (x: number, z: number, rx: number, rz: number, v: number, core = 0.3, t = 0) => patch(g, X(x), Z(z), rx * M, rz * M, v, core, t);
    // where he practises: the goalmouth, where he shoots from, and the run between
    p(-4.75, 10.7, 1.1, 1.7, 0.95, 0.4); p(-3.5, 10.9, 1.4, 1.0, 0.66, 0.2, 0.15); p(-2.55, 11.1, 0.85, 0.7, 0.74);
    worn(g, [[-1.3, 12.0], [-2.4, 11.3], [-4.2, 10.8]], 0.5, 0.6);
    // under the washing line and along it, the way over the grass to the paddock's gate, and the edge of the path where everybody cuts the corner
    p(-3.3, 4.75, 1.3, 0.55, 0.7, 0.25, 0.15); p(-4.9, 4.4, 1.0, 0.45, 0.5); worn(g, [[-1.35, 5.4], [-2.2, 5.1], [-3.2, 4.85]], 0.45, 0.6); worn(g, [[-1.35, 6.7], [-3.2, 6.35], [-5.0, 6.55], [-6.6, 6.5]], 0.62, 0.78);
    worn(g, [[1.4, 7.6], [2.6, 7.0], [3.6, 6.2]], 0.42, 0.62); worn(g, [[1.35, 3.6], [2.4, 3.3], [3.4, 3.1]], 0.5, 0.55); worn(g, [[-1.4, 1.2], [-2.4, 0.4], [-3.0, -0.6]], 0.55, 0.6);
    worn(g, [[1.3, 14.6], [3.2, 13.6], [5.6, 12.6]], 0.55, 0.62);
    for (const [x, z] of [[-1.5, 14.8], [1.5, 12.2], [-1.5, 4.4], [1.5, 5.0], [-1.45, 11.4]]) p(x, z, 0.55, 1.1, 0.6);
    // the paddock: hooves, and its gateway worst of all
    p(-6.9, 6.5, 1.7, 1.5, 0.95, 0.4); p(-9.4, 6.8, 3.0, 2.4, 0.66, 0.2); p(-11.6, 5.8, 1.9, 2.6, 0.8, 0.3); p(-7.8, 11.4, 1.5, 0.9, 0.8); p(-11.0, 2.0, 1.6, 1.1, 0.6);
    // round the gazebo and the table
    p(7.2, 2.2, 0.8, 1.3, 0.62); p(6.6, -1.4, 1.3, 0.8, 0.6); p(6.6, -5.0, 1.2, 0.7, 0.55);
  });
  layer(1, (g) => { for (const p of PUDDLES) { patch(g, X(p.x), Z(p.z), p.rx * M, p.rz * M, p.k ?? 0.96, 0.4, p.turn ?? 0); patch(g, X(p.x + p.rx * 0.55), Z(p.z + p.rz * 0.4), p.rx * 0.6 * M, p.rz * 0.6 * M, 0.6, 0.3); } });
  layer(2, (g) => {
    // the way in from the gate to the shop, its sides eaten by the grass; the court round the fountain and in front of the shop
    soft(g, -1.36, -10, 1.36, 20); soft(g, -4.25, -11, 4.25, -2.5); soft(g, -2.75, -5, 2.75, 0.55); soft(g, -7.2, -6.75, 0, -4.85); soft(g, 0, 1.3, 7.15, 3.1);
    soft(g, 4, -6.72, 12.55, -5.28); soft(g, 10.45, -11.8, 12.55, -6); soft(g, -10.85, -2.52, -2.6, -1.08); soft(g, -10.85, -10.25, -9.35, -1.6); soft(g, 1.3, 5.9, 16.6, 7.3);
    // a stone or two gone, and the grass come up in their place
    g.globalCompositeOperation = "multiply";
    for (const [x, z, q] of [[-1.25, 10.3, 0.42], [1.3, 13.6, 0.38], [1.25, 6.9, 0.34], [-1.3, 3.2, 0.44], [-1.2, 15.6, 0.34], [1.32, 0.9, 0.36]]) { const l = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), q * M); l.addColorStop(0, "#1c1c1c"); l.addColorStop(0.6, "#555"); l.addColorStop(1, "#fff"); g.fillStyle = l; g.beginPath(); g.arc(X(x), Z(z), q * M, 0, 7); g.fill(); }
  });
  layer(3, (g) => { soft(g, 5.6, 9.3, 16.5, 17.2, 1, 0.22); soft(g, -13.4, 5.0, -8.2, 8.1, 0.82, 0.3); soft(g, 16.2, 5.6, 19, 7.6, 1, 0.2); });
  return { data: out, w: S, h: S };
}

/** Water out in the new areas: on the yard's setts, and along the track from level 4. */
export const YARD_PUDDLES: Puddle[] = ([[-31.4, -1.1, 1.75, 0.95, 0.9], [-28.6, -4.7, 1.1, 0.6, 0.86], [-34.0, -4.4, 0.9, 0.55, 0.85], [-26.2, 0.9, 1.3, 0.8, 0.86], [-32.9, 1.6, 0.9, 0.5, 0.82], [-37.3, -1.3, 0.8, 0.5, 0.8], [-22, -1.4, 1.0, 0.5, 0.8]] as [number, number, number, number, number][]).map(([x, z, rx, rz, k]) => ({ x, z, rx, rz, k }));
export const trackPuddles = (level: number): Puddle[] => (level < 4 ? [] : ([[0.105, 14.6], [0.13, 15.8], [0.16, 14.2], [0.185, 15.4], [0.215, 16], [0.25, 14.5], [0.07, 15.6]] as [number, number][]).map(([t, r]) => { const q = trackPoint(1 - t, r); return { x: q[0], z: q[1], rx: 1.5, rz: 1.5 }; }));
/** The new areas west of the garden (levelLayout.ts), painted the same way. Red: mud. Green: water. Blue: the yard's setts. Fourth: sand (the lane, the track). */
export const ZONE_RECT = (level: number): [number, number, number, number] => (level >= 3 ? [-114.5, -23.9, 95.5, 47.75] : [-50, -15.5, 31, 15.5 * 2]);
export function zoneMap(level: number, S = 1024): Bytes {
  const [x0, z0, wd, dp] = ZONE_RECT(level), W = level >= 3 ? S : S / 2, H = S / 2, M = W / wd, X = (x: number) => (x - x0) * M, Z = (z: number) => (z - z0) * M, out = new Uint8Array(W * H * 4); void dp;
  const layer = (n: number, draw: (g: CanvasRenderingContext2D) => void) => { const [, g] = cv(W, H); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); draw(g); const d = g.getImageData(0, 0, W, H).data; for (let i = 0; i < W * H; i++) out[i * 4 + n] = d[i * 4]; };
  const soft = (g: CanvasRenderingContext2D, a: Rect, v = 1, blur = 0.2) => { g.save(); g.filter = `blur(${blur * M}px)`; g.fillStyle = `rgba(255,255,255,${v})`; g.fillRect(X(a[0]), Z(a[2]), (a[1] - a[0]) * M, (a[3] - a[2]) * M); g.restore(); };
  const worn = (g: CanvasRenderingContext2D, pts: [number, number][], wide: number, v: number) => { g.save(); g.filter = `blur(${0.3 * M}px)`; g.strokeStyle = `rgba(255,255,255,${v})`; g.lineWidth = wide * M; g.lineCap = g.lineJoin = "round"; g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(X(a), Z(b)) : g.moveTo(X(a), Z(b)))); g.stroke(); g.restore(); };
  layer(0, (g) => {
    const p = (x: number, z: number, rx: number, rz: number, v: number, core = 0.3) => patch(g, X(x), Z(z), rx * M, rz * M, v, core, 0);
    // hooves: little crescents along a line, two by two; and a cart's or a trailer's two wheels
    const hooves = (pts: [number, number][], wide: number, every: number, v = 1) => { const R = rand(61 + pts.length * 7 + Math.round(wide * 10)); g.save(); g.strokeStyle = `rgba(255,255,255,${v})`; g.lineWidth = Math.max(1, 0.05 * M); g.lineCap = "round"; for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); for (let q = 0; q < l; q += every * (0.7 + R() * 0.6)) { const o = (R() - 0.5) * wide, x = X(ax + Math.cos(a) * q - Math.sin(a) * o), z = Z(az + Math.sin(a) * q + Math.cos(a) * o); g.beginPath(); g.arc(x, z, Math.max(1, 0.075 * M), a + 1.0, a + 5.3); g.stroke(); } } g.restore(); };
    const wheels = (pts: [number, number][], gauge: number, v: number) => { for (const s of [-1, 1]) { const line = pts.map(([x, z], i): [number, number] => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1; return [x - ((bz - az) / l) * s * gauge / 2, z + ((bx - ax) / l) * s * gauge / 2]; }); g.save(); g.filter = `blur(${0.07 * M}px)`; g.strokeStyle = `rgba(255,255,255,${v})`; g.lineWidth = 0.34 * M; g.lineCap = g.lineJoin = "round"; g.beginPath(); line.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); g.restore(); } };
    p(-37.4, -1.8, 1.8, 1.6, 0.95, 0.4); p(-45.8, -1.8, 1.8, 1.7, 0.9, 0.4); worn(g, [[-37, -1.8], [-41, -1.5], [-46, -1.8]], 1.3, 0.75); p(-41.5, 2.8, 2.4, 1.8, 0.75); p(-39, 6.5, 1.8, 1.3, 0.6); p(-43, -7, 2, 1.5, 0.6);
    for (const q of [[-25, 5], [-30, 5.4], [-34, 4.6]]) p(q[0], q[1], 1.6, 0.9, 0.5);
    const jumps = COURSE.filter((j) => j.kind === "jump");
    // 3, a dry show day: a path trodden thin through the grass, and hooves up to every jump and away
    if (level === 3) { worn(g, [[-46, -1.8], [-52, -1], [-58, 3], [-62, 5.6]], 0.5, 0.5); hooves([[-47, -1.8], [-52, -1.2], [-58, 2.6], [-62, 5.6], [-74, 5.6]], 0.8, 0.55); hooves([[-49, -3.2], [-53, -8.6], [-62, -8.8], [-74, -8.8]], 0.7, 0.5); }
    // 4, race day: a string of horses has been led in from the lane and out on to the track
    if (level === 4) { worn(g, [[-46, -1.8], [-50, -3.4], [-52.4, -6.4]], 1.5, 0.52); hooves([[-46.4, -1.8], [-50, -3.4], [-52.6, -6.6]], 1.9, 0.2); hooves([[-47, -1.6], [-54, 0.4], [-62, 1.2], [-74, 0.4]], 1.2, 0.42); }
    // 5, after the rain: the balloon came in on a trailer, two wheels down the grass, and people walked after it
    if (level >= 5) { wheels([[-50.4, 18], [-50.3, 12], [-50, 7], [-49.7, 2], [-49.6, -4], [-50.2, -9.5], [-51.4, -14.4]], 1.55, 0.95); worn(g, [[-50, 9], [-49.7, 2], [-49.6, -4], [-50.4, -10], [-51.4, -14]], 0.45, 0.42); p(-51.6, -13.8, 1.7, 1.0, 0.7); }
    if (level >= 3) for (const j of jumps) for (const s of [-1.5, 1.5]) p(j.x0 + s, (j.z0 + j.z1) / 2, 1.1, 1.2, level === 3 ? 0.55 : 0.7);
  });
  layer(1, (g) => {
    for (const { x, z, rx, rz, k = 0.8 } of YARD_PUDDLES) { patch(g, X(x), Z(z), rx * M, rz * M, k, 0.34, 0); patch(g, X(x + rx * 0.6), Z(z + rz * 0.4), rx * 0.6 * M, rz * 0.6 * M, 0.62, 0.3); }
    for (const q of trackPuddles(level)) patch(g, X(q.x), Z(q.z), 1.5 * M, 0.55 * M, 0.84, 0.3, 0.5);
  });
  layer(2, (g) => { soft(g, [YARD[0] - 0.4, YARD[1] + 0.2, BARN.z1 - 0.4, YARD[3] + 0.5]); });
  layer(3, (g) => {
    soft(g, [LANE[0] - 0.2, LANE[1] + 0.2, LANE[2] + 0.1, LANE[3] - 0.1], 1, 0.15);
    if (level >= 4) { g.save(); g.filter = `blur(${0.12 * M}px)`; g.strokeStyle = "#fff"; g.lineWidth = (TRACK.outer - TRACK.inner) * M; const r = ((TRACK.outer + TRACK.inner) / 2) * M; g.beginPath(); g.arc(X(TRACK.cE), Z(0), r, -Math.PI / 2, Math.PI / 2); g.lineTo(X(TRACK.cW), Z(0) + r); g.arc(X(TRACK.cW), Z(0), r, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.stroke(); g.restore(); }
  });
  return { data: out, w: W, h: H };
}

/** What the puddles hold: the grey sky, and roofs and trees all round. */
export function puddleSky(L: RecLook): HTMLCanvasElement {
  const lift = (h: string, k: number) => mixHex(h, "#ffffff", k), dark = mixHex(L.sky.dark, "#24331f", 0.7), hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
  // `pool`: the blue the water holds at an hour when the sky low down is all gold (you look at it low down: it was cream paper)
  const pool = L.sky.pool;
  return panorama(pool ? [[0, L.sky.low], [0.12, mixHex(L.sky.low, pool, 0.6)], [0.24, pool], [1, L.sky.top]] : [[0, L.sky.low], [0.3, lift(L.sky.low, 0.08)], [0.62, L.sky.mid], [1, L.sky.top]], (g, X, Y) => {
    const r = rand(4);
    // the same kind of cloud as overhead, lit along its top: water with nothing in it is a flat pale patch
    const N = noiseCanvas(128, 5).getContext("2d")!.getImageData(0, 0, 128, 128).data, at = (x: number, y: number, c: number) => { const fx = Math.floor(x), fy = Math.floor(y), tx = x - fx, ty = y - fy, q = (i: number, j: number) => N[((((j % 128) + 128) % 128) * 128 + (((i % 128) + 128) % 128)) * 4 + c] / 255; return (q(fx, fy) * (1 - tx) + q(fx + 1, fy) * tx) * (1 - ty) + (q(fx, fy + 1) * (1 - tx) + q(fx + 1, fy + 1) * tx) * ty; };
    const n = (x: number, y: number) => at(x / 2, y * 0.9, 2) * 0.62 + at(x, y * 1.9 + 31, 1) * 0.38, d = g.getImageData(0, 0, 512, 128), q = d.data, lo = 0.62 - L.sky.cover * 0.2, C = [hex(L.sky.light), hex(L.sky.dark)].map((h) => h.split(",").map(Number));
    for (let y = 0; y < 116; y++) for (let x = 0; x < 512; x++) { const v = n(x, y), k = Math.max(0, Math.min(1, (v - lo) / 0.13)) * L.sky.solid * Math.max(0.12, Math.min(1, (104 - y) / 46)), u = Math.max(0, Math.min(1, 0.55 + (v - n(x, y - 5)) * 5)), i = (y * 512 + x) * 4; for (let c = 0; c < 3; c++) q[i + c] = q[i + c] * (1 - k) + (C[1][c] * (1 - u) + C[0][c] * u) * k; }
    g.putImageData(d, 0, 0);
    g.fillStyle = dark;
    for (let d = -180; d < 180; d += 3) { const t = 0.1 + 0.07 * Math.sin(d * 0.19) + 0.05 * Math.sin(d * 0.53 + 1) + r() * 0.03; g.fillRect(X(d) - 1, Y(t), 6, 128 - Y(t)); }
  });
}

/** The shop's front for the water to hold (scene.ts builds the real one): `half` metres each side of its door, `high` metres up. See-through round it. */
export function shopMirror(half: number, high: number): HTMLCanvasElement {
  const [c, g] = cv(512, 128), X = (x: number) => ((x + half) / (half * 2)) * 512, Y = (y: number) => 128 - (y / high) * 128;
  const box = (x0: number, x1: number, y0: number, y1: number, col: string) => { g.fillStyle = col; g.fillRect(X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); };
  g.fillStyle = "#43484b"; g.beginPath(); g.moveTo(X(-6.2), Y(6.6)); g.lineTo(X(-6.0), Y(8.7)); g.lineTo(X(6.0), Y(8.7)); g.lineTo(X(6.2), Y(6.6)); g.fill();
  box(-6, 6, 0, 6.6, "#74493a"); box(-6.1, 6.1, 6.5, 6.8, "#a9a294");
  for (const x of [-3.3, 3.3]) { box(x - 0.8, x + 0.8, 4.2, 6.05, "#b9b2a2"); box(x - 0.66, x + 0.66, 4.36, 5.92, "#ffd694"); box(x - 0.04, x + 0.04, 4.36, 5.92, "#8f7a5c"); box(x - 0.66, x + 0.66, 5.1, 5.18, "#8f7a5c"); }
  box(-6, 6, 0, 3.9, "#1b3a2c"); box(-2.2, 2.2, 3.25, 3.75, "#e0b95c");
  for (const s of [-1, 1]) { const a = s < 0 ? -5.6 : 1.7, b = s < 0 ? -1.7 : 5.6; box(a, b, 0.5, 2.5, "#f2cf94"); box(a + 0.9, a + 1.5, 0.9, 1.9, "#8d3f30"); box(a + 2.2, a + 2.8, 0.9, 1.9, "#8d3f30"); for (let i = 0; i < 8; i++) box(a + ((b - a) * i) / 8, a + ((b - a) * (i + 1)) / 8, 2.45, 3.2, i % 2 ? "#e6e2d4" : "#2a5a44"); }
  box(-1.2, 1.2, 0, 2.8, "#ffe4b2");
  return c;
}

// ═════════════════════════════════ windows, boards and washing: one picture ═════════════════════════════════

export type CellName = "plain" | "dark0" | "dark1" | "dark2" | "lit0" | "lit1" | "lit2" | "bathLit" | "bathDark" | "doorDark" | "doorLit" | "boards" | "felt" | "kitchen" | "shirt" | "shorts" | "socks" | "towel" | "sheet" | "ball" | "mesh" | "shirt2" | "shopIn" | "crowdA" | "crowdB";
const PX: Record<CellName, [number, number, number, number]> = {
  plain: [2, 2, 28, 28], dark0: [40, 0, 140, 180], dark1: [190, 0, 140, 180], dark2: [340, 0, 140, 180], lit0: [490, 0, 140, 180], lit1: [640, 0, 140, 180], lit2: [790, 0, 140, 180], bathLit: [940, 0, 80, 88], bathDark: [940, 94, 80, 86],
  doorDark: [0, 190, 110, 220], doorLit: [120, 190, 110, 220], boards: [240, 190, 256, 220], felt: [506, 190, 256, 220], kitchen: [772, 190, 250, 170],
  shirt: [0, 420, 210, 220], shorts: [220, 420, 150, 130], socks: [380, 420, 70, 150], towel: [460, 420, 150, 220], sheet: [620, 420, 260, 220], shirt2: [0, 650, 210, 220], ball: [220, 650, 256, 128], mesh: [490, 650, 160, 160], shopIn: [710, 648, 304, 372], crowdA: [0, 878, 700, 70], crowdB: [0, 952, 700, 70],
};
/** A cell in picture coordinates: left, bottom, right, top (a hair inside, so nothing next to it bleeds in). */
export const cell = (n: CellName): [number, number, number, number] => { const [x, y, w, h] = PX[n]; return [(x + 1.5) / 1024, 1 - (y + h - 1.5) / 1024, (x + w - 1.5) / 1024, 1 - (y + 1.5) / 1024]; };

export function townPicture(kit: { shirt: string; trim: string; number: number }): HTMLCanvasElement {
  const [c, g] = cv(1024, 1024), r = rand(83);
  const inCell = (n: CellName, fn: (w: number, h: number) => void) => { const [x, y, w, h] = PX[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  g.fillStyle = "#fff"; g.fillRect(0, 0, 34, 34);
  // ── windows as they look from over the fence: frame, bars, curtains, and by day the sky lying in the glass ──
  const bars = (w: number, h: number, fr: string, cross: boolean) => { g.fillStyle = fr; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 9, w, 9); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(0, h * 0.48, w, 6); if (cross) g.fillRect(w / 2 - 2.5, 0, 5, h); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(8, 8, w - 16, 4); g.fillRect(8, 8, 4, h - 16); g.fillRect(8, h * 0.48 + 6, w - 16, 3); };
  const curtains = (w: number, h: number, col: string, k: number) => { for (const s of [0, 1]) { const cw = w * k, x = s ? w - cw : 0; g.fillStyle = col; g.fillRect(x, 0, cw, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.12)"; g.fillRect(x + (cw * i) / 6, 0, cw / 13, h); } } };
  (["dark0", "dark1", "dark2"] as CellName[]).forEach((n, i) => inCell(n, (w, h) => {
    const l = g.createLinearGradient(0, 0, w * 0.4, h); l.addColorStop(0, "#a9b7ba"); l.addColorStop(0.45, "#5f6d72"); l.addColorStop(1, "#262d31"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    curtains(w, h, ["#8e8a80", "#6d5f55", "#7c8387"][i], [0.2, 0.26, 0.16][i]);
    if (i === 0) { g.fillStyle = "#39413a"; g.fillRect(w * 0.42, h * 0.78, 22, 24); g.fillStyle = "#3f5236"; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(w * 0.42 + 11 + (r() - 0.5) * 34, h * 0.7 + (r() - 0.5) * 30, 9, 4, r() * 3, 0, 7); g.fill(); } }
    if (i === 2) { g.fillStyle = "rgba(226,226,218,0.5)"; g.fillRect(0, h * 0.5, w, h * 0.5); }
    bars(w, h, "#d5d2c8", i === 1);
  }));
  // ── and with the light on: the room behind ──
  const man = (x: number, y: number, s: number, col = "rgba(66,38,22,0.92)") => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y - 52 * s, 10 * s, 13 * s, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 25 * s, y + 40 * s); g.quadraticCurveTo(x - 27 * s, y - 32 * s, x - 6 * s, y - 36 * s); g.lineTo(x + 6 * s, y - 36 * s); g.quadraticCurveTo(x + 27 * s, y - 32 * s, x + 25 * s, y + 40 * s); g.fill(); };
  (["lit0", "lit1", "lit2"] as CellName[]).forEach((n, i) => inCell(n, (w, h) => {
    const l = g.createRadialGradient(w * 0.5, h * 0.3, 6, w * 0.5, h * 0.4, h * 0.8); l.addColorStop(0, "#fff0c8"); l.addColorStop(0.35, "#ffd48c"); l.addColorStop(1, "#b8743a"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(120,70,40,0.4)"; g.fillRect(w * 0.2, h * 0.34, 26, 20); g.fillRect(w * 0.66, h * 0.3, 20, 28); g.fillStyle = "rgba(104,62,36,0.5)"; g.fillRect(0, h * 0.8, w, h * 0.2);
    // the shade hanging from the ceiling
    g.strokeStyle = "rgba(90,60,40,0.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, 22); g.stroke(); g.fillStyle = "#fffdf0"; g.beginPath(); g.moveTo(w * 0.42, 22); g.lineTo(w * 0.58, 22); g.lineTo(w * 0.66, 44); g.lineTo(w * 0.34, 44); g.fill();
    if (i === 1) man(w * 0.6, h * 0.86, 1.25);
    if (i === 2) { man(w * 0.36, h * 0.98, 1.05); g.fillStyle = "rgba(66,38,22,0.92)"; g.save(); g.translate(w * 0.36 + 20, h * 0.98 - 40); g.rotate(-0.5); g.fillRect(-4, -26, 9, 30); g.restore(); }
    curtains(w, h, ["#a5683c", "#8c4a34", "#b98a52"][i], [0.2, 0.14, 0.17][i]);
    bars(w, h, "#8f7a5c", i !== 1);
  }));
  inCell("bathLit", (w, h) => { const l = g.createRadialGradient(w / 2, h * 0.4, 4, w / 2, h / 2, h * 0.7); l.addColorStop(0, "#fff6da"); l.addColorStop(1, "#d9b27a"); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(150,120,90,0.35)"; g.fillRect(w * 0.55, h * 0.5, 12, 36); g.fillStyle = "#94866c"; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 7, w, 7); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); g.fillRect(0, h * 0.3, w, 5); });
  inCell("bathDark", (w, h) => { g.fillStyle = "#76858a"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(40,48,52,0.5)"; g.fillRect(0, h * 0.4, w, h); g.fillStyle = "#d2cfc5"; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 7, w, 7); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); g.fillRect(0, h * 0.3, w, 5); });
  for (const lit of [false, true]) inCell(lit ? "doorLit" : "doorDark", (w, h) => {
    g.fillStyle = lit ? "#7d6a50" : "#cfcbc0"; g.fillRect(0, 0, w, h); g.fillStyle = lit ? "#3c4a3c" : "#3d5347"; g.fillRect(9, 9, w - 18, h - 9);
    const l = g.createLinearGradient(0, 20, 0, 118); if (lit) { l.addColorStop(0, "#fff0c4"); l.addColorStop(1, "#f0b468"); } else { l.addColorStop(0, "#93a3a6"); l.addColorStop(1, "#39444a"); }
    g.fillStyle = l; g.fillRect(20, 22, w - 40, 96); g.fillStyle = lit ? "#39463a" : "#394e43"; g.fillRect(w / 2 - 3, 22, 6, 96); g.fillRect(20, 68, w - 40, 5); g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(20, 132, w - 40, 72); g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(24, 136, w - 48, 64); g.fillStyle = "#d8b45c"; g.fillRect(w - 20, 122, 5, 14);
  });
  // two rows of the race crowd, sat close: shoulders, a face, hair or a hat, an arm up here and there (50 pixels to the metre)
  (["crowdA", "crowdB"] as CellName[]).forEach((n, v) => { const R = rand(311 + v); inCell(n, (w, h) => {
    const coats = ["#d8402e", "#2f66b8", "#f0c84a", "#f1ece0", "#3f9a5a", "#86509a", "#e58a4a", "#38405a", kit.shirt, kit.shirt, "#d6c39c", "#e2739a"], hair = ["#2b1b10", "#5a3a22", "#9a7440", "#1a1a1c", "#c4beb2", "#7a3a20"], skin = ["#e2ac88", "#c98e68", "#8a5a3c", "#efc3a2"], N = 27, any = (a: string[]) => a[Math.floor(R() * a.length)];
    g.fillStyle = "#5b4138"; g.fillRect(0, h - 21, w, 21); // the ones behind are never seen through
    for (let i = 0; i < N; i++) {
      if (R() < 0.07) continue; const x = ((i + 0.5 + (R() - 0.5) * 0.35) / N) * w, c = any(coats), s = 0.86 + R() * 0.24, sw = 12.5 * s, y = h - 25 * s, f = any(skin), lean = (R() - 0.5) * 3;
      if (R() < 0.24) for (const q of R() < 0.4 ? [-1, 1] : [1]) { g.strokeStyle = tone(c, -0.12); g.lineWidth = 5.4 * s; g.lineCap = "round"; g.beginPath(); g.moveTo(x + q * sw * 0.75, y + 5); g.lineTo(x + q * sw * 1.08, y - 21 * s); g.stroke(); g.fillStyle = f; g.beginPath(); g.arc(x + q * sw * 1.1, y - 24 * s, 3 * s, 0, 7); g.fill(); }
      const l = g.createLinearGradient(x - sw, y, x + sw, h); l.addColorStop(0, tone(c, 0.1)); l.addColorStop(0.6, tone(c, -0.08)); l.addColorStop(1, tone(c, -0.42)); g.fillStyle = l;
      g.beginPath(); g.moveTo(x - sw, h); g.quadraticCurveTo(x - sw * 1.08, y + 1, x - 4 * s, y - 1); g.lineTo(x + 4 * s, y - 1); g.quadraticCurveTo(x + sw * 1.08, y + 1, x + sw, h); g.fill();
      g.fillStyle = "rgba(20,16,24,0.28)"; g.fillRect(x - sw * 0.62, y + 9, 1.3, h); g.fillRect(x + sw * 0.62, y + 9, 1.3, h); if (R() < 0.3) { g.fillStyle = R() < 0.6 ? kit.trim : "#f2bf32"; g.fillRect(x - 5.5 * s, y - 1.5, 11 * s, 3.4); }
      g.fillStyle = tone(f, -0.22); g.fillRect(x - 2.6 * s + lean * 0.5, y - 5, 5.2 * s, 6); const hy = y - 9.5 * s, hx = x + lean, dark = any(hair), hat = R();
      g.fillStyle = f; g.beginPath(); g.ellipse(hx, hy, 6 * s, 7.2 * s, 0, 0, 7); g.fill(); g.fillStyle = dark; g.beginPath(); g.ellipse(hx, hy - 2.6 * s, 6.6 * s, 5.6 * s, 0, Math.PI * 0.94, Math.PI * 2.06); g.fill();
      if (hat < 0.24) { g.fillStyle = hat < 0.12 ? "#efe0b4" : any(coats); g.beginPath(); g.ellipse(hx, hy - 3.4 * s, 10 * s, 2.3 * s, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx, hy - 6 * s, 5.8 * s, 4.6 * s, 0, 0, 7); g.fill(); }
      g.fillStyle = "rgba(40,22,18,0.75)"; g.fillRect(hx - 3 * s, hy + 0.2, 1.4, 1.5); g.fillRect(hx + 1.8 * s, hy + 0.2, 1.4, 1.5);
    }
  }); });
  // the kitchen: somebody at the sink
  inCell("kitchen", (w, h) => {
    const l = g.createRadialGradient(w * 0.42, h * 0.2, 6, w * 0.5, h * 0.4, w * 0.7); l.addColorStop(0, "#fff8de"); l.addColorStop(0.5, "#ffdf9f"); l.addColorStop(1, "#c98a4b"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(140,96,60,0.55)"; g.fillRect(w * 0.62, 14, w * 0.3, 44); g.fillRect(12, 14, w * 0.2, 44); g.fillStyle = "rgba(96,58,34,0.5)"; g.fillRect(0, h * 0.8, w, h * 0.2);
    man(w * 0.44, h * 0.92, 1.35, "rgba(58,40,40,0.95)"); g.fillStyle = "rgba(58,40,40,0.95)"; g.beginPath(); g.ellipse(w * 0.44, h * 0.92 - 78, 17, 15, 0, 0, 7); g.fill();
    g.fillStyle = "#58703c"; for (let k = 0; k < 12; k++) { g.beginPath(); g.ellipse(w * 0.8 + (r() - 0.5) * 34, h * 0.72 + (r() - 0.5) * 28, 8, 4, r() * 3, 0, 7); g.fill(); } g.fillStyle = "#9a5236"; g.fillRect(w * 0.8 - 11, h * 0.8, 22, 20);
    g.fillStyle = "#8f7a5c"; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 9, w, 9); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); g.fillRect(w * 0.66, 0, 6, h); g.fillRect(w * 0.66, h * 0.3, w * 0.34, 5);
  });
  // ── old boards: silvered, split, green at the foot ──
  inCell("boards", (w, h) => {
    const n = 8, bw = w / n;
    for (let i = 0; i < n; i++) {
      const k = 0.8 + r() * 0.3; g.fillStyle = tone(mixHex("#7d7262", "#6b5a48", r()), (k - 1) * 0.6); g.fillRect(i * bw, 0, bw, h);
      for (let j = 0; j < 26; j++) { const x = i * bw + r() * bw; g.strokeStyle = r() > 0.5 ? `rgba(28,22,16,${0.12 + r() * 0.24})` : `rgba(206,196,176,${0.06 + r() * 0.14})`; g.lineWidth = 0.6 + r() * 1.3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 5, h * 0.3, x + (r() - 0.5) * 5, h * 0.7, x + (r() - 0.5) * 3, h); g.stroke(); }
      for (let j = 0; j < 2; j++) { const x = i * bw + bw * (0.25 + r() * 0.5), y = r() * h; g.fillStyle = "rgba(38,26,17,0.6)"; g.beginPath(); g.ellipse(x, y, 2.6, 4.6, 0, 0, 7); g.fill(); }
      g.fillStyle = "rgba(14,11,8,0.85)"; g.fillRect(i * bw, 0, 2.2, h); g.fillStyle = "rgba(236,228,208,0.16)"; g.fillRect(i * bw + 2.4, 0, 1.6, h);
      for (const y of [16, h - 26]) { g.fillStyle = "rgba(20,18,16,0.75)"; g.fillRect(i * bw + bw * 0.5, y, 2.4, 2.4); g.fillStyle = "rgba(60,30,16,0.3)"; g.fillRect(i * bw + bw * 0.5, y, 2, 16); }
    }
    const l = g.createLinearGradient(0, h, 0, h * 0.55); l.addColorStop(0, "rgba(54,70,34,0.72)"); l.addColorStop(1, "rgba(54,70,34,0)"); g.fillStyle = l; g.fillRect(0, h * 0.55, w, h * 0.45);
    const t = g.createLinearGradient(0, 0, 0, h * 0.25); t.addColorStop(0, "rgba(20,20,16,0.4)"); t.addColorStop(1, "rgba(20,20,16,0)"); g.fillStyle = t; g.fillRect(0, 0, w, h * 0.25);
  });
  inCell("felt", (w, h) => {
    g.fillStyle = "#4a4d4b"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3800; i++) { g.fillStyle = r() > 0.5 ? `rgba(14,16,16,${r() * 0.3})` : `rgba(210,214,206,${r() * 0.16})`; g.fillRect(r() * w, r() * h, 1.6, 1.6); }
    for (let i = 0; i < 46; i++) { const x = r() * w, y = h * (0.3 + r() * 0.7), q = 4 + r() * 13; for (let k = 0; k < 18; k++) { const a = r() * 7, e = Math.sqrt(r()) * q; g.fillStyle = `hsla(${74 + r() * 26},${30 + r() * 20}%,${20 + r() * 20}%,0.7)`; g.beginPath(); g.arc(x + Math.cos(a) * e, y + Math.sin(a) * e * 0.7, 1 + r() * 2.6, 0, 7); g.fill(); } }
    g.fillStyle = "rgba(10,12,12,0.5)"; g.fillRect(0, h * 0.33, w, 2.5); g.fillRect(0, h * 0.68, w, 2.5);
  });
  // ── the washing: shirts pegged by the shoulders, sleeves hanging ──
  const fold = (w: number, h: number, n: number) => { g.globalCompositeOperation = "source-atop"; for (let i = 0; i < n; i++) { const x = r() * w, q = 7 + r() * 16, l = g.createLinearGradient(x - q, 0, x + q, 0); const d = r() > 0.42; l.addColorStop(0, "rgba(0,0,0,0)"); l.addColorStop(0.5, d ? `rgba(14,14,30,${0.12 + r() * 0.15})` : `rgba(255,255,255,${0.1 + r() * 0.12})`); l.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = l; g.fillRect(x - q, 0, q * 2, h); } const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "rgba(255,255,255,0.08)"); v.addColorStop(1, "rgba(0,0,20,0.24)"); g.fillStyle = v; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "source-over"; };
  const shirt = (n: CellName, body: string, trim: string, num: string) => inCell(n, (w, h) => {
    g.beginPath(); g.moveTo(82, 5); g.quadraticCurveTo(105, 24, 128, 5); g.lineTo(164, 13); g.quadraticCurveTo(184, 26, 192, 60); g.lineTo(203, 112); g.lineTo(170, 121); g.lineTo(160, 84); g.lineTo(163, 214); g.quadraticCurveTo(105, 221, 47, 214); g.lineTo(50, 84); g.lineTo(40, 121); g.lineTo(7, 112); g.lineTo(18, 60); g.quadraticCurveTo(26, 26, 46, 13); g.closePath(); g.fillStyle = body; g.fill();
    g.save(); g.clip(); g.fillStyle = trim; g.save(); g.translate(188, 112); g.rotate(-0.25); g.fillRect(-26, -7, 52, 12); g.restore(); g.save(); g.translate(22, 112); g.rotate(0.25); g.fillRect(-26, -7, 52, 12); g.restore(); g.fillRect(47, 84, 6, 134); g.fillRect(157, 84, 6, 134); g.lineWidth = 9; g.strokeStyle = trim; g.beginPath(); g.moveTo(82, 5); g.quadraticCurveTo(105, 24, 128, 5); g.stroke();
    g.fillStyle = trim; g.font = "bold 88px Arial, Helvetica, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(num, 105, 116); g.restore();
    fold(w, h, 13);
  });
  shirt("shirt", kit.shirt, kit.trim, String(kit.number)); shirt("shirt2", "#e9e7df", kit.shirt, "");
  inCell("shorts", (w, h) => { g.beginPath(); g.moveTo(26, 4); g.lineTo(124, 4); g.lineTo(144, 122); g.lineTo(84, 126); g.lineTo(75, 62); g.lineTo(66, 126); g.lineTo(6, 122); g.closePath(); g.fillStyle = "#eceae2"; g.fill(); g.save(); g.clip(); g.fillStyle = kit.shirt; g.fillRect(0, 4, w, 9); g.fillRect(4, 0, 12, h); g.fillRect(w - 16, 0, 12, h); g.restore(); fold(w, h, 8); });
  inCell("socks", (w, h) => { for (const x of [4, 38]) { g.beginPath(); g.moveTo(x + 2, 4); g.lineTo(x + 24, 4); g.lineTo(x + 24, 96); g.quadraticCurveTo(x + 30, 130, x + 26, 144); g.lineTo(x + 6, 144); g.quadraticCurveTo(x - 1, 120, x + 3, 98); g.closePath(); g.fillStyle = kit.shirt; g.fill(); g.save(); g.clip(); g.fillStyle = kit.trim; g.fillRect(x - 4, 10, 40, 9); g.restore(); } fold(w, h, 4); });
  inCell("towel", (w, h) => { g.fillStyle = "#c9d3d4"; g.fillRect(3, 3, w - 6, h - 6); g.fillStyle = "#5c7f8e"; for (const y of [h - 60, h - 42, h - 24]) g.fillRect(3, y, w - 6, 10); fold(w, h, 9); });
  inCell("sheet", (w, h) => { g.fillStyle = "#dfe2de"; g.fillRect(3, 3, w - 6, h - 6); fold(w, h, 16); });
  // ── a ball, unrolled: twelve black patches, seams, and a fleck of mud ──
  inCell("ball", (w, h) => {
    const P = (1 + Math.sqrt(5)) / 2, vs: number[][] = []; for (const a of [-1, 1]) for (const b of [-P, P]) vs.push([0, a, b], [a, b, 0], [b, 0, a]); const L = Math.hypot(1, P), id = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const la = Math.PI * (0.5 - y / h), lo = (x / w) * 2 * Math.PI, n = [Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)]; let a = -1, b = -1;
      for (const v of vs) { const d = (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / L; if (d > a) { b = a; a = d; } else if (d > b) b = d; }
      const ang = Math.acos(Math.min(1, a)), black = ang < 0.35, seam = Math.abs(a - b) < 0.012 && !black || Math.abs(ang - 0.36) < 0.02, m = Math.max(0, Math.min(1, 0.5 - n[1] * 0.55 + 0.42 * Math.sin(lo * 3 + la * 5) * Math.sin(la * 7 + lo * 2) + (r() - 0.5) * 0.25)), mud = m > 0.86 ? 0.35 : 0.03;
      const col = black ? [38, 38, 40] : seam ? [120, 118, 112] : [238, 236, 228], i = (y * w + x) * 4, md = [88, 64, 42];
      for (let k = 0; k < 3; k++) id.data[i + k] = col[k] * (1 - mud) + md[k] * mud; id.data[i + 3] = 255;
    }
    const [t, q] = cv(w, h); q.putImageData(id, 0, 0); g.drawImage(t, 0, 0);
  });
  // ── the shop, through its open doors: shelves of folded shirts, a rail, a lamp, and whoever is serving ──
  inCell("shopIn", (w, h) => {
    const l = g.createRadialGradient(w * 0.5, h * 0.26, 10, w * 0.5, h * 0.4, h * 0.8); l.addColorStop(0, "#f7cf8e"); l.addColorStop(0.45, "#d99a55"); l.addColorStop(1, "#6e4224"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    // the walls run back, the floor comes forward
    g.fillStyle = "rgba(70,38,20,0.38)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.2, h * 0.14); g.lineTo(w * 0.2, h * 0.72); g.lineTo(0, h); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w * 0.8, h * 0.14); g.lineTo(w * 0.8, h * 0.72); g.lineTo(w, h); g.fill();
    g.fillStyle = "#6b4126"; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.2, h * 0.72); g.lineTo(w * 0.8, h * 0.72); g.lineTo(w, h); g.fill(); g.strokeStyle = "rgba(40,22,12,0.5)"; g.lineWidth = 1.5; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(w * (0.5 + i * 0.068), h * 0.72); g.lineTo(w * (0.5 + i * 0.13), h); g.stroke(); }
    // shelves on the back wall, folded shirts on them
    const pile = [kit.shirt, "#e8e2d2", mixHex(kit.shirt, "#000000", 0.35), "#3b4a5a", kit.trim];
    for (let s = 0; s < 4; s++) { const y = h * (0.26 + s * 0.115); g.fillStyle = "#5b3820"; g.fillRect(w * 0.23, y, w * 0.54, 5); for (let k = 0; k < 7; k++) { const x = w * (0.245 + k * 0.076); for (let q = 0; q < 3; q++) { g.fillStyle = mixHex(pile[(s * 3 + k) % 5], "#6b3f1e", 0.28 + q * 0.08); g.fillRect(x, y - 8 - q * 7, w * 0.062, 6); } } }
    // a rail down each side
    for (const s of [0, 1]) { const X = (k: number) => (s ? w - k : k); g.strokeStyle = "#3a2415"; g.lineWidth = 3; g.beginPath(); g.moveTo(X(4), h * 0.4); g.lineTo(X(w * 0.18), h * 0.36); g.stroke(); for (let k = 0; k < 6; k++) { const x = X(8 + k * w * 0.028), t = 1 - k * 0.09; g.fillStyle = mixHex(pile[(k + s * 2) % 5], "#5a3218", 0.34); g.fillRect(x - 6 * t, h * (0.4 - k * 0.006), 12 * t, h * 0.24 * t); } }
    // the counter, somebody behind it, the lamp over it
    man(w * 0.6, h * 0.66, 1.55, "rgba(58,34,20,0.96)"); g.fillStyle = "#4c2e1a"; g.fillRect(w * 0.4, h * 0.6, w * 0.4, h * 0.17); g.fillStyle = "#7d4e2b"; g.fillRect(w * 0.385, h * 0.59, w * 0.43, 7);
    g.strokeStyle = "#3a2415"; g.lineWidth = 2; g.beginPath(); g.moveTo(w * 0.42, 0); g.lineTo(w * 0.42, h * 0.1); g.stroke(); g.fillStyle = "#2f4a3a"; g.beginPath(); g.moveTo(w * 0.385, h * 0.1); g.lineTo(w * 0.455, h * 0.1); g.lineTo(w * 0.5, h * 0.155); g.lineTo(w * 0.34, h * 0.155); g.fill(); g.fillStyle = "#fff2cf"; g.fillRect(w * 0.35, h * 0.155, w * 0.14, 5);
    const d = g.createRadialGradient(w * 0.42, h * 0.17, 2, w * 0.42, h * 0.17, h * 0.3); d.addColorStop(0, "rgba(255,240,200,0.6)"); d.addColorStop(1, "rgba(255,220,150,0)"); g.fillStyle = d; g.fillRect(0, 0, w, h);
  });
  // a torn practice net
  inCell("mesh", (w, h) => { g.strokeStyle = "rgba(226,228,222,1)"; g.lineWidth = 2.6; for (let i = -h; i < w + h; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } });
  return c;
}

// ═════════════════════════════════ what grows low: one picture ═════════════════════════════════

export type GrowName = "tuft0" | "tuft1" | "tuft2" | "leaf0" | "leaf1" | "leaf2" | "leaf3" | "ivy" | "shrub" | "daisy" | "lavender" | "fern" | "red" | "gold" | "purple";
const GX: Record<GrowName, [number, number, number, number]> = {
  tuft0: [0, 0, 96, 128], tuft1: [100, 0, 96, 128], tuft2: [200, 0, 96, 128], leaf0: [300, 0, 50, 50], leaf1: [352, 0, 50, 50], leaf2: [404, 0, 50, 50], leaf3: [456, 0, 50, 50], ivy: [0, 134, 180, 180], shrub: [186, 134, 320, 210], daisy: [300, 54, 100, 78], lavender: [404, 54, 104, 78], fern: [0, 350, 180, 150], red: [186, 350, 106, 150], gold: [296, 350, 106, 150], purple: [406, 350, 104, 150],
};
export const grow = (n: GrowName): [number, number, number, number] => { const [x, y, w, h] = GX[n]; return [(x + 1) / 512, 1 - (y + h - 1) / 512, (x + w - 1) / 512, 1 - (y + 1) / 512]; };

/** `k`: how rich the greens and the flowers are, 1 = as drawn. */
export function growPicture(k = 1): HTMLCanvasElement {
  const [c, g] = cv(512, 512), r = rand(29);
  const box = (n: GrowName, fn: (w: number, h: number) => void) => { const [x, y, w, h] = GX[n]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  g.lineCap = "round";
  (["tuft0", "tuft1", "tuft2"] as GrowName[]).forEach((n, k) => box(n, (w, h) => {
    for (let i = 0; i < 64 + k * 14; i++) { const x = w / 2 + (r() - 0.5) * w * 0.4, len = h * (0.34 + r() * (0.42 + k * 0.1)), dx = (r() - 0.5) * w * 0.7, e = i / 70; g.strokeStyle = r() < 0.13 ? `hsl(${50 + r() * 8},36%,${44 + r() * 14}%)` : `hsl(${76 + r() * 18},${32 + r() * 16}%,${13 + e * 16 + r() * 12}%)`; g.lineWidth = 1.7 + r() * 1.8; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + dx * 0.1, h - len * 0.65, Math.max(3, Math.min(w - 3, x + dx)), h - len); g.stroke(); }
  }));
  // single leaves, pale, to be coloured one by one
  (["leaf0", "leaf1", "leaf2", "leaf3"] as GrowName[]).forEach((n, k) => box(n, (w, h) => {
    g.translate(w / 2, h / 2); g.rotate([0, 0.5, -0.4, 0.2][k]);
    const l = g.createLinearGradient(-20, -10, 20, 10); l.addColorStop(0, "#ffffff"); l.addColorStop(0.5, "#d8d8d8"); l.addColorStop(1, "#aaaaaa"); g.fillStyle = l; g.beginPath(); g.moveTo(-21, 0);
    if (k === 3) { for (let i = 0; i <= 12; i++) { const a = Math.PI + (i / 12) * Math.PI * 2, q = i % 2 ? 11 : 20; g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.9); } } else { const f = [11, 14, 8][k]; g.quadraticCurveTo(-4, -f * 1.5, 19, 0); g.quadraticCurveTo(-4, f * 1.5, -21, 0); }
    g.fill(); g.strokeStyle = "rgba(60,60,60,0.65)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-23, 0); g.lineTo(17, 0); g.stroke(); g.lineWidth = 0.8; for (let i = -2; i < 4; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(i * 5, 0); g.lineTo(i * 5 + 5, s * 7); g.stroke(); }
  }));
  const leaf = (x: number, y: number, q: number, hue: number, sat: number, lum: number) => { g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = `hsl(${hue},${sat}%,${lum}%)`; g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q * 0.8, q, 0); g.quadraticCurveTo(0, q * 0.8, -q, 0); g.fill(); g.strokeStyle = `hsla(${hue},${sat}%,${lum + 13}%,0.6)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-q, 0); g.lineTo(q, 0); g.stroke(); g.restore(); };
  box("ivy", (w, h) => { for (let i = 0; i < 660; i++) { const x = r() * w, y = r() * h, d = Math.hypot((x - w / 2) / (w * 0.5), (y - h * 0.45) / (h * 0.5)); if (r() < (d - 0.55) * 2.1) continue; leaf(x, y, 5 + r() * 6, 92 + r() * 22, 24 + r() * 18, 12 + (i / 660) * 14 + r() * 9); } });
  box("shrub", (w, h) => {
    for (let i = 0; i < 26; i++) { g.strokeStyle = "#3b3024"; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(w / 2 + (r() - 0.5) * 60, h); g.quadraticCurveTo(w / 2 + (r() - 0.5) * 120, h * 0.6, w * (0.08 + r() * 0.84), h * (0.1 + r() * 0.5)); g.stroke(); }
    for (let i = 0; i < 1500; i++) { const a = r() * 6.3, q = Math.sqrt(r()), x = w / 2 + Math.cos(a) * q * w * 0.47, y = h * 0.56 + Math.sin(a) * q * h * 0.46; if (y > h - 4) continue; const edge = 0.78 + 0.2 * Math.sin(a * 5 + 1) * Math.sin(a * 3); if (q > edge) continue; const up = 1 - y / h; leaf(x, y, 4.5 + r() * 6, 84 + r() * 24, 24 + r() * 18, 11 + (i / 1500) * 11 + up * 13 + r() * 6); }
  });
  box("daisy", (w, h) => { for (let i = 0; i < 30; i++) { const x = w * (0.1 + r() * 0.8), y = h * (0.12 + r() * 0.5); g.strokeStyle = `hsl(88,34%,${20 + r() * 14}%)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * 0.5, h); g.quadraticCurveTo(x, h * 0.7, x, y); g.stroke(); if (i % 2) continue; g.fillStyle = "#e8e6da"; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 0.7) * 4, y + Math.sin(k * 0.7) * 3, 3, 1.6, k * 0.7, 0, 7); g.fill(); } g.fillStyle = "#d9a83a"; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); } });
  box("lavender", (w, h) => { for (let i = 0; i < 38; i++) { const x = w * (0.06 + r() * 0.88), y = h * (0.05 + r() * 0.34); g.strokeStyle = `hsl(${92 + r() * 16},22%,${26 + r() * 16}%)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * 0.35, h); g.quadraticCurveTo(x * 0.6 + w * 0.2, h * 0.6, x, y); g.stroke(); for (let k = 0; k < 8; k++) { g.fillStyle = `hsl(${262 + r() * 22},${22 + r() * 14}%,${38 + r() * 20}%)`; g.beginPath(); g.ellipse(x + (r() - 0.5) * 4, y + k * 2.6, 2.6, 1.9, 0, 0, 7); g.fill(); } } });
  box("fern", (w, h) => { for (let f = 0; f < 11; f++) { const a = -Math.PI / 2 + (f - 5) * 0.25 + (r() - 0.5) * 0.14, len = h * (0.72 + r() * 0.25); let x = w / 2, y = h, t = a; for (let i = 0; i < 26; i++) { const st = len / 26; t += (f - 5) * 0.012; const nx = x + Math.cos(t) * st, ny = y + Math.sin(t) * st; g.strokeStyle = `hsl(${88 + r() * 14},${30 + r() * 12}%,${17 + i * 0.7 + r() * 6}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); const q = (1 - i / 27) * 15; for (const s of [-1, 1]) { g.lineWidth = 2.6; g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(t + s * 1.1) * q, ny + Math.sin(t + s * 1.1) * q); g.stroke(); } x = nx; y = ny; } } });
  // bedding: a cushion of leaves, open flowers standing over it
  for (const [n, hue, sat, lum] of [["red", 356, 78, 46], ["gold", 44, 80, 45], ["purple", 284, 44, 45]] as [GrowName, number, number, number][]) box(n, (w, h) => {
    for (let i = 0; i < 26; i++) { const x = w * (0.1 + r() * 0.8); g.strokeStyle = `hsl(96,34%,${18 + r() * 12}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * 0.5, h); g.quadraticCurveTo(x, h * 0.7, x, h * (0.25 + r() * 0.4)); g.stroke(); }
    for (let i = 0; i < 300; i++) { const a = r() * 6.3, q = Math.sqrt(r()), x = w / 2 + Math.cos(a) * q * w * 0.46, y = h * 0.68 + Math.sin(a) * q * h * 0.32; if (y > h - 2) continue; leaf(x, y, 5 + r() * 6, 92 + r() * 26, 34 + r() * 18, 13 + (1 - y / h) * 16 + r() * 9); }
    for (let i = 0; i < 34; i++) {
      const a = r() * 6.3, q = Math.sqrt(r()), x = w / 2 + Math.cos(a) * q * w * 0.42, y = h * 0.38 + Math.sin(a) * q * h * 0.3, R = 6 + r() * 4.5, l = lum + (i / 34) * 8 - 6 + r() * 6, turn = r() * 6;
      g.fillStyle = `hsl(${hue + r() * 10 - 5},${sat}%,${l * 0.62}%)`; g.beginPath(); g.ellipse(x, y + 2, R * 1.05, R * 0.95, 0, 0, 7); g.fill();
      for (let p = 0; p < 6; p++) { const t = turn + p * 1.047; g.fillStyle = `hsl(${hue + r() * 10 - 5},${sat}%,${l + Math.sin(t) * -6}%)`; g.beginPath(); g.ellipse(x + Math.cos(t) * R * 0.5, y + Math.sin(t) * R * 0.45, R * 0.52, R * 0.36, t, 0, 7); g.fill(); }
      g.fillStyle = n === "gold" ? "#8a4a16" : "#f0c648"; g.beginPath(); g.arc(x, y, R * 0.2, 0, 7); g.fill();
    }
  });
  if (k !== 1) { const d = g.getImageData(0, 0, 512, 512), q = d.data; for (let i = 0; i < q.length; i += 4) if (q[i + 3]) { const l = q[i] * 0.299 + q[i + 1] * 0.587 + q[i + 2] * 0.114; for (let j = 0; j < 3; j++) q[i + j] = Math.max(0, Math.min(255, (l + (q[i + j] - l) * k) * 1.08)); } g.putImageData(d, 0, 0); }
  return c;
}

// ═════════════════════════════════ the country past the last hedge ═════════════════════════════════

/** The hills' own picture, 2048 x 768: the slopes from the hedge (row 512) up to the skyline (row 0) with their fields, hedgerows,
 *  crop lines, lanes and copses, further off the hazier; under it two strips of trees to stand on them, near ones and far ones. */
export function hillsPicture(L: RecLook, low: boolean): HTMLCanvasElement {
  const W = 2048, H = 768, K = low ? 0.5 : 1, [c, g] = cv(W * K, H * K), r = rand(97), base = L.grass.base, haze = mixHex(L.fog.color, L.sky.low, 0.3); g.scale(K, K);
  const fields = [base, mixHex(base, "#c2ae4e", 0.5), mixHex(base, "#2f6a2c", 0.35), mixHex(base, "#e0b85e", 0.7), mixHex(base, "#93bb52", 0.5), mixHex(base, "#a5703f", 0.55)], rows = [512, 430, 338, 240, 140, 58, 0];
  const far = (y: number) => Math.max(0, Math.min(0.72, 0.06 + 0.7 * (1 - y / 512) ** 1.15));
  const leaf = (x: number, y: number, s: number, k: number, dark = "#2c4f26", light = "#6f9a3e") => { // one round tree or bush from a way off: dark under, lit on top
    g.fillStyle = mixHex(dark, haze, k); g.beginPath(); g.ellipse(x, y - s * 0.5, s, s * 0.8, 0, 0, 7); g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = mixHex(mixHex(dark, light, 0.35 + r() * 0.6), haze, k); g.beginPath(); g.ellipse(x + (r() - 0.5) * s * 1.2, y - s * (0.55 + r() * 0.6), s * (0.3 + r() * 0.25), s * (0.22 + r() * 0.2), 0, 0, 7); g.fill(); }
  };
  g.fillStyle = mixHex(base, haze, 0.3); g.fillRect(0, 0, W, 512);
  for (let j = 0; j < rows.length - 1; j++) {
    const y1 = rows[j], y0 = rows[j + 1], h = y1 - y0, lines: number[] = []; let x = -r() * 120;
    while (x < W + 40) {
      const w = (130 + r() * 190) * (1 - j * 0.09), lean = (r() - 0.5) * 46, col = tone(fields[Math.floor(r() * fields.length)], (r() - 0.5) * 0.12), k = far((y0 + y1) / 2), kind = r();
      g.save(); g.beginPath(); g.moveTo(x, y1 + 2); g.lineTo(x + w, y1 + 2); g.lineTo(x + w + lean, y0 - 2); g.lineTo(x + lean, y0 - 2); g.closePath(); g.clip();
      const l = g.createLinearGradient(0, y1, 0, y0); l.addColorStop(0, mixHex(tone(col, -0.06), haze, far(y1))); l.addColorStop(1, mixHex(tone(col, 0.1), haze, far(y0))); g.fillStyle = l; g.fillRect(x - 60, y0 - 4, w + 120, h + 8);
      if (kind < 0.55) { const s = kind < 0.3 ? 7 : 12; g.strokeStyle = `rgba(${kind < 0.3 ? "60,50,20" : "255,240,170"},${0.2 * (1 - k)})`; g.lineWidth = s * 0.45; for (let q = x - 60; q < x + w + 60; q += s) { g.beginPath(); g.moveTo(q, y1 + 2); g.lineTo(q + lean, y0 - 2); g.stroke(); } }
      for (let q = 0; q < 34; q++) { g.fillStyle = r() < 0.5 ? `rgba(255,248,190,${0.07 * (1 - k)})` : `rgba(20,40,20,${0.09 * (1 - k)})`; g.beginPath(); g.ellipse(x + r() * w, y0 + r() * h, 10 + r() * 30, 3 + r() * 6, 0, 0, 7); g.fill(); }
      if (kind > 0.8) for (let q = 0; q < 9; q++) { g.fillStyle = mixHex("#f3eee0", haze, k); g.beginPath(); g.ellipse(x + w * (0.15 + r() * 0.7), y0 + h * (0.25 + r() * 0.5), 3.4, 2.3, 0, 0, 7); g.fill(); } // sheep
      else if (kind > 0.68) for (let q = 0; q < 6; q++) { const bx = x + w * (0.15 + r() * 0.7), by = y0 + h * (0.3 + r() * 0.5); g.fillStyle = mixHex("#7a5a24", haze, k); g.fillRect(bx - 4, by - 2, 9, 4); g.fillStyle = mixHex("#f0cf74", haze, k); g.fillRect(bx - 4, by - 5, 9, 4); } // bales
      g.restore(); lines.push(x, lean); x += w;
    }
    // hedgerows: up between the fields, and along the foot of the next row
    for (let i = 0; i < lines.length; i += 2) for (let t = 0; t < 1; t += 5 / h) { const y = y1 - h * t, k = far(y); leaf(lines[i] + lines[i + 1] * t + (r() - 0.5) * 2, y, 4.2 - k * 2.2 + (r() < 0.07 ? 5 : 0), k); }
    for (let q = 0; q < W; q += 5) if (Math.sin(q * 0.02 + j * 2.1) > -0.9) { const k = far(y0); leaf(q, y0 + 3 * Math.sin(q * 0.013 + j), 4.4 - k * 2 + (r() < 0.09 ? 6 : 0), k); }
  }
  // a pale lane going up over
  g.strokeStyle = mixHex("#d9c79a", haze, 0.3); g.lineWidth = 6; g.beginPath(); g.moveTo(700, 512); g.bezierCurveTo(760, 420, 600, 340, 690, 240); g.bezierCurveTo(740, 180, 700, 120, 760, 58); g.stroke();
  // the trees that stand on it: eight near clumps, eight far ones
  g.clearRect(0, 512, W, 256);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {
    const x0 = i * 256, y1 = 512 + row * 128 + 127, k = row ? 0.46 : 0.14; g.save(); g.beginPath(); g.rect(x0 + 2, y1 - 125, 252, 125); g.clip();
    const n = 3 + Math.floor(r() * 4), poplar = i % 4 === 3;
    for (let q = 0; q < n; q++) {
      const x = x0 + 40 + ((q + 0.5) / n) * 176 + (r() - 0.5) * 14, hh = (poplar ? 96 : 66) + r() * 26, wd = poplar ? 13 + r() * 4 : 30 + r() * 13, dk = L.season === "autumn" && r() < 0.5 ? "#7a4a1c" : "#24451f", lt = L.season === "autumn" && r() < 0.6 ? "#d9983a" : "#86ad48";
      g.fillStyle = mixHex("#4a3522", haze, k); g.fillRect(x - 3, y1 - hh * 0.5, 6, hh * 0.5);
      for (let u = 0; u < 46; u++) { const t = u / 46, a = r() * 6.3, m = Math.sqrt(r()), py = y1 - hh * 0.6 + Math.sin(a) * m * hh * 0.4 - t * 3, px = x + Math.cos(a) * m * wd, up = Math.max(0, Math.min(1, (y1 - hh * 0.32 - py) / (hh * 0.68))); g.fillStyle = mixHex(mixHex(dk, lt, up * 0.75 + (px < x ? 0.12 : -0.06) + r() * 0.14), haze, k); g.beginPath(); g.ellipse(px, py, 7 + r() * 5, 5 + r() * 4, 0, 0, 7); g.fill(); }
    }
    for (let q = 0; q < 26; q++) leaf(x0 + 14 + (q / 25) * 228, y1 + 1, 7 + r() * 4, k); g.restore();
  }
  return c;
}
