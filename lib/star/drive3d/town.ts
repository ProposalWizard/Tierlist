/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE WHOLE TOWN IN YOUR STREET'S LOOK (driving step 2, 31 Dec 2026; docs/plans/CITY_BUILD.md, plan in ./townPlan.ts).
 *
 * About twenty fronts are built ONCE with your street's own kit (./street.ts `model`), then stood along every street.
 * All the houses are one set of points; each time the picture changes, only the houses IN it are listed for drawing, near
 * ones in full, further ones without the small parts nobody can see from there. So the town is ONE draw each for tiles,
 * paint, plants, shop signs, paving and shadows, however big it gets.
 */
import { buildStreet, HALF_DEEP, shopPicture, SHOPS, STREET_LIGHT, STREET_SIZES, type FrontKind, type Lot, type Street, type StreetOptions } from "./street";
import { buildRoute } from "./route";
import type { UpkeepStep } from "./upkeep";
import { boxSolid, type Solid } from "./walkGround";
import { rowsOf } from "./roadSkin";
import { inBox, townPaves, type Frontage, type TownPlan } from "./townPlan";
import type { Route } from "./route";

type Bagged = ReturnType<Street["model"]>["bags"][number];
/** One model: its points, and what is drawn of it near, further off and far off (house alone, with its garden, with its fence). */
interface Model { bags: Bagged[]; lists: { near: number[]; mid: number[]; far: number[]; upTo: { near: number[]; mid: number[]; far: number[] } }[]; paving: number[]; solids: Solid[]; trees: number[] }

/** Things that are drawn when they are in the picture, all in one draw. */
class Pool {
  pos: number[] = []; nor: number[] = []; col: number[] = []; lit: number[] = []; uv: number[] = [];
  /** per thing: its lists of corners, near / mid / far */
  parts: { x: number; y: number; z: number; r: number; lists: Uint32Array[] }[] = [];
  mesh: any = null; private attr: any = null; private arr!: Uint32Array; private last = -1; drawn = 0;
  /** `rich`: with colours and light groups; "card": with colours only. */
  constructor(private T: any, private rich: boolean | "card") {}
  get n() { return this.pos.length / 3; }
  finish(mat: any, name: string, order = 0) {
    const T = this.T, g = new T.BufferGeometry(), n = this.n;
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(this.pos), 3));
    const N = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(this.nor[i * 3 + k] * 127); g.setAttribute("normal", new T.BufferAttribute(N, 4, true));
    if (this.rich) { const C = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) C[i * 4 + k] = Math.min(65535, Math.round(this.col[i * 3 + k] * 65535)); C[i * 4 + 3] = 65535; } g.setAttribute("color", new T.BufferAttribute(C, 4, true)); if (this.rich === true) g.setAttribute("aLit", new T.BufferAttribute(new Float32Array(this.lit), 1)); }
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(this.uv), 2));
    let most = 0; for (const p of this.parts) most += p.lists[0].length;
    this.arr = new Uint32Array(Math.min(most, 210000)); this.attr = new T.BufferAttribute(this.arr, 1); this.attr.setUsage(T.DynamicDrawUsage); g.setIndex(this.attr); g.setDrawRange(0, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    this.pos = []; this.nor = []; this.col = []; this.lit = []; this.uv = [];
    const me = new T.Mesh(g, mat); me.name = name; me.frustumCulled = false; me.matrixAutoUpdate = false; me.renderOrder = order; me.castShadow = false; me.receiveShadow = true; me.visible = false; this.mesh = me;
    return me;
  }
  /** Lists what is in the picture. */
  see(planes: Float64Array, x: number, z: number, near: number, mid: number, reach: number) {
    if (!this.mesh) return; let sum = 0; const pick: number[] = [];
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i], d = Math.hypot(p.x - x, p.z - z) - p.r; if (d > reach) continue;
      let out = false; for (let k = 0; k < 24; k += 4) if (planes[k] * p.x + planes[k + 1] * p.y + planes[k + 2] * p.z + planes[k + 3] < -p.r) { out = true; break; }
      if (out) continue; const lod = Math.min(p.lists.length - 1, d < near ? 0 : d < mid ? 1 : 2); pick.push(i, lod); sum = (Math.imul(sum, 31) + i * 4 + lod + 7) | 0;
    }
    if (sum === this.last) return; this.last = sum;
    // the nearest first: what stands behind it is then not painted at all
    { const far = (i: number) => (this.parts[i].x - x) ** 2 + (this.parts[i].z - z) ** 2, o: number[] = []; for (let q = 0; q < pick.length; q += 2) o.push(q); o.sort((q, w) => far(pick[q]) - far(pick[w])); const p = pick.slice(); o.forEach((q, i) => { pick[i * 2] = p[q]; pick[i * 2 + 1] = p[q + 1]; }); }
    let at = 0; for (let q = 0; q < pick.length; q += 2) { const l = this.parts[pick[q]].lists[pick[q + 1]]; if (at + l.length > this.arr.length) break; this.arr.set(l, at); at += l.length; }
    this.drawn = at / 3; this.mesh.visible = at > 0; this.mesh.geometry.setDrawRange(0, at);
    this.attr.clearUpdateRanges(); this.attr.addUpdateRange(0, at); this.attr.needsUpdate = true;
  }
}

