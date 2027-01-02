/** One shader for everything that was built here: white paint with a dusting of grey, bare metal, black glass, crinkled gold foil, and lights. */
import * as T from "three";
import { FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";

export function shell(u: Uniforms, two = false): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ side: two ? T.DoubleSide : T.FrontSide, uniforms: { ...u, uLit: { value: 1 } }, vertexShader: `attribute vec4 color, color_1; varying vec3 vP, vN, vO, vT; varying float vOpen, vK; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vO = position; vN = normalize(mat3(modelMatrix) * normal); vOpen = color.r; vK = color_1.a; vT = color_1.rgb * 1.6; gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN, vO, vT; varying float vOpen, vK; uniform float uLit;
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 x) { vec3 i = floor(x), k = fract(x); k = k * k * (3. - 2. * k); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), k.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), k.x), k.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), k.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), k.x), k.y), k.z); }
/** Foil: flat bits that each lean their own way. */
vec3 crinkle(vec3 p) { vec3 c = floor(p), b = vec3(0.); float d1 = 9.; for (int i = 0; i < 8; i++) { vec3 o = c + floor(p - c - .5) + vec3(i & 1, (i >> 1) & 1, i >> 2) + 0.; vec3 h = vec3(hash(o), hash(o + 31.), hash(o + 57.)); vec3 q = o + h - p; float d = dot(q, q); if (d < d1) { d1 = d; b = h; } } return b - .5; }
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; vec3 n0 = n, alb = vT; float rough = .46, shine = 1., alpha = 1., soft01 = blurOf(vP); vec3 col;
  float ff = vN.y > .7 ? feet(vP.xz) : 1., sun = sunAt(vP + n0 * .05) * smoothstep(.0, .2, dot(n0, uSunDir)) * toySun(vP, n0) * ballSun(vP) * mix(1., under(vP), clamp(n0.y * 2., 0., 1.)); vec3 soft = (allRound(n) * vOpen + lampAt(vP, n)) * ballSky(vP, n);
  if (vK > .9) { float face = max(dot(n, v), 0.); col = vT * 7. * uLit * (.55 + .45 * face) + (vT.r < .5 && vT.g < .5 ? mirror(reflect(-v, n), .1) * .25 : vec3(0.)); ${OUT} return; }
  float grime = noise(vP * 1.7) * .6 + noise(vP * 6.) * .4, low = smoothstep(1.3, .0, vP.y + .5 * grime) * .38 + smoothstep(.55, 1., n0.y) * .16 * grime;
  if (vK > .7) { col = alb * (.8 + .4 * grime) * (soft + uSunK * pow(max(dot(n, uSunDir), 0.), .82) * sun); ${OUT} return; }
  if (vK > .5) { // foil
    vec3 c = (crinkle(vO * 7.) * .62 + crinkle(vO * 17. + 5.) * .38) * (vN.y > .8 ? .22 : 1.); n = normalize(n + c * .85); vec3 r = reflect(-v, n), h = normalize(v + uSunDir); float s = max(dot(n, h), 0.); vec3 F = mix(alb, vec3(1., .9, .7), pow(1. - max(dot(n, v), 0.), 5.));
    col = F * (mirror(r, .22) * 1.15 * vOpen + uSunK * sun * (2.2 * pow(s, 26.) + (vN.y > .8 ? .62 : .30) * max(dot(n, uSunDir), 0.)) + soft * .55); ${OUT} return;
  }
  if (vK > .3) { rough = .10; shine = 1.7; low *= .35; } else if (vK > .1) { rough = .34; shine = 1.5; }
  alb = mix(alb, vec3(.27, .265, .255), low); rough = mix(rough, .9, low); alb *= .93 + .12 * grime;
  col = lit(alb, rough, n, v, soft, sun, shine * vOpen); ${OUT}
}` }); m.toneMapped = false; return m;
}
