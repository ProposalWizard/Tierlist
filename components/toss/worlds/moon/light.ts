/** The Moon's light: one hard sun, no sky. What is not in the sun is lit only by the bright dust round it and a little by the Earth. */
import * as T from "three";
import { ROCKET } from "../../../../lib/toss/sets/moon.plan";
import { f } from "../../scene/glsl";
import type { WorldArt } from "../art";

const n3 = (x: number, y: number, z: number): [number, number, number] => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
/** Low, from behind your left shoulder: every shadow runs away to the right. */
export const SUN = n3(-0.86, 0.36, 0.26);
/** Where the Earth hangs, and how big it is (radians across half of it). */
export const EARTH = n3(0.13, 0.245, -1), EARTH_R = 0.128;

const K = 1 / 0.282095, Q = 1 / 0.488603;
export const MOON_LIGHT: WorldArt["light"] = {
  lmax: 6, panoMax: 2, sunE: Math.PI * 4.3, sunCol: [1, 0.985, 0.955], sunward: SUN,
  // straight up it is nearly black, straight down the lit dust; a touch of blue from where the Earth is
  sh: [[0.155 * K, 0.152 * K, 0.155 * K], [-0.105 * Q, -0.104 * Q, -0.098 * Q], [-0.012 * Q, -0.02 * Q, -0.05 * Q], [0.03 * Q, 0.03 * Q, 0.028 * Q], ...Array.from({ length: 5 }, () => [0, 0, 0] as [number, number, number])],
};
/** The still world's shadow is drawn once, from the sun (live.ts), and read by everything. */
export const MOON_GLSL = /* glsl */ `
#define HIGH
uniform sampler2DShadow uStill; uniform mat4 uStillM; uniform float uFire; /* how hard the rocket burns */ uniform vec4 uLamp; /* the light in a doorway: where, how strong */ uniform float uFlameY; uniform vec4 uDawn; /* the evening coming through the ring at the end */
float still(vec3 q, vec2 o) { return texture(uStill, q + vec3(o, 0.)); }
float sunAt(vec3 p) {
  vec3 q = (uStillM * vec4(p, 1.)).xyz * .5 + .5; if (q.x < .001 || q.y < .001 || q.x > .999 || q.y > .999 || q.z > 1.) return 1.; q.z -= .0006; float r = .00055;
  return (still(q, vec2(0.)) * 2. + still(q, vec2(r, r * .4)) + still(q, vec2(-r, -r * .4)) + still(q, vec2(-r * .4, r)) + still(q, vec2(r * .4, -r))) / 6.;
}
float dapple(vec3 p) { return 1.; }
vec3 softGround(vec2 g) { return vec3(uMid); }
vec3 skyT() { return vec3(1.); }
float lampOn(vec3 p) { return 0.; }
vec3 one(vec3 p, vec3 n, vec3 at, vec3 c) { vec3 d = at - p; float r = max(dot(d, d), .15); return c / r * (.2 + .8 * max(dot(n, d * inversesqrt(r)), 0.)); }
vec3 lampAt(vec3 p, vec3 n) {
  vec3 s = uLamp.w > .01 ? one(p, n, uLamp.xyz, vec3(.55, 1., .72) * uLamp.w) : vec3(0.);
  if (uDawn.w > .01) s += one(p, n, uDawn.xyz + vec3(0., 0., .5), vec3(1., .62, .30) * 5.5 * uDawn.w) * smoothstep(-1.5, 1., p.z - uDawn.z);
  if (uFire > .01) s += one(p, n, vec3(${f(ROCKET.x)}, max(uFlameY - 1.5, 1.2), ${f(ROCKET.z)}), vec3(1., .56, .2) * 90. * uFire);
  return s;
}
vec3 spill(vec3 p, vec3 n) { return lampAt(p, n); }
`;
export const shadowUniforms = () => ({ uStill: { value: null as T.Texture | null }, uStillM: { value: new T.Matrix4() }, uFire: { value: 0 }, uLamp: { value: new T.Vector4() }, uFlameY: { value: 0 }, uDawn: { value: new T.Vector4() }, uNoise: { value: null as T.Texture | null } });
