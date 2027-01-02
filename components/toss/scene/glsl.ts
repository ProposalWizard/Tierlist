/**
 * MIND THE WINDOW: THE LIGHT, written once and shared by everything on screen.
 *
 * A world never moves, so its light was worked out properly in Blender (tools/toss/bake.py)
 * and is only read here: soft light for every point, and one sheet that says where the sun gets to.
 * Things that move (ball, toys, grass, dust) read the same sheet by following the sun's rays down
 * to the ground, the fence or the house, so a ball in the shed's shadow is as dark as the lawn there.
 *
 * Every shader starts with LIGHT. Units: 1 = what a white thing sends back under the brightest cloud.
 */
/** A number as a shader wants it. */
export const f = (n: number) => { const s = String(Math.round(n * 1e5) / 1e5); return /[.e]/.test(s) ? s : s + "."; };

/** How many toys can darken the ground round their feet. */
export const BLOCKS = 6;

const HEAD = (lmax: number) => /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
uniform vec3 uSunDir, uSunK, uEye, uHaze, uSh[9];
uniform vec3 uAcross, uAlong;           // two ways across the sun's rays (for the leaf shadows)
uniform sampler2D uSheet, uGround, uGobo, uPano;
uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform float uShadowOn, uShadowSoft;
uniform float uGlow;                    // a little light of its own for the ball, after dark
uniform vec4 uBall;                     // where, and how big (0 = not there)
uniform vec4 uBlock[${BLOCKS}];         // toys' feet: x, z, radius, height
uniform vec4 uSway;                     // leaves moving in the breeze
uniform vec4 uFocus;                    // sharp from x to y metres, fully soft at z; w = how much
uniform float uTime, uMid, uFloor;       // uFloor: how high the ground under the ball is
const float LMAX = ${f(lmax)};
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

`;
const TAIL = (panoMax: number, thick: number) => /* glsl */ `
// ---- the ball's own shadow, worked out exactly: soft when it is high, sharp when it is low
float ballSun(vec3 p) { vec3 c = uBall.xyz - p; float t = dot(c, uSunDir); if (t < 0. || uBall.w <= 0.) return 1.; float w = .004 + t * .02; return smoothstep(uBall.w - w, uBall.w + w, length(c - uSunDir * t)); }
float ballSky(vec3 p, vec3 n) { vec3 c = uBall.xyz - p; float d2 = max(dot(c, c), uBall.w * uBall.w); return 1. - clamp(max(dot(n, c), 0.) / sqrt(d2) * uBall.w * uBall.w / d2, 0., .94); }
// ---- a soft patch right under the ball, smaller and fainter the higher it goes: this is how you read its height
float under(vec3 p) { float h = max(uBall.y - uBall.w - p.y, 0.), k = smoothstep(0., 2.8, h); if (uBall.w <= 0. || p.y > uBall.y) return 1.; float d = length(p.xz - uBall.xz) / (uBall.w * mix(1.6, 1.12, k)); return 1. - mix(.76, .56, k) * (1. - smoothstep(.28, 1., d)); }
// ---- the dark round the feet of things
float feet(vec2 g) {
  float o = 1.;
  for (int i = 0; i < ${BLOCKS}; i++) { vec4 b = uBlock[i]; if (b.z <= 0.) continue; float d = length(g - b.xy) - b.z, k = clamp(1. - d / (b.w * .75 + .06), 0., 1.); o *= 1. - .62 * k * k * (b.z / (b.z + max(d, 0.))); }
  return o;
}
// ---- shadows of the toys
float toySun(vec3 p, vec3 n) {
  if (uShadowOn < .5) return 1.;
  vec3 q = (uShadowM * vec4(p + n * .014 + uSunDir * .006, 1.)).xyz * .5 + .5; if (q.x < .002 || q.y < .002 || q.x > .998 || q.y > .998 || q.z > 1.) return 1.;
  float r = uShadowSoft, s = 0.;
  #ifdef BLADE
    return texture(uShadow, q);
  #endif
  #ifdef QUICK
    return (texture(uShadow, q + vec3(r * .8, r * .35, 0.)) + texture(uShadow, q + vec3(-r * .7, r * .6, 0.)) + texture(uShadow, q + vec3(0., -r * .85, 0.))) / 3.;
  #endif
  s += texture(uShadow, q); s += texture(uShadow, q + vec3(r, r * .4, 0.)); s += texture(uShadow, q + vec3(-r, -r * .4, 0.)); s += texture(uShadow, q + vec3(-r * .4, r, 0.)); s += texture(uShadow, q + vec3(r * .4, -r, 0.));
  return s * .2;
}
// ---- soft light from all round, for things that move
vec3 allRound(vec3 n) { return max(vec3(0.), uSh[0] * .282095 + (uSh[1] * n.y + uSh[2] * n.z + uSh[3] * n.x) * .488603 + (uSh[4] * n.x * n.y + uSh[5] * n.y * n.z + uSh[7] * n.x * n.z) * 1.092548 + uSh[6] * .315392 * (3. * n.z * n.z - 1.) + uSh[8] * .546274 * (n.x * n.x - n.y * n.y)); }
/** How bright it is here, against the middle of the lawn. */
float here(vec3 p) { return clamp(mix(luma(softGround(p.xz)) / uMid, 1., clamp(p.y * .4, 0., .8)), .25, 1.25); }
// ---- what shiny things see
vec3 mirror(vec3 d, float rough) { vec2 uv = vec2(atan(d.x, -d.z) * .1591549 + .5, .5 + asin(clamp(d.y, -1., 1.)) * .3183099); vec3 c = textureLod(uPano, uv, rough * 5.5).rgb; return c * c * ${f(panoMax)} * skyT(); }
// ---- everything together. soft: soft light on white; sun: 0..1; shine: how much of the mirror gets out
vec3 lit(vec3 alb, float rough, vec3 n, vec3 v, vec3 soft, float sun, float shine) {
  float nl = max(dot(n, uSunDir), 0.), nv = max(dot(n, v), .02), a = rough * rough, a2 = a * a, k = a * .5;
  vec3 h = normalize(uSunDir + v); float nh = max(dot(n, h), 0.), q = nh * nh * (a2 - 1.) + 1., F = .04 + .96 * pow(1. - max(dot(v, h), 0.), 5.);
  vec3 c = alb * (soft + uSunK * nl * sun) + uSunK * (nl * sun * F * min(a2 / (q * q), 60.) * .25 / ((nv * (1. - k) + k) * (nl * (1. - k) + k)));
  vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a4 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y; vec2 ab = vec2(-1.04, 1.04) * a4 + r.zw;
  return c + mirror(reflect(-v, n), rough) * (.04 * ab.x + max(ab.y, 0.)) * shine;
}
// ---- evening air between you and it, warmer towards the sun
vec3 air(vec3 c, vec3 p) { vec3 d = p - uEye; float l = length(d); d /= l; float g = max(dot(d, uSunDir), 0.), k = 1. - exp(-l * ${f(thick)}); c = mix(c, uHaze * (.22 + 1.0 * g * g * g * g), k);
#ifdef VEIL
  c = veil(c, p); /* this world has mist of its own */
#endif
  return c; }
