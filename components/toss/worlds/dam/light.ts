/** The Dam's morning: one low sun from down the valley on the left. Which places it reaches yet is worked out once, from the same hills the ball rolls on. */
import * as T from "three";
import L from "../../../../lib/toss/sets/dam.light.json";
import S from "../../../../lib/toss/sets/dam.json";
import { land } from "../../../../lib/toss/sets/damland";
import { f } from "../../scene/glsl";

const A = S.arch, W = S.tower, [sx, sy, sz] = L.sunward, flat = Math.hypot(sx, sz), TAN = sy / flat, DX = sx / flat, DZ = sz / flat;
const BOX = { x: -150, z: -290, w: 300, d: 450, n: 150, m: 225 };
/** For every place: how high the shadow of the hills stands over it (metres). Below that there is no sun. */
export function shadeMap(): T.DataTexture {
  const X0 = -430, Z0 = -560, C = 5, N = 120, M = 146, g = new Float32Array(N * M); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) g[j * N + i] = land(X0 + i * C, Z0 + j * C);
  const at = (x: number, z: number) => { const a = Math.min(N - 1.01, Math.max(0, (x - X0) / C)), b = Math.min(M - 1.01, Math.max(0, (z - Z0) / C)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = j * N + i; return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + N] * (1 - u) + g[k + N + 1] * u) * v; };
  const d = new Uint16Array(BOX.n * BOX.m); for (let j = 0; j < BOX.m; j++) for (let i = 0; i < BOX.n; i++) { const x = BOX.x + ((i + 0.5) / BOX.n) * BOX.w, z = BOX.z + ((j + 0.5) / BOX.m) * BOX.d; let h = -120; for (let s = 5; s < 300; s += 3 + s * 0.05) h = Math.max(h, at(x + DX * s, z + DZ * s) - s * TAN); d[j * BOX.n + i] = T.DataUtils.toHalfFloat(h); }
  const t = new T.DataTexture(d, BOX.n, BOX.m, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
/** A tile of small waves: slopes in r and g, height in b. Made here, so there is nothing to download. */
export function waves(): T.DataTexture {
  const N = 128, d = new Uint8Array(N * N * 4), K: number[][] = []; let s = 9; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const k = 1 + Math.floor(r() * r() * 15), a = r() * 6.283; K.push([Math.round(k * Math.cos(a)), Math.round(k * Math.sin(a)), r() * 6.283, 1 / (1 + k) ** 0.9]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let h = 0, x = 0, y = 0; for (const [a, b, p, w] of K) { const t = (6.2832 * (a * i + b * j)) / N + p; h += w * Math.sin(t); x += w * a * Math.cos(t); y += w * b * Math.cos(t); } const o = (j * N + i) * 4, q = (v: number) => Math.max(0, Math.min(255, 127.5 + 127.5 * v)); d[o] = q(x / 13); d[o + 1] = q(y / 13); d[o + 2] = q(h / 4); d[o + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const DAM_GLSL = /* glsl */ `
#define HIGH
#define VEIL
uniform vec3 uSkyT; uniform float uLampK, uEarly, uJets; uniform vec3 uDoor; /* the opening in the wall: degrees round, its floor, is it there */ uniform sampler2D uShade, uWaves, uSkyPic; uniform vec4 uRings[4]; /* x, z, seconds since, how hard */ uniform vec3 uMist; /* lake, valley, spray */
vec3 skyT() { return uSkyT; }
float lampOn(vec3 p) { return p.y < -60. && p.x > 8. ? 1. : uLampK; }
bool onLake(vec3 p) { return p.z > ${f(A.z)} && length(p.xz - vec2(0., ${f(A.z)})) > ${f(A.up - 0.3)}; }
/** The four nearest lamps along the road. */
vec3 lampAt(vec3 p, vec3 n) { vec3 s = vec3(0.); if (p.y > -4. && p.y < 7.) { float a = degrees(atan(p.x, p.z - ${f(A.z)})), k = floor(a / 7.5); for (int i = 0; i < 2; i++) { float q = clamp((k + float(i)) * 7.5, -37.5, 37.5); if (abs(q) < 3.5) continue; q = radians(q); vec3 d = vec3(sin(q) * 121.6, 5.3, ${f(A.z)} + cos(q) * 121.6) - p; float r = max(dot(d, d), .4); s += vec3(1., .72, .40) * 9. / r * (.2 + .8 * max(dot(n, d * inversesqrt(r)), 0.)); } } return s; }
vec3 spill(vec3 p, vec3 n) { return vec3(0.); }
float wallShade(vec3 p) { // the wall keeps the sun off the near water; the tower throws a long shadow over it
  vec2 q = p.xz - vec2(0., ${f(A.z)}), d = vec2(${f(DX)}, ${f(DZ)}); float b = dot(q, d), c = dot(q, q) - ${f(A.up * A.up)}, s = 1.; if (c > 0. && b < 0.) { float e = b * b - c; if (e > 0.) { float t = -b - sqrt(e), h = p.y + t * ${f(TAN)}; s = smoothstep(.9 - .008 * t, 1.1 + .008 * t, h); } }
  vec3 r = 1. / uSunDir, lo = (vec3(${f(W.x - W.w)}, -1., ${f(W.z - W.d)}) - p) * r, hi = (vec3(${f(W.x + W.w)}, ${f(W.y)}, ${f(W.z + W.d)}) - p) * r, a = min(lo, hi), z = max(lo, hi); float in_ = max(max(a.x, a.y), max(a.z, 0.02)), out_ = min(z.x, min(z.y, z.z)); return s * (1. - smoothstep(0., .25 + .012 * in_, out_ - in_));
}
float sunAt(vec3 p) { vec2 uv = (p.xz - vec2(${f(BOX.x)}, ${f(BOX.z)})) / vec2(${f(BOX.w)}, ${f(BOX.d)}); float h = texture2D(uShade, clamp(uv, .004, .996)).r; return smoothstep(-.9, 1.3, p.y - h) * (p.z > -12. ? wallShade(p) : 1.); }
float dapple(vec3 p) { return 1.; }
vec3 softGround(vec2 g) { return vec3(uMid) * .8; }
/** Mist lies in the valley and, before the sun is on it, over the lake. Thick low down, gone higher up. */
float layer(float y0, float y1, float l, float base, float H) { float a = exp(-max(y0 - base, 0.) / H), b = exp(-max(y1 - base, 0.) / H), d = y1 - y0; return abs(d) < .05 ? a * l : abs(H * (a - b) / d) * l; }
vec3 mistCol(vec3 d) { float g = max(dot(d, uSunDir), 0.); return uSkyT * vec3(.66, .80, .98) * .92 + uSunK * (.035 + .16 * pow(g, 6.) + .10 * pow(g, 40.)); }
vec3 veil(vec3 c, vec3 p) { vec3 d = p - uEye; float l = length(d), t = layer(uEye.y, p.y, l, ${f(S.river.y)}, 15.) * uMist.y * step(p.z, 8.); if (uMist.x > .0001 && onLake(p) && onLake(uEye)) t += layer(uEye.y, p.y, max(l - 9., 0.), ${f(S.lake.y)}, 1.7) * uMist.x; return mix(c, mistCol(d / l), 1. - exp(-t)); }
/** The sky, sharp, for water to show. */
vec3 skyIn(vec3 d, float lod) { float el = degrees(asin(clamp(d.y, -1., 1.))); vec3 y = textureLod(uSkyPic, vec2(atan(d.x, -d.z) * .1591549 + .5, (clamp(el, -5.5, 61.) + 6.) / 68.), lod).rgb; return y / max(1. - y, .03); }
`;
export const LIGHT_UNIFORMS = () => ({ uSkyT: { value: new T.Vector3(1, 1, 1) }, uLampK: { value: 0 }, uEarly: { value: 0 }, uJets: { value: 0 }, uDoor: { value: new T.Vector3(0, 0, 0) }, uShade: { value: shadeMap() }, uWaves: { value: waves() }, uSkyPic: { value: null as T.Texture | null }, uRings: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, -1, 0)) }, uMist: { value: new T.Vector3(0, 0.004, 0) } });
