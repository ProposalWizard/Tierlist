/** Every surface in the game: a handful of small shaders that all read the same light (glsl.ts). */
import * as T from "three";
import { DRESS } from "./ballLook";
import { FILM, LIGHT, OUT } from "./glsl";

export type Uniforms = Record<string, T.IUniform>;
export type Pics = Record<string, T.Texture>;

export const VERT = /* glsl */ `
attribute vec4 color; attribute vec4 color_1;
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vSunPaint;
#ifdef LAMPS
attribute vec4 color_2; centroid varying vec3 vLamp;
#endif
#ifdef DROPS
varying vec3 vO, vOn;
#endif
#ifdef BALL
attribute vec3 aDir; varying vec3 vB;
#endif
void main() {
  #ifdef BALL
    vB = aDir;
  #endif
  #ifdef DROPS
    vO = position; vOn = normal;
  #endif
  #ifdef LAMPS
    vLamp = color_2.rgb * color_2.rgb * 6.;
  #endif
  vUv = uv * 16.; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  #ifdef STILL
    vSoft = color.rgb * color.rgb * 6.;
  #else
    vSoft = color.rgb;
  #endif
  vSunPaint = vec2(color.a, color_1.a); vTint = color_1.rgb * 1.6;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const BUMP = /* glsl */ `
