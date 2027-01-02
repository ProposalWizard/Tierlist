/** WHERE YOU ARE. Each place is a painted picture of its ground and one baked mesh of everything that stands on it (made by tools/survivors/places); this draws them, with wind, water, weather and the time of day on top. */
import * as THREE from "three";
import { PLACES, type PlaceId } from "@/lib/survivors/places";
import { asset } from "@/lib/gameAsset";
import { makeRng } from "@/lib/star/play3d/rng";
import { Carve } from "./figure";
import { LAMPS, LIGHT, SHADE } from "./men";

/** Blades, thousands of them, painted once: light in the first channel, how brown in the second, how tall in the third. */
function blades(size = 512): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d")!, R = makeRng(5); x.fillStyle = "rgb(120,60,90)"; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i++) { const px = R() * size, py = R() * size, l = 7 + R() * 15, a = -Math.PI / 2 + (R() - 0.5) * 1.5, v = 78 + R() * 120 * (0.35 + (i / 9000) * 0.65), b = 30 + R() * 90; x.strokeStyle = `rgba(${v | 0},${b | 0},${(R() * 255) | 0},.8)`; x.lineWidth = 1 + R() * 1.5; for (const ox of [0, size, -size]) for (const oy of [0, size, -size]) { if (px + ox < -30 || px + ox > size + 30 || py + oy < -30 || py + oy > size + 30) continue; x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + Math.cos(a) * l * 0.5, py + oy + Math.sin(a) * l * 0.6, px + ox + Math.cos(a + 0.4) * l, py + oy + Math.sin(a + 0.4) * l); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
/** what stands about, one draw a kind */
export const PLAIN = `varying vec3 vN, vP, vC; varying float vA;`;
export function plain(inst = true) { return new THREE.ShaderMaterial({ uniforms: { ...LAMPS }, vertexShader: `attribute vec4 aTint; ${PLAIN} void main(){ mat4 m = modelMatrix${inst ? " * instanceMatrix" : ""}; vec4 w = m * vec4(position, 1.); vN = mat3(m) * normal; vP = w.xyz; vC = aTint.rgb; vA = aTint.a; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `${PLAIN} ${LIGHT} void main(){ vec3 o = vA > 1.5 ? vC * 2.2 : floodlit(vC, normalize(vN), normalize(cameraPosition - vP), min(1., vA)); gl_FragColor = vec4(o, 1.);\n#include <colorspace_fragment>\n}` }); }
/** Pieces in their own colours, joined up. */
export class Pieces {
  private c = new Carve(); private col: number[] = [];
  put(hex: string, f: (c: Carve) => void, a = 1) { const n = this.c.p.length / 3; f(this.c); const q = new THREE.Color(hex); for (let i = n; i < this.c.p.length / 3; i++) this.col.push(q.r, q.g, q.b, a); return this; }
  box(hex: string, x: number, y: number, z: number, w: number, h: number, d: number, a = 1, ry = 0, rx = 0) { return this.put(hex, (c) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateY(ry); g.translate(x, y + h / 2, z); c.take(g, 0, 0); }, a); }
  tube(hex: string, x: number, y: number, z: number, r0: number, r1: number, h: number, n = 8, a = 1) { return this.put(hex, (c) => { const g = new THREE.CylinderGeometry(r1, r0, h, n); g.translate(x, y + h / 2, z); c.take(g, 0, 0); }, a); }
  done() { const g = this.c.done(); g.deleteAttribute("aWhat"); g.setAttribute("aTint", new THREE.Float32BufferAttribute(this.col, 4)); return g; }
}

interface Look { far: string; sky: string; grain: [much: number, metres: number]; wind: number; weather: [n: number, colour: string, size: number, fall: number, across: number]; /** sky seen in water */ water: string; cloud: number; night: number }
const LOOK: Record<PlaceId, Look> = {
  park: { far: "#8ea38c", sky: "#9fb39a", grain: [0.5, 3.1], wind: 1, weather: [60, "#f2b64a", 1.5, 0.9, 1], water: "#a9c3d8", cloud: 0.2, night: 0 },
  square: { far: "#5b5068", sky: "#4a4259", grain: [0.22, 2.3], wind: 0.5, weather: [150, "#ffd9a0", 1.1, 0.7, 0.6], water: "#ffc890", cloud: 0, night: 0.4 },
  beach: { far: "#bfd6dc", sky: "#c6dde2", grain: [0.3, 2.6], wind: 1.4, weather: [60, "#fff4d8", 0.8, 0.2, 2.4], water: "#d8f4f6", cloud: 0.1, night: 0 },
  roof: { far: "#2a1d3d", sky: "#1d1430", grain: [0.22, 2.1], wind: 1, weather: [420, "#a9c4ff", 1.0, 9, 0.8], water: "#ff7ac8", cloud: 0, night: 1 },
  snow: { far: "#b9c9de", sky: "#c3d1e3", grain: [0.3, 2.7], wind: 0.7, weather: [700, "#ffffff", 1.5, 2.4, 1.6], water: "#cfe2f2", cloud: 0.12, night: 0 },
  stadium: { far: "#0b1a26", sky: "#08141e", grain: [0.42, 2.9], wind: 0, weather: [140, "#ffe9a8", 1.1, 0.9, 0.5], water: "#ffffff", cloud: 0, night: 1 },
};
/** what is in the air: leaves, sparks, rain, snow, scraps of paper */
function air(at: PlaceId) { const [n, col, size, fall, across] = LOOK[at].weather, g = new THREE.BufferGeometry(), P: number[] = [], R = makeRng(21); for (let i = 0; i < n; i++) P.push(R(), R(), R()); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); const rain = at === "roof"; const q = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uAt: { value: new THREE.Vector3() }, uT: { value: 0 }, uCol: { value: new THREE.Color(col) }, uS: { value: size }, uF: { value: fall }, uX: { value: across }, uPx: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: `uniform vec3 uAt; uniform float uT, uS, uF, uX, uPx; varying float vA, vR; void main(){ vec3 B = vec3(46., 17., 46.), p = position * B; float k = .7 + position.y * .6; p.y -= uT * uF * k; p.x += uT * uX * k + sin(uT * 1.3 + position.z * 40.) * .5; p.z += sin(uT + position.x * 50.) * .4; p = mod(p - uAt, B) - B * .5; vR = position.x * 6.28 + uT * (1.5 + position.z * 3.); vA = smoothstep(.5, .36, abs(p.x / B.x)) * smoothstep(.5, .36, abs(p.z / B.z)) * smoothstep(-.5, -.44, p.y / B.y); vec4 w = viewMatrix * vec4(p + uAt, 1.); gl_Position = projectionMatrix * w; gl_PointSize = uS * uPx * (.7 + position.z * .6) / -w.z; }`, fragmentShader: `uniform vec3 uCol; varying float vA, vR; void main(){ vec2 p = gl_PointCoord - .5; ${rain ? "float d = length(p * vec2(9., 1.)); float a = smoothstep(.5, .1, d) * .5;" : at === "snow" || at === "beach" ? "float a = smoothstep(.5, .15, length(p)) * .85;" : "float c = cos(vR), s = sin(vR); p = mat2(c, -s, s, c) * p; float a = smoothstep(.04, .0, length(p * vec2(1., 2.1 + sin(vR * 2.) * .9)) - .34);"} if (a * vA < .02) discard; gl_FragColor = vec4(uCol, a * vA);\n#include <colorspace_fragment>\n}` })); q.frustumCulled = false; q.renderOrder = 6; return q; }

