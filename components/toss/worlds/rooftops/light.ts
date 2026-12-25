/** The Rooftops' evening: the sun goes down between the two towers, then the floodlights, the sign and the city take over. */
import S from "../../../../lib/toss/sets/rooftops.json";
import { f } from "../../scene/glsl";

const R = S.roofs, P = S.parapet, sk = S.skylight, wall = (r: { x: number[]; z: number[]; y: number }) => [r.x[0], r.x[1], r.z[0] + P.t, r.y + P.h];
/** What stands in front of the sun: from x to x, its near side in z, its top. */
const BLOCK: number[][] = [
  ...[R.s, R.t].map((r) => [r.x[0], r.x[1], r.z[1], r.y + P.h]), ...[R.a, R.b, R.c, R.t, R.e].map(wall),
  ...S.things.filter((t) => t.kind !== "ac" || t.at[2] < 5).map(({ at, size }) => [at[0] - size[0] / 2, at[0] + size[0] / 2, at[2] + size[2] / 2, at[1] + size[1]]),
  [S.tank.at[0] - S.tank.r, S.tank.at[0] + S.tank.r, S.tank.at[2] + S.tank.r * 0.8, S.tank.at[1] + S.tank.leg + S.tank.h],
];
const N = BLOCK.length, [bx, by, bz] = S.switch.at; export const SIGN_X = [4.2, 7.6] as const;
export const ROOF_GLSL = /* glsl */ `
#define HIGH
uniform vec3 uSkyT; uniform vec4 uAim; /* a lamp on the goal you are shooting at */ uniform vec4 uHook; /* the work lamp under the crane's block */ uniform float uLampK, uNight, uSign, uBed, uCity, uFront;
vec3 skyT() { float c = max(uCity, clamp(uFront / 90., 0., 1.)); return uSkyT + (vec3(.170, .105, .075) * c + vec3(.125, .12, .165) * (1. - c)) * uNight; } // after dark the city itself lights the walls a little
/** Has this place got power? In the blackout it comes back outwards from the button. */
float grid(vec3 p) { return max(uCity, smoothstep(0., 3., uFront - distance(p.xz, vec2(${f(bx)}, ${f(bz)})))); }
bool inRoom(vec3 p) { return abs(p.x - ${f(sk.x)}) < ${f(sk.w + 1)} && abs(p.z - ${f(sk.z)}) < ${f(sk.d + 1.1)} && p.y < ${f(R.b.y - 0.05)}; }
// ---- which lamp a place belongs to: the far court's floodlights, the big sign, the bedroom, the one over the button
float lampOn(vec3 p) { if (p.z < ${f(R.e.z[1] + 1)}) return uLampK; if (p.z < ${f(R.t.z[1] + 0.5)} && p.x > 3.) return uSign; if (inRoom(p)) return uBed; return 1.; }
vec3 one(vec3 p, vec3 n, vec3 at, vec3 c) { vec3 d = at - p; float r = max(dot(d, d), .2); return c / r * (.25 + .75 * max(dot(n, d * inversesqrt(r)), 0.)); }
vec3 rail(vec3 p, vec3 n) { return p.z > -62. || p.z < -70. || p.y > -2. ? vec3(0.) : one(p, n, vec3((floor(p.x / 10.5) + .5) * 10.5, -3.6, -68.6), vec3(1., .66, .36) * 5.) * uNight * grid(p); } // the lamps along the railway
vec3 aim(vec3 p, vec3 n) { return uAim.w > .01 ? one(p, n, uAim.xyz, vec3(1., .95, .86) * uAim.w) * smoothstep(9., 5., distance(p, uAim.xyz)) : vec3(0.); }
vec3 lampAt(vec3 p, vec3 n) {
  vec3 s = one(p, n, vec3(${f(bx)}, ${f(by + 0.62)}, ${f(bz + 0.16)}), vec3(1., .62, .32) * (1.1 + 2.2 * uNight * (1. - uCity)));
  if (p.z < -34.) for (int i = 0; i < 4; i++) s += one(p, n, vec3(i < 2 ? -5.6 : 5.6, ${f(R.e.y + 6.2)}, i % 2 == 0 ? ${f(R.e.z[0] + 1.6)} : ${f(R.e.z[1] - 3)}), vec3(1., .93, .82) * 11.) * uLampK;
  if (inRoom(p)) s += one(p, n, vec3(${f(sk.x + sk.w + 0.3)}, ${f(R.b.y - sk.deep + 0.45)}, ${f(sk.z - 0.72)}), vec3(1., .6, .3) * 1.7) * uBed;
  if (p.x > ${f(SIGN_X[0] - 2)} && p.x < ${f(SIGN_X[1] + 3)}) s += one(p, n, vec3(clamp(p.x, ${f(SIGN_X[0])}, ${f(SIGN_X[1])}), ${f(R.t.y + 1.5)}, ${f(R.t.z[1])}), vec3(1., .2, .08) * 2.) * uSign;
  if (uHook.w > .01) s += one(p, n, uHook.xyz, vec3(1., .80, .52) * uHook.w * smoothstep(.0, 1.6, distance(p, uHook.xyz)));
  return s + rail(p, n) + aim(p, n);
}
vec3 spill(vec3 p, vec3 n) { return rail(p, n) + aim(p, n) + (uHook.w > .01 ? one(p, n, uHook.xyz, vec3(1., .80, .52) * uHook.w) * step(distance(p, uHook.xyz), 14.) : vec3(0.)); }
// ---- the sun is low and straight ahead, so one look at each thing in front of it is enough
float sunAt(vec3 p) {
  float s = 1.; vec2 g = vec2(uSunDir.x, uSunDir.y) / -uSunDir.z;
  vec4 b[${N}] = vec4[${N}](${BLOCK.map((b) => `vec4(${b.map(f).join(", ")})`).join(", ")});
  for (int i = 0; i < ${N}; i++) { float t = p.z - b[i].z; if (t < .001) continue; vec2 q = p.xy + g * t; float w = .008 + t * .014; s *= 1. - smoothstep(-w, w, q.x - b[i].x) * smoothstep(-w, w, b[i].y - q.x) * smoothstep(-w, w, b[i].w - q.y); }
  return inRoom(p) ? 0. : s;
}
float dapple(vec3 p) { return 1.; }
vec3 softGround(vec2 g) { return vec3(uMid); }
`;
