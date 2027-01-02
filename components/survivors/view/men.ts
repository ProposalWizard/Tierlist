/** Hundreds of men in one draw, and the four shadows floodlights give each of them in another. No matrices: the shader poses them from sixteen numbers a man. */
import * as THREE from "three";
import { KIND, type OwnKit } from "@/lib/survivors/data";
import { PLACES, type PlaceId } from "@/lib/survivors/places";
import { figure, JOINT } from "./figure";
/** Every kit there is: shirt, second colour, shorts, socks, pattern (0 plain, 1 hoops, 2 stripes, 3 halves, 4 sash, 5 chest band), sleeves (0 short, 1 long), gloves, a band (1 round the head, 2 round the arm); and how he is built: wide, tall, belly, head. */
interface Kit { c: [string, string, string, string]; pat: number; long?: 0 | 1; hands?: string; bare?: boolean; band?: 0 | 1 | 2; build: [number, number, number, number]; boot?: string }
const own: Kit[] = [
  { c: ["#d9692a", "#26314a", "#26314a", "#d9692a"], pat: 0, build: [1.06, 1, 0.13, 1] },
  { c: ["#8fdcf5", "#12325c", "#f6f1e0", "#8fdcf5"], pat: 2, band: 1, build: [0.84, 1, 0, 1.06], boot: "#f2e94a" },
  { c: ["#6d3fa0", "#e9dcff", "#2a1a44", "#6d3fa0"], pat: 3, build: [0.98, 1.03, 0, 1] },
  { c: ["#a32030", "#16110f", "#16110f", "#a32030"], pat: 1, band: 1, build: [1.3, 1, 0.16, 0.84] },
  { c: ["#ff8fb0", "#6b1f4a", "#6b1f4a", "#ff8fb0"], pat: 0, long: 1, hands: "#f6f2e4", build: [1.02, 1.04, 0, 1] },
  { c: ["#e8b48c", "#e23b2e", "#3f74c4", "#f1ead9"], pat: 0, bare: true, band: 1, build: [1.02, 1, 0.12, 1.04], boot: "#f1ead9" },
  { c: ["#c8e03a", "#20401f", "#20401f", "#c8e03a"], pat: 4, build: [0.94, 0.99, 0, 1], boot: "#e23b2e" },
  { c: ["#1fa39a", "#f6efdc", "#0f3b46", "#1fa39a"], pat: 5, long: 1, build: [1, 1.1, 0, 0.95] },
  { c: ["#16171c", "#f4f4f0", "#16171c", "#16171c"], pat: 0, build: [0.96, 1, 0.04, 1], boot: "#f4f4f0" },
  { c: ["#b9773d", "#fbe9c6", "#e23b2e", "#b9773d"], pat: 0, long: 1, hands: "#b9773d", build: [1, 1, 0, 1], boot: "#8d5526" },
  { c: ["#f4c02c", "#1b1712", "#1b1712", "#f4c02c"], pat: 4, band: 2, build: [1.14, 1, 0.03, 0.88], boot: "#f6f2e4" },
  { c: ["#e6a823", "#1d1a18", "#1d1a18", "#e6a823"], pat: 2, band: 1, build: [1.16, 1, 0.08, 0.84] },
  { c: ["#17b0a4", "#0d2f3e", "#0d2f3e", "#17b0a4"], pat: 5, long: 1, hands: "#ffe08a", build: [1.16, 0.98, 0.06, 0.86] },
  { c: ["#8c1230", "#f1c04a", "#f1c04a", "#8c1230"], pat: 4, band: 2, build: [1.24, 0.98, 0.04, 0.82] },
  { c: ["#7a4a26", "#f6dcae", "#f1c04a", "#7a4a26"], pat: 0, long: 1, hands: "#7a4a26", build: [1.1, 1, 0, 1], boot: "#4b2c15" },
];
/** after the kinds: you, and the people who come to watch */
export const YOU = own.length, FAN = YOU + 1, CLUB = YOU + 2;
const fans: Kit[] = [{ c: ["#f6efdc", "#c9372c", "#f6efdc", "#c9372c"], pat: 5, build: [1, 1, 0, 1.04], boot: "#1d1a1c" }, { c: ["#4b5a68", "#c9372c", "#3a3f4a", "#3a3f4a"], pat: 0, long: 1, build: [1.05, 0.98, 0.1, 1] }];
const team = (a: string, b: string, s: string, k: string, pat: number, belly = 0.05, band: 0 | 1 = 0): Kit => ({ c: [a, b, s, k], pat, band, build: [1.02, 1, belly, 1] });
/** six clubs to a place: whoever turns up next turns up in their own colours */
export const CLUBS: Record<PlaceId, Kit[]> = {
  park: [team("#e8642a", "#23304c", "#23304c", "#e8642a", 0, 0.14), team("#2f6fd0", "#f4f1e4", "#f4f1e4", "#2f6fd0", 1, 0.1), team("#e5c328", "#1f5b34", "#1f5b34", "#e5c328", 3, 0.12), team("#b32638", "#f2c6cf", "#f2f0e6", "#b32638", 2, 0.06), team("#5a3a86", "#f0b53c", "#201733", "#f0b53c", 5, 0.1, 1), team("#f1efe6", "#16161b", "#16161b", "#f1efe6", 4, 0.08)],
  square: [team("#7a1f3d", "#f2b632", "#f4efe2", "#7a1f3d", 1, 0.1, 1), team("#1f3f78", "#f4efe2", "#1f3f78", "#f2b632", 5, 0.12, 1), team("#2f8f5a", "#f4efe2", "#f4efe2", "#2f8f5a", 2, 0.1), team("#f4efe2", "#c43b2c", "#26304a", "#c43b2c", 4, 0.08, 1), team("#e79a2b", "#3a2140", "#3a2140", "#e79a2b", 3, 0.12), team("#36405a", "#7fd6c4", "#36405a", "#7fd6c4", 0, 0.1, 1)],
  beach: [team("#ff6f59", "#fff3d6", "#2aa7b8", "#fff3d6", 1, 0.08), team("#25b3c4", "#fff3d6", "#fff3d6", "#25b3c4", 5, 0.1), team("#ffc63d", "#ff5a7a", "#ff5a7a", "#ffc63d", 2, 0.06), team("#fff3d6", "#2a6fd0", "#2a6fd0", "#fff3d6", 4, 0.1), team("#8a5bd6", "#ffe08a", "#ffe08a", "#8a5bd6", 3, 0.08), team("#3fae6a", "#fff3d6", "#1f4f3a", "#fff3d6", 0, 0.12)],
  roof: [team("#f2f23a", "#16161b", "#16161b", "#f2f23a", 4, 0, 1), team("#ff5a4d", "#1b1b2b", "#1b1b2b", "#ffffff", 3), team("#1a1b22", "#25d0b6", "#1a1b22", "#25d0b6", 5, 0, 1), team("#ffffff", "#8a3ff0", "#8a3ff0", "#ffffff", 2), team("#ff8a1f", "#1b2b4b", "#1b2b4b", "#ff8a1f", 1), team("#3a6bff", "#ffffff", "#101833", "#3a6bff", 0, 0, 1)],
  snow: [team("#c42f3a", "#ffffff", "#2b2230", "#c42f3a", 1, 0.1), team("#1f4f8f", "#ffc24a", "#182338", "#ffc24a", 5, 0.1), team("#1e6b4a", "#ffffff", "#123026", "#1e6b4a", 2, 0.1), team("#e07f1d", "#3b1f12", "#3b1f12", "#e07f1d", 0, 0.12), team("#6a2c75", "#ffd6ef", "#2c1533", "#6a2c75", 3, 0.08), team("#24262e", "#ff5a4d", "#24262e", "#ff5a4d", 4, 0.06)],
  stadium: [team("#1348c9", "#ffffff", "#ffffff", "#1348c9", 0), team("#d3202f", "#ffffff", "#d3202f", "#ffffff", 4), team("#0f7d4c", "#f4cf3a", "#ffffff", "#0f7d4c", 5), team("#ffffff", "#101014", "#101014", "#ffffff", 2), team("#70123b", "#8fd0ff", "#70123b", "#8fd0ff", 3), team("#ff7a1a", "#101014", "#101014", "#ff7a1a", 1)],
};
const ROWS = CLUB + 6, WIDE = 7;
/** the kits as a picture the shader reads: one line a kit */
class Wardrobe {
  private d = new Float32Array(ROWS * WIDE * 4); readonly tex = new THREE.DataTexture(this.d, WIDE, ROWS, THREE.RGBAFormat, THREE.FloatType); private c = new THREE.Color();
  constructor() { this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; own.forEach((k, i) => this.hang(i, k)); fans.forEach((k, i) => this.hang(YOU + i, k)); this.ground("park"); }
  private hang(r: number, k: Kit) { const at = (i: number, h: string, a: number) => { this.c.set(h); const o = (r * WIDE + i) * 4; this.d[o] = this.c.r; this.d[o + 1] = this.c.g; this.d[o + 2] = this.c.b; this.d[o + 3] = a; }; at(0, k.c[0], k.pat); at(1, k.c[1], k.long ?? 0); at(2, k.c[2], k.hands ? 1 : 0); at(3, k.c[3], k.bare ? 1 : 0); at(4, k.boot ?? "#1a1719", k.band ?? 0); at(5, k.hands ?? "#000000", 0); const o = (r * WIDE + 6) * 4; for (let i = 0; i < 4; i++) this.d[o + i] = k.build[i]; this.tex.needsUpdate = true; }
  ground(g: PlaceId) { CLUBS[g].forEach((k, i) => this.hang(CLUB + i, k)); this.hang(KIND.mascot, g === "snow" ? { ...own[KIND.mascot], c: ["#f4f8fc", "#ffd9a0", "#2f6fd0", "#f4f8fc"], hands: "#f4f8fc", boot: "#c9dbe8" } : g === "roof" ? { ...own[KIND.mascot], c: ["#8a92a3", "#e9edf4", "#ff5a4d", "#8a92a3"], hands: "#8a92a3", boot: "#565d6c" } : own[KIND.mascot]); }
  you(k: OwnKit) { this.hang(YOU, { ...fans[0], c: k.c, pat: k.pat }); }
}
const SKINS = ["#f0c4a0", "#dda279", "#c4875a", "#95603c", "#6a4128", "#f2cfb0"], HAIRS = ["#231711", "#4d2f1c", "#7a4e2c", "#14100e", "#b98a48", "#8b8680"];
const lin = (h: string) => new THREE.Color(h);
/** how a man is bent; written once, used for his body and for nothing else */
const POSE = /* glsl */ `
vec3 rx(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 rz(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
void bend(inout vec3 p, inout vec3 n, vec3 at, float a){ p = rx(p - at, a) + at; n = rx(n, a); }
void swingOut(inout vec3 p, inout vec3 n, vec3 at, float a){ p = rz(p - at, a) + at; n = rz(n, a); }
void pose(float part, vec4 B, float crouch, float seed, inout vec3 p, inout vec3 n){
  float ph = B.x, amp = B.y, arms = B.z, kick = B.w, y0 = p.y, side = part == 1. || part == 3. ? -1. : 1.;
  if (part > .5 && part < 2.5) { float s = sin(ph) * side, hip = -s * amp * .95, knee = amp * (.35 + .95 * max(0., cos(ph) * side)) ;
    if (kick >= 0. && side > 0.) { float w = kick < .28 ? -kick / .28 : mix(-1., 1.35, smoothstep(.28, .5, kick)) * (1. - smoothstep(.62, 1., kick)); hip = mix(hip, -w * 1.35, 1. - smoothstep(.8, 1., kick)); knee = max(0., -w) * 1.5 + knee * smoothstep(.7, 1., kick); }
    hip -= crouch * .9; knee += crouch * 1.55;
    float k = smoothstep(${(JOINT.knee + 0.07).toFixed(2)}, ${(JOINT.knee - 0.07).toFixed(2)}, y0); bend(p, n, vec3(0., ${JOINT.knee}, 0.), knee * k); bend(p, n, vec3(0., ${JOINT.hip}, 0.), hip); }
  else if (part > 2.5 && part < 4.5) { float s = sin(ph) * side, a = s * amp * .95, el = -.35 - amp * .95, out_ = -.07 + amp * .26;
    if (kick >= 0.) out_ += .55 * sin(min(1., kick) * 3.14); a = mix(a, -2.75 + sin(ph * 1.7 + seed * 6.) * .28, arms); el = mix(el, -.25, arms); out_ = mix(out_, .3, arms); a -= crouch * .35; out_ += crouch * .55;
    float k = smoothstep(${(JOINT.elbow + 0.08).toFixed(2)}, ${(JOINT.elbow - 0.08).toFixed(2)}, y0); vec3 sh = vec3(side * ${JOINT.armX}, ${JOINT.shoulder}, 0.); bend(p, n, vec3(sh.x, ${JOINT.elbow}, 0.), el * k); swingOut(p, n, sh, side * out_); bend(p, n, sh, a); }
  if (part < .5 || part > 2.5) { float lean = amp * .2 + crouch * .5 - (kick >= 0. ? .28 * sin(min(1., kick) * 3.14) : 0.), tw = sin(ph) * amp * .16; float c = cos(tw), s = sin(tw), w = smoothstep(1.05, 1.7, y0); vec3 q = p, m = n; q.x = c * p.x + s * p.z; q.z = -s * p.x + c * p.z; m.x = c * n.x + s * n.z; m.z = -s * n.x + c * n.z; p = mix(p, q, w); n = mix(n, m, w); bend(p, n, vec3(0., ${JOINT.hip}, 0.), lean); }
  if (part > 4.5) bend(p, n, vec3(0., ${JOINT.neck}, 0.), -amp * .12 - crouch * .3);
  p.y += amp * abs(cos(ph)) * .13 - crouch * .34;
}
vec3 around(vec3 p, vec3 k, float a){ float c = cos(a), s = sin(a); return p * c + cross(k, p) * s + k * dot(k, p) * (1. - c); }`;
const V3 = (r: number, g: number, b: number) => ({ value: new THREE.Color(r, g, b) });
/** the light of wherever you are, shared by everything that stands in it */
export const LAMPS = { uLow: V3(0.13, 0.17, 0.2), uHigh: V3(0.34, 0.42, 0.5), uKey: V3(1.14, 1.04, 0.85), uTwo: V3(0.2, 0.275, 0.363), uRim: V3(0.42, 0.39, 0.33), uSun: { value: 0 }, /** towards the light; which way a shadow falls */ uDir: { value: new THREE.Vector3(-0.45, 0.72, 0.52).normalize() }, uAng: { value: 0.62 } };
/** how bright the ground is where he stands: under a tree he is in its shade */
export const SHADE = { uMap: { value: null as THREE.Texture | null }, uWin: { value: new THREE.Vector4(-1e4, -1e4, 2e4, 2e4) }, uShady: { value: 0 } };
const SKY: Record<PlaceId | "room", { low: number[]; high: number[]; key: number[]; two: number[]; rim: number[]; sun: 0 | 1 }> = {
  park: { low: [0.2, 0.22, 0.13], high: [0.4, 0.46, 0.54], key: [1.42, 1.18, 0.8], two: [0.14, 0.18, 0.22], rim: [0.5, 0.44, 0.3], sun: 1 },
  square: { low: [0.24, 0.17, 0.16], high: [0.36, 0.38, 0.58], key: [1.5, 1.02, 0.58], two: [0.2, 0.2, 0.42], rim: [0.6, 0.42, 0.3], sun: 1 },
  beach: { low: [0.42, 0.34, 0.22], high: [0.42, 0.54, 0.64], key: [1.4, 1.26, 1], two: [0.14, 0.24, 0.28], rim: [0.5, 0.5, 0.42], sun: 1 },
  roof: { low: [0.16, 0.1, 0.24], high: [0.26, 0.28, 0.56], key: [1.16, 0.96, 0.94], two: [0.42, 0.12, 0.5], rim: [0.5, 0.34, 0.7], sun: 0 },
  snow: { low: [0.44, 0.48, 0.58], high: [0.44, 0.54, 0.72], key: [1.12, 0.96, 0.78], two: [0.14, 0.2, 0.3], rim: [0.5, 0.56, 0.66], sun: 1 },
  stadium: { low: [0.12, 0.17, 0.18], high: [0.36, 0.44, 0.56], key: [1.26, 1.2, 1.06], two: [0.3, 0.38, 0.5], rim: [0.62, 0.66, 0.72], sun: 0 },
  room: { low: [0.16, 0.15, 0.17], high: [0.44, 0.44, 0.46], key: [1.05, 0.95, 0.76], two: [0.16, 0.24, 0.3], rim: [0.6, 0.55, 0.42], sun: 1 },
};
export function lights(g: PlaceId | "room") { const L = LAMPS, K = SKY[g], s = (u: { value: THREE.Color }, c: number[]) => u.value.setRGB(c[0], c[1], c[2]); s(L.uLow, K.low); s(L.uHigh, K.high); s(L.uKey, K.key); s(L.uTwo, K.two); s(L.uRim, K.rim); L.uSun.value = K.sun; if (g === "room" || !K.sun) { L.uDir.value.set(-0.45, 0.72, 0.52).normalize(); L.uAng.value = 0.62; } else { const [x, y, z] = PLACES[g].sun; L.uDir.value.set(x, z, -y).normalize(); L.uAng.value = Math.atan2(y, -x); } SHADE.uShady.value = g === "room" ? 0 : 1; }
export const LIGHT = /* glsl */ `
uniform vec3 uLow, uHigh, uKey, uTwo, uRim, uDir;
vec3 floodlit(vec3 c, vec3 N, vec3 V, float ao){
  float key = smoothstep(-.12, .75, dot(N, uDir)), two = smoothstep(.0, .9, dot(N, normalize(vec3(.75, .5, -.35)))), up = N.y * .5 + .5;
  vec3 l = mix(uLow, uHigh, up) * ao + uKey * key * mix(.55, 1., ao) + uTwo * two;
  float nv = max(0., dot(N, V)), edge = smoothstep(.02, .42, nv); vec3 o = c * l; o *= mix(.38, 1., edge); o += (uRim * pow(1. - nv, 3.) * max(0., N.y + .15)) * (.25 + c); return o; }`;
