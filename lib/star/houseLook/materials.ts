/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE HOUSE MATERIALS — one named material per kind of surface, for every 3D area (3 Dec 2026).
 * What ./baseline.ts and ./startArea3d.ts did for light, this does for surfaces. Why: the audit
 * (docs/plans/TEXTURE_AUDIT.md) found grass made 10 ways, tarmac 6, floors 6. Plain English and the
 * list of what has moved: docs/plans/HOUSE_MATERIALS.md.
 *
 *     const { loadHouseMaterials, groundGeometry } = await import("../houseLook/materials");
 *     const mats = await loadHouseMaterials(THREE, { area: "karting", tier: area.tier, anisotropy: prof.anisotropy, photos: ["lawn"] });
 *     const grass = new THREE.Mesh(groundGeometry(THREE, 500, 500, { tones: 0.07 }), mats.lawn({ tones: true }));
 *
 * THE ONE RULE: A SURFACE'S UVs ARE IN METRES. Each material knows how many metres one copy of its
 * picture covers (HOUSE_SURFACES below) and sets that on the picture itself, once. So the same lawn is
 * the same size under a kart and under a man, and two areas share one picture. Never call
 * `texture.repeat.set` on a house material's map: build the surface with groundGeometry / wallGeometry /
 * metresUV instead.
 *
 * - Each kind is the best version that already existed (the audit names them): the scanned Look H grass,
 *   the garden's photo pavers, the shop's photo parquet, the street's grit tarmac. Nothing new is
 *   downloaded from the internet; a photo kind fetches a file that is already in public/star.
 * - Kinds that take a colour (plaster, tile, carpet, concrete, boards, brick) share ONE near-white
 *   picture; the colour is the material's.
 * - Pictures are kept for the page's life and shared (TEX, PHOTO). Materials are made per area (an area
 *   may change its own; closing an area frees its materials, and the pictures re-upload when next used).
 * - Low quality: the colour picture only (no bump maps), as Look H does.
 * - This file is imported on demand by the scene files (`await import`), never by a page's first load.
 */
import type { Quality3d } from "../three3d/quality";
import { loadPicture3d } from "../three3d/ktx2";
import { hTexture } from "../style3d/real/assets";
import { brickCanvas } from "../garden3d/textures";
import { tarmacCanvas, kerbCanvas, grassCanvas, tileCanvas, plasterCanvas, carpetCanvas, rubberCanvas, concreteCanvas, rubberLineCanvas } from "./materialCanvases";
import { grimeCanvas, gritNormalCanvas } from "./groundCanvases";
import { casinoCarpetCanvas, panellingCanvas, marbleCanvas, feltCanvas, damaskCanvas } from "./roomCanvases";

export type SurfaceKind =
  | "lawn" | "pitch" | "meadow" | "tarmacRoad" | "tarmacYard" | "paving" | "brick"
  | "plaster" | "boards" | "tile" | "carpet" | "rubber" | "concrete" | "kerb"
  // rich rooms (3 Dec 2026, the casino): ./roomCanvases.ts
  | "casinoCarpet" | "panelling" | "marble" | "felt" | "damask";

/**
 * The kinds whose best version is a photo file: name them in `photos` so they are fetched before the area
 * builds. "trees" is not a surface: it is the garden's leaf-card tree picture (garden3d/cardTrees.ts ATLAS),
 * fetched here so the house scenery (./scenery.ts) can stand textured trees in an area. Medium and High only.
 */
export type PhotoKind = "lawn" | "pitch" | "paving" | "boards" | "carpet" | "trees";