vec3 bump(vec3 n, vec3 p, vec2 uv, vec2 b) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), c = cross(n, q0); vec3 t = a * s0.x + c * s1.x, k = a * s0.y + c * s1.y; float m = max(dot(t, t), dot(k, k)); if (m < 1e-14) return n; m = inversesqrt(m);
  return normalize(t * b.x * m + k * b.y * m + n);
}`;

const SURF = /* glsl */ `
#ifdef BALL
${DRESS}
#endif
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vSunPaint; // centroid: edge pixels must not read past the edge
#ifdef LAMPS
centroid varying vec3 vLamp;
#endif
#ifdef DROPS
varying vec3 vO, vOn;
#endif
uniform sampler2D tD, tNR; uniform float uLuma, uBump, uRough, uShine, uRich;
${BUMP}
void main() {
  vec3 n = normalize(vN), v = normalize(uEye - vP), alb = vTint; float rough = uRough, alpha = 1.;
  #ifdef PIC
    vec3 pic = texture2D(tD, vUv).rgb;
    #ifdef PAINT
      // painted wood: the colour is the paint, the grain only shows through it
      alb = mix(pic * vTint, vTint * mix(1., luma(pic) / uLuma, .6), vSunPaint.y);
    #else
      alb = pic * vTint; alb = mix(vec3(luma(alb)), alb, uRich);
    #endif
  #endif
  #ifdef BUMPS
    vec3 nr = texture2D(tNR, vUv).rgb; vec3 g = n; n = bump(n, vP, vUv, (nr.xy * 2. - 1.) * uBump); rough = clamp(nr.z * uRough, .08, 1.);
    #ifdef PAINT
      rough = mix(rough, rough * .72, vSunPaint.y);
    #endif
  #endif
  #ifdef BALL
    vec4 dr = dress(alb, rough, luma(pic)); if (dr.x > .5) n = normalize(vN);
  #endif
  #ifdef DROPS
    // rain standing on paint: round beads of two sizes, each a small lens
    vec3 on_ = abs(vOn); vec2 dq = on_.y > .6 ? vO.xz : on_.x > on_.z ? vO.zy : vO.xy, tilt = vec2(0.); float bead = 0.;
    for (int i = 0; i < 2; i++) { vec2 q = dq * (i == 0 ? 62. : 135.) + float(i) * 3.7, c = floor(q); float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453), j = fract(h * 57.31), r = .13 + .24 * fract(h * 13.7); vec2 o = q - c - .5 - (vec2(j, fract(h * 91.3)) - .5) * .26; float k = smoothstep(r, r * .72, length(o)) * step(.52, h) * (1. - smoothstep(.25, .8, fwidth(q.x) + fwidth(q.y))); tilt += o / r * k; bead = max(bead, k); }
    n = bump(n, vP, dq, tilt * .6); rough = mix(rough, .06, bead); alb *= 1. - .22 * bead;
  #endif
  #ifdef STILL
    vec3 soft = max(vSoft, vec3(.055, .05, .045)); float sun = clamp(vSunPaint.x, 0., 1.); // cracks are dark, never black
    #ifdef LAMPS
      soft = soft * skyT() + vLamp * lampOn(vP) + spill(vP, vN);
    #endif
    #ifdef SHEET
      float edge = 1.;
      #ifdef HOUSE
        edge = step(vP.y, 3.1) * step(vP.z, 6.55);
      #endif
      sun = mix(sun, sunAt(vP + vN * .03), edge);
    #endif
    #ifdef GROUND
      soft = softGround(vP.xz) * mix(1., clamp(luma(vSoft) / max(luma(softGround(vP.xz)), .02), .25, 1.05), .7);
    #endif
    float shine = clamp(luma(soft) / uMid, .0, 1.1);
    sun *= toySun(vP, vN);
    
    #ifdef HIGH
      float ff = vN.y > .7 ? feet(vP.xz) : 1.;
    #else
      float ff = vP.y < .12 ? feet(vP.xz) : 1.;
    #endif
     soft *= ff; shine *= ff;
  #else
    
    #ifdef OPEN
      float h_ = 1.15; // out in the open: the sheets only know the garden itself
    #else
      float h_ = here(vP);
    #endif
    float o_ = max(vSoft.r, .14); vec3 soft = allRound(n) * o_ * h_ + lampAt(vP, n) * o_; float shine = o_ * h_;
    #ifdef OPEN
      float sun = 1.;
    #else
      float sun = sunAt(vP) * toySun(vP, vN);
    #endif
  #endif
  sun *= dapple(vP);
  #ifndef BALL
    float bs = ballSky(vP, n), un = mix(1., under(vP), clamp(vN.y * 2., 0., 1.)); soft *= bs * un; shine *= bs * un; sun *= ballSun(vP) * un;
  #else
    // the ball: grass closes in round its foot
    float up = (vP.y - uFloor) / (uBall.w * 2.); float foot = mix(clamp(up * 1.5 + .1, 0., 1.), 1., .5 + .5 * n.y); soft *= foot; shine *= foot; sun *= smoothstep(-.02, .14, up); soft += vec3(1.1, .92, .74) * uGlow * uMid * (.45 + .55 * max(dot(n, v), 0.));
  #endif
  #ifdef THIN
    // leaves: the sun comes through from behind, yellower
    float back = max(-dot(n, uSunDir), 0.); if (!gl_FrontFacing) { n = -n; }
    vec3 col = lit(alb, .62, n, v, soft, sun, shine * .6) + alb * vec3(1.25, 1.12, .45) * uSunK * sun * (.55 * back + .22 * max(dot(-v, uSunDir), 0.));
  #else
    vec3 col = lit(alb, rough, n, v, soft, sun, shine * uShine);
  #endif
  #ifdef BALL
    { vec3 r = reflect(-v, n); float F = pow(1. - max(dot(n, v), 0.), 4.); col = mix(col, alb * (mirror(r, rough) * 1.1 + soft * .35) + uSunK * alb * sun * pow(max(dot(normalize(uSunDir + v), n), 0.), 70.) * 5., dr.x) + mirror(r, .1) * F * .5 * step(.01, dr.x) + dr.yzw * (.35 + .65 * uMid); }
  #endif
  col = air(col, vP); float soft01 = blurOf(vP);
  ${OUT}
}`;

export interface Look { pic?: string; bumps?: string; luma?: number; bump?: number; rough?: number; shine?: number; /** strength of its colour, 1 = as painted */ rich?: number; def?: string[]; two?: boolean }

/** One surface. `still`: part of the garden (its light is baked), else a toy. */
export function surface(u: Uniforms, pics: Pics, still: boolean, k: Look): T.ShaderMaterial {
  const defines: Record<string, string> = {}; if (still) defines.STILL = ""; if (k.pic) defines.PIC = ""; if (k.bumps) defines.BUMPS = ""; for (const d of k.def ?? []) defines[d] = "";
  const m = new T.ShaderMaterial({ defines, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM}${SURF}`, side: k.two ? T.DoubleSide : T.FrontSide,
    uniforms: { ...u, tD: { value: k.pic ? pics[k.pic] : null }, tNR: { value: k.bumps ? pics[k.bumps] : null }, uLuma: { value: k.luma ?? 0.2 }, uBump: { value: k.bump ?? 1 }, uRough: { value: k.rough ?? 0.6 }, uShine: { value: k.shine ?? 1 }, uRich: { value: k.rich ?? 1 } } });
  m.toneMapped = false; return m;
}

