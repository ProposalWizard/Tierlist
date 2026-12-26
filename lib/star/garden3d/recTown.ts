/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC": WHAT STANDS BEYOND ITS FENCE (recLook.ts says why). Your own house behind its back door,
 * the backs of the terraces on all four sides with somebody in about one window in six, more roofs behind them, the
 * church, a crane and the ground's floodlights going off into the haze. The way the Rec's town is made
 * (cutscene/storyOutTown.ts): brick, slate and painted things are three draws for the whole town, lit windows and all.
 */
import { Bag, mixHex, rand, tone, type P3, type Paint, type PieceOpts, type Put } from "../cutscene/storyOutKit";
import { cell, type CellName } from "./recPaint";
import type { RecLook } from "./recLook";

/** Bricks and slates to the metre (storyOutKit.ts brickTile, slateTile). */
const BRICK: [number, number] = [1 / 1.8, 1 / 1.2], SLATE: [number, number] = [1 / 1.6, 1 / 1.6];
const REDS = ["#a5644e", "#9a5a47", "#ad7058", "#94604f", "#a86a4c", "#9f6a58"], SLATES = ["#6d747a", "#646b72", "#767a7c", "#5f676e"];
/** Light groups of the bank: 1 lamps and lit windows, 2 the shed's own bulb, 3 the crane's red lamps. */
export const LIT = { window: 1, shed: 2, red: 3, balloon: 4, flame: 5, bulb: 6 };

const WHITE: [number, number] = [(cell("plain")[0] + cell("plain")[2]) / 2, (cell("plain")[1] + cell("plain")[3]) / 2];
/** A bag whose pieces are plain paint unless they ask for a cell of the picture (recPaint.ts townPicture). */
export class PaintBag extends Bag {
  add(geo: any, paint: Paint = "#ffffff", put: Put = {}, o: PieceOpts & { cell?: unknown } = {}): this { return super.add(geo, paint, put, o.uv || o.metre || o.cell ? o : { ...o, uv: () => WHITE }); }
  /** A straight rod with open ends (nobody sees the end of a wire): half the triangles of the kit's. */
  rod(a: P3, b: P3, r: number, paint: Paint, sides = 6, o: PieceOpts = {}): this {
    const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), len = d.length(), g = new T.CylinderGeometry(r, r, len, sides, 1, true);
    g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)));
    return this.add(g, paint, {}, o);
  }
}
export interface TownBags { brick: Bag; slate: Bag; paint: PaintBag }

/**
 * A terrace seen from behind: `n` houses along +x from the frame's origin, their backs facing +z. Each has its main
 * back wall, a lower wing sticking out (the bathroom over the kitchen), a chimney, a drainpipe and two or three windows.
 */
