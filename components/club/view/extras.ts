/** Scaffolding and cranes for any size of building, and the coins, dust and paper that fly. */
import * as THREE from "three";

type Bar = [x: number, y: number, z: number, w: number, h: number, d: number, col: string, layer?: number, rz?: number, ry?: number];
/** Plain boxes wearing the club's material. */
export function bars(list: Bar[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], X: number[] = [], I: number[] = [], box = new THREE.BoxGeometry(1, 1, 1), bp = box.attributes.position, bn = box.attributes.normal, bu = box.attributes.uv, o = new THREE.Object3D(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
  for (const [x, y, z, w, h, d, col, layer = 0, rz = 0, ry = 0] of list) {
    const base = P.length / 3, c = hex(col); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.set(w, h, d); o.updateMatrix(); nm.getNormalMatrix(o.matrix);
    for (let i = 0; i < bp.count; i++) { v.fromBufferAttribute(bp, i).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(bn, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); U.push(bu.getX(i) * Math.max(w, d) * 0.45, bu.getY(i) * Math.max(h, 0.3) * 0.45); C.push(...c, 0); X.push(layer, 225, 0, 0); }
    for (let i = 0; i < box.index!.count; i++) I.push(base + box.index!.getX(i));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 4)); g.setAttribute("aExt", new THREE.Float32BufferAttribute(X, 4)); g.setIndex(I); box.dispose(); return g;
}
const POLE = "#c9d0d2", BOARD = "#c99558", NET = "#3f8f6a", YEL = "#f0b323";
/** w, d in units; top = how high the building is */
export function scaffold(w: number, d: number, top: number): THREE.BufferGeometry {
  const L: Bar[] = [], hw = w / 2 - 0.25, hd = d / 2 - 0.25, up = Math.max(1, Math.round(top / 1.7)), big = w >= 9; // the two near sides of a big one stay low, so you see in
  const side = (len: number, put: (t: number) => [number, number], along: boolean, low = false) => {
    const lifts = low ? Math.min(2, up) : up, H = lifts * 1.7 + 0.7;
    const n = Math.max(2, Math.round(len / 2)); for (let i = 0; i <= n; i++) { const [x, z] = put(i / n); L.push([x, H / 2, z, 0.09, H, 0.09, POLE]); }
    const [ax, az] = put(0), [bx, bz] = put(1), mx = (ax + bx) / 2, mz = (az + bz) / 2, W = along ? len : 0.07, D = along ? 0.07 : len;
    for (let l = 1; l <= lifts; l++) L.push([mx, l * 1.7 + 0.5, mz, W, 0.07, D, POLE], [mx, l * 1.7 - 0.05, mz, along ? len : 0.6, 0.08, along ? 0.6 : len, BOARD, 2]);
    if (along) for (let i = 0; i < n; i += 2) { const [x, z] = put((i + 0.5) / n); L.push([x, 0.95, z, Math.hypot(len / n, 1.7), 0.06, 0.06, POLE, 0, Math.atan2(1.7, len / n)]); }
  };
  side(hw * 2, (t) => [-hw + t * hw * 2, hd], true, big); side(hd * 2, (t) => [hw, -hd + t * hd * 2], false, big); side(hw * 2, (t) => [-hw + t * hw * 2, -hd], true); side(hd * 2, (t) => [-hw, -hd + t * hd * 2], false);
  L.push([-hw * 0.45, 1.7 * (big ? 2 : up) * 0.5 + 0.4, hd + 0.08, hw * 0.8, 1.5, 0.03, NET, 14]);
  if (big) {
    const x = -hw * 0.72, z = -hd * 0.72, h = top + 7, j = w * 0.62; for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) L.push([x + a, h / 2, z + b, 0.1, h, 0.1, YEL]);
    for (let y = 0.6; y < h; y += 0.9) L.push([x, y, z + 0.3, 0.84, 0.06, 0.06, YEL, 0, y % 1.8 < 0.9 ? 0.7 : -0.7], [x + 0.3, y, z, 0.06, 0.06, 0.6, YEL]);
    L.push([x + j / 2 - 1, h, z, j + 2, 0.14, 0.5, YEL], [x + j / 2 - 1, h + 0.7, z, j + 2, 0.1, 0.1, YEL], [x - 2, h - 0.5, z, 1.1, 0.9, 0.8, "#8a8f92", 6], [x, h - 0.5, z + 0.5, 0.8, 0.9, 0.7, "#e8ecec"], [x + j * 0.75, h - top * 0.35 - 1, z, 0.05, top * 0.7 + 2, 0.05, "#30363c"], [x + j * 0.75, h - top * 0.7 - 2.1, z, 1.8, 0.35, 0.35, BOARD, 2]);
    for (let i = 0; i < j; i++) L.push([x + i, h + 0.35, z, 0.95, 0.06, 0.06, YEL, 0, i % 2 ? 0.7 : -0.7]);
  }
  return bars(L);
}
/** A plot nobody has built on yet: footings, bricks, planks, a heap of sand. */
export function site(w: number, d: number): THREE.BufferGeometry {
  const L: Bar[] = [], a = w / 2 - 0.7, b = d / 2 - 0.7; for (const s of [-1, 1]) L.push([0, 0.15, s * b, a * 2, 0.3, 0.3, "#b9b0a0", 6], [s * a, 0.15, 0, 0.3, 0.3, b * 2, "#b9b0a0", 6]);
  for (let i = 0; i < 3; i++) L.push([-a * 0.4, 0.2 + i * 0.22, -b * 0.3, 1.0 - i * 0.1, 0.2, 0.7, "#bb5f40", 1], [a * 0.35, 0.1 + i * 0.11, b * 0.25, 1.8, 0.09, 0.3, BOARD, 2, 0, i * 0.12]); return bars(L);
}

