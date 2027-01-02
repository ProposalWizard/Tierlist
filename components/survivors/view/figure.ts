/**
 * The footballers, shaped from cross-sections like a turned and carved figure: broad shoulders, big boots, big hands, so each reads from high up.
 * One body at two levels of detail (the crowd, and you), with the joints the shader bends (men.ts). Metres; he faces +z, 2.7 tall.
 */
import * as THREE from "three";
export enum Part { Body, LegL, LegR, ArmL, ArmR, Head }
export enum Cloth { Shirt, Shorts, Skin, Hair, Sock, Boot, Hand, Eye, Sleeve }
/** where things bend: hip, knee, shoulder, elbow, neck */
export const JOINT = { hip: 1.08, knee: 0.63, shoulder: 1.9, elbow: 1.45, neck: 2.06, hipX: 0.2, armX: 0.47 };
type Ring = [at: number, rx: number, rz: number, x?: number, z?: number];
export class Carve {
  p: number[] = []; n: number[] = []; a: number[] = []; i: number[] = [];
  /** A skin stretched over rings. `sq` 2 is round, more is boxier. Along y, or along z (then rx is across and rz is up). */
  loft(part: Part, cloth: Cloth, rings: Ring[], sides: number, sq = 2, along: "y" | "z" = "y", ao = 1, arc?: [number, number]) {
    const g = new THREE.BufferGeometry(), P: number[] = [], I: number[] = [], S = arc ? sides + 1 : sides, up = along === "y";
    for (const [at, rx, rz, x = 0, z = 0] of rings) for (let s = 0; s < S; s++) { const t = arc ? arc[0] + ((arc[1] - arc[0]) * s) / sides : (s / sides) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), k = Math.pow(Math.pow(Math.abs(c), sq) + Math.pow(Math.abs(q), sq), -1 / sq), u = c * k * rx + x, v = q * k * rz + z; if (up) P.push(u, at, v); else P.push(u, v, at); }
    const m = rings.length; for (let r = 0; r < m - 1; r++) for (let s = 0; s < (arc ? sides : sides); s++) { const a = r * S + s, b = r * S + ((s + 1) % S), c = a + S, d = b + S; if (up) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
    if (!arc) for (const e of [0, m - 1]) { const o = P.length / 3, r = rings[e]; if (up) P.push(r[3] ?? 0, r[0], r[4] ?? 0); else P.push(r[3] ?? 0, r[4] ?? 0, r[0]); for (let s = 0; s < sides; s++) { const a = e * S + s, b = e * S + ((s + 1) % S); if ((e === 0) === up) I.push(o, a, b); else I.push(o, b, a); } }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return this.take(g, part, cloth, ao);
  }
  take(g: THREE.BufferGeometry, part: Part, cloth: Cloth, ao = 1) { const base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.a.push(part, cloth, ao); } if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i); g.dispose(); return this; }
  blob(part: Part, cloth: Cloth, x: number, y: number, z: number, rx: number, ry: number, rz: number, w = 8, h = 6, rot?: [number, number, number]) { const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry, rz); if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); } g.translate(x, y, z); return this.take(g, part, cloth); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("aWhat", new THREE.Float32BufferAttribute(this.a, 3)); g.setIndex(this.i); return g; }
}
/** `fine`: how many sides. `cut`: a haircut, or none for the crowd's plain one. */
export function figure(fine: boolean, cut = -1): THREE.BufferGeometry {
  const c = new Carve(), A = fine ? 16 : 8, B = fine ? 12 : 6, C = fine ? 10 : 5, S = Cloth, J = JOINT;
  // shirt, hanging loose over the shorts; then the shoulders and collar
  c.loft(Part.Body, S.Shirt, fine ? [[1.03, 0.385, 0.285], [1.12, 0.375, 0.275], [1.32, 0.345, 0.25], [1.52, 0.4, 0.275], [1.7, 0.455, 0.295], [1.84, 0.475, 0.275], [1.95, 0.42, 0.225], [2.02, 0.26, 0.18], [2.07, 0.17, 0.155]] : [[1.03, 0.385, 0.285], [1.3, 0.345, 0.25], [1.62, 0.44, 0.295], [1.86, 0.475, 0.27], [2.0, 0.29, 0.19], [2.07, 0.16, 0.15]], A, 2.7);
  c.loft(Part.Body, S.Shorts, [[0.965, 0.25, 0.2], [1.0, 0.345, 0.255], [1.08, 0.35, 0.26]], A, 2.7, "y", 0.72);
  for (const e of [-1, 1]) {
    const L = e < 0 ? Part.LegL : Part.LegR, R = e < 0 ? Part.ArmL : Part.ArmR, x = e * J.hipX, k = e * J.armX;
    c.loft(L, S.Shorts, fine ? [[0.72, 0.205, 0.235, x * 1.06], [0.86, 0.195, 0.225, x], [1.06, 0.17, 0.205, x * 0.9]] : [[0.72, 0.205, 0.235, x * 1.06], [1.06, 0.17, 0.2, x * 0.9]], B, 2.3, "y", 0.85);
    c.loft(L, S.Skin, [[0.54, 0.105, 0.12, x], [0.66, 0.115, 0.13, x], [0.8, 0.14, 0.155, x]], B, 2, "y", 0.72);
    c.loft(L, S.Sock, fine ? [[0.14, 0.085, 0.095, x, -0.03], [0.26, 0.088, 0.1, x, -0.03], [0.4, 0.122, 0.142, x, -0.025], [0.52, 0.128, 0.138, x, 0], [0.585, 0.122, 0.13, x, 0]] : [[0.14, 0.09, 0.1, x, -0.03], [0.42, 0.128, 0.145, x, -0.02], [0.585, 0.124, 0.132, x, 0]], B, 2, "y", 0.92);
    c.loft(L, S.Boot, fine ? [[-0.19, 0.075, 0.075, x, 0.105], [-0.14, 0.108, 0.115, x, 0.115], [0, 0.112, 0.115, x, 0.12], [0.14, 0.125, 0.09, x, 0.095], [0.27, 0.112, 0.07, x, 0.075], [0.34, 0.06, 0.045, x, 0.06]] : [[-0.18, 0.09, 0.1, x, 0.105], [0.02, 0.115, 0.115, x, 0.12], [0.24, 0.115, 0.075, x, 0.08], [0.34, 0.05, 0.04, x, 0.06]], B, 2.4, "z", 0.8);
    c.loft(R, S.Shirt, fine ? [[1.52, 0.135, 0.15, k * 1.17], [1.64, 0.14, 0.155, k * 1.12], [1.82, 0.142, 0.16, k * 1.02], [1.94, 0.1, 0.12, k * 0.9]] : [[1.52, 0.138, 0.155, k * 1.17], [1.8, 0.145, 0.16, k * 1.03], [1.95, 0.09, 0.11, k * 0.88]], B, 2, "y", 0.95);
    c.loft(R, S.Sleeve, fine ? [[1.12, 0.066, 0.074, k * 1.3, 0.02], [1.28, 0.09, 0.098, k * 1.28], [1.45, 0.086, 0.094, k * 1.22], [1.58, 0.1, 0.108, k * 1.15]] : [[1.12, 0.07, 0.078, k * 1.3, 0.02], [1.32, 0.092, 0.1, k * 1.26], [1.58, 0.1, 0.108, k * 1.15]], C, 2, "y", 0.85);
    if (fine) { c.loft(R, S.Hand, [[0.9, 0.045, 0.06, k * 1.32, 0.05], [0.97, 0.07, 0.1, k * 1.32, 0.045], [1.06, 0.075, 0.105, k * 1.31, 0.03], [1.14, 0.06, 0.07, k * 1.3, 0.02]], B, 2.4, "y", 0.95); c.blob(R, S.Hand, k * 1.24, 1.04, 0.12, 0.035, 0.07, 0.035, 6, 5); } else c.blob(R, S.Hand, k * 1.31, 1.03, 0.04, 0.085, 0.13, 0.11, 5, 4);
  }
  // the head: jaw, cheeks, brow, crown
  c.loft(Part.Head, S.Skin, fine ? [[1.98, 0.125, 0.125, 0, -0.01], [2.12, 0.125, 0.13, 0, -0.01], [2.15, 0.16, 0.19, 0, 0.035], [2.23, 0.215, 0.235, 0, 0.03], [2.36, 0.245, 0.262, 0, 0.012], [2.5, 0.25, 0.268, 0, 0], [2.62, 0.21, 0.23, 0, -0.01], [2.7, 0.12, 0.13, 0, -0.01]] : [[2.0, 0.12, 0.12], [2.14, 0.15, 0.17, 0, 0.03], [2.3, 0.235, 0.25, 0, 0.02], [2.5, 0.245, 0.262], [2.66, 0.15, 0.17]], A, 2.15);
  c.blob(Part.Head, S.Skin, 0, 2.335, 0.275, 0.042, 0.055, 0.05, 6, 5); for (const e of [-1, 1]) c.blob(Part.Head, S.Skin, e * 0.25, 2.36, -0.01, 0.03, 0.065, 0.045, 5, 4);
  if (fine) for (const e of [-1, 1]) { c.blob(Part.Head, S.Eye, e * 0.095, 2.405, 0.246, 0.03, 0.037, 0.02, 8, 6); c.blob(Part.Head, S.Hair, e * 0.1, 2.475, 0.248, 0.056, 0.014, 0.024, 8, 5, [0, 0, -e * 0.12]); }
  if (fine) c.blob(Part.Head, S.Eye, 0, 2.225, 0.247, 0.052, 0.011, 0.018, 8, 4);
  hair(c, fine, cut); return c.done();
}
function hair(c: Carve, fine: boolean, cut: number) {
  const H = Cloth.Hair, P = Part.Head, n = fine ? 16 : 8;
  /** a cap that comes down at the back and sides and stops at the hairline */
  const cap = (lift: number, back: number, front = 2.53) => { const g = new THREE.SphereGeometry(1, n, fine ? 10 : 5, 0, Math.PI * 2, 0, Math.PI * 0.62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = Math.max(0, z), low = y < 0.35 ? (0.35 - y) : 0; let Y = 2.46 + y * (0.27 + lift) - (1 - f) * low * back; if (z > 0.15 && Y < front) Y = front + (z > 0.6 ? 0 : -0.06 * (1 - z)); p.setXYZ(i, x * (0.272 + lift * 0.3), Y, z * (0.285 + lift * 0.25) - 0.018); } g.computeVertexNormals(); c.take(g, P, H, 1); };
  if (cut === 0) { cap(0.05, 0.12); for (let i = 0; i < 5; i++) c.blob(P, H, -0.16 + i * 0.08, 2.73 + Math.sin(i * 1.4) * 0.025, 0.12 - Math.abs(i - 2) * 0.02, 0.07, 0.065, 0.13, 8, 6, [-0.35, 0.25 - i * 0.1, 0.12]); }
  else if (cut === 1) { cap(0.05, 0.2); c.loft(P, H, [[-0.62, 0.02, 0.03, 0, 2.02], [-0.55, 0.065, 0.075, 0, 2.12], [-0.45, 0.09, 0.1, 0, 2.3], [-0.36, 0.075, 0.08, 0, 2.47], [-0.26, 0.05, 0.05, 0, 2.55]], 10, 2, "z"); c.blob(P, Cloth.Sock, 0, 2.54, -0.31, 0.062, 0.062, 0.035, 8, 6); }
  else if (cut === 2) { cap(0.03, 0.1, 2.56); for (const e of [-1, 1]) c.blob(P, H, e * 0.215, 2.24, 0.06, 0.05, 0.11, 0.14, 8, 6); c.blob(P, H, 0, 2.15, 0.2, 0.15, 0.085, 0.085, 10, 6); }
  else if (cut === 3) { c.blob(P, H, 0, 2.145, 0.2, 0.17, 0.1, 0.09, 10, 6); for (const e of [-1, 1]) c.blob(P, H, e * 0.2, 2.2, 0.09, 0.055, 0.09, 0.13, 8, 6); }
  else if (cut === 4) { cap(0.02, 0.06, 2.55); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i); c.blob(P, H, Math.cos(a) * r * 1.2, 2.74 + (i % 3) * 0.022, Math.sin(a) * r * 1.3 - 0.01, 0.075, 0.08, 0.075, 7, 5); } }
  else if (cut === 5) { cap(0.05, 0.16); for (const e of [-1, 1]) { c.blob(P, H, e * 0.33, 2.5, -0.06, 0.12, 0.13, 0.12, 9, 7); c.blob(P, H, e * 0.4, 2.34, -0.08, 0.075, 0.14, 0.075, 8, 6); c.blob(P, Cloth.Sock, e * 0.275, 2.49, -0.05, 0.035, 0.06, 0.06, 7, 5); } }
  else if (cut === 6) { c.loft(P, Cloth.Shorts, [[2.5, 0.285, 0.3, 0, -0.01], [2.6, 0.28, 0.295, 0, -0.015], [2.72, 0.21, 0.22, 0, -0.02], [2.77, 0.08, 0.09, 0, -0.02]], 14, 2.1); c.blob(P, Cloth.Shorts, 0, 2.515, 0.29, 0.22, 0.025, 0.17, 10, 5, [0.14, 0, 0]); for (const e of [-1, 1]) c.blob(P, H, e * 0.235, 2.36, -0.02, 0.045, 0.14, 0.13, 7, 5); c.blob(P, H, 0, 2.245, 0.265, 0.12, 0.035, 0.04, 9, 5); }
  else if (cut === 7) { cap(0.05, 0.1, 2.56); for (let i = 0; i < 13; i++) { const a = -2.5 + (i / 12) * 5 - Math.PI / 2, r = 0.285; c.blob(P, H, Math.cos(a) * r, 2.3, Math.sin(a) * r - 0.02, 0.045, 0.24, 0.045, 6, 5); } for (let i = 0; i < 6; i++) { const a = i * 1.05; c.blob(P, H, Math.cos(a) * 0.1, 2.78, Math.sin(a) * 0.1 - 0.04, 0.06, 0.1, 0.06, 6, 5); } }
  else if (cut === 8) { const S = Cloth.Sock; c.loft(P, S, [[2.47, 0.285, 0.3, 0, -0.01], [2.56, 0.295, 0.31, 0, -0.01], [2.57, 0.27, 0.285, 0, -0.01], [2.72, 0.2, 0.21, 0, -0.01], [2.79, 0.07, 0.08, 0, -0.01]], n, 2); c.blob(P, S, 0, 2.86, -0.01, 0.105, 0.105, 0.105, 7, 5); }
  else if (cut === 9) { cap(0.02, 0.1); c.loft(P, Cloth.Shorts, [[2.51, 0.28, 0.295, 0, -0.01], [2.66, 0.235, 0.25, 0, -0.01], [2.74, 0.1, 0.11, 0, -0.01]], n, 2.1); c.blob(P, Cloth.Shorts, 0, 2.53, 0.3, 0.19, 0.03, 0.17, 7, 4, [0.16, 0, 0]); }
  else cap(0.035, 0.12);
}

