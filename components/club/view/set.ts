/** The set: every model, unpacked from public/club (made by tools/club). */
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
interface Info { n: number; i: number; big: boolean; pos: number; nor: number; uv: number; col: number; ext: number; idx: number; sh: number; sw: number; sd: number; box: [number, number]; top: number; fans: number[][]; lamps: number[][]; far: number; fi: number; shuts: number[][] }
interface Pack { file: string; models: Record<string, Info> }

function unpack(buf: ArrayBuffer, m: Info): Model {
  const g = new THREE.BufferGeometry(), sp = new Int16Array(buf, m.pos, m.n * 3), su = new Int16Array(buf, m.uv, m.n * 2);
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(sp, (v) => v / 900), 3));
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

export class ClubSet {
  private packs!: Record<string, Pack>;
  private got = new Map<string, Promise<void>>();
  readonly models = new Map<string, Model>();
  constructor(private base = "/club/") {}
  async open() { this.packs = await (await fetch(asset(this.base + "set.json"))).json(); }
  has(key: string) { return Object.values(this.packs).some((p) => key in p.models); }
  /** The nearest level that is made: asking for a level 9 pie stand gives the finest there is. */
  key(kind: string, level: number): string {
    for (let l = Math.max(1, level); l > 0; l--) if (this.has(`${kind}.${l}`)) return `${kind}.${l}`;
    return `${kind}.1`;
  }
  async need(keys: Set<string>) {
    const files = new Set<string>(); keys.forEach((k) => { if (!this.models.has(k)) for (const [n, p] of Object.entries(this.packs)) if (k in p.models) files.add(n); });
    await Promise.all(Array.from(files).map((n) => { if (!this.got.has(n)) this.got.set(n, this.load(this.packs[n])); return this.got.get(n); }));
  }
  private async load(p: Pack) {
    const raw = gunzipSync(new Uint8Array(await (await fetch(asset(this.base + p.file))).arrayBuffer())), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
    for (const [k, m] of Object.entries(p.models)) this.models.set(k, unpack(buf, m));
  }
  dispose() { this.models.forEach((m) => m.geo.dispose()); this.models.clear(); }
}
/** Every building has its own look at every level; the set gives the nearest one below when a level is not drawn. */
export const lookOf = (kind: string, level: number) => (["road", "flag", "mural", "tree", "bush", "skip", "scrap", "allotment", "rocks"].includes(kind) ? 1 : Math.max(1, level));
