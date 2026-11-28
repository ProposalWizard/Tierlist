/**
 * ONE PARSE PER MODEL FILE PER SESSION (lag plan item D, 28 Nov 2026).
 *
 * Harry, 28 Nov: "we have to get really smart about how we are gonna stop lag."
 *
 * Before: every visit to a place parsed its models again (unpacked the meshes, decoded every
 * picture), even a place you had left a minute before: the garden's revisit took 5.8 to 8.0 s
 * (handbook, speed job B). The people already had a cache of their own (people3d.ts); the places'
 * own files did not.
 *
 * Now loadGltfCached (perf.ts) keeps the first parse of each file here, untouched, and hands every
 * caller a COPY: new objects, new geometries (the numbers copied, not re-decoded), new materials,
 * new textures that share the decoded picture, and new animation clips. A place may change its
 * copy in any way it likes (recolour a kit, move a mesh into its own scene, dispose it all when
 * you leave) and the next visit still starts from the same file as before. Same file, same picture.
 *
 * Memory: the kept parses are the decoded files on the CPU side (the graphics chip's copies are
 * still freed when you leave). They are capped per device (MODEL_CACHE_MB: a phone 48 MB, a
 * computer 160 MB) and the oldest-used goes first.
 *
 * OFF BY DEFAULT (measured 28 Nov 2026, scripts/perf3d/load.mjs revisit, same build, A/B):
 * garden ready 5.4 -> 4.0 s, then 4.4 -> 4.4 s on a second pair; casino 2.4 -> 2.3 s; house
 * 1.2 -> 1.1 s; shop 2.9 -> 3.1 s. All inside the 20% this machine moves run to run: a revisit's
 * time is building the place and its shaders, not unpacking files (the people, the biggest files,
 * already had their own cache). It holds memory a phone may need, so it is not on for players
 * until a phone shows a gain. On for one page: ?modelcache=1 (prewarm then also parses ahead).
 */
import type * as THREE from "three";
import { deviceKind, currentDeviceInfo } from "./quality";

export const MODEL_CACHE_MB = { phone: 48, desktop: 160 } as const;

interface Entry { gltf: unknown; bytes: number; used: number }
const kept = new Map<string, Entry>();
const parsing = new Map<string, Promise<unknown>>();
let clock = 0;
let skeletonUtils: Promise<typeof import("three/examples/jsm/utils/SkeletonUtils.js")> | null = null;
export const modelCacheStats = { hits: 0, misses: 0, evicted: 0, bytes: 0 };

/** The default when the page says nothing (off: see the measure above). */
export const MODEL_CACHE_DEFAULT = false;
export function modelCacheOn(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search).get("modelcache");
    return q === "1" ? true : q === "0" ? false : MODEL_CACHE_DEFAULT;
  } catch { return MODEL_CACHE_DEFAULT; }
}

let capOverride: number | null = null;
/** Tests: a cap in MB (null: the device's). */
export function setModelCacheCapForTest(mb: number | null) { capOverride = mb; }
/** The most kept parses may hold on this device, in bytes. */
export function capBytes(): number {
  if (capOverride !== null) return capOverride * 1024 * 1024;
  let phone = true;
  try { const k = deviceKind(currentDeviceInfo()); phone = k !== "desktop"; } catch { /* phone: the careful one */ }
  return (phone ? MODEL_CACHE_MB.phone : MODEL_CACHE_MB.desktop) * 1024 * 1024;
}

