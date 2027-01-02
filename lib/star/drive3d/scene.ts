/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE DRIVE, DRAWN (driving phase 1, 28 Nov 2026; docs/plans/DRIVING_PLAN.md). Test page only
 * (/star-drive3d-dev, RUL-UI-002): not in the career yet.
 *
 * Draws ./drive.ts: your street (brick semis, front hedges, lamp posts, parked cars), the
 * roundabout, the country lane (hedges, textured trees: garden3d/cardTrees.ts, never the blocky
 * ones), and the compound road at the end with its sign: the drive in fades out there and HANDS OVER to the
 * real training compound (phase 2: lib/star/world3d/testScene.ts opts.arrive, ./arrival.ts), which plays the
 * barrier, the bay shot and the door moment in the real car park. Your car is the cut-wheel copy
 * (tools/cars/cut_wheels.py, ./rig.ts): wheels spin with the distance, the fronts steer.
 *
 * Speed (S20 Low target: ≤37 draws, ≤35k triangles): the scenery is joined by material (one
 * draw each: road, verges, hedges, house walls, roofs, props, trees), your car is the light copy
 * on Low, no traffic on Low, a blob under the car, no shadow map below High, fog hides the far end.
 * One loop (renderer.setAnimationLoop); ?film: window.__frameStep (frameStep.ts) seeks the sim.
 */
import { installAssetVersions } from "../three3d/assetUrl";
import { TIER_PROFILES, quality3dTier, type Quality3d } from "../three3d/quality";
import { acquireRenderer, rememberGpu, loadGltfCached } from "../three3d/perf";
import { withMeshopt } from "../three3d/meshopt";
import { repaint } from "../three3d/repaint";
import { publishFrameStep } from "../frameStep";
import { transitionShowing } from "../loading/state";
import { blobCanvas } from "../shop3d/textures";
import { skyCanvas } from "../garden3d/textures";
import { grassTile } from "../cutscene/storyOutKit";
import { FLAG_METRES, flagTile } from "../garden3d/recPaint";
import { addCardTree, addCardBush, cardGeometry, cardMaterial, loadCardAtlas, newCardBin, placeCardsSince } from "../garden3d/cardTrees";
import { at, offsetAt, buildRoute, DRIVE_IN, LANE, ROAD_HALF, type Route } from "./route";
import { buildRoadNet, keepOn, leftLane, type RoadNet } from "./freeRoads";
import { startFreeCar, stepFreeCar, followInput, HANDLING, type FreeCar } from "./freeCar";
import { camView, startChase, stepChase, type ChaseCam } from "./driveCam";
import { roadSkin, lined, type RoadSkin } from "./roadSkin";
import { buildLamps, type LampAt } from "./lamps";
import type { BootsAt, JobBoots } from "./jobBoots";
import { buildSkyline, SKY } from "./skyline";
import { buildDriveFx } from "./driveFx";
import { mapPlaces, bayAt, siteModels, type MapPlace, type MapPlaceId, type PlacedInput } from "./mapPlaces";
import { MAP_PAD_M } from "./mapPaint";
import { buildWalkGround, layoutSolids, boxSolid, type Solid } from "./walkGround";
import { buildFoot, type Foot, type FootUi, type FootMark, type FootMode } from "./footScene";
import { newDrive, stepDrive, stepCallOnly, answerCall, answerEvent, chooseFork, skipDrive, cycleCam, liveCam, INTRO_S, STEP, type DriveSession, type DriveScript, type ForkChoice, type DriveCam } from "./drive";
import { DRIVE_CARS, carFile, type DriveCarId } from "./cars";
import { rigCar } from "./rig";
import { UPKEEP, upkeepStep, upkeepRand, dressStreets, lampPost, type PropBox, type ShopFront } from "./upkeep";
import type { SteerMode } from "./car";
import type { CallMemory } from "./calls";
import { createDriveSound, driveFrame } from "./sound";
import { CAMERA_AHEAD, CROSS_AHEAD, BREAKDOWN_AHEAD, FAN_CLEAR_S, type DriveEffect } from "./events";
import type { AreaTypeId } from "../neighbourhood/areaTypes";
import type { NeighbourhoodBuild } from "../neighbourhood/build";
import type { Layout, LegFrame, Zone } from "../neighbourhood/worldMap";

export interface DriveSceneOptions {
  car: DriveCarId;
  /** Force an event ("none" = no event; absent = the seeded one, ./events.ts). */
  event?: string;
  /** Your weekly wage (a speed camera's fine is a share of it). */
  wage?: number;
  leg: "in" | "back";
  quality?: Quality3d;
  mode: SteerMode;
  /** Force a call ("none" = no call; absent = the seeded one-in-three). */
  call?: string;
  seed?: number;
  /** A scripted thumb (the film). */
  script?: DriveScript;
  names: { mate: string; mate2: string; car: string; club: string };
  kit: { shirt: string; trim: string };
  /** A film page: the clock waits for window.__frameStep.seek. */
  film?: boolean;
  /** Without people (faster load for the speed test). */
  noPeople?: boolean;
  /** The drive's sound (./sound.ts; on unless a film page). Settings → Sound effects still rules. */
  sound?: boolean;
  /** The neighbourhood round the road (lib/star/neighbourhood: real English streets from OpenStreetMap). On unless false. */
  neighbourhood?: boolean;
  /** Which area type the map is cut from (by the club: neighbourhood/areaTypes.ts areaTypeFor). */
  area?: AreaTypeId;
  /** The map's layout seed (mirrors districts, moves the country one). Free driving: also the town's own main road (./route.ts townPieces). */
  mapSeed?: number;
  /**
   * TOWNS v2: how well kept the streets are (../neighbourhood/forCareer.ts upkeepLevel, 0..4; 2 = as the club is
   * listed). Drawn in four steps (./upkeep.ts). Absent: 2. */
  upkeep?: number;
  /**
   * FREE DRIVING (3 Dec 2026; ./freeRoads.ts, ./freeCar.ts, ./mapPlaces.ts): you steer, on every street of the map.
   * The scene is the drive IN's (pass leg "in"); no traffic and no roadside event; the call on the dash still rings.
   * Absent: the guided drive, exactly as before.
   */
  free?: {
    /** Where the car starts: a place's key on the map (your house, the compound … or any place you got out at). */
    start: MapPlaceId;
    /** More places for this drive's map (./mapPlaces.ts PlacedInput): a story's temporary place with its
     *  deadline, a place that is new (it rises on the full map), one whose mission is over (it sinks). */
    places?: PlacedInput[];
    /** Keys of places that are new since the map was last looked at (an unlock's place rising for the first time). */
    fresh?: string[];
    /** Unlock ids this career has (../life/unlocks.ts): the story places among them are put on the map. */
    unlocked?: string[];
    /** The place a story wants you at now. */
    wanted?: MapPlaceId | null;
    noCasino?: boolean;
    /** A destination set from the start (the route line is up at once). */
    dest?: MapPlaceId | null;
    /** A story with a deadline is waiting on you: no street moment may start (./streetMoments.ts). `wanted` counts too. */
    storyDeadline?: boolean;
    /** No walking, no bike, no street moments (the drive as it was on 2 Dec 2026). */
    noFoot?: boolean;
  };
  /** The screen was closed while this was still loading (3D places audit P1): checked after every wait, so a
   *  drive nobody will see stops building and gives the shared canvas back at once. */
  isDead?: () => boolean;
}

export interface DriveUi {
  phase: DriveSession["phase"];
  mph: number;
  cam: DriveCam;
  call: { caller: string; lines: string[]; yes: string; no: string; state: DriveSession["callState"]; answer: DriveSession["callAnswer"]; reply?: string; effect?: string; since: number } | null;
  fade: number;
  caption: string | null;
  /** The event's card (./events.ts), or null. */
  event: { id: string; kind: "choice" | "brake" | "notice"; icon: string; title: string; lines: string[]; yes?: string; no?: string; state: "open" | "done"; slowing: boolean; racing: boolean; helping: boolean; line?: string; effect?: string; flash: boolean } | null;
  fork: boolean;
  forkChoice: ForkChoice | null;
  blocked: boolean;
  lane: "left" | "right";
  t: number;
  /** Free driving: the bay you are stopped in, your destination and how far it is by road, the camera. */
  free?: { at: MapPlaceId | null; atName: string; atBuilt: boolean; atLine: string; /** the bay is a temporary place: its deadline, in words */ atBy?: string; dest: MapPlaceId | null; destName: string; /** your destination is a temporary place: how long is left */ destLeft?: string; distM: number; cam: FreeCam; noWay: boolean; /** out of the car (./footScene.ts): walking, the bike, the street moment */ foot?: FootUi };
}

export type FreeCam = "chase" | "cabin" | "wide";

/** What the mini-map and the full map draw (free driving): every road as a line, the places, the roundabout. */
export interface DriveMapData {
  lines: { pts: number[]; w: number; main: boolean; kind: string; reach?: boolean }[];
  bounds: [number, number, number, number];
  places: MapPlace[];
  island: { x: number; z: number; r: number };
  credit: string;
  /** The look of the map (./mapPaint.ts, ./map3d.ts): every building's outline (x, z pairs), parks and fields, trees. */
  bldg?: { ring: number[]; levels: number; tint: number }[];
  areas?: { kind: string; ring: number[] }[];
  trees?: number[];
  /** The phone's 3D quality: Low gets the flat map, not the 3D one. */
  tier?: Quality3d;
  /** How far a place is by road from where the car is now (m), or null: no way. */
  distTo?: (id: MapPlaceId) => number | null;
  /** TOWNS (3 Dec 2026): what you have seen of this town (lib/star/towns/fog.ts). Absent: no fog, all of it shown.
   *  Set by the screen (components/star/Drive3D.tsx), not by the scene. */
  fog?: import("../towns/fog").Fog;
}
export interface DrivePose { x: number; z: number; yaw: number; v: number; dest: MapPlaceId | null; /** the way there: x, z pairs from the car; changes when `routeN` does */ route: number[] | null; routeN: number; /** how you are getting about, and what else the mini-map marks (your parked car, the bike, a street moment) */ mode?: FootMode; marks?: FootMark[] }

export interface DriveCallbacks {
  onUi: (ui: DriveUi) => void;
  /** `handover`: the drive in ended on the compound road; the compound's own arrival (testScene opts.arrive) takes over. */
  /** `arrive` (free driving): the place you got out at. */
  onDone: (r: { skipped: boolean; fork: ForkChoice | null; memories: CallMemory[]; handover: boolean; effects: DriveEffect[]; arrive?: MapPlaceId }) => void;
  onMemory?: (m: CallMemory) => void;
  onContextLost?: () => void;
  /** Free driving: called after every frame the drive draws (the mini-map redraws from it: one loop, the drive's). */
  onFrame?: () => void;
}

export interface DriveController {
  hold: (on: boolean) => void;
  tap: (side: -1 | 1) => void;
  side: (v: number) => void;
  answer: (a: "yes" | "no") => void;
  /** The event's card (./events.ts): yes / no, or the camera's Slow down (yes). */
  event: (a: "yes" | "no") => void;
  fork: (c: ForkChoice) => void;
  skip: () => void;
  cam: () => void;
  /** Free driving: the pedals (+1 go, −1 brake then reverse) and the wheel (+1 left, −1 right). */
  drive: (go: number, turn: number) => void;
  /** Free driving: set (or clear) where you are going; the route line follows. */
  dest: (id: MapPlaceId | null) => void;
  /** Free driving: get out at the bay you are stopped in. */
  getOut: () => void;
  /** The boots mission (./job.ts, ./jobBoots.ts): on your garden wall, with you (in your hand, or on the car's roof), or not here. Where to stand to pick them up. */
  boots: (at: BootsAt) => { x: number; z: number };
  /** Free driving: the map (null on the guided drive), and where the car is now. */
  map: () => DriveMapData | null;
  pose: () => DrivePose | null;
  /** The full-screen 3D map (./map3d.ts) draws INSTEAD of the drive's picture while it is open: same renderer,
   *  same canvas, the drive's own loop (no second 3D context, no second loop). Null: the drive's picture again. */
  overlay: (draw: ((renderer: any, dt: number) => void) | null) => void;
  /** Free driving: out of the car (./footScene.ts). Null on the guided drive. */
  foot: Foot | null;
  stats: () => { calls: number; triangles: number; tier: Quality3d; fps: number };
  dispose: () => void;
}

/** Your garden gate along your street (your house is the first on the left); the car waits 6 m before it. */
const GATE_S = 6;
/** On foot or on the bike: this near a place's bay counts as being at it (the car's own circle is 4.2 m). */
const FOOT_BAY_R = 7.5;

export async function startDrive(container: HTMLElement, cb: DriveCallbacks, opts: DriveSceneOptions): Promise<DriveController> {
  const own: { release?: (root?: any) => void; root?: any } = {};
  try { return await build(container, cb, opts, own); } catch (e) {
    if (own.release) { try { own.release(own.root); } catch { /* gone */ } }
    throw e;
  }
}

