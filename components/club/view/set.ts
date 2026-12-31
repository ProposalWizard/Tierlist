/** The set: every model, unpacked from public/club (made by tools/club). A building is its small parts plus real things, each fetched once and stood where the building wants it. */
import * as THREE from "three";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { asset } from "@/lib/gameAsset";

export interface Model {
  geo: THREE.BufferGeometry;
  /** the same points without the thin and tiny parts, for when the whole land is in view */
  far: THREE.BufferGeometry;
  /** where a shutter comes down: x, foot, z, wide, high, facing in degrees */
  shuts: number[][];
  top: number;
  /** half width and half depth of the ground shade it brings, in units, and the shade itself */
  box: [number, number]; shade: HTMLCanvasElement;
  /** places people stand or sit: x, y, z, facing in degrees, 1 = has a seat */
  fans: number[][];
  /** x, y, z, reach */
  lamps: number[][];
}
interface Info { n: number; i: number; big: boolean; pos: number; nor: number; uv: number; col: number; ext: number; idx: number; sh: number; sw: number; sd: number; box: [number, number]; top: number; fans: number[][]; lamps: number[][]; far: number; fi: number; shuts: number[][]; scale?: number; refs?: Ref[] }
interface Ref { n: string; m: number[]; k: number; c: number[]; s: number; f: number }
interface Pack { file: string; models: Record<string, Info> }

function unpack(buf: ArrayBuffer, m: Info): Model {
  const g = new THREE.BufferGeometry(), sp = new Int16Array(buf, m.pos, m.n * 3), su = new Int16Array(buf, m.uv, m.n * 2);
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(sp, (v) => v / (m.scale ?? 900)), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(buf, m.nor, m.n * 3), 3, true));
  g.setAttribute("uv", new THREE.BufferAttribute(Float32Array.from(su, (v) => v / 512), 2));
  g.setAttribute("aCol", new THREE.BufferAttribute(new Uint8Array(buf, m.col, m.n * 4), 4, true));
  g.setAttribute("aExt", new THREE.BufferAttribute(new Uint8Array(buf, m.ext, m.n * 4), 4));
  g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(buf, m.idx, m.i) : new Uint16Array(buf, m.idx, m.i), 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(buf, m.fi, m.far) : new Uint16Array(buf, m.fi, m.far), 1)); f.boundingSphere = g.boundingSphere; f.boundingBox = g.boundingBox;
  const c = document.createElement("canvas"); c.width = m.sw; c.height = m.sd; const x = c.getContext("2d")!, im = x.createImageData(m.sw, m.sd), sh = new Uint8Array(buf, m.sh, m.sw * m.sd);
  sh.forEach((v, i) => { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }); x.putImageData(im, 0, 0);
  return { geo: g, far: f, shuts: m.shuts, top: m.top, box: m.box, shade: c, fans: m.fans, lamps: m.lamps };
}

