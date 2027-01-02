/** The Dam's own surfaces: rock and grass, cast concrete, and three waters (lake, river, flume). */
import * as T from "three";
import S from "../../../../lib/toss/sets/dam.json";
import { DAM_TOYS } from "../../../../lib/toss/toys/dam";
import { f, FILM, LIGHT, OUT } from "../../scene/glsl";
import { BUMP, type Pics, type Uniforms, VERT } from "../../scene/materials";

const G = DAM_TOYS.gallery, A = S.arch, W = S.tower, F = S.flume;
const NOISE = /* glsl */ `
float r2(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float v2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(r2(i), r2(i + vec2(1., 0.)), k.x), mix(r2(i + vec2(0., 1.)), r2(i + 1.), k.x), k.y); }
`;
const IN = "varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vSunPaint; centroid varying vec3 vLamp;\n";
const make = (u: Uniforms, frag: string, more: Uniforms = {}, o: T.ShaderMaterialParameters = {}) => { const m = new T.ShaderMaterial({ ...o, defines: { STILL: "", LAMPS: "" }, uniforms: { ...u, ...more }, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM}${NOISE}${IN}${BUMP}\n${frag}` }); m.toneMapped = false; return m; };
const END = `col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT}`;

/** The valley: bare rock where it is steep, grass and scree where it is not, stones by the river, frost where the sun has not been. */
export const ground = (u: Uniforms, pics: Pics, stone: boolean) => make(u, /* glsl */ `
uniform sampler2D tRock, tRockN, tGrass;
void main() {
  vec3 n0 = normalize(vN), v = normalize(uEye - vP); float D = distance(vP, uEye); vec3 w = abs(n0); bool zx = w.x > w.z; vec2 a = zx ? vP.zy : vP.xy; a.y *= 1.12; float big = v2(vP.xz * .021) * .6 + v2(vP.xz * .067 + 9.) * .4, mid = v2(vP.xz * .31 + vP.y * .2);
  // the same rock at two sizes: cracks close to, whole faces from far off
  vec2 q0 = a / 7.3, q1 = a.yx / 26. + .37; vec3 ra = texture2D(tRock, q0).rgb, rb = texture2D(tRock, q1).rgb; float near = 1. - smoothstep(30., 150., D); vec3 rock = mix(rb, ra * (.55 + .45 * rb / .19), .35 + .45 * near); rock *= mix(vec3(.92, .96, 1.06), vec3(1.16, 1.02, .88), big);
  float flat_ = ${stone ? "0." : "smoothstep(.60, .80, n0.y + (big - .5) * .22 + (mid - .5) * .18)"}, wetEdge = ${stone ? "smoothstep(-80.6, -81.9, vP.y) * step(vP.z, 0.)" : "0."};
  vec2 b0 = (texture2D(tRockN, q0).xy * 2. - 1.) * (.5 + .7 * near), b1 = (texture2D(tRockN, q1).xy * 2. - 1.) * 1.1; vec3 n = bump(n0, vP, a, (b0 + b1 * vec2(1., 1.)) * (1. - .85 * flat_));
  vec3 grass = vec3(0.); if (flat_ > .01) { vec3 g0 = texture2D(tGrass, vP.xz / 3.1).rgb, g1 = texture2D(tGrass, vP.zx / 23.).rgb; float dry = smoothstep(.35, .75, v2(vP.xz * .045 + 3.) * .6 + mid * .4); grass = mix(vec3(.060, .082, .026), vec3(.155, .125, .055), dry) * (.35 + 2.2 * luma(g0) * mix(1., 1.6, near)) * (.6 + 2. * luma(g1)) * (.80 + .40 * v2(vP.xz * .75)) * (.84 + .32 * v2(vP.xz * 1.9 + 11.));
    float scree = smoothstep(.52, .70, v2(vP.xz * .09 + 20.) + (.84 - n0.y) * .9) ; vec3 st = mix(texture2D(tRock, vP.xz / 2.2).rgb, texture2D(tRock, vP.zx / 19.).rgb, smoothstep(25., 110., D)); float shore = vP.z < 0. ? smoothstep(-78.6, -80.4, vP.y + mid * .9) : smoothstep(-2.4, -4.0, vP.y + mid * .9); grass = mix(grass, st * vec3(1.15, 1.08, 1.), max(scree * .8, 0.)); grass = mix(grass, (mix(texture2D(tRock, vP.xz / 1.35).rgb, texture2D(tRock, vP.xz / 11.).rgb, smoothstep(20., 90., D)) * .8 + st * .5) * vec3(1.08, 1.06, 1.02), shore);
    // the river bed: stones of every colour lying in sand, moss on the dry bars, dark where the water reaches
    if (shore > .01 && vP.z < 0.) { float bar = v2(vP.xz * .085 + 4.) * .6 + v2(vP.xz * .27) * .4; vec3 bed = mix(vec3(.118, .108, .092), vec3(.215, .195, .165), smoothstep(.35, .65, bar)) * (.55 + .5 * luma(st) / .17); float nearer = 1. - smoothstep(22., 95., D);
      for (int k = 0; k < 2; k++) { float size = k == 0 ? .62 : 1.9; vec2 c = vP.xz / size, i_ = floor(c - .5); float best = 9., id = 0.; for (int j = 0; j < 4; j++) { vec2 o = i_ + vec2(mod(float(j), 2.), floor(float(j) / 2.)), h = vec2(r2(o + 3.1), r2(o + 7.7)); vec2 d = c - o - .08 - .84 * h; d.x *= 1. + .5 * h.y; float l = length(d) / (.28 + .26 * h.x); if (l < best) { best = l; id = r2(o + 1.3); } }
        float keep = step(k == 0 ? .25 : .62, id), e = smoothstep(1., .82, best) * keep, lift = (1.12 - .45 * best * best); vec3 tone = mix(mix(vec3(.15, .15, .155), vec3(.30, .275, .235), fract(id * 7.)), vec3(.19, .135, .105), step(.86, fract(id * 13.))); float show = k == 0 ? nearer : 1. - smoothstep(45., 120., D); bed = mix(bed, mix(bed * .55, tone * lift * (.7 + .5 * luma(st) / .17), e), show * max(e, smoothstep(1.35, 1., best) * keep * .8)); }
      bed = mix(bed, vec3(.070, .092, .034) * (.6 + 1.1 * luma(st) / .17), smoothstep(.56, .70, bar + .22 * (mid - .5)) * smoothstep(-81.6, -80.7, vP.y) * .85); grass = mix(grass, bed, shore); }
    flat_ = max(flat_, shore * .9); }
  vec3 alb = mix(rock, grass, flat_); float wet = ${stone ? "wetEdge" : "0."} + (vP.z < 0. ? smoothstep(-81.1, -81.9, vP.y) : smoothstep(-4.5, -5.2, vP.y)); alb *= 1. - .55 * clamp(wet, 0., 1.);
  // dark water marks down the steep faces
  alb *= 1. - .35 * (1. - flat_) * smoothstep(.55, .8, v2(vec2((zx ? vP.z : vP.x) * .55, vP.y * .035))) ;
  float sun = sunAt(vP + n0 * .3), frost = smoothstep(.45, .8, n.y + (mid - .5) * .5) * (.25 + .55 * uEarly) * (1. - .75 * sun * (1. - uEarly)) * (1. - clamp(wet, 0., 1.)); alb = mix(alb, vec3(.46, .52, .60), frost * .62); float snow = smoothstep(38., 64., vP.y + 26. * (big - .5) + 9. * (mid - .5)) * smoothstep(.50, .68, n.y + .1); alb = mix(alb, vec3(.78, .82, .88), snow);
  ${stone ? "alb *= vTint / .3;" : ""}
  sun *= toySun(vP, n0) * ballSun(vP); float crack = clamp(.55 + .9 * luma(ra) / .19 * .5, .5, 1.1); vec3 soft = (max(vSoft, vec3(.03)) * skyT() * mix(crack, 1., flat_) + vLamp * lampOn(vP)) * (.72 + .28 * n.y / max(n0.y, .3)) * ballSky(vP, n0) * under(vP) * feet(vP.xz);
  vec3 col = lit(alb, mix(.82, .35, clamp(wet, 0., 1.)), n, v, soft, sun, .35 + clamp(wet, 0., 1.)); ${END}
}`, { tRock: { value: pics.rock_d }, tRockN: { value: pics.rock_nr }, tGrass: { value: pics.lawn_d } });

/** Concrete cast in lifts two metres high, with seventy winters on it. `big`: the face of the dam. */
export const cast = (u: Uniforms, pics: Pics, zone: string) => make(u, /* glsl */ `
uniform sampler2D tD, tNR;
void main() {
  vec3 n0 = normalize(vN), v = normalize(uEye - vP); float D = distance(vP, uEye); vec3 pic = texture2D(tD, vUv).rgb, nr = texture2D(tNR, vUv).rgb; float g = luma(pic) / .17, near = 1. - smoothstep(25., 120., D); vec3 alb = vTint * mix(1., g, .55); vec3 n = bump(n0, vP, vUv, (nr.xy * 2. - 1.) * .45 * near); float rough = .78;
  ${zone === "wall" ? /* glsl */ `
  float s = atan(vP.x, vP.z - ${f(A.z)}) * ${f(A.down)}, y = -vP.y; if (uDoor.z > .5 && abs(s - radians(uDoor.x) * ${f(A.down)}) < ${f(G.w)} && abs(vP.y - uDoor.y - ${f(G.h / 2)}) < ${f(G.h / 2)}) discard; float lift = floor(y / 2.), bay = floor((s + 2.1) / 13.7), px = fwidth(y) + 1e-4; alb *= .90 + .16 * r2(vec2(lift, bay)) + .10 * (v2(vec2(s * .10, y * .06)) - .5);
  float ly = abs(fract(y / 2.) - .5) * 2., joint = smoothstep(1. - .05 - px * .5, 1. - .01, ly) * (1. - smoothstep(.15, .7, px)); alb *= 1. - .34 * joint; { vec2 h = vec2(fract(s / 1.5) - .5, fract(y / 2.) - .5); float tie = smoothstep(.055, .03, length(h * vec2(1.5, 2.))) * near; alb *= 1. - .45 * tie; }
  // rain from the road, rust from the gates, green at the foot
  float st = v2(vec2(s * .9, 1.)) * .55 + v2(vec2(s * 2.7, y * .02 + 4.)) * .45, run = smoothstep(.48, .80, st + .10 * (v2(vec2(s * 4., y * .09)) - .5)) * (1. - smoothstep(4., 46., y)) ; alb *= 1. - .50 * run; float lime = smoothstep(.66, .82, v2(vec2(s * 1.3 + 40., y * .025))) * smoothstep(6., 20., y) * (1. - smoothstep(55., 76., y)); alb = mix(alb, vec3(.52, .52, .49), lime * .45);
  for (int i = 0; i < 4; i++) { float a = i == 0 ? -12.2 : i == 1 ? -5.2 : i == 2 ? 8.8 : 15.8, d = s - radians(a) * ${f(A.down)}; float k = smoothstep(2.6, .6, abs(d) + .7 * v2(vec2(s * 2., y * .1))) * smoothstep(49., 50.5, y); alb = mix(alb, vec3(.11, .095, .075), k * .72 * (.55 + .45 * v2(vec2(s * 5., y * .05)))); rough = mix(rough, .30, k * .7); }
  float moss = smoothstep(62., 82., y + 10. * v2(vec2(s * .25, y * .12))); alb = mix(alb, vec3(.085, .105, .055), moss * .62);
  float sun = sunAt(vP + n0 * .2); sun *= mix(1., clamp(vSunPaint.x, 0., 1.), step(length(vP.xz - vec2(0., ${f(A.z)})), 0.));`
  : zone === "flume" ? "{ float k = smoothstep(.30, .22, vTint.r) * .5; alb *= 1. - k * .5; rough = mix(rough, .28, k * 1.6); alb *= .86 + .28 * v2(vec2(vUv.x * 3., vUv.y * .7)); } float sun = clamp(vSunPaint.x, 0., 1.);"
  : zone === "back" ? "{ float k = smoothstep(-3.6, -4.6, vP.y); alb = mix(alb, vec3(.07, .075, .06), k * .8); rough = mix(rough, .3, k); alb *= .8 + .4 * v2(vec2(atan(vP.x, vP.z + 120.) * 160., vP.y * .5)); } float sun = 0.;"
  : zone === "road" ? /* glsl */ `{ // old tarmac: small stones in it, patches, a few cracks filled with pitch, dark where the wheels go
    float fine = r2(floor(vP.xz * 70.)) * near * (1. - smoothstep(3., 14., D)), grit = v2(vP.xz * 34.) * .5 + v2(vP.xz * 9.) * .5, patch_ = v2(vP.xz * .31 + 7.), wide = v2(vP.xz * .9); alb = vec3(.098, .097, .099) * (.66 + .42 * grit + .34 * fine) * (.82 + .36 * smoothstep(.3, .75, patch_)); vec2 q = vP.xz * .42 + .55 * vec2(v2(vP.xz * .8), v2(vP.zx * .8 + 5.)); float c1 = abs(v2(q) - .5); alb *= 1. - .55 * smoothstep(.016, .004, c1) * step(.45, wide); alb = mix(alb, vec3(.17, .165, .155), smoothstep(.6, .8, v2(vP.xz * 2.3 + 30.)) * .25); n = normalize(n0 + vec3(grit - .5, 0., v2(vP.zx * 34.) - .5) * .35 * near); rough = .86; } float sun = clamp(vSunPaint.x, 0., 1.);`
  : "{ float st = v2(vec2((vP.x + vP.z) * 1.9, vP.y * .12)) * step(abs(n0.y), .5); alb *= 1. - .30 * smoothstep(.55, .85, st); alb *= .93 + .14 * v2(vP.xz * .7 + vP.y * .4); } float sun = mix(clamp(vSunPaint.x, 0., 1.), 1., 0.);"}
  sun *= toySun(vP, n0) * ballSun(vP); vec3 soft = (max(vSoft, vec3(.045)) * skyT() + vLamp * lampOn(vP)) * ballSky(vP, n0) * under(vP); if (n0.y > .8) soft *= feet(vP.xz); float shine = clamp(luma(soft) / uMid, 0., 1.1) * .6;
  vec3 col = lit(alb, rough, n, v, soft, sun, shine); ${END}
}`, { tD: { value: pics.slab_d }, tNR: { value: pics.slab_nr } });

/** Windows with the night shift still in: bright before the sun is up, then mostly sky. */
export const windows = (u: Uniforms) => make(u, /* glsl */ `void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); vec2 c = floor(vec2((vP.x + vP.z) * .33, vP.y * .25)); float on = .30 + 1.5 * uEarly; vec3 r = reflect(-v, n); float F_ = .06 + .94 * pow(1. - max(dot(n, v), 0.), 5.); vec3 col = vTint * on * (.7 + .5 * r2(c)) * (.75 + .25 * v2(vP.xy * 1.3 + vP.z)); vec3 sky = r.y > 0. ? skyIn(r, 3.) * uSkyT : uSkyT * vec3(.10, .12, .11); col += sky * F_ * 1.1; ${END} }`);

const WATER = /* glsl */ `
uniform float uFlow; varying vec3 vP;
vec3 wave(vec2 p, float D) { vec2 a = texture2D(uWaves, p / 3.1 + uTime * vec2(.021, .034) + vec2(0., uFlow * .5)).xy - .498, b = texture2D(uWaves, p.yx / 11. + uTime * vec2(-.011, .013) + vec2(uFlow * .14, 0.)).xy - .498, c = texture2D(uWaves, p / 47. + uTime * vec2(.0042, .0023)).xy - .498; return vec3(a * .8 * exp(-D * .02) + b * 1.2 * exp(-D * .006) + c * .9, 0.); }
/** Rings running out from where a ball went in. */
vec2 rings(vec2 p, out float foam) { vec2 s = vec2(0.); foam = 0.; for (int i = 0; i < 4; i++) { vec4 r = uRings[i]; if (r.z < 0. || r.z > 6.) continue; vec2 d = p - r.xy; float l = length(d) + .001, t = r.z, q = l - t * 1.9; s += d / l * sin(q * 8.5) * exp(-q * q * 1.3) * exp(-t * .75) * r.w * 1.3 * smoothstep(0., .25, l); foam = max(foam, r.w * smoothstep(.9 + t * .9, .0, l) * exp(-t * 1.7)); } return s; }
`;
/** One sheet of water. The lake shows the sky, the banks, the wall and the tower in it; the river runs. */
export function water(u: Uniforms, lake: boolean): T.Mesh {
  const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new T.ShaderMaterial({ uniforms: { ...u, uFlow: { value: 0 } }, vertexShader: "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${LIGHT}${FILM}${NOISE}${WATER}
void main() { ${lake ? `if (length(vP.xz - vec2(0., ${f(A.z)})) < ${f(A.up - 0.05)} && vP.z > ${f(A.z)}) discard;` : ""}
  vec3 v = uEye - vP; float D = length(v); v /= D; float foam; vec2 rg = rings(vP.xz, foam), w = wave(vP.xz, D).xy; float white = 0.;
  ${lake ? `float calm = .10 + .20 * smoothstep(.35, .75, v2(vP.xz * .028 + uTime * .02)); w *= calm;`
    : `w *= .85; float fl = texture2D(uWaves, vec2(vP.x / 5., vP.z / 17. + uFlow * .33)).b * .6 + texture2D(uWaves, vec2(vP.x / 2.1 + .3, vP.z / 7. + uFlow * .8)).b * .4, ek = clamp((${f(S.river.pool[0])} - vP.z) / 9., 0., 1.) * clamp((vP.z - ${f(S.river.pool[1])}) / 22., 0., 1.), edge = mix(${f(S.river.w)}, ${f(S.river.wide)}, ek * ek * (3. - 2. * ek)); vec2 fp = vP.xz - vec2(-18., -87.); float pool = exp(-dot(fp, fp) / 150.) , j = uJets > 1.6 ? smoothstep(1.6, 3., uJets) * exp(-pow((vP.z + 66.) / 11., 2.)) * smoothstep(33., 18., abs(vP.x - 3.)) : 0.; white = smoothstep(.74 - .62 * max(pool, j) - .07 * smoothstep(-95., -125., vP.z), .95 - .40 * max(pool, j), fl); w += (fl - .5) * vec2(.3, .5) * max(pool, j);`}
  vec3 n = normalize(vec3(-(w.x + rg.x), 1., -(w.y + rg.y))); float nv = max(dot(n, v), .0), F_ = .022 + .978 * pow(1. - nv, 5.); vec3 r = reflect(-v, n); r.y = abs(r.y) + .002; r = normalize(r);
  vec3 sky = skyIn(r, ${lake ? "2.6 + D * .010" : "4."}) * uSkyT; float g_ = max(dot(r, uSunDir), 0.), sun = sunAt(vP);
  ${lake ? /* glsl */ `
  { float t = (158. - abs(vP.x)) / max(abs(r.x), .02); if (r.y * t < 38. + 9. * v2(vec2((vP.z + r.z * t) * .05, 2.))) { float k = r.x > 0. ? 1. : .0, h = r.y * t; vec3 hill = mix(vec3(.030, .042, .024), vec3(.075, .072, .058), v2(vec2((vP.z + r.z * t) * .11, h * .2))); sky = mix(mistCol(r), hill * (uSkyT * 1.1 + uSunK * k * .42), .80); } }
  if (r.z < 0.) { vec2 q = vP.xz - vec2(0., ${f(A.z)}); vec2 d = normalize(r.xz); float b = dot(q, d), c = dot(q, q) - ${f(A.up * A.up)}, e = b * b - c; if (e > 0. && b < 0.) { float t = (-b - sqrt(e)) / max(length(r.xz), .01), h = r.y * t; if (h < 6.) sky = h > 5. ? vec3(.34) * uSkyT : h > 4. ? vec3(.22) * uSkyT : vec3(.14, .145, .14) * uSkyT; }
    vec3 ir = 1. / r, lo = (vec3(${f(W.x - W.w)}, -6., ${f(W.z - W.d)}) - vP) * ir, hi = (vec3(${f(W.x + W.w)}, ${f(W.y + W.lip)}, ${f(W.z + W.d)}) - vP) * ir, a = min(lo, hi), z = max(lo, hi); float i_ = max(a.x, max(a.y, a.z)), o_ = min(z.x, min(z.y, z.z)); if (i_ > 0. && i_ < o_) { vec3 p = vP + r * i_; sky = vec3(.40, .40, .41) * uSkyT * .85; if (a.z > a.x && abs(p.y - 10.2) < 3.2 && abs(fract(p.x / 2.9 + .5) - .5) * 2.9 < .6) sky = vec3(1.3, .85, .42) * (.35 + 1.4 * uEarly); if (p.y < 5. && a.z > a.x && abs(p.x) > ${f(W.w)}) sky *= .3; } }` : ""}
  float shallow = ${lake ? `smoothstep(7., 0., ${f(S.lake.shore)} + 6. * sin(.043 * vP.z + sign(vP.x)) * smoothstep(20., 60., vP.z) - abs(vP.x))` : "smoothstep(4., 0., edge - abs(vP.x))"};
  vec3 body = mix(${lake ? "vec3(.006, .030, .036)" : "vec3(.020, .070, .062)"}, ${lake ? "vec3(.024, .052, .048)" : "vec3(.050, .080, .060)"}, shallow) * (uSkyT * 1.5 + uSunK * sun * ${lake ? ".18" : ".30"});
  vec3 col = body * ballSky(vP, vec3(0., 1., 0.)) * mix(1., under(vP), .5) + sky * F_ + uSunK * sun * (pow(g_, 900.) * 9. + pow(g_, 160.) * .5) * F_ * 3.; float fo = clamp(foam * (.5 + texture2D(uWaves, vP.xz * .9).b) + white, 0., 1.); col = mix(col, vec3(.74, .80, .82) * (uSkyT * 1.05 + uSunK * sun * .38), fo * .85);
  col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(g, m); if (lake) { o.scale.set(420, 1, 560); o.position.set(0, S.lake.y, 205); } else { o.scale.set(260, 1, 640); o.position.set(0, S.river.y, -326); } o.frustumCulled = false; return o;
}

/** The stream down the flume and off its end: fast, thin and white. */
export function stream(u: Uniforms): T.Mesh {
  const a = (F.yaw * Math.PI) / 180, c = Math.sin(a), n = -Math.cos(a), P: number[] = [], U: number[] = [], I: number[] = [], L = F.line, pts: [number, number][] = []; for (let s = -0.6; s < L[L.length - 1][0]; s += 1.1) { let i = 0; while (i < L.length - 2 && s > L[i + 1][0]) i++; const k = (s - L[i][0]) / (L[i + 1][0] - L[i][0]); pts.push([s, L[i][1] + (L[i + 1][1] - L[i][1]) * k + 0.14]); } { const [s0, y0] = L[L.length - 1]; for (let t = 0; t < 2.75; t += 0.12) pts.push([s0 + 4.9 * t, y0 + 0.14 + 2.4 * t - 4.9 * t * t]); }
  const M = 8; let run = 0; pts.forEach(([s, y], i) => { if (i) run += Math.hypot(s - pts[i - 1][0], y - pts[i - 1][1]); const over = Math.max(0, s - L[L.length - 1][0]); for (let j = 0; j <= M; j++) { const q = (j / M - 0.5) * 2, w = F.w * (1 + over * 0.03); P.push(F.at[0] + c * s - n * q * w, y + 0.10 * q * q + (over ? 0.5 * Math.sin(j * 2.3 + i) * Math.min(1, over * 0.1) : 0), F.at[2] + n * s + c * q * w); U.push(run, q * F.w, over); } if (i) for (let j = 0; j < M; j++) { const k = (i - 1) * (M + 1) + j; I.push(k, k + 1, k + M + 2, k, k + M + 2, k + M + 1); } });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("iU", new T.Float32BufferAttribute(U, 3)); g.setIndex(I);
  const m = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...u }, vertexShader: "attribute vec3 iU; varying vec3 vP, q; void main() { q = iU; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
    fragmentShader: `${LIGHT}${FILM}${NOISE} varying vec3 vP, q; void main() { float fast = smoothstep(0., 40., q.x), s = q.x - uTime * 21., a = texture2D(uWaves, vec2(s / 19., q.y / 2.6)).b, b = texture2D(uWaves, vec2(s / 7.5 + .4, q.y / 1.3)).b, e = abs(q.y) / ${f(F.w)}; float w = smoothstep(.62 - .30 * fast - .18 * smoothstep(.7, 1., e), .86 - .2 * fast, a * .6 + b * .4); vec3 v = normalize(uEye - vP), n = normalize(vec3((a - .5) * .5, 1., (b - .5) * .5)); float sun = sunAt(vP), F_ = .03 + .97 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n); r.y = abs(r.y);
      vec3 col = mix(vec3(.030, .105, .105) * (uSkyT * 1.4 + uSunK * sun * .3) + skyIn(r, 4.) * uSkyT * F_, vec3(.80, .86, .88) * (uSkyT * 1.05 + uSunK * sun * .36), w); float over = q.z, alpha = mix(.86, 1., w); if (over > 0.) alpha = clamp(.85 - over * .03, .0, 1.) * smoothstep(.20 + over * .018, .62 + over * .012, a * .5 + b * .5 + .25 * (1. - e)); col = air(col, vP);
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), alpha);
#endif
 }` });
  m.toneMapped = false; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; return o;
}
