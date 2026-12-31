/**
 * STYLE A — the toon body material (Harry, 9 Oct 2026: picked 7/10, "SOOOO
 * much better than realistic"). The Blender recipe (tools/styletest/render.py,
 * option A) brought to the phone, on the scene's OWN lights (no new lights),
 * under the scene's own post and LUT:
 *
 *   - stepped light: each light's N·L becomes 3 bands (shadow side, a warm
 *     mid band, a warm lit band), so form reads as flat painted shapes;
 *   - the shadow side's sky/ambient light a touch cooler (Style A's purple shadow);
 *   - a warm rim on the lit edge (golden hour);
 *   - the ink outline is the body's inverted hull (people3d.ts outlineMaterial,
 *     one extra draw of the same mesh: cheaper on a phone than a full-screen
 *     edge pass, which needs a depth/normal pass of the whole scene);
 *   - a textured, recolourable kit: the body's texture keeps the cloth's own
 *     folds as grey, a mask texture says kit / skin / hair; the shirt, shorts,
 *     socks and boots take the club's colours by rest-pose height; the trim
 *     colours the collar, cuffs, shorts hem and sock tops; the number on the
 *     back; a badge on the chest (a crest picture if given, else a shield in
 *     the club's colours);
 *   - managers and staff: the same body in a suit (coat and trousers, white
 *     shirt, tie, black shoes), never a kit.
 *
 * The body shader's own uniforms (people3d.ts FRAG_HEAD) are shared, so
 * dressPerson3d paints a toon body exactly as any other 3D person.
 */
import type * as THREE from "three";
import { SMALL_INK } from "../smallMen";
import { INK_HEAD, INK_BODY } from "./tattooInk";
import { GREY_K, FI_HEAD, FI_CANVAS, FI_DRAW } from "./faceIdShader";

type Three = typeof import("three");

/** The three bands, on N·L (0..1). Shared with tests (tests/star/toonPeople.mts). */
export const TOON_BANDS = { shadowBelow: 0.08, midBelow: 0.42, mid: [0.62, 0.55, 0.5] as const, lit: [1.06, 1.0, 0.9] as const };

/** What one light's N·L becomes (the GLSL below does the same). */
/** The soft look (Harry, 9 Oct: "no dark band across the face"): two bands with a soft edge. */
export const TOON_SOFT = { low: [0.42, 0.38, 0.44] as const, lit: [1.04, 0.98, 0.9] as const, edge: [0.1, 0.32] as const };

export function toonBand(dotNL: number): readonly [number, number, number] {
  if (dotNL < TOON_BANDS.shadowBelow) return [0, 0, 0];
  if (dotNL < TOON_BANDS.midBelow) return TOON_BANDS.mid;
  return TOON_BANDS.lit;
}

/**
 * THE SKIN'S PAINT (tnSkinOf in TOON_HEAD below; Harry 23 Oct 2026, measured on the bench's skin sheet,
 * /star-3d-bench-dev/skin + scripts/bench3d/skin.mjs). Skin = the picked tone × the file's own
 * light and dark (relative to its skin average) ^ `shade`, kept between `lo` and `hi`, with `hue`
 * of the file's own colour left in (lips and cheeks a touch warmer; 0 = none, 1 = the old way).
 * `?skinpaint=0` on any page shows the old paint (the tone as a ratio on every colour channel).
 */
export const TOON_SKIN_PAINT = { shade: 0.85, lo: 0.35, hi: 1.3, hue: 0.2 } as const;

const v3 = (a: readonly number[]) => `vec3(${a.map((x) => x.toFixed(3)).join(", ")})`;

const TOON_HEAD = `
uniform sampler2D uMask;
uniform float uSuit;
uniform vec3 uSuitCoat, uSuitTrousers, uSuitShirt, uSuitTie, uShoes;
uniform vec3 uBoot2, uBoot3, uBoot4; // the boot's sole, accent (heel + flash), studs (lib/star/wearables.ts BootLook)
uniform vec4 uBootK;      // heel on, flash on, the ankle joint's rest z, on (0: one colour, as every boot before 28 Nov 2026)
uniform vec4 uKit2;       // collar y, shorts low y, sleeve t, no stripe down the shorts (0/1)
uniform vec4 uHairCut;    // people presets (lib/star/people/presets.ts): scalp hair → skin, beard → skin, stubble, scalp pattern (1 waves, 2 cornrows); 0 = as modelled
uniform float uShaven;    // 1 = a shaved head: no hair above his brows
uniform float uSoftHair;  // 1 = a head sculpted by tools/heads3d: clean skin under a soft hair mask, mixed as it is (no crisp edge)
uniform sampler2D uBadge;
uniform float uBadgeOn;   // 0 none, 1 shield, 2 picture
uniform vec4 uShade;      // soft bands (0/1, to 2 = round), face lift, hair sheen (0/1), -
uniform vec2 uJaw;        // the shade under his jaw, close up (matchBuild.ts): the chin's height, how strong (0: none)
uniform sampler2D uName;
uniform float uNameOn;
uniform vec4 uNameBox;    // the name on the back: centre x, centre y, width, height
uniform vec4 uFrontNum;   // the small number on his right chest: x, y, size, on
uniform vec2 uNeckY;      // the shirt's edge round the neck: the collar line's height and how far above it the edge is at the back (clothes/outfits.ts), 0 = not measured
uniform vec4 uPattern;    // kind (0 plain, 1 stripes, 2 hoops, 3 halves, 4 sleeves), stripe width, -, -
uniform vec3 uPat2;       // the pattern's second colour
uniform vec4 uCloth;      // weave strength, seam darkness, skin shade (long sleeves over skin), cloth form (0 = off, as it was; the people-options test)
uniform vec4 uHome;       // Home light (0/1), ink edge, brightest a pixel may be, - (HOME_LIGHT)
uniform vec3 uHomeSun;    // Home's sun, in view space
uniform vec4 uSmall;      // a small man (smallMen.ts): flat cel (0/1), skin/hair map mip bias, the left ankle joint's rest x and z
uniform vec3 uHomeSky, uHomeGnd, uHomeSunC; // the light's own colours times strength (HOME_LIGHT; in a match MATCH_LIGHT)
uniform vec4 uHomeK;      // a match man (0/1), the sun kept in the stand's shade, the side away from the sun, -
#define TN_PERSON
float tnInSun = 1.0;      // does the sun reach him here (look/bakedLight.ts writes it)
float tnLitEdge = 0.0;
float tnFace = 0.0;       // this point is face skin (set before the lights)
uniform vec4 uDarkSkin;   // TOON_DARK_SKIN: sheen, edge light, shade lift, on (0 = as it was)
uniform vec4 uSkinFx;     // TOON_SKIN: mark skin for the post (0/1), probe (0/1/2), white balance on skin (0..1), even paint (0/1)
uniform vec4 uRimFx;      // TOON_RIM: colour (linear), strength
uniform vec3 uRimDirV;    // TOON_RIM: where it comes from, in the camera's own frame
uniform vec4 uTfOn;       // the moving face (TOON_FACE): on (0/1), blink (0 open .. 1 shut), mouth open (0..1), mouth wide (0..1)
uniform vec4 uTfEyeR, uTfEyeL; // each eye opening: centre x, y, half width, half height (rest metres)
uniform vec4 uTfGaze;     // gaze x, y (-1..1), upper lid open (1 = as painted, under 1 heavier), lower lid up (0..1)
uniform vec4 uTfMouth;    // the mouth: centre x, the line between the lips (y), half width, thrown wide open (a roar, 0..1)
uniform vec4 uTfIrisA;    // each iris's centre: his right x, y, his left x, y (rest metres)
uniform vec2 uTfIrisB;    // each iris's radius (0 = not measured)
uniform float uIrisBrown; // 1 = his painted iris in brown (a blue or green one only goes with fair skin and hair that is not black)
vec3 tnIrisOf(vec3 c) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); float k = 1.0 - smoothstep(0.3, 0.55, l); return mix(mix(c, l * vec3(0.84, 1.0, 1.2), 0.62 * k * (1.0 - uIrisBrown)), l * vec3(1.75, 0.86, 0.42), uIrisBrown * k); }   // (a painted one is a loud blue-green: calmed to a grey blue)
uniform sampler2D uTfSheet; uniform vec2 uTfEyes; // the eye sheet, and this head's row in it (-1: none), one over how many rows
uniform float uTfSmile;   // the corners of the painted mouth: up (a smile, to 1) or down
uniform vec3 uTfWhite, uTfLidC, uTfLash; // the eye white, the lid (the picture's own skin, linear), the lash line
float tnGrey = 0.0;       // grey hair (scalp, brows, beard): kept grey in warm light (hair.ts GREY_LIT)
float tnSkin = 0.0;       // this point is bare skin (face, neck, arms, hands): set in the body
float tfEyesK = 0.0;      // this point is in a moving face's eye (TOON_FACE)
float tnRegion = 0.0;     // the probe's region (uSkinFx.y 2): 1 face, 2 neck, 3 upper arm, 4 forearm, 5 hand
float tnHair = 0.0, tnHairPaint = 1.0; vec3 tnHairCol = vec3(0.02);   // how much of this point is his hair, and its painted light
float tnTone = 0.0;       // skin, or a moving face's eye: lit and tone-mapped as skin (white balance, the post's skin curve)
// The skin's share of a light's colour: a warm lamp or sun lights skin a little less warm than it lights
// cloth (a camera's white balance on faces), so a golden-hour face stays the tone that was picked.
vec3 tnSkinLight(vec3 c) { return mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), tnTone * uSkinFx.z); }
// HAIR'S SHADE SIDE (Dec 2026; "the sides go flat black", "looks like two hair colours"): the side away from the sun is brought
// most of the way up to the lit side, so gold hair is not dark brown there, nor ginger dark red; and black hair shows its paint by a
// soft shine from the light that falls on it. lit: his light times his colour; sky: the sky's share of it; sun: the sun's full strength.
vec3 tnHairLight(vec3 o, vec3 lit, float sky, float sun) {
  if (tnHair < 0.02) return o;
  vec3 k = max(tnHairCol, vec3(1e-3)); float e = dot(lit, vec3(0.3333)) / dot(k, vec3(0.3333)), dark = 1.0 - smoothstep(0.02, 0.12, dot(k, vec3(0.3333)));
  float up = mix(e, sky + 0.6 * sun, 0.84 * (1.0 - dark)) / max(e, 1e-4);
  o *= mix(1.0, clamp(up, 1.0, 4.5), tnHair);
#ifdef TOON_OWN_HAIR
  o += tnHair * dark * (0.6 * e + 0.4 * (sky + 0.5 * sun)) * 0.017 * clamp(tnHairPaint * 1.5 - 0.35, 0.1, 2.4) * vec3(1.0, 0.86, 0.76);   // (never pure black)
#endif
  return o + tnHair * dark * e * 0.011 * clamp(tnHairPaint * 1.6 - 0.5, 0.15, 1.8) * mix(vec3(1.0, 0.92, 0.86), k / max(max(k.r, k.g), k.b), 0.35);
}
// THE SKIN'S PAINT (TOON_SKIN_PAINT, Harry 23 Oct 2026: "fix this skin colour issue"): the picked tone,
// shaded by how light or dark the file's own skin is at this point (its painted shading, brows' edge,
// lips, nose), with only a little of the file's own hue (the painted cheeks, ears and chin were redder or
// paler than the arms, and the old per-channel ratio carried that across onto every tone). Too bright
// for the screen: brought down as one, so it keeps its hue (the old per-channel cap turned light skin yellow).
vec3 tnSkinOf(vec3 c) {
  if (uSkinFx.w < 0.5) return min(c * uSkinK, vec3(1.0));
  const vec3 Y = vec3(0.2126, 0.7152, 0.0722);
  float la = max(dot(uSkinAvg, Y), 1e-4);
  float l = max(dot(c, Y), 1e-5);
  float sh = clamp(pow(l / la, ${TOON_SKIN_PAINT.shade.toFixed(3)}), ${TOON_SKIN_PAINT.lo.toFixed(3)}, ${TOON_SKIN_PAINT.hi.toFixed(3)});
  vec3 hue = clamp((c / l) / (uSkinAvg / la), vec3(0.6), vec3(1.6));
  vec3 a = uSkinTone * sh * mix(vec3(1.0), hue, ${TOON_SKIN_PAINT.hue.toFixed(3)});
  float m = max(a.r, max(a.g, a.b));
  return m > 1.0 ? a / m : a;
}
#ifdef TN_ACES_SCREEN
// Drawn straight to the screen through three's own ACES (Home, the signing and office, Low): skin is
// handed over so that ACES gives it the curve by brightness only (its hue kept), the same as the post
// passes give it. ACES's own matrices and curve, solved backwards.
const mat3 tnAcesIn = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
const mat3 tnAcesOut = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
const mat3 tnAcesInInv = mat3(vec3(1.764741, -0.147028, -0.036337), vec3(-0.675778, 1.160252, -0.162436), vec3(-0.088963, -0.013224, 1.198773));
const mat3 tnAcesOutInv = mat3(vec3(0.643038, 0.059269, 0.005962), vec3(0.311187, 0.931436, 0.063929), vec3(0.045775, 0.009295, 0.930118));
vec3 tnRrt(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
vec3 tnRrtInv(vec3 y) {
  vec3 a = 1.0 - 0.983729 * y, b = 0.0245786 - 0.4329510 * y, c = -(0.000090537 + 0.238081 * y);
  return (-b + sqrt(max(b * b - 4.0 * a * c, vec3(0.0)))) / (2.0 * a);
}
vec3 tnSkinPreTone(vec3 c) {
  float e = toneMappingExposure / 0.6;
  float m = max(max(c.r, c.g), c.b);
  if (m < 1e-5) return c;
  float g = clamp(tnAcesOut * tnRrt(tnAcesIn * vec3(m * e)), 0.0, 1.0).r;
  vec3 want = c * (g / m);
  vec3 v = tnRrtInv(clamp(tnAcesOutInv * want, 0.0, 1.01));
  return (tnAcesInInv * v) / e;
}
#endif
vec3 toonStep(float d) {
#ifdef TOON_OWN_HAIR
  // hair sculpted into a woman's head: one soft slope from light to shade, broken up along the strands painted on it (no hard band)
  if (tnHair > 0.5) return mix(${v3(TOON_SOFT.low)}, ${v3(TOON_SOFT.lit)}, smoothstep(-0.25, 1.05, d + 0.34 * (tnHairPaint - 1.0)));
#endif
  if (uShade.x > 0.5) {
    // two soft bands: the shade side stays warm and readable, never a hard dark stripe
    // the face's lift (no dark band across it) on all bare skin with the even paint: the neck, arms and
    // hands took the shade band while the face sat in the lit one, so they read a darker, different skin
    float tnRound = max(uShade.x - 1.0, 0.0) * (1.0 - 0.7 * max(tnFace, tnSkin));   // (over 1: that much rounder, a slope from light to shade in place of the band: your own man close up, matchBuild.ts)
    float dd = clamp(d + max(tnFace, tnSkin * uSkinFx.w) * uShade.y, 0.0, 1.0);
    return mix(${v3(TOON_SOFT.low)}, ${v3(TOON_SOFT.lit)}, smoothstep(${TOON_SOFT.edge[0].toFixed(3)} - 0.3 * tnRound, ${TOON_SOFT.edge[1].toFixed(3)} + 0.55 * tnRound, d + (dd - d) * (1.0 - 0.45 * tnRound)));
  }
  return d < ${TOON_BANDS.shadowBelow.toFixed(3)} ? vec3(0.0) : d < ${TOON_BANDS.midBelow.toFixed(3)} ? ${v3(TOON_BANDS.mid)} : ${v3(TOON_BANDS.lit)};
}`;