function backs(b: TownBags, put: Put, n: number, seed: number, o: { lit?: number; far?: boolean; yards?: boolean } = {}) {
  const r = rand(seed), W = 4.7, E = 5.3, R = 2.5, D = 7.6;
  b.paint.in(put, () => b.brick.in(put, () => b.slate.in(put, () => {
    for (let i = 0; i < n; i++) {
      const x = i * W, br = REDS[Math.floor(r() * REDS.length)], sl = SLATES[Math.floor(r() * SLATES.length)], flip = i % 2 === 1, step = (r() - 0.5) * 0.24, H = E + step;
      const wash = r() < 0.2 ? "#cfc6b4" : null; // one in five is rendered and painted
      const wall = (a: P3, c: P3, d: P3, e: P3, k = 0) => (wash ? b.paint.quad(a, c, d, e, tone(wash, k), { shade: [0.86, 1] }) : b.brick.quad(a, c, d, e, tone(br, k), { metre: BRICK, shade: [0.84, 1] }));
      wall([x, 0, 0], [x + W, 0, 0], [x + W, H, 0], [x, H, 0]);
      b.slate.quad([x, H - 0.05, 0.3], [x + W, H - 0.05, 0.3], [x + W, H + R, -D / 2], [x, H + R, -D / 2], sl, { metre: SLATE, shade: [0.86, 1.04] });
      // the chimney on the party wall, its pots
      const cx = x + (flip ? 0 : W);
      if (i % 2 === 0 || o.far) { b.brick.box(0.66, 1.7, 1.2, cx, H + R + 0.35, -D / 2 + 0.5, tone(br, -0.14), { metre: BRICK }); if (!o.far) for (const q of [-0.32, 0.12]) b.paint.rod([cx, H + R + 1.18, -D / 2 + 0.5 + q], [cx, H + R + 1.62, -D / 2 + 0.5 + q], 0.125, q > 0 ? "#b1654a" : "#c0a986", 5); }
      const win = (n2: CellName, wx: number, wy: number, w: number, h: number, z: number, sill = true) => { const lit = n2.startsWith("lit") || n2 === "bathLit" || n2 === "doorLit" || n2 === "kitchen"; b.paint.panel(w, h, wx, wy, z + 0.03, lit ? "#ffffff" : "#d8dcda", { cell: cell(n2), lit: lit ? LIT.window : 0 }); if (sill && !o.far) b.paint.quad([wx - w / 2 - 0.08, wy - h / 2 - 0.12, z + 0.1], [wx + w / 2 + 0.08, wy - h / 2 - 0.12, z + 0.1], [wx + w / 2 + 0.08, wy - h / 2, z + 0.1], [wx - w / 2 - 0.08, wy - h / 2, z + 0.1], "#b9b1a3", {}); };
      const pick = (): CellName => { const q = r(), l = o.lit ?? 0.2; return q < l * 0.45 ? "lit0" : q < l * 0.75 ? "lit1" : q < l ? "lit2" : (["dark0", "dark1", "dark2"] as CellName[])[Math.floor(r() * 3)]; };
      // the wing, on the side away from the chimney: half the width, a slope of its own
      const wl = 2.15, x0 = flip ? x + W - wl : x, x1 = x0 + wl, WD = 3.1, WH = H - 0.85, inner = flip ? x0 : x1, s = flip ? -1 : 1;
      const wx = flip ? x + (W - wl) / 2 : x + W - (W - wl) / 2;
      win(pick(), wx, 3.95, 1.1, 1.4, 0); if (!o.far) { win(r() < 0.3 ? "doorLit" : "doorDark", wx - 0.55, 1.1, 0.95, 2.1, 0, false); win(pick(), wx + 0.55, 1.75, 0.7, 1.0, 0); }
      if (!o.far) {
        wall([x0, 0, WD], [x1, 0, WD], [x1, WH, WD], [x0, WH, WD], -0.04);
        if (s > 0) wall([inner, 0, WD], [inner, 0, 0], [inner, WH, 0], [inner, WH, WD], -0.12); else wall([inner, 0, 0], [inner, 0, WD], [inner, WH, WD], [inner, WH, 0], -0.12);
        const hi = WH + 1.15, lo = WH - 0.05, xo = inner + s * 0.18, xi = flip ? x1 : x0; // the slope runs down to the inner side
        if (s > 0) b.slate.quad([xo, lo, WD + 0.15], [xo, lo, 0], [xi, hi, 0], [xi, hi, WD + 0.15], tone(sl, -0.05), { metre: SLATE }); else b.slate.quad([xo, lo, 0], [xo, lo, WD + 0.15], [xi, hi, WD + 0.15], [xi, hi, 0], tone(sl, -0.05), { metre: SLATE });
        wall([x0, WH, WD], [x1, WH, WD], [flip ? x1 : x0, hi, WD], [flip ? x1 : x0, hi, WD], -0.06);
        win(r() < (o.lit ?? 0.2) * 1.4 ? "bathLit" : "bathDark", (x0 + x1) / 2, 3.55, 0.72, 0.86, WD); win(r() < 0.34 ? "kitchen" : pick(), (x0 + x1) / 2, 1.5, 1.25, 1.05, WD);
        // the drainpipe, white or black, in the corner; now and then a dish
        const pc = r() < 0.5 ? "#d2cfc6" : "#2c2f30"; b.paint.quad([inner + s * 0.1, 0, 0.12], [inner + s * 0.2, 0, 0.12], [inner + s * 0.2, H, 0.12], [inner + s * 0.1, H, 0.12], pc, {}); if (s < 0) b.paint.quad([inner + s * 0.2, 0, 0.12], [inner + s * 0.1, 0, 0.12], [inner + s * 0.1, H, 0.12], [inner + s * 0.2, H, 0.12], pc, {});
        if (r() < 0.45) b.paint.add(new b.paint.T.CircleGeometry(0.34, 8), "#c7c9c6", { at: [wx + 0.95 * -s, H - 0.55, 0.3], rot: [-0.5, 0.5, 0], scale: [1, 0.9, 1] });
      }
    }
    // the gable at each end, and the gutter along the whole row
    const L = n * W, end = (x: number, side: 1 | -1) => { const q = (y: number, z: number): P3 => [x, y, z]; const c = REDS[(seed + (side > 0 ? 1 : 3)) % REDS.length]; const p: P3[] = side > 0 ? [q(0, 0), q(0, -D), q(E, -D), q(E, 0)] : [q(0, -D), q(0, 0), q(E, 0), q(E, -D)]; b.brick.quad(p[0], p[1], p[2], p[3], tone(c, -0.1), { metre: BRICK, shade: [0.84, 1] }); if (side > 0) b.brick.quad(q(E, 0), q(E, -D), q(E + R, -D / 2), q(E + R, -D / 2), tone(c, -0.1), { metre: BRICK }); else b.brick.quad(q(E, -D), q(E, 0), q(E + R, -D / 2), q(E + R, -D / 2), tone(c, -0.1), { metre: BRICK }); };
    end(L, 1); end(0, -1);
    b.paint.box(L, 0.1, 0.1, L / 2, E - 0.02, 0.28, "#3a3d3e");
    // their own back walls and gates, and what shows over them
    if (o.yards) { b.brick.box(L, 1.9, 0.24, L / 2, 0.95, 7.4, (_x, y) => (y > 0.9 ? "#8a7a68" : "#8d5a48"), { metre: BRICK }); for (let i = 0; i < n; i++) b.paint.panel(0.95, 1.8, i * W + 3.4, 0.92, 7.54, ["#3f5a4c", "#5b4636", "#6a2f2c", "#44525e"][i % 4], { cell: cell("boards") }); }
  })));
}

