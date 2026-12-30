/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * WEARING TOON HAIR (hairStyles.ts): a modelled hairstyle put on a Style A person.
 *
 * The hair is a skinned mesh on the person's own skeleton, with the bone weights of the scalp
 * under each vertex (tools/hair3d/build_hair.py), so it turns, nods and scales with the head
 * exactly as the scalp does. It takes the person's own hair colour (the same uniform the body's
 * shader paints his sides, brows and beard with, so dressPerson3d recolours both), the body's
 * two soft cel bands, cool shade side, warm rim and the page's back rim, and an ink line of its own.
 *
 *   const hair = await wearToonHair(T, loader, person, "locsLong");   // after makePerson3d
 *   hair?.update(dt);        // every frame, after the person is posed: the loose hair swings (below)
 *   hair?.dispose();
 *
 * THE SWING (Harry, 20 Nov 2026: "locs and braids not swinging could be slightly weird"). No cloth,
 * no extra bones, no extra draw: ONE damped spring per head of hair. A point behind and below the
 * head is followed by a weight on a spring; how far the weight trails it is the swing, handed to
 * the vertex shader, which moves each vertex by its own share (0 on the scalp … 1 at a loose tip,
 * written by tools/hair3d/build_hair.py). So long locs, braids, a ponytail and a mullet's back lag
 * when the head turns or stops, and settle. The swing is taken in the head's own rest pose: any
 * part of it that points in towards the head's axis is dropped, and the hair only ever rises as it
 * swings, so it never goes into the head, the neck or down into the shoulders any further than the
 * still hair does. Not updated (or the head still): exactly the modelled hair.
 * Loaded with withMeshopt (RUL-3D-007); a file is fetched once per page.
 */
import { isAllowedHead } from "../../people/allowedLooks";
import { followSkull } from "./faceShapeApply";
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Person3D } from "../../people3d";
import { loadGltfCached } from "../../three3d/perf";
import { TOON_SOFT, toonRimUniforms } from "./shader";
import { TOON_HAIR_INFO, TOON_HAIR_LIFT, toonHairFile, toonHairFits, type ToonHair } from "./hairStyles";
import { hairFitsScalp } from "../fit/hairMatch";
import { GREY_K } from "./faceIdShader";
import { growHairMesh, hairGrownOf } from "./hairGrow";
import { PERSON_ENV, PERSON_ROUGH } from "../real/tod";

type Three = typeof THREE;

/**
 * The swing's dials (Harry on the first film: "it seems decent"; then a touch more weight, so the
 * locs never swing out level): the spring (a period of about 0.75 s, settled in about a second), how much
 * of the trail the hair takes, the most a tip may move (metres: under 20 degrees off the hang on
 * shoulder locs), the pendulum's length and the most a tip may rise (how
 * much a tip rises as it swings out).
 */
/** A shoulder's radius for the hair (hair.ts SWING_VERT), as a share of the span between the two shoulder joints:
 *  the shoulder's own half-thickness with the sleeve over it. */
export const SHOULDER_R = 0.24;
// test pages only: ?hairshoulder=0 shows the hair without it (the before picture)
const NO_SHOULDERS = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("hairshoulder") === "0";
export const TOON_HAIR_SWING = { stiffness: 70, damping: 6.5, amount: 0.75, max: 0.06, length: 0.16, lift: 0.012 };
const v3 = (a: readonly number[]) => `vec3(${a.map((x) => x.toFixed(3)).join(", ")})`;

const cache = new Map<string, Promise<GLTF>>();
/** The hair file for this style on this head (cached per page). */
export function loadToonHair(loader: { loadAsync(url: string): Promise<unknown> }, hair: ToonHair, head: NonNullable<Person3D["toonHead"]>): Promise<GLTF> {
  const url = toonHairFile(hair, head);
  let g = cache.get(url);
  if (!g) {
    g = loadGltfCached<GLTF>(loader, url);
    g.catch(() => cache.delete(url));
    cache.set(url, g);
  }
  return g;
}