/**
 * THE FACE THAT MOVES (B5, 20 Oct 2026; toon/face.ts drives it). On a person
 * made with a face (cut scenes, the Home player), over the head's own painted
 * eyes and mouth, worked out per pixel from where the point sits on the head
 * (the measured spots, toon/faceLandmarks.ts), no picture and no extra draw:
 *   - the painted iris moves where he looks: each eye pixel shows the head's
 *     own picture from where the iris came from (its slope from this pixel's
 *     own screen derivatives); what it uncovers is the eye's white;
 *   - the eyelids: the upper lid comes down (a blink, a heavy look) with a
 *     lash line on its edge; the lower lid comes up in a smile or a squint;
 *   - the mouth opens: a dark opening with the upper teeth, as wide as the lips. A roar (uTfMouth.w) opens it
 *     twice as deep, with the tongue in it and the lower lip drawn again under it.
 * Off (uTfOn.x 0) on every other person: the head exactly as painted.
 */
/** The eye sheet (public/star/people3d/eyes.webp, tools/faces3d/bake.py eyes): a cell's size in dots, and how many half widths and heights of the eye it reaches. */
const EYE_SHEET = { cell: [96, 64], reach: [1.6, 2.3] } as const;
const TOON_FACE = `
  if (uTfOn.x > 0.5) {
  // (a uniform's branch: the slopes below are taken by every pixel of this person, so they stay valid;
  // everyone without a moving face skips all of it)
  // where on the head's picture a rest-pose step (metres) lands, from this pixel's own slopes
  vec2 tfDx = dFdx(r.xy), tfDy = dFdy(r.xy), tfUx = dFdx(vMapUv), tfUy = dFdy(vMapUv);
  float tfDet = tfDx.x * tfDy.y - tfDy.x * tfDx.y;
  float tfAA = max(fwidth(r.y), 0.00005);
  if (vRestN.z > 0.12 && r.y > uFaceF.x - 0.01 && r.z > uNeck.z) {   // (the front of him only: long hair at the back has insides that face forward)
    for (int i = 0; i < 2; i++) {
      vec4 E = i == 0 ? uTfEyeR : uTfEyeL;
      vec2 q = (r.xy - E.xy) / E.zw;
      if (abs(q.x) > 1.5 || abs(q.y) > 2.1) continue;
      // the opening: an almond inside the painted eye's box
      float tx = clamp(q.x / 1.12, -1.0, 1.0);
      float kx = sqrt(max(0.0, 1.0 - tx * tx));
      float topY = kx * 1.1, botY = -kx * 1.06;
      float aq = tfAA / E.w;
      float inX = 1.0 - smoothstep(1.08, 1.15, abs(q.x));
      float inEye = inX * smoothstep(botY - aq, botY + aq, q.y) * (1.0 - smoothstep(topY - aq, topY + aq, q.y));
      // where he looks: his own painted iris slides behind his own painted lids (the eye sheet, face.ts: a row a head). It was the head's
      // picture bent by this pixel's own slopes, which break at every seam of the face: the iris came apart in shards (28 Dec 2026)
      vec2 gz = vec2(uTfGaze.x * E.z * 0.24, uTfGaze.y * E.w * 0.16);
      if (uTfEyes.x >= 0.0 && abs(q.x) < ${EYE_SHEET.reach[0].toFixed(2)} && abs(q.y) < ${EYE_SHEET.reach[1].toFixed(2)}) {
        vec2 px = vec2(${(0.5 / EYE_SHEET.cell[0]).toFixed(5)}, ${(0.5 / EYE_SHEET.cell[1]).toFixed(5)});
        vec2 c0 = clamp(vec2(0.5 + q.x * ${(0.5 / EYE_SHEET.reach[0]).toFixed(5)}, 0.5 - q.y * ${(0.5 / EYE_SHEET.reach[1]).toFixed(5)}), px, 1.0 - px);
        vec2 q1 = q - gz / E.zw;
        vec2 c1 = clamp(vec2(0.5 + q1.x * ${(0.5 / EYE_SHEET.reach[0]).toFixed(5)}, 0.5 - q1.y * ${(0.5 / EYE_SHEET.reach[1]).toFixed(5)}), px, 1.0 - px);
        float ix = float(i) * 2.0;
        vec4 eb = textureLod(uTfSheet, vec2((ix + c0.x) * 0.25, (uTfEyes.x + c0.y) * uTfEyes.y), 0.0);
        vec4 ei = textureLod(uTfSheet, vec2((ix + 1.0 + c1.x) * 0.25, (uTfEyes.x + c1.y) * uTfEyes.y), 0.0);
        // (behind the lids: never over the lash line)
        float under = smoothstep(0.12, 0.3, dot(eb.rgb, vec3(0.2126, 0.7152, 0.0722))) * eb.a;
        vec3 eye = mix(eb.rgb, tnIrisOf(ei.rgb), ei.a * under);
        inEye = max(inEye * step(0.5, eb.a), eb.a);
        tnSkin *= 1.0 - eb.a;
        col = mix(col, eye, eb.a);
      }
      // the lids: the upper one down to its edge (a lash line on it), the lower one up
      float open = clamp((1.0 - uTfOn.y) * uTfGaze.z, 0.0, 1.0);
      float edge = mix(botY - 0.05, topY + 0.12, open);
      float lidU = inX * smoothstep(edge - aq, edge + aq, q.y) * step(q.y, topY + 0.2);
      // (coming down, it takes the painted lashes round the eye with it)
      { float bx = q.x / 1.42, bk = 1.0 - bx * bx - pow(max(q.y - edge, 0.0) / (1.75 - edge), 2.0);
        lidU = max(lidU, smoothstep(0.0, 0.2, uTfOn.y) * step(edge, q.y) * smoothstep(0.0, 0.2, bk)); }
      float low = mix(botY - 0.1, botY + 0.7 * kx, uTfGaze.w);
      float lidL = inX * (1.0 - smoothstep(low - aq, low + aq, q.y)) * step(botY - 0.2, q.y) * step(0.02, uTfGaze.w);
      vec3 lidC = tnSkinOf(uTfLidC);
      float lid = max(lidU, lidL * step(0.02, uTfGaze.w)) * step(open, 0.985);
      col = mix(col, lidC, lid);
      tfEyesK = max(tfEyesK, inEye * (1.0 - lid));   // (a shut eye is skin all through: it had a dark ring where the eye's own light stopped)
      tnSkin = max(tnSkin, lid);   // a lid is skin: the skin's own light and tone curve
      float lash = inX * (1.0 - smoothstep(0.1, 0.18, abs(q.y - edge + 0.05))) * step(open, 0.97) * step(-1.05, q.y) * step(q.y, topY + 0.1);
      col = mix(col, uTfLash, lash * 0.9);
    }
    // the corners of the painted mouth go up with a smile and down with a frown: the picture itself is bent there (its own
    // line and shade), and only its light and dark is carried over, so his stubble and lines stay where they are
    if (abs(uTfSmile) > 0.01 && abs(tfDet) > 1e-16) {
      float cu = (r.x - uTfMouth.x) / max(uTfMouth.z, 0.02), cv = r.y - uTfMouth.y;
      float bend = clamp(cu * cu - 0.28, -0.3, 1.0) * (1.0 - smoothstep(1.25, 1.9, abs(cu))) * (1.0 - smoothstep(0.008, 0.021, abs(cv)));
      vec2 d = vec2(0.0, -0.008 * uTfSmile * bend);
      vec2 s = vec2(tfDy.y * d.x - tfDy.x * d.y, -tfDx.y * d.x + tfDx.x * d.y) / tfDet;
      vec2 uv2 = vMapUv + tfUx * s.x + tfUy * s.y;
      vec4 mk2 = textureGrad(uMask, uv2, tfUx, tfUy);
      float keepK = (1.0 - smoothstep(0.02, 0.3, max(hairM, mk2.b))) * (1.0 - smoothstep(0.1, 0.5, mk2.r));
      vec3 was = tnSkinOf(texture2D(map, vMapUv).rgb), now = tnSkinOf(textureGrad(map, uv2, tfUx, tfUy).rgb);
      col *= mix(vec3(1.0), clamp(now / max(was, vec3(0.004)), 0.35, 2.6), keepK * step(0.0001, abs(bend)));
    }
    // the mouth: a dark opening between the lips, the upper teeth in it
    float op = uTfOn.z, ga = uTfMouth.w;
    if (op > 0.01 && vRestN.z > 0.25 - 0.4 * ga) {
      float mw = uTfMouth.z * (0.78 + 0.22 * uTfOn.w);
      mw = mix(mw, clamp(mw, 0.025, 0.03), ga);
      float u = (r.x - uTfMouth.x) / mw;
      if (abs(u) < 1.0) {
        float ku = sqrt(1.0 - u * u);
        float v = r.y - uTfMouth.y - ga * (0.004 * u * u - 0.0012);
        float top = (0.0004 + op * 0.0022) * pow(ku, 0.6);
        // thrown open it goes as deep as this chin has room for
        float deep = clamp((uTfMouth.y - uFaceF.x) * 0.42 - 0.0068, 0.006, 0.0125);
        float bot = -(op * 0.0098 + ga * deep) * pow(ku, mix(0.75, 0.66, ga));
        float m = smoothstep(bot - tfAA, bot + tfAA, v) * (1.0 - smoothstep(top - tfAA, top + tfAA, v));
        vec3 mc = mix(vec3(0.07, 0.016, 0.02), vec3(0.2, 0.05, 0.055), smoothstep(bot, top, v) * 0.5);
        // a mouth thrown open is dark inside, on every skin (on dark skin a light one read as a tongue put out),
        // with the tongue low in it
        mc *= 1.0 - 0.78 * ga;
        float tg = ga * (1.0 - smoothstep(0.7, 1.0, length(vec2(u / 0.58, (v - bot) / max(-bot * 0.46, 1e-4)))));
        mc = mix(mc, vec3(0.2, 0.036, 0.04), tg);
        // the upper teeth: a band just under the top lip, once the mouth is open enough to show them
        float th = 0.0016 + ga * 0.0012;
        float teeth = step(0.22, op) * (1.0 - smoothstep(th - tfAA, th + tfAA, top - v)) * (1.0 - smoothstep(0.62, 0.86, abs(u)));
        mc = mix(mc, vec3(0.8, 0.77, 0.72), teeth);
        float lipK = max(min(1.0, ga * 1.6), 0.7 * smoothstep(0.2, 0.6, op));
        if (lipK > 0.01) {
          // the lower lip, under the opening (his own painted one is in it now)
          float lt = mix(0.0044, 0.0056, ga) * pow(ku, 0.7);
          float lip = (1.0 - smoothstep(bot - tfAA, bot + tfAA, v)) * smoothstep(bot - lt - 0.0009 - tfAA, bot - lt + 0.0004, v);
          col = mix(col, uSkinTone * vec3(0.8, 0.5, 0.5), lip * lipK * 0.85);
        }
        col = mix(col, mc, m);
      }
    }
  }
  }
`;

