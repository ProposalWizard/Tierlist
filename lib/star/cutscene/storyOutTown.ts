/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KINGSMOOR'S STREETS (story mode, 25 Dec 2026): the terraced houses, lamp posts, bus shelter, bins and railings that
 * the story's outside places share, so the town by the Rec is the town by the chip shop. A whole row is three draws
 * however long it is: brick, slate, and everything painted (paint carries the light groups: lit windows).
 *
 * A row is built in its own frame: the fronts on z 0 facing +z, along x.
 */
import type { StyleKit } from "../style3d/kit";
import { Bag, brickTile, mixHex, paintMat, rand, slateTile, tex, tone, type LitBank, type P3, type Paint, type Put } from "./storyOutKit";

export const BRICK: [number, number] = [1 / 1.8, 1 / 1.2];
const SLATE: [number, number] = [1 / 1.6, 1 / 1.6];
/** What the windows show: low, high (the sky in them), and a room with its light on. */
export interface Panes { low: string; high: string; room: string; net: string }

export class Town {
  readonly brick: Bag; readonly slate: Bag; readonly paint: Bag;
  private own: any[] = [];
  constructor(private T: any, private kit: StyleKit, readonly panes: Panes) { this.brick = new Bag(T); this.slate = new Bag(T); this.paint = new Bag(T); }
  /** Everything built inside `fn` stands in this frame. */
  in(p: Put, fn: () => void) { this.brick.in(p, () => this.slate.in(p, () => this.paint.in(p, fn))); return this; }

