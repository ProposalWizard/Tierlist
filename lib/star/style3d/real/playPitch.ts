/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE MATCH'S OWN PITCH (25 Dec 2026): the grass and mud as the low camera behind the ball sees them, made the way
 * the Rec's floor is (garden3d/recGround.ts, cutscene/storyOutKit.ts groundMat): a few reads of ONE noise picture at
 * sizes that never line up, instead of noise worked out dot by dot. It replaces pitch.ts's colour for `play` only.
 *
 *   - mown stripes from the way the blades lie: they are strongest looked at along the mowing, and from the side the
 *     cross-cut takes over; soft at the edge, the lying-away band yellower, the other one deeper
 *   - clumps with a lit side and a shaded side (the noise read twice, a hand apart, towards the sun)
 *   - lush and tired patches, and grass that pales into the distance
 *   - a worn goalmouth that goes thin and yellow first, then breaks into mud with grass left in it, and stud marks
 *   - a pool of light over the box: the lamps' at night, the low sun's at golden hour
 *   - wet (the Rain pack): soaked darker, with the sky lying in the hollows
 *
 * Budget: still 2 triangles and 1 draw. Per dot it is 9 texture reads and 2 worked-out noises; before it was 8 reads
 * and 21 worked-out noises, so it is not dearer. Only the ground changes: nothing here reaches a man, his light or
 * the picture's grade.
 */

/** Numbers a turf can turn (playGrass.ts PLAY_TURF). */
export interface PlayGround {
  /** How far apart the two mown bands are pushed by the way the blades lie, and the cross-cut's share. */
  lay: number; cross: number;
  /** The clumps' light and shade, and the big patches'. */
  clump: number; patch: number;
  /** The pool over the box: how dark outside it (0 none), how bright in it, and its colour. */
  edge: number; pool: number; poolTint: [number, number, number];
  /** Grass paling with distance. */
  haze: number;
}

