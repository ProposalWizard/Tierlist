/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WHAT THE STORY'S OUTSIDE PLACES ARE MADE WITH (story mode, 25 Dec 2026; storySetsOut.ts, storyVehicles.ts).
 * Everything here is made in code: nothing to download. The rule is few draws, so a street costs a phone little:
 *
 *   Bag          many painted pieces, one mesh, ONE draw. A piece can belong to a light GROUP (a window, a telly,
 *                a headlamp) that is switched or dimmed live without touching the mesh.
 *   groundMat    ONE ground for a whole place: three surfaces (grass, mud, tarmac) told apart by a small painted
 *                map, puddles that mirror a painted sky, rain rings, frost, and lamps that streak on the wet.
 *   rainField    soft streaks round the camera, and the little splashes on the floor. All in the shader, from t.
 *   Glows        every halo of light in a place, one draw. Beams: light you can see in the air.
 *   Limbs        far-off footballers and a dog: they run and trot in the shader, one draw for all of them.
 *   Greens       bare trees, hedges, tufts and fallen leaves off one picture, one draw.
 *   Decals       soft contact shadows, chalk lines, tyre marks, suds, one draw.
 *   Water        a hose that runs, the drops it throws, drips off a roof's edge.
 *
 * Every motion comes from t alone (a still at t is always the same still).
 */
import type { StyleKit } from "../style3d/kit";

export type P3 = [number, number, number];
export interface Put { at?: P3; rot?: P3; scale?: number | P3 }
/** A colour, or a colour by point of the piece (its own frame, before it is put in place). */
export type Paint = string | ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => string);
export interface PieceOpts { rot?: P3; /** how light its bottom and its top are */ shade?: [number, number]; /** light group, 1..11 (0: never lit) */ lit?: number; /** picture coordinates by the metre, per side of the world (tiles across, tiles up) */ metre?: number | [number, number]; uv?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => [number, number] }

