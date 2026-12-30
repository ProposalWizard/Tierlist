/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * FAR PEOPLE COST LESS (the compound, 28 Nov 2026: a body is ~15-21k triangles; seven of them on screen
 * were 138k of a 144k frame, so the 90k phone budget could not hold with people on the pitch).
 *
 * Each skinned body gets a second, coarse set of triangles in the SAME buffer, made by vertex clustering:
 * every vertex snaps to the first vertex in its little cube (about 4 cm) that hangs off the same main bone,
 * and triangles that collapse are dropped. No vertex is new or moved, so the skinning, the clothes'
 * colours and the clips are untouched; vertices only merge with others on the same bone, so a hand can
 * never be welded to a thigh. A person farther than `far` metres from the camera draws the coarse range
 * (set per person just before he is drawn: the geometry is shared between clones, its draw range is not
 * left set). Nothing is loaded or rebuilt as he walks: it only changes which part of a buffer is drawn.
 * Pure geometry maths + three's own hooks; off with ?farbodies=0.
 */

/** The coarse triangles for one geometry: an index list into the same vertices. */
export function clusterTriangles(
  pos: { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number },
  index: ArrayLike<number> | null,
  cell: number,
  bone?: (i: number) => number,
  /** The texture's island a vertex is on (its uv, coarsely): vertices on two sides of a seam never merge,
   *  or the shirt's picture smears across the cut (seen 28 Nov: dark streaks on far shirts). */
  uv?: { getX(i: number): number; getY(i: number): number },
  /** How finely the texture is split (cells per 1 of uv): finer keeps the kit's colours clean, coarser cuts more. */
  uvCells = 20,
  /** Filled with each kept corner's own (original) vertex, alongside the returned stand-in vertices. */
  origOut?: number[],
  /** A vertex's own cube (a finer one for the head, say); undefined = `cell`. */
  cellAt?: (i: number) => number,
): number[] {
  const rep = new Int32Array(pos.count);
  const seen = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const c = cellAt?.(i) ?? cell;
    const k = `${Math.floor(pos.getX(i) / c)},${Math.floor(pos.getY(i) / c)},${Math.floor(pos.getZ(i) / c)},${bone ? bone(i) : 0}${c !== cell ? "f" : ""}${uv ? `,${Math.floor(uv.getX(i) * uvCells)},${Math.floor(uv.getY(i) * uvCells)}` : ""}`;
    const r = seen.get(k);
    if (r === undefined) { seen.set(k, i); rep[i] = i; } else rep[i] = r;
  }
  const n = index ? index.length : pos.count;
  const at = (k: number) => (index ? index[k] : k);
  const out: number[] = [];
  const tris = new Set<string>();
  for (let t = 0; t + 2 < n; t += 3) {
    const oa = at(t), ob = at(t + 1), oc = at(t + 2);
    const a = rep[oa], b = rep[ob], c = rep[oc];
    if (a === b || b === c || a === c) continue;
    // the same triangle once (whichever way round it was listed, keeping the first winding)
    const s = [a, b, c].sort((x, y) => x - y).join(",");
    if (tris.has(s)) continue;
    tris.add(s);
    out.push(a, b, c);
    origOut?.push(oa, ob, oc);
  }
  return out;
}

export function farBodiesOff(): boolean {
  if (typeof window === "undefined") return false;
  try { return new URLSearchParams(window.location.search).get("farbodies") === "0"; } catch { return false; }
}

/** The main bone of each vertex (the largest skin weight). */
function mainBone(g: any): ((i: number) => number) | undefined {
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!si || !sw) return undefined;
  return (i: number) => {
    let best = 0;
    for (let c = 1; c < 4; c++) if (sw.getComponent(i, c) > sw.getComponent(i, best)) best = c;
    return si.getComponent(i, best);
  };
}

/** The head's bones of a skinned mesh: the bone called Head and everything that hangs off it. */
function headBones(m: any): Set<number> {
  const out = new Set<number>();
  (m.skeleton?.bones ?? []).forEach((b: any, i: number) => { for (let q = b; q; q = q.parent) if (/head$/i.test(q.name ?? "")) { out.add(i); break; } });
  return out;
}

/** full: how much of the index is the whole body; far: how much is the coarse one, starting at `at`. */
interface Ranges { full: number; far: number; at: number; /** How fine the coarse one is (smallBodies). */ cells: number }
const prepared = new WeakMap<any, Ranges | null>();
/** The same, for people who keep a proper head (farBodies headCells). */
const preparedHead = new WeakMap<any, Ranges | null>();
/** The same, for clothes whose layers are kept apart (farBodies layers). */
const preparedLayers = new WeakMap<any, Ranges | null>();
/** A geometry as it came: its own vertices and index, before any coarse range was put on the end. */
const asLoaded = new WeakMap<any, { verts: number; index: number }>();

/** Give a geometry its coarse range (once per geometry, shared by every clone). `head`: which bones are the
 *  head's, and its own finer cube (the body's height / cells). */
