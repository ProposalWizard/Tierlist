/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * LOOK H's PITCH — one plane, one shader, no tiling you can see.
 *
 *   - real grass (ambientCG Grass004) at two scales, so the repeat never lines up
 *   - mown stripes: 18 bands down the pitch, each a shade lighter or darker AND
 *     a touch shinier or duller (real stripes are blades lying two ways), plus
 *     a faint cross-cut
 *   - big soft patches of colour (no pitch is one green), worn goalmouths, a
 *     scuffed penalty spot and centre spot
 *   - every line painted INTO the grass from its exact distance (no strips): a
 *     clean 12 cm edge at any zoom, a little uneven, the grass showing through
 *   - wet: the lights glint off it (night), softly
 *   - real grass is not a glossy sheet (Harry, 17 Dec 2026: "the pitch is flat
 *     and shiny"): the light it throws back as a mirror is cut to a third
 *     (uSpec), it is rough everywhere, and close to the camera a third, finer
 *     layer of blades, their own little shadows and bumps fades in, so a low
 *     shot by the spot reads as turf and the broadcast view stays clean
 *
 * World metres: X across (−34..34), Z out from the near goal line (0..105).
 */
import type { GrassMaps } from "./assets";
import type { RichTurf } from "./bigMatch";
import { groundNoiseTexture, PLAY_HEAD, PLAY_MAP, PLAY_NORMAL, PLAY_ROUGH, PLAY_SHEEN, type PlayGround } from "./playPitch";

export const PITCH_LEN = 105;
export const PITCH_HALF_W = 34;
/** The share of mirror light the grass keeps (1 = plain three.js, the glossy sheet before 17 Dec 2026). */
export const PITCH_SPEC = 0.2;

const VERT_HEAD = /* glsl */ `varying vec2 vH;`;
const VERT_POS = /* glsl */ `vH = (modelMatrix * vec4(transformed, 1.0)).xz;`;

const FRAG_HEAD = /* glsl */ `
varying vec2 vH;
uniform sampler2D tGCol, tGNrm, tGOrh;
uniform vec3 uGrassA, uGrassB, uLine, uDirt;
uniform vec4 uBox; // half the box's width, its depth, the circle's size, the spot (m)
uniform float uWet, uL, uHW, uStripes, uLines, uBlades, uStripeK, uFrost, uSpec;
uniform float uMip, uClose, uBump, uSoil;
uniform vec2 uFade;
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
float fbm3(vec2 p) { return vn(p) * 0.55 + vn(p * 2.03 + 7.1) * 0.3 + vn(p * 4.1 + 3.3) * 0.15; }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float sdArc(vec2 p, vec2 c, float r) { return abs(length(p - c) - r); }
// distance to the nearest painted line (centre of the line)
float pitchD(vec2 p) {
  float L = uL, W = uHW;
  float d = sdSeg(p, vec2(-W, 0.0), vec2(W, 0.0));
  d = min(d, sdSeg(p, vec2(-W, L), vec2(W, L)));
  d = min(d, sdSeg(p, vec2(-W, 0.0), vec2(-W, L)));
  d = min(d, sdSeg(p, vec2(W, 0.0), vec2(W, L)));
  d = min(d, sdSeg(p, vec2(-W, L * 0.5), vec2(W, L * 0.5)));
  d = min(d, sdArc(p, vec2(0.0, L * 0.5), uBox.z));
  d = min(d, max(length(p - vec2(0.0, L * 0.5)) - 0.12, 0.0));
  // both ends (mirror the far one onto the near one)
  vec2 q = vec2(p.x, p.y > L * 0.5 ? L - p.y : p.y);
  float six = 3.66 + 5.5, box = uBox.x, deep = uBox.y;
  d = min(d, sdSeg(q, vec2(-six, 0.0), vec2(-six, 5.5)));
  d = min(d, sdSeg(q, vec2(six, 0.0), vec2(six, 5.5)));
  d = min(d, sdSeg(q, vec2(-six, 5.5), vec2(six, 5.5)));
  d = min(d, sdSeg(q, vec2(-box, 0.0), vec2(-box, deep)));
  d = min(d, sdSeg(q, vec2(box, 0.0), vec2(box, deep)));
  d = min(d, sdSeg(q, vec2(-box, deep), vec2(box, deep)));
  d = min(d, max(length(q - vec2(0.0, uBox.w)) - 0.11, 0.0));
  // the D: the spot's circle, outside the box only
  float dD = sdArc(q, vec2(0.0, 11.0), uBox.z);
  d = min(d, q.y > deep ? dD : 1e3);
  // corner arcs (quarter circles inside the pitch)
  vec2 cq = vec2(W - abs(q.x), q.y);
  d = min(d, (cq.x > 0.0 && cq.y > 0.0) ? abs(length(cq) - 1.0) : 1e3);
  return d;
}
float gPaint = 0.0;
float gStripe = 0.0;
float gWear = 0.0;
float gNear = 0.0;
float gFar = 0.0;
`;

const FRAG_MAP = /* glsl */ `
{
  vec2 P = vH;
  vec2 tuv = P / 1.55;
  // uMip: the blades read a little softer than the screen could show (a grain of one pixel is television static)
  vec3 d1 = texture2D(tGCol, tuv, uMip).rgb * 2.0;
  vec3 d2 = texture2D(tGCol, P / 4.7 + vec2(0.37, 0.11), uMip).rgb * 2.0;
  vec3 det = mix(d1, d2, 0.38);
  vec4 orh = texture2D(tGOrh, tuv, uMip);
  float foot = max(fwidth(P.x), fwidth(P.y));   // how many metres of grass one pixel covers
  gFar = smoothstep(uFade.x, uFade.y, foot);
  // close to the camera (a metre of grass over many pixels): a third, finer layer of blades and their own
  // little shadows fades in; at broadcast distance it is gone (same picture, no shimmer)
  gNear = (1.0 - smoothstep(0.004, 0.022, foot)) * uClose;
  // (read every pixel, not in a branch: a texture read under an if loses its mip level on some phones)
  vec2 fuv = P / 0.43 + vec2(0.71, 0.29);
  vec3 d3 = texture2D(tGCol, fuv, uMip).rgb * 2.0;
  det = mix(det, det * mix(vec3(1.0), d3, 0.55), gNear);
  det *= mix(1.0, 0.72 + 0.4 * texture2D(tGOrh, fuv, uMip).r, gNear * 0.7);
  // stripes down the pitch, and a faint cross-cut
  float band = floor(P.y / (uL / 18.0));
  gStripe = mod(band, 2.0);
  float cross = mod(floor((P.x + uHW) / (68.0 / 10.0)), 2.0);
  float inPitch = step(-uHW - 1.2, P.x) * step(P.x, uHW + 1.2) * step(-1.2, P.y) * step(P.y, uL + 1.2);
  vec3 g = mix(uGrassA, uGrassB, mix(0.5, gStripe, uStripes * inPitch));
  // stripe strength (the look's dial): push the two mown shades apart round their middle
  g = mix((uGrassA + uGrassB) * 0.5, g, uStripeK);
  g *= 1.0 + (cross - 0.5) * 0.035 * inPitch * uStripes;
  // big soft patches: no pitch is one green
  float m1 = fbm3(P * 0.03), m2 = fbm3(P * 0.11 + 4.0);
  g *= 0.9 + 0.14 * m1 + 0.05 * (m2 - 0.5);
  // tufts and clumps at hand size: what makes it read as grass, not felt
  float tuft = vn(P * 2.6) * 0.6 + vn(P * 6.1 + 2.0) * 0.4;
  g *= 0.96 + 0.08 * tuft;
  g = mix(g, g * vec3(0.9, 1.05, 0.8), smoothstep(0.62, 0.9, vn(P * 0.9 + 9.0)) * 0.18);
  g = mix(g, g * vec3(1.06, 1.02, 0.86), smoothstep(0.55, 0.8, m1) * 0.35);
  // a few tired, drier patches and darker lush ones (never the same green twice)
  float m3 = fbm3(P * 0.07 + 21.0);
  g = mix(g, g * vec3(1.1, 1.04, 0.78), smoothstep(0.6, 0.85, m3) * 0.3);
  g = mix(g, g * vec3(0.86, 0.95, 0.86), smoothstep(0.62, 0.88, 1.0 - m3) * 0.25);
  // wear: goalmouths, the spots, the centre
  vec2 q = vec2(P.x, P.y > uL * 0.5 ? uL - P.y : P.y);
  float wm = exp(-pow((q.x) / 4.2, 2.0) - pow((q.y - 3.2) / 3.0, 2.0));
  wm += 0.55 * exp(-pow(q.x / 1.6, 2.0) - pow((q.y - 11.0) / 1.2, 2.0));
  wm += 0.35 * exp(-pow(P.x / 3.0, 2.0) - pow((P.y - uL * 0.5) / 2.2, 2.0));
  wm += 0.25 * exp(-pow(P.x / 9.0, 2.0) - pow((q.y - 9.0) / 5.0, 2.0));
  // the keeper's six-yard box and the centre circle take a beating too
  wm += 0.3 * exp(-pow(q.x / 7.5, 2.0) - pow((q.y - 2.0) / 3.2, 2.0));
  wm += 0.18 * exp(-pow(P.x / 7.0, 2.0) - pow((P.y - uL * 0.5) / 5.0, 2.0));
  float wn = fbm3(P * 1.7);
  // (uSoil: worn in broken patches with grass left between them, never one smooth disc)
  gWear = clamp(wm * smoothstep(0.3, mix(0.75, 1.02, uSoil), wn + wm * mix(0.35, 0.22, uSoil)), 0.0, 1.0) * inPitch;
  // worn grass first goes thin and yellow, then to soil
  g = mix(g, g * vec3(1.15, 1.02, 0.62), smoothstep(0.0, 0.45, gWear) * 0.45);
  g = mix(g, uDirt, smoothstep(0.25, 1.0, gWear) * 0.8);
  // blade detail (the look's dial): the grass photo's own light and dark, stretched round its middle
  det = max(mix(vec3(dot(det, vec3(0.3333))), det, 1.0) + (det - vec3(1.0)) * (uBlades - 1.0), vec3(0.0));
  // far off (gFar) the blades run together into one even green; bare soil (uSoil) has no blades to begin with
  float soil = smoothstep(0.25, 1.0, gWear) * uSoil;
  det = mix(det, vec3(1.0), max(gFar, soil * 0.75));
  vec3 col = g * mix(vec3(1.0), det, 0.85) * (0.82 + 0.18 * mix(1.0, mix(orh.r, 1.0, max(gFar, soil)), min(uBlades, 2.0)));
  // lines, painted into the grass
  float d = pitchD(P);
  float aa = max(fwidth(d), 0.004);
  float lw = 0.06 + (vn(P * 2.3) - 0.5) * 0.008;
  gPaint = (1.0 - smoothstep(lw - aa * 0.75, lw + aa * 0.75, d)) * uLines;
  float through = mix(1.0, clamp(det.g, 0.55, 1.25), 0.35) * (0.86 + 0.14 * vn(P * 9.0));
  col = mix(col, uLine * through * (1.0 - gWear * 0.35), gPaint);
  // texture pack Winter: hoar frost on the grass, heaviest along the touchlines, by the goal lines and in
  // the corners, patchy, never over the white lines (0 in every other pack: one mix, no read)
  {
    float side = abs(P.x) - uHW, ends = max(-P.y, P.y - uL);
    // the touchlines and the corners frost most; the goal lines a little (the box is where they play)
    float fm = max(smoothstep(-6.0, 1.5, side), smoothstep(-3.0, 1.5, ends) * 0.3);
    fm = clamp(fm * 0.9 + 0.08, 0.0, 1.0) * smoothstep(0.3, 0.75, fbm3(P * 0.45) + 0.2);
    col = mix(col, vec3(0.62, 0.7, 0.72) * (0.9 + 0.1 * det.g), uFrost * fm * (1.0 - gPaint));
  }
#ifdef H_FLAT
  // texture pack Cartoon: two flat mown shades and clean white lines, nothing else
  {
    vec3 fg = mix(uGrassA, uGrassB, mix(0.5, gStripe, uStripes * inPitch));
    fg = mix((uGrassA + uGrassB) * 0.5, fg, uStripeK);
    col = mix(fg, uLine, gPaint);
    gWear = 0.0;
  }
#endif
  diffuseColor.rgb = col;
}
`;

const FRAG_ROUGH = /* glsl */ `
// grass is rough everywhere (a floodlight makes a soft glow on it, never a mirror); the stripes differ a little
float roughnessFactor = mix(1.0, 0.93, gStripe) * (0.94 + 0.06 * texture2D(tGOrh, vH / 1.55).g);
roughnessFactor = mix(roughnessFactor, 0.78, gPaint * 0.6);
roughnessFactor = mix(roughnessFactor, 1.0, gWear * 0.6);
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.82, uWet);
`;

const FRAG_NORMAL = /* glsl */ `
{
  vec3 nT = texture2D(tGNrm, vH / 1.55, uMip).xyz * 2.0 - 1.0;
  // close up: the finer blades' bumps on top (they catch the light and shade one another)
  nT.xy += (texture2D(tGNrm, vH / 0.43 + vec2(0.71, 0.29), uMip).xy * 2.0 - 1.0) * gNear * 0.9;
  nT.xy *= (0.75 + 0.35 * gNear) * (1.0 - gPaint * 0.6) * uBump * (1.0 - gFar);
#ifdef H_FLAT
  nT = vec3(0.0, 0.0, 1.0);
#endif
  vec3 Tv = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  vec3 Bv = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  vec3 Nv = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  normal = normalize(Tv * nT.x + Bv * nT.y + Nv * nT.z);
}
`;

/** How much of the mirror light the grass keeps: real turf scatters it (paint a little more, wet a little more). */
const FRAG_SPEC = /* glsl */ `
#include <lights_fragment_end>
{
  float sk = uSpec * mix(1.0, 1.8, gPaint) * (1.0 + uWet * 0.8) * (1.0 - gWear * 0.5);
  reflectedLight.directSpecular *= sk;
  reflectedLight.indirectSpecular *= sk;
}
`;

/** How fine and how rough the grass itself reads. TURF is the pitch as built. */
export interface Turf {
  /** How many mip levels softer the blades are read (0 = as sharp as the screen can show). */
  mip: number;
  /** The extra layer of fine blades right at the camera, 0..1. */
  close: number;
  /** The blades' bumps in the light, 1 = as built. */
  bump: number;
  /** Metres of grass a pixel covers where the blades start to run together, and where they are gone. */
  fade: [number, number];
  /** The bare soil of the goalmouth: its colour, and 1 = smooth soil without blades on it. */
  dirt: string; soil: number;
  /** The match's own pitch only (playPitch.ts). */
  ground?: PlayGround;
  /** ... and the Big match look's blades, lamp pools and rain (bigMatch.ts). */
  rich?: RichTurf;
}
export const TURF: Turf = { mip: 0, close: 1, bump: 1, fade: [1e3, 2e3], dirt: "#6b5a3a", soil: 0 };

export interface RealPitch {
  mesh: any;
  material: any;
  /** blades/stripes: Look H's dials (lib/star/look/params.ts), 1 = as built. */
  setLook(o: { grass: [string, string]; wet: number; blades?: number; stripes?: number; frost?: number; turf?: Turf; /** Towards the sun, and the sky's colour (`play` only). */ sun?: [number, number, number]; sky?: string }): void;
  /** Other lines on the same grass, at once (dribblePitch.ts); null: the real pitch. */
  setGround(g: { halfW: number; len: number; box: [number, number, number, number] } | null): void;
  dispose(): void;
}

/**
 * The pitch, plus a run-off of the same grass out to `w × l` metres.
 * `lines: false` (a training patch) leaves the grass bare.
 */
export function buildRealPitch(T: any, maps: GrassMaps, o: { w?: number; l?: number; lines?: boolean; stripes?: boolean; flat?: boolean; /** The match's own low camera: playPitch.ts instead of this file's colour. */ play?: boolean; /** Other lines (dribblePitch.ts bigGround): half the width, the length, and uBox. */ ground?: { halfW: number; len: number; box: [number, number, number, number] } } = {}): RealPitch {
  const LEN = o.ground?.len ?? PITCH_LEN, HALF = o.ground?.halfW ?? PITCH_HALF_W, w = o.w ?? 104, l = o.l ?? 141, play = !!o.play && !o.flat;
  const noise = play ? groundNoiseTexture(T, maps.col?.anisotropy ?? 4) : null;
  const u: Record<string, { value: any }> = {
    tGCol: { value: maps.col }, tGNrm: { value: maps.nrm }, tGOrh: { value: maps.orh },
    uGrassA: { value: new T.Color("#3d7a2a") }, uGrassB: { value: new T.Color("#4b8c33") },
    uLine: { value: new T.Color("#f2f4ee") }, uDirt: { value: new T.Color("#6b5a3a") },
    uWet: { value: 0 }, uL: { value: LEN }, uHW: { value: HALF }, uBox: { value: new T.Vector4(...(o.ground?.box ?? [20.16, 16.5, 9.15, 11])) },
    uStripes: { value: o.stripes === false ? 0 : 1 }, uLines: { value: o.lines === false ? 0 : 1 },
    uBlades: { value: 1 }, uStripeK: { value: 1 }, uFrost: { value: 0 },
    uSpec: { value: PITCH_SPEC },
    uMip: { value: TURF.mip }, uClose: { value: TURF.close }, uBump: { value: TURF.bump }, uSoil: { value: TURF.soil },
    uFade: { value: new T.Vector2(TURF.fade[0], TURF.fade[1]) },
    ...(play ? {
      tPN: { value: noise }, uLay: { value: new T.Vector4(0.3, 0.12, 1, 0.4) }, uPool: { value: new T.Vector4(0, 0, 0.2, 0) },
      uPoolTint: { value: new T.Vector3(1, 1, 1) }, uSky: { value: new T.Color("#9fb0bd") }, uSunXZ: { value: new T.Vector2(-0.7, -0.7) },
      uRich: { value: new T.Vector3(0, 0, 0) },
    } : {}),
  };
  // dev builds: a look can be turned live while pictures are taken (never on the live site)
  if (play && typeof window !== "undefined" && process.env.NODE_ENV !== "production") (window as any).__playPitch = u;
  const mat = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (sh: any) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${VERT_HEAD}`)
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>\n${VERT_POS}`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAG_HEAD}${play ? PLAY_HEAD : ""}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${play ? PLAY_MAP : FRAG_MAP}`)
      .replace("#include <roughnessmap_fragment>", play ? PLAY_ROUGH : FRAG_ROUGH)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${play ? PLAY_NORMAL : FRAG_NORMAL}`)
      .replace("#include <lights_fragment_end>", play ? FRAG_SPEC.replace("  reflectedLight.directSpecular *= sk;", `${PLAY_SHEEN}  reflectedLight.directSpecular *= sk;`) : FRAG_SPEC);
  };
  mat.customProgramCacheKey = () => (o.flat ? "h-pitch-v3-flat" : play ? "h-pitch-play-v3" : "h-pitch-v3");
  if (o.flat) mat.defines = { ...(mat.defines ?? {}), H_FLAT: "" };
  const mesh = new T.Mesh(new T.PlaneGeometry(w, l), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0, LEN / 2);
  mesh.receiveShadow = true;
  mesh.name = "h-pitch";
  return {
    mesh, material: mat,
    setLook(lk) {
      u.uGrassA.value.set(lk.grass[0]); u.uGrassB.value.set(lk.grass[1]);
      u.uWet.value = lk.wet;
      if (lk.blades !== undefined) u.uBlades.value = lk.blades;
      if (lk.stripes !== undefined) u.uStripeK.value = lk.stripes;
      if (lk.frost !== undefined) u.uFrost.value = lk.frost;
      if (lk.turf) {
        const t = lk.turf;
        u.uMip.value = t.mip; u.uClose.value = t.close; u.uBump.value = t.bump; u.uSoil.value = t.soil;
        u.uFade.value.set(t.fade[0], t.fade[1]); u.uDirt.value.set(t.dirt);
        const k = t.ground;
        if (k && play) { u.uLay.value.set(k.lay, k.cross, k.clump, k.patch); u.uPool.value.set(k.edge, k.pool, k.haze, 0); u.uPoolTint.value.set(...k.poolTint); }
        if (play) { const q = t.rich; u.uRich.value.set(q?.blades ?? 0, q?.pools ?? 0, q ? 1 : 0); u.uPool.value.w = q?.kept ?? 0; if (q) { u.uSky.value.set(q.sky); } }
      }
      if (play && lk.sun) { const h = Math.hypot(lk.sun[0], lk.sun[2]) || 1; u.uSunXZ.value.set(lk.sun[0] / h, lk.sun[2] / h); }
      if (play && lk.sky) u.uSky.value.set(lk.sky);
    },
    setGround(g) {
      const len = g?.len ?? PITCH_LEN, half = g?.halfW ?? PITCH_HALF_W;
      u.uL.value = len; u.uHW.value = half; u.uBox.value.set(...(g?.box ?? [20.16, 16.5, 9.15, 11]));
      mesh.scale.set((half * 2 + 36) / w, (len + 36) / l, 1); mesh.position.z = len / 2;
    },
    dispose() { mesh.geometry.dispose(); mat.dispose(); noise?.dispose(); },
  };
}
