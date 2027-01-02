/** The Stadium's own surfaces: the grass, the crowd, and everything made of little lights. */
import * as T from "three";
import S from "../../../../lib/toss/sets/stadium.json";
import D from "../../../../lib/toss/toys/stadium.json";
import { f, FILM, LIGHT, OUT } from "../../scene/glsl";
import { BUMP, type Pics, type Uniforms, VERT } from "../../scene/materials";

const F = S.front, B = S.boxes, P = S.pitch;
/** Words on the sheet stadium/words.webp, one a row: how wide each is against its height. */
export const WORDS = { knowitball: 0, window: 1, goal: 2, hit: 3, rowz: 4, full: 5, more: 6, louder: 7 } as const;
const WIDE = [6.6, 9.39, 3.0, 6.17, 3.45, 6.04, 5.45, 4.2];
const WORD = /* glsl */ `
/** One word off the sheet. q: 0..1 along it and up it. */
float word(float row, vec2 q) { if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; return texture2D(uWords, vec2(q.x * .996 + .002, (7. - row + .06 + q.y * .88) / 8.)).r; }
float wide(float row) { return row < .5 ? ${f(WIDE[0])} : row < 1.5 ? ${f(WIDE[1])} : row < 2.5 ? ${f(WIDE[2])} : row < 3.5 ? ${f(WIDE[3])} : row < 4.5 ? ${f(WIDE[4])} : row < 5.5 ? ${f(WIDE[5])} : row < 6.5 ? ${f(WIDE[6])} : ${f(WIDE[7])}; }
float rnd(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
/** Metres along the side you are on, seen from the grass: left to right. */
float along(vec3 p) { vec2 q = abs(p.xz) - vec2(${f(F.x - F.r)}, ${f(F.z - F.r)}), s = sign(p.xz); if (q.x > 0. && q.y > 0.) return atan(q.y, q.x) * ${f(F.r + 10)} * s.x * s.y + (s.x * 2. + s.y) * 120.; return q.x > q.y ? p.z * s.x : -p.x * s.y; }
`;
const make = (u: Uniforms, frag: string, more: Uniforms = {}, o: T.ShaderMaterialParameters = {}, def = "LAMPS") => { const m = new T.ShaderMaterial({ ...o, defines: { STILL: "", ...(def ? { [def]: "" } : {}) }, uniforms: { ...u, ...more }, vertexShader: VERT, fragmentShader: `${LIGHT}${FILM}${WORD} varying vec3 vP, vN; varying vec2 vUv; centroid varying vec3 vSoft, vTint; centroid varying vec2 vSunPaint; centroid varying vec3 vLamp;\n${frag}` }); m.toneMapped = false; return m; };

/**
 * Every row is one long strip standing behind its seats. The seats, and the people in them, are worked out here: who is
 * in tonight, what they wear, and when they are on their feet.
 */