  /**
   * A flat wall w × h, its bottom left at x, y on z, facing +z, with holes in it (x, y, width, height from its bottom
   * left) that go `deep` in: the light catches the edge of every window.
   */
  wall(w: number, h: number, x: number, y: number, z: number, color: Paint, holes: [number, number, number, number][] = [], deep = 0.1, bag: "brick" | "paint" = "brick") {
    const xs = Array.from(new Set([0, w, ...holes.flatMap(([a, , c]) => [a, a + c])])).sort((a, b) => a - b), ys = Array.from(new Set([0, h, ...holes.flatMap(([, b, , d]) => [b, b + d])])).sort((a, b) => a - b);
    const B = this[bag], o = bag === "brick" ? { metre: BRICK } : {};
    for (let i = 0; i < xs.length - 1; i++) {
      // one quad down each column between holes
      let from: number | null = null;
      for (let j = 0; j <= ys.length - 1; j++) {
        const mx = (xs[i] + xs[i + 1]) / 2, my = j < ys.length - 1 ? (ys[j] + ys[j + 1]) / 2 : Infinity, open = my === Infinity || holes.some(([a, b, c, d]) => mx > a && mx < a + c && my > b && my < b + d);
        if (!open && from === null) from = ys[j];
        if (open && from !== null) { const [a, b, c, d] = [x + xs[i], y + from, x + xs[i + 1], y + ys[j]]; B.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], color, o); from = null; }
      }
    }
    const dark = (k: number) => (typeof color === "string" ? tone(color, k) : color);
    for (const [a, b, c, d] of holes) {
      const [l, r, t, m] = [x + a, x + a + c, y + b + d, y + b];
      B.quad([l, m, z], [l, m, z - deep], [l, t, z - deep], [l, t, z], dark(-0.35), o); B.quad([r, m, z - deep], [r, m, z], [r, t, z], [r, t, z - deep], dark(-0.35), o); B.quad([l, t, z - deep], [r, t, z - deep], [r, t, z], [l, t, z], dark(-0.55), o);
    }
    return this;
  }

  /** A window filling a hole: frame, a bar across, glass, curtains. `lit`: its light group (its room shows when it is on). */
  window(x: number, y: number, z: number, w: number, h: number, o: { frame?: string; lit?: number; on?: boolean; curtain?: string | null; bars?: "sash" | "cross" | "none"; seed?: number; /** across a field: painted flat */ flat?: boolean } = {}) {
    const P = this.paint, f = 0.055, fr = o.frame ?? "#e9e6de", r = rand((o.seed ?? 1) * 97 + 3), on = o.on ?? false;
    const c: Paint = on ? (_x, yy) => mixHex(tone(this.panes.room, -0.35), this.panes.room, Math.min(1, Math.max(0, (yy - y) / h + 0.25))) : (_x, yy) => mixHex(this.panes.low, this.panes.high, Math.pow(Math.max(0, Math.min(1, (yy - y) / h)), 1.3));
    P.quad([x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z], c, { lit: o.lit ?? 0 });
    if (o.curtain !== null) { const cu = o.curtain ?? "#d9d4c8", k = on ? 0.2 : 0.13 + r() * 0.12, cc: Paint = mixHex(cu, on ? this.panes.room : this.panes.net, on ? 0.45 : 0.6); for (const s of [0, 1]) { const a = s ? x + w - w * k : x, b = s ? x + w : x + w * k; P.quad([a, y, z + 0.006], [b, y, z + 0.006], [b, y + h, z + 0.006], [a, y + h, z + 0.006], cc, { lit: o.lit ?? 0, shade: [0.72, 1] }); } }
    if (o.flat) {
      for (const [bw, bh, bx, by] of [[w, 0.075, x + w / 2, y + 0.037], [w, 0.075, x + w / 2, y + h - 0.037], [0.075, h, x + 0.037, y + h / 2], [0.075, h, x + w - 0.037, y + h / 2], ...(o.bars !== "none" ? [[w, 0.055, x + w / 2, y + h * 0.52]] : []), ...(o.bars === "cross" ? [[0.055, h, x + w / 2, y + h / 2]] : [])]) P.panel(bw, bh, bx, by, z + 0.03, fr);
      P.panel(w + 0.16, 0.1, x + w / 2, y - 0.05, z + 0.15, "#b7aea0"); P.panel(w + 0.2, 0.2, x + w / 2, y + h + 0.1, z + 0.13, "#b3aa9c", { shade: [0.86, 1] }); return this;
    }
    for (const [bw, bh, bx, by] of [[w, f, x + w / 2, y + f / 2], [w, f, x + w / 2, y + h - f / 2], [f, h, x + f / 2, y + h / 2], [f, h, x + w - f / 2, y + h / 2]]) P.box(bw, bh, 0.05, bx, by, z + 0.02, fr);
    if (o.bars !== "none") P.box(w, 0.045, 0.04, x + w / 2, y + h * 0.52, z + 0.025, fr);
    if (o.bars === "cross") P.box(0.045, h, 0.035, x + w / 2, y + h / 2, z + 0.022, fr);
    // a stone sill and lintel
    P.box(w + 0.16, 0.08, 0.17, x + w / 2, y - 0.04, z + 0.1, "#b7aea0"); P.box(w + 0.2, 0.2, 0.03, x + w / 2, y + h + 0.1, z + 0.11, "#b3aa9c", { shade: [0.86, 1] });
    return this;
  }

  /** A front door in its hole: panels, a letter box, a knob, a light over it. */
  door(x: number, y: number, z: number, w: number, h: number, color: string, o: { lit?: number; on?: boolean; glazed?: boolean; flat?: boolean } = {}) {
    const P = this.paint, dh = h - 0.38, mx = x + w / 2, fr = "#e4e0d6";
    if (o.flat) { P.panel(w, h, mx, y + h / 2, z, fr); P.panel(w - 0.14, 0.24, mx, y + h - 0.17, z + 0.01, o.on ? this.panes.room : this.panes.high, { lit: o.lit ?? 0 }); P.panel(w - 0.14, dh, mx, y + dh / 2, z + 0.01, color, { shade: [0.8, 1.02] }); for (const s of [-1, 1]) for (const [q, k] of [[0.24, 0.34], [0.72, 0.4]]) P.panel((w - 0.14) / 2 - 0.1, dh * k, mx + s * (w - 0.14) * 0.24, y + dh * q, z + 0.016, tone(color, 0.09)); P.panel(w + 0.3, 0.16, mx, y - 0.08, z + 0.44, "#a89f92"); return this; }
    P.box(w, 0.05, 0.08, mx, y + dh + 0.03, z + 0.02, fr); for (const s of [0, 1]) P.box(0.06, h, 0.08, s ? x + w - 0.03 : x + 0.03, y + h / 2, z + 0.02, fr); P.box(w, 0.06, 0.08, mx, y + h - 0.03, z + 0.02, fr);
    P.quad([x + 0.06, y + dh + 0.05, z], [x + w - 0.06, y + dh + 0.05, z], [x + w - 0.06, y + h - 0.05, z], [x + 0.06, y + h - 0.05, z], o.on ? this.panes.room : this.panes.high, { lit: o.lit ?? 0 });
    P.box(w - 0.12, dh, 0.05, mx, y + dh / 2, z - 0.01, color, { shade: [0.8, 1.02] });
    const pw = (w - 0.12) / 2 - 0.11;
    for (const s of [-1, 1]) { P.cbox(pw, dh * 0.34, 0.03, 0.012, mx + s * (pw / 2 + 0.035), y + dh * 0.24, z + 0.018, tone(color, 0.07)); if (o.glazed) P.panel(pw, dh * 0.38, mx + s * (pw / 2 + 0.035), y + dh * 0.72, z + 0.02, o.on ? this.panes.room : this.panes.high, { lit: o.lit ?? 0 }); else P.cbox(pw, dh * 0.4, 0.03, 0.012, mx + s * (pw / 2 + 0.035), y + dh * 0.72, z + 0.018, tone(color, 0.07)); }
    P.cbox(0.27, 0.07, 0.03, 0.008, mx, y + dh * 0.475, z + 0.025, "#c9a34a"); P.box(0.2, 0.022, 0.012, mx, y + dh * 0.475, z + 0.042, "#3a2d14"); P.ball(0.03, mx + w * 0.3, y + dh * 0.47, z + 0.045, "#c9a34a", 7);
    P.box(w + 0.3, 0.16, 0.42, mx, y - 0.08, z + 0.26, "#a89f92");
    return this;
  }

  /** One two-up two-down, w wide from x. Its front is on z 0. */
  house(x: number, o: { w?: number; brick?: string; door?: string; flip?: boolean; seed?: number; lit?: { group: number; which: ("down" | "up" | "up2" | "door")[] }; chimney?: boolean; curtain?: string; plain?: boolean; deep?: number; /** only the hole: the door is the place's own */ noDoor?: boolean; /** across a field: its windows and door painted flat */ far?: boolean } = {}) {
    const w = o.w ?? 4.5, H = 5.15, deep = o.deep ?? 8, br = o.brick ?? "#a45f48", P = this.paint, seed = o.seed ?? 1, on = (k: "down" | "up" | "up2" | "door") => !!o.lit?.which.includes(k), g = (k: "down" | "up" | "up2" | "door") => (on(k) ? o.lit!.group : 0);
    const X = (a: number, len: number) => (o.flip ? w - a - len : a), dn: [number, number, number, number] = [X(1.75, 1.75), 0.78, 1.75, 1.42], dr: [number, number, number, number] = [X(0.42, 0.95), 0.16, 0.95, 2.34], u1: [number, number, number, number] = [X(1.95, 1.35), 3.12, 1.35, 1.25], u2: [number, number, number, number] = [X(0.5, 0.78), 3.12, 0.78, 1.25];
    const shade: Paint = (_x, y) => tone(br, y < 0.3 ? -0.3 : 0);
    this.wall(w, H, x, 0, 0, shade, [dn, dr, u1, u2], 0.12);
    const cur = o.curtain ?? ["#d9d4c8", "#b9a58c", "#9fb0b4", "#c9b0a8"][seed % 4];
    this.window(x + dn[0], dn[1], -0.12, dn[2], dn[3], { bars: "cross", lit: g("down"), on: on("down"), curtain: cur, seed, flat: o.far });
    this.window(x + u1[0], u1[1], -0.12, u1[2], u1[3], { lit: g("up"), on: on("up"), curtain: cur, seed: seed + 2, flat: o.far });
    this.window(x + u2[0], u2[1], -0.12, u2[2], u2[3], { lit: g("up2"), on: on("up2"), curtain: cur, seed: seed + 5, flat: o.far });
    if (!o.noDoor) this.door(x + dr[0], dr[1], -0.12, dr[2], dr[3], o.door ?? "#2f4b3a", { lit: g("door"), on: on("door"), glazed: seed % 3 === 0, flat: o.far });
    // a course of darker brick, the gutter, a down pipe
    P.box(w, 0.09, 0.03, x + w / 2, 2.86, 0.012, tone(br, -0.18)); P.box(w, 0.11, 0.13, x + w / 2, H - 0.02, 0.07, "#2b2d30"); P.box(0.075, H, 0.075, x + (o.flip ? 0.09 : w - 0.09), H / 2, 0.045, "#2f3134");
    // the roof, the back wall, chimney and pots
    const R = 2.55, e = 0.2, mid = -deep / 2; const sl: Paint = "#ffffff";
    this.slate.quad([x, H - 0.05, e], [x + w, H - 0.05, e], [x + w, H + R, mid], [x, H + R, mid], sl, { metre: SLATE, shade: [0.88, 1.02] });
    this.slate.quad([x + w, H - 0.05, -deep - e], [x, H - 0.05, -deep - e], [x, H + R, mid], [x + w, H + R, mid], sl, { metre: SLATE });
    P.box(w, 0.12, 0.2, x + w / 2, H + R + 0.02, mid, "#8d5442");
    if (!o.plain) this.brick.quad([x + w, 0, -deep], [x, 0, -deep], [x, H, -deep], [x + w, H, -deep], br, { metre: BRICK });
    if (o.chimney !== false) { const cx = x + (o.flip ? w : 0); this.brick.box(0.62, 1.6, 1.15, cx, H + R + 0.45, mid + 0.4, tone(br, -0.12), { metre: BRICK }); P.box(0.76, 0.12, 1.3, cx, H + R + 1.28, mid + 0.4, "#8a8278"); for (const q of [-0.36, 0, 0.36]) P.cyl(0.1, 0.13, 0.42, cx, H + R + 1.52, mid + 0.4 + q, q ? "#b1654a" : "#c8b48e", o.far ? 5 : 8); }
    return this;
  }
  /** The gable wall at an end of a row. */
  gable(x: number, side: 1 | -1, color = "#a45f48", deep = 8) {
    const H = 5.15, R = 2.55, q = (a: P3, b: P3, c: P3, d: P3) => (side > 0 ? this.brick.quad(b, a, d, c, color, { metre: BRICK }) : this.brick.quad(a, b, c, d, color, { metre: BRICK }));
    q([x, 0, -deep], [x, 0, 0], [x, H, 0], [x, H, -deep]); q([x, H, -deep], [x, H, 0], [x, H + R, -deep / 2], [x, H + R, -deep / 2]);
    return this;
  }
  /** A row of n from x: each a little different. `lit(i)`: which of its windows are on, in which group. */
  row(x: number, n: number, o: { w?: number; seed?: number; plain?: boolean; far?: boolean; /** every brick a step towards this colour */ wash?: [string, number]; lit?: (i: number) => { group: number; which: ("down" | "up" | "up2" | "door")[] } | undefined; skip?: number[] } = {}) {
    const w = o.w ?? 4.5, r = rand(o.seed ?? 4), br = ["#a45f48", "#9a5640", "#ad6a50", "#93523e", "#a8654c", "#b8a58c"], dr = ["#2f4b3a", "#26324d", "#7a2723", "#1f2022", "#c9c4b6", "#46606e", "#5a3a28"];
    for (let i = 0; i < n; i++) { const bi = Math.floor(r() * br.length), di = Math.floor(r() * dr.length), sd = Math.floor(r() * 40); if (o.skip?.includes(i)) continue; this.house(x + i * w, { w, brick: o.wash ? mixHex(br[bi], o.wash[0], o.wash[1]) : br[bi], door: dr[di], flip: i % 2 === 1, chimney: i % 2 === 0, seed: sd, plain: o.plain, far: o.far, lit: o.lit?.(i) }); }
    this.gable(x, -1); this.gable(x + n * w, 1);
    return this;
  }
  /** A low front wall with its coping, from x0 to x1 at z. */
  lowWall(x0: number, x1: number, z: number, h = 0.72, color = "#9a5a45") { this.brick.box(x1 - x0, h, 0.23, (x0 + x1) / 2, h / 2, z, (_x, y) => tone(color, y < 0 ? -0.22 : 0), { metre: BRICK }); this.paint.cbox(x1 - x0 + 0.06, 0.09, 0.31, 0.02, (x0 + x1) / 2, h + 0.045, z, "#b5aca0"); return this; }

  /** Everything as meshes (brick, slate, paint) with one light bank. */
  meshes(lit: LitBank, o: { pass?: boolean; cast?: boolean } = {}): any[] {
    const T = this.T, out: any[] = [], bt = tex(T, brickTile(), { repeat: true, aniso: 8 }), st = tex(T, slateTile(), { repeat: true, aniso: 4 });
    const bm = paintMat(this.kit, lit, { map: bt }), sm = paintMat(this.kit, lit, { map: st }), pm = paintMat(this.kit, lit);
    for (const [b, m, n] of [[this.brick, bm, "brick"], [this.slate, sm, "slate"], [this.paint, pm, "town"]] as [Bag, any, string][]) if (!b.empty) { const me = b.mesh(m, { name: n, pass: o.pass, cast: o.cast }); out.push(me); this.own.push(me.geometry); }
    this.own.push(bt, st, bm, sm, pm);
    return out;
  }
  dispose() { for (const x of this.own) x.dispose(); }
}