export class Men {
  readonly mesh: THREE.Mesh; readonly dark: THREE.Mesh; private geo: THREE.InstancedBufferGeometry; private sgeo: THREE.InstancedBufferGeometry; private at: THREE.InstancedBufferAttribute[]; n = 0; readonly u: Record<string, { value: unknown }>; readonly kits = new Wardrobe();
  constructor(private most: number, body: THREE.BufferGeometry = figure(false), number = false) {
    const g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = body.index; for (const k in body.attributes) g.setAttribute(k, body.attributes[k]); this.at = ["iA", "iB", "iC", "iD"].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0;
    this.u = { ...LAMPS, ...SHADE, uKits: { value: this.kits.tex }, uSkin: { value: SKINS.map(lin) }, uHair: { value: HAIRS.map(lin) }, uOwn: { value: new THREE.Vector4(0, 0, 0, 0) }, uOwnSkin: { value: new THREE.Color() }, uOwnHair: { value: new THREE.Color() }, uNo: { value: null }, uBlack: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u as Record<string, THREE.IUniform>, defines: number ? { NUMBER: 1 } : {}, vertexShader: `attribute vec3 aWhat; attribute vec4 iA, iB, iC, iD; uniform highp sampler2D uKits; uniform sampler2D uMap; uniform vec4 uWin; uniform float uShady; varying float vSun; varying vec3 vN, vP, vR; varying vec4 vC, vSet; varying vec3 vW, vA, vB, vM; varying float vBand; ${POSE}
      void main(){ int k = int(iC.x + .5), w = int(aWhat.y + .5); vec4 b = texelFetch(uKits, ivec2(6, k), 0), ka = texelFetch(uKits, ivec2(0, k), 0), kb = texelFetch(uKits, ivec2(1, k), 0), ks = texelFetch(uKits, ivec2(2, k), 0), kk = texelFetch(uKits, ivec2(3, k), 0), ko = texelFetch(uKits, ivec2(4, k), 0); vSet = vec4(ka.a, kb.a, ks.a, kk.a); vBand = ko.a; vA = ka.rgb; vB = kb.rgb; vM = w == 1 ? ks.rgb : w == 4 ? kk.rgb : w == 5 ? ko.rgb : w == 6 ? texelFetch(uKits, ivec2(5, k), 0).rgb : ka.rgb;
        vec3 p = position, n = normal; float part = aWhat.x; vR = position; vW = aWhat; vC = iC; vSun = uShady > .5 ? smoothstep(.15, .9, texture2D(uMap, (vec2(iA.x, -iA.z) - uWin.xy) / uWin.zw).r) : 1.;
        if (part < .5) { float t = smoothstep(1., 1.2, p.y) * (1. - smoothstep(1.35, 1.75, p.y)); p.z += max(0., n.z) * t * b.z * 1.5; p.x *= 1. + t * b.z * .8; }
        if (part > 4.5) p = (p - vec3(0., 2.06, 0.)) * b.w + vec3(0., 2.06, 0.);
        pose(part, iB, iD.w, iC.y, p, n); p *= vec3(b.x, b.y, b.x) * iC.w * (1. - iD.z); float c = cos(iA.w), s = sin(iA.w); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
        if (iD.x > .001) { vec3 ax = vec3(cos(iD.y), 0., -sin(iD.y)); ax = normalize(cross(vec3(0., 1., 0.), ax)); p = around(p, ax, iD.x); n = around(n, ax, iD.x); p.y += sin(iD.x) * .3 * iC.w; }
        p += iA.xyz; vN = n; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform vec3 uSkin[6], uHair[6]; uniform vec3 uOwnSkin, uOwnHair; uniform vec4 uOwn; uniform float uBlack; uniform sampler2D uNo; varying float vSun; varying vec3 vN, vP, vR, vW, vA, vB, vM; varying vec4 vC, vSet; varying float vBand; ${LIGHT}
      void main(){ int w = int(vW.y + .5); vec4 set = vSet; float sd = vC.y; vec3 skin = uOwn.x > .5 ? uOwnSkin : uSkin[int(fract(sd * 17.3) * 5.99)], c = skin; vec3 r = vR;
        if (w == 0 && set.w < .5) { float two = 0.; if (set.x > .5 && set.x < 1.5) two = step(.5, fract(r.y * 2.9)); else if (set.x < 2.5 && set.x > 1.5) two = step(.5, fract(r.x * 4.2 + .25)); else if (set.x > 2.5 && set.x < 3.5) two = step(0., r.x); else if (set.x > 3.5 && set.x < 4.5) two = step(abs(r.y - 1.62 - r.x * 1.1), .13); else if (set.x > 4.5) two = step(abs(r.y - 1.63), .105);
          c = mix(vA, vB, two); if (vW.x < .5 && r.y > 2.0) c = vB; if (vBand > 1.5 && vW.x > 2.5 && vW.x < 3.5 && abs(r.y - 1.62) < .07) c = vec3(.95, .93, .85);
#ifdef NUMBER
          if (vW.x < .5 && r.z < -.02 && abs(r.x) < .27 && r.y > 1.2 && r.y < 1.93) { vec2 t = vec2(.5 - r.x / .54, (r.y - 1.2) / .73); vec4 q = texture2D(uNo, t); c = mix(c, dot(vA, vec3(.33)) > .45 ? vec3(.03) : vec3(.95), q.a); }
#endif
        } else if (w == 0) c = r.y > 1.93 ? vB : skin; else if (w == 1) { c = vM; if (set.w < .5 && abs(r.x) > .3 && r.y < 1.02) c = mix(c, vA, .85); } else if (w == 3) c = uOwn.x > .5 ? uOwnHair : (sd > .86 ? skin * .94 : uHair[int(fract(sd * 31.7) * 5.99)]); else if (w == 4) { c = vM; if (r.y > .5) c = vB; } else if (w == 5) c = r.y < .035 ? vec3(.75, .72, .64) : vM; else if (w == 6) c = set.z > .5 ? vM : skin; else if (w == 7) c = vec3(.02, .015, .015); else if (w == 8 && set.y > .5) c = vA;
        if (vBand > .5 && vBand < 1.5 && vW.x > 4.5 && abs(r.y - 2.535) < .048 && uOwn.x < .5) c = vB;
        vec3 N = normalize(vN); if (w < 2) { float f = sin(r.y * 21. + sin(r.x * 9. + r.z * 7.) * 2.2) * smoothstep(1.75, 1.15, r.y) + sin((r.x + r.y * .7) * 26.) * .45; N = normalize(N + vec3(.10, .16, .06) * f * (w == 0 ? 1. : .6)); } if (w == 3) c *= .72 + .5 * abs(sin(atan(r.x, r.z - .02) * 9. + sin(r.y * 14.) * .7)); vec3 V = normalize(cameraPosition - vP); vec3 o = floodlit(c, N, V, vW.z) * mix(vec3(.42, .46, .56), vec3(1.), vSun); { float hit = clamp(vC.z, 0., 1.), rim = pow(1. - max(dot(N, V), 0.), 1.4); o = mix(o * (1. + hit * .7), vec3(1.5, .82, .22), hit * (.06 + .9 * rim)); } o = mix(o, vec3(.004, .010, .050) + vec3(.008, .02, .07) * max(0., vP.y * .4), uBlack);
        gl_FragColor = vec4(o, 1.);
#include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false;
    // four lights, four shadows: each a flat drawing of a man laid on the grass away from its light
    const s = (this.sgeo = new THREE.InstancedBufferGeometry()), P: number[] = [], I: number[] = []; for (let i = 0; i < 4; i++) { const b = i * 4; P.push(-1, 0, i, 1, 0, i, -1, 1, i, 1, 1, i); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } s.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); s.setIndex(I); s.setAttribute("iA", this.at[0]); s.setAttribute("iC", this.at[2]); s.setAttribute("iD", this.at[3]); s.instanceCount = 0;
    this.dark = new THREE.Mesh(s, new THREE.ShaderMaterial({ uniforms: { uSun: LAMPS.uSun, uAng: LAMPS.uAng, ...SHADE }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `uniform float uSun, uAng, uShady; uniform sampler2D uMap; uniform vec4 uWin; attribute vec4 iA, iC, iD; varying vec2 vQ; varying float vD; void main(){ float i = position.z, a = i < .5 ? (uSun > .5 ? uAng : .62) : i < 1.5 ? 2.5 : i < 2.5 ? 3.95 : 5.6; vec2 d = vec2(cos(a), sin(a)); float up = cos(iD.x), l = (i < .5 || i > 2.5 ? 2.5 : 1.75) * iC.w * max(.22, up), w = .74 * iC.w * mix(1.5, 1., up); vec2 c = iA.xz + d * iA.y * .7 + vec2(cos(iD.y), -sin(iD.y)) * sin(iD.x) * 1.2 * iC.w; vec2 q = c + d * (position.y * l - .14 * iC.w - (1. - up) * l * .5) + vec2(-d.y, d.x) * position.x * w; vQ = vec2(position.x, position.y); vD = (uSun > .5 ? (i < .5 ? .62 : 0.) : i < .5 || i > 2.5 ? .3 : .4) * (1. - iD.z) / (1. + max(0., iA.y) * .3) * step(-1., iA.y); if (uShady > .5) vD *= mix(.3, 1., smoothstep(.35, .85, texture2D(uMap, (vec2(iA.x, -iA.z) - uWin.xy) / uWin.zw).r)); gl_Position = uSun > .5 && i > .5 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(q.x, .025, q.y, 1.); }`,
      fragmentShader: `varying vec2 vQ; varying float vD; float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)) - r; } void main(){ vec2 p = vec2(abs(vQ.x) * .74, vQ.y * 2.4); float d = min(cap(p, vec2(.16, .1), vec2(.17, .85), .1), min(cap(p, vec2(.0, 1.), vec2(.12, 1.6), .28), cap(p, vec2(0., 2.05), vec2(0., 2.1), .22))); d = min(d, cap(p, vec2(.42, 1.6), vec2(.5, .95), .09)); float a = smoothstep(.09, -.05, d) * vD * (1. - vQ.y * .6); if (a < .01) discard; gl_FragColor = vec4(.01, .035, .03, a); }` })); this.dark.frustumCulled = false; this.dark.renderOrder = 2;
  }
  begin() { this.n = 0; }
  /** x, z on the grass, y off it; yaw as three.js turns; swing of the legs; kick 0 to 1 or -1; tilt and which way (rules' angle); fade 0 to 1 */
  put(x: number, y: number, z: number, yaw: number, ph: number, amp: number, arms: number, kick: number, kind: number, seed: number, flash: number, size: number, tilt: number, dir: number, fade: number, crouch: number) {
    if (this.n >= this.most) return; const o = this.n++ * 4, [A, B, C, D] = this.at, a = A.array as Float32Array, b = B.array as Float32Array, c = C.array as Float32Array, d = D.array as Float32Array; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; b[o] = ph; b[o + 1] = amp; b[o + 2] = arms; b[o + 3] = kick; c[o] = kind; c[o + 1] = seed; c[o + 2] = flash; c[o + 3] = size; d[o] = tilt; d[o + 1] = dir; d[o + 2] = fade; d[o + 3] = crouch;
  }
  end() { this.geo.instanceCount = this.sgeo.instanceCount = this.n; for (const q of this.at) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } }
  swap(body: THREE.BufferGeometry) { this.geo.index = body.index; for (const k in body.attributes) this.geo.setAttribute(k, body.attributes[k]); }
  dispose() { this.kits.tex.dispose(); this.geo.dispose(); this.sgeo.dispose(); (this.mesh.material as THREE.Material).dispose(); (this.dark.material as THREE.Material).dispose(); }
}