export const crowd = (u: Uniforms) => make(u, /* glsl */ `
void main() {
  float row = floor(vTint.r * 40. + .5), h = vTint.g * 1.45, tier = step(19.5, row), s = along(vP), W = .56, c = floor(s / W), x = (fract(s / W) - .5) * W; vec2 id = vec2(c, row); float d = distance(vP, uEye);
  // the ways up between the seats
  bool corner = abs(vP.x) > ${f(F.x - F.r)} && abs(vP.z) > ${f(F.z - F.r)}; float gang = corner ? abs(fract(s / 11.) - .5) * 11. : abs(fract(s / 13.44 + .5) - .5) * 13.44; gang = corner ? 5.5 - gang : 6.72 - abs(gang - 6.72) ; if (gang < .62) discard;
  float a = rnd(id + 3.1), b = rnd(id * 1.7 + 11.), e = rnd(id * 2.3 + 29.), g = rnd(id * 3.1 + 47.);
  // letters in the seats: gold on navy, all the way round the top tier
  float mark = 0.; if (!corner) { float half_ = abs(vP.x) > ${f(F.x - 0.5)} && abs(vP.z) < ${f(F.z - F.r)} ? 41. : 25.5, k = abs(vP.x) > abs(vP.z) - ${f(F.z - F.x)} ? 0. : 7.; vec2 q = tier > .5 ? vec2((c + .5) * W / half_ * .5 + .5, (row - 20. - 2.5) / 13.) : vec2(-1.); mark = step(.5, word(k, q)); }
  vec3 seat = mix(vec3(.022, .048, .15) * (.85 + .3 * a), vec3(.72, .42, .045), mark);
  // nobody sits where a ball is going to land, or right on top of the camera
  float keep = min(distance(vP, vec3(62., 18.7, -.4)) - 4.6, distance(vP, vec3(0., 3., -63.4)) - 3.9); float in_ = step(a, uCrowd * (1. - .05 * tier)) * step(0., keep) * step(4.5, d);
  float up = clamp(uCheer * 1.25 - e * .35, 0., 1.), jump = up * abs(sin(uTime * (5.2 + 1.6 * b) + g * 6.28)) * .17, sway = sin(uTime * (.7 + .6 * b) + a * 20.) * .016 * (1. + 2. * uCheer);
  vec3 alb = seat; float ok = 0., ao = 1.; vec2 nn = vec2(0.); bool man = false; float torch = 0.;
  if (in_ > .5) {
    float y = h - jump - .07 * up, X = x + sway * y - (b - .5) * .07; float big = .93 + .14 * g; y /= big; X /= big;
    vec2 hd = vec2(X / .098, (y - 1.085) / .125); float r = dot(hd, hd); vec2 bq = abs(vec2(X, y - .55)) - vec2(.205, .40) + .12; float body = length(max(bq, 0.)) + min(max(bq.x, bq.y), 0.) - .12, arms = 1.;
    float lift = step(.45, e) * smoothstep(.25, .7, up) + step(.985, g) * uCrowd; if (lift > .5) { vec2 q = vec2(abs(X), y) - vec2(.19, .88), dir = normalize(vec2(.20 + .22 * b, 1.)); float t = clamp(dot(q, dir), 0., .46); arms = length(q - dir * t) - .042; }
    bool T_ = uTorch * step(.55, b) > .5; if (T_) { vec2 q = vec2(X, y) - vec2(.17, .88); float t = clamp(q.y, 0., .36); arms = min(arms, length(q - vec2(sin(uTime * 1.3 + s * .12) * .06 * t / .36, t)) - .038); torch = smoothstep(.055, .02, length(q - vec2(sin(uTime * 1.3 + s * .12) * .06, .40))); }
    vec3 skin = mix(mix(vec3(.50, .30, .20), vec3(.30, .155, .085), step(.55, g)), vec3(.10, .048, .026), step(.80, g)), shirt = b < .42 ? vec3(.030, .065, .20) : b < .60 ? vec3(.62, .36, .05) : b < .78 ? vec3(.56, .56, .54) : b < .86 ? vec3(.34, .035, .03) : b < .93 ? vec3(.10, .10, .11) : vec3(.10, .20, .26);
    shirt = mix(shirt, mark > .5 ? vec3(.80, .50, .06) : vec3(.030, .065, .22), uTifo * step(.08, a) * tier);
    if (r < 1.) { man = true; alb = hd.y > .25 + .25 * abs(hd.x) ? (e < .16 ? shirt * 1.2 : mix(vec3(.022, .014, .010), vec3(.22, .12, .05), step(.74, e) * b)) : skin; nn = hd * .8; }
    else if (body < 0.) { man = true; alb = shirt; if (y > .80 && abs(X) < .10 && e > .62) alb = mix(vec3(.62, .37, .05), vec3(.03, .06, .2), step(.5, fract(y * 22.))); nn = vec2(X / .21, 0.) * .75; ao = mix(.45, 1., smoothstep(.25, .85, y)) * (1. - .35 * smoothstep(.22, .0, abs(y - .93)) * step(abs(X), .1)); }
    else if (arms < 0.) { man = true; alb = y > 1.24 ? skin : shirt; }
  }
  if (!man && torch < .01) {
    vec2 q = abs(vec2(x, h - .60)) - vec2(.225, .24) + .07; float back = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .07; vec2 q2 = abs(vec2(x, h - .44)) - vec2(.215, .055) + .03; float pan = length(max(q2, 0.)) - .03;
    if (pan < 0.) { alb = seat * 1.12; nn = vec2(0., .5); } else if (back < 0.) { alb = seat * (abs(x) < .09 && abs(h - .74) < .018 ? .25 : .92); nn = vec2(x / .23 * .5, (h - .6) * .5); } else discard;
  }
  vec3 n = normalize(vN + vec3(-vN.z, 0., vN.x) * nn.x + vec3(0., .25 + nn.y, 0.)), v = normalize(uEye - vP); float sun = sunAt(vP);
  vec3 soft = (max(vSoft, vec3(.03)) * skyT() + min(vLamp, vec3(.95)) * lampOn(vP)) * (.72 + .28 * n.y + .2) * ao; vec3 col = alb * (soft + uSunK * sun * max(dot(n, uSunDir), 0.)) + .03 * soft * pow(1. - max(dot(n, v), 0.), 3.);
  col += vec3(1., .96, .86) * torch * 5. * uTorch; { float k = floor(uTime * 9.), fl = step(.99965 - .0016 * uCheer, rnd(id + k * 7.13)) * in_ * uNight; col += vec3(1., 1., 1.1) * fl * 14. * smoothstep(.14, .0, length(vec2(x, h - 1.0))); }
  col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT}
}`, {}, { side: T.DoubleSide });