/** What each of the garden kit's materials looks like (names from tools/toss/garden.py and toys.py). */
export const LOOKS: Record<string, Look> = {
  lawn: { pic: "lawn_d", def: ["SHEET", "GROUND"], rough: 0.95, shine: 0.1 },
  soil: { pic: "soil_d", bumps: "soil_nr", rough: 1, bump: 1.2, shine: 0.5 },
  slab: { pic: "slab_d", bumps: "slab_nr", def: ["SHEET", "GROUND"], bump: 1.1, rough: 0.95 },
  brick: { pic: "brick_d", bumps: "brick_nr", def: ["SHEET", "HOUSE"], bump: 1.15 },
  wood: { pic: "wood_d", bumps: "wood_nr", def: ["PAINT"], luma: 0.16, bump: 1.1, rough: 0.82 },
  felt: { pic: "felt_d", bumps: "felt_nr" },
  bark: { pic: "bark_d", bumps: "bark_nr", bump: 2 },
  leaf: { pic: "leaves_d", def: ["THIN"], two: true },
  props: { pic: "props_d", bumps: "props_nr" },
  plain: { rough: 0.42 },
  ball: { pic: "ball_d", bumps: "ball_nr", def: ["BALL"], bump: 0.7, rough: 0.92 },
};

/** Window glass: the evening in it, and a little of what is behind. */
export function glass(u: Uniforms): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...u }, vertexShader: VERT.replace("void main() {", "void main() {\n").trim(),
    fragmentShader: `${LIGHT}${FILM}
varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vSunPaint;
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); if (dot(n, v) < 0.) n = -n; n = normalize(n + .012 * vec3(sin(vP.y * 7. + vP.x * 3.), sin(vP.x * 5. + 1.), 0.)); float F = .05 + .95 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n);
  vec3 col = mirror(r, .02) * (F * 1.6 + .03) + uSunK * 26. * smoothstep(.9992, .9998, dot(r, uSunDir)) * F; float alpha = clamp(F + .06 + vSunPaint.y * .35, 0., 1.); col = mix(col, vTint * .02, .0);
  #ifdef DIRECT
    gl_FragColor = vec4(film(col), alpha);
  #else
    gl_FragColor = vec4(squeeze(col), alpha);
  #endif
}` });
  m.toneMapped = false; return m;
}

/** A lamp you can look at. */
export function glow(u: Uniforms): T.ShaderMaterial {
  const m = new T.ShaderMaterial({ uniforms: { ...u }, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM} varying vec3 vP; centroid varying vec3 vTint; void main() { vec3 col = vTint * 9.; float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }); m.toneMapped = false; return m;
}

/** The evening beyond the fence: a real photo on the inside of a big ball. */
export function sky(u: Uniforms, pic: T.Texture): T.Mesh {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...u, tSky: { value: pic } },
    vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position.z = gl_Position.w * .99999; }`,
    fragmentShader: `${LIGHT}${FILM} varying vec3 vD; uniform sampler2D tSky;
void main() { vec3 d = normalize(vD); float el = degrees(asin(d.y)); vec2 uv = vec2(atan(d.x, -d.z) * .1591549 + .5, (clamp(el, -5.9, 61.8) + 6.) / 68.); vec3 y = textureLod(tSky, uv, .6).rgb; vec3 col = y / max(1. - y, .03);
  float g = max(dot(d, uSunDir), 0.); col += uSunK * (.40 * pow(g, 40.) + .07 * pow(g, 8.)); float soft01 = uFocus.w, alpha = 1.; ${OUT} }` });
  m.toneMapped = false; const o = new T.Mesh(new T.SphereGeometry(20, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
