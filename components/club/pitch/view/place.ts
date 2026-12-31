/** A pitch with its stands, the tunnel at one end, as a model on the bench. */
import * as THREE from "three";
import { GOAL, HALF_W } from "@/lib/club/pitch/match";
import { rng } from "../../view/land";
import type { ClubSet } from "../../view/set";
import { Shape, U } from "./shape";

/** the pitch: where the two goal lines are, metres up the ground */
export const OURS = 58, THEIR = 101, WIDE = HALF_W + 1.2;
export class Place {
  readonly group = new THREE.Group(); private o = new THREE.Object3D(); readonly nets: { mesh: THREE.LineSegments; posts: THREE.Object3D; rest: Float32Array; hit: number; at: THREE.Vector3; world: number; dir: number }[] = []; private free: (() => void)[] = [];
  constructor(private set: ClubSet, private mat: THREE.Material, private leaf: THREE.Material, private leafD: THREE.Material) { this.build(); }
  private add(g: THREE.BufferGeometry, m: THREE.Material = this.mat, cast = true) { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; this.group.add(q); this.free.push(() => g.dispose()); return q; }
  private build() {
    const s = new Shape(), f = new Shape(), R = rng(9), end = THEIR + 11;
    // the bench, and the board the whole model is glued to
    f.flat(-90, 40, 90, -170, -0.9, "#6b4226", { skin: "plank", size: 4 }); f.box(0, -0.9, -(end - 8) / 2, 44, 0.84, end + 9, "#8a5b34", { skin: "plank", round: 0.12, foot: 0.3 });
    // grass everywhere the building is not
    f.flat(-21.4, 8, 21.4, -end, -0.04, "#5f8f45", { skin: "wild" });
    f.flat(-2, -44, 2, -OURS + 1.6, 0.01, "#58616b", { skin: "tar" });
    const kit = { kit: 1 as const };
    // the tunnel: two walls, and the mouth to the pitch
    for (const x of [-2, 2]) { s.box(x, 0, -52, 0.6, 2.7, 0.6, "#ffffff", kit); s.box(x, 0, -46, 0.6, 2.7, 0.6, "#ffffff", kit); }
    // stairs of the two stands either side of the pitch, and the big covered end behind their goal
    const mid = -(OURS + THEIR) / 2, long = THEIR - OURS + 3; for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) s.box(e * (WIDE + 2.7 + i * 0.95), 0, mid, 0.97, 0.5 + i * 0.46, long, i % 2 ? "#c9c3b4" : "#d8d2c2", { skin: "stone", round: 0.03, foot: 0.2 }); s.box(e * (WIDE + 6.8), 0, mid, 0.3, 3.1, long, "#a95f45", { skin: "brick" }); for (let i = 0; i < 6; i++) { const z = -(OURS + 1.6 + i * (long - 3) / 5); s.box(e * (WIDE + 1.55), 0, z, 0.12, 0.9, 5.4, "#ffffff", { kit: i % 2 ? 2 : 1, round: 0.03 }); } }
    const back = THEIR + 3.4; for (let i = 0; i < 6; i++) s.box(0, 0, -(back + i * 1.0), 26, 0.6 + i * 0.62, 1.02, i % 2 ? "#c9c3b4" : "#d8d2c2", { skin: "stone", round: 0.03, foot: 0.2 }); s.box(0, 0, -(back + 6.1), 27, 7.6, 0.4, "#a95f45", { skin: "brick" }); for (const x of [-13.2, 13.2]) s.box(x, 0, -(back + 3), 0.4, 6.4, 6.4, "#ffffff", kit); s.box(0, 7.35, -(back + 2.6), 27.6, 0.26, 8.2, "#ffffff", { skin: "tin", rx: 0.09, ...kit }); s.box(0, 6.9, -(back - 1.35), 27.6, 1.15, 0.24, "#ffffff", { kit: 2, round: 0.05 });
    for (const x of [-9.4, 9.4]) s.box(x, 0, -(back - 1), 0.22, 7.2, 0.22, "#e9ecec");
    // floodlights
    for (const [x, y] of [[-19, OURS - 1], [19, OURS - 1], [-19, THEIR + 2], [19, THEIR + 2]]) { s.tube(x, 0, -y, 0.26, 12, "#8f9aa2", { top: 0.16, gloss: 0.5 }); s.box(x, 11.6, -y, 3, 1.7, 0.3, "#39434d", { ry: x < 0 ? 0.6 : -0.6, round: 0.05 }); for (let i = 0; i < 8; i++) { const a = (i % 4) * 0.68 - 1.02, h = 12 + Math.floor(i / 4) * 0.72, c = x < 0 ? 0.6 : -0.6; s.box(x + Math.cos(c) * a + Math.sin(c) * 0.2, h, -y - Math.sin(c) * a + Math.cos(c) * 0.2, 0.5, 0.5, 0.12, "#fff8dc", { ry: c, glow: 1, foot: 0, round: 0.02 }); } }
    this.pitch(f); this.add(f.done(), this.mat, false); this.add(s.done());
    this.props(R);
    for (const [y, dir] of [[THEIR, 1], [OURS, -1]] as const) this.goal(y, dir);
  }
  private pitch(f: Shape) {
    const a = OURS - 1.6, b = THEIR + 1.6, n = 12; for (let i = 0; i < n; i++) f.flat(-WIDE - 0.8, -(a + ((b - a) * i) / n), WIDE + 0.8, -(a + ((b - a) * (i + 1)) / n), 0.0, i % 2 ? "#5da83f" : "#6fbb4b", { skin: "lawn", size: 1.6 });
    const L = "#ffffff", w = 0.11, y = 0.016, line = (x0: number, y0: number, x1: number, y1: number) => f.flat(Math.min(x0, x1) - w / 2, -Math.min(y0, y1) + w / 2, Math.max(x0, x1) + w / 2, -Math.max(y0, y1) - w / 2, y, L), m = (OURS + THEIR) / 2, W = HALF_W + 0.6; line(-W, OURS, W, OURS); line(-W, THEIR, W, THEIR); line(-W, OURS, -W, THEIR); line(W, OURS, W, THEIR); line(-W, m, W, m); f.ring(0, -m, 4, w, y, L); f.ring(0, -m, 0.12, 0.24, y, L);
    for (const [g, d] of [[OURS, 1], [THEIR, -1]]) { line(-6, g, -6, g + d * 6.5); line(6, g, 6, g + d * 6.5); line(-6, g + d * 6.5, 6, g + d * 6.5); f.ring(0, -(g + d * 5), 0.08, 0.2, y, L); }
  }
  private inst(key: string, at: { x: number; z: number; ry: number; k: number }[], leaves = false, tint?: (i: number) => THREE.Color) { const m = this.set.models.get(key); if (!m || !at.length) return; const q = new THREE.InstancedMesh(m.geo, leaves ? this.leaf : this.mat, at.length), o = this.o; at.forEach((a, i) => { o.position.set(a.x * U, 0, a.z * U); o.rotation.set(0, a.ry, 0); o.scale.setScalar(a.k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (tint) q.setColorAt(i, tint(i)); }); q.castShadow = q.receiveShadow = true; if (leaves) q.customDepthMaterial = this.leafD; q.frustumCulled = false; this.group.add(q); this.free.push(() => q.dispose()); }
  private props(R: () => number) {
    const c = new THREE.Color(), oak = [[-19.2, 9.4], [19.2, 8.6], [-19.4, 20], [19.5, 27], [-19.3, 34], [19.3, 43], [-19, 48]].map(([x, y], i) => ({ x, z: -y, ry: i * 1.7, k: 0.95 + (i % 3) * 0.14 })), bush = [[-16.4, 14], [-15.6, 27], [16, 16.5], [15.8, 34], [-16.2, 41], [16.4, 9.8]].map(([x, y], i) => ({ x, z: -y, ry: i, k: 1.1 })); this.inst("oak.1", oak, true, () => c.setHSL(0.24 + R() * 0.06, 0.5, 0.72 + R() * 0.2)); this.inst("bush.1", bush, true, () => c.setHSL(0.27, 0.45, 0.7 + R() * 0.2));
  }
  /** Two goals with nets that give when the ball goes in. */
  private goal(y: number, dir: number) {
    const s = new Shape(), z = -y, W = "#ffffff", r = 0.07, [a, b, h, k] = [GOAL.x1, GOAL.x2, GOAL.h, GOAL.back], q = (v: number) => z - v * dir; for (const x of [a, b]) { s.rod([x, 0, z], [x, h, z], r, W); s.rod([x, h, z], [x, 0.03, q(k)], 0.035, "#dfe5e8"); s.rod([x, 0.03, z], [x, 0.03, q(k)], 0.035, "#dfe5e8"); } s.rod([a - r, h, z], [b + r, h, z], r, W); s.rod([a, 0.03, q(k)], [b, 0.03, q(k)], 0.035, "#dfe5e8"); const posts = this.add(s.done());
    const P: number[] = [], NX = 22, NY = 12, at = (i: number, j: number): [number, number, number] => { const v = j / NY; return [a + ((b - a) * i) / NX, h * (1 - v) + 0.02, q(k * v * (1 - 0.18 * Math.sin(v * Math.PI)))]; }; for (let i = 0; i <= NX; i++) for (let j = 0; j <= NY; j++) { if (i < NX) P.push(...at(i, j), ...at(i + 1, j)); if (j < NY) P.push(...at(i, j), ...at(i, j + 1)); } for (const x of [a, b]) for (let j = 0; j < 9; j++) { const u = j / 9, top = h * (1 - u); P.push(x, 0, q(k * u), x, top, q(k * u)); if (top > 0) P.push(x, h * u, q(0), x, h * u, q(k * (1 - u))); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P.map((v) => v * U), 3)); const mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#f4f8fa", transparent: true, opacity: 0.5 })); mesh.frustumCulled = false; this.group.add(mesh); this.nets.push({ mesh, posts, rest: Float32Array.from(P.map((v) => v * U)), hit: 9, at: new THREE.Vector3(), world: y, dir }); this.free.push(() => g.dispose());
  }
  /** The goal by the tunnel, out of the way while the men walk past it. */
  near(on: boolean) { const q = this.nets[1]; q.mesh.visible = on; if (q.posts) q.posts.visible = on; }
  bulge(n: number, x: number, y: number, z: number) { const q = this.nets[n]; q.hit = 0; q.at.set(x * U, z * U, -y * U); }
  /** The nets settle. */
  step(dt: number) {
    for (const q of this.nets) if (q.hit < 1.4) { q.hit += dt; const p = q.mesh.geometry.attributes.position as THREE.BufferAttribute, k = Math.exp(-q.hit * 3) * Math.cos(q.hit * 11) * 0.75 * U, a = p.array as Float32Array; for (let i = 0; i < a.length; i += 3) { const d = Math.hypot(q.rest[i] - q.at.x, q.rest[i + 1] - q.at.y) / U, w = Math.exp(-d * d * 1.6) * k; a[i + 2] = q.rest[i + 2] - q.dir * w; } p.needsUpdate = true; }
  }
  /** Everybody in the stands: places to stand or sit, metres. */
  seats(): number[][] { const R = rng(4), l: number[][] = []; for (const e of [-1, 1]) for (let i = 0; i < 4; i++) for (let y = OURS; y < THEIR; y += 1.05) if (R() < 0.72) l.push([e * (WIDE + 2.7 + i * 0.95), 0.5 + i * 0.46, -(y + R() * 0.4), (-e * Math.PI) / 2]); for (let i = 0; i < 6; i++) for (let x = -12; x < 12.2; x += 0.95) if (R() < 0.85) l.push([x + R() * 0.3, 0.6 + i * 0.62, -(THEIR + 3.4 + i), 0]); return l; }
  dispose() { this.free.forEach((f) => f()); this.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && m !== this.mat && m !== this.leaf) m.dispose?.(); }); }
}
