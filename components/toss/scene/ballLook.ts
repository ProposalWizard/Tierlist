/**
 * WHAT THE BALL IS DRESSED AS. One small piece of shader, used by every world's ball and by the pictures in the locker
 * (tools/toss/shelf.mjs --balls), so the picture is always the ball. `vB` is the direction from the ball's middle, fixed
 * to the ball, so a pattern turns as it rolls. `uLook` is the place in LOOKS (lib/toss/gifts.ts).
 * It also gives how much of a mirror it is (.x) and light of its own (.yzw).
 */
import * as T from "three";
export const DRESS = /* glsl */ `
uniform float uLook; varying vec3 vB;
float bh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float bn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ed(float d, float w) { float a = fwidth(d) + 1e-4; return 1. - smoothstep(w - a, w + a, abs(d)); }
vec4 dress(inout vec3 alb, inout float rough, float pic) {
  vec3 b = normalize(vB); float seam = smoothstep(.03, .14, pic), L = floor(uLook + .5); vec4 more = vec4(0.);
  if (L < .5) return more;
  if (L < 1.5) { // street orange: worn rubber with black lines
    float g = bn(b * 40.) * .5 + bn(b * 9.) * .5; alb = vec3(.78, .20, .025) * (.72 + .45 * g); float l = max(max(ed(b.x, .018), ed(b.y, .018)), max(ed(b.z - .62 * sqrt(max(0., 1. - b.y * b.y)) , .02), ed(b.z + .62 * sqrt(max(0., 1. - b.y * b.y)), .02))); alb = mix(alb, vec3(.012), l); rough = .72;
  } else if (L < 2.5) { // beach ball: six slices and two caps
    float a = atan(b.z, b.x) / 6.28318 * 6., i = mod(floor(a + 12.), 6.); vec3 c = i < .5 ? vec3(.80, .02, .02) : i < 1.5 ? vec3(.85, .84, .80) : i < 2.5 ? vec3(.02, .16, .72) : i < 3.5 ? vec3(.88, .52, .01) : i < 4.5 ? vec3(.85, .84, .80) : vec3(.02, .42, .14); alb = mix(c, vec3(.88, .87, .83), smoothstep(.930, .940, abs(b.y))); alb *= 1. - .35 * ed(fract(a + .5) - .5, .025); rough = .16; more.x = .05;
  } else if (L < 3.5) { alb = vec3(1., .56, .13) * mix(.42, 1., seam); rough = .16; more = vec4(.92, vec3(.16, .075, .008) * seam); // solid gold
  } else if (L < 4.5) { // tennis ball: felt and one white curve
    float n = bn(b * 55.) * .6 + bn(b * 21.) * .4, c = b.y * .9 - .62 * cos(2. * atan(b.z, b.x)) * sqrt(max(0., 1. - b.y * b.y)) * .9; alb = vec3(.62, .82, .05) * (.62 + .6 * n); alb = mix(alb, vec3(.86), ed(c, .055)); rough = .95;
  } else if (L < 5.5) { // watermelon: dark ragged stripes, a stalk end
    float a = atan(b.z, b.x) + (bn(b * 7.) - .5) * .55 + (bn(b * 19.) - .5) * .22, s = sin(a * 8.); alb = mix(vec3(.24, .46, .09), vec3(.012, .085, .02), smoothstep(-.12, .3, s)); alb = mix(alb, vec3(.42, .50, .16), smoothstep(.965, .985, abs(b.y))); alb *= .85 + .3 * bn(b * 30.); rough = .3;
  } else if (L < 6.5) { // disco: a tile at a time
    float la = asin(b.y) / 3.14159 * 15., row = floor(la), n = max(6., floor(cos((row + .5) / 15. * 3.14159) * 30.)), lo = atan(b.z, b.x) / 6.28318 * n, col = floor(lo); vec2 q = abs(vec2(fract(lo), fract(la)) - .5); float w = fwidth(la) + .001, t = 1. - smoothstep(.44 - w, .44 + w, max(q.x, q.y)), h = bh(vec3(row, col, 3.)), f = bh(vec3(col, row, 8.));
    alb = mix(vec3(.02), vec3(.80, .84, .92) * (.42 + .75 * h), t); rough = .08; more = vec4(.92 * t, t * smoothstep(.72, 1., f) * (.5 + .5 * cos(6.283 * (h + vec3(0., .33, .67)))) * 1.1);
  } else if (L < 7.5) { // 1930: long brown panels, a laced slit
    float n = bn(b * 14.) * .5 + bn(b * 46.) * .5, k = abs(b.y) > .55 ? b.x : b.y * 1.8, i = ed(fract(k * 1.9 + .5) - .5, .035); alb = vec3(.30, .115, .035) * (.55 + .8 * n); alb = mix(alb, vec3(.03, .012, .005), max(i, ed(abs(b.y) - .55, .018)) * .9);
    if (b.z > 0.) { vec2 q = b.xy; float s = step(abs(q.x), .36); alb = mix(alb, vec3(.03, .012, .005), s * ed(q.y, .03)); float l = s * step(abs(q.y), .12) * ed(fract(q.x * 7. + .5) - .5, .2); alb = mix(alb, vec3(.72, .60, .42), l); } rough = .62;
  } else if (L < 8.5) { // eight ball
    float d = acos(clamp(abs(b.z), 0., 1.)), w = fwidth(d) + .001; alb = mix(vec3(.010), vec3(.86, .85, .80), 1. - smoothstep(.50 - w, .50 + w, d)); vec2 q = vec2(b.x * sign(b.z), b.y); float e = min(abs(length(q - vec2(0., .115)) - .095), abs(length(q + vec2(0., .105)) - .115)), z = fwidth(q.y) + .001; alb = mix(alb, vec3(.010), (1. - smoothstep(.036 - z, .036 + z, e)) * step(d, .5)); rough = .08; more.x = .06;
  } else { // galaxy: glowing cloud and stars
    float n = bn(b * 2.6 + 3.) * .55 + bn(b * 6. + 9.) * .3 + bn(b * 14.) * .15, a = smoothstep(.42, .72, n), m = bn(b * 3.1 + 20.); vec3 c = mix(vec3(.10, .03, .55), mix(vec3(.85, .06, .50), vec3(.05, .50, .85), smoothstep(.35, .65, m)), a); vec3 g = floor(b * 24.), r = vec3(bh(g), bh(g + 7.), bh(g + 13.)); float s = step(.90, bh(g + 31.)) * (1. - smoothstep(.10, .34, length(fract(b * 24.) - .3 - r * .4)));
    alb = c * .35 + .01; rough = .12; more = vec4(.05, c * (.10 + .75 * a * a) + s * vec3(1.5, 1.45, 1.8));
  }
  return more;
}`;
/** Give a ball's shape the direction every point lies in from its middle, whatever its file did to the numbers. */
export function facing(g: T.BufferGeometry, at: T.Matrix4) { if (g.getAttribute("aDir")) return; const p = g.getAttribute("position"), a = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(at).normalize(); v.toArray(a, i * 3); } g.setAttribute("aDir", new T.BufferAttribute(a, 3)); }