// ═════════════════════════════════ street furniture (into any painted bag) ═════════════════════════════════

/** A street lamp: its foot at x, z, its arm out along `yaw`. Returns where the light is. */
export function streetLamp(b: Bag, x: number, z: number, yaw: number, o: { h?: number; lit?: number; color?: string; arm?: number } = {}): P3 {
  const h = o.h ?? 6, arm = o.arm ?? 1.1, post = "#5c6360", dx = Math.sin(yaw), dz = Math.cos(yaw);
  b.cyl(0.085, 0.1, 1.25, x, 0.62, z, post, 8); b.cyl(0.045, 0.07, h - 1.2, x, 1.2 + (h - 1.2) / 2, z, post, 7);
  b.tube([[x, h - 0.05, z], [x + dx * arm * 0.3, h + 0.22, z + dz * arm * 0.3], [x + dx * arm, h + 0.26, z + dz * arm]], 0.035, post, 8, 6);
  b.cbox(0.24, 0.12, 0.62, 0.04, x + dx * (arm + 0.28), h + 0.27, z + dz * (arm + 0.28), "#4a504e", { rot: [0, yaw, 0] });
  b.cbox(0.18, 0.05, 0.48, 0.02, x + dx * (arm + 0.28), h + 0.2, z + dz * (arm + 0.28), o.color ?? "#ffc06a", { rot: [0, yaw, 0], lit: o.lit ?? 0 });
  return [x + dx * (arm + 0.28), h + 0.16, z + dz * (arm + 0.28)];
}

