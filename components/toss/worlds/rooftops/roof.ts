/** Wet roofing felt: laid in strips, with pools the sky and the towers stand upside down in. */
import * as T from "three";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import { BUMP, type Pics, type Uniforms, VERT } from "../../scene/materials";

export function felt(u: Uniforms, pics: Pics): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ defines: { STILL: "", LAMPS: "" }, vertexShader: VERT, uniforms: { ...u, tD: { value: pics.roof_d }, tNR: { value: pics.roof_nr } }, fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint, vLamp; centroid varying vec2 vSunPaint;
uniform sampler2D tD, tNR, uMir; uniform mat4 uMirM; uniform float uMirOn, uMirY;
${BUMP}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(hash(i), hash(i + vec2(1., 0.)), k.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), k.x), k.y); }
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP); vec3 pic = mix(vec3(.082, .076, .078), texture2D(tD, vUv).rgb, .55), nr = texture2D(tNR, vUv).rgb; float far = distance(vP, uEye), flat_ = step(.9, n.y);
  vec2 g = vP.xz + floor(vP.y * 3.) * 5.3; float low = noise(g * .42 + 2.7) * .64 + noise(g * 1.5 + 4.) * .27 + noise(g * 5.) * .09;
  float pool = smoothstep(.485, .545, low + (1. - nr.z) * .05) * flat_, damp = .35 + .65 * smoothstep(.30, .48, low);
  vec3 b = bump(n, vP, vUv, (nr.xy * 2. - 1.) * mix(.6, .25, damp) * (1. - pool)); b = normalize(b + pool * .005 * vec3(sin(vP.x * 9. + uTime * 1.1) + sin(vP.z * 5. + uTime * 1.7), 0., cos(vP.z * 8. - uTime)));
  float rough = mix(mix(clamp(nr.z, .3, 1.), .30, damp), .04, pool);
  vec3 alb = pic * vTint * mix(1., .86 + .28 * noise(g * 38.), smoothstep(14., 5., far)) * mix(1.25, .75, damp) * mix(1., .7, pool);
  float ff = feet(vP.xz), un = under(vP), sun = sunAt(vP + n * .02) * toySun(vP, vN); vec3 soft = max(vSoft, vec3(.05)) * skyT() + vLamp * lampOn(vP) + spill(vP, n); soft *= ff * ballSky(vP, n) * un; sun *= ballSun(vP) * un;
  float nv = max(dot(b, v), .02), F = .022 + .978 * pow(1. - nv, 5.); vec3 col = alb * (soft + uSunK * max(dot(b, uSunDir), 0.) * sun);
  vec3 h = normalize(uSunDir + v); float a = max(rough * rough, .012), a2 = a * a, nh = max(dot(b, h), 0.), q = nh * nh * (a2 - 1.) + 1.; col += uSunK * sun * min(a2 / (q * q), 40.) * F * .10;
  vec3 r = reflect(-v, b); r.y = abs(r.y); vec3 see;
  if (uMirOn > .5 && abs(vP.y - uMirY) < .03) {
    vec4 m = uMirM * vec4(vP.x, uMirY, vP.z, 1.); vec2 at = m.xy / m.w; float k = mix(1., .12, pool); at += b.xz * vec2(.10, .16) * mix(.55, 1., pool); float lod = mix(3.2, .0, pool) * min(1., 8. / far + .35);
    see = vec3(0.); float w = 0.; for (int i = -3; i <= 3; i++) { float o = float(i), e = exp(-o * o * .16); see += unsqueeze(textureLod(uMir, clamp(at + vec2(o * .0015, o * .019) * k * mix(1., .5, smoothstep(4., 20., far)), .002, .998), lod).rgb) * e; w += e; } see = min(see / w, vec3(12.));
  } else see = mirror(r, max(rough, .10)) + vec3(1., .6, .28) * uNight * .06;
  col = mix(col, see, clamp(F * mix(.50 * damp, 1., pool) + pool * .15, 0., 1.) * mix(.15, 1., flat_) * mix(1., un, .75) * mix(1., ff, .5));
  col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.;
  ${OUT}
}` });
  m.toneMapped = false; return m;
}
