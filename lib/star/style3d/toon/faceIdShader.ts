/**
 * WHAT LIES ON A PAINTED FACE (26 Dec 2026, RUL-3D-017): GLSL pieces the Style A body shader (shader.ts) compiles in for a
 * person seen up close (`#define TOON_FACEID`, set by faceIdApply.ts). The face itself is the head file's own painting:
 * its eyes, brows, nose and mouth are never drawn, moved or covered. On top of it go only the things that make one man
 * differ from the next: the brows' colour and weight, stubble, a sewn-on beard's hair (beardShell.ts), grey at the temples, a
 * bald scalp of even skin, and an older man's soft lines. Everyone else's shader is as before.
 */

/** The upright line a beard is measured round: this far behind the front of his ear (beardShell.ts). */
export const BEARD_AXIS = 0.024;

/** Uniforms and helpers (after TOON_HEAD). */
export const FI_HEAD = /* glsl */ `
#ifdef TOON_FACEID
uniform vec4 uFiLm1;   // the face's middle x, each eye's distance from it, eye y, brow y
uniform vec4 uFiLm2;   // nose tip y, nose tip z, mouth line y, chin y
uniform vec4 uFiLm3;   // mouth half width (the head's own), the head's middle z, the file has a painted beard (0/1), detail (1 full … 0 none)
uniform vec4 uFiEye;   // half width, up, low, tilt
uniform vec4 uFiEye2;  // gap, dy, iris radius, crease
uniform vec4 uFiEye3;  // hood, socket, lash, under-eye
uniform vec4 uFiEye4;  // how round the opening is (0 flat-topped … 1 round), the inner corner dropped (0..1), a woman's lash flick (0..1), the mouth's smile at rest (-1..1)
uniform vec4 uFiBrowA; // height, thickness, arch, tilt
uniform vec4 uFiBrowB; // length, gap, taper, peak
uniform vec4 uFiMouth; // half width, upper lip, lower lip, lip tone
uniform float uFiGrey;
uniform float uFiFringe; // how far out his bare forehead is under a modelled fringe (0: no fringe): what stands off it is hair
uniform float uFiSoft; // 0 … 1 a dark-skinned woman: her lips in her own colour
uniform vec4 uFiMarks; // freckles, age, blush, mole (0/1)
uniform vec4 uFiBrL;   // the middle line of this head's painted brows: height at 44 mm out, slope, curve, twist (x 0: draw none, keep the painted ones)
uniform vec3 uFiBrS;   // the skin round this file's painted brows, against its own average
uniform vec4 uFiBrM;   // his own brows drawn on that line: half thickness (m), soft edge, arch, outer end up
uniform vec4 uFiBrN;   // … higher (m), how far out (scale), how solid, grey hairs in them
uniform vec2 uFiBrR;   // … at rest: how much of the painted frown he keeps, the inner ends up (m)
uniform vec4 uFiMole;  // mole x, mole y, mouth dy, brow density
uniform vec4 uFiBeard; // cheeks, chin, moustache, density
uniform vec4 uFiBeard2; // cheek line, strap, soul patch, length
uniform vec4 uFiBeard3; // the line the beard is measured round (z), the real chin's y, the sewn-on beard's length (0 none), -
uniform vec4 uFiHair;  // a man's hair: how far it has grown out (0 fresh … 1 twenty-odd weeks; -1: not a man's head, the file's mask as it is), how coily, -, -
uniform vec3 uFiIris, uFiLip, uFiBrowC;
uniform vec4 uFiExA;   // upper lid (1 open), lower lid up, gaze x, gaze y
uniform vec4 uFiExB;   // brows up, sad, angry, one brow up
uniform vec4 uFiExC;   // smile, open, wide, smirk
uniform vec4 uFiExD;   // teeth, press, tear, blink
#ifdef TOON_BEARD
varying vec2 vBeard;   // the beard sewn on (beardShell.ts): 100 + how far inside the patch's rim (mm; the body itself: 0), how solid
#endif
float fiHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fiNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fiHash(i), fiHash(i + vec2(1.0, 0.0)), f.x), mix(fiHash(i + vec2(0.0, 1.0)), fiHash(i + vec2(1.0, 1.0)), f.x), f.y); }
/* a painted shade on skin is warmer than the skin, never grey (Marv's jaw, 25 Dec 2026) */
vec3 fiWarm(float k) { return pow(vec3(max(k, 0.02)), vec3(0.72, 1.06, 1.16)); }
float fiBell(float d, float s) { return exp(-(d * d) / (s * s)); }
#endif
`;