/** A wheelie bin facing +z in its frame. */
export function wheelieBin(b: Bag, put: Put, color = "#3c4a41", o: { open?: boolean } = {}) {
  b.in(put, () => {
    b.add(boxTaper(b.T, 0.5, 0.56, 0.52, 0.6, 0.92), color, { at: [0, 0.54, 0] }, { shade: [0.72, 1] });
    b.cbox(0.6, 0.07, 0.68, 0.025, 0, o.open ? 1.2 : 1.045, o.open ? -0.34 : 0.0, tone(color, 0.06), { rot: o.open ? [-1.1, 0, 0] : [0.05, 0, 0] });
    b.box(0.5, 0.05, 0.08, 0, 0.97, -0.34, tone(color, -0.2)); for (const s of [-1, 1]) b.add(new b.T.CylinderGeometry(0.1, 0.1, 0.06, 10), "#17181a", { at: [s * 0.24, 0.1, -0.27], rot: [0, 0, Math.PI / 2] });
  });
}
/** A box narrower at the bottom than the top. */
export function boxTaper(T: any, wb: number, wt: number, db: number, dt: number, h: number): any {
  const g = new T.BoxGeometry(1, h, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) > 0 ? 1 : 0; p.setX(i, p.getX(i) * (k ? wt : wb)); p.setZ(i, p.getZ(i) * (k ? dt : db)); } g.computeVertexNormals(); return g;
}