/** After map_fragment: the kit, skin, hair, suit, number and badge. Then the
 *  accessories (people3d.ts's own, appended by patchToonBody). */
/** Where the painted sleeve ends along the upper arm: the length measured on the file (kit.sleeveT) is the middle of its soft edge. */
const TOON_BODY = `
#define TN_CUFF (uKit2.z + 0.02)
{
  vec3 r = vRest;
  vec3 c = diffuseColor.rgb;
  vec3 mk = texture2D(uMask, vMapUv).rgb;
#ifdef TOON_BEARD
  // the beard sewn on (beardShell.ts): plain skin of his tone under its hair, whatever the file's picture has there
  if (vBeard.x > 50.0) { mk = vec3(0.0, 1.0, 0.0); c = uSkinAvg; }
#endif
  float kit = mk.r, skin = mk.g, hairM = mk.b;
  // below the chin every point is kit, skin or hair: a soft mask edge (the collar, the cuffs) is
  // shared out between them, so the model's own baked colour never shows as a thin line
  float mTot = kit + skin + hairM;
  if (r.y < uFaceF.x - 0.02 && mTot > 0.05 && mTot < 1.0) { kit /= mTot; skin /= mTot; hairM /= mTot; }
  // and a torso point the mask missed altogether is cloth (the model's own red shirt showed through)
  else if (mTot <= 0.05 && r.y < uKit2.x + 0.035 && abs(r.x) < 0.3 && r.y > uLines.y) kit = 1.0;
  // the generated model's own red shirt, where the mask calls it skin (a few texels at the collar and
  // the hem: the thin red line): far redder than any skin (skin's red is under 3× its green)
  if ((r.y < uFaceF.x - 0.02 || (r.y < uFaceF.x + 0.03 && r.z < uNeck.z)) && c.r > 5.0 * c.g && c.r > 4.0 * c.b && c.r > 0.06) { kit = 1.0; skin = 0.0; hairM = 0.0; }
  // well above the collar nothing is kit, nor is the jaw's underside (it faces down and overhangs the
  // collar: the chin is only ~2.5 cm above the collar line): the mask's kit specks round the jaw and
  // chin took the shirt's colour (a white rim under the chin in a white kit, a red one in a red kit)
  if (uSkinFx.w > 0.5 && kit > 0.0 && (r.y > uKit2.x + 0.03 || (r.y > uKit2.x - 0.015 && vRestN.y < -0.2 && r.z > uNeck.z + 0.03))) { skin = min(1.0, skin + kit * (1.0 - hairM)); kit = 0.0; }
  // a suit head's shirt collar, its points and the tie's knot stand up round the front of the neck, above the
  // collar line, and its mask calls them skin: painted the skin tone (and then the drawn face's even skin) they
  // read as skin running down into the suit (Harry, 20 Nov 2026). There the file's own paint tells them apart:
  // the shirt is pale and grey, the knot red, skin is warm.
  // (only on a head modelled in its suit: a kit head in a painted tracksuit has no collar there, and its jaw's shade is not cloth)
  float tnCollar = 0.0, tnKnot = 0.0, tnCoat = 0.0;
  if (uSuit > 1.5) {
    float cMx = max(c.r, max(c.g, c.b)), cSat = (cMx - min(c.r, min(c.g, c.b))) / max(cMx, 1e-4);
    // skin is warm in every head's own paint (red well over blue); a shirt (white, blue-white, its shadows) and a
    // coat (grey, navy, black) are not. Told apart by warmth, not by brightness: a shirt's blue shadow was left as
    // skin, a ragged patch up to the jaw (the press journalist, the mentor).
    float warm = (c.r - c.b) / max(cMx, 1e-4);
    float cloth = 1.0 - smoothstep(0.16, 0.28, warm);
    float zone = step(uKit2.x - 0.03, r.y) * step(r.y, uKit2.x + 0.09) * step(abs(r.x), 0.1) * step(uNeck.z, r.z) * (1.0 - hairM);
    // the knot is a tie's width (about 5 cm) and sits at the collar, not up the neck: the file's red paint
    // round the whole neck front was all painted tie, a red band under the chin in every office shot (3D audit,
    // Dec 2026). Red beside the knot is the shirt's collar; red well up the neck is left to the mask (skin).
    float tnRed = zone * step(2.2 * c.g, c.r) * step(2.2 * c.b, c.r) * step(0.05, c.r) * step(r.y, uKit2.x + 0.03);
    tnKnot = tnRed * step(abs(r.x), 0.026);
    tnCollar = max(zone * cloth * smoothstep(0.14, 0.24, cMx), tnRed) * (1.0 - tnKnot);
    // and the coat's own collar round the back and sides of the neck (dark): coat, not skin
    float zoneW = step(uKit2.x - 0.03, r.y) * step(r.y, uKit2.x + 0.09) * step(abs(r.x), 0.2) * (1.0 - hairM);
    tnCoat = zoneW * cloth * (1.0 - smoothstep(0.14, 0.24, cMx));
    kit = max(kit, tnCoat); skin *= 1.0 - tnCoat;
    float cl = max(tnCollar, tnKnot);
    kit = max(kit, cl); skin *= 1.0 - cl;
  } else if (uSuit > 0.5) {
    // a kit head in a painted suit: the shirt's collar stands to a clean curved line round the front of the neck. The painted jersey's own
    // torn neckline showed there as white scraps.
    float ce = step(r.y, uKit2.x - 0.02 + 8.0 * r.x * r.x) * step(uKit2.x - 0.06, r.y) * step(abs(r.x), 0.1) * step(uNeck.z, r.z);
    kit = max(kit, ce); skin *= 1.0 - ce; hairM *= 1.0 - ce;
  }
  // a shaved head has no hair but its brows and beard: seen small, the picture's thin pieces ran together and left pale threads of hair colour on the scalp
  if (uShaven > 0.5 && r.y > uFaceF.y - 0.005 && (r.y > uFaceF.y + 0.046 || abs(r.x) > 0.078 || r.z < uNeck.z + 0.05)) { skin = max(skin, 1.0 - kit); hairM = 0.0; }
  // nothing above the chin is cloth: seen small, the shirt's part of the mask bled over the seams of the picture in thin pale lines on a shaved head
  float up0 = kit * smoothstep(uFaceF.x + 0.01, uFaceF.x + 0.025, r.y);
  kit -= up0; skin += up0;
  // THE SHIRT'S EDGES ARE LINES (30 Dec 2026; Harry's hair clip: the white cuff smeared down the bare arm, ragged, and white specks on the shirt).
  // The mask is a small picture: at the cuff it fades from cloth to skin over some centimetres, in steps, and what was still half cloth took the
  // white trim. On the arm the sleeve ends at its own measured length, straight round the arm; everywhere else the mask's half-way line is the edge.
  float tnMade = 0.0, tnNeckF = -1.0, tnSlv = 0.0;
#ifndef TN_WORN   // (a body with clothes on, clothes/index.ts: his painted shirt is switched off, nothing here may paint it back)
  if (uSuit < 0.5 && r.y < uFaceF.x - 0.02 + (0.06 * step(r.z, uNeck.z + 0.03) + 0.022 * step(uNeck.z + 0.03, r.z) * step(r.z, uNeck.z + 0.07)) * step(0.001, uNeckY.x)) {
    vec3 eS = r.x > 0.0 ? uShL : uShR, eE = r.x > 0.0 ? uElL : uElR;
    float eT = p3SegT(r, eS, eE), eD = p3SegD(r, eS, eE, 0.0, 1.0), was = kit;
    // (a loose sleeve stands further from the bone than his side does at the armpit: what faces away from the arm's own middle is sleeve, what faces it is his side)
    float eOut = step(0.0, dot(vRestN, r - mix(eS, eE, clamp(eT, 0.0, 1.0))));
    float eArm = step(0.12, abs(r.x)) * step(eD, mix(0.11, mix(0.075, 0.15, eOut), smoothstep(0.5, 0.64, eT))) * step(0.05, eT);
    tnSlv = eArm;
    float eW = clamp(fwidth(kit), 0.02, 0.5), sharp = smoothstep(0.5 - eW, 0.5 + eW, kit);
    float eA = clamp(fwidth(eT), 0.002, 0.03);
    kit = mix(sharp, 1.0 - smoothstep(TN_CUFF - eA, TN_CUFF + eA, eT), eArm);
    // (below the elbow, in short sleeves, it is all skin: a crumb of the mask at the wrist was a red fleck in a red kit)
    float eF = step(1.0, eT) * step(0.23, abs(r.x)) * step(p3SegD(r, eE, r.x > 0.0 ? uWrL : uWrR, 0.0, 2.0), 0.11) * (1.0 - eArm);
    c = mix(c, uSkinAvg, eF * smoothstep(0.02, 0.3, was)); kit *= 1.0 - eF; skin = mix(skin, 1.0, eF); hairM *= 1.0 - eF; was *= 1.0 - eF;
    // (no bare skin on the body between the collar and the hem: a hole in the mask there is a white fleck)
    kit = max(kit, (1.0 - eArm) * step(abs(r.x), 0.2) * step(uLines.x + 0.004, r.y) * step(r.y, uKit2.x - 0.035));
    // the neck: the edge as measured round each file's own picture (4.5 cm under the collar line at the throat on every body, rising to the back with the angle), as one clean line
    if (uNeckY.x > 0.0 && r.y > uNeckY.x - 0.09 && abs(r.x) < 0.16) {
      vec2 nd = vec2(r.x - uNeck.x, r.z - uNeck.z - 0.012);
      float na = clamp((1.0 - nd.y / max(length(nd), 1e-3)) / 1.15, 0.0, 1.0);
      tnNeckF = (r.y - uNeckY.x - mix(-0.045, uNeckY.y, na)) / max(length(vRestN.xz), 0.55);   // (measured along the cloth: the band is as wide on a flat shoulder as on the nape)
      float nw = clamp(length(fwidth(r)), 0.0008, 0.01);
      kit = 1.0 - smoothstep(-nw, nw, tnNeckF);
      if (na < 0.92 && tnNeckF > -nw && tnNeckF < 0.02) hairM = 0.0;   // (no hair grows at the throat or the sides of the neck: what the mask calls hair there is the dark shade of the file's own collar)
      was *= 1.0 - smoothstep(-0.03, -0.02, tnNeckF) * step(tnNeckF, nw);   // (the collar is plain cloth, not the shade painted inside the file's)
    }
    { float hr = eArm > 0.5 ? 0.0 : hairM / max(skin + hairM, 1e-3); hairM = (1.0 - kit) * hr; skin = (1.0 - kit) * (1.0 - hr); } tnMade = kit - was;
    // what was painted the other thing in the file's own picture: plain cloth, or his plain skin (and the first centimetres below the cuff, where the file's shirt bled into the arm)
    c = mix(c, vec3(0.456), clamp(tnMade, 0.0, 1.0));
    if (tnNeckF > -0.002 && tnNeckF < 0.02) c = mix(c, uSkinAvg, skin * step(dot(c, vec3(1.0)), 0.45 * dot(uSkinAvg, vec3(1.0))));   // (dark crumbs of the file's own collar line)
    c = mix(c, uSkinAvg, skin * max(clamp(-tnMade * 3.0, 0.0, 1.0), eArm * (1.0 - smoothstep(TN_CUFF + 0.04, TN_CUFF + 0.16, eT))));
  }
#endif
  float lum = max(c.r, max(c.g, c.b));
  float shade = clamp(pow(max(c.g, 1e-4), 1.0 / 2.2) / 0.7, 0.25, 1.4);
  float head = smoothstep(uFaceF.x - 0.045, uFaceF.x - 0.025, r.y);
  vec3 col = c;
  // never the iris: the mask half calls it skin and a brown iris is skin-coloured, so it took the picked tone
  // and every eye was the colour of its face (Harry's faces, 20 Nov 2026). Inside each measured iris
  // (faceLandmarks.ts) the head's own paint stays.
  float tnIris = max(uTfIrisB.x > 0.0 ? 1.0 - smoothstep(0.86, 1.0, length(r.xy - uTfIrisA.xy) / uTfIrisB.x) : 0.0, uTfIrisB.y > 0.0 ? 1.0 - smoothstep(0.86, 1.0, length(r.xy - uTfIrisA.zw) / uTfIrisB.y) : 0.0)
    * step(uFaceF.w - 0.08, r.z) * head;
  skin *= 1.0 - tnIris;
#ifdef TOON_FACEID
${FI_CANVAS}
  col = mix(col, mix(tnSkinOf(c), fiSkinC, fiCan), skin);
#else
  col = mix(col, tnSkinOf(c), skin);
#endif
  tnSkin = skin * (1.0 - hairM);
  if (uSkinFx.w > 0.5) {
    // on the head, what the mask leaves to the file's own paint and is skin-coloured (the lips, the line
    // under the lower lip and round the chin) takes the picked tone too: left as painted, it stayed the
    // file's light peach, a pale rim and a pink mouth on dark skin. The eyes' whites (grey), the irises,
    // brows and lashes (dark) stay as painted.
    float tnL = dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    float tnMx = max(c.r, max(c.g, c.b));
    float tnSat = (tnMx - min(c.r, min(c.g, c.b))) / max(tnMx, 1e-4);
    float tnLike = clamp(1.0 - kit - skin - hairM, 0.0, 1.0) * head * smoothstep(0.3, 0.5, tnL) * smoothstep(0.2, 0.35, tnSat);
    // (nor the whites round it: a warm corner of one took the skin's tone, in patches, 28 Dec 2026)
    vec2 tnE1 = (r.xy - uTfIrisA.xy) * vec2(0.45, 0.8), tnE2 = (r.xy - uTfIrisA.zw) * vec2(0.45, 0.8);
    float tnEye = max(uTfIrisB.x > 0.0 ? 1.0 - smoothstep(1.0, 1.2, length(tnE1) / uTfIrisB.x) : 0.0, uTfIrisB.y > 0.0 ? 1.0 - smoothstep(1.0, 1.2, length(tnE2) / uTfIrisB.y) : 0.0) * step(uFaceF.w - 0.08, r.z);
    tnLike *= 1.0 - max(tnIris, tnEye);
    col = mix(col, tnSkinOf(c), tnLike);
    tnSkin = max(tnSkin, tnLike);
  }
  // on the face the mask's soft hair edge (beard, brows, hairline) is made crisp, and a skin-bright texel
  // the mask half calls hair is not lifted above the hair's own light: both left pale smudges round a
  // grey beard on dark skin (people presets, 20 Nov 2026)
  // (and at the hair's own edge, where the mask is only part hair, the texel is the file's skin paint: it
  // takes the hair's colour and no lift at all, or a fair or ginger man had a pale line round his hair, brows and beard)
  float tnHairLift = mix(1.0, 1.6, smoothstep(0.8, 0.98, hairM));
  // (the same where the mask says hair a texel past the painted hair: a texel as light as the skin is skin paint)
  tnHairLift = mix(tnHairLift, 0.9, head * smoothstep(0.5, 0.75, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4)));
#ifdef TOON_FACEID
  // the line where hair meets skin: a texel painted between the two is neither, and the skin's tone at that darkness is orange
  // (a thread of it round every hairline and brow, 28 Dec 2026). Beside hair, what is painted darker than skin is hair.
  {
    float tnNear = smoothstep(0.03, 0.3, textureLod(uMask, vMapUv, 2.5).b) * head * (1.0 - kit) * smoothstep(fiBrowY + 0.014, fiBrowY + 0.019, r.y + 0.05 * smoothstep(0.088, 0.1, fiAx));
    float tnDark = 1.0 - smoothstep(0.5, 0.78, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4));
    hairM = max(hairM, tnNear * tnDark * (1.0 - fiCan) * (1.0 - fiHer) * (1.0 - uSoftHair));
  }
#endif
  float tnHairRaw = hairM;
  // (a soft-haired head keeps its soft edge everywhere but its painted brows)
  float tnSoft = uSoftHair * head * smoothstep(0.35, 0.5, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4));
  // (the file's own beard taken off: asked for, or because he wears one of his own, faceIdApply.ts wearFaceBeard)
  float tnBOff0 = min(uHairCut.y, 1.0);
#ifdef TOON_FACEID
  tnBOff0 = max(tnBOff0, step(1.5, uFiBeard3.w));
#endif
  float tnHad = hairM;
  float tnDeep = max(tnSoft, uSoftHair * head * smoothstep(uFaceF.y + 0.03, uFaceF.y + 0.045, r.y));   // (sculpted hair above the brows is as dark as it is painted: read as the old file's near-black paint, a crevice came out light grey)
  if (uSoftHair > 0.5) hairM *= 1.0 - tnBOff0 * tnSoft * (1.0 - smoothstep(uFaceF.y - 0.03, uFaceF.y + 0.012, r.y)) * step(uNeck.z - 0.01, r.z);   // (his beard off)
  { float gone = clamp((tnHad - hairM) / max(tnHad, 1e-3), 0.0, 1.0) * head * uSoftHair * smoothstep(0.0, 0.05, tnHad); col = mix(col, tnSkinOf(c), gone); skin = max(skin, gone); tnSkin = max(tnSkin, gone); tnHairRaw = hairM; }
  hairM = mix(hairM, smoothstep(0.3, 0.7, hairM), head * (1.0 - tnSoft));
  // (what the crisp edge gives up is skin, in the picked tone: left as the file's own light paint it was a pale
  // line round the hair, the brows and the beard of anyone whose hair is not near black)
  col = mix(col, tnSkinOf(c), clamp(max(tnHairRaw - hairM, 0.0) / max(1.0 - skin, 0.05), 0.0, 1.0) * head * (1.0 - kit));
  col = mix(col, min(uHairK * min(dot(c, vec3(0.2126, 0.7152, 0.0722)) / uHairL, tnHairLift), vec3(1.0)), hairM * (1.0 - tnDeep));
  col = mix(col, min(uHairK * dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4), vec3(1.0)), hairM * tnDeep);
  if (uShade.w > 0.0) {
    // a greying or bald man's brows (people presets): the brows take the hair's colour, and grey brows on
    // light skin left the face with no features (it read bleached); they keep some of their darkness
    float brow = hairM * head * step(uFaceF.y + 0.004, r.y) * step(r.y, uFaceF.y + 0.05) * step(uFaceF.w - 0.075, r.z) * step(abs(r.x), 0.09);
    col = mix(col, col * (1.0 - uShade.w), brow);
  }
  tnFace = skin * head * smoothstep(0.1, 0.5, vRestN.z);
#ifdef TOON_FACEID
  // (his brows' own colour: a fair man's are darker than his hair, an old man's not quite as grey)
  col = mix(col, min(uFiBrowC * clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) / uHairL, 0.5, 1.3), vec3(1.0)), fiBrow * hairM);
  tnGrey = max(tnGrey, hairM * head * ${GREY_K});
  col = mix(col, uFiBrowC * mix(1.0, 1.5, uFiBrN.w * step(0.62, fract(r.x * 910.0))), fiBrD); tnSkin *= 1.0 - 0.8 * fiBrD; tnFace *= 1.0 - 0.6 * fiBrD;
#endif
#ifndef TOON_OWN_HAIR   // (hair sculpted into her head has its own strands painted: they are kept)
  if (uShade.z > 0.5) {
    // stylised hair: one flat colour (the sculpted strands smoothed away) and a painted sheen band
    float sheen = smoothstep(0.25, 0.4, vRestN.y) * (1.0 - smoothstep(0.62, 0.78, vRestN.y));
    vec3 flat_ = uHairK * mix(0.85, 1.0, smoothstep(0.0, 0.6, vRestN.y));
    // (sculpted hair: the scalp between the strands is painted darker, and neither the flat colour nor the shine may cover it: that was a grey plate at the front of the hairline)
    float tnRoot = mix(1.0, mix(0.48, 1.0, smoothstep(0.3, 0.8, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4))), tnDeep);
    flat_ *= tnRoot; sheen *= tnRoot * tnRoot;
    sheen *= 1.0 - 0.8 * step(0.5, uSoftHair) * smoothstep(0.08, 0.3, dot(uHairK, vec3(0.2126, 0.7152, 0.0722)));   // (grey and fair hair shines far less than black: a white band on it read as plastic)
    col = mix(col, min(flat_ * (1.0 + 0.9 * sheen) + sheen * 0.04, vec3(1.0)), hairM);
  }
#endif
  {
    // Fade & beard's mask calls the skin round each eye hair: on a greying man a pale ring round the eyes.
    // Under the brows, round the eyes, the face is skin (the brows sit above this band).
    // ONLY the texels painted as skin: the iris, the lashes and the brow's lower edge are in this band too and
    // are hair in the mask, and painting them skin left every such man with pale, ringed eyes and a pale line
    // under each brow (the signing scene's manager, 20 Nov 2026). A measured iris keeps the file's own paint.
    float eyeRing = hairM * head * step(r.y, uFaceF.y + 0.006) * step(uFaceF.y - 0.026, r.y) * step(abs(r.x), 0.075) * step(uFaceF.w - 0.05, r.z);
    col = mix(mix(col, c, hairM * tnIris), tnIrisOf(c), tnIris);
    eyeRing *= smoothstep(0.55, 0.8, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4)) * (1.0 - tnIris);
    col = mix(col, tnSkinOf(uSkinAvg), eyeRing);
    tnSkin = max(tnSkin, eyeRing);
    hairM *= 1.0 - eyeRing;
  }
  if (uHairCut.w > 0.5) {
    // a pattern cut into the close-cut scalp (people presets: coily hair on the close-cut heads h3, m2)
    float scalp = hairM * (1.0 - step(r.y, uFaceF.y - 0.03) * step(uNeck.z - 0.01, r.z)) * step(uFaceF.z - 0.01, r.y);
#ifdef TOON_FACEID
    scalp *= max(smoothstep(uFiLm1.w + 0.018, uFiLm1.w + 0.022, r.y), step(0.068, abs(r.x)));   // (never across his brows)
#endif
    if (uHairCut.w < 1.5) {
      // 360 waves: rings out from the crown, light and dark
      vec3 crown = vec3(0.0, uFaceF.z + 0.075, uNeck.z - 0.035);
      float d = length(r - crown);
      float fw = fwidth(d / 0.016);
      float wv = 0.5 + 0.5 * sin(6.2832 * d / 0.016);
      col = mix(col, col * mix(0.72, 1.35, wv), scalp * (1.0 - smoothstep(0.35, 0.8, fw)));
    } else {
      // cornrows: rows front to back, a parting of skin between each, the plait's ridges along the row
      float row = fract(r.x / 0.024 + 0.5);
      float part = smoothstep(0.36, 0.44, abs(row - 0.5));
      float ridge = 0.5 + 0.5 * sin(6.2832 * (r.z + r.y * 0.6) / 0.012 + (row < 0.5 ? 0.0 : 3.14));
      vec3 braid = col * mix(0.8, 1.25, ridge * (1.0 - smoothstep(0.35, 0.8, fwidth(r.z / 0.012))));
      col = mix(col, mix(braid, uSkinTone * 0.6, part), scalp);
    }
  }
  if (uHairCut.x + uHairCut.y + uHairCut.z + tnBOff0 > 0.0) {
    // a person preset's haircut on a head whose hair is modelled in: the scalp shaved or bald, the beard
    // shaved off, or stubble painted on (the hair under the eyes, front half = the beard; the rest = scalp)
    float lowFront = step(r.y, uFaceF.y - 0.03) * step(uNeck.z - 0.01, r.z);
    // beard off 2 (your barber's cut, lib/star/barber.ts): the sideburns fade out softly up to the temple, as a
    // barber blends them, instead of stopping in a hard-edged block by the ear
    float tnBOff = tnBOff0;
    if (uHairCut.y > 1.5) lowFront = max(lowFront, smoothstep(uFaceF.y + 0.02, uFaceF.y - 0.035, r.y) * smoothstep(uNeck.z - 0.04, uNeck.z + 0.005, r.z));
    float cut = smoothstep(0.02, 0.45, hairM) * mix(min(uHairCut.x, 1.0), tnBOff, lowFront);
    // never the brows: a bald or shaved head lost them with its scalp (they are hair in the mask), and a
    // light-skinned bald man's face read bleached, with no features
    cut *= 1.0 - step(uFaceF.y - 0.03, r.y) * step(r.y, uFaceF.y + 0.05) * step(uFaceF.w - 0.075, r.z) * step(abs(r.x), 0.09);
    // the beard's own drawn edge where the mask already says skin (dark lines left round a shaved jaw)
    float lumK = dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    cut = max(cut, tnBOff * lowFront * head * (1.0 - hairM) * smoothstep(0.5, 0.25, lumK) * step(0.025, abs(r.y - uTfMouth.y) + step(0.03, abs(r.x))));
    vec3 bare = uSkinTone * 0.75;
    col = mix(col, bare, cut);
    tnSkin = max(tnSkin, cut);
    // stubble: the jaw, chin and upper lip, never the lips
    vec2 mo = vec2(r.x / 0.03, (r.y - uTfMouth.y) / 0.014);
    float jaw = skin * head * smoothstep(uFaceF.y - 0.03, uFaceF.y - 0.065, r.y) * smoothstep(0.0, 0.25, vRestN.z) * step(uNeck.z - 0.01, r.z) * step(1.0, length(mo));
    col = mix(col, col * mix(vec3(1.0), min(uHairK * 2.2 + 0.25, vec3(0.85)), 0.55), uHairCut.z * jaw);
  }
#ifdef TOON_FACEID
${FI_DRAW}
#endif
#ifdef TOON_BEARD
  if (vBeard.x < 50.0)
#endif
${TOON_FACE}
  float shirtW = step(uLines.x, r.y);
  float bootW = 1.0 - step(uLines.z, r.y);
  float shortsW = step(uLines.y, r.y) * (1.0 - shirtW);
  float socksW = max(0.0, 1.0 - shirtW - shortsW - bootW);
  bool tL = r.x > 0.0;
  vec3 tS = tL ? uShL : uShR; vec3 tE = tL ? uElL : uElR;
  float tTu = p3SegT(r, tS, tE);
  float onArm = uSuit < 0.5 ? tnSlv : step(0.12, abs(r.x)) * step(p3SegD(r, tS, tE, 0.0, 1.0), 0.11) * step(0.05, tTu);
  if (uSkinFx.y > 1.5) tnRegion = r.y > uFaceF.x - 0.005 ? 1.0 : abs(r.x) < 0.12 ? 2.0 : tTu < 1.0 ? 3.0 : p3SegT(r, tE, tL ? uWrL : uWrR) < 0.97 ? 4.0 : 5.0;
  vec3 part;
  if (uSuit > 0.5) {
    // under a coat nothing the mask left unpainted keeps the file's own colour: on the arms and the back
    // (where the torso rule above does not reach) it showed as blue and white blotches on the suit
    if (mTot <= 0.05 && r.y < uKit2.x - 0.005 && head < 0.01) kit = 1.0;
    part = uSuitCoat * shirtW + uSuitTrousers * (shortsW + socksW) + uShoes * bootW;
    // the white shirt and tie in the coat's V, front only
    float v = shirtW * step(0.0, r.z) * step(abs(r.x), (r.y - (uKit2.x - 0.24)) * 0.38) * step(r.y, uKit2.x + (uSuit > 1.5 ? 0.02 : 0.05));
    vec3 sh = mix(uSuitShirt, uSuitTie, step(abs(r.x), 0.014) * step(r.y, uKit2.x - 0.03));
    part = mix(part, sh, v);
    // below the V the coat is closed: the file's own gap down its front let the shirt through in a torn white line. A join and two buttons
    float shut = shirtW * step(0.0, r.z) * (1.0 - smoothstep(0.05, 0.06, abs(r.x))) * step(r.y, uKit2.x - 0.236) * (1.0 - tnKnot);
    kit = max(kit, shut); skin *= 1.0 - shut; hairM *= 1.0 - shut;
    part *= 1.0 - shut * 0.5 * (1.0 - smoothstep(0.0012, 0.003, abs(r.x - 0.004)));
    for (int k = 0; k < 2; k++) part = mix(part, uSuitCoat * 0.4 + 0.012, shut * (1.0 - smoothstep(0.0066, 0.0078, length(r.xy - vec2(0.016, uKit2.x - 0.262 - 0.085 * float(k))))));
    part = mix(part, uSuitShirt, tnCollar);
    part = mix(part, uSuitTie, tnKnot);
    // the two suit heads' masks call the shirt in the coat's V skin (it showed in his skin colour):
    // under the collar, the V is shirt and tie whatever the mask says
    // (and round the V, the lapels and the collar's notch: no torso under a coat is bare skin. Left to the
    // mask, its coarse edge showed as a jagged skin-coloured fringe along the lapels)
    float vShirt = max(v, step(0.25, skin) * shirtW * step(abs(r.x), 0.125)) * step(r.y, uKit2.x - 0.005) * (1.0 - hairM);
    kit = max(kit, vShirt);
    skin *= 1.0 - vShirt;
    // long sleeves and trousers over what is bare skin in the kit
    vec3 tW = tL ? uWrL : uWrR;
    // (everything on the arm that is not kit, wide round the elbow, so no skin shows there; the skin's
    // own shading brought to the cloth's, so the forearms are not a shade darker than the top)
    float onFore = step(0.12, abs(r.x)) * step(p3SegD(r, tE, tW, 0.0, 1.0), 0.11);
    float onElbow = step(0.12, abs(r.x)) * step(length(r - tE), 0.13);
    float onUp = step(0.12, abs(r.x)) * step(p3SegD(r, tS, tE, 0.0, 1.0), 0.13) * step(0.05, tTu);
    float sleeve = (1.0 - kit) * (1.0 - hairM) * max(max(onUp, onFore), onElbow) * (1.0 - head);
    float hand = step(0.97, p3SegT(r, tE, tW));
    float skinShade = clamp(shade / uCloth.z, 0.7, 1.2);
    col = mix(col, uSuitCoat * skinShade, sleeve * (1.0 - hand));
    tnSkin *= 1.0 - sleeve * (1.0 - hand);
    // the legs are all trousers (a soft mask edge at the knee or sock top left a skin-coloured band)
    float legs = step(r.y, uLines.x) * step(uLines.z, r.y) * step(abs(r.x), 0.3) * (1.0 - onArm) * (1.0 - max(onFore, onElbow));
    col = mix(col, uSuitTrousers * skinShade, (1.0 - kit) * legs);
    kit = max(kit, legs);
  } else {
    // the shirt's own pattern (kitPattern.ts): stripes and halves on the body, hoops all over, contrast sleeves
    vec3 shirtC = uShirt;
    float pk = uPattern.x;
    if (pk > 0.5) {
      float sw = uPattern.y;
      float pat = 0.0;
      // (where a sleeve's colour starts: one upright line at the shoulder on every pattern; the arm's own round shape left teeth in the stripes)
      float pArm = step(0.17, abs(r.x)) * max(onArm, step(p3SegD(r, tS, tE, -0.3, 1.0), 0.12));
      if (pk < 1.5) pat = (1.0 - pArm) * step(0.5, fract(abs(r.x) / sw));
      else if (pk < 2.5) pat = step(0.5, fract((uKit2.x - r.y) / sw));
      else if (pk < 3.5) pat = step(0.0, r.x) * (1.0 - pArm) + pArm * step(0.0, -r.x);
      else pat = pArm;
      // a plain panel behind the name and number on the back (as striped and hooped shirts have)
      float pTop = uNameOn > 0.5 ? uNameBox.y + uNameBox.w * 0.6 : uNumBox.y + uNumBox.w * 0.34;
      float panel = (uNumOn > 0.5 && r.z < 0.0 && vRestN.z < -0.25) ? step(abs(r.x), uNumBox.z * 0.42) * step(uNumBox.y - uNumBox.w * 0.36, r.y) * step(r.y, pTop) : 0.0;
      shirtC = mix(uShirt, uPat2, pat * (1.0 - panel));
    }
    part = shirtC * shirtW + uShorts * shortsW + uSocks * socksW + uBoots * bootW;
    // the boot's colourway (your shop boots, wearables.ts): sole and studs, a heel counter, a flash down the outside
    if (uBootK.w > 0.5 && bootW > 0.5) {
      float bh = r.y, fz = r.z - uBootK.z;
      float outB = abs(vRestN.x); // both sides of the boot
      vec3 bc = uBoots;
      bc = mix(bc, uBoot3, uBootK.x * step(fz, -0.028) * step(0.016, bh) * step(bh, 0.082));
      float fl = bh - 0.024 - (0.11 - fz) * 0.36;
      bc = mix(bc, uBoot3, uBootK.y * smoothstep(0.3, 0.55, outB) * step(abs(fl), 0.0095) * step(-0.03, fz) * step(fz, 0.12) * step(0.016, bh));
      bc = mix(bc, uBoot2, step(bh, 0.017));
      bc = mix(bc, uBoot4, step(bh, 0.0065));
      part = mix(part, bc, bootW);
    }
    // CLOSE UP (the kick camera is a metre and a half off): a plain boot gets its sole edge, stitching, laces, a flash in the club's colour and a little light
    if (tnBig2 > 0.0 && bootW > 0.5) {
      float bh = r.y, fz = r.z - uSmall.w, fx = abs(r.x) - uSmall.z;
      vec3 acc3 = dot(uTrim, vec3(0.3333)) > 0.03 ? uTrim : uShirt, bc = part;
      float side = smoothstep(0.35, 0.6, abs(vRestN.x)), top = smoothstep(0.25, 0.5, vRestN.y);
      if (uBootK.w < 0.5) {
        float fl = bh - 0.026 - (0.1 - fz) * 0.34;
        bc = mix(bc, acc3, side * step(abs(fl), 0.0085) * step(-0.02, fz) * step(fz, 0.11));
        bc = mix(bc, acc3, side * step(abs(fl - 0.024), 0.004) * step(-0.02, fz) * step(fz, 0.09));
        bc = mix(bc, vec3(0.62), step(bh, 0.017)); bc = mix(bc, acc3 * 0.8, step(bh, 0.0065));
        bc = mix(bc, bc * 2.2 + 0.03, step(abs(bh - 0.0205), 0.0012));
      }
      float tongue = top * step(0.012, fz) * step(fz, 0.1) * step(0.03, bh) * (1.0 - smoothstep(0.019, 0.022, abs(fx)));
      bc = mix(bc, bc * 0.55, tongue);
      bc = mix(bc, vec3(0.8), tongue * step(0.52, fract((fz + abs(fx) * 0.35) / 0.0145)));
      bc += (0.035 + 0.05 * top) * smoothstep(0.02, 0.05, bh) * (1.0 - tongue); // light along the leather
      part = mix(part, bc, tnBig2);
    }
    // trims: a ring collar round the neck, cuffs (a band and a thin line above it), shorts hem, sock tops
    float nr = length(r.xz - uNeck.xz);
    float trim = shirtW * (1.0 - onArm) * (uNeckY.x > 0.0 ? step(-0.017, tnNeckF) : step(uKit2.x - 0.02, r.y) * step(nr, 0.12));
    trim = max(trim, shirtW * tnSlv * step(TN_CUFF - 0.07, tTu));
    trim = max(trim, shirtW * tnSlv * step(TN_CUFF - 0.12, tTu) * step(tTu, TN_CUFF - 0.1));
    trim = max(trim, shortsW * step(r.y, uKit2.y + 0.022));
    trim = max(trim, socksW * step(uLines.y - 0.03, r.y));
    // the shorts' side stripe: down the outside of each leg
    float outS = (r.x > 0.0 ? vRestN.x : -vRestN.x);
    trim = max(trim, shortsW * smoothstep(0.78, 0.86, outS) * step(abs(r.x), 0.3) * (1.0 - uKit2.w));
    part = mix(part, uTrim, trim);
    // the cloth: a fine weave (fading out where it would shimmer) and stitched seams
    vec2 wv = vec2(r.x + r.z, r.y) * 420.0;
    float fw = max(fwidth(wv.x), fwidth(wv.y));
    float weave = (sin(wv.x) * sin(wv.y) + 0.5 * sin((wv.x + wv.y) * 0.5)) * (1.0 - smoothstep(0.45, 1.1, fw));
    float seam = 0.0;
    // side seams of the shirt, from the armpit down
    seam = max(seam, shirtW * (1.0 - onArm) * (1.0 - smoothstep(0.035, 0.07, abs(vRestN.z))) * step(0.5, abs(vRestN.x)) * step(r.y, uShL.y - 0.08));
    // over each shoulder, neck to sleeve
    seam = max(seam, shirtW * (1.0 - onArm) * step(abs(r.z - uShL.z - 0.01), 0.006) * step(0.45, vRestN.y) * step(0.1, abs(r.x)));
    // where the sleeve joins the body
    seam = max(seam, shirtW * onArm * step(abs(tTu - 0.16), 0.012));
    // the shirt's hem and the shorts' waistband
    seam = max(seam, shirtW * step(r.y, uLines.x + 0.018) * step(uLines.x + 0.012, r.y));
    seam = max(seam, shortsW * step(uLines.x - 0.03, r.y) * step(r.y, uLines.x - 0.024));
    float clothK = (1.0 + uCloth.x * weave * (shirtW + shortsW)) * (1.0 - uCloth.y * seam);
    part *= clothK;
    if (uNumOn > 0.5 && shirtW > 0.5 && vRestN.z < -0.25 && r.z < 0.0) {
      // the number between the shoulder blades, the name arched above it
      vec2 nuv = vec2(0.5 - (r.x - uNumBox.x) / uNumBox.z, (r.y - uNumBox.y) / uNumBox.w + 0.5);
      if (nuv.x > 0.0 && nuv.x < 1.0 && nuv.y > 0.0 && nuv.y < 1.0) part = mix(part, uTrim, texture2D(uNum, nuv).a);
      if (uNameOn > 0.5) {
        vec2 mu = vec2(0.5 - (r.x - uNameBox.x) / uNameBox.z, (r.y - uNameBox.y) / uNameBox.w + 0.5);
        if (mu.x > 0.0 && mu.x < 1.0 && mu.y > 0.0 && mu.y < 1.0) part = mix(part, uTrim, texture2D(uName, mu).a);
      }
    }
    // a small number on his right chest (the badge is on his left)
    if (uNumOn > 0.5 && uFrontNum.w > 0.5 && shirtW > 0.5 && vRestN.z > 0.2 && r.z > 0.0) {
      vec2 fu = vec2(0.5 + (r.x - uFrontNum.x) / uFrontNum.z, (r.y - uFrontNum.y) / uFrontNum.z + 0.5);
      if (fu.x > 0.0 && fu.x < 1.0 && fu.y > 0.0 && fu.y < 1.0) part = mix(part, uTrim, texture2D(uNum, fu).a);
    }
    // the badge, his left chest
    if (uBadgeOn > 0.5 && shirtW > 0.5 && vRestN.z > 0.2 && r.z > 0.0) {
      vec2 b = vec2((r.x - 0.085) / 0.07 + 0.5, (uFrontNum.y - r.y) / 0.08 + 0.5);
      if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) {
        if (uBadgeOn > 1.5) {
          vec4 bt = texture2D(uBadge, vec2(b.x, 1.0 - b.y));
          part = mix(part, bt.rgb, bt.a);
        } else {
          float u = abs(b.x - 0.5) * 2.0;
          float w = b.y < 0.55 ? 1.0 : sqrt(max(0.0, 1.0 - (b.y - 0.55) / 0.45));
          float inS = step(u, w * 0.92) * step(0.04, b.y);
          float inner = step(u, w * 0.62) * step(0.2, b.y) * step(b.y, 0.86);
          vec3 fill = mix(uTrim, uShirt * 0.55 + uTrim * 0.45, step(0.5, fract((b.x + b.y) * 3.0)));
          part = mix(part, mix(uTrim, fill, inner), inS);
        }
      }
    }
  }
  // a suit's or casual set's trousers over a kit body's white shorts: no brighter than the cloth
  float partShade = (uSuit > 0.5 && shirtW < 0.5) ? min(shade, 1.0) : shade;
  // a suit's cloth keeps only a little of the file's own baked light and dark: the generated suit's painted
  // folds and smudges, at full strength, were blotches on a dark coat (the toon light gives the form)
  if (uSuit > 0.5) partShade = clamp(mix(1.0, partShade, 0.4), 0.8, 1.1);
  col = mix(col, part * partShade, kit);
  // long sleeves under a short one (a keeper, a base layer): the whole arm, up under the cuff and round the elbow (the accessories below
  // draw them as narrow tubes, and skin showed at the back of the arm)
  if (uSuit < 0.5 && uSleeve.a > 0.5) {
    vec3 wW = r.x > 0.0 ? uWrL : uWrR; float wT = p3SegT(r, tE, wW), wIn = step(0.0, dot(vRestN, r - mix(tE, wW, clamp(wT, 0.0, 1.0))));
    float wFore = step(0.12, abs(r.x)) * step(-0.3, wT) * step(wT, 0.97) * step(p3SegD(r, tE, wW, 0.0, 1.0), mix(0.075, 0.13, wIn));
    col = mix(col, uSleeve.rgb * clamp(mix(1.0, shade, 0.4), 0.8, 1.1), skin * (1.0 - kit) * max(tnSlv, wFore));
  }
  tnSkin *= 1.0 - kit;
${INK_BODY}
  // under the jaw: without the line round him his chin and his neck were one flat piece
  if (uJaw.y > 0.0) {
    float jd = uJaw.x + 0.35 * max(0.0, 0.15 - r.z) - r.y;
    col *= mix(vec3(1.0), vec3(0.6, 0.5, 0.48), uJaw.y * tnSkin * (1.0 - kit) * smoothstep(-0.002, 0.007, jd) * (1.0 - smoothstep(0.02, 0.08, jd)) * step(-0.06, r.z));
  }
  tnTone = max(tnSkin, tfEyesK);
  // the head's hair, and how light its paint is here; on a sculpted head its soft edge is toned with the skin (switched
  // half way across, the skin under a beard's edge went through the other tone curve: a red line round it on dark skin)
  tnHair = hairM * head * (1.0 - kit); tnHairCol = col; tnHairPaint = min(dot(c, vec3(0.2126, 0.7152, 0.0722)) / mix(uHairL, max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4), tnDeep * (1.0 - tnSoft)), 2.0 - 1.45 * smoothstep(0.35, 0.65, dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4)));   // (over what the file painted as skin there is no strand to shine: it was a flat grey patch at a dark hairline)
#ifdef TOON_OWN_HAIR
  tnHairPaint = dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(uSkinAvg, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
#endif
  if (uSoftHair > 0.5 && dot(uHairK, vec3(0.3333)) < 0.05) tnTone = max(tnTone, step(0.02, tnHair));

  if (uFaceOn > 0.5) {
    vec2 fp = vec2(uFaceA.x + r.x * uFaceA.z, uFaceA.y - (r.y - uFaceF.y) * uFaceA.w);
    vec2 e = (fp - uFaceO.xy) / uFaceO.zw;
    float oval = 1.0 - smoothstep(0.7, 1.0, length(e));
    float facing = smoothstep(0.15, 0.5, vRestN.z) * step(uFaceF.w - 0.11, r.z);
    float inside = step(0.0, fp.x) * step(fp.x, 1.0) * step(0.0, fp.y) * step(fp.y, 1.0);
    vec4 ph = texture2D(uFaceTex, vec2(fp.x, 1.0 - fp.y));
    p3Face = oval * facing * inside * ph.a;
    col = mix(col, ph.rgb * uFaceK, p3Face);
  }
`;

