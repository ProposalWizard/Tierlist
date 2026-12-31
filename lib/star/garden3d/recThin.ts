/* eslint-disable @typescript-eslint/no-explicit-any */
import { chestBonesOf, faceOf, headBonesOf, thinIsUp, thinTriangles } from "../three3d/thinBody";
export { thinReady } from "../three3d/thinBody";

/**
 * THE GARDEN "LIKE THE REC": A LIGHTER MAN FOR THE MIDDLE DISTANCE. Somebody eight metres off is a hundred dots tall on
 * a phone and was drawn with twenty thousand triangles. Here he keeps his shape to within `off` metres (three3d/thinBody.ts
 * says how, and why it is no longer done by joining points in cubes). `whole`: his hair, his collar and chest, and his arms
 * below the elbow have limits of their own and he is done in one piece, hems and all (nothing is kept as it was): lighter
 * for the same look, because the triangles go to his face and to where one garment lies over another.
 */
export function thinSkin(T: any, mesh: any, off: number, keep?: (i: number) => boolean, hidden?: (i: number) => boolean, head = off, whole?: { hair: number; chest: number; hand: number }): any | null {
  const g = mesh.geometry; if (!g?.attributes.position || !g.attributes.skinIndex || !g.attributes.skinWeight || !g.index || !thinIsUp()) return null;
  // how big he is in his own units (a packed model is not in metres)
  const s = mesh.matrixWorld.getMaxScaleOnAxis() * (mesh.isSkinnedMesh ? mesh.bindMatrix.getMaxScaleOnAxis() / mesh.matrixWorld.getMaxScaleOnAxis() : 1) || 1;
  const o = new T.BufferGeometry(), out: number[] = [], opts = { off, head, perMetre: 1 / s, keep: whole ? undefined : keep, hidden, headBones: headBonesOf(mesh), ...(whole ? { ...whole, edges: true, isFace: faceOf(mesh, 1 / s), chestBones: chestBonesOf(mesh), handBones: headBonesOf(mesh, /forearm$/i) } : {}) }; for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.attributes[k]);
  for (const q of g.groups?.length ? g.groups : [{ start: 0, count: g.index.count, materialIndex: -1 }]) {
    const less = thinTriangles(g, opts, q.start, q.count); if (!less) return null;
    if (q.materialIndex >= 0) o.addGroup(out.length, less.length, q.materialIndex); for (const i of less) out.push(i);
  }
  o.setIndex(out); o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere; return o;
}

/**
 * His shadow from the lighter man: YOU are drawn whole, every triangle, always; only the second drawing of you, the one
 * the sun's shadow is made from (nobody sees more of it than its outline), uses the short list. Same points, same bones.
 */
export function thinShadow(T: any, mesh: any, off: number): boolean {
  const far = thinSkin(T, mesh, off); if (!far) return false; const thin = far.index; let full: any = null;
  mesh.onBeforeShadow = (_r: any, _o: any, _c: any, _s: any, g: any) => { full = g.index; g.setIndex(thin); };
  mesh.onAfterShadow = (_r: any, _o: any, _c: any, _s: any, g: any) => { if (full) g.setIndex(full); full = null; };
  return true;
}

/** What of his own clothes nobody can ever see: the top of his trousers, a hand's breadth and more up inside a hoodie. Nothing else changes. */
export function dropInside(T: any, g: any): any | null {
  const R = g.attributes.aRest, G = g.attributes.aGarment, ix = g.index; if (!R || !G || !ix) return null;
  const inside = (i: number) => Math.round(G.getX(i)) === 1 && R.getY(i) > 0.92, out: number[] = [];
  for (let f = 0; f < ix.count; f += 3) { const a = ix.getX(f), b = ix.getX(f + 1), c = ix.getX(f + 2); if (!(inside(a) && inside(b) && inside(c))) out.push(a, b, c); }
  if (g.groups?.length > 1) return null;
  // his hood is swept round the neck in rows of seven points and its last row was never joined to its first: a slit down it
  // that showed as a bright line on his back. The seam is sewn up here (the shared fix belongs in toon/clothes/build.ts addCollar)
  const B = g.attributes.aBand, pad: number[] = []; if (B) for (let i = 0; i < B.count; i++) if (Math.round(G.getX(i)) === 0 && Math.abs(B.getX(i) - 0.5) < 1e-4) pad.push(i);
  if (pad.length > 28 && pad.length % 7 === 0) {
    const a = pad.slice(-7), b = pad.slice(0, 7), P = g.attributes.position, d = (i: number, j: number) => Math.hypot(P.getX(i) - P.getX(j), P.getY(i) - P.getY(j), P.getZ(i) - P.getZ(j)), far = Math.max(...a.map((v, i) => d(v, b[i])));
    if (far > 1e-4 && far < 0.06) { for (let r = 0; r < 6; r++) out.push(a[r], b[r], a[r + 1], a[r + 1], b[r], b[r + 1]);
      // and both sides of the seam face the same way, the way their neighbours do (each end was lit as an edge)
      const N = g.attributes.normal, n2 = pad.length; for (let r = 0; r < 7; r++) { const from = [pad[n2 - 14 + r], pad[7 + r]], v = [0, 1, 2].map((c) => N.getComponent(from[0], c) + N.getComponent(from[1], c)), l = Math.hypot(v[0], v[1], v[2]) || 1; for (const i of [a[r], b[r]]) N.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); } N.needsUpdate = true; }
  }
  const o = new T.BufferGeometry(); for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.attributes[k]); o.setIndex(out); o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere; return o;
}

/** What of a man's clothes must stay as fine as it is, for thinSkin's `keep`: where one garment lies over another (joined up,
 *  one came through the other). In a hoodie that is its hem and the trouser ends, and the top of his trousers, which nobody
 *  can see, is left out (`hidden`). In anything else, a kit or a tee: every hem from the socks to the belt, nothing left out. */
export function layers(g: any, hoodie: boolean): { keep: (i: number) => boolean; hidden?: (i: number) => boolean } | null {
  const R = g.attributes.aRest, G = g.attributes.aGarment; if (!R || !G) return null;
  if (!hoodie) return { keep: (i) => { const y = R.getY(i); return y < 0.2 || (y > 0.38 && y < 0.68) || (y > 0.76 && y < 1.04); } };
  return {
    keep: (i) => { const y = R.getY(i), k = Math.round(G.getX(i)); return k === 0 ? y < 0.91 : k === 1 ? (y > 0.8 && y < 0.86) || y < 0.14 : false; },
    hidden: (i) => Math.round(G.getX(i)) === 1 && R.getY(i) > 0.845,
  };
}
