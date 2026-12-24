/**
 * lib/gaffers/view/arena.ts — the Rooftop: a caged pitch on top of a city block
 * (Leo, 24 Dec 2026). All built in code: turf, lines, boards, cage, stands full of
 * fans, the city behind. The light tells the time: golden hour at kick-off, dusk
 * for the last minute, floodlit night in extra time (setMood 0..2).
 */
import type * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GOAL_HALF, HALF_L, HALF_W } from "../sim";

type T3 = typeof THREE;
export const BLUE = { shirt: "#2f7dff", trim: "#ffffff", glow: "#5aa2ff" };
export const ORANGE = { shirt: "#ff6d1f", trim: "#fff1dc", glow: "#ff9a4d" };
/** Picture metres: side 0 sits nearest the camera, so the engine's +y runs away from us. */
export const wx = (x: number) => x;
export const wz = (y: number) => -y;

export interface Arena {
  group: THREE.Group; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; flood: THREE.DirectionalLight;
  setMood(t: number): void; update(dt: number, t: number): void; cheer(side: 0 | 1 | -1, amount: number): void; nets: [THREE.Mesh, THREE.Mesh]; ripple(side: 0 | 1, x: number, y: number): void;
  sky: { top: THREE.Color; low: THREE.Color; fog: THREE.Color; rim: THREE.Color };
}