/**
 * The Home player's light on a match man (Harry, 12 Oct 2026: "exactly what the model looks like
 * in the home screen"). ToonHomePlayer's rig in linear colour: HemisphereLight("#b9cdf0",
 * "#4a5a2a", 1.2) and DirectionalLight("#ffe0b0", 2.6) at (2.5, 4, 4) from a level camera.
 * `ink`: how dark the silhouette edge goes; `cap`: the brightest a pixel may be (the post's
 * bloom starts at 1.0, so 0.95 never blooms). Off (uHome.x 0) for every place but the 3D match.
 */
export const HOME_LIGHT = { hemi: 1.2, sun: 2.6, sunDir: [2.5, 4, 4] as const, ink: 1, cap: 0.95 } as const;
/**
 * The match men's build under "Players in a 3D match: Style A" (lead's review, 12 Oct 2026: the
 * Home player reads chunky; at the match's ~6% of the screen the same man read thin, small-headed).
 * `look`: people3d's toonLook (head and neck bone scales; hands at full size). `across`: on top of
 * his seeded build, [across, up, front-to-back].
 */
export const HOME_MATCH_BUILD = { look: { head: 1.32, neck: 1.4, hands: 1 }, across: [1.14, 1, 1.12] as [number, number, number] } as const;
/**
 * THE MATCH MEN STAND IN THE STADIUM'S LIGHT (Harry, 25 Dec 2026, on a match picture: "instantly on that camera why are
 * the players so BRIGHT"). HOME_LIGHT lit every match man with the Home screen's warm sun at full strength, whatever the
 * stadium was doing: a white shirt at 94% brightness on grass at 14%, red shorts pink on a weak phone, faces blank. The
 * shade of the stands, which the grass and the ball follow (look/bakedLight.ts), never reached them. Now, per time of day:
 *   sky / ground / sun: the light on him (linear colour times strength), sized so a white shirt in the sun is bright, not
 *     white-out, against that light's grass;
 *   sunInShade: the share of the sun he keeps when the stand's shade covers him (the bake's own number where he stands);
 *   side: how dark his side away from the sun goes (1 = as lit, 0 = no sun at all there).
 * Shape shading comes back as he grows on screen (MATCH_BIG): the two flat tones were made for a man 35 px tall.
 */
