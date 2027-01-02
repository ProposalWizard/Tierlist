/**
 * What lies beyond, for the two last shots that look a long way out (Down the Chimney, The Last Bus). The world's own sky
 * photo was taken among trees: from up here it is a green smear. So the far distance is drawn instead, every edge of it
 * sharp: open sky and cloud, hills, woods, and rows of houses going away.
 */
import * as T from "three";
import { f, FILM, LIGHT, OUT } from "./glsl";
import type { Kit } from "./toys";

export interface Far { /** sky: straight up, by the horizon, the clouds' light side */ top: number[]; low: number[]; cloud: number[]; /** leaves, and what the fields are */ leaf: number[]; field: number[]; /** 0..1: bare winter trees and white roofs */ frost: number; /** how thick the air is */ air: number; /** how many windows are lit */ lit: number; /** 1: you look down the negative z, -1: the other way (the join is behind you) */ face: number }
const v3 = (a: number[]) => `vec3(${a.map(f).join(", ")})`;
export function beyond(kit: Pick<Kit, "u" | "own">, o: Far): T.Mesh {
  const m = kit.own("beyond", () => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...kit.u }, vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99998; }`, fragmentShader: `${LIGHT}${FILM} varying vec3 vD;
float lean = 1.; // which way the sun is, from here
float h1(float x) { return fract(sin(x * 127.1 + 3.7) * 43758.5453); } float h2(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float n2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(h2(i), h2(i + vec2(1., 0.)), k.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), k.x), k.y); }
float fb(vec2 p) { return n2(p) * .5 + n2(p * 2.03 + 7.) * .27 + n2(p * 4.1 + 3.) * .15 + n2(p * 8.3) * .08; }
/** A wood seen from far off: round crowns side by side, each with a light side. x: how high it stands here, y: light, z: its own shade. */
vec3 wood(float az, float el, float wide, float tall, float s) { vec3 r = vec3(-9., 0., 0.); float x = az / wide; for (int j = 0; j < 2; j++) for (int i = -1; i <= 1; i++) { float c = floor(x) + float(i), k = h1(c + s + float(j) * 31.), q = (x - c - .5 - (h1(c * 1.7 + s + float(j) * 9.) - .5) * .8) / (.62 + .45 * k), H = tall * (.45 + .75 * h1(c * 3.1 + s + float(j) * 5.)), ed = (n2(vec2(az / wide * 9. + s, el / wide * 9.)) - .5) * .22 + (n2(vec2(az, el) / wide * 26.) - .5) * .10, top = H * sqrt(max(0., 1. - q * q)) + ed * H; if (top > r.x) r = vec3(top, clamp(.5 - q * lean + .55 * (el / max(H, .01)) - .2, 0., 1.), k); } return r; }
void main() { vec3 d = normalize(vD); float el = degrees(asin(clamp(d.y, -1., 1.))), az = degrees(atan(d.x * ${f(o.face)}, -d.z * ${f(o.face)})), w = fwidth(el) * .75 + 1e-4, g = max(dot(d, uSunDir), 0.); vec2 flatS = normalize(uSunDir.xz); float side = dot(normalize(d.xz), flatS), up = clamp(el / 60., 0., 1.);
  lean = sign(flatS.x * -d.z + flatS.y * d.x); vec3 col = mix(${v3(o.low)}, ${v3(o.top)}, pow(up, .42));
  col += uSunK * (.16 * pow(g, 26.) + .05 * pow(g, 5.)) + ${v3(o.cloud)} * .22 * exp(-max(el, 0.) / 7.) * max(side, 0.);
  vec2 cp = d.xz / (max(d.y, 0.) + .16); float a = fb(cp * vec2(.55, 1.5) + 4.), b = fb(cp * vec2(.55, 1.5) + 4. + flatS * .22), cl = smoothstep(.47, .78, a) * smoothstep(0., 5., el); vec3 lit = ${v3(o.cloud)} * (.62 + .9 * clamp((a - b) * 3.2 + .25, 0., 1.)) * (1. + .8 * pow(g, 4.)); col = mix(col, lit, cl * .8);
  vec3 air = col = max(col, 0.); vec3 low = mix(${v3(o.low)}, air, .25) + uSunK * .05 * pow(g, 5.);
  vec3 sunny = uSunK * (.20 + .30 * max(uSunDir.y, 0.)), shade = vec3(uMid); vec3 leaf = ${v3(o.leaf)}, field = ${v3(o.field)};
  // three ranges of hills, each nearer and darker, with hedges and woods on them
  for (int i = 0; i < 3; i++) { float k = float(i), s = k * 17.3, top = 3.1 - k * 1.05 + (fb(vec2(az * (.045 + .02 * k) + s, k)) - .5) * (4.6 - k * .9); vec3 wd = wood(az, el - top, .34 + k * .22, (.16 + .22 * k) * step(.42, n2(vec2(az * .11 + s, 2.))) + .03, s); float t = top + max(wd.x, 0.), in_ = smoothstep(t + w, t - w, el), tree = smoothstep(top - .10 - .1 * k, top + .02, el); float dn = (top - el); vec2 q = vec2(az * (1.1 - .2 * k) + dn * 1.2, dn * (3.4 - k)); float hedge = smoothstep(.09, .03, abs(fract(q.x * .5 + .22 * floor(q.y)) - .5)) + smoothstep(.10, .03, abs(fract(q.y) - .5)), plot = h2(floor(vec2(q.x * .5 + .22 * floor(q.y) + .5, q.y + .5)));
    vec3 c = mix(field * (.7 + .7 * plot), leaf * .7, min(hedge, 1.) * .8); c = mix(c, leaf * (.45 + .9 * wd.y), tree); c *= shade + sunny * (.35 + .65 * max(side * -.3 + .6, 0.)); c = mix(c, low, 1. - exp(-${f(o.air)} * (2.5 - .72 * k))); col = mix(col, c, in_); }
  // the town: rows of roofs, gardens with trees between them
  for (int i = 0; i < 4; i++) { float k = float(i), s = 40. + k * 23.7, base = -.15 - k * .62 - .2 * k * k * .4 + (n2(vec2(az * .07 + s, 1.)) - .5) * .5, wide = .8 + k * .52, x = az / wide + s, c = floor(x), q = fract(x) - .5, r = h1(c + s), H = wide * (.50 + .1 * r), R = wide * (.30 + .06 * h1(c * 2.3)), have = step(.16, h1(c * 5.7 + s)), W = .46;
    float y = el - base, gable = step(.72, r), roof = H + R * (gable > .5 ? max(0., 1. - abs(q) / W) : smoothstep(W + .002, W - .07, abs(q))), in_ = have * smoothstep(w, -w, y - roof) * smoothstep(w / wide, -w / wide, abs(q) - W); float cx = (h1(c * 9.1) - .5) * .7, chim = have * smoothstep(w / wide, -w / wide, abs(q - cx) - .055) * smoothstep(w, -w, y - H - R * 1.38);
    float tone = h1(c * 3.3 + s); vec3 wall = mix(vec3(.26, .115, .07), vec3(.34, .29, .22), step(.62, tone)) * (.8 + .4 * r), tile = mix(mix(vec3(.15, .085, .06), vec3(.085, .08, .085), step(.45, h1(c * 7.7))), vec3(.60, .63, .68), ${f(o.frost)} * .75); float isRoof = smoothstep(-w, w, y - H), face = gable > .5 ? .75 : .62; vec3 al = mix(wall, tile * (.85 + .3 * n2(vec2(x * 60., y * 60. / wide))), gable > .5 ? smoothstep(-w, w, y - H - R * (1. - abs(q) / W) + .06 * wide) * step(0., y - H) : isRoof);
    vec2 wq = vec2(q * 5. + .5, y / H * 2.2 - .1), wi = floor(wq), wp = abs(fract(wq) - .5); float win = smoothstep(.24 + w * 3., .24 - w * 3., wp.x) * smoothstep(.30 + w * 2., .30 - w * 2., wp.y) * step(y, H * .92) * step(abs(q), .42) * step(0., wq.y), on = step(1. - ${f(o.lit)}, h2(wi + c * 3.1));
    vec3 C = al * (shade + sunny * face); C = mix(C, al * .15 * shade + mix(low * .10, vec3(3.2, 1.9, .8), on), win); vec3 ch = vec3(.22, .10, .065) * (shade + sunny * .6);
    vec3 wd = wood(az, y, wide * .42, wide * (.50 + .35 * n2(vec2(az * .2, s))), s); vec3 wb = wood(az, y + wide * .25, wide * .30, wide * .55, s + 3.); float tf = smoothstep(w, -w, y - wd.x) * step(.30, h1(floor(az / wide / .42) + s)), tb = smoothstep(w, -w, y + wide * .25 - wb.x); float tw = mix(1., .45 + .4 * n2(vec2(az, el) * 34. / wide), ${f(o.frost)}); vec3 L1 = leaf * (.40 + 1.0 * wd.y) * (.75 + .5 * wd.z) * (shade + sunny), L2 = leaf * (.35 + .9 * wb.y) * (.7 + .5 * wb.z) * (shade + sunny);
    float fog = 1. - exp(-${f(o.air)} * (1.05 - .24 * k)); C = mix(C, low, fog); ch = mix(ch, low, fog); L1 = mix(L1, low, fog); L2 = mix(L2, low, fog); col = mix(col, L1, tf * tw); col = mix(col, ch, chim); col = mix(col, C, in_); col = mix(col, L2, tb); col = mix(col, L2, smoothstep(w, -w, y)); }
  float soft01 = 0., alpha = 1.; ${OUT} }` }));
  const s = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); s.frustumCulled = false; s.renderOrder = -9; s.userData.own = true; return s;
}