const N = 256;
/** One tiling picture: R and G slow noise, B fine noise, A stud marks (a boot's six studs, here and there). */
export function groundNoise(): Uint8Array {
  const out = new Uint8Array(N * N * 4);
  const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const layer = (ch: number, cells: number[], seed: number) => {
    const sum = new Float32Array(N * N); let lo = 9, hi = -9, amp = 1;
    for (const c of cells) {
      const step = c / N;
      for (let y = 0; y < N; y++) {
        const fy = y * step, iy = Math.floor(fy); let v = fy - iy; v = v * v * (3 - 2 * v); const y1 = (iy + 1) % c;
        for (let x = 0; x < N; x++) {
          const fx = x * step, ix = Math.floor(fx); let u = fx - ix; u = u * u * (3 - 2 * u); const x1 = (ix + 1) % c;
          const a = hash(ix, iy, seed + c), b = hash(x1, iy, seed + c), d = hash(ix, y1, seed + c), e = hash(x1, y1, seed + c);
          sum[y * N + x] += amp * (a + (b - a) * u + (d - a) * v + (a - b - d + e) * u * v);
        }
      }
      amp *= 0.55;
    }
    for (let i = 0; i < sum.length; i++) { lo = Math.min(lo, sum[i]); hi = Math.max(hi, sum[i]); }
    for (let i = 0; i < sum.length; i++) out[i * 4 + ch] = Math.round((255 * (sum[i] - lo)) / (hi - lo));
  };
  layer(0, [4, 8, 16, 32], 11); layer(1, [5, 10, 20, 40], 47); layer(2, [20, 40, 80], 83);
  // boots: two rows of three studs, 9 cm by 20 (a tile is 2.6 m, so a centimetre is a dot)
  for (let k = 0; k < 46; k++) {
    const cx = hash(k, 1, 5) * N, cy = hash(k, 2, 5) * N, a = hash(k, 3, 5) * Math.PI * 2, deep = 0.55 + 0.45 * hash(k, 4, 5), ca = Math.cos(a), sa = Math.sin(a);
    for (const u of [-3.4, 3.4]) for (const v of [-9, -2, 9]) {
      const px = cx + u * ca - v * sa, py = cy + u * sa + v * ca;
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
        const X = Math.round(px) + x, Y = Math.round(py) + y, d = Math.hypot(X - px, Y - py), v2 = Math.max(0, 1 - d / 2.6) * deep;
        const i = (((Y % N) + N) % N) * N * 4 + (((X % N) + N) % N) * 4 + 3; out[i] = Math.max(out[i], Math.round(255 * v2));
      }
    }
  }
  return out;
}
export function groundNoiseTexture(T: any, aniso: number): any {
  const t = new T.DataTexture(groundNoise(), N, N, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

export const PLAY_HEAD = /* glsl */ `
uniform sampler2D tPN;
uniform vec4 uLay;     // lay, cross, clump, patch
uniform vec4 uPool;    // edge, pool, haze, how well the ground is kept (1 = no wear)
uniform vec3 uPoolTint, uSky;
uniform vec2 uSunXZ;
uniform vec3 uRich;    // the Big match look: each blade seen, the lamps' pools, its own wet (all 0 in every other pack)
float gRelief = 0.0;
float gPud = 0.0;
float gSoak = 0.0;
`;

export const PLAY_MAP = /* glsl */ `
{
  vec2 P = vH;
  vec3 eye = cameraPosition - vec3(P.x, 0.0, P.y);
  float far = length(eye), up = eye.y / far;
  vec2 vd = abs(eye.xz) / max(length(eye.xz), 1e-3);
  float foot = max(fwidth(P.x), fwidth(P.y));   // how many metres of grass one pixel covers
  gFar = smoothstep(uFade.x, uFade.y, foot);
  float inPitch = step(-uHW - 1.2, P.x) * step(P.x, uHW + 1.2) * step(-1.2, P.y) * step(P.y, uL + 1.2);

  // the lens down on the grass (the kick screen: a pixel is a millimetre or two of it): single blades, not blown-up clumps
  gNear = 1.0 - smoothstep(0.003, 0.012, foot);

  vec4 nA = texture2D(tPN, P * 0.0147 + 0.21), nB = texture2D(tPN, P.yx * 0.0831 + 0.37);
  vec2 cuv = P * 0.9 + 0.13;
  vec4 nC = texture2D(tPN, cuv);
  vec2 nS = texture2D(tPN, cuv + uSunXZ * 0.027).rb;
  // blades: the grass photo at two sizes
  vec2 tuv = P / 1.55;
  vec3 det = mix(texture2D(tGCol, tuv, uMip).rgb, texture2D(tGCol, P / 4.7 + vec2(0.37, 0.11), uMip).rgb, 0.38) * 2.0;

  vec2 fuv = P / 0.36, fdx = dFdx(fuv), fdy = dFdy(fuv);
  if (gNear > 0.0) det = mix(det, mix(vec3(0.76, 0.86, 0.45), textureGrad(tGCol, fuv, fdx, fdy).rgb * 2.0, 0.6), gNear * 0.88);

  // the two mown bands, a hand's width soft, a little ragged where the mower turned
  float sw = 0.05 + foot * 0.5, wob = (nC.g - 0.5) * 0.12;
  float along = sin((P.y + wob) * 3.14159265 * 18.0 / uL), acr = sin((P.x + uHW + wob) * 3.14159265 / 6.8);
  gStripe = 1.0 - smoothstep(-sw, sw, along);
  float cr = smoothstep(-sw, sw, acr);
  vec3 g = mix(uGrassA, uGrassB, mix(0.5, gStripe, uStripes * inPitch));
  float lie = (gStripe - 0.5) * uLay.x * mix(0.5, 1.0, vd.y) + (cr - 0.5) * (uLay.y * mix(0.35, 1.0, vd.x));
  g *= 1.0 + lie * inPitch * uStripes;
  g *= mix(vec3(0.93, 1.0, 1.08), vec3(1.08, 1.0, 0.9), clamp(0.5 + lie * 2.0, 0.0, 1.0));

  // each blade: its root in the shade of the others, its tip in the sun
  g *= mix(vec3(1.0), mix(vec3(0.66, 0.84, 0.9), vec3(1.26, 1.12, 0.7), smoothstep(0.52, 1.02, det.g)), uRich.x * (1.0 - gFar));

  // lush and tired patches: no pitch is one green
  g *= 1.0 + (nA.r - 0.5) * uLay.w + (nB.r - 0.5) * uLay.w * 0.6;
  g = mix(g, g * vec3(1.45, 1.1, 0.8), smoothstep(0.5, 0.75, nA.g * 0.5 + nB.g * 0.5) * uLay.w);
  g = mix(g, g * vec3(0.8, 0.93, 1.05), smoothstep(0.5, 0.78, nA.b * 0.3 + nB.r * 0.7) * uLay.w);
  // clumps: a lit side and a shaded side, gone where a clump is under a dot
  float near = 1.0 - smoothstep(0.04, 0.16, foot);
  gRelief = 0.5 * (nC.r + nC.b - nS.x - nS.y) * near;
  g *= 1.0 + (clamp(gRelief * 2.6, -0.45, 0.45) + (nC.b - 0.5) * 0.3 * near) * uLay.z * (1.0 - 0.75 * gNear);

  // wear: the goalmouth, the spots, the centre
  vec2 q = vec2(P.x, P.y > uL * 0.5 ? uL - P.y : P.y);
  float wm = 0.92 * exp(-pow(q.x / 3.5, 2.0) - pow((q.y - 1.9) / 1.9, 2.0));
  wm += 0.5 * exp(-pow(q.x / 6.6, 2.0) - pow((q.y - 4.6) / 2.6, 2.0));
  wm += 0.6 * exp(-dot(q - vec2(0.0, 11.0), q - vec2(0.0, 11.0)) / 0.9);
  wm += 0.42 * exp(-pow(P.x / 3.4, 2.0) - pow((P.y - uL * 0.5) / 2.6, 2.0));
  wm *= 1.0 - uPool.w;
  float rag = (nB.g - 0.5) * 0.62 + (nC.g - 0.5) * 0.5 + (nC.b - 0.5) * 0.22;
  float thin = smoothstep(0.16, 0.62, wm + rag * 0.7) * step(0.03, wm) * inPitch;
  gWear = smoothstep(0.46, 0.86, wm + rag) * step(0.1, wm) * inPitch;
  g = mix(g, g * vec3(1.45, 1.02, 0.75), thin * 0.6);
  // mud: dry crumbs and damp hollows, a lit lip, studs
  float stud = texture2D(tPN, P / 2.6).a * near;
  vec3 mud = uDirt * (0.75 + 0.5 * nC.r + 0.3 * (nC.b - 0.5) + clamp(gRelief * 2.2, -0.3, 0.35)) * (1.0 - 0.5 * stud);
  mud = mix(mud, mud * vec3(0.6, 0.57, 0.56), smoothstep(0.55, 0.8, nB.r));
  g *= 1.0 - 0.42 * stud * thin * (1.0 - gWear);
  g = mix(g, mud * mix(1.0, 0.72, step(0.001, uRich.x)), gWear * 0.94);

  // blade detail: stretched round its middle, one even green far off, none on mud
  det = max(det + (det - vec3(1.0)) * (uBlades - 1.0), vec3(0.0));
  // (far off they run together into the blades' own middle, not into a paler green: the far half read lime, and your
  // player's feet stood in the dark)
  det = mix(mix(det, vec3(0.76, 0.86, 0.45), gFar), vec3(1.0), gWear * 0.8);
  vec3 col = g * mix(vec3(1.0), det, 0.85);

  // the farther and the flatter it is looked at, the paler (the blades' tips and the air between)
  col *= 1.0 + uPool.z * pow(1.0 - up, 1.5);

  // the lines, painted into the grass
  float d = pitchD(P);
  float aa = max(fwidth(d), 0.004), lw = 0.06 + (nC.b - 0.5) * 0.012;
  gPaint = (1.0 - smoothstep(lw - aa * 0.75, lw + aa * 0.75, d)) * uLines;
  // the penalty spot: a disc of worn paint with the grass through it, not a white plate
  float sp = length(q - vec2(0.0, 11.0));
  if (sp < 0.5) gPaint = (1.0 - smoothstep(0.075 - aa, 0.125 + aa, sp + (nC.b - 0.5) * 0.09 + (nC.r - 0.5) * 0.05)) * clamp(0.35 + 0.6 * det.g, 0.4, 0.86) * uLines;
  col = mix(col, uLine * mix(1.0, clamp(det.g, 0.55, 1.25), 0.35) * (0.84 + 0.16 * nC.r) * (1.0 - gWear * 0.5), gPaint * (1.0 - 0.45 * gWear * nC.b));

  // the pool of light over the box
  float r2 = dot(vec2(q.x, q.y - 11.0) / vec2(22.0, 16.0), vec2(q.x, q.y - 11.0) / vec2(22.0, 16.0));
  col *= mix(vec3(1.0 - uPool.x), vec3(1.0) + uPool.y * uPoolTint, exp(-r2 * 1.4));

  // the lamps' own pools: two each side of either half, the grass between them deeper
  vec2 l1 = (vec2(abs(P.x), q.y) - vec2(13.0, 9.0)) / vec2(17.0, 13.0), l2 = (vec2(abs(P.x), q.y) - vec2(13.0, 36.0)) / vec2(17.0, 14.0);
  col *= 1.0 + uRich.y * (exp(-dot(l1, l1)) + exp(-dot(l2, l2)) - 0.6);

  // the Big match look's rain: soaked grass, darker still in many small shallow hollows with a soft edge, and only a faint
  // grey glint of sky where the water stands (28 Dec 2026: one big blue pool and a white sheen read as a mistake)
  gSoak = uRich.z * smoothstep(0.3, 0.9, uWet);
  if (gSoak > 0.0) {
    float hollow = nB.b * 0.6 + nB.r * 0.22 + nA.g * 0.18 + (nC.r - 0.5) * 0.08 + gWear * 0.05;
    gPud = gSoak * smoothstep(0.6, 0.76, hollow) * inPitch * (1.0 - gPaint * 0.8);
    col *= 1.0 - gSoak * (0.18 + 0.2 * smoothstep(0.54, 0.76, hollow));
    col = mix(col, vec3(dot(uSky, vec3(0.3333))) * vec3(0.17, 0.19, 0.2), gPud * 0.4 * pow(1.0 - up, 1.6));
  }

  // wet: soaked darker, the sky in the hollows, most where it is looked at flat
  float soak = smoothstep(0.3, 0.9, uWet) * (1.0 - uRich.z), pud = smoothstep(0.5, 0.72, nB.r * 0.6 + nA.g * 0.4 - gWear * 0.3 - nC.r * 0.12);
  col *= 1.0 - soak * (0.16 + 0.24 * pud);
  col = mix(col, uSky * 0.5, soak * (0.08 + 0.42 * pud) * pow(1.0 - up, 1.6) * (1.0 - gPaint * 0.6));

  // texture pack Winter: hoar frost, heaviest along the touchlines and in the corners (0 in every other pack)
  float fm = clamp(max(smoothstep(-6.0, 1.5, abs(P.x) - uHW), smoothstep(-3.0, 1.5, max(-P.y, P.y - uL)) * 0.3) * 0.9 + 0.08, 0.0, 1.0);
  col = mix(col, vec3(0.62, 0.7, 0.72) * (0.9 + 0.1 * det.g), uFrost * fm * smoothstep(0.35, 0.7, nB.g + 0.1) * (1.0 - gPaint));
  diffuseColor.rgb = max(col, vec3(0.0));
}
`;

export const PLAY_ROUGH = /* glsl */ `
float roughnessFactor = mix(0.98, 0.92, gStripe);
roughnessFactor = mix(roughnessFactor, 0.78, gPaint * 0.6);
roughnessFactor = mix(roughnessFactor, 1.0, gWear * 0.6);
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.82, uWet);
`;
/** How little the wet grass shines (a line inside pitch.ts FRAG_SPEC). */
export const PLAY_SHEEN = /* glsl */ `
  sk *= 1.0 - 0.94 * gSoak; // (seen flat, wet grass threw the low sun and the lamps back as a milky wash over a corner)
`;
export const PLAY_NORMAL = /* glsl */ `
{
  vec3 nT = texture2D(tGNrm, vH / 1.55, uMip).xyz * 2.0 - 1.0;
  nT.xy *= 0.75 * (1.0 - gPaint * 0.6) * uBump * (1.0 - gFar) * (1.0 - gPud) * (1.0 - 0.7 * gNear);
  normal = normalize((viewMatrix * vec4(nT.x, nT.z, nT.y, 0.0)).xyz);
}
`;
