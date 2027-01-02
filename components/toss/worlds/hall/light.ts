/** Above the clouds, an hour before the sun goes down. The sky is a sum, not a photo: the same few lines draw it, light the clouds and feed the mirrors. */
import * as T from "three";
import { DOORS } from "../../../../lib/toss/sets/hall.plan";
import { f } from "../../scene/glsl";
import type { WorldArt } from "../art";

const n3 = (x: number, y: number, z: number): [number, number, number] => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
/** Low on the left, a little in front of you: everything has one golden side. */
export const SUN = n3(-0.86, 0.34, 0.16);
const K = 1 / 0.282095, Q = 1 / 0.488603;
export const HALL_LIGHT: WorldArt["light"] = {
  lmax: 6, panoMax: 3, sunE: Math.PI * 2.5, sunCol: [1, 0.72, 0.42], sunward: SUN,
  // blue from above, warm from the clouds below and from where the sun is
  sh: [[0.40 * K, 0.37 * K, 0.43 * K], [0.03 * Q, 0.06 * Q, 0.13 * Q], [0.05 * Q, 0.02 * Q, 0 * Q], [-0.15 * Q, -0.07 * Q, 0.01 * Q], ...Array.from({ length: 5 }, () => [0, 0, 0] as [number, number, number])],
};
/** The colour of the light in each doorway: the garden's gold, then one for each that is still to come. */
export const HUES: [number, number, number][] = [[1, 0.78, 0.42], [0.22, 0.72, 1], [1, 0.42, 0.16], [0.72, 0.42, 1]];
export const HALL_GLSL = /* glsl */ `
#define HIGH
uniform sampler2D uNoise; uniform vec4 uDoors[${DOORS.length}]; /* where the middle of each doorway is, and how bright it is now */ uniform vec3 uHues[${DOORS.length}];
float sunAt(vec3 p) { return 1.; }
float dapple(vec3 p) { return 1.; }
vec3 softGround(vec2 g) { return vec3(uMid); }
vec3 skyT() { return vec3(1.); }
float lampOn(vec3 p) { return 0.; }
/** Light falling out of the doorways, only on their front side. */
vec3 lampAt(vec3 p, vec3 n) {
  vec3 s = vec3(0.);
  for (int i = 0; i < ${DOORS.length}; i++) { vec3 d = uDoors[i].xyz - p; float r = max(dot(d, d), .6), q = sqrt(r); float front = smoothstep(-.4, 1.4, -d.z); s += uHues[i] * uDoors[i].w * front / (1. + r * .55) * (.25 + .75 * max(dot(n, d / q), 0.)); }
  return s;
}
vec3 spill(vec3 p, vec3 n) { return lampAt(p, n); }
`;
/** heaven(from, d): everything you see past the rocks, looking along d. */
export const HEAVEN = /* glsl */ `
float fb(vec2 p) { vec4 a = texture2D(uNoise, p), b = texture2D(uNoise, p * 3.7 + .31); return a.r * .68 + b.g * .32; }
float deck(vec2 p) { return fb(p * .0021 + uTime * .00016) * .74 + texture2D(uNoise, p * .0165 - uTime * .0003).r * .26; }
vec3 heaven(vec3 from, vec3 d) {
  float h = d.y, g = max(dot(d, uSunDir), 0.), side = .5 + .5 * dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz));
  vec3 low = mix(vec3(.98, .56, .50), vec3(1.75, .92, .42), side * side), c = mix(low, mix(vec3(.62, .44, .62), vec3(1.02, .62, .50), side), smoothstep(.0, .17, h));
  c = mix(c, vec3(.235, .285, .56), smoothstep(.10, .46, h)); c = mix(c, vec3(.055, .085, .235), smoothstep(.38, .95, h));
  // high thin cloud, lit from under
  if (h > .02) { vec2 q = d.xz / (h + .22); float w = fb(q * vec2(.05, .11) + .4), x = texture2D(uNoise, q * vec2(.16, .42) + w * .25).r; float ci = smoothstep(.50, .78, w * .72 + x * .34) * smoothstep(.03, .2, h); c = mix(c, mix(vec3(1.12, .58, .52), vec3(1.9, 1.05, .58), side), ci * .62); }
  // towers of cloud standing far off
  { float az = atan(d.x, -d.z) * .1591549, b = fb(vec2(az * 1.0, .17)), m = texture2D(uNoise, vec2(az * 5., .6)).g, H = -.03 + .34 * smoothstep(.47, .74, b) + .055 * m; vec2 q = vec2(az * 7., h * 1.9); float e = texture2D(uNoise, q).r, e2 = texture2D(uNoise, q + vec2(${f(-0.035)}, .03)).r, k = smoothstep(H + .012, H - .03, h + (e - .5) * .075);
    vec3 t = mix(vec3(.50, .36, .50), mix(vec3(1.05, .66, .56), vec3(1.95, 1.18, .68), side), clamp(.52 + (e - e2) * 3.4 + (h - H) * 1.2 + .2 * side, 0., 1.)); t = mix(t, low, .50 * (1. - smoothstep(.0, .3, h))); c = mix(c, t, k * .92); }
  c += vec3(1., .52, .20) * (.30 * pow(g, 6.) + .9 * pow(g, 48.)) + vec3(1., .80, .52) * 26. * smoothstep(.99905, .9996, g);
  // the sea of cloud: looked through from the top down until it is thick
  if (h < .004) {
    float dn = max(-h, .0035), T_ = 0.; vec2 p = vec2(0.); float y = 0., was = 1., hit = -1.;
    for (int i = 0; i < 9; i++) { y = -11. - float(i) * 2.1; T_ = (from.y - y) / dn; p = from.xz + d.xz * T_; float n = deck(p), top = -33. + 34. * n, gap = y - top; if (gap < 0.) { float k = was / max(was - gap, 1e-3); y += 2.1 * (1. - k); T_ = (from.y - y) / dn; p = from.xz + d.xz * T_; hit = 1.; break; } was = gap; }
    vec2 s = normalize(uSunDir.xz); float n0 = deck(p), n1 = deck(p + s * 7.), n2 = deck(p + s * 24.), fine = texture2D(uNoise, p * .05 + uTime * .0006).g - .5, sl = clamp(.5 + (n0 - n1) * 7.5 + (n0 - n2) * 3.2 + fine * .34, 0., 1.), deep = smoothstep(-31., -12., y);
    vec3 cl = mix(vec3(.30, .25, .42), mix(vec3(1.10, .66, .52), vec3(1.72, 1.06, .62), side), sl * (.35 + .65 * deep)); cl += vec3(.10, .07, .09) * deep; float far = 1. - exp(-T_ * .0030); cl = mix(cl, low * 1.02, far * .94); c = mix(c, cl, smoothstep(.004, -.012, h));
  }
  return c;
}
`;
/** Cloud-like noise that repeats, worked out once: two soft fields and two fine ones. */
export function noise(n = 256): T.DataTexture {
  const rnd = (x: number, y: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, at = (x: number, y: number, per: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), m = (k: number) => ((k % per) + per) % per, h = (p: number, q: number) => rnd(m(p), m(q), s); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let s = 0, a = 0.5, per = c < 2 ? 4 : 16, sum = 0; for (let o = 0; o < 5; o++) { s += a * at((x / n) * per, (y / n) * per, per, c * 13 + o * 7); sum += a; a *= 0.52; per *= 2; } d[(y * n + x) * 4 + c] = Math.round(255 * Math.min(1, Math.max(0, (s / sum - 0.5) * 1.55 + 0.5))); }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export const hallUniforms = () => ({ uNoise: { value: noise() }, uDoors: { value: DOORS.map((d) => new T.Vector4(d.at[0], d.at[1] + 2.2, d.at[2] + 0.5, 0)) }, uHues: { value: HUES.map((c) => new T.Vector3(...c)) } });