/** Stand the real things in among a building's own parts, as one shape. */
function stood(own: Model, refs: Ref[], thing: (n: string) => THREE.BufferGeometry): Model {
  const parts = refs.map((r) => ({ r, g: thing(r.n) })), n0 = own.geo.attributes.position.count, n = parts.reduce((a, p) => a + p.g.attributes.position.count, n0), i0 = own.geo.index!.count, ni = parts.reduce((a, p) => a + p.g.index!.count, i0), f0 = own.far.index!.count;
  const P = new Float32Array(n * 3), N = new Int8Array(n * 3), U = new Float32Array(n * 2), C = new Uint8Array(n * 4), X = new Uint8Array(n * 4), I = new Uint32Array(ni), F = new Uint32Array(f0 + parts.reduce((a, p) => a + (p.r.f ? p.g.index!.count : 0), 0)); const A = own.geo.attributes;
  P.set(A.position.array); N.set(A.normal.array); U.set(A.uv.array); C.set(A.aCol.array); X.set(A.aExt.array); I.set(own.geo.index!.array); F.set(own.far.index!.array); let v = n0, i = i0, f = f0;
  for (const { r, g } of parts) {
    const a = g.attributes, p = a.position.array, q = a.normal.array, c = a.position.count, m = r.m, k = Math.hypot(m[0], m[4], m[8]) || 1, ix = g.index!.array;
    for (let j = 0; j < c; j++) { for (let d = 0; d < 3; d++) { const o = d * 4; P[(v + j) * 3 + d] = m[o] * p[j * 3] + m[o + 1] * p[j * 3 + 1] + m[o + 2] * p[j * 3 + 2] + m[o + 3]; N[(v + j) * 3 + d] = (m[o] * q[j * 3] + m[o + 1] * q[j * 3 + 1] + m[o + 2] * q[j * 3 + 2]) / k; } C.set(r.c, (v + j) * 4); }
    U.set(a.uv.array, v * 2); X.set(a.aExt.array, v * 4); for (let j = 0; j < c; j++) { X[(v + j) * 4 + 2] = r.k; if (r.s >= 0) X[(v + j) * 4 + 3] = r.s; }
    for (let j = 0; j < ix.length; j++) I[i + j] = ix[j] + v; if (r.f) { for (let j = 0; j < ix.length; j++) F[f + j] = ix[j] + v; f += ix.length; } i += ix.length; v += c;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3, true)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setAttribute("aCol", new THREE.BufferAttribute(C, 4, true)); g.setAttribute("aExt", new THREE.BufferAttribute(X, 4)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? I : Uint16Array.from(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
  const far = new THREE.BufferGeometry(); for (const k in g.attributes) far.setAttribute(k, g.attributes[k]); far.setIndex(new THREE.BufferAttribute(n > 65535 ? F : Uint16Array.from(F), 1)); far.boundingSphere = g.boundingSphere; far.boundingBox = g.boundingBox; return { ...own, geo: g, far };
}

export class ClubSet {
  private packs!: Record<string, Pack>;
  private got = new Map<string, Promise<void>>();
  readonly models = new Map<string, Model>(); private bare = new Map<string, { m: Model; refs: Ref[] }>(); private home = new Map<string, string>();
  constructor(private base = "/club/") {}
  async open() { this.packs = await (await fetch(asset(this.base + "set.json"))).json(); for (const [n, p] of Object.entries(this.packs)) for (const k in p.models) this.home.set(k, n); }
  has(key: string) { return this.home.has(key); }
  /** The nearest level that is made: asking for a level 9 pie stand gives the finest there is. */
  key(kind: string, level: number): string {
    for (let l = Math.max(1, level); l > 0; l--) if (this.has(`${kind}.${l}`)) return `${kind}.${l}`;
    return `${kind}.1`;
  }
  async need(keys: Set<string>) {
    const files = new Set<string>(), things = new Set<string>(); keys.forEach((k) => { const n = this.home.get(k); if (!n || this.models.has(k)) return; files.add(n); this.packs[n].models[k].refs?.forEach((r) => things.add(`thing.${r.n}`)); }); things.forEach((k) => { if (!this.models.has(k)) files.add(this.home.get(k)!); });
    await Promise.all(Array.from(files).map((n) => { if (!this.got.has(n)) this.got.set(n, this.load(this.packs[n])); return this.got.get(n); }));
    keys.forEach((k) => { const b = this.bare.get(k); if (b && !this.models.has(k)) { this.models.set(k, stood(b.m, b.refs, (n) => this.models.get(`thing.${n}`)!.geo)); this.bare.delete(k); } });
  }
  private async load(p: Pack) {
    const raw = gunzipSync(new Uint8Array(await (await fetch(asset(this.base + p.file))).arrayBuffer())), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
    for (const [k, m] of Object.entries(p.models)) { const u = unpack(buf, m); if (m.refs) this.bare.set(k, { m: u, refs: m.refs }); else this.models.set(k, u); }
  }
  dispose() { this.models.forEach((m) => m.geo.dispose()); this.models.clear(); }
}
/** Every building has its own look at every level; the set gives the nearest one below when a level is not drawn. */
export const lookOf = (kind: string, level: number) => (["road", "flag", "mural", "tree", "bush", "skip", "scrap", "allotment", "rocks"].includes(kind) ? 1 : Math.max(1, level));