const HAIR_NOISE = `float thHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float thNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(thHash(i), thHash(i + vec2(1.0, 0.0)), f.x), mix(thHash(i + vec2(0.0, 1.0)), thHash(i + 1.0), f.x), f.y); }`;

/** The hair's own Style A material: the body's hair paint and light, on a plain mesh. */
/** The vertex shader's share of the swing (both the hair and its ink line). */
const SWING_PARS = `
uniform vec3 uSwing;
uniform vec3 uSwingC;
uniform vec2 uSwingTop;
uniform vec4 uShA[2];
uniform vec4 uShB[2];
attribute vec2 aSwing;
// out of one shoulder: a tapered tube from the collarbone's start (a) to the shoulder joint (b), radius in w
vec3 hairOffShoulder(vec3 x, vec4 a, vec4 b) {
  if (b.w <= 0.0) return x;
  vec3 ab = b.xyz - a.xyz;
  float t = clamp(dot(x - a.xyz, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  vec3 c = a.xyz + ab * t;
  float r = mix(a.w, b.w, t);
  vec3 d = x - c;
  float l = length(d);
  if (l >= r) return x;
  // straight out from the tube; a point on its line goes up
  return c + (l > 1e-4 ? d / l : vec3(0.0, 1.0, 0.0)) * r;
}`;
const SWING_VERT = `
{
  vec3 swO = uSwing * aSwing.x;
  vec2 swR = transformed.xz - uSwingC.xy;
  float swL = length(swR);
  if (swL > 1e-4) { swR /= swL; float swD = dot(swO.xz, swR); if (swD < 0.0) swO.xz -= swR * swD; }
  // hair has weight: a tip rises only a little as it swings out, and loose hair never comes up past the ears
  swO.y = min(dot(swO.xz, swO.xz) / (2.0 * uSwingC.z), uSwingTop.y) * step(1e-4, aSwing.x);
  transformed += swO;
  if (aSwing.x > 0.0 && position.y < uSwingTop.x) transformed.y = min(transformed.y, uSwingTop.x);
  // loose hair (locs, braids, a ponytail) never goes into the shoulders when the head turns or the shoulders
  // rise: the shoulders, moved into the head's own rest pose each frame (update), push it out over the top
  if (aSwing.x > 0.0) { transformed = hairOffShoulder(transformed, uShA[0], uShB[0]); transformed = hairOffShoulder(transformed, uShA[1], uShB[1]); }
}`;
export interface SwingUniforms { uSwing: { value: THREE.Vector3 }; uSwingC: { value: THREE.Vector3 }; uSwingTop: { value: THREE.Vector2 }; uShA: { value: THREE.Vector4[] }; uShB: { value: THREE.Vector4[] } }

