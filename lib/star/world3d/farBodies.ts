/* eslint-disable @typescript-eslint/no-explicit-any */
import { chestBonesOf, faceOf, headBonesOf, thinIsUp, thinReady, thinTriangles } from "../three3d/thinBody";

/**
 * FAR PEOPLE COST LESS (the compound, 28 Nov 2026: a body is ~15-21k triangles; seven of them on screen
 * were 138k of a 144k frame, so the 90k phone budget could not hold with people on the pitch).
 *
 * Each skinned body gets a second, shorter list of triangles behind his own in the SAME index, made by
 * three3d/thinBody.ts: the same points, and a shape within a set distance of his own, finer on his head. A person
 * farther than `far` metres from the camera draws that list (set per person just before he is drawn: the geometry is
 * shared between clones, its draw range is not left set). Nothing is loaded or rebuilt as he walks. Off with ?farbodies=0.
 * 30 Dec 2026: it was made by joining the points in cubes of 3 to 8 cm, which tore the faces (RUL-3D-026: never a
 * broken face); clusterTriangles below is for parked cars only.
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

/** full: how much of the index is the whole body; far: how much is the lighter one, starting at `at`. */
interface Ranges { full: number; far: number; at: number }
/** How far the lighter body may stray from his own, in metres: his clothes and limbs, his head. */
export interface FarFit { off: number; head: number; /** His collar and chest (left out: as the rest of him). */ chest?: number;
  /** The most triangles one person may have (all he wears together): his clothes and hair are made simpler, step by step, until he has no more. His face is not. */ max?: number }
/**
 * Everybody some way off who is not in a match: the street, the compound, the karts and every seated crowd. No more than
 * 3,300 triangles a person, all he wears together (the torn copies they had until 30 Dec 2026 were 2,000 to 3,350: "nothing
 * heavier than now"). At 2,600 a tie, a scarf and the wrists came apart.
 */
export const FAR_FIT: FarFit = { off: 0.012, head: 0.005, chest: 0.003, max: 3300 };
/** The match: a man under SMALL_MEN.coarseUnderPx dots tall (fewer triangles than the 2.6 cm cubes it had, 30 Dec 2026). */
export const MATCH_FIT: FarFit = { off: 0.006, head: 0.004 };
const prepared = new WeakMap<any, Map<string, Ranges | null>>();
/** A geometry as it came: how long its index was before any lighter list was put on the end. */
const asLoaded = new WeakMap<any, number>();

const fitKey = (f: FarFit) => `${f.off}|${f.head}|${f.chest}|${f.max}`;
/** His own units to a metre: a body is `tall` metres high, whatever numbers the packed file holds; what hangs on him goes by its bind. */
function metre(m: any, tall: number): number {
  const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox, h = Math.max(b.max.y - b.min.y, b.max.x - b.min.x, b.max.z - b.min.z) || 1, bind = m.isSkinnedMesh ? m.bindMatrix.getMaxScaleOnAxis() || 1 : 1;
  return h * bind > 0.2 && h * bind < 3 ? 1 / bind : h / tall;
}
/** How much looser each step is than the fit asked for: his clothes and limbs, his collar and chest, his hair. His face stays. */
const STEPS: [number, number, number][] = [[1, 1, 2], [1.35, 1, 2.1], [1.7, 1, 2.2], [2.1, 1.15, 2.4], [2.5, 1.35, 2.5], [2.8, 1.6, 2.6], [3.2, 2, 2.8], [3.6, 2.8, 2.8]];
/** His forearms and hands, sleeve and cuff with them, never go past this. */
const HAND = 0.009;
/** The top of his trousers, a hand's breadth up inside whatever he wears over them: nobody sees it, so it is left out. */
function underTop(g: any): ((i: number) => boolean) | undefined {
  const R = g.attributes.aRest, G = g.attributes.aGarment; if (!R || !G) return undefined;
  const lo: number[] = [], hi: number[] = []; for (let i = 0; i < R.count; i++) { const k = Math.round(G.getX(i)), y = R.getY(i); lo[k] = Math.min(lo[k] ?? 9, y); hi[k] = Math.max(hi[k] ?? -9, y); }
  // (his trousers reach from the ankle to the waist and no higher; a top ends above the thigh and reaches the shoulders)
  const legs = lo.findIndex((y, k) => y < 0.3 && hi[k] > 0.7 && hi[k] < 1.2), tops = lo.filter((y, k) => y > 0.6 && y < 1.1 && hi[k] > 1.25);
  if (legs < 0 || !tops.length) return undefined; const hem = Math.min(...tops);
  return (i) => Math.round(G.getX(i)) === legs && R.getY(i) > hem + 0.09;
}
/** Everything one person wears, brought under `fit.max` triangles together. The lists are shared by whoever has the same clothes. */
function leanPerson(T: any, ms: any[], fit: FarFit, tall: number): void {
  const todo = ms.map((m) => { const g = m.geometry, st = prepared.get(g)?.get(fitKey(fit)), full = asLoaded.get(g) ?? (g.index ? g.index.count : g.attributes.position.count); return { m, full, had: st, n: st ? st.far : full, list: undefined as number[] | undefined }; });
  for (const [a, b, c] of STEPS) {
    for (const t of todo) {
      if (t.had !== undefined || t.m.geometry.attributes.position.count < 300) continue;
      const u = metre(t.m, tall), less = thinTriangles(t.m.geometry, { off: fit.off * a, head: fit.head, chest: (fit.chest ?? fit.off) * b, hair: fit.head * c, isFace: faceOf(t.m, u), hand: HAND, handBones: headBonesOf(t.m, /forearm$/i), edges: true, hidden: t.list ? undefined : underTop(t.m.geometry), of: t.list, perMetre: u, headBones: headBonesOf(t.m), chestBones: chestBonesOf(t.m) }, 0, t.full);
      if (less) { t.list = less; t.n = less.length; }
    }
    if (todo.reduce((n, t) => n + t.n, 0) <= fit.max! * 3) break;
  }
  for (const t of todo) if (t.had === undefined) prepare(T, t.m, fit, tall, t.list ?? null);
}

