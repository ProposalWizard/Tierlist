/** The Stadium's evening: the sun comes in over the left-hand roof and lays its edge across the grass; then the floodlights all round the roof take over. */
import S from "../../../../lib/toss/sets/stadium.json";
import { f } from "../../scene/glsl";

const F = S.front, R = S.roof, T = S.tunnel, L = S.lodge, B = S.boxes;
export const STAD_GLSL = /* glsl */ `
#define HIGH
uniform vec3 uSkyT; uniform float uLampK, uNight, uCrowd, uCheer, uTorch, uTifo, uHit; uniform vec4 uScreen; /* what is on: word, seconds since, ball x, ball y */ uniform sampler2D uWords;
vec3 skyT() { return uSkyT; }
/** How far back from the front wall a place is (below 0 = out on the grass). The corners are round. */
float backOf(vec2 g) { vec2 q = abs(g) - vec2(${f(F.x - F.r)}, ${f(F.z - F.r)}); return (q.x > 0. && q.y > 0. ? length(q) : max(q.x, q.y)) - ${f(F.r)}; }
bool inTunnel(vec3 p) { return p.x < ${f(-F.x + 0.2)} && p.x > ${f(-F.x - T.deep - 1)} && abs(p.z) < ${f(T.w + 0.3)} && p.y < ${f(T.h + 0.1)}; }
bool inLodge(vec3 p) { return p.z < ${f(-F.z - B.d + 0.16)} && abs(p.x) < ${f(L.w + 0.1)} && p.y > ${f(L.y0 - 0.1)} && p.y < ${f(L.y1 + 0.1)}; }
float lampOn(vec3 p) { return inTunnel(p) ? 1. : inLodge(p) ? max(uLampK, .55) : uLampK; }
vec3 one(vec3 p, vec3 n, vec3 at, vec3 c) { vec3 d = at - p; float r = max(dot(d, d), .2); return c / r * (.25 + .75 * max(dot(n, d * inversesqrt(r)), 0.)); }
/** The nearest floodlight on each of the four sides. */
vec3 flood(int i, vec3 p) { float y = ${f(R.y0 - 0.6)}, x = ${f(F.x + R.d0 + 0.6)}, z = ${f(F.z + R.d0 + 0.6)}, a = clamp(p.z, -46., 46.), b = clamp(p.x, -26., 26.); return i == 0 ? vec3(-x, y, a) : i == 1 ? vec3(x, y, a) : i == 2 ? vec3(b, y, -z) : vec3(b, y, z); }
vec3 floods(vec3 p, vec3 n) { float s = 0.; for (int i = 0; i < 4; i++) { vec3 d = flood(i, p) - p; float r = max(length(d), 4.); s += (.10 + .90 * max(dot(n, d / r), 0.)) / r * (i < 2 ? 1. : .72); } return vec3(1., .96, .90) * s * 17.5 * smoothstep(${f(R.y0 + 2.5)}, ${f(R.y0 - 1)}, p.y); }
vec3 lampAt(vec3 p, vec3 n) {
  if (inTunnel(p)) { vec3 s = vec3(0.); float k = (floor((p.x - ${f(-F.x - T.deep + 0.15)}) / 2.9) + .5) * 2.9 + ${f(-F.x - T.deep + 0.15)}; for (int i = -1; i < 2; i++) { float x = k + float(i) * 2.9; if (x < ${f(-F.x)}) s += one(p, n, vec3(x, ${f(T.h - 0.15)}, 0.), vec3(1., .88, .70) * 1.5); } return s + floods(p, n) * uLampK * smoothstep(${f(-F.x - 7)}, ${f(-F.x)}, p.x) * .6; }
  vec3 s = floods(p, n) * uLampK; if (inLodge(p)) s = s * .3 + one(p, n, vec3(0., ${f(L.y0 + 1.9)}, ${f(-F.z - B.d - L.deep + 0.8)}), vec3(1., .66, .36) * 2.6); return s;
}
/** A lamp is a point: right beside one, never brighter than this. */
vec3 spill(vec3 p, vec3 n) { return vec3(0.); }
float sunAt(vec3 p) {
  if (p.y > ${f(R.y1 - 0.15)}) return 1.; if (inTunnel(p) && p.x < ${f(-F.x - 0.4)}) return 0.; if (inLodge(p)) return 0.;
  float t = (${f(R.y0)} - p.y) / uSunDir.y, w = .03 + t * .009; vec2 q = p.xz + uSunDir.xz * t; return smoothstep(w, -w, backOf(q) - ${f(R.d0)});
}
float dapple(vec3 p) { return 1.; }
vec3 softGround(vec2 g) { float d = backOf(g); return vec3(uMid) * (abs(g.y) < ${f(T.w)} && g.x < ${f(-F.x)} ? mix(.16, .6, smoothstep(${f(-F.x - 5)}, ${f(-F.x)}, g.x)) : 1. - .42 * smoothstep(-22., 3., d)); }
`;
