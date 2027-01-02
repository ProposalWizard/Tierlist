/** What everything at the school is made of: old brick, slates, tarmac with worn paint, chipped gloss paint, and the frost on all of it. */
import * as T from "three";
import { DRESS } from "../../scene/ballLook";
import G from "../../../../lib/toss/sets/playground.json";
import { f, FILM, LIGHT, OUT } from "../../scene/glsl";
import type { Pics, Uniforms } from "../../scene/materials";

const VERT = /* glsl */ `
attribute vec4 color; attribute vec4 color_1;
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vMore;
#ifdef BALL
attribute vec3 aDir; varying vec3 vB;
#endif
void main() {
  #ifdef BALL
    vB = aDir;
  #endif
  vUv = uv * 16.; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  #ifdef STILL
    vSoft = color.rgb * color.rgb * 6.; vMore = vec2(color.a * color.a * 6., color_1.a);
  #else
    vSoft = color.rgb; vMore = vec2(0., color_1.a);
  #endif
  vTint = color_1.rgb * 1.6; gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
#ifdef BALL
${DRESS}
#endif
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vMore;
uniform sampler2D tD, tNR, tPaint; uniform float uBump, uRough, uShine;
vec3 bump(vec3 n, vec3 p, vec2 uv, vec2 b) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), c = cross(n, q0); vec3 t = a * s0.x + c * s1.x, k = a * s0.y + c * s1.y; float m = max(dot(t, t), dot(k, k)); if (m < 1e-14) return n; m = inversesqrt(m);
  return normalize(t * b.x * m + k * b.y * m + n);
}
/** What is left of the frost here (0..1), and how thick. Needles of ice, not a wash of white: near you every one is there, far off they blend. */
float ice(vec2 q, float amount) { if (amount <= .001) return 0.; vec4 a = texture2D(uFrost, q * 1.9), b = texture2D(uFrost, q * 5.3 + .37); float grain = a.r * .55 + b.r * .45, sharp = clamp(max(fwidth(q.x), fwidth(q.y)) * 260., .0, 1.); float cut = 1. - amount; return clamp(mix(smoothstep(cut - .06, cut + .10, grain), amount * amount * 1.05, sharp), 0., 1.); }
/** One crystal in a few hundred catches the light as you move. */
float glint(vec3 p, vec3 v, float dist) { float g_ = exp2(-floor(log2(max(dist, 1.) * 1.6))); vec3 c = floor(p * 330. * g_); float h = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453); if (h < .986) return 0.; float a = fract(h * 917.3) * 6.283 + dot(v, vec3(9.1, 7.3, 8.7)) * 4. + uTime * .35; return pow(max(sin(a), 0.), 14.); }
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP); float dist = distance(vP, uEye);
  #ifdef TWO
    if (dot(n, v) < 0.) n = -n;
  #endif
  vec3 g = n, alb = vTint; float rough = uRough, alpha = 1., shineK = uShine, out01 = vMore.y, metal = 0., crack = 0., thick = 0., wet = 0., skin = 0.; vec2 fq = abs(g.y) > .6 ? vP.xz : abs(g.x) > .6 ? vP.zy : vP.xy;
  #ifndef STILL
    fq = vUv;
  #endif
  vec3 pic = vec3(.2);
  #ifdef PIC
    pic = texture2D(tD, vUv).rgb;
    #ifdef CALM
      pic = mix(vec3(.225, .166, .118), pic, .5);
    #endif
    alb = pic * vTint;
  #endif
  #ifdef BUMPS
    vec3 nr = texture2D(tNR, vUv).rgb; n = bump(n, vP, vUv, (nr.xy * 2. - 1.) * uBump); rough = clamp(nr.z * uRough, .1, 1.); crack = smoothstep(.55, 1., 1. - nr.z) * .0;
  #endif
  #ifdef BALL
    vec4 dr = dress(alb, rough, luma(pic)); metal = dr.x > .5 ? dr.x : 0.; if (metal > .5) n = normalize(vN);
  #endif
  #ifdef STEEL
    vec4 sc = texture2D(uFrost, vUv * vec2(.35, 2.6)); metal = 1.; rough = .24 + .22 * sc.b + .1 * sc.r; n = normalize(n + (sc.r - .4) * .05 * vec3(1., 0., 1.)); alb = mix(vec3(.56, .58, .61), vec3(.40, .41, .43), sc.g);
  #endif
  #ifdef GLOSS
    // gloss paint on steel: knocks through to primer and rust, a rim where the paint is thick, dirt low down
    { vec4 a = texture2D(uFrost, vUv * .62 + .11), b = texture2D(uFrost, vUv * 2.3); float m = a.g * .62 + b.b * .30 + b.r * .08, lim = .665; float chip = smoothstep(lim, lim + .012, m), prim = smoothstep(lim - .030, lim - .018, m) * (1. - chip); vec2 dg = vec2(dFdx(m), dFdy(m)); 
      vec3 rust = mix(vec3(.12, .048, .020), vec3(.27, .115, .045), b.b); rust = mix(rust, vec3(.20, .20, .21), smoothstep(.55, .8, a.b) * .7); alb = mix(alb * (.86 + .24 * a.b), vec3(.42, .36, .32), prim * .75); alb = mix(alb, rust, chip); alb *= mix(1., .72, smoothstep(.62, .3, a.g) * .5);
      rough = mix(.24 + .20 * a.b, .80, chip); shineK *= mix(1., .35, chip); float px = length(dg) + 1e-5; n = normalize(n - (dFdx(vP) * dg.x + dFdy(vP) * dg.y) / px * .35 * (smoothstep(lim - .02, lim, m) - smoothstep(lim, lim + .03, m)) / max(length(dFdx(vP)), 1e-4) * .5); }
  #endif
  #ifdef BRASS
    { vec4 a = texture2D(uFrost, vUv * .8); metal = .92; alb = mix(vec3(.78, .52, .20), vec3(.36, .22, .09), smoothstep(.4, .75, a.g)); rough = .22 + .25 * a.b; if (luma(vTint) < .1) { metal = 0.; alb = vTint; } }
  #endif
  #ifdef PLAINISH
    { vec4 a = texture2D(uFrost, fq * .55); alb *= .90 + .20 * a.g; alb = mix(alb, alb * vec3(.72, .68, .60), smoothstep(.5, .85, a.b) * .35); rough = clamp(uRough + (a.b - .5) * .25, .1, 1.); }
  #endif
  #ifdef FIELD
    { float a = texture2D(uFrost, vP.xz * .031).g, b = texture2D(uFrost, vP.xz * .17 + .3).b, c = texture2D(uFrost, vP.xz * .9).a; alb = mix(vec3(.085, .105, .052), vec3(.20, .19, .115), smoothstep(.35, .7, a)); alb = mix(alb, vec3(.42, .47, .50), smoothstep(.40, .72, b * .6 + a * .25 + c * .22) * .62); }
  #endif
  #ifdef GROUND
    // tarmac: paint worn by feet, dark where the frost has turned to water, ice in the cracks
    vec2 yv = vec2((vP.x - ${f(G.yard.x[0])}) / ${f(G.yard.x[1] - G.yard.x[0])}, 1. - (vP.z - ${f(G.yard.z[0])}) / ${f(G.yard.z[1] - G.yard.z[0])}); vec3 pt = texture2D(tPaint, yv).rgb; vec4 slow = texture2D(uFrost, vP.xz * .23), mid = texture2D(uFrost, vP.xz * 1.35);
    alb *= .80 + .45 * slow.g; float worn = luma(pic) * 5. + mid.b * .5 - .62; vec2 ink = smoothstep(vec2(.34), vec2(.50), pt.rg) * clamp(.96 - .75 * smoothstep(.15, .75, worn), .0, 1.);
    alb = mix(alb, vec3(.60, .61, .60) * (.75 + luma(pic) * 3.), ink.r); alb = mix(alb, vec3(.70, .43, .045) * (.75 + luma(pic) * 3.), ink.g); crack = smoothstep(.052, .022, luma(pic)); float line_ = max(smoothstep(.12, .45, pt.r), smoothstep(.12, .45, pt.g));
    float pool = pt.b + (mid.b - .5) * .28 - luma(pic) * .8; wet = smoothstep(.44, .56, pool); skin = smoothstep(.36, .44, pool) * (1. - smoothstep(.46, .60 + .2 * mid.g, pool)) * (.45 + .8 * mid.r); float damp = smoothstep(.10, .55, pt.b + (slow.g - .5) * .3); alb *= mix(1., .52, damp); rough = mix(rough, .55, damp * .8); n = normalize(mix(n, vec3(0., 1., 0.), wet * .97)); rough = mix(rough, .035, wet); shineK = mix(shineK, 1.15, max(wet, damp * .5));
  #endif
  // ---- light
  #ifdef STILL
    vec3 soft = max(vSoft, vec3(.022, .025, .032)); soft += vMore.x * uLamp * vec3(1.12, .84, .52);
    #ifdef GROUND
      soft = softGround(vP.xz) + vMore.x * uLamp * vec3(1.12, .84, .52); if (vP.x < -9.5 || vP.x > 9.5 || vP.z > 8.5) soft = allRound(vec3(0., 1., 0.)) * .9;
    #endif
    float shine = clamp(luma(soft) / uMid, 0., 1.1), ff = vP.y < .12 ? feet(vP.xz) : 1.; soft *= ff; shine *= ff; float sun0 = sunAt(vP + g * .035), sun = sun0 * toySun(vP, g);
  #else
    vec2 ins = indoors(vP); float o_ = max(vSoft.r, .14), h_ = here(vP), dark = max(ins.x, ins.y); vec3 soft = allRound(n) * h_; soft = mix(soft, roundOf(ROOM, n) * mix(.22, 1., uLamp), ins.x); soft = mix(soft, roundOf(HALL, n) * mix(.25, 1., uLamp), ins.y); soft *= o_; float shine = o_ * mix(h_, .55, dark), sun0 = sunAt(vP + g * .02), sun = sun0 * toySun(vP, g);
  #endif
  // ---- frost: on what faces the sky, where the sun has not been; whiter along cracks, edges and thick paint
  #ifdef FROST
  { float up = smoothstep(.28, .92, g.y), sunny = warmed(vP + g * .04); vec4 pat = texture2D(uFrost, fq * .31 + .2); float here_ = smoothstep(.30, .70, pat.g + .10), cold = max(1. - sunny, uStay * smoothstep(.35, .62, pat.g * .6 + pat.b * .4)), am = cold * up * out01 * uFrosty; am *= .34 + .42 * here_;
    #ifdef GROUND
      am = max(am + crack * .34 * am * 2. + line_ * .16 * step(.02, am), 0.) * (1. - damp_() ) ;
    #endif
    #ifdef PIC
      am *= .72 + .56 * smoothstep(.06, .015, luma(pic));
    #endif
    thick = max(ice(fq, clamp(am, 0., .92)), clamp(skin, 0., .85)); vec3 w = vec3(.70, .76, .84) * (.82 + .3 * pat.r); alb = mix(alb, w, thick * .88); rough = mix(rough, .62, thick); metal *= 1. - thick * .8; n = normalize(mix(n, g, thick * .4)); }
  #endif
  float bs = ballSky(vP, n);
  #ifndef BALL
    float un = mix(1., under(vP), clamp(vN.y * 2., 0., 1.)); soft *= bs * un; shine *= bs * un; sun *= ballSun(vP) * un;
  #else
    float up_ = vP.y / (uBall.w * 2.), foot = mix(clamp(up_ * 1.5 + .1, 0., 1.), 1., .5 + .5 * n.y); soft *= foot; shine *= foot;
  #endif
  vec3 col;
  if (metal > .01) { vec3 r = reflect(-v, n); float ind = 1.; col = mix(lit(alb, rough, n, v, soft, sun, shine), alb * mirror(r, rough) * clamp(shine * 1.15, .15, 1.2) * 1.25 + uSunK * alb * sun * pow(max(dot(normalize(uSunDir + v), n), 0.), 90.) * 7., metal); }
  else col = lit(alb, rough, n, v, soft, sun, shine * shineK * (1. - uMirOn * wet));
  #ifdef GROUND
    if (uMirOn > .5 && max(wet, damp) > .02) { // the school upside down in the wet; a blur of it on what is only damp
      vec4 mq = uMirM * vec4(vP, 1.); vec2 w_ = texture2D(uFrost, vP.xz * .45 + uTime * .004).gb - .5; vec2 mu = mq.xy / mq.w * .5 + .5 + w_ * vec2(.010, .022) * wet + (nr.xy - .5) * .05 * (1. - wet); float F = .025 + .975 * pow(1. - max(v.y, 0.), 5.);
      vec3 sky_ = textureLod(uMir, mu, .3 + (1. - wet) * 3.6).rgb; sky_ = sky_ / max(1. - max(sky_.r, max(sky_.g, sky_.b)), .02); col += sky_ * F * (wet * 1.5 + (1. - wet) * damp * .55) * (1. - thick * .85) * (1. - .7 * (1. - under(vP))); }
  #endif
  #ifdef ICE
    { float e = 1. - max(dot(n, v), 0.); col += (allRound(-n) * .35 + uSunK * sun * .8 * pow(max(dot(-v, uSunDir) * .5 + .5, 0.), 2.)) * vec3(.75, .88, 1.) * (.35 + .65 * e) * .7; }
  #endif
  #ifdef BALL
    col += dr.yzw * .8 + mirror(reflect(-v, n), .1) * pow(1. - max(dot(n, v), 0.), 4.) * .5 * step(.01, dr.x);
  #endif
  #ifdef THIN
    col += alb * vec3(1.3, .95, .5) * uSunK * sun * max(-dot(n, uSunDir), 0.) * .5;
  #endif
  #ifdef FROST
    if (thick > .04) col += (uSunK * max(sun, .06) * 9. + allRound(vec3(0., 1., 0.)) * 3.2) * glint(vP, v, dist) * min(1., thick * 1.6) * (1. - smoothstep(9., 16., dist));
  #endif
  col = air(col, vP); float soft01 = blurOf(vP);
  ${OUT}
}`;