/** The hair's ink line (people3d's own, plus the swing; `near`: thinner still the nearer the camera is, as the body's is). */
function hairOutline(T: Three, width: number, sw: SwingUniforms | null, near?: number): THREE.MeshBasicMaterial {
  const m = new T.MeshBasicMaterial({ color: 0x15171c, side: T.BackSide });
  m.onBeforeCompile = (sh) => {
    if (sw) Object.assign(sh.uniforms, sw);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>${sw ? SWING_PARS : ""}`)
      .replace("#include <begin_vertex>", near ? `vec3 transformed = vec3(position);${sw ? SWING_VERT : ""}` : `vec3 transformed = vec3(position) + normalize(normal) * ${width.toFixed(4)};${sw ? SWING_VERT : ""}`)
      .replace("#include <project_vertex>", near ? `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
float hoK = min(1.0, -mvPosition.z / ${near.toFixed(3)});
vec3 hoN = normalize(transformedNormal);
#ifdef FLIP_SIDED
hoN = -hoN;
#endif
mvPosition.xyz += hoN * ${width.toFixed(4)} * hoK;
mvPosition.z -= 0.015 * hoK;
gl_Position = projectionMatrix * mvPosition;` : "#include <project_vertex>\nmvPosition.z -= 0.015;\ngl_Position = projectionMatrix * mvPosition;");
  };
  // (no ink along the hairline: a black line there made every style a cap set down on the head)
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    own.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vHoA;").replace("#include <project_vertex>", "vHoA = uv.y;\n#include <project_vertex>").replace("vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\nfloat hoK", "vHoA = uv.y;\nvec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\nfloat hoK");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHoA;").replace("#include <map_fragment>", "if (vHoA < 0.09) discard;");
  };
  m.customProgramCacheKey = () => `toon-hair-outline-v2-${width.toFixed(4)}-${sw ? 1 : 0}-${near ?? 0}`;
  return m;
}

/** The light a match man is drawn in (shader.ts HOME_LIGHT / MATCH_LIGHT): the hair on his head stands in it too. Lit by
 *  the scene's own lamps instead, a ginger head was the brightest thing on the pitch. */
const HOME_U = ["uHome", "uHomeSky", "uHomeGnd", "uHomeSunC", "uHomeSun", "uHomeK"] as const;
const HAIR_HOME = `  if (uHome.x > 0.5) {
    vec3 hoUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 hoHemi = mix(uHomeGnd, uHomeSky, dot(normal, hoUp) * 0.5 + 0.5) * vec3(0.9, 0.9, 1.06);
    float hoSun = mix(uHomeK.z, 1.0, smoothstep(0.1, 0.45, dot(normal, normalize(uHomeSun)))) * (uHomeK.x > 0.5 ? mix(uHomeK.y, 1.0, tnInSun) : 1.0);
    outgoingLight = min(diffuseColor.rgb * RECIPROCAL_PI * (hoHemi + hoSun * uHomeSunC), vec3(uHome.z));
  }`;

/** TIGHT CURLS (25 Dec 2026: "small curl shapes in the surface"): every curl a small ring of hair wound round its own middle,
 *  no two alike, darker where one goes under the next. x: the shade, y: how near a curl's middle (1) or a gap (0). Fades to a
 *  plain tone before it is too fine for the picture. */
const HAIR_CURL = `
vec2 thCurl(vec3 p, vec3 n, float size) {
  vec3 q = p / size, b = floor(q - 0.5);
  float d1 = 9.0, d2 = 9.0, h1 = 0.0; vec3 v1 = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec3 c = b + vec3(float(i & 1), float((i >> 1) & 1), float(i >> 2));
    vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
    vec3 v = q - (c + 0.5 + (h - 0.5) * 0.8); v -= n * dot(v, n) * 0.75;
    float d = dot(v, v);
    if (d < d1) { d2 = d1; d1 = d; v1 = v; h1 = h.x; } else if (d < d2) d2 = d;
  }
  float r = sqrt(d1), gap = smoothstep(0.02, 0.26, sqrt(d2) - r);
  vec3 t = normalize(cross(n, vec3(0.31, 0.9, 0.27))), u = cross(n, t);
  float a = atan(dot(v1, u), dot(v1, t)) * (h1 > 0.5 ? 1.0 : -1.0);
  float ring = 0.5 + 0.5 * sin(r * 15.0 - a + h1 * 40.0);
  float det = 1.0 - smoothstep(0.12, 0.42, length(fwidth(q)));
  return vec2(mix(0.96, mix(0.6, 1.0, gap) * mix(0.76, 1.24, smoothstep(0.2, 0.8, ring)) * (0.92 + 0.2 * h1), det), mix(0.5, gap, det));
}
`;

function hairMaterial(T: Three, uHairK: { value: unknown }, sheen: number, shadeMax: number, sw: SwingUniforms | null, home: Record<string, { value: unknown }> | null = null, uSkinTone: { value: unknown } | null = null, curl = 0, ownScalp = true, ring = false): THREE.MeshStandardMaterial {
  // as matte as the body it sits on (real/tod.ts PERSON_ROUGH, PERSON_ENV: Harry, 17 Dec 2026, "less shine")
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: Math.max(0.9, PERSON_ROUGH) });
  mat.envMapIntensity = PERSON_ENV;
  const lightsPars = (T.ShaderChunk as Record<string, string>).lights_physical_pars_fragment
    .replace("vec3 irradiance = dotNL * directLight.color;", `vec3 irradiance = mix(${v3(TOON_SOFT.low)}, ${v3(TOON_SOFT.lit)}, smoothstep(${TOON_SOFT.edge[0].toFixed(3)}, ${TOON_SOFT.edge[1].toFixed(3)}, dotNL)) * directLight.color;\n\tthLitEdge = max(thLitEdge, step(0.42, dotNL) * dot(directLight.color, vec3(0.33)));`)
    .replace("reflectedLight.directSpecular += irradiance * BRDF_GGX(", "reflectedLight.directSpecular += (dotNL * directLight.color) * BRDF_GGX(");
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uHairK = uHairK as { value: unknown };
    Object.assign(sh.uniforms, toonRimUniforms(T));
    if (uSkinTone) sh.uniforms.uSkinTone = uSkinTone;
    if (home) Object.assign(sh.uniforms, home);
    if (sw) Object.assign(sh.uniforms, sw);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vRestN;\nvarying vec3 vRestP;\nvarying vec2 vHairUv;${sw ? SWING_PARS : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvRestN = normal;\nvRestP = position;\nvHairUv = uv;${sw ? SWING_VERT : ""}`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform vec3 uHairK;${uSkinTone ? "\nuniform vec3 uSkinTone;" : ""}\nuniform vec4 uRimFx;\nuniform vec3 uRimDirV;\nvarying vec3 vRestN;\nvarying vec3 vRestP;\nvarying vec2 vHairUv;\nfloat thLitEdge = 0.0;\n${home ? "#define TN_PERSON\nuniform vec4 uHome;\nuniform vec4 uHomeK;\nuniform vec3 uHomeSky, uHomeGnd, uHomeSunC, uHomeSun;\nfloat tnInSun = 1.0;\n" : ""}${HAIR_NOISE}${curl ? HAIR_CURL : ""}`)
      .replace("#include <map_fragment>", `{
  // the body's stylised hair (shader.ts TOON_BODY): one flat colour, lighter on top, a painted sheen
  // band; the mesh's own shade (roots and creases darker, each strand a touch different) on top
  vec3 rn = normalize(vRestN);
  // hair, not a moulded shell: fine strands lying the way it is combed, the shine broken up along them, and an edge that
  // thins out in single hairs instead of stopping at a line
  float hUp = smoothstep(0.5, 0.85, rn.y), hAng = atan(vRestP.x, vRestP.z - 0.02) * 0.1;
  vec2 hP = mix(vec2(hAng / 0.0017, vRestP.y / 0.02), vec2(vRestP.x / 0.0017, vRestP.z / 0.02), hUp);
  float hFine = 1.0 - smoothstep(0.35, 1.1, max(fwidth(hP.x), fwidth(hP.y)));
  float hS = (thNoise(hP) - 0.5) * hFine;
  float hE = thNoise(vec2(hAng / 0.0024, vRestP.y / 0.012));
  if (vRestP.z < ${ownScalp ? "0.05" : "0.0"} && vHairUv.y < 0.075 * hE * hFine + 0.004) discard;    // (the sides and the nape: over the forehead it left bright holes)
  float sheen = smoothstep(0.2, 0.46, rn.y + 0.16 * hS) * (1.0 - smoothstep(0.5, 0.84, rn.y + 0.16 * hS)) * ${sheen.toFixed(3)};
  vec3 flat_ = uHairK * mix(0.85, 1.0, smoothstep(0.0, 0.6, rn.y)) * (vHairUv.x * ${shadeMax.toFixed(3)});
${curl ? `  vec2 cu = thCurl(vRestP, rn, ${curl.toFixed(4)});
  // the edge all the way round is curls, not a line: it goes where a gap between two of them is
  // (a woman's and a lad's head is open under the front of the hair: there the roots thin out instead)
  if (${ownScalp ? "" : "vRestP.z < 0.0 && "}vHairUv.y < 0.05 * (1.15 - cu.y) * (0.4 + 0.9 * hE)) discard;
  flat_ *= cu.x; hS *= 0.35; sheen *= smoothstep(0.85, 1.2, cu.x);
` : ""}  flat_ *= (1.0 + 0.34 * hS) * mix(0.8, 1.0, smoothstep(0.0, 0.3, vHairUv.y));
  diffuseColor.rgb = min(flat_ * (1.0 + 0.62 * sheen) + sheen * 0.03, vec3(1.0));
${ring && uSkinTone ? `  // hair round the sides and back only: grey first at the front, and every edge short hairs with the skin between them
  float hIn = vHairUv.y + 0.3 * (thNoise(vec2(hAng / 0.0026, vRestP.y / 0.006)) - 0.5) + 0.35 * hS;
  if (hIn < 0.34) discard;      // (the scalp under it is his own skin, in his own light)
  float greyR = dot(diffuseColor.rgb, vec3(0.3333));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.93, 0.85) * (greyR * 1.7 + 0.04), 0.7 * (1.0 - smoothstep(0.3, 0.95, vHairUv.y)) + 0.3 * step(0.3, hS));` : uSkinTone ? `  // over the forehead the roots thin out, hair by hair (the managers' "one straight hard line", 25 Dec 2026)
  float hRoot = 1.0 - smoothstep(0.0, 1.0, (vHairUv.y - 0.002) / (0.008 + 0.05 * thNoise(vec2(hAng / 0.0016, vRestP.y / 0.03))));
  hRoot *= smoothstep(0.05, 0.07, vRestP.z);
${ownScalp ? `  // (gone, not tinted: painted the colour of skin they were an orange thread wherever they lay on other hair, 28 Dec 2026)
  if (hRoot * hFine > 0.35 + 0.6 * thNoise(vec2(vRestP.x / 0.0011, vRestP.y / 0.02))) discard;` : ""}
  diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb, uHairK * 0.55), hRoot * 0.8);` : ""}
}`)
      .replace("#include <lights_physical_pars_fragment>", lightsPars)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= vec3(0.9, 0.9, 1.06);")
      .replace("#include <opaque_fragment>", `{
  float thF = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  float thRim = step(0.72, thF) * step(0.05, thLitEdge);
  outgoingLight += thRim * 0.35 * vec3(1.0, 0.75, 0.45) * diffuseColor.rgb * clamp(thLitEdge, 0.5, 1.2);
  if (uRimFx.w > 0.0) {
    float rNdv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    float rK = pow(1.0 - rNdv, 2.4) * smoothstep(-0.3, 0.55, dot(normal, normalize(uRimDirV)));
    outgoingLight += uRimFx.rgb * rK * uRimFx.w * (0.3 + diffuseColor.rgb);
  }
${home ? HAIR_HOME : ""}
  outgoingLight = mix(outgoingLight, dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.98, 1.0, 1.05), 0.62 * ${GREY_K});
}
#include <opaque_fragment>
${home ? "if (uHome.x > 0.5) gl_FragColor.a = 0.5;" : ""}`);
  };
  mat.customProgramCacheKey = () => `toon-hair-v7-${sheen.toFixed(2)}-${shadeMax.toFixed(2)}-${sw ? 1 : 0}${home ? "-home" : ""}${uSkinTone ? "-skin" : ""}${ownScalp ? "" : "-open"}${curl ? `-curl${curl.toFixed(4)}${ownScalp ? "" : "o"}` : ""}${ring ? "-ring" : ""}`;
  return mat;
}

export interface ToonHairOn {
  hair: ToonHair;
  mesh: THREE.SkinnedMesh;
  outline: THREE.SkinnedMesh | null;
  /** Does this style have loose hair that swings? */
  swings: boolean;
  /** Call every frame after the person is posed (dt seconds): the loose hair lags and settles. Does nothing on a style with none. */
  update(dt: number): void;
  /** Put the hair back at rest now (after a cut, or moving the person somewhere else). */
  settle(): void;
  /** Grown out by this many weeks since the cut. */
  grow(weeks: number, coily: number): void;
  dispose(): void;
}

/** The swing's numbers for one person. */
export function swingUniforms(T: Three, p: Person3D, lift = 0): SwingUniforms {
  const J = (p.meta.joints as Record<string, [number, number, number]>).Head ?? [0, p.meta.face.eyeY - 0.03, 0.03];
  return { uSwing: { value: new T.Vector3() }, uSwingC: { value: new T.Vector3(0, J[2] - 0.015, TOON_HAIR_SWING.length) }, uSwingTop: { value: new T.Vector2(p.meta.face.eyeY + 0.015 + lift, TOON_HAIR_SWING.lift) }, uShA: { value: [new T.Vector4(), new T.Vector4()] }, uShB: { value: [new T.Vector4(), new T.Vector4()] } };
}
/** Hair sculpted into a body's own mesh (the new women, people/womenHair.ts) swings by the same rule: this material's points with an aSwing move. */
export function swingOn(mat: THREE.Material, sw: SwingUniforms): void {
  const own = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
  mat.onBeforeCompile = function (sh, r) { own.call(mat, sh, r); Object.assign(sh.uniforms, sw); sh.vertexShader = sh.vertexShader.replace("void main() {", `${SWING_PARS}\nvoid main() {`).replace("#include <skinning_vertex>", `${SWING_VERT}\n#include <skinning_vertex>`); };
  mat.customProgramCacheKey = () => `${key ? key() : ""}-swing`; mat.needsUpdate = true;
}
/** What moves it: call `update` once a frame, after the pose. */
export function hairSpring(T: Three, p: Person3D, sw: SwingUniforms | null, shoulderK = 1): { update(dt: number): void; settle(): void } {
  const bones = p.body.skeleton.bones, J = (p.meta.joints as Record<string, [number, number, number]>).Head ?? [0, p.meta.face.eyeY - 0.03, 0.03];
  // one weight on a spring, trailing a point behind and below the head (rest pose → world by the head bone's own skin matrix)
  const head = p.bones.Head;
  const hi = bones.indexOf(head);
  const skinM = new T.Matrix4(), inv3 = new T.Matrix3(), target = new T.Vector3(), q = new T.Vector3(), vel = new T.Vector3(), off = new T.Vector3();
  const anchor = new T.Vector3(0, J[1] - 0.12, J[2] - 0.12);
  let live = false;
  const aim = () => {
    head.updateWorldMatrix(true, false);
    skinM.multiplyMatrices(head.matrixWorld, p.body.skeleton.boneInverses[hi]).multiply(p.body.bindMatrix);
    target.copy(anchor).applyMatrix4(skinM);
  };
  // the shoulders in the head's rest pose (the space the hair's vertices are in): each a tapered tube from the
  // collarbone's start to the shoulder joint, its radius the shoulder's own (a share of the shoulder span) plus the
  // shirt (SHOULDER_R); hair the head carries round past them is pushed out over the top (SWING_VERT)
  const shBones = (["Left", "Right"] as const).map((s) => [p.bones[`${s}Shoulder`], p.bones[`${s}Arm`]] as const);
  const sa = new T.Vector3(), sb = new T.Vector3(), skInv = new T.Matrix4();
  const shoulders = () => {
    if (!sw || shBones.some(([a, b]) => !a || !b) || NO_SHOULDERS) return;
    skInv.copy(skinM).invert();
    const span = shBones[0][1].getWorldPosition(sa).distanceTo(shBones[1][1].getWorldPosition(sb));
    const scale = new T.Vector3().setFromMatrixScale(skinM).x || 1;
    const r = (span / scale) * SHOULDER_R * shoulderK;
    shBones.forEach(([a, b], k) => {
      a.getWorldPosition(sa).applyMatrix4(skInv); b.getWorldPosition(sb).applyMatrix4(skInv);
      sw.uShA.value[k].set(sa.x, sa.y, sa.z, r * 0.55); sw.uShB.value[k].set(sb.x, sb.y, sb.z, r);
    });
  };
  const settle = () => { if (!sw) return; aim(); q.copy(target); vel.set(0, 0, 0); sw.uSwing.value.set(0, 0, 0); live = true; shoulders(); };
  const update = (dt: number) => {
    if (!sw || !(dt > 0)) return;
    if (!live) { settle(); return; }
    aim();
    // moved somewhere else in one frame (a cut, a teleport): start again at rest
    if (q.distanceTo(target) > 0.6) { settle(); return; }
    const S = TOON_HAIR_SWING;
    let left = Math.min(dt, 0.1);
    while (left > 1e-5) {
      const h = Math.min(left, 1 / 90);
      vel.x += (S.stiffness * (target.x - q.x) - S.damping * vel.x) * h;
      vel.y += (S.stiffness * (target.y - q.y) - S.damping * vel.y) * h;
      vel.z += (S.stiffness * (target.z - q.z) - S.damping * vel.z) * h;
      q.addScaledVector(vel, h);
      left -= h;
    }
    // how far the weight trails, in the head's own rest pose, never more than `max`
    off.subVectors(q, target);
    inv3.setFromMatrix4(skinM).invert();
    off.applyMatrix3(inv3).multiplyScalar(S.amount);
    const l = off.length();
    if (l > S.max) off.multiplyScalar(S.max / l);
    sw.uSwing.value.copy(off);
    shoulders();
  };
  return { update, settle };
}