interface Files { floor: THREE.Texture; map: THREE.Texture; skin: THREE.Texture; leaf: THREE.Texture; solid: THREE.BufferGeometry; leafy: THREE.BufferGeometry | null }
const picture = (name: string, colour: boolean) => new Promise<THREE.Texture>((ok, no) => new THREE.TextureLoader().load(asset(`/last-man-on/places/${name}.webp`), (t) => { t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = colour ? 8 : 1; ok(t); }, undefined, no));
export function shapes(b: ArrayBuffer): { solid: THREE.BufferGeometry; leafy: THREE.BufferGeometry | null } {
  const H = new Uint32Array(b, 0, 4), n = H[1], m = H[2], l = H[3]; let o = 16; const pad = (k: number) => (k % 2 ? 2 : 0), solid = new THREE.BufferGeometry(); solid.setAttribute("position", new THREE.BufferAttribute(new Int16Array(b, o, n * 3), 3)); o += n * 6 + pad(n); solid.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(b, o, n * 2), 2, true)); o += n * 4; solid.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, m), 1)); o += m * 4; if (!l) return { solid, leafy: null };
  const leafy = new THREE.BufferGeometry(); leafy.setAttribute("position", new THREE.BufferAttribute(new Int16Array(b, o, l * 3), 3)); o += l * 6 + pad(l); leafy.setAttribute("aTint", new THREE.BufferAttribute(new Uint8Array(b, o, l * 4), 4, true)); o += l * 4; leafy.setAttribute("uv", new THREE.BufferAttribute(new Uint8Array(b, o, l * 2), 2, true)); const I = new Uint32Array((l / 4) * 6); for (let i = 0; i < l / 4; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); leafy.setIndex(new THREE.BufferAttribute(I, 1)); return { solid, leafy };
}
const shelf = new Map<PlaceId, Promise<Files>>(), ready = new Map<PlaceId, Files>();
/** get a place's files ready; asking twice costs nothing. A file that will not come is asked for again next time */
export function fetchPlace(id: PlaceId): Promise<Files> { let p = shelf.get(id); if (!p) { p = Promise.all([picture(id, true), picture(`${id}-map`, false), picture(`${id}-things`, true), picture("leaf", true), fetch(asset(`/last-man-on/places/${id}.bin`)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })]).then(([floor, map, skin, leaf, bin]) => { skin.generateMipmaps = true; const f = { floor, map, skin, leaf, ...shapes(bin) }; ready.set(id, f); return f; }); p.catch(() => shelf.delete(id)); shelf.set(id, p); } return p; }
export const placeReady = (id: PlaceId) => ready.has(id);
/** the places you have left: their pictures go back */
export function forget(but: PlaceId[]) { ready.forEach((f, id) => { if (but.includes(id)) return; { ready.delete(id); shelf.delete(id); for (const t of [f.floor, f.map, f.skin, f.leaf]) t.dispose(); f.solid.dispose(); f.leafy?.dispose(); } }); }