/** A park bench facing +z in its frame, seat 0.46 up (people's sit clip fits it). */
export function bench(b: Bag, put: Put, o: { wood?: string; iron?: string; w?: number } = {}) {
  const wd = o.wood ?? "#7a5b3c", ir = o.iron ?? "#2b2f2d", w = o.w ?? 1.7;
  b.in(put, () => {
    for (let i = 0; i < 4; i++) b.cbox(w, 0.035, 0.09, 0.01, 0, 0.445, -0.18 + i * 0.105, i % 2 ? wd : tone(wd, -0.08));
    for (let i = 0; i < 3; i++) b.cbox(w, 0.095, 0.03, 0.01, 0, 0.58 + i * 0.125, -0.27 - i * 0.025, i % 2 ? tone(wd, -0.06) : wd, { rot: [-0.18, 0, 0] });
    for (const s of [-1, 1]) { const x = s * (w / 2 - 0.12); b.box(0.05, 0.44, 0.05, x, 0.22, 0.12, ir); b.rod([x, 0, -0.34], [x, 0.9, -0.33], 0.026, ir, 6); b.box(0.05, 0.04, 0.5, x, 0.42, -0.05, ir); b.box(0.05, 0.035, 0.42, x, 0.66, -0.02, ir); b.box(0.04, 0.22, 0.04, x, 0.55, 0.17, ir); }
  });
}

/**
 * A bus shelter, its open front facing +z in its frame, w along x: posts, a curved roof with a light in it, a bench
 * (seat 0.46 up, its front edge at z 0.02), glass at the back and one end. `glass`: a bag for the see-through panes.
 */