export interface SurfaceSpec {
  /** Metres one copy of the picture covers (across, along). */
  metres: [number, number];
  /** The picture's size in pixels. */
  px: [number, number];
  /** Where the look comes from. */
  from: string;
}
/** The list. Pixels per metre = px / metres: every kind is 120 or more (the audit's rule: under 90 looks blurry near the camera). */
export const HOUSE_SURFACES: Record<SurfaceKind, SurfaceSpec> = {
  lawn: { metres: [2.4, 2.4], px: [512, 512], from: "Look H scanned grass (public/star/h3d/grass-col, grass-nrm), the garden lawn's scale" },
  pitch: { metres: [2.4, 2.4], px: [512, 512], from: "the lawn, with mown stripes in the surface's own tones (stripedGround)" },
  meadow: { metres: [4, 4], px: [512, 512], from: "the garden's meadowCanvas colours, painted bigger" },
  tarmacRoad: { metres: [4, 4], px: [512, 512], from: "the street's grit tarmac (street3d asphaltCanvas), dark, no repair trench" },
  tarmacYard: { metres: [4, 4], px: [512, 512], from: "the same grit, greyer and worn (a car park, a cage)" },
  paving: { metres: [2.4, 2.4], px: [1024, 1024], from: "the garden's photo pavers (public/star/garden3d/h/paving, paving-nrm)" },
  brick: { metres: [0.68, 0.45], px: [256, 256], from: "the shared painted brick (garden3d brickCanvas), 4 courses to one copy" },
  plaster: { metres: [2, 2], px: [256, 256], from: "painted plaster grain; the wall's shade and tone are in the surface (wallGeometry)" },
  boards: { metres: [2.2, 2.2], px: [1024, 1024], from: "the shop's photo parquet (public/star/shop3d/h/parquet, parquet-nrm)" },
  tile: { metres: [2.4, 2.4], px: [512, 512], from: "painted: 0.6 m tiles, grout, light wear (replaces home3d floorCanvas stone and marble)" },
  carpet: { metres: [1.5, 1.5], px: [512, 512], from: "painted pile + the casino's pile bump map (public/star/casino3d/h/pile-nrm)" },
  rubber: { metres: [2, 2], px: [512, 512], from: "the gym's rubber tiles (gymPlace rubberCanvas), 1 m tiles" },
  concrete: { metres: [2, 2], px: [256, 256], from: "the arena's concrete (style3d/real/arena.ts), bigger, with stains" },
  kerb: { metres: [0.7, 2], px: [64, 256], from: "painted: 1 m red, 1 m white" },
  casinoCarpet: { metres: [2, 2], px: [1024, 1024], from: "painted: red ground, gold-and-teal medallions on a half-drop, a vine lattice, tufted pile; the casino's pile bump map; world tone patches break the repeat" },
  panelling: { metres: [2.4, 1.2], px: [1024, 512], from: "painted: mahogany, two raised panels a copy with lit and shaded bevels and a brass bead; v from the floor (a dado)" },
  marble: { metres: [1, 1], px: [512, 512], from: "painted in its own ground and vein colours: soft clouds, wandering forked veins" },
  felt: { metres: [0.8, 0.8], px: [512, 512], from: "painted: near-white fibre fuzz and mottle (the colour is the material's); wear is laid per table" },
  damask: { metres: [0.6, 0.9], px: [512, 768], from: "painted: a damask flower on a half-drop, in tone (the colour is the material's)" },
};

export interface MatOpts {
  /** The surface's own colour (plaster in the room's paint, a carpet's colour, a darker tile). */
  colour?: string;
  /** true: the mesh carries tones from groundGeometry / wallGeometry (a `color` attribute). Never true on a plain mesh: it would draw black. */
  tones?: boolean;
  /** Marble only: the vein colour (the colour is the ground). */
  vein?: string;
}
export interface HouseMaterials {
  area: string;
  tier: Quality3d;
  /** Mown lawn (scanned grass). */
  lawn(o?: MatOpts): any;
  /** A football pitch: the lawn, always with tones (use stripedGround). Lay it 4 mm over the lawn it lies on, and its white lines 8 mm over it. */
  pitch(o?: MatOpts): any;
  /** Long uncut grass. */
  meadow(o?: MatOpts): any;
  /** A road or a race track: dark tarmac. */
  tarmacRoad(o?: MatOpts): any;
  /** A yard, a car park, a cage's surround: greyer, worn tarmac. */
  tarmacYard(o?: MatOpts): any;
  paving(o?: MatOpts): any;
  /** `colour` here is the brick's own (the picture is painted in it). */
  brick(o?: MatOpts): any;
  /** An inside wall in the room's paint. Build the wall with wallGeometry and pass `tones: true`. */
  plaster(o?: MatOpts): any;
  /** A wood floor (parquet). `colour` tints it: pale for boards, deeper for oak. */
  boards(o?: MatOpts): any;
  tile(o?: MatOpts): any;
  carpet(o?: MatOpts): any;
  rubber(o?: MatOpts): any;
  concrete(o?: MatOpts): any;
  /** Red and white kerb blocks (u across 0.7 m, v along: 2 m to a pair). */
  kerb(o?: MatOpts): any;
  /** A patterned casino carpet (its own colours; `colour` tints it, white = as painted). World tone patches break its repeat. */
  casinoCarpet(o?: MatOpts): any;
  /** Wood panelling for a lower wall: u along the wall, v up from the floor, in metres; 1.2 m high to a copy. */
  panelling(o?: MatOpts): any;
  /** Polished marble: `colour` its ground, `vein` its veins. */
  marble(o?: MatOpts): any;
  /** Table felt (`colour`: green, blue, red …). */
  felt(o?: MatOpts): any;
  /** Damask wallpaper in `colour`. */
  damask(o?: MatOpts): any;
  /** The dark rubber on a racing line, `width` metres wide (see-through at its edges; u in metres from the line's middle, v in metres along it). */
  rubberLine(width?: number): any;
  /** The kinds this area has asked for so far. */
  used(): SurfaceKind[];
  /** The garden's leaf-card tree picture and its bump picture, when "trees" was in `photos` and it arrived (else null: the scenery then stands the low-poly trees). */
  leafAtlas(): { map: any; nrm: any | null } | null;
}