export interface Stuff { pic?: string; nr?: string; bump?: number; rough?: number; shine?: number; frosty?: number; /** how much of it the sun has not managed to shift */ stay?: number; def?: string[]; two?: boolean }
/** One surface of this world. `still`: part of the school (its soft light is baked), else a toy. */
export function stuff(u: Uniforms, P: Pics, still: boolean, k: Stuff): T.ShaderMaterial {
  const defines: Record<string, string> = {}; if (still) defines.STILL = ""; if (k.pic) defines.PIC = ""; if (k.nr) defines.BUMPS = ""; if (k.frosty) defines.FROST = ""; if (k.two) defines.TWO = ""; for (const d of k.def ?? []) defines[d] = "";
  const m = new T.ShaderMaterial({ defines, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM}\nuniform float uFrosty, uStay;\n${FRAG.replace("damp_()", "damp")}`, side: k.two ? T.DoubleSide : T.FrontSide,
    uniforms: { ...u, tD: { value: k.pic ? P[k.pic] : null }, tNR: { value: k.nr ? P[k.nr] : null }, tPaint: { value: P.paint }, uBump: { value: k.bump ?? 1 }, uRough: { value: k.rough ?? 0.6 }, uShine: { value: k.shine ?? 1 }, uFrosty: { value: k.frosty ?? 0 }, uStay: { value: k.stay ?? 0 } } });
  m.toneMapped = false; return m;
}

/** The school, by the names tools/toss/playground.py gives its materials. */
export const STILLS: Record<string, Stuff> = {
  pbrick: { pic: "pbrick_d", nr: "pbrick_nr", bump: 1.25, rough: 1, shine: 0.8, frosty: 0.8 }, pslate: { stay: 0.62, pic: "pslate_d", nr: "pslate_nr", bump: 1.3, rough: 0.8, frosty: 1.15 }, felt: { stay: 0.6, pic: "felt_d", nr: "felt_nr", rough: 0.95, frosty: 1.1 },
  plain: { stay: 0.42, rough: 0.42, frosty: 0.95, def: ["PLAINISH"] }, paint: { stay: 0.4, frosty: 1, def: ["GLOSS"] }, steel: { def: ["STEEL"], frosty: 0.7 },
  wood: { stay: 0.35, pic: "wood_d", nr: "wood_nr", rough: 0.62, bump: 0.7, frosty: 0.9 }, parquet: { pic: "parquet_d", nr: "parquet_nr", rough: 0.5, bump: 0.6 }, school: { pic: "school_d", nr: "school_nr", rough: 0.9 }, art: { pic: "art_d", rough: 0.8 }, bark: { pic: "bark_d", nr: "bark_nr", bump: 1.8, rough: 1, frosty: 0.9 },
  ice: { rough: 0.1, shine: 2.2, def: ["ICE"] }, field: { stay: 0.2, rough: 0.95, frosty: 0.55, shine: 0.1, def: ["FIELD"] }, ground: { stay: 0.2, pic: "tarmac_d", nr: "tarmac_nr", rough: 0.95, bump: 1.1, frosty: 1.15, def: ["GROUND"] },
};
/** Toys that belong here. Shared ones (the wheelie bin) go through the same light. */
export const TOYS: Record<string, Stuff> = {
  paint: { stay: 0.3, frosty: 0.8, def: ["GLOSS"] }, plain: { rough: 0.45, frosty: 0.8 }, brass: { rough: 0.3, def: ["BRASS"] }, leafy: { stay: 0.6, rough: 0.8, two: true, frosty: 0.7, def: ["THIN"] }, ice: { rough: 0.12, shine: 1.8, def: ["ICE"] },
  ball: { pic: "ball_d", nr: "ball_nr", bump: 0.7, rough: 0.92, def: ["BALL"] }, wood: { stay: 0.35, pic: "wood_d", nr: "wood_nr", rough: 0.62, bump: 0.7, frosty: 0.9 },
};

/** Lamps: the globes in the classroom, the tubes in the corridor. */
export function lamp(u: Uniforms): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ uniforms: { ...u }, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM} varying vec3 vP, vN; centroid varying vec3 vTint; void main() { float e = max(dot(normalize(vN), normalize(uEye - vP)), 0.); vec3 col = vTint * mix(.45, 11., uLamp) * (.6 + .4 * e) ; float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }); m.toneMapped = false; return m;
}
/** School windows: the cold sky in them, and the warm room behind. */
export function pane(u: Uniforms): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...u }, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN; varying vec2 vUv;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; vec2 q = abs(n.x) > .5 ? vP.zy : vP.xy; vec4 a = texture2D(uFrost, q * .9), b = texture2D(uFrost, q * .13); n = normalize(n + .010 * vec3(sin(vP.y * 7. + vP.x * 3.), sin(vP.x * 5. + 1.), sin(vP.z * 6.))); float F = .05 + .95 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n);
  float sun = sunAt(vP + n * .04); vec3 col = mirror(r, .03) * (F * 1.5 + .02) + uSunK * 22. * smoothstep(.9990, .9997, dot(r, uSunDir)) * F * sun; float alpha = clamp(F + .04, 0., 1.);
  float dirt = smoothstep(.45, .9, b.g) * .10 + .03 * a.b; col += (allRound(n) * .5 + uSunK * sun * max(dot(n, uSunDir), 0.)) * vec3(.62, .64, .66) * dirt; alpha = min(1., alpha + dirt);
  #ifdef DIRECT
    gl_FragColor = vec4(film(col), alpha);
  #else
    gl_FragColor = vec4(squeeze(col), alpha);
  #endif
}` }); m.toneMapped = false; return m;
}
