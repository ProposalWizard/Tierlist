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
  /** His hair and the back of his head, looser than his face; `isFace`: which of his head's points are his face. */
  hair?: number; isFace?: (i: number) => boolean;
  /** His hands (and a cuff on them): a looser limit drew them out to a point. */ handBones?: ReadonlySet<number>; hand?: number;
  /** Seen from well away (a crowd): a hem or a cuff may be made simpler too. */ edges?: boolean;
  /** Start from this shorter list instead of all he has. */ of?: number[];
}
const FACE_TOP = 0.19, FACE_FROM = 0.03;
/** Which points of a head are the face: ahead of the neck's joint and under the hairline (measured where the body was bound to its bones). */
export function faceOf(m: any, perMetre: number): (i: number) => boolean {
  const P = m.geometry.attributes.position, k = (m.skeleton?.bones ?? []).findIndex((b: any) => /head$/i.test(b.name ?? "")), inv = k < 0 ? null : m.skeleton.boneInverses[k]; if (!inv) return () => true;
  const at = m.position.clone().setFromMatrixPosition(inv.clone().invert()).applyMatrix4(m.bindMatrix.clone().invert()), Y = FACE_TOP * perMetre, Z = FACE_FROM * perMetre;
  return (i) => P.getZ(i) - at.z > Z && P.getY(i) - at.y < Y;
}
/** The collar and the chest: the neck, the shoulders' roots and the upper back (this skeleton counts down: Spine is its top, Spine02 its foot). */
export function chestBonesOf(m: any): Set<number> { const out = new Set<number>(); (m.skeleton?.bones ?? []).forEach((b: any, i: number) => { if (/neck$|shoulder$|spine(01)?$/i.test(b.name ?? "")) out.add(i); }); return out; }
/** The head's bones of a skinned mesh: the bone called Head and everything that hangs off it (or another bone: his hands). */
export function headBonesOf(m: any, named = /head$/i): Set<number> {
  const out = new Set<number>();
  (m.skeleton?.bones ?? []).forEach((b: any, i: number) => { for (let q = b; q; q = q.parent) if (named.test(q.name ?? "")) { out.add(i); break; } });
  return out;
}
/** The short list of triangles for `from`..`from + n` of the index (all of it, unless told). Null: cannot, draw him whole. */
export function thinTriangles(g: any, o: ThinOpts, from = 0, n?: number): number[] | null {
  const P = g?.attributes?.position, ix = g?.index, B = g?.attributes?.skinIndex, W = g?.attributes?.skinWeight; if (!P || !up) return null;
  const list = o.of, count = list ? list.length : n ?? (ix ? ix.count : P.count), at = (k: number): number => (list ? list[k] : ix ? ix.getX(k) : k), pos = new Float32Array(P.count * 3), unit = o.perMetre ?? 1;
  for (let i = 0; i < P.count; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); }
  // where a point is: 0 his body, 1 his head (his face, when his hair has a limit of its own), 2 his collar and chest, 3 his hair, 4 his hands (by the bone that holds it most)
  const where = new Uint8Array(P.count);
  if (B && W) for (let i = 0; i < P.count; i++) { let c = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, c)) c = j; const b = B.getComponent(i, c); where[i] = o.headBones?.has(b) ? (o.hair && o.isFace && !o.isFace(i) ? 3 : 1) : o.chest && o.chestBones?.has(b) ? 2 : o.hand && o.handBones?.has(b) ? 4 : 0; }
  const limit = [o.off, o.head ?? o.off, o.chest ?? o.off, o.hair ?? o.off, o.hand ?? o.off], out: number[] = [], parts: number[][] = [[], [], [], [], []];
  for (let f = from; f + 2 < from + count; f += 3) {
    const a = at(f), b = at(f + 1), c = at(f + 2); if (o.hidden && o.hidden(a) && o.hidden(b) && o.hidden(c)) continue;
    if (o.keep && o.keep(a) && o.keep(b) && o.keep(c)) out.push(a, b, c); else parts[where[a] === where[b] && where[b] === where[c] ? where[a] : where[a] % 2 && where[b] % 2 && where[c] % 2 ? 1 : 0].push(a, b, c);
  }
  if (o.edges) {
    // in one piece, so no crack opens between his face and his hair: each part is only made bigger for the sum, by as much as
    // its own limit is finer (where two parts meet, a triangle is then stretched a long way and is left alone)
    for (let i = 0; i < P.count; i++) { const w = limit[0] / limit[where[i]]; pos[i * 3] *= w; pos[i * 3 + 1] *= w; pos[i * 3 + 2] *= w; }
    try { const less = M.simplify(new Uint32Array(parts.flat()), pos, 3, 0, (limit[0] * unit) / (M.getScale(pos, 3) || 1), [])[0]; for (let i = 0; i < less.length; i++) out.push(less[i]); return out; } catch { return null; }
  }
  try {
    const size = M.getScale(pos, 3) || 1; // (the error is asked for as a share of the whole mesh's size)
    parts.forEach((p, k) => { if (!p.length) return; const less = M.simplify(new Uint32Array(p), pos, 3, 0, (limit[k] * unit) / size, o.edges ? [] : ["LockBorder"])[0]; for (let i = 0; i < less.length; i++) out.push(less[i]); });
  } catch { return null; }
  return out;
}