/**
 * THE WORLD-SPACE GRIME (3 Dec 2026, Harry: "still flat concrete ... nuance needed"). A large soft tone-and-
 * dirt picture (groundCanvases.ts grimeCanvas) laid over a hard surface by where it is in the WORLD, not by
 * its own picture's tile, read twice at two sizes and two turns: so a 4 m tarmac tile no longer shows as a
 * 4 m repeat, and two areas' pavements are never stained the same. Its green channel says "wet": there the
 * surface is darker and, on Medium and High, smoother (a damp patch catches the light). How strong, per kind:
 */
export const GRIME: Partial<Record<SurfaceKind, { k: number; wet: number }>> = {
  concrete: { k: 0.55, wet: 0.5 },
  paving: { k: 0.45, wet: 0.45 },
  tarmacRoad: { k: 0.7, wet: 0.6 },
  tarmacYard: { k: 0.9, wet: 0.55 },
  plaster: { k: 0.22, wet: 0 },
  // a carpet walked on: darker worn lanes and paler patches every few metres, so its 2 m pattern never repeats exactly
  casinoCarpet: { k: 0.55, wet: 0 },
};
/** One copy of the grime picture, metres (an odd number, so it never lines up with a tile). */
export const GRIME_METRES = 31.3;

// ── the pictures: kept for the page's life, shared by every area ──
const TEX = new Map<string, any>();
const PHOTO = new Map<string, Promise<any | null>>();
const READY = new Map<string, any | null>();

function painted(T: any, key: string, kind: SurfaceKind, make: () => HTMLCanvasElement): any {
  let t = TEX.get(key);
  if (!t) {
    t = new T.CanvasTexture(make());
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    const [mx, my] = HOUSE_SURFACES[kind].metres;
    t.repeat.set(1 / mx, 1 / my);
    TEX.set(key, t);
  }
  return t;
}
/** A photo file, fetched once (a packed KTX2 copy when there is one: three3d/ktx2.ts). null when it cannot be fetched. */
function photo(T: any, url: string, kind: SurfaceKind, srgb: boolean): Promise<any | null> {
  const key = `${url}|${kind}`;
  let p = PHOTO.get(key);
  if (!p) {
    const m = /^\/star\/h3d\/(.+)$/.exec(url);
    // Look H's own files come through its cache (one decode shared with the match and the garden); a copy carries our scale
    const load: Promise<any | null> = m
      ? hTexture(T, m[1], { srgb }).then((t: any) => t.clone())
      : loadPicture3d(url, () => new Promise<any>((res, rej) => { new T.TextureLoader().load(url, res, undefined, rej); }));
    p = load.then((t: any) => {
      if (!t) return null;
      t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      const [mx, my] = HOUSE_SURFACES[kind].metres;
      t.repeat.set(1 / mx, 1 / my);
      t.needsUpdate = true;
      return t;
    }).catch(() => null).then((t: any) => { READY.set(key, t); if (!t) PHOTO.delete(key); return t; });
    PHOTO.set(key, p);
  }
  return p;
}
const got = (url: string, kind: SurfaceKind): any | null => READY.get(`${url}|${kind}`) ?? null;