export const rand = (seed: number) => {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
export const cv = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!]; };
export const mixHex = (a: string, b: string, k: number): string => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(p(a, i) + (p(b, i) - p(a, i)) * k))).toString(16).padStart(2, "0")).join("")}`;
};
/** Darker (under 0) or lighter (over 0). */
export const tone = (hex: string, k: number) => mixHex(hex, k < 0 ? "#000000" : "#ffffff", Math.abs(k));
const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A picture on the graphics card. */
export function tex(T: any, c: HTMLCanvasElement, o: { repeat?: boolean; srgb?: boolean; mips?: boolean; aniso?: number } = {}) {
  const t = new T.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = T.SRGBColorSpace;
  if (o.repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  if (o.mips === false) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
  t.anisotropy = o.aniso ?? 4;
  return t;
}

// ═════════════════════════════════ the bag ═════════════════════════════════

export class Bag {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private lits: number[] = []; private uvs: number[] = []; private ix: number[] = [];
  private frames: any[] = [];
  constructor(readonly T: any) {}
  get tris() { return this.ix.length / 3; }
  get empty() { return this.ix.length === 0; }

  private matrix(p: Put) {
    const T = this.T, s = p.scale ?? 1;
    const m = new T.Matrix4().compose(new T.Vector3(...(p.at ?? [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(p.rot ?? [0, 0, 0]), "YXZ")), typeof s === "number" ? new T.Vector3(s, s, s) : new T.Vector3(...s));
    const top = this.frames[this.frames.length - 1];
    return top ? top.clone().multiply(m) : m;
  }
  /** Everything added inside `fn` sits in this frame. */
  in(p: Put, fn: () => void): this { this.frames.push(this.matrix(p)); fn(); this.frames.pop(); return this; }

  add(geo: any, paint: Paint = "#ffffff", put: Put = {}, o: PieceOpts = {}): this {
    const T = this.T, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    const m = this.matrix(o.rot ? { ...put, rot: o.rot } : put), nm = new T.Matrix3().getNormalMatrix(m), flip = m.determinant() < 0;
    const base = this.pos.length / 3, c = new T.Color(), v = new T.Vector3(), n = new T.Vector3();
    const flat = typeof paint === "string";
    if (flat) c.set(paint);
    let y0 = 0, y1 = 1;
    if (o.shade) { y0 = Infinity; y1 = -Infinity; for (let i = 0; i < P.count; i++) { const y = P.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } y1 = Math.max(y1, y0 + 1e-4); }
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      if (!flat) c.set((paint as any)(x, y, z, nx, ny, nz));
      const k = o.shade ? o.shade[0] + (o.shade[1] - o.shade[0]) * ((y - y0) / (y1 - y0)) : 1;
      v.set(x, y, z).applyMatrix4(m); n.set(nx, ny, nz).applyMatrix3(nm).normalize();
      this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.col.push(c.r * k, c.g * k, c.b * k); this.lits.push(o.lit ?? 0);
      if (o.uv) this.uvs.push(...o.uv(x, y, z, nx, ny, nz));
      else if (o.metre) { const [mu, mv] = typeof o.metre === "number" ? [o.metre, o.metre] : o.metre, ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z); if (ay > ax && ay > az) this.uvs.push(v.x * mu, v.z * mv); else if (ax > az) this.uvs.push(v.z * mu, v.y * mv); else this.uvs.push(v.x * mu, v.y * mv); }
      else this.uvs.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    const I = geo.index, cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) { const a = base + (I ? I.getX(i) : i), b = base + (I ? I.getX(i + 1) : i + 1), d = base + (I ? I.getX(i + 2) : i + 2); if (flip) this.ix.push(a, d, b); else this.ix.push(a, b, d); }
    geo.dispose();
    return this;
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, paint: Paint, o: PieceOpts = {}) { return this.add(new this.T.BoxGeometry(w, h, d), paint, { at: [x, y, z] }, o); }
  /** A box with its edges cut off (44 triangles): catches the light like a real edge. */
  cbox(w: number, h: number, d: number, r: number, x: number, y: number, z: number, paint: Paint, o: PieceOpts = {}) { return this.add(chamfer(this.T, w, h, d, r), paint, { at: [x, y, z] }, o); }
  cyl(rt: number, rb: number, h: number, x: number, y: number, z: number, paint: Paint, seg = 10, o: PieceOpts = {}) { return this.add(new this.T.CylinderGeometry(rt, rb, h, seg), paint, { at: [x, y, z] }, o); }
  ball(r: number, x: number, y: number, z: number, paint: Paint, seg = 10, scale: number | P3 = 1, o: PieceOpts = {}) { return this.add(new this.T.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.7))), paint, { at: [x, y, z], scale }, o); }
  /** A bent rod through these points. */
  tube(pts: P3[], r: number, paint: Paint, seg = 12, sides = 5, o: PieceOpts = {}) { const T = this.T; return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, sides, false), paint, {}, o); }
  /** A straight rod between two points. */
  rod(a: P3, b: P3, r: number, paint: Paint, sides = 6, o: PieceOpts = {}) {
    const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), len = d.length();
    const g = new T.CylinderGeometry(r, r, len, sides, 1);
    g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)));
    return this.add(g, paint, {}, o);
  }
  /** Four corners, anticlockwise from the bottom left as you look at its front. */
  quad(a: P3, b: P3, c: P3, d: P3, paint: Paint, o: PieceOpts & { cell?: [number, number, number, number] } = {}) {
    const T = this.T, g = new T.BufferGeometry(), [u0, v0, u1, v1] = o.cell ?? [0, 0, 1, 1];
    const e1 = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]), n = e1.cross(e2).normalize();
    g.setAttribute("position", new T.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
    g.setAttribute("normal", new T.Float32BufferAttribute([n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return this.add(g, paint, {}, o);
  }
  /** A flat panel w × h facing +z before `rot`, its middle at x, y, z. */
  panel(w: number, h: number, x: number, y: number, z: number, paint: Paint, o: PieceOpts & { cell?: [number, number, number, number] } = {}) {
    const g = new this.T.PlaneGeometry(w, h);
    if (o.cell) { const [u0, v0, u1, v1] = o.cell, U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, u0 + (u1 - u0) * U.getX(i), v0 + (v1 - v0) * U.getY(i)); }
    return this.add(g, paint, { at: [x, y, z] }, o);
  }
  /** A flat shape (x, y points) pushed out `d` along z. */
  prism(pts: [number, number][], d: number, paint: Paint, put: Put = {}, o: PieceOpts = {}) {
    const T = this.T, s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return this.add(g, paint, put, o);
  }

  /** Its points as they are (for something that lays them out itself). */
  data() { return { pos: this.pos, nor: this.nor, col: this.col, lit: this.lits, uv: this.uvs, ix: this.ix }; }

  /** All of it as one mesh. */
  mesh(mat: any, o: { cast?: boolean; receive?: boolean; pass?: boolean; name?: string; order?: number } = {}): any {
    const T = this.T, g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.col, 3));
    g.setAttribute("aLit", new T.Float32BufferAttribute(this.lits, 1));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.pos.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.ix, 1) : new T.Uint16BufferAttribute(this.ix, 1));
    this.pos = []; this.nor = []; this.col = []; this.lits = []; this.uvs = []; this.ix = [];
    const me = new T.Mesh(g, mat);
    me.castShadow = o.cast ?? true; me.receiveShadow = o.receive ?? true;
    if (o.pass) me.userData.cameraPass = true;
    if (o.name) me.name = o.name;
    if (o.order !== undefined) me.renderOrder = o.order;
    return me;
  }
}

/** A box with its edges cut off. */
export function chamfer(T: any, w: number, h: number, d: number, r: number): any {
  const x = w / 2, y = h / 2, z = d / 2, c = Math.min(r, x * 0.9, y * 0.9, z * 0.9);
  const pos: number[] = [], nor: number[] = [], ix: number[] = [];
  const face = (pts: P3[]) => {
    const [a, b, e] = [pts[0], pts[1], pts[2]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const mid = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
    const out = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] >= 0;
    if (!out) { pts = [...pts].reverse(); n = n.map((q) => -q); }
    const l = Math.hypot(n[0], n[1], n[2]) || 1, base = pos.length / 3;
    for (const p of pts) { pos.push(...p); nor.push(n[0] / l, n[1] / l, n[2] / l); }
    for (let i = 1; i < pts.length - 1; i++) ix.push(base, base + i, base + i + 1);
  };
  for (const s of [-1, 1]) {
    face([[s * x, -y + c, -z + c], [s * x, y - c, -z + c], [s * x, y - c, z - c], [s * x, -y + c, z - c]]);
    face([[-x + c, s * y, -z + c], [x - c, s * y, -z + c], [x - c, s * y, z - c], [-x + c, s * y, z - c]]);
    face([[-x + c, -y + c, s * z], [x - c, -y + c, s * z], [x - c, y - c, s * z], [-x + c, y - c, s * z]]);
    for (const t of [-1, 1]) {
      face([[s * x, t * (y - c), -z + c], [s * x, t * (y - c), z - c], [s * (x - c), t * y, z - c], [s * (x - c), t * y, -z + c]]);
      face([[s * x, -y + c, t * (z - c)], [s * x, y - c, t * (z - c)], [s * (x - c), y - c, t * z], [s * (x - c), -y + c, t * z]]);
      face([[-x + c, s * y, t * (z - c)], [x - c, s * y, t * (z - c)], [x - c, s * (y - c), t * z], [-x + c, s * (y - c), t * z]]);
      for (const q of [-1, 1]) face([[s * x, t * (y - c), q * (z - c)], [s * (x - c), t * y, q * (z - c)], [s * (x - c), t * (y - c), q * z]]);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
  return g;
}

/** Rings of points joined up, each ring closed round, the ends shut. */
export function loftGeo(T: any, rings: P3[][], caps = true): any {
  const n = rings[0].length, pos: number[] = [], ix: number[] = [];
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); ix.push(a, b, a + n, b, b + n, a + n); }
  if (caps) for (const [j, f] of [[0, true], [rings.length - 1, false]] as [number, boolean][]) {
    const at = pos.length / 3, m = [0, 0, 0]; for (const p of rings[j]) for (let k = 0; k < 3; k++) m[k] += p[k] / n; pos.push(...m);
    for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n); if (f) ix.push(at, b, a); else ix.push(at, a, b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}

// ═════════════════════════════════ materials ═════════════════════════════════

/** The strengths of a place's light groups (1..11). One bank is shared by every painted mesh of the place. */
export const litBank = () => ({ value: new Float32Array(12) });
export type LitBank = ReturnType<typeof litBank>;

/** The material of a bag's mesh: colours off the points, light groups off the bank. */
export function paintMat(kit: StyleKit, lit: LitBank, o: { map?: any; side?: any; transparent?: boolean; opacity?: number; alphaTest?: number; /** a card: lit the same from both sides */ card?: boolean; /** muck laid over the picture (its own see-through one), faded from 1 to 0 */ dirt?: { k: { value: number }; map: any }; /** move the points (GLSL on `transformed`), with its uniforms */ move?: { key: string; head: string; body: string; uniforms: Record<string, { value: any }> } } = {}) {
  const { dirt, move, card, ...rest } = o;
  const m = kit.mat("#ffffff", { rough: 0.85, ...rest });
  m.vertexColors = true;
  m.onBeforeCompile = (sh: any) => {
    sh.uniforms.uLit = lit;
    if (move) Object.assign(sh.uniforms, move.uniforms);
    sh.vertexShader = `attribute float aLit;\nuniform float uLit[12];\nvarying float vLit;\n${move?.head ?? ""}\n${sh.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>\n  vLit = uLit[int(aLit + 0.5)];\n${move?.body ?? ""}`);
    let f = `varying float vLit;\n${dirt ? "uniform float uDirt;\nuniform sampler2D tDirt;\n" : ""}${sh.fragmentShader}`;
    // the muck lies over the paint and its lines: washed off, the lines are still there
    if (dirt) { sh.uniforms.uDirt = dirt.k; sh.uniforms.tDirt = { value: dirt.map }; f = f.replace("#include <color_fragment>", "#include <color_fragment>\n  { vec4 mk = texture2D(tDirt, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, mk.rgb, mk.a * uDirt); }"); }
    if (card) f = f.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n  normal = normalize(vNormal);");
    sh.fragmentShader = f.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vLit;");
  };
  m.customProgramCacheKey = () => `story-out-paint${dirt ? "-dirt" : ""}${card ? "-card" : ""}${move ? `-${move.key}` : ""}`;
  return m;
}

/** Tiling noise: r fine, g middling, b broad; each 0..1 about 0.5. */
export function noiseCanvas(size = 128, seed = 5): HTMLCanvasElement {
  const [c, g] = cv(size, size), id = g.createImageData(size, size), r = rand(seed);
  const layer = (cells: number) => { const v = Array.from({ length: cells * cells }, () => r()); return (x: number, y: number) => { const fx = (x / size) * cells, fy = (y / size) * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = sst(0, 1, fx - ix), ty = sst(0, 1, fy - iy); const at = (i: number, j: number) => v[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)]; return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty; }; };
  const a = layer(64), b = layer(32), d = layer(16), e = layer(8), f = layer(4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    id.data[i] = 255 * (a(x, y) * 0.55 + b(x, y) * 0.45);
    id.data[i + 1] = 255 * (b(x, y) * 0.35 + d(x, y) * 0.4 + e(x, y) * 0.25);
    id.data[i + 2] = 255 * (e(x, y) * 0.5 + f(x, y) * 0.5);
    id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  return c;
}

/** What the ground's mirror sees is on this layer as well as its own. */
export const MIRROR_LAYER = 7;
/**
 * WHAT WET GROUND MIRRORS, for real: the place and everybody in it, drawn once more from under the ground, small
 * (under half size), every other picture, with no shadows of its own and no ground, rain or glass in it. Hang it on the
 * ground's mesh (`on`) and give it to groundMat: puddles show it plainly, wet tarmac shows it smeared.
 *
 * It finds the people itself (whatever is in the scene). A thing that should stay out of it: `userData.mirror = false`;
 * a see-through thing that should be in it: `userData.mirror = true`. Not for Low (the painted sky does it there).
 */
export class Mirror {
  readonly u: { tMir: { value: any }; uMirM: { value: any } };
  /** Draw calls and triangles of its last picture; `off` stops it. */
  cost = { draws: 0, triangles: 0 }; off = false;
  private rt: any; private cam: any; private busy = false; private n = 0; private at: any; private dir: any; private size: any; private bias: any;
  constructor(private T: any, private o: { scale?: number; every?: number } = {}) {
    this.rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: true });
    this.cam = new T.PerspectiveCamera(); this.cam.layers.set(MIRROR_LAYER); this.at = new T.Vector3(1e6, 0, 0); this.dir = new T.Vector3(); this.size = new T.Vector2();
    this.bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.u = { tMir: { value: this.rt.texture }, uMirM: { value: new T.Matrix4() } };
  }
  /** The ground it is for, and (if there is one) whatever the scene draws first, a sky: the mirror's picture is made just before that. */
  on(ground: any, first: any = ground) { ground.userData.mirror = false; const was = first.onBeforeRender; first.onBeforeRender = (r: any, scene: any, camera: any) => { this.draw(r, scene, camera); was?.call(first, r, scene, camera); }; return this; }
  /** Who and what is in it. Every light too: the same lights, so the same shaders. */
  private adopt(scene: any) {
    scene.traverse((x: any) => {
      if (x.isLight) { x.layers.enable(MIRROR_LAYER); return; }
      if (!(x.isMesh || x.isPoints)) return;
      const m = Array.isArray(x.material) ? x.material[0] : x.material, want = x.userData.mirror ?? !(m?.transparent && m.depthWrite === false);
      if (want) x.layers.enable(MIRROR_LAYER); else x.layers.disable(MIRROR_LAYER);
    });
  }
  private draw(renderer: any, scene: any, camera: any) {
    if (this.busy || this.off || !camera.isPerspectiveCamera || !renderer.getRenderTarget()) return;
    const T = this.T, p = new T.Vector3().setFromMatrixPosition(camera.matrixWorld), rot = new T.Matrix4().extractRotation(camera.matrixWorld), f = new T.Vector3(0, 0, -1).applyMatrix4(rot), up = new T.Vector3(0, 1, 0).applyMatrix4(rot);
    if (p.y < 0.03) return;
    const cut = p.distanceTo(this.at) > 0.12 || f.dot(this.dir) < 0.9995;
    if (this.n++ % (this.o.every ?? 2) && !cut) return;
    if (this.n % 24 === 1 || cut) this.adopt(scene);
    this.at.copy(p); this.dir.copy(f);
    const k = this.o.scale ?? 0.45; renderer.getDrawingBufferSize(this.size); const w = Math.max(32, Math.round(this.size.x * k)), h = Math.max(32, Math.round(this.size.y * k)); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const c = this.cam; c.position.set(p.x, -p.y, p.z); c.up.set(up.x, -up.y, up.z); c.lookAt(p.x + f.x, -p.y - f.y, p.z + f.z); c.near = camera.near; c.far = camera.far; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    this.u.uMirM.value.copy(this.bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate, i = renderer.info.render, d0 = i.calls, t0 = i.triangles;
    this.busy = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(this.rt); if (renderer.autoClear === false) renderer.clear(); renderer.render(scene, c);
    this.cost = renderer.info.autoReset ? { draws: i.calls, triangles: i.triangles } : { draws: i.calls - d0, triangles: i.triangles - t0 };
    renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need; renderer.setRenderTarget(was); this.busy = false;
  }
  dispose() { this.off = true; this.rt.dispose(); }
}

export interface GroundSpec {
  /** A real mirror for its water and its wet (Mirror above); without one it shows `env`. */
  mirror?: Mirror | null;
  /** What lies at a puddle's edge: silt and mud (tarmac, grass), or less of it (washed concrete). */
  silt?: { color: string; k: number };
  /** The painted map's place in the world: x0, z0, width, depth. */
  rect: [number, number, number, number];
  /** r: how much of surface B, g: water, b: how much of surface C (over both). */
  mask: HTMLCanvasElement;
  a: HTMLCanvasElement; b: HTMLCanvasElement; c: HTMLCanvasElement;
  /** Tiles to the metre, for a, b and c. */
  scale: [number, number, number];
  /** What the puddles mirror: a painted band all round (panorama()). */
  env: HTMLCanvasElement;
  /** 0 dry .. 1 raining on it. */
  rain?: number;
  /** How wet the hard ground shines, 0..1. */
  wet?: number;
  /** Surface A is hard too (a road, not grass): it shines when it is wet. */
  hard?: number;
  frost?: number;
  /** How ragged the edge of surface C is (a council path 0.5, a kerbed road 0). */
  ragged?: number;
  /** Room for this many lamps that streak on the wet. */
  lamps?: number;
  /** A lamp lights the ground itself, round, brightest straight below it (Ground.pool sets it). */
  pool?: boolean;
  /** Puddles under a clear sky: no bluer than the air over them, a little darker, paler where they are shallow, a hint of this cloud in them. */
  pale?: string;
}
export interface Ground { mat: any; u: Record<string, { value: any }>; /** Lamp i: where, half its width, its colour and strength. */ lamp(i: number, at: P3, half: number, color: string, k: number): void; /** The lamp that lights the ground: where it hangs, how far it reaches (m), its colour and strength. */ pool(at: P3, reach: number, color: string, k: number): void; dispose(): void }

const GROUND_HEAD = `
uniform sampler2D tA, tB, tC, tM, tE, tN;
uniform vec4 uRect;
uniform vec3 uSc;
uniform float uT, uRain, uWet, uFrost, uRag, uHard;
uniform vec4 uDrip, uSilt;
varying vec3 vGW;
#ifdef STORY_MIRROR
uniform sampler2D tMir; uniform mat4 uMirM;
#endif
float gPud = 0.0, gHard = 0.0, gDeep = 0.0, gSilt = 0.0;
#ifdef STORY_POOL
uniform vec4 uPool; uniform vec4 uPoolC; vec3 gOwn = vec3(0.0);
#endif
#ifdef STORY_PALE
uniform vec3 uPale;
#endif
#if LAMP_N > 0
uniform vec4 uLp[LAMP_N];
uniform vec3 uLc[LAMP_N];
#endif
vec2 gRings(vec2 p, float t) {
  vec2 s = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 q = p * (i == 0 ? 2.1 : 3.4) + float(i) * 7.3;
    vec2 c = floor(q), f = fract(q) - 0.5;
    vec2 h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453);
    float ph = fract(t * (0.8 + h.x * 0.6) + h.y);
    vec2 d = f - (h - 0.5) * 0.4;
    float r = length(d) + 1e-4, e = r - ph * 0.34;
    s += d / r * sin(e * 60.0) * smoothstep(0.08, 0.0, abs(e)) * (1.0 - ph);
  }
  return s;
}
`;

/** One ground, one draw. */
export function groundMat(T: any, kit: StyleKit, s: GroundSpec): Ground {
  const own: any[] = [], t = (c: HTMLCanvasElement, o: any) => { const x = tex(T, c, o); own.push(x); return x; };
  const n = s.lamps ?? 0;
  const u: Record<string, { value: any }> = {
    tA: { value: t(s.a, { repeat: true, aniso: 8 }) }, tB: { value: t(s.b, { repeat: true, aniso: 8 }) }, tC: { value: t(s.c, { repeat: true, aniso: 8 }) },
    tM: { value: t(s.mask, { srgb: false }) }, tE: { value: t(s.env, { mips: false }) }, tN: { value: t(noiseCanvas(), { repeat: true, srgb: false }) },
    uRect: { value: new T.Vector4(s.rect[0], s.rect[1], 1 / s.rect[2], 1 / s.rect[3]) }, uSc: { value: new T.Vector3(...s.scale) },
    uT: { value: 0 }, uRain: { value: s.rain ?? 0 }, uWet: { value: s.wet ?? 0 }, uFrost: { value: s.frost ?? 0 }, uRag: { value: s.ragged ?? 0.3 }, uHard: { value: s.hard ?? 0 },
    /** Water running on to one spot: x, z, how hard, how far it spreads (m). */
    uDrip: { value: new T.Vector4(0, 0, 0, 1) },
    uSilt: { value: new T.Vector4(...new T.Color(s.silt?.color ?? "#5a4835").toArray(), s.silt?.k ?? 0.5) },
    ...(s.mirror?.u ?? {}),
    ...(s.pool ? { uPool: { value: new T.Vector4(0, 4, 0, 1) }, uPoolC: { value: new T.Vector4(0, 0, 0, 0) } } : {}), ...(s.pale ? { uPale: { value: new T.Color(s.pale) } } : {}),
  };
  u.tM.value.flipY = false; // the map's top row is its lowest z
  if (n) { u.uLp = { value: Array.from({ length: n }, () => new T.Vector4(0, 1, 0, 0.1)) }; u.uLc = { value: Array.from({ length: n }, () => new T.Vector3()) }; }
  const m = kit.mat("#ffffff", { rough: 0.95 });
  m.vertexColors = true;
  m.onBeforeCompile = (sh: any) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = `varying vec3 vGW;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = `#define LAMP_N ${n}\n${s.mirror ? "#define STORY_MIRROR\n" : ""}${s.pool ? "#define STORY_POOL\n" : ""}${s.pale ? "#define STORY_PALE\n" : ""}${GROUND_HEAD}\n${sh.fragmentShader}`
      .replace("#include <map_fragment>", `
  {
    vec2 w = vGW.xz;
    vec4 mk = texture2D(tM, (w - uRect.xy) * uRect.zw);
    float fine = texture2D(tN, w * 0.61).r - 0.5, mid = texture2D(tN, w * 0.23 + 0.31).g - 0.5, big = texture2D(tN, w * 0.047 + 0.6).b - 0.5;
    vec3 ca = mix(texture2D(tA, w * uSc.x).rgb, texture2D(tA, w.yx * uSc.x * 0.37 + 0.41).rgb, 0.42);
    ca *= 1.0 + big * 0.55;
    vec3 cb = mix(texture2D(tB, w * uSc.y).rgb, texture2D(tB, w.yx * uSc.y * 0.31 + 0.17).rgb, 0.35) * (1.0 + mid * 0.5);
    vec3 cc = texture2D(tC, w * uSc.z).rgb * (1.0 + big * 0.35);
    float kb = smoothstep(0.42, 0.6, mk.r + fine * 0.5 + mid * 0.75);
    float kc = smoothstep(0.44, 0.56, mk.b + (mid * 0.6 + fine * 0.25) * uRag);
    vec3 g = mix(mix(ca, cb, kb), cc, kc);
    // the water's edge wanders slowly (no teeth); on grass and mud the blades break it
    float lv = mk.g + (texture2D(tN, w * 0.31 + 0.13).b - 0.5) * 0.62 + mid * 0.12 + (texture2D(tN, w * 0.83 + 0.77).g - 0.5) * 0.24 + fine * mix(0.1, 0.035, kc), aw = max(fwidth(lv), 0.014);
    gPud = smoothstep(0.5 - aw, 0.5 + aw, lv) * step(0.02, mk.g);
    gDeep = smoothstep(0.47, 0.74, lv) * step(0.02, mk.g); // shallow at its edge: the ground shows through
    float damp = smoothstep(0.2, 0.5, lv);
    if (uDrip.z > 0.0) { float dq = length(w - uDrip.xy) / uDrip.w + mid * 0.5; gPud = max(gPud, smoothstep(0.62, 0.5, dq)); gDeep = max(gDeep, smoothstep(0.62, 0.3, dq)); damp = max(damp, smoothstep(1.0, 0.5, dq)); }
    gHard = max(max(kc, kb * 0.45), uHard);
    g *= 1.0 - 0.34 * max(damp, uWet * gHard);
    gSilt = uSilt.a * smoothstep(0.22, 0.5, lv + fine * 0.2) * (1.0 - gDeep) * step(0.02, mk.g);
    g = mix(g, uSilt.rgb * (0.8 + fine * 1.2 + mid * 0.5), gSilt);
    g = mix(g, g * 0.42, mix(gPud * 0.45, 1.0, gDeep) * gPud);
    float fr = uFrost * smoothstep(-0.1, 0.35, mid + fine * 0.6 + 0.12) * (1.0 - gPud * 0.4);
    g = mix(g, vec3(0.62, 0.7, 0.8), fr * 0.62);
    diffuseColor.rgb *= g;
#ifdef STORY_POOL
    gOwn = g;
#endif
  }`)
      .replace("#include <opaque_fragment>", `
  {
    vec3 V = vGW - cameraPosition; float far = length(V); V /= far;
#ifdef STORY_POOL
    {
      vec3 pl = uPool.xyz - vGW; float d2 = dot(pl.xz, pl.xz), q = pl.y * pl.y / (pl.y * pl.y + d2);
      outgoingLight += gOwn * uPoolC.rgb * q * sqrt(q) * smoothstep(uPool.w, uPool.w * 0.35, sqrt(d2));
    }
#endif
    float ct = clamp(-V.y, 0.0, 1.0);
    // rings are only drawn where a pixel is small enough to hold one (further off they turned into white dots)
    float px = max(length(dFdx(vGW.xz)), length(dFdy(vGW.xz)));
    vec2 rp = uRain > 0.0 ? gRings(vGW.xz, uT) * uRain * smoothstep(0.045, 0.012, px) / (1.0 + far * 0.16) : vec2(0.0);
    if (uDrip.z > 0.0) { vec2 dq = vGW.xz - uDrip.xy; float dr = length(dq) + 1e-3; rp += dq / dr * sin(dr * 34.0 - uT * 17.0) * uDrip.z * smoothstep(uDrip.w, 0.05, dr) / (1.0 + far * 0.1); }
    // the wet shines hard at a low look and hardly at all straight down
    float fr = 0.07 + 0.93 * pow(1.0 - ct, 4.0);
    float still = gPud;
    vec3 N = normalize(vec3(rp.x * 0.4, 1.0, rp.y * 0.4));
    vec3 R = reflect(V, N); R.y = abs(R.y);
    float hz = max(length(R.xz), 1e-3), el = R.y / hz;
    // looked down into, a puddle still shows the roofs and the light over them: the sky is squashed towards the skyline
    float es = el * 0.5;
    vec3 sky = texture2D(tE, vec2(atan(R.z, R.x) * 0.15915494 + 0.5 + rp.x * 0.012, es / (es + 0.6))).rgb;
    float shine = max(mix(still * 0.3, gDeep, 0.72) * (0.55 + 0.45 * fr), uWet * gHard * fr * 0.42);
    sky *= mix(1.0, 0.76, still) * (1.0 + clamp((rp.x + rp.y) * 0.55, -0.35, 0.5) * still);
#ifdef STORY_MIRROR
    {
      vec4 mp = uMirM * vec4(vGW, 1.0); vec2 mv = mp.xy / mp.w;
      vec2 slow = vec2(texture2D(tN, vGW.xz * 0.27 + uT * 0.013).g, texture2D(tN, vGW.zx * 0.31 - uT * 0.011).b) - 0.5;
      // water: nearly still, a slow wobble in it, broken by the rings
      vec3 deep = texture2D(tMir, mv + slow * 0.016 + rp * 0.03).rgb;
      // water has more light and shade in it than the air over it
      sky = mix(deep, min(deep * deep * 1.3, deep * 1.9), 0.5) * (0.96 + clamp((rp.x + rp.y) * 0.5, -0.3, 0.45));
      // looked down into it is dark (you see the bottom), far off it is all sky; mud at its edge does not shine
      shine = max(mix(still * 0.3, gDeep, 0.72) * (0.5 + 0.47 * pow(1.0 - ct, 1.6)), uWet * gHard * (0.05 + 0.4 * fr) * (1.0 - gSilt * 0.7));
      // the wet: the same picture dragged up and down over the grain
      if (uWet * gHard > 0.01 && gDeep < 0.99) {
        vec2 gr = vec2(texture2D(tN, vGW.xz * 1.7).r, texture2D(tN, vGW.xz * 1.1 + 0.4).r) - 0.5; vec3 sm = vec3(0.0);
        for (int i = 0; i < 6; i++) { float q = (float(i) - 2.5 + gr.y * 1.6) * 0.022; vec3 c = texture2D(tMir, mv + vec2(gr.x * 0.012, q), 1.8).rgb; sm += c * (1.0 + 1.6 * smoothstep(0.5, 1.6, max(c.r, max(c.g, c.b)))); }
        sky = mix(sm / 6.0, sky, smoothstep(0.0, 0.5, gDeep));
      }
#ifdef STORY_PALE
      {
        vec3 air = deep * 0.84; float al = dot(air, vec3(0.2126, 0.7152, 0.0722)); air = mix(mix(vec3(al), air, 0.6), al * vec3(0.6, 1.06, 1.46), 0.8 * smoothstep(0.0, 0.12, deep.b - deep.r));
        float cl = smoothstep(0.42, 0.72, texture2D(tN, vGW.xz * vec2(0.11, 0.17) + 0.37).g * 0.65 + texture2D(tN, vGW.xz * 0.36 + 0.1).b * 0.35) * smoothstep(0.03, 0.2, dot(deep, vec3(0.3333)));
        air = mix(air, uPale, cl * 0.3);
        air = mix(air, uPale * 0.92, (1.0 - gDeep) * 0.4 * smoothstep(0.03, 0.2, dot(deep, vec3(0.3333))));
        sky = mix(sky, air, still);
      }
#endif
    }
#endif
    outgoingLight = mix(outgoingLight, sky, clamp(shine, 0.0, 1.0));
#if LAMP_N > 0
    vec3 lamp = vec3(0.0);
    float grit = 0.72 + 0.56 * texture2D(tN, vGW.xz * 0.9).r;
    for (int i = 0; i < LAMP_N; i++) {
      vec3 L = uLp[i].xyz - vGW; float lh = max(length(L.xz), 1e-3);
      vec2 rd = R.xz / hz, ld = L.xz / lh;
      float ah = step(0.0, dot(rd, ld));
      float az = max(0.0, abs(rd.x * ld.y - rd.y * ld.x) - uLp[i].w / lh), ev = el - L.y / lh;
      float sa = mix(0.028, 0.01, still), se = mix(0.2, 0.05, still);
      lamp += uLc[i] * ah * exp(-az * az / (sa * sa)) * exp(-ev * ev / (se * se));
    }
    outgoingLight += lamp * grit * max(still, uWet * gHard) * (0.2 + 0.8 * fr);
#endif
  }
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `story-ground-${n}${s.mirror ? "-m" : ""}${s.pool ? "-p" : ""}${s.pale ? "-c" : ""}`;
  return {
    mat: m, u,
    lamp(i, at, half, color, k) { if (!n || i >= n) return; u.uLp.value[i].set(at[0], at[1], at[2], half); const c = new T.Color(color); u.uLc.value[i].set(c.r * k, c.g * k, c.b * k); },
    pool(at, reach, color, k) { if (!u.uPool) return; u.uPool.value.set(at[0], at[1], at[2], reach); const c = new T.Color(color); u.uPoolC.value.set(c.r * k, c.g * k, c.b * k, 0); },
    dispose() { m.dispose(); for (const x of own) x.dispose(); },
  };
}

/** A map's three numbers painted one at a time: `draw(channel context, x→px, z→px, metres→px)`. */
export function maskCanvas(rect: [number, number, number, number], w: number, h: number, draw: { b?: MaskDraw; water?: MaskDraw; c?: MaskDraw }): HTMLCanvasElement {
  const [out, g] = cv(w, h), id = g.createImageData(w, h);
  [draw.b, draw.water, draw.c].forEach((fn, k) => {
    const [, q] = cv(w, h); q.fillStyle = "#000"; q.fillRect(0, 0, w, h);
    if (fn) fn(q, (x) => ((x - rect[0]) / rect[2]) * w, (z) => ((z - rect[1]) / rect[3]) * h, w / rect[2]);
    const d = q.getImageData(0, 0, w, h).data;
    for (let i = 0; i < w * h; i++) id.data[i * 4 + k] = d[i * 4];
  });
  for (let i = 0; i < w * h; i++) id.data[i * 4 + 3] = 255;
  g.putImageData(id, 0, 0);
  return out;
}
export type MaskDraw = (g: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number, M: number) => void;
/** A soft patch on a map: `v` its strength 0..1, soft from `core` of its radius out. */
export function patch(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, v: number, core = 0.25, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(rx, ry);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(255,255,255,${v})`); r.addColorStop(core, `rgba(255,255,255,${v})`); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
}