/** Give a geometry its lighter list (once per geometry and fit, shared by every clone). */
function prepare(T: any, m: any, fit: FarFit, tall: number, ready?: number[] | null): Ranges | null {
  const g = m.geometry, P = g.attributes.position; if (!thinIsUp() || !P || P.count < 300) return null;
  const store = prepared.get(g) ?? new Map<string, Ranges | null>(), key = fitKey(fit); prepared.set(g, store);
  if (store.has(key)) return store.get(key)!;
  const full = asLoaded.get(g) ?? (g.index ? g.index.count : P.count); asLoaded.set(g, full);
  const less = ready ?? thinTriangles(g, { ...fit, perMetre: metre(m, tall), headBones: headBonesOf(m), chestBones: chestBonesOf(m) }, 0, full);
  let r: Ranges | null = null;
  if (less && less.length < full * 0.8) {
    const had = g.index ? (g.index.array as ArrayLike<number>) : null, at = had ? had.length : full, all = new Uint32Array(at + less.length);
    if (had) all.set(had as any, 0); else for (let i = 0; i < full; i++) all[i] = i;
    all.set(less, at); g.setIndex(new T.BufferAttribute(all, 1)); g.setDrawRange(0, full);
    r = { full, far: less.length, at };
  }
  store.set(key, r); return r;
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
export function smallBodies(T: any, root: any, o: { under: number; fit: FarFit; tall?: number }) {
  if (farBodiesOff()) return;
  if (!thinIsUp()) { void thinReady.then(() => { if (thinIsUp()) smallBodies(T, root, o); }); return; } // (the first man of a visit: a few thousandths of a second)
  const at = new T.Vector3(), eye = new T.Vector3(), px = new T.Vector2();
  root.traverse((m: any) => {
    if (!m.isSkinnedMesh || m.userData.smallBody) return;
    const r = prepare(T, m, o.fit, o.tall ?? 1.85);
    if (!r) return;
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
 * beyond which a person draws his lighter list; `fit`: how close to his own shape it stays.
 */
export function farBodies(T: any, roots: { root: any; where: () => [number, number] }[], o: { far: number; fit: FarFit }): FarBodies {
  const people = roots.map((r) => ({ ...r, isFar: false, meshes: [] as { m: any; r: Ranges }[] }));
  let full = 0, farT = 0, meshes = 0;
  const hook = () => { for (const p of people) {
    if (o.fit.max) { const ms: any[] = []; p.root.traverse((m: any) => { if (m.isMesh && m.geometry?.attributes?.position && m.visible && !ms.some((x) => x.geometry === m.geometry)) ms.push(m); }); leanPerson(T, ms, o.fit, 1.8); }
    p.root.traverse((m: any) => {
      if (!m.isMesh || !m.geometry?.attributes?.position) return;
      const r = prepare(T, m, o.fit, 1.8);
      if (!r) return;
      p.meshes.push({ m, r });
      meshes++; full += r.full / 3; farT += r.far / 3;
      const set = () => { const g = m.geometry; if (p.isFar) g.setDrawRange(r.at, r.far); else g.setDrawRange(0, r.full); };
      const prevB = m.onBeforeRender, prevS = m.onBeforeShadow;
      m.onBeforeRender = function (...a: any[]) { set(); return prevB?.apply(this, a); };
      m.onBeforeShadow = function (...a: any[]) { set(); return prevS?.apply(this, a); };
    });
  } };
  if (!farBodiesOff()) { if (thinIsUp()) hook(); else void thinReady.then(() => { if (thinIsUp()) hook(); }); }
  return {
    update(c) {
      for (const p of people) { const [x, z] = p.where(); p.isFar = Math.hypot(x - c.x, z - c.z) > o.far; }
    },
    stats: () => ({ people: people.length, meshes, full: Math.round(full), far: Math.round(farT), farNow: people.filter((p) => p.isFar).length }),
  };
}
