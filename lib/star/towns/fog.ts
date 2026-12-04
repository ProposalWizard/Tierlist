/**
 * FOG OF WAR ON THE MAP (towns, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Towns").
 *
 * Harry, 3 Dec: a new town is "greyed till you drive past". The map opens with your new house and your new
 * training ground marked; the rest of the streets and places are grey until you have driven, walked or biked
 * past them (within about 60 m).
 *
 * HOW IT IS KEPT. Every town's map lies in one fixed box (the drive's own road is the same in every town; the
 * streets round it are cut to at most 170 m from it: lib/star/neighbourhood/worldMap.ts REACH). The box is cut into
 * 16 m squares, and one bit per square says "you have been near here". A road piece is seen when its square is.
 * That is 30 × 48 = 1,440 bits, 240 letters in the save per town. The squares sit on the world, not on the road
 * list, so the same streets stay seen on every phone (Low quality cuts the street list shorter than High).
 *
 * Places: your house and the training ground are known from day one; a place a story put on the map is known
 * (the story told you where); every other place is a grey "?" until you pass within REVEAL_M of its bay.
 *
 * Pure: no three.js, no React, no DOM.
 */

/** The fixed box (m): every built town's streets fit in it with room to spare (measured: x −170…190, z −170…440). */
export const FOG_X0 = -240, FOG_Z0 = -240;
export const FOG_CELL = 16;
export const FOG_COLS = 30, FOG_ROWS = 48;
export const FOG_BITS = FOG_COLS * FOG_ROWS;
/** You see this far round you as you pass (m). */
export const REVEAL_M = 60;
/** Known from day one. */
export const ALWAYS_KNOWN = ["home", "compound"];

/** What the save keeps for one town: `b` the seen squares (base64 bits), `p` the places you have found. */
export interface FogRec { b: string; p?: string[] }

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function encodeBits(bits: Uint8Array): string {
  // trailing zero bytes are left off (a new town is a short string)
  let n = bits.length; while (n > 0 && bits[n - 1] === 0) n--;
  let s = "";
  for (let i = 0; i < n; i += 3) {
    const a = bits[i], b = i + 1 < n ? bits[i + 1] : 0, c = i + 2 < n ? bits[i + 2] : 0;
    s += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + B64[((b & 15) << 2) | (c >> 6)] + B64[c & 63];
  }
  return s;
}

export function decodeBits(s: string | undefined, bytes: number): Uint8Array {
  const out = new Uint8Array(bytes);
  if (!s) return out;
  let o = 0;
  for (let i = 0; i + 4 <= s.length && o < bytes; i += 4) {
    const v = [0, 1, 2, 3].map((k) => Math.max(0, B64.indexOf(s[i + k] ?? "A")));
    const a = (v[0] << 2) | (v[1] >> 4), b = ((v[1] & 15) << 4) | (v[2] >> 2), c = ((v[2] & 3) << 6) | v[3];
    if (o < bytes) out[o++] = a; if (o < bytes) out[o++] = b; if (o < bytes) out[o++] = c;
  }
  return out;
}

/** The square a point is in, or −1 outside the box. */
export function cellOf(x: number, z: number): number {
  const c = Math.floor((x - FOG_X0) / FOG_CELL), r = Math.floor((z - FOG_Z0) / FOG_CELL);
  return c < 0 || r < 0 || c >= FOG_COLS || r >= FOG_ROWS ? -1 : r * FOG_COLS + c;
}
/** A square's middle (m). */
export function cellMid(i: number): [number, number] {
  return [FOG_X0 + ((i % FOG_COLS) + 0.5) * FOG_CELL, FOG_Z0 + (Math.floor(i / FOG_COLS) + 0.5) * FOG_CELL];
}

export interface Fog {
  /** Has this point been seen? */
  seen: (x: number, z: number) => boolean;
  /** Is this square seen? */
  cell: (i: number) => boolean;
  /** You are here: every square within REVEAL_M is seen. Returns the squares new this time (for the reveal). */
  reveal: (x: number, z: number) => number[];
  /** Is this place known (its name and picture), or still a "?" */
  known: (id: string) => boolean;
  /** A place is found (you passed it, or a story told you). True if it is new. */
  find: (id: string) => boolean;
  /** Every seen square. */
  cells: () => number[];
  /** How many squares are seen (for the tests and the Towns list). */
  count: () => number;
  /** What the save keeps. */
  rec: () => FogRec;
  /** Changed since the last rec(). */
  dirty: () => boolean;
}

/** The fog of one town, from what the save kept (nothing = a town you have not been round yet). */
export function makeFog(rec?: FogRec | null): Fog {
  const bytes = Math.ceil(FOG_BITS / 8);
  const bits = decodeBits(rec?.b, bytes);
  const found = new Set<string>(rec?.p ?? []);
  let changed = false;
  const has = (i: number) => i >= 0 && (bits[i >> 3] & (1 << (i & 7))) !== 0;
  const set = (i: number) => { bits[i >> 3] |= 1 << (i & 7); };
  const R = REVEAL_M + FOG_CELL * 0.5;
  return {
    seen: (x, z) => has(cellOf(x, z)),
    cell: has,
    reveal: (x, z) => {
      const out: number[] = [];
      const c0 = Math.floor((x - R - FOG_X0) / FOG_CELL), c1 = Math.floor((x + R - FOG_X0) / FOG_CELL);
      const r0 = Math.floor((z - R - FOG_Z0) / FOG_CELL), r1 = Math.floor((z + R - FOG_Z0) / FOG_CELL);
      for (let r = Math.max(0, r0); r <= Math.min(FOG_ROWS - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(FOG_COLS - 1, c1); c++) {
        const i = r * FOG_COLS + c;
        if (has(i)) continue;
        const [mx, mz] = cellMid(i);
        if (Math.hypot(mx - x, mz - z) <= R) { set(i); out.push(i); }
      }
      if (out.length) changed = true;
      return out;
    },
    known: (id) => ALWAYS_KNOWN.includes(id) || found.has(id),
    find: (id) => { if (ALWAYS_KNOWN.includes(id) || found.has(id)) return false; found.add(id); changed = true; return true; },
    cells: () => { const out: number[] = []; for (let i = 0; i < FOG_BITS; i++) if (has(i)) out.push(i); return out; },
    count: () => { let n = 0; for (let i = 0; i < FOG_BITS; i++) if (has(i)) n++; return n; },
    rec: () => { changed = false; const p = Array.from(found).sort(); return { b: encodeBits(bits), ...(p.length ? { p } : {}) }; },
    dirty: () => changed,
  };
}

/** A place on the map that a story put there (or wants you at) is known: the story told you where it is. */
export function toldByStory(p: { temp?: unknown; wanted?: boolean; fresh?: boolean }): boolean {
  return !!(p.temp || p.wanted || p.fresh);
}