/** Your house: two floors and a slate roof behind the back door scene.ts already has in the east fence (17.95, 6.6). */
function yourHouse(b: TownBags) {
  const x = 18.62, z0 = 1.2, z1 = 12.6, H = 5.6, D = 8.5, br = "#a86c52", M = { metre: BRICK, shade: [0.86, 1] as [number, number] };
  b.brick.quad([x, 0, z0], [x, 0, z1], [x, H, z1], [x, H, z0], br, M);
  b.brick.quad([x, 0, z1], [x + D, 0, z1], [x + D, H, z1], [x, H, z1], tone(br, -0.08), M); b.brick.quad([x + D, 0, z0], [x, 0, z0], [x, H, z0], [x + D, H, z0], tone(br, -0.08), M);
  b.brick.quad([x, H, z1], [x + D, H, z1], [x + D / 2, H + 2.7, z1], [x + D / 2, H + 2.7, z1], tone(br, -0.08), M); b.brick.quad([x + D, H, z0], [x, H, z0], [x + D / 2, H + 2.7, z0], [x + D / 2, H + 2.7, z0], tone(br, -0.08), M);
  b.slate.quad([x - 0.35, H - 0.1, z0 - 0.25], [x - 0.35, H - 0.1, z1 + 0.25], [x + D / 2, H + 2.75, z1 + 0.25], [x + D / 2, H + 2.75, z0 - 0.25], "#6b727a", { metre: SLATE, shade: [0.88, 1.04] });
  b.paint.box(0.12, 0.12, z1 - z0 + 0.4, x - 0.36, H - 0.1, (z0 + z1) / 2, "#33383a"); b.paint.rod([x - 0.14, 0, z0 + 0.5], [x - 0.14, H, z0 + 0.5], 0.05, "#33383a", 6);
  b.brick.box(1.1, 1.9, 0.7, x + D / 2, H + 3.1, z1 - 0.9, tone(br, -0.1), { metre: BRICK }); for (const q of [-0.26, 0.26]) b.paint.cyl(0.12, 0.15, 0.46, x + D / 2 + q, H + 4.25, z1 - 0.9, "#b1654a", 7);
  const win = (c: CellName, z: number, y: number, w: number, h: number) => { const lit = c.startsWith("lit") || c === "bathLit"; b.paint.add(new b.paint.T.PlaneGeometry(w, h), lit ? "#ffffff" : "#d8dcda", { at: [x - 0.04, y, z], rot: [0, -Math.PI / 2, 0] }, { lit: lit ? LIT.window : 0, uv: (px, py) => { const [u0, v0, u1, v1] = cell(c); return [u0 + (u1 - u0) * (px / w + 0.5), v0 + (v1 - v0) * (py / h + 0.5)]; } }); b.paint.box(0.16, 0.12, w + 0.24, x - 0.08, y - h / 2 - 0.06, z, "#c5bdae"); };
  // the kitchen at the back, round the door you go in by (scene.ts HOUSE): the same brick, not a plain brown slab
  const f = 17.942, zd = 6.6, q = (a: number, c: number, y0: number, y1: number) => b.brick.quad([f, y0, a], [f, y0, c], [f, y1, c], [f, y1, a], tone(br, 0.06), M);
  q(zd - 2.6, zd - 0.65, 0, 3.4); q(zd + 0.65, zd + 2.6, 0, 3.4); q(zd - 0.65, zd + 0.65, 2.3, 3.4); q(zd - 1.3, zd + 1.3, 3.4, 4.25);
  win("lit1", 3.0, 4.35, 1.25, 1.35); win("bathLit", 6.6, 4.6, 0.75, 0.85); win("dark1", 10.6, 4.35, 1.25, 1.35); win("lit0", 11.0, 1.6, 1.5, 1.3);
}