export const MATCH_LIGHT = {
  day: { sky: [0.62, 0.72, 0.9], ground: [0.13, 0.18, 0.08], sun: [1.42, 1.32, 1.16], sunInShade: 0.5, side: 0.34 },
  golden: { sky: [0.66, 0.6, 0.66], ground: [0.17, 0.17, 0.08], sun: [1.72, 1.44, 1.08], sunInShade: 0.3, side: 0.3 },
  night: { sky: [0.5, 0.56, 0.7], ground: [0.1, 0.14, 0.08], sun: [1.62, 1.66, 1.7], sunInShade: 0.6, side: 0.42 },
} as const;
/** Drawing pixels tall at which a man starts to get his full shading back, and has all of it. */
export const MATCH_BIG = { fromPx: 90, toPx: 200 };
const HOME_SKY = [0.4851, 0.6105, 0.8714], HOME_GROUND = [0.0685, 0.1022, 0.0232], HOME_SUN = [1.0, 0.7454, 0.4342];

/**
 * THE SKIN'S LIGHT (B5, Harry 20 Oct 2026: "fixing skin and light is very big"). Skin went lemon
 * yellow in the cut scenes and orange in the garden and shop: a warm sun and a warm grade on top of
 * a tone curve that pushes bright warm colours to yellow. Three parts, one shared uniform for every
 * Style A body (no new light, no extra draw):
 *   - `warmth`: how much of a lamp's colour skin keeps (white balance on skin only; cloth, grass and
 *     sky keep the full golden hour);
 *   - the mark: while a post pass draws the scene into its picture it switches `mark` on, and bare
 *     skin writes alpha TOON_SKIN_MARK; the pass then tone-maps those pixels by brightness only (the
 *     hue and colour kept, lib/star/style3d/post.ts and real/post.ts) and grades them lighter;
 *   - the probe: bare skin drawn flat magenta, for the bench's measurements (scripts/bench3d).
 * `?skinfix=0` on any page shows the old skin (white balance and the post's skin curve off).
 */
