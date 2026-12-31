/** Boxes, tubes and flat pieces that wear the club's own material (components/club/view/skin.ts): soft edges, darker at the foot. Sizes in metres; U turns them into the club's units. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
/** one metre in the club's units: the club's people are drawn 1.6 times over */
export const U = 1.6;
export const SKIN = { paint: 0, brick: 1, plank: 2, tin: 3, tile: 4, slate: 5, stone: 6, paving: 7, tar: 8, lawn: 9, wild: 10, soil: 11, felt: 12, seats: 13, cloth: 14 } as const;
export type Skin = keyof typeof SKIN;
const SIZE: Record<Skin, number> = { paint: 4, brick: 2.8, plank: 2.2, tin: 2.4, tile: 2.4, slate: 2.4, stone: 5, paving: 3.4, tar: 7, lawn: 4, wild: 4, soil: 4, felt: 4, seats: 4, cloth: 1.2 };
export interface Wear { skin?: Skin; ry?: number; rx?: number; rz?: number; round?: number; glow?: number; gloss?: number; /** how dark the foot is: 0 none, 1 most */ foot?: number; sky?: number; kit?: 1 | 2; size?: number }
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
export class Shape {
  private P: number[] = []; private N: number[] = []; private T: number[] = []; private C: number[] = []; private X: number[] = []; private I: number[] = []; private o = new THREE.Object3D(); private v = new THREE.Vector3(); private n = new THREE.Matrix3();
  private put(g: THREE.BufferGeometry, col: string, w: Wear, low: number, high: number) {
    this.o.updateMatrix(); this.n.getNormalMatrix(this.o.matrix); const p = g.attributes.position, q = g.attributes.normal, base = this.P.length / 3, c = hex(col), k = 1 / (SIZE[w.skin ?? "paint"] * (w.size ?? 1)), v = this.v, foot = w.foot ?? 0.45, sky = w.sky ?? 1;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i), lz = p.getZ(i), nx = Math.abs(q.getX(i)), ny = Math.abs(q.getY(i)), nz = Math.abs(q.getZ(i)), up = high > low ? (ly - low) / (high - low) : 1; v.set(lx, ly, lz).applyMatrix4(this.o.matrix).multiplyScalar(U); this.P.push(v.x, v.y, v.z); const wx = v.x, wy = v.y, wz = v.z; v.set(q.getX(i), q.getY(i), q.getZ(i)).applyMatrix3(this.n).normalize(); this.N.push(v.x, v.y, v.z);
      this.T.push(...(ny > nx && ny > nz ? [wx * k, -wz * k] : nx > nz ? [wz * k, wy * k] : [wx * k, wy * k])); this.C.push(c[0], c[1], c[2], w.glow ?? 0); this.X.push(SKIN[w.skin ?? "paint"], 255 * sky * (1 - foot * Math.pow(1 - Math.min(1, Math.max(0, up)), 1.6)), w.kit ?? 0, (w.gloss ?? 0) * 255);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(base + i); g.dispose(); return this;
  }
  /** x, z the middle; y the foot */
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: string, wear: Wear = {}) { const o = this.o, r = Math.min(wear.round ?? 0.05, w * 0.45, h * 0.45, d * 0.45); o.position.set(x, y + h / 2, z); o.rotation.set(wear.rx ?? 0, wear.ry ?? 0, wear.rz ?? 0); return this.put(r > 0.012 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), col, wear, -h / 2, h / 2); }
  /** an upright round thing, or lying down with rx/rz */
  tube(x: number, y: number, z: number, r: number, h: number, col: string, wear: Wear & { top?: number; sides?: number } = {}) { const o = this.o; o.position.set(x, y + h / 2, z); o.rotation.set(wear.rx ?? 0, wear.ry ?? 0, wear.rz ?? 0); return this.put(new THREE.CylinderGeometry(wear.top ?? r, r, h, wear.sides ?? 14), col, wear, -h / 2, h / 2); }
  /** a thin rod between two points */
  rod(a: [number, number, number], b: [number, number, number], r: number, col: string, wear: Wear = {}) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), o = this.o; o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); const l = p.distanceTo(q); this.put(new THREE.CylinderGeometry(r, r, l, 8), col, { foot: 0, ...wear }, 0, 0); o.rotation.set(0, 0, 0); return this; }
  ball(x: number, y: number, z: number, r: number, col: string, wear: Wear = {}) { const o = this.o; o.position.set(x, y, z); o.rotation.set(0, 0, 0); return this.put(new THREE.SphereGeometry(r, 14, 10), col, wear, -r, r); }
  /** flat on the floor */
  flat(x0: number, z0: number, x1: number, z1: number, y: number, col: string, wear: Wear = {}) { const o = this.o, w = Math.abs(x1 - x0), d = Math.abs(z1 - z0); o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); o.rotation.set(0, 0, 0); return this.put(new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w / 6)), Math.max(1, Math.ceil(d / 6))).rotateX(-Math.PI / 2), col, { foot: 0, ...wear }, 0, 0); }
  /** a painted ring or part of one */
  ring(x: number, z: number, r: number, wide: number, y: number, col: string, from = 0, to = Math.PI * 2, wear: Wear = {}) { const o = this.o; o.position.set(x, y, z); o.rotation.set(0, 0, 0); return this.put(new THREE.RingGeometry(r - wide / 2, r + wide / 2, 48, 1, from, to - from).rotateX(-Math.PI / 2), col, { foot: 0, ...wear }, 0, 0); }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.T, 2)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(this.C, 4)); g.setAttribute("aExt", new THREE.Float32BufferAttribute(this.X, 4)); g.setIndex(this.I); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
