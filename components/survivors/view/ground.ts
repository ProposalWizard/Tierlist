/** The marshes at night: one football pitch after another for ever, mown in stripes, limed by hand, worn out in the goalmouths; masts, benches and long grass in between. */
import * as THREE from "three";
import { TILE } from "@/lib/survivors/run";
import { makeRng } from "@/lib/star/play3d/rng";
import { Carve } from "./figure";
import { LIGHT } from "./men";

/** Blades, thousands of them, painted once: light in the first channel, how brown in the second, how tall in the third. */
function blades(size = 512): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d")!, R = makeRng(5); x.fillStyle = "rgb(120,60,90)"; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) { const px = R() * size, py = R() * size, l = 7 + R() * 15, a = -Math.PI / 2 + (R() - 0.5) * 1.5, v = 78 + R() * 120 * (0.35 + (i / 9000) * 0.65), b = 30 + R() * 90; x.strokeStyle = `rgba(${v | 0},${b | 0},${(R() * 255) | 0},.8)`; x.lineWidth = 1 + R() * 1.5; for (const ox of [0, size, -size]) for (const oy of [0, size, -size]) { if (px + ox < -30 || px + ox > size + 30 || py + oy < -30 || py + oy > size + 30) continue; x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + Math.cos(a) * l * 0.5, py + oy + Math.sin(a) * l * 0.6, px + ox + Math.cos(a + 0.4) * l, py + oy + Math.sin(a + 0.4) * l); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
/** what stands about, one draw a kind */
export const PLAIN = `varying vec3 vN, vP, vC; varying float vA;`;
export function plain(inst = true) { return new THREE.ShaderMaterial({ vertexShader: `attribute vec4 aTint; ${PLAIN} void main(){ mat4 m = modelMatrix${inst ? " * instanceMatrix" : ""}; vec4 w = m * vec4(position, 1.); vN = mat3(m) * normal; vP = w.xyz; vC = aTint.rgb; vA = aTint.a; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `${PLAIN} ${LIGHT} void main(){ vec3 o = vA > 1.5 ? vC * 2.2 : floodlit(vC, normalize(vN), normalize(cameraPosition - vP), min(1., vA)); gl_FragColor = vec4(o, 1.);\n#include <colorspace_fragment>\n}` }); }
/** Pieces in their own colours, joined up. */
export class Pieces {
  private c = new Carve(); private col: number[] = [];
  put(hex: string, f: (c: Carve) => void, a = 1) { const n = this.c.p.length / 3; f(this.c); const q = new THREE.Color(hex); for (let i = n; i < this.c.p.length / 3; i++) this.col.push(q.r, q.g, q.b, a); return this; }
  box(hex: string, x: number, y: number, z: number, w: number, h: number, d: number, a = 1, ry = 0, rx = 0) { return this.put(hex, (c) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.translate(x, y + h / 2, z); c.take(g, 0, 0); }, a); }
  tube(hex: string, x: number, y: number, z: number, r0: number, r1: number, h: number, n = 8, a = 1) { return this.put(hex, (c) => { const g = new THREE.CylinderGeometry(r1, r0, h, n); g.translate(x, y + h / 2, z); c.take(g, 0, 0); }, a); }
  done() { const g = this.c.done(); g.deleteAttribute("aWhat"); g.setAttribute("aTint", new THREE.Float32BufferAttribute(this.col, 4)); return g; }
}
function furniture(): THREE.BufferGeometry { // round one pitch: masts at its corners, benches either side of halfway, flags
  const p = new Pieces(), w = TILE.pw / 2, l = TILE.pl / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (w + 3.1), z = sz * (l - 6), t = Math.atan2(-x, -z); p.tube("#6b747a", x, 0, z, 0.16, 0.08, 9, 7); p.tube("#8f8a7c", x, 0, z, 0.42, 0.36, 0.5, 8); p.box("#2b3238", x, 8.6, z, 2.2, 1.15, 0.22, 1, t); for (let i = 0; i < 6; i++) { const a = ((i % 3) - 1) * 0.68, h = 8.72 + Math.floor(i / 3) * 0.5; p.box("#fff3cf", x + Math.cos(t) * a + Math.sin(t) * 0.12, h, z - Math.sin(t) * a + Math.cos(t) * 0.12, 0.54, 0.38, 0.1, 2, t); }
    const fx = sx * w, fz = sz * l; p.tube("#f0ead8", fx, 0, fz, 0.045, 0.035, 1.9, 6); p.box("#c9372c", fx + 0.33, 1.42, fz, 0.62, 0.44, 0.03, 1); }
  // benches, not dugouts: a roof would hide whoever runs behind it
  for (const s of [-1, 1]) { const x = -(w + 3.2), z = s * 6.5; p.box("#a9763f", x, 0.5, z, 0.5, 0.09, 4.1); p.box("#a9763f", x - 0.3, 0.72, z, 0.07, 0.26, 4.1); for (const e of [-1.6, 0, 1.6]) { p.box("#39454a", x, 0, z + e, 0.4, 0.5, 0.08); p.box("#39454a", x - 0.27, 0, z + e, 0.06, 1, 0.08); } p.box("#2f7a86", x + 0.05, 0.6, z + 1.2, 0.34, 0.16, 0.6, 1, 0.3); p.box("#c9372c", x, 0, z - 2.7, 0.6, 0.4, 0.42, 1, 0.4); }
  // left where somebody dropped them: bibs in a heap, water, cones
  const bx = w + 2.6; for (let i = 0; i < 5; i++) p.put(["#d9692a", "#e6a823", "#d9692a", "#7fc4de", "#e6a823"][i], (c) => c.blob(0, 0, bx + (i % 3) * 0.34, 0.1 + (i > 2 ? 0.14 : 0), 5 + Math.floor(i / 2) * 0.32, 0.34, 0.12, 0.26, 7, 5, [0, i * 1.3, 0.1])); p.box("#b9c4c4", bx + 0.1, 0, 7.4, 0.95, 0.34, 0.6, 1, 0.3); for (let i = 0; i < 6; i++) p.tube(i % 2 ? "#7fc4de" : "#dfe8e4", bx - 0.2 + (i % 3) * 0.3, 0.2, 7.25 + Math.floor(i / 3) * 0.3, 0.09, 0.07, 0.4, 7); for (let i = 0; i < 4; i++) { p.tube("#e8702a", bx + Math.sin(i * 2.1) * 0.8, 0, -4 - i * 1.5, 0.2, 0.04, 0.5, 9); p.box("#e8702a", bx + Math.sin(i * 2.1) * 0.8, 0, -4 - i * 1.5, 0.46, 0.05, 0.46, 1, i); }
  return p.done();
}
function tuft() { const g = new THREE.BufferGeometry(), P: number[] = [], C: number[] = [], N: number[] = [], R = makeRng(3), a = new THREE.Color("#2f5a2a"), b = new THREE.Color("#8fae4c"); for (let i = 0; i < 9; i++) { const t = (i / 9) * 6.28 + R(), r = 0.05 + R() * 0.16, x = Math.cos(t) * r, z = Math.sin(t) * r, h = 0.34 + R() * 0.4, w = 0.045, lx = Math.cos(t) * h * 0.5, lz = Math.sin(t) * h * 0.5, sx = Math.sin(t) * w, sz = -Math.cos(t) * w; P.push(x - sx, 0, z - sz, x + sx, 0, z + sz, x + lx, h, z + lz); for (let k = 0; k < 3; k++) { N.push(0, 0.9, 0.44); (k < 2 ? a : b).toArray(C, C.length); C.push(k < 2 ? 0.7 : 1); } } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aTint", new THREE.Float32BufferAttribute(C, 4)); return g; }
const TUFTS = 520;
export class Ground {
  readonly group = new THREE.Group(); private floor: THREE.Mesh; private u: { uAt: { value: THREE.Vector2 }; uTex: { value: THREE.Texture }; uWarm: { value: number } }; private stuff: THREE.InstancedMesh; private tufts: THREE.InstancedMesh; private spots: Float32Array; private m = new THREE.Matrix4(); private o = new THREE.Object3D(); private lx = 1e9; private lz = 1e9; private tx = 1e9; private tz = 1e9;
  constructor() {
    this.u = { uAt: { value: new THREE.Vector2() }, uTex: { value: blades() }, uWarm: { value: 0 } };
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `uniform vec2 uAt; varying vec2 vQ; varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vQ = vec2(position.x, -position.z) + uAt; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; uniform sampler2D uTex; uniform float uWarm; varying vec2 vQ; varying vec3 vP;
      const vec2 T = vec2(${TILE.w.toFixed(1)}, ${TILE.h.toFixed(1)}), H = vec2(${(TILE.pw / 2).toFixed(2)}, ${(TILE.pl / 2).toFixed(2)});
      float seg(float d, float w){ float e = fwidth(d) * .8 + .012; return smoothstep(w + e, w - e, abs(d)); }
      void main(){ vec2 q = mod(vQ + T * .5, T) - T * .5, a = abs(q); vec3 g1 = texture2D(uTex, vQ / 6.).rgb, g2 = texture2D(uTex, vQ.yx / 13.5 + .37).rgb, g3 = texture2D(uTex, vQ / 54.).rgb;
        float in_ = step(a.x, H.x + .9) * step(a.y, H.y + .9), sy = fract(q.y / 10.34 + .25), wob = (g2.r - .5) * .03, band = smoothstep(.485, .515, sy + wob) - smoothstep(.985, 1., sy) + 1. - smoothstep(0., .015, sy), cross_ = step(.5, fract(q.x / 11.25));
        vec3 c = mix(vec3(.050, .172, .052), vec3(.078, .222, .060), clamp(band, 0., 1.)); c = mix(c, c * vec3(1.1, 1.07, .92), cross_ * .5); vec3 rough_ = vec3(.052, .142, .040); float edge = smoothstep(.0, .5, (g2.r - .45) * 3. + (max(a.x - H.x, a.y - H.y) - .9) * 1.6); c = mix(c, rough_, edge);
        float lum = mix(g1.r, g2.r, .35); c *= .42 + lum * 1.28; c = mix(c, c * vec3(1.35, 1.08, .55), smoothstep(.42, .66, g3.r + g2.g * .5 - .1) * .5); c = mix(c, vec3(.19, .2, .06) * (.4 + lum), edge * smoothstep(.25, .45, g1.g) * .4);
        // where the game is always played there is no grass left
        float gm = length((vec2(q.x, a.y) - vec2(0., H.y - 2.2)) * vec2(.2, .36)), cc = length(q * vec2(.32, .4)), sp = length((vec2(q.x, a.y) - vec2(0., H.y - 11.)) * .8), ln = abs(a.x - H.x + 1.4) * .9; float mud = max(max(1.15 - gm, 1. - cc), max(.75 - sp, (.62 - ln) * step(a.y, 26.))); mud = smoothstep(.34, .72, mud + (g3.r - .5) * .9 + (g2.r - .5) * .7) * in_ ; vec3 soil = mix(vec3(.062, .040, .024), vec3(.150, .098, .056), g2.r * .75 + g1.b * .28); soil *= .7 + g1.r * .6; c = mix(c, soil, mud * .88);
        float L = max(seg(a.x - H.x, .085) * step(a.y, H.y + .085), seg(a.y - H.y, .085) * step(a.x, H.x + .085)); L = max(L, seg(q.y, .08) * step(a.x, H.x)); L = max(L, seg(length(q) - 7.2, .08)); L = max(L, smoothstep(.26, .2, length(q)));
        vec2 b = vec2(a.x, H.y - a.y); L = max(L, seg(b.x - 15.5, .08) * step(b.y, 13.) * step(0., b.y)); L = max(L, seg(b.y - 13., .08) * step(b.x, 15.58)); L = max(L, seg(b.x - 7.4, .08) * step(b.y, 5.) * step(0., b.y)); L = max(L, seg(b.y - 5., .08) * step(b.x, 7.48)); L = max(L, smoothstep(.24, .18, length(b - vec2(0., 9.)))); L = max(L, seg(length(b - vec2(0., 9.)) - 6.6, .08) * step(13., b.y)); L = max(L, seg(length(a - H) - 1.2, .07) * step(a.x, H.x) * step(a.y, H.y));
        float lime = smoothstep(.16, .5, g1.r * .75 + g2.b * .35 - mud * .28); c = mix(c, vec3(.80, .81, .72) * (.72 + g1.r * .4), L * lime * .93);
        // pools of light from the masts, and dusk between them
        float pool = 0.; for (int i = -1; i <= 1; i++) { vec2 e = vec2(a.x - ${(TILE.pw / 2).toFixed(1)}, abs(q.y) - ${(TILE.pl / 2 - 6).toFixed(1)}); e.y += float(i) * 25.; pool += exp(-dot(e, e) * .0058); } vec3 lit = mix(vec3(.30, .47, .80), vec3(1.62, 1.44, 1.02), smoothstep(.02, .95, pool)); c *= lit * 1.16; c *= 1. + uWarm * vec3(.35, .25, .05);
        float far = smoothstep(26., 62., length(vP.xz - cameraPosition.xz)); c = mix(c, vec3(.020, .052, .062), far * .8); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); this.floor.renderOrder = -2; this.group.add(this.floor);
    this.stuff = new THREE.InstancedMesh(furniture(), plain(), 9); this.stuff.frustumCulled = false; this.group.add(this.stuff);
    this.tufts = new THREE.InstancedMesh(tuft(), plain(), TUFTS); (this.tufts.material as THREE.ShaderMaterial).side = THREE.DoubleSide; this.tufts.frustumCulled = false; this.group.add(this.tufts); const R = makeRng(12); this.spots = new Float32Array(TUFTS * 4); for (let i = 0; i < TUFTS; i++) { const side = R() < 0.55; this.spots[i * 4] = side ? TILE.pw / 2 + 1.2 + R() * (TILE.w - TILE.pw - 2.4) : R() * TILE.w - TILE.w / 2; this.spots[i * 4 + 1] = side ? R() * TILE.h - TILE.h / 2 : TILE.pl / 2 + 1.4 + R() * (TILE.h - TILE.pl - 2.8); this.spots[i * 4 + 2] = R() * 6.28; this.spots[i * 4 + 3] = 0.6 + R() * 0.75; }
  }
  /** Keep the marsh under your feet. ox, oy: where the middle of the picture is, in the rules' metres; everything is drawn relative to (bx, by). */
  step(x: number, y: number, bx: number, by: number, warm: number) {
    this.floor.position.set(x - bx, 0, -(y - by)); const W = TILE.w, Hh = TILE.h, mod = (v: number, m: number) => ((v % m) + m) % m; this.u.uAt.value.set(mod(x, W), mod(y, Hh)); this.u.uWarm.value = warm;
    const i = Math.round(x / W), j = Math.round(y / Hh); if (i !== this.lx || j !== this.lz) { this.lx = i; this.lz = j; let k = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { this.m.makeTranslation((i + a) * W - bx, 0, -((j + b) * Hh - by)); this.stuff.setMatrixAt(k++, this.m); } this.stuff.instanceMatrix.needsUpdate = true; }
    const tx = Math.round(x / 6), tz = Math.round(y / 6); if (tx !== this.tx || tz !== this.tz) { this.tx = tx; this.tz = tz; const o = this.o; for (let k = 0; k < TUFTS; k++) { const sx = this.spots[k * 4], sy = this.spots[k * 4 + 1], px = sx + Math.round((x - sx) / W) * W, py = sy + Math.round((y - sy) / Hh) * Hh; o.position.set(px - bx, 0, -(py - by)); o.rotation.set(0, this.spots[k * 4 + 2], 0); o.scale.setScalar(this.spots[k * 4 + 3] * 1.25); o.updateMatrix(); this.tufts.setMatrixAt(k, o.matrix); } this.tufts.instanceMatrix.needsUpdate = true; }
  }
  /** the middle of the world has moved: everything has to be laid again */
  again() { this.lx = this.lz = this.tx = this.tz = 1e9; }
  quality(low: boolean) { this.tufts.count = low ? 0 : TUFTS; }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.u.uTex.value.dispose(); }
}