/** Somebody in a bear suit: one round head bigger than the rest of him. Same joints, so he runs and falls like anybody else. */
export function bear(fine: boolean): THREE.BufferGeometry {
  const c = new Carve(), F = Cloth.Sleeve, W = Cloth.Sock, E = Cloth.Eye, A = fine ? 20 : 11, B = fine ? 12 : 7, h = fine ? 14 : 8, H = Part.Head;
  c.loft(Part.Body, F, [[0.86, 0.3, 0.28], [1, 0.46, 0.43], [1.25, 0.54, 0.5], [1.5, 0.52, 0.47], [1.75, 0.42, 0.38], [1.95, 0.27, 0.26]], A, 2.1); c.blob(Part.Body, W, 0, 1.3, 0.24, 0.37, 0.4, 0.3, A, h); c.blob(Part.Body, F, 0, 1.02, -0.48, 0.14, 0.14, 0.14, 8, 6);
  c.loft(Part.Body, Cloth.Shorts, [[1.8, 0.37, 0.35], [1.88, 0.43, 0.41], [1.98, 0.38, 0.36]], A, 2); c.blob(Part.Body, Cloth.Shorts, 0.18, 1.62, 0.44, 0.09, 0.25, 0.05, 7, 6, [0, 0, 0.14]);
  for (const e of [-1, 1]) { const L = e < 0 ? Part.LegL : Part.LegR, R = e < 0 ? Part.ArmL : Part.ArmR, x = e * 0.25, k = e * 0.5; c.loft(L, F, [[0.12, 0.17, 0.18, x], [0.45, 0.19, 0.2, x], [0.95, 0.2, 0.22, x * 0.9]], B); c.blob(L, Cloth.Boot, x, 0.13, 0.12, 0.2, 0.15, 0.32, B, 6); c.loft(R, F, [[1.02, 0.1, 0.1, k * 1.28, 0.02], [1.2, 0.15, 0.16, k * 1.24], [1.6, 0.15, 0.16, k * 1.08], [1.86, 0.1, 0.12, k * 0.85]], B); c.blob(R, Cloth.Hand, k * 1.3, 0.98, 0.04, 0.15, 0.16, 0.15, B, 6); }
  c.blob(H, F, 0, 2.5, 0, 0.62, 0.56, 0.56, A, h); c.blob(H, W, 0, 2.36, 0.44, 0.27, 0.21, 0.22, A, h); c.blob(H, E, 0, 2.45, 0.65, 0.09, 0.065, 0.06, 8, 6); for (const e of [-1, 1]) { c.blob(H, F, e * 0.46, 2.95, -0.02, 0.2, 0.2, 0.12, B, 6); c.blob(H, W, e * 0.46, 2.94, 0.07, 0.12, 0.12, 0.08, 8, 6); c.blob(H, E, e * 0.23, 2.62, 0.49, 0.065, 0.085, 0.05, 8, 6); } c.blob(H, E, 0, 2.28, 0.63, 0.11, 0.022, 0.04, 8, 5);
  return c.done();
}