let GRIME_T: any = null, GRIT_T: any = null;
function grimeTex(T: any) {
  if (!GRIME_T) { GRIME_T = new T.CanvasTexture(grimeCanvas()); GRIME_T.colorSpace = T.NoColorSpace; GRIME_T.wrapS = GRIME_T.wrapT = T.RepeatWrapping; GRIME_T.anisotropy = 4; }
  return GRIME_T;
}
/** Fine grit bumps, 1 m to a copy (concrete, tarmac): Medium and High. */
function gritTex(T: any) {
  if (!GRIT_T) { GRIT_T = new T.CanvasTexture(gritNormalCanvas()); GRIT_T.colorSpace = T.NoColorSpace; GRIT_T.wrapS = GRIT_T.wrapT = T.RepeatWrapping; }
  return GRIT_T;
}
/**
 * Lay the world-space grime over a material (see GRIME). On a wall (plaster) it is read on the wall's own
 * plane, fading up from the floor. `shine`: also make wet patches smoother (Medium and High).
 */
export function withGrime(T: any, m: any, g: { k: number; wet: number }, shine: boolean, wall = false) {
  m.userData.grime = { value: grimeTex(T) };
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh: any, r: any) => {
    prev?.call(m, sh, r);
    sh.uniforms.uGrime = m.userData.grime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGrimeW;\nvarying vec3 vGrimeN;")
      .replace("#include <project_vertex>", `#include <project_vertex>
  {
    vec4 gw = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      gw = instanceMatrix * gw;
    #endif
    vGrimeW = (modelMatrix * gw).xyz;
    vGrimeN = normalize(mat3(modelMatrix) * objectNormal);
  }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uGrime;\nvarying vec3 vGrimeW;\nvarying vec3 vGrimeN;\nfloat grimeWet = 0.0;")
      .replace("#include <map_fragment>", `#include <map_fragment>
  {
    // which plane to read it on: the ground's (x, z), or a wall's (along it, up)
    vec2 gp = ${wall ? "abs(vGrimeN.x) > abs(vGrimeN.z) ? vGrimeW.zy : vGrimeW.xy" : "vGrimeW.xz"};
    vec2 ga2 = gp / ${GRIME_METRES.toFixed(1)};
    vec2 gb2 = mat2(0.8, -0.6, 0.6, 0.8) * gp / ${(GRIME_METRES * 0.37).toFixed(2)} + vec2(0.37, 0.71);
    vec4 ga = texture2D(uGrime, ga2), gb = texture2D(uGrime, gb2);
    float gTone = (ga.r * 0.65 + gb.r * 0.35) / 0.75;
    float gWet = clamp(max(ga.g, gb.g * 0.8) * 2.0 - 1.0, 0.0, 1.0) * ${g.wet.toFixed(2)};
    ${wall ? "gTone = mix(gTone, 1.0, smoothstep(0.2, 1.6, vGrimeW.y));" : ""}
    diffuseColor.rgb *= mix(1.0, gTone, ${g.k.toFixed(2)}) * (1.0 - 0.22 * gWet);
    grimeWet = gWet;
  }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
  ${shine ? "roughnessFactor = mix(roughnessFactor, 0.32, grimeWet);" : ""}`);
  };
  const key = `house-grime-${g.k}-${g.wet}-${shine ? 1 : 0}-${wall ? 1 : 0}`;
  const prevKey = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => `${prevKey ? prevKey() : ""}|${key}`;
  return m;
}

let LEAF: Promise<{ map: any; nrm: any | null } | null> | null = null;
/** The garden's leaf-card tree picture, fetched once for the page's life (null when it cannot be fetched). */
function leafAtlasOnce(T: any): Promise<{ map: any; nrm: any | null } | null> {
  if (!LEAF) {
    LEAF = import("../garden3d/cardTrees").then(({ loadCardAtlas }) => loadCardAtlas(T, null)).catch(() => null)
      .then((l) => { if (!l) LEAF = null; return l; });
  }
  return LEAF;
}

const GRASS_COL = "/star/h3d/grass-col.webp", GRASS_NRM = "/star/h3d/grass-nrm.webp";
const PAVE_COL = "/star/garden3d/h/paving.webp", PAVE_NRM = "/star/garden3d/h/paving-nrm.webp";
const PARQ_COL = "/star/shop3d/h/parquet.webp", PARQ_NRM = "/star/shop3d/h/parquet-nrm.webp";
const PILE_NRM = "/star/casino3d/h/pile-nrm.webp";

export interface AreaMaterialsNote { area: string; tier: Quality3d; kinds: SurfaceKind[] }
const NOTES = new Map<string, AreaMaterialsNote>();
/** Every area opened this session and the house materials it used. */
export function areaMaterials(): AreaMaterialsNote[] { return Array.from(NOTES.values()); }

/**
 * The house materials for one area. `photos`: the photo kinds the area will use, fetched before this
 * returns (a kind not named, or a file that fails, falls back to a painted picture: never a blank surface).
 */
export async function loadHouseMaterials(T: any, o: { area: string; tier: Quality3d; anisotropy: number; photos?: PhotoKind[] }): Promise<HouseMaterials> {
  const bump = o.tier !== "low";
  // ground is seen at a low angle: twice the tier's sharpening, so it does not smear a few metres out
  const an = Math.max(1, Math.min(8, o.anisotropy * 2));
  const want = new Set<PhotoKind>(o.photos ?? []);
  const jobs: Promise<unknown>[] = [];
  if (want.has("lawn") || want.has("pitch")) { jobs.push(photo(T, GRASS_COL, "lawn", true)); if (bump) jobs.push(photo(T, GRASS_NRM, "lawn", false)); }
  if (want.has("paving")) { jobs.push(photo(T, PAVE_COL, "paving", true)); if (bump) jobs.push(photo(T, PAVE_NRM, "paving", false)); }
  if (want.has("boards")) { jobs.push(photo(T, PARQ_COL, "boards", true)); if (bump) jobs.push(photo(T, PARQ_NRM, "boards", false)); }
  if (want.has("carpet") && bump) jobs.push(photo(T, PILE_NRM, "carpet", false));
  // the garden's leaf-card tree picture, for the scenery's trees on every tier (audit fix 9, Dec 2026:
  // Low keeps the same trees as High, just fewer; it used to swap in the low-poly ones, another art style)
  let leaf: { map: any; nrm: any | null } | null = null;
  if (want.has("trees")) jobs.push(leafAtlasOnce(T).then((l) => { leaf = l; }));
  await Promise.all(jobs);

  const used = new Set<SurfaceKind>();
  const note: AreaMaterialsNote = { area: o.area, tier: o.tier, kinds: [] };
  NOTES.set(o.area, note);
  if (typeof window !== "undefined") (window as any).__houseMaterials = note;
  const mats = new Map<string, any>();
  const sharp = (t: any) => { if (t && t.anisotropy !== an) { t.anisotropy = an; t.needsUpdate = true; } return t; };
  const make = (kind: SurfaceKind, op: MatOpts | undefined, build: () => Record<string, any>): any => {
    const key = `${kind}|${op?.colour ?? ""}|${op?.vein ?? ""}|${op?.tones ? 1 : 0}`;
    let m = mats.get(key);
    if (!m) {
      if (!used.has(kind)) { used.add(kind); note.kinds = Array.from(used); }
      const p = build();
      for (const k of ["map", "normalMap"]) if (p[k]) sharp(p[k]); else delete p[k];
      // fine grit bumps on concrete and tarmac (Medium and High), the grime over every hard surface
      if (bump && !p.normalMap && (kind === "concrete" || kind === "tarmacRoad" || kind === "tarmacYard")) { p.normalMap = sharp(gritTex(T)); p.normalScale = new T.Vector2(0.55, 0.55); }
      m = new T.MeshStandardMaterial({ metalness: 0, vertexColors: !!op?.tones, ...p });
      m.name = `house:${kind}`;
      const gr = GRIME[kind];
      if (gr) withGrime(T, m, gr, bump, kind === "plaster");
      mats.set(key, m);
    }
    return m;
  };
  const nrm = (url: string, kind: SurfaceKind, k: number) => { const n = bump ? got(url, kind) : null; return n ? { normalMap: n, normalScale: new T.Vector2(k, k) } : {}; };
  const grass = (op: MatOpts | undefined, kind: "lawn" | "pitch") => make(kind, kind === "pitch" ? { ...op, tones: true } : op, () => {
    const col = got(GRASS_COL, "lawn");
    // the scan is a yellow green (its mean is 145,164,72): the tint brings it to a mown lawn green (about 72,125,48).
    // (the garden passes its own "#e6f2d2" when it moves: garden3d/scene.ts realLawn)
    return col ? { map: col, color: op?.colour ?? "#84c4b5", roughness: 0.95, ...nrm(GRASS_NRM, "lawn", 0.9), ...(kind === "pitch" ? { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 } : {}) }
      : { map: painted(T, "lawn-painted", "lawn", () => grassCanvas("lawn")), color: op?.colour ?? "#ffffff", roughness: 0.95, ...(kind === "pitch" ? { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -1 } : {}) };
  });

  const kit: HouseMaterials = {
    area: o.area, tier: o.tier,
    lawn: (op) => grass(op, "lawn"),
    pitch: (op) => grass(op, "pitch"),
    meadow: (op) => make("meadow", op, () => ({ map: painted(T, "meadow", "meadow", () => grassCanvas("meadow")), color: op?.colour ?? "#ffffff", roughness: 1 })),
    tarmacRoad: (op) => make("tarmacRoad", op, () => ({ map: painted(T, "tarmac-road", "tarmacRoad", () => tarmacCanvas("road")), color: op?.colour ?? "#ffffff", roughness: 0.9 })),
    tarmacYard: (op) => make("tarmacYard", op, () => ({ map: painted(T, "tarmac-yard", "tarmacYard", () => tarmacCanvas("yard")), color: op?.colour ?? "#ffffff", roughness: 0.93 })),
    paving: (op) => make("paving", op, () => {
      const col = got(PAVE_COL, "paving");
      return col ? { map: col, color: op?.colour ?? "#f6eee2", roughness: 0.88, ...nrm(PAVE_NRM, "paving", 1.1) }
        // no photo: the tile picture in a warm stone colour, at the tile's own scale
        : { map: painted(T, "tile", "tile", tileCanvas), color: op?.colour ?? "#cfc3ae", roughness: 0.9 };
    }),
    brick: (op) => make("brick", op, () => ({ map: painted(T, `brick|${op?.colour ?? ""}`, "brick", () => (op?.colour ? brickCanvas(op.colour) : brickCanvas())), color: "#ffffff", roughness: 0.92 })),
    plaster: (op) => make("plaster", op, () => ({ map: painted(T, "plaster", "plaster", plasterCanvas), color: op?.colour ?? "#e9e4da", roughness: 0.92 })),
    boards: (op) => make("boards", op, () => {
      const col = got(PARQ_COL, "boards");
      return col ? { map: col, color: op?.colour ?? "#ffffff", roughness: 0.42, envMapIntensity: 1.1, ...nrm(PARQ_NRM, "boards", 0.8) }
        : { map: painted(T, "plaster", "plaster", plasterCanvas), color: op?.colour ? op.colour : "#a88a66", roughness: 0.6 };
    }),
    tile: (op) => make("tile", op, () => ({ map: painted(T, "tile", "tile", tileCanvas), color: op?.colour ?? "#e3e1da", roughness: 0.45, envMapIntensity: 0.9 })),
    carpet: (op) => make("carpet", op, () => ({ map: painted(T, "carpet", "carpet", carpetCanvas), color: op?.colour ?? "#8b7d6e", roughness: 1, ...nrm(PILE_NRM, "carpet", 0.6) })),
    rubber: (op) => make("rubber", op, () => ({ map: painted(T, "rubber", "rubber", rubberCanvas), color: op?.colour ?? "#ffffff", roughness: 0.92 })),
    concrete: (op) => make("concrete", op, () => ({ map: painted(T, "concrete", "concrete", concreteCanvas), color: op?.colour ?? "#a9abaf", roughness: 0.9 })),
    kerb: (op) => make("kerb", op, () => ({ map: painted(T, "kerb", "kerb", kerbCanvas), color: op?.colour ?? "#ffffff", roughness: 0.7, side: T.DoubleSide })),
    casinoCarpet: (op) => make("casinoCarpet", op, () => ({ map: painted(T, "casino-carpet", "casinoCarpet", casinoCarpetCanvas), color: op?.colour ?? "#ffffff", roughness: 0.97, ...nrm(PILE_NRM, "carpet", 0.6) })),
    panelling: (op) => make("panelling", op, () => ({ map: painted(T, "panelling", "panelling", panellingCanvas), color: op?.colour ?? "#ffffff", roughness: 0.38, envMapIntensity: 0.9 })),
    marble: (op) => make("marble", op, () => ({ map: painted(T, `marble|${op?.colour ?? ""}|${op?.vein ?? ""}`, "marble", () => marbleCanvas(op?.colour, op?.vein)), color: "#ffffff", roughness: 0.14, envMapIntensity: 1.0 })),
    felt: (op) => make("felt", op, () => ({ map: painted(T, "felt", "felt", feltCanvas), color: op?.colour ?? "#1d7a46", roughness: 1 })),
    damask: (op) => make("damask", op, () => ({ map: painted(T, "damask", "damask", damaskCanvas), color: op?.colour ?? "#7a1a2c", roughness: 0.72 })),
    rubberLine: (width = 2.6) => {
      let m = mats.get("rubber-line");
      if (!m) {
        // the area's own copy of the picture: its width is the area's
        const t = new T.CanvasTexture(rubberLineCanvas());
        t.colorSpace = T.SRGBColorSpace; t.wrapS = T.ClampToEdgeWrapping; t.wrapT = T.RepeatWrapping; t.repeat.set(1 / width, 1 / 9); t.offset.x = 0.5;
        m = new T.MeshBasicMaterial({ map: sharp(t), transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
        m.name = "house:rubberLine";
        mats.set("rubber-line", m);
      }
      return m;
    },
    used: () => Array.from(used),
    leafAtlas: () => leaf,
  };
  return kit;
}

// ── surfaces with their UVs in metres ──

/** Smooth noise, 0..1, the same every time. */
function vnoise(x: number, y: number, seed: number): number {
  const h = (i: number, j: number) => { let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(seed + 1, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export interface GroundOpts {
  /** Soft light and dark patches, as a share of the tone (0.07 = up to 7% either way). They hide the picture repeating. Needs the material's `tones: true`. */
  tones?: number;
  /** The patches' grid, metres (default: about 1/40 of the ground, 2 to 10 m). */
  cell?: number;
  /** Mown stripes this many metres wide, running along the ground's second side (its depth). */
  stripe?: number;
  /** How much darker every second stripe is (default 0.12). */
  stripeK?: number;
  seed?: number;
}
/**
 * A flat piece of ground, w x d metres, with its UVs in metres. Drawn in the XY plane like
 * THREE.PlaneGeometry: turn the mesh `rotation.x = -Math.PI / 2` to lay it down. With `tones` or `stripe`
 * it carries a `color` attribute, so the material must be made with `tones: true`.
 */
export function groundGeometry(T: any, w: number, d: number, o: GroundOpts = {}): any {
  const tones = o.tones ?? 0, seed = o.seed ?? 1;
  const shaded = tones > 0 || !!o.stripe;
  const cell = shaded && tones > 0 ? o.cell ?? Math.max(2, Math.min(10, Math.max(w, d) / 40)) : Math.max(w, d);
  const ny = Math.max(1, Math.ceil(d / cell));
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  const bands: [number, number, number][] = [];
  if (o.stripe) { const n = Math.max(1, Math.round(w / o.stripe)); for (let b = 0; b < n; b++) bands.push([-w / 2 + (b * w) / n, -w / 2 + ((b + 1) * w) / n, b % 2 ? 1 - (o.stripeK ?? 0.25) : 1]); }
  else bands.push([-w / 2, w / 2, 1]);
  for (const [x0, x1, k] of bands) {
    const nx = Math.max(1, Math.ceil((x1 - x0) / cell));
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx, y = -d / 2 + (d * j) / ny;
      pos.push(x, y, 0); uv.push(x, y);
      if (shaded) { const n = tones > 0 ? 1 + tones * 2 * (vnoise(x / 17, y / 17, seed) * 0.6 + vnoise(x / 6.1, y / 6.1, seed + 7) * 0.4 - 0.5) : 1; const v = k * n; col.push(v, v, v); }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; idx.push(a, b, c, b, e, c); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (shaded) g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A pitch's grass: mown stripes `stripe` metres wide (default 5.5, a real pitch's) and soft patches. For `mats.pitch()`. */
export function stripedGround(T: any, w: number, d: number, o: GroundOpts = {}): any {
  return groundGeometry(T, w, d, { tones: 0.05, stripe: 5.5, ...o });
}

export interface WallOpts {
  /** The piece's bottom edge above the floor, metres (a piece over a door starts at the door's top). */
  y0?: number;
  /** The room's height: the wall is a little darker at the floor and at the ceiling (the house's painted light). */
  roomH?: number;
  /** Uneven paint and light along the wall, as a share of the tone (default 0.025). */
  tones?: number;
  /** Where this piece's middle is along the whole wall, metres: pieces of one wall (each side of a door) then join without a step. */
  u0?: number;
  /** A lower band in another tone (a dado): its height above the floor and its tone against the wall's (0.8 = a fifth darker). */
  dado?: { h: number; k: [number, number, number] };
  seed?: number;
}
/**
 * A piece of inside wall, w x h metres, in the XY plane (as THREE.PlaneGeometry), UVs in metres from the
 * floor. It carries the wall's shade (darker towards the floor and the ceiling) and a little unevenness
 * as a `color` attribute: use `mats.plaster({ colour, tones: true })`.
 */
export function wallGeometry(T: any, w: number, h: number, o: WallOpts = {}): any {
  const y0 = o.y0 ?? 0, H = o.roomH ?? y0 + h, tones = o.tones ?? 0.025, seed = o.seed ?? 3, u0 = o.u0 ?? 0;
  // rows at the heights where the shade turns: the floor, 0.15 H, 0.65 H, the ceiling (and the dado's edge, twice)
  const marks = [0, 0.15 * H, 0.4 * H, 0.65 * H, H].filter((y) => y > y0 + 1e-3 && y < y0 + h - 1e-3);
  const rows: { y: number; low: boolean }[] = [{ y: y0, low: !!o.dado && y0 < o.dado.h }];
  for (const y of marks) rows.push({ y, low: !!o.dado && y < o.dado.h });
  rows.push({ y: y0 + h, low: false });
  if (o.dado && o.dado.h > y0 + 1e-3 && o.dado.h < y0 + h - 1e-3) { rows.push({ y: o.dado.h, low: true }, { y: o.dado.h, low: false }); }
  rows.sort((a, b) => a.y - b.y || (a.low ? -1 : 1));
  const shadeAt = (y: number) => {
    const f = y / H;
    return f < 0.15 ? 0.74 + (0.92 - 0.74) * (f / 0.15) : f < 0.65 ? 0.92 + (1 - 0.92) * ((f - 0.15) / 0.5) : 1 - 0.06 * ((f - 0.65) / 0.35);
  };
  const nx = Math.max(1, Math.ceil(w / 1.1));
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j < rows.length; j++) for (let i = 0; i <= nx; i++) {
    const x = -w / 2 + (w * i) / nx, y = rows[j].y;
    pos.push(x, y - y0 - h / 2, 0); uv.push(x + u0, y);
    const n = shadeAt(y) * (1 + tones * 2 * (vnoise((x + u0) / 2.3 + seed * 5.1, y / 1.7, seed) - 0.5));
    const k = rows[j].low && o.dado ? o.dado.k : [1, 1, 1];
    col.push(n * k[0], n * k[1], n * k[2]);
  }
  for (let j = 0; j < rows.length - 1; j++) {
    if (rows[j + 1].y - rows[j].y < 1e-4) continue;
    for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; idx.push(a, b, c, b, e, c); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Put an existing flat geometry's UVs in metres (a plane, a box's faces): u 0..1 becomes 0..w, v 0..1 becomes 0..h. */
export function metresUV<G>(geo: G, w: number, h: number): G {
  const uv = (geo as any).attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  uv.needsUpdate = true;
  return geo;
}
/** A box whose every face has its UVs in metres (a brick wall, a kerb stone). As THREE.BoxGeometry(w, h, d). */
export function boxGeometryM(T: any, w: number, h: number, d: number): any {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
  // BoxGeometry's faces, 4 corners each: +x, -x (d x h), +y, -y (w x d), +z, -z (w x h)
  const size: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * size[f][0], uv.getY(i) * size[f][1]);
  return g;
}
/** A colour as a tone against another (for wallGeometry's dado): each channel of `c` over `base`, in linear light. */
export function toneAgainst(T: any, c: string, base: string): [number, number, number] {
  const a = new T.Color(c), b = new T.Color(base);
  return [a.r / Math.max(b.r, 1e-3), a.g / Math.max(b.g, 1e-3), a.b / Math.max(b.b, 1e-3)];
}