export const TOON_SKIN_MARK = 0.75;
export const TOON_SKIN = {
  /** How much of a light's colour skin loses (0 = as cloth, 1 = white light on skin). */
  whiteBalance: 0.5,
  /** How much of the post's colour grade (tint, lift, split tone, colour cube) skin is spared (0..1). */
  gradeOff: 0.8,
  /** Skin's saturation after the grade (1 = as lit). */
  sat: 0.94,
  /** The skin fixes on (the bench's before/after: ?skinfix=0). */
  on: typeof window === "undefined" || new URLSearchParams(window.location.search).get("skinfix") !== "0",
  /** The even skin paint (TOON_SKIN_PAINT) on (?skinpaint=0: the old per-channel ratio). */
  paint: typeof window === "undefined" || new URLSearchParams(window.location.search).get("skinpaint") !== "0",
};
/**
 * DARK SKIN READS AS LIT SKIN (Harry, 3 Dec 2026, on the physio room still: the darkest tones drew as one
 * flat near-black shape, the face a silhouette from across a room). The tone itself is not made lighter.
 * Skin this dark shows its form by what the light does ON it, so the two darkest tones (Dark, Deep; a little
 * on Brown; nothing from Olive up) get, from the scene's own light level and in the skin's own hue:
 *   - `sheen`: a broad soft shine where the skin faces up and towards the camera (brow, nose, cheekbone,
 *     shoulder, forearm);
 *   - `edge`: a warm light along the edge that faces up (the jaw, the nose and the arm stand off the wall);
 *   - `lift`: the shade side a little less deep, so the far cheek and the neck are not a hole.
 * One shared uniform for every Style A body: no light, no draw. `?darkskin=0` on any page shows it off.
 */
export const TOON_DARK_SKIN = {
  sheen: 0.085, edge: 0.11, lift: 0.3,
  /** The skin tone's brightness (linear) the help fades out over: full at Dark, none from Olive. */
  from: 0.035, to: 0.16,
  on: typeof window === "undefined" || new URLSearchParams(window.location.search).get("darkskin") !== "0",
};
let darkSkinUniform: { value: THREE.Vector4 } | null = null;
function toonDarkSkinUniform(T: Three): { value: THREE.Vector4 } {
  darkSkinUniform ??= { value: new T.Vector4(TOON_DARK_SKIN.sheen, TOON_DARK_SKIN.edge, TOON_DARK_SKIN.lift, TOON_DARK_SKIN.on ? 1 : 0) };
  return darkSkinUniform;
}
/** A test page tries other numbers (sheen, edge, lift, on) without a reload. */
export function setToonDarkSkin(sheen: number, edge: number, lift: number, on = 1): void { darkSkinUniform?.value.set(sheen, edge, lift, on); }
let skinUniform: { value: THREE.Vector4 } | null = null;
function toonSkinUniform(T: Three): { value: THREE.Vector4 } {
  skinUniform ??= { value: new T.Vector4(0, 0, TOON_SKIN.on ? TOON_SKIN.whiteBalance : 0, TOON_SKIN.paint ? 1 : 0) };
  return skinUniform;
}
/** A post pass is drawing the scene into its own picture (true) or done (false): skin marks itself in alpha. */
export function setToonSkinMark(on: boolean): void { if (skinUniform) skinUniform.value.x = on && TOON_SKIN.on ? 1 : 0; }
/** The skin fixes are on (the post passes read this too). */
export const toonSkinFixOn = () => TOON_SKIN.on;
/** The measuring probe: bare skin flat magenta (true), or each region its own flat colour and the rest black
 *  (2: face magenta, neck cyan, upper arm yellow, forearm green, hand blue; scripts/bench3d/skin.mjs). */
export function setToonSkinProbe(on: boolean | 2): void { if (skinUniform) skinUniform.value.y = typeof on === "number" ? on : on ? 1 : 0; }
if (typeof window !== "undefined") {
  (window as unknown as { __toonSkin?: unknown }).__toonSkin = {
    probe: setToonSkinProbe,
    get on() { return TOON_SKIN.on; },
    set on(v: boolean) { TOON_SKIN.on = v; if (skinUniform) skinUniform.value.z = v ? TOON_SKIN.whiteBalance : 0; },
  };
}

/**
 * A SOFT RIM ON EVERY STYLE A PERSON (3D plan step 2: "one soft rim light on every person, so he
 * stands out from the back wall"; step 5: "a rim light from the floodlights" on Home). Drawn in the
 * body's own shader, from a spot fixed behind him as the camera sees him: no light and no draw added.
 * One setting per page (the 3D place on screen sets it); off until a place asks for it.
 */
export const TOON_RIM_OFF = { color: "#ffffff", strength: 0 } as const;
let rimU: { uRimFx: { value: THREE.Vector4 }; uRimDirV: { value: THREE.Vector3 } } | null = null;
export function toonRimUniforms(T: Three) {
  rimU ??= { uRimFx: { value: new T.Vector4(1, 1, 1, 0) }, uRimDirV: { value: new T.Vector3(0.3, 0.5, -1).normalize() } };
  return rimU;
}
/** The rim for every Style A person on this page: colour (sRGB), strength (0 off … ~1), from (camera frame: +x right, +y up, −z behind him). */
export function setToonRim(T: Three, o: { color: string; strength: number; from?: [number, number, number] }): void {
  const u = toonRimUniforms(T);
  const c = new T.Color(o.color);
  u.uRimFx.value.set(c.r, c.g, c.b, o.strength);
  if (o.from) u.uRimDirV.value.set(...o.from).normalize();
}
/**
 * A rim for one draw only, then the page's own rim back (the headshot maker,
 * lib/star/headshot3d/maker.ts: it draws a picture while Home's player or a
 * 3D place may own the page's rim).
 */