/** A church a good way off: a square tower with a parapet, a spire, a long roof. Mixed into the haze by hand as well as by it. */
function church(b: TownBags, x: number, z: number, up: number, haze: string, k: number) { b.paint.in({ at: [x, up, z] }, () => churchAt(b, 0, 0, haze, k)); }
function churchAt(b: TownBags, x: number, z: number, haze: string, k: number) {
  const st = mixHex("#8b8375", haze, k), dk = mixHex("#4c5257", haze, k), B = b.paint;
  B.box(6.2, 21, 6.2, x, 10.5, z, st); B.box(6.9, 0.8, 6.9, x, 21.2, z, tone(st, 0.05));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { B.box(0.95, 1.5, 0.95, x + sx * 2.95, 22.2, z + sz * 2.95, st); B.cyl(0.02, 0.6, 2.6, x + sx * 2.95, 24.2, z + sz * 2.95, st, 4); }
  B.cyl(0.05, 3.3, 17, x, 30, z, dk, 8); B.box(0.16, 2, 0.16, x, 39.2, z, dk); B.box(1.1, 0.16, 0.16, x, 39.4, z, dk);
  for (const y of [8, 15.6]) for (const s of [-0.95, 0.95]) B.box(1.0, 2.9, 0.1, x + s, y, z + 3.12, dk);
  B.cyl(1.25, 1.25, 0.12, x, 18.6, z + 3.15, mixHex("#e9e2cc", haze, k * 0.7), 14, { rot: [Math.PI / 2, 0, 0] });
  B.box(17, 8, 9, x + 11.5, 4, z, st); B.prism([[-5.2, 0], [5.2, 0], [0, 5.4]], 17.4, dk, { at: [x + 11.5, 8, z], rot: [0, Math.PI / 2, 0] });
}
/** A tower crane, its jib out over whatever they are building. */
function crane(b: TownBags, x: number, z: number, h: number, yaw: number, color: string) {
  const B = b.paint;
  B.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => {
    const s = 0.85; for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B.rod([a * s, 0, c * s], [a * s, h, c * s], 0.13, color, 3);
    for (let i = 0, y = 0; y < h - 1; i++, y += 2.6) { const f = i % 2 ? 1 : -1; B.rod([-s * f, y, s], [s * f, y + 2.6, s], 0.08, color, 3); B.rod([s, y, -s * f], [s, y + 2.6, s * f], 0.08, color, 3); }
    B.box(1.7, 1.9, 1.7, 0, h + 0.4, 1.2, tone(color, -0.2)); B.rod([0, h, 0], [0, h + 6.5, 0], 0.17, color, 4);
    for (const y of [0, 1.25]) B.rod([-11, h + 1.4 + y * 0.3, 0], [33, h + 1.4 + y, 0], 0.12, color, 3); for (let q = -10; q < 33; q += 2.2) B.rod([q, h + 1.4, 0], [q + 1.1, h + 2.55, 0], 0.07, color, 3);
    B.rod([0, h + 6.5, 0], [25, h + 2.6, 0], 0.06, color, 3); B.rod([0, h + 6.5, 0], [-10, h + 1.6, 0], 0.06, color, 3); B.box(3.2, 2.2, 1.4, -9.6, h + 0.4, 0, tone(color, -0.35));
    B.rod([18, h + 1.4, 0], [18, h - 9, 0], 0.05, color, 3); B.box(0.5, 0.7, 0.5, 18, h - 9.3, 0, color); for (const [q, y] of [[33, h + 2.8], [0, h + 6.8]]) B.ball(0.42, q, y, 0, "#ff5a40", 6, 1, { lit: LIT.red });
  });
}
/** One of the ground's four floodlight towers, over the rooftops. */
function floodlight(b: TownBags, x: number, z: number, h: number, yaw: number, color: string) {
  const B = b.paint;
  B.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => {
    for (const s of [-1, 1]) for (const q of [-1, 1]) B.rod([s * 1.5, 0, q * 1.5], [s * 0.6, h, q * 0.6], 0.13, color, 3);
    for (let i = 0; i < 8; i++) { const y = (h * i) / 8, w = 1.5 - (0.9 * i) / 8, f = i % 2 ? 1 : -1; B.rod([-w * f, y, w], [w * f, y + h / 8, w * 0.94], 0.07, color, 3); }
    B.box(5.4, 3.7, 0.3, 0, h + 1.5, 0.3, tone(color, -0.2)); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) B.panel(0.62, 0.62, -2.2 + i * 0.88, h + 0.2 + j * 0.88, 0.5, "#e9efe9");
  });
}

