/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * A FACE IN A TALK, LIT AND LIVED IN (Harry, 25 Dec 2026: "lighting on people's faces and faces in general aren't
 * emotive enough, don't look real enough, there's not enough separation between faces and clothes and hair").
 *
 * The body's own shader (style3d/toon/shader.ts) draws the man; this adds what a talk's close-up needs, on top of it and
 * only on the people of a talk (talkLight.ts puts it on them), so every other place draws as it did:
 *
 *   THE KEY     a light side and a dark side to a face, from the same side as the room's soft key: his far cheek, the side
 *               of his nose, under his brow, lower lip and jaw go into a soft shade. The nose and the brow throw their own
 *               shadow (worked out from the measured spots of his head, no shadow map). Skin keeps his own colour in any room.
 *   THE EYES    one clear light in each, on the key's side.
 *   THE CLOTH   a little darker than his face, a white shirt never whiter than it, black cloth with a shape.
 *   THE LINES   a face is not only a mouth and two brows: the fold from the nose to the mouth in a smile, the two lines
 *               between the brows in anger, the forehead in a surprise, the pouch under a narrowed eye, a flush, a swallow.
 *
 * No light, no draw, no texture: one more piece of the shader he already has.
 */
import { toonFaceOf } from "../../style3d/toon/face";
import type { Vec3 } from "../types";

/** The numbers (scripts/talk/sheet.mjs --vary "skin.…"). */
export const TALK_SKIN = {
  /** How dark the shade side is (1 = as the lit side), its colour against the lit one, and how strong the thrown shadows are. */
  shade: 0.4, tone: [1.03, 0.97, 0.98] as Vec3, cast: 0.75,
  /** Where the light side ends: cos of the angle to the key, from (all shade) … to (all light). */
  edge: [0.08, 0.62] as [number, number],
  /** How much of the room's colour is taken off his skin (1 = all). */
  own: 0.8,
  /** The shine of skin towards the key. */
  sheen: 0.1,
  /** Cloth against skin; the brightest cloth may be; how much of its shape shows. */
  cloth: 0.8, white: 0.36, form: 0.55,
  catch: 1,
};

/** What a face has besides its fourteen numbers (life/talkFace.ts). */
export interface FaceExtras { blush?: number; swallow?: number; wet?: number }

interface Worn { u: Record<string, { value: any }>; head: number }
const WORN = new WeakMap<object, Worn>();

const HEAD = /* glsl */ `
uniform vec4 uTkK;   // the key: from where (world), how much of all this (0..1)
uniform vec3 uTkR;   // the same, in his head's own frame
uniform vec4 uTkA;   // his face's middle x, eyes y, brow y, nose tip y
uniform vec4 uTkB;   // nose tip z, mouth y, chin y, half the eyes' distance
uniform vec4 uTkFx;  // blush, swallow (0..1 up the throat), wet eyes, half the mouth's width
uniform vec4 uTkS;   // shade, thrown shadows, own colour, sheen
uniform vec4 uTkC;   // cloth, white, form, catch light
uniform vec4 uTkE;   // the light side's edge, from, to
uniform vec3 uTkT;
float tkCatch = 0.0, tkWhite = 0.0;
float tkBell(float d, float s) { return exp(-(d * d) / (s * s)); }
float tkLine(float d, float w) { return 1.0 - smoothstep(w * 0.2, w, abs(d)); }
// how much of the key his own nose, brow and lip keep off this point of his face
float tkCast(vec3 p) {
  float x = p.x - uTkA.x, sh = 0.0;
  if (x * uTkR.x < 0.0 && uTkR.z > 0.05) {
    float s = -x / uTkR.x, y = p.y + s * uTkR.y, z = p.z + s * uTkR.z;
    float down = clamp((uTkA.y - y) / max(uTkA.y - uTkA.w, 0.01), 0.0, 1.0);
    float ridge = uTkB.x - 0.03 * (1.0 - down * down);
    float on = smoothstep(uTkA.w - 0.014, uTkA.w - 0.004, y) * (1.0 - smoothstep(uTkA.y, uTkA.y + 0.014, y));
    sh = smoothstep(-0.001, 0.009, ridge - z) * on * (1.0 - smoothstep(0.03, 0.052, abs(x)));
  }
  float up = clamp(uTkR.y * 1.6, 0.0, 1.0), ax = abs(x);
  // under the brow, under the tip of the nose, under the lower lip
  sh = max(sh, up * 0.75 * smoothstep(uTkA.y - 0.006, uTkA.y + 0.012, p.y) * (1.0 - smoothstep(uTkA.z - 0.006, uTkA.z + 0.004, p.y)) * (1.0 - smoothstep(0.05, 0.072, ax)));
  sh = max(sh, up * 0.9 * tkBell(ax, 0.017) * tkBell(p.y - (uTkA.w - 0.015), 0.006));
  sh = max(sh, up * 0.6 * tkBell(ax, uTkFx.w * 0.8) * tkBell(p.y - (uTkB.y - 0.017), 0.006));
  return sh;
}
`;

/** On the paint: what the feeling does to the skin. */
const LINES = /* glsl */ `
if (uTkK.w > 0.0 && tnTone > 0.3) {
  vec3 p = vRest;
  float x = p.x - uTkA.x, ax = abs(x), front = smoothstep(uTkB.x - 0.11, uTkB.x - 0.07, p.z) * tnTone * (1.0 - tfEyesK), k = 0.0;
  if (p.y > uTkB.z - 0.02 && front > 0.0) {
    float glad = clamp(uFiExC.x, 0.0, 1.4), low = clamp(-uFiExC.x, 0.0, 1.2), ang = clamp(uFiExB.z, 0.0, 1.5), sad = clamp(uFiExB.y, 0.0, 1.5), up = clamp(uFiExB.x, 0.0, 1.6), squint = clamp(uFiExA.y, 0.0, 1.0);
    float smirk = uFiExC.w * sign(x);
    float mw = uTkFx.w, ey = uTkA.y, by = uTkA.z, ny = uTkA.w, my = uTkB.y;
    // from the wing of the nose round the corner of the mouth
    float a = clamp((ny + 0.004 - p.y) / max(ny + 0.004 - (my - 0.012), 0.01), 0.0, 1.0);
    float fx = mix(0.019, mw + 0.014 + 0.004 * glad, pow(a, 0.75)) + 0.006 * sin(a * 3.1416) * glad;
    float on = smoothstep(0.0, 0.15, a) * (1.0 - smoothstep(0.82, 1.0, a));
    float g1 = max(glad + max(smirk, 0.0), 0.0);
    k += on * tkLine(ax - fx, 0.0042) * (0.36 * min(g1, 1.2) + 0.14 * low + 0.2 * ang);
    // the cheek it pushes up catches the light over its lower edge
    float ck = tkBell(ax - 0.05, 0.017) * tkBell(p.y - (ey - 0.036), 0.013);
    diffuseColor.rgb *= 1.0 + 0.1 * ck * min(g1, 1.2);
    // the pouch under a narrowed eye, and the lines at its outer corner
    float ex = ax - uTkB.w;
    k += 0.3 * squint * tkLine(p.y - (ey - 0.0165 - 2.2 * ex * ex * 4.0 + 0.002 * squint), 0.0032) * (1.0 - smoothstep(0.014, 0.024, abs(ex)));
    if (ex > 0.018) k += 0.26 * squint * min(g1, 1.0) * (1.0 - smoothstep(0.03, 0.036, ex)) * smoothstep(0.018, 0.021, ex) * max(max(tkLine(p.y - (ey + 0.002 + 0.3 * (ex - 0.018)), 0.0016), tkLine(p.y - (ey - 0.003), 0.0016)), tkLine(p.y - (ey - 0.008 - 0.35 * (ex - 0.018)), 0.0016));
    // between the brows: two lines and a knot in anger, one slope each side in grief
    k += 0.55 * ang * tkLine(ax - 0.0075 + 0.12 * (p.y - by), 0.0030) * smoothstep(by - 0.016, by - 0.008, p.y) * (1.0 - smoothstep(by + 0.008, by + 0.02, p.y));
    k += 0.3 * ang * tkBell(p.y - (ey + 0.008), 0.006) * tkBell(ax, 0.012);
    k += 0.4 * sad * tkLine(ax - 0.010, 0.0030) * smoothstep(by - 0.004, by + 0.004, p.y) * (1.0 - smoothstep(by + 0.012, by + 0.024, p.y));
    // the forehead: right across in surprise, only the middle in grief
    float fw = mix(0.05, 0.026, clamp(sad * 1.2 - up, 0.0, 1.0)), fk = max(0.34 * up, 0.42 * sad);
    for (int i = 0; i < 3; i++) k += fk * (1.0 - 0.25 * float(i)) * tkLine(p.y - (by + 0.026 + 0.0125 * float(i) + (sad > up ? 5.0 : -2.0) * x * x), 0.0028) * (1.0 - smoothstep(fw * 0.7, fw, ax));
    // the corners pulled down, the chin bunched
    k += 0.3 * low * tkLine(ax - (mw + 0.004 + 0.12 * (my - p.y)), 0.0036) * (1.0 - smoothstep(my - 0.006, my - 0.002, p.y)) * smoothstep(my - 0.03, my - 0.016, p.y);
    k += 0.26 * clamp(low * 0.8 + uFiExD.y * 0.5, 0.0, 1.0) * tkBell(p.y - (my - 0.021), 0.0042) * tkBell(ax, 0.017);
    // the flush: cheeks, nose, up to the ears
    float fl = uTkFx.x * max(max(tkBell(ax - 0.052, 0.03) * tkBell(p.y - (ey - 0.036), 0.024), 0.7 * tkBell(ax, 0.02) * tkBell(p.y - ny, 0.016)), 0.35);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 0.66, 0.64), clamp(fl, 0.0, 1.0) * 0.85);
  } else if (uTkFx.x > 0.0 && p.y > uTkB.z - 0.03) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 0.66, 0.64), uTkFx.x * 0.45);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.55, 0.42, 0.4), clamp(k, 0.0, 0.85) * front);
  // the lump in his throat goes up and comes down
  if (uTkFx.y > 0.001 && p.y < uTkB.z) {
    float ay = uTkB.z - 0.058 + 0.02 * uTkFx.y;
    diffuseColor.rgb *= 1.0 + 0.3 * tkBell(ax, 0.009) * tkBell(p.y - ay, 0.008) - 0.4 * tkBell(ax, 0.013) * tkBell(p.y - (ay - 0.013), 0.006);
  }
} else if (uTkK.w > 0.0 && vRest.y < uTkB.z - 0.005) {
  float l = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  tkWhite = l;
  if (l > uTkC.y) diffuseColor.rgb *= (uTkC.y + (l - uTkC.y) * 0.3) / l;
}
`;

/** On the light: which side of him it comes from. */
const LIGHT = /* glsl */ `
if (uTkK.w > 0.0) {
  const vec3 tkY = vec3(0.2126, 0.7152, 0.0722);
  vec3 tkK = normalize((viewMatrix * vec4(uTkK.xyz, 0.0)).xyz), tkV = normalize(vViewPosition);
  float tkD = dot(normal, tkK);
  // a head is read by its big shape: half of the turn from light to shade is the head's own round, not each cheek's facet
  if (vRest.y > uTkB.z - 0.02) tkD = mix(tkD, dot(normalize(vRest - vec3(uTkA.x, uTkA.y - 0.02, uTkB.x - 0.135)), uTkR), 0.55);
  float tkL = smoothstep(uTkE.x, uTkE.y, tkD);
  if (tnTone > 0.0) {
    // his own colour, whatever the room's
    vec3 own = diffuseColor.rgb * (dot(outgoingLight, tkY) / max(dot(diffuseColor.rgb, tkY), 1e-4));
    outgoingLight = mix(outgoingLight, own, uTkS.z * tnTone * tnTone * tnTone);
    float head = smoothstep(uTkB.z - 0.02, uTkB.z, vRest.y);
    float thrown = tkCast(vRest) * head * smoothstep(uTkB.x - 0.1, uTkB.x - 0.07, vRest.z);
    // the head stands over the neck
    thrown = max(thrown, 0.8 * (1.0 - smoothstep(uTkB.z - 0.03, uTkB.z - 0.004, vRest.y)) * smoothstep(uTkB.z - 0.12, uTkB.z - 0.05, vRest.y));
    float sh = max(1.0 - tkL, thrown * uTkS.y) * tnTone * uTkK.w * (1.0 - 0.55 * tfEyesK);
    outgoingLight *= mix(vec3(1.04), uTkT * uTkS.x, sh);
    outgoingLight += diffuseColor.rgb * dot(outgoingLight, tkY) * uTkS.w * (1.0 - sh) * tnTone * (1.0 - tfEyesK) * 6.0 * pow(clamp(dot(normal, normalize(tkK + tkV)), 0.0, 1.0), 22.0);
    outgoingLight = mix(outgoingLight, vec3(max(1.15 * dot(outgoingLight, tkY), 0.62)), clamp(tkCatch, 0.0, 1.0) * uTkC.w);
  } else if (vRest.y < uTkB.z - 0.005) {
    // cloth: under his face, and with a shape of its own
    float n = clamp(dot(normal, tkV), 0.0, 1.0);
    outgoingLight *= mix(1.0, uTkC.x, uTkK.w) * mix(1.0, 0.62 + 0.46 * tkL, uTkC.z) * mix(1.0, 0.72 + 0.28 * n, uTkC.z);
    // near-black cloth shows its form by a little light of its own, never by a line
    outgoingLight += vec3(0.92, 0.96, 1.05) * (0.01 + 0.045 * tkL * n) * uTkC.z * (1.0 - smoothstep(0.05, 0.3, tkWhite));
  } else outgoingLight *= mix(1.0, 0.72 + 0.32 * tkL, uTkK.w);
}
#include <opaque_fragment>`;

/** The same light on his clothes, when they are a mesh of their own ("Cloth", toon/clothes): the picture's eye goes to his
 *  face, black cloth has a shape, white cloth is not the brightest thing there. */
const CLOTH_PAINT = /* glsl */ `
float tkWhite = 0.0;
if (uTkK.w > 0.0) {
  // under a jacket the shirt is only in the V and at the cuffs: in the creases of the arms it came through as white specks
  if (uTkCoat.w > 0.5 && abs(vRest.x) > 0.15 && min(length(vRest - uTkWrL), length(vRest - uTkWrR)) > 0.13 && dot(diffuseColor.rgb, vec3(0.333)) > dot(uTkCoat.rgb, vec3(0.333)) * 1.6 + 0.05) diffuseColor.rgb = uTkCoat.rgb;
  float l = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  tkWhite = l;
  if (l > uTkC.y) diffuseColor.rgb *= (uTkC.y + (l - uTkC.y) * 0.3) / l;
}
`;
const CLOTH_LIGHT = /* glsl */ `
if (uTkK.w > 0.0) {
  vec3 tkK = normalize((viewMatrix * vec4(uTkK.xyz, 0.0)).xyz), tkV = normalize(vViewPosition);
  // (some panels are wound the wrong way round, a coat's skirt among them: they face us all the same)
  vec3 tkN = dot(normal, tkV) < 0.0 ? -normal : normal;
  float tkL = smoothstep(uTkE.x, uTkE.y, dot(tkN, tkK)), n = clamp(dot(tkN, tkV), 0.0, 1.0);
  outgoingLight *= mix(1.0, uTkC.x, uTkK.w) * mix(1.0, 0.62 + 0.46 * tkL, uTkC.z) * mix(1.0, 0.72 + 0.28 * n, uTkC.z);
  outgoingLight += vec3(0.92, 0.96, 1.05) * (0.01 + 0.045 * tkL * n) * uTkC.z * (1.0 - smoothstep(0.05, 0.3, tkWhite));
}
#include <opaque_fragment>`;
function wearCloth(T: any, p: any, u: any) {
  // (a coat, an apron or a tabard worn over them takes the same light: a coat was grey to the waist and navy below it)
  for (const o of (p.body?.parent?.children ?? []) as any[]) if (o.name === "Cloth" || o.name === "StoryWear" || o.name === "Woman-tabard" || o.name === "Woman-scarf") wearOne(T, p, u, o.material, o.name !== "StoryWear");
}
function wearOne(T: any, p: any, u: any, mat: any, ownCloth: boolean) {
  if (!mat?.onBeforeCompile) return;
  const c = p.u?.uSuitCoat?.value, on = p.u?.uSuit?.value > 0.5 && c;
  const more = {
    uTkK: u.uTkK, uTkC: u.uTkC, uTkE: u.uTkE, uTkCoat: { value: on ? new T.Vector4(c.r, c.g, c.b, 1) : new T.Vector4(0, 0, 0, 0) },
    uTkWrL: { value: p.u?.uWrL?.value ?? new T.Vector3() }, uTkWrR: { value: p.u?.uWrR?.value ?? new T.Vector3() },
  };
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat) ?? (() => "");
  mat.onBeforeCompile = function (sh: any, r: any) {
    before.call(this, sh, r);
    Object.assign(sh.uniforms, more);
    // (after the cloth's own paint: the last thing before the light is worked out)
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec4 uTkK, uTkC, uTkE, uTkCoat; uniform vec3 uTkWrL, uTkWrR;")
      .replace("#include <alphamap_fragment>", `${ownCloth ? CLOTH_PAINT : CLOTH_PAINT.replace(/^ *if \(uTkCoat.*$/m, "")}\n#include <alphamap_fragment>`)
      .replace("#include <opaque_fragment>", CLOTH_LIGHT);
  };
  mat.customProgramCacheKey = () => `${key()}-talk1`;
  mat.needsUpdate = true;
}