async function build(container: HTMLElement, cb: DriveCallbacks, opts: DriveSceneOptions, own: { release?: (root?: any) => void; root?: any }): Promise<DriveController> {
  const tier: Quality3d = opts.quality ?? quality3dTier();
  const prof = TIER_PROFILES[tier];
  const dead = () => { if (opts.isDead?.()) throw new Error("drive: closed while loading"); };
  const THREE: any = await import("three");
  await installAssetVersions();
  dead();
  const { GLTFLoader }: any = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const BGU: any = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  const merge = (gs: any[]) => BGU.mergeGeometries(gs, false);
  // your street, made of what the garden is made of (./street.ts), and its light
  const { buildStreet, CAR_AT, frontAt, HALF_DEEP, HOUSE_OFF, STREET_LIGHT } = await import("./street");
  dead();

  const { renderer, release, isOwner } = acquireRenderer(THREE, container, prof);
  own.release = release;
  rememberGpu(renderer);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = STREET_LIGHT.exposure;
  const realShadow = tier === "high";
  renderer.shadowMap.enabled = realShadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let disposed = false;
  const onLost = (e: Event) => { e.preventDefault(); if (!disposed) cb.onContextLost?.(); };
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  const scene = new THREE.Scene();
  own.root = scene;
  const FOG = { low: 68, medium: 85, high: 120 }[tier];
  const SKY_LOW = new THREE.Color(opts.free ? SKY.haze : "#cfe0ea");
  scene.fog = new THREE.Fog(SKY_LOW, FOG * (opts.free ? 0.6 : 0.55), FOG);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, FOG + 30);
  // the sky: a gradient behind everything (one full-screen draw), the fog's colour at the bottom
  // free driving: a skyline ring at the end of every street, in the fog's own colour (./skyline.ts): the same one draw
  const skyline = opts.free ? buildSkyline(THREE, { radius: FOG + 18, seed: opts.mapSeed ?? 1, haze: SKY.haze }) : null;
  const skyT = skyline ? new THREE.Color(skyline.top) : new THREE.CanvasTexture(skyCanvas("#6f9fd0", "#a9c8e2", "#cfe0ea"));
  if (skyline) scene.add(skyline.mesh); else skyT.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyT;
  // car paint reads on a little reflected sky
  if (tier !== "low") {
    const { RoomEnvironment }: any = await import("three/examples/jsm/environments/RoomEnvironment.js");
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = STREET_LIGHT.env;
  }
  // (Low: only your own car gets it, below: without it the paint is flat)
  let lowSky: any = null;
  if (tier === "low") { const { RoomEnvironment }: any = await import("three/examples/jsm/environments/RoomEnvironment.js"); const pm = new THREE.PMREMGenerator(renderer); lowSky = pm.fromScene(new RoomEnvironment(), 0.04).texture; }
  // late sun: warm and low, cool sky fill
  const hemi = new THREE.HemisphereLight(STREET_LIGHT.hemi[0], STREET_LIGHT.hemi[1], STREET_LIGHT.hemi[2] + (tier === "low" ? 0.3 : 0));
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(STREET_LIGHT.sun, STREET_LIGHT.sunI);
  const sunAt = STREET_LIGHT.dir.map((q) => q * 74) as [number, number, number];
  sun.position.set(...sunAt);
  scene.add(sun, sun.target);
  if (realShadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 140;
    sun.shadow.bias = -0.0004;
  }

  const S = newDrive({
    leg: opts.leg, tier, seed: opts.seed ?? 7, mode: opts.mode, spec: { wheelR: 0.42, wheelbase: 2.6 },
    call: opts.call, names: { mate: opts.names.mate, car: opts.names.car, club: opts.names.club },
    handover: opts.leg === "in", event: opts.event, carId: opts.car, wage: opts.wage,
    // free driving in a town: the town's own main road (towns v2); the guided drive keeps the one fixed road
    town: opts.free && opts.mapSeed != null ? opts.mapSeed : undefined,
  });
  S.script = opts.script;
  const R: Route = S.route;
  const FREE = opts.free ?? null;
  // TOWNS v2: how well kept the streets are (./upkeep.ts), in four steps
  const UPS = upkeepStep(opts.upkeep);
  const LOOK = UPKEEP[UPS];
  if (FREE) { S.traffic = []; S.event = null; S.eventS = -1; S.eventState = "over"; S.phase = "drive"; }

  // ── the neighbourhood (lib/star/neighbourhood): the world map along the road. Always laid along the drive IN,
  // moved into this leg's frame, so the way home passes the very same houses ──
  // (nbR: the road IN, which the map is laid along; on the way home nbF turns it all round into this leg's own frame)
  let nbL: Layout | null = null, nbF: LegFrame | null = null, nbR: Route = R;
  let nbMod: typeof import("../neighbourhood/build") | null = null;
  if (opts.neighbourhood !== false) {
    try {
      nbMod = await import("../neighbourhood/build");
      const wm = await import("../neighbourhood/worldMap");
      const Rin = opts.leg === "in" ? R : buildRoute(DRIVE_IN);
      const area = opts.area ?? "city-suburb";
      const chunks = await nbMod.fetchAreaChunks(area);
      dead();
      nbL = nbMod.layoutFor(Rin, area, chunks, tier, opts.mapSeed ?? 1);
      nbR = Rin; nbF = opts.leg === "in" ? null : wm.legFrame(Rin, Rin.gateS);
    } catch (e) { if (opts.isDead?.()) throw e; console.warn("neighbourhood: left out", e); nbL = null; }
  }
  // ── free driving: the street network (the drive's road + the map's streets), the places and their bays ──
  let net: RoadNet | null = null, places: MapPlace[] = [];
  const mouths = new Map<string, number[]>();
  if (FREE || nbL) {
    const lines = buildRoadNet(nbR, nbL ? (["home", "centre", "country"] as Zone[]).flatMap((z) => nbL!.zones[z].roads) : []);
    if (FREE) net = lines;
    if (FREE && net) places = mapPlaces(R, net, { shops: nbL?.map.places.filter((p) => p.id === "shop" || p.id === "barber"), unlocked: FREE.unlocked, wanted: FREE.wanted, extra: FREE.places, fresh: FREE.fresh, seed: opts.mapSeed ?? 1, noCasino: FREE.noCasino, kit: opts.kit });
    // where a side street meets the drive's road: no hedge and no kerb across its mouth
    for (const l of lines.lines) if (!l.main) for (let i = 0; i + 3 < l.pts.length; i += 2) {
      const n = Math.max(1, Math.ceil(Math.hypot(l.pts[i + 2] - l.pts[i], l.pts[i + 3] - l.pts[i + 1]) / 1.5));
      for (let k = 0; k <= n; k++) { const x = l.pts[i] + (l.pts[i + 2] - l.pts[i]) * k / n, z = l.pts[i + 1] + (l.pts[i + 3] - l.pts[i + 1]) * k / n; const key = `${Math.floor(x / 8)},${Math.floor(z / 8)}`; let a = mouths.get(key); if (!a) { a = []; mouths.set(key, a); } a.push(x, z, l.w / 2); }
    }
  }
  const mouthNear = (x: number, z: number, r: number) => {
    if (!mouths.size) return false;
    if (nbF) [x, z] = nbF.toIn(x, z);
    const gx = Math.floor(x / 8), gz = Math.floor(z / 8);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = mouths.get(`${gx + a},${gz + b}`); if (!l) continue; for (let i = 0; i < l.length; i += 3) if (Math.hypot(l[i] - x, l[i + 1] - z) < r + l[i + 2]) return true; }
    return false;
  };
  /** A strip of the road's side from a to b, in 3 m pieces, leaving out the pieces across a side street's mouth (free driving). */
  const openPieces = (a: number, b: number, off: number, make: (s0: number, s1: number) => void) => {
    if (!mouths.size) { make(a, b); return; }
    let from = -1;
    for (let s = a; s < b - 1e-6; s += 3) {
      const e = Math.min(b, s + 3), p = offsetAt(R, (s + e) / 2, off);
      if (mouthNear(p.x, p.z, 1.2)) { if (from >= 0) { make(from, s); from = -1; } } else if (from < 0) from = s;
    }
    if (from >= 0) make(from, b);
  };
  const nbZone = (s: number): Zone | null => (nbL ? nbL.zoneAt(nbF ? nbF.sToIn(s) : s) : null);
  const nbRoad = (x: number, z: number, r: number) => { if (!nbL) return false; const [ix, iz] = nbF ? nbF.toIn(x, z) : [x, z]; return nbL.roadNear(ix, iz, r); };

  const tex = (cv: HTMLCanvasElement, rep?: [number, number]) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, prof.anisotropy ?? 4);
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  };

  // the ground, the road and the pavement fill most of the picture and none of them shines: the plain light model, a
  // good deal cheaper a pixel (High keeps the wet shine on its road). What the sky adds in the shade is added here.
  const dull = (m: any) => { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh: any, r: any) => { was?.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.2, 0.17, 0.18);"); }; m.customProgramCacheKey = () => `${key}-dull`; return m; };
  // ── bounds of the route (the ground) ──
  let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
  for (const p of R.pts) { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mnz = Math.min(mnz, p.z); mxz = Math.max(mxz, p.z); }
  const PAD = FREE ? 200 : 90;
  {
    const w = mxx - mnx + PAD * 2, d = mxz - mnz + PAD * 2;
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate((mnx + mxx) / 2, -0.02, (mnz + mxz) / 2);
    const m = new THREE.MeshLambertMaterial({ map: tex(grassTile(3, STREET_LIGHT.grass.base, { sat: STREET_LIGHT.grass.sat, light: STREET_LIGHT.grass.light }), [w / 2.4, d / 2.4]), color: "#f4f6e4" }); dull(m);
    // under the neighbourhood's greens and fields (they sit between it and the road)
    if (nbL) { m.polygonOffset = true; m.polygonOffsetFactor = 4; m.polygonOffsetUnits = 4; }
    const me = new THREE.Mesh(g, m); me.receiveShadow = realShadow; me.renderOrder = 40; /* after what stands on it: grass under a road or a house is never painted */ scene.add(me);
  }

  // ── the road: one ribbon (asphalt with lines), the roundabout ring, the arms ──
  const roadCv = asphaltCanvas();
  const roadT = tex(roadCv); roadT.wrapT = THREE.RepeatWrapping;
  const roadM: any = tier === "high" ? new THREE.MeshStandardMaterial({ map: roadT, roughness: 0.92, color: LOOK.roadTint }) : new THREE.MeshLambertMaterial({ map: roadT, color: LOOK.roadTint });
  // the house look's world-space grime over the tarmac and the pavements: heavy on a run-down street, light on a smart one
  const houseMats = await import("../houseLook/materials").catch(() => null);
  dead();
  roadM.color.multiply(new THREE.Color(0.9, 0.98, 1.14)); // cool tarmac under a warm sun
  // (Low: the street's own sheet carries its dirt; two more pictures read at every point of the road were too dear)
  if (tier !== "low") houseMats?.withGrime(THREE, roadM, { k: LOOK.roadGrime, wet: 0.5 }, tier === "high"); if (tier !== "high") dull(roadM);
  const roadGs: any[] = [];
  // the roundabout and the car park are plain asphalt (u from the clean column); streets and lanes have lines
  // the drive in: the road runs straight on past the compound's way in (the drive hands over before it)
  const roadEnd = opts.leg === "in" ? R.gateS : R.length;
  roadGs.push(ribbon(THREE, R, 0, roadEnd, -ROAD_HALF, ROAD_HALF, 0.0, (k) => (k === "roundabout" || k === "park" ? [0.15, 0.46] : [0, 1])));
  if (opts.leg === "in") {
    // straight on past the compound's way in, with its lines (a short road of its own, from the gate)
    const e = at(R, R.gateS);
    const on = buildRoute([{ kind: "approach", len: 80, speed: 13 }], 1, { x: e.x, z: e.z, h: e.h });
    roadGs.push(ribbon(THREE, on, 0, on.length, -ROAD_HALF, ROAD_HALF, 0.0, () => [0, 1]));
  }
  // free driving: every street of the town in the same tarmac, lines and all, in this same draw (./roadSkin.ts)
  let skin: RoadSkin | null = null;
  const triGeo = (o: { pos: number[]; nrm: number[]; uv?: number[] }) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(o.nrm, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv ?? new Array((o.pos.length / 3) * 2).fill(0), 2)); return g; };
  const townRoads = nbL ? (["home", "centre", "country"] as Zone[]).flatMap((z) => nbL!.zones[z].roads) : [];
  if (townRoads.length) {
    skin = roadSkin(nbR, townRoads);
    if (nbF) for (let i = 0; i < skin.pos.length; i += 3) [skin.pos[i], skin.pos[i + 2]] = nbF.toLeg(skin.pos[i], skin.pos[i + 2]);
    if (skin.pos.length) roadGs.push(triGeo(skin));
    if (!skin.behind && !nbF) {
      // the few metres between the start of your street and the town's road behind it (it was a strip of grass)
      const e = at(R, 0), b = 5.5;
      roadGs.push(ribbon(THREE, buildRoute([{ kind: "approach", len: b + 0.2, speed: 13 }], 1, { x: e.x - Math.sin(e.h) * b, z: e.z - Math.cos(e.h) * b, h: e.h }), 0, b, -ROAD_HALF, ROAD_HALF, -0.002, () => [0, 1]));
    }
  }
  {
    const I = R.island;
    const ring = new THREE.RingGeometry(I.r, I.ringOuter, 48, 1); ring.rotateX(-Math.PI / 2); ring.translate(I.x, 0.004, I.z);
    // the road's own tarmac round the ring (between the edge line and the dashes), not a flat grey
    { const P = ring.getAttribute("position"), U = ring.getAttribute("uv"); for (let i = 0; i < P.count; i++) { const dx = P.getX(i) - I.x, dz = P.getZ(i) - I.z, r = Math.hypot(dx, dz), a = Math.floor(i % 49) / 48; U.setXY(i, 0.15 + 0.31 * Math.max(0, Math.min(1, (r - I.r) / (I.ringOuter - I.r))), a * Math.round((Math.PI * 2 * I.ringOuter) / 8)); } }
    roadGs.push(ring);
    // the other two arms (left and right), so it reads as a real junction
    for (const h of R.arms) {
      const arm = new THREE.PlaneGeometry(ROAD_HALF * 2, 40); arm.rotateX(-Math.PI / 2);
      arm.translate(0, 0.003, I.ringOuter + 18); arm.rotateY(h); arm.translate(I.x, 0, I.z);
      { const U = arm.getAttribute("uv"); for (let i = 0; i < U.count; i++) U.setXY(i, 0.15 + 0.31 * U.getX(i), U.getY(i) * 5); }
      roadGs.push(arm);
    }
  }
  const roadMesh = new THREE.Mesh(merge(roadGs.map((g) => g.index ? g.toNonIndexed() : g)), roadM);
  roadMesh.receiveShadow = realShadow; roadMesh.renderOrder = 30; // (after the houses and the car, before the grass)
  scene.add(roadMesh);

  // ── pavements and kerbs (street), verges (lane): one draw ──
  // the garden's own York stone (garden3d/recPaint.ts), laid along the street, lit up to what the sun makes of it there
  const flags = flagTile(tier === "low" ? 512 : 1024), flagT = new THREE.DataTexture(flags.data, flags.w, flags.h, THREE.RGBAFormat);
  flagT.colorSpace = THREE.SRGBColorSpace; flagT.wrapS = flagT.wrapT = THREE.RepeatWrapping; flagT.magFilter = THREE.LinearFilter; flagT.minFilter = THREE.LinearMipmapLinearFilter; flagT.generateMipmaps = true; flagT.anisotropy = Math.min(8, prof.anisotropy ?? 4); flagT.needsUpdate = true;
  const paveM = new THREE.MeshLambertMaterial({ map: flagT, color: LOOK.paveTint }); paveM.color.multiply(new THREE.Color(2.34, 2.04, 2.2)); // the garden's stone is warm and a little pink
  /** The stone's own size, whatever it lies on: along the street on a ribbon, on the map's grid elsewhere. */
  const laid = (g: any, ribbonW = 0) => { const P = g.getAttribute("position"), a: number[] = [], U = ribbonW ? g.getAttribute("uv") : null; for (let i = 0; i < P.count; i++) a.push(...(U ? [(U.getX(i) * ribbonW) / FLAG_METRES, (U.getY(i) * 8) / FLAG_METRES] : [P.getX(i) / FLAG_METRES, P.getZ(i) / FLAG_METRES])); g.setAttribute("uv", new THREE.Float32BufferAttribute(a, 2)); return g; };
  if (tier !== "low") houseMats?.withGrime(THREE, paveM, { k: LOOK.paveGrime, wet: 0.35 }, false); dull(paveM);
  const paveGs: any[] = [];
  for (const [a, b] of spans(R, (k) => k === "street")) {
    openPieces(a, b, ROAD_HALF + 1.1, (s0, s1) => paveGs.push(laid(ribbon(THREE, R, s0, s1, ROAD_HALF, ROAD_HALF + 2.2, 0.12), 2.2)));
    openPieces(a, b, -ROAD_HALF - 1.1, (s0, s1) => paveGs.push(laid(ribbon(THREE, R, s0, s1, -ROAD_HALF - 2.2, -ROAD_HALF, 0.12), 2.2)));
  }
  {
    // the roundabout island: a raised kerb ring (the grass on it is the meadow)
    const I = R.island;
    const kerb = new THREE.RingGeometry(I.r - 0.4, I.r, 48, 1); kerb.rotateX(-Math.PI / 2); kerb.translate(I.x, 0.14, I.z);
    paveGs.push(laid(kerb));
    if (tier === "low" || !LOOK.kerbs) { // no kerb stones: the pavement's own edge, or you see the grass under it
      const pos: number[] = [], nrm: number[] = [];
      for (const [a, b] of spans(R, (k) => k === "street")) for (const side of [1, -1]) openPieces(a, b, side * (ROAD_HALF + 1.1), (s0, s1) => { for (let s = s0; s < s1 - 0.01; s += 6) { const e = Math.min(s1, s + 6), A = offsetAt(R, s, side * ROAD_HALF), B = offsetAt(R, e, side * ROAD_HALF), n = [-Math.cos(A.h) * side, 0, Math.sin(A.h) * side], q = side > 0 ? [B, A] : [A, B]; pos.push(q[1].x, 0, q[1].z, q[0].x, 0, q[0].z, q[0].x, 0.12, q[0].z, q[1].x, 0, q[1].z, q[0].x, 0.12, q[0].z, q[1].x, 0.12, q[1].z); for (let k = 0; k < 6; k++) nrm.push(...n); } });
      if (pos.length) paveGs.push(laid(triGeo({ pos, nrm })));
    }
  }

  // ── props in plain colours (lamp posts, walls, fences, the gate, the signpost): one draw, vertex colours ──
  const propBox: PropBox = (w, h, d, x, y, z, ry, col, tilt) => { street.paint.add(new THREE.BoxGeometry(w, h, d), col, { at: [x, y, z], rot: [tilt?.x ?? 0, ry, tilt?.z ?? 0] }); };

  // ── houses (your street): six sorts of front, their gardens, the shop on the corner (./street.ts) ──
  /** x, z, turn of each: the map draws them too */
  const mapHouses: number[] = [];
  const hedgeGs: any[] = [];
  const streetSpans = spans(R, (k) => k === "street");
  const lampRnd = upkeepRand((opts.mapSeed ?? 1) * 17 + UPS);
  /** Free driving, on foot: every thing you cannot walk through (./walkGround.ts), and your street's pavements. */
  const solids: Solid[] = [];
  const pavements: [number, number][][] = [];
  if (FREE) for (const [a, b] of streetSpans) for (const side of [1, -1]) { const line: [number, number][] = []; for (let s = a + 2; s < b - 2; s += 3) { const q = offsetAt(R, s, side * (ROAD_HALF + 1.25)); line.push([q.x, q.z]); } pavements.push(line); }
  const lots: import("./street").Lot[] = [], lamps: [number, number][] = [], lampAt: (() => void)[] = [], posts: LampAt[] = [];
  /** A neighbour's car stands on these drives, nose to the house: along the street, side. */
  const drives: [number, number][] = opts.leg === "in" ? [[18.5, -1], [43.5, 1], [68.5, -1]].slice(0, tier === "low" ? 1 : 3) as [number, number][] : [];
  for (const [a, b] of streetSpans) {
    for (let s = a + 6; s < b - 5; s += 12.5) {
      const li = Math.round((s - 6) / 12.5);
      for (const side of [1, -1]) {
        // your house is the first on the left (s 6): its garden gate is in the gap of its hedge
        const set = HOUSE_OFF;
        const p = offsetAt(R, s, side * set);
        const ry = p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
        // a side road of the map comes in here: no house, no hedge (never your own, at the gate)
        if (nbL && !(side > 0 && Math.abs(s - GATE_S) < 3) && (nbRoad(p.x, p.z, 4.5) || nbRoad(offsetAt(R, s, side * (ROAD_HALF + 2.6)).x, offsetAt(R, s, side * (ROAD_HALF + 2.6)).z, 2.5))) continue;
        lots.push({ i: li, s, side, x: p.x, z: p.z, ry, mine: opts.leg === "in" && li === 0 && side > 0, car: drives.some(([q, w]) => w === side && Math.abs(q - s) < 3), kind: frontAt(li, side, { mine: opts.leg === "in" && li === 0 && side > 0, car: drives.some(([q, w]) => w === side && Math.abs(q - s) < 3), shop: li === 2 && side < 0 }) });
        mapHouses.push(p.x, p.z, ry);
        // a lamp post every other house, on the kerb
        if (Math.round(s / 12.5) % 2 === 0 && !nbRoad(offsetAt(R, s + 6, side * (ROAD_HALF + 0.5)).x, offsetAt(R, s + 6, side * (ROAD_HALF + 0.5)).z, 1.5)) {
          const lp = offsetAt(R, s + 6, side * (ROAD_HALF + 0.5));
          solids.push({ k: "circle", x: lp.x, z: lp.z, r: 0.1 });
          const arm = offsetAt(R, s + 6, side * (ROAD_HALF + 0.05));
          // as well kept as the street (./upkeep.ts): rusty, dark or leaning on a run-down one, new heritage posts on a smart one
          lamps.push([s + 6, side * (ROAD_HALF + 0.5)]);
          // a plain post goes in with the town's (./lamps.ts); an old lantern or a leaning one is built here
          lampAt.push(() => { const bits: Parameters<PropBox>[] = []; lampPost((...a) => { bits.push(a); }, UPS, lampRnd, lp, arm, side); if (UPS < 3 && bits.length > 1) posts.push({ x: lp.x, z: lp.z, ax: arm.x - lp.x, az: arm.z - lp.z }); else for (const a of bits) propBox(...a); });
        }
      }
    }
  }
  const street = buildStreet(THREE, { R, lots, lamps, from: streetSpans[0]?.[0] ?? 0, to: streetSpans[streetSpans.length - 1]?.[1] ?? 1, seed: opts.mapSeed ?? 1, step: UPS, low: tier === "low", aniso: Math.min(8, prof.anisotropy ?? 4), kit: opts.kit, boarded: LOOK.boarded, toLet: LOOK.toLet, mouth: (x, z, r) => mouthNear(x, z, r) || nbRoad(x, z, r * 0.6) });
  solids.push(...street.solids);
  /** Nothing of the town stands here (a tree may). */
  let townOpen: (x: number, z: number) => boolean = () => true;
  if (skin && nbL && opts.leg === "in") for (const o of lots.filter((l) => l.i < 2)) {
    // a fence behind the first houses and a tree over it, so a gap between two of them shows a garden, not a field
    const deep = HALF_DEEP + 8.5, c = Math.cos(o.ry), sn = Math.sin(o.ry), at2 = (x: number, z: number): [number, number] => [o.x + c * x + sn * z, o.z - sn * x + c * z], [fx, fz] = at2(0, -deep); if (nbRoad(fx, fz, 3)) continue;
    street.paint.add(new THREE.BoxGeometry(12.5, 1.75, 0.08), "#8a6a48", { at: [fx, 0.87, fz], rot: [0, o.ry, 0] });
    const [ex, ez] = at2(6.25, -deep / 2 - 2); street.paint.add(new THREE.BoxGeometry(0.08, 1.75, 8.6), "#7d5f40", { at: [ex, 0.87, ez], rot: [0, o.ry, 0] });
    const [tx, tz] = at2(o.i % 2 ? 3.5 : -4, -deep + 2.4); if (tier !== "low" || o.i % 2) street.trees.push(tx, tz, 7 + (o.i % 3) * 1.2);
  }
  // ── every OTHER street of the town in the same look (./townPlan.ts where, ./town.ts how) ──
  let town: import("./town").Town | null = null, plan: import("./townPlan").TownPlan | null = null;
  if (skin && nbL) {
    const [TP, TW] = await Promise.all([import("./townPlan"), import("./town")]); dead();
    const zones = (["home", "centre", "country"] as Zone[]).map((zone) => ({ zone, Z: nbL!.zones[zone] }));
    const fronts = TP.frontages(nbR, zones.map(({ zone, Z }) => ({ zone, roads: Z.roads })), (s) => nbL!.zoneAt(s), skin.behind, skin.runs);
    const taken = lots.map((l) => { let [x, z] = TP.inBox(l, 0, -0.4); if (nbF) [x, z] = nbF.toIn(x, z); return { x, z, ry: l.ry - (nbF?.rotY ?? 0), hx: 6.2, hz: HALF_DEEP + 4.2 }; });
    const P = plan = TP.planTown({ R: nbR, roads: fronts, ways: townRoads.filter((r) => !lined(r)).map((r) => ({ pts: r.pts, half: r.w / 2, foot: r.kind === "path" })), bldg: zones.flatMap(({ zone, Z }) => Z.bldg.map((b) => ({ zone, b }))), taken, clear: places.map((p) => [p.x, p.z, 4.6]) });
    // the map's plain houses, its flat pavements and its flat greens make room; its trees and fences where nothing stands now
    const boxes = [...P.lots.map((l) => ({ x: l.x, z: l.z, ry: l.ry, hx: 6.4, hz: HALF_DEEP + (l.garden ? 4.4 : 1) })), ...P.halls], paved = fronts.filter((f) => f.pave > 0);
    const open = (x: number, z: number, r: number) => boxes.every((b) => Math.hypot(b.x - x, b.z - z) > 26 || !TP.overlap(b, { x, z, ry: b.ry, hx: r, hz: r }, 0)) && paved.every((f) => TP.offLine(f.pts, x, z) > f.half + f.pave + r * 0.5);
    for (const { Z } of zones) {
      Z.bldg = []; Z.pave = []; Z.areas = Z.areas.filter((a) => a.kind === "parking");
      Z.trees = Z.trees.filter((t) => open(t.x, t.z, 1.2)); Z.barriers = Z.barriers.filter((b) => { for (let i = 0; i < b.pts.length; i += 2) if (!open(b.pts[i], b.pts[i + 1], 0.4)) return false; return true; });
    }
    // no lamp post stands where a street now opens out into another
    for (const { Z } of zones) Z.lamps = Z.lamps.filter((l) => !fronts.some((f) => f.rows?.some((q) => Math.hypot(q.x - l.x, q.z - l.z) < q.half - 0.05)) && Math.hypot(l.x - nbR.island.x, l.z - nbR.island.z) > nbR.island.ringOuter);
    townOpen = (x0, z0) => { const [x, z] = nbF ? nbF.toIn(x0, z0) : [x0, z0]; return boxes.every((b) => Math.hypot(b.x - x, b.z - z) > 8.5); };
    if (!nbF) for (const l of P.lots) mapHouses.push(l.x, l.z, l.ry);
    const kerbLamps = zones.flatMap(({ Z }) => Z.lamps.map((l) => [l.x, l.z] as [number, number]));
    // long grass at the foot of the lane's hedges
    const verges: [number, number, number][] = [];
    for (const [a, b] of spans(nbR, (k) => k === "lane" || k === "link" || k === "approach")) for (let s = a + 4; s < b - 4; s += 8) if (nbL!.zoneAt(s) !== "centre") for (const side of [1, -1]) { const p = offsetAt(nbR, s, side * (ROAD_HALF + 0.62)); if (!nbL!.roadNear(p.x, p.z, 4) && Math.hypot(p.x - nbR.island.x, p.z - nbR.island.z) > nbR.island.ringOuter + 4) verges.push([p.x, p.z, p.h + Math.PI / 2]); }
    town = TW.buildTown(THREE, { R: nbR, turn: nbF ? { ry: nbF.rotY, x: nbF.x, z: nbF.z } : null, plan: P, roads: fronts, seed: opts.mapSeed ?? 1, step: UPS, low: tier === "low", aniso: Math.min(8, prof.anisotropy ?? 4), boarded: LOOK.boarded, toLet: LOOK.toLet, paveM, flagMetres: FLAG_METRES, reach: FOG + 8, tex, paths: townRoads.filter((r) => !lined(r) && r.kind !== "service" && r.kind !== "track"), lamps: kerbLamps, mouth: (x, z, r) => nbRoad(x, z, r), verges });
    solids.push(...town.solids);
  }
  lampAt.forEach((f) => f());
  if (street.paving.pos.length) paveGs.push(laid(triGeo({ pos: street.paving.pos, nrm: street.paving.nrm })));
  { const pm = new THREE.Mesh(merge(paveGs.map((g) => (g.index ? g.toNonIndexed() : g))), paveM); pm.renderOrder = 20; scene.add(pm); }
  // YOUR garden gate (the drive starts here; your car waits a few metres back): a white gate, swung open
  if (opts.leg === "in") {
    const g = offsetAt(R, GATE_S, ROAD_HALF + 2.2 + 0.4);
    propBox(1.3, 1.0, 0.07, g.x - Math.sin(g.h) * 0.2, 0.5, g.z - Math.cos(g.h) * 0.2, g.h + Math.PI / 2 + 0.9, "#f4f2ec");
    propBox(0.14, 1.25, 0.14, g.x + Math.sin(g.h) * 0.75, 0.62, g.z + Math.cos(g.h) * 0.75, g.h, "#f4f2ec");
    propBox(0.14, 1.25, 0.14, g.x - Math.sin(g.h) * 0.75, 0.62, g.z - Math.cos(g.h) * 0.75, g.h, "#f4f2ec");
  }
  // the lane: hedges both sides with field gates now and then; a farm track where the slow car turns off
  const laneSpans = spans(R, (k) => k === "lane" || k === "link" || k === "approach");
  for (const [a, b] of laneSpans) {
    for (const side of [1, -1]) {
      let s = a;
      while (s < b) {
        const e = Math.min(b, s + 22 + ((s * 13) % 9));
        // the high street has pavements and shopfronts, not hedges
        if (nbZone(s) !== "centre" && nbZone(e) !== "centre") openPieces(s, e, side * (ROAD_HALF + 1.4), (s0, s1) => { hedgeGs.push(hedgeRibbon(THREE, R, s0, s1, side * (ROAD_HALF + 1.4), LOOK.laneHedge, 1.1 + (UPS === 0 ? 0.3 : 0))); if (FREE) for (let q = s0; q < s1 - 1e-6; q += 3) { const A = offsetAt(R, q, side * (ROAD_HALF + 1.4)), B = offsetAt(R, Math.min(s1, q + 3), side * (ROAD_HALF + 1.4)); solids.push({ k: "seg", ax: A.x, az: A.z, bx: B.x, bz: B.z, half: 0.55 }); } });
        s = e + 4;
      }
    }
  }
  for (const g of hedgeGs) street.leaves(g, LOOK.hedgeTint);

  // ── how well kept the streets are (./upkeep.ts): the road's holes and patches, kerbs, litter, street furniture,
  //    boarded or painted fronts, the shops' awnings. Marks and kerb stones in the house look's ground kit (one or
  //    two draws), the rest in the props' one draw ──
  const upBushes: number[] = [], upTrees: number[] = [];
  {
    let kit: import("../houseLook/ground").GroundKit | null = null;
    try {
      const [{ houseGround }, mats] = await Promise.all([import("../houseLook/ground"), houseMats ? houseMats.loadHouseMaterials(THREE, { area: "drive", tier, anisotropy: prof.anisotropy ?? 4 }) : Promise.resolve(null)]);
      dead();
      if (mats) kit = houseGround(THREE, scene, { area: "drive", tier, mats, seed: opts.mapSeed ?? 1 });
    } catch (e) { if (opts.isDead?.()) throw e; console.warn("drive: upkeep ground left out", e); }
    // the high street's shop fronts (the map's buildings that face the drive's road in the town centre)
    const shops: ShopFront[] = [];
    if (nbL && !nbF) {
      const centre = R.pts.filter((p, i) => i % 2 === 0 && nbL!.zoneAt(p.s) === "centre");
      for (const b of nbL.zones.centre.bldg) {
        if (!b.near || b.ring.length < 6 || shops.length >= 28) continue;
        let best = Infinity, bi = -1, bp: (typeof centre)[number] | null = null;
        const n = b.ring.length / 2;
        for (let k = 0; k < n; k++) {
          const ax = b.ring[k * 2], az = b.ring[k * 2 + 1], bx = b.ring[((k + 1) % n) * 2], bz = b.ring[((k + 1) % n) * 2 + 1];
          if (Math.hypot(bx - ax, bz - az) < 3.5) continue;
          const mx = (ax + bx) / 2, mz = (az + bz) / 2;
          for (const p of centre) { const d = Math.hypot(p.x - mx, p.z - mz); if (d < best) { best = d; bi = k; bp = p; } }
        }
        if (bi < 0 || !bp || best > 16) continue;
        const ax = b.ring[bi * 2], az = b.ring[bi * 2 + 1], bx = b.ring[((bi + 1) % n) * 2], bz = b.ring[((bi + 1) % n) * 2 + 1];
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        // out of the wall, toward the road
        let out = Math.atan2(bz - az, -(bx - ax));
        if (Math.sin(out) * (bp.x - mx) + Math.cos(out) * (bp.z - mz) < 0) out += Math.PI;
        shops.push({ x: mx, z: mz, out, w: Math.hypot(bx - ax, bz - az) });
      }
    }
    dressStreets({
      R, step: UPS, seed: opts.mapSeed ?? 1, low: tier === "low", box: propBox, kit, solids: FREE ? solids : null,
      street: streetSpans, lane: laneSpans, moreKerbs: nbF ? undefined : skin?.kerbs, mouth: (x, z, r) => mouthNear(x, z, r) || nbRoad(x, z, r * 0.6),
      houses: [], homeAt: opts.leg === "in" && mapHouses.length ? { x: mapHouses[0], z: mapHouses[1] } : null,
      shops, kit3: FREE ? opts.kit : undefined, bushes: upBushes, trees: upTrees,
    });
    kit?.done();
    upTrees.push(...street.trees, ...(town?.trees ?? []).map((v, i, a) => (!nbF || i % 3 === 2 ? v : nbF.toLeg(a[i - (i % 3)], a[i - (i % 3) + 1])[i % 3])));
  }

  // ── trees and bushes: the textured card trees (garden3d/cardTrees.ts), all in one draw ──
  const atlas = await loadCardAtlas(THREE, renderer).catch(() => null);
  dead();
  if (atlas) {
    const bin = newCardBin();
    const lod = tier === "low" ? 2 : 1;
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // behind the houses (street), along the lane (both sides, behind the hedge), round the compound
    const treeAt = (s: number, off: number, hM: number, pine = false) => {
      const p = offsetAt(R, s, off);
      if ((net && !net.clamp(p.x, p.z, -1.6).hit) || !townOpen(p.x, p.z)) return; // free driving: never in a side street
      solids.push({ k: "circle", x: p.x, z: p.z, r: 0.4 });
      const from = bin.p.length / 9;
      addCardTree(THREE, bin, { h: 1.3, w: 0.8, pine, seed: Math.floor(rnd() * 1e6), lod: lod as 0 | 1 | 2 });
      placeCardsSince(bin, from, p.x, 0, p.z, hM / 1.3, rnd() * 6.28);
    };
    // behind your street's houses: the map's own gardens and trees when it is there
    if (!nbL) for (const [a, b] of streetSpans) for (let s = a + 3; s < b; s += 16) for (const side of [1, -1]) treeAt(s + rnd() * 6, side * (ROAD_HALF + 22 + rnd() * 6), 9 + rnd() * 4);
    for (const [a, b] of laneSpans) {
      for (let s = a + 4; s < b; s += tier === "low" ? 15 : 10) {
        const inTown = nbZone(s) === "centre";
        for (const side of [1, -1]) if (rnd() < 0.72) { const a2 = rnd(), b2 = rnd(), c2 = rnd(), d2 = rnd(); if (!inTown) treeAt(s + a2 * 5, side * (ROAD_HALF + 4.5 + b2 * 9), 7 + c2 * 6, d2 < 0.15); }
        if (tier !== "low" && rnd() < LOOK.laneBush && !inTown) { const p = offsetAt(R, s, (rnd() < 0.5 ? 1 : -1) * (ROAD_HALF + 2.6)); addCardBush(THREE, bin, { x: p.x, z: p.z, s: 1.3 + rnd(), seed: Math.floor(rnd() * 1e6), lod: lod as 0 | 1 | 2 }); }
      }
    }
    // the street trees and the planters' bushes of a smart street (./upkeep.ts)
    for (let i = 0; i < upTrees.length; i += 3) { const from = bin.p.length / 9; addCardTree(THREE, bin, { h: 1.3, w: 0.8, pine: false, seed: 300 + i, lod: 2 }); placeCardsSince(bin, from, upTrees[i], 0, upTrees[i + 1], upTrees[i + 2] / 1.3, i); }
    for (let i = 0; i < upBushes.length; i += 3) addCardBush(THREE, bin, { x: upBushes[i], z: upBushes[i + 1], s: upBushes[i + 2], seed: 500 + i, lod: lod as 0 | 1 | 2 });
    // the roundabout island: a tree and bushes
    { const I = R.island; const from = bin.p.length / 9; if (!town) addCardTree(THREE, bin, { h: 1.3, w: 0.8, pine: false, seed: 77, lod: lod as 0 | 1 | 2 }); placeCardsSince(bin, from, I.x, 0, I.z, 8 / 1.3, 0); const br = town ? I.r * 0.72 : 5; for (let i = 0; i < 6; i++) addCardBush(THREE, bin, { x: I.x + Math.cos(i) * br, z: I.z + Math.sin(i) * br, s: 1.4, seed: 90 + i, lod: lod as 0 | 1 | 2 }); }
    // the map's own trees, in with the rest
    if (town && nbL) for (const zn of ["home", "centre", "country"] as Zone[]) for (const t of nbL.zones[zn].trees) { const from = bin.p.length / 9; addCardTree(THREE, bin, { h: 1.3, w: 0.8, pine: t.pine, seed: Math.floor(rnd() * 1e6), lod: 2 }); const [tx, tz] = nbF ? nbF.toLeg(t.x, t.z) : [t.x, t.z]; placeCardsSince(bin, from, tx, 0, tz, (zn === "country" ? 8 + rnd() * 5 : 6.5 + rnd() * 4) / 1.3, rnd() * 6.28); }
    // cut into 70 m squares, one draw each, so only the squares in view are drawn (the whole route is
    // one long strip: one joined mesh would send every tree every frame)
    const tmat = cardMaterial(THREE, atlas.map, tier === "low" ? null : atlas.nrm);
    if (town && tier !== "high") for (const t of [atlas.map, atlas.nrm]) if (t && t.anisotropy > 1) { t.anisotropy = 1; t.needsUpdate = true; } // (leaves face every way: the dear filter shows nothing more)
    const cells = new Map<string, ReturnType<typeof newCardBin>>();
    if (!town) for (let i = 0; i < bin.p.length; i += 9) {
      const tri = i / 9;
      const key = `${Math.floor((bin.p[i] + 35) / 70)},${Math.floor(bin.p[i + 2] / 70)}`; // (35: your street runs down the middle of a square, not along an edge)
      let c = cells.get(key); if (!c) { c = newCardBin(); cells.set(key, c); }
      c.p.push(...bin.p.slice(i, i + 9)); c.n.push(...bin.n.slice(i, i + 9)); c.c.push(...bin.c.slice(i, i + 9)); c.uv.push(...bin.uv.slice(tri * 6, tri * 6 + 6));
    }
    if (town) scene.add(town.trees3(bin, tmat, realShadow));
    for (const c of Array.from(cells.values())) {
      const tm = new THREE.Mesh(cardGeometry(THREE, c), tmat);
      tm.castShadow = realShadow;
      scene.add(tm);
    }
  }

  // ── the compound road's sign (the drive in) or the fork ──
  const loader = new GLTFLoader();
  await withMeshopt(loader);
  const parkedFiles: { file: string; x: number; z: number; ry: number; paint?: string; from: [number, number, number] }[] = [];
  if (FREE) { /* the map's markers stand in for the signs */ }
  else if (opts.leg === "in") buildRoadSign(THREE, R, propBox, scene, tex, opts.names.club);
  else buildFork(THREE, R, propBox, scene, tex);
  // parked cars in your street (the light copies, as they are; one draw each)
  if (opts.leg === "in") {
    // on the neighbours' drives, nose to the house (the road stays clear for you and the traffic)
    // older cars on a run-down street, newer ones on a smart one (./upkeep.ts)
    const plan: [number, number, string][] = [[18.5, -1, LOOK.parked[0]], [43.5, 1, LOOK.parked[1]], [68.5, -1, LOOK.parked[2]]];
    plan.slice(0, tier === "low" ? 1 : 3).forEach(([s, side, id], k) => {
      const o = offsetAt(R, s, side * HOUSE_OFF), hy = o.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2), out = HALF_DEEP + CAR_AT.z;
      const p = { h: o.h, x: o.x + Math.cos(hy) * CAR_AT.x + Math.sin(hy) * out, z: o.z - Math.sin(hy) * CAR_AT.x + Math.cos(hy) * out };
      parkedFiles.push({ file: `/star/home3d/car-${id}-lod.glb`, x: p.x, z: p.z, ry: p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2), from: DRIVE_CARS[id as DriveCarId].paint, paint: LOOK.paint[k] || undefined });
      solids.push(boxSolid(p.x, p.z, 0.95, 2.2, p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2)));
    });
  }
  street.finish(scene);
  if (town) for (const m of town.finish(street.mats())) scene.add(m);

  // ── cars: yours (cut wheels), the traffic (cut light copies, repainted), the parked ones ──
  const lodMine = tier === "low";
  const myG: any = await loadGltfCached(loader, carFile(opts.car, lodMine));
  if (disposed) throw new Error("disposed");
  dead();
  const mine = rigCar(THREE, myG.scene.clone(true), { creased: BGU.toCreasedNormals, paint: DRIVE_CARS[opts.car].paint });
  if (lowSky) mine.root.traverse((m: any) => { if (m.isMesh && m.name !== "arch-liner" && m.material?.isMeshStandardMaterial) { m.material.envMap = lowSky; m.material.envMapIntensity = STREET_LIGHT.env * 1.6; } });
  mine.root.traverse((o: any) => { if (o.isMesh) { o.castShadow = realShadow; } });
  scene.add(mine.root);
  S.opts.spec = { wheelR: mine.wheelR, wheelbase: mine.wheelbase };
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(blobCanvas()), transparent: true, depthWrite: false, opacity: 0.85 }));
  blob.rotation.x = -Math.PI / 2; blob.scale.set(mine.width * 1.25, DRIVE_CARS[opts.car].length * 1.15, 1); blob.renderOrder = 2;
  scene.add(blob);

  const traffic: { id: string; rig: ReturnType<typeof rigCar> }[] = [];
  for (const c of S.traffic) {
    const g: any = await loadGltfCached(loader, carFile(c.model as DriveCarId, true));
    const rig = rigCar(THREE, g.scene.clone(true));
    repaint(THREE, rig.root, DRIVE_CARS[c.model as DriveCarId].paint, c.paint);
    scene.add(rig.root);
    traffic.push({ id: c.id, rig });
  }
  for (const p of parkedFiles) {
    const g: any = await loadGltfCached(loader, p.file).catch(() => null);
    if (!g) continue;
    const inner = g.scene.clone(true);
    fitCar(THREE, inner, 4.3);
    if (p.paint) repaint(THREE, inner, p.from, p.paint);
    // the light copies face +x as made: turned along the road by the holder
    const root = new THREE.Group();
    root.add(inner);
    root.position.set(p.x, 0, p.z); root.rotation.y = p.ry - Math.PI / 2;
    scene.add(root);
  }

  // ── the cabin (in-car view): dash, wheel, the phone in its mount ──
  const { RoundedBoxGeometry }: any = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
  const cabin = buildCabin(THREE, mine, RoundedBoxGeometry, merge);
  mine.root.add(cabin.group);
  cabin.group.visible = false;

  // ── the neighbourhood, drawn (joined per district: lib/star/neighbourhood/build.ts) ──
  let nb: NeighbourhoodBuild | null = null;
  if (nbL && nbMod) {
    // the town's plain lamp posts go in the one lamp draw (./lamps.ts); they come back after, for what you cannot walk through
    const kept = nbF ? null : (["home", "centre", "country"] as Zone[]).map((z) => nbL!.zones[z].lamps);
    if (kept) for (const l of kept) for (const p of l) posts.push({ x: p.x, z: p.z, ax: p.ax - p.x || 1e-3, az: p.az - p.z });
    if (kept) (["home", "centre", "country"] as Zone[]).forEach((z) => { nbL!.zones[z].lamps = []; });
    const wood = town && atlas ? (["home", "centre", "country"] as Zone[]).map((z) => { const t = nbL!.zones[z].trees; nbL!.zones[z].trees = []; return t; }) : null;
    nb = await nbMod.drawLayout(THREE, nbL, { tier, area: opts.area ?? "city-suburb", shadows: realShadow, renderer, drawDistance: FOG + 45, leaveOut: skin ? { road: new Set(townRoads.filter((r) => r.kind !== "track")), pave: new Set(townRoads) } : undefined });
    if (nbF) { nb.group.rotation.y = nbF.rotY; nb.group.position.set(nbF.x, 0, nbF.z); }
    if (kept) (["home", "centre", "country"] as Zone[]).forEach((z, i) => { nbL!.zones[z].lamps = kept[i]; });
    if (wood) (["home", "centre", "country"] as Zone[]).forEach((z, i) => { nbL!.zones[z].trees = wood[i]; });
    nb.group.updateMatrixWorld(true);
    scene.add(nb.group);
    dead();
  }

  const lampSet = posts.length ? buildLamps(THREE, merge, posts, FOG + 10, (() => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); dull(m); return m; })()) : null;
  if (lampSet) scene.add(lampSet.mesh);

  // ── the drive's event (./events.ts): its set piece by the road (only the one this drive has) ──
  dead();
  const evSet = await buildEventSet(THREE, S, R, loader, tex, opts, tier, scene, { fog: scene.fog, hemi, sun, sky: skyT, crease: BGU.toCreasedNormals });
  dead();


  // ── free driving: your car's own state, the bays' marks, the guide on the road ──
  let fc: FreeCar | null = null;
  let freeGo = 0, freeTurn = 0, freeCam: FreeCam = "chase";
  let dest: MapPlace | null = null, route: number[] | null = null, routeN = 0, routeLen = 0, routeAt = -9, noWay = false;
  let leaving: MapPlaceId | null = null, leftStart = false, spineAt = 0;
  let guide: any = null, beam: any = null;
  const GUIDE_MAX = 60;
  if (FREE && net) {
    const st = FREE.start;
    const P0 = places.find((p) => p.id === st);
    if (st === "compound" || !P0) { const p = offsetAt(R, R.gateS - 30, -LANE); fc = startFreeCar(p.x, p.z, p.h + Math.PI); }
    else fc = startFreeCar(P0.x, P0.z, st === "casino" ? P0.h + Math.PI : P0.h);
    if (st === "casino" && P0) { fc.x -= Math.cos(P0.h) * LANE * 2; fc.z += Math.sin(P0.h) * LANE * 2; const k = net.clamp(fc.x, fc.z); fc.x = k.x; fc.z = k.z; }
    // each bay: a marker post you can see down the street, in the place's colour
    const markGs: any[] = [];
    for (const p of places) {
      if (p.gone) continue;
      // a slim post and a little diamond on the pavement (no rings on the road: nothing is drawn round your car)
      const post = new THREE.CylinderGeometry(0.035, 0.035, 2.5, 5); post.translate(p.x + Math.cos(p.h) * 3.4, 1.25, p.z - Math.sin(p.h) * 3.4); paint(THREE, post, "#e5e7eb"); markGs.push(stripUv(post.toNonIndexed()));
      const pin = new THREE.OctahedronGeometry(0.34); pin.translate(p.x + Math.cos(p.h) * 3.4, 2.85, p.z - Math.sin(p.h) * 3.4); paint(THREE, pin, p.colour); markGs.push(stripUv(pin.toNonIndexed()));
    }
    for (const g of markGs) g.deleteAttribute("normal");
    const marks = new THREE.Mesh(merge(markGs), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
    marks.name = "free-bays"; marks.renderOrder = 1; scene.add(marks);
    // the guide: pale dashes down the road toward your destination (one draw, rewritten when the route changes)
    const gg = new THREE.BufferGeometry();
    gg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(GUIDE_MAX * 18), 3));
    gg.setDrawRange(0, 0);
    guide = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
    guide.frustumCulled = false; guide.renderOrder = 1; guide.name = "free-guide"; scene.add(guide);
    // the destination's beam: a soft column of light over its bay
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 26, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.visible = false; beam.name = "free-beam"; scene.add(beam);
    if (FREE.dest) dest = places.find((p) => p.id === FREE.dest && !p.gone) ?? null;
  }
  // ── out of the car: walking, the bike, the street moments, the people (./footScene.ts) ──
  let foot: Foot | null = null;
  let overlayOpen = false;
  if (FREE && net && fc && !FREE.noFoot) {
    if (nbL && !nbF) solids.push(...layoutSolids((["home", "centre", "country"] as Zone[]).map((z) => ({ name: z, ...nbL!.zones[z] })), net, tier));
    const b = net.bounds;
    const ground = buildWalkGround(solids, [b[0] - 40, b[1] - 40, b[2] + 40, b[3] + 40]);
    // the bike stands by your garden gate, on the pavement's house side
    const bh = offsetAt(R, GATE_S + 2.6, ROAD_HALF + 1.75);
    const bk = ground.nearestClear(bh.x, bh.z, 0.5, 3) ?? [bh.x, bh.z];
    const car0 = fc;
    foot = buildFoot({
      THREE, scene, camera, loader, merge, tier, outlines: tier !== "low", shadows: realShadow, net, ground, places,
      car: () => car0, carSize: { w: mine.width, l: mine.length }, kit: opts.kit, club: opts.names.club, seed: opts.seed ?? 7,
      floor: (x, z) => { for (let i = 0; i < R.pts.length && R.pts[i].kind === "street"; i += 2) { const p = R.pts[i], a = (x - p.x) * Math.sin(p.h) + (z - p.z) * Math.cos(p.h); if (Math.abs(a) <= 1.1) { const q = Math.abs((x - p.x) * Math.cos(p.h) - (z - p.z) * Math.sin(p.h)); if (q > ROAD_HALF && q < ROAD_HALF + 2.2) return 0.12; } } return town?.step(x, z) ?? 0; },
      bikeHome: { x: bk[0], z: bk[1], yaw: bh.h }, pavements, effects: S.effects, fog: FOG,
      held: () => !!FREE.storyDeadline || !!FREE.wanted || overlayOpen || !!leaving || S.callState === "ringing" || S.callState === "answered",
      isDead: opts.isDead,
    });
  }
  // the chase camera's own state, what it must not go through (houses and trees; hedges and lamps are below or thin), the marks
  const H = HANDLING[opts.car];
  const calm = (() => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();
  let chase: ChaseCam | null = null, camSolid: ((x: number, z: number, r: number) => boolean) | undefined, shake = 0, camMode = "", camEase = 1;
  let fx: ReturnType<typeof buildDriveFx> | null = null;
  if (FREE && net && fc) {
    const tall = solids.filter((q) => q.k === "poly" || (q.k === "box" && q.hx > 2 && q.hz > 0.5) /* (a house, not a garden wall) */).concat(solids.filter((q) => q.k === "circle" && q.r > 0.3).map((q) => ({ ...q, r: 1.3 }) as Solid));
    const b = net.bounds, g = buildWalkGround(tall, [b[0] - 60, b[1] - 60, b[2] + 60, b[3] + 60]);
    camSolid = (x, z, r) => g.depth(x, z, r).d > 0;
    fx = buildDriveFx(THREE, { track: mine.width * 0.8, rear: mine.wheelbase / 2 });
    scene.add(fx.mesh);
  }
  /** The body on its springs: how far it leans and dips, and how fast that is changing. */
  const sway = { r: 0, vr: 0, p: 0, vp: 0 };
  /** Where YOU are: the car, or you on foot or on the bike. */
  const me = (): { x: number; z: number; yaw: number; v: number } => (foot && foot.mode() !== "car" ? foot.pos() : fc!);
  const writeGuide = () => {
    if (!guide || !fc) return;
    const A = guide.geometry.getAttribute("position");
    let n = 0;
    if (route) {
      // dashes: 1.6 m on, 2.4 m off, from 6 m ahead of the car to 90 m
      let d = 0;
      for (let i = 0; i + 3 < route.length && n < GUIDE_MAX; i += 2) {
        const ax = route[i], az = route[i + 1], bx = route[i + 2], bz = route[i + 3];
        const L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L, px = uz * 0.28, pz = -ux * 0.28;
        for (let t = Math.ceil(d / 4) * 4 - d; t < L && n < GUIDE_MAX; t += 4) {
          const at0 = d + t; if (at0 < 6) continue; if (at0 > 90) break;
          const x0 = ax + ux * t, z0 = az + uz * t, x1 = ax + ux * Math.min(L, t + 1.6), z1 = az + uz * Math.min(L, t + 1.6);
          const o = n * 18, y = 0.045;
          A.array.set([x0 + px, y, z0 + pz, x0 - px, y, z0 - pz, x1 + px, y, z1 + pz, x0 - px, y, z0 - pz, x1 - px, y, z1 - pz, x1 + px, y, z1 + pz], o);
          n++;
        }
        d += L;
        if (d > 90) break;
      }
    }
    guide.geometry.setDrawRange(0, n * 6); A.needsUpdate = true;
  };
  /** The line being followed, and where to: kept until you leave it. */
  let lane: number[] | null = null, laneTo: MapPlace | null = null;
  const reroute = () => {
    if (!fc || !net) return;
    routeAt = S.t;
    if (!dest) { if (route) { route = null; routeN++; routeLen = 0; noWay = false; writeGuide(); } if (beam) beam.visible = false; return; }
    const P = me();
    lane = lane && laneTo === dest ? keepOn(lane, P.x, P.z) : null;
    if (!lane) { const w = net.path(P.x, P.z, dest.x, dest.z), l = w && leftLane(w.pts, w.half); lane = l && (keepOn(l, P.x, P.z, 1e9) ?? l); laneTo = dest; }
    noWay = !lane;
    route = lane ? [P.x, P.z, ...lane, dest.x, dest.z] : null;
    // the first graph point can be behind you: drop it when the second is nearer the way you face
    if (route && route.length >= 8 && Math.hypot(route[4] - P.x, route[5] - P.z) < Math.hypot(route[4] - route[2], route[5] - route[3]) + 1) route.splice(2, 2);
    routeLen = 0; if (route) for (let i = 0; i + 3 < route.length; i += 2) routeLen += Math.hypot(route[i + 2] - route[i], route[i + 3] - route[i + 1]);
    routeN++;
    writeGuide();
    // the beam is for finding the place from down the street: gone once you are nearly there (the ring is enough)
    if (beam) { beam.visible = Math.hypot(dest.x - P.x, dest.z - P.z) > 28; beam.position.set(dest.x, 13, dest.z); }
  };
  const stepFree = (dt: number) => {
    if (!fc || !net) return;
    stepCallOnly(S, dt);
    if (leaving) { S.fade = Math.min(1, S.fade + dt / 0.5); if (S.fade >= 1) S.phase = "done"; return; }
    const auto = (window as any).__driveAuto && route ? followInput(fc, route) : null; // the headless check's driver
    const out = !!foot && foot.mode() !== "car";
    // out of the car: it stays where you left it (the handbrake is on)
    if (out) { fc.v = 0; fc.accel = 0; fc.yawRate = 0; }
    stepFreeCar(fc, out ? { go: 0, turn: 0 } : auto ?? { go: freeGo, turn: freeTurn }, net, dt, H);
    foot?.step(dt, { go: freeGo, turn: freeTurn });
    const c = S.car;
    c.yaw = fc.yaw; c.yawRate = fc.yawRate; c.v = Math.abs(fc.v); c.accel = fc.accel; c.steer = fc.steer;
    c.spin = (fc.rolled / mine.wheelR) % (Math.PI * 2);
    // the body leans out of the corner, sits back when you go and dips when you brake, and settles like a real one
    {
      const soft = calm ? 0.35 : H.lean;
      const wantR = Math.max(-0.1, Math.min(0.1, fc.v * fc.yawRate * 0.0052 * soft)), wantP = Math.max(-0.035, Math.min(0.05, -fc.accel * Math.sign(fc.v || 1) * 0.0034 * soft));
      sway.vr += ((wantR - sway.r) * 95 - sway.vr * 12.5) * dt; sway.r += sway.vr * dt;
      sway.vp += ((wantP - sway.p) * 95 - sway.vp * 12) * dt; sway.p += sway.vp * dt;
      c.roll = sway.r; c.pitch = sway.p;
    }
    if (fc.bump > 0.1) { shake = Math.min(1, shake + fc.bump); sway.vr += (fc.turn >= 0 ? 1 : -1) * fc.bump * 0.35; bumped = Math.max(bumped, fc.bump); }
    if (fx) fx.step({ x: fc.x, z: fc.z, yaw: fc.yaw, v: fc.v, slide: fc.slide, brake: !out && freeGo < 0 && fc.v > 0.3 ? -freeGo : 0, bump: fc.bump, zip: !out && freeGo > 0.5 && fc.v > 0.3 && fc.v < 4.5 && H.zip > 9 ? 0.4 : 0 }, dt);
    c.laneT = 1;
    // which part of the drive's road you are nearest (the sound's road surface), now and then
    if (S.t - spineAt > 0.4) { spineAt = S.t; let best = Infinity; for (let i = 0; i < R.pts.length; i += 3) { const p = R.pts[i]; const d = Math.hypot(p.x - fc.x, p.z - fc.z); if (d < best) { best = d; c.s = p.s; } } }
    { const P = me(); if (!leftStart && places.every((p) => Math.hypot(p.x - P.x, p.z - P.z) > 7)) leftStart = true; }
    if (S.t - routeAt > 0.75 && (dest || route)) reroute();
  };

  // ── the boots mission ──
  let boots: Promise<JobBoots | null> | null = null, jobBoots: JobBoots | null = null, bootsAt: BootsAt = "gone", bootStand = { x: 0, z: 0 };

  // ── run ──
  let holding = false, tapQ: -1 | 1 | 0 = 0, side = 0;
  let lastUi = "";
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let camInit = false;
  let stopZoom = 0;
  /** The hardest kerb knock since the last picture (the sound's thump). */
  let bumped = 0;
  let fps = 0, frames = 0, fpsT = performance.now();
  const memSent = new Set<number>();
  let doneSent = false;

  const place = () => {
    const c = S.car;
    const p = fc ? { x: fc.x, z: fc.z } : offsetAt(R, c.s, c.off);
    mine.root.position.set(p.x, 0, p.z);
    mine.root.rotation.y = c.yaw;
    mine.tilt.rotation.set(c.pitch, 0, c.roll);
    for (const w of mine.wheels) { w.node.rotation.x = c.spin; w.node.rotation.y = w.front ? c.steer : 0; }
    blob.position.set(p.x, 0.02, p.z); blob.rotation.z = c.yaw;
    S.traffic.forEach((t) => {
      const T = traffic.find((x) => x.id === t.id); if (!T) return;
      const q = offsetAt(R, Math.max(0, Math.min(R.length, t.s)), t.dir === 1 ? LANE : -LANE);
      T.rig.root.position.set(q.x, 0, q.z);
      T.rig.root.rotation.y = q.h + (t.dir === 1 ? 0 : Math.PI);
      const spin = (t.s / mine.wheelR) * t.dir;
      for (const w of T.rig.wheels) w.node.rotation.x = spin;
      T.rig.root.visible = t.s > 0 && t.s < R.length;
    });
    for (let i = traffic.length - 1; i >= 0; i--) if (!S.traffic.some((t) => t.id === traffic[i].id)) traffic[i].rig.root.visible = false;
  };

  const aimCam = (dt: number) => {
    const c = S.car;
    const fwd = [Math.sin(c.yaw), Math.cos(c.yaw)];
    const carP = mine.root.position;
    let pos: number[], look: number[], fov = 55, snap = false, own = false;
    if (fc) S.cam = freeCam === "cabin" ? "cabin" : "chase";
    const cam = liveCam(S);
    cabin.group.visible = cam === "cabin" && S.phase !== "intro";
    // the car's own shell stays: from inside it is see-through (back faces), and the bonnet shows ahead
    mine.body.visible = true;
    if (S.phase === "intro") {
      // from the pavement across the road: your car at the kerb, your gate and your house behind it; a slow push in
      const k = Math.min(1, S.t / INTRO_S);
      const g = offsetAt(R, -1 + k * 0.6, -(ROAD_HALF + 1.0) + k * 0.9);
      pos = [g.x, 2.1 - k * 0.25, g.z];
      const lk = offsetAt(R, 2.0, 3.3);
      look = [lk.x, 1.3, lk.z];
      fov = 68; snap = true;
    } else if (cam === "cabin" && S.callState === "ringing" && S.t - S.callSince < 2.6) {
      // the call: over the driver's shoulder onto the phone in its mount, the road through the glass above it
      pos = local(c.yaw, carP, -0.3, 1.3, 0.02);
      look = local(c.yaw, carP, -0.16, 1.0, 0.6); fov = 62; snap = true;
    } else if (cam === "cabin") {
      // the driver's seat (on the right: a UK car), looking down the road over the dash
      pos = local(c.yaw, carP, -0.36, 1.28, 0.02);
      look = local(c.yaw, carP, -0.25, 1.05, 14); fov = 60; snap = true;
    } else if (cam === "bumper") {
      pos = local(c.yaw, carP, 0, 0.62, mine.length / 2 + 0.25);
      look = local(c.yaw, carP, 0, 0.7, 25); fov = 64; snap = true;
    } else if (fc) {
      // free driving: ./driveCam.ts (behind you, or the higher, wider one)
      const k = Math.min(1, Math.max(0, fc.v) / H.top);
      chase ??= startChase(fc.yaw, 11);
      chase.k += (k - chase.k) * Math.min(1, dt * 2.5);
      const view = camView(camera.aspect, chase.k, freeCam === "wide", calm);
      const q = stepChase(chase, { x: carP.x, z: carP.z, yaw: fc.yaw, turn: fc.turn, k, v: fc.v }, view, dt, camSolid);
      // a kerb is felt: a tiny quick tremble, gone in a third of a second (never with reduced motion)
      shake = Math.max(0, shake - dt * 3);
      const j = calm ? 0 : shake * shake * 0.07, w = S.t * 60;
      pos = [q.x + Math.sin(w * 1.3) * j, q.y + Math.sin(w * 1.9 + 1) * j, q.z + Math.sin(w * 1.1 + 2) * j];
      const cp = Math.cos(q.pitch);
      look = [pos[0] + Math.sin(q.yaw) * cp * 20, pos[1] - Math.sin(q.pitch) * 20, pos[2] + Math.cos(q.yaw) * cp * 20];
      fov = view.fov; own = true;
    } else {
      // the chase camera: behind and above, a little wider and further back at speed
      // stopped for an event (the fan, the broken-down car): eased further back and up, so the scene ahead reads
      const evStop = S.stopS >= 0 && (S.eventState === "open" || S.eventState === "done") && c.v < 4 ? 1 : 0;
      stopZoom += (evStop - stopZoom) * Math.min(1, dt * 1.5);
      const back = 6.4 + c.v * 0.09 + stopZoom * 3.2, up = 2.25 + c.v * 0.03 + stopZoom * 1.0;
      pos = [carP.x - fwd[0] * back, up, carP.z - fwd[1] * back];
      look = [carP.x + fwd[0] * 5, 1.0, carP.z + fwd[1] * 5];
      fov = 54 + Math.min(10, c.v * 0.45);
    }
    // out of the car: the walk and bike cameras (./footScene.ts); the first second eases from the car's
    const fcam = foot ? foot.cam(dt) : null;
    if (fcam) { own = false; chase = null; pos = fcam.pos; look = fcam.look; fov = fcam.fov; snap = false; cabin.group.visible = false; }
    // a plan view for checking the layout (window.__driveTop = true)
    if ((window as any).__driveTop) { const e = R.pts[R.pts.length - 1], [x, y, z] = Array.isArray((window as any).__driveTop) ? (window as any).__driveTop : [e.x, 38, e.z]; pos = [x, y, z - 0.01]; look = [x, 0, z]; fov = 60; snap = true; }
    // the chase camera does its own easing: only a change of camera is eased here (half a second), then it is exact
    const mode = own ? `own-${freeCam}` : fcam ? "foot" : cam;
    if (mode !== camMode) { camEase = camMode === "cabin" || snap ? 1 : 0; camMode = mode; }
    camEase = Math.min(1, camEase + dt / 0.5);
    const e2 = own ? (camEase >= 1 ? 1 : Math.min(1, dt * (5 + 45 * camEase))) : 0;
    const k = !camInit || snap ? 1 : own ? e2 : Math.min(1, dt * (fcam ? fcam.k : 6));
    camPos.lerp(new THREE.Vector3(...pos), k); camLook.lerp(new THREE.Vector3(...look), !camInit || snap ? 1 : own ? e2 : Math.min(1, dt * (fcam ? fcam.k * 1.5 : 9)));
    if (!camInit) { camPos.set(pos[0], pos[1], pos[2]); camLook.set(look[0], look[1], look[2]); camInit = true; }
    camera.position.copy(camPos); camera.lookAt(camLook);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = snap ? fov : camera.fov + (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    if (realShadow) { const sp = fcam ? new THREE.Vector3(me().x, 0, me().z) : carP; sun.position.set(sp.x + sunAt[0], sunAt[1], sp.z + sunAt[2]); sun.target.position.copy(sp); }
    skyline?.follow(camera.position);
    if (fx) { camera.updateMatrixWorld(); fx.draw(camera); }
    evSet.update(S, camera);
    nb?.update(camera); town?.update(camera);
    { const P = fc ? me() : carP; lampSet?.draw(camera, P); jobBoots?.frame(dt, { hand: foot?.mode() === "foot" ? foot.hand() : null, yaw: P === carP ? 0 : (P as { yaw: number }).yaw }); }
    cabin.phone(S.callState === "ringing" ? (Math.floor(S.t * 2.5) % 2 ? 1 : 0.55) : S.callState === "answered" ? 0.8 : 0.08, S.call?.caller ?? "");
  };

  const ui = () => {
    const call = S.call && S.callState !== "waiting" ? {
      caller: S.call.caller, lines: S.call.lines, yes: S.call.yes.label, no: S.call.no.label, state: S.callState, answer: S.callAnswer,
      reply: S.callAnswer === "yes" ? S.call.yes.reply : S.callAnswer === "no" ? S.call.no.reply : undefined,
      effect: S.callAnswer === "yes" ? S.call.yes.effect : S.callAnswer === "no" ? S.call.no.effect : undefined, since: S.callSince,
    } : null;
    const caption = null;
    const ev = S.event && (S.eventState === "open" || S.eventState === "done") ? {
      id: S.event.id, kind: S.event.kind, icon: S.event.icon, title: S.event.title, lines: S.event.lines, yes: S.event.yes, no: S.event.no,
      state: S.eventState as "open" | "done", slowing: S.slowing, racing: S.raceT0 >= 0 && S.eventState === "open", helping: S.helping && S.eventState === "open",
      line: S.outcome?.line, effect: S.outcome?.effect, flash: S.event.id === "speed-camera" && S.eventState === "done" && !!S.outcome?.apply.money && S.t - S.eventSince < 0.25,
    } : null;
    const u: DriveUi = {
      phase: S.phase, mph: Math.round(S.car.v * 2.237), cam: liveCam(S), call, fade: S.fade, caption, event: ev,
      fork: S.phase === "fork", forkChoice: S.fork, blocked: S.car.horn > 0, lane: S.car.off >= 0 ? "left" : "right", t: S.t,
    };
    if (fc) {
      const P = me(), walking = !!foot && foot.mode() !== "car";
      // on foot or on the bike: at the place's bay or its door (a little wider than the car's circle)
      const bay = leaving ? null : walking ? (Math.abs(P.v) < 1.2 ? places.find((p) => Math.hypot(p.x - P.x, p.z - P.z) <= FOOT_BAY_R) ?? null : null) : leftStart ? bayAt(places, fc.x, fc.z, fc.v) : null;
      // how far is left by road: the route's length, less what you have driven since it was worked out
      u.free = { at: bay?.id ?? null, atName: bay?.name ?? "", atBuilt: !!bay?.built, atLine: bay?.line ?? "", ...(bay?.temp ? { atBy: bay.temp.by } : {}), dest: dest?.id ?? null, destName: dest?.name ?? "", ...(dest?.temp ? { destLeft: dest.temp.left } : {}), distM: dest ? (Math.hypot(dest.x - P.x, dest.z - P.z) < 6 ? 0 : Math.round(routeLen / 10) * 10) : 0, cam: freeCam, noWay, foot: foot?.ui() };
    }
    const key = JSON.stringify({ ...u, t: Math.round(u.t * 4), fade: Math.round(u.fade * 10) });
    if (key !== lastUi) { lastUi = key; cb.onUi(u); }
    S.memories.forEach((m, i) => { if (!memSent.has(i)) { memSent.add(i); cb.onMemory?.(m); } });
    if (S.phase === "done" && !doneSent) { doneSent = true; cb.onDone({ skipped: S.skipped, fork: S.fork, memories: S.memories, handover: !FREE && opts.leg === "in", effects: S.effects, arrive: leaving ?? undefined }); }
  };

  const sim = (dt: number) => {
    // a transition clip over the drive (lib/star/transitions): the drive waits for it to hand over
    if (transitionShowing()) return;
    let left = dt;
    while (left > 1e-6) {
      const h = Math.min(STEP, left);
      if (fc) stepFree(STEP); else
      stepDrive(S, { hold: holding, tap: tapQ, side });
      tapQ = 0;
      left -= h;
    }
  };

  const resize = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(container);

  /** The 3D map, while it is open: it draws in place of the drive's picture (the car still rolls to a stop). */
  let overlay: ((renderer: any, dt: number) => void) | null = null;
  const draw = (dt: number) => {
    place();
    foot?.frame(dt);
    if (overlay) overlay(renderer, dt); else { aimCam(dt); renderer.render(scene, camera); }
    ui(); if (fc) cb.onFrame?.();
  };
  // the sound (./sound.ts): made in code, silent until a tap, Settings → Sound effects rules it
  const snd = opts.film || opts.sound === false ? null : createDriveSound({ car: opts.car });
  place(); aimCam(1);
  let filming = false;
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    if (disposed || !isOwner() || filming) return;
    // a film page (?film): nothing moves until the filming tool seeks (frameStep.ts)
    if (opts.film) { if (overlay) draw(1 / 60); else if (frames++ % 30 === 0) draw(0); return; }
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    // (free driving's headless check runs the clock faster: software 3D draws a few frames a second)
    sim(fc ? dt * ((window as any).__driveRate || 1) : dt);
    draw(dt);
    {
      const f = driveFrame(S, fc ? freeGo > 0.3 : holding, liveCam(S));
      // free driving: the tyres are heard when the tail is out or the brakes are hard on, and a kerb thumps
      if (fc) { f.lat = Math.max(fc.slide * 5.5, freeGo < -0.6 && fc.v > 6 ? 3 : 0); f.kerb = bumped; bumped = 0; }
      snd?.update(f, dt);
    }
    frames++;
    if (now - fpsT > 1000) { fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; }
  });

  // the film: seek forward in fixed steps, draw once
  let simT = 0;
  const unpublish = publishFrameStep({
    duration: 40,
    seek: (t: number) => {
      filming = true;
      // the cameras ease every step too, so a frame-stepped film moves as the real one does
      while (simT + STEP <= t + 1e-9) { sim(STEP); simT += STEP; place(); foot?.frame(STEP); aimCam(STEP); }
      renderer.render(scene, camera); ui(); if (fc) cb.onFrame?.();
    },
  });
  (window as any).__drive = {
    scene,
    free: fc ? { car: fc, net, places, dest: () => dest?.id ?? null } : null, foot,
    S, stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, nb: nb?.stats() ?? null }),
    map: nbL ? { places: nbL.map.places, counts: nbL.counts, area: nbL.map.area } : null,
    // what is in the scene, biggest first (the speed work)
    breakdown: () => { const out: [string, number, boolean][] = []; scene.traverse((o: any) => { if (o.isMesh) { const g = o.geometry; const n = (g.index ? g.index.count : g.getAttribute("position").count) / 3; out.push([`${o.parent?.name || ""}/${o.name || o.type}`, Math.round(n), o.visible]); } }); return out.sort((x, y) => y[1] - x[1]).slice(0, 25); },
  };

  /** What the map shows besides roads: the drive's own houses, the neighbourhood's buildings, greens and trees. */
  let look: Pick<DriveMapData, "bldg" | "areas" | "trees"> | null = null;
  const mapLook = () => {
    if (look) return look;
    const bldg: NonNullable<DriveMapData["bldg"]> = [], areas: NonNullable<DriveMapData["areas"]> = [], trees: number[] = [];
    for (let i = 0; i + 2 < mapHouses.length; i += 3) {
      const x = mapHouses[i], z = mapHouses[i + 1], c = Math.cos(mapHouses[i + 2]), s = Math.sin(mapHouses[i + 2]);
      const ring: number[] = [];
      for (const [a, b] of [[-4.25, -3.75], [4.25, -3.75], [4.25, 3.75], [-4.25, 3.75]]) ring.push(x + a * c + b * s, z - a * s + b * c);
      bldg.push({ ring, levels: 2, tint: i / 3 });
    }
    for (const h of plan?.halls ?? []) bldg.push({ ring: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => { const c = Math.cos(h.ry), s = Math.sin(h.ry), x = u * h.hx, z = v * h.hz; return [h.x + c * x + s * z, h.z - s * x + c * z]; }), levels: h.levels || 1, tint: 1 });
    if (nbL && !nbF) for (const zn of ["home", "centre", "country"] as Zone[]) {
      const Z = nbL.zones[zn];
      for (const b of Z.bldg) if (b.ring.length >= 6) bldg.push({ ring: b.ring, levels: b.levels || 1, tint: b.tint || 0 });
      for (const a of Z.areas) areas.push({ kind: a.kind, ring: a.ring });
      for (const t of Z.trees) trees.push(t.x, t.z);
    }
    return (look = { bldg, areas, trees });
  };

  /** The places with the spot each one's model stands on (the 3D map), worked out once from the map's houses. */
  let sitedOnce = false;
  const sited = () => {
    if (!sitedOnce && net) { sitedOnce = true; siteModels(places, { bounds: net.bounds, lines: net.lines, bldg: mapLook().bldg, pad: MAP_PAD_M }); }
    return places;
  };

  return {
    hold: (on) => { holding = on; },
    tap: (sd) => { tapQ = sd; },
    side: (v) => { side = v; },
    answer: (a) => answerCall(S, a),
    event: (a) => answerEvent(S, a),
    fork: (c) => chooseFork(S, c),
    // free driving: Skip takes you straight to where you were going (your destination; none set: the training
    // ground from home, home from anywhere else)
    skip: () => {
      if (!fc) { skipDrive(S); return; }
      if (leaving) return;
      const to = dest ?? places.find((p) => p.id === (FREE!.start === "home" ? "compound" : "home"));
      if (to?.built) { leaving = to.id; S.skipped = true; }
    },
    cam: () => { if (fc) freeCam = freeCam === "chase" ? "cabin" : freeCam === "cabin" ? "wide" : "chase"; else cycleCam(S); },
    drive: (go, turn) => { freeGo = go; freeTurn = turn; },
    dest: (id) => { if (!fc) return; dest = id ? places.find((p) => p.id === id && !p.gone) ?? null : null; reroute(); },
    getOut: () => {
      if (!fc || leaving) return;
      const P = me(), walking = !!foot && foot.mode() !== "car";
      const bay = walking ? places.find((p) => !p.gone && Math.hypot(p.x - P.x, p.z - P.z) <= FOOT_BAY_R) ?? null : bayAt(places, fc.x, fc.z, fc.v);
      if (bay?.built) leaving = bay.id;
    },
    boots: (st) => {
      bootsAt = st;
      if (!boots && st !== "gone") {
        const w = offsetAt(R, GATE_S - 2, ROAD_HALF + 2.6), p = offsetAt(R, GATE_S - 2, ROAD_HALF + 1.75), roof = new THREE.Box3().setFromObject(mine.tilt).max.y;
        boots = import("./jobBoots").then((m) => m.makeJobBoots(THREE, { loader, merge, scene, car: mine.tilt, roof: { y: roof - 0.05, z: -0.1 }, wall: { x: w.x, y: 0.89, z: w.z, h: w.h }, stand: p, aniso: prof.anisotropy ?? 4, thin: tier === "low" ? 0.012 : 0.008 }))
          .then((b) => { if (opts.isDead?.()) { b.dispose(); return null; } jobBoots = b; b.set(bootsAt); return b; }).catch((e) => { console.warn("the boots could not load", e); return null; });
        bootStand = { x: p.x, z: p.z };
      } else jobBoots?.set(st);
      return jobBoots?.spot() ?? bootStand;
    },
    map: () => (net ? { lines: net.lines, bounds: net.bounds, places: sited(), island: { x: R.island.x, z: R.island.z, r: R.island.r }, credit: "© OpenStreetMap contributors", ...mapLook(), tier, distTo: (id) => { const p = places.find((q) => q.id === id); return p && fc ? net!.path(fc.x, fc.z, p.x, p.z)?.length ?? null : null; } } : null),
    overlay: (d) => { overlay = d; overlayOpen = !!d; },
    pose: () => { if (!fc) return null; const P = me(); return { x: P.x, z: P.z, yaw: P.yaw, v: P.v, dest: dest?.id ?? null, route, routeN, mode: foot ? foot.mode() : "car", marks: foot ? foot.marks() : [] }; },
    foot,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, tier, fps }),
    dispose: () => {
      disposed = true;
      snd?.dispose();
      foot?.dispose();
      unpublish();
      ro.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      delete (window as any).__drive;
      nb?.dispose(); town?.dispose(); fx?.dispose();
      release(scene);
    },
  };
}