export function busShelter(b: Bag, glass: Bag | null, put: Put, o: { w?: number; d?: number; lit?: number; frame?: string; seat?: string; /** which end has a pane in it (-1: its -x end) */ end?: 1 | -1; /** no posts at the front: nothing between you and whoever sits in it */ open?: boolean } = {}) {
  const end = o.end ?? -1, w = o.w ?? 3.4, d = o.d ?? 1.45, fr = o.frame ?? "#2f4a44", H = 2.32;
  b.in(put, () => {
    for (const x of [-w / 2, -w / 6, w / 6, w / 2]) b.box(0.07, H, 0.07, x, H / 2, -d / 2, fr);
    for (const x of o.open ? [end * w / 2] : [-w / 2, w / 2]) b.box(0.07, H, 0.07, x, H / 2, d / 2 - 0.1, fr);
    b.box(w, 0.07, 0.06, 0, 0.32, -d / 2, fr); b.box(w, 0.06, 0.06, 0, 1.12, -d / 2, fr); b.box(w + 0.1, 0.12, 0.08, 0, H, d / 2 - 0.1, fr); b.box(w + 0.1, 0.1, 0.08, 0, H, -d / 2, fr);
    for (const x of [-w / 2, w / 2]) { b.box(0.06, 0.09, d, x, H, -0.05, fr); }
    b.box(0.06, 0.07, d - 0.1, end * w / 2, 0.32, -0.05, fr);
    // the roof: three planks of a curve
    const R: [number, number][] = [[-d / 2 - 0.12, H + 0.04], [-d / 4, H + 0.17], [d / 4 - 0.05, H + 0.19], [d / 2 + 0.18, H + 0.08]];
    for (let i = 0; i < 3; i++) { const [z0, y0] = R[i], [z1, y1] = R[i + 1]; b.quad([-w / 2 - 0.12, y1, z1], [w / 2 + 0.12, y1, z1], [w / 2 + 0.12, y0, z0], [-w / 2 - 0.12, y0, z0], tone(fr, 0.1)); b.quad([-w / 2 - 0.12, y0 - 0.03, z0], [w / 2 + 0.12, y0 - 0.03, z0], [w / 2 + 0.12, y1 - 0.03, z1], [-w / 2 - 0.12, y1 - 0.03, z1], "#c9cfca", { lit: o.lit ?? 0 }); }
    b.box(w + 0.24, 0.14, 0.03, 0, H + 0.07, d / 2 + 0.18, tone(fr, -0.15));
    b.cbox(w * 0.7, 0.05, 0.1, 0.015, 0, H + 0.06, -0.1, "#f6f8f4", { lit: o.lit ?? 0 });
    // the bench: a perch of three red slats on two legs
    for (let i = 0; i < 3; i++) b.cbox(w * 0.66, 0.05, 0.12, 0.018, 0, 0.44, -0.4 + i * 0.13, o.seat ?? "#a83a30"); for (const x of [-w * 0.24, w * 0.24]) { b.box(0.06, 0.42, 0.06, x, 0.21, -0.32, fr); b.box(0.05, 0.05, 0.36, x, 0.4, -0.28, fr); }
  });
  if (glass) glass.in(put, () => { for (const [x0, x1] of [[-w / 2, -w / 6], [-w / 6, w / 6], [w / 6, w / 2]]) for (const [y0, y1] of [[0.36, 1.09], [1.15, H - 0.05]]) glass.quad([x0 + 0.04, y0, -d / 2 + 0.01], [x1 - 0.04, y0, -d / 2 + 0.01], [x1 - 0.04, y1, -d / 2 + 0.01], [x0 + 0.04, y1, -d / 2 + 0.01], "#a9bfc0", { shade: [0.7, 1.1] }); glass.quad([end * w / 2, 0.36, d / 2 - 0.14], [end * w / 2, 0.36, -d / 2 + 0.04], [end * w / 2, H - 0.05, -d / 2 + 0.04], [end * w / 2, H - 0.05, d / 2 - 0.14], "#a9bfc0", { shade: [0.7, 1.1] }); });
}

/** A pylon far off, h tall, facing along `yaw`; and the wires from one to the next. */
export function pylon(b: Bag, x: number, z: number, h: number, yaw: number, color: string) {
  b.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => {
    const at = (y: number) => Math.max(0.5, h * 0.13 * (1 - (y / h) * 1.05)), lv = [0, 0.24, 0.44, 0.6, 0.73, 0.85, 0.96].map((k) => k * h);
    for (let i = 0; i < lv.length - 1; i++) { const [y0, y1, a, c] = [lv[i], lv[i + 1], at(lv[i]), at(lv[i + 1])]; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.rod([sx * a, y0, sz * a], [sx * c, y1, sz * c], 0.13, color, 3); for (const s of [1, -1]) { b.rod([-a, y0, s * a], [c, y1, s * c], 0.08, color, 3); b.rod([a, y0, s * a], [-c, y1, s * c], 0.08, color, 3); } }
    for (const [k, l] of [[0.66, 0.26], [0.79, 0.21], [0.91, 0.17]]) { const y = h * k; for (const s of [1, -1]) { b.rod([0, y + h * 0.035, 0], [s * h * l, y, 0], 0.12, color, 3); b.rod([0, y - h * 0.012, 0], [s * h * l, y, 0], 0.12, color, 3); b.rod([s * h * l, y, 0], [s * h * l, y - h * 0.045, 0], 0.09, color, 3); } }
  });
}
export function wires(b: Bag, a: { x: number; z: number; h: number; yaw: number }, c: { x: number; z: number; h: number; yaw: number }, color: string) {
  for (const [k, l] of [[0.66, 0.26], [0.79, 0.21], [0.91, 0.17]]) for (const s of [1, -1]) {
    const p = (q: typeof a): P3 => [q.x + Math.cos(q.yaw) * s * q.h * l, q.h * (k - 0.045), q.z - Math.sin(q.yaw) * s * q.h * l], A = p(a), C = p(c), n = 7; let last = A;
    for (let i = 1; i <= n; i++) { const t = i / n, q: P3 = [A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t - Math.sin(t * Math.PI) * a.h * 0.13, A[2] + (C[2] - A[2]) * t]; b.rod(last, q, 0.045, color, 3); last = q; }
  }
}

