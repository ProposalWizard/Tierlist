/** Hundreds of men in one draw, and the four shadows floodlights give each of them in another. No matrices: the shader poses them from sixteen numbers a man. */
import * as THREE from "three";
import { figure, JOINT } from "./figure";
/** Every kit there is: shirt, second colour, shorts, socks, pattern (0 plain, 1 hoops, 2 stripes, 3 halves, 4 sash, 5 chest band), sleeves (0 short, 1 long), gloves; and how he is built: wide, tall, belly, head. */
interface Kit { c: [string, string, string, string]; pat: number; long: 0 | 1; hands?: string; bare?: boolean; build: [number, number, number, number]; boot?: string }
export const KITS: Kit[] = [
  { c: ["#d9692a", "#26314a", "#26314a", "#d9692a"], pat: 0, long: 0, build: [1.06, 1, 0.13, 1] },
  { c: ["#7fc4de", "#1f3b63", "#f0ead8", "#7fc4de"], pat: 2, long: 0, build: [0.84, 1, 0, 0.98], boot: "#e9e2c8" },
  { c: ["#6d4a8c", "#241c33", "#241c33", "#6d4a8c"], pat: 3, long: 0, build: [0.98, 1.02, 0, 1] },
  { c: ["#a92634", "#1f161a", "#1f161a", "#a92634"], pat: 1, long: 0, build: [1.2, 1, 0.05, 0.86] },
  { c: ["#dd86a0", "#5a2740", "#5a2740", "#dd86a0"], pat: 0, long: 1, hands: "#f3efe2", build: [1.02, 1.04, 0, 1] },
  { c: ["#e8b48c", "#c9372c", "#41618e", "#ded8c8"], pat: 0, long: 0, bare: true, build: [1.02, 1, 0.1, 1.04], boot: "#ded8c8" },
  { c: ["#e6a823", "#1d1a18", "#1d1a18", "#e6a823"], pat: 2, long: 0, build: [1.12, 1, 0.06, 0.82] },
  { c: ["#2f9b94", "#123a3c", "#123a3c", "#2f9b94"], pat: 5, long: 1, hands: "#f3efe2", build: [1.16, 0.97, 0.06, 0.84] },
  { c: ["#6e1524", "#e6b64c", "#e6b64c", "#6e1524"], pat: 4, long: 0, build: [1.24, 0.98, 0.04, 0.8] },
  { c: ["#f6efdc", "#c9372c", "#f6efdc", "#c9372c"], pat: 5, long: 0, build: [1, 1, 0, 1.04], boot: "#1d1a1c" },
  { c: ["#4b5a68", "#c9372c", "#3a3f4a", "#3a3f4a"], pat: 0, long: 1, build: [1.05, 0.98, 0.1, 1] },
];
/** the last two: you, and the people who come to watch */
export const YOU = 9, FAN = 10;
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
export const LIGHT = /* glsl */ `
vec3 floodlit(vec3 c, vec3 N, vec3 V, float ao){
  float key = smoothstep(-.12, .75, dot(N, normalize(vec3(-.45, .72, .52)))), two = smoothstep(.0, .9, dot(N, normalize(vec3(.75, .5, -.35)))), up = N.y * .5 + .5;
  vec3 l = mix(vec3(.13, .17, .2), vec3(.34, .42, .5), up) * ao + vec3(1.02, .93, .76) * key * mix(.55, 1., ao) * 1.12 + vec3(.36, .5, .66) * two * .55;
  float nv = max(0., dot(N, V)), edge = smoothstep(.02, .42, nv); vec3 o = c * l; o *= mix(.38, 1., edge); o += (vec3(1., .93, .78) * pow(1. - nv, 3.) * max(0., N.y + .15) * .42) * (.25 + c); return o; }`;