const HAZE = `uniform vec3 uFar; uniform float uWarm; vec3 haze(vec3 c, vec3 p){ float d = length(p.xz - cameraPosition.xz); c *= 1. + uWarm * vec3(.3, .22, .05); return mix(c, uFar, smoothstep(26., 74., d) * .8); }`;
/** anything tall between you and the eye turns into a fine mesh of dots, so nobody is ever lost behind a tree */
export const PEEP = `uniform vec3 uMe; float peep(vec3 p){ vec3 a = cameraPosition, d = uMe - a; float k = dot(p - a, d) / dot(d, d); if (k > .965 || k < 0. || p.y < 1.) return 1.; return smoothstep(2.2, 4.6, length(p - a - d * k)); } float grid(vec2 c){ vec2 q = mod(floor(c), 4.); return fract((q.x + 2. * mod(q.y, 2.) + mod(floor(q.x * .5) + floor(q.y * .5), 2.) * .5 + floor(q.y * .5) * .25) * .27 + .11); }`;
export class Ground {
  readonly group = new THREE.Group(); readonly sky: string; private floor: THREE.Mesh | null = null; private solid: THREE.Mesh | null = null; private leafy: THREE.Mesh | null = null; private air: THREE.Points; private grain = blades(256); private white = new THREE.DataTexture(new Uint8Array([255, 0, 255, 255]), 1, 1);
  private u = { uFar: { value: new THREE.Color() }, uWarm: { value: 0 }, uT: { value: 0 }, uMe: { value: new THREE.Vector3(0, 1.2, 0) }, uWin: { value: new THREE.Vector4() } }; private dead = false; private low = false;
  constructor(readonly at: PlaceId, here: () => void = () => {}) {
    const K = LOOK[at]; this.sky = K.sky; this.u.uFar.value.set(K.far); const [a, b, c, d] = PLACES[at].win; this.u.uWin.value.set(a, b, c - a, d - b); this.air = air(at); this.group.add(this.air); this.white.needsUpdate = true; SHADE.uMap.value = this.white; SHADE.uWin.value = this.u.uWin.value; const f = ready.get(at); if (f) { this.build(f); here(); } else void fetchPlace(at).then((g) => { if (!this.dead) { this.build(g); here(); } }, () => {});
  }
  private build(f: Files) {
    const K = LOOK[this.at], W = this.u.uWin.value, big = new THREE.PlaneGeometry(W.z + 120, W.w + 120).rotateX(-Math.PI / 2); big.translate(W.x + W.z / 2, 0, -(W.y + W.w / 2)); SHADE.uMap.value = f.map;
    this.floor = new THREE.Mesh(big, new THREE.ShaderMaterial({ uniforms: { ...this.u, uTex: { value: f.floor }, uMap: { value: f.map }, uGrain: { value: this.grain }, uWater: { value: new THREE.Color(K.water) } }, vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `precision highp float; uniform sampler2D uTex, uMap, uGrain; uniform vec4 uWin; uniform vec3 uWater; uniform float uT; varying vec3 vP; ${HAZE}
      void main(){ vec2 q = vec2(vP.x, -vP.z), uv = (q - uWin.xy) / uWin.zw; vec3 m = texture2D(uMap, uv).rgb; float wet = m.g; vec2 rip = vec2(sin(q.y * 2.1 + uT * 1.3 + sin(q.x * 1.3 + uT * .7) * 1.6), cos(q.x * 1.9 - uT * 1.1 + sin(q.y * 1.1 - uT * .6) * 1.4)) * wet; vec3 c = texture2D(uTex, uv + rip * .00035).rgb; vec3 g = texture2D(uGrain, q / ${K.grain[1].toFixed(2)}).rgb, h = texture2D(uGrain, q.yx / ${(K.grain[1] * 2.7).toFixed(2)} + .31).rgb; c *= 1. + (mix(g.r, h.r, .35) - .42) * ${(K.grain[0] * 2).toFixed(2)} * m.b * (1. - wet);
        ${K.cloud ? `float cl = texture2D(uGrain, q / 260. + uT * vec2(.0016, .0007)).r; c *= 1. - ${K.cloud.toFixed(2)} * smoothstep(.50, .42, cl);` : ""}
        if (wet > .02) { vec3 V = normalize(cameraPosition - vP), N = normalize(vec3(rip.x * .10 + (g.r - .5) * .05, 1., rip.y * .10)); float fr = pow(1. - max(0., dot(N, V)), 2.) * .9 + .10, gl = smoothstep(.72, .98, sin(q.x * 3.1 + rip.y * 2.2 + uT) * sin(q.y * 2.7 + rip.x * 2. - uT * .8)); c = mix(c, uWater, wet * clamp(fr * .75 + gl * ${K.night ? ".10" : ".22"}, 0., .8)); }
        vec2 e = max(-uv, uv - 1.) * uWin.zw; float out_ = max(0., max(e.x, e.y)); c = mix(c, uFar, smoothstep(0., 16., out_)); gl_FragColor = vec4(haze(c, vP), 1.);
        #include <colorspace_fragment>
      }` })); this.floor.renderOrder = -2; this.floor.frustumCulled = false; this.group.add(this.floor);
    this.solid = new THREE.Mesh(f.solid, new THREE.ShaderMaterial({ uniforms: { ...this.u, uTex: { value: f.skin } }, side: THREE.DoubleSide, vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vec3 p = vec3(position.x, position.z, -position.y) * .01; vP = p; vU = vec2(uv.x, uv.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: `uniform sampler2D uTex; varying vec2 vU; varying vec3 vP; ${HAZE} ${PEEP} void main(){ float k = peep(vP); if (k < .999 && k < grid(gl_FragCoord.xy)) discard; gl_FragColor = vec4(haze(texture2D(uTex, vU).rgb, vP), 1.);\n#include <colorspace_fragment>\n}` })); this.solid.frustumCulled = false; this.solid.renderOrder = -1; this.group.add(this.solid);
    if (f.leafy) { this.leafy = new THREE.Mesh(f.leafy, new THREE.ShaderMaterial({ uniforms: { ...this.u, uTex: { value: f.leaf } }, side: THREE.DoubleSide, vertexShader: `uniform float uT; attribute vec4 aTint; varying vec2 vU; varying vec3 vP, vC; void main(){ vec3 p = vec3(position.x, position.z, -position.y) * .01; float k = min(1., p.y * .12) * ${K.wind.toFixed(2)}; p.x += (sin(uT * 1.7 + p.x * .5 + p.z * .35) * .16 + sin(uT * 4.1 + p.y * 2. + p.x * 2.) * .05) * k; p.z += sin(uT * 1.3 + p.x * .4) * .08 * k; vP = p; vU = uv; vC = aTint.rgb * aTint.rgb * 4.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: `uniform sampler2D uTex; varying vec2 vU; varying vec3 vP, vC; ${HAZE} ${PEEP} vec3 soft(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); } void main(){ vec4 t = texture2D(uTex, vU); if (t.a < .5) discard; float k = peep(vP); if (k < .999 && k < grid(gl_FragCoord.xy)) discard; gl_FragColor = vec4(haze(soft(t.rgb * vC), vP), 1.);\n#include <colorspace_fragment>\n}` })); this.leafy.frustumCulled = false; this.leafy.renderOrder = -1; this.group.add(this.leafy); }
    this.quality(this.low);
  }
  get here() { return !!this.floor; }
  /** wind, rain, clouds, where you stand. `px`: how many dots tall the picture is */
  step(t: number, x: number, z: number, px: number, mx: number, mz: number, warm: number) { this.u.uT.value = t; this.u.uMe.value.set(mx, 1.3, mz); this.u.uWarm.value = warm; const u = (this.air.material as THREE.ShaderMaterial).uniforms; u.uT.value = t; (u.uAt.value as THREE.Vector3).set(x, 8, z); u.uPx.value = px * 0.16; }
  quality(low: boolean) { this.low = low; this.air.visible = !low || this.at === "snow" || this.at === "roof"; }
  /** the files stay on the shelf (see forget) */
  dispose() { this.dead = true; for (const m of [this.floor, this.solid, this.leafy, this.air]) if (m) (m.material as THREE.Material).dispose(); this.floor?.geometry.dispose(); this.air.geometry.dispose(); this.grain.dispose(); this.white.dispose(); }
}