/** The glass front of the boxes between the tiers: a lit room behind every pane. */
export const boxes = (u: Uniforms) => make(u, /* glsl */ `
void main() { float s = along(vP), w = 3.4, c = floor(s / w), x = fract(s / w), y = (vP.y - ${f(B.y0 + 0.5)}) / 2.1; vec3 n = normalize(vN), v = normalize(uEye - vP); float k = rnd(vec2(c, 5.)), on = mix(.25, 1., step(.25, k)) * (.35 + .65 * uNight);
  vec2 dir = vec2(dot(v, vec3(-n.z, 0., n.x)), v.y) / max(dot(v, n), .15); vec2 q = vec2(x * w, y * 2.1) - dir * 2.2; float wall = step(0., q.x) * step(q.x, w) , ceil_ = step(2.0, q.y), fl = step(q.y, .1); vec3 room = mix(vec3(.55, .33, .16), vec3(.34, .36, .40), step(.7, k)) * (.55 + .45 * wall) * (1. + .6 * ceil_) * (1. - .5 * fl); float lamp = smoothstep(.34, .0, length((q - vec2(w * .5, 1.75)) * vec2(.5, 1.6)));
  // people at the glass
  float who = 0.; for (int i = 0; i < 4; i++) { float r = rnd(vec2(c, 11. + float(i))); if (r > uCrowd * .95) continue; vec2 p = vec2(x * w - .5 - float(i) * .78 - r * .2, y * 2.1 - .1); who = max(who, max(smoothstep(.02, -.01, length((p - vec2(0., 1.42)) / vec2(.10, .13)) * .11 - .11), step(abs(p.x), .22 - .08 * smoothstep(1.1, 1.3, p.y)) * step(p.y, 1.28))); }
  vec3 col = room * on * .75 + vec3(1.6, 1.1, .6) * lamp * on; col = mix(col, vec3(.02, .022, .03) + room * .12 * on, who); float F_ = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.); col += mirror(reflect(-v, n), .05) * F_ * .8; float bar = smoothstep(.03, .02, min(x, 1. - x)) ; vec3 alb = vec3(.5); vec3 soft = vSoft * skyT() + vLamp * uLampK; col = mix(col, alb * soft, max(bar, step(y, .28) * 0. + step(.965, y)));
  col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }`);