/** Before the skin is painted: where things are on this head, and a bald scalp. Edits hairM, skin. */
export const FI_CANVAS = /* glsl */ `
  float fiX = r.x - uFiLm1.x, fiAx = abs(fiX);
  float fiEyeY = uFiLm1.z, fiBrowY = uFiLm1.w, fiNoseY = uFiLm2.x, fiNoseZ = uFiLm2.y, fiChinY = uFiLm2.w, fiZc = uFiLm3.y - 0.02;
  float fiMouthY = uFiLm2.z;
  float fiAA = max(max(fwidth(r.x), fwidth(r.y)) * 0.75, 0.00004);
  // fine detail fades as the face gets small on screen (and with the quality asked for)
  float fiDet = uFiLm3.w * (1.0 - smoothstep(0.0004, 0.0011, fiAA));
  float fiFront = head * smoothstep(fiZc, fiZc + 0.03, r.z);
  float fiEarF = uFiBeard3.x + ${BEARD_AXIS.toFixed(3)};
  float fiTa = atan(fiAx, r.z - uFiBeard3.x);
  // ── his brows: the painting's own, in his own colour; a finer one loses its painted edge to the skin ──
  float fiBrow = head * mk.b * smoothstep(fiEyeY + 0.004, fiEyeY + 0.01, r.y) * (1.0 - smoothstep(fiBrowY + 0.018, fiBrowY + 0.024, r.y)) * (1.0 - smoothstep(0.07, 0.078, fiAx)) * smoothstep(fiNoseZ - 0.09, fiNoseZ - 0.08, r.z);
  // (their edge is the painting's own, finer than the map beside it: what is painted darker than skin, where the map says brow)
  if (fiBrow > 0.0) {
    float bl = dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    float zone = head * smoothstep(fiEyeY + 0.006, fiEyeY + 0.01, r.y) * (1.0 - smoothstep(fiBrowY + 0.016, fiBrowY + 0.02, r.y)) * (1.0 - smoothstep(0.076, 0.084, fiAx)) * step(fiNoseZ - 0.09, r.z);
    hairM = mix(hairM, smoothstep(0.1, 0.3, mk.b) * (1.0 - smoothstep(0.42, 0.66, bl)), zone);
    fiBrow = max(fiBrow, zone * hairM);
  }
  // ── HIS OWN BROWS (28 Dec 2026: "brows are thick black slabs on nearly everybody"): the painted ones come off into his skin and
  // finer, softer ones are drawn on the same line, each man's in his own shape (people/faces.ts) ──
  float fiBrD = 0.0;
  // (the Crop's file has bits of hair painted in the bowl of his ear)
  if (uFiLm3.z == 2.0) {
    float ez = (1.0 - smoothstep(0.75, 1.0, length(vec2((r.z - uFiBeard3.x - 0.004) / 0.026, (r.y - fiEyeY + 0.012) / 0.036)))) * smoothstep(0.078, 0.082, fiAx) * head;
    c = mix(c, max(c, uSkinAvg * 0.72), ez); skin = max(skin, ez); hairM *= 1.0 - ez; mk.b *= 1.0 - ez;
  }
  if (uFiBrL.x > 0.0 && fiAx < (uFiLm3.z == 1.0 ? 0.112 : 0.095) && r.z > fiNoseZ - (uFiLm3.z == 1.0 ? 0.125 : 0.1) && head > 0.0) {
    float bu = (fiAx - 0.044) / 0.028, by0 = uFiBrL.x + bu * (uFiBrL.y + bu * (uFiBrL.z + bu * uFiBrL.w)), bd = r.y - by0;
    float bl0 = dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    float off_ = smoothstep(-0.0145, -0.0115, bd) * (1.0 - smoothstep(0.0125, 0.0155, bd)) * (1.0 - (uFiLm3.z == 1.0 ? smoothstep(0.1, 0.107, fiAx) : smoothstep(0.079, 0.086, fiAx))) * smoothstep(0.006, 0.01, fiAx) * smoothstep(fiEyeY + 0.0095, fiEyeY + 0.0125, r.y);
    off_ *= max(smoothstep(0.02, 0.12, mk.b), 1.0 - smoothstep(0.8, 0.97, bl0));
    c = mix(c, uSkinAvg * uFiBrS, off_); hairM *= 1.0 - off_; skin = mix(skin, 1.0, off_); mk.b *= 1.0 - off_; fiBrow *= 1.0 - off_;
    // his: from beside the nose, thickest a third of the way out, down to a fine end
    float t = (fiAx - 0.0165) / (0.0585 * uFiBrN.y), yb = mix(uFiBrL.x + 0.0012 - 0.0030 * bu * bu, by0, uFiBrR.x) + uFiBrR.y * (1.0 - smoothstep(0.0, 0.5, t)) + uFiBrN.x + uFiBrM.z * (1.0 - 4.0 * (t - 0.55) * (t - 0.55)) + uFiBrM.w * (t - 0.4) * 1.6;
    float w = uFiBrM.x * mix(1.0, 0.3, smoothstep(0.35, 1.0, t)) * mix(0.72, 1.0, smoothstep(0.0, 0.22, t));
    // the hairs: a broken edge, up and out at the nose, lying along it further on; gone when he is small on the screen
    float hs = fiNoise(vec2((fiAx * 1.0 - (r.y - yb) * mix(0.5, 1.6, clamp(t, 0.0, 1.0))) / 0.0011, (r.y - yb) / 0.0052 + 7.0)) - 0.5;
    float e = abs(r.y - yb) / max(w, 1e-4) + hs * 0.55 * fiDet, sf = 0.12 + 0.45 * uFiBrM.y;
    float aa = min(fiAA / max(w, 1e-4), 0.8);
    fiBrD = (1.0 - smoothstep(1.0 - sf - aa, 1.0 + 0.5 * sf + aa, e)) * smoothstep(-0.05, 0.1 + 0.08 * uFiBrM.y, t + 0.05 * hs) * (1.0 - smoothstep(0.93, 1.04, t + 0.05 * hs)) * uFiBrN.z * (1.0 - 0.28 * fiDet * smoothstep(0.1, 0.45, hs)) * smoothstep(0.02, 0.2, vRestN.z);
  }
  float fiThin = 0.0;
  if (uFiBrowA.y < 1.0 && fiBrow > 0.0) {
    float body = textureLod(uMask, vMapUv, 1.7).b;   // (one fixed blur: far off, the finer brow broke up)
    fiThin = fiBrow * (1.0 - smoothstep(0.42, 0.62, body + 0.42 * uFiBrowA.y)) ;
    hairM *= 1.0 - smoothstep(0.0, 0.3, fiThin);
  }
  // ── a bald or shaved head: the whole scalp is skin like his face, with a breath of shade where hair would grow ──
  float fiHer = step(1.5, uHairCut.x);                     // (under a woman's modelled hair)
  float fiBald = step(0.85, uHairCut.x) * head * smoothstep(fiBrowY + 0.022, fiBrowY + 0.03, r.y + 0.05 * smoothstep(mix(0.62, 1.0, fiHer), mix(0.8, 1.12, fiHer), fiTa) + 0.016 * fiHer * smoothstep(0.74, 0.88, fiTa));
  fiBald = max(fiBald, step(0.85, uHairCut.x) * step(mix(0.004, 0.2, fiHer), mk.b) * smoothstep(1.0, 1.15, fiTa) * smoothstep(uKit2.x + 0.006, uKit2.x + 0.02, r.y));
  // (a painted lock left on her temple, and her lashes: they took her hair's colour, blue on a grey-haired woman)
  fiBald = max(fiBald, fiHer * head * smoothstep(0.62, 0.7, fiTa) * smoothstep(fiBrowY + 0.012, fiBrowY + 0.018, r.y));
  hairM *= 1.0 - fiHer * head * (1.0 - smoothstep(fiEyeY + 0.013, fiEyeY + 0.018, r.y)) * (1.0 - smoothstep(0.072, 0.08, fiAx)) * smoothstep(fiNoseZ - 0.12, fiNoseZ - 0.1, r.z);
  fiBald *= 1.0 - fiBrow;
  hairM *= 1.0 - fiBald;
  float fiCrown = 0.0;
  if (fiBald > 0.0) {
    float line = fiBrowY + 0.058 + 0.016 * smoothstep(0.25, 0.6, fiTa) - 0.05 * smoothstep(0.75, 1.25, fiTa) - 0.05 * smoothstep(1.4, 2.2, fiTa);
    fiCrown = smoothstep(line - 0.02, line + 0.03, r.y);
    // thinning on top (uFiHair.z): the short hair round the sides that the modelled ring at the back grows out of, down to a sideburn
    if (uFiHair.z > 0.0) {
      float ed_ = length(vec2((r.z - (fiEarF - 0.022)) / 0.031, (r.y - (fiEyeY - 0.014)) / 0.043));
      float ring = smoothstep(0.03, -0.012, r.z - fiEarF + 0.022 * (fiNoise(vec2(r.z / 0.005, r.y / 0.0016)) - 0.5)) * (1.0 - smoothstep(fiBrowY + 0.022, fiBrowY + 0.058, r.y - 0.03 * smoothstep(1.35, 1.9, fiTa))) * smoothstep(fiEyeY - 0.03, fiEyeY + 0.004, r.y + 0.05 * smoothstep(1.7, 2.1, fiTa)) * smoothstep(0.95, 1.15, ed_);
      hairM = max(hairM, ring * uFiHair.z * (0.94 + 0.6 * (fiNoise(vec2(fiTa / 0.013, r.y / 0.011)) - 0.5) - 0.3 * smoothstep(0.0, -0.02, r.y - fiEyeY - 0.004)));
      hairM = clamp(hairM, 0.0, 1.0); fiBald *= 1.0 - hairM;
    }
  }
  // (what stops being hair is even skin of his tone: its own paint is hair)
  float fiCan = clamp(max(smoothstep(0.0, 0.3, fiThin), fiBald), 0.0, 1.0);
  vec3 fiSkinC = uSkinTone * mix(vec3(1.0), vec3(0.95, 0.945, 0.95), fiBald * fiCrown);
  skin = max(skin, fiCan);
`;