/** The corners of a model's triangles that are worth drawing from this far: thin and small ones go. */
function lists(b: Bagged, green: boolean, upTo: number[]) {
  const side = (i: number, j: number) => Math.hypot(b.pos[i * 3] - b.pos[j * 3], b.pos[i * 3 + 1] - b.pos[j * 3 + 1], b.pos[i * 3 + 2] - b.pos[j * 3 + 2]);
  const make = (thin: number, small: number) => {
    const ix: number[] = [], ends: number[] = []; let e = 0;
    for (let i = 0; i <= b.ix.length; i += 3) {
      while (e < upTo.length && i >= upTo[e]) { ends.push(ix.length); e++; }
      if (i === b.ix.length) break;
      const [p, q, r] = [b.ix[i], b.ix[i + 1], b.ix[i + 2]], A = side(p, q), B = side(q, r), C = side(r, p), s = (A + B + C) / 2, area = Math.sqrt(Math.max(0, s * (s - A) * (s - B) * (s - C))), L = Math.max(A, B, C);
      if (L && (2 * area) / L >= thin && area >= small) ix.push(p, q, r);
    }
    while (ends.length < upTo.length) ends.push(ix.length);
    return { ix, ends };
  };
  const n = make(0, 0), m = green ? make(0.24, 0.05) : make(0.1, 0.03), f = green ? { ix: [], ends: upTo.map(() => 0) } : make(0.19, 0.12);
  return { near: n.ix, mid: m.ix, far: f.ix, upTo: { near: n.ends, mid: m.ends, far: f.ends } };
}

export interface TownOptions {
  /** The way home: the whole town turned round (the plan is always laid along the road in). */
  turn: { ry: number; x: number; z: number } | null;
  R: Route; plan: TownPlan; roads: Frontage[]; seed: number; step: UpkeepStep; low: boolean; aniso: number; boarded: number; toLet: number;
  /** The flagstones (./scene.ts), and how many metres one picture of them covers. */
  paveM: any; flagMetres: number;
  /** How far the fog lets you see (metres). */
  reach: number;
  tex: (canvas: HTMLCanvasElement) => any;
  /** Footpaths, laid in the same stone. */
  paths: { w: number; pts: number[] }[];
  /** Lamp posts, whose shadows lie on the ground too. */
  lamps: [number, number][];
  mouth: (x: number, z: number, r: number) => boolean;
  /** Stretches of the lane's verge (x, z, the way it runs). */
  verges: [number, number, number][];
}
export interface Town { /** how high the paving is here (0 off it) */ step(x: number, z: number): number; /** every tree and bush of the drive (a bag of cards), drawn like the houses: only those in the picture, in one draw */ trees3: (bin: { p: number[]; n: number[]; c: number[]; uv: number[] }, mat: any, shadow: boolean) => any; /** its meshes, drawn with your street's own materials */ finish: (M: ReturnType<Street["mats"]>) => any[]; solids: Solid[]; trees: number[]; /** what is drawn now, triangles */ drawn: () => number; update: (camera: any) => void; dispose: () => void }

const KINDS: FrontKind[] = ["bays", "cottage", "terrace", "villa", "thirties"];