const LED = /* glsl */ `
/** Little lights: dots when you are close, a plain picture from far off. */
vec3 leds(vec3 c, vec2 m, float pitch) { vec2 q = m / pitch; float w = max(fwidth(q.x), fwidth(q.y)); vec2 o = abs(fract(q) - .5); float dot_ = smoothstep(.46, .30, length(o)) * 1.9; return c * mix(dot_, 1., smoothstep(.25, .7, w)); }
vec3 NAVY_ = vec3(.010, .030, .14), GOLD_ = vec3(1.15, .62, .055), PAPER_ = vec3(1.05, 1.02, .96);
`;
/** The long thin screen round the whole ground, and the boards by the grass: words going by. */
export const ribbon = (u: Uniforms, board: boolean) => make(u, /* glsl */ `${LED}
void main() { float y0 = ${board ? ".06" : f(B.y0 + 2.7)}, H = ${board ? f(S.boards.h - 0.09) : ".8"}, y = (vP.y - y0) / H, s = along(vP) ${board ? "" : "- uTime * 2.6"}; ${board ? "if (abs(vP.z) > 50.) { s = -vP.x * sign(vP.z); s -= sign(s) * 5.2; } else s = vP.z * sign(vP.x);" : ""}
  float a = mix(0., 1., step(.5, fract(s / ${board ? "24.8" : "40."}))), B_ = ${board ? "6.2" : "20."}, c = floor(s / B_), x = s - (c + .5) * B_; float pick = mod(c, 3.), row = pick < .5 ? 0. : pick < 1.5 ? 1. : ${board ? "0." : "7."}; float gone = smoothstep(.0, .35, uHit) * step(uHit, 9.); if (gone > .5) row = ${f(WORDS.goal)};
  float hh = .74, ww = wide(row) * H * hh; float w_ = word(row, vec2(x / ww + .5, (y - .13) / hh)); bool warm = mod(c, 2.) > .5; vec3 bg = warm ? GOLD_ * .75 : NAVY_ * 1.4, fg = warm ? NAVY_ * .5 : PAPER_; if (gone > .5) { float k = step(.5, fract(uTime * 2. + c * .5)); bg = mix(NAVY_, GOLD_, k); fg = mix(PAPER_, NAVY_ * .4, k); } vec3 col = mix(bg, fg, w_);
  col = leds(col, vec2(s, vP.y), ${board ? ".022" : ".05"}) * (.42 + .30 * uMid) * step(.02, y) * step(y, .985) + vec3(.02) * (vSoft * skyT()); col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }`);