/**
 * Put a loaded hair file on a person (a head that wears hair: toonHairFits). `outline`: the ink
 * line's width in metres (0 none; default the person's own). Returns null on a head that wears
 * none, or a body rebuilt to other proportions (its scalp is no longer where the file's is).
 */
export function addToonHair(T: Three, p: Person3D, g: GLTF, hair: ToonHair, opts: { outline?: number; castShadow?: boolean } = {}): ToonHairOn | null {
  if (!p.toonHead || !toonHairFits(p.toonHead) || (p.prop && p.prop !== "a")) return null;
  const src = g.scene.getObjectByName("Hair") as THREE.Mesh | undefined;
  if (!src) return null;
  const ud = g.scene.userData as { joints?: string[]; shadeMax?: number; base?: string };
  // the scalp it was built on against this head (style3d/fit/hairMatch.ts, measured once): hair that would float
  // off the head, or that the head would come through, is not put on
  const fits = hairFitsScalp(String((p.meta as { file?: string }).file ?? ""), ud.base);
  if (!fits.ok) { console.info(`[hair] ${hair} built on scalp ${ud.base} refused on ${(p.meta as { file?: string }).file}: in ${fits.m?.inMm} mm, out ${fits.m?.outMm} mm`); return null; }
  const geo = src.geometry.clone();
  // the file's joints by name → this body's skeleton
  const bones = p.body.skeleton.bones;
  const at = new Map(bones.map((b, i) => [b.name, i]));
  const names = ud.joints ?? [];
  const si = geo.getAttribute("skinIndex");
  const idx = new Uint16Array(si.count * 4);
  for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) idx[i * 4 + k] = at.get(names[si.getComponent(i, k)]) ?? 0;
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
  const lift = TOON_HAIR_LIFT[p.toonHead] ?? 0;
  if (lift) geo.translate(0, lift, 0);
  followSkull(T, p, geo);
  const info = TOON_HAIR_INFO[hair];
  // the swing: only a style with loose hair carries the share per vertex (TEXCOORD_1)
  const uv1 = geo.getAttribute("uv1");
  const swings = !!uv1 && !!(g.scene.userData as { swing?: boolean }).swing && !!p.bones.Head;
  const J = (p.meta.joints as Record<string, [number, number, number]>).Head ?? [0, p.meta.face.eyeY - 0.03, 0.03];
  const sw: SwingUniforms | null = swings ? swingUniforms(T, p, lift) : null;
  if (swings) geo.setAttribute("aSwing", uv1);
  // grown out since it was cut (hairGrow.ts): the same length the hair on his own head has
  const floats = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } return f; };
  let base: { pos: Float32Array; nor: Float32Array } | null = null, grownTo = 0;
  const grow = (weeks: number, coily: number) => {
    if (weeks === grownTo) return;
    if (!base) { base = { pos: floats(geo.getAttribute("position")), nor: floats(geo.getAttribute("normal")) }; geo.setAttribute("position", new T.BufferAttribute(base.pos.slice(), 3)); }
    growHairMesh(geo, base, weeks, coily, J[2], p.meta.face.eyeY + 0.04);
    grownTo = weeks;
  };
  { const g_ = hairGrownOf(p); if (g_?.weeks) grow(g_.weeks, g_.coily); }
  const pu = p.u as unknown as Record<string, { value: any }>;
  const home = (pu.uHome?.value?.x ?? 0) > 0.5 ? Object.fromEntries(HOME_U.map((k) => [k, pu[k]])) : null;
  const mat = hairMaterial(T, (p.u as unknown as Record<string, { value: unknown }>).uHairK, info.sheen, ud.shadeMax ?? 1, sw, home, (p.u as unknown as Record<string, { value: unknown } | undefined>).uSkinTone ?? null, info.curl ?? 0, !/^[wk]/.test(ud.base ?? ""), !!info.ring);
  const put = (m: THREE.SkinnedMesh) => {
    m.position.copy(p.body.position); m.quaternion.copy(p.body.quaternion); m.scale.copy(p.body.scale);
    m.frustumCulled = false;
    p.body.parent!.add(m);
    m.bind(p.body.skeleton, p.body.bindMatrix);
  };
  const mesh = new T.SkinnedMesh(geo, mat);
  mesh.name = "ToonHair";
  mesh.castShadow = opts.castShadow ?? p.body.castShadow;
  put(mesh);
  let outline: THREE.SkinnedMesh | null = null;
  // the head's own ink, a touch bolder (it is the head's outer edge): a fixed 4.5 mm was three times the face's own line
  // in a talk, a thick black rim with the hair floating inside it
  const ink = (p.outline.material as THREE.Material).userData.ink as { width: number; near?: number } | undefined;
  const w = p.outline.visible || opts.outline !== undefined ? Math.min(opts.outline ?? 0.0045, ink ? ink.width * 1.3 : 0.0045) : 0;
  if (w > 0) {
    outline = new T.SkinnedMesh(geo, hairOutline(T, w, sw, ink?.near));
    outline.name = "ToonHairOutline";
    put(outline);
  }
  // under a cap he already wears (accessories.ts): pressed in under its crown, as the hair on his head is
  const press = (p as Person3D & { capPress?: ((m: THREE.SkinnedMesh) => number) | null }).capPress;
  if (press) press(mesh);
  const { update, settle } = hairSpring(T, p, sw);
  return {
    hair, mesh, outline, swings, update, settle, grow,
    dispose() {
      mesh.removeFromParent(); outline?.removeFromParent();
      geo.dispose(); mat.dispose(); (outline?.material as THREE.Material | undefined)?.dispose();
      if (outline && outline.geometry !== geo) outline.geometry.dispose(); // pressed under a cap: its own copy
    },
  };
}

/** Load and wear in one go. */
export async function wearToonHair(T: Three, loader: { loadAsync(url: string): Promise<unknown> }, p: Person3D, hair: ToonHair, opts: { outline?: number; castShadow?: boolean } = {}): Promise<ToonHairOn | null> {
  if (!p.toonHead || isAllowedHead(p.toonHead) || !toonHairFits(p.toonHead)) return null;   // (never on a sculpted head: RUL-3D-026)
  return addToonHair(T, p, await loadToonHair(loader, hair, p.toonHead), hair, opts);
}