/** What a puddle mirrors: a band all round. `sky` from the horizon up; `draw` paints the things on it (azimuth in degrees from +x towards +z, height as a slope). */
export function panorama(sky: [number, string][], draw?: (g: CanvasRenderingContext2D, X: (deg: number) => number, Y: (slope: number) => number) => void): HTMLCanvasElement {
  const [c, g] = cv(512, 128), Y = (slope: number) => 128 - 128 * (slope / (slope + 0.6));
  const l = g.createLinearGradient(0, 128, 0, 0); for (const [k, col] of sky) l.addColorStop(k, col); g.fillStyle = l; g.fillRect(0, 0, 512, 128);
  draw?.(g, (deg) => ((((deg + 180) % 360) + 360) % 360) / 360 * 512, Y);
  // its two ends meet behind you: each fades into the other, so no line stands in a puddle
  const N = 48, im = g.getImageData(0, 0, 512, 128), d = im.data; for (let y = 0; y < 128; y++) for (let i = 0; i < N; i++) { const k = 0.5 * (1 - i / N), a = (y * 512 + i) * 4, b = (y * 512 + 511 - i) * 4; for (let q = 0; q < 3; q++) { const u = d[a + q], v = d[b + q]; d[a + q] = u + (v - u) * k; d[b + q] = v + (u - v) * k; } } g.putImageData(im, 0, 0);
  return c;
}

// ═════════════════════════════════ surfaces (tiles) ═════════════════════════════════

/** Draw something that must tile: again at the far side where it hangs over an edge. */
function wrap(size: number, x: number, y: number, r: number, fn: (x: number, y: number) => void) {
  for (const dx of [0, x < r ? size : x > size - r ? -size : 0]) for (const dy of [0, y < r ? size : y > size - r ? -size : 0]) { fn(x + dx, y + dy); if (x >= r && x <= size - r && y >= r && y <= size - r) return; }
}

/** Council grass at the wet end of the year: olive, yellow and tired, with a few leaves in it. */
export function grassTile(seed = 3, base = "#5c7038", o: { sat?: number; light?: number; /** degrees towards green */ hue?: number } = {}): HTMLCanvasElement {
  const sa = o.sat ?? 1, li = o.light ?? 1, hu = o.hue ?? 0;
  const S = 512, [c, g] = cv(S, S), r = rand(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, q = 24 + r() * 70; wrap(S, x, y, q, (a, b) => { const l = g.createRadialGradient(a, b, 0, a, b, q); const [h1, q1, l1] = r() > 0.5 ? [60 + hu, 30, 31] : [85 + hu * 0.5, 29, 23]; l.addColorStop(0, `hsla(${h1},${q1}%,${l1}%,0.5)`); l.addColorStop(1, `hsla(${h1},${q1}%,${l1}%,0)`); g.fillStyle = l; g.fillRect(a - q, b - q, q * 2, q * 2); }); }
  g.lineCap = "round";
  for (let i = 0; i < 7200; i++) {
    const x = r() * S, y = r() * S, len = 5 + r() * 11, a = -Math.PI / 2 + (r() - 0.5) * 1.7, k = r();
    const col = k < 0.36 ? `hsla(${70 + hu + r() * 14},${36 * sa}%,${(20 + r() * 9) * li}%,0.75)` : k < 0.86 ? `hsla(${66 + hu + r() * 18},${(34 + r() * 14) * sa}%,${(31 + r() * 13) * li}%,0.7)` : `hsla(${48 + hu * 0.6 + r() * 10},${40 * sa}%,${(46 + r() * 12) * li}%,0.6)`;
    g.strokeStyle = col; g.lineWidth = 1 + r() * 1.1;
    wrap(S, x, y, 18, (p, q) => { g.beginPath(); g.moveTo(p, q); g.quadraticCurveTo(p + Math.cos(a) * len * 0.5 + (r() - 0.5) * 3, q + Math.sin(a) * len * 0.5, p + Math.cos(a) * len, q + Math.sin(a) * len); g.stroke(); });
  }
  return c;
}