/** The big screen. uScreen: what is on, how long it has been on, and where the ball hit it. */
export const screen = (u: Uniforms) => make(u, /* glsl */ `${LED}
float ballPic(vec2 q, float r, out vec3 c) { float d = length(q) / r; c = vec3(0.); if (d > 1.) return 0.; vec3 n = vec3(q / r, sqrt(1. - d * d)); float a = uTime * 1.4, ca = cos(a), sa = sin(a); vec3 m = vec3(n.x, n.y * ca - n.z * sa, n.y * sa + n.z * ca); float best = -1., nx = -1.; const float g = 1.618034; vec3 P[6] = vec3[6](vec3(0., 1., g), vec3(0., -1., g), vec3(1., g, 0.), vec3(-1., g, 0.), vec3(g, 0., 1.), vec3(-g, 0., 1.)); for (int i = 0; i < 6; i++) { float k = abs(dot(m, normalize(P[i]))); if (k > best) { nx = best; best = k; } else nx = max(nx, k); } float pent = smoothstep(.925, .935, best), seam = smoothstep(.02, .0, best - nx) * (1. - pent); c = mix(vec3(.95), NAVY_ * .9, pent) * (1. - .55 * seam) * (.35 + .75 * clamp(dot(n, normalize(vec3(-.4, .7, .7))), 0., 1.)); return 1.; }
void main() { vec2 C = vec2(${f(S.screen.at[0])}, ${f(S.screen.at[1])}), H = vec2(${f(S.screen.w)}, ${f(S.screen.h)}); vec2 m = vP.xy - C; float px = .11; vec2 q = (floor(m / px) + .5) * px; float fw = fwidth(m.x) / px; q = mix(q, m, smoothstep(.5, 1.2, fw)); vec2 r = q / H; float w = uScreen.x, t = uScreen.y;
  vec3 col = mix(NAVY_ * .7, NAVY_ * 2.6, smoothstep(1.2, -.6, r.y + .3 * sin(r.x * 2. + uTime * .3))); float ray = smoothstep(.46, .54, abs(fract((q.x + q.y * .6) * .16 - uTime * .10) - .5) * 2. - .1); col += NAVY_ * 1.3 * ray * .5;
  if (w < .5) { float say = 1. - step(.97, uNight) /* dark for the last shot, whose dares are read in front of it */, e = mod(uTime, 9.), row = e < 5.2 ? 0. : 1.; float hh = row < .5 ? 2.9 : 2.02, ww = wide(row) * hh, a = smoothstep(0., .3, row < .5 ? e : e - 5.2); float k = word(row, vec2(q.x / ww + .5, (q.y - .5) / hh + .5) ); col = mix(col, PAPER_, k * a * say); float bar = step(abs(q.y + 2.9), .42) * step(abs(q.x), 8.2 * a); col = mix(col, GOLD_, bar * say); }
  else { // a hit: the ball coming right at you, then the word
    vec2 h = uScreen.zw; float big = w < 1.5 ? 1. : .8; vec2 c0 = mix(h, vec2(0., .9), smoothstep(.25, .9, t)); float R = mix(.5, 3.5, smoothstep(0., .5, t)) * big; col = mix(vec3(1.5, 1.3, 1.) , mix(GOLD_ * .9, GOLD_ * .35, clamp(length(r) * .8, 0., 1.)), smoothstep(0., .25, t)); float an = atan(q.y - c0.y, q.x - c0.x); col += GOLD_ * .5 * step(.5, fract(an * 2.546 + uTime * .25)) * smoothstep(0., .5, t); float ringd = abs(length(q - h) - t * 11.); col += PAPER_ * 1.5 * smoothstep(.7, 0., ringd) * exp(-t * 2.5);
    vec3 bc; if (ballPic(q - c0, R, bc) > .5) col = bc; float hh = w < 1.5 ? 2.9 : 3.4, ww = wide(w < 1.5 ? 3. : 2.) * hh, a = smoothstep(.55, .75, t), kk = 1. + .5 * (1. - a); vec2 wq = vec2(q.x / (ww * kk) + .5, (q.y + 3.3) / (hh * kk) + .5); float sh = word(w < 1.5 ? 3. : 2., wq + vec2(-.008, .05)), k = word(w < 1.5 ? 3. : 2., wq); col = mix(col, NAVY_ * .3, sh * a); col = mix(col, PAPER_ * 1.2, k * a); }
  col = leds(col, m, px) * (.55 + .30 * uMid); col += mirror(reflect(-normalize(uEye - vP), vec3(0., 0., 1.)), .4) * .02; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }`);