// ───────────────────────── helpers ─────────────────────────

/** A point `x` right… in the car's own frame (x left, y up, z forward) to the world. */
function local(yaw: number, p: any, x: number, y: number, z: number): number[] {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return [p.x + z * s + x * c, y, p.z + z * c - x * s];
}

/** Stretches of the route whose piece kind passes `f` ([from s, to s]). */
function spans(R: Route, f: (k: string) => boolean): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  for (const p of R.pts) {
    if (f(p.kind)) { if (start < 0) start = p.s; }
    else if (start >= 0) { out.push([start, p.s]); start = -1; }
  }
  if (start >= 0) out.push([start, R.length]);
  return out;
}

/** A strip along the road from s0 to s1, between offsets a and b (left +), at height y; v runs with the distance. */
function ribbon(T: any, R: Route, s0: number, s1: number, a: number, b: number, y: number, uOf?: (kind: string) => [number, number]) {
  const pos: number[] = [], uv: number[] = [], nrm: number[] = [];
  const step = 1.5;
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  let prev: number[] | null = null;
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * (i / n);
    const p = at(R, s);
    const [u0, u1] = uOf ? uOf(p.kind) : [0, 1];
    const L = offsetAt(R, s, b), Rr = offsetAt(R, s, a);
    const v = s / 8;
    const cur = [L.x, L.z, Rr.x, Rr.z, v, u0, u1];
    if (prev) {
      // two triangles (left edge u0 → right edge u1; b is the left (+) edge)
      const [lx0, lz0, rx0, rz0, v0, pu0, pu1] = prev; const [lx1, lz1, rx1, rz1, v1] = cur;
      pos.push(lx0, y, lz0, rx0, y, rz0, lx1, y, lz1, rx0, y, rz0, rx1, y, rz1, lx1, y, lz1);
      uv.push(pu0, v0, pu1, v0, pu0, v1, pu1, v0, pu1, v1, pu0, v1);
      for (let k = 0; k < 6; k++) nrm.push(0, 1, 0);
    }
    prev = cur;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  // winding: make the top face up
  const idx = g.getAttribute("position");
  for (let i = 0; i < idx.count; i += 3) {
    const ax = idx.getX(i), az = idx.getZ(i), bx = idx.getX(i + 1), bz = idx.getZ(i + 1), cx = idx.getX(i + 2), cz = idx.getZ(i + 2);
    const cr = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (cr > 0) { // clockwise from above = facing down in three's right-handed y-up: swap b and c
      const t = [idx.getX(i + 1), idx.getY(i + 1), idx.getZ(i + 1)];
      idx.setXYZ(i + 1, cx, idx.getY(i + 2), cz); idx.setXYZ(i + 2, t[0], t[1], t[2]);
      const U = g.getAttribute("uv"); const tu = [U.getX(i + 1), U.getY(i + 1)]; U.setXY(i + 1, U.getX(i + 2), U.getY(i + 2)); U.setXY(i + 2, tu[0], tu[1]);
    }
  }
  return g;
}