export class Men {
  readonly mesh: THREE.Mesh; readonly dark: THREE.Mesh; private geo: THREE.InstancedBufferGeometry; private sgeo: THREE.InstancedBufferGeometry; private at: THREE.InstancedBufferAttribute[]; n = 0; readonly u: Record<string, { value: unknown }>;
  constructor(private most: number, body: THREE.BufferGeometry = figure(false), number = false) {
    const g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = body.index; for (const k in body.attributes) g.setAttribute(k, body.attributes[k]); this.at = ["iA", "iB", "iC", "iD"].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); g.instanceCount = 0;
    const flat = (f: (k: Kit) => string) => KITS.map((k) => lin(f(k))); this.u = { uA: { value: flat((k) => k.c[0]) }, uB: { value: flat((k) => k.c[1]) }, uS: { value: flat((k) => k.c[2]) }, uK: { value: flat((k) => k.c[3]) }, uBoot: { value: flat((k) => k.boot ?? "#1a1719") }, uHand: { value: flat((k) => k.hands ?? "#000000") }, uSet: { value: KITS.map((k) => new THREE.Vector4(k.pat, k.long, k.hands ? 1 : 0, k.bare ? 1 : 0)) }, uBuild: { value: KITS.map((k) => new THREE.Vector4(...k.build)) }, uSkin: { value: SKINS.map(lin) }, uHair: { value: HAIRS.map(lin) }, uOwn: { value: new THREE.Vector4(0, 0, 0, 0) }, uOwnSkin: { value: new THREE.Color() }, uOwnHair: { value: new THREE.Color() }, uNo: { value: null }, uBlack: { value: 0 } };
    const N = KITS.length, m = new THREE.ShaderMaterial({ uniforms: this.u as Record<string, THREE.IUniform>, defines: number ? { NUMBER: 1 } : {}, vertexShader: `attribute vec3 aWhat; attribute vec4 iA, iB, iC, iD; uniform vec4 uBuild[${N}]; varying vec3 vN, vP, vR; varying vec4 vC; varying vec3 vW; ${POSE}
      void main(){ int k = int(iC.x + .5); vec4 b = uBuild[k]; vec3 p = position, n = normal; float part = aWhat.x; vR = position; vW = aWhat; vC = iC;
        if (part < .5) { float t = smoothstep(1., 1.2, p.y) * (1. - smoothstep(1.35, 1.75, p.y)); p.z += max(0., n.z) * t * b.z * 1.5; p.x *= 1. + t * b.z * .8; }
        if (part > 4.5) p = (p - vec3(0., 2.06, 0.)) * b.w + vec3(0., 2.06, 0.);
        pose(part, iB, iD.w, iC.y, p, n); p *= vec3(b.x, b.y, b.x) * iC.w * (1. - iD.z); float c = cos(iA.w), s = sin(iA.w); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
        if (iD.x > .001) { vec3 ax = vec3(cos(iD.y), 0., -sin(iD.y)); ax = normalize(cross(vec3(0., 1., 0.), ax)); p = around(p, ax, iD.x); n = around(n, ax, iD.x); p.y += sin(iD.x) * .3 * iC.w; }
        p += iA.xyz; vN = n; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform vec3 uA[${N}], uB[${N}], uS[${N}], uK[${N}], uBoot[${N}], uHand[${N}], uSkin[6], uHair[6]; uniform vec4 uSet[${N}]; uniform vec3 uOwnSkin, uOwnHair; uniform vec4 uOwn; uniform float uBlack; uniform sampler2D uNo; varying vec3 vN, vP, vR, vW; varying vec4 vC; ${LIGHT}
      void main(){         int k = int(vC.x + .5), w = int(vW.y + .5); vec4 set = uSet[k]; float sd = vC.y; vec3 skin = uOwn.x > .5 ? uOwnSkin : uSkin[int(fract(sd * 17.3) * 5.99)], c = skin; vec3 r = vR;
        if (w == 0 && set.w < .5) { float two = 0.; if (set.x > .5 && set.x < 1.5) two = step(.5, fract(r.y * 2.9)); else if (set.x < 2.5 && set.x > 1.5) two = step(.5, fract(r.x * 4.2 + .25)); else if (set.x > 2.5 && set.x < 3.5) two = step(0., r.x); else if (set.x > 3.5 && set.x < 4.5) two = step(abs(r.y - 1.62 - r.x * 1.1), .13); else if (set.x > 4.5) two = step(abs(r.y - 1.63), .105);
          c = mix(uA[k], uB[k], two); if (vW.x < .5 && r.y > 2.0) c = uB[k];
#ifdef NUMBER
          if (vW.x < .5 && r.z < -.02 && abs(r.x) < .27 && r.y > 1.2 && r.y < 1.93) { vec2 t = vec2(.5 - r.x / .54, (r.y - 1.2) / .73); vec4 q = texture2D(uNo, t); c = mix(uA[k], uB[k], q.a); }
#endif
        } else if (w == 0) c = r.y > 1.93 ? uB[k] : skin; else if (w == 1) { c = uS[k]; if (set.w < .5 && abs(r.x) > .3 && r.y < 1.02) c = mix(c, uA[k], .85); } else if (w == 3) c = uOwn.x > .5 ? uOwnHair : (sd > .86 ? skin * .94 : uHair[int(fract(sd * 31.7) * 5.99)]); else if (w == 4) { c = uK[k]; if (r.y > .5) c = uB[k]; } else if (w == 5) c = r.y < .035 ? vec3(.75, .72, .64) : uBoot[k]; else if (w == 6) c = set.z > .5 ? uHand[k] : skin; else if (w == 7) c = vec3(.02, .015, .015); else if (w == 8 && set.y > .5) c = uA[k];
        vec3 N = normalize(vN); if (w < 2) { float f = sin(r.y * 21. + sin(r.x * 9. + r.z * 7.) * 2.2) * smoothstep(1.75, 1.15, r.y) + sin((r.x + r.y * .7) * 26.) * .45; N = normalize(N + vec3(.10, .16, .06) * f * (w == 0 ? 1. : .6)); } if (w == 3) c *= .72 + .5 * abs(sin(atan(r.x, r.z - .02) * 9. + sin(r.y * 14.) * .7)); vec3 V = normalize(cameraPosition - vP); vec3 o = floodlit(c, N, V, vW.z); o = mix(o, vec3(1., .96, .86), clamp(vC.z, 0., 1.) * .5); o = mix(o, vec3(.006, .011, .014) + vec3(.012, .02, .022) * max(0., vP.y * .4), uBlack);
        gl_FragColor = vec4(o, 1.);
#include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false;
    // four lights, four shadows: each a flat drawing of a man laid on the grass away from its light
    const s = (this.sgeo = new THREE.InstancedBufferGeometry()), P: number[] = [], I: number[] = []; for (let i = 0; i < 4; i++) { const b = i * 4; P.push(-1, 0, i, 1, 0, i, -1, 1, i, 1, 1, i); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } s.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); s.setIndex(I); s.setAttribute("iA", this.at[0]); s.setAttribute("iC", this.at[2]); s.setAttribute("iD", this.at[3]); s.instanceCount = 0;
    this.dark = new THREE.Mesh(s, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 iA, iC, iD; varying vec2 vQ; varying float vD; void main(){ float i = position.z, a = i < .5 ? .62 : i < 1.5 ? 2.5 : i < 2.5 ? 3.95 : 5.6; vec2 d = vec2(cos(a), sin(a)); float up = cos(iD.x), l = (i < .5 || i > 2.5 ? 2.5 : 1.75) * iC.w * max(.22, up), w = .74 * iC.w * mix(1.5, 1., up); vec2 c = iA.xz + d * iA.y * .7 + vec2(cos(iD.y), -sin(iD.y)) * sin(iD.x) * 1.2 * iC.w; vec2 q = c + d * (position.y * l - .14 * iC.w - (1. - up) * l * .5) + vec2(-d.y, d.x) * position.x * w; vQ = vec2(position.x, position.y); vD = (i < .5 || i > 2.5 ? .3 : .4) * (1. - iD.z) / (1. + max(0., iA.y) * .3) * step(-1., iA.y); gl_Position = projectionMatrix * viewMatrix * vec4(q.x, .025, q.y, 1.); }`,
      fragmentShader: `varying vec2 vQ; varying float vD; float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)) - r; } void main(){ vec2 p = vec2(abs(vQ.x) * .74, vQ.y * 2.4); float d = min(cap(p, vec2(.16, .1), vec2(.17, .85), .1), min(cap(p, vec2(.0, 1.), vec2(.12, 1.6), .28), cap(p, vec2(0., 2.05), vec2(0., 2.1), .22))); d = min(d, cap(p, vec2(.42, 1.6), vec2(.5, .95), .09)); float a = smoothstep(.09, -.05, d) * vD * (1. - vQ.y * .6); if (a < .01) discard; gl_FragColor = vec4(.01, .035, .03, a); }` })); this.dark.frustumCulled = false; this.dark.renderOrder = 2;
  }
  begin() { this.n = 0; }
  /** x, z on the grass, y off it; yaw as three.js turns; swing of the legs; kick 0 to 1 or -1; tilt and which way (rules' angle); fade 0 to 1 */
  put(x: number, y: number, z: number, yaw: number, ph: number, amp: number, arms: number, kick: number, kind: number, seed: number, flash: number, size: number, tilt: number, dir: number, fade: number, crouch: number) {
    if (this.n >= this.most) return; const o = this.n++ * 4, [A, B, C, D] = this.at, a = A.array as Float32Array, b = B.array as Float32Array, c = C.array as Float32Array, d = D.array as Float32Array; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; b[o] = ph; b[o + 1] = amp; b[o + 2] = arms; b[o + 3] = kick; c[o] = kind; c[o + 1] = seed; c[o + 2] = flash; c[o + 3] = size; d[o] = tilt; d[o + 1] = dir; d[o + 2] = fade; d[o + 3] = crouch;
  }
  end() { this.geo.instanceCount = this.sgeo.instanceCount = this.n; for (const q of this.at) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } }
  swap(body: THREE.BufferGeometry) { this.geo.index = body.index; for (const k in body.attributes) this.geo.setAttribute(k, body.attributes[k]); }
  dispose() { this.geo.dispose(); this.sgeo.dispose(); (this.mesh.material as THREE.Material).dispose(); (this.dark.material as THREE.Material).dispose(); }
}
