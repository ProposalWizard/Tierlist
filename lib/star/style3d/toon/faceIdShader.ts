/**
 * THE DRAWN FACE (the face system, faceId.ts): GLSL pieces the Style A body shader (shader.ts)
 * compiles in for a person with a FaceId (`#define TOON_FACEID`, set by faceIdApply.ts). Everyone
 * else's shader is exactly as before and pays nothing.
 *
 * Harry on the mock-ups (20 Nov 2026): the features must sit IN the face, the skin tone must be
 * even, beards must read as hair. So:
 *   - THE CANVAS (FI_CANVAS): on the front of the head the file's own painted eyes, brows, lips
 *     and beard are painted out and the skin is the picked tone, evenly: only a little of the
 *     file's own light and dark is kept (most of it round the nose), none of its dark patches;
 *   - THE FEATURES (FI_DRAW) are worked out per pixel from where the point sits on the head's
 *     own surface (rest pose, the measured spots), so they follow the surface and are lit by the
 *     scene's own light with the rest of the skin; each has the shading that seats it: a socket's
 *     shade, the lid's shadow on the eyeball, a fold over the lid, a soft edge and a shade under
 *     the lips, shade down the sides of the nose;
 *   - facial hair is a soft-edged field that follows the jaw (round the head, not across the
 *     picture), its edge broken into hairs, stubble as fine dots; from far it is an even tint;
 *   - fine detail (freckles, hairs, folds) fades out as the face gets small on screen, so a far
 *     face is clean and cheap.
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
uniform float uFiSoft; // 1 a woman: no shade round her mouth, softer hollows
uniform vec4 uFiMarks; // freckles, age, blush, mole (0/1)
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
#define TN_BEARD_OFF 0.0
#define TN_SCALP 0.0
#define TN_STUBBLE 0.0
#else
#define TN_BEARD_OFF uHairCut.y
#define TN_SCALP uHairCut.x
#define TN_STUBBLE uHairCut.z
#endif
`;

/** Before the skin is painted: the canvas. Sets fiSkinC, fiCan; edits hairM, skin, kit. */
export const FI_CANVAS = /* glsl */ `
  float fiX = r.x - uFiLm1.x, fiAx = abs(fiX);
  float fiEyeY = uFiLm1.z, fiBrowY = uFiLm1.w, fiNoseY = uFiLm2.x, fiNoseZ = uFiLm2.y, fiChinY = uFiLm2.w, fiZb = uFiLm3.y, fiZc = uFiLm3.y - 0.02;
  float fiMouthY = uFiLm2.z + uFiMole.z;
  float fiAA = max(max(fwidth(r.x), fwidth(r.y)) * 0.75, 0.00004);
  // fine detail fades as the face gets small on screen (and with the quality asked for)
  float fiDet = uFiLm3.w * (1.0 - smoothstep(0.0004, 0.0011, fiAA));
  float fiFront = head * smoothstep(fiZc, fiZc + 0.03, r.z);
  // the file's own brows (hair in the mask) and, on a head painted with a beard, that beard: skin now
  float fiBrowBand = step(fiEyeY - 0.03, r.y) * (1.0 - smoothstep(fiBrowY + 0.012, fiBrowY + 0.02, r.y)) * step(fiAx, 0.09) * step(fiNoseZ - 0.085, r.z);
  // (the sideburn that is left ends on a slant, not a square stump)
  // (measured from the front of his own ear: from the skull's joint it cut the hair 2 to 4 cm higher on some heads)
  float fiEarF = uFiBeard3.x + ${BEARD_AXIS.toFixed(3)};
  float fiLowFace = (1.0 - smoothstep(fiEyeY - 0.024, fiEyeY - 0.012, r.y - max(r.z - uFiBeard3.x - 0.005, 0.0) * 0.5)) * min(uFiLm3.z, 1.0);
  // (a close haircut that ends above the ear, uFiLm3.z 2: what its file has in front of the ear is the old beard's own
  // sideburn, a dark square with skin all round it. It goes; a beard of his own is joined up again below)
  float fiBurn = step(1.5, uFiLm3.z) * step(fiEarF - 0.012, r.z) * (1.0 - smoothstep(fiEyeY - 0.012, fiEyeY + 0.012, r.y));
  float fiKill = head * max(max(fiBrowBand * step(fiZc - 0.02, r.z), fiBurn), fiLowFace * step(fiZb - 0.075, r.z));
  // (a fringe's strands stand 6 mm or more off the forehead: hair to their tips. They were painted skin below the brow
  // band's top, a row of skin-coloured shards hanging over his eyes)
  float fiProud = step(0.001, uFiFringe) * head * smoothstep(0.006, 0.0085, r.z - uFiFringe + 4.0 * fiX * fiX) * smoothstep(fiBrowY - 0.012, fiBrowY - 0.006, r.y) * step(fiAx, 0.06);
  fiKill *= 1.0 - fiProud;
  float fiWasHair = hairM * fiKill;
  hairM *= 1.0 - fiKill;
  // a bald or shaved head (people presets): the whole scalp is skin like his face. Taken out of the mask here, before
  // its edge is worked on: that edge was a thin broken line
  float fiBald = step(0.85, uHairCut.x) * head * max(step(0.004, mk.b), step(fiBrowY + 0.02, r.y));
  hairM *= 1.0 - fiBald;
  // where the hair would grow there is only a breath of shade, with a soft edge: high over the forehead, down at the ears
  float fiCrown = 0.0;
  if (fiBald > 0.0) {
    float ca = atan(fiAx, r.z - uFiBeard3.x);
    float line = fiBrowY + 0.058 + 0.016 * smoothstep(0.25, 0.6, ca) - 0.05 * smoothstep(0.75, 1.25, ca) - 0.05 * smoothstep(1.4, 2.2, ca);
    fiCrown = smoothstep(line - 0.012, line + 0.022, r.y);
    // thinning on top (uFiHair.z): the short hair round the sides that the modelled ring at the back grows out of, down to a sideburn
    if (uFiHair.z > 0.0) {
      float ed_ = length(vec2((r.z - (fiEarF - 0.022)) / 0.031, (r.y - (fiEyeY - 0.014)) / 0.043));
      float ring = smoothstep(0.03, -0.012, r.z - fiEarF + 0.022 * (fiNoise(vec2(r.z / 0.005, r.y / 0.0016)) - 0.5)) * (1.0 - smoothstep(fiBrowY + 0.022, fiBrowY + 0.058, r.y - 0.03 * smoothstep(1.35, 1.9, ca))) * smoothstep(fiEyeY - 0.03, fiEyeY + 0.004, r.y + 0.05 * smoothstep(1.7, 2.1, ca)) * smoothstep(0.95, 1.15, ed_);
      hairM = max(hairM, ring * uFiHair.z * (0.94 + 0.6 * (fiNoise(vec2(ca / 0.013, r.y / 0.011)) - 0.5) - 0.3 * smoothstep(0.0, -0.02, r.y - fiEyeY - 0.004)));
      hairM = clamp(hairM, 0.0, 1.0); skin = min(skin, 1.0 - hairM); fiCrown *= 1.0 - hairM;
    }
  }
  // ── HIS HAIRLINE (25 Dec 2026: "remove the helmet look"). Every head's own picture has its haircut painted with a soft
  // edge, a fade down to the ear and a sideburn; cut to the mask, all that was thrown away and what was left was a hard
  // cap with a square block at each temple. How much hair lies on a spot is read from how dark the picture is there;
  // single hairs break the edge, and the edge creeps out and roughens as the hair grows ──
  float fiShadeH = 0.0;
  if (uFiHair.x >= 0.0 && head > 0.0 && fiBald < 0.5) {
    const vec3 fiYh = vec3(0.2126, 0.7152, 0.0722);
    float g = clamp(uFiHair.x, 0.0, 1.0);
    float lS = dot(uSkinAvg, fiYh) * 0.86, lH = min(uHairL * 1.25, lS * 0.7);
    vec3 cw = texture2D(map, vMapUv, 1.6).rgb; vec3 mw_ = texture2D(uMask, vMapUv, 1.0).rgb;
    float dP = max(clamp((lS - dot(cw, fiYh)) / (lS - lH), 0.0, 1.0), smoothstep(0.1, 0.9, mw_.b));
    // only where hair grows: over the brow, and behind the line up the front of the ear; never the ear itself (its folds are dark too)
    float earD = length(vec2((r.z - (fiEarF - 0.022)) / 0.031, (r.y - (fiEyeY - 0.014)) / 0.043));
    float where = max(smoothstep(fiBrowY + 0.016, fiBrowY + 0.03, r.y), (1.0 - smoothstep(fiEarF + 0.012, fiEarF + 0.034, r.z)) * smoothstep(fiEyeY - 0.022, fiEyeY + 0.004, r.y));
    where = max(where, 1.0 - smoothstep(fiEarF - 0.06, fiEarF - 0.045, r.z));
    // (a long fringe's own strands hang to the brows: they are hair to their ends, not skin below a straight line)
    where = max(where, (1.0 - step(1.5, uFiLm3.z)) * smoothstep(0.7, 0.9, mk.b) * smoothstep(fiBrowY + 0.008, fiBrowY + 0.013, r.y));
    where *= max(smoothstep(0.86, 1.12, earD), smoothstep(0.75, 0.95, mk.b));
    // the close-cut heads (h3, h7 to h9, m2, m3) had a square block of solid hair at each temple: down the sides it is a
    // FADE instead, thick at the top, stubble by the ear, skin below, its front edge soft; it fills in as the hair grows
    float fadeS = step(1.5, uFiLm3.z) * smoothstep(0.55, 0.95, atan(fiAx, r.z - uFiBeard3.x)) * (1.0 - smoothstep(0.05, 0.4, g));
    float wide_ = smoothstep(0.12, 0.95, texture2D(uMask, vMapUv, 4.2).b);
    // (the longer cuts keep their hair, but its corner at the temple is soft and uneven too)
    float ta_ = atan(fiAx, r.z - uFiBeard3.x);
    float fadeT = (1.0 - step(1.5, uFiLm3.z)) * smoothstep(0.42, 0.7, ta_) * (1.0 - smoothstep(1.2, 1.45, ta_)) * (1.0 - smoothstep(fiBrowY + 0.03, fiBrowY + 0.075, r.y)) * (1.0 - smoothstep(0.1, 0.5, g));
    // (nor down at the collar: an old painted collar's shade was hair there)
    where *= smoothstep(uKit2.x + 0.008, uKit2.x + 0.02, r.y);
    dP = mix(dP, min(dP + 0.25, 1.0) * wide_, max(fadeS, 0.85 * fadeT));
    dP *= where;
    // hairs across the edge: they lie down the sides and forward over the brow
    float up_ = smoothstep(0.45, 0.8, abs(vRestN.y));
    float ang = atan(r.x - uFiLm1.x, r.z - uFiBeard3.x) * 0.1;
    float hs = fiNoise(mix(vec2(ang / 0.0013, r.y / 0.011), vec2(r.x / 0.0013, r.z / 0.011), up_)) - 0.5;
    float hb = fiNoise(vec2(ang / 0.007, (r.y + r.z) / 0.008)) - 0.5;
    float rough = mix(0.34, 0.55, g);
    float e_ = dP + (hs * rough * max(fiDet, 0.25) + hb * rough * 0.8) * smoothstep(0.02, 0.2, dP) * (1.0 - smoothstep(0.75, 1.0, dP));
    // a skin fade (barber): the sides go down to nothing, the top stays
    float side_ = smoothstep(0.4, 0.75, atan(fiAx, r.z - uFiBeard3.x));
    float cover = 1.0 - smoothstep(0.1, 0.65, uHairCut.x) * side_ * (1.0 - smoothstep(fiBrowY + 0.02, fiBrowY + 0.085, r.y));
    // (down the front of the ear a trace stays, so the fade runs into the beard instead of stopping short of it)
    float burn_ = smoothstep(1.0, 1.1, ta_) * (1.0 - smoothstep(fiBrowY + 0.004, fiBrowY + 0.03, r.y));
    cover *= 1.0 - fadeS * (1.0 - smoothstep(fiEyeY + 0.004, fiBrowY + 0.088, r.y + 0.006 * hb)) * mix(0.7, 0.42, burn_);
    // the temple itself: the painted block's corner cut back to one curve, from the corner of the forehead down to the
    // sideburn, its edge soft and broken
    { float tA_ = mix(0.96, 0.52, smoothstep(fiBrowY + 0.004, fiBrowY + 0.076, r.y)) + 0.05 * hb;
      cover *= mix(1.0, smoothstep(tA_ - 0.07, tA_ + 0.13, ta_), step(1.5, uFiLm3.z) * (1.0 - smoothstep(fiBrowY + 0.062, fiBrowY + 0.074, r.y)) * (1.0 - smoothstep(0.1, 0.5, g))); }
    cover *= 1.0 - fadeT * (1.0 - smoothstep(fiEyeY + 0.0, fiBrowY + 0.05, r.y + 0.008 * hb)) * 0.6;
    // (from his late thirties the corners go back: skin where the hair began, its new edge soft)
    cover *= 1.0 - uFiHair.w * smoothstep(0.3, 0.52, ta_ + 0.06 * hb) * (1.0 - smoothstep(0.92, 1.12, ta_)) * (1.0 - smoothstep(fiBrowY + 0.05, fiBrowY + 0.078, r.y + 0.012 * hb + 0.004 * hs)) * (1.0 - smoothstep(0.1, 0.4, g));
    float full_ = smoothstep(mix(0.3, 0.05, g), mix(0.72, 0.32, g), e_) * cover;
    // (between the solid hair and the skin the clipped hair shows as a tint, finer the lower it goes)
    full_ *= 1.0 - smoothstep(0.62, 0.84, uHairCut.x);        // (a shaved head a week or two on: clipped hair all over, not solid yet)
    hairM = clamp(max(full_, mix(0.16, 0.62, smoothstep(0.35, 0.65, ta_)) * smoothstep(0.04, 0.6, dP) * cover * (0.85 + 0.6 * hs * fiDet)), 0.0, 1.0);
    // a fringe's loose strands, painted on the forehead under it, are hair, not lines on the skin
    hairM = max(hairM, 0.92 * smoothstep(0.3, 0.6, clamp((lS - dot(c, fiYh)) / (lS - lH), 0.0, 1.0)) * smoothstep(0.02, 0.12, dP) * (1.0 - smoothstep(0.35, 0.65, ta_)) * smoothstep(fiBrowY + 0.016, fiBrowY + 0.026, r.y));
    hairM *= 1.0 - fiKill * step(uFiLm3.z, 1.5) * step(r.y, fiEyeY + 0.006);
    hairM = max(hairM, 0.97 * fiProud);
    kit *= 1.0 - hairM * head;
    // the shade the hair throws on the skin just under it
    fiShadeH = smoothstep(0.03, 0.5, clamp((lS - dot(texture2D(map, vMapUv, 3.2).rgb, fiYh)) / (lS - lH), 0.0, 1.0)) * where * (1.0 - hairM);
    skin = max(skin, 1.0 - hairM) * (1.0 - kit) * (1.0 - hairM);
  }
  float fiCan = max(max(fiFront * (1.0 - smoothstep(0.3, 0.7, hairM)), smoothstep(0.2, 0.6, fiWasHair)), fiBald);
  // never the clothes: on our short necks the collar is only 2.5 to 4.5 cm under the chin, inside the face's
  // own band, and the even skin was painted over the shirt's collar, the tie's knot and the top of the coat
  // (Harry, 20 Nov 2026: "his skin colour is bleeding into his suit"). Below the collar line, kit stays kit.
  fiCan *= (1.0 - kit * (1.0 - smoothstep(uKit2.x + 0.004, uKit2.x + 0.018, r.y))) * (1.0 - max(max(tnCollar, tnKnot), tnCoat));
  // (the neck above the collar is skin whatever the file has there: scraps of the old collar and stray hair by the nape)
  { float nk_ = head * smoothstep(uKit2.x + 0.002, uKit2.x + 0.008, r.y) * (1.0 - smoothstep(uFiBeard3.y - 0.012, uFiBeard3.y + 0.004, r.y)) * step(fiAx, 0.15) * step(uFiHair.x, 0.45) * step(0.0, uFiHair.x);
    // (a shaved man's neck behind the ear too: the file's faded stubble there was dark patches on his bare skin)
    nk_ = max(nk_, step(0.85, uHairCut.x) * smoothstep(uKit2.x + 0.002, uKit2.x + 0.008, r.y) * (1.0 - smoothstep(fiEarF - 0.045, fiEarF - 0.03, r.z)) * step(fiAx, 0.13));
    fiCan = max(fiCan, nk_); hairM *= 1.0 - nk_; }
  // the even skin: the picked tone; a little of the file's own light and dark, none of its dark patches;
  // round the nose (nostrils, the wings' shade) most of it is kept
  const vec3 fiY = vec3(0.2126, 0.7152, 0.0722);
  float fiSh = clamp(pow(max(dot(c, fiY), 1e-5) / max(dot(uSkinAvg, fiY), 1e-4), 0.85), 0.35, 1.3);
  float fiNoseK = fiBell(fiX, 0.022) * fiBell(r.y - (fiNoseY + 0.002), 0.017) * smoothstep(fiNoseZ - 0.06, fiNoseZ - 0.03, r.z);
  // (above the brows the file's own shade stays: it is the hair's soft shadow on the forehead, and without it the
  // hairline was a hard saw-tooth edge of bare mask texels)
  // (only what is darker than the skin counts there: a head painted with a lighter forehead had a pale block on it)
  float fiAbove = smoothstep(fiBrowY + 0.014, fiBrowY + 0.03, r.y);
  fiSh = mix(fiSh, min(1.0, fiSh + 0.05), fiAbove);
  float fiKeep = max(mix(0.25 * smoothstep(0.74, 0.92, fiSh), 0.8, fiNoseK), 0.9 * fiAbove) * step(0.5, mk.g) * (1.0 - step(0.02, fiWasHair)) * (1.0 - fiBald);
  vec3 fiSkinC = uSkinTone * (1.0 + (min(fiSh, 1.08) - 1.0) * fiKeep) * mix(vec3(1.0), vec3(0.95, 0.945, 0.95), fiBald * fiCrown);
  kit *= 1.0 - fiCan;
  skin = max(skin * (1.0 - fiKill * step(0.5, hairM)), fiCan);
`;