const stripUv = (g: any) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute?.("uv"); if (!h.getAttribute("color")) { /* filled by caller */ } return h; };
const fixUv = (g: any) => (g.index ? g.toNonIndexed() : g);

function paint(T: any, g: any, col: string) {
  const c = new T.Color(col);
  const n = g.getAttribute("position").count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute("color", new T.BufferAttribute(a, 3));
}

/** Asphalt with the lines: a white edge line each side, a dashed centre line; a clean column (u < 0.08) for junctions. */
function asphaltCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#5d6068"; g.fillRect(0, 0, 256, 512);
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 9000; i++) { const l = 28 + r() * 22; g.fillStyle = `hsla(225,4%,${l + 6}%,0.4)`; g.fillRect(r() * 256, r() * 512, 1 + r() * 1.5, 1 + r() * 1.5); }
  // tyre wear down each lane
  for (const x of [64, 192]) { const gr = g.createLinearGradient(x - 30, 0, x + 30, 0); gr.addColorStop(0, "rgba(30,30,32,0)"); gr.addColorStop(0.5, "rgba(30,30,32,0.22)"); gr.addColorStop(1, "rgba(30,30,32,0)"); g.fillStyle = gr; g.fillRect(x - 30, 0, 60, 512); }
  // the tone moves about: old tarmac is never one grey
  for (let i = 0; i < 34; i++) { const x = r() * 256, y = r() * 512, q = 26 + r() * 60, d = r() > 0.5; for (const oy of [0, 512, -512]) { const l = g.createRadialGradient(x, y + oy, 0, x, y + oy, q); const col = d ? "24,22,26" : "168,166,164"; l.addColorStop(0, `rgba(${col},0.13)`); l.addColorStop(1, `rgba(${col},0)`); g.fillStyle = l; g.fillRect(x - q, y + oy - q, q * 2, q * 2); } }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.45 ? "rgba(214,206,194,0.2)" : "rgba(10,10,12,0.2)"; g.fillRect(r() * 256, r() * 512, 1, 1); }
  g.fillStyle = "#efeadb";
  g.fillRect(28, 0, 4, 512); g.fillRect(224, 0, 4, 512);   // edge lines
  for (let y = 0; y < 512; y += 256) g.fillRect(125, y, 6, 128); // centre dashes: 2 m on, 2 m off (shorter ones run together at speed)
  // the paint is chipped where the wheels cross it
  for (let i = 0; i < 420; i++) { const x = [30, 128, 226][i % 3] + (r() - 0.5) * 8; g.fillStyle = "rgba(92,90,90,0.5)"; g.fillRect(x, r() * 512, 0.6 + r(), 0.6 + r()); }
  return c;
}


