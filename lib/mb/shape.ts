/**
 * lib/mb/shape.ts — tools for modelling things that look grown and hand-made instead of put together from balls and
 * sticks (Mikey, 26 Dec 2026: "we don't want these basic shapes, we want proper designs"): stems that bend and taper,
 * leaves that cup and ruffle, planks with worn edges, and drawn wood, brick and cloth to go on them.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { C, clay, fade, merge, noise, paint, rnd } from "./clay";
export type V = [number, number, number];
export const v3 = (p: V) => new THREE.Vector3(...p);
/** A bending stem, thick where `r` says so (0 at the foot, 1 at the tip). */
export function stem(pts: V[], r: (u: number) => number, seg = 14, round = 7): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map(v3)), f = c.computeFrenetFrames(seg, false), pos: number[] = [], uv: number[] = [], idx: number[] = [], q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const u = i / seg, p = c.getPointAt(u), R = r(u); for (let j = 0; j <= round; j++) { const a = (j / round) * Math.PI * 2; q.copy(p).addScaledVector(f.normals[i], Math.cos(a) * R).addScaledVector(f.binormals[i], Math.sin(a) * R); pos.push(q.x, q.y, q.z); uv.push(j / round, u * 2); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < round; j++) { const a = i * (round + 1) + j, b = a + round + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const taper = (a: number, b: number) => (u: number) => a + (b - a) * u;
/** A leaf with a middle vein: `cup` folds it, `curl` bends it back over its length, `ruf` waves the edge. Points up from its foot. */
export function leaf(w: number, h: number, o: { cup?: number; curl?: number; ruf?: number; n?: number; m?: number; tip?: number } = {}): THREE.BufferGeometry {
  const n = o.n ?? 6, m = o.m ?? 4, cup = o.cup ?? 0.3, curl = o.curl ?? 0.4, ruf = o.ruf ?? 0, tip = o.tip ?? 0.85, pos: number[] = [], uv: number[] = [], idx: number[] = []; let y = 0, z = 0;
  for (let i = 0; i <= n; i++) { const u = i / n, a = curl * u * 1.6, W = w * Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.pow(u, tip) * 0.93 + 0.055)), 0.75); if (i) { y += (h / n) * Math.cos(a); z -= (h / n) * Math.sin(a); } for (let j = 0; j <= m; j++) { const s = (j / m) * 2 - 1, wave = ruf * w * Math.sin(u * 17 + s * 2.2) * s * s * s * s; pos.push(s * W * (1 - cup * 0.18 * s * s), y + wave * 0.35, z + cup * W * s * s + wave); uv.push(3 + s, u); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Put something somewhere: turned (z, then x, then y), then moved. */
export const set = (g: THREE.BufferGeometry, p: V, r: V = [0, 0, 0], s: number | V = 1) => { const k: V = typeof s === "number" ? [s, s, s] : s; return g.applyMatrix4(new THREE.Matrix4().compose(v3(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], "YXZ")), v3(k))); };
/** Push the surface about a little, so nothing is perfectly round or square. */
export function wob(g: THREE.BufferGeometry, amt: number, freq = 1.7, seed = 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + (noise(y * freq + seed, z * freq + 3) - 0.5) * amt * 2, y + (noise(x * freq + 7, z * freq + seed) - 0.5) * amt * 2, z + (noise(x * freq + seed + 11, y * freq) - 0.5) * amt * 2); } if (g.index) g.computeVertexNormals(); return g; }
/** A worn block: soft corners, slightly out of true. */
export const block = (w: number, h: number, d: number, r = 0.06, amt = 0.02, seed = 0) => wob(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), amt, 1.3, seed);
/** A flat outline given thickness and a soft edge. */
export function cut(pts: [number, number][], deep: number, bevel = 0.05, smooth = true) { const s = new THREE.Shape(); if (smooth) { s.moveTo(...pts[0]); s.splineThru(pts.slice(1).concat([pts[0]]).map(([x, y]) => new THREE.Vector2(x, y))); } else { s.setFromPoints(pts.map(([x, y]) => new THREE.Vector2(x, y))); } return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 4, steps: 1 }).translate(0, 0, -deep / 2); }
/** Turned on a wheel; `rib` gives it ribs, like a pumpkin. */
export function turned(pts: [number, number][], n = 22, rib?: { k: number; deep: number }) { /* drawn from the top down? then the other way, or it would be inside out */ if (pts.reduce((k, [x, y], i) => { const [X, Y] = pts[i + 1] ?? [0, y]; return k + x * Y - X * y; }, -pts[0][0] * pts[0][1]) < 0) pts = [...pts].reverse(); const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(pts.length * 2).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)), n); if (rib) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - rib.deep * Math.pow(Math.abs(Math.cos((a * rib.k) / 2)), 5); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); } return g; }

