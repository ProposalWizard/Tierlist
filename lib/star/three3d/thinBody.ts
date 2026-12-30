/* eslint-disable @typescript-eslint/no-explicit-any */
import { MeshoptSimplifier as M } from "./meshoptSimplifier";

/**
 * A LIGHTER MAN THAT IS STILL A MAN (30 Dec 2026). A person is 12,000 to 20,000 triangles and most of them are lost on a
 * phone when he stands some way off. Triangles go only where the shape stays within `off` metres of what it was (his head:
 * within `head`). The points, the bones, the clothes and the pictures are the ones he had: only the list of triangles is
 * new. Open edges (a hem, a cuff), and one garment against the next, stay where they were.
 *
 * Every lighter copy of a person is made here: the garden's (garden3d/recThin.ts), and the street's, the compound's, the
 * crowds', the karts' and the small men of a match (world3d/farBodies.ts). Both used to join every point in a cube of 4 to
 * 14 cm on to one: a nose, two eyes and a mouth fell on one point and the face came out torn. Never go back to that.
 */
export const thinReady: Promise<unknown> = M.supported ? M.ready.then(() => { up = true; }, () => null) : Promise.resolve();
let up = false;
/** It can be used now (it starts by itself in a few thousandths of a second; before that people are simply drawn whole). */
export const thinIsUp = (): boolean => up;

export interface ThinOpts {
  off: number; /** His head's own, finer. */ head?: number;
  /** His own units to a metre (a packed model is not in metres). */ perMetre?: number;
  /** Points whose triangles stay as they are. */ keep?: (i: number) => boolean;
  /** Triangles nobody can see: left out. */ hidden?: (i: number) => boolean;
  /** The bones of his head (the mesh's skeleton numbers). */ headBones?: ReadonlySet<number>;
  /** The bones of his collar and chest, and their own finer limit: there a shirt, a collar and a scarf lie millimetres apart,
   *  and a looser one let the lower come through the upper. */ chestBones?: ReadonlySet<number>; chest?: number;
}
/** The collar and the chest: the neck, the shoulders' roots and the upper back (this skeleton counts down: Spine is its top, Spine02 its foot). */
export function chestBonesOf(m: any): Set<number> { const out = new Set<number>(); (m.skeleton?.bones ?? []).forEach((b: any, i: number) => { if (/neck$|shoulder$|spine(01)?$/i.test(b.name ?? "")) out.add(i); }); return out; }
/** The head's bones of a skinned mesh: the bone called Head and everything that hangs off it. */
export function headBonesOf(m: any): Set<number> {
  const out = new Set<number>();
  (m.skeleton?.bones ?? []).forEach((b: any, i: number) => { for (let q = b; q; q = q.parent) if (/head$/i.test(q.name ?? "")) { out.add(i); break; } });
  return out;
}
/** The short list of triangles for `from`..`from + n` of the index (all of it, unless told). Null: cannot, draw him whole. */
export function thinTriangles(g: any, o: ThinOpts, from = 0, n?: number): number[] | null {
  const P = g?.attributes?.position, ix = g?.index, B = g?.attributes?.skinIndex, W = g?.attributes?.skinWeight; if (!P || !up) return null;
  const count = n ?? (ix ? ix.count : P.count), at = (k: number): number => (ix ? ix.getX(k) : k), pos = new Float32Array(P.count * 3), unit = o.perMetre ?? 1;
  for (let i = 0; i < P.count; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); }
  // where a point is: 0 his body, 1 his head, 2 his collar and chest (by the bone that holds it most)
  const where = new Uint8Array(P.count);
  if (B && W) for (let i = 0; i < P.count; i++) { let c = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, c)) c = j; const b = B.getComponent(i, c); where[i] = o.headBones?.has(b) ? 1 : o.chest && o.chestBones?.has(b) ? 2 : 0; }
  const limit = [o.off, o.head ?? o.off, o.chest ?? o.off], out: number[] = [], parts: number[][] = [[], [], []];
  for (let f = from; f + 2 < from + count; f += 3) {
    const a = at(f), b = at(f + 1), c = at(f + 2); if (o.hidden && o.hidden(a) && o.hidden(b) && o.hidden(c)) continue;
    if (o.keep && o.keep(a) && o.keep(b) && o.keep(c)) out.push(a, b, c); else parts[where[a] === where[b] && where[b] === where[c] ? where[a] : 0].push(a, b, c);
  }
  try {
    const size = M.getScale(pos, 3) || 1; // (the error is asked for as a share of the whole mesh's size)
    parts.forEach((p, k) => { if (!p.length) return; const less = M.simplify(new Uint32Array(p), pos, 3, 0, (limit[k] * unit) / size, ["LockBorder"])[0]; for (let i = 0; i < less.length; i++) out.push(less[i]); });
  } catch { return null; }
  return out;
}
