/** The dust: one sheet that is fine where you play and coarse far off, with small craters, boot prints, wheel tracks and the white lines of a pitch worked out in the shader. */
import * as T from "three";
import { BOWL, height } from "../../../../lib/toss/sets/moon.plan";
import { FILM, LIGHT, OUT, f } from "../../scene/glsl";
import type { Uniforms } from "../../scene/materials";

const RINGS = 130, ROUND = 180, CX = 0, CZ = -6;
export function sheet(): T.BufferGeometry {
  const P: number[] = [], N: number[] = [], I: number[] = [], put = (x: number, z: number) => { const r = Math.hypot(x, z), e = Math.max(0.03, r * 0.004), h = height(x, z); P.push(x, h, z); const gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); N.push(-gx / l, 1 / l, -gz / l); };
  put(CX, CZ); for (let i = 1; i <= RINGS; i++) { const k = i / RINGS, r = 0.41 * i + 380 * k ** 7; for (let j = 0; j < ROUND; j++) { const a = ((j + (i % 2) * 0.5) / ROUND) * Math.PI * 2; put(CX + Math.sin(a) * r, CZ + Math.cos(a) * r); } }
  for (let j = 0; j < ROUND; j++) I.push(0, 1 + j, 1 + ((j + 1) % ROUND));
  for (let i = 1; i < RINGS; i++) for (let j = 0; j < ROUND; j++) { const a = 1 + (i - 1) * ROUND + j, b = 1 + (i - 1) * ROUND + ((j + 1) % ROUND), c = a + ROUND, d = b + ROUND; if (i % 2) I.push(a, c, d, a, d, b); else I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
/** The bowl again, finer, a hair above the big sheet. */
export function bowl(): T.BufferGeometry {
  const P: number[] = [], N: number[] = [], I: number[] = [], n = 40, m = 96, R = BOWL.r * 1.62; for (let i = 0; i <= n; i++) { const r = BOWL.hole + (R - BOWL.hole) * (i / n); for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, x = BOWL.x + Math.sin(a) * r, z = BOWL.z + Math.cos(a) * r, e = 0.02, gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); P.push(x, height(x, z) + 0.012 * (1 - i / n) + 0.002, z); N.push(-gx / l, 1 / l, -gz / l); if (i < n) { const q = i * m + j, w = i * m + ((j + 1) % m); I.push(q, q + m, w + m, q, w + m, w); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

/** Where people have walked: from, to (x, z). And where the rover has been. */
const WALKS: number[][] = [[-1.4, 6.5, -5.2, -12.6], [-4.6, -12.4, 5.2, -13.6], [-10.2, 3.2, -6.0, -12.4], [16.2, 3.6, 17.2, -9.5], [18.0, 1.8, 20.0, -10.0], [2.2, 3.4, 5.6, -12.5], [-25.0, 4.2, -24.2, -3.4], [12.4, 5.6, 10.0, -0.4]];
const TRACKS: number[][] = [[-15.4, -8.05, -3.6, -8.0], [-3.6, -8.0, 12.6, -11.4], [-15.4, -8.05, -24.2, -9.6]];
export function dust(u: Uniforms): T.ShaderMaterial {
  const seg = (a: number[][]) => `vec4[${a.length}](${a.map((s) => `vec4(${s.map(f).join(", ")})`).join(", ")})`;
  const m = new T.ShaderMaterial({ uniforms: { ...u }, vertexShader: `varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 noised(vec2 p) { vec2 i = floor(p), k = fract(p), w = k * k * (3. - 2. * k), d = 6. * k * (1. - k); float a = hash(i), b = hash(i + vec2(1., 0.)), c = hash(i + vec2(0., 1.)), e = hash(i + 1.); return vec3(a + (b - a) * w.x + (c - a) * w.y + (a - b - c + e) * w.x * w.y, d * (vec2(b - a, c - a) + (a - b - c + e) * w.yx)); }
/** One size of small crater: a cell has one or none. Gives slope (xy), how deep in it is (z). */
vec3 pits(vec2 p, float size, float much, float far) {
  float show = 1. - smoothstep(size * 14., size * 34., far); if (show <= 0.) return vec3(0.); vec2 q = p / size, c = floor(q); float h = hash(c + size * 17.); if (h > much) return vec3(0.);
  float r = .12 + .2 * hash(c + 7.7) * hash(c + 3.1); vec2 o = q - c - .5 - (vec2(hash(c + 1.3), hash(c + 5.9)) - .5) * (.96 - 2.7 * r) ; float d = length(o) / r; if (d > 1.4) return vec3(0.);
  float old = .35 + .65 * hash(c + 9.1), s = d < 1. ? .75 * old * d * smoothstep(1.02, .8 - .3 * (1. - old), d) : -.36 * old * (1. - smoothstep(1., 1.4, d)); return vec3(o / max(length(o), 1e-4) * s, smoothstep(1., .3, d)) * show;
}
/** Boot prints along a walk: slope and how pressed. */
vec3 boots(vec2 p, vec4 w) {
  vec2 d = w.zw - w.xy; float L = length(d); d /= L; vec2 q = p - w.xy; float t = dot(q, d), s = dot(q, vec2(-d.y, d.x)) + .35 * sin(t * .55 + w.x); if (t < 0. || t > L || abs(s) > .5) return vec3(0.);
  float n = floor(t / .62), side = mod(n, 2.) < 1. ? -1. : 1.; vec2 o = vec2(t - (n + .5) * .62 + (hash(vec2(n, w.y)) - .5) * .12, s - side * .14 - (hash(vec2(w.x, n)) - .5) * .07); vec2 e = vec2(o.x / .165, o.y / (o.x > .02 ? .068 : .056)); float r = length(e), in_ = 1. - smoothstep(.85, 1.05, r); if (r > 1.6) return vec3(0.);
  float tread = sin(o.x * 210.) * in_ * .55; vec2 g = -e / max(r, .01) * (smoothstep(.8, 1., r) * (1. - smoothstep(1., 1.35, r))) * .9; g.x += tread; return vec3(d * g.x + vec2(-d.y, d.x) * g.y, in_);
}
vec3 wheels(vec2 p, vec4 w) {
  vec2 d = w.zw - w.xy; float L = length(d); d /= L; vec2 q = p - w.xy; float t = dot(q, d), s = dot(q, vec2(-d.y, d.x)) + .25 * sin(t * .31); if (t < 0. || t > L) return vec3(0.); float a = abs(s) - .52, b = abs(a), in_ = 1. - smoothstep(.10, .125, b); if (b > .2) return vec3(0.);
  float e = sign(a) * smoothstep(.09, .12, b) * (1. - smoothstep(.12, .18, b)) * .8, tread = sin((t + b * .8) * 62.) * in_ * .42; return vec3(d * tread + vec2(-d.y, d.x) * e * -sign(s), in_);
}
float box(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return abs(length(max(q, 0.)) + min(max(q.x, q.y), 0.)); }
void main() {
  if (distance(vP.xz, vec2(${f(BOWL.x)}, ${f(BOWL.z)})) < ${f(BOWL.hole)}) discard;
  vec3 v = uEye - vP; float far = length(v); v /= far; vec2 p = vP.xz; vec3 n0 = normalize(vN); vec2 g = vec2(0.); float play = 1. - smoothstep(60., 120., far);
  vec3 a = noised(p * .23), b = noised(p * 1.1 + 4.), c = noised(p * 4.7 + 9.), e = noised(p * 21.); g += a.yz * .10 + b.yz * .085 * play;
  g += c.yz * .085 * (1. - smoothstep(12., 40., far)) + e.yz * .06 * (1. - smoothstep(3., 12., far)); 
  float crowd = smoothstep(.35, .75, noised(p * .34 + 2.).x * .7 + noised(p * .9 + 7.).x * .3); mat2 tw = mat2(.8, .6, -.6, .8); vec3 k = pits(p, 3.7, .34, far) * .8 + pits(p * tw + 11.3, 1.43, .06 + .4 * crowd, far) + pits(p + 3.7, .57, .05 + .5 * crowd, far) + pits(p * tw, .21, .1 + .45 * crowd, far) + pits(p + 1.9, .09, .5 * crowd, far * 1.4); float smooth_ = 1. - smoothstep(${f(BOWL.r * 0.9)}, ${f(BOWL.r)}, distance(p, vec2(${f(BOWL.x)}, ${f(BOWL.z)}))), calm = 1. - smoothstep(${f(BOWL.r)}, ${f(BOWL.r * 2.1)}, distance(p, vec2(${f(BOWL.x)}, ${f(BOWL.z)}))); k *= (1. - .92 * smooth_) * (1. - .7 * calm); g *= 1. - .6 * smooth_;
  float press = 0.; if (far < 34.) { vec4 W[${WALKS.length}] = ${seg(WALKS)}; for (int i = 0; i < ${WALKS.length}; i++) { vec3 q = boots(p, W[i]); g = mix(g, q.xy, q.z * .8); g += q.xy * (1. - q.z); press = max(press, q.z); } }
  vec4 R[${TRACKS.length}] = ${seg(TRACKS)}; float roll = 0.; for (int i = 0; i < ${TRACKS.length}; i++) { vec3 q = wheels(p, R[i]); float s = 1. - smoothstep(18., 40., far); g = g * (1. - q.z * .7 * s) + q.xy * s; roll = max(roll, q.z); }
  g += k.xy;
  // the hills far off: broken ground, so they do not look like dunes
  float hill = smoothstep(45., 90., length(p)); if (hill > 0.) { vec3 h1 = noised(p * .11), h2 = noised(p * .31 + 5.); g += (h1.yz * .22 + h2.yz * .2) * hill; }
  vec3 n = normalize(vec3(n0.x - g.x * n0.y, n0.y, n0.z - g.y * n0.y));
  float tone = .245 + .085 * (a.x - .5) + .07 * (b.x - .5) + .05 * (c.x - .5) + .03 * (e.x - .5) - .03 * press - .035 * roll; tone *= 1. - .12 * k.z; vec3 alb = tone * vec3(1.02, 1., .965); alb = mix(alb, vec3(.36, .355, .34), smooth_ * .5);
  // the pitch: lines poured in white powder
  float ln = min(min(box(p, vec2(.9, -4.95), vec2(3.4, 2.25)), box(p, vec2(.9, -.4), vec2(5.2, 6.8))), abs(distance(p, vec2(.9, 1.5)) - 1.9)), wob = (c.x - .5) * .05 + (e.x - .5) * .035; ln = 1. - smoothstep(.045, .075 + far * .0012, ln + wob); ln *= step(p.y, 6.4) * smoothstep(.12, .4, c.x * .6 + e.x * .5) * (1. - .8 * press); alb = mix(alb, vec3(.74), ln * .85);
  float ff = feet(p), un = under(vP), sun = sunAt(vP + n0 * .02) * toySun(vP, n0) * ballSun(vP) * un, nl = dot(n, uSunDir), nf = dot(n0, uSunDir);
  float dif = pow(max(nl, 0.), .82) * smoothstep(-.04, .06, nf), opp = pow(max(dot(v, uSunDir), 0.), 3.); // dust throws light straight back at the sun
  vec3 soft = allRound(n) * (1. - .35 * k.z) * mix(1., .6, press) + vec3(.012, .016, .028) + lampAt(vP, n); soft *= ff * ballSky(vP, n) * un;
  vec3 col = alb * (soft + uSunK * dif * sun * (1. + .5 * opp));
  // glints: glass beads in the dust
  float gl = hash(floor(p * 90.)); col += uSunK * step(.9965, gl) * sun * .5 * (1. - smoothstep(3., 9., far)) * pow(max(dot(reflect(-uSunDir, n), v), 0.), 2.);
  float soft01 = blurOf(vP), alpha = 1.; ${OUT}
}` });
  m.toneMapped = false; return m;
}