/* ── what they are made of ── */
export type Stuff = "paint" | "wood" | "leaf" | "metal" | "brick" | "glow" | "cloth";
const drawn = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; f(cv.getContext("2d")!); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
/** Near-white pictures: the colour comes from the thing itself. */
const wood = () => drawn(128, 256, (c) => { c.fillStyle = "#f6f0ea"; c.fillRect(0, 0, 128, 256); for (let i = 0; i < 26; i++) { const x = rnd(i) * 128, k = rnd(i * 3); c.strokeStyle = k > 0.55 ? "#b99d8c" : "#d8c4b6"; c.lineWidth = 1 + k * 2.6; c.beginPath(); for (let y = -4; y <= 260; y += 16) c.lineTo(x + Math.sin((y / 256) * Math.PI * 2 + i) * 4 * k + Math.sin((y / 256) * Math.PI * 4 + i * 2) * 1.5, y); c.stroke(); } for (const [x, y] of [[34, 70], [92, 180]]) for (let r = 3; r > 0; r--) { c.strokeStyle = "#a88672"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r * 2.6, r * 4.6, 0, 0, 7); c.stroke(); } });
const brick = () => drawn(256, 256, (c) => { c.fillStyle = "#c9b4b0"; c.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) { const x = i * 64 + (r % 2) * 32, y = r * 32, k = rnd(r * 7 + ((i + 4) % 4) * 3); c.fillStyle = k > 0.7 ? "#ffffff" : k > 0.35 ? "#efe2de" : "#dccbc6"; c.beginPath(); c.roundRect(x + 2.5, y + 2.5, 59, 27, 6); c.fill(); c.fillStyle = "#ffffff70"; c.fillRect(x + 7, y + 5, 48, 3); c.fillStyle = "#8a6a6640"; c.fillRect(x + 6, y + 25, 50, 3); if (k > 0.5) { c.fillStyle = "#a07f7a70"; c.beginPath(); c.arc(x + 20 + k * 20, y + 16, 2.4, 0, 7); c.fill(); } } });
const cloth = () => drawn(128, 128, (c) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#00000014"; c.lineWidth = 2; for (let i = 0; i < 128; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } });
/**
 * Shadows on the map read the shadow picture 4 times a dot, not 25. A third of the map's time went on the soft reading
 * (measured 26 Dec 2026: 64 of 270 ms a picture on a machine with no graphics chip), and here nothing that throws a shadow moves.
 */
const SHADE = THREE.ShaderChunk.shadowmap_pars_fragment.replace("#if defined( SHADOWMAP_TYPE_PCF )", "#if 0").replace("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", "#elif 0").replace("shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );", "vec2 tx = 0.75 / shadowMapSize; shadow = ( texture2DCompare( shadowMap, shadowCoord.xy + vec2( -tx.x, -tx.y * 0.4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( tx.x * 0.4, -tx.y ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( tx.x, tx.y * 0.4 ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( -tx.x * 0.4, tx.y ), shadowCoord.z ) ) * 0.25;");
export function lightShade<T extends THREE.Material>(m: T): T { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace("#include <shadowmap_pars_fragment>", SHADE); }; m.customProgramCacheKey = () => key + "/ls"; return m; }
export const stuffs = (): Record<Stuff, THREE.Material> => ({ paint: clay({ roughness: 0.62, rim: 0.4 }), wood: clay({ roughness: 0.85, rim: 0.3, map: wood() }), leaf: clay({ roughness: 0.7, side: THREE.DoubleSide, sway: 0.16, leaf: true, rim: 0.4 }), metal: clay({ roughness: 0.26, metalness: 0.45, rim: 0.5 }), brick: clay({ roughness: 0.92, rim: 0.2, map: brick() }), cloth: clay({ roughness: 0.95, side: THREE.DoubleSide, map: cloth(), rim: 0.35 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) });
/** Pieces gathered by what they are made of, then joined up: one thing is only ever a few drawings. */
export class Heap {
  private l = new Map<Stuff, THREE.BufferGeometry[]>();
  add(s: Stuff, g: THREE.BufferGeometry, col?: string | [string, string]) { const q = col === undefined ? g : typeof col === "string" ? paint(g, col) : fade(g, col[0], col[1]); if (!q.attributes.color) paint(q, "#ffffff"); const l = this.l.get(s); if (l) l.push(q); else this.l.set(s, [q]); return this; }
  group(m: Record<Stuff, THREE.Material>) { const g = new THREE.Group(); for (const [s, l] of Array.from(this.l)) { const o = new THREE.Mesh(merge(l), m[s]); o.castShadow = s !== "glow"; o.receiveShadow = s !== "glow"; o.userData.stuff = s; g.add(o); } return g; }
  /** Everything as one shape, for planting many of. */
  one(s: Stuff) { return merge(this.l.get(s) ?? []); }
  has(s: Stuff) { return this.l.has(s); }
}
export { C };
