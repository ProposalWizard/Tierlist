/**
 * The city below and all round: some four hundred buildings, drawn in one go. Nothing is a picture:
 * each wall works out its own windows, and behind the near ones there are rooms with depth, a lamp
 * and curtains. Street lamps, traffic, the wheel on the pier and the birds are points of light.
 */
import * as T from "three";
import S from "../../../../lib/toss/sets/rooftops.json";
import { f, FILM, LIGHT, OUT } from "../../scene/glsl";

import { AV, FRONT, OFF, open, seeded, SEA_Z, type Shop, ST, STREET_Y, TONES } from "./plan";
import type { Car } from "./traffic";

type Make = (o: T.ShaderMaterialParameters) => T.ShaderMaterial;
/** kinds of wall: 1 brick, 2 flats, 3 glass offices, 5 bits on roofs */
export function buildings(mat: Make, shops: Shop[]): T.Mesh {
  const P: number[] = [], N: number[] = [], A: number[] = [], C: number[] = [], I: number[] = [], rnd = seeded(23), R = Object.values(S.roofs);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, kind: number, seed: number, back = true, lid = true) => {
    for (const [n, u, across] of [[[0, 0, 1], [1, 0, 0], w], [[-1, 0, 0], [0, 0, 1], d], [[1, 0, 0], [0, 0, -1], d], ...(back ? [[[0, 0, -1], [-1, 0, 0], w]] : []), ...(lid ? [[[0, 1, 0], [1, 0, 0], w]] : [])] as [number[], number[], number][]) {
      const k = P.length / 3, up = n[1] ? [0, 0, -1] : [0, 1, 0], hu = across / 2, hv = (n[1] ? d : h) / 2, o = n[1] ? h / 2 : n[0] ? w / 2 : d / 2, s = kind === 3 ? 1.5 : kind === 2 ? 2.6 : 1.9, cols = Math.max(1, Math.round((across - 0.7) / s));
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + n[0] * o + u[0] * a * hu + up[0] * b * hv, y + h / 2 + n[1] * o + u[1] * a * hu + up[1] * b * hv, z + n[2] * o + u[2] * a * hu + up[2] * b * hv); N.push(...n); A.push(a / 2 + 0.5, b > 0 ? 0 : h, seed, n[1] ? (kind === 5 ? 5 : 6) : kind); C.push(cols, across); }
      I.push(k, k + 1, k + 2, k, k + 2, k + 3);
      if (n[2] && kind < 4 && y === STREET_Y && Math.hypot(x, z) < 75 && seed * 61 % 1 > 0.25) { const U = Math.max(1, Math.round(w / FRONT)); for (let i = 0; i < U; i++) { const q = open(i, seed); if (q < 0.55) shops.push({ x: x + n[2] * ((i + 0.5) / U - 0.5) * w, z: z + n[2] * (d / 2 + 0.02), dir: n[2], tone: TONES[Math.floor(q * 97) % 4] }); } }
    }
  };
  // the ones you stand on: walls up to the stone band
  Object.entries(S.roofs).forEach(([id, r], i) => { const h = r.y - 0.62 - STREET_Y; box((r.x[0] + r.x[1]) / 2, STREET_Y, (r.z[0] + r.z[1]) / 2, r.x[1] - r.x[0], h, r.z[1] - r.z[0], id === "s" ? 2 : 1, 0.13 + i * 0.137, true, false); });
  for (let i = -9; i <= 8; i++) for (let j = -3; j <= 9; j++) {
    const cx = (i + 0.5) * AV, z1 = OFF - j * ST - 2.75, cz = z1 - 6; if (cz < SEA_Z + 8) continue; let x = cx - 6.3; const n = rnd() > 0.55 ? 2 : rnd() > 0.4 ? 1 : 3;
    for (let k = 0; k < n; k++) {
      const w = 12.6 / n - (n > 1 ? 0.15 : 0), d = rnd(9.5, 12), px = x + w / 2, pz = cz + rnd(-1, 1) * (12 - d) * 0.5, seed = rnd(), far = Math.hypot(px, pz + 10), side = Math.abs(px) / 60; x += 12.6 / n;
      if (Math.abs(pz - S.rail.z) < d / 2 + 4.2 || R.some((r) => px + w / 2 + 0.6 > r.x[0] && px - w / 2 - 0.6 < r.x[1] && pz + d / 2 + 0.6 > r.z[0] && pz - d / 2 - 0.6 < r.z[1])) continue; 
      // low down the middle, so nothing stands in front of the sunset; taller the further out you look
      let h = rnd(6.5, 12.5) + side * rnd(0, 7); if (far > 55 && Math.abs(px) > 26 && rnd() > 0.72) h += rnd(8, 16) + side * rnd(0, 16); if (Math.abs(px) < 20 && pz < -40) h = rnd(5, 8.6); const kind = h > 20 ? (rnd() > 0.45 ? 3 : 2) : rnd() > 0.24 ? 1 : 2;
      box(px, STREET_Y, pz, w, h, d, kind, seed, pz > 8); const y = STREET_Y + h;
      if (far < 95) { if (rnd() > 0.35) box(px + rnd(-0.3, 0.3) * w, y, pz + rnd(-0.25, 0.25) * d, rnd(1.4, 3), rnd(1.2, 2.4), rnd(1.4, 3), 5, seed); if (rnd() > 0.4) box(px + rnd(-0.38, 0.38) * w, y, pz + rnd(-0.35, 0.35) * d, 0.7, rnd(1.2, 2.2), 1.2, 5, seed + 0.3); for (const s of [-1, 1]) box(px, y, pz + s * (d / 2 - 0.12), w, 0.45, 0.24, 5, seed); }
      else if (h > 22) box(px, y, pz, w * 0.6, rnd(2, 5), d * 0.6, kind, seed + 0.2, false);
    }
  }
  const g = new T.BufferGeometry(); for (const [n, a, k] of [["position", P, 3], ["normal", N, 3], ["aW", A, 4], ["aC", C, 2]] as [string, number[], number][]) g.setAttribute(n, new T.Float32BufferAttribute(a, k)); g.setIndex(I);
  const [sx, , sz] = S.switch.at;
  const o = new T.Mesh(g, mat({ vertexShader: `attribute vec4 aW; attribute vec2 aC; varying vec3 vP, vN; varying vec4 vW; varying vec2 vC; void main() { vP = position; vN = normal; vW = aW; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN; varying vec4 vW; varying vec2 vC;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(h1(i), h1(i + vec2(1., 0.)), k.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), k.x), k.y); }
/** Is there power here yet? It comes on outwards from the button, stuttering. */
float gone(vec3 p, float k) { return uFront - distance(p.xz, vec2(${f(sx)}, ${f(sz)})) - k * 9.; }
float power(vec3 p, float k) { float g = gone(p, k); return max(uCity, step(0., g) * (g > 8. ? 1. : .4 + .6 * step(.45, fract(sin(floor(g * 2.) + k * 90.) * 43.)))); }
/** Look through the window at a room behind it: which wall the eye reaches, and how the lamp falls there. */
vec3 room(vec2 q, vec2 sz, vec3 d, float k, float on, vec3 tone) {
  float D = 2.6 + 2. * k; vec3 inv = 1. / (abs(d) + 1e-4); float tx = (d.x > 0. ? sz.x - q.x : q.x) * inv.x, ty = (d.y > 0. ? sz.y - q.y : q.y) * inv.y, tz = D * inv.z, t = min(tx, min(ty, tz)); vec3 h = vec3(q, 0.) + vec3(d.x, d.y, abs(d.z)) * t;
  vec3 lamp = vec3(sz.x * (.3 + .4 * fract(k * 7.)), sz.y * .82, D * .55), l = lamp - h; float r = dot(l, l); vec3 wall = mix(vec3(.62, .52, .40), mix(vec3(.55, .30, .22), vec3(.32, .42, .44), fract(k * 13.)), step(.6, fract(k * 5.))); float lum = .32 + 1.15 / (.55 + r);
  if (t == ty) { wall = d.y > 0. ? vec3(.72, .68, .6) : vec3(.22, .13, .08); lum *= d.y > 0. ? 1.2 : .8; } else if (t == tx) lum *= .8;
  if (t == tz) { float u = h.x / sz.x; if (h.y < sz.y * (.26 + .16 * step(.5, fract(k * 31.))) && u > .15 + .4 * fract(k * 17.) && u < .6 + .4 * fract(k * 17.)) wall *= .30; if (h.y > sz.y * .5 && h.y < sz.y * .75 && abs(u - .3 - .4 * fract(k * 41.)) < .1) wall *= .45; } // a sofa, a picture
  return wall * tone * lum * on;
}
void main() {
  vec3 n = vN, v = normalize(uEye - vP); float dist = distance(vP, uEye), seed = vW.z, kind = vW.w, up = clamp((vP.y - ${f(STREET_Y)}) / 14., 0., 1.), soft01 = 0., alpha = 1.;
  float ao = mix(.30, 1., up); vec3 soft = allRound(n) * ao, col, glowUp = vec3(1., .50, .20) * exp(-(vP.y - ${f(STREET_Y)}) * .34) * (.10 + .75 * uNight) * .34 * grid(vP); float sun = smoothstep(-13., -4., vP.y + n2(vP.xz * .06) * 6. - 3.);
  float gr = n2(vec2(vW.x * vC.y, vW.y) * vec2(1.3, .5) + seed * 40.); vec3 brick = mix(vec3(.150, .070, .046), mix(vec3(.19, .13, .085), vec3(.11, .075, .066), step(.55, fract(seed * 9.1))), step(.4, fract(seed * 5.3)));
  if (kind > 5.5) { // a flat roof: gravel, and rain still lying on it
    float g = n2(vP.xz * .55 + seed * 9.), pool = smoothstep(.52, .74, g) * .7; vec3 a = mix(vec3(.085, .078, .076), vec3(.14, .125, .11), step(.6, fract(seed * 7.7))) * (.8 + .4 * n2(vP.xz * 3.)); vec3 r = reflect(-v, vec3(0., 1., 0.)); float F = .03 + .97 * pow(1. - max(v.y, 0.), 5.); col = a * (soft + uSunK * uSunDir.y * sun) + mirror(r, mix(.5, .05, pool)) * F * mix(.35, 1., pool);
  } else if (kind > 4.5) col = brick * .8 * (soft + uSunK * max(dot(n, uSunDir), 0.) * sun) + glowUp * brick;
  else {
    float S_ = kind > 2.5 ? 2.05 : 1.95; vec2 sz = vec2(vC.y / vC.x, S_), q = vec2(vW.x * vC.x, (vW.y - (kind > 2.5 ? .2 : .75)) / S_), c = floor(q), p = vec2(fract(q.x), 1. - fract(q.y)); vec2 fw = max(fwidth(vec2(vW.x * vC.x, vW.y / S_)), 1e-4); float blur = clamp(max(fw.x, fw.y) * 1.6 - .25, 0., 1.);
    float k = h1(c + floor(seed * 971.)), k2 = h1(c.yx + floor(seed * 577.) + 3.7), top = step(0., q.y); vec2 lo, hi; vec3 alb, frame;
    if (kind < 1.5) { lo = vec2(.25, .22); hi = vec2(.75, .80); alb = brick * (.85 + .3 * gr); frame = vec3(.55, .53, .49); if (dist < 45.) { vec2 b = vec2(vW.x * vC.y, vW.y) / vec2(.225, .075); b.x += .5 * mod(floor(b.y), 2.); vec2 e = abs(fract(b) - .5); alb *= mix(1., (.85 + .3 * h1(floor(b))) * (1. - .28 * smoothstep(.40, .47, max(e.x * 1.04, e.y))), smoothstep(45., 22., dist)); } }
    else if (kind < 2.5) { lo = vec2(.08, .30); hi = vec2(.92, .86); alb = mix(vec3(.20, .185, .17), vec3(.15, .125, .11), step(.5, fract(seed * 3.3))) * (.85 + .3 * gr); frame = vec3(.12); }
    else { lo = vec2(.03, .10); hi = vec2(.97, .985); alb = vec3(.045, .048, .055); frame = vec3(.05); }
    vec2 aa = fw * .8 + .004, in_ = smoothstep(lo - aa, lo + aa, p) * smoothstep(hi + aa, hi - aa, p); float win = in_.x * in_.y * top;
    float sill = kind < 1.5 ? smoothstep(lo.y - .085 - aa.y, lo.y - .085 + aa.y, p.y) * (1. - smoothstep(lo.y - aa.y, lo.y + aa.y, p.y)) * step(lo.x - .05, p.x) * step(p.x, hi.x + .05) * top : 0.; alb = mix(alb, vec3(.36, .33, .29), sill * (1. - blur));
    if (kind > 1.5 && kind < 2.5) alb *= mix(1., .72, smoothstep(.0, .04, p.y) * smoothstep(.30, .26, p.y) * step(.5, fract(seed * 23.)) * (1. - blur)); if (kind < 2.5) alb *= 1. - .35 * smoothstep(.0, .5, vW.y) * smoothstep(.62, .5, vW.y) * (1. - blur);
    col = alb * (soft + uSunK * max(dot(n, uSunDir), 0.) * sun + glowUp * 1.6) + lampAt(vP, n) * alb * step(dist, 60.);
    vec2 w = (p - lo) / (hi - lo); float bar = kind < 1.5 ? max(smoothstep(.055, .03, abs(w.y - .5)), smoothstep(.05, .025, min(w.x, 1. - w.x))) : kind < 2.5 ? smoothstep(.03, .015, abs(fract(w.x * 2. + .5) - .5) * .5) : 0.; bar *= 1. - blur;
    float late = kind > 2.5 ? step(.72, h1(vec2(c.y, floor(seed * 331.)))) * .5 : 0., th = mix(.16, kind > 2.5 ? .26 : .42, smoothstep(.05, .7, uNight)) + late * smoothstep(.1, .5, uNight), on = step(k, th) * power(vP, k2);
    vec3 tone = kind > 2.5 ? mix(vec3(.74, .54, .30), vec3(.44, .56, .60), step(.8, k2)) * (.25 + .6 * fract(k2 * 17.)) : mix(vec3(1., .56, .24), vec3(1., .74, .44), k2); if (kind < 2.5 && k2 > .94) tone = vec3(.35, .55, 1.) * (.7 + .5 * n2(vec2(uTime * 5., k * 90.)));
    float F = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, normalize(n + (vec3(h1(c + 1.7), h1(c + 5.1), h1(c + 8.3)) - .5) * .03)); vec3 glassy = mirror(r, .06) * (kind > 2.5 ? .10 + .9 * F : .03 + .9 * F) * mix(.45, 1., up), inside;
    if (dist < 58. && blur < .8) { vec3 tx = vec3(n.z, 0., -n.x), d = vec3(dot(-v, tx), -v.y, dot(-v, -n)); inside = room(w * (hi - lo) * sz, (hi - lo) * sz, d, k2, on * 1.5 + .012 * luma(soft), tone); float cu = fract(k2 * 53.); if (cu > .45) { float e = .12 + .18 * fract(cu * 7.), s = max(smoothstep(e + .015, e - .015, w.x), smoothstep(1. - e - .015, 1. - e + .015, w.x)); vec3 cloth = mix(vec3(.55, .30, .16), vec3(.5, .44, .36), fract(cu * 11.)) * (.75 + .25 * sin(w.x * 60.)); inside = mix(inside, cloth * (tone * on * .62 + soft * .12), s); } if (cu < .14) inside = mix(inside, vec3(.62, .5, .36) * (tone * on * .85 + soft * .15), step(.28, w.y)); inside *= smoothstep(.0, .05, w.x) * .35 + .65; }
    else inside = tone * on * (.55 + .5 * k2) * (kind > 2.5 ? .38 + .3 * w.y : .75 + .5 * w.y);
    vec3 glass_ = inside + glassy; glass_ = mix(glass_, frame * (soft + tone * on * .12), bar * .92); float cover = (hi.x - lo.x) * (hi.y - lo.y) * top; vec3 mean = tone * mix(on, th * power(vP, .5), smoothstep(.5, 1., blur)) * (kind > 2.5 ? .4 : .75) + glassy;
    col = mix(mix(col, glass_, win), mix(col, mean, cover), blur * .85);
    float hi_ = vP.y - ${f(STREET_Y)}; if (hi_ < 3.1 && abs(n.x) < .5 && fract(seed * 61.) > .25 && dist < 130.) { // shops along the street: a painted board over each, glass, a door, some shut for the night
      float U = max(1., floor(vC.y / ${f(FRONT)} + .5)), x = vW.x * U, i = floor(x), wide = vC.y / U, m = (x - i) * wide, op = fract(i * .618034 + seed * 7.), e = max(fwidth(m), .012), pw = power(vP, k2), lit = step(op, .55) * pw; float t = mod(floor(op * 97.), 4.); vec3 tn = t < .5 ? vec3(1., .62, .3) : t < 1.5 ? vec3(1., .8, .55) : t < 2.5 ? vec3(.5, .95, .8) : vec3(1., .4, .42);
      vec3 board = fract(op * 31.) < .3 ? vec3(.04, .13, .11) : fract(op * 31.) < .6 ? vec3(.22, .035, .03) : vec3(.05, .07, .15), base = soft * .7 + glowUp * 2.; vec3 s = board * base; float in2 = smoothstep(.14 - e, .14 + e, m) * smoothstep(wide - .14 + e, wide - .14 - e, m);
      if (hi_ > 2.35 && hi_ < 2.9) s = board * (base + tn * lit * .5 * smoothstep(2.35, 2.85, hi_)) + tn * lit * 1.5 * smoothstep(.12, .06, abs(hi_ - 2.62)) * step(.35, fract(m * 2.6 + op * 5.)) * step(.7, m) * step(m, wide - .7);
      else if (hi_ < 2.35) { float door = step(wide - 1.05, m), bars = max(smoothstep(.035, .015, abs(m - (wide - 1.05))), door < .5 ? smoothstep(.03, .012, abs(m - wide * .37)) : 0.); vec3 tx = vec3(n.z, 0., -n.x), dd = vec3(dot(-v, tx), -v.y, dot(-v, -n)), in3 = lit > .1 ? room(vec2(m, hi_), vec2(wide, 2.35), dd, op, 1.5 * lit, tn) : vec3(.10, .10, .105) * base * (.75 + .25 * smoothstep(.2, .5, abs(fract(hi_ * 9.) - .5)));
        s = mix(board * base, in3 + mirror(r, .06) * F * lit, in2 * smoothstep(.40 * (1. - door) - .02, .42 * (1. - door) + .02, hi_) * (1. - bars)); }
      col = s; }
  }
  vec3 d = -v; float g = max(dot(d, uSunDir), 0.), low = exp(-max(vP.y - ${f(STREET_Y)}, 0.) * .085), k = 1. - exp(-max(dist - 14., 0.) * (.0024 + .0034 * low)); col = mix(col, uHaze * (.34 + 1.5 * pow(g, 6.) + .5 * g * g) + glowUp * .16, k);
  soft01 = blurOf(vP) * .8; ${OUT} }` })); o.frustumCulled = false; return o;
}

