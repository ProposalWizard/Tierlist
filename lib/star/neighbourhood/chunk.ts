/**
 * A NEIGHBOURHOOD CHUNK (28 Nov 2026): one real English place, baked offline from OpenStreetMap by
 * tools/neighbourhood/bake.py into public/star/neighbourhood/<id>.json. Pure data, no three.js.
 *
 * Coordinates are whole decimetres in the chunk's own frame: the chunk's ANCHOR road (its straightest
 * long stretch) starts at (0, 0) and runs along +z. x is to the left of a driver heading +z (the
 * drive's convention, ../drive3d/route.ts). Data © OpenStreetMap contributors (ODbL 1.0).
 */

/** Building use (bake.py USE_*): what the ground floor looks like, how tall, what roof. */
export const USE = { house: 0, shop: 1, flats: 2, shed: 3, church: 4, farm: 5, big: 6 } as const;
export const ROOF = { gable: 0, hip: 1, flat: 2 } as const;

export interface ChunkFile {
  v: 1;
  id: string;
  kind: "suburb" | "town" | "rural";
  credit: string;
  /** dm; 0 = no anchor (the countryside: the box's middle). */
  anchorLen: number;
  /** [name, width dm, pavement dm] by index. */
  roadKinds: [string, number, number][];
  areaKinds: string[];
  barrierKinds: string[];
  /** [kind, x0, z0, x1, z1, …] */
  roads: number[][];
  /** Indices into roads: the anchor way's pieces (the world lays its own road on that line). */
  anchorRoads: number[];
  /** [use, levels, roof, ridge° (0-179, in the chunk frame), tint, x0, z0, …] (one winding) */
  bldg: number[][];
  /** [kind, x0, z0, …] (a ring, not closed) */
  areas: number[][];
  /** [kind, x0, z0, …] (a line) */
  barriers: number[][];
  /** x, z, pine (0/1) … */
  trees: number[];
  /** x, z … */
  lamps: number[];
  /** [minX, minZ, maxX, maxZ] dm */
  bounds: [number, number, number, number];
}

export const CHUNK_URL = (id: string) => `/star/neighbourhood/${id}.json`;
/** Budget per chunk file (bytes, as stored). tests/star/neighbourhood.mts checks every file. */
export const CHUNK_MAX_BYTES = 150 * 1024;

export function chunkOk(c: unknown): c is ChunkFile {
  const x = c as ChunkFile;
  return !!x && x.v === 1 && Array.isArray(x.roads) && Array.isArray(x.bldg) && Array.isArray(x.trees) && Array.isArray(x.bounds);
}

/** Fetch a chunk (the browser caches it: the files are versioned by the asset hash like every /star file). */
export async function fetchChunk(id: string): Promise<ChunkFile> {
  const { installAssetVersions, versionedUrl } = await import("../three3d/assetUrl");
  await installAssetVersions();
  const r = await fetch(versionedUrl(CHUNK_URL(id)));
  if (!r.ok) throw new Error(`neighbourhood chunk ${id}: ${r.status}`);
  const c = await r.json();
  if (!chunkOk(c)) throw new Error(`neighbourhood chunk ${id}: bad file`);
  return c;
}