/** How grey the hair colour uHairK is, 0..1: little colour in it, and not dark. Grey hair in low, warm light read as blond (25 Dec 2026),
 *  so the light's own colour is mostly taken off it after lighting (shader.ts tnGrey, hair.ts). */
export const GREY_K = "((1.0 - smoothstep(0.12, 0.34, 1.0 - min(uHairK.r, min(uHairK.g, uHairK.b)) / max(max(uHairK.r, max(uHairK.g, uHairK.b)), 1e-4))) * smoothstep(0.05, 0.12, dot(uHairK, vec3(0.2126, 0.7152, 0.0722))))";

/** How far round the face may be drawn, by the way the skin looks (its own z: 1 forwards, -1 backwards): none … all. */
export const FACE_PAINT_BACK = [-0.55, -0.15] as const;

/** Over the painted face, before it moves (shader.ts TOON_FACE): grey, an older man's lines, stubble, the sewn-on beard. */
export const FI_DRAW = /* glsl */ `
#ifdef TOON_BEARD
  if (vBeard.x > 50.0) fiFront = 1.0; else
#endif
  fiFront *= smoothstep(${FACE_PAINT_BACK[0].toFixed(2)}, ${FACE_PAINT_BACK[1].toFixed(2)}, vRestN.z);
  // HIS LIPS ARE NOT SKIN (28 Dec 2026; Harry: lips the same colour as the face). They are painted pinker than the cheek on every
  // head, but the mask calls them skin, and the even skin tone took that pink off. Where the painting itself is pinker than its
  // own skin, by the mouth, the colour goes back, on his own tone: nothing is drawn, the shape is the painting's.
  {
    float lq = length(vec2(fiX / (max(uFiLm3.x, uFiMouth.x) * 1.12), (r.y - fiMouthY) / (r.y > fiMouthY ? 0.0095 : 0.0125)));
    vec3 lh = (c / max(c.g, 1e-4)) / (uSkinAvg / max(uSkinAvg.g, 1e-4)) - 1.0;
    float lipK = fiFront * (1.0 - smoothstep(0.8, 1.05, lq)) * smoothstep(0.06, 0.3, max(lh.r, lh.b * 0.8)) * smoothstep(0.06, 0.2, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4)) * (1.0 - smoothstep(0.2, 0.6, hairM));
    col = mix(col, col * vec3(1.02, 0.66, 0.7) + vec3(0.012, 0.0, 0.003), lipK * uFiMouth.w);
    // (a dark-skinned woman: her file's lips are a light woman's pink, patchy red with a pale rim on her: a lip colour of her own)
    if (uFiSoft > 0.0) {
      float lw = fiFront * (1.0 - smoothstep(1.02, 1.2, lq)) * smoothstep(0.02, 0.1, max(lh.r, lh.b * 0.8));
      float sh = clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4), 0.12, 0.8);
      col = mix(col, uFiLip * (0.35 + 0.85 * sh), lw * uFiSoft);
    }
  }
  // grey comes at the temples first, in single hairs
  if (uFiGrey > 0.01 && r.y > fiEyeY - 0.03) {
    float tg_ = uFiGrey * hairM * smoothstep(0.5, 0.8, fiTa) * (1.0 - smoothstep(fiBrowY + 0.03, fiBrowY + 0.085, r.y)) * (1.0 - smoothstep(0.0, 0.05, uFiBeard3.x - r.z));
    col = mix(col, vec3(0.27, 0.262, 0.255), tg_ * (0.42 + 0.3 * (fiNoise(vec2((r.z + 0.4 * r.y) / 0.0016, r.y / 0.009)) - 0.5) * fiDet));
  }
  if (fiFront > 0.01 && r.y > fiChinY - 0.07) {
    float fiSk = (1.0 - smoothstep(0.3, 0.7, hairM)) * fiFront;
    float fiMw0 = uFiMouth.x;
    float fiLipBot = fiMouthY - uFiMouth.z;
    if (uFiMarks.y > 0.01) {
      // age, in the painting's own hand: broad soft shades, no thin lines but the forehead's
      float ty = clamp((fiNoseY + 0.002 - r.y) / (fiNoseY + 0.002 - (fiMouthY - 0.004)), 0.0, 1.0);
      float fxl = mix(0.023, fiMw0 + 0.009, ty);
      // (soft both ways and let go before the mouth: a hard outer edge drew a box round the lips of every man past forty five)
      float fold = fiBell(fiAx - fxl, 0.0042) * smoothstep(0.0, 0.3, ty) * (1.0 - smoothstep(0.45, 0.85, ty));
      float deep = clamp((uFiMarks.y - 0.6) / 0.6, 0.0, 1.0);
      col *= fiWarm(1.0 - (0.15 * min(uFiMarks.y, 1.0) + 0.12 * deep) * fold * fiSk);
      // (past fifty: a short soft line down from the mouth's corner)
      float mari = fiBell(fiAx - fiMw0 - 0.004 - 0.1 * (fiMouthY - r.y), 0.0032) * (1.0 - smoothstep(fiMouthY - 0.005, fiMouthY + 0.001, r.y)) * smoothstep(fiMouthY - 0.02, fiMouthY - 0.008, r.y);
      col *= fiWarm(1.0 - 0.1 * mari * deep * fiSk);
      float bag = fiBell(fiAx - uFiLm1.y, uFiEye.x * 0.8) * fiBell(r.y - (fiEyeY - uFiEye.z - 0.0062), 0.003);
      col *= fiWarm(1.0 - (0.24 + 0.1 * clamp((uFiMarks.y - 0.6) / 0.6, 0.0, 1.0)) * bag * uFiMarks.y * fiSk);
      vec2 cf = vec2(abs(fiX) - uFiLm1.y - uFiEye.x * 1.12, r.y - fiEyeY);
      float cl_ = length(cf), ca = atan(cf.y, max(cf.x, 1e-4)), cw = abs(fract(ca / 0.42 + 0.5) - 0.5) * 0.42 * cl_;
      float crow = (1.0 - smoothstep(0.0003, 0.0012, cw)) * step(abs(ca), 0.72) * step(0.0, cf.x) * smoothstep(0.003, 0.006, cl_) * (1.0 - smoothstep(0.009, 0.014, cl_));
      col *= fiWarm(1.0 - 0.4 * crow * smoothstep(0.1, 0.6, uFiMarks.y) * fiSk * max(fiDet, 0.4));
      float fh = 0.0;
      for (int k = 0; k < 2; k++) {
        float fy = fiBrowY + 0.028 + float(k) * 0.012 - 0.004 * (fiX / 0.05) * (fiX / 0.05);
        fh = max(fh, (1.0 - smoothstep(0.0004, 0.0022, abs(r.y - fy))) * (1.0 - smoothstep(0.026, 0.044, fiAx)));
      }
      col *= fiWarm(1.0 - 0.26 * fh * smoothstep(0.3, 0.9, uFiMarks.y) * fiSk * (0.5 + 0.5 * fiDet));
    }
    // how far round the face: 0 the middle … 1 the front of his ear (each head's own: beardShell.ts BEARD_FIT)
    float bw = atan(fiAx, max(r.z - uFiBeard3.x, 1e-4)) / 1.2915;
    vec2 hp = vec2(bw * 0.13, r.y);                            // metres round the face, metres up
    float fiChin2 = uFiBeard3.y;
    // ── painted facial hair: stubble (and any beard on a body with no patch), one soft shape that follows the jaw ──
    if (uFiBeard.x + uFiBeard.y + uFiBeard.z > 0.0) {
      float len = uFiBeard2.w, dens = uFiBeard.w;
      float full = smoothstep(0.08, 0.45, len);                // 0 stubble … 1 a beard
      // its edge wanders in soft tufts (more on a longer beard); stubble has no edge to wander
      float ed = (fiNoise(hp / 0.0055) - 0.5) * mix(0.0015, 0.0055, full) + (fiNoise(hp / 0.014 + 3.0) - 0.5) * mix(0.002, 0.008, full);
      float mwb = fiMw0 + 0.0085;                              // a moustache and a goatee reach a little past the mouth's corners
      float eG = mix(0.014, 0.0055, full);                      // how soft an edge is: stubble fades, a beard has an edge
      float offNeck = smoothstep(fiNoseZ - 0.1, fiNoseZ - 0.075, r.z + (fiAx * fiAx) * 9.0);    // the neck's front is well behind the chin
      // the cheeks and jaw: under a cheek line that runs from the sideburn, dips, and meets the moustache's end (beardShell.ts cheekLine)
      float yCheek = mix(fiMouthY + 0.002, fiMouthY + 0.026, uFiBeard2.x) - 0.016 * uFiBeard2.y;    // (a chin strap: a low line, hugging the jaw)
      float yTop = mix(yCheek, fiEyeY + 0.002, pow(smoothstep(0.28, 0.9, bw), 1.7)) - 0.006 * sin(3.1416 * smoothstep(0.22, 0.84, bw));
      float yJaw = mix(fiChin2 + 0.002, fiMouthY + 0.014, smoothstep(0.374, 0.9, bw));
      yTop -= 0.012 * uFiBeard2.y * sin(3.1416 * smoothstep(0.18, 0.84, bw));
      float under = smoothstep(yJaw - 0.028, yJaw - 0.013, r.y) * offNeck;      // it ends under the jaw, never on the neck
      // (the cheek's upper edge is feathered: the hair thins out up the cheek over a centimetre or two)
      float feather = mix(0.026, 0.019, full);
      float cheek = (1.0 - smoothstep(yTop - feather, yTop + 0.003, r.y + ed)) * smoothstep(0.06, 0.15, bw) * (1.0 - smoothstep(0.9, 1.0, bw)) * under;
      // round the mouth: one shield-shaped piece (wide at the mouth, narrower to the chin, its top under the nose
      // and drooping to the corners), of which a style wears the moustache, the chin, or both joined at the sides
      float tG = (r.y - fiChin2) / max(fiMouthY - fiChin2, 0.01);
      float wG = mwb * (1.0 - 0.5 * pow(clamp(1.0 - tG, 0.0, 1.3), 1.5)) - 0.003 * (1.0 - uFiBeard.x);
      float inG = 1.0 - smoothstep(wG - eG, wG + eG, fiAx + ed);
      float topM = fiNoseY - 0.0165 - 0.0075 * pow(min(fiAx / mwb, 1.2), 2.0) - 0.003 * fiBell(fiX, 0.003) * full;
      float botM = fiMouthY - 0.005 * smoothstep(fiMw0 * 0.75, mwb, fiAx);
      float mo = inG * (1.0 - smoothstep(topM - eG, topM + eG * 0.4, r.y + ed * 0.4)) * smoothstep(botM - 0.002, botM + 0.002, r.y);
      // (under the lower lip the skin is bare unless he wears a patch there; stubble covers it)
      float soulK = max(uFiBeard2.z, 1.0 - full);
      float kuB = sqrt(max(0.0, 1.0 - (fiAx / fiMw0) * (fiAx / fiMw0)));
      float chinTop = fiMouthY - (uFiMouth.z * 0.8 * pow(kuB, 0.8) + mix(0.007 * kuB * kuB, 0.0, soulK)) + 0.003 * soulK;    // it comes up to the lower lip's own edge
      float chin = inG * (1.0 - smoothstep(chinTop - eG, chinTop + eG * 0.4, r.y + ed * 0.4)) * under;
      float join = inG * smoothstep(fiMw0 - 0.003, fiMw0 + 0.003, fiAx) * (1.0 - smoothstep(botM - 0.001, botM + 0.003, r.y)) * under;
      float D = max(max(cheek * uFiBeard.x, chin * uFiBeard.y), max(mo * uFiBeard.z, join * min(uFiBeard.y, uFiBeard.z)));
      // stubble has no gap at the mouth's corners and no straight top on the chin: it runs round into the moustache
      D = max(D, (1.0 - full) * 0.62 * min(uFiBeard.y, uFiBeard.z) * fiBell(fiAx - fiMw0 - 0.004, 0.012) * fiBell(r.y - fiMouthY - 0.002, 0.013));
      // stubble is one shadow, never pieces: from under the nose out past the mouth's corners and up to the sideburn, fading all the way
      if (full < 0.99) {
        float yS = mix(mix(topM, fiMouthY + 0.012, smoothstep(0.35, 1.5, fiAx / mwb)), yTop + 0.004, smoothstep(0.3, 0.7, bw));
        float lipIn = (1.0 - smoothstep(0.8, 1.05, fiAx / fiMw0)) * smoothstep(chinTop - 0.003, chinTop + 0.001, r.y) * (1.0 - smoothstep(botM + 0.003, botM + 0.006, r.y));
        float one = (1.0 - smoothstep(yS - mix(0.012, 0.03, smoothstep(0.5, 1.6, fiAx / mwb)), yS + 0.003, r.y)) * (1.0 - smoothstep(0.88, 1.0, bw)) * smoothstep(yJaw - 0.03, yJaw - 0.008, r.y) * offNeck * (1.0 - lipIn);
        D = mix(mix(D, one * max(uFiBeard.y, uFiBeard.z), min(uFiBeard.y, uFiBeard.z) * smoothstep(0.0, 0.3, uFiBeard.x)), D, full);
      }
      if (D > 0.003) {
        // stubble is a shadow in the skin, strongest on the chin and jaw, fading up the cheek; fine hairs close up,
        // one even soft tint from far. (A painted beard: shaded as the toon hair is.)
        float strokes = fiNoise(vec2(hp.x / 0.0009 + r.y * 110.0, hp.y / 0.0045)) - 0.5;
        float hairy = strokes * fiDet;
        float Dh = clamp(D + hairy * 0.9 * D * (1.0 - D) * 2.0, 0.0, 1.0);
        float halo = smoothstep(0.03, 0.5, D), core = smoothstep(0.42, 0.9, Dh);
        float aStub = 0.62 * dens * (0.45 * D + 0.3 * halo * D + 0.13 * smoothstep(0.5, 1.0, D)) * (1.0 + 0.45 * hairy);     // (as soft as its own edge: a halo round it made a box over the lip)
        float aFull = dens * (0.26 * halo + 0.72 * core);
        // (a boy's first few: single hairs, never a shadow)
        aStub *= mix(1.0, 1.6 * smoothstep(0.22, 0.42, strokes) * fiDet, 1.0 - smoothstep(0.3, 0.46, dens));
        float alpha = mix(aStub, aFull, full);
        vec3 fn = normalize(vRestN);
        float lit = smoothstep(0.3, 0.52, dot(fn, normalize(vec3(0.3, 0.72, 0.62))));
        float underK = smoothstep(0.05, 0.6, -fn.y);
        float lipSh = fiBell(fiX, fiMw0 * 0.9) * fiBell(r.y - (fiLipBot - 0.007), 0.006);
        float up = clamp((r.y - (yJaw - 0.01)) / max(yTop - yJaw + 0.01, 0.02), 0.0, 1.0);     // 0 along the jaw … 1 at the cheek line
        float vol = 0.86 + 0.3 * lit + 0.3 * smoothstep(0.25, 0.95, up) * smoothstep(0.16, 0.31, bw) - 0.42 * underK - 0.22 * lipSh + 0.3 * hairy;
        vec3 hc = uHairK * 0.72 * vol + vec3(0.016, 0.013, 0.011) * lit;
        vec3 sc = mix(col * vec3(0.46, 0.47, 0.5), min(uHairK * 0.8, col * 0.75), 0.4);     // (never lighter than the skin it grows from)
        col = mix(col, min(mix(sc, hc, full), vec3(1.0)), alpha * fiSk);
        // a beard is hair: it does not take the face's lift or the skin's light
        tnSkin *= 1.0 - alpha * full * core; tnGrey = max(tnGrey, alpha * full * ${GREY_K});
      }
    }
    // (no painted sideburn: a strip of hair colour in front of the ear came out black or orange; the beard fades out there, as on a bald man, 28 Dec 2026)
#ifdef TOON_BEARD
    // ── the beard sewn on: solid hair in the colour of his head's, standing off the face; its edge is broken into
    //    single hairs, and between them (and out to the patch's rim) lies skin, a little shaded by the hair over it ──
    if (vBeard.x > 50.0) {
      float bd = (vBeard.x - 103.0) * 0.001;                   // metres inside the hair's edge
      float lon = smoothstep(0.55, 1.0, uFiBeard3.z);
      // the hairs lie down the jaw and a little forward, on the lip down and outwards
      float onLip = smoothstep(fiMouthY - 0.002, fiMouthY + 0.004, r.y) * (1.0 - smoothstep(fiMw0, fiMw0 + 0.01, fiAx));
      float across = hp.x + (r.y - fiMouthY) * mix(0.3 * smoothstep(0.1, 0.5, bw), 1.1 * smoothstep(0.0, 0.012, fiAx), onLip);
      float strand = fiNoise(vec2(across / mix(0.0011, 0.0016, lon), hp.y / 0.0075)) - 0.5;
      float tuft = fiNoise(vec2(across / 0.0052, hp.y / 0.012)) - 0.5;
      float short_ = 1.0 - smoothstep(0.5, 0.95, uFiBeard3.z);     // a month or so on: still short, the skin shows through it
      float e = bd + tuft * mix(0.0052, 0.0024, short_) + strand * 0.0085 * max(fiDet, 0.4) - 0.0015 * short_;
      // up the cheek it thins out over a centimetre: single hairs, stubble, skin; round the jaw and lip it stays thick
      float ck_ = smoothstep(0.17, 0.32, bw) * smoothstep(fiMouthY - 0.014, fiMouthY + 0.004, r.y) * mix(1.0, 0.45, smoothstep(0.72, 0.9, bw));
      float thin_ = ck_ * (1.0 - smoothstep(0.001, 0.012, bd));
      e += thin_ * (strand * 0.016 * max(fiDet, 0.35) + tuft * 0.01 - 0.0035);
      thin_ = max(thin_, short_ * (0.35 + 0.65 * ck_) * (1.0 - smoothstep(0.004, 0.02, bd)));
      float hairA = smoothstep(-0.0010 - fiAA - 0.0022 * thin_, 0.0011 + fiAA + 0.0022 * thin_, e) * vBeard.y;
      hairA *= 1.0 - short_ * clamp(0.16 + 0.5 * ck_ + 0.25 * (1.0 - smoothstep(0.0, 0.012, bd)) - 0.7 * strand * fiDet, 0.0, 0.75);
      // (the skin between the hairs is in their shade: less of its colour, not only of its light, or it glowed orange)
      col = mix(col, mix(col, vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), 0.45) * 0.45 + uHairK * 0.3, 0.7 * max(ck_, short_) * (1.0 - hairA) * smoothstep(-0.002, 0.005, bd));
      col *= 1.0 - 0.24 * (1.0 - hairA) * smoothstep(-0.0032, 0.0, bd);
      vec3 fn = normalize(vRestN);
      float lit = smoothstep(0.24, 0.5, dot(fn, normalize(vec3(0.3, 0.72, 0.62))));
      float underK = smoothstep(0.15, 0.75, -fn.y);
      float lipSh = fiBell(fiX, fiMw0 * 0.8) * fiBell(r.y - (fiLipBot - 0.004), 0.005);
      float vol = 0.84 + 0.18 * lit - 0.3 * underK - 0.2 * lipSh + (0.2 * strand + 0.13 * tuft) * mix(0.35, 1.0, fiDet);
      // a greying man's beard is dark hairs and white ones, most of the white on the chin: one flat mid grey is a mask
      float hMx = max(uHairK.r, max(uHairK.g, uHairK.b)), hL = dot(uHairK, vec3(0.2126, 0.7152, 0.0722));
      float grey = (1.0 - smoothstep(0.18, 0.36, (hMx - min(uHairK.r, min(uHairK.g, uHairK.b))) / max(hMx, 1e-4))) * smoothstep(0.02, 0.06, hL) * (1.0 - smoothstep(0.5, 0.75, hL));
      float white = 0.6 * fiNoise(vec2(across / mix(0.00055, 0.0008, lon) + 31.0, hp.y / 0.02)) + 0.4 * fiNoise(vec2(across / 0.0019 + 7.0, hp.y / 0.03));
      float chinW = fiBell(fiAx, 0.026) * (1.0 - smoothstep(fiMouthY - 0.004, fiMouthY + 0.004, r.y));
      vec3 shine_ = vec3(0.015, 0.0135, 0.0125) * lit * (0.55 + 1.3 * strand) * (0.4 + 0.6 * fiDet);
      vec3 hk = uHairK * mix(1.0, mix(0.8 + 0.3 * chinW, mix(0.58, 1.5, smoothstep(0.46 - 0.12 * chinW, 0.74 - 0.12 * chinW, white)), 0.25 + 0.75 * fiDet), grey);
      vec3 hc = hk * vol + vec3(0.0045, 0.004, 0.0036) * (lit + 0.5 + strand * fiDet) + shine_;
      col = mix(col, min(hc, vec3(1.0)), hairA);
      // hair takes neither the face's lift nor the skin's light
      tnSkin *= 1.0 - hairA; tnFace *= 1.0 - hairA; tnGrey = max(tnGrey, hairA * ${GREY_K});
    }
#endif
  }
`;