/** Roughly what a parse holds: its meshes' numbers and its pictures at 4 bytes a pixel. */
export function estimateBytes(g: { scene?: THREE.Object3D; animations?: THREE.AnimationClip[] }): number {
  let n = 0;
  const seen = new Set<unknown>();
  g.scene?.traverse((o) => {
    const m = o as THREE.Mesh;
    const geo = m.geometry as THREE.BufferGeometry | undefined;
    if (geo && !seen.has(geo)) {
      seen.add(geo);
      for (const a of Object.values(geo.attributes)) n += ((a as THREE.BufferAttribute).array as ArrayLike<number> & { byteLength?: number }).byteLength ?? 0;
      n += (geo.index?.array as { byteLength?: number } | undefined)?.byteLength ?? 0;
    }
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mt of mats) for (const v of Object.values(mt)) {
      const t = v as THREE.Texture | null;
      if (!t || !t.isTexture || seen.has(t.source)) continue;
      seen.add(t.source);
      const img = t.source?.data as { width?: number; height?: number; data?: { byteLength?: number } } | undefined;
      n += img?.data?.byteLength ?? (img?.width ?? 0) * (img?.height ?? 0) * 4;
    }
  });
  for (const c of g.animations ?? []) for (const t of c.tracks) n += t.times.byteLength + t.values.byteLength;
  return n;
}

function evict() {
  const cap = capBytes();
  let total = 0;
  kept.forEach((e) => { total += e.bytes; });
  while (total > cap && kept.size) {
    let oldest: string | null = null, at = Infinity;
    kept.forEach((e, k) => { if (e.used < at) { at = e.used; oldest = k; } });
    if (oldest === null) break;
    total -= kept.get(oldest)!.bytes;
    kept.delete(oldest);
    modelCacheStats.evicted++;
  }
  modelCacheStats.bytes = total;
}

/** A fresh copy of a kept parse: new objects, geometries, materials, textures (sharing the decoded picture) and clips. */
export async function copyGltf<G>(g: G): Promise<G> {
  skeletonUtils ??= import("three/examples/jsm/utils/SkeletonUtils.js");
  const SU = await skeletonUtils;
  const src = g as unknown as { scene: THREE.Object3D; scenes?: THREE.Object3D[]; animations?: THREE.AnimationClip[] };
  const scene = SU.clone(src.scene);
  const geos = new Map<unknown, THREE.BufferGeometry>(), mats = new Map<unknown, THREE.Material>(), texs = new Map<unknown, THREE.Texture>();
  const tex = (t: THREE.Texture) => { let c = texs.get(t); if (!c) { c = t.clone(); texs.set(t, c); } return c; };
  const mat = (m: THREE.Material) => {
    let c = mats.get(m);
    if (!c) {
      c = m.clone();
      const rec = c as unknown as Record<string, unknown>;
      for (const k of Object.keys(rec)) { const v = rec[k] as THREE.Texture | null; if (v && v.isTexture) rec[k] = tex(v); }
      mats.set(m, c);
    }
    return c;
  };
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) { let c = geos.get(m.geometry); if (!c) { c = m.geometry.clone(); geos.set(m.geometry, c); } m.geometry = c; }
    if (m.material) m.material = Array.isArray(m.material) ? m.material.map(mat) : mat(m.material);
  });
  return { ...(g as object), scene, scenes: [scene], animations: (src.animations ?? []).map((c) => c.clone()) } as G;
}

/**
 * The parse of `url`, kept for the session: the first call runs `parse`, every call gets its own copy.
 * Off (?modelcache=0, or no window): just `parse`, as before.
 */
export async function sharedParse<G>(url: string, parse: () => Promise<G>): Promise<G> {
  if (!modelCacheOn()) return parse();
  const e = kept.get(url);
  if (e) { e.used = ++clock; modelCacheStats.hits++; return copyGltf(e.gltf as G); }
  let p = parsing.get(url) as Promise<G> | undefined;
  if (!p) {
    modelCacheStats.misses++;
    p = parse().then((g) => {
      kept.set(url, { gltf: g, bytes: estimateBytes(g as never), used: ++clock });
      evict();
      return g;
    });
    parsing.set(url, p);
    p.then(() => parsing.delete(url), () => parsing.delete(url));
  }
  const g = await p;
  return copyGltf(g);
}

/** Is a parse of this file kept? (prewarm, tests) */
export const modelKept = (url: string) => kept.has(url) || parsing.has(url);
/** Forget every kept parse (a lost 3D context, the Test Area, tests). */
export function clearModelCache() { kept.clear(); parsing.clear(); modelCacheStats.bytes = 0; }