/** Shut for the day: poles all round, sheets hung on the two sides you see, a board across the front; its roof still shows which one it is. */
export function shutters(w: number, d: number, top: number): THREE.BufferGeometry {
  const L: Bar[] = [], a = w / 2 - 0.2, b = d / 2 - 0.2, H = Math.min(top * 0.8, 5) + 0.35, T = "#3f6f94"; for (const [x, z] of [[-a, -b], [0, -b], [a, -b], [-a, b], [0, b], [a, b], [a, 0], [-a, 0]]) L.push([x, H / 2, z, 0.1, H, 0.1, POLE]);
  for (const s of [-1, 1]) L.push([0, H, s * b, a * 2, 0.08, 0.08, POLE], [s * a, H, 0, 0.08, 0.08, b * 2, POLE]);
  L.push([0, H * 0.62, b + 0.04, a * 2, H * 0.7, 0.05, T, 14], [a + 0.04, H * 0.62, 0, 0.05, H * 0.7, b * 2, T, 14]);
  L.push([0, 0.75, b + 0.16, Math.min(2.6, a * 1.5), 0.6, 0.1, YEL, 2, 0.04]); return bars(L);
}

interface Bit { p: THREE.Vector3; v: THREE.Vector3; spin: number; size: number; life: number; age: number; kind: 0 | 1 | 2; col: THREE.Color; to?: { x: number; y: number }; from?: THREE.Vector3 }
const MAX = 260, COINS = 60;
/** kind 0 = coin or star flying to the counter, 1 = dust, 2 = paper */
export class Bits {
  readonly group = new THREE.Group(); private list: Bit[] = []; private loose: THREE.InstancedMesh; private coin: THREE.InstancedMesh; private o = new THREE.Object3D();
  constructor() {
    this.coin = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.35, emissive: "#6b3d00", emissiveIntensity: 0.6, depthTest: false, transparent: true }), COINS); this.loose = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ roughness: 1 }), MAX); const c = new THREE.Color();
    for (const m of [this.coin, this.loose]) { for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, c); m.count = 0; m.visible = false; m.frustumCulled = false; this.group.add(m); } this.coin.renderOrder = 9;
  }
  get busy() { return this.list.length > 0; }
  private add(b: Omit<Bit, "age" | "col">, col: string) { if (this.list.length < MAX) this.list.push({ ...b, age: 0, col: new THREE.Color(col) }); }
  coins(at: THREE.Vector3, to: { x: number; y: number }, what: string, k: number) { const col = what === "cash" ? "#ffc93a" : what === "talent" ? "#7fe0ff" : "#ffffff"; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; this.add({ p: at.clone(), from: at.clone(), v: new THREE.Vector3(Math.cos(a) * 5 * k, (5 + Math.random() * 3) * k, Math.sin(a) * 5 * k), spin: 5 + Math.random() * 5, size: 0.95 * k, life: 0.75 + i * 0.045, kind: 0, to }, col); } }
  dust(x: number, z: number, w: number, d: number, kit: [string, string]) {
    for (let i = 0; i < 46; i++) { const t = Math.random() * 4, s = t | 0, q = (t % 1) - 0.5, px = s === 0 ? -w / 2 : s === 1 ? w / 2 : q * w, pz = s === 2 ? -d / 2 : s === 3 ? d / 2 : q * d, l = Math.hypot(px, pz) || 1; this.add({ p: new THREE.Vector3(x + px, 0.3, z + pz), v: new THREE.Vector3((px / l) * (1.5 + Math.random() * 2), 0.8 + Math.random() * 1.4, (pz / l) * (1.5 + Math.random() * 2)), spin: 1, size: 0.45 + Math.random() * 0.6, life: 0.7 + Math.random() * 0.5, kind: 1 }, "#a88c5e"); }
    for (let i = 0; i < 90; i++) this.add({ p: new THREE.Vector3(x + (Math.random() - 0.5) * w * 0.7, 1.5, z + (Math.random() - 0.5) * d * 0.7), v: new THREE.Vector3((Math.random() - 0.5) * 6, 9 + Math.random() * 6, (Math.random() - 0.5) * 6), spin: 6 + Math.random() * 9, size: 0.34, life: 1.8 + Math.random() * 0.9, kind: 2 }, [kit[0], kit[1], "#ffd54a"][i % 3]);
  }
  puff(x: number, z: number, w: number, d: number, y: number) { for (let i = 0; i < 9; i++) this.add({ p: new THREE.Vector3(x + (Math.random() - 0.5) * w * 0.8, y * (0.3 + Math.random() * 0.5), z + d * 0.45), v: new THREE.Vector3((Math.random() - 0.5) * 3, 0.6 + Math.random(), 0.8 + Math.random() * 1.6), spin: 1, size: 0.35 + Math.random() * 0.45, life: 0.4 + Math.random() * 0.3, kind: 1 }, "#cbb892"); }
  step(dt: number, where: (px: number, py: number) => THREE.Vector3) {
    let a = 0, b = 0; const o = this.o; this.list = this.list.filter((q) => (q.age += dt) < q.life);
    for (const q of this.list) {
      const t = q.age / q.life;
      if (q.kind === 0 && q.to && q.from) { const e = Math.max(0, (t - 0.3) / 0.7), k = e * e; q.p.copy(q.from).addScaledVector(q.v, Math.min(q.age, 0.35)).lerp(where(q.to.x, q.to.y), k); if (a >= COINS) continue; o.position.copy(q.p); o.rotation.set(0, Math.PI / 4 + Math.sin(q.age * q.spin) * 0.8, 0); o.scale.setScalar(q.size * (1 - k * 0.55)); o.updateMatrix(); this.coin.setMatrixAt(a, o.matrix); this.coin.setColorAt(a++, q.col); continue; }
      q.v.y -= (q.kind === 2 ? 9 : 1.2) * dt; if (q.kind === 2 && q.v.y < -2.2) q.v.y = -2.2; q.v.multiplyScalar(Math.exp(-dt * (q.kind === 1 ? 2.4 : 0.9))); q.p.addScaledVector(q.v, dt); if (q.p.y < 0.06) q.p.y = 0.06;
      o.position.copy(q.p); o.rotation.set(q.age * q.spin, q.age * q.spin * 0.7, 0); const f = q.kind === 1 ? q.size * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI) : q.size * Math.min(1, (1 - t) * 5); o.scale.set(f, q.kind === 2 ? f * 0.12 : f, f); o.updateMatrix(); this.loose.setMatrixAt(b, o.matrix); this.loose.setColorAt(b++, q.col);
    }
    this.coin.count = a; this.loose.count = b; for (const m of [this.coin, this.loose]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  dispose() { for (const m of [this.coin, this.loose]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } }
}