export function withToonRim<R>(T: Three, o: { color: string; strength: number; from?: [number, number, number] }, draw: () => R): R {
  const u = toonRimUniforms(T);
  const fx = u.uRimFx.value.clone(), dir = u.uRimDirV.value.clone();
  setToonRim(T, o);
  try { return draw(); } finally { u.uRimFx.value.copy(fx); u.uRimDirV.value.copy(dir); }
}

/** The cloth: weave strength (± share of the colour) and how much darker a stitched seam is. */
export const TOON_CLOTH = { weave: 0.04, seam: 0.3 } as const;

/**
 * Where the shirt's lettering goes on a Style A body, from that head's own
 * bones and kit lines (rest pose, metres), so it is right for every head and
 * build (a build is a scale of the whole person, so the rest-pose spot holds).
 *   number: centred between the shoulder blades, its middle 0.17 m under the shoulder joints
 *   name:   arched above it, just under the collar
 *   front:  a small number on his right chest, level with the badge
 */
export function toonShirtLayout(m: { shoulderY: number; collarY: number }) {
  return {
    number: { x: 0, y: m.shoulderY - 0.17, size: 0.27 },
    name: { x: 0, y: m.shoulderY - 0.035, w: 0.3, h: 0.075 },
    front: { x: -0.085, y: m.collarY - 0.1, size: 0.075 },
  };
}

/** Uniforms a toon body adds to people3d's own. */
export function toonUniforms(T: Three, mask: THREE.Texture, kit: { collarY?: number; shortsLoY?: number; sleeveT?: number }, neckY: number) {
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  blank.needsUpdate = true;
  return {
    uMask: { value: mask },
    uSuit: { value: 0 },
    uSuitCoat: { value: new T.Color("#1f2533") }, uSuitTrousers: { value: new T.Color("#232733") },
    uSuitShirt: { value: new T.Color("#eef0f2") }, uSuitTie: { value: new T.Color("#7a1d2b") }, uShoes: { value: new T.Color("#141416") },
    uBoot2: { value: new T.Color("#141416") }, uBoot3: { value: new T.Color("#141416") }, uBoot4: { value: new T.Color("#141416") },
    uBootK: { value: new T.Vector4(0, 0, 0, 0) },
    uKit2: { value: new T.Vector4(kit.collarY ?? neckY - 0.03, kit.shortsLoY ?? 0.65, kit.sleeveT ?? 0.75, 0) },
    uHairCut: { value: new T.Vector4(0, 0, 0, 0) }, uNeckY: { value: new T.Vector2(0, 0) },
    uSoftHair: { value: 0 }, uShaven: { value: 0 }, uIrisBrown: { value: 0 },
    uBadge: { value: blank as THREE.Texture }, uBadgeOn: { value: 1 },
    uShade: { value: new T.Vector4(0, 0.35, 0, 0) }, uJaw: { value: new T.Vector2(0, 0) },
    uName: { value: blank as THREE.Texture }, uNameOn: { value: 0 },
    uNameBox: { value: new T.Vector4(0, 1.37, 0.3, 0.075) },
    uFrontNum: { value: new T.Vector4(-0.085, (kit.collarY ?? neckY - 0.03) - 0.1, 0.075, 1) },
    uPattern: { value: new T.Vector4(0, 0.1, 0, 0) }, uPat2: { value: new T.Color(1, 1, 1) },
    uCloth: { value: new T.Vector4(TOON_CLOTH.weave, TOON_CLOTH.seam, 0.7, 0) },
    uHome: { value: new T.Vector4(0, HOME_LIGHT.ink, HOME_LIGHT.cap, 0) },
    uHomeSun: { value: new T.Vector3(...HOME_LIGHT.sunDir).normalize() },
    uSmall: { value: new T.Vector4(0, 0, 0, 0) },
    uHomeSky: { value: new T.Vector3(...HOME_SKY).multiplyScalar(HOME_LIGHT.hemi) }, uHomeGnd: { value: new T.Vector3(...HOME_GROUND).multiplyScalar(HOME_LIGHT.hemi) },
    uHomeSunC: { value: new T.Vector3(...HOME_SUN).multiplyScalar(HOME_LIGHT.sun) }, uHomeK: { value: new T.Vector4(0, 1, 0.45, 0) },
    // the moving face (TOON_FACE, toon/face.ts): off until a face is added
    uTfOn: { value: new T.Vector4(0, 0, 0, 0) },
    uTfEyeR: { value: new T.Vector4(-0.045, 1.65, 0.016, 0.009) }, uTfEyeL: { value: new T.Vector4(0.045, 1.65, 0.016, 0.009) },
    uTfIrisA: { value: new T.Vector4(0, 0, 0, 0) }, uTfIrisB: { value: new T.Vector2(0, 0) },
    uTfGaze: { value: new T.Vector4(0, 0, 1, 0) }, uTfMouth: { value: new T.Vector4(0, 1.57, 0.022, 0) }, uTfSmile: { value: 0 },
    uTfSheet: { value: null }, uTfEyes: { value: new T.Vector2(-1, 1) },
    uTfWhite: { value: new T.Color(0.86, 0.84, 0.8) }, uTfLidC: { value: new T.Color(0.6, 0.4, 0.3) }, uTfLash: { value: new T.Color(0.05, 0.03, 0.025) },
    // the drawn face (TOON_FACEID, faceIdApply.ts): read only by a person given a FaceId
    uFiLm1: { value: new T.Vector4(0, 0.046, 1.65, 1.68) }, uFiLm2: { value: new T.Vector4(1.6, 0.19, 1.57, 1.51) }, uFiLm3: { value: new T.Vector4(0.028, 0.045, 0, 1) },
    uFiEye: { value: new T.Vector4(0.0178, 0.0085, 0.0052, 0.06) }, uFiEye2: { value: new T.Vector4(0, 0, 0.0074, 1) }, uFiEye3: { value: new T.Vector4(0, 0.3, 1, 0) }, uFiEye4: { value: new T.Vector4(0.6, 0, 0, 0) },
    uFiBrL: { value: new T.Vector4() }, uFiBrS: { value: new T.Vector3(1, 1, 1) }, uFiBrM: { value: new T.Vector4(0.0042, 0.5, 0, 0) }, uFiBrN: { value: new T.Vector4(0, 1, 0.9, 0) }, uFiBrR: { value: new T.Vector2(1, 0) },
    uFiBrowA: { value: new T.Vector4(0.0215, 0.0058, 0.0035, 0.003) }, uFiBrowB: { value: new T.Vector4(2.3, 0.02, 0.45, 0.8) },
    uFiMouth: { value: new T.Vector4(0.028, 0.0045, 0.006, 0.8) }, uFiMarks: { value: new T.Vector4(0, 0, 0, 0) }, uFiGrey: { value: 0 }, uFiSoft: { value: 0 }, uFiFringe: { value: 0 }, uFiMole: { value: new T.Vector4(0, 0, 0, 1) },
    uFiHair: { value: new T.Vector4(-1, 0, 0, 0) }, uFiBeard: { value: new T.Vector4(0, 0, 0, 0) }, uFiBeard2: { value: new T.Vector4(0.5, 0, 0, 0) }, uFiBeard3: { value: new T.Vector4(0.02, 1.51, 0, 0) },
    uFiIris: { value: new T.Color("#4a2c17") }, uFiLip: { value: new T.Color("#9a5a4a") }, uFiBrowC: { value: new T.Color("#17120f") },
    uFiExA: { value: new T.Vector4(1, 0, 0, 0) }, uFiExB: { value: new T.Vector4(0, 0, 0, 0) }, uFiExC: { value: new T.Vector4(0.04, 0, 0, 0) }, uFiExD: { value: new T.Vector4(0, 0, 0, 0) },
  };
}

/**
 * Turn a body's MeshStandardMaterial into Style A. `head` and `accessories`
 * are people3d.ts's own shader pieces (its uniforms, and the arm/head
 * accessories), passed in so this file never imports people3d.
 */