/** What a shop shows: cells on a sign sheet for its window and its name. */
export interface ShopLook { brick: string; paint: string; tile?: string; name: [number, number, number, number]; window: [number, number, number, number]; /** light groups: the window's, the name's, the flat's over it */ lit?: number; nameLit?: number; flat?: { group: number; which: (0 | 1)[] }; door?: string; shut?: boolean; doorLeft?: boolean; curtain?: string }
/**
 * A shop with a flat over it, w wide from x, its front on z 0: a tiled riser, a big window (a picture, set back), a
 * glazed door, its name over the lot; two windows and a slate roof above. `signs` takes the pictures.
 */
export function shop(t: Town, signs: Bag, x: number, w: number, o: ShopLook) {
  const P = t.paint, H = 6.1, R = 2.5, deep = 8, dw = 0.92, m = 0.26, dx = o.doorLeft ? x + m : x + w - m - dw, wx = o.doorLeft ? x + m + dw + 0.1 : x + m, ww = w - m * 2 - dw - 0.1, wy = 0.58, wh = 1.92, top = 2.6, in0 = -0.22;
  // upstairs
  const u: [number, number, number, number][] = [[w * 0.18, 0.62, 1.05, 1.36], [w * 0.82 - 1.05, 0.62, 1.05, 1.36]];
  t.wall(w, H - 3.35, x, 3.35, 0, o.brick, u, 0.12); u.forEach(([a, b, c, d], i) => { const on = !!o.flat?.which.includes(i as 0 | 1); t.window(x + a, 3.35 + b, -0.12, c, d, { lit: on ? o.flat!.group : 0, on, curtain: o.curtain ?? "#c9b9a4", seed: Math.round(x * 3) + i }); });
  // the front: pilasters, riser, the name and the ledge over it
  for (const q of [x + m / 2, x + w - m / 2]) P.box(m, 3.35, 0.16, q, 1.675, -0.02, tone(o.paint, -0.12), { shade: [0.8, 1] });
  P.box(w, 0.72, 0.16, x + w / 2, top + 0.36, 0.02, o.paint, { shade: [0.82, 1] }); P.box(w + 0.1, 0.1, 0.42, x + w / 2, top + 0.77, 0.12, tone(o.paint, 0.12)); signs.panel(w - m * 2, 0.56, x + w / 2, top + 0.36, 0.105, "#ffffff", { cell: o.name, lit: o.nameLit ?? 0 } as any);
  P.box(ww, wy, 0.14, wx + ww / 2, wy / 2, -0.06, o.tile ?? tone(o.paint, -0.2), { shade: [0.7, 1] }); P.box(ww + 0.06, 0.06, 0.22, wx + ww / 2, wy, -0.05, tone(o.paint, 0.18));
  signs.panel(ww, wh, wx + ww / 2, wy + wh / 2 + 0.02, o.shut ? -0.04 : in0, "#ffffff", { cell: o.window, lit: o.lit ?? 0 } as any);
  if (!o.shut) { for (const q of [0, 1 / 3, 2 / 3, 1]) P.box(0.055, wh, 0.07, wx + ww * q, wy + wh / 2, -0.05, tone(o.paint, 0.06)); P.box(ww, 0.055, 0.07, wx + ww / 2, wy + wh - 0.46, -0.05, tone(o.paint, 0.06)); }
  P.box(ww + 0.1, 0.1, 0.24, wx + ww / 2, wy + wh + 0.06, -0.08, tone(o.paint, -0.25));
  // the door
  { const c = o.door ?? tone(o.paint, -0.05), mx = dx + dw / 2; P.box(dw, 2.12, 0.06, mx, 1.08, -0.16, c); if (!o.shut) P.panel(dw - 0.24, 1.3, mx, 1.28, -0.125, (_x, y) => mixHex(t.panes.room, "#ffffff", 0.1 + y * 0.1), { lit: o.lit ?? 0 }); P.box(0.03, 0.4, 0.05, dx + 0.1, 1.1, -0.1, "#c9c4b6"); P.box(dw, 0.4, 0.04, mx, 2.36, -0.16, o.shut ? tone(c, -0.3) : t.panes.room, { lit: o.shut ? 0 : o.lit ?? 0 }); P.box(dw + 0.1, 0.08, 0.3, mx, 0.03, -0.05, "#8d877c"); }
  // the roof, a gutter, a chimney
  P.box(w, 0.12, 0.13, x + w / 2, H - 0.02, 0.07, "#2b2d30"); P.box(0.075, H - 3.4, 0.075, x + 0.12, 3.4 + (H - 3.4) / 2, 0.045, "#2f3134");
  t.slate.quad([x, H - 0.05, 0.2], [x + w, H - 0.05, 0.2], [x + w, H + R, -deep / 2], [x, H + R, -deep / 2], "#ffffff", { metre: SLATE, shade: [0.88, 1.02] });
  P.box(w, 0.12, 0.2, x + w / 2, H + R + 0.02, -deep / 2, "#8d5442"); t.brick.box(0.62, 1.6, 1.15, x, H + R + 0.45, -deep / 2 + 0.4, tone(o.brick, -0.12), { metre: BRICK }); for (const q of [-0.3, 0.1, 0.42]) P.cyl(0.1, 0.13, 0.42, x, H + R + 1.45, -deep / 2 + 0.4 + q, q > 0.2 ? "#c8b48e" : "#b1654a", 8);
}
/** Flats a long way off: a slab and its grid of windows, some lit (group `lit`). */
export function flats(b: Bag, x: number, z: number, w: number, h: number, wall: string, o: { lit?: number; share?: number; seed?: number; pane?: string; room?: string; yaw?: number; deep?: number } = {}) {
  const r = rand(o.seed ?? 5), d = o.deep ?? 9, nx = Math.round(w / 2.7), ny = Math.round((h - 2) / 2.8);
  b.in({ at: [x, 0, z], rot: [0, o.yaw ?? 0, 0] }, () => {
    b.box(w, h, d, 0, h / 2, -d / 2, wall, { shade: [0.86, 1] }); b.box(w * 0.3, 1.8, d * 0.5, w * 0.1, h + 0.9, -d / 2, tone(wall, -0.1));
    for (let j = 0; j < ny; j++) { b.box(w, 0.16, 0.12, 0, 2 + j * 2.8 - 0.3, 0.05, tone(wall, -0.16)); for (let i = 0; i < nx; i++) { const on = r() < (o.share ?? 0), X = -w / 2 + (i + 0.5) * (w / nx), Y = 2.9 + j * 2.8; b.quad([X - 0.85, Y - 0.65, 0.03], [X + 0.85, Y - 0.65, 0.03], [X + 0.85, Y + 0.65, 0.03], [X - 0.85, Y + 0.65, 0.03], on ? mixHex(o.room ?? "#ffcf87", ["#ffe2b0", "#ffb36a", "#cfe0ff"][Math.floor(r() * 3)], 0.5) : (o.pane ?? "#39434d"), { lit: on ? o.lit ?? 0 : 0 }); } }
  });
}
/** A gasholder a long way off: a ring of iron columns, and the drum half way up inside it. */
export function gasholder(b: Bag, x: number, z: number, r: number, h: number, color: string, up = 0.42) {
  const T = b.T, n = 16, at = (i: number, y: number, q = r): P3 => [x + Math.cos((i / n) * 6.2832) * q, y, z + Math.sin((i / n) * 6.2832) * q];
  for (let i = 0; i < n; i++) { b.rod(at(i, 0), at(i, h), 0.3, color, 4); for (const k of [0.36, 0.7, 1]) b.rod(at(i, h * k), at(i + 1, h * k), k === 1 ? 0.3 : 0.2, color, 3); b.rod(at(i, h * 0.7), at(i + 1, h), 0.08, color, 3); b.rod(at(i + 1, h * 0.7), at(i, h), 0.08, color, 3); }
  b.add(new T.CylinderGeometry(r * 0.93, r * 0.93, h * up, 20, 1, true), tone(color, 0.03), { at: [x, (h * up) / 2, z] }); b.add(new T.SphereGeometry(r * 1.6, 20, 4, 0, 6.2832, 0, 0.62), tone(color, 0.05), { at: [x, h * up - r * 1.6 * Math.cos(0.62), z] });
}