const rng = (s: number) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function turf(T: T3, q: number): THREE.CanvasTexture {
  const M = q >= 1 ? 46 : 32, m = 1.6, W = Math.round((HALF_W * 2 + m * 2) * M), H = Math.round((HALF_L * 2 + m * 2) * M);
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; const r = rng(7);
  const X = (x: number) => (x + HALF_W + m) * M, Y = (y: number) => (HALF_L + m - y) * M;
  // Mown bands, each half leaning very slightly to its own side's colour.
  for (let i = 0; i < 12; i++) { const y0 = -HALF_L + (i * HALF_L * 2) / 12; g.fillStyle = i % 2 ? "#4fae53" : "#5cbd5c"; g.fillRect(0, Y(y0 + HALF_L / 6), W, (HALF_L / 6) * M + 1); }
  g.fillStyle = "#3f9450"; g.fillRect(0, 0, W, Y(HALF_L)); g.fillRect(0, Y(-HALF_L), W, H); g.fillRect(0, 0, X(-HALF_W), H); g.fillRect(X(HALF_W), 0, W, H);
  let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "rgba(255,120,40,.13)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(30,110,255,.13)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // Blades, scuffs and the worn goalmouths.
  for (let i = 0; i < W * H * 0.018; i++) { const x = r() * W, y = r() * H; g.fillStyle = r() > 0.5 ? "rgba(255,255,170,.09)" : "rgba(10,60,30,.13)"; g.fillRect(x, y, 1.6, 2 + r() * 3); }
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = r() * 2.6; g.fillStyle = `rgba(150,132,72,${0.05 + r() * 0.06})`; g.beginPath(); g.ellipse(X(Math.cos(a) * d * 0.9), Y(s * (HALF_L - 1.2) + Math.sin(a) * d * 0.5), 18 + r() * 34, 10 + r() * 16, r() * 3, 0, 7); g.fill(); }
  // Painted lines, a little uneven like a real roof pitch.
  g.strokeStyle = "rgba(255,255,255,.93)"; g.lineWidth = 0.13 * M; g.lineCap = "butt";
  g.strokeRect(X(-HALF_W + 0.25), Y(HALF_L - 0.25), (HALF_W * 2 - 0.5) * M, (HALF_L * 2 - 0.5) * M);
  g.beginPath(); g.moveTo(X(-HALF_W + 0.25), Y(0)); g.lineTo(X(HALF_W - 0.25), Y(0)); g.stroke();
  g.beginPath(); g.arc(X(0), Y(0), 2.9 * M, 0, 7); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(X(0), Y(s * (HALF_L - 0.25)), 5.2 * M, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : Math.PI * 2); g.stroke(); g.fillStyle = "#fff"; g.beginPath(); g.arc(X(0), Y(s * (HALF_L - 6.6)), 0.14 * M, 0, 7); g.fill(); }
  // Our crest in the middle: a whistle-round badge.
  g.save(); g.translate(X(0), Y(0)); g.globalAlpha = 0.92; g.fillStyle = "#ffd23e"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = (i % 2 ? 0.62 : 1.45) * M; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.lineJoin = "round"; g.lineWidth = 0.34 * M; g.strokeStyle = "#ffd23e"; g.stroke(); g.fill();
  g.fillStyle = "#2b2340"; g.font = `900 ${1.25 * M}px "Arial Black", Impact, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("G", 0, 0.09 * M); g.restore();
  // Shade along the boards.
  for (const [x0, y0, x1, y1, w, h] of [[X(-HALF_W), 0, X(-HALF_W + 1.3), 0, W, H], [X(HALF_W), 0, X(HALF_W - 1.3), 0, W, H]] as const) { gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, "rgba(16,34,60,.34)"); gr.addColorStop(1, "rgba(16,34,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  gr = g.createLinearGradient(0, Y(HALF_L), 0, Y(HALF_L - 1.5)); gr.addColorStop(0, "rgba(16,34,60,.36)"); gr.addColorStop(1, "rgba(16,34,60,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function mesh(T: T3): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; g.strokeStyle = "#fff"; g.lineWidth = 5; g.beginPath(); g.moveTo(-4, -4); g.lineTo(68, 68); g.moveTo(68, -4); g.lineTo(-4, 68); g.stroke();
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
function boards(T: T3): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 128; const g = c.getContext("2d")!;
  const ads: [string, string, string][] = [["KNOWITBALL", "#ffd23e", "#2b2340"], ["PIE & MASH", "#c8372d", "#ffe9c7"], ["GAFFERS", "#2b2340", "#ffd23e"], ["TOE POKE BOOTS", "#17a78b", "#ffffff"], ["HALF-TIME ORANGES", "#ff8a1f", "#3a1606"], ["UP THE ROOF", "#5a3cff", "#ffffff"]];
  let x = 0; ads.forEach(([w, b, f], i) => { const W = 2048 / 6; g.fillStyle = b; g.fillRect(x, 0, W, 128); g.fillStyle = "rgba(255,255,255,.14)"; g.fillRect(x, 0, W, 12); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x, 112, W, 16); g.fillStyle = f; g.textAlign = "center"; g.textBaseline = "middle"; let s = 74; do { g.font = `900 ${s}px "Arial Black", Impact, sans-serif`; s -= 3; } while (g.measureText(w).width > W - 34); g.fillText(w, x + W / 2, 66); x += W; void i; });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t;
}

export function buildArena(T: T3, quality: number): Arena {
  const group = new T.Group(), R = rng(21), solids: THREE.BufferGeometry[] = [];
  /** A painted box: colour, softly darker towards the floor. */
  const paint = (g: THREE.BufferGeometry, col: string, low = 0.72) => {
    const p = g.attributes.position, c = new T.Color(col), a = new Float32Array(p.count * 3); g.computeBoundingBox(); const b = g.boundingBox!, h = Math.max(0.01, b.max.y - b.min.y);
    for (let i = 0; i < p.count; i++) { const k = low + (1 - low) * ((p.getY(i) - b.min.y) / h); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
    g.setAttribute("color", new T.BufferAttribute(a, 3)); g.deleteAttribute("uv"); return g.index ? g.toNonIndexed() : g;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, col: string, low?: number, ry = 0) => { const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); solids.push(paint(g, col, low)); };
  const tube = (r: number, h: number, x: number, y: number, z: number, col: string, r2 = r, seg = 10, rot?: [number, number, number]) => { const g = new T.CylinderGeometry(r2, r, h, seg); if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); } g.translate(x, y, z); solids.push(paint(g, col)); };

  // The pitch.
  const M = 1.6, pitch = new T.Mesh(new T.PlaneGeometry(HALF_W * 2 + M * 2, HALF_L * 2 + M * 2), new T.MeshStandardMaterial({ map: turf(T, quality), roughness: 0.95 }));
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; group.add(pitch);
  // The roof it stands on.
  const RW = 24, RL = 26;
  box(RW * 2, 1.4, RL * 2, 0, -0.75, 0, "#8a7f95", 0.6);
  for (let i = 0; i < 34; i++) { const x = (R() - 0.5) * RW * 1.9, z = (R() - 0.5) * RL * 1.9; if (Math.abs(x) < HALF_W + 2 && Math.abs(z) < HALF_L + 2) continue; box(1.5 + R() * 3, 0.03, 1.5 + R() * 3, x, -0.03, z, R() > 0.5 ? "#96899f" : "#7d7389", 1); }
  for (const s of [-1, 1]) { box(0.8, 1.5, RL * 2, s * (RW - 0.2), 0.4, 0, "#b06a55", 0.7); box(1.1, 0.25, RL * 2, s * (RW - 0.2), 1.25, 0, "#d9c7b5"); box(RW * 2, 1.5, 0.8, 0, 0.4, s * (RL - 0.2), "#b06a55", 0.7); box(RW * 2, 0.25, 1.1, 0, 1.25, s * (RL - 0.2), "#d9c7b5"); }

  // Boards and cage. Near end stays low so nothing hides the play.
  const BH = 0.85, bt = boards(T), bm = new T.MeshStandardMaterial({ map: bt, roughness: 0.55, emissive: "#ffffff", emissiveMap: bt, emissiveIntensity: 0.12 });
  const board = (len: number, x: number, z: number, ry: number, off: number) => { const g = new T.PlaneGeometry(len, BH); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 24) + off); const m = new T.Mesh(g, bm); m.position.set(x, BH / 2, z); m.rotation.y = ry; group.add(m); };
  const bx = HALF_W + 0.12, bz = HALF_L + 0.12;
  board(HALF_L * 2 + 0.2, -bx, 0, Math.PI / 2, 0.1); board(HALF_L * 2 + 0.2, bx, 0, -Math.PI / 2, 0.45);
  const side = HALF_W - GOAL_HALF - 0.05; board(side, -(GOAL_HALF + 0.05 + side / 2), -bz, 0, 0.17); board(side, GOAL_HALF + 0.05 + side / 2, -bz, 0, 0.5);
  for (const s of [-1, 1]) { box(0.22, BH + 0.02, HALF_L * 2 + 0.5, s * (bx + 0.13), BH / 2, 0, "#efe8dd", 0.8); for (const e of [-1, 1]) box(side, BH + 0.02, 0.22, e * (GOAL_HALF + 0.05 + side / 2), BH / 2, s * (bz + 0.13), "#efe8dd", 0.8); box(0.3, 0.12, HALF_L * 2 + 0.5, s * (bx + 0.13), BH + 0.06, 0, "#ffffff"); for (const e of [-1, 1]) box(side, 0.12, 0.3, e * (GOAL_HALF + 0.05 + side / 2), BH + 0.06, s * (bz + 0.13), "#ffffff"); }
  const CH = 3.4, post = "#3c4668";
  for (const s of [-1, 1]) { for (let i = 0; i <= 8; i++) { const z = -bz + (i * bz * 2) / 8, h = i > 6 ? CH - (i - 6) * 0.9 : CH; tube(0.07, h, s * (bx + 0.25), h / 2, z, post); } tube(0.05, bz * 1.5, s * (bx + 0.25), CH, -bz * 0.25, post, 0.05, 8, [Math.PI / 2, 0, 0]); }
  for (let i = 0; i <= 6; i++) { const x = -bx + (i * bx * 2) / 6; if (Math.abs(x) > GOAL_HALF) tube(0.07, CH, x, CH / 2, -bz - 0.25, post); } tube(0.05, bx * 2, 0, CH, -bz - 0.25, post, 0.05, 8, [0, 0, Math.PI / 2]); tube(0.05, bx * 2, 0, 2.75, -bz - 0.25, post, 0.05, 8, [0, 0, Math.PI / 2]);
  const mt = mesh(T), wire = (w: number, h: number, x: number, y: number, z: number, ry: number, op: number) => { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 2.2, uv.getY(i) * h * 2.2); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: "#aebbe0", alphaMap: mt, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; group.add(m); return m; };
  for (const s of [-1, 1]) wire(bz * 1.5, CH - BH, s * (bx + 0.25), (CH + BH) / 2, -bz * 0.25, Math.PI / 2, 0.26);
  for (const s of [-1, 1]) wire(bx - GOAL_HALF, CH - BH, s * (GOAL_HALF + (bx - GOAL_HALF) / 2), (CH + BH) / 2, -bz - 0.25, 0, 0.3); wire(GOAL_HALF * 2, CH - 2.5, 0, (CH + 2.5) / 2, -bz - 0.25, 0, 0.3);

  // Goals.
  const GH = 2.35, nets: THREE.Mesh[] = [], netU = [0, 1].map(() => ({ uHit: { value: new T.Vector3(0, 0, 0) } }));
  for (const k of [0, 1] as const) {
    const s = k === 0 ? 1 : -1, z = s * (HALF_L - 0.02), col = "#ffffff", back = 1.25; // k 0 = our goal, nearest
    for (const e of [-1, 1]) { tube(0.11, GH, e * GOAL_HALF, GH / 2, z, col, 0.11, 14); tube(0.06, GH * 0.8, e * GOAL_HALF, GH * 0.4, z + s * back, "#c9cede", 0.06); tube(0.05, back, e * GOAL_HALF, 0.05, z + (s * back) / 2, "#c9cede", 0.05, 8, [Math.PI / 2, 0, 0]); }
    tube(0.11, GOAL_HALF * 2 + 0.22, 0, GH, z, col, 0.11, 14, [0, 0, Math.PI / 2]);
    box(GOAL_HALF * 2, 0.04, back, 0, 0.01, z + (s * back) / 2, "#3d8a4c", 1);
    // A net that bulges where the ball hits it.
    const n = new T.PlaneGeometry(GOAL_HALF * 2, GH * 0.8 + back * 1.05, 22, 16), p = n.attributes.position, uv = n.attributes.uv, H = GH * 0.8 + back * 1.05;
    for (let i = 0; i < p.count; i++) { const h = p.getY(i) + H / 2, low = GH * 0.8; p.setXYZ(i, p.getX(i), Math.min(h, low) + Math.max(0, h - low) * 0.37, s * back - s * Math.max(0, h - low) * 0.92); uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 6); }
    n.computeVertexNormals(); const nm = new T.MeshBasicMaterial({ color: "#ffffff", alphaMap: mt, transparent: true, opacity: 0.62, depthWrite: false, side: T.DoubleSide });
    nm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, netU[k]); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uHit;").replace("#include <begin_vertex>", `#include <begin_vertex>\nfloat dd = distance(position.xy, uHit.xy); transformed.z += ${s.toFixed(1)} * uHit.z * exp(-dd * dd * 0.55);`); };
    const m = new T.Mesh(n, nm); m.position.set(0, 0, z); m.renderOrder = 2; group.add(m); nets.push(m);
    for (const e of [-1, 1]) { const w = wire(back, GH * 0.8, e * GOAL_HALF, GH * 0.4, z + (s * back) / 2, Math.PI / 2, 0.5); w.renderOrder = 2; }
  }

  // Stands with fans, both sides and behind the far goal.
  const fans: { x: number; y: number; z: number; ry: number; side: number }[] = [];
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { const x = s * (HALF_W + 2.2 + r * 1.15), y = 0.25 + r * 0.6; box(1.15, 0.5 + r * 0.6, 25, x, (0.5 + r * 0.6) / 2 - 0.1, -1.5, r % 2 ? "#5b5578" : "#6a638a", 0.55); for (let z = -13.4; z < 10.4; z += 0.98) if (R() > 0.1) fans.push({ x: x + (R() - 0.5) * 0.3, y: y + 0.15, z: z + (R() - 0.5) * 0.25, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, side: z > -1.5 + (R() - 0.5) * 3 ? 0 : 1 }); }
  for (let r = 0; r < 3; r++) { const z = -(HALF_L + 2.9 + r * 1.15), y = 0.25 + r * 0.6; box(19, 0.5 + r * 0.6, 1.15, 0, (0.5 + r * 0.6) / 2 - 0.1, z, r % 2 ? "#5b5578" : "#6a638a", 0.55); for (let x = -9; x < 9.2; x += 0.98) if (R() > 0.12) fans.push({ x: x + (R() - 0.5) * 0.3, y: y + 0.15, z, ry: 0, side: 1 }); }
  // A fan: a rounded body and a big head, arms up when it kicks off. All in two draws.
  const bodyG = new T.CapsuleGeometry(0.24, 0.32, 3, 9); bodyG.translate(0, 0.42, 0); const headG = new T.SphereGeometry(0.235, 11, 9); headG.translate(0, 1.0, 0.02);
  const fanU = { uT: { value: 0 }, uJoy: { value: new T.Vector2(0.12, 0.12) } };
  const fanMat = () => { const m = new T.MeshStandardMaterial({ roughness: 0.85 }); m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, fanU); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT; uniform vec2 uJoy; attribute vec2 aFan;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat joy = aFan.y < 0.5 ? uJoy.x : uJoy.y; float bob = abs(sin(uT * (3.2 + fract(aFan.x * 7.3) * 2.2) + aFan.x * 6.28)); transformed.y += bob * joy * 0.62; transformed.x += sin(uT * 2.1 + aFan.x * 9.0) * 0.035 * (1.0 + joy * 2.0); transformed.y *= 1.0 + (bob - 0.5) * joy * 0.16;"); }; return m; };
  const skins = ["#f3c9a8", "#eab58e", "#cf9264", "#9a6040", "#6b412c"], hats = ["#2b2340", "#ffd23e", "#ffffff", "#c8372d"];
  const ib = new T.InstancedMesh(bodyG, fanMat(), fans.length), ih = new T.InstancedMesh(headG, fanMat(), fans.length), capG = new T.SphereGeometry(0.252, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52); capG.translate(0, 1.02, 0); const ic = new T.InstancedMesh(capG, fanMat(), fans.length);
  const o = new T.Object3D(), af = new Float32Array(fans.length * 2), col = new T.Color(); fans.forEach((f, i) => { o.position.set(f.x, f.y, f.z); o.rotation.y = f.ry + (R() - 0.5) * 0.5; const k = 0.92 + R() * 0.2; o.scale.set(k, k * (0.94 + R() * 0.12), k); o.updateMatrix(); for (const m of [ib, ih, ic]) m.setMatrixAt(i, o.matrix); af[i * 2] = R(); af[i * 2 + 1] = f.side;
    const team = f.side === 0 ? BLUE : ORANGE, u = R(); ib.setColorAt(i, col.set(u < 0.66 ? team.shirt : u < 0.8 ? "#ffffff" : ["#ffd23e", "#8b7fb0", "#3a8f7b", "#d65b7c"][Math.floor(R() * 4)]).multiplyScalar(0.8 + R() * 0.25)); ih.setColorAt(i, col.set(skins[Math.floor(R() * 5)])); ic.setColorAt(i, col.set(R() < 0.35 ? (f.side === 0 ? BLUE.shirt : ORANGE.shirt) : R() < 0.3 ? hats[Math.floor(R() * 4)] : ["#2a1d18", "#4a2c18", "#8a5a2a", "#1b1214", "#c98a2b"][Math.floor(R() * 5)])); });
  for (const m of [ib, ih, ic]) { m.geometry.setAttribute("aFan", new T.InstancedBufferAttribute(af, 2)); m.frustumCulled = false; group.add(m); }
  // Flags on sticks.
  for (const [x, z, c] of [[-13.6, 8, BLUE.shirt], [13.4, 5, BLUE.shirt], [-13.4, -8, ORANGE.shirt], [13.6, -9.5, ORANGE.shirt], [-4, -20.6, ORANGE.shirt], [5, -20.4, ORANGE.shirt]] as const) { tube(0.04, 3, x, 3.2, z, "#e9e2d2"); const fg = new T.PlaneGeometry(1.7, 1, 8, 3); fg.translate(0.85, 0, 0); const fm = new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.8 }); fm.onBeforeCompile = (sh) => { sh.uniforms.uT = fanU.uT; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += sin(position.x * 3.4 - uT * 6.0) * 0.16 * position.x; transformed.y += sin(position.x * 2.2 - uT * 5.0) * 0.06 * position.x;"); }; const f = new T.Mesh(fg, fm); f.position.set(x, 4.2, z); f.rotation.y = -0.35; group.add(f); }

  // Floodlights, one at each corner, with a glow that comes up with the dark.
  const glowT = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,250,225,.62)"); gr.addColorStop(0.5, "rgba(255,235,190,.13)"); gr.addColorStop(1, "rgba(255,230,180,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const glows: THREE.Sprite[] = [], lampM = new T.MeshBasicMaterial({ color: "#fff6da" });
  for (const [x, z] of [[-15.6, -15], [15.6, -15], [-16.2, 13.5], [16.2, 13.5]] as const) { tube(0.2, 10, x, 5, z, "#454f73", 0.13); box(2.5, 1.5, 0.35, x, 10.2, z, "#39425f", 0.8, Math.atan2(-x, -z)); for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.SphereGeometry(0.27, 8, 6), lampM), a = Math.atan2(-x, -z), u = ((i % 3) - 1) * 0.75, vv = i < 3 ? 0.34 : -0.34; l.position.set(x + Math.cos(a) * u + Math.sin(a) * 0.24, 10.2 + vv, z - Math.sin(a) * u + Math.cos(a) * 0.24); group.add(l); } const sp = new T.Sprite(new T.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: "#ffe9b8" })); sp.position.set(x * 0.985, 10.2, z * 0.985); sp.scale.setScalar(8); group.add(sp); glows.push(sp); }
  // Strings of bulbs from pole to pole.
  const bulbs: THREE.Vector3[] = []; for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const f = i / 21, z = -15 + f * 28.5; bulbs.push(new T.Vector3(s * (15.6 + f * 0.6), 6.6 - Math.sin(f * Math.PI) * 1.9, z)); } for (let i = 0; i < 24; i++) { const f = i / 23; bulbs.push(new T.Vector3(-15.6 + f * 31.2, 7.4 - Math.sin(f * Math.PI) * 1.6, -15.2)); }
  const bi = new T.InstancedMesh(new T.SphereGeometry(0.11, 7, 5), new T.MeshBasicMaterial({ color: "#ffffff" }), bulbs.length), bc = ["#ffd98a", "#ff9ec4", "#8fd6ff", "#c4ff9e"]; bulbs.forEach((b, i) => { o.position.copy(b); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); bi.setMatrixAt(i, o.matrix); bi.setColorAt(i, col.set(bc[i % 4])); }); group.add(bi);

  // Rooftop clutter: water tank, air units, vents, a stairwell, crates, washing line.
  tube(1.9, 3, -19.5, 3.4, -18.5, "#a8683f", 1.9, 16); const cone = new T.ConeGeometry(2.15, 1.3, 16); cone.translate(-19.5, 5.5, -18.5); solids.push(paint(cone, "#6f4a38")); for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) tube(0.12, 2, -19.5 + a, 1, -18.5 + b, "#4d4358"); for (const y of [2.5, 3.4, 4.3]) { const h = new T.TorusGeometry(1.92, 0.05, 6, 20); h.rotateX(Math.PI / 2); h.translate(-19.5, y, -18.5); solids.push(paint(h, "#5a3d2f", 1)); }
  const ac = (x: number, z: number, s = 1) => { box(2.4 * s, 1.5 * s, 1.8 * s, x, 0.75 * s, z, "#c3c0cf", 0.68); tube(0.62 * s, 0.12, x, 1.55 * s, z, "#6e6a80", 0.62 * s, 16); box(2.2 * s, 0.12, 1.82 * s, x, 0.5 * s, z, "#9d99ad", 1); };
  ac(18.5, -19); ac(21, -16.5, 0.8); ac(19.5, 16.5, 1.1); ac(-20, 12.5); ac(-19.5, 17.5, 0.8); ac(20.5, 3, 0.9); ac(-21, -3, 0.9);
  box(5, 3.6, 4, 19.5, 1.8, -23, "#b87a63", 0.7); box(5.5, 0.3, 4.5, 19.5, 3.7, -23, "#d9c7b5"); box(1.3, 2.3, 0.1, 18.8, 1.15, -20.95, "#3f7f8c");
  for (let i = 0; i < 9; i++) box(0.9, 0.7, 0.9, -13 + i * 0.0 + (i % 3) * 1.0, 0.35 + Math.floor(i / 3) * 0.7, 19.5 + (i % 2) * 0.12, ["#c98a3f", "#b5742d", "#d79b52"][i % 3], 0.7, (R() - 0.5) * 0.3);
  tube(0.45, 1.9, 15.2, 0.95, 20, "#8f8ca0", 0.45, 12); tube(0.62, 0.3, 15.2, 2, 20, "#6e6a80", 0.62, 12); tube(0.3, 1.3, 17, 0.65, 21, "#8f8ca0", 0.3, 12);
  // Behind the far stand: a lit sign.
  const sc = document.createElement("canvas"); sc.width = 1024; sc.height = 220; const sg = sc.getContext("2d")!; sg.font = '900 190px "Arial Black", Impact, sans-serif'; sg.textAlign = "center"; sg.textBaseline = "middle"; sg.lineJoin = "round"; sg.shadowColor = "#ff5fa2"; sg.shadowBlur = 26; sg.strokeStyle = "#ff5fa2"; sg.lineWidth = 16; sg.strokeText("GAFFERS", 512, 118); sg.shadowBlur = 0; sg.fillStyle = "#fff3d6"; sg.fillText("GAFFERS", 512, 118);
  const st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace; const sign = new T.Mesh(new T.PlaneGeometry(13, 2.8), new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); sign.position.set(0, 5.3, -(HALF_L + 7)); group.add(sign); for (const x of [-6, 6]) tube(0.13, 6.5, x, 3.2, -(HALF_L + 7.2), "#454f73"); tube(0.1, 13, 0, 3.75, -(HALF_L + 7.15), "#454f73", 0.1, 8, [0, 0, Math.PI / 2]);

  const solid = new T.Mesh(mergeGeometries(solids), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })); solid.receiveShadow = false; group.add(solid);

  // The city: blocks with lit windows, drawn in one go.
  const N = quality >= 1 ? 190 : 120, bg = new T.BoxGeometry(1, 1, 1); bg.translate(0, -0.5, 0); const cityU = { uLit: { value: 0.35 } };
  const cm = new T.MeshStandardMaterial({ roughness: 0.9 }); cm.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, cityU); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; varying vec3 vBN; varying float vS; varying float vTop;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 scl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vB = position * scl; vBN = normal; vS = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.71; vTop = -position.y * scl.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLit; varying vec3 vB; varying vec3 vBN; varying float vS; varying float vTop; float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }").replace("#include <emissivemap_fragment>", `
      if (abs(vBN.y) < 0.5) { vec2 w = vec2(abs(vBN.x) > 0.5 ? vB.z : vB.x, vB.y) / vec2(1.25, 1.65); vec2 id = floor(w), f = fract(w); float win = step(0.24, f.x) * step(f.x, 0.76) * step(0.22, f.y) * step(f.y, 0.74); float on = step(hs(id + floor(vS * 10.0)), uLit) * step(1.2, vTop); vec3 lamp = mix(vec3(1.0, 0.74, 0.36), vec3(1.0, 0.92, 0.72), hs(id * 1.7 + vS)); totalEmissiveRadiance += lamp * win * on * (0.55 + uLit * 0.7); diffuseColor.rgb *= 1.0 - win * 0.38; diffuseColor.rgb *= 1.0 - smoothstep(4.0, 40.0, vTop) * 0.55; }`); };
  const city = new T.InstancedMesh(bg, cm, N); const cols = ["#8d6f8f", "#a77b7a", "#6f6a99", "#b88b74", "#5f6b95", "#94728a"]; let n = 0; while (n < N) { const a = R() * Math.PI * 2, d = 34 + R() * R() * 105, x = Math.cos(a) * d, z = Math.sin(a) * d * 1.05 - 8; if (Math.abs(x) < RW + 6 && Math.abs(z) < RL + 6) continue; const w = 6 + R() * 9, dp = 6 + R() * 9, top = z < -20 ? -7 + R() * 13 + (d > 80 ? 9 : 0) : -9 + R() * 7; o.position.set(x, top, z); o.rotation.set(0, Math.round(R() * 3) * 0.12, 0); o.scale.set(w, 70, dp); o.updateMatrix(); city.setMatrixAt(n, o.matrix); city.setColorAt(n, col.set(cols[Math.floor(R() * 6)]).multiplyScalar(0.8 + R() * 0.4)); n++; } city.frustumCulled = false; group.add(city);

  const street = new T.Mesh(new T.PlaneGeometry(420, 420), new T.MeshBasicMaterial({ color: "#5d4a72" })); street.rotation.x = -Math.PI / 2; street.position.y = -46; group.add(street);

  // Light.
  const hemi = new T.HemisphereLight("#cfe0ff", "#6b5a8a", 1.5), sun = new T.DirectionalLight("#ffe2b0", 3.1), flood = new T.DirectionalLight("#dbe8ff", 0); sun.position.set(-11, 17, 7); flood.position.set(9, 18, 3); sun.castShadow = true; const S = quality >= 1 ? 2048 : 1024; sun.shadow.mapSize.set(S, S); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 17, bottom: -17, near: 2, far: 48 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; group.add(hemi, sun, sun.target, flood);
  const sky = { top: new T.Color(), low: new T.Color(), fog: new T.Color(), rim: new T.Color() };
  // Golden hour, dusk, night.
  const MOODS = [
    { hemi: "#dfe6ff", ground: "#7a6290", hi: 1.55, sun: "#ffdc9e", si: 3.3, fl: 0.15, top: "#6fa7e8", low: "#ffcf9a", fog: "#eebd9e", rim: "#ffd9a8", lit: 0.24, glow: 0.18 },
    { hemi: "#c3b6ff", ground: "#6a4a7e", hi: 1.5, sun: "#ff9d6b", si: 2.6, fl: 0.7, top: "#4a4f9f", low: "#ff9d86", fog: "#b77fa0", rim: "#ffb09a", lit: 0.42, glow: 0.62 },
    { hemi: "#8fa4ff", ground: "#3c3668", hi: 1.25, sun: "#e4ecff", si: 2.7, fl: 1.35, top: "#12163c", low: "#443f86", fog: "#2f3067", rim: "#a9c2ff", lit: 0.62, glow: 1 },
  ];
  const A = new T.Color(), B = new T.Color(); let joy = [0.12, 0.12], hit = [0, 0];
  const arena: Arena = {
    group, sun, hemi, flood, sky, nets: nets as [THREE.Mesh, THREE.Mesh],
    setMood(t) { const i = Math.min(1, Math.floor(t)), f = Math.min(1, t - i), a = MOODS[i], b = MOODS[i + 1], c = (x: string, y: string) => A.set(x).lerp(B.set(y), f), l = (x: number, y: number) => x + (y - x) * f;
      hemi.color.copy(c(a.hemi, b.hemi)); hemi.groundColor.copy(c(a.ground, b.ground)); hemi.intensity = l(a.hi, b.hi); sun.color.copy(c(a.sun, b.sun)); sun.intensity = l(a.si, b.si); flood.intensity = l(a.fl, b.fl); sky.top.copy(c(a.top, b.top)); sky.low.copy(c(a.low, b.low)); sky.fog.copy(c(a.fog, b.fog)); sky.rim.copy(c(a.rim, b.rim)); cityU.uLit.value = l(a.lit, b.lit); const g = l(a.glow, b.glow); for (const s of glows) { s.material.opacity = g; s.scale.setScalar(5 + g * 6); } bm.emissiveIntensity = 0.08 + g * 0.3; lampM.color.set("#fff6da").multiplyScalar(0.75 + g * 0.6); },
    update(dt, t) { fanU.uT.value = t; for (const k of [0, 1]) { joy[k] += (0.12 - joy[k]) * Math.min(1, dt * 0.55); hit[k] *= Math.exp(-dt * 4.2); netU[k].uHit.value.z = hit[k] * Math.cos((1 - hit[k]) * 14); } fanU.uJoy.value.set(joy[0], joy[1]); },
    cheer(side, amount) { if (side !== 1) joy[0] = Math.min(1, Math.max(joy[0], amount)); if (side !== 0) joy[1] = Math.min(1, Math.max(joy[1], amount)); },
    ripple(side, x, y) { hit[side] = 1; netU[side].uHit.value.set(x, y, 1); },
  };
  arena.setMood(0); return arena;
}
export function skyDome(T: T3, a: Arena): THREE.Mesh {
  const m = new T.Mesh(new T.SphereGeometry(180, 20, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uTop: { value: a.sky.top }, uLow: { value: a.sky.low } }, vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform vec3 uTop; uniform vec3 uLow; varying float h; void main(){ gl_FragColor = vec4(mix(uLow, uTop, smoothstep(-0.12, 0.42, h)), 1.0);\n#include <colorspace_fragment>\n}" }));
  m.renderOrder = -1; m.frustumCulled = false; return m;
}