function prepare(T: any, g: any, cellOfHeight: number, head?: { bones: ReadonlySet<number>; cells: number }, layers = false): Ranges | null {
  layers = layers && !!g.attributes.aGarment;
  const store = layers ? preparedLayers : head ? preparedHead : prepared;
  if (store.has(g)) return store.get(g)!;
  const r = makeRange(T, g, cellOfHeight, head, layers);
  store.set(g, r);
  return r;
}

function makeRange(T: any, g: any, cellOfHeight: number, head?: { bones: ReadonlySet<number>; cells: number }, layers = false): Ranges | null {
  const whole = g.attributes.position;
  if (!whole || whole.count < 300) return null;
  const own = asLoaded.get(g) ?? { verts: whole.count, index: g.index ? g.index.count : whole.count };
  asLoaded.set(g, own);
  // only the body as it came: a coarse range made earlier is behind it in the same buffers
  const pos = own.verts === whole.count ? whole : { count: own.verts, getX: (i: number) => whole.getX(i), getY: (i: number) => whole.getY(i), getZ: (i: number) => whole.getZ(i) };
  if (!g.boundingBox) g.computeBoundingBox();
  const bb = g.boundingBox;
  const h = Math.max(bb.max.y - bb.min.y, bb.max.x - bb.min.x, bb.max.z - bb.min.z) || 1;
  const had = g.index ? (g.index.array as ArrayLike<number>) : null;
  const idx = had && own.index < had.length ? Array.prototype.slice.call(had, 0, own.index) : had;
  const fullCount = own.index;
  // Each coarse corner is a NEW vertex: the stand-in's place, normal and skin, but its OWN texture point. With
  // index-only clustering a corner took the stand-in's texture point too, and the kit (painted into the body's
  // picture) smeared: green and dark blotches on far shirts (28 Nov). Island seams still never merge (uv key).
  const orig: number[] = [];
  const cell = h / cellOfHeight;
  const main = mainBone(g), worn = layers ? g.attributes.aGarment : null;
  // (a shirt and the jacket over it never share a corner: they did, and white shirt came out through the jacket's shoulders, 30 Dec)
  const bone = worn ? (i: number) => (main?.(i) ?? 0) + 1000 * (1 + worn.getX(i)) : main;
  const fine = h / (head?.cells ?? cellOfHeight);
  const cellAt = head && bone ? (i: number) => (head.bones.has(main!(i)) ? fine : cell) : undefined;
  // no texture key any more (each corner keeps its own texture point); the bone key keeps limbs apart
  const far = clusterTriangles(pos, idx, cell, bone, undefined, 20, orig, cellAt);
  if (far.length > fullCount * 0.7) return null; // not worth a second range
  const names = Object.keys(g.attributes);
  const morph = g.morphAttributes ?? {};
  const all0 = [...names.map((k) => g.attributes[k]), ...(Object.values(morph).flat() as any[])];
  if (all0.some((x: any) => x.isInterleavedBufferAttribute)) { console.warn("farBodies: interleaved, skipped"); return null; }
  // n0: where the new corners start (after everything already in the buffers)
  const n0 = whole.count, m = far.length;
  /** A copy of `a` with the m new corners on the end (texture points from each corner's own vertex). */
  const grow = (a: any, own: boolean) => {
    const sz = a.itemSize;
    const Arr = a.array.constructor as any;
    const arr = new Arr((n0 + m) * sz);
    arr.set(a.array, 0);
    for (let j = 0; j < m; j++) { const src = own ? orig[j] : far[j]; for (let c = 0; c < sz; c++) arr[(n0 + j) * sz + c] = a.array[src * sz + c]; }
    const out = new T.BufferAttribute(arr, sz, a.normalized);
    out.name = a.name;
    return out;
  };
  for (const k of names) g.setAttribute(k, grow(g.attributes[k], k.startsWith("uv") || (!!worn && /^a(Rest|Band|Lip)$/.test(k))));
  // every corner in one little cube stands at the cube's MEAN point, whichever bone it hangs off: two stand-ins in
  // one cube (a shoulder's arm side and its chest side) meet exactly, so the coarse body has no cracks (the cracks
  // showed the grass and the inside of the body through the shirt: "green and dark blotches", 28 Nov)
  {
    const sum = new Map<string, [number, number, number, number]>();
    const key = (i: number) => { const c = cellAt?.(i) ?? cell; return `${Math.floor(pos.getX(i) / c)},${Math.floor(pos.getY(i) / c)},${Math.floor(pos.getZ(i) / c)}${c !== cell ? "f" : ""}${worn ? `,${worn.getX(i)}` : ""}`; };
    for (let i = 0; i < pos.count; i++) { const k = key(i); const e = sum.get(k) ?? [0, 0, 0, 0]; e[0] += pos.getX(i); e[1] += pos.getY(i); e[2] += pos.getZ(i); e[3]++; sum.set(k, e); }
    const P = g.attributes.position;
    for (let j = 0; j < m; j++) { const e = sum.get(key(far[j]))!; P.setXYZ(n0 + j, e[0] / e[3], e[1] / e[3], e[2] / e[3]); }
    P.needsUpdate = true;
  }
  for (const k of Object.keys(morph)) morph[k] = morph[k].map((x: any) => grow(x, false));
  const at = had ? had.length : fullCount;
  const all = new Uint32Array(at + m);
  if (had) all.set(had as any, 0); else for (let i = 0; i < fullCount; i++) all[i] = i;
  for (let j = 0; j < m; j++) all[at + j] = n0 + j;
  g.setIndex(new T.BufferAttribute(all, 1));
  g.setDrawRange(0, fullCount);
  return { full: fullCount, far: far.length, at, cells: cellOfHeight };
}

