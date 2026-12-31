/** The Street's evening: a low sun down the road, then lamps. The baked light is kept in parts (sky, sun, lamps) so dusk can really turn to night. */
import L from "../../../../lib/toss/sets/street.light.json";
import S from "../../../../lib/toss/sets/street.json";
import { f } from "../../scene/glsl";

const [X0, X1, Z0, Z1] = L.rect, H = S.lamp.h + S.road.kerb - 0.12, N = S.lamps.length;
export const LAMP0 = S.lamps[0][1];
export const STREET_GLSL = /* glsl */ `
uniform vec3 uSkyT; uniform float uLampK, uCas, uFront, uNight, uRain, uBed; uniform sampler2D uLamps;
vec3 skyT() { return uSkyT + vec3(.085, .066, .05) * uNight; } // after dark the town itself lights the slates a little
// ---- lamps follow the night, or come on one after another from the one you hit
float lampOn(vec3 p) { if (p.x > ${f(S.road.front + 0.1)} && p.z > ${f(S.bedroom.z[0] - 2)} && p.z < ${f(S.bedroom.z[1] + 2)} && p.y > ${f(S.bedroom.y[0] - 0.9)} && p.y < 5.8) return uBed * 1.5; return max(uLampK, uCas * (1. - smoothstep(uFront - 3.5, uFront, abs(p.z - ${f(LAMP0)})))); }
vec3 lampAt(vec3 p, vec3 n) {
  vec3 s = vec3(0.); vec3 at[${N}] = vec3[${N}](${S.lamps.map(([x, z]) => `vec3(${f(x)}, ${f(H)}, ${f(z)})`).join(", ")});
  for (int i = 0; i < ${N}; i++) { vec3 d = at[i] - p; float r = max(dot(d, d), .25); d *= inversesqrt(r); s += vec3(1., .60, .28) * (6.4 / r) * (.22 + .78 * max(dot(n, d), 0.)) * lampOn(at[i]); }
  vec3 q = vec3(${f(-S.road.front + 0.75)}, 2.35, 3.6) - p; float r = max(dot(q, q), .4); s += vec3(1., .60, .28) * (3. / r) * (.4 + .6 * max(dot(n, normalize(q)), 0.)) * max(uLampK, .25) * step(${f(-S.road.front)}, p.x);
  return s;
}
// ---- the open bedroom window lights the wall and the frame round it
vec3 spill(vec3 p, vec3 n) { vec3 d = vec3(${f(S.road.front - 0.55)}, ${f((S.bedroom.y[0] + S.bedroom.y[1]) / 2)}, ${f((S.bedroom.z[0] + S.bedroom.z[1]) / 2)}) - p; float r = dot(d, d); return r > 16. || p.x > ${f(S.road.front + 0.12)} ? vec3(0.) : vec3(1., .66, .36) * uBed * (.55 / (r + .55)) * (.35 + .65 * max(dot(n, d / sqrt(r)), 0.)) * smoothstep(16., 6., r); }
// ---- the sun is low behind the right-hand roofs: work out where its ray crosses the line of the gutters
float sunAt(vec3 p) {
  float s = 1.;
  if (p.z > ${f(S.wall.z)}) { float t = (p.z - ${f(S.wall.z)}) / -uSunDir.z, w = .02 + t * .02; s = smoothstep(${f(S.wall.h + 0.07)} - w, ${f(S.wall.h + 0.07)} + w, p.y + t * uSunDir.y); }
  if (p.x > ${f(S.road.front)}) { if (p.z < ${f(S.terrace.z0)} && p.y < ${f(S.terrace.eaves)}) return 0.; return s * smoothstep(5., 6., p.y + max(0., p.z - ${f(S.terrace.z0)}) * .15); }
  float t = (${f(S.road.front)} - p.x) / uSunDir.x, z = p.z + t * uSunDir.z, y = p.y + t * uSunDir.y, w = .05 + t * .018;
  return z > ${f(S.terrace.z0)} ? s : s * smoothstep(${f(S.terrace.eaves + 0.05)} - w, ${f(S.terrace.eaves + 0.05)} + w, y);
}
float dapple(vec3 p) { return 1.; }
vec2 groundAt(vec2 g) { return vec2(clamp((g.x - ${f(X0)}) / ${f(X1 - X0)}, .004, .996), 1. - clamp((g.y - ${f(Z0)}) / ${f(Z1 - Z0)}, .002, .998)); }
vec3 softGround(vec2 g) { vec2 q = groundAt(g); vec3 c = textureLod(uGround, q, 0.).rgb, l = textureLod(uLamps, q, 0.).rgb; return c * c * LMAX * uSkyT + l * l * LMAX * lampOn(vec3(g.x, 0., g.y)); }
`;