/** Tarmac far below, and the sea at the end of town with the sun on it. */
export function ground(mat: Make): T.Mesh {
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-3000, STREET_Y, 60, 3000, STREET_Y, 60, 3000, STREET_Y, -3000, -3000, STREET_Y, -3000], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new T.Mesh(g, mat({ vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `${LIGHT}${FILM} varying vec3 vP; float h1(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float n2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(h1(i), h1(i + vec2(1., 0.)), k.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), k.x), k.y); }
void main() { vec3 v = normalize(uEye - vP), d = -v, col; float dist = distance(vP, uEye), g = max(dot(d, uSunDir), 0.);
  if (vP.z < ${f(SEA_Z)}) { vec2 s = vP.xz * vec2(.5, .16); vec3 n = normalize(vec3((n2(s + uTime * .25) - .5) * .22, 1., (n2(s * 1.7 - uTime * .3) - .5) * .30)); vec3 r = reflect(-v, n); r.y = abs(r.y); col = mirror(r, .42) * .7 * vec3(.8, .85, 1.); vec2 h = normalize(d.xz) - normalize(uSunDir.xz); col += uSunK * exp(-dot(h, h) * 260.) * (.25 + 2.2 * smoothstep(.62, .85, n2(vP.xz * vec2(1.5, .45) + uTime * .6))) * .5; }
  else { vec2 q = vec2(abs(fract(vP.x / ${f(AV)} + .5) - .5) * ${f(AV)}, abs(fract((vP.z - ${f(OFF)}) / ${f(ST)} + .5) - .5) * ${f(ST)}); vec2 px = fwidth(vP.xz) + .006; float w = max(px.x, px.y), thin = clamp(.10 / w, 0., 1.), away = min(3.45 - q.x, 100.), e2 = 1.95 - q.y, in_ = max(away, e2), road = smoothstep(-w, w, in_), kerb = smoothstep(.16 + w, .16, abs(in_ + .09)) * min(1., .18 / w);
    float near0 = step(abs(vP.z - ${f(OFF)}), 1.95), zeb = max(step(2.3, q.y) * step(q.y, 4.4) * smoothstep(0., w * 2., .5 - abs(fract(vP.x / 1.1) * 2. - 1.)) * step(q.x, 3.3), max(step(4.0, q.x) * step(q.x, 6.0), near0 * step(-8.3, vP.x) * step(vP.x, -6.1)) * smoothstep(0., w * 2., .5 - abs(fract(vP.z / .78) * 2. - 1.)) * step(q.y, 1.85));
    float line = smoothstep(.07 + w, .07, q.x) * step(.5, fract(vP.z * .28)) * step(5.4, q.y) * thin + max(zeb, 0.) * 1.5, yel = smoothstep(.05 + w, .05, abs(in_ - .22)) * step(6.2, q.x) * step(q.y, 2.) * thin * step(fract(vP.z - ${f(OFF)}), 1.); vec2 sl = abs(fract(vP.xz / .62) - .5); float joint = smoothstep(.44, .49, max(sl.x, sl.y)) * clamp(.03 / w, 0., 1.);
    float worn = n2(vP.xz * .7) * .5 + n2(vP.xz * 3.1) * .3 + n2(vP.xz * 11.) * .2, patch_ = step(.80, h1(floor(vP.xz * vec2(.21, .5)))); vec3 alb = mix(vec3(.17, .16, .15) * (.75 + .5 * worn) * (1. - .45 * joint), vec3(.044, .043, .046) * (.7 + .6 * worn) * (1. - .3 * patch_), road) + kerb * vec3(.16, .155, .145) + line * .30 * road * (.6 + .5 * worn) + yel * road * vec3(.34, .22, .03);
    vec2 L = vec2(q.x - 3.7, fract(vP.z / 8.75) * 8.75 - 4.4), M = vec2(fract(vP.x / 10.5) * 10.5 - 5.2, q.y - 2.1); float pool = exp(-dot(L, L) * .10) + exp(-dot(M, M) * .10); vec3 r = reflect(-v, vec3(0., 1., 0.)); col = alb * allRound(vec3(0., 1., 0.)) * .35 + alb * vec3(1., .52, .20) * pool * (.8 + 3.4 * uNight) * grid(vP) + mirror(r, .3) * mix(.02, .10, smoothstep(.55, .7, n2(vP.xz * .45))) * road; }
  float k = 1. - exp(-max(dist - 14., 0.) * (vP.z < ${f(SEA_Z)} ? .0024 : .0056)); col = mix(col, uHaze * (.34 + 1.5 * pow(g, 6.) + .5 * g * g), k); if (vP.z < ${f(SEA_Z)}) col = mix(col, mirror(normalize(vec3(d.x, .07, d.z)), .45) * .9, smoothstep(230., 1600., dist) * .85); float soft01 = blurOf(vP) * .8, alpha = 1.; ${OUT} }` })); o.frustumCulled = false; return o;
}