/** The pitch: cut in stripes, marked out, lit by the sun and by four long rows of floodlights. */
export function pitch(u: Uniforms, pics: Pics, /** the great round cover on the centre circle instead: a football, flat */ cover = false): T.Mesh {
  const SP = D.spot.r, m = new T.ShaderMaterial({ defines: cover ? { COVER: "" } : {}, uniforms: { ...u, tD: { value: pics.turf_d }, tNR: { value: pics.turf_nr } }, vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `${LIGHT}${FILM}${BUMP}${WORD} varying vec3 vP; uniform sampler2D tD, tNR;
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float boxl(vec2 p, vec2 h) { vec2 q = abs(p) - h; return abs(length(max(q, 0.)) + min(max(q.x, q.y), 0.)); }
float lines(vec2 g) { vec2 a = abs(g); float d = boxl(g, vec2(${f(P.x)}, ${f(P.z)})); d = min(d, max(a.y, a.x - ${f(P.x)})); d = min(d, abs(length(g) - ${f(SP)})); d = min(d, length(g) - .05); vec2 e = vec2(a.x, ${f(P.z)} - a.y); /* from the goal line in */ d = min(d, max(abs(boxl(e, vec2(20.16, 16.5))), -e.y)); d = min(d, max(boxl(e, vec2(9.16, 5.5)), -e.y)); d = min(d, length(e - vec2(0., 11.)) - .05); if (e.y > 16.5) d = min(d, abs(length(e - vec2(0., 11.)) - ${f(SP)})); if (a.x < ${f(P.x)} && e.y > 0.) d = min(d, abs(length(vec2(${f(P.x)} - a.x, e.y)) - 1.)); return d; }
vec3 football(vec2 q) { float R = length(q); vec2 e = q / (R * 1.10 + .02 * step(R, .001)) * sin(min(R, 1.) * 1.35); vec3 n = vec3(e.x, e.y, 0.); n.z = sqrt(max(0., 1. - dot(e, e))); vec3 m = vec3(n.x, n.y * .851 + n.z * .526, n.z * .851 - n.y * .526), P[6] = vec3[6](vec3(0., .526, .851), vec3(0., -.526, .851), vec3(.526, .851, 0.), vec3(-.526, .851, 0.), vec3(.851, 0., .526), vec3(-.851, 0., .526)); float best = -1., nx = -1.;
  for (int i = 0; i < 6; i++) { float k = abs(dot(m, P[i])); if (k > best) { nx = best; best = k; } else nx = max(nx, k); } float pent = -1., line = 1., uu = sqrt(max(0., 1. / (best * best) - 1.)), fb = 1.6 * length(fwidth(q));
  for (int i = 0; i < 6; i++) { float k = dot(m, P[i]); if (abs(k) < best - .00001) continue; for (int j = 0; j < 6; j++) { if (j == i) continue; vec3 o = P[j] * sign(dot(P[i], P[j])) * sign(k); float a = (dot(m, o) - best * .447) / (.894 * best); pent = max(pent, -a); if (a > 0.) line = min(line, sqrt(max(0., uu * uu - a * a))); } } // five straight sides, and the seams that run from one patch to the next
  pent = smoothstep(.296 + fb, .296 - fb, pent); float seam = smoothstep(.011 + fb, .011 - fb * .5, line) * (1. - pent) * .8, rim = smoothstep(.925, .935, R); vec3 c = mix(vec3(.74, .75, .76), vec3(.020, .045, .16), max(pent, seam)); return mix(mix(c, vec3(.74, .75, .76), smoothstep(.875, .88, R)), vec3(.74, .42, .04), rim); }
void main() { vec2 g = vP.xz; vec3 v = normalize(uEye - vP); float d = distance(uEye, vP), near = smoothstep(26., 5., d); bool in_ = abs(g.x) < ${f(P.x + 2)} && abs(g.y) < ${f(P.z + 2.2)};
  vec3 p1 = texture2D(tD, g * .36).rgb, p2 = texture2D(tD, g * .083 + .3).rgb, mean = vec3(.082, .165, .040); vec3 alb = mix(mean * (.72 + .28 * luma(p2) / .125), p1, near * .85);
  float st = sin(g.y * 3.14159 / 5.25), w = fwidth(st) + .03, band = smoothstep(-w, w, st), ta = sin(g.x * 3.14159 / 5.67), lean = mix(-1., 1., band); // the grass lies away from the mower: light one way, dark the other
  float see = dot(normalize(v.xz + 1e-4), vec2(0., 1.)); float str = in_ ? lean * (.15 + .13 * see * (1. - v.y)) + .05 * sign(ta) : -.10; alb *= 1. + str; alb = mix(alb, alb * vec3(1.12, 1.02, .75), .35 * smoothstep(.45, .8, luma(texture2D(tD, g * .019).rgb) / .2));
  float ln = lines(g), lw = .06, fw = fwidth(ln) * .8 + .004; float L_ = smoothstep(lw + fw, lw - fw, ln) * min(1., .12 / (fw * 1.2)) * (.86 + .14 * luma(p1) / .12); alb = mix(alb, vec3(.72, .74, .68), L_ * .93); float worn = smoothstep(3.4, .4, length(vec2(g.x * .62, abs(g.y) - 51.))) * .45; alb = mix(alb, vec3(.17, .14, .06), worn * (1. - L_));
  vec3 n = vec3(0., 1., 0.), nr = texture2D(tNR, g * .36).rgb;
  #ifdef COVER
    alb = football(vec2(g.x, -g.y) / ${f(SP)}); lean = 0.; near = 0.; n = normalize(vec3(.035 * sin(g.x * 1.7 + g.y * .6) * sin(g.y * .9), 1., .035 * sin(g.y * 1.5 - g.x * .8)));
  #endif
  if (near > .01) n = bump(n, vP, g * .36, (nr.xy * 2. - 1.) * .9 * near);
  vec3 soft = allRound(vec3(0., 1., 0.)) * softGround(g) / uMid; float sky_ = ballSky(vP, vec3(0., 1., 0.)) * under(vP) * feet(g), sun = sunAt(vP) * toySun(vP, vec3(0., 1., 0.)) * ballSun(vP);
  // the ball's four shadows under the lights
  vec3 fl = vec3(0.); for (int i = 0; i < 4; i++) { vec3 q = flood(i, vP) - vP; float r = length(q); vec3 l = q / r; vec3 c = uBall.xyz - vP; float t = dot(c, l), k = 1.; if (t > 0. && uBall.w > 0.) { float ww = .02 + t * .10; k = 1. - .9 * (1. - smoothstep(uBall.w - ww, uBall.w + ww, length(c - l * t))) * min(1., uBall.w / (ww * .8)); } fl += vec3(1., .96, .90) * (.10 + .90 * l.y * max(dot(n, l), 0.) / max(l.y, .2)) / r * (i < 2 ? 1. : .72) * k; } fl *= 17.5 * uLampK * feet(g);
  vec3 col = alb * (soft * sky_ + fl + uSunK * sun * (max(dot(n, uSunDir), 0.) * .85 + .22 * uSunDir.y)); float F_ = pow(1. - max(v.y, 0.), 4.); col += (soft * .05 + fl * .035 + uSunK * sun * .05 * max(dot(normalize(v.xz), -normalize(uSunDir.xz)), 0.)) * F_ * (1. + lean * .4);
  col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }` }); m.toneMapped = false;
  const q = cover ? new T.CircleGeometry(SP, 96).rotateX(-Math.PI / 2).translate(0, D.spot.h + 0.01, 0) : new T.PlaneGeometry(F.x * 2 - 0.1, F.z * 2 - 0.1, 8, 12).rotateX(-Math.PI / 2), o = new T.Mesh(q, m); o.frustumCulled = false; return o;
}