/** How grey the hair colour uHairK is, 0..1: little colour in it, and not dark. Grey hair in low, warm light read as blond (25 Dec 2026),
 *  so the light's own colour is mostly taken off it after lighting (shader.ts tnGrey, hair.ts). */
export const GREY_K = "((1.0 - smoothstep(0.12, 0.34, 1.0 - min(uHairK.r, min(uHairK.g, uHairK.b)) / max(max(uHairK.r, max(uHairK.g, uHairK.b)), 1e-4))) * smoothstep(0.05, 0.12, dot(uHairK, vec3(0.2126, 0.7152, 0.0722))))";

/** How far round the face may be drawn, by the way the skin looks (its own z: 1 forwards, -1 backwards): none … all. */
export const FACE_PAINT_BACK = [-0.55, -0.15] as const;

/** Where the old moving face was: marks, facial hair, eyes, brows, mouth. */
export const FI_DRAW = /* glsl */ `
#ifdef TOON_BEARD
  if (vBeard.x > 50.0) fiFront = 1.0; else
#endif
  // nothing of the face is drawn on what looks backwards: a slim neck's back is far enough forward to have caught the open mouth of a shout
  fiFront *= smoothstep(${FACE_PAINT_BACK[0].toFixed(2)}, ${FACE_PAINT_BACK[1].toFixed(2)}, vRestN.z);
  {
    // SKIN IS NOT ONE COLOUR: warmer and redder at the ears, the nose and the cheeks, a little cooler round the jaw; and it
    // lies in shade wherever something stands over it: under the hairline, under the jaw, down in the collar
    float sk_ = tnSkin * head, ax_ = abs(r.x - uFiLm1.x);
    float ear_ = 1.0 - smoothstep(0.7, 1.05, length(vec2((r.z - (fiEarF - 0.022)) / 0.031, (r.y - (fiEyeY - 0.014)) / 0.043)));
    float warm_ = max(0.85 * ear_ * step(0.06, ax_), fiFront * max(0.95 * fiBell(fiX, 0.017) * fiBell(r.y - (fiNoseY + 0.002), 0.016), 0.6 * fiBell(ax_ - 0.052, 0.024) * fiBell(r.y - (fiEyeY - 0.044), 0.021)));
    col = mix(col, col * vec3(1.1, 0.86, 0.82), sk_ * warm_);
    float jaw_ = fiFront * smoothstep(fiMouthY - 0.004, fiMouthY - 0.03, r.y) + 0.5 * fiFront * smoothstep(0.055, 0.085, ax_) * smoothstep(fiEyeY, fiEyeY - 0.03, r.y);
    col = mix(col, col * vec3(0.93, 0.955, 0.985), sk_ * min(jaw_, 1.0) * 0.8 * (1.0 - uFiSoft));
    col *= 1.0 - 0.34 * fiShadeH * sk_;
    float neck_ = smoothstep(uFiBeard3.y + 0.004, uFiBeard3.y - 0.022, r.y - max(0.0, 0.03 - max(r.z - uFiBeard3.x, 0.0)) * 0.6) * step(uKit2.x - 0.05, r.y) * step(ax_, 0.1);
    float coll_ = 1.0 - smoothstep(0.0, 0.03, abs(r.y - uKit2.x - 0.004));
    col *= 1.0 - tnSkin * neck_ * (0.4 + 0.2 * coll_);
    // the neck's two muscles, from behind the ear down to the pit of the throat: shade in front of each, light along it
    float nt_ = clamp((r.y - uKit2.x) / max(uFiBeard3.y + 0.02 - uKit2.x, 0.01), 0.0, 1.0), na_ = atan(ax_, max(r.z - uFiBeard3.x + 0.03, 1e-4));
    float nm_ = na_ - mix(0.16, 1.45, nt_);
    col *= 1.0 + tnSkin * step(uKit2.x - 0.02, r.y) * (1.0 - smoothstep(uFiBeard3.y - 0.02, uFiBeard3.y + 0.01, r.y)) * (0.09 * fiBell(nm_ - 0.1, 0.12) - 0.2 * fiBell(nm_ + 0.12, 0.13)) * smoothstep(0.0, 0.12, nt_) * (1.0 - 0.8 * uFiSoft);
  }
  // grey comes at the temples first, in single hairs
  if (uFiGrey > 0.01 && r.y > fiEyeY - 0.03) {
    float tg_ = uFiGrey * hairM * smoothstep(0.5, 0.8, atan(fiAx, r.z - uFiBeard3.x)) * (1.0 - smoothstep(fiBrowY + 0.03, fiBrowY + 0.085, r.y)) * (1.0 - smoothstep(0.0, 0.05, uFiBeard3.x - r.z));
    col = mix(col, vec3(0.35, 0.355, 0.365), tg_ * (0.35 + 0.5 * fiHash(vec2(floor(r.y / 0.0016), floor((r.z + 0.4 * r.y) / 0.006)))));
  }
  if (fiFront > 0.01 && r.y > fiChinY - 0.07) {
    float fiSk = (1.0 - smoothstep(0.3, 0.7, hairM)) * fiFront;
    float fiMw0 = uFiMouth.x;
    float fiLipTop = fiMouthY + uFiMouth.y, fiLipBot = fiMouthY - uFiMouth.z;

    // ── the skin's own marks and shade ──
    col = mix(col, col * vec3(1.1, 0.87, 0.85), uFiMarks.z * fiBell(fiAx - 0.05, 0.024) * fiBell(r.y - (fiEyeY - 0.045), 0.02) * fiSk);
    // the face's own form, so the even skin is not flat: darker under the jaw and brow, a touch darker round to the sides
    // (not on the lip and round the mouth: a shade there read as a moustache)
    float round_ = fiBell(fiX, fiMw0 * 1.5) * smoothstep(uFiBeard3.y + 0.004, uFiBeard3.y + 0.014, r.y) * (1.0 - smoothstep(fiNoseY - 0.006, fiNoseY - 0.001, r.y));
    col *= fiWarm(1.0 - fiSk * (mix(0.48, 0.26, uFiSoft) * (1.0 - min(1.0, round_ * 1.5) * mix(0.75, 1.0, uFiSoft)) * smoothstep(0.1, 0.7, -vRestN.y) + 0.12 * (1.0 - smoothstep(0.1, 0.7, vRestN.z))));
    {
      // the toon light kept working across the face (the head's own painted shading did this before it was
      // evened out): a soft-edged shade on the side of the nose, the cheek and the jaw away from the light,
      // a hollow under each cheekbone, so the features sit in the head's own form
      vec3 fn = normalize(vRestN);
      float side = 1.0 - smoothstep(0.02, 0.2, dot(fn, normalize(vec3(0.5, 0.42, 0.76))));
      float hollow = fiBell(fiAx - 0.058, 0.02) * fiBell(r.y - (fiMouthY + 0.024), 0.02);
      float temple = fiBell(fiAx - 0.07, 0.018) * fiBell(r.y - (fiEyeY + 0.004), 0.022);
      col *= fiWarm(1.0 - fiSk * (1.0 - 0.62 * clamp(-uFiMarks.y, 0.0, 1.0)) * (mix(0.24, 0.12, uFiSoft) * side * (1.0 - round_) * (1.0 - 0.6 * fiBell(fiAx, 0.05) * fiBell(r.y - fiMouthY, 0.03)) + 0.13 * hollow * (1.0 - uFiSoft) + 0.12 * temple));
      // and a little light on the cheekbones, the nose's ridge and the chin
      float hi = fiBell(fiAx - 0.047, 0.016) * fiBell(r.y - (fiEyeY - 0.03), 0.011) + 0.8 * fiBell(fiX, 0.006) * smoothstep(fiNoseY - 0.004, fiNoseY + 0.006, r.y) * (1.0 - smoothstep(fiEyeY - 0.02, fiEyeY - 0.004, r.y));
      col *= 1.0 + 0.09 * fiSk * hi;
    }
    // the nose: the shadow it casts under its tip, the two nostrils, the crease round each wing
    {
      float ny = r.y - fiNoseY;
      float nSh = fiBell(fiX, 0.021) * fiBell(ny + 0.013, 0.0055);
      float nos = 1.0 - smoothstep(0.6, 1.0, length(vec2((fiAx - 0.0115) / 0.0058, (ny + 0.0078 + 0.08 * (fiAx - 0.0115)) / 0.0024)));
      float wing = (1.0 - smoothstep(0.0006, 0.0022, abs(length(vec2((fiAx - 0.0135) / 1.0, (ny + 0.003) * 0.85)) - 0.0125))) * step(0.0135, fiAx) * smoothstep(-0.013, -0.008, ny) * (1.0 - smoothstep(0.003, 0.009, ny));
      col *= fiWarm(1.0 - fiSk * (0.55 * nSh + 0.55 * nos + 0.24 * wing));
    }
    // shade down each side of the nose: the nose reads without a drawn outline
    col *= 1.0 - 0.07 * fiSk * fiBell(fiAx - 0.014, 0.006) * smoothstep(fiNoseY + 0.004, fiNoseY + 0.02, r.y) * (1.0 - smoothstep(fiEyeY - 0.014, fiEyeY + 0.002, r.y));
    if (uFiMarks.x > 0.0 && fiDet > 0.03) {
      vec2 cell = floor(r.xy / 0.0038), fo = vec2(fiHash(cell), fiHash(cell + 7.3));
      float d = length((fract(r.xy / 0.0038) - 0.25 - 0.5 * fo) * 0.0038);
      float zone = max(fiBell(fiAx - 0.034, 0.03) * fiBell(r.y - (fiEyeY - 0.038), 0.02), 0.8 * fiBell(fiX, 0.014) * fiBell(r.y - (fiNoseY + 0.018), 0.016));
      float fr = (1.0 - smoothstep(0.00045, 0.00095, d)) * step(1.0 - 0.72 * uFiMarks.x, fiHash(cell + 3.1));
      col = mix(col, col * vec3(0.74, 0.6, 0.52), fr * zone * fiDet * fiSk * 0.85);
    }
    if (uFiMarks.w > 0.5) {
      float d = length(vec2(fiX - uFiMole.x, r.y - (fiMouthY + uFiMole.y)));
      col = mix(col, uSkinTone * 0.32, (1.0 - smoothstep(0.0008, 0.0011 + fiAA * 1.5, d)) * fiSk * 0.9 * uFiLm3.w);
    }
    {
      // the fold from the nose's wing down towards the mouth's corner: a soft one on everybody
      float ty = clamp((fiNoseY - r.y) / (fiNoseY - fiMouthY), 0.0, 1.0);
      float fx = mix(0.02, fiMw0 + 0.007, pow(ty, 0.8));
      col *= 1.0 - fiSk * 0.13 * smoothstep(-0.0065, 0.0, fiAx - fx) * (1.0 - smoothstep(0.0, 0.0018, fiAx - fx)) * smoothstep(0.02, 0.25, ty) * (1.0 - smoothstep(0.55, 1.0, ty));
    }
    if (uFiMarks.y > 0.01) {
      // age: the fold from the nose's wing to the mouth corner, two lines on the forehead, crow's feet
      float ty = clamp((fiNoseY + 0.002 - r.y) / (fiNoseY + 0.002 - (fiMouthY - 0.008)), 0.0, 1.0);
      float fxl = mix(0.021, fiMw0 + 0.012, pow(ty, 0.7)) + 0.004 * sin(ty * 3.1416);
      float fold = (1.0 - smoothstep(0.0004, 0.0024, abs(fiAx - fxl))) * smoothstep(0.02, 0.2, ty) * (1.0 - smoothstep(0.8, 1.0, ty));
      col *= fiWarm(1.0 - 0.62 * fold * uFiMarks.y * fiSk);
      // the cheek below its bone and the skin under the eye lose their fill: two soft shades that read from across a room
      float hol = fiBell(fiAx - 0.041, 0.018) * fiBell(r.y - mix(fiNoseY, fiMouthY, 0.4), 0.02);
      float bag = fiBell(fiAx - uFiLm1.y, uFiEye.x * 0.75) * fiBell(r.y - (uFiLm1.z - uFiEye.z - 0.0065), 0.0026);
      col *= fiWarm(1.0 - (0.15 * hol * (1.0 - uFiSoft) + 0.44 * bag) * uFiMarks.y * fiSk);
      // crow's feet: three short lines fanning out from the eye's outer corner
      vec2 cf = vec2(abs(fiX) - uFiLm1.y - uFiEye.x * 0.98, r.y - uFiLm1.z);
      float cl_ = length(cf), ca = atan(cf.y, max(cf.x, 1e-4)), cw = abs(fract(ca / 0.42 + 0.5) - 0.5) * 0.42 * cl_;
      float crow = (1.0 - smoothstep(0.0003, 0.0011, cw)) * step(abs(ca), 0.72) * step(0.0, cf.x) * smoothstep(0.003, 0.006, cl_) * (1.0 - smoothstep(0.009, 0.014, cl_));
      col *= fiWarm(1.0 - 0.72 * crow * smoothstep(0.05, 0.4, uFiMarks.y) * fiSk * max(fiDet, 0.45));
      float fh = 0.0;
      for (int k = 0; k < 2; k++) {
        float fy = fiBrowY + 0.026 + float(k) * 0.013 - 0.004 * (fiX / 0.05) * (fiX / 0.05);
        fh = max(fh, (1.0 - smoothstep(0.0004, 0.002, abs(r.y - fy))) * (1.0 - smoothstep(0.03, 0.046, fiAx)));
      }
      col *= fiWarm(1.0 - 0.42 * fh * smoothstep(0.3, 0.8, uFiMarks.y) * fiSk * (0.5 + 0.5 * fiDet));
    }

    float fiBeardK = 0.0;
    // how far round the face: 0 the middle … 1 the front of his ear (each head's own: beardShell.ts BEARD_FIT)
    float bw = atan(fiAx, max(r.z - uFiBeard3.x, 1e-4)) / 1.2915;
    vec2 hp = vec2(bw * 0.13, r.y);                            // metres round the face, metres up
    float fiChin2 = uFiBeard3.y;
    // ── painted facial hair: stubble (and any beard on a body with no patch), one soft shape that follows the jaw ──
    if (uFiBeard.x + uFiBeard.y + uFiBeard.z > 0.0) {
      float len = uFiBeard2.w, dens = uFiBeard.w;
      float full = smoothstep(0.08, 0.45, len);                // 0 stubble … 1 a beard
      // its edge wanders in soft tufts (more on a longer beard); stubble has no edge to wander
      float ed = (fiNoise(hp / 0.0055) - 0.5) * mix(0.0015, 0.0045, full);
      float mwb = fiMw0 + 0.0085;                              // a moustache and a goatee reach a little past the mouth's corners
      float eG = mix(0.014, 0.003, full);                      // how soft an edge is: stubble fades, a beard has an edge
      float offNeck = smoothstep(fiNoseZ - 0.1, fiNoseZ - 0.075, r.z + (fiAx * fiAx) * 9.0);    // the neck's front is well behind the chin
      // the cheeks and jaw: under a cheek line that runs from the sideburn, dips, and meets the moustache's end (beardShell.ts cheekLine)
      float yCheek = mix(fiMouthY + 0.002, fiMouthY + 0.026, uFiBeard2.x) - 0.016 * uFiBeard2.y;    // (a chin strap: a low line, hugging the jaw)
      float yTop = mix(yCheek, fiEyeY + 0.002, pow(smoothstep(0.28, 0.9, bw), 1.7)) - 0.006 * sin(3.1416 * smoothstep(0.22, 0.84, bw));
      float yJaw = mix(fiChin2 + 0.002, fiMouthY + 0.014, smoothstep(0.374, 0.9, bw));
      yTop -= 0.012 * uFiBeard2.y * sin(3.1416 * smoothstep(0.18, 0.84, bw));
      float under = smoothstep(yJaw - 0.028, yJaw - 0.013, r.y) * offNeck;      // it ends under the jaw, never on the neck
      // (the cheek's upper edge is feathered: the hair thins out up the cheek over a centimetre or two)
      float feather = mix(0.026, 0.013, full);
      float cheek = (1.0 - smoothstep(yTop - feather, yTop + 0.003, r.y + ed)) * smoothstep(0.06, 0.15, bw) * (1.0 - smoothstep(0.9, 1.0, bw)) * under;
      // round the mouth: one shield-shaped piece (wide at the mouth, narrower to the chin, its top under the nose
      // and drooping to the corners), of which a style wears the moustache, the chin, or both joined at the sides
      float tG = (r.y - fiChin2) / max(fiMouthY - fiChin2, 0.01);
      float wG = mwb * (1.0 - 0.42 * pow(clamp(1.0 - tG, 0.0, 1.0), 1.6));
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
      if (D > 0.003) {
        // stubble is a shadow in the skin, strongest on the chin and jaw, fading up the cheek; fine hairs close up,
        // one even soft tint from far. (A painted beard: shaded as the toon hair is.)
        float strokes = fiNoise(vec2(hp.x / 0.0009 + r.y * 110.0, hp.y / 0.0045)) - 0.5;
        float hairy = strokes * fiDet;
        float Dh = clamp(D + hairy * 0.9 * D * (1.0 - D) * 2.0, 0.0, 1.0);
        float halo = smoothstep(0.03, 0.5, D), core = smoothstep(0.42, 0.9, Dh);
        float aStub = dens * (0.45 * D + 0.3 * halo * D + 0.13 * smoothstep(0.5, 1.0, D)) * (1.0 + 0.45 * hairy);     // (as soft as its own edge: a halo round it made a box over the lip)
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
        vec3 sc = mix(col * 0.52, uHairK * 0.8, 0.5);
        col = mix(col, min(mix(sc, hc, full), vec3(1.0)), alpha * fiSk);
        // a beard is hair: it does not take the face's lift or the skin's light
        tnSkin *= 1.0 - alpha * full * core;
      }
      // the lips of a bearded mouth sit back in it: toned to the skin, no shine
      fiBeardK = (0.35 + 0.65 * full) * dens * max(uFiBeard.y, uFiBeard.z);
    }
    if (uFiBeard3.z > 0.0) {
      fiBeardK = 0.8;
      // his sideburn: the beard runs up in front of the ear into the haircut (uFiBeard3.w: he has one to run into)
      float sbA = (fiNoise(vec2(hp.x / 0.0014, r.y / 0.006)) - 0.5);
      float sbX = smoothstep(0.8, 0.87, bw + sbA * 0.05) * (1.0 - smoothstep(0.985, 1.03, bw));
      float sbK = sbX * smoothstep(fiEyeY - 0.016, fiEyeY - 0.006, r.y) * (1.0 - smoothstep(fiBrowY + 0.024, fiBrowY + 0.036, r.y)) * uFiBeard3.w * mix(1.0, mix(1.0, 0.5, smoothstep(fiEyeY + 0.002, fiBrowY + 0.02, r.y)), step(1.5, uFiLm3.z)) * fiFront * (1.0 - smoothstep(0.3, 0.7, hairM));
      col = mix(col, min(uHairK * (0.86 + 0.3 * sbA * fiDet), vec3(1.0)), sbK);
      tnSkin *= 1.0 - sbK; tnFace *= 1.0 - sbK;
    }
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
      col = mix(col, col * 0.45 + uHairK * 0.3, 0.7 * max(ck_, short_) * (1.0 - hairA) * smoothstep(-0.002, 0.005, bd));
      col *= 1.0 - 0.24 * (1.0 - hairA) * smoothstep(-0.0032, 0.0, bd);
      vec3 fn = normalize(vRestN);
      float lit = smoothstep(0.24, 0.5, dot(fn, normalize(vec3(0.3, 0.72, 0.62))));
      float underK = smoothstep(0.15, 0.75, -fn.y);
      float lipSh = fiBell(fiX, fiMw0 * 0.8) * fiBell(r.y - (fiLipBot - 0.004), 0.005);
      float vol = 0.84 + 0.18 * lit - 0.3 * underK - 0.2 * lipSh + (0.2 * strand + 0.13 * tuft) * mix(0.35, 1.0, fiDet);
      // a greying man's beard is dark hairs and white ones, most of the white on the chin: one flat mid grey is a mask
      float hMx = max(uHairK.r, max(uHairK.g, uHairK.b)), hL = dot(uHairK, fiY);
      float grey = (1.0 - smoothstep(0.18, 0.36, (hMx - min(uHairK.r, min(uHairK.g, uHairK.b))) / max(hMx, 1e-4))) * smoothstep(0.02, 0.06, hL) * (1.0 - smoothstep(0.5, 0.75, hL));
      float white = 0.6 * fiNoise(vec2(across / mix(0.00055, 0.0008, lon) + 31.0, hp.y / 0.02)) + 0.4 * fiNoise(vec2(across / 0.0019 + 7.0, hp.y / 0.03));
      float chinW = fiBell(fiAx, 0.026) * (1.0 - smoothstep(fiMouthY - 0.004, fiMouthY + 0.004, r.y));
      vec3 shine_ = vec3(0.015, 0.0135, 0.0125) * lit * (0.55 + 1.3 * strand) * (0.4 + 0.6 * fiDet);
      vec3 hk = uHairK * mix(1.0, mix(0.8 + 0.3 * chinW, mix(0.58, 1.5, smoothstep(0.46 - 0.12 * chinW, 0.74 - 0.12 * chinW, white)), 0.25 + 0.75 * fiDet), grey);
      vec3 hc = hk * vol + vec3(0.012, 0.010, 0.0085) * (lit + 0.5 + strand * fiDet) + shine_;
      col = mix(col, min(hc, vec3(1.0)), hairA);
      // hair takes neither the face's lift nor the skin's light
      tnSkin *= 1.0 - hairA; tnFace *= 1.0 - hairA; tnGrey = max(tnGrey, hairA * ${GREY_K});
    }
#endif

    // ── eyes and brows ──
    // (the lash line's colour: his brow's, warmed by his skin, never ink black on a light face)
    vec3 fiLashC = mix(uSkinTone * vec3(0.17, 0.1, 0.08), uFiBrowC * 0.25, 0.62);
    float fiEyeK = 0.0;
    for (int i = 0; i < 2; i++) {
      float s = i == 0 ? -1.0 : 1.0;
      vec2 e = vec2(s * (uFiLm1.y + uFiEye2.x), fiEyeY + uFiEye2.y);
      vec2 qb = vec2((fiX - e.x) * s, r.y - e.y);                 // +x towards his ear
      if (abs(qb.x) > 0.055 || abs(qb.y) > 0.06) continue;
      vec2 q = qb;
      q.y -= uFiEye.w * q.x;
      float w = uFiEye.x, t = q.x / w;
      // the socket's own shade: the eye sits in the face, under the brow
      float sock = fiBell(q.x, w * 1.2) * fiBell(q.y - uFiEye.y * 1.0, uFiEye.y * 1.5 + 0.003);
      col *= 1.0 - (0.05 + 0.36 * uFiEye3.y) * sock * fiSk;
      // THE EYE SITS IN SHADE (the lead, 25 Dec 2026): under the brow, deepest by the nose, thinning out over the lower lid
      float brow_ = uFiBrowA.x;
      float deep = fiBell(q.x + w * 0.35, w * 1.15) * smoothstep(-uFiEye.z - 0.007, 0.001, q.y) * (1.0 - smoothstep(brow_ - 0.011, brow_ + 0.001, q.y)) * smoothstep(0.006, 0.026, fiAx);     // (not across the nose: there it was a band from eye to eye)
      col = mix(col, col * vec3(0.56, 0.47, 0.46), min(deep * 1.1, 1.0) * mix(0.5, 1.0, smoothstep(0.0055, 0.0095, uFiEye.y)) * fiSk);      // (narrow eyes were lost in it)
      float inEye = 0.0;
      if (abs(t) < 1.35) {
        float k = sqrt(max(0.0, 1.0 - t * t));
        // the opening: its high point a little towards the nose, the lid's skin over the top of a hooded eye
        float peak = 1.0 - 0.2 * (t - 0.12) * (t - 0.12);
        // a round eye's top is a full arc; a narrow or single-lidded eye's is flatter, its inner corner dropped
        float topC = uFiEye.y * (1.0 - 0.34 * uFiEye3.x), botC = -uFiEye.z;
        float top0 = topC * pow(k, mix(1.05, 0.5, uFiEye4.x)) * peak * (1.0 - 0.45 * uFiEye4.y * smoothstep(-0.2, -1.0, t));
        float bot0 = botC * pow(k, mix(1.3, 0.8, uFiEye4.x));
        float op = uFiExA.x * (1.0 - uFiExD.w);
        float bot = mix(bot0, bot0 + (top0 - bot0) * 0.42, clamp(uFiExA.y, 0.0, 1.0));
        float top = mix(bot0, top0, clamp(op, 0.0, 1.0)) + max(0.0, op - 1.0) * uFiEye.y * 0.6 * k;
        top = max(top, bot);
        float topMax = max(top0, top);
        float inX = 1.0 - smoothstep(0.96, 1.0, abs(t));
        inEye = inX * smoothstep(bot - fiAA, bot + fiAA, q.y) * (1.0 - smoothstep(top - fiAA, top + fiAA, q.y));
        float lidZone = inX * smoothstep(bot0 - fiAA, bot0 + fiAA, q.y) * (1.0 - smoothstep(topMax - fiAA, topMax + fiAA, q.y));
        // the lids' skin over the rest opening (a blink, a heavy lid, a squint)
        col = mix(col, uSkinTone * 0.92, lidZone * (1.0 - inEye));
        // THE WHITE is a warm light grey, never paper: darker into its corners, a little pink in the one by the nose
        vec3 ew = mix(vec3(0.41, 0.38, 0.352), uSkinTone, 0.12) * mix(0.58, 1.0, pow(k, 0.7));
        ew = mix(ew, vec3(0.46, 0.22, 0.17), 0.5 * smoothstep(-0.7, -0.98, t));
        // THE IRIS SITS ON THE LOWER LID and the upper lid covers the top fifth of it (faceIdApply.ts sizes it to
        // the opening for that): white all the way round it is a stare. About 60% of its colour's strength
        // (Harry's lead, 25 Dec 2026: "too small, too flat and too bright"): dark under the lid, the light
        // gathering at its foot, a soft dark ring at its rim, one small light on the same side in both eyes
        float ir = uFiEye2.z;
        vec2 ic = vec2(uFiExA.z * s * w * 0.3, botC + ir * 0.97 + uFiExA.w * uFiEye.y * 0.34);
        vec2 qi = q - ic;
        float dI = length(qi) / ir, ih = qi.y / ir;
        vec3 irC = mix(vec3(dot(uFiIris, fiY)), uFiIris, 0.62);
        vec3 iris = irC * mix(1.35, 0.4, smoothstep(-0.8, 0.65, ih));
        iris *= mix(1.0, 0.86 + 0.28 * fiHash(vec2(floor(atan(qi.y, qi.x) * 9.0), 3.0)), 0.35 * fiDet * smoothstep(0.45, 0.65, dI));
        iris = mix(iris, irC * 0.17, smoothstep(0.64, 0.95, dI));
        iris = mix(iris, vec3(0.009, 0.007, 0.007), 1.0 - smoothstep(0.4, 0.54, dI));
        ew = mix(ew, iris, 1.0 - smoothstep(0.91, 1.05, dI));
        // the upper lid's shadow lies across the top of the eyeball, white and iris alike
        ew *= mix(0.26, 1.0, smoothstep(0.0, (topC - botC) * 0.56, top - q.y));
        float hl = length(vec2(qi.x * s - 0.3 * ir, qi.y - 0.3 * ir)) / ir;
        ew = mix(ew, vec3(0.92, 0.9, 0.87), (1.0 - smoothstep(0.09, 0.21, hl)) * 0.92);
        // the lids' rim: the skin round the opening turns in, a soft shade just outside it (heavier above),
        // so the eye reads set into the head, not stuck on it
        float rimD = max(max(bot - q.y, q.y - top), (abs(t) - 1.0) * w);
        float rim = (1.0 - smoothstep(0.0, 0.0026 + fiAA, rimD)) * step(0.0, rimD) * (1.0 - smoothstep(1.0, 1.25, abs(t)));
        col *= 1.0 - fiSk * rim * mix(0.12, 0.2, step(0.0, q.y));
        // the lid's own shade above the lash line, fading up to the fold: painted, not cut out
        float lt = (0.0008 + 0.0009 * uFiEye3.z) * (0.62 + 0.58 * smoothstep(-1.0, 1.0, t)) * (1.0 + 0.55 * uFiEye4.z * smoothstep(-0.3, 0.8, t));
        float ld = q.y - (top + lt * 0.6);
        col = mix(col, col * vec3(0.68, 0.56, 0.52), (1.0 - smoothstep(0.0, uFiEye.y * 0.4 + 0.0016, ld)) * step(0.0, ld) * (1.0 - smoothstep(0.75, 1.12, abs(t))) * 0.62 * fiSk);
        col = mix(col, ew, inEye);
        // the lash line on the upper lid's edge, heavier to the outer corner, soft on both sides
        float lash = (1.0 - smoothstep(lt * 0.6 - fiAA, lt * 1.25 + fiAA, abs(ld))) * (1.0 - smoothstep(0.98, 1.1, abs(t)));
        // a sloped eye's lash line runs on past the outer corner, along the slope: up on an upturned eye, down on a downturned one
        float wing = smoothstep(0.07, 0.15, abs(uFiEye.w)) * (1.0 - smoothstep(lt * 0.9 - fiAA, lt * 0.9 + fiAA, abs(q.y - lt * 0.4) + lt * 1.2 * smoothstep(1.0, 1.32, t))) * step(0.98, t) * (1.0 - step(1.32, t));
        // a woman's lashes (uFiEye4.z): the line runs on past the outer corner and sweeps up, tapering (a flick)
        float fk = smoothstep(0.82, 1.3, t);
        float fy = top + lt * 0.6 + uFiEye4.z * 0.0048 * fk * fk;
        float fw = lt * (1.25 - 0.95 * fk) + fiAA;
        float flick = uFiEye4.z * step(0.8, t) * (1.0 - smoothstep(1.26, 1.33, t)) * (1.0 - smoothstep(fw * 0.7, fw, abs(q.y - fy)));
        col = mix(col, fiLashC, max(max(lash, wing), flick) * 0.94);
        // the lower lid: a thin soft line under the outer two thirds
        float low = (1.0 - smoothstep(0.0002, 0.0007 + fiAA * 2.0, abs(q.y - bot + 0.0004))) * inX * smoothstep(-0.7, 0.1, t) * 0.34;
        col = mix(col, uSkinTone * vec3(0.5, 0.4, 0.37), low);
        // the fold above the lid; a hooded eye has the lid's soft shadow in its place
        float cy = topMax + uFiEye.y * 0.36 * k + 0.0012;
        float cr = (1.0 - smoothstep(0.0003, 0.0004 + fiAA * 2.0, abs(q.y - cy))) * (1.0 - smoothstep(0.7, 1.0, abs(t))) * uFiEye2.w * smoothstep(0.4, 0.8, op) * 0.5 * fiDet;
        col = mix(col, uSkinTone * 0.56, cr * fiSk);
        // a hooded eye: the lid's heavy fold sits on the lash line, a band of shade over the opening
        col *= 1.0 - 0.46 * uFiEye3.x * (1.0 - smoothstep(0.0, uFiEye.y * 0.75 + 0.002, q.y - topMax)) * step(topMax, q.y) * (1.0 - smoothstep(0.85, 1.2, abs(t))) * (1.0 - inEye) * fiSk;
        // the line under the eye (older, tired)
        float ue = (1.0 - smoothstep(0.0005, 0.0016, abs(q.y - (bot0 - 0.0058 - 0.002 * t * t)))) * (1.0 - smoothstep(0.45, 0.9, abs(t + 0.1)));
        col *= 1.0 - 0.24 * ue * uFiEye3.w * fiSk * (0.4 + 0.6 * fiDet);
        // a tear on his right cheek
        fiEyeK = max(fiEyeK, inEye);
      }
      // THE BROW (25 Dec 2026: "one smooth sausage shape for everyone"): square by the nose, up a straight line to a
      // bend, then down to a point; close up single hairs break its edge, upright by the nose and lying down the tail
      float xin = -1.0 + uFiBrowB.y, xout = xin + uFiBrowB.x;
      float bt = (qb.x / 0.021 - xin) / (xout - xin);
      if (bt > -0.15 && bt < 1.12) {
        float side = clamp(s * uFiExB.w, -1.0, 1.0);
        float up = uFiExB.x * (1.0 + side) + 0.5 * max(side, 0.0) * (1.0 - uFiExB.x);
        float sad = uFiExB.y, ang = uFiExB.z;
        float inner = (1.0 - bt) * (1.0 - bt);
        float pk = clamp(0.98 - 0.4 * uFiBrowB.w, 0.55, 0.8);
        float ba = bt / pk, bb = (1.0 - bt) / (1.0 - pk);
        float bh = clamp(0.5 + 0.5 * (bb - ba) / 0.2, 0.0, 1.0);
        float bend = mix(bb, ba, bh) - 0.2 * bh * (1.0 - bh);        // 0 by the nose, 1 at the bend, 0 at the tail's tip
        float yb = uFiBrowA.x + uFiBrowA.w * (bt - 0.5) + uFiBrowA.z * (1.25 * bend - 0.35) - (0.0012 + 0.3 * uFiBrowA.z) * smoothstep(pk, 1.0, bt)
          + up * 0.0092 + sad * (0.0105 * inner - 0.0035 * bt) - ang * (0.0105 * inner - 0.0035 * bt) - ang * 0.0018;
        // half its thickness: nearly even up to the bend, then away to the point
        float bth = 1.08 * uFiBrowA.y * mix(0.88, 1.0, smoothstep(0.0, 0.3, bt)) * mix(1.0, 0.34 * (1.0 - uFiBrowB.z) + 0.04, smoothstep(pk - 0.14, 1.0, bt));
        float dy = qb.y - yb;
        float bl = (xout - xin) * 0.021;
        float su = (bt * bl - dy * mix(0.4, 2.2, smoothstep(0.0, 0.75, bt))) / 0.0025;
        float sh_ = fiHash(vec2(floor(su), 1.0 + s)), sf = 1.0 - abs(2.0 * fract(su) - 1.0);
        float tuft = (0.6 * sh_ + 0.4 * sf - 0.5) * fiDet;
        float edge = bth * (1.0 + mix(0.2, 0.42, step(0.0, dy)) * tuft);
        float so = 0.0007 + fiAA;
        // (its inner end leans, the lower corner nearer the nose; its hairs stand up there)
        float in0 = bt * bl - 0.0028 * dy / max(bth, 1e-4) - 0.0028 * tuft;
        float ends = smoothstep(-so, so, in0) * (1.0 - smoothstep(0.985, 1.02, bt));
        float brow = ends * (1.0 - smoothstep(edge - so, edge + so, abs(dy)));
        // the brow ridge's soft shade just under it
        col *= 1.0 - 0.08 * ends * fiBell(dy + bth * 1.7, bth * 1.1) * fiSk * (1.0 - inEye);
        // a few lighter hairs inside it, and a thinner brow lets a little skin through
        vec3 bc = uFiBrowC * (1.0 + 0.55 * fiDet * step(0.7, sh_) * sf + 0.25 * smoothstep(0.0, bth, dy));
        brow *= mix(1.0, clamp(uFiMole.w, 0.0, 1.0), 0.5) * mix(0.86, 1.0, smoothstep(0.0, 0.25, bt));
        col = mix(col, bc, brow * (1.0 - inEye) * fiFront * (1.0 - fiProud));
      }
    }
    tfEyesK = max(tfEyesK, fiEyeK);
    if (uFiExD.z > 0.01) {
      float tr = uFiExD.z * (1.0 - smoothstep(0.0012, 0.002, length(vec2(fiX + (uFiLm1.y + uFiEye2.x) - 0.004, (r.y - (fiEyeY - 0.02)) * 0.55))));
      col = mix(col, vec3(0.85, 0.93, 1.0), tr * 0.7);
    }

    // ── the mouth ──
    // (never wider than from the middle of one eye to the middle of the other)
    float mw = min(fiMw0, uFiLm1.y * 0.9) * (1.0 + 0.16 * uFiExC.z + 0.1 * max(uFiExC.x, 0.0) - 0.09 * max(uFiExC.x, 0.0) * min(uFiExC.y, 1.0) - 0.12 * uFiExD.y - 0.26 * min(uFiExC.y, 1.0) * clamp(1.0 - uFiExC.z - 1.4 * max(uFiExC.x, 0.0), 0.0, 1.0));     // (an open mouth that neither smiles nor strains is round)
    float mu = fiX / mw;
    if (abs(mu) < 1.4 && abs(r.y - fiMouthY) < 0.035) {
      // a smile on one side: a smirk; the mouth's own set at rest, gone as an expression comes on
      float sm_ = uFiExC.x + uFiExC.w * mu + uFiEye4.w * (1.0 - min(1.0, 1.6 * abs(uFiExC.x))) * (1.0 - uFiExD.y) * (1.0 - min(1.0, 1.5 * uFiExC.y + uFiExB.z + uFiExB.y));
      float ku = sqrt(max(0.0, 1.0 - mu * mu));
      float y0 = fiMouthY + sm_ * mw * 0.34 * mu * mu - sm_ * 0.0015;
      float gap = uFiExC.y * 0.0185 * pow(ku, 0.6);
      float bow = 1.0 - 0.22 * exp(-(mu * mu) / 0.03);
      // how strongly his lips are coloured says how soft they are drawn too: a man's faint lips have no edge at all
      float soft = 1.0 - smoothstep(0.55, 0.9, uFiMouth.w);
      float upT = uFiMouth.y * mix(1.0, 0.82, soft) * pow(ku, 0.7) * bow * (1.0 - 0.35 * uFiExD.y) * (1.0 - 0.25 * max(uFiExC.x, 0.0)) * (1.0 - 0.4 * fiBeardK);
      float loT = uFiMouth.z * pow(ku, 0.85) * (1.0 - 0.35 * uFiExD.y) * (1.0 - 0.15 * max(uFiExC.x, 0.0)) * (1.0 - 0.2 * fiBeardK);
      float inM = 1.0 - smoothstep(0.95, 1.0, abs(mu));
      // the colour is gone before the corner (a corner that comes to a coloured point is lipstick)
      float fadeC = 1.0 - smoothstep(mix(0.8, 0.58, soft), 0.99, abs(mu));
      float v = r.y - y0;
      float se = 0.0008 + 0.0005 * soft + fiAA;                   // the lips' edge is soft: they are skin, not a sticker
      // a soft shade under the lower lip seats the mouth in the face
      col *= 1.0 - 0.42 * fiBell(mu, 0.62) * fiBell(v + gap + loT + 0.0036, 0.004) * fiSk;
      float upper = fadeC * smoothstep(-fiAA, fiAA, v) * (1.0 - smoothstep(upT - se, upT + se, v));
      // the lower lip: full just under the line, fading out to its lower edge
      float lv = (-gap - v) / max(loT, 1e-4);
      float lower = fadeC * step(0.0, lv) * (1.0 - smoothstep(mix(0.78, 0.25, soft), 1.0 + se / max(loT, 1e-4), lv));
      float inside = inM * (1.0 - smoothstep(-fiAA, fiAA, v)) * smoothstep(-gap - fiAA, -gap + fiAA, v) * step(0.0006, gap);
      // the lips: ONE colour picked to read on his skin (faceId.ts lipOn), mixed once; in a beard a touch darker, no
      // shine. The upper lip is in its own shade, the lower one takes the light. On deep skin the two differ, as they
      // do: the upper dark, the lower pinker
      vec3 lipC = mix(uSkinTone, uFiLip, uFiMouth.w) * (1.0 - 0.1 * fiBeardK);
      float lipDk = 1.0 - smoothstep(0.06, 0.24, dot(uSkinTone, fiY));
      vec3 lipU = lipC * mix(0.78, 0.74, lipDk);
      vec3 lipL = mix(lipC * (1.0 + 0.06 * soft), vec3(0.32, 0.125, 0.095), 0.46 * lipDk) * (mix(0.96, 1.0 + 0.08 * (1.0 - fiBeardK), smoothstep(-gap - loT, -gap - loT * 0.35, v)) + 0.1 * (1.0 - fiBeardK) * fiBell(mu, 0.45) * fiBell((v + gap + loT * 0.5) / max(loT, 1e-4), 0.28));
      col = mix(col, lipU, upper);
      col = mix(col, lipL, lower);
      vec3 mc = vec3(0.07, 0.016, 0.02);
      float th_ = min(0.003 + uFiExD.x * 0.004, gap * 0.45 + uFiExD.x * 0.004);
      float teeth = mix(0.25, 1.0, clamp(1.5 * max(uFiExC.x, 0.0) + uFiExC.z + 2.0 * uFiExD.x, 0.0, 1.0)) * smoothstep(0.15, 0.3, uFiExC.y + uFiExD.x) * (1.0 - smoothstep(th_ - fiAA, th_ + fiAA, -v)) * (1.0 - smoothstep(0.7, 0.9, abs(mu)));
      mc = mix(mc, vec3(0.86, 0.83, 0.78), teeth);
      col = mix(col, mc, inside);
      // the line between the lips: the skin's own deep shade, not a red one, soft and running out past the corners
      vec3 lineC = mix(uSkinTone * vec3(0.36, 0.25, 0.22), uFiLip * 0.24, 0.35 * (1.0 - soft));
      float line = (1.0 - smoothstep(0.0003, 0.0010 + fiAA * 1.6, abs(v))) * (1.0 - smoothstep(0.86, 1.08, abs(mu))) * (1.0 - step(0.0006, gap) * inM);
      col = mix(col, lineC, line * mix(0.86, 0.74, soft));
      // the corners: a soft dent in the cheek
      col = mix(col, col * vec3(0.72, 0.62, 0.59), exp(-dot(vec2((abs(mu) - 1.03) * mw, v), vec2((abs(mu) - 1.03) * mw, v)) / 0.0000075) * 0.6 * fiSk);
    }
  }
`;