/** Street lamps, cars, and the wheel on the pier: points that glow. */
export function lights(mat: Make, keep: T.ShaderMaterialParameters, cars: Car[]): T.Mesh {
  const A: number[] = [], B: number[] = [], C: number[] = [], R = Object.values(S.roofs), free = (x: number, z: number) => !R.some((r) => x > r.x[0] - 0.5 && x < r.x[1] + 0.5 && z > r.z[0] - 0.5 && z < r.z[1] + 0.5);
  const put = (x: number, y: number, z: number, size: number, c: number[], go: number[] = [0, 0, 0, 1], what = 0) => { A.push(x, y, z, size); C.push(...c, what); B.push(...go); };
  for (let i = -8; i <= 7; i++) for (let z = 20; z > SEA_Z + 6; z -= 8.75) for (const s of [-1, 1]) { const x = i * AV + s * 3.7; if (free(x, z) && Math.abs(x) < 130) put(x, STREET_Y + 3.4, z, 0.55, [1, 0.56, 0.22]); }
  for (let j = -1; j <= 9; j++) for (let x = -110; x < 111; x += 10.5) { const z = OFF - j * ST + 2.1; if (free(x, z)) put(x, STREET_Y + 3.4, z, 0.55, [1, 0.6, 0.26]); }
  for (const c of cars) if (c.way) { const l = Math.hypot(c.dx, c.dz), x = c.dx / l, z = c.dz / l, go = [c.dx, 0, c.dz, c.phase]; for (const e of [-0.55, 0.55]) { put(c.x + x * 2.02 - z * e, STREET_Y + 0.62, c.z + z * 2.02 + x * e, 0.4, [1, 0.9, 0.7], go, c.way); put(c.x - x * 2.06 - z * e, STREET_Y + 0.68, c.z - z * 2.06 + x * e, 0.32, [1, 0.07, 0.03], go, c.way); } }
  for (let x = -99.75; x < 105; x += 10.5) put(x, -3.4, -68.6, 0.6, [1, 0.7, 0.4]);
  const w = [34, STREET_Y + 19, SEA_Z - 6]; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; for (const r of [16, 15]) put(w[0], w[1], w[2], 0.75, i % 6 < 3 ? [1, 0.45, 0.16] : [1, 0.12, 0.3], [r, a, 0, 0], -1); if (i % 4 === 0) for (let k = 1; k < 8; k++) put(w[0], w[1], w[2], 0.5, [1, 0.8, 0.5], [k * 2, a, 0, 0], -1); }
  for (let i = 0; i < 26; i++) put(6 + i * 2.2, STREET_Y + 2.5, SEA_Z - 6, 0.6, [1, 0.72, 0.36]);
  const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("iA", new T.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute("iB", new T.InstancedBufferAttribute(new Float32Array(B), 4)); g.setAttribute("iC", new T.InstancedBufferAttribute(new Float32Array(C), 4)); g.instanceCount = A.length / 4;
  const o = new T.Mesh(g, mat({ ...keep, vertexShader: `${LIGHT} attribute vec4 iA, iB, iC; varying vec2 q; varying vec4 vC; void main() { q = position.xy; vec3 p = iA.xyz; if (iC.w > .5) p += normalize(iB.xyz) * mod(iB.w + length(iB.xyz) * uTime, iC.w); else if (iC.w < -.5) { float a = iB.y + uTime * .07; p.xy += iB.x * vec2(cos(a), sin(a)); }
  vec3 d = p - uEye; float l = length(d), on = iC.w > .5 ? 1. : grid(p); vec3 s = normalize(cross(d, vec3(0., 1., 0.))), u = cross(s, d / l); float size = max(iA.w, l * .0042) * (1. + .8 * uNight); vC = vec4(iC.rgb * 3.4, on * smoothstep(.02, .30, uNight + .12) * exp(-l * .0045) * smoothstep(1.5, 4., l)); p += (s * position.x + u * position.y) * size; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec2 q; varying vec4 vC; void main() { float r = dot(q, q); if (r > 1.) discard; float core = exp(-r * 22.), halo = (1. - r) * (1. - r) * .20, alpha = vC.a * clamp(core + halo, 0., 1.); if (alpha < .004) discard; vec3 col = vC.rgb * (.6 + 1.6 * core);
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }` })); o.frustumCulled = false; o.renderOrder = 8; return o;
}