/** A hedge following the road (sides and top), its picture repeated every 2 m. */
function hedgeRibbon(T: any, R: Route, s0: number, s1: number, off: number, h: number, w: number) {
  const pos: number[] = [], uv: number[] = [];
  const n = Math.max(1, Math.ceil((s1 - s0) / 3));
  const pt = (s: number, o: number) => offsetAt(R, s, o);
  for (let i = 0; i < n; i++) {
    const sa = s0 + (s1 - s0) * (i / n), sb = s0 + (s1 - s0) * ((i + 1) / n);
    const ua = sa / 2, ub = sb / 2;
    const quad = (a0: any, b0: any, y0: number, y1: number, a1: any = a0, b1: any = b0, v0 = y0 / 2, v1 = y1 / 2) => {
      pos.push(a0.x, y0, a0.z, b0.x, y0, b0.z, b1.x, y1, b1.z, a0.x, y0, a0.z, b1.x, y1, b1.z, a1.x, y1, a1.z);
      uv.push(ua, v0, ub, v0, ub, v1, ua, v0, ub, v1, ua, v1);
    };
    const ia = pt(sa, off - w / 2 * Math.sign(off)), ib = pt(sb, off - w / 2 * Math.sign(off));
    const oa = pt(sa, off + w / 2 * Math.sign(off)), ob = pt(sb, off + w / 2 * Math.sign(off));
    quad(ia, ib, 0, h);                 // the face to the road
    quad(oa, ob, 0, h);                 // the far face
    quad(ia, ib, h, h, oa, ob, 0, w / 2); // the top
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** The home's light copies come facing +x at their own size: fit to a length, on the ground, centred. */
function fitCar(T: any, root: any, length: number) {
  root.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(root); const s = b.getSize(new T.Vector3());
  root.scale.multiplyScalar(length / Math.max(s.x, s.z));
  root.updateMatrixWorld(true);
  const b2 = new T.Box3().setFromObject(root); const c = b2.getCenter(new T.Vector3());
  // `root` is not yet in a parent: its own position moves it in its holder's space
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b2.min.y;
}

/** The fork at the end of the drive back: a signpost (Home / Casino / Shop) and the three roads. */
function buildFork(T: any, R: Route, propBox: (...a: any[]) => void, scene: any, tex: (cv: HTMLCanvasElement, rep?: [number, number]) => any) {
  const end = R.pts[R.pts.length - 1];
  const f = [Math.sin(end.h), Math.cos(end.h)], l = [Math.cos(end.h), -Math.sin(end.h)];
  const E = (fwd: number, left: number) => [end.x + f[0] * fwd + l[0] * left, end.z + f[1] * fwd + l[1] * left];
  const [sx, sz] = E(6, 4.6);
  propBox(0.14, 3.4, 0.14, sx, 1.7, sz, end.h, "#3b3f45");
  const sign = new T.Mesh(new T.PlaneGeometry(2.4, 1.5), new T.MeshStandardMaterial({ map: tex(forkSignCanvas()), roughness: 0.5, side: T.DoubleSide }));
  sign.position.set(sx, 2.6, sz); sign.rotation.y = end.h + Math.PI;
  scene.add(sign);
}

/** The drive in: on the compound road, a club sign on the left ("Training ground, next left") and, on Medium and
 *  up, the compound's hedge in the fog ahead; the drive fades out here and the real compound takes over. */
function buildRoadSign(T: any, R: Route, propBox: (...a: any[]) => void, scene: any, tex: (cv: HTMLCanvasElement, rep?: [number, number]) => any, club: string) {
  const p = offsetAt(R, R.gateS - 44, ROAD_HALF + 1.6);
  for (const d of [-0.9, 0.9]) { const q = offsetAt(R, R.gateS - 44 + d, ROAD_HALF + 1.6); propBox(0.1, 2.2, 0.1, q.x, 1.1, q.z, p.h, "#3b3f45"); }
  const sign = new T.Mesh(new T.PlaneGeometry(2.2, 1.2), new T.MeshStandardMaterial({ map: tex(roadSignCanvas(club)), roughness: 0.5, side: T.DoubleSide }));
  sign.position.set(p.x, 2.0, p.z); sign.rotation.y = p.h + Math.PI;
  scene.add(sign);
}

function roadSignCanvas(club: string): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 512; c.height = 280;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0f2f6b"; g.fillRect(0, 0, 512, 280);
  g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 264);
  g.fillStyle = "#ffffff"; g.textAlign = "center";
  g.font = "bold 40px system-ui, sans-serif"; g.fillText(club.toUpperCase().slice(0, 18), 256, 78);
  g.font = "bold 54px system-ui, sans-serif"; g.fillText("Training Ground", 256, 160);
  g.font = "bold 44px system-ui, sans-serif"; g.fillText("Next left ←", 256, 236);
  return c;
}

function forkSignCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 512; c.height = 320;
  const g = c.getContext("2d")!;
  g.fillStyle = "#14532d"; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.strokeRect(8, 8, 496, 304);
  g.fillStyle = "#ffffff"; g.font = "bold 52px system-ui, sans-serif"; g.textAlign = "left";
  g.fillText("← Home", 40, 95); g.fillText("↑ Casino", 40, 185); g.fillText("Shop →", 40, 275);
  return c;
}

/**
 * The in-car view: a moulded dashboard (soft-touch dark plastic, a binnacle over the dials in front of the
 * driver, vents, a centre screen), a three-spoke wheel, and the phone in a vent mount. The phone is the
 * game's phone (components/star/HousePhone: thin black frame, rounded glass), drawn here in 3D: its screen
 * shows the incoming call (`phone(glow, caller)`). Right-hand drive: the driver sits at −x.
 */
function buildCabin(T: any, mine: ReturnType<typeof rigCar>, RB: any, merge?: (g: any[]) => any) {
  const g = new T.Group();
  const soft = new T.MeshStandardMaterial({ color: "#26282d", roughness: 0.82 });
  const top = new T.MeshStandardMaterial({ color: "#1b1c20", roughness: 0.9 });
  const trim = new T.MeshStandardMaterial({ color: "#5d6168", roughness: 0.35, metalness: 0.6 });
  const leather = new T.MeshStandardMaterial({ color: "#151619", roughness: 0.6 });
  // the dash: a side profile (forward z, up y) extruded across the car
  const prof = new T.Shape();
  prof.moveTo(1.12, 0.98);                                    // under the windscreen
  prof.bezierCurveTo(0.95, 1.07, 0.78, 1.06, 0.66, 1.0);      // the top, rolling towards you
  prof.bezierCurveTo(0.6, 0.97, 0.58, 0.9, 0.6, 0.82);        // its face
  prof.lineTo(0.66, 0.6); prof.lineTo(1.12, 0.6); prof.closePath();
  const dashG = new T.ExtrudeGeometry(prof, { depth: 1.62, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 14 });
  dashG.rotateY(-Math.PI / 2); // the shape's x (forward) → +z, extruded along −x
  dashG.translate(0.81, 0, 0);
  g.add(new T.Mesh(dashG, soft));
  // the binnacle hood over the dials (driver's side)
  const hood = new T.Mesh(new RB(0.4, 0.07, 0.2, 3, 0.03), top);
  hood.position.set(-0.36, 1.07, 0.74); hood.rotation.x = 0.08; g.add(hood);
  // the dials: a glowing cluster behind the wheel
  const dcv = document.createElement("canvas"); dcv.width = 256; dcv.height = 96;
  {
    const x = dcv.getContext("2d")!; x.fillStyle = "#07080a"; x.fillRect(0, 0, 256, 96);
    for (const cx of [64, 192]) { x.strokeStyle = "#3ec5ff"; x.lineWidth = 4; x.beginPath(); x.arc(cx, 56, 34, Math.PI * 0.8, Math.PI * 2.2); x.stroke(); x.strokeStyle = "#ff5a3c"; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, 56); x.lineTo(cx + 24, 36); x.stroke(); }
    x.fillStyle = "#e8f6ff"; x.font = "bold 18px system-ui"; x.textAlign = "center"; x.fillText("D", 128, 62);
  }
  const dtex = new T.CanvasTexture(dcv); dtex.colorSpace = T.SRGBColorSpace;
  const dials = new T.Mesh(new T.PlaneGeometry(0.3, 0.11), new T.MeshBasicMaterial({ map: dtex, toneMapped: false }));
  dials.position.set(-0.36, 0.97, 0.69); dials.rotation.y = Math.PI; dials.rotation.x = -0.25; g.add(dials);
  // the centre screen (the route), two vents either side of it
  const scv = document.createElement("canvas"); scv.width = 256; scv.height = 160;
  {
    const x = scv.getContext("2d")!; const gr = x.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, "#0e2233"); gr.addColorStop(1, "#06121c"); x.fillStyle = gr; x.fillRect(0, 0, 256, 160);
    x.strokeStyle = "#2b6f9e"; x.lineWidth = 6; x.beginPath(); x.moveTo(30, 120); x.bezierCurveTo(90, 60, 150, 140, 226, 40); x.stroke();
    x.fillStyle = "#cfe9ff"; x.font = "bold 20px system-ui"; x.fillText("Training ground · 6 min", 14, 30);
  }
  const stex = new T.CanvasTexture(scv); stex.colorSpace = T.SRGBColorSpace;
  const scr = new T.Mesh(new T.PlaneGeometry(0.24, 0.15), new T.MeshBasicMaterial({ map: stex, toneMapped: false }));
  scr.position.set(0.12, 0.96, 0.64); scr.rotation.y = Math.PI; scr.rotation.x = -0.3; g.add(scr);
  // a brushed trim strip across the dash face, a darker lower face
  const strip = new T.Mesh(new T.BoxGeometry(1.5, 0.012, 0.01), trim); strip.position.set(0.05, 0.915, 0.6); g.add(strip);
  const lower = new T.Mesh(new T.BoxGeometry(1.55, 0.2, 0.02), top); lower.position.set(0, 0.76, 0.66); g.add(lower);
  for (const vx of [-0.05, 0.3]) {
    const vent = new T.Mesh(new T.BoxGeometry(0.13, 0.055, 0.02), leather); vent.position.set(vx, 0.875, 0.615); g.add(vent);
    for (let k = 0; k < 3; k++) { const slat = new T.Mesh(new T.BoxGeometry(0.12, 0.004, 0.012), trim); slat.position.set(vx, 0.86 + k * 0.015, 0.603); g.add(slat); }
  }
  // the windscreen frame: A-pillars, the roof's front edge, the mirror (the car's shell is see-through from inside)
  for (const x of [-0.82, 0.82]) { const p = new T.Mesh(new T.BoxGeometry(0.07, 0.8, 0.09), top); p.position.set(x, 1.38, 0.92); p.rotation.x = -0.6; p.rotation.z = x < 0 ? 0.08 : -0.08; g.add(p); }
  const roof = new T.Mesh(new T.BoxGeometry(1.75, 0.07, 0.55), top); roof.position.set(0, 1.74, 0.5); g.add(roof);
  const rmirror = new T.Mesh(new T.BoxGeometry(0.22, 0.06, 0.02), top); rmirror.position.set(0, 1.62, 0.62); g.add(rmirror);
  // the wheel: a thick leather rim, three spokes, the hub
  const wheel = new T.Group();
  wheel.add(new T.Mesh(new T.TorusGeometry(0.175, 0.024, 12, 40), leather));
  for (const a of [-Math.PI / 2, 0.15, Math.PI - 0.15]) { const sp = new T.Mesh(new T.BoxGeometry(0.15, 0.03, 0.02), soft); sp.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0); sp.rotation.z = a; wheel.add(sp); }
  const hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.065, 0.05, 24), soft); hub.rotation.x = Math.PI / 2; wheel.add(hub);
  const badge = new T.Mesh(new T.CircleGeometry(0.02, 20), trim); badge.position.z = -0.026; badge.rotation.y = Math.PI; wheel.add(badge);
  wheel.position.set(-0.36, 0.9, 0.5); wheel.rotation.x = -0.42;
  const column = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 0.25, 12), soft); column.rotation.x = Math.PI / 2 - 0.42; column.position.set(-0.36, 0.86, 0.6); g.add(column);
  g.add(wheel);
  // the mount on the centre vent: a short arm with a ball joint, a cradle with side grips
  const mx = -0.08, my = 1.06, mz = 0.58; // on the vent just left of the wheel, where a driver can reach it
  const arm = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.08, 10), trim); arm.position.set(mx, 0.93, mz - 0.01); g.add(arm);
  const ball = new T.Mesh(new T.SphereGeometry(0.015, 14, 10), trim); ball.position.set(mx, 0.97, mz - 0.015); g.add(ball);
  const phone = new T.Group();
  const cradle = new T.Mesh(new RB(0.09, 0.05, 0.012, 3, 0.004), leather); cradle.position.set(0, -0.06, 0.008); phone.add(cradle);
  for (const sx of [-1, 1]) { const grip = new T.Mesh(new T.BoxGeometry(0.008, 0.05, 0.016), leather); grip.position.set(sx * 0.041, -0.01, 0.004); phone.add(grip); }
  // the phone itself: thin dark frame, rounded corners, edge-to-edge glass
  phone.add(new T.Mesh(new RB(0.074, 0.156, 0.008, 4, 0.009), new T.MeshStandardMaterial({ color: "#1c1d21", roughness: 0.35, metalness: 0.5 })));
  const cv = document.createElement("canvas"); cv.width = 236; cv.height = 500;
  const ct = new T.CanvasTexture(cv); ct.colorSpace = T.SRGBColorSpace;
  const glass = new T.Mesh(new T.PlaneGeometry(0.068, 0.15), new T.MeshBasicMaterial({ map: ct, toneMapped: false, transparent: true }));
  glass.position.z = -0.0042; glass.rotation.y = Math.PI; phone.add(glass);
  phone.position.set(mx, my, mz - 0.02); phone.rotation.x = 0.18; phone.rotation.y = 0.35; // the glass faces the driver (−z), turned towards his seat
  g.add(phone);
  let last = "";
  const rr = (x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, R: number) => { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); };
  const draw = (glow: number, caller: string) => {
    const key = `${glow.toFixed(2)}|${caller}`;
    if (key === last) return; last = key;
    const x = cv.getContext("2d")!;
    x.clearRect(0, 0, 236, 500);
    rr(x, 0, 0, 236, 500, 30); x.save(); x.clip();
    if (glow < 0.1) { x.fillStyle = "#050607"; x.fillRect(0, 0, 236, 500); }
    else {
      const gr = x.createLinearGradient(0, 0, 0, 500); gr.addColorStop(0, "#1d3b2c"); gr.addColorStop(0.55, "#0f1d17"); gr.addColorStop(1, "#090d0b"); x.fillStyle = gr; x.fillRect(0, 0, 236, 500);
      x.textAlign = "center";
      x.fillStyle = "rgba(255,255,255,.75)"; x.font = "600 15px system-ui"; x.fillText("09:12", 118, 30);
      x.fillStyle = "#e5e7eb"; x.font = "500 15px system-ui"; x.fillText("mobile", 118, 82);
      x.fillStyle = "#ffffff"; x.font = "bold 30px system-ui"; x.fillText(caller.slice(0, 14), 118, 118);
      // the avatar, pulsing with the ring
      x.fillStyle = `rgba(34,197,94,${0.25 + 0.35 * glow})`; x.beginPath(); x.arc(118, 205, 56 + 8 * glow, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#16a34a"; x.beginPath(); x.arc(118, 205, 48, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#fff"; x.font = "bold 44px system-ui"; x.fillText((caller[0] ?? "?").toUpperCase(), 118, 221);
      // decline / accept
      x.fillStyle = "#ef4444"; x.beginPath(); x.arc(60, 420, 30, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#22c55e"; x.beginPath(); x.arc(176, 420, 30, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#fff"; x.font = "bold 13px system-ui"; x.fillText("Decline", 60, 470); x.fillText("Accept", 176, 470);
      x.strokeStyle = "#fff"; x.lineWidth = 5; x.lineCap = "round";
      x.beginPath(); x.moveTo(48, 424); x.lineTo(72, 424); x.stroke();
      x.beginPath(); x.arc(176, 420, 12, Math.PI * 0.8, Math.PI * 1.9); x.stroke();
    }
    x.restore();
    ct.needsUpdate = true;
  };
  draw(0.08, "");
  void mine;
  // join the still parts by material (one draw each): the cabin is ~30 small pieces
  if (merge) {
    g.updateMatrixWorld(true);
    const byMat = new Map<any, any[]>();
    const drop: any[] = [];
    g.traverse((o: any) => {
      if (!o.isMesh || o.material.map) return;
      let p = o.parent; while (p && p !== g) { if (p === phone) return; p = p.parent; }
      const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(geo.attributes)) if (k !== "position" && k !== "normal") geo.deleteAttribute(k);
      (byMat.get(o.material) ?? byMat.set(o.material, []).get(o.material)!).push(geo);
      drop.push(o);
    });
    for (const o of drop) o.parent.remove(o);
    for (const [m, geos] of Array.from(byMat.entries())) g.add(new T.Mesh(merge(geos), m));
  }
  return { group: g, phone: draw };
}


