/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * START A 3D AREA WITH THE HOUSE LOOK — the one call a new 3D area makes (Harry, 3 Dec 2026).
 *
 *     const area = await startArea3d(THREE, container, { area: "karting", lighting: "day" });
 *     const { renderer, scene, sun, prof } = area;      // build your world into `scene`
 *     await area.compile(scene, camera);                // behind the loading cover
 *     // each frame:
 *     area.frame(performance.now());                    // the governor (never while filming)
 *     area.render(scene, camera);                       // NOT renderer.render: this draws through Look H
 *     // closing:
 *     area.dispose(); release(scene);
 *
 * What it sets up, all from ./baseline.ts:
 *   - the shared renderer (three3d/perf.ts acquireRenderer: it hands every place a renderer with NO tone
 *     curve and exposure 1, which is why each scene used to set its own), at the quality tier's pixel cap
 *   - the tone curve and exposure, shadows (soft, the tier's size)
 *   - the sky light and the sun for the named lighting, the haze, the plain studio room for reflections
 *   - Look H's finishing pass (style3d/real/post.ts): bloom, the contrast curve, colour, tint, dark
 *     corners, grain. Medium and High. On Low the pass is off (no bloom) and the same colour grade rides
 *     in the tone map (style3d/real/toneGrade.ts), exactly as the garden and the shop do it
 *   - the governor (three3d/governor.ts): a phone that cannot keep up loses pixels first, then the pass
 *     goes light, then off; it climbs back when it can
 *   - contact shadows (three3d/contactShadows.ts, audit fix 1, Dec 2026): a soft patch under every person's
 *     feet, one instanced draw, every tier (faint while a live shadow map is on). `area.contact.add(car, …)`
 *     for a car or a kart; `contactShadows: false` for an area that draws its own
 *
 * An area that wants a different look says so: `own: { exposure: 1.12, reason: "casino: a neon room" }`.
 * Every area's choice is kept (areaLooks(), window.__look3d) so the own looks can be listed, and
 * scripts/look-guard.mjs fails on a scene file that sets its look without coming through here.
 *
 * Nothing is downloaded but the colour cube outdoors (one 30 KB picture, public/star/look, already the
 * garden's). three.js parts are imported here on demand, so nothing is added to a page's first load.
 */
import { TIER_PROFILES, quality3dTier, shadowSizeFor, type Quality3d, type TierProfile } from "../three3d/quality";
import { acquireRenderer, rememberGpu } from "../three3d/perf";
import { Governor, governedPixelRatio, sessionStartTier } from "../three3d/governor";
import { safeCompileAsync } from "../three3d/safeCompile";
import { gradeSlot } from "../style3d/real/toneGrade";
import { lookLut } from "../look/params";
import type { HGrade, HPost } from "../style3d/real/post";
import type { BakeSet, BakedLight } from "../look/bakedLight";
import { installContactShadows, type ContactShadowOptions, type ContactShadows } from "../three3d/contactShadows";
import { HOUSE_ENV, HOUSE_LUT_AMT, HOUSE_LUT_KEEP, HOUSE_SHADOWS, resolveLook, type Lighting, type OwnLook, type ResolvedLook } from "./baseline";

export interface AreaOptions {
  /** The area's name: the governor's memory, the frame meter, the list of looks. */
  area: string;
  lighting: Lighting;
  /** A deliberate difference from the house look. Needs a reason. */
  own?: OwnLook;
  /** A test page's forced tier (else Settings / Auto, lowered if this phone settled lower here before). */
  quality?: Quality3d;
  /** false: no shadow map in this area (blob shadows). Default: the tier's. */
  shadows?: boolean;
  /** A wide outdoor place: the bigger shadow map (the garden's 2048). */
  wide?: boolean;
  /** false: no studio-room reflections. */
  env?: boolean;
  /** false: the area puts no haze on (a room never has any). The area may still move near/far: `area.scene.fog`. */
  fog?: boolean;
  /** false: no governor (a still, a film). */
  govern?: boolean;
  /** An existing scene to light (else a new one). */
  scene?: any;
  /**
   * Bring your own drawing surface: a renderer the area made itself (the farewell and the ovation make their
   * own, so a 3D place under them keeps the shared one). The look is put on it the same way; `release` then
   * does nothing (the area disposes its own renderer) and `isOwner` is always true.
   */
  renderer?: any;
  /**
   * The set's baked light (lib/star/look/bakedLight.ts: corner shade, contact shadow and bounce from a bake made
   * in Blender), for a place that has one: "shop", "casino". Laid on every lit material, again as models load in.
   * The bounce follows the area's sun. Default: none.
   */
  bake?: BakeSet | null;
  /** Real antialias samples for the finishing pass (makeHPost): the casino asks for 4 on Medium too. Default: the tier's. */
  msaa?: number;
  /** The soft patch under every person (three3d/contactShadows.ts). false: none (the area draws its own). Default: on. */
  contactShadows?: false | ContactShadowOptions;
}

export interface Area3d {
  area: string;
  renderer: any;
  /** acquireRenderer's: call `release(scene)` last when the area closes. */
  release: (root?: any, keep?: Set<unknown>) => void;
  isOwner: () => boolean;
  tier: Quality3d;
  prof: TierProfile;
  scene: any;
  /** The numbers in force (the house look + this area's declared changes). */
  look: ResolvedLook;
  hemi: any;
  /** The one hard light. Place it for your world (`sun.position`, `sun.shadow.camera`); colour and strength are the look's. */
  sun: any;
  /** The soft patches under people's feet (null when the area said `contactShadows: false`). */
  contact: ContactShadows | null;
  /** Draw one frame through the house finishing pass. */
  render(scene: any, camera: any): void;
  /** The finishing pass's weight, for an area that runs its own governor (three3d/governThree.ts `onRung`). */
  setPass(mode: "full" | "lite" | "off"): void;
  /** Once per real-time frame, before render (not while filming / frame stepping). */
  frame(now: number, cap?: number): void;
  /** Build every shader for the picture the frames are really drawn into (behind the loading cover). */
  compile(scene: any, camera: any): Promise<void>;
  /** Frees the look's own things (pass, reflections, governor). Then call `release(scene)`. */
  dispose(): void;
}

export interface AreaLookNote { area: string; lighting: Lighting; tier: Quality3d; changed: string[]; reason: string | null }
const NOTES = new Map<string, AreaLookNote>();
/** Every area opened this session and what it changed from the house look. */
export function areaLooks(): AreaLookNote[] { return Array.from(NOTES.values()); }

export async function startArea3d(T: any, container: HTMLElement, o: AreaOptions): Promise<Area3d> {
  const look = resolveLook(o.lighting, o.own);
  const ownTier: Quality3d = o.quality ?? quality3dTier();
  const tier: Quality3d = o.govern === false ? ownTier : sessionStartTier(ownTier, o.area);
  const prof = TIER_PROFILES[tier];
  const [{ makeHPost }, { RoomEnvironment }, bakeMod]: any[] = await Promise.all([
    import("../style3d/real/post"),
    o.env === false ? Promise.resolve({}) : import("three/examples/jsm/environments/RoomEnvironment.js"),
    o.bake ? import("../look/bakedLight") : Promise.resolve(null),
  ]);

  const { renderer, release, isOwner } = o.renderer
    ? { renderer: o.renderer, release: () => {}, isOwner: () => true }
    : acquireRenderer(T, container, prof);
  rememberGpu(renderer);
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const basePR = Math.min(dpr, prof.maxPixelRatio);
  renderer.setPixelRatio(basePR);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = look.exposure;
  const shadows = prof.shadows && o.shadows !== false;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = o.scene ?? new T.Scene();
  scene.background = new T.Color(look.background);
  if (look.fog && o.fog !== false) scene.fog = new T.Fog(look.fog.color, look.fog.near, look.fog.far);
  let envTex: any = null;
  if (RoomEnvironment) {
    const pmrem = new T.PMREMGenerator(renderer);
    envTex = pmrem.fromScene(new RoomEnvironment(), HOUSE_ENV.blur).texture;
    pmrem.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = look.env;
  }

  const hemi = new T.HemisphereLight(look.hemi.sky, look.hemi.ground, look.hemi.intensity);
  const sun = new T.DirectionalLight(look.sun.color, look.sun.intensity);
  sun.position.set(look.sun.dir[0], look.sun.dir[1], look.sun.dir[2]).multiplyScalar(40);
  sun.castShadow = shadows;
  { const n = shadowSizeFor(prof, o.wide ? HOUSE_SHADOWS.mapSizeWide : HOUSE_SHADOWS.mapSize) || HOUSE_SHADOWS.mapSize; sun.shadow.mapSize.set(n, n); }
  sun.shadow.bias = HOUSE_SHADOWS.bias; sun.shadow.normalBias = HOUSE_SHADOWS.normalBias;
  scene.add(hemi, sun, sun.target);

  // ── the finishing pass: Look H's own (Low: off inside it, the grade in the tone map) ──
  const post: HPost = makeHPost(T, renderer, tier, o.msaa === undefined ? {} : { msaa: o.msaa });
  const grade: HGrade = {
    exposure: look.exposure, bloom: look.bloom, bloomThresh: look.bloomThresh, contrast: look.contrast, sat: look.sat,
    tint: look.tint, lift: look.lift, vignette: look.vignette, slot: gradeSlot("enhance", look.grade), lutKeep: HOUSE_LUT_KEEP,
  };
  let dead = false;
  // outdoors: the broadcast colour cube, as the garden and the street (Low has it inside its tone map already)
  if (look.grade !== "indoor" && tier !== "low") void lookLut(T, look.grade).then((t) => { if (!dead && t) { grade.lut = t; grade.lutAmt = HOUSE_LUT_AMT; } });

  // ── the governor: pixels first, then the pass light, then off (shadows off only on the last rung) ──
  let gov: Governor | null = null;
  if (o.govern !== false) {
    gov = new Governor({ start: tier, ceiling: ownTier, name: o.area, onChange: (r, _i, why) => {
      if (why === "start") return;
      renderer.setPixelRatio(governedPixelRatio(basePR, r, dpr));
      post.setMode(r.post);
      if (shadows) { const on = r.shadows !== "off"; if (sun.castShadow !== on) { sun.castShadow = on; renderer.shadowMap.enabled = on; renderer.shadowMap.needsUpdate = true; } }
    } });
  }

  // the set's baked light: patched now, its pictures arriving in the background (as style3d/real/enhance.ts)
  let baked: BakedLight | null = null, frames = 0;
  if (o.bake && bakeMod) {
    baked = bakeMod.bakedLightNow(T, o.bake, look.grade === "indoor" ? "indoor" : look.grade);
    if (baked) { baked.setLight(sun.color, sun.intensity); baked.apply(scene); }
  }

  const contact = o.contactShadows === false ? null : installContactShadows(T, scene, o.contactShadows ?? {});

  const note: AreaLookNote = { area: o.area, lighting: o.lighting, tier, changed: look.changed, reason: look.reason };
  NOTES.set(o.area, note);
  if (typeof window !== "undefined") (window as any).__look3d = note;

  return {
    area: o.area, renderer, release, isOwner, tier, prof, scene, look, hemi, sun, contact,
    render(sc, camera) {
      // things built or swapped in after the start (models load in) pick up the baked light too
      if (baked && (frames++ % 60) === 0) baked.apply(sc);
      post.render(sc, camera, grade);
    },
    setPass(mode) { post.setMode(mode); },
    frame(now, cap = prof.fpsCap) { gov?.frame(now, cap); },
    async compile(sc, camera) {
      if (baked) { baked.setLight(sun.color, sun.intensity); baked.apply(sc); } // everything built so far wears the bake before its shader is built
      const rt = post.sceneTarget();
      const prevT = renderer.getRenderTarget(), tm = renderer.toneMapping;
      if (rt) { renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt); }
      let job: Promise<unknown> = Promise.resolve();
      try { job = safeCompileAsync(renderer, sc, camera); } catch { /* built on first use */ }
      renderer.setRenderTarget(prevT); renderer.toneMapping = tm;
      await Promise.race([job.catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
    },
    dispose() {
      dead = true;
      gov?.dispose(); gov = null;
      baked?.dispose(); baked = null;
      contact?.dispose();
      post.dispose();
      envTex?.dispose(); envTex = null;
      if (typeof window !== "undefined" && (window as any).__look3d === note) delete (window as any).__look3d;
    },
  };
}