/** Starlings going to roost: one flock that folds and turns over the towers. */
export function starlings(mat: Make, n = 420): T.Mesh {
  const g = new T.InstancedBufferGeometry(), rnd = seeded(5), s = new Float32Array(n * 4); g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0.5, -1, 0, -0.35, 0, 0, -0.15, 1, 0, -0.35], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); for (let i = 0; i < s.length; i++) s[i] = rnd(); g.setAttribute("iS", new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const o = new T.Mesh(g, mat({ side: T.DoubleSide, vertexShader: `${LIGHT} attribute vec4 iS; varying vec3 vP; vec3 way(float t) { return vec3(-4. + 17. * sin(t * .21) + 6. * sin(t * .53 + 1.), 21. + 5. * sin(t * .33 + 2.) + 2.5 * sin(t * .71), -74. + 9. * sin(t * .27 + .5)); } vec3 at(float t) { vec3 b = iS.xyz * 6.2832; float swell = .75 + .35 * sin(t * .37); return way(t - iS.w * 1.7) + vec3(sin(t * .9 + b.x) * 5.5 + sin(t * .4 + b.y) * 4., sin(t * .8 + b.y) * 2.6 + sin(b.x * 3. + t * .5) * 1.4, cos(t * .7 + b.z) * 5.) * swell; }
  void main() { float t = uTime + 30.; vec3 p = at(t), d = normalize(at(t + .08) - p), r = normalize(cross(d, vec3(0., 1., 0.))), u = cross(r, d); float flap = sin(t * 26. + iS.x * 40.) * .7; p += (r * position.x + d * position.z + u * abs(position.x) * flap) * .24; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vP; void main() { vec3 col = mix(vec3(.02, .016, .02) * skyT(), uHaze * .4, .3); float soft01 = 0., alpha = 1.; ${OUT} }` })); o.frustumCulled = false; return o;
}
