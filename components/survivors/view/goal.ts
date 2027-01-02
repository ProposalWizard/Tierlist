/** The goal: springs up out of the grass, and its net is a real hanging net (points on strings) that the ball fills. */
import * as THREE from "three";
import { MOUTH } from "@/lib/survivors/run";
import { plain, Pieces } from "./ground";
const NX = 22, NY = 13;
function cord(): THREE.CanvasTexture { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.clearRect(0, 0, 64, 64); x.strokeStyle = "#fff"; x.lineWidth = 9; x.strokeRect(0, 0, 64, 64); x.beginPath(); x.arc(0, 0, 9, 0, 7); x.arc(64, 64, 9, 0, 7); x.fillStyle = "#fff"; x.fill(); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
export class Goal {
  readonly group = new THREE.Group(); private net: THREE.Mesh; private p: Float32Array; private was: Float32Array; private pin: Uint8Array; private up = 0; private v = 0; private live = 0; private tex = cord(); private L = 0; private Hh = 0;
  constructor() {
    const f = new Pieces(), W = "#f6f3e8", { x1, x2, h, back } = MOUTH, r = 0.11; f.tube(W, x1, 0, 0, r, r, h + r, 10); f.tube(W, x2, 0, 0, r, r, h + r, 10); f.put(W, (c) => { const g = new THREE.CylinderGeometry(r, r, x2 - x1 + 2 * r, 10); g.rotateZ(Math.PI / 2); g.translate(0, h + r * 0.5, 0); c.take(g, 0, 0); }); const G = "#aeb8b6"; f.box(G, 0, 0, -back, x2 - x1, 0.08, 0.08); for (const x of [x1, x2]) { f.box(G, x, 0, -back / 2, 0.08, 0.08, back); f.tube(G, x, 0, -back, 0.05, 0.05, h * 0.62, 6); }
    // boards behind it, painted by somebody's dad
    const cols = ["#c9372c", "#f6efdc", "#23344e", "#e6b64c", "#2f6b45", "#f6efdc"]; for (let i = 0; i < 6; i++) { const x = -7.5 + i * 3; f.box(cols[i], x, 0.12, -back - 1.5, 2.9, 1, 0.1); f.box("#4a3524", x - 1.2, 0, -back - 1.65, 0.12, 1.1, 0.12); f.box(["#f6efdc", "#c9372c", "#e6b64c", "#23344e", "#f6efdc", "#2f6b45"][i], x, 0.42, -back - 1.44, 1.9 - (i % 2) * 0.7, 0.36, 0.02); }
    const m = new THREE.Mesh(f.done(), plain(false)); this.group.add(m);
    const n = (NX + 1) * (NY + 1), uv: number[] = [], I: number[] = []; this.p = new Float32Array(n * 3); this.was = new Float32Array(n * 3); this.pin = new Uint8Array(n); for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { uv.push(i * 1.05, j * 0.95); if (i < NX && j < NY) { const a = j * (NX + 1) + i; I.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); } }
    this.hang(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); this.net = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.tex, color: "#e9ece4", transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.9 })); this.net.frustumCulled = false; this.net.renderOrder = 5; this.group.add(this.net); this.group.visible = false;
  }
  /** one sheet: side, back and other side in one go, from the bar over the back rail to the ground */
  private hang() { const { x2, h, back } = MOUTH, w = x2 * 2, round = w + back * 2; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const k = (j * (NX + 1) + i) * 3, s = (i / NX) * round, v = j / NY; let x: number, z: number; if (s < back) { x = -x2; z = -s; } else if (s > back + w) { x = x2; z = -(round - s); } else { x = -x2 + (s - back); z = -back; } const roof = 3 / NY, topY = h - (h * 0.38 * -z) / back; let y: number; if (v < roof) { const q = v / roof; z *= q; y = h - (h * 0.38 * -z) / back; if (s >= back && s <= back + w) x = -x2 + (s - back); } else y = topY * (1 - (v - roof) / (1 - roof)); this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.pin[k / 3] = j === 0 || j === NY || i === 0 || i === NX || j === 3 ? 1 : 0; } this.was.set(this.p); this.L = round / NX; this.Hh = (h * 0.62) / (NY - 3); }
  rise() { this.group.visible = true; this.up = 0; this.v = 0; this.hang(); this.live = 0.6; }
  get standing() { return this.group.visible; }
  get height() { return this.up; }
  drop() { this.v = -1; }
  /** `ball`: where it is from the middle of the goal line (x, up, towards you), if it is in the net */
  step(dt: number, on: boolean, ball: { x: number; y: number; z: number } | null) {
    if (!this.group.visible) return; if (on) { this.v += ((1 - this.up) * 130 - this.v * 11) * dt; this.up += this.v * dt; } else { this.up -= dt * 3; if (this.up <= 0) { this.group.visible = false; return; } } this.group.scale.set(1, Math.max(0.01, this.up), 1); if (ball) this.live = 2.5; if (this.live <= 0) return; this.live -= dt;
    const p = this.p, w = this.was, N = NX + 1, h = 1 / 60; for (let i = 0; i < this.pin.length; i++) { if (this.pin[i]) continue; const k = i * 3; for (let d = 0; d < 3; d++) { const v = (p[k + d] - w[k + d]) * 0.965; w[k + d] = p[k + d]; p[k + d] += v; } p[k + 1] -= 3 * h * h; if (ball) { const x = p[k] - ball.x, y = p[k + 1] - ball.y, z = p[k + 2] - ball.z, q = Math.hypot(x, y, z), R = 0.62; if (q < R && q > 1e-4) { const s = (R - q) / q; p[k] += x * s; p[k + 1] += y * s; p[k + 2] += Math.min(0, z * s) - 0.02; } } }
    for (let r = 0; r < 4; r++) for (let j = 0; j <= NY; j++) for (let i = 0; i < N; i++) { const a = j * N + i; if (i < NX) this.tie(a, a + 1, this.L * 1.07); if (j < NY && j > 2) this.tie(a, a + N, this.Hh * 1.1); }
    (this.net.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
  private tie(a: number, b: number, l: number) { const p = this.p, i = a * 3, j = b * 3, x = p[j] - p[i], y = p[j + 1] - p[i + 1], z = p[j + 2] - p[i + 2], d = Math.hypot(x, y, z); if (d <= l || d < 1e-6) return; const A = this.pin[a], B = this.pin[b]; if (A && B) return; const k = ((d - l) / d) * (A || B ? 1 : 0.5); if (!A) { p[i] += x * k; p[i + 1] += y * k; p[i + 2] += z * k; } if (!B) { p[j] -= x * k; p[j + 1] -= y * k; p[j + 2] -= z * k; } }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.tex.dispose(); }
}