/** Sunday-league mud: churned, stud holes, long slides, water standing in the holes. */
export function mudTile(seed = 9, base = "#5a4431"): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S), r = rand(seed);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, q = 16 + r() * 60, d = r() > 0.5; wrap(S, x, y, q, (a, b) => { const l = g.createRadialGradient(a, b, 0, a, b, q); const col = d ? "52,38,26" : "122,96,68"; l.addColorStop(0, `rgba(${col},0.42)`); l.addColorStop(1, `rgba(${col},0)`); g.fillStyle = l; g.fillRect(a - q, b - q, q * 2, q * 2); }); }
  // clods: a dark side and a lit side
  for (let i = 0; i < 620; i++) { const x = r() * S, y = r() * S, q = 2 + r() * 7; wrap(S, x, y, q + 4, (a, b) => { g.fillStyle = "rgba(38,27,18,0.6)"; g.beginPath(); g.ellipse(a + 1.5, b + 2, q, q * 0.7, 0.4, 0, 7); g.fill(); g.fillStyle = `rgba(${128 + r() * 30},${100 + r() * 22},${72 + r() * 18},0.55)`; g.beginPath(); g.ellipse(a - 0.8, b - 1, q * 0.72, q * 0.46, 0.4, 0, 7); g.fill(); }); }
  // boots: six studs and a heel
  for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, an = r() * 7; wrap(S, x, y, 40, (a, b) => { g.save(); g.translate(a, b); g.rotate(an); g.fillStyle = "rgba(40,28,19,0.4)"; g.beginPath(); g.ellipse(0, -8, 8, 15, 0, 0, 7); g.ellipse(0, 15, 6.5, 8, 0, 0, 7); g.fill(); g.fillStyle = "rgba(24,17,12,0.8)"; for (const [p, q] of [[-4, -17], [4, -17], [-5, -8], [5, -8], [-4, 1], [4, 1], [-3, 14], [3, 14]]) { g.beginPath(); g.arc(p, q, 1.7, 0, 7); g.fill(); } g.restore(); }); }
  // slides
  for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S, an = r() * 7, len = 40 + r() * 80; wrap(S, x, y, 90, (a, b) => { g.save(); g.translate(a, b); g.rotate(an); const l = g.createLinearGradient(-len / 2, 0, len / 2, 0); l.addColorStop(0, "rgba(44,31,21,0)"); l.addColorStop(0.3, "rgba(44,31,21,0.55)"); l.addColorStop(1, "rgba(146,118,86,0.35)"); g.fillStyle = l; g.fillRect(-len / 2, -4, len, 9); g.restore(); }); }
  // the last of the grass
  for (let i = 0; i < 420; i++) { const x = r() * S, y = r() * S; g.strokeStyle = `hsla(${70 + r() * 18},34%,${24 + r() * 14}%,0.6)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 3 - r() * 5); g.stroke(); }
  return c;
}

/** Hard ground: tarmac (dark, gritty) or old concrete (pale, stained), told by its colour. */
export function hardTile(base = "#55575b", o: { grit?: number; cracks?: number; stains?: number; joints?: number; seed?: number } = {}): HTMLCanvasElement {
  const S = 512, [c, g] = cv(S, S), r = rand(o.seed ?? 21);
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < (o.stains ?? 26); i++) { const x = r() * S, y = r() * S, q = 26 + r() * 90, d = r() > 0.42; wrap(S, x, y, q, (a, b) => { const l = g.createRadialGradient(a, b, 0, a, b, q); const col = d ? "18,18,20" : "168,166,160"; l.addColorStop(0, `rgba(${col},${0.1 + r() * 0.1})`); l.addColorStop(1, `rgba(${col},0)`); g.fillStyle = l; g.fillRect(a - q, b - q, q * 2, q * 2); }); }
  const grit = o.grit ?? 1;
  for (let i = 0; i < 15000 * grit; i++) { const d = r() > 0.5; g.fillStyle = d ? `rgba(12,12,14,${0.12 + r() * 0.22})` : `rgba(214,212,206,${0.06 + r() * 0.16})`; const q = 0.8 + r() * 1.7; g.fillRect(r() * S, r() * S, q, q); }
  g.strokeStyle = "rgba(14,14,15,0.55)"; g.lineWidth = 1.6;
  for (let k = 0; k < (o.cracks ?? 3); k++) { let x = r() * S, y = r() * S, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 14; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (10 + r() * 20); y += Math.sin(a) * (10 + r() * 20); g.lineTo(x, y); } g.stroke(); }
  if (o.joints) { g.strokeStyle = "rgba(30,29,27,0.6)"; g.lineWidth = 3; for (let i = 0; i < o.joints; i++) { const p = ((i + 0.5) / o.joints) * S; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, S); g.moveTo(0, p); g.lineTo(S, p); g.stroke(); } }
  return c;
}

/** Bricks: one tile is 1.8 m across and 1.2 m up (16 courses). White mortar, every brick its own shade. Painted white-ish so a wall's own colour goes on the points. */
export function brickTile(seed = 31): HTMLCanvasElement {
  const [c, g] = cv(256, 256), r = rand(seed);
  g.fillStyle = "#b9b0a6"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 8; col++) {
    const x = col * 32 + (row % 2) * 16, y = row * 16, k = 0.74 + r() * 0.26, w = r() < 0.06 ? 0.6 : 1;
    const v = Math.round(255 * k * w); g.fillStyle = `rgb(${v},${Math.round(v * (0.94 + r() * 0.06))},${Math.round(v * (0.9 + r() * 0.1))})`;
    g.fillRect(x + 1.2, y + 1.4, 29.6, 13.2);
    g.fillStyle = "rgba(0,0,0,0.13)"; g.fillRect(x + 1.2, y + 12.4, 29.6, 2.2);
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${r() * 0.07})`; g.fillRect(r() * 256, r() * 256, 2 + r() * 3, 1 + r() * 2); }
  return c;
}
/** Slates: one tile 1.6 m across and 1.6 m up. */
export function slateTile(seed = 37): HTMLCanvasElement {
  const [c, g] = cv(256, 256), r = rand(seed);
  g.fillStyle = "#77797f"; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 7; col++) {
    const x = col * 42.67 + (row % 2) * 21.3, y = row * 32, v = 150 + r() * 80;
    g.fillStyle = `rgb(${v | 0},${(v + 2) | 0},${(v + 6) | 0})`; g.fillRect(x + 0.8, y, 41, 30.5);
    g.fillStyle = "rgba(0,0,0,0.36)"; g.fillRect(x + 0.8, y + 28, 41, 4);
    if (r() < 0.14) { g.fillStyle = "rgba(120,140,70,0.45)"; g.beginPath(); g.ellipse(x + r() * 40, y + 26, 5 + r() * 9, 3, 0, 0, 7); g.fill(); }
  }
  return c;
}

// ═════════════════════════════════ the sky ═════════════════════════════════

/** Tiling cloud: r how thick, g its fine ragged edge. */
function cloudCanvas(size = 256, seed = 61): HTMLCanvasElement {
  const [c, g] = cv(size, size), id = g.createImageData(size, size), r = rand(seed);
  const layer = (n: number) => { const v = Array.from({ length: n * n }, () => r()); return (x: number, y: number) => { const fx = (x / size) * n, fy = (y / size) * n, ix = Math.floor(fx), iy = Math.floor(fy), tx = sst(0, 1, fx - ix), ty = sst(0, 1, fy - iy), at = (i: number, j: number) => v[(j % n) * n + (i % n)]; return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty; }; };
  const L = [4, 8, 16, 32, 64].map(layer), W = [0.46, 0.26, 0.15, 0.08, 0.05];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let a = 0, b = 0; for (let k = 0; k < 5; k++) { const n = L[k](x, y); a += n * W[k]; if (k > 1) b += Math.abs(n * 2 - 1) * [0, 0, 0.5, 0.3, 0.2][k]; } const i = (y * size + x) * 4; id.data[i] = 255 * sst(0.2, 0.8, a); id.data[i + 1] = 255 * b; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0);
  return c;
}
export interface SkySpec {
  /** Straight up, half way, at the skyline. */
  top: string; mid: string; low: string;
  /** The clouds: their undersides, and where the light catches them. */
  dark: string; light: string;
  /** How much of the sky they cover (0..1) and how solid they are. */
  cover: number; solid: number;
  /** Towards the light, and the glow round it. */
  sun?: P3; glow?: string; glowK?: number;
  /** A town's lamps on the cloud, from the skyline up. */
  town?: string; townK?: number;
  stars?: number; drift?: number;
}
/** A sky with a ceiling of cloud that runs away to the skyline. One draw, one small picture. */
export function skyDome(T: any, s: SkySpec) {
  const t = tex(T, cloudCanvas(), { repeat: true, srgb: false }), C = (h: string) => ({ value: new T.Color(h) });
  const u = { tC: { value: t }, uTop: C(s.top), uMid: C(s.mid), uLow: C(s.low), uDark: C(s.dark), uLight: C(s.light), uCov: { value: new T.Vector2(1 - s.cover, s.solid) }, uSun: { value: new T.Vector3(...(s.sun ?? [0, 1, 0])).normalize() }, uGlow: { value: new T.Color(s.glow ?? "#000000").multiplyScalar(s.glowK ?? 0) }, uTown: { value: new T.Color(s.town ?? "#000000").multiplyScalar(s.townK ?? 0) }, uStars: { value: s.stars ?? 0 }, uT: { value: 0 }, uDrift: { value: s.drift ?? 0.006 } };
  const g = new T.SphereGeometry(232, 24, 14), m = new T.ShaderMaterial({
    uniforms: u, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tC; uniform vec3 uTop, uMid, uLow, uDark, uLight, uSun, uGlow, uTown; uniform vec2 uCov; uniform float uT, uDrift, uStars; varying vec3 vD;
void main() {
  vec3 d = normalize(vD); float h = max(d.y, 0.0);
  vec3 c = mix(mix(uLow, uMid, smoothstep(0.0, 0.2, h)), uTop, smoothstep(0.16, 0.7, h));
  float a = max(dot(d, uSun), 0.0);
  c += uGlow * (pow(a, 5.0) * 0.5 + pow(a, 40.0) * 0.5);
  if (uStars > 0.0) { vec2 q = d.xz / (h + 0.4) * 46.0, i = floor(q), f = fract(q) - 0.5; float n = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453); c += vec3(0.8, 0.88, 1.0) * uStars * step(0.965, n) * smoothstep(0.13, 0.0, length(f)) * smoothstep(0.08, 0.3, h); }
  // the ceiling: the same picture at three sizes, then once more a step towards the light for its lit side
  vec2 p = d.xz / (h + 0.14) * 0.085 + vec2(uT * uDrift, uT * uDrift * 0.4), l = normalize(uSun.xz + vec2(1e-4)) * 0.022;
  float n = texture2D(tC, p).r * 0.62 + texture2D(tC, p * 2.7 + 0.31).r * 0.26 + texture2D(tC, p * 6.1 + 0.7).g * 0.12;
  float n2 = texture2D(tC, p + l).r * 0.62 + texture2D(tC, (p + l) * 2.7 + 0.31).r * 0.26 + texture2D(tC, p * 6.1 + 0.7).g * 0.12;
  float k = smoothstep(uCov.x, uCov.x + 0.34, n) * uCov.y * smoothstep(0.0, 0.1, h);
  float x = (n - n2) * 9.0 + (max(uCov.x + 0.2, 0.5) - n) * 1.9; // eased at both ends: no flat shapes
  vec3 cl = mix(uDark, uLight, 0.5 + 0.5 * x / sqrt(1.0 + x * x)) + uGlow * pow(a, 3.0) * 0.4;
  c = mix(c, cl, k);
  c *= 0.97 + 0.06 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); // hides the picture's own steps
  c += uTown * pow(1.0 - h, 7.0) * (0.35 + 0.65 * k);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -9; me.userData.cameraPass = true; me.userData.mirror = true; me.name = "sky";
  me.onBeforeRender = (_r: any, _s: any, cam: any) => { const e = cam.matrixWorld.elements; me.matrixWorld.makeTranslation(e[12], e[13], e[14]); me.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, me.matrixWorld); };
  return { mesh: me, update(x: number) { u.uT.value = x; }, dispose() { g.dispose(); m.dispose(); t.dispose(); } };
}

// ═════════════════════════════════ rain, light in the air ═════════════════════════════════

/** The end of a hand-written shader (three reads an #include only at the start of a line). */
const SCREEN = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
/** Grain in a soft light, 0..2 round 1: without it the picture's own four tones (style3d/post.ts) draw rings round a lamp. */
const GRAIN = "float grain(float k) { return 1.0 + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * k; }\n";