/** The colour of a man's hair on his own head (after the canvas): his colour, the strands painted in the file kept, a soft shine across them. */
export const FI_HAIR = /* glsl */ `
  if (uFiHair.x >= 0.0) {
    float cl = clamp(uFiHair.y, 0.0, 1.0);
    float up_ = smoothstep(0.45, 0.8, abs(vRestN.y));
    float ang = atan(r.x - uFiLm1.x, r.z - uFiBeard3.x) * 0.1;
    vec2 st = mix(vec2(ang / 0.0016, r.y / 0.024), vec2(r.x / 0.0016, r.z / 0.024), up_);
    vec2 lk = mix(vec2(ang / 0.0065, r.y / 0.05), vec2(r.x / 0.0065, r.z / 0.05), up_);
    float fine = fiNoise(st) - 0.5, lock = fiNoise(lk) - 0.5;
    float curl = fiNoise(vec2(r.x + r.z, r.y - r.x) / 0.0028) + 0.6 * fiNoise(vec2(r.x - r.z, r.y + r.z) / 0.005) - 0.8;
    float fl = clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) / uHairL, 0.45, 1.75);     // the file's own strands
    float str = mix(1.0 + (0.34 * fine + 0.3 * lock) * mix(0.4, 1.0, fiDet), 1.0 + 0.8 * curl * mix(0.35, 1.0, fiDet), cl) * mix(1.0, fl, 0.5 * smoothstep(0.75, 1.0, hairM));
    float ny = vRestN.y;
    float band = smoothstep(0.22, 0.44, ny + 0.16 * lock) * (1.0 - smoothstep(0.56, 0.82, ny + 0.16 * lock)) * mix(1.0, 0.35, cl) * uShade.z;
    vec3 hb_ = uHairK * mix(0.6, 1.02, smoothstep(-0.1, 0.65, ny)) * str;
    hb_ = hb_ * (1.0 + 0.75 * band * (0.75 + fine)) + (uHairK * 0.4 + vec3(0.026, 0.024, 0.024)) * band * (0.5 + 0.7 * fine + 0.3);
    // clipped sides are short hair with skin showing through, more of it the lower they go, not a painted swimming cap
    float thin_ = step(1.5, uFiLm3.z) * (1.0 - smoothstep(0.05, 0.45, uFiHair.x)) * (1.0 - smoothstep(uFiLm1.z - 0.01, uFiLm1.w + 0.085, r.y)) * (1.0 - smoothstep(0.35, 0.7, uHairCut.x));
    float grain_ = mix(0.5, clamp(0.5 + 1.5 * mix(fine + 0.5 * lock, curl, cl), 0.0, 1.0), fiDet);
    col = mix(col, min(hb_, vec3(1.0)), hairM * (1.0 - 0.62 * thin_ * (1.15 - grain_)));
  } else {
    float sheen = smoothstep(0.25, 0.4, vRestN.y) * (1.0 - smoothstep(0.62, 0.78, vRestN.y));
    vec3 flat_ = uHairK * mix(0.85, 1.0, smoothstep(0.0, 0.6, vRestN.y));
    col = mix(col, min(flat_ * (1.0 + 0.9 * sheen) + sheen * 0.04, vec3(1.0)), hairM);
  }
`;