/** The models as they are wanted: a front (kind and which of its versions), a shop, a hall. */
function modelMaker(T: any, o: TownOptions) {
  const had = new Map<string, Model>(), R0 = buildRoute([{ kind: "street", len: 40, speed: 14 }], 1, { x: 0, z: 0, h: 0 });
  return (key: string, lot: Partial<Lot> & { kind: FrontKind }, seed: number): Model => {
    const was = had.get(key); if (was) return was;
    const L: Lot = { i: seed, s: 20, side: 1, x: 0, z: 0, ry: 0, ...lot }, so: StreetOptions = { R: R0, lots: [L], from: 0, to: 40, seed: seed * 7 + 3, step: o.step, low: o.low, aniso: o.aniso, boarded: o.boarded, toLet: o.toLet, mouth: () => false, lamps: [], model: true };
    const st = buildStreet(T, so), M = st.model();
    const m: Model = { bags: M.bags, lists: M.bags.map((b, k) => lists(b, k === 2, [M.house[k], M.garden[k]])), paving: st.paving.pos, solids: st.solids, trees: st.trees };
    had.set(key, m); return m;
  };
}

export function buildTown(T: any, o: TownOptions): Town {
  const pools = [0, 1, 2, 3].map(() => new Pool(T, true)), stones = new Pool(T, false), shade = new Pool(T, false), solids: Solid[] = [], trees: number[] = [], own: any[] = [];
  const model = modelMaker(T, o), blocks: { x: number; z: number; ry: number; hx: number; hz: number; h: number; top?: number; tree?: boolean }[] = [];
  const stand = (m: Model, x: number, z: number, ry: number, part: 0 | 1 | 2, extra = false) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    m.bags.forEach((b, k) => {
      const l = m.lists[k], cut = (w: "near" | "mid" | "far") => (part === 2 ? l[w] : l[w].slice(0, l.upTo[w][part])), L = [cut("near"), cut("mid"), cut("far")]; if (!L[0].length) return;
      const P = pools[k], base = P.n; let most = 0; for (const i of L[0]) if (i > most) most = i;
      for (let i = 0; i <= most; i++) { const a = b.pos[i * 3], q = b.pos[i * 3 + 2], u = b.nor[i * 3], v = b.nor[i * 3 + 2]; P.pos.push(x + c * a + s * q, b.pos[i * 3 + 1], z - s * a + c * q); P.nor.push(c * u + s * v, b.nor[i * 3 + 1], -s * u + c * v); P.col.push(b.col[i * 3], b.col[i * 3 + 1], b.col[i * 3 + 2]); P.lit.push(b.lit[i]); P.uv.push(b.uv[i * 2], b.uv[i * 2 + 1]); }
      P.parts.push({ x, y: 3.6, z, r: extra ? 20 : part ? 11.5 : 8.6, lists: L.map((q) => Uint32Array.from(q, (i) => i + base)) });
    });
  };
  /** Where the raised paving is, in half metres: worked out the first time somebody walks. */
  const raised: number[][] = []; let high: Set<number> | null = null; const HC = 0.5, hk = (a: number, b: number) => (a + 4096) * 8192 + b + 4096;
  const step = (x: number, z: number) => {
    if (!high) { high = new Set(); for (const p of raised) for (let i = 0; i < p.length; i += 9) {
      if (p[i + 1] < 0.1 || p[i + 4] < 0.1 || p[i + 7] < 0.1) continue; // (a kerb's face)
      const [ax, , az, bx, , bz, cx, , cz] = p.slice(i, i + 9), D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az); if (Math.abs(D) < 1e-6) continue; const e = 0.06;
      for (let gx = Math.floor(Math.min(ax, bx, cx) / HC); gx <= Math.floor(Math.max(ax, bx, cx) / HC); gx++) for (let gz = Math.floor(Math.min(az, bz, cz) / HC); gz <= Math.floor(Math.max(az, bz, cz) / HC); gz++) { const qx = (gx + 0.5) * HC, qz = (gz + 0.5) * HC, u = ((qx - ax) * (cz - az) - (cx - ax) * (qz - az)) / D, v = ((bx - ax) * (qz - az) - (qx - ax) * (bz - az)) / D; if (u > -e && v > -e && u + v < 1 + e) high.add(hk(gx, gz)); }
    } raised.length = 0; }
    return high.has(hk(Math.floor(x / HC), Math.floor(z / HC))) ? 0.12 : 0;
  };
  const stone = (pos: number[], nor: number[], uv: number[]) => { if (pos.length && pos[1] > 0.1) raised.push(pos); const b = stones.n, n = pos.length / 3; if (!n) return; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { x0 = Math.min(x0, pos[i * 3]); x1 = Math.max(x1, pos[i * 3]); z0 = Math.min(z0, pos[i * 3 + 2]); z1 = Math.max(z1, pos[i * 3 + 2]); } stones.pos.push(...pos); stones.nor.push(...nor); stones.uv.push(...uv); stones.parts.push({ x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 + 0.3, lists: [Uint32Array.from({ length: n }, (_, i) => b + i)] }); };

  // ── the houses ──
  let last = -1, v = o.seed % 5;
  o.plan.lots.forEach((l, n) => {
    let m: Model;
    if (l.shop) { v = (v + 1) % SHOPS.length; m = model(`shop${v}-${l.ends ?? 3}`, { kind: "shop", shop: v, ends: l.ends ?? 3 }, v + 1); }
    else {
      // never the same front next door; the one opposite is two along
      let k = (l.i * 2 + (l.side > 0 ? 3 : 0) + (l.garden ? 0 : n)) % KINDS.length; if (k === last) k = (k + 1) % KINDS.length; last = k;
      const look = (l.i * 7 + n * 3 + o.seed) % (o.low ? 2 : 3); m = model(`${KINDS[k]}${look}`, { kind: KINDS[k], i: k + look * 5 }, 11 + k * 5 + look);
    }
    const part = l.shop ? 0 : l.yard ? 2 : l.garden ? 1 : 0, c = Math.cos(l.ry), s = Math.sin(l.ry);
    stand(m, l.x, l.z, l.ry, part);
    blocks.push({ x: l.x, z: l.z, ry: l.ry, hx: l.shop ? 5 : 5.3, hz: HALF_DEEP, h: STREET_SIZES.eaves, top: STREET_SIZES.ridge });
    solids.push(boxSolid(l.x, l.z, 5.3, HALF_DEEP, l.ry));
    if (part) {
      const [ex, ez] = inBox(l, 0, HALF_DEEP + 3.2); blocks.push({ x: ex, z: ez, ry: l.ry, hx: 6, hz: 0.2, h: 0.9 });
      for (const q of m.solids) { if (q.k === "box" && !(Math.abs(q.z) < 1 && q.hz > 2)) solids.push(boxSolid(l.x + c * q.x + s * q.z, l.z - s * q.x + c * q.z, q.hx, q.hz, l.ry + q.yaw)); else if (q.k === "circle") solids.push({ ...q, x: l.x + c * q.x + s * q.z, z: l.z - s * q.x + c * q.z }); }
      for (let i = 0; i < m.trees.length; i += 3) { const x = l.x + c * m.trees[i] + s * m.trees[i + 1], z = l.z - s * m.trees[i] + c * m.trees[i + 1]; trees.push(x, z, m.trees[i + 2]); blocks.push({ x, z, ry: 0, hx: 1.5, hz: 1.5, h: 4.2, tree: true }); }
      const pos: number[] = [], nor: number[] = [], uv: number[] = []; for (let i = 0; i < m.paving.length; i += 3) { const x = l.x + c * m.paving[i] + s * m.paving[i + 2], z = l.z - s * m.paving[i] + c * m.paving[i + 2]; pos.push(x, 0.03, z); nor.push(0, 1, 0); uv.push(m.paving[i] / o.flagMetres, m.paving[i + 2] / o.flagMetres); }
      stone(pos, nor, uv);
    }
    if (part === 2 && (!o.low || n % 2)) { const [tx, tz] = inBox(l, l.i % 2 ? 3.4 : -3.8, -HALF_DEEP - 3.4); trees.push(tx, tz, 6.4 + (l.i % 3) * 1.1); solids.push({ k: "circle", x: tx, z: tz, r: 0.3 }); }
    if (l.shop) { // paved right up to the shop
      const q = [[-5, 0.65], [5, 0.65], [5, -0.05], [-5, -0.05]].map(([x, z]) => inBox(l, x, HALF_DEEP + z)), uv = [[-5, 1], [5, 1], [5, 0], [-5, 0]], pos: number[] = [], nor: number[] = [], w: number[] = []; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], 0.12, q[i][1]); nor.push(0, 1, 0); w.push(uv[i][0] / o.flagMetres, uv[i][1] / o.flagMetres); } stone(pos, nor, w);
    }
  });
  o.plan.halls.forEach((h, n) => { const m = model(`hall${n}`, { kind: "hall", hall: { hx: h.hx, hz: h.hz, levels: h.levels, use: h.use } }, 90 + n); stand(m, h.x, h.z, h.ry, 0, true); solids.push(boxSolid(h.x, h.z, h.hx, h.hz, h.ry)); const e = h.use === 3 ? 2.5 : h.use === 4 ? 5.4 : Math.max(1, h.levels) * 2.75 + 0.4; blocks.push({ x: h.x, z: h.z, ry: h.ry, hx: h.hx, hz: h.hz, h: e, top: e + 2 }); });

  // ── the roundabout's island; the lane's verges, drawn only close by ──
  const I = o.R.island; stand(model("island", { kind: "villa", plot: "island", r: I.r }, 5), I.x, I.z, 0, 0); blocks.push({ x: I.x, z: I.z, ry: 0, hx: 1, hz: 1, h: 2.4, top: 3.9 }); solids.push({ k: "circle", x: I.x, z: I.z, r: I.r * 0.36 });
  o.verges.forEach(([x, z, h], i) => { const m = model(`verge${i % 3}`, { kind: "villa", plot: "verge" }, 60 + (i % 3)), b = pools[2].parts.length; stand(m, x, z, h, 0); for (const p of pools[2].parts.slice(b)) { p.y = 0.3; p.r = 4.2; p.lists = [p.lists[0], new Uint32Array(0)]; } });

  // ── the pavements ──
  const bits = townPaves(o.R, o.roads);
  for (const b of bits) stone(b.pos, b.nrm, b.uv.map((q) => q / o.flagMetres));

  for (const p of o.paths) { const w = rowsOf(p.pts, p.w / 2, 0, 0, () => false), E = (r: (typeof w)[number], k: number) => [r.x + r.nx * r.half * k, 0.05, r.z + r.nz * r.half * k]; for (let i = 0; i + 1 < w.length; i += 6) { const pos: number[] = [], nor: number[] = [], uv: number[] = []; for (let j = i; j < Math.min(i + 6, w.length - 1); j++) { const a = w[j], b = w[j + 1], q = [E(a, 1), E(a, -1), E(b, -1), E(b, 1)], t = [[0, a.v * 8], [p.w, a.v * 8], [p.w, b.v * 8], [0, b.v * 8]]; for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...q[k]); nor.push(0, 1, 0); uv.push(t[k][0] / o.flagMetres, t[k][1] / o.flagMetres); } } stone(pos, nor, uv); } }

  // ── every shadow of the town in one picture from above (dark or not, nothing else in it), laid on the ground ──
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const b of blocks) { x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); z0 = Math.min(z0, b.z); z1 = Math.max(z1, b.z); }
  if (blocks.length) {
    x0 -= 24; x1 += 24; z0 -= 24; z1 += 24; const most = o.low ? 1024 : 2048, fine = o.low ? 2.6 : 5, k = Math.min(fine, most / Math.max(x1 - x0, z1 - z0)), W = Math.ceil((x1 - x0) * k), H = Math.ceil((z1 - z0) * k), cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", { willReadFrequently: true })!; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    const [lx, ly, lz] = STREET_LIGHT.dir, ax = -lx / ly, az = -lz / ly, X = (x: number) => (x - x0) * k, Y = (z: number) => (z - z0) * k; let sd = 5; const q = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const hull = (p: [number, number][]) => { p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (l: [number, number][]) => { const u: [number, number][] = []; for (const w of l) { while (u.length > 1 && (u[u.length - 1][0] - u[u.length - 2][0]) * (w[1] - u[u.length - 2][1]) - (u[u.length - 1][1] - u[u.length - 2][1]) * (w[0] - u[u.length - 2][0]) <= 0) u.pop(); u.push(w); } u.pop(); return u; }; return [...half(p), ...half([...p].reverse())]; };
    const fill = (p: [number, number][]) => { g.beginPath(); hull(p).forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); g.fill(); };
    // the dark where a wall meets the ground, then the shadows over it
    const box = (b: (typeof blocks)[number], w: number): [number, number][] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, e]) => inBox(b, u * (b.hx + w), e * (b.hz + w)));
    for (const [w, c] of [[0.9, "#2c2c2c"], [0.5, "#5a5a5a"], [0.22, "#8c8c8c"]] as const) { g.fillStyle = c; for (const b of blocks) if (!b.tree && b.hx > 0.3) fill(box(b, w)); }
    g.fillStyle = "#fff";
    for (const b of blocks) {
      if (b.tree) { for (let i = 0; i < 60; i++) { const y = 1.7 + q() * 3, w = b.hx * Math.sqrt(q()), t = q() * 6.3, z = 0.2 + q() * 0.3; g.beginPath(); g.arc(X(b.x + Math.cos(t) * w + ax * y), Y(b.z + Math.sin(t) * w + az * y), z * k, 0, 7); g.fill(); } fill([[b.x - 0.1, b.z], [b.x + 0.1, b.z], [b.x - 0.1 + ax * 2.4, b.z + az * 2.4], [b.x + 0.1 + ax * 2.4, b.z + az * 2.4]]); continue; }
      const c4 = box(b, 0), p: [number, number][] = [...c4, ...c4.map(([x, z]) => [x + ax * b.h, z + az * b.h] as [number, number])]; if (b.top) for (const u of [-1, 1]) { const [x, z] = inBox(b, u * b.hx, 0); p.push([x + ax * b.top, z + az * b.top]); } fill(p);
    }
    for (const [x, z] of o.lamps) fill([[x - 0.07, z - 0.07], [x + 0.07, z + 0.07], [x - 0.07 + ax * 6, z - 0.07 + az * 6], [x + 0.07 + ax * 6, z + 0.07 + az * 6]]);
    const px = g.getImageData(0, 0, W, H).data, one = new Uint8Array(W * H); for (let i = 0; i < one.length; i++) one[i] = px[i * 4]; cv.width = cv.height = 1;
    const t = new T.DataTexture(one, W, H, T.RedFormat, T.UnsignedByteType); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.anisotropy = 1; t.needsUpdate = true; own.push(t); // (soft shadows: a dearer filter shows nothing more)
    const dark = (ax0: number, az0: number, bx: number, bz: number) => { for (let j = Math.max(0, Math.floor(Y(az0))); j <= Math.min(H - 1, Math.ceil(Y(bz))); j += 2) for (let i = Math.max(0, Math.floor(X(ax0))); i <= Math.min(W - 1, Math.ceil(X(bx))); i += 2) if (one[j * W + i] > 8) return true; return false; };
    const lay = (pos: number[]) => { const b = shade.n, n = pos.length / 3; let a = 1e9, c = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < n; i++) { const x = pos[i * 3], z = pos[i * 3 + 2]; a = Math.min(a, x); c = Math.max(c, x); d = Math.min(d, z); e = Math.max(e, z); shade.pos.push(x, pos[i * 3 + 1], z); shade.nor.push(0, 1, 0); shade.uv.push((x - x0) / (x1 - x0), (z - z0) / (z1 - z0)); } shade.parts.push({ x: (a + c) / 2, y: 0, z: (d + e) / 2, r: Math.hypot(c - a, e - d) / 2, lists: [Uint32Array.from({ length: n }, (_, i) => b + i)] }); };
    // on the grass and the road; and once more on top of the pavements
    const S = o.low ? 7 : 3.5; for (let x = x0; x < x1; x += S) for (let z = z0; z < z1; z += S) if (dark(x, z, x + S, z + S)) { const e = Math.min(x1, x + S), f = Math.min(z1, z + S); lay([x, 0.074, z, x, 0.074, f, e, 0.074, f, x, 0.074, z, e, 0.074, f, e, 0.074, z]); }
    for (const b of bits) if (b.top) { const p = b.pos.slice(0, b.top * 9).map((w, i) => (i % 3 === 1 ? w + 0.012 : w)); let a = 1e9, c = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < p.length; i += 3) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); d = Math.min(d, p[i + 2]); e = Math.max(e, p[i + 2]); } if (dark(a, d, c, e)) lay(p); }
    const m = new T.MeshBasicMaterial({ color: "#2b2028", map: t, transparent: true, opacity: 0.46, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); own.push(m);
    m.onBeforeCompile = (sh: any) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "float dk = texture2D( map, vMapUv ).r; if (dk < 0.02) discard; diffuseColor.a *= dk;"); }; m.customProgramCacheKey = () => "town-shade";
    shade.finish(m, "town-shade", 1);
  }

  const finish = (M: ReturnType<Street["mats"]>) => {
    const meshes: any[] = [], add = (p: Pool, m: any, name: string, order = 0) => { if (p.parts.length) meshes.push(p.finish(m, name, order)); };
    add(pools[0], M.built, "town-built"); add(pools[1], M.paint, "town-paint"); add(pools[2], M.green, "town-green");
    if (pools[3].parts.length) { const sign = M.sign(o.tex(shopPicture())); own.push(sign); add(pools[3], sign, "town-signs"); }
    add(stones, o.paveM, "town-stone", 20); if (shade.mesh) meshes.push(shade.mesh);
    if (o.turn) for (const m of meshes) { m.rotation.y = o.turn.ry; m.position.set(o.turn.x, 0, o.turn.z); m.updateMatrix(); }
    return meshes;
  };

  const planes = new Float64Array(24), F = new T.Frustum(), V = new T.Matrix4(), woods = new Pool(T, "card"), all = [...pools, stones, shade, woods], near = o.low ? 24 : 34, mid = o.low ? 46 : 62;
  return {
    finish, solids, trees, step, drawn: () => all.reduce((n, p) => n + (p.mesh?.visible ? p.drawn : 0), 0),
    trees3(bin, mat, shadow) {
      const cells = new Map<string, number[]>(); for (let i = 0; i < bin.p.length; i += 9) { const k = `${Math.floor(bin.p[i] / 14)},${Math.floor(bin.p[i + 2] / 14)}`, l = cells.get(k); if (l) l.push(i / 3); else cells.set(k, [i / 3]); }
      woods.pos = bin.p; woods.nor = bin.n; woods.col = bin.c; woods.uv = bin.uv;
      cells.forEach((l) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9, h = 0; const ix = new Uint32Array(l.length * 3); l.forEach((v, i) => { for (let k = 0; k < 3; k++) { ix[i * 3 + k] = v + k; const x = bin.p[(v + k) * 3], z = bin.p[(v + k) * 3 + 2]; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); h = Math.max(h, bin.p[(v + k) * 3 + 1]); } }); woods.parts.push({ x: (a + b) / 2, y: h / 2, z: (c + d) / 2, r: Math.hypot(b - a, d - c, h) / 2, lists: [ix] }); });
      const m = woods.finish(mat, "town-trees", 2); m.castShadow = shadow; return m; // (after the houses: leaves behind a wall are not painted)
    },
    update(camera) {
      camera.updateMatrixWorld(); F.setFromProjectionMatrix(V.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      F.planes.forEach((p: any, i: number) => { planes[i * 4] = p.normal.x; planes[i * 4 + 1] = p.normal.y; planes[i * 4 + 2] = p.normal.z; planes[i * 4 + 3] = p.constant; });
      const e = camera.matrixWorld.elements; woods.see(planes, e[12], e[14], near, mid, o.reach);
      let x = e[12], z = e[14];
      if (o.turn) { // the houses are listed in the town's own frame: the picture's edges turned to match
        const c = Math.cos(o.turn.ry), s = Math.sin(o.turn.ry); x = c * (e[12] - o.turn.x) - s * (e[14] - o.turn.z); z = s * (e[12] - o.turn.x) + c * (e[14] - o.turn.z);
        for (let k = 0; k < 24; k += 4) { const a = planes[k], b = planes[k + 2]; planes[k + 3] += a * o.turn.x + b * o.turn.z; planes[k] = a * c - b * s; planes[k + 2] = a * s + b * c; }
      }
      for (const p of all) if (p !== woods) p.see(planes, x, z, near, mid, o.reach);
    },
    dispose() { for (const p of all) p.mesh?.geometry.dispose(); for (const x of own) x.dispose(); },
  };
}