/** Rain round the camera, and its splashes on the floor round `near` (a point the place cares about). */
export function rainField(T: any, low: boolean, o: { k?: number; wind?: [number, number]; color?: string; floor?: boolean; /** No streak nearer the camera than this many metres more (somebody stood close is not crossed out by one). */ from?: number } = {}) {
  const N = low ? 500 : 1500, r = rand(77), own: any[] = [];
  const u = { uT: { value: 0 }, uWind: { value: new T.Vector2(...(o.wind ?? [1.4, 0.6])) }, uK: { value: o.k ?? 0.3 }, uC: { value: new T.Color(o.color ?? "#dfe9ee") }, uFrom: { value: o.from ?? 0 } };
  const g = new T.BufferGeometry(), seed = new Float32Array(N * 12), corner = new Float32Array(N * 12), ix: number[] = [];
  for (let i = 0; i < N; i++) { const s = [r(), r(), r()], l = r(); for (let k = 0; k < 4; k++) { seed.set(s, (i * 4 + k) * 3); corner.set([k === 0 || k === 3 ? -1 : 1, k < 2 ? 0 : 1, l], (i * 4 + k) * 3); } const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  g.setAttribute("position", new T.BufferAttribute(seed, 3)); g.setAttribute("aC", new T.BufferAttribute(corner, 3)); g.setIndex(ix);
  const m = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `uniform float uT, uFrom; uniform vec2 uWind; attribute vec3 aC; varying vec2 vC; varying float vA;
void main() {
  vec3 box = vec3(20.0, 12.0, 20.0), v = vec3(uWind.x, -(11.5 + aC.z * 4.0), uWind.y);
  vec3 p = mod(position * box + v * uT - cameraPosition + box * 0.5, box) - box * 0.5;
  vec3 e = abs(p) / (box * 0.5);
  p += cameraPosition;
  vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(p - normalize(v) * (0.24 + aC.z * 0.26), 1.0);
  vec2 d = normalize(b.xy * a.z - a.xy * b.z + vec2(1e-5));
  float w = max(0.003, 0.0011 * -a.z);
  vec4 q = mix(a, b, aC.y); q.xy += vec2(-d.y, d.x) * aC.x * w;
  vC = aC.xy;
  vA = smoothstep(2.2, 5.0, -a.z - uFrom) * (1.0 - smoothstep(0.7, 1.0, max(e.x, e.z))) * step(0.0, p.y) * (0.55 + 0.45 * aC.z);
  gl_Position = projectionMatrix * q;
}`,
    fragmentShader: `uniform float uK; uniform vec3 uC; varying vec2 vC; varying float vA;
void main() {
  gl_FragColor = vec4(uC, uK * vA * max(0.0, 1.0 - vC.x * vC.x) * max(0.0, sin(vC.y * 3.1416)));
  ${SCREEN}
}`,
  });
  const rain = new T.Mesh(g, m); rain.frustumCulled = false; rain.renderOrder = 8; rain.userData.cameraPass = true; own.push(g, m);
  const group = new T.Group(); group.add(rain);
  let splash: any = null;
  const su = { uT: u.uT, uK: { value: (o.k ?? 0.3) * 1.15 }, uC: u.uC, uAt: { value: new T.Vector3() } };
  if (o.floor !== false) {
    const M = low ? 90 : 260, sg = new T.BufferGeometry(), sp = new Float32Array(M * 12), sc = new Float32Array(M * 8), si: number[] = [];
    for (let i = 0; i < M; i++) { const s = [r(), r(), r()]; for (let k = 0; k < 4; k++) { sp.set(s, (i * 4 + k) * 3); sc.set([k === 0 || k === 3 ? -1 : 1, k < 2 ? 0 : 1], (i * 4 + k) * 2); } const b = i * 4; si.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("aC", new T.BufferAttribute(sc, 2)); sg.setIndex(si);
    const sm = new T.ShaderMaterial({
      uniforms: su, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: `uniform float uT; uniform vec3 uAt; attribute vec2 aC; varying vec2 vC; varying float vP, vA;
void main() {
  float beat = uT * (1.7 + position.z * 0.9) + position.z * 9.0, n = floor(beat); vP = fract(beat);
  vec2 h = fract(sin(vec2(dot(position.xy + n * 0.137, vec2(127.1, 311.7)), dot(position.yx + n * 0.071, vec2(269.5, 183.3)))) * 43758.5453);
  // each beat somewhere new, thicker near the camera
  float R = 1.2 + 13.0 * h.x * h.x, A = h.y * 6.2832;
  vec3 p = vec3(uAt.x + cos(A) * R, 0.012, uAt.z + sin(A) * R);
  vec4 q = viewMatrix * vec4(p, 1.0);
  float s = 0.016 + 0.014 * vP + 0.0009 * -q.z;
  q.xy += vec2(aC.x * s, aC.y * s * 1.1);
  vC = aC; vA = smoothstep(0.7, 1.6, -q.z);
  gl_Position = projectionMatrix * q;
}`,
      fragmentShader: `uniform float uK; uniform vec3 uC; varying vec2 vC; varying float vP, vA;
void main() {
  float d = length(vec2(vC.x, (vC.y - 0.35 - vP * 0.3) * 1.5));
  gl_FragColor = vec4(uC, uK * vA * 0.8 * smoothstep(0.62, 0.0, d) * (1.0 - vP) * (1.0 - vP));
  ${SCREEN}
}`,
    });
    splash = new T.Mesh(sg, sm); splash.frustumCulled = false; splash.renderOrder = 7; splash.userData.cameraPass = true; own.push(sg, sm); group.add(splash);
  }
  // the splashes follow the camera on the floor
  if (splash) splash.onBeforeRender = (_r: any, _s: any, cam: any) => { const e = cam.matrixWorld.elements; su.uAt.value.set(e[12] - e[8] * 5, 0, e[14] - e[10] * 5); };
  return { group, update(t: number) { u.uT.value = t; }, set(k: number) { group.visible = k > 0.01; u.uK.value = (o.k ?? 0.3) * k; su.uK.value = (o.k ?? 0.3) * 1.15 * k; }, dispose() { for (const x of own) x.dispose(); } };
}

export interface GlowSpot { at: P3; size: number; color: string; k: number }
/** Every halo of light in a place, one draw. `list` is live: change a spot, call `flush`. */
export class Glows {
  readonly mesh: any; readonly list: GlowSpot[] = [];
  private g: any; private m: any;
  constructor(private T: any, private room = 24) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, n] of [["iP", 4], ["iC", 3]] as [string, number][]) { const a = new T.InstancedBufferAttribute(new Float32Array(room * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(k, a); }
    g.instanceCount = 0;
    this.m = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: "attribute vec4 iP; attribute vec3 iC; varying vec2 vC; varying vec3 vG; void main() { vec4 p = viewMatrix * vec4(iP.xyz, 1.0); float n = length(p.xyz); p.xyz *= 1.0 - min(0.35, iP.w * 0.5) / n; p.xy += position.xy * iP.w; vC = position.xy; vG = iC * mix(0.22, 1.0, smoothstep(2.0, 9.0, n)); gl_Position = projectionMatrix * p; }",
      fragmentShader: `${GRAIN}varying vec2 vC; varying vec3 vG; void main() { float d = length(vC); float a = pow(max(0.0, 1.0 - d), 2.7) * 0.75 * grain(1.1) + smoothstep(0.2, 0.0, d) * 0.6; gl_FragColor = vec4(vG * a, 1.0); ${SCREEN} }`,
    });
    this.g = g; this.mesh = new T.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.userData.cameraPass = true;
  }
  add(at: P3, size: number, color: string, k = 1): GlowSpot { const s = { at, size, color, k }; if (this.list.length < this.room) this.list.push(s); return s; }
  flush() {
    const P = this.g.attributes.iP, C = this.g.attributes.iC, c = new this.T.Color(); let n = 0;
    for (const s of this.list) { if (s.k <= 0.002) continue; P.setXYZW(n, s.at[0], s.at[1], s.at[2], s.size); c.set(s.color); C.setXYZ(n, c.r * s.k, c.g * s.k, c.b * s.k); n++; }
    this.g.instanceCount = n; this.mesh.visible = n > 0; P.needsUpdate = C.needsUpdate = true;
  }
  dispose() { this.g.dispose(); this.m.dispose(); }
}

/** Light you can see in the air: a cone from `at` along `dir`. All of a place's cones are one draw; each has its own strength slot. */
export class Beams {
  readonly mesh: any; readonly k: Float32Array;
  private g: any; private m: any;
  constructor(T: any, list: { at: P3; dir: P3; len: number; r0: number; r1: number; color: string; k: number }[]) {
    const pos: number[] = [], nor: number[] = [], al: number[] = [], col: number[] = [], id: number[] = [], ix: number[] = [], S = 18;
    this.k = new Float32Array(8);
    list.forEach((b, n) => {
      this.k[n] = b.k;
      const z = new T.Vector3(...b.dir).normalize(), x = new T.Vector3(Math.abs(z.y) > 0.9 ? 1 : 0, Math.abs(z.y) > 0.9 ? 0 : 1, 0).cross(z).normalize(), y = z.clone().cross(x), c = new T.Color(b.color), base = pos.length / 3;
      for (const [k, r] of [[0, b.r0], [1, b.r1]] as [number, number][]) for (let i = 0; i <= S; i++) { const a = (i / S) * Math.PI * 2, d = x.clone().multiplyScalar(Math.cos(a)).add(y.clone().multiplyScalar(Math.sin(a))); pos.push(b.at[0] + z.x * b.len * k + d.x * r, b.at[1] + z.y * b.len * k + d.y * r, b.at[2] + z.z * b.len * k + d.z * r); nor.push(d.x, d.y, d.z); al.push(k); col.push(c.r, c.g, c.b); id.push(n); }
      for (let i = 0; i < S; i++) { const a = base + i, d = a + S + 1; ix.push(a, a + 1, d, a + 1, d + 1, d); }
    });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("aA", new T.Float32BufferAttribute(al, 1)); g.setAttribute("aI", new T.Float32BufferAttribute(id, 1)); g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    const m = new T.ShaderMaterial({
      uniforms: { uK: { value: this.k } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: "uniform float uK[8]; attribute float aA, aI; attribute vec3 color; varying float vA, vF, vK; varying vec3 vC; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal), v = normalize(cameraPosition - w.xyz); vF = abs(dot(n, v)); vA = aA; vC = color; vK = uK[int(aI + 0.5)] * smoothstep(1.6, 7.0, distance(cameraPosition, w.xyz)); gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `${GRAIN}varying float vA, vF, vK; varying vec3 vC; void main() { float a = vK * pow(clamp(1.0 - vA, 0.0, 1.0), 1.7) * pow(clamp(vF, 0.0, 1.0), 1.8) * grain(1.0); gl_FragColor = vec4(vC * a, 1.0); ${SCREEN} }`,
    });
    this.g = g; this.m = m; this.mesh = new T.Mesh(g, m); this.mesh.renderOrder = 5; this.mesh.frustumCulled = false; this.mesh.userData.cameraPass = true;
  }
  dispose() { this.g.dispose(); this.m.dispose(); }
}

/**
 * WATER YOU CAN WATCH: a stream that leaves a nozzle, falls in an arc and breaks up where it lands, with the drops it
 * throws; and lone drips (off a roof's edge). Two draws. All of it from t.
 */
export class Water {
  readonly group: any; private own: any[] = []; private u: any; private du: any; private drops: any; private stream: any; private T: any;
  /** Where the stream lands. */
  readonly land: P3 = [0, 0, 0];
  constructor(T: any, o: { color?: string; drips?: { at: P3; every: number; off: number }[] } = {}) {
    this.T = T; this.group = new T.Group();
    const c = new T.Color(o.color ?? "#dcecf4"), dr = o.drips ?? [], N = 90, all = N + dr.length;
    this.u = { uA: { value: new T.Vector3() }, uV: { value: new T.Vector3(0, 0, 1) }, uL: { value: 0.3 }, uT: { value: 0 }, uK: { value: 0 }, uC: { value: c } };
    // the stream: a tube whose middle line is worked out in the shader
    const S = 18, Q = 7, uv: number[] = [], ix: number[] = []; for (let i = 0; i <= S; i++) for (let j = 0; j <= Q; j++) uv.push(i / S, j / Q); for (let i = 0; i < S; i++) for (let j = 0; j < Q; j++) { const a = i * (Q + 1) + j, b = a + Q + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(uv.flatMap((x, i) => (i % 2 ? [x, 0] : [x])), 3)); g.setIndex(ix);
    const m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: `uniform vec3 uA, uV; uniform float uL, uT, uK; varying vec2 vP; varying float vE;
vec3 at(float s) { float q = s * uL; return uA + uV * q + vec3(0.0, -4.9, 0.0) * q * q; }
void main() {
  float s = position.x, a = position.y * 6.2832; vec3 p = at(s), d = normalize(at(s + 0.02) - at(s - 0.02)), x = normalize(cross(d, vec3(0.31, 0.9, 0.2))), y = cross(d, x);
  float r = (0.011 + 0.018 * s * s) * (0.45 + 0.55 * uK) * (1.0 + 0.34 * sin(s * 31.0 - uT * 26.0 + a) + 0.2 * sin(s * 67.0 - uT * 39.0 - a * 2.0) * s);
  vec3 n = x * cos(a) + y * sin(a), w = p + n * r;
  vP = vec2(s, position.y); vE = abs(dot(n, normalize(cameraPosition - w)));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
      fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vP; varying float vE;
void main() {
  float run = 0.5 + 0.5 * sin(vP.x * 44.0 - uT * 30.0 + vP.y * 12.0), a = mix(0.95, 0.42, vE) * (0.72 + 0.28 * run);
  gl_FragColor = vec4(uC * (0.72 + 0.5 * run * (1.0 - vE * 0.4)), a * smoothstep(0.0, 0.08, uK) * (1.0 - 0.45 * vP.x));
  ${SCREEN}
}` });
    this.stream = new T.Mesh(g, m); this.stream.frustumCulled = false; this.stream.renderOrder = 5; this.stream.userData.cameraPass = true; this.group.add(this.stream); this.own.push(g, m);
    // the drops: thrown up where it lands; and the drips
    const q = new T.InstancedBufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const r = rand(91), A = new Float32Array(all * 4), B = new Float32Array(all * 4);
    for (let i = 0; i < all; i++) { const d = dr[i - N]; if (d) { A.set([...d.at, 1], i * 4); B.set([d.every, d.off, 0, 0], i * 4); } else { const a = r() * 6.28, v = 0.25 + r() * 0.95; A.set([Math.cos(a) * v, 0.5 + r() * 1.25, Math.sin(a) * v, 0], i * 4); B.set([0.2 + r() * 0.26, r(), 0.5 + r() * 0.9, 0], i * 4); } }
    q.setAttribute("iA", new T.InstancedBufferAttribute(A, 4)); q.setAttribute("iB", new T.InstancedBufferAttribute(B, 4)); q.instanceCount = all;
    this.du = { uT: this.u.uT, uK: this.u.uK, uC: this.u.uC, uP: { value: new T.Vector3() } };
    const dm = new T.ShaderMaterial({ uniforms: this.du, transparent: true, depthWrite: false,
      vertexShader: `uniform float uT, uK; uniform vec3 uP; attribute vec4 iA, iB; varying vec2 vC; varying float vA;
void main() {
  vec3 p; float s, st = 1.0;
  if (iA.w > 0.5) { // a drip: it gathers, lets go, falls
    float f = fract(uT / iB.x + iB.y), h = iA.y, T0 = sqrt(h / 4.9), q = (f - 0.6) * iB.x; p = iA.xyz; s = 0.006 + 0.01 * min(1.0, f / 0.6); vA = q > T0 ? 0.0 : 0.9;
    if (q > 0.0) { p.y -= 4.9 * q * q; st = 1.0 + q * 5.0; s = 0.012; }
  } else { float f = fract(uT / iB.x + iB.y), q = f * iB.x; p = uP + iA.xyz * q * (0.5 + 0.5 * uK) + vec3(0.0, -4.9 * q * q, 0.0); s = 0.011 * iB.z; vA = (1.0 - f) * smoothstep(0.02, 0.3, uK) * step(0.0, p.y); }
  vec4 v = viewMatrix * vec4(p, 1.0); s = max(s, 0.0011 * -v.z); v.xy += position.xy * vec2(s, s * st); vC = position.xy; gl_Position = projectionMatrix * v;
}`,
      fragmentShader: `uniform vec3 uC; varying vec2 vC; varying float vA; void main() { float d = length(vC); gl_FragColor = vec4(uC * (0.8 + 0.5 * smoothstep(0.7, 0.0, length(vC - vec2(-0.3, 0.35)))), vA * smoothstep(1.0, 0.55, d)); ${SCREEN} }` });
    this.drops = new T.Mesh(q, dm); this.drops.frustumCulled = false; this.drops.renderOrder = 6; this.drops.userData.cameraPass = true; this.group.add(this.drops); this.own.push(q, dm);
  }
  /** The nozzle: where it is, which way it points, how fast (m/s). `floor`: the height it lands at. */
  aim(at: P3, dir: P3, speed = 1.7, floor = 0) {
    const T = this.T, v = new T.Vector3(...dir).normalize().multiplyScalar(speed), h = at[1] - floor, L = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 19.6 * Math.max(0, h)))) / 9.8;
    this.u.uA.value.set(...at); this.u.uV.value.copy(v); this.u.uL.value = Math.max(0.05, L);
    this.land[0] = at[0] + v.x * L; this.land[1] = floor; this.land[2] = at[2] + v.z * L; this.du.uP.value.set(...this.land);
  }
  set(k: number) { this.u.uK.value = k; this.stream.visible = k > 0.01; }
  update(t: number) { this.u.uT.value = t; }
  dispose() { for (const x of this.own) x.dispose(); }
}