float blurOf(vec3 p) { float d = distance(p, uEye); return uFocus.w * max(smoothstep(uFocus.y, uFocus.z, d), .55 * (1. - smoothstep(uFocus.x * .55, uFocus.x, d))); }
`;

/**
 * The light of the world you are in. Every shader is put together after `useLight`, so it reads
 * whatever this holds then. A world's own part must say:
 *   float sunAt(vec3 p)        how much of the sun gets to a place, 0..1
 *   float dapple(vec3 p)       leaf shadow, or 1.
 *   vec3 softGround(vec2 g)    the soft light on the ground at x, z
 *   vec3 skyT()                the sky's colour now against when it was baked (1 if the evening never moves on)
 *   vec3 lampAt(vec3 p, vec3 n)  light from lamps on things that move; float lampOn(vec3 p): how far the baked lamps are up
 *   vec3 spill(vec3 p, vec3 n)  light that was not baked, on things that never move (out of a window)
 */
/** For a world where the light never changes. */
export const STEADY = "vec3 skyT() { return vec3(1.); } vec3 lampAt(vec3 p, vec3 n) { return vec3(0.); } vec3 spill(vec3 p, vec3 n) { return vec3(0.); } float lampOn(vec3 p) { return 0.; }\n";
export let LIGHT = "";
/** On a phone the same light is read with fewer looks at each picture (set once, before anything is built). */
export let QUICK = false;
export const quick = (on: boolean) => { QUICK = on; };
export function useLight(w: { lmax: number; panoMax: number; glsl: string; /** how thick the air is, a metre */ thick?: number }) { LIGHT = (QUICK ? "#define QUICK\n" : "") + HEAD(w.lmax) + w.glsl + TAIL(w.panoMax, w.thick ?? 0.0075); }

/** Film look: the same curve and grade whether it is drawn through the finishing pass or straight to the screen. */
export const FILM = /* glsl */ `
// light is kept squeezed into 0..1 until the finishing pass, so an edge between dark and very bright still comes out smooth
vec3 squeeze(vec3 c) { return c / (1. + max(c.r, max(c.g, c.b))); }
vec3 unsqueeze(vec3 c) { return c / max(1. - max(c.r, max(c.g, c.b)), 1. / 65.); }
vec3 agxCurve(vec3 x) { vec3 x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232; }
vec3 film(vec3 c) {
  c = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104) * max(c * 1.42, 0.);
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.); c = agxCurve(c);
  float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.24)) * vec3(1.075, 1.05, 1.02); c = l + 1.30 * (c - l);
  c = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116) * c;
  return clamp(c, 0., 1.);
}
`;

/** Last lines of every shader: into the finishing pass (light + softness), or straight to the screen on a slow phone. */
export const OUT = /* glsl */ `
  col = min(max(col, vec3(0.)), vec3(64.));
#ifdef DIRECT
  gl_FragColor = vec4(film(col), alpha);
#else
  gl_FragColor = vec4(squeeze(col), soft01);
#endif
`;