/**
 * The drive's event, built by the road (./events.ts): the zebra crossing with its beacons and the fan waving, the
 * speed camera and its 40 signs, the team-mate's car (the light copy of the sports car in the club's colour), the
 * broken-down car with its hazards, its bonnet up and a warning triangle, or the rain (falling streaks round the
 * camera, a grey sky). Only the one this drive has is built (the fan is one of the game's people: ./fan.ts).
 */
async function buildEventSet(T: any, S: DriveSession, R: Route, loader: any, tex: (cv: HTMLCanvasElement, rep?: [number, number]) => any, opts: DriveSceneOptions, tier: Quality3d, scene: any, look: { fog: any; hemi: any; sun: any; sky: any; crease?: (g: any, a: number) => any }) {
  const ev = S.event;
  const none = { update: (S2: DriveSession, camera: any) => { void S2; void camera; } };
  if (!ev || S.eventS < 0) return none;
  const g = new T.Group(); g.name = `event-${ev.id}`; scene.add(g);
  const mat = (c: string, o: any = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const put = (geo: any, m: any, s: number, off: number, y: number, yaw = 0) => { const p = offsetAt(R, s, off); const me = new T.Mesh(geo, m); me.position.set(p.x, y, p.z); me.rotation.y = p.h + yaw; g.add(me); return me; };
  const blink: any[] = [];
  let fan: import("./fan").DriveFan | null = null, fanT = -1, fanLast = "", mateRig: ReturnType<typeof rigCar> | null = null, rain: any = null;
  const crossS = S.eventS + CROSS_AHEAD;
  if (ev.id === "fan-crossing") {
    const white = mat("#f4f2ec", { roughness: 0.9 });
    for (let i = 0; i < 7; i++) put(new T.BoxGeometry(0.5, 0.012, 2.6), white, crossS, -ROAD_HALF + 0.5 + i * 1.0, 0.012);
    const pole = new T.CylinderGeometry(0.05, 0.05, 2.6, 8), globe = new T.SphereGeometry(0.17, 14, 10);
    const poleM = mat("#202226"), globeM = mat("#ff9a1f", { emissive: "#ff7a00", emissiveIntensity: 0.6 });
    for (const side of [1, -1]) { put(pole, poleM, crossS - 1.6, side * (ROAD_HALF + 0.4), 1.3); blink.push(put(globe, globeM, crossS - 1.6, side * (ROAD_HALF + 0.4), 2.7)); }
    // the fan: one of the game's people (a fan preset, a hoodie in the club's colour, a club scarf), on the crossing in
    // your lane, waving; you stop short of him; once you have stopped and answered he walks off to the pavement
    try {
      const { makeDriveFan } = await import("./fan");
      fan = await makeDriveFan(T, loader, { club: opts.names.club, kit: opts.kit, tier });
      g.add(fan.root);
    } catch (e) { console.warn("drive: the fan", e); fan = null; }
  } else if (ev.id === "speed-camera") {
    const cs = S.cameraS;
    const grey = mat("#6b7078");
    put(new T.CylinderGeometry(0.07, 0.07, 3.2, 8), grey, cs, ROAD_HALF + 1.1, 1.6);
    put(new T.BoxGeometry(0.62, 0.62, 0.5), mat("#f2c200", { roughness: 0.5 }), cs, ROAD_HALF + 1.1, 3.35);
    put(new T.BoxGeometry(0.3, 0.3, 0.05), mat("#15171b"), cs, ROAD_HALF + 1.1, 3.35).position.y = 3.35;
    // the 40 signs on the way to it
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
    x.fillStyle = "#ffffff"; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.lineWidth = 14; x.strokeStyle = "#d32222"; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke();
    x.fillStyle = "#111"; x.font = "bold 58px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("40", 64, 68);
    const signM = new T.MeshStandardMaterial({ map: tex(c), roughness: 0.5, side: T.DoubleSide });
    for (const sd of [S.eventS + 22, cs - 45]) {
      put(new T.CylinderGeometry(0.05, 0.05, 2.4, 8), grey, sd, ROAD_HALF + 1.2, 1.2);
      put(new T.CircleGeometry(0.42, 28), signM, sd, ROAD_HALF + 1.2, 2.5, Math.PI);
    }
  } else if (ev.id === "mate-race") {
    const gl: any = await loadGltfCached(loader, carFile("sports", true));
    mateRig = rigCar(T, gl.scene.clone(true), { creased: look.crease });
    repaint(T, mateRig.root, DRIVE_CARS.sports.paint, opts.kit.shirt);
    mateRig.root.visible = false;
    g.add(mateRig.root);
  } else if (ev.id === "breakdown") {
    const bs = S.eventS + BREAKDOWN_AHEAD;
    const body = "#8b8f78";
    const gl: any = await loadGltfCached(loader, "/star/home3d/car-family-lod.glb").catch(() => null);
    if (gl) {
      const inner = gl.scene.clone(true);
      fitCar(T, inner, 4.3);
      repaint(T, inner, DRIVE_CARS.family.paint, body);
      const root = new T.Group(); root.add(inner);
      const p = offsetAt(R, bs, ROAD_HALF + 1.5);
      root.position.set(p.x, 0, p.z); root.rotation.y = p.h - Math.PI / 2 + 0.12;
      g.add(root);
    }
    for (const [a, o] of [[2.15, 0.7], [2.15, -0.7], [-2.15, 0.7], [-2.15, -0.7]]) blink.push(put(new T.BoxGeometry(0.16, 0.1, 0.06), mat("#ff9a1f", { emissive: "#ff8a00", emissiveIntensity: 0 }), bs + a, ROAD_HALF + 1.5 + o, 0.78));
    // the warning triangle on the road edge just behind it (you pull up behind the triangle)
    const tri = new T.Shape(); tri.moveTo(-0.3, 0); tri.lineTo(0.3, 0); tri.lineTo(0, 0.52); tri.closePath();
    put(new T.ShapeGeometry(tri), new T.MeshStandardMaterial({ color: "#e0251b", emissive: "#5a0a05", side: T.DoubleSide }), bs - 3.6, ROAD_HALF - 0.3, 0.02, Math.PI);
  } else if (ev.id === "rain") {
    const N = tier === "low" ? 260 : 620;
    const pos = new Float32Array(N * 6);
    const rnd = (k: number) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < N; i++) { const x = (rnd(i) - 0.5) * 30, y = rnd(i + 0.5) * 14, z = (rnd(i + 0.25) - 0.5) * 30; pos.set([x, y, z, x + 0.05, y - 0.55, z], i * 6); }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    rain = new T.LineSegments(geo, new T.LineBasicMaterial({ color: "#d4dde6", transparent: true, opacity: 0, depthWrite: false }));
    rain.frustumCulled = false; rain.visible = false;
    scene.add(rain);
  }
  const fog0 = look.fog.color.clone(), hemi0 = look.hemi.intensity, sun0 = look.sun.intensity;
  const grey = new T.Color("#8d969e"), skyCol = new T.Color();
  return {
    update: (S2: DriveSession, camera: any) => {
      const t = S2.t;
      const on = Math.floor(t * 2.4) % 2 === 0;
      for (const b of blink) b.material.emissiveIntensity = on ? 1.4 : 0.05;
      if (fan) {
        fan.root.visible = Math.abs(S2.car.s - crossS) < 90;
        // on the crossing (in your lane) facing you; after you have stopped and answered, across to the pavement
        const from = Math.max(S2.helpAt, S2.eventSince);
        const k = S2.eventState !== "waiting" && S2.eventState !== "open" && S2.helpAt >= 0 ? Math.max(0, Math.min(1, (t - from) / FAN_CLEAR_S)) : 0;
        const off = 2.0 + (ROAD_HALF + 1.2 - 2.0) * k;
        const p = offsetAt(R, crossS - 0.2, off);
        fan.root.position.set(p.x, k >= 1 ? 0.12 : 0, p.z);
        const walking = k > 0 && k < 1;
        fan.root.rotation.y = walking ? p.h + Math.PI / 2 : k >= 1 ? p.h - Math.PI / 2 - 0.6 : p.h + Math.PI;
        const st = walking ? "walk" : "wave";
        if (st !== fanLast) { fanLast = st; fan.walk(walking); }
        if (fan.root.visible) fan.update(fanT < 0 ? 0 : t - fanT);
        fanT = t;
      }
      if (mateRig) {
        const m = S2.mateCar;
        mateRig.root.visible = !!m;
        if (m) {
          const q = offsetAt(R, Math.max(0, Math.min(R.length, m.s)), m.off);
          mateRig.root.position.set(q.x, 0, q.z); mateRig.root.rotation.y = q.h;
          for (const w of mateRig.wheels) w.node.rotation.x = m.s / mateRig.wheelR;
        }
      }
      if (rain) {
        const k = S2.rain;
        rain.visible = k > 0.01;
        if (rain.visible) {
          rain.material.opacity = 0.5 * k;
          // the streaks fall through a box that moves with the camera (wrapping every 14 m)
          rain.position.set(camera.position.x, camera.position.y - 7 + (14 - ((t * 16) % 14)), camera.position.z);
        }
        look.fog.color.copy(fog0).lerp(grey, 0.75 * k);
        look.hemi.intensity = hemi0 * (1 - 0.3 * k); look.sun.intensity = sun0 * (1 - 0.65 * k);
        if (k > 0.02) { skyCol.copy(fog0).lerp(grey, 0.85 * k); scene.background = skyCol; } else scene.background = look.sky;
      }
    },
  };
}
