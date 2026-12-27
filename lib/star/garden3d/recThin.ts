/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC": A LIGHTER MAN FOR THE MIDDLE DISTANCE. Somebody eight metres off is a hundred dots tall on
 * a phone and was drawn with twenty thousand triangles. This joins the points that sit in one small cube of him on to
 * one of them, so the triangles between them go. Same body, same size, same clothes, bones and pictures (the points are
 * shared, only the list of triangles is new), and seams in the picture stay where they were.
 */
export function thinSkin(T: any, mesh: any, cube: number, keep?: (i: number) => boolean, hidden?: (i: number) => boolean): any | null {
  const g = mesh.geometry, P = g?.attributes.position, B = g?.attributes.skinIndex, W = g?.attributes.skinWeight, U = g?.attributes.uv, ix = g?.index;
  if (!P || !B || !W || !ix) return null;
  // how big he is in his own units (a packed model is not in metres)
  const s = mesh.matrixWorld.getMaxScaleOnAxis() * (mesh.isSkinnedMesh ? mesh.bindMatrix.getMaxScaleOnAxis() / mesh.matrixWorld.getMaxScaleOnAxis() : 1), step = cube / (s || 1);
  const at = new Map<string, number>(), twins: number[][] = [], point = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; let q = at.get(k);
    if (q === undefined) { q = twins.length; at.set(k, q); twins.push([]); } twins[q].push(i); point[i] = q;
  }
  // the open edges (a hem, a cuff) keep far more of their points: joined, a shirt's hem went ragged over his belt
  const uses = new Map<number, number>(), N = twins.length, hem = new Uint8Array(N), edge = (a: number, b: number) => { const k = a < b ? a * N + b : b * N + a; uses.set(k, (uses.get(k) ?? 0) + 1); };
  for (let f = 0; f < ix.count; f += 3) { const a = point[ix.getX(f)], b = point[ix.getX(f + 1)], c = point[ix.getX(f + 2)]; edge(a, b); edge(b, c); edge(c, a); }
  uses.forEach((n, k) => { if (n === 1) { hem[Math.floor(k / N)] = 1; hem[k % N] = 1; } });
  const cells = new Map<string, number[]>();
  twins.forEach((t, q) => {
    const i = t[0]; if (keep?.(i)) { cells.set(`k${q}`, [q]); return; } let bone = 0, best = -1; for (let j = 0; j < 4; j++) { const w = W.getComponent(i, j); if (w > best) { best = w; bone = B.getComponent(i, j); } }
    const q0 = hem[q] ? step * 0.55 : step, k = `${hem[q]}|${bone}|${Math.floor(P.getX(i) / q0)}|${Math.floor(P.getY(i) / q0)}|${Math.floor(P.getZ(i) / q0)}`; const c = cells.get(k); if (c) c.push(q); else cells.set(k, [q]);
  });
  const to = new Int32Array(twins.length);
  for (const c of Array.from(cells.values())) {
    let x = 0, y = 0, z = 0; for (const q of c) { const i = twins[q][0]; x += P.getX(i); y += P.getY(i); z += P.getZ(i); } x /= c.length; y /= c.length; z /= c.length;
    let pick = c[0], d0 = Infinity; for (const q of c) { const i = twins[q][0], d = (P.getX(i) - x) ** 2 + (P.getY(i) - y) ** 2 + (P.getZ(i) - z) ** 2; if (d < d0) { d0 = d; pick = q; } }
    for (const q of c) to[q] = pick;
  }
  const vert = (i: number) => {
    const t = twins[to[point[i]]]; if (t.length === 1 || !U) return t[0];
    let pick = t[0], d0 = Infinity; for (const k of t) { const d = (U.getX(k) - U.getX(i)) ** 2 + (U.getY(k) - U.getY(i)) ** 2; if (d < d0) { d0 = d; pick = k; } } return pick;
  };
  const build = (from: number, n: number, out: number[]) => { for (let f = from; f < from + n; f += 3) { const a = ix.getX(f), b = ix.getX(f + 1), c = ix.getX(f + 2); if (hidden && hidden(a) && hidden(b) && hidden(c)) continue; const A = to[point[a]], Bq = to[point[b]], C = to[point[c]]; if (A !== Bq && Bq !== C && A !== C) out.push(vert(a), vert(b), vert(c)); } };
  const o = new T.BufferGeometry(), out: number[] = []; for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.attributes[k]);
  if (g.groups?.length) for (const q of g.groups) { const was = out.length; build(q.start, q.count, out); o.addGroup(was, out.length - was, q.materialIndex); } else build(0, ix.count, out);
  o.setIndex(out); o.boundingBox = g.boundingBox; o.boundingSphere = g.boundingSphere; return o;
}

/**
 * His shadow from the lighter man: YOU are drawn whole, every triangle, always; only the second drawing of you, the one
 * the sun's shadow is made from (nobody sees more of it than its outline), uses the short list. Same points, same bones.
 */
export function thinShadow(T: any, mesh: any, cube: number): boolean {
  const far = thinSkin(T, mesh, cube); if (!far) return false; const thin = far.index; let full: any = null;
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