export interface FarBodies {
  /** Each frame: who is far now (`camPos`: the camera, world space). */
  update(camPos: { x: number; y: number; z: number }): void;
  /** Triangles of the full and far ranges, summed over the people (for the report). */
  stats(): { people: number; meshes: number; full: number; far: number; farNow: number };
}

/**
 * The same coarse triangles chosen by how TALL he is in the picture, not by metres (the 3D match, 25 Dec 2026: ten men
 * and their ink lines were 295,000 of a 364,000-triangle picture, most of them a thumbnail high). `under`: a man shorter
 * than this many drawn pixels is drawn coarse. His own geometry is put back after each draw (other scenes share it).
 */
export function smallBodies(T: any, root: any, o: { under: number; cellOfHeight: number; tall?: number }) {
  if (farBodiesOff()) return;
  const at = new T.Vector3(), eye = new T.Vector3(), px = new T.Vector2();
  root.traverse((m: any) => {
    if (!m.isSkinnedMesh || m.userData.smallBody) return;
    const r = prepare(T, m.geometry, o.cellOfHeight);
    if (!r || r.cells < o.cellOfHeight) return; // (a crowd's much coarser body was made first: he stays whole)
    m.userData.smallBody = true;
    const g = m.geometry, before = m.onBeforeRender, after = m.onAfterRender;
    m.onBeforeRender = function (this: any, ...a: any[]) {
      const cam = a[2], d = at.setFromMatrixPosition(m.matrixWorld).distanceTo(eye.setFromMatrixPosition(cam.matrixWorld));
      const target = a[0].getRenderTarget(), high = target ? target.height : a[0].getDrawingBufferSize(px).y;
      if (((o.tall ?? 1.85) * cam.projectionMatrix.elements[5] * high) / (2 * Math.max(0.1, d)) < o.under) g.setDrawRange(r.at, r.far);
      else g.setDrawRange(0, r.full);
      return before?.apply(this, a);
    };
    m.onAfterRender = function (this: any, ...a: any[]) { g.setDrawRange(0, r.full); return after?.apply(this, a); };
  });
}

/**
 * Hook every mesh of each root (the skinned body, its cloth, its hair). `far`: metres from the camera
 * beyond which a person draws the coarse range. `cellOfHeight`: the cube is the mesh's height / this.
 * `headCells`: the head has its own finer cube (the mesh's height / this), so a far man still has a face
 * (a football crowd a camera comes close to: +1,000 triangles a man instead of +13,000).
 * `layers`: each garment is made coarse by itself, so a shirt stays inside its jacket (a crowd's front rows).
 */
export function farBodies(T: any, roots: { root: any; where: () => [number, number] }[], o: { far: number; cellOfHeight?: number; headCells?: number; layers?: boolean }): FarBodies {
  const people = roots.map((r) => ({ ...r, isFar: false, meshes: [] as { m: any; r: Ranges }[] }));
  let full = 0, farT = 0, meshes = 0;
  if (!farBodiesOff()) for (const p of people) {
    p.root.traverse((m: any) => {
      if (!m.isMesh || !m.geometry?.attributes?.position) return;
      const bones = o.headCells ? headBones(m) : null;
      const r = prepare(T, m.geometry, o.cellOfHeight ?? 46, bones?.size ? { bones, cells: o.headCells! } : undefined, o.layers);
      if (!r) return;
      p.meshes.push({ m, r });
      meshes++; full += r.full / 3; farT += r.far / 3;
      const set = () => { const g = m.geometry; if (p.isFar) g.setDrawRange(r.at, r.far); else g.setDrawRange(0, r.full); };
      const prevB = m.onBeforeRender, prevS = m.onBeforeShadow;
      m.onBeforeRender = function (...a: any[]) { set(); return prevB?.apply(this, a); };
      m.onBeforeShadow = function (...a: any[]) { set(); return prevS?.apply(this, a); };
    });
  }
  return {
    update(c) {
      for (const p of people) { const [x, z] = p.where(); p.isFar = Math.hypot(x - c.x, z - c.z) > o.far; }
    },
    stats: () => ({ people: people.length, meshes, full: Math.round(full), far: Math.round(farT), farNow: people.filter((p) => p.isFar).length }),
  };
}