/** His material takes the talk's piece (once). */
function wear(T: any, p: any): Worn | null {
  const had = WORN.get(p);
  if (had) return had;
  const mat = p.body?.material;
  if (!mat?.onBeforeCompile || !p.u?.uFiExA) return null;
  const face = toonFaceOf(p)?.landmarks, F = p.meta?.face, S = TALK_SKIN;
  const ex = face ? (face.eyes[1][0] - face.eyes[0][0]) / 2 : 0.045, cx = face ? (face.eyes[1][0] + face.eyes[0][0]) / 2 : 0;
  const chin = face?.chinY ?? F?.chinY ?? 1.52, eye = face?.eyes[0][1] ?? chin + 0.14;
  const u = {
    uTkK: { value: new T.Vector4(0, 1, 0, 0) }, uTkR: { value: new T.Vector3(0, 0.5, 1) },
    uTkA: { value: new T.Vector4(cx, eye, face?.browY ?? eye + 0.03, face?.nose[1] ?? eye - 0.045) },
    uTkB: { value: new T.Vector4(face?.nose[2] ?? 0.195, face?.mouth[1] ?? eye - 0.085, chin, ex) },
    uTkFx: { value: new T.Vector4(0, 0, 0, Math.min(0.031, Math.max(0.024, face?.mouth[2] ?? 0.028))) },
    uTkS: { value: new T.Vector4(S.shade, S.cast, S.own, S.sheen) }, uTkC: { value: new T.Vector4(S.cloth, S.white, S.form, S.catch) },
    uTkE: { value: new T.Vector4(...S.edge, 0, 0) }, uTkT: { value: new T.Vector3(...S.tone) },
  };
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat) ?? (() => "");
  mat.onBeforeCompile = function (sh: any, r: any) {
    before.call(this, sh, r);
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${LINES}`)
      .replace("#include <opaque_fragment>", LIGHT)
      // the drawn face's own soft shade and the light in its eyes: from the key's side
      .replace("normalize(vec3(0.5, 0.42, 0.76))", "normalize(uTkR + vec3(0.0, 0.0, 0.35))")
      .replace(/float hl = length\(vec2\(qi\.x \* s - 0\.3 \* ir, ([^;]*?)\)\) \/ ir;/, (_: string, y: string) => `float hl = length(vec2(qi.x * s - (uTkR.x < 0.0 ? -0.3 : 0.3) * ir, ${y})) / ir;\n tkCatch = max(tkCatch, inEye * (1.0 - smoothstep(0.2, 0.32, hl)));`);
  };
  mat.customProgramCacheKey = () => `${key()}-talk1`;
  mat.needsUpdate = true;
  wearCloth(T, p, u);
  const bones: any[] = p.body.skeleton?.bones ?? [], w = { u, head: bones.findIndex((b) => /(^|:)Head$/.test(b.name)) };
  WORN.set(p, w);
  return w;
}

/** Light everybody of a talk from `key` (world direction to the light), `k` 0..1. Every frame, after they are posed. */
export function lightSkin(T: any, persons: any[], key: Vec3, k = 1) {
  const S = TALK_SKIN;
  for (const p of persons) {
    const w = wear(T, p);
    if (!w) continue;
    w.u.uTkK.value.set(key[0], key[1], key[2], k);
    w.u.uTkS.value.set(S.shade, S.cast, S.own, S.sheen); w.u.uTkC.value.set(S.cloth, S.white, S.form, S.catch);
    w.u.uTkE.value.set(S.edge[0], S.edge[1], 0, 0); w.u.uTkT.value.set(...S.tone);
    const sk = p.body.skeleton, b = sk?.bones[w.head], R = w.u.uTkR.value.set(...key);
    if (b) R.transformDirection(new T.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[w.head]).invert()); else R.set(0.4, 0.4, 0.8).normalize();
  }
}

/** His face this frame, beyond what the drawn face takes: the skin that moves with it, the flush, the swallow. */
export function moveSkin(p: any, f: { smile: number; open: number; cheek: number; browUp: number; browSad: number; browAngry: number; press: number } & FaceExtras) {
  const m: number[] | undefined = p.body?.morphTargetInfluences, up = (x: number, k: number, top = 1) => Math.min(top, Math.max(0, x) * k);
  if (m && m.length >= 6) {
    m[0] = up(up(f.smile, 0.42) + up(f.cheek, 0.4), 1, 0.95); m[1] = up(-f.smile, 0.5, 0.65);
    m[2] = Math.max(m[2], up(f.open, 0.85)); m[3] = up(f.browUp, 0.4, 0.7); m[4] = up(Math.max(f.browAngry, f.browSad * 0.3), 0.5, 0.75);
  }
  const w = WORN.get(p);
  if (w) { const x = w.u.uTkFx.value; x.set(f.blush ?? 0, f.swallow ?? 0, f.wet ?? 0, x.w); }
}