/** All of it. North is behind the shop, the gate is south. */
/** `level`: from 2 up the west is open country (./recPlaces.ts), so nothing of the town stands there. */
export function recTown(b: TownBags, L: RecLook, level = 1) {
  const west = level > 1, haze = L.fog.color;
  yourHouse(b);
  // over the back fence, behind the shop and the training pitch, their own yards between; then the hill, a row and a row above it
  backs(b, { at: [west ? -21.5 : -45, 0.25, -28] }, west ? 14 : 19, 11, { yards: true, lit: 0.3 });
  const slope = mixHex(L.grass.base, haze, 0.3); const wx = west ? -24 : -120; b.paint.quad([wx, 0.2, -36], [120, 0.2, -36], [120, 9.5, -72], [wx, 9.5, -72], slope); b.paint.quad([wx, 9.5, -72], [120, 9.5, -72], [120, 10.5, -112], [wx, 10.5, -112], mixHex(slope, haze, 0.4));
  // to the west beyond the stable, and to the east past your own house
  if (!west) backs(b, { at: [-40, 0, 26], rot: [0, Math.PI / 2, 0] }, 12, 23, { yards: true, lit: 0.24 });
  backs(b, { at: [41, 0, -36], rot: [0, -Math.PI / 2, 0] }, 7, 31, { yards: true });
  // across the street from the gate
  backs(b, { at: [38, 0, 35], rot: [0, Math.PI, 0] }, west ? 12 : 16, 47, { lit: 0.26 });
  // more roofs behind, softer and softer
  const far = (put: Put, n: number, seed: number) => backs(b, put, n, seed, { far: true, lit: 0.12 });
  far({ at: [west ? -20 : -60, 3.6, -48] }, west ? 15 : 24, 61); far({ at: [west ? -20 : -66, 8.2, -66] }, west ? 17 : 27, 67); if (!west) far({ at: [-66, 1.4, 20], rot: [0, Math.PI / 2, 0] }, 13, 71);
  church(b, -47, -100, 9, haze, 0.12); crane(b, 34, -84, 34, 2.5, mixHex("#b08a3c", haze, 0.2)); if (!west) floodlight(b, -78, -96, 33, 0.5, mixHex("#59636a", haze, 0.15)); floodlight(b, 9, -110, 35, -0.1, mixHex("#59636a", haze, 0.2));
}
