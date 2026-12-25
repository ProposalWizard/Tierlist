/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY'S MESH KIT (story mode, 25 Dec 2026): what the inside places (storySetsIn.ts) and the hand-held
 * things (storyProps.ts) are made with.
 *
 *   Parts      many small coloured pieces, one mesh, ONE draw: the colour is painted on the vertices, so a whole
 *              dashboard full of junk costs the phone the same as one box.
 *   sheet      a piece of paper with real folds, printed on both sides
 *   loft, cloth, tube    a boot, a hanging shirt, a hose
 *   hand       writing with a pen: our own single-stroke letters (capitals, small letters, numbers), so the notes in
 *              the story look the same on every phone. No handwriting font is on all of them.
 *   photo      the story's little photographs (public/star/story/photos.webp), one file for the newspaper, the
 *              fridge, the planner and the pub wall.
 */
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { StyleKit } from "../style3d/kit";
import { rng, type Rng } from "./math";

export type P3 = [number, number, number];
export interface Put { at?: P3; rot?: P3; scale?: number | P3 }
/** A colour, or a colour for each point of the piece (its own frame, before it is put in place). */
export type Paint = string | ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => string);

export const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/** Mix two hex colours. */
export function mix(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(p(a, i) + (p(b, i) - p(a, i)) * k))).toString(16).padStart(2, "0")).join("")}`;
}
/** Darker (−) or lighter (+). */
export const tone = (hex: string, k: number) => mix(hex, k < 0 ? "#000000" : "#ffffff", Math.abs(k));

export class Parts {
  readonly geos: any[] = [];
  private stack: any[] = [];
  /** `uv`: the pieces keep their picture coordinates (a mesh with a texture). */
  constructor(readonly T: any, private uv = false) {}

  private matrix(p: Put) {
    const T = this.T, s = p.scale ?? 1;
    return new T.Matrix4().compose(
      new T.Vector3(...(p.at ?? [0, 0, 0])),
      new T.Quaternion().setFromEuler(new T.Euler(...(p.rot ?? [0, 0, 0]), "YXZ")),
      typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(...s),
    );
  }

  /** Everything added inside `fn` sits in this frame. */
  in(put: Put, fn: () => void): this {
    const m = this.matrix(put);
    const top = this.stack[this.stack.length - 1];
    this.stack.push(top ? top.clone().multiply(m) : m);
    fn();
    this.stack.pop();
    return this;
  }

  /**
   * One piece. `shade`: how light its bottom and its top are (1, 1 = as painted): the little darkness where a thing
   * meets the floor, which makes it stand on it.
   */
  add(geo: any, paint: Paint = "#ffffff", put: Put = {}, shade?: [number, number]): this {
    const T = this.T;
    const keep = this.uv ? ["position", "normal", "uv"] : ["position", "normal"];
    for (const k of Object.keys(geo.attributes)) if (!keep.includes(k)) geo.deleteAttribute(k);
    const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count;
    const col = new Float32Array(n * 3), c = new T.Color();
    const flat = typeof paint === "string" ? new T.Color(paint) : null;
    let y0 = 0, y1 = 1;
    if (shade) { geo.computeBoundingBox(); y0 = geo.boundingBox.min.y; y1 = Math.max(y0 + 1e-4, geo.boundingBox.max.y); }
    for (let i = 0; i < n; i++) {
      if (flat) c.copy(flat); else c.set((paint as any)(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i)));
      if (shade) { const k = shade[0] + (shade[1] - shade[0]) * ((pos.getY(i) - y0) / (y1 - y0)); c.multiplyScalar(k); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(col, 3));
    if (!geo.index) { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; geo.setIndex(new T.BufferAttribute(ix, 1)); }
    let m = this.matrix(put);
    const top = this.stack[this.stack.length - 1];
    if (top) m = top.clone().multiply(m);
    geo.applyMatrix4(m);
    // a mirrored piece: turn its triangles back the right way round
    if (m.determinant() < 0) { const ix = geo.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
    this.geos.push(geo);
    return this;
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, paint: Paint, rot?: P3, shade?: [number, number]) { return this.add(new this.T.BoxGeometry(w, h, d), paint, { at: [x, y, z], rot }, shade); }
  /** A box with soft edges (108 triangles at 1 step). */
  rbox(w: number, h: number, d: number, r: number, x: number, y: number, z: number, paint: Paint, rot?: P3, shade?: [number, number], seg = 1) {
    return this.add(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), paint, { at: [x, y, z], rot }, shade);
  }
  cyl(rt: number, rb: number, h: number, x: number, y: number, z: number, paint: Paint, seg = 14, rot?: P3, shade?: [number, number]) { return this.add(new this.T.CylinderGeometry(rt, rb, h, seg), paint, { at: [x, y, z], rot }, shade); }
  ball(r: number, x: number, y: number, z: number, paint: Paint, seg = 12, scale?: P3) { return this.add(new this.T.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), paint, { at: [x, y, z], scale }); }
  ring(r: number, thick: number, x: number, y: number, z: number, paint: Paint, rot?: P3, arc = Math.PI * 2, seg = 20) { return this.add(new this.T.TorusGeometry(r, thick, 7, seg, arc), paint, { at: [x, y, z], rot }); }
  /** A turned shape: [radius, height] from the bottom up. */
  lathe(prof: [number, number][], x: number, y: number, z: number, paint: Paint, seg = 20, rot?: P3) { return this.add(new this.T.LatheGeometry(prof.map(([a, b]) => new this.T.Vector2(a, b)), seg), paint, { at: [x, y, z], rot }); }
  /** A bent rod through these points. */
  tube(pts: P3[], r: number, paint: Paint, seg = 24, sides = 6, closed = false) {
    const T = this.T;
    return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), seg, r, sides, closed), paint);
  }
  /** A flat picture-less panel facing +z before `rot`. */
  panel(w: number, h: number, x: number, y: number, z: number, paint: Paint, rot?: P3) { return this.add(new this.T.PlaneGeometry(w, h), paint, { at: [x, y, z], rot }); }

  get empty() { return this.geos.length === 0; }

  /** All of it as one mesh. */
  mesh(mat: any, o: { cast?: boolean; receive?: boolean; pass?: boolean; name?: string } = {}): any {
    const T = this.T;
    const geo = this.geos.length === 1 ? this.geos[0] : mergeGeometries(this.geos, false);
    if (this.geos.length > 1) for (const g of this.geos) g.dispose();
    this.geos.length = 0;
    const me = new T.Mesh(geo, mat);
    me.castShadow = o.cast ?? true; me.receiveShadow = o.receive ?? true;
    if (o.pass) me.userData.cameraPass = true;
    if (o.name) me.name = o.name;
    return me;
  }
}

/** The one material a painted mesh needs (the style's own family, its colour from the vertices). */
export function paintMat(kit: StyleKit, o: { rough?: number; metal?: number; side?: any; emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number; map?: any } = {}) {
  const m = kit.mat("#ffffff", { rough: 0.8, ...o });
  m.vertexColors = true; m.needsUpdate = true;
  return m;
}

// ───────────────────────────── shapes ─────────────────────────────

/** Rings of points joined up (a boot, a bag): each ring the same number of points, closed round. `caps`: the ends shut. */
export function loft(T: any, rings: P3[][], caps: [boolean, boolean] = [true, true]): any {
  const n = rings[0].length, pos: number[] = [], ix: number[] = [];
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n;
    ix.push(a, b, c, b, d, c);
  }
  const cap = (j: number, flip: boolean) => {
    const m = [0, 0, 0]; for (const p of rings[j]) for (let k = 0; k < 3; k++) m[k] += p[k] / n;
    const at = pos.length / 3; pos.push(...m);
    for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); if (flip) ix.push(at, b, a); else ix.push(at, a, b); }
  };
  if (caps[0]) cap(0, true);
  if (caps[1]) cap(rings.length - 1, false);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix); g.computeVertexNormals();
  return g;
}

/** A surface from a formula: u and v 0..1, `nu` × `nv` squares. Its picture: u across, v up. */
export function surface(T: any, nu: number, nv: number, f: (u: number, v: number) => P3, uv?: (u: number, v: number) => [number, number]): any {
  const pos: number[] = [], uvs: number[] = [], ix: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; pos.push(...f(u, v)); uvs.push(...(uv ? uv(u, v) : [u, v])); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  g.setIndex(ix); g.computeVertexNormals();
  return g;
}

export interface SheetFolds { /** where it was folded, 0..1 across and up */ x?: number[]; y?: number[]; /** how far the folds still stand up, metres */ rise?: number; /** the corners lift this far */ curl?: number; /** the sag of a sheet held by its bottom edge */ bow?: number }
/**
 * A sheet of paper, W × H, facing +z, its middle at 0: the folds still in it. `front` and `back` are the two
 * sides (separate geometry, so each has its own print; the back reads the right way round from behind).
 */
export function sheet(T: any, W: number, H: number, f: SheetFolds = {}): { front: any; back: any } {
  const cut = (folds: number[] | undefined) => { const s = [0, ...(folds ?? []), 1]; const out: number[] = []; for (let i = 0; i < s.length - 1; i++) for (let k = 0; k < 4; k++) out.push(s[i] + ((s[i + 1] - s[i]) * k) / 4); out.push(1); return out; };
  const xs = cut(f.x), ys = cut(f.y), rise = f.rise ?? 0, curl = f.curl ?? 0, bow = f.bow ?? 0;
  // the sheet's height off the flat: a shallow ridge at each fold, the free corners lifted
  const ridge = (k: number, folds?: number[]) => { if (!folds?.length) return 0; let best = 1; for (const q of folds) best = Math.min(best, Math.abs(k - q)); return Math.max(0, 1 - best * 3.2); };
  const z = (u: number, v: number) => rise * (ridge(u, f.x) * 0.8 + ridge(v, f.y)) + curl * Math.pow(Math.abs(u - 0.5) * 2, 3) * Math.pow(Math.abs(v - 0.5) * 2, 3) - bow * Math.pow(Math.abs(u - 0.5) * 2, 2) * (0.4 + v * 0.6);
  const make = (back: boolean) => {
    const pos: number[] = [], uv: number[] = [], ix: number[] = [];
    for (const v of ys) for (const u of xs) { pos.push((u - 0.5) * W, (v - 0.5) * H, z(u, v) + (back ? -0.0004 : 0.0004)); uv.push(back ? 1 - u : u, v); }
    const n = xs.length;
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; if (back) ix.push(a, d, b, a, c, d); else ix.push(a, b, d, a, d, c); }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix); g.computeVertexNormals();
    return g;
  };
  return { front: make(false), back: make(true) };
}

// ───────────────────────────── writing by hand ─────────────────────────────

/** [width, path] on a grid: 0 the top of a capital, 10 the line, 4 the top of a small letter, 14 the bottom of a tail. */
const GLYPHS: Record<string, [number, string]> = {
  A: [7, "M0 10L3.5 0L7 10M1.3 6.6H5.7"], B: [6, "M0 0V10M0 0H3.2Q5.6 0 5.6 2.4Q5.6 4.8 3.2 4.8H0M3.2 4.8Q6.2 4.8 6.2 7.4Q6.2 10 3.2 10H0"], C: [6.4, "M6.3 1.8Q5.2 0 3.4 0Q0 0 0 5Q0 10 3.4 10Q5.3 10 6.4 8.1"],
  D: [6.4, "M0 0V10M0 0H2.6Q6.4 0 6.4 5Q6.4 10 2.6 10H0"], E: [5.4, "M5.4 0H0V10H5.6M0 4.8H4.4"], F: [5.2, "M5.4 0H0V10M0 4.8H4.2"], G: [6.4, "M6.3 1.7Q5.2 0 3.4 0Q0 0 0 5Q0 10 3.5 10Q6.4 10 6.4 6.6V5.6H3.8"],
  H: [6.2, "M0 0V10M6.2 0V10M0 5H6.2"], I: [0.8, "M0.4 0V10"], J: [4.8, "M1.4 0H5M3.8 0V7.2Q3.8 10 1.9 10Q0.2 10 0 7.8"], K: [6, "M0 0V10M5.8 0L0.2 5.6M2 4L6.2 10"], L: [5, "M0 0V10H5.2"],
  M: [8, "M0 10L0.6 0L4 6.6L7.4 0L8 10"], N: [6.2, "M0 10V0L6.2 10V0"], O: [7, "M3.5 0Q0 0 0 5Q0 10 3.5 10Q7 10 7 5Q7 0 3.3 0.1"], P: [5.8, "M0 10V0H3.2Q5.9 0 5.9 2.8Q5.9 5.6 3.2 5.6H0"],
  Q: [7, "M3.5 0Q0 0 0 5Q0 10 3.5 10Q7 10 7 5Q7 0 3.3 0.1M4.4 7.2L7.2 10.8"], R: [6, "M0 10V0H3.2Q5.9 0 5.9 2.8Q5.9 5.6 3.2 5.6H0M2.8 5.6L6.2 10"], S: [5.6, "M5.4 1.7Q4.6 0 2.8 0Q0.3 0 0.3 2.4Q0.3 4.3 2.9 4.9Q5.7 5.5 5.7 7.6Q5.7 10 2.9 10Q0.7 10 0 8.1"],
  T: [6.4, "M0 0H6.4M3.2 0V10"], U: [6.2, "M0 0V6.6Q0 10 3.1 10Q6.2 10 6.2 6.6V0"], V: [6.6, "M0 0L3.3 10L6.6 0"], W: [9, "M0 0L2.1 10L4.5 2.6L6.9 10L9 0"], X: [6.4, "M0 0L6.4 10M6.2 0L0 10"], Y: [6.4, "M0 0L3.2 5L6.4 0M3.2 5V10"], Z: [6.2, "M0 0H6L0 10H6.2"],
  "0": [6, "M3 0Q0 0 0 5Q0 10 3 10Q6 10 6 5Q6 0 2.8 0.1"], "1": [2.4, "M0 2L2.2 0V10"], "2": [6, "M0.3 2.3Q0.6 0 3 0Q5.6 0 5.6 2.6Q5.6 4.6 0 10H6"], "3": [6, "M0.3 1.4Q1.2 0 3 0Q5.4 0 5.4 2.4Q5.4 4.7 2.4 4.8Q5.9 4.8 5.9 7.3Q5.9 10 2.9 10Q0.9 10 0 8.3"],
  "4": [6, "M4.4 10V0L0 7H6"], "5": [5.8, "M5.4 0H0.9L0.4 4.5Q1.4 3.7 2.9 3.7Q5.8 3.7 5.8 6.8Q5.8 10 2.8 10Q0.9 10 0 8.6"], "6": [5.8, "M5 0.2Q0 2.6 0 6.8Q0 10 2.9 10Q5.8 10 5.8 6.8Q5.8 4 3 4Q0.8 4 0.2 6.2"], "7": [5.8, "M0 0H5.8L2 10"],
  "8": [6, "M3 4.6Q0.5 4.4 0.5 2.3Q0.5 0 3 0Q5.5 0 5.5 2.3Q5.5 4.4 3 4.6Q0 4.9 0 7.4Q0 10 3 10Q6 10 6 7.4Q6 4.9 3 4.6"], "9": [5.6, "M5.5 3.2Q5.3 0 2.8 0Q0 0 0 3Q0 6 2.8 6Q5.2 6 5.5 3.2V10"],
  a: [4.7, "M4.6 5.2Q3.9 4 2.4 4Q0 4 0 7Q0 10 2.4 10Q4.2 10 4.6 8M4.6 4.1V10"], b: [5, "M0 0V10M0 6.4Q0.7 4 2.6 4Q5 4 5 7Q5 10 2.6 10Q0.8 10 0 8"], c: [4.4, "M4.4 5.2Q3.6 4 2.4 4Q0 4 0 7Q0 10 2.4 10Q3.7 10 4.5 8.8"],
  d: [4.8, "M4.7 0V10M4.7 6.2Q4 4 2.3 4Q0 4 0 7Q0 10 2.3 10Q4 10 4.7 8"], e: [4.7, "M0.1 6.8H4.7Q4.6 4 2.5 4Q0 4 0 7Q0 10 2.6 10Q4 10 4.7 8.8"], f: [3.4, "M3.8 0.6Q3.1 0 2.4 0Q1.2 0 1.2 1.8V10M0 4.2H3.2"],
  g: [4.7, "M4.6 5.2Q3.9 4 2.4 4Q0 4 0 6.9Q0 9.8 2.4 9.8Q4.2 9.8 4.6 8M4.6 4.1V11.4Q4.6 14 2.3 14Q0.8 14 0.1 13"], h: [4.6, "M0 0V10M0 6.4Q0.7 4 2.6 4Q4.5 4 4.5 6.4V10"], i: [0.7, "M0.3 4.2V10M0.2 1.8L0.4 2.2"],
  j: [2, "M1.6 4.2V11.8Q1.6 14 0 13.8M1.5 1.8L1.7 2.2"], k: [4.4, "M0 0V10M4 4.2L0.2 7.4M1.6 6.3L4.4 10"], l: [0.7, "M0.3 0V10"], m: [7.4, "M0 4.1V10M0 6.2Q0.6 4 2 4Q3.6 4 3.6 6.2V10M3.6 6.2Q4.2 4 5.7 4Q7.3 4 7.3 6.2V10"],
  n: [4.6, "M0 4.1V10M0 6.4Q0.7 4 2.6 4Q4.5 4 4.5 6.4V10"], o: [5, "M2.5 4Q0 4 0 7Q0 10 2.5 10Q5 10 5 7Q5 4 2.4 4.1"], p: [5, "M0 4.1V14M0 6.4Q0.7 4 2.6 4Q5 4 5 7Q5 10 2.6 10Q0.8 10 0 8"], q: [4.8, "M4.7 4.1V14M4.7 6.2Q4 4 2.3 4Q0 4 0 7Q0 10 2.3 10Q4 10 4.7 8"],
  r: [3.1, "M0 4.1V10M0 6.6Q0.6 4.1 3 4.2"], s: [4.1, "M3.8 5Q3.2 4 2 4Q0.3 4 0.3 5.5Q0.3 6.7 2.1 7Q4.1 7.3 4.1 8.5Q4.1 10 2.1 10Q0.6 10 0 8.9"], t: [3.3, "M1.2 1.6V8.4Q1.2 10 2.4 10Q3 10 3.4 9.6M0 4.2H3.2"], u: [4.6, "M0 4.1V7.8Q0 10 2 10Q3.8 10 4.5 7.8M4.5 4.1V10"],
  v: [4.6, "M0 4.1L2.3 10L4.6 4.1"], w: [6.6, "M0 4.1L1.7 10L3.3 5.2L4.9 10L6.6 4.1"], x: [4.4, "M0 4.1L4.4 10M4.3 4.1L0 10"], y: [4.6, "M0 4.1L2.4 10M4.6 4.1L1.6 13Q1 14 0 13.8"], z: [4.3, "M0 4.1H4.2L0 10H4.3"],
  ".": [0.7, "M0.2 9.6L0.5 10"], ",": [0.9, "M0.6 9.2L0 11.6"], "'": [0.5, "M0.3 0L0.1 2.6"], "?": [5.2, "M0 2.2Q0.3 0 2.7 0Q5.2 0 5.2 2.4Q5.2 4.2 2.7 5.4V7M2.6 9.6L2.8 10"], "!": [0.7, "M0.4 0V7M0.3 9.6L0.5 10"],
  "(": [2, "M2 -0.8Q0 2 0 5Q0 8 2 11"], ")": [2, "M0 -0.8Q2 2 2 5Q2 8 0 11"], "-": [3.6, "M0 5.6H3.6"], ":": [0.7, "M0.2 4.8L0.5 5.2M0.2 9.4L0.5 9.8"], "/": [3.4, "M3.4 0L0 10"], "+": [5, "M2.5 2.8V8M0 5.4H5"], "=": [5, "M0 4.2H5M0 7H5"], "£": [5.6, "M5.4 1.8Q4.8 0 3.2 0Q1.4 0 1.4 2.6V7.6Q1.4 9.4 0 10H5.6M0 5H4"], "&": [6.4, "M6.2 10L1.4 3.4Q0.8 0 2.8 0Q4.8 0 4.2 2.6Q3.8 4 1.6 5.2Q0 6.2 0 7.8Q0 10 2.6 10Q5.2 10 6 6.4"],
};
const GAP = 2, SPACE = 4.6;

export interface Pen { size: number; colour: string; /** line thickness as a share of the letter height (a biro 0.09, a felt tip 0.18) */ thick?: number; /** 0 neat … 1 a nine-year-old */ wobble?: number; /** leans right, degrees */ slant?: number; seed?: number; /** letters closer or further apart */ track?: number; alpha?: number }
/** How wide a line of handwriting is. */
export function handWidth(text: string, size: number, track = 1): number {
  let w = 0;
  for (const ch of text) w += ch === " " ? SPACE : (GLYPHS[ch] ?? GLYPHS[ch.toUpperCase()] ?? [3])[0] + GAP * track;
  return ((w - GAP * track) * size) / 10;
}
/** Write a line with a pen, its baseline at y. Returns where it ended. */
export function hand(g: CanvasRenderingContext2D, text: string, x: number, y: number, p: Pen): number {
  const R: Rng = rng((p.seed ?? 1) * 7919 + text.length * 31 + (text.charCodeAt(0) || 0));
  const k = p.size / 10, w = p.wobble ?? 0.35, track = p.track ?? 1;
  g.save();
  g.strokeStyle = p.colour; g.lineCap = "round"; g.lineJoin = "round"; g.globalAlpha = p.alpha ?? 1;
  let cx = x, drift = 0;
  for (const ch of text) {
    if (ch === " ") { cx += SPACE * k * (1 + (R.next() - 0.5) * 0.25 * w); continue; }
    const gl = GLYPHS[ch] ?? GLYPHS[ch.toUpperCase()];
    if (!gl) { cx += 3 * k; continue; }
    drift += (R.next() - 0.5) * w * 0.7; drift *= 0.82;
    const s = 1 + (R.next() - 0.5) * 0.16 * w, r = (R.next() - 0.5) * 0.13 * w, sl = -Math.tan((((p.slant ?? 0) + (R.next() - 0.5) * 9 * w) * Math.PI) / 180);
    g.save();
    g.translate(cx, y + drift * k);
    g.transform(1, 0, sl, 1, 0, 0);
    g.rotate(r);
    g.scale(k * s, k * s * (1 + (R.next() - 0.5) * 0.1 * w));
    g.translate(0, -10);
    g.lineWidth = ((p.thick ?? 0.09) * 10 * (0.9 + R.next() * 0.25)) / s;
    g.stroke(new Path2D(gl[1]));
    g.restore();
    cx += (gl[0] + GAP * track) * k * (1 + (R.next() - 0.5) * 0.12 * w);
  }
  g.restore();
  return cx;
}
/** The biggest size (up to `max`) at which every line fits in `width`. */
export const handFit = (lines: string[], width: number, max: number, track = 1) => Math.min(max, ...lines.map((l) => (width / Math.max(1, handWidth(l, 100, track))) * 100));

// ───────────────────────────── paper and print ─────────────────────────────

/** Paper: not white, a little uneven, darker at the edges; with the lines of a pad if asked. */
export function paperCanvas(w: number, h: number, base = "#f1ece0", o: { lines?: number; margin?: boolean; stains?: number; seed?: number; creases?: { x?: number[]; y?: number[] } } = {}): HTMLCanvasElement {
  const c = canvas(w, h), g = c.getContext("2d")!, R = rng(o.seed ?? 5);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 900; i++) { const v = R.next(); g.fillStyle = v > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(90,70,40,0.05)"; g.fillRect(R.next() * w, R.next() * h, 2 + R.next() * 5, 1 + R.next() * 2); }
  for (let i = 0; i < (o.stains ?? 0); i++) { const x = R.next() * w, y = R.next() * h, r = w * (0.06 + R.next() * 0.09), a0 = R.next() * 6.3; for (let k = 0; k < 40; k++) { const a = a0 + k * 0.145, u = Math.abs(Math.sin(k * 0.9 + i)); g.strokeStyle = `rgba(128,92,46,${0.1 + 0.16 * u})`; g.lineWidth = r * (0.05 + 0.06 * u); g.beginPath(); g.arc(x, y, r, a, a + 0.16); g.stroke(); } }
  if (o.lines) { g.strokeStyle = "rgba(70,110,170,0.35)"; g.lineWidth = Math.max(1, w / 420); for (let y = o.lines * 2; y < h; y += o.lines) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } if (o.margin) { g.strokeStyle = "rgba(200,70,70,0.4)"; g.beginPath(); g.moveTo(w * 0.13, 0); g.lineTo(w * 0.13, h); g.stroke(); } }
  const crease = (horizontal: boolean, k: number) => { const at = (horizontal ? h : w) * k, s = Math.max(6, w * 0.03); const gr = horizontal ? g.createLinearGradient(0, at - s, 0, at + s) : g.createLinearGradient(at - s, 0, at + s, 0); gr.addColorStop(0, "rgba(80,65,40,0)"); gr.addColorStop(0.48, "rgba(80,65,40,0.24)"); gr.addColorStop(0.52, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; if (horizontal) g.fillRect(0, at - s, w, s * 2); else g.fillRect(at - s, 0, s * 2, h); };
  for (const k of o.creases?.y ?? []) crease(true, k);
  for (const k of o.creases?.x ?? []) crease(false, k);
  if (!o.stains) return c;
  const ed = g.createLinearGradient(0, 0, w, 0); ed.addColorStop(0, "rgba(90,70,40,0.12)"); ed.addColorStop(0.06, "rgba(90,70,40,0)"); ed.addColorStop(0.94, "rgba(90,70,40,0)"); ed.addColorStop(1, "rgba(90,70,40,0.12)"); g.fillStyle = ed; g.fillRect(0, 0, w, h);
  return c;
}

/** Rows of grey strokes that read as small print from any distance. */
export function printLines(g: CanvasRenderingContext2D, x: number, y: number, w: number, rows: number, step: number, seed = 3, colour = "rgba(40,36,30,0.62)") {
  const R = rng(seed);
  g.fillStyle = colour;
  for (let r = 0; r < rows; r++) {
    const end = r % 5 === 4 ? w * (0.35 + R.next() * 0.4) : w;
    let cx = 0;
    while (cx < end) { const ww = Math.min(end - cx, step * (0.7 + R.next() * 2.1)); g.fillRect(x + cx, y + r * step, ww, step * 0.42); cx += ww + step * 0.42; }
  }
}

/** Words squeezed or stretched to fill this width at this height (a headline is the same on every phone's fonts). */
export function fillText(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, font = "900 100px Impact, 'Arial Black', 'Helvetica Neue', system-ui, sans-serif") {
  g.save();
  g.font = font; g.textAlign = "left"; g.textBaseline = "alphabetic";
  const m = g.measureText(text);
  const up = m.actualBoundingBoxAscent || 72, left = m.actualBoundingBoxLeft || 0, wide = (m.actualBoundingBoxRight || m.width) + left;
  g.translate(x, y); g.scale(w / Math.max(1, wide), h / up); g.fillText(text, left, 0);
  g.restore();
}

/** A soft shade over a canvas (folds in cloth, worn paint). */
export function speckle(g: CanvasRenderingContext2D, w: number, h: number, n: number, dark: string, light: string, seed = 9, size = 3) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) { g.fillStyle = R.next() > 0.5 ? dark : light; const s = 0.6 + R.next() * size; g.fillRect(R.next() * w, R.next() * h, s, s * (0.5 + R.next())); }
}

// ───────────────────────────── the story's photographs ─────────────────────────────

/** Where each photograph is in photos.webp (pixels). Made from our own 3D people: scripts/story-mode/setbench/photos.mjs. */
export const PHOTO_BOX: Record<string, [number, number, number, number]> = { wash: [0, 0, 256, 300], hero: [0, 300, 324, 211], landlord: [324, 300, 180, 135], len: [0, 511, 180, 144], school: [180, 511, 250, 169] };
export type PhotoName = string;
let photoP: Promise<HTMLImageElement | null> | null = null;
/** The photographs' file, once for the whole visit (null: it did not come; the drawn stand-in stays). */
export function storyPhotos(): Promise<HTMLImageElement | null> {
  return (photoP ??= new Promise((ok) => {
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => ok(null);
    im.src = "/star/story/photos.webp";
  }));
}
/** One photograph into this box, filling it (what does not fit is cut off evenly). `grade`: a canvas filter where the browser has it. */
export function photo(g: CanvasRenderingContext2D, im: HTMLImageElement, name: PhotoName, x: number, y: number, w: number, h: number): boolean {
  const b = PHOTO_BOX[name];
  if (!b) return false;
  const k = Math.max(w / b[2], h / b[3]), sw = w / k, sh = h / k;
  g.drawImage(im, b[0] + (b[2] - sw) / 2, b[1] + (b[3] - sh) * 0.35, sw, sh, x, y, w, h);
  return true;
}