/** The top of the roof: ribbed metal sheets, wet with the last of the light, and lit along its edge by what is going on below. */
export const roof = (u: Uniforms) => make(u, /* glsl */ `
void main() { vec3 n = normalize(vN), v = normalize(uEye - vP); float s = along(vP), d = backOf(vP.xz) - ${f(S.roof.d0)}; bool top = n.y > .5; vec3 alb = vTint; float fade = smoothstep(60., 8., distance(uEye, vP)), sheet = rnd(vec2(floor(s / 4.), floor((d + .0) / 6.)));
  if (top) { float r = fract(s / .5), rib = smoothstep(.06, .02, abs(r - .5) - .05), lip = smoothstep(.03, .0, abs(fract(d / 6.) - .02) * 6. - .02); alb = vec3(.30, .32, .36) * (.94 + .10 * sheet) * 1.; n = normalize(n + vec3(-(r > .5 ? 1. : -1.) * rib * .5 * fade * step(.02, abs(r - .5)), 0., 0.)); alb *= 1. - .35 * lip * fade; alb = mix(alb, vec3(.62, .36, .04), smoothstep(.02, .0, abs(d - 1.35) - .07)); }
  vec3 soft = top ? allRound(vec3(0., 1., 0.)) * .8 + vec3(.05, .07, .12) * uNight : max(vSoft, vec3(.02)) * skyT() + vLamp * uLampK; float feet_ = top ? under(vP) * ballSky(vP, vec3(0., 1., 0.)) : 1.; soft *= feet_; if (top) soft += uLampK * vec3(1., .95, .86) * .34 * exp(-max(d, 0.) * .55) * feet_;
  float sun = sunAt(vP) * ballSun(vP); vec3 col = alb * (soft + uSunK * sun * max(dot(n, uSunDir), 0.)); float F_ = .04 + .5 * pow(1. - max(dot(n, v), 0.), 4.); col += (top ? mirror(reflect(-v, n), .35) * uSkyT * .9 : soft * .3) * F_ * .5; col = air(col, vP); float soft01 = blurOf(vP), alpha = 1.; ${OUT} }`);
