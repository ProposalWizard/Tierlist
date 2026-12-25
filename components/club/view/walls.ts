/** Every wall piece on the ground, drawn many at once and apart from the land, so one can be laid, fall or be put back without anything else being laid out again. */
import * as THREE from "three";
import type { Thing } from "@/lib/club/view-api";
import { bars } from "./extras";
import { drop, type Smoke } from "./ruin";
import { lookOf, type ClubSet } from "./set";
import { wx } from "./land";

interface Piece { id: string; x: number; z: number; gx: number; gy: number; l: number; /** seconds since it was beaten, -1 = standing */ down: number; hit: number; pop: number }
const FALL = 0.42;
/** what the heap is made of, level by level */
const HEAP = ["#8f6540", "#7fb0b8", "#e6d9b4", "#b4553a", "#a8573e", "#d8d0bd", "#87939c", "#f3eee2"];

export class Walls {
  readonly group = new THREE.Group();
  private list: Piece[] = []; private by = new Map<string, Piece>(); private at = new Map<string, Piece>(); private mesh = new Map<string, THREE.InstancedMesh>(); private heap: THREE.InstancedMesh | null = null;
  private sig = ""; private stir = false; private o = new THREE.Object3D(); private c = new THREE.Color(); private box = new THREE.Box3(); private p = new THREE.Vector3(); private hidden: string | null = null; private chosen: string | null = null; private time = 0;
  constructor(private set: ClubSet, private mat: THREE.Material, private smoke: Smoke, /** the shadows are out of date */ private shade: () => void) {}
  has(id: string) { return this.by.has(id); }
  /** The walls as they now stand. True when anything changed. */
  lay(things: Thing[]) {
    const w = things.filter((t) => t.kind === "wall"), sig = w.map((t) => `${t.id},${t.x},${t.y},${t.level}`).join(";"); if (sig === this.sig) return false; this.sig = sig; const old = this.by; this.by = new Map(); this.at.clear();
    this.list = w.map((t) => { const q = old.get(t.id), n: Piece = { id: t.id, x: wx(t.x + 0.5), z: wx(t.y + 0.5), gx: t.x, gy: t.y, l: lookOf("wall", t.level), down: q?.down ?? -1, hit: q?.hit ?? 9, pop: q?.pop ?? 9 }; this.by.set(n.id, n); this.at.set(t.x + "," + t.y, n); return n; }); this.draw(); this.shade(); return true;
  }
  spot(id: string) { const q = this.by.get(id); return q ? { x: q.x, z: q.z, top: this.top(id), w: 0 } : null; }
  top(id: string) { const q = this.by.get(id); return !q ? 2 : q.down >= 0 ? 0.6 : (this.set.models.get(`wall.${q.l}`)?.top ?? 1.5); }
  select(id: string | null) { const was = this.chosen; this.chosen = id && this.by.has(id) ? id : null; if (was !== this.chosen) this.stir = true; }
  hide(id: string | null) { if (id === this.hidden) return; const was = this.hidden; this.hidden = id; if ((id && this.by.has(id)) || (was && this.by.has(was))) { this.draw(); this.shade(); } }
  /** The standing piece a finger's line meets first, and how far off. */
  pick(ray: THREE.Ray): { id: string; d: number } | null {
    let best: { id: string; d: number } | null = null; for (const q of this.list) { if (q.down >= 0) continue; this.box.min.set(q.x - 0.55, 0, q.z - 0.55); this.box.max.set(q.x + 0.55, this.top(q.id), q.z + 0.55); if (!ray.intersectBox(this.box, this.p)) continue; const d = this.p.distanceTo(ray.origin); if (!best || d < best.d) best = { id: q.id, d }; } return best;
  }
  /** Beaten or put back. `now` = already down when we look. */
  fall(id: string, on: boolean, now = false) {
    const q = this.by.get(id); if (!q || on === q.down >= 0) return; q.down = on ? (now ? 9 : 0) : -1; this.stir = true; if (!on || now) this.shade(); else for (let i = 0; i < 5; i++) { const a = i * 1.26 + q.x; this.smoke.add(q.x + Math.cos(a) * 0.5, 0.4 + (i % 2) * 0.5, q.z + Math.sin(a) * 0.5, Math.cos(a) * 2, 0.8, Math.sin(a) * 2, 0.6, 0.75, 0.7, "#cbb892"); }
  }
  up() { let any = false; for (const q of this.list) if (q.down >= 0) { q.down = -1; any = true; } if (any) { this.draw(); this.shade(); } }
  /** Those that are down but no longer said to be. */
  mend(hurt: Record<string, number>) { for (const q of this.list) if (q.down >= 0 && !(q.id in hurt)) this.fall(q.id, false); }
  thump(id: string) { const q = this.by.get(id); if (!q || q.down >= 0) return; q.hit = 0; this.stir = true; for (let i = 0; i < 2; i++) this.smoke.add(q.x + (i - 0.5) * 0.6, 0.9, q.z + 0.4, (i - 0.5) * 2, 0.7, 1.2, 0.42, 0.45, 0.6, "#d8c7a4"); }
  cheer(id: string) { const q = this.by.get(id); if (!q) return; q.pop = 0; this.stir = true; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.8; this.smoke.add(q.x + Math.cos(a) * 0.6, 0.3, q.z + Math.sin(a) * 0.6, Math.cos(a) * 1.8, 0.6, Math.sin(a) * 1.8, 0.5, 0.6, 0.65, "#f0e2bd"); } }
  step(dt: number) {
    this.time += dt; if (!this.stir && !this.chosen) return; let go = false; for (const q of this.list) { if (q.down >= 0 && q.down < FALL) { q.down += dt; go = true; if (q.down >= FALL) this.shade(); } if (q.hit < 0.3) { q.hit += dt; go = true; } if (q.pop < 0.6) { q.pop += dt; go = true; } } this.draw(); this.stir = go;
  }
  private room(key: string, n: number) {
    let q = this.mesh.get(key); if (q && q.instanceMatrix.count >= n) return q; const m = this.set.models.get(key); if (!m) return null; if (q) { this.group.remove(q); q.dispose(); }
    q = new THREE.InstancedMesh(m.geo, this.mat, Math.ceil((n + 8) / 64) * 64); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; this.mesh.set(key, q); this.group.add(q); return q;
  }
  /** Write down where every piece is: a few hundred numbers, nothing is made anew. */
  private draw() {
    const o = this.o, n = new Map<string, number>(), many = this.list.length; let h = 0; const put = (key: string) => { const q = this.room(key, many); if (!q) return; const i = n.get(key) ?? 0; o.updateMatrix(); q.setMatrixAt(i, o.matrix); n.set(key, i + 1); };
    if (many && (!this.heap || this.heap.instanceMatrix.count < many)) { if (this.heap) { this.group.remove(this.heap); this.heap.geometry.dispose(); this.heap.dispose(); } this.heap = new THREE.InstancedMesh(heap(), this.mat, Math.ceil((many + 8) / 64) * 64); this.heap.frustumCulled = false; this.heap.receiveShadow = true; this.group.add(this.heap); }
    const sunk = (q: Piece) => (q.down < 0 ? 0 : Math.min(1, q.down / FALL) ** 2);
    for (const q of this.list) {
      if (q.id === this.hidden) continue; const f = sunk(q), shake = q.hit < 0.3 ? Math.sin(q.hit * 70) * 0.12 * (1 - q.hit / 0.3) : 0, pop = q.pop < 0.6 ? Math.exp(-q.pop * 6) * Math.sin(q.pop * 20) * 0.3 : 0, lift = q.id === this.chosen ? 0.4 + Math.sin(this.time * 4) * 0.08 : 0, lean = (q.gx * 7 + q.gy * 13) % 6.283;
      if (f < 1) { o.position.set(q.x + shake, lift - f * 0.35, q.z - shake * 0.6); o.rotation.set(Math.cos(lean) * f * 1.45, 0, Math.sin(lean) * f * 1.45); o.scale.set(1 - pop * 0.5, 1 + pop, 1 - pop * 0.5); put(`wall.${q.l}`); }
      for (const [k, dx, dy] of [["wallx", 1, 0], ["wallz", 0, 1]] as const) { const b = this.at.get(q.gx + dx + "," + (q.gy + dy)); if (!b || b.id === this.hidden) continue; const g = Math.max(f, sunk(b)); if (g >= 1) continue; o.position.set(q.x + shake, -g * 1.2, q.z - shake * 0.6); o.rotation.set(dy ? 0 : g * 0.9, 0, dy ? g * 0.9 : 0); o.scale.set(1, 1 + pop, 1); put(`${k}.${q.l}`); }
      if (q.down >= 0 && this.heap) { const k = drop(q.down / FALL); o.position.set(q.x, (k - 1) * 0.5, q.z); o.rotation.set(0, lean, 0); o.scale.setScalar(0.9 + q.l * 0.04); o.updateMatrix(); this.heap.setMatrixAt(h, o.matrix); this.heap.setColorAt(h++, this.c.set(HEAP[q.l - 1])); }
    }
    this.mesh.forEach((q, key) => { q.count = n.get(key) ?? 0; q.visible = q.count > 0; q.instanceMatrix.needsUpdate = true; }); if (this.heap) { this.heap.count = h; this.heap.visible = h > 0; this.heap.instanceMatrix.needsUpdate = true; if (this.heap.instanceColor) this.heap.instanceColor.needsUpdate = true; }
  }
  dispose() { this.mesh.forEach((q) => q.dispose()); this.heap?.geometry.dispose(); this.heap?.dispose(); }
}
/** A low, tidy heap: a few blocks and two boards. */
const heap = () => bars([[0.1, 0.16, 0, 0.62, 0.3, 0.42, "#ffffff", 6, 0.2, 0.3], [-0.5, 0.14, 0.3, 0.46, 0.28, 0.36, "#e6e6e6", 6, 0.1, 1.1], [0.55, 0.13, 0.4, 0.42, 0.24, 0.34, "#f2f2f2", 6, 0, 2], [-0.3, 0.13, -0.5, 0.5, 0.26, 0.34, "#d8d8d8", 6, 0, 0.6], [0.15, 0.4, 0.05, 0.42, 0.24, 0.32, "#ffffff", 6, 0.3, 1.4], [0.5, 0.12, -0.35, 1.1, 0.1, 0.24, "#cfcfcf", 2, 0.14, 0.9], [-0.55, 0.1, -0.1, 1.0, 0.1, 0.22, "#dddddd", 2, 0.1, 2.3]]);
