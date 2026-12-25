/** Where the evening sun gets to in the garden (read off the baked sheet), the leaves in front of it, and the soft light on the lawn. */
import L from "../../../../lib/toss/sets/garden.light.json";
import { f, STEADY } from "../../scene/glsl";

const S = L.sheet, R = L.rects;
export const GARDEN_GLSL = STEADY + /* glsl */ `
// ---- how much of the sun gets to a place: follow the ray to the first big surface and read the sheet
float sunAt(vec3 p) {
  vec3 d = -uSunDir; float tg = p.y / uSunDir.y, tf = d.x > 0. ? (${f(4.13)} - p.x) / d.x : 1e3, th = (${f(6.48)} - p.z) / d.z;
  float t = max(0., min(tg, min(tf, th))); vec3 q = p + d * t; vec2 px; float row = clamp((q.z - ${f(R.ground[2])}) / ${f(R.ground[3] - R.ground[2])}, .001, .999) * ${f(S.h)};
  if (th <= t + 1e-4 && th < tg) { if (q.y > 3.15) return 1.; px = vec2(${f(S.gw + S.fw)} + clamp(q.y / 3.2, .003, .997) * ${f(S.hw)}, clamp((q.x - ${f(R.house[0])}) / ${f(R.house[1] - R.house[0])}, .001, .999) * ${f(S.hh)}); }
  else if (tf <= t + 1e-4 && tf < tg) { if (q.y > 1.87) return 1.; px = vec2(${f(S.gw)} + clamp(q.y / 1.9, .006, .994) * ${f(S.fw)}, row); }
  else px = vec2(clamp((q.x - ${f(R.ground[0])}) / ${f(R.ground[1] - R.ground[0])}, .001, .999) * ${f(S.gw)}, row);
  return textureLod(uSheet, vec2(px.x / ${f(S.w)}, 1. - px.y / ${f(S.h)}), 0.).r;
}
// ---- spots of light through leaves, always moving a little
float dapple(vec3 p) {
  vec2 q = vec2(dot(p, uAcross), dot(p, uAlong));
  float a = textureLod(uGobo, q * .23 + uSway.xy, 0.).r, b = textureLod(uGobo, q * .11 + uSway.zw + .37, 0.).g;
  return .13 + 1.12 * smoothstep(.14, .70, a * .62 + b * .62);
}
vec3 softGround(vec2 g) { vec3 c = textureLod(uGround, vec2(clamp((g.x - ${f(R.ground[0])}) / ${f(R.ground[1] - R.ground[0])}, .004, .996), 1. - clamp((g.y - ${f(R.ground[2])}) / ${f(R.ground[3] - R.ground[2])}, .003, .997)), 0.).rgb; return c * c * LMAX; }
`;