export function patchToonBody(T: Three, mat: THREE.MeshStandardMaterial, u: Record<string, { value: unknown }>, head: string, accessories: string) {
  mat.metalness = 0;
  mat.roughness = 0.9;
  mat.envMapIntensity = 0.8;
  const lightsPars = (T.ShaderChunk as Record<string, string>).lights_physical_pars_fragment
    .replace("vec3 irradiance = dotNL * directLight.color;", "vec3 irradiance = toonStep(dotNL) * tnSkinLight(directLight.color);\n\ttnLitEdge = max(tnLitEdge, step(0.42, dotNL) * dot(directLight.color, vec3(0.33)));")
    // The highlight keeps the real light falloff. With the cel band's light (full even at a grazing
    // angle) the GGX term, which divides by the light's angle, blew up to single white pixels along
    // the silhouette that the bloom turned into glowing squares (Harry, 9 Oct 2026).
    .replace("reflectedLight.directSpecular += irradiance * BRDF_GGX(", "reflectedLight.directSpecular += (dotNL * directLight.color) * BRDF_GGX(");
  const skinU = toonSkinUniform(T);
  mat.onBeforeCompile = (sh, renderer) => {
    Object.assign(sh.uniforms, u);
    // straight to the screen through three's ACES: skin gets its curve here (TN_ACES_SCREEN), not in a post pass
    const rt = (renderer as unknown as { getRenderTarget?: () => { isXRRenderTarget?: boolean } | null }).getRenderTarget?.() ?? null;
    if ((renderer as unknown as { toneMapping?: number }).toneMapping === T.ACESFilmicToneMapping && (!rt || rt.isXRRenderTarget)) sh.fragmentShader = "#define TN_ACES_SCREEN\n" + sh.fragmentShader;
    // straight to the screen through look H's grade (Low: real/toneGrade.ts in CustomToneMapping): skin takes the
    // grade's skin version (hue kept, spared the tint, S-curve and colour cube), as the High pass does by its mark
    if ((renderer as unknown as { toneMapping?: number }).toneMapping === T.CustomToneMapping && (!rt || rt.isXRRenderTarget) && (T.ShaderChunk as Record<string, string>).tonemapping_pars_fragment.includes("HgSkinToneMapping")) sh.fragmentShader = "#define TN_GRADE_SCREEN\n" + sh.fragmentShader;
    sh.uniforms.uFill = (u as Record<string, { value: number }>).uFill ?? { value: 0 }; // fuller arms, legs and body (a career's match men: smallMen.ts)
    sh.uniforms.uSkinFx = skinU;
    sh.uniforms.uDarkSkin = toonDarkSkinUniform(T);
    Object.assign(sh.uniforms, toonRimUniforms(T));
    sh.vertexShader = sh.vertexShader
      // TOON_AREST: a body rebuilt to other proportions (toon/proportions.ts) carries the file's own rest
      // as aRest; the kit lines, the number and the face are painted from it, so they stay on the body
      .replace("#include <common>", "#include <common>\nuniform float uFill;\nvarying vec3 vRest;\nvarying vec3 vRestN;\n#ifdef TOON_AREST\nattribute vec3 aRest;\n#endif\n#ifdef TOON_BEARD\nattribute vec2 aBeard;\nvarying vec2 vBeard;\n#endif")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed += vec3(normal.x, max(normal.y, 0.0), normal.z) * uFill * (1.0 - smoothstep(1.44, 1.54, position.y));\n#ifdef TOON_AREST\nvRest = aRest;\n#else\nvRest = position;\n#endif\nvRestN = normal;\n#ifdef TOON_BEARD\nvBeard = aBeard;\n#endif");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>${head}${TOON_HEAD}${FI_HEAD}${INK_HEAD}`)
      // a far, small man (smallMen.ts SMALL_INK): the skin/hair map's mip bias fades out below fromPx drawing
      // pixels tall (the far mip is already coarse; the extra bias turned faces and hair into flat blocks)
      .replace("#include <map_fragment>", `float tnSmallFar = 1.0 - smoothstep(${SMALL_INK.toPx.toFixed(1)}, ${SMALL_INK.fromPx.toFixed(1)}, 1.8 / max(max(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))), 1e-5));
float tnBig2 = smoothstep(420.0, 640.0, 1.8 / max(max(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))), 1e-5));
float tnBig = smoothstep(${MATCH_BIG.fromPx.toFixed(1)}, ${MATCH_BIG.toPx.toFixed(1)}, 1.8 / max(max(length(dFdx(vViewPosition)), length(dFdy(vViewPosition))), 1e-5));
${(T.ShaderChunk as Record<string, string>).map_fragment.replace("texture2D( map, vMapUv )", "texture2D( map, vMapUv, uSmall.y * (1.0 - tnSmallFar) * (1.0 - tnBig) )")}${TOON_BODY}${accessories}`)
      .replace("#include <lights_physical_pars_fragment>", lightsPars)
      // the shadow side: sky light a touch cooler (Style A's purple shadows)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vec3(0.9, 0.9, 1.06);\nreflectedLight.indirectDiffuse = tnSkinLight(reflectedLight.indirectDiffuse);")
      .replace("#include <opaque_fragment>", `{
  // a warm rim on the lit edge (golden hour)
  // (at a real edge of him only: under a lifted arm the shirt is stretched flat to the camera while its smooth normal still looks away, and that lit up as a pale pink patch)
  float tnFlat = abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition))) - 0.12;
  float tnF = 1.0 - saturate(max(dot(normal, normalize(vViewPosition)), tnFlat));
  float tnRim = step(0.72, tnF) * step(0.05, tnLitEdge);
  tnRim = mix(tnRim, 0.4 * smoothstep(0.55, 1.0, tnF) * step(0.05, tnLitEdge), clamp(max(tnTone, tnSkin), 0.0, 1.0));   // (on skin a soft glow: the hard band was an orange stripe in front of the ear and down the far cheek)
  // capped: a bright lamp close by (the shop's spots) made the rim burn white through the bloom
  outgoingLight += tnRim * 0.35 * tnSkinLight(vec3(1.0, 0.75, 0.45)) * diffuseColor.rgb * clamp(tnLitEdge, 0.5, 1.2);
  // TOON_RIM: a soft back light on the silhouette from a fixed spot behind him as the camera sees it
  // (no light, no draw: so he stands out from the wall or the picture behind him)
  if (uRimFx.w > 0.0) {
    float rNdv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    rNdv = max(rNdv, tnFlat);
    float rK = pow(1.0 - rNdv, 2.4) * smoothstep(-0.3, 0.55, dot(normal, normalize(uRimDirV)));
    // on skin the rim takes the skin's own colour (a flat 0.3 of white drew a pale ring round a dark jaw)
    outgoingLight += uRimFx.rgb * rK * uRimFx.w * mix(0.3 + diffuseColor.rgb, 1.3 * diffuseColor.rgb, tnTone * uSkinFx.w);
  }
  // TOON_DARK_SKIN: the darkest skin tones shown by their shine and a warm edge, from the scene's own light
  if (uDarkSkin.w > 0.0 && tnSkin > 0.02 && uHome.x < 0.5) {
    const vec3 dsY = vec3(0.2126, 0.7152, 0.0722);
    float dsK = (1.0 - smoothstep(${TOON_DARK_SKIN.from.toFixed(3)}, ${TOON_DARK_SKIN.to.toFixed(3)}, dot(uSkinTone, dsY))) * uDarkSkin.w * tnSkin;
    if (dsK > 0.0) {
      vec3 dsV = normalize(vViewPosition);
      vec3 dsUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      float dsNv = clamp(dot(normal, dsV), 0.0, 1.0);
      // how much light the scene puts on him here (a night room stays a night room)
      float dsE = dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.3333)) / max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-3);
      float dsEa = dot(reflectedLight.indirectDiffuse, vec3(0.3333)) / max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-3);
      float dsSheen = pow(clamp(dot(normal, normalize(dsV + dsUp * 0.85)), 0.0, 1.0), 5.0);
      float dsEdge = pow(1.0 - dsNv, 2.5) * smoothstep(-0.3, 0.5, dot(normal, dsUp));
      vec3 dsHue = uSkinTone / max(dot(uSkinTone, dsY), 1e-4);
      vec3 dsWarm = mix(vec3(1.0, 0.86, 0.74), dsHue * vec3(1.0, 0.95, 0.9), 0.55);
      // the shade side: up towards the lit side's level (never above it)
      float dsDeep = clamp(1.0 - dsE / max(dsEa * 2.2, 1e-3), 0.0, 1.0);
      outgoingLight *= 1.0 + uDarkSkin.z * dsK * dsDeep;
      outgoingLight += dsK * dsE * (uDarkSkin.x * dsSheen + uDarkSkin.y * dsEdge) * dsWarm * RECIPROCAL_PI * 3.0;
    }
  }
  if (tnHair > 0.02) { float hrK = 1.0 / max(dot(diffuseColor.rgb, vec3(0.3333)), 1e-3), hrA = dot(reflectedLight.indirectDiffuse, vec3(0.3333)) * hrK; outgoingLight = tnHairLight(outgoingLight, reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, hrA, 1.6 * hrA); }
  // CLOTH FORM (uCloth.w, off by default; docs/plans/PEOPLE_OPTIONS.md option D): everything that is not
  // skin gets a soft second tone where it turns away from the camera and where it faces the floor, so a
  // shirt and trousers show their shape under a flat indoor light (no light, no draw)
  if (uCloth.w > 0.0 && tnTone < 0.5) {
    float cfN = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    float cfUp = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    float cfK = 0.6 * pow(1.0 - cfN, 1.5) + 0.3 * smoothstep(0.15, -0.75, cfUp);
    outgoingLight *= mix(vec3(1.0), vec3(0.50, 0.48, 0.60), clamp(cfK * uCloth.w, 0.0, 1.0));
    outgoingLight += diffuseColor.rgb * 0.05 * uCloth.w * smoothstep(0.2, 0.9, cfUp);
  }
  if (uHome.x > 0.5) {
    // THE HOME PLAYER'S LIGHT (HOME_LIGHT): the man lit as Home lights him (ToonHomePlayer: a sky/grass
    // hemisphere 1.2 and a warm sun 2.6 from the camera's upper right, cel bands, the warm rim),
    // whatever the stadium's lamps do; an ink line on his silhouette in place of the hull outline
    // (no extra draw); never bright enough to bloom (the halo round white shorts).
    vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    // a small man (uSmall.x, smallMen.ts flatCel): one sky tone and a hard sun step, no rim: 2 tones + the ink
    // (MATCH_BIG: that is for a man far away; close up he has his full shape back)
    float hFlat = uSmall.x * (1.0 - tnBig);
    float hK = mix(dot(normal, upV) * 0.5 + 0.5, 0.6, hFlat);
    vec3 hemi = tnSkinLight(mix(uHomeGnd, uHomeSky, hK) * vec3(0.9, 0.9, 1.06));
    float hSd = dot(normal, normalize(uHomeSun));
    // a far, small man (smallMen.ts SMALL_INK): the step's edge softened over about a pixel, so it reads
    // as one clean band instead of specks; at SMALL_INK.fromPx drawing pixels tall and above, the hard step
    float hW = fwidth(hSd) * tnSmallFar + 1e-5;
    vec3 hSun;
    if (uHomeK.x > 0.5) {
      // a match man: one soft-edged step far away, two steps and a little roundness close up, and the stand's shade
      float hSide = mix(uHomeK.z, 1.0, 0.32 * (1.0 - hFlat));
      float hStep = smoothstep(0.12 - hW, 0.2 + hW, hSd);
      float hRound = mix(1.0, 0.86 + 0.2 * clamp(hSd, 0.0, 1.0), 1.0 - hFlat);
      hSun = vec3(mix(uHomeK.z, mix(1.0, hSide + (1.0 - hSide) * smoothstep(0.4, 0.62, hSd), 0.45 * (1.0 - hFlat)), hStep) * hRound);
      hSun *= mix(uHomeK.y, 1.0, tnInSun);
    } else hSun = uSmall.x > 0.5 ? vec3(mix(0.45, 1.0, smoothstep(0.2 - hW, 0.2 + hW, hSd))) : toonStep(hSd);
    vec3 hSunC = uHomeK.x > 0.5 ? tnSkinLight(uHomeSunC) : uHomeSunC;
    vec3 hl = diffuseColor.rgb * RECIPROCAL_PI * (hemi + hSun * hSunC);
    hl += (1.0 - uHomeK.x) * (1.0 - uSmall.x) * step(0.72, tnF) * step(0.42, hSd) * 0.42 * vec3(1.0, 0.75, 0.45) * diffuseColor.rgb;
    // TOON_DARK_SKIN under the Home light too (17 Dec 2026, the story work's dark-skin fix ported to the match men:
    // before, this branch replaced the light and dropped it, so the darkest tones drew as one flat shape). The same
    // sheen and warm edge, from this branch's own light level; softer on a far, small man (flat cel, 35 px).
    if (uDarkSkin.w > 0.0 && tnSkin > 0.02) {
      const vec3 hdY = vec3(0.2126, 0.7152, 0.0722);
      float hdK = (1.0 - smoothstep(${TOON_DARK_SKIN.from.toFixed(3)}, ${TOON_DARK_SKIN.to.toFixed(3)}, dot(uSkinTone, hdY))) * uDarkSkin.w * tnSkin * (1.0 - 0.6 * uSmall.x);
      if (hdK > 0.0) {
        vec3 hdV = normalize(vViewPosition);
        float hdNv = clamp(dot(normal, hdV), 0.0, 1.0);
        float hdSheen = pow(clamp(dot(normal, normalize(hdV + upV * 0.85)), 0.0, 1.0), 5.0);
        float hdEdge = pow(1.0 - hdNv, 2.5) * smoothstep(-0.3, 0.5, dot(normal, upV));
        float hdE = dot(hemi + hSun * hSunC, vec3(0.3333)) * RECIPROCAL_PI;
        vec3 hdHue = uSkinTone / max(dot(uSkinTone, hdY), 1e-4);
        vec3 hdWarm = mix(vec3(1.0, 0.86, 0.74), hdHue * vec3(1.0, 0.95, 0.9), 0.55);
        hl += hdK * hdE * (uDarkSkin.x * hdSheen + uDarkSkin.y * hdEdge) * hdWarm * RECIPROCAL_PI * 3.0;
      }
    }
    hl = tnHairLight(hl, (hemi + hSun * hSunC) * RECIPROCAL_PI * diffuseColor.rgb, dot(hemi, vec3(0.3333)) * RECIPROCAL_PI, dot(hSunC, vec3(0.3333)) * RECIPROCAL_PI);
    // brown hair stays brown on a small match man (28 Dec 2026: it drew four times darker than the colour you chose, so the
    // man in the garden and the man in the match read as two people). Black stays black, fair hair is bright already.
    if (uHomeK.x > 0.5 && tnHair > 0.02) {
      const vec3 hrW = vec3(0.2126, 0.7152, 0.0722);
      float hrY = dot(uHairK, hrW), hrB = tnHair * smoothstep(0.009, 0.022, hrY) * (1.0 - smoothstep(0.07, 0.2, hrY));
      hl *= 1.0 + 1.5 * hrB;
      hl = mix(hl, uHairK * dot(hl, hrW) / max(hrY, 1e-4), 0.6 * hrB);   // (and its shine is brown too, not grey)
    }
    hl *= 1.0 - 0.72 * smoothstep(0.80, 0.94, tnF) * uHome.y;
    outgoingLight = min(hl, vec3(uHome.z));
  }
}
outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.99, 1.0, 1.015), 0.8 * tnGrey);
#include <opaque_fragment>
// the 3D match's men are marked in the picture's alpha (0.5) so Medium's post pass keeps them clean
// (real/post.ts menClean). Opaque, so the alpha is never blended; nothing else reads it.
if (uHome.x > 0.5) gl_FragColor.a = 0.5;
// TOON_SKIN: the probe paints bare skin one flat magenta (scripts/bench3d measure skin through it);
// the mark tells a post pass which pixels are skin (alpha 0.75), so its tone curve and grade keep their tone
#ifdef TN_ACES_SCREEN
if (tnTone > 0.5 && uSkinFx.z > 0.0) gl_FragColor.rgb = tnSkinPreTone(gl_FragColor.rgb);
#endif
if (uSkinFx.y > 1.5) gl_FragColor = tnSkin > 0.5 ? vec4(tnRegion == 1.0 ? vec3(0.7, 0.0, 0.7) : tnRegion == 2.0 ? vec3(0.0, 0.7, 0.7) : tnRegion == 3.0 ? vec3(0.7, 0.7, 0.0) : tnRegion == 4.0 ? vec3(0.0, 0.7, 0.0) : vec3(0.0, 0.0, 0.7), 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
else if (uSkinFx.y > 0.5 && tnSkin > 0.5) gl_FragColor = vec4(3.0, 0.0, 3.0, 1.0);
// 17 Dec 2026: the match men's skin too (it was left on the men's 0.5: the pass graded it like cloth, sat 1.35,
// per-channel ACES, and brown skin came out orange 237,131,45 under the floodlights; real/post.ts isMan takes both)
else if (uSkinFx.x > 0.5 && tnTone > 0.5) gl_FragColor.a = ${TOON_SKIN_MARK.toFixed(2)};`)
      .replace("#include <tonemapping_fragment>", `#if defined( TONE_MAPPING ) && defined( TN_GRADE_SCREEN )
if ((tnTone > 0.5 && uSkinFx.z > 0.0) || uHomeK.x > 0.5) gl_FragColor.rgb = HgSkinToneMapping(gl_FragColor.rgb); else gl_FragColor.rgb = toneMapping(gl_FragColor.rgb);
#else
#include <tonemapping_fragment>
#endif
// Straight to the screen there is no pass to read the marks above, and the match canvas lets the page through: a man
// marked 0.5 was half see-through on Low, washed out over the white page (Harry, 25 Dec 2026: "why are the players so
// BRIGHT"). On the screen he is solid (or as faded as his material says).
#ifdef TONE_MAPPING
gl_FragColor.a = diffuseColor.a;
#endif`);
  };
  mat.customProgramCacheKey = () => "people3d-toon-v24";
}
