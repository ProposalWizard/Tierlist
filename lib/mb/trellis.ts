/**
 * lib/mb/trellis.ts — the two games on the map, played with your hands and feet (Leo, 26 Dec 2026: "a fun proper game
 * for the 2 players"). A pea trellis at night with Pilfer's stolen things hung on it, each hidden behind a wooden disc.
 * Both of you climb about on it, bump each other, and on your turn knock a disc so it spins round. Which disc hides
 * what, whose turn it is and who won what are the rules in map.ts; this file is the climbing and the picture.
 */
import * as THREE from "three";
import { hero, type Body } from "./cast";
import { at, C, clay, damp, merge, outline, paint, rnd, rod } from "./clay";
import { INKED, many } from "./garden";
import { backArt } from "./ink";
import { legal, table, type Game } from "./map";
import { LOOKS, type View } from "./view";
export interface Stick { x: number; y: number; hit: boolean }
export interface Climber { x: number; y: number; vx: number; vy: number; dir: number; hit: number; far: number }
export const GAP = 2.1, REACH = 1.15, SPEED = 5.4;
export const cols = (n: number) => (n > 6 ? 4 : 3);
export const spot = (i: number, n: number) => { const c = cols(n), r = Math.ceil(n / c); return { x: ((i % c) - (c - 1) / 2) * GAP, y: ((r - 1) / 2 - Math.floor(i / c)) * GAP }; };
/** The disc you would knock from here, or -1. */
export const nearest = (x: number, y: number, n: number) => { let b = -1, d = REACH; for (let i = 0; i < n; i++) { const s = spot(i, n), k = Math.hypot(s.x - x, s.y - y); if (k < d) { d = k; b = i; } } return b; };
/** One climber, one step. They push off each other; nobody can fall. */
export function climb(c: Climber, s: Stick, o: Climber | null, n: number, dt: number) {
  const l = Math.max(1, Math.hypot(s.x, s.y)), k = 1 - Math.exp(-13 * dt); c.vx += ((s.x / l) * SPEED - c.vx) * k; c.vy += ((s.y / l) * SPEED - c.vy) * k;
  if (o) { const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy); if (d < 0.85) { const q = d || 1; c.vx += ((dx || 0.5) / q) * 5; c.vy += (dy / q) * 5; } }
  const w = ((cols(n) - 1) / 2) * GAP + 0.8, h = ((Math.ceil(n / cols(n)) - 1) / 2) * GAP + 0.7; c.x = Math.max(-w, Math.min(w, c.x + c.vx * dt)); c.y = Math.max(-h - 0.4, Math.min(h, c.y + c.vy * dt)); c.far += Math.hypot(c.vx, c.vy) * dt; if (Math.abs(s.x) > 0.2) c.dir = Math.sign(s.x); c.hit = Math.max(0, c.hit - dt);
}
const fresh = (i: number, n: number): Climber => ({ x: i ? 1.05 : -1.05, y: -((Math.ceil(n / cols(n)) - 1) / 2) * GAP - 1, vx: 0, vy: 0, dir: i ? -1 : 1, hit: 0, far: 0 });
export class Trellis {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(20, 1, 1, 200); p: Climber[]; body: Body[]; private disc: THREE.Group[] = []; private a: number[] = []; private swing: number[] = []; private t = 0; private ring: THREE.Mesh; private bits: { m: THREE.Mesh; vx: number; vy: number; t: number }[] = []; private seen = 0; private tex: THREE.Texture[] = []; private miss = 0; n: number; talk = [0, 0];
  /** what each climber on this device is pressing */ stick: Stick[] = [{ x: 0, y: 0, hit: false }, { x: 0, y: 0, hit: false }]; onHit: (who: number, i: number) => void = () => {}; onNoise: (k: "bonk" | "whiff") => void = () => {};
  constructor(private view: View, public game: Game, readonly players: number, /** who this device moves; -1 = everyone */ readonly me: number) {
    const t = table(game, players), n = (this.n = t.pots.length), g = this.scene, L = LOOKS.roots; this.seen = game.moves.length; g.background = C("#3a2350"); g.add(new THREE.HemisphereLight("#fff2e0", "#8a6a9a", 2)); const sun = new THREE.DirectionalLight("#fff0d0", 2.2); sun.position.set(-4, 8, 10); g.add(sun);
    { const b = backArt(L, "roots")[0], m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), new THREE.MeshBasicMaterial({ map: b.t, transparent: true, ...INKED })); m.position.z = -9; g.add(m); this.tex.push(b.t); }
    const w = ((cols(n) - 1) / 2) * GAP + 1.3, r = Math.ceil(n / cols(n)), h = ((r - 1) / 2) * GAP + 1.2, cane: { x: number; y: number; z: number; s: number; sy: number; rz: number }[] = []; for (let i = 0; i <= cols(n); i++) cane.push({ x: -w + 0.25 + (i * (w * 2 - 0.5)) / cols(n), y: -0.6, z: -0.5, s: 1, sy: h * 2 + 1.6, rz: 0 }); for (let j = 0; j <= r; j++) cane.push({ x: 0, y: -h + 0.2 + (j * (h * 2 - 0.4)) / r, z: -0.36, s: 1, sy: w * 2 + 0.7, rz: Math.PI / 2 });
    { const q = new THREE.Mesh(merge(cane.map((c) => paint(at(rod(0.09, 0.09, c.sy, 8), c.x, c.y, c.z, 0, 0, c.rz), "#e3a55c"))), clay({ rim: 0.1 })); q.castShadow = true; g.add(q); outline(q, 0.03); } outline(many(g as unknown as THREE.Group, paint(new THREE.TorusGeometry(0.14, 0.05, 6, 12), "#fff0cf"), clay({ rim: 0 }), cane.slice(0, cols(n) + 1).flatMap((c) => cane.slice(cols(n) + 1).map((q) => ({ x: c.x, y: q.y, z: -0.3 })))), 0.025);
    { const f = new THREE.Mesh(merge([paint(new THREE.BoxGeometry(70, 6, 4), L.soil), paint(at(new THREE.BoxGeometry(70, 0.35, 4.1), 0, 3, 0), "#4fd3a0")]), clay({ rim: 0 })); f.position.y = -h - 4.5; g.add(f); }
    const load = new THREE.TextureLoader(), pic = new Map<string, THREE.Texture>(); t.pots.forEach((p, i) => { const s = spot(i, n), q = new THREE.Group(), d = new THREE.Mesh(merge([paint(new THREE.CylinderGeometry(0.74, 0.74, 0.16, 28).rotateX(Math.PI / 2), "#ffcf7a"), paint(at(new THREE.TorusGeometry(0.72, 0.075, 8, 30), 0, 0, 0), "#e8543f"), ...[0, 1, 2, 3, 4].map((k) => paint(new THREE.SphereGeometry(0.15, 12, 8).scale(1, 1.7, 0.3).translate(0, 0.25, 0).rotateZ((k / 5) * 6.283).translate(0, 0, 0.09), "#c9432f")), paint(at(new THREE.SphereGeometry(0.13, 12, 8), 0, 0, 0.06), "#fff0cf"), paint(at(new THREE.CircleGeometry(0.66, 28), 0, 0, -0.085, 0, Math.PI), "#fff6e0")]), clay({ rim: 0.1 })); d.castShadow = true;
      let x = pic.get(p); if (!x) { x = load.load(`/mb/items/${p}.webp`); x.colorSpace = THREE.SRGBColorSpace; pic.set(p, x); this.tex.push(x); } const im = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: x, transparent: true })); im.position.z = -0.12; q.add(d, im); outline(d, 0.04); q.position.set(s.x, s.y, 0.1); g.add(q); this.disc.push(q); this.a.push(t.won[i] >= 0 ? Math.PI : 0); this.swing.push(0); });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 8, 36), new THREE.MeshBasicMaterial({ color: "#ffd45a" })); g.add(this.ring);
    this.p = Array.from({ length: players }, (_, i) => fresh(i, n)); this.body = this.p.map((_, i) => { const b = hero((view.swapped && players < 2 ? 1 - i : i) as 0 | 1); for (const o of [b.kite, b.sling, b.legs, b.coat, b.chilli, b.wing, b.seed, b.puff, b.face.open]) o.visible = false; outline(b.root, 0.032); b.root.scale.setScalar(1.15); g.add(b.root); return b; });
  }
  /** Where the friend is on their own phone. */
  pal(x: number, y: number) { if (this.me < 0) return; const o = this.p[1 - this.me]; if (!o) return; o.vx = (x - o.x) * 9; o.vy = (y - o.y) * 9; if (Math.abs(x - o.x) > 0.05) o.dir = Math.sign(x - o.x); }
  set(g: Game) { this.game = g; }
  render(dt: number) {
    this.t += dt; const t = table(this.game, this.players), n = this.n, m = this.game.moves.length; if (m > this.seen) { const last = this.game.moves[m - 1], i = last % 100, who = Math.floor(last / 100); this.swing[i] = 1; if (this.p[who]) this.p[who].hit = 0.3; if (t.miss.length) this.miss = 1.25; else if (!t.up.length) { this.pop(i, "#ffd45a"); const o = t.won.findIndex((w, k) => w >= 0 && k !== i && t.pots[k] === t.pots[i]); if (o >= 0) this.pop(o, "#ffd45a"); } this.seen = m; } this.miss = Math.max(0, this.miss - dt);
    let mark = -1; this.p.forEach((c, i) => { const mine = this.me < 0 || this.me === i; if (mine) { const s = this.stick[this.me < 0 ? i : 0], o = this.p[1 - i] ?? null; climb(c, s, o, n, dt); const k = nearest(c.x, c.y, n), ok = k >= 0 && t.turn === i && !this.miss && legal(t, this.game.kind, i, k); if (ok) mark = k; if (s.hit) { s.hit = false; c.hit = 0.3; if (ok) { this.onNoise("bonk"); this.onHit(i, k); } else this.onNoise("whiff"); } } else { c.x += c.vx * dt; c.y += c.vy * dt; c.far += Math.hypot(c.vx, c.vy) * dt; c.vx = damp(c.vx, 0, 9, dt); c.vy = damp(c.vy, 0, 9, dt); c.hit = Math.max(0, c.hit - dt); }
      const b = this.body[i], w = Math.sin(c.far * 3.4), punch = c.hit > 0 ? Math.sin((1 - c.hit / 0.3) * Math.PI) : 0; b.root.position.set(c.x, c.y - 0.62, 0.72 + punch * 0.25); b.root.rotation.y = damp(b.root.rotation.y, c.dir > 0 ? -0.75 : Math.PI + 0.75, 12, dt); b.lean.rotation.z = -c.vx * 0.03 * c.dir; b.armL.rotation.set(0, 0, 2.3 + w * 0.55 - punch * 1.2); b.armR.rotation.set(0, 0, 2.3 - w * 0.55 - punch * 1.2); b.legL.rotation.z = -w * 0.6; b.legR.rotation.z = w * 0.6; b.root.scale.setScalar(1.15 * (1 + punch * 0.12)); b.tuft.forEach((q, k) => (q.rotation.x = Math.sin(this.t * 3 + k) * 0.08)); b.face.lids.forEach((l) => (l.scale.y = (this.t + i) % 3.4 < 0.12 ? 1 : 0.001)); });
    this.disc.forEach((d, i) => { const up = t.won[i] >= 0 || t.up.includes(i) || (this.miss > 0 && t.miss.includes(i)) || (t.over && this.game.kind === "gift"); this.a[i] = damp(this.a[i], up ? Math.PI : 0, 10, dt); this.swing[i] = damp(this.swing[i], 0, 3.2, dt); d.rotation.set(0, this.a[i], Math.sin(this.t * 1.4 + i) * 0.03 + Math.sin(this.t * 17) * this.swing[i] * 0.3); const k = 1 + this.swing[i] * 0.14; d.scale.setScalar(t.won[i] >= 0 && !t.over ? damp(d.scale.x, 0.72, 5, dt) : k); });
    this.ring.visible = mark >= 0; if (mark >= 0) { const s = spot(mark, n); this.ring.position.set(s.x, s.y, 0.16); this.ring.scale.setScalar(1 + Math.sin(this.t * 9) * 0.035); }
    this.bits = this.bits.filter((b) => { b.t += dt; b.vy -= 14 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.rotation.z += dt * 7; if (b.t < 0.8) return true; this.scene.remove(b.m); b.m.geometry.dispose(); (b.m.material as THREE.Material).dispose(); return false; });
    const { W, H } = this.view.size, as = W / H, r = Math.ceil(n / cols(n)), bw = cols(n) * GAP + 1.0, bh = r * GAP + 1.6, tall = as < 1, hh = tall ? Math.max(bw / as, bh / 0.62) : Math.max(bh / 0.9, bw / (as * 0.62)), d = hh / 2 / Math.tan((this.cam.fov * Math.PI) / 360), y = tall ? -hh * 0.07 : -0.25; this.cam.position.set(0, y + 1.2, d); this.cam.lookAt(0, y, 0); this.view.draw(this.scene, this.cam, d);
  }
  private pop(i: number, c: string) { const s = spot(i, this.n); for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.13, 5), new THREE.MeshBasicMaterial({ color: k % 3 ? c : "#ffffff", side: THREE.DoubleSide })); m.position.set(s.x, s.y, 1); const a = rnd(k * 3 + i) * 6.283; this.scene.add(m); this.bits.push({ m, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 + 3, t: 0 }); } }
  dispose() { this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); for (const x of ([] as THREE.Material[]).concat(m.material)) if (!x.userData.keep) x.dispose(); } }); for (const x of this.tex) x.dispose(); }
}