// ═════════════════════════════════ decals ═════════════════════════════════

/** The decal picture's six squares: a soft blob, a worn chalk line, a tyre's track, a grimy streak, suds, spots. */
type DecalKind = "blob" | "chalk" | "tyre" | "streak" | "foam" | "spots" | "paint" | "grime";
const DECAL: Record<DecalKind, [number, number, number, number]> = Object.fromEntries((["blob", "chalk", "tyre", "streak", "foam", "spots", "paint", "grime"] as DecalKind[]).map((k, i) => { const x = (i % 2) * 0.5, y = 1 - (Math.floor(i / 2) + 1) / 4, q = k === "blob" ? 0.004 : 0.008; return [k, [x + q, y + q, x + 0.5 - q, y + 1 / 4 - q]]; })) as Record<DecalKind, [number, number, number, number]>;
function decalCanvas(): HTMLCanvasElement {
  const [c, g] = cv(512, 1024), r = rand(8); g.scale(2, 2);
  const b = g.createRadialGradient(64, 64, 0, 64, 64, 62); b.addColorStop(0, "rgba(255,255,255,1)"); b.addColorStop(0.45, "rgba(255,255,255,0.72)"); b.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = b; g.fillRect(0, 0, 128, 128);
  // chalk: along x, worn through. (A square of it lies 0.7 m long and 0.11 m wide, so its wear is drawn five times narrower along
  // the line than across it: on the ground a worn patch is as long as it is wide. It was a smear of long white streaks.)
  g.save(); g.beginPath(); g.rect(128, 0, 128, 128); g.clip();
  g.fillStyle = "rgba(255,255,255,0.94)"; g.fillRect(128, 20, 128, 88);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.5})`; g.beginPath(); g.ellipse(128 + r() * 128, i % 2 ? 20 : 108, 0.6 + r() * 1.6, 2 + r() * 7, 0, 0, 7); g.fill(); }
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 620; i++) { const big = r() * r(), y = 12 + r() * 104, edge = Math.abs(y - 64) / 52; g.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.5 + 0.3 * edge * edge})`; g.beginPath(); g.ellipse(128 + r() * 128, y, 0.35 + big * 2.6, 1.6 + big * 13, 0, 0, 7); g.fill(); }
  g.restore();
  // tyre: two edges and a tread, along x
  for (let i = 0; i < 32; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.3})`; g.save(); g.translate(i * 4, 192); g.transform(1, 0, 0.35, 1, 0, 0); g.fillRect(0, -26, 2.4, 22); g.fillRect(0, 4, 2.4, 22); g.restore(); }
  const l = g.createLinearGradient(0, 128, 0, 256); l.addColorStop(0.1, "rgba(255,255,255,0)"); l.addColorStop(0.3, "rgba(255,255,255,0.35)"); l.addColorStop(0.7, "rgba(255,255,255,0.35)"); l.addColorStop(0.9, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 128, 128, 128);
  // a streak: strong at the top, gone at the bottom
  for (let i = 0; i < 26; i++) { const x = 130 + r() * 122, w = 3 + r() * 9, h = 40 + r() * 86; const q = g.createLinearGradient(0, 128, 0, 128 + h); q.addColorStop(0, `rgba(255,255,255,${0.3 + r() * 0.5})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(x, 128, w, h); }
  // suds: heaps of bubbles, thin at the edge
  for (let i = 0; i < 520; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.7) * 56, x = 64 + Math.cos(a) * d * (0.8 + 0.2 * Math.sin(a * 3)), y = 320 + Math.sin(a) * d * (0.75 + 0.25 * Math.cos(a * 2 + 1)), q = 1 + r() * (d < 34 ? 5.5 : 3); if (r() < d / 92) continue; g.fillStyle = `rgba(255,255,255,${0.16 + r() * 0.3})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = `rgba(255,255,255,${0.5 + r() * 0.4})`; g.lineWidth = 0.8; g.stroke(); }
  // spots: drips and splats
  for (let i = 0; i < 90; i++) { const x = 134 + r() * 116, y = 262 + r() * 116, q = 0.8 + r() * r() * 6; g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; g.beginPath(); g.ellipse(x, y, q, q * (0.7 + r() * 0.3), r() * 3, 0, 7); g.fill(); }
  // road paint: along x, solid, thin where tyres go, a crack or two
  g.save(); g.beginPath(); g.rect(0, 384, 128, 128); g.clip(); g.fillStyle = "rgba(255,255,255,0.95)"; g.fillRect(0, 400, 128, 96); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.12 + r() * 0.3})`; g.beginPath(); g.ellipse(r() * 128, 400 + r() * 96, 1 + r() * 6, 0.8 + r() * 2.6, 0, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(0,0,0,0.75)"; g.lineWidth = 1.3; for (const x of [34, 91]) { g.beginPath(); g.moveTo(x, 396); for (let y = 408; y < 500; y += 12) g.lineTo(x + (r() - 0.5) * 12, y); g.stroke(); } g.restore();
  // grime: what has run down a wall
  g.save(); g.beginPath(); g.rect(128, 384, 128, 128); g.clip();
  for (let i = 0; i < 44; i++) { const x = 132 + r() * 120, w = 2 + r() * 12, h = 30 + r() * 90, q = g.createLinearGradient(0, 386, 0, 386 + h); q.addColorStop(0, `rgba(255,255,255,${0.1 + r() * 0.3})`); q.addColorStop(0.4, `rgba(255,255,255,${0.08 + r() * 0.2})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(x, 386, w, h); } g.restore();
  return c;
}
/** Flat marks on the ground (and on walls), one draw. */
export class Decals {
  readonly bag: Bag; private alphas: number[] = [];
  private t: any = null; private m: any = null; private g: any = null;
  constructor(private T: any) { this.bag = new Bag(T); }
  private put(kind: DecalKind, a: P3, b: P3, c: P3, d: P3, color: string, k: number) { this.bag.quad(a, b, c, d, color, { cell: DECAL[kind] }); this.alphas.push(k, k, k, k); return this; }
  /** On the floor, its middle at x, z, w along its own x. */
  floor(kind: DecalKind, x: number, z: number, w: number, d: number, color: string, k = 1, yaw = 0, y = 0.012) {
    const c = Math.cos(yaw), s = Math.sin(yaw), p = (u: number, v: number): P3 => [x + u * c + v * s, y, z - u * s + v * c];
    return this.put(kind, p(-w / 2, d / 2), p(w / 2, d / 2), p(w / 2, -d / 2), p(-w / 2, -d / 2), color, k);
  }
  /** The dark under a car: the same soft edge all the way round a full dark middle, so its tyres stand on something. w across, d along (its edges, where it is gone). */
  under(x: number, z: number, w: number, d: number, color: string, k = 1, yaw = 0, y = 0.012) {
    const c = Math.cos(yaw), s = Math.sin(yaw), e = Math.min(0.75, w * 0.42, d * 0.42), [u0, v0, u1, v1] = DECAL.blob, um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
    const p = (u: number, v: number): P3 => [x + u * c + v * s, y, z - u * s + v * c], U = [[-w / 2, u0], [e - w / 2, um], [w / 2 - e, um], [w / 2, u1]], V = [[d / 2, v0], [d / 2 - e, vm], [e - d / 2, vm], [-d / 2, v1]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { this.bag.quad(p(U[i][0], V[j][0]), p(U[i + 1][0], V[j][0]), p(U[i + 1][0], V[j + 1][0]), p(U[i][0], V[j + 1][0]), color, { cell: [U[i][1], V[j][1], U[i + 1][1], V[j + 1][1]] }); this.alphas.push(k, k, k, k); }
    return this;
  }
  /** Along the floor from one point to another, in pieces so the picture does not stretch. */
  line(kind: "chalk" | "tyre" | "paint", x0: number, z0: number, x1: number, z1: number, wide: number, color: string, k = 1, step = kind === "chalk" ? wide * 6.4 : 2.4, y = 0.012) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step)), yaw = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; this.floor(kind, x0 + (x1 - x0) * q, z0 + (z1 - z0) * q, L / n, wide, color, k, i % 2 ? yaw + Math.PI : yaw, y);
      // chalk goes where boots go: strong here, half gone there, never the same twice
      if (kind === "chalk") { const worn = (j: number) => { const s = j * 0.61 + x0 * 1.7 + z0; return k * (0.78 + 0.16 * Math.sin(s * 1.3) + 0.14 * Math.sin(s * 3.1 + 1)); }, a = worn(i), b = worn(i + 1), at = this.alphas.length - 4; [0, 1, 2, 3].forEach((e) => { this.alphas[at + e] = (e === 0 || e === 3) === !(i % 2) ? a : b; }); }
    }
    return this;
  }
  /** On an upright wall: its bottom left, along `ux, uz` for w, up h. */
  wall(kind: DecalKind, x: number, y: number, z: number, ux: number, uz: number, w: number, h: number, color: string, k = 1) { return this.put(kind, [x, y, z], [x + ux * w, y, z + uz * w], [x + ux * w, y + h, z + uz * w], [x, y + h, z], color, k); }
  mesh(): any {
    const T = this.T; this.t = tex(T, decalCanvas());
    const m = new T.ShaderMaterial({
      uniforms: { map: { value: this.t }, ...T.UniformsUtils.clone(T.UniformsLib.fog) }, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: "#include <fog_pars_vertex>\nattribute vec3 color; attribute float aK; varying vec2 vU; varying vec3 vC; varying float vK;\nvoid main() { vU = uv; vC = color; vK = aK; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}",
      fragmentShader: `#include <fog_pars_fragment>\nuniform sampler2D map; varying vec2 vU; varying vec3 vC; varying float vK;\nvoid main() { gl_FragColor = vec4(vC, texture2D(map, vU).a * vK); if (gl_FragColor.a < 0.004) discard;${SCREEN}#include <fog_fragment>\n}`,
    });
    const me = this.bag.mesh(m, { cast: false, receive: false, pass: true, order: 2, name: "decals" });
    me.geometry.setAttribute("aK", new T.Float32BufferAttribute(this.alphas, 1));
    this.m = m; this.g = me.geometry;
    return me;
  }
  dispose() { this.t?.dispose(); this.m?.dispose(); this.g?.dispose(); }
}

// ═════════════════════════════════ far-off people, and the dog ═════════════════════════════════

/** One thing that runs: where, which way, how far it has gone (its legs follow), how hard (0 stands), its shirt. */
export interface Runner { x: number; z: number; yaw: number; gone: number; go: number; y?: number; head?: number }

const LIMB_HEAD = "attribute vec4 aJ1, aJ2; attribute vec3 aJ3; attribute vec4 iR; attribute vec3 iK; attribute float aKit;\nvec3 lRot(vec3 p, vec2 c, float a) { float s = sin(a), k = cos(a); vec2 q = p.yz - c; return vec3(p.x, c.x + q.x * k - q.y * s, c.y + q.x * s + q.y * k); }\nvec3 lDir(vec3 n, float a) { float s = sin(a), k = cos(a); return vec3(n.x, n.y * k - n.z * s, n.y * s + n.z * k); }";
/**
 * Bodies whose arms and legs swing in the shader. Each point carries two joints (a hip and a knee), each with its
 * middle, how far it swings, when, and how it rests. aJ1/aJ2: y, z of the joint, swing, phase; aJ3: rest of joint 1
 * while running, rest of joint 2 while running, part (0 body, 1 limb, 2 head).
 */
