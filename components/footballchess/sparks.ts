/** Things that fly for a moment: chips of stone when a man is taken, paper when a goal goes in, the light behind the ball. */
import * as THREE from "three";

interface Bit { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; size: THREE.Vector3; life: number; age: number; fall: number; drag: number }
const MAX = 220, UP = new THREE.Vector3(0, 1, 0);
export class Sparks {
  readonly group = new THREE.Group(); private bits: (Bit | null)[] = Array.from({ length: MAX }, () => null); private next = 0; private mesh: THREE.InstancedMesh; private o = new THREE.Object3D();
  private tail: THREE.Mesh; private path: THREE.Vector3[] = []; private tailOn = 0; private puffs: { m: THREE.Mesh; age: number; life: number; size: number }[] = [];
  constructor(private glow: THREE.Texture) {
    const m = (this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.45 }), MAX)); m.frustumCulled = false; m.castShadow = false; this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < MAX; i++) { m.setMatrixAt(i, this.o.matrix); m.setColorAt(i, new THREE.Color("#fff")); } this.group.add(m);
    const g = new THREE.BufferGeometry(), n = 22; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 8), 4)); const ix: number[] = []; for (let i = 0; i + 1 < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.tail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); this.tail.frustumCulled = false; this.tail.visible = false; this.tail.renderOrder = 6; this.group.add(this.tail);
  }
  get busy() { return this.tailOn > 0 || this.puffs.length > 0 || this.bits.some(Boolean); }
  private add(b: Bit, color: string) { const i = this.next; this.next = (i + 1) % MAX; this.bits[i] = b; this.mesh.setColorAt(i, new THREE.Color(color)); this.mesh.instanceColor!.needsUpdate = true; }
  /** he is hit: chips fly the way he was pushed */
  smash(x: number, z: number, dx: number, dz: number, colors: string[], n = 34) {
    const r = Math.random; for (let i = 0; i < n; i++) { const a = r() * 6.283, s = 1.2 + r() * 3.2, k = 0.035 + r() * r() * 0.13; this.add({ p: new THREE.Vector3(x + Math.cos(a) * 0.15, 0.2 + r() * 0.7, z + Math.sin(a) * 0.15), v: new THREE.Vector3(Math.cos(a) * s + dx * 3.2, 1.6 + r() * 4.2, Math.sin(a) * s + dz * 3.2), r: new THREE.Euler(r() * 6, r() * 6, 0), w: new THREE.Vector3(r() * 18 - 9, r() * 18 - 9, r() * 18 - 9), size: new THREE.Vector3(k, k * (0.5 + r()), k * (0.5 + r())), life: 0.7 + r() * 0.5, age: 0, fall: 14, drag: 0.4 }, colors[i % colors.length]); }
    this.puff(x, z, 2.6, "#fff3d6", 0.34);
  }
  /** a ring of light on the board */
  puff(x: number, z: number, size: number, color: string, life = 0.4) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set(x, 0.05, z); m.scale.setScalar(0.1); this.group.add(m); this.puffs.push({ m, age: 0, life, size }); }
  /** paper over the goal */
  paper(x: number, z: number, out: number, colors: string[], n = 130) {
    const r = Math.random; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.add({ p: new THREE.Vector3(x + s * (1.9 + r() * 0.3), 0.3, z + out * 0.3), v: new THREE.Vector3(-s * (0.2 + r() * 2.6), 4.5 + r() * 4.5, -out * (0.4 + r() * 3.4)), r: new THREE.Euler(r() * 6, r() * 6, r() * 6), w: new THREE.Vector3(r() * 14 - 7, r() * 14 - 7, r() * 10 - 5), size: new THREE.Vector3(0.11, 0.006, 0.075), life: 1.7 + r() * 1.1, age: -r() * 0.12, fall: 5.2, drag: 1.5 }, colors[i % colors.length]); }
  }
  trail(on: boolean) { if (on) { this.path = []; this.tailOn = 1; this.tail.visible = true; } else if (this.tailOn) this.tailOn = 0.999; }
  follow(p: THREE.Vector3) { if (this.tailOn === 1) { this.path.unshift(p.clone()); if (this.path.length > 22) this.path.pop(); } }
  clear() { this.bits.fill(null); this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < MAX; i++) this.mesh.setMatrixAt(i, this.o.matrix); this.mesh.instanceMatrix.needsUpdate = true; for (const q of this.puffs) this.drop(q.m); this.puffs = []; this.tailOn = 0; this.tail.visible = false; }
  private drop(m: THREE.Mesh) { this.group.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  tick(dt: number, eye: THREE.Vector3) {
    let any = false; this.bits.forEach((b, i) => { if (!b) return; any = true; b.age += dt; if (b.age < 0) return; const k = b.age / b.life; if (k >= 1) { this.bits[i] = null; this.o.scale.setScalar(0); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); return; }
      b.v.y -= b.fall * dt; b.v.multiplyScalar(Math.max(0, 1 - b.drag * dt)); b.p.addScaledVector(b.v, dt); if (b.p.y < 0.03) { b.p.y = 0.03; b.v.y *= -0.32; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.5); } b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; const s = k > 0.75 ? (1 - k) * 4 : 1; this.o.position.copy(b.p); this.o.rotation.copy(b.r); this.o.scale.copy(b.size).multiplyScalar(s); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); });
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
    for (const q of this.puffs.slice()) { q.age += dt; const k = q.age / q.life; if (k >= 1) { this.drop(q.m); this.puffs.splice(this.puffs.indexOf(q), 1); continue; } q.m.scale.setScalar(q.size * (1 - (1 - k) ** 3)); (q.m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.9; }
    if (this.tailOn) { if (this.tailOn < 1) { this.tailOn -= dt * 3.5; if (this.tailOn <= 0) { this.tailOn = 0; this.tail.visible = false; return; } }
      const g = this.tail.geometry, p = g.attributes.position as THREE.BufferAttribute, c = g.attributes.color as THREE.BufferAttribute, n = p.count / 2, l = this.path.length, side = new THREE.Vector3(), at = new THREE.Vector3(); for (let i = 0; i < n; i++) { const a = this.path[Math.min(i, l - 1)], b = this.path[Math.min(i + 1, l - 1)]; if (!a) break; side.subVectors(a, b); if (side.lengthSq() < 1e-8) side.set(0, 0, 1); side.cross(at.subVectors(eye, a)); if (side.lengthSq() < 1e-8) side.copy(UP); side.normalize(); const k = 1 - i / Math.max(1, Math.min(n, l) - 1), w = 0.17 * Math.max(0, k); p.setXYZ(i * 2, a.x + side.x * w, a.y + side.y * w, a.z + side.z * w); p.setXYZ(i * 2 + 1, a.x - side.x * w, a.y - side.y * w, a.z - side.z * w); const o = Math.max(0, k) ** 1.5 * this.tailOn * 0.85; c.setXYZW(i * 2, 1, 0.8, 0.38, o); c.setXYZW(i * 2 + 1, 1, 0.8, 0.38, o); } p.needsUpdate = c.needsUpdate = true; }
  }
}