export class Limbs {
  readonly mesh: any; private m: any; private g: any; private T: any; private mat4: any;
  constructor(T: any, kit: StyleKit, build: (add: LimbAdd) => void, readonly count: number, kits: string[], o: { lean?: number; bob?: number; tint?: number } = {}) {
    this.T = T; this.mat4 = new T.Matrix4();
    const pos: number[] = [], nor: number[] = [], col: number[] = [], j1: number[] = [], j2: number[] = [], j3: number[] = [], kt: number[] = [], ix: number[] = [], c = new T.Color();
    build((geo, color, j) => {
      const P = geo.attributes.position, N = geo.attributes.normal, b = pos.length / 3; c.set(color === "kit" ? "#ffffff" : color);
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); kt.push(color === "kit" ? 1 : 0); j1.push(...(j?.a ?? [0, 0, 0, 0])); j2.push(...(j?.b ?? [0, 0, 0, 0])); j3.push(j?.rest?.[0] ?? 0, j?.rest?.[1] ?? 0, j?.head ? 2 : j ? 1 : 0); }
      const I = geo.index; for (let i = 0; i < (I ? I.count : P.count); i++) ix.push(b + (I ? I.getX(i) : i)); geo.dispose();
    });
    const g = new T.BufferGeometry();
    for (const [k, v, n] of [["position", pos, 3], ["normal", nor, 3], ["color", col, 3], ["aJ1", j1, 4], ["aJ2", j2, 4], ["aJ3", j3, 3], ["aKit", kt, 1]] as [string, number[], number][]) g.setAttribute(k, new T.Float32BufferAttribute(v, n));
    g.setIndex(ix);
    const iR = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), iK = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3); iR.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < count; i++) { c.set(kits[i % kits.length]); iK.setXYZ(i, c.r, c.g, c.b); }
    g.setAttribute("iR", iR); g.setAttribute("iK", iK);
    const m = kit.mat("#ffffff", { rough: 0.9 }); m.vertexColors = true;
    const lean = (o.lean ?? 0.12).toFixed(3), bob = (o.bob ?? 0.045).toFixed(3);
    m.onBeforeCompile = (sh: any) => {
      sh.vertexShader = `${LIMB_HEAD}\n${sh.vertexShader}`
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  float lG = iR.y, lP = iR.x;
  float lA1 = aJ3.z == 1.0 ? (aJ3.x + aJ1.z * sin(lP + aJ1.w)) * lG : 0.0;
  float lA2 = aJ3.z == 1.0 ? (aJ3.y + aJ2.z * sin(lP + aJ2.w)) * lG : 0.0;
  if (aJ3.z == 2.0) lA1 = iR.z;
  objectNormal = lDir(lDir(objectNormal, lA2), lA1);`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
  transformed = lRot(lRot(transformed, aJ2.xy, lA2), aJ1.xy, lA1);
  transformed.z += transformed.y * ${lean} * lG;
  transformed.y += abs(sin(lP)) * ${bob} * lG;`)
        .replace("#include <color_vertex>", "#include <color_vertex>\n  vColor = mix(vColor, iK, aKit);");
    };
    m.customProgramCacheKey = () => `story-limbs-${lean}-${bob}`;
    const me = new T.InstancedMesh(g, m, count); me.frustumCulled = false; me.castShadow = false; me.receiveShadow = false; me.userData.cameraPass = true;
    this.mesh = me; this.m = m; this.g = g;
  }
  /** Man i is here now. `stride`: metres his body goes for one turn of his legs. */
  set(i: number, r: Runner, stride: number, scale = 1) {
    const q = new this.T.Quaternion().setFromAxisAngle(new this.T.Vector3(0, 1, 0), r.yaw);
    this.mat4.compose(new this.T.Vector3(r.x, r.y ?? 0, r.z), q, new this.T.Vector3(scale, scale, scale));
    this.mesh.setMatrixAt(i, this.mat4); this.mesh.instanceMatrix.needsUpdate = true;
    const a = this.g.attributes.iR; a.setXYZW(i, (r.gone / stride) * Math.PI * 2, r.go, r.head ?? 0, 0); a.needsUpdate = true;
  }
  dispose() { this.g.dispose(); this.m.dispose(); this.mesh.dispose?.(); }
}
export interface Joint { a: [number, number, number, number]; b?: [number, number, number, number]; rest?: [number, number]; head?: boolean }
export type LimbAdd = (geo: any, color: string, j?: Joint) => void;

/** An egg-shaped tube down a line of rings: [y, half width, half depth, z]. */
export function bodyRings(T: any, rings: [number, number, number, number?][], sides: number, x = 0): any {
  return loftGeo(T, [...rings].sort((a, b) => a[0] - b[0]).map(([y, rx, rz, z = 0]) => Array.from({ length: sides }, (_, i) => { const a = (-i / sides) * Math.PI * 2; return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz] as P3; })));
}
/** A Sunday footballer for the far half of the pitch: about 430 triangles, his shirt in his own side's colour. */
export function footballer(T: any, o: { shorts?: string; sock?: string } = {}): (add: LimbAdd) => void {
  return (add) => {
    const skin = "#c99272", shorts = o.shorts ?? "#e8e6de", sock = o.sock ?? "#22252e", boot = "#17181b", hair = "#2f231b";
    add(bodyRings(T, [[0.94, 0.155, 0.1], [1.08, 0.158, 0.105], [1.28, 0.186, 0.118], [1.4, 0.186, 0.108], [1.475, 0.12, 0.08], [1.53, 0.058, 0.058]], 9), "kit");
    add(bodyRings(T, [[0.8, 0.17, 0.125], [0.9, 0.172, 0.12], [1.0, 0.155, 0.105]], 9), shorts);
    add(bodyRings(T, [[1.5, 0.052, 0.055], [1.58, 0.075, 0.09, 0.01], [1.67, 0.086, 0.103, 0.01], [1.755, 0.07, 0.085], [1.79, 0.03, 0.04]], 9), skin);
    add(bodyRings(T, [[1.655, 0.092, 0.092, -0.022], [1.72, 0.094, 0.104, -0.006], [1.785, 0.066, 0.078, -0.004], [1.81, 0.02, 0.03]], 9), hair);
    for (const s of [-1, 1]) {
      const ph = s > 0 ? 0 : Math.PI, X = s * 0.095, hip: [number, number, number, number] = [0.9, 0, -0.78, ph], knee: [number, number, number, number] = [0.5, 0, 0.75, ph + 1.1];
      add(bodyRings(T, [[0.62, 0.088, 0.1], [0.78, 0.098, 0.115], [0.92, 0.09, 0.105]], 8, X), shorts, { a: hip, rest: [-0.18, 0] });
      add(bodyRings(T, [[0.46, 0.052, 0.058], [0.56, 0.062, 0.07], [0.7, 0.075, 0.085]], 7, X), skin, { a: hip, rest: [-0.18, 0] });
      add(bodyRings(T, [[0.07, 0.038, 0.042], [0.18, 0.044, 0.05, -0.006], [0.33, 0.058, 0.068, -0.012], [0.44, 0.053, 0.058], [0.5, 0.05, 0.056]], 7, X), sock, { a: hip, b: knee, rest: [-0.18, 0.82] });
      const f = new T.BoxGeometry(0.088, 0.075, 0.25); f.translate(X, 0.04, 0.055); add(f, boot, { a: hip, b: knee, rest: [-0.18, 0.82] });
      const A = s * 0.206, sh: [number, number, number, number] = [1.42, 0, 0.72, ph], el: [number, number, number, number] = [1.15, 0, 0.12, ph];
      add(bodyRings(T, [[1.2, 0.05, 0.057], [1.32, 0.058, 0.066], [1.41, 0.052, 0.062], [1.465, 0.03, 0.038]], 7, A), "kit", { a: sh, rest: [0.12, 0] });
      add(bodyRings(T, [[1.12, 0.036, 0.04], [1.24, 0.042, 0.046]], 6, A), skin, { a: sh, rest: [0.12, 0] });
      add(bodyRings(T, [[0.84, 0.03, 0.036], [0.9, 0.034, 0.04], [1.0, 0.032, 0.036], [1.15, 0.038, 0.042]], 6, A), skin, { a: sh, b: el, rest: [0.12, -1.35] });
    }
  };
}
/**
 * Somebody going past a long way off, about 330 triangles: a coat to the knee in his own colour, dark trousers, hands in
 * his pockets, a hood up or a hat on. `brolly`: an umbrella of that colour. `bag`: a carrier bag. A shuffling walk, not a run.
 */
export function passer(T: any, o: { hood?: boolean; hat?: string; hair?: string; brolly?: string; bag?: string } = {}): (add: LimbAdd) => void {
  return (add) => {
    const skin = "#c08d70", legs = "#262a33", boot = "#141517";
    add(bodyRings(T, [[0.6, 0.2, 0.165], [0.84, 0.19, 0.145], [1.06, 0.178, 0.125], [1.28, 0.2, 0.13], [1.41, 0.195, 0.12], [1.48, 0.12, 0.09], [1.54, 0.062, 0.062]], 9), "kit");
    add(bodyRings(T, [[1.5, 0.052, 0.055], [1.58, 0.075, 0.09, 0.012], [1.67, 0.086, 0.103, 0.012], [1.755, 0.07, 0.085], [1.79, 0.03, 0.04]], 8), skin);
    if (o.hood) add(bodyRings(T, [[1.47, 0.12, 0.12, -0.025], [1.6, 0.116, 0.112, -0.03], [1.74, 0.11, 0.112, -0.022], [1.82, 0.06, 0.07, -0.02]], 8), "kit");
    else { add(bodyRings(T, [[1.655, 0.092, 0.092, -0.022], [1.72, 0.095, 0.105, -0.006], [1.785, 0.066, 0.078, -0.004], [1.81, 0.02, 0.03]], 8), o.hat ?? o.hair ?? "#3a2c22"); if (o.hat) { const p = new T.CylinderGeometry(0.1, 0.105, 0.02, 9); p.scale(1, 1, 1.35); p.translate(0, 1.715, 0.03); add(p, o.hat); } }
    for (const s of [-1, 1]) {
      const ph = s > 0 ? 0 : Math.PI, X = s * 0.09, hip: [number, number, number, number] = [0.9, 0, -0.42, ph], knee: [number, number, number, number] = [0.5, 0, 0.34, ph + 1.1];
      add(bodyRings(T, [[0.46, 0.066, 0.074], [0.62, 0.08, 0.09], [0.8, 0.09, 0.1]], 7, X), legs, { a: hip, rest: [-0.04, 0] });
      add(bodyRings(T, [[0.06, 0.058, 0.066], [0.28, 0.062, 0.07], [0.5, 0.066, 0.074]], 7, X), legs, { a: hip, b: knee, rest: [-0.04, 0.22] });
      const f = new T.BoxGeometry(0.09, 0.075, 0.26); f.translate(X, 0.038, 0.05); add(f, boot, { a: hip, b: knee, rest: [-0.04, 0.22] });
      // one hand for the umbrella, the rest in pockets
      const A = s * 0.215, up = !!o.brolly && s > 0;
      add(bodyRings(T, [[1.14, 0.052, 0.058, up ? 0.03 : 0.02], [1.3, 0.06, 0.066], [1.41, 0.054, 0.062], [1.465, 0.03, 0.038]], 7, A), "kit", { a: [1.42, 0, 0.12, ph], rest: [0.06, 0] });
      if (up) { const g = new T.CylinderGeometry(0.044, 0.05, 0.27, 7); g.rotateX(1.15); g.translate(A - 0.02, 1.2, 0.14); add(g, "kit"); const h = new T.SphereGeometry(0.045, 7, 5); h.translate(A - 0.03, 1.26, 0.27); add(h, skin); }
      else { const g = new T.CylinderGeometry(0.046, 0.05, 0.25, 7); g.rotateX(-0.5); g.translate(A - s * 0.02, 1.03, 0.06); add(g, "kit"); }
      if (o.bag && s < 0) { const g = new T.BoxGeometry(0.1, 0.34, 0.26); g.translate(A * 1.18, 0.62, 0.05); add(g, o.bag, { a: [1.42, 0, 0.12, ph], rest: [0.03, 0] }); }
    }
    if (o.brolly) {
      const rod = new T.CylinderGeometry(0.009, 0.009, 0.86, 5); rod.translate(0.16, 1.66, 0.26); add(rod, "#2a2c2f"); const n = 8, R = 0.52;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, q = (k: number, r: number, y: number) => [0.16 + Math.cos(k) * r, y, 0.2 + Math.sin(k) * r], pts = [q(b, R, 1.86), q(a, R, 1.86), q(a, R * 0.6, 2.02), q(b, R * 0.6, 2.02), [0.16, 2.09, 0.2]]; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pts.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4, 2, 1, 0, 3, 2, 0]); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < N.count; j++) N.setXYZ(j, Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4); add(g, i % 2 ? tone(o.brolly, -0.16) : o.brolly); }
    }
  };
}
/** A dog that belongs to nobody: a leggy, wire-haired brown and white mongrel, 0.55 m at the shoulder, one ear up. Faces +z. */
export function mongrel(T: any): (add: LimbAdd) => void {
  return (add) => {
    const coat = "#8a6238", dark = "#4a3422", white = "#e2d8c6";
    // the body, nose to tail along z: rings stood up
    const along = (rings: [number, number, number, number][], sides: number, c: string, j?: Joint) => add(loftGeo(T, rings.map(([z, y, rx, ry]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [Math.cos(a) * rx, y + Math.sin(a) * ry, z] as P3; }))), c, j);
    along([[-0.33, 0.5, 0.055, 0.07], [-0.24, 0.49, 0.095, 0.115], [-0.06, 0.475, 0.092, 0.115], [0.12, 0.465, 0.105, 0.14], [0.24, 0.48, 0.092, 0.13], [0.33, 0.52, 0.058, 0.082]], 9, coat);
    along([[0.0, 0.4, 0.05, 0.05], [0.16, 0.38, 0.07, 0.062], [0.3, 0.44, 0.06, 0.06]], 8, white);
    const nk: Joint = { a: [0.54, 0.28, 0, 0], head: true };
    along([[0.24, 0.52, 0.062, 0.085], [0.34, 0.62, 0.052, 0.068], [0.4, 0.7, 0.055, 0.062]], 8, coat, nk);
    along([[0.33, 0.7, 0.05, 0.06], [0.4, 0.715, 0.074, 0.074], [0.48, 0.71, 0.068, 0.066], [0.54, 0.685, 0.04, 0.042], [0.63, 0.67, 0.032, 0.032], [0.655, 0.67, 0.018, 0.02]], 8, coat, nk);
    along([[0.53, 0.668, 0.036, 0.03], [0.63, 0.658, 0.033, 0.026]], 7, white, nk);
    const nose = new T.SphereGeometry(0.019, 6, 5); nose.translate(0, 0.683, 0.662); add(nose, "#1a1614", nk);
    for (const s of [-1, 1]) {
      const eye = new T.SphereGeometry(0.011, 5, 4); eye.translate(s * 0.045, 0.73, 0.53); add(eye, "#120e0c", nk);
      const ear = new T.ConeGeometry(0.036, 0.1, 4); if (s > 0) { ear.rotateZ(-0.25); ear.translate(0.05, 0.815, 0.4); } else { ear.rotateX(1.9); ear.rotateZ(0.5); ear.translate(-0.075, 0.76, 0.43); } add(ear, dark, nk);
      for (const [z, h, ph] of [[0.24, 0.42, s > 0 ? 0 : Math.PI], [-0.27, 0.46, s > 0 ? Math.PI : 0]] as [number, number, number][]) {
        const f = z > 0, X = s * 0.066, hip: [number, number, number, number] = [h, z, -0.5, ph], kn: [number, number, number, number] = [0.23, z + (f ? 0 : -0.045), f ? 0.55 : -0.4, ph + 1.2];
        add(bodyRings(T, f ? [[0.22, 0.026, 0.03, z], [0.34, 0.036, 0.046, z], [0.46, 0.04, 0.056, z]] : [[0.22, 0.026, 0.034, z - 0.04], [0.34, 0.042, 0.062, z], [0.5, 0.05, 0.08, z + 0.02]], 6, X), coat, { a: hip, rest: [0, 0] });
        add(bodyRings(T, f ? [[0.02, 0.022, 0.034, z + 0.012], [0.05, 0.02, 0.024, z], [0.23, 0.025, 0.028, z]] : [[0.02, 0.022, 0.034, z + 0.012], [0.05, 0.02, 0.024, z], [0.23, 0.024, 0.03, z - 0.045]], 6, X), white, { a: hip, b: kn, rest: [0, f ? 0.3 : -0.2] });
      }
    }
    // the tail: up and a little to one side
    const tl = new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.54, -0.32], [0.01, 0.62, -0.42], [0.04, 0.73, -0.44], [0.06, 0.8, -0.4]].map((p) => new T.Vector3(...p))), 6, 0.018, 5); add(tl, dark);
  };
}

/** A closed way round through these points, walked at one speed: where he is and which way he faces after `gone` metres. */
export class Loop {
  readonly len: number; private p: [number, number][] = []; private s: number[] = [0];
  constructor(pts: [number, number][], steps = 14) {
    const n = pts.length, at = (i: number) => pts[((i % n) + n) % n];
    for (let i = 0; i < n; i++) for (let k = 0; k < steps; k++) { const t = k / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); this.p.push([f(0), f(1)]); }
    for (let i = 1; i <= this.p.length; i++) { const a = this.p[i - 1], b = this.p[i % this.p.length]; this.s.push(this.s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    this.len = this.s[this.s.length - 1];
  }
  at(gone: number): { x: number; z: number; yaw: number } {
    const g = ((gone % this.len) + this.len) % this.len; let lo = 0, hi = this.p.length;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.s[m] <= g) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[(lo + 1) % this.p.length], c = this.p[(lo + 2) % this.p.length], k = (g - this.s[lo]) / Math.max(1e-6, this.s[lo + 1] - this.s[lo]);
    const y0 = Math.atan2(b[0] - a[0], b[1] - a[1]); let dy = Math.atan2(c[0] - b[0], c[1] - b[1]) - y0; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
    return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: y0 + dy * k };
  }
}

// ═════════════════════════════════ trees, hedges, tufts ═════════════════════════════════

/** The one picture of everything that grows: two bare trees, a hedge and its ragged top, three tufts, a scatter of leaves. */
const GREEN: Record<string, [number, number, number, number]> = {
  treeA: [0.002, 0.502, 0.498, 0.998], treeB: [0.502, 0.502, 0.998, 0.998], hedge: [0.004, 0.254, 0.496, 0.496], fringe: [0.504, 0.254, 0.996, 0.496],
  tuft0: [0.004, 0.004, 0.121, 0.246], tuft1: [0.129, 0.004, 0.246, 0.246], tuft2: [0.254, 0.004, 0.371, 0.246], leaves: [0.504, 0.004, 0.746, 0.246], ivy: [0.754, 0.004, 0.996, 0.246],
};
function greenCanvas(leafy: number): HTMLCanvasElement {
  const [c, g] = cv(512, 512), r = rand(19);
  const tree = (x: number, y: number, s: number, bias: number) => {
    const limb = (px: number, py: number, a: number, len: number, w: number, d: number) => {
      const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len, mx = (px + ex) / 2 + (r() - 0.5) * len * 0.2, my = (py + ey) / 2;
      g.strokeStyle = d > 4 ? "#4c4238" : d > 2 ? "#54493d" : "#6a5b4b"; g.lineWidth = Math.max(1.15, w); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      if (d <= 0) { if (r() < leafy) for (let i = 0; i < 3; i++) { g.fillStyle = `hsla(${22 + r() * 26},${50 + r() * 20}%,${30 + r() * 18}%,0.95)`; g.beginPath(); g.ellipse(ex + (r() - 0.5) * 10, ey + (r() - 0.5) * 10, 2.4, 1.6, r() * 3, 0, 7); g.fill(); } return; }
      const n = d > 3 ? 3 : 2 + (r() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) limb(ex, ey, a + (i - (n - 1) / 2) * (0.5 + r() * 0.3) + (r() - 0.5) * 0.35 + bias * 0.05, len * (0.66 + r() * 0.16), w * 0.62, d - 1);
    };
    g.lineCap = "round"; limb(x + s / 2, y + s - 1, -Math.PI / 2, s * 0.25, s * 0.034, 6);
  };
  g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); tree(0, 0, 256, 1); g.restore();
  g.save(); g.beginPath(); g.rect(256, 0, 256, 256); g.clip(); tree(256, 0, 256, -2); g.restore();
  // the hedge: hawthorn, dark inside, a few bare twigs, the odd crisp packet's worth of light
  const leaf = (x: number, y: number, q: number) => { const k = r(); g.fillStyle = k < 0.45 ? `hsl(${84 + r() * 20},${26 + r() * 12}%,${13 + r() * 9}%)` : k < 0.9 ? `hsl(${76 + r() * 22},${28 + r() * 14}%,${24 + r() * 13}%)` : `hsl(${30 + r() * 22},45%,${32 + r() * 14}%)`; g.beginPath(); g.ellipse(x, y, q, q * 0.62, r() * 3.1, 0, 7); g.fill(); };
  g.fillStyle = "#1c2314"; g.fillRect(0, 256, 256, 128);
  for (let i = 0; i < 2600; i++) leaf(r() * 256, 256 + r() * 128, 1.6 + r() * 2.6);
  for (let i = 0; i < 40; i++) { const x = r() * 256, y = 260 + r() * 120; g.strokeStyle = "rgba(96,80,62,0.8)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 26, y - 6 - r() * 16); g.stroke(); }
  // its top, against the sky
  for (let i = 0; i < 1500; i++) { const x = 256 + r() * 256, h = 40 + 26 * Math.sin((x - 256) * 0.0245 * 2) + 18 * Math.sin((x - 256) * 0.0736 + 1) + r() * 26; leaf(x, 384 - r() * h, 1.8 + r() * 2.6); }
  for (let i = 0; i < 46; i++) { const x = 256 + r() * 256; g.strokeStyle = "#5b4d3d"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, 384); g.lineTo(x + (r() - 0.5) * 22, 384 - 50 - r() * 62); g.stroke(); }
  // tufts
  for (let k = 0; k < 3; k++) for (let i = 0; i < 46 + k * 12; i++) { const x = 32 + k * 64 + (r() - 0.5) * 26, h = 40 + r() * 76 * (0.6 + k * 0.2), dx = (r() - 0.5) * 48; g.strokeStyle = r() < 0.2 ? `hsl(${48 + r() * 8},38%,${46 + r() * 14}%)` : `hsl(${72 + r() * 20},${32 + r() * 14}%,${20 + r() * 24}%)`; g.lineWidth = 1.4 + r() * 1.6; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x, 512 - h * 0.6, Math.max(k * 64 + 2, Math.min(k * 64 + 62, x + dx)), 512 - h); g.stroke(); }
  // leaves lying about
  for (let i = 0; i < 30; i++) { const x = 264 + r() * 112, y = 392 + r() * 112, q = 0.7 + r() * 0.4; g.save(); g.translate(x, y); g.rotate(r() * 7); g.scale(q, q); const h = 20 + r() * 26, l = 20 + r() * 20; g.fillStyle = `hsl(${h},${34 + r() * 24}%,${l}%)`; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(0, -5, 7, 0); g.quadraticCurveTo(0, 5, -6, 0); g.fill(); g.strokeStyle = `hsl(${h},30%,${l * 0.65}%)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, 0); g.lineTo(9, 0); g.stroke(); g.restore(); }
  for (let i = 0; i < 420; i++) { const x = 384 + r() * 128, y = 384 + r() * 128, d = Math.hypot((x - 448) / 64, (y - 448) / 64); if (r() > 1.15 - d) continue; leaf(x, y, 2.2 + r() * 2.4); }
  return c;
}
export class Greens {
  readonly bag: Bag; readonly soft: Bag; private own: any[] = [];
  constructor(private T: any, private kit: StyleKit, private leafy = 0.35) { this.bag = new Bag(T); this.soft = new Bag(T); }
  private card(cell: keyof typeof GREEN | string, a: P3, b: P3, h: number, tint: string, up = 0, n = this.bag) {
    // lit from above on both sides, so a card never goes black
    n.quad(a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], tint, { cell: GREEN[cell], shade: up ? [0.7, 1.05] : undefined });
  }
  tree(x: number, z: number, h: number, yaw = 0, tint = "#ffffff", kind?: "A" | "B") {
    const k = kind ?? (Math.round(x * 7 + z * 3) % 2 ? "A" : "B"), w = h * 0.92;
    for (const a of [yaw, yaw + Math.PI / 2]) { const c = (Math.cos(a) * w) / 2, s = (Math.sin(a) * w) / 2; this.card(`tree${k}`, [x - c, -0.1, z - s], [x + c, -0.1, z + s], h, tint, 0, this.soft); }
    return this;
  }
  /** A hedge from one point to another: a thick dark body and a ragged top. */
  hedge(x0: number, z0: number, x1: number, z1: number, h: number, deep: number, tint = "#ffffff") {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.6)), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = uz, nz = -ux, r = rand(Math.round((x0 + 50) * 13 + z0 * 7 + L));
    let hPrev = h * (0.94 + r() * 0.12);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * L, b = ((i + 1) / n) * L, h1 = h * (0.92 + r() * 0.16), p = (s: number, o: number, y: number): P3 => [x0 + ux * s + nx * o, y, z0 + uz * s + nz * o], q = deep / 2, sh = 0.62;
      for (const s of [1, -1]) {
        const A = p(s > 0 ? b : a, q * s, 0), B = p(s > 0 ? a : b, q * s, 0), hA = s > 0 ? h1 : hPrev, hB = s > 0 ? hPrev : h1;
        this.bag.quad(A, B, [B[0] - nx * q * s * 0.3, hB, B[2] - nz * q * s * 0.3], [A[0] - nx * q * s * 0.3, hA, A[2] - nz * q * s * 0.3], (_x, y) => mixHex("#3a3a34", tint, sh + (1 - sh) * Math.min(1, y / h)), { cell: GREEN.hedge });
        this.card("fringe", [A[0] - nx * q * s * 0.35, hA - 0.12, A[2] - nz * q * s * 0.35], [B[0] - nx * q * s * 0.35, hB - 0.12, B[2] - nz * q * s * 0.35], h * 0.4, tint);
      }
      this.bag.quad(p(b, q * 0.7, h1), p(b, -q * 0.7, h1), p(a, -q * 0.7, hPrev), p(a, q * 0.7, hPrev), tint, { cell: GREEN.hedge });
      hPrev = h1;
    }
    for (const [s, k] of [[0, 1], [L, -1]]) { const c = (o: number, y: number): P3 => [x0 + ux * s + nx * o * k, y, z0 + uz * s + nz * o * k]; this.bag.quad(c(deep / 2, 0), c(-deep / 2, 0), c(-deep * 0.35, h * 0.95), c(deep * 0.35, h * 0.95), mixHex("#3a3a34", tint, 0.8), { cell: [0.004, 0.254, 0.2, 0.496] }); }
    return this;
  }
  tuft(x: number, z: number, h: number, yaw: number, tint = "#ffffff") { const k = Math.abs(Math.round(x * 31 + z * 17)) % 3, w = h * 0.9; for (const a of [yaw, yaw + 1.6]) { const c = (Math.cos(a) * w) / 2, s = (Math.sin(a) * w) / 2; this.card(`tuft${k}`, [x - c, -0.02, z - s], [x + c, -0.02, z + s], h, tint, 1); } return this; }
  leaves(x: number, z: number, size: number, yaw: number, y = 0.02) { const c = (Math.cos(yaw) * size) / 2, s = (Math.sin(yaw) * size) / 2; this.bag.quad([x - c + s, y, z - s - c], [x - c - s, y, z - s + c], [x + c - s, y, z + s + c], [x + c + s, y, z + s - c], "#ffffff", { cell: GREEN.leaves }); return this; }
  /** [hedges and tufts, trees]. */
  meshes(lit: LitBank, o: { cast?: boolean } = {}): any[] {
    const T = this.T, t = tex(T, greenCanvas(this.leafy), { aniso: 4 }), out: any[] = []; this.own.push(t);
    for (const [bag, soft] of [[this.bag, false], [this.soft, true]] as [Bag, boolean][]) {
      if (bag.empty) continue;
      const m = paintMat(this.kit, lit, soft ? { map: t, transparent: true, alphaTest: 0.05, side: T.DoubleSide, card: true } : { map: t, alphaTest: 0.36, side: T.DoubleSide, card: true });
      if (soft) m.depthWrite = false;
      const me = bag.mesh(m, { cast: o.cast ?? true, receive: false, pass: true, name: soft ? "trees" : "greens", order: soft ? 1 : 0 });
      me.userData.mirror = soft; // a bare tree shows in a puddle; a tuft of grass does not earn its keep there
      if (soft) { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: t, alphaTest: 0.4, side: T.DoubleSide }); me.customDepthMaterial = d; this.own.push(d); }
      // the light falls on them from above whichever way a card faces
      const N = me.geometry.attributes.normal; for (let i = 0; i < N.count; i++) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i); if (Math.abs(y) < 0.5) { const l = Math.hypot(x * 0.45, 0.85, z * 0.45); N.setXYZ(i, (x * 0.45) / l, 0.85 / l, (z * 0.45) / l); } else N.setXYZ(i, 0, 1, 0); }
      this.own.push(m, me.geometry); out.push(me);
    }
    return out;
  }
  dispose() { for (const x of this.own) x.dispose(); }
}
