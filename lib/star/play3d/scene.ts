/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * PLAY3D PICTURE — draws a play3d World in three.js. A view: it never
 * decides anything about the ball. Each frame it advances the World by the
 * real time passed (the World turns that into fixed steps), then puts the
 * people and the ball where the World says.
 *
 * People are the approved 3D people (people3d.ts — the 3D shop, garden and
 * training pitch's own), with the football clips (three3d/footballAnims.ts).
 * Every GLTFLoader goes through withMeshopt.
 *
 * Pitch metres → three: X = x − CX, Y = z (up), Z = y (out from the goal line).
 */
import { installAssetVersions } from "../three3d/assetUrl";
import { makeRealBall } from "../three3d/realBall";
import { CX, GOAL_H, GOAL_W, PEN_SPOT_Y, HALF_LEN } from "./constants";
import type { World } from "./world";
import { NORMAL, type Tricks } from "./tricks";
import type { P3, Act3 } from "./player";
import { loadPeople3d, makePerson3d, dressPerson3d, playerModelFor, relaxHands, toonHeadsFor, type Person3D, type FacePic, type PlayerModel, type PersonLook } from "../people3d";
import { people3dLook } from "../look3d";
import { matchPlayerStyle } from "../style3d/toon/matchLook";
import { TIER_PROFILES, quality3dTier, type Quality3d } from "../three3d/quality";
import { governScene } from "../three3d/governThree";
import { acquireRenderer, abandonedSceneError } from "../three3d/perf";
import { startArea3d, type Area3d } from "../houseLook/startArea3d";
import { withMeshopt } from "../three3d/meshopt";
import { addClips, clipInfo, ClipPlayer, loadAnims3d } from "../three3d/footballAnims";
import { smoothYaw, type YawState } from "../three3d/animBlend";
import { motionLook } from "../motionLook";
import { GAIT_BLEND, MAX_LOOP_RATE, gaitEdges, loopRate, pickGait, sameFootTime, speedsForPace, strideLoop, type Gait } from "../three3d/gait";
import type { KitColours } from "../shop3d/scene";
import { makeWorldSeek } from "../frameStep";
import { makePracticeCam, setPeek, stepPracticeCam, type PlayState } from "../three3d/practiceCam";
import { DRILL_VIEW_FOV, drillViewPose, type DrillView } from "../three3d/drillView";
import { showBody } from "../three3d/viewCam";
import { likenessLook, type Likeness, type LikenessLook } from "../people/likeness";
import { yourHairOf } from "../style3d/toon/yourHair";

export interface Play3DPerson {
  skin: string; hair: string; hairStyle?: "short" | "long" | "buzz" | "none"; face?: FacePic | null;
  /** Optional (highlights v2): his own kit, painted extras (sleeves, armband) and smart clothes, as people3d takes them. Unset: as before. */
  kit?: KitColours; accessories?: PersonLook["accessories"]; suit?: PersonLook["suit"]; grey?: number;
  /**
   * Optional: who he looks like, in four words (lib/star/people/likeness.ts: skinTone, hairColour, hairStyle,
   * facialHair). Sets his head (the story work's re-shaped heads too), modelled hair, beard and skin; `skin` and
   * `hair` above are then ignored. Unset: as before.
   */
  likeness?: Likeness;
}
export interface Play3DLook {
  /** Your side's training top. */
  kit: KitColours;
  /** Anyone not on your side (a keeper is in his own). */
  oppKit?: KitColours;
  keeperKit?: KitColours;
  /** A colour per side, by team number (training bibs: Wembley gives every man or pair his own). Falls back to oppKit. */
  teamKits?: Record<number, KitColours>;
  people: Record<string, Play3DPerson>;
}
export type CameraMode = "chase" | "pair" | "practice";
/** The practice-arena camera's brief, per frame (../three3d/practiceCam.ts): what to keep in shot with you, and whether a cross in the air is to be tracked. */
export type PracticeFraming = (world: World) => { target: { x: number; y: number }; trackBall?: boolean; /** Free Roam: frame the play (practiceCam.ts play mode). */ play?: PlayState };

/** A camera set from outside (the Style Testing page's fixed tilt): three.js coordinates. */
export type Play3DRig = (world: World) => { pos: [number, number, number]; look: [number, number, number]; heading: number; fov?: number; /** The rig smooths (and cuts) itself: no extra easing here. */ own?: boolean };

/** What onBuilt hands a caller that dresses the picture itself (Style Testing). */
export interface Play3DBuilt {
  THREE: any;
  scene: any;
  root: any;
  renderer: any;
  camera: any;
  bodies: { p: Person3D; who: P3 }[];
  ball: any;
}

export interface Play3DController {
  /** Which way the camera looks, as a pitch-plane angle (0 = +x): the screen maps the stick and the drag with it. */
  heading(): number;
  /** Look round (practice camera): radians, ±40° at most; 0 springs back. */
  peek(a: number): void;
  /** First person | over the shoulder | wide (../three3d/drillView.ts): the camera only; eased over half a second. */
  setView(v: DrillView): void;
  /** The pitch point under a screen point (px inside the picture), or null if it is above the horizon. */
  ground(x: number, y: number): { x: number; y: number } | null;
  setActive(on: boolean): void;
  /** The man drawn under a tap at (x, y) px inside the picture (nearest within a thumb's width), or null. */
  pick(x: number, y: number): string | null;
  /** Where a man is on screen (px in the picture); off = out of the picture, x/y then clamped to its edge (his marker). null if he is off the pitch. */
  screen(id: string): { x: number; y: number; off: boolean } | null;
  /** Where the ball is on screen (px in the picture), or null if it's behind the camera. */
  ballScreen(): { x: number; y: number } | null;
  /** Frame stepping (dev, lib/star/frameStep.ts): stop the real-time loop and run exactly `dt` seconds, drawing if asked. */
  step(dt: number, draw: boolean): void;
  dispose(): void;
}

const P = (x: number, y: number, z: number): [number, number, number] => [x - CX, z, y];
/** A tap this close (px) to a man's drawn body picks him (a pass to him). */
const PICK_PX = 46;
/** A team-mate out of the picture gets a marker this far (px) inside the edge. */
const EDGE_PX = 26;
/** Look H's pixel ratio cap per tier (the tier's own cap is for the garden and shop's busier scenes). */
const SHARP_PIXEL_RATIO: Record<Quality3d, number> = { low: 1.25, medium: 2, high: 2 }; // High was 2.5: no sharper to the eye, 1.56× the pixels (9 Oct 2026)
/** Look H's chase camera: metres behind and up, where it looks (metres ahead, height), field of view tall / wide. Old: 7.5 back, 3.6 up, 6 ahead at 0.9, 58° / 48°. */
const CHASE_SHARP = { back: 6.2, up: 2.7, ahead: 10, lookUp: 0.9, fovTall: 56, fovWide: 44, lean: 0.32 };
const yawOf = (facing: number) => Math.PI / 2 - facing;
/** The chase camera's turn: at most this fast (rad/s; 75°/s), easing in at this rate (1/s), ignoring a turn smaller than the dead zone (rad; 4°). */
export const CAM_TURN_MAX = (75 * Math.PI) / 180;
export const CAM_TURN_EASE = 1.6;
export const CAM_DEADZONE = (4 * Math.PI) / 180;

export async function createPlay3DScene(
  container: HTMLElement, world: World, look: Play3DLook,
  opts: {
    camera: CameraMode; quality?: Quality3d; onFrame?: (dt: number) => void;
    /** The practice camera's framing (camera "practice"). Default: you and the goal. */
    practice?: PracticeFraming;
    /** Optional (Style Testing only): a fixed camera instead of `camera`. */
    rig?: Play3DRig;
    /** Optional: the view to open in (../three3d/drillView.ts). Default: over the shoulder, the drill's own camera. */
    view?: DrillView;
    /** Optional: no sky, lights, grass, lines, goal or hedge — the caller builds its own world round the people and the ball. */
    bare?: boolean;
    /** Optional (look H): draw at the screen's real pixel ratio (capped per tier) and use the close behind-the-player camera. */
    sharp?: boolean;
    /** Optional: draw the frame yourself (post-processing). Default renderer.render. */
    draw?: (renderer: any, scene: any, camera: any) => void;
    /** Optional: called once everything is made, before the first frame. */
    onBuilt?: (ctx: Play3DBuilt) => void;
    /** Optional: the phone took the 3D away (a lost WebGL context). The caller rebuilds (three3d/autoHeal.ts). */
    onContextLost?: () => void;
    /** Optional: the screen was closed while this was still loading: stop before taking the one renderer. */
    isDead?: () => boolean;
  },
): Promise<Play3DController> {
  const tier = opts.quality ?? quality3dTier();
  const prof = TIER_PROFILES[tier];
  const THREE: any = await import("three");
  await installAssetVersions(); // every file this place asks for by its versioned address (three3d/assetUrl.ts)
  const { GLTFLoader }: any = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const SkeletonUtils: any = await import("three/examples/jsm/utils/SkeletonUtils.js");
  const SK = SkeletonUtils.default ?? SkeletonUtils;

  const loader = new GLTFLoader();
  await withMeshopt(loader);
  const body = people3dLook();
  const models = new Map<PlayerModel, any>();
  const want = new Set<PlayerModel>(world.players.map((p) => playerModelFor(look.people[p.id]?.hairStyle)));
  // a likeness picks his head (and modelled hair) itself: those heads are loaded too
  const liked = new Map<string, LikenessLook>();
  for (const p of world.players) { const lk = look.people[p.id]?.likeness; if (lk && p !== world.you()) liked.set(String(p.id), likenessLook(lk, String(p.id), { meshes: true, shapes: true })); }
  const headsWanted = () => Array.from(new Set([...toonHeadsFor(world.players.filter((p) => !liked.has(String(p.id))).map((p) => ({ who: String(p.id), you: p === world.you() }))), ...Array.from(liked.values()).map((l) => l.head)]));
  const [animG] = await Promise.all([
    loadPeople3d(loader, "anims", body),
    // only the heads on this pitch (toonHeadsFor; Style A)
    ...Array.from(want).map(async (m) => { models.set(m, await loadPeople3d(loader, m, body, headsWanted(), matchPlayerStyle())); }),
  ]);
  const fb: any = await loadAnims3d(loader, "football").catch((e) => { console.error("football clips failed to load", e); return null; });

  // sharp (look H): the full screen's pixels, capped per tier (a 3x phone at Medium draws 2x, not 1.25x)
  // closed while its files loaded (3D places audit P1, 28 Nov 2026): never take the canvas from the place on screen
  if (opts.isDead?.()) throw abandonedSceneError();
  // The drill's own pitch (not bare) is on the HOUSE LOOK by day (lib/star/houseLook: the garden's day sky light,
  // sun, haze and finishing pass); its own governor stays (governScene below), so the helper's is off. A bare
  // scene is Look H's (style3d/real/play3dH.ts): the caller brings its look, this only starts the tone curve.
  const area: Area3d | null = opts.bare ? null : await startArea3d(THREE, container, {
    area: "drills", lighting: "day", quality: tier, wide: true, govern: false,
    own: { fog: { color: "#e3d3b6", near: 70, far: 220 }, reason: "3D drills: a half pitch, the goal 30 to 50 m from the camera, so the haze starts at 70 m, not the garden's 30 m (the hedge and trees went milky)" },
  });
  /** The goal and net, in one piece on its line, so a trick can size it (./tricks.ts). */
  let goalG: any = null;
  const { renderer, release, isOwner } = area ?? acquireRenderer(THREE, container, opts.sharp ? { ...prof, maxPixelRatio: SHARP_PIXEL_RATIO[tier] } : prof);
  // the phone took the 3D away (audit P2): say so, so the drill rebuilds its picture (the drill itself lives on in the World)
  let lostOnce = false;
  const onLost = (e: Event) => { e.preventDefault(); if (lostOnce) return; lostOnce = true; opts.onContextLost?.(); };
  renderer.domElement.addEventListener("webglcontextlost", onLost);
  if (!area) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = prof.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  const scene = area?.scene ?? new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  if (area) {
  // the house's day sun, placed for the half pitch (from behind the camera's left, as before)
  const sun = area.sun;
  sun.position.set(-18, 30, 30).normalize().multiplyScalar(50).add(new THREE.Vector3(0, 0, 20));
  sun.target.position.set(0, 0, 20);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 140 });

  // ── The half pitch: the house lawn, a pitch mown in 4 m stripes across it (stripedGround runs its stripes
  // along its second side: turned a quarter) ──
  const { loadHouseMaterials, groundGeometry, stripedGround } = await import("../houseLook/materials");
  const mats = await loadHouseMaterials(THREE, { area: "drills", tier: area.tier, anisotropy: prof.anisotropy, photos: ["lawn", "trees"] });
  const base = new THREE.Mesh(groundGeometry(THREE, 400, 400, { tones: 0.07, cell: 8 }), mats.lawn({ tones: true }));
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow = true;
  root.add(base);
  const pitchG = new THREE.Mesh(stripedGround(THREE, 66, 80, { stripe: 4, stripeK: 0.3, cell: 4 }), mats.pitch());
  pitchG.rotation.x = -Math.PI / 2;
  pitchG.rotation.z = Math.PI / 2;
  pitchG.position.set(0, 0.004, 27);
  pitchG.receiveShadow = true;
  root.add(pitchG);
  const lineMat = new THREE.MeshBasicMaterial({ color: "#f4f6f2" });
  const LW = 0.12;
  const strip = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len + LW, LW), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(z2 - z1, x2 - x1);
    m.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2);
    root.add(m);
  };
  if (world.goal) {
    strip(-34, 0, 34, 0);
    strip(-34, 0, -34, HALF_LEN); strip(34, 0, 34, HALF_LEN); strip(-34, HALF_LEN, 34, HALF_LEN);
    const six = GOAL_W / 2 + 5.5, box = GOAL_W / 2 + 16.5;
    strip(-six, 0, -six, 5.5); strip(six, 0, six, 5.5); strip(-six, 5.5, six, 5.5);
    strip(-box, 0, -box, 16.5); strip(box, 0, box, 16.5); strip(-box, 16.5, box, 16.5);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), lineMat);
    spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.012, PEN_SPOT_Y); root.add(spot);
    const half = Math.acos((16.5 - PEN_SPOT_Y) / 9.15);
    const arc = new THREE.Mesh(new THREE.RingGeometry(9.15 - LW / 2, 9.15 + LW / 2, 48, 1, Math.PI / 2 - half, half * 2), lineMat);
    arc.rotation.x = -Math.PI / 2; arc.rotation.z = Math.PI; arc.position.set(0, 0.012, PEN_SPOT_Y); root.add(arc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(9.15 - LW / 2, 9.15 + LW / 2, 64, 1, 0, Math.PI), lineMat);
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI; ring.position.set(0, 0.012, HALF_LEN); root.add(ring);

    // the goal and net
    goalG = new THREE.Group();
    root.add(goalG);
    const frameMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35 });
    const R = 0.06, HW = GOAL_W / 2, D = 1.9;
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(R, R, GOAL_H + R, 14), frameMat);
      post.position.set(sx * HW, (GOAL_H + R) / 2, 0); post.castShadow = true; goalG.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(R, R, GOAL_W + 2 * R, 14), frameMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true; goalG.add(bar);
    const pts: number[] = [];
    const seg = (a: number[], b: number[]) => pts.push(...a, ...b);
    const G = 0.25;
    for (let x = -HW; x <= HW + 1e-6; x += G) seg([x, GOAL_H, 0], [x, 0, -D]);
    for (let t = 0; t <= 1 + 1e-6; t += G / Math.hypot(D, GOAL_H)) { const y = GOAL_H * (1 - t), z = -D * t; seg([-HW, y, z], [HW, y, z]); }
    for (const sx of [-1, 1]) {
      for (let z = 0; z >= -D - 1e-6; z -= G) seg([sx * HW, 0, z], [sx * HW, GOAL_H * (1 + z / D), z]);
      for (let y = 0; y <= GOAL_H + 1e-6; y += G) seg([sx * HW, y, 0], [sx * HW, y, -D * (1 - y / GOAL_H)]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    goalG.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 })));
  } else {
    // two cones either side of where you stand: a training patch
    const coneMat = new THREE.MeshStandardMaterial({ color: "#ff7a1a", roughness: 0.6 });
    for (const [x, z] of [[-6, 19], [6, 19], [-6, 25], [6, 25]]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 14), coneMat);
      c.position.set(x, 0.17, z); c.castShadow = true; root.add(c);
    }
  }
  // ── Past the pitch: the HOUSE SCENERY and GROUND, shared with the crossbar challenge (houseLook/areaGround.ts):
  // the sky, the hedges where the old dark boxes were, the garden's trees, far fields, grime at the hedges' foot ──
  const { trainingPitchSurrounds } = await import("../houseLook/areaGround");
  const { gd } = await trainingPitchSurrounds(THREE, scene, { area: "drills", tier: area.tier, look: area.look, sun, mats, side: { x: 44, z0: -15, z1: 75, h: 3.2 }, seed: 17 });
  if (world.goal) {
    // the goalmouth and the penalty spot worn to earth, the edge of the box where everyone shoots from
    gd.mark("scuff", 0, 1.3, 4.2, { stretch: 0.55, opacity: 0.8 });
    gd.mark("scuff", 0, 3.4, 2.6, { stretch: 0.8, opacity: 0.45, turn: 1 });
    gd.mark("scuff", 0, PEN_SPOT_Y, 1.3, { opacity: 0.5 });
    gd.mark("scuff", 0, 17.5, 3.2, { stretch: 0.5, opacity: 0.3, turn: Math.PI / 2 });
  } else {
    // the training patch between the cones, worn
    gd.mark("scuff", 0, 22, 4.5, { stretch: 0.6, opacity: 0.25, turn: Math.PI / 2 });
  }
  gd.done();
  }

  // ── The ball ──
  // the real ball: 12 black pentagons, 20 white hexagons (three3d/realBall.ts)
  const ball = new THREE.Group();
  { const s = makeRealBall(THREE, 0.11); s.castShadow = true; ball.add(s); }
  root.add(ball);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.32, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  // ── Rings on the grass (World.markers: a cross's landing spot …) ──
  const rings: any[] = [];
  const syncMarkers = () => {
    const ms = world.markers;
    while (rings.length < ms.length) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1, 40), new THREE.MeshBasicMaterial({ color: "#facc15", transparent: true, opacity: 0.85, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      root.add(m);
      rings.push(m);
    }
    rings.forEach((r, i) => {
      const m = ms[i];
      r.visible = !!m;
      if (!m) return;
      r.position.set(m.x - CX, 0.012, m.y);
      r.scale.setScalar(m.r ?? 1);
      r.material.color.set(m.color && !m.color.startsWith("rgba") ? m.color : "#facc15");
      r.material.opacity = m.color?.startsWith("rgba") ? 0.45 : 0.9;
    });
  };
  // ── The pass ring: under the team-mate a tap would pass to (World.aimMate) ──
  const aimRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8, depthWrite: false }));
  aimRing.rotation.x = -Math.PI / 2;
  aimRing.renderOrder = 2;
  aimRing.visible = false;
  root.add(aimRing);
  let aimT = 0;
  const syncAim = (dt: number) => {
    const m = world.get(world.aimMate);
    aimRing.visible = !!m && m.active;
    if (!m) return;
    aimT += dt;
    aimRing.position.set(m.x - CX, 0.014, m.y);
    aimRing.scale.setScalar(1 + 0.08 * Math.sin(aimT * 6));
  };
  let lastBall = new THREE.Vector3(...P(world.ball.x, world.ball.y, world.ball.z));
  /** The sizes on screen now, on their way to World.tricks' (a quarter of a second, so nothing jumps). null = no tricks. */
  let seen: Tricks | null = null;
  let lead = 0, leadDir = 0;
  const placeBall = () => {
    const big = seen?.ballSize ?? 1;
    const b = world.ball;
    const v = new THREE.Vector3(...P(b.x, b.y, b.z));
    const d = v.distanceTo(lastBall);
    if (d > 1e-4 && d < 3) {
      const axis = new THREE.Vector3().subVectors(v, lastBall).cross(new THREE.Vector3(0, 1, 0)).normalize().negate();
      if (axis.lengthSq() > 0) ball.rotateOnWorldAxis(axis, d / (0.11 * big));
    }
    lastBall = v;
    ball.position.copy(v);
    if (seen) {
      ball.scale.setScalar(big); ball.position.y += 0.11 * (big - 1);
      // a big ball at his feet sits out in front of him, never through his legs
      const at = world.get(world.owner ?? ""), want = at ? Math.max(0, 0.11 * (big - 1) + 0.1 * Math.min(1, big - 1)) : 0;
      lead += (want - lead) * 0.2;
      if (at) leadDir = at.facing;
      ball.position.x += Math.cos(leadDir) * lead; ball.position.z += Math.sin(leadDir) * lead;
    }
    shadow.position.set(v.x, 0.008, v.z);
    const k = Math.max(0.35, 1 - v.y / 4);
    shadow.scale.setScalar(k * big);
    shadow.material.opacity = 0.32 * k;
  };

  // ── The people ──
  type Body = {
    p: Person3D; play: ClipPlayer; who: P3; state: string;
    /** The act last seen (a fresh one starts its clip). */
    lastAct?: Act3; lastActT: number;
    /** Seconds left of the one-off clip playing. */
    onceLeft: number;
    /** The nudge that puts the clip's contact point on the ball, held to the contact then faded. */
    off: any; offHold: number; offFade: number;
    /** The one-off playing was started early, for a ball seen coming. */
    antic?: boolean;
    offRamp: number;
    /** Body size against the clips' capture actor (hips over hips): a loop's own speed × this. */
    k: number;
    /** The facing shown: eases round instead of snapping (three3d/animBlend.ts smoothYaw). */
    ys: YawState; lastX: number; lastY: number;
  };
  const bodies: Body[] = [];
  for (const who of world.players) {
    const lk = look.people[who.id] ?? { skin: "#c68642", hair: "#1b120c", hairStyle: "short" };
    const g = models.get(playerModelFor(lk.hairStyle));
    const ll = liked.get(String(who.id));
    const p: Person3D = makePerson3d(THREE, SK, g, animG, { outline: prof.outlines ? 0.006 : 0, castShadow: prof.shadows, who: String(who.id), you: who === world.you(), ...(ll ? { toonHead: ll.head } : {}) });
    const kit = who.keeper ? (look.keeperKit ?? { shirt: "#16a34a", trim: "#0b3d1d" })
      : who.team === 0 ? look.kit
      : (look.teamKits?.[who.team] ?? look.oppKit ?? { shirt: "#dc2626", trim: "#ffffff" });
    dressPerson3d(THREE, p, { skin: ll?.skin ?? lk.skin, hair: ll?.hair ?? lk.hair, kit: lk.kit ?? kit, number: null, face: lk.face ?? null, accessories: lk.accessories, suit: lk.suit, grey: lk.grey,
      ...(ll ? { hairCut: ll.hairCut, browDark: ll.browDark, hairMesh: ll.hairMesh } : {}) });
    relaxHands(THREE, p);
    if (fb) addClips(THREE, p, fb);
    root.add(p.root);
    const play = new ClipPlayer(THREE, p.actions);
    play.play("idle", { fade: 0 });
    const hipsRest = p.rest.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y;
    const fbHipsY = (fb?.scene?.userData?.hipsY as number | undefined) ?? 0;
    const k = fbHipsY > 0 ? hipsRest / fbHipsY : 1;
    bodies.push({ p, play, who, state: "idle", lastActT: 9, onceLeft: 0, off: new THREE.Vector3(), offHold: 0, offFade: 0, offRamp: 0, k, ys: { yaw: yawOf(who.facing), vel: 0 }, lastX: who.x, lastY: who.y });
  }

  /**
   * Which clip, from what he is doing. The World's `act` is the last thing
   * he did and how long ago; the rest is running speed and whether he has
   * the ball. Every move is its own hand-made clip (tools/anims3d/clips.py).
   *
   * Timing: the World sets `act` at the instant the ball is met, so a move
   * starts at the clip's measured contact frame (the file says when:
   * clipInfo().contact) plus however long ago that was: the foot or head is on
   * the ball the frame it leaves. A ball coming to a man (a cross, a pass) is
   * seen coming: the clip starts early, timed so its contact frame lands when
   * the ball gets to him, wind-up and all, and is put back on time if the real
   * touch comes a little early or late. His body is nudged so the clip's
   * measured contact point (`contactPoint`) sits on the ball; the nudge fades
   * out after the contact.
   * A keeper's dive is driven by the World's own dive progress, so his hands
   * are at full stretch exactly when the World says they are.
   */
  type Once = { clip: string; lead: number; speed?: number; align?: "flat" | "full"; from?: number };
  /** Strikes and touches are pinned to the contact; the rest (celebrations, keepy-ups' old clip) start where `lead` says. */
  const PINNED = new Set(["shot_r", "volley", "header_stand", "header_diving", "pass", "pass_inside", "pass_lofted", "first_touch", "thigh_control", "chest_control", "poke_tackle", "sliding_tackle", "high_claim", "throw_out"]);
  const info = (n: string) => clipInfo(fb, n);
  const loopSpeed: Record<string, number> = { jog: 3.2, sprint: 7.4, dribble_run: 4.6, celebrate_safe: 3.4, slump_walk: 1.15 };
  /**
   * Motion: Mocap (Settings → Look): walk → jog → run → sprint by speed
   * (three3d/gait.ts), each loop at the speed its own feet go, the new loop
   * on the same foot. Old: jog and sprint only, exactly as before.
   */
  const gaitsOn = motionLook() === "mocap" && !!fb && ["walk", "jog", "run", "sprint"].every((n) => fb.animations?.some((a: any) => a.name === n));
  const LOCO = new Set(["walk", "jog", "run", "sprint", "dribble_run"]);
  /** Team-mates and opponents (the old speeds: jog 4.2, sprint 7–9 m/s). */
  const AI_EDGES: [number, number, number, number] = [0.35, 1.9, 4.0, 5.6];
  for (const n of Object.keys(loopSpeed)) { const s = info(n)?.speed; if (typeof s === "number") loopSpeed[n] = s; }
  /**
   * Motion: Mocap: walk / jog / run / sprint are not picked one at a time any
   * more but mixed by his real speed on one stride clock (ClipPlayer.loco,
   * three3d/animBlend.ts): no flicker on a gait edge, the feet at ground
   * speed, the same foot down through every change (9 Oct 2026, "clean
   * animations in every mode"). The dribble run, keepers and one-offs are as before.
   */
  const LOCO_LOOPS = ["walk", "jog", "run", "sprint"];
  const GAIT_STATES = new Set(["idle", "walk", "jog", "run", "sprint"]);
  if (gaitsOn) for (const b of bodies) b.play.setLoco(LOCO_LOOPS.map((n) => ({ name: n, speed: ((info(n)?.speed as number | undefined) ?? 0) * b.k })), "idle");
  /** The fastest loop he may show: no sprint loop for you unless you really sprint (new feel). */
  const locoTop = (b: Body) => (b.who.human && world.newFeel && !b.who.sprinting ? 2 : undefined);
  const partOf = (z: number) => (z < 0.6 ? "foot" : z < 1.0 ? "thigh" : z < 1.55 ? "chest" : "head");

  /** The one-shot for a fresh act (null: keep running/standing as he is). */
  const onceFor = (b: Body, sp: number, ballZ: number): Once | null => {
    const w = b.who;
    switch (w.act) {
      // a left-footed finish (goal recreation v2 sets leftFoot): the real left-foot strike, not a mirrored body
      case "shot": return (w as { leftFoot?: boolean }).leftFoot && b.play.has("kick_l") ? { clip: "kick_l", lead: 0.05, align: "flat" } : { clip: "shot_r", lead: 0.05, align: "flat" };
      case "volley": return { clip: "volley", lead: 0.05, align: "flat" };
      case "header":
        // flying in at a ball not far above the ground: a diving header; else up for it
        return sp > 3.2 && ballZ < 1.7 ? { clip: "header_diving", lead: 0.06, align: "full" } : { clip: "header_stand", lead: 0.06, align: "full" };
      // the mocap set has a real side-foot pass; the old set has its drill clip
      case "pass": return b.play.has("pass_inside") ? { clip: "pass_inside", lead: 0.05, align: "flat" } : { clip: "pass", lead: 0.05, speed: 1.2, align: "flat" };
      case "loft": return { clip: "pass_lofted", lead: 0.05, align: "flat" };
      case "touch": {
        // a touch while running with it is the dribble's own (dribble_run has it)
        if (world.owner === w.id && sp > 1.2) return null;
        const part = partOf(ballZ);
        if (part === "foot") return sp > 2.5 ? null : { clip: "first_touch", lead: 0.05, align: "flat" };
        if (part === "thigh") return { clip: "thigh_control", lead: 0.05, align: "flat" };
        if (part === "chest") return { clip: "chest_control", lead: 0.06, align: "flat" };
        return { clip: "header_stand", lead: 0.06, align: "full" };
      }
      case "tackle": return sp > 3.5 ? { clip: "sliding_tackle", lead: 0.12, align: "flat" } : { clip: "poke_tackle", lead: 0.06, align: "flat" };
      // keepy-ups: the juggle clip's right-foot touch; a thigh touch is the thigh's own move
      case "juggle-foot": return { clip: "juggle", lead: 0, from: 0.18, speed: 1.2 };
      case "juggle-thigh": return { clip: "thigh_control", lead: 0, align: "flat" };
      case "catch": return ballZ > 1.7 ? { clip: "high_claim", lead: 0.08, align: "full" } : null;
      case "throw": return { clip: "throw_out", lead: 0.1 };
      case "celebrate": return { clip: "celebrate_fist", lead: 0 };
      case "slump": return { clip: "frustrated", lead: 0 };
      default: return null;
    }
  };

  /** What he does when nothing one-off is playing. */
  const loopFor = (b: Body, sp: number): string => {
    const w = b.who;
    if (!w.active && w.sideline) {
      if (w.act === "celebrate" && sp > 0.35) return "celebrate_safe";
      if (w.act === "slump" && sp > 0.15) return "slump_walk";
    }
    if (w.keeper) {
      if (world.owner === w.id) return "hold";
      return sp > 2.5 ? "jog" : "ready_shuffle";
    }
    if (gaitsOn) {
      // you: the gait edges are your own speeds, and the sprint loop only while you really sprint
      // new feel: everyone's edges are his own pace's speeds (the computer players move on your rules)
      const edges = world.newFeel ? gaitEdges(speedsForPace(w.skills.pace)) : AI_EDGES;
      let g: string = pickGait(b.state, sp / b.k, edges);
      if (w.human && world.newFeel && g === "sprint" && !w.sprinting) g = "run";
      if (w.human && world.newFeel && w.sprinting && (g === "run" || b.state === "sprint") && sp / b.k > edges[2]) g = "sprint";
      if (world.owner === w.id && sp > 1.2 && g === "jog") return "dribble_run";
      // never past 1.3× a loop's own speed: faster than that, the longer stride of the next loop up
      if (g !== "idle") g = strideLoop(g as Gait, sp, (n) => info(n)?.speed as number | undefined, b.k).loop;
      return g;
    }
    if (sp < 0.35) return "idle";
    if (world.owner === w.id && sp > 1.2) return "dribble_run";
    return sp > 5.4 ? "sprint" : "jog";
  };

  const R3 = new THREE.Vector3();
  /** Where the clip's measured contact point is now, in the world (his frame → three). */
  const contactWorld = (b: Body, cp: [number, number, number]) => {
    const yaw = b.ys.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
    return R3.set(b.who.x - CX + cp[0] * c + cp[2] * s, cp[1], b.who.y - cp[0] * s + cp[2] * c);
  };

  /**
   * Start a one-off. `ago`: how long ago the ball was met (a pinned clip
   * starts that far past its contact frame). `early`: the ball is still
   * coming and gets to him in this many seconds (the clip starts that far
   * before its contact frame). A clip already playing because the ball was
   * seen coming is put back on time, not restarted.
   */
  const startOnce = (b: Body, o: Once, ball: { x: number; y: number; z: number }, ago: number, early?: number) => {
    const ci = info(o.clip);
    if (!ci || !b.play.has(o.clip)) return false;
    const contact = ci.contact ?? 0;
    const sp1 = o.speed ?? 1;
    const pinned = PINNED.has(o.clip);
    const from = early !== undefined ? Math.max(0, contact - early * sp1)
      : pinned ? Math.min(ci.duration, contact + ago * sp1) : o.from ?? Math.max(0, contact - o.lead);
    if (b.state === `once:${o.clip}` && early === undefined && b.antic) {
      // seen coming: put it back on time, keep the nudge it already has
      b.p.actions[o.clip].time = from;
      b.antic = false;
      b.onceLeft = (ci.duration - from) / sp1;
      b.offHold = 0; b.offRamp = 0;
      return true;
    }
    b.play.play(o.clip, { fade: early !== undefined ? 0.12 : pinned ? 0.04 : 0.08, from, speed: sp1, once: true });
    b.antic = early !== undefined;
    b.state = `once:${o.clip}`;
    b.onceLeft = (ci.duration - from) / sp1;
    b.off.set(0, 0, 0);
    // early: the nudge eases in until the ball arrives; otherwise it is there now
    b.offHold = early ?? 0;
    b.offRamp = early ?? 0;
    b.offFade = 0.45;
    const cp = ci.contactPoint as [number, number, number] | undefined;
    if (o.align && cp) {
      const w = b.who, ahead = early ?? 0;
      const at = contactWorld(b, cp).add(new THREE.Vector3(w.vx * ahead, 0, w.vy * ahead));
      const d = new THREE.Vector3(...P(ball.x, ball.y, ball.z)).sub(at);
      if (o.align === "flat") d.y = 0;
      else d.y = Math.max(-0.45, Math.min(0.5, d.y));
      const h = Math.hypot(d.x, d.z);
      if (h > 0.9) { d.x *= 0.9 / h; d.z *= 0.9 / h; }
      b.off.copy(d);
    }
    return true;
  };

  /**
   * A ball coming to him (a pass or a cross meant for him, nobody on it): when
   * it gets to him, and what he'll meet it with. In Headers & Volleys that is
   * a strike; anywhere else a touch.
   */
  const coming = (b: Body): { once: Once; t: number; at: { x: number; y: number; z: number } } | null => {
    const w = b.who, bl = world.ball;
    if (!w.active || w.keeper || world.owner || world.passTarget !== w.id || bl.inNet) return null;
    const rx = bl.x - w.x, ry = bl.y - w.y;
    const v2 = bl.vx * bl.vx + bl.vy * bl.vy;
    if (v2 < 1) return null;
    const t = -(rx * bl.vx + ry * bl.vy) / v2;
    if (t <= 0 || t > 0.8) return null;
    const miss = Math.hypot(rx + bl.vx * t, ry + bl.vy * t);
    if (miss > 1.3) return null;
    const z = Math.max(0.11, bl.z + bl.vz * t - 4.9 * t * t);
    const at = { x: bl.x + bl.vx * t, y: bl.y + bl.vy * t, z };
    const hv = world.rules.id === "headers-volleys";
    const sp = Math.hypot(w.vx, w.vy);
    let once: Once | null;
    if (hv) once = z > 1.45 ? (sp > 3.2 && z < 1.7 ? { clip: "header_diving", lead: 0, align: "full" } : { clip: "header_stand", lead: 0, align: "full" })
      : z > 0.65 ? { clip: "volley", lead: 0, align: "flat" } : { clip: "shot_r", lead: 0, align: "flat" };
    else {
      const part = partOf(z);
      once = part === "foot" ? (sp > 2.5 ? null : { clip: "first_touch", lead: 0, align: "flat" })
        : part === "thigh" ? { clip: "thigh_control", lead: 0, align: "flat" }
        : part === "chest" ? { clip: "chest_control", lead: 0, align: "flat" } : { clip: "header_stand", lead: 0, align: "full" };
    }
    if (!once) return null;
    const ci = info(once.clip);
    if (!ci || t > (ci.contact ?? 0)) return null;
    return { once, t, at };
  };

  const startLoop = (b: Body, name: string) => {
    const wasDown = b.state === "" && !!b.play.current?.startsWith("dive_");
    const was = b.state;
    b.state = name;
    if (name === "hold") { b.play.play("throw_out", { fade: 0.2, from: 0.1, speed: 0 }); return; }
    if (name === "loco") { b.play.loco(Math.hypot(b.who.vx, b.who.vy), { fade: wasDown ? 0.5 : 0.2, top: locoTop(b) }); return; }
    if (gaitsOn && LOCO.has(name) && b.play.has(name)) {
      // a stride carries on: the new loop starts with the same foot down
      const pa = LOCO.has(was) ? b.p.actions[was] : null;
      const plant = (c: string) => (info(c)?.plants?.L?.[0]?.[0] as number | undefined) ?? 0;
      const dur = (c: string) => b.p.actions[c].getClip().duration;
      const from = pa ? sameFootTime(pa.time, dur(was), plant(was), dur(name), plant(name)) : 0;
      b.play.play(name, { fade: GAIT_BLEND, from });
      return;
    }
    b.play.play(b.play.has(name) ? name : name === "ready_shuffle" ? "idle" : "jog", { fade: wasDown ? 0.5 : name === "idle" ? 0.25 : 0.2 });
  };

  const animate = (b: Body, dt: number, prevBall: { x: number; y: number; z: number }) => {
    const w = b.who;
    const sp = Math.hypot(w.vx, w.vy);
    const fresh = w.act !== b.lastAct || w.actT < b.lastActT;
    b.lastAct = w.act; b.lastActT = w.actT;
    if (w.keeper && w.dive) {
      // the dive: his own clip, its time pinned to the World's dive progress
      // Motion: Mocap has low and high dives too (tools/mocap3d/keyed.py); Old has the one dive each way
      const base = w.dive.side > 0 ? "dive_left" : "dive_right";
      const hi = w.dive.up > 0.55 ? `${base}_high` : w.dive.up < 0.2 ? `${base}_low` : base;
      const clip = b.play.has(hi) ? hi : base;
      const ci = info(clip);
      if (ci && b.play.has(clip)) {
        if (b.state !== `dive:${clip}`) { b.play.play(clip, { fade: 0.06, from: (ci.launch as number) ?? 0.12, once: true }); b.state = `dive:${clip}`; }
        const a = b.p.actions[clip];
        const launch = (ci.launch as number) ?? 0.12, reach = ci.contact ?? 0.42;
        if (w.dive.t < 1) a.time = launch + w.dive.t * (reach - launch);
      }
    } else {
      if (b.state.startsWith("dive:")) b.state = "";
      // a dive that gets back up inside the clip (getUp) is let finish before he goes back to the set
      const cur = b.play.current;
      const gci = cur && cur.startsWith("dive_") ? info(cur) : null;
      const gettingUp = !!gci?.getUp && (b.p.actions[cur!]?.time ?? 1e9) < gci.duration - 0.12;
      if (b.onceLeft > 0) b.onceLeft -= dt;
      const once = b.state.startsWith("once:") && b.onceLeft > 0;
      const o = fresh ? onceFor(b, sp, prevBall.z) : null;
      const c = !o && !once ? coming(b) : null;
      if (o && startOnce(b, o, prevBall, w.actT)) { /* started */ }
      else if (c && startOnce(b, c.once, c.at, 0, c.t)) { /* started early: the ball is on its way */ }
      else {
        const lp0 = loopFor(b, sp);
        const lp = gaitsOn && !w.keeper && GAIT_STATES.has(lp0) ? "loco" : lp0;
        // a man walking off doesn't finish his celebration/despair standing still
        const interrupt = once && (lp === "celebrate_safe" || lp === "slump_walk");
        if ((!once || interrupt) && lp !== b.state && !gettingUp) startLoop(b, lp);
      }
    }
    // loops at the speed he's really going (loco: the stride clock follows his speed)
    if (b.state === "loco") b.play.loco(sp, { top: locoTop(b) });
    const ls = gaitsOn && LOCO.has(b.state) ? null : loopSpeed[b.state];
    if (gaitsOn && LOCO.has(b.state)) { const a = b.p.actions[b.state]; if (a) a.timeScale = loopRate(sp, info(b.state)?.speed as number | undefined, b.k, 0.5, b.state === "dribble_run" ? 1.7 : MAX_LOOP_RATE); }
    if (ls) { const a = b.p.actions[b.state]; if (a) a.timeScale = Math.max(0.6, Math.min(b.state === "sprint" ? 1.35 : 1.9, sp / ls)); }
    // dribbling: keep the clip's touch on the World's touch (each touch nudges the stride into step)
    if (b.state === "dribble_run" && fresh && w.act === "touch") {
      const a = b.p.actions.dribble_run, ci = info("dribble_run");
      const tt = ci?.touches?.[0]?.[0];
      if (a && ci && typeof tt === "number") {
        let err = tt - a.time;
        const P2 = ci.duration;
        while (err > P2 / 2) err -= P2;
        while (err < -P2 / 2) err += P2;
        a.time = (((a.time + err * 0.6) % P2) + P2) % P2;
      }
    }
    b.play.update(dt);
    b.p.mixer.update(dt);
    yourHairOf(b.p)?.update(dt); // loose modelled hair (locs, braids, a ponytail) swings after he is posed
    // place him (plus the contact nudge, fading after the contact)
    let k = 0;
    if (b.state.startsWith("once:")) {
      if (b.offHold > 0) { b.offHold -= dt; k = b.offRamp > 0 ? Math.min(1, 1 - b.offHold / b.offRamp) : 1; }
      else if (b.offFade > 0) { b.offFade -= dt; k = Math.max(0, b.offFade / 0.45); }
    }
    b.p.root.position.set(w.x - CX + b.off.x * k, b.off.y * k, w.y + b.off.z * k);
    // his facing eases round (no one-frame snap); a strike turns quicker so it still meets the ball; a reset jumps
    const jumped = Math.hypot(w.x - b.lastX, w.y - b.lastY) > 1.5;
    b.lastX = w.x; b.lastY = w.y;
    if (jumped) { b.ys.yaw = yawOf(w.facing); b.ys.vel = 0; }
    else smoothYaw(b.ys, yawOf(w.facing), dt, b.state.startsWith("once:") || b.state.startsWith("dive:") ? 0.05 : undefined);
    b.p.root.rotation.set(0, b.ys.yaw, 0);
    // a keeper going for a high one: lift the dive so the hands get up there
    if (w.keeper && w.dive) {
      const tz = 0.4 + w.dive.up * 2;
      const a = b.state.startsWith("dive:") ? b.p.actions[b.state.slice(5)] : null;
      const ci = a ? info(b.state.slice(5)) : null;
      const launch = (ci?.launch as number) ?? 0.12, land = (ci?.land as number) ?? 0.7;
      const s = a ? Math.max(0, Math.min(1, (a.time - launch) / (land - launch))) : 0;
      // the new dives carry their own height: lift only what their hands don't already reach
      const handsY = ci?.getUp && ci.contactPoint ? ci.contactPoint[1] : 0.75;
      b.p.root.position.y = Math.max(0, tz - handsY) * Math.sin(s * Math.PI);
    }
    // keepy-up headers: a nod on top of whatever he's doing
    const head = b.p.bones.Head;
    if (head && w.act === "juggle-head" && w.actT < 0.35) head.rotateX(0.55 * Math.sin(Math.min(1, w.actT / 0.35) * Math.PI));
    // you called for it and he can't play you in: he shakes his head (World.callForBall)
    const shake = typeof w.mind.shakeUntil === "number" ? (w.mind.shakeUntil as number) - world.t : 0;
    if (head && shake > 0) head.rotateY(0.5 * Math.sin(shake * 22) * Math.min(1, shake * 3));
    // off the pitch but in the picture (walking off, standing by the post)
    b.p.root.visible = w.active || !!w.sideline;
    if (!w.active && w.sideline && head && w.act === "slump" && w.actT >= 2.2 && sp < 0.15) head.rotateX(0.35);
  };

  /** Changes made while it is played: the sizes you see (World does the football). Not one line of it runs without them. */
  const sizes = new Map<unknown, { plain: any; set: any }>();
  const showTricks = (dt: number) => {
    const t = world.tricks;
    if (!t) return;
    const s: Tricks = seen ??= { ...NORMAL }, ease = Math.min(1, dt * 14);
    for (const n of ["goalWidth", "goalHeight", "ballSize", "size", "keeperSize"] as const) s[n] = Math.abs(t[n] - s[n]) < 0.004 ? t[n] : s[n] + (t[n] - s[n]) * ease;
    (goalG ??= scene.getObjectByName("h-goal-near") ?? null)?.scale.set(s.goalWidth, s.goalHeight, 1);
    for (const b of bodies) {
      if (!b.who.human && !b.who.keeper) continue;
      // his own scale can be set again after this began (look H widens everyone once it has loaded): start from that one
      const sc = b.p.root.scale, k = b.who.keeper ? s.keeperSize : s.size;
      let was = sizes.get(b);
      if (!was || sc.x !== was.set.x || sc.y !== was.set.y) sizes.set(b, was = { plain: sc.clone(), set: sc.clone() });
      sc.copy(was.plain).multiplyScalar(k); was.set.copy(sc);
    }
  };

  // ── Camera ──
  let heading = -Math.PI / 2;
  /** This frame's seconds, for the chase camera's turn (set in tick). */
  let camDt = 1 / 60;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let snap = true;
  const pcam = makePracticeCam();
  const camTarget = (): { pos: any; look: any; own?: boolean } => {
    if (opts.rig) {
      const r = opts.rig(world);
      heading = r.heading;
      if (r.fov && camera.fov !== r.fov) { camera.fov = r.fov; camera.updateProjectionMatrix(); }
      return { pos: new THREE.Vector3(...r.pos), look: new THREE.Vector3(...r.look), own: r.own };
    }
    const you = world.you() ?? world.players[0];
    if (opts.camera === "chase" && !you.active) {
      // you're off (safe, or out and watching): a high view of the ball and the goal
      const b = world.ball;
      heading = -Math.PI / 2;
      const bx = b.x - CX;
      return { pos: new THREE.Vector3(bx * 0.6, 9.5, Math.max(14, b.y + 13)), look: new THREE.Vector3(bx * 0.7, 0.5, Math.max(4, b.y * 0.55)) };
    }
    if (opts.camera === "practice") {
      // FIFA's practice arena: behind and above your shoulder, turning on its own (never with the stick)
      const fr = opts.practice ? opts.practice(world) : { target: { x: CX, y: 0 } };
      const b = world.ball;
      const c = stepPracticeCam(pcam, { you: { x: you.x, y: you.y }, target: fr.target, ball: { x: b.x, y: b.y, z: b.z }, trackBall: fr.trackBall, play: fr.play }, camDt);
      heading = c.heading;
      return { pos: new THREE.Vector3(c.pos.x - CX, c.pos.z, c.pos.y), look: new THREE.Vector3(c.look.x - CX, c.look.z, c.look.y), own: true };
    }
    if (opts.camera === "pair") {
      const mate = world.players.find((p) => p !== you) ?? you;
      const mid = new THREE.Vector3((you.x + mate.x) / 2 - CX, 1.1, (you.y + mate.y) / 2);
      const across = Math.atan2(mate.y - you.y, mate.x - you.x);
      const back = { x: -Math.cos(across), y: -Math.sin(across) };
      const side = { x: -Math.sin(across), y: Math.cos(across) };
      // behind you and a little to the side, both of you in shot
      const pos = new THREE.Vector3(you.x - CX + back.x * 5.5 + side.x * 3.5, 3.1, you.y + back.y * 5.5 + side.y * 3.5);
      heading = Math.atan2(mid.z - pos.z, mid.x - pos.x);
      return { pos, look: mid };
    }
    const sp = Math.hypot(you.vx, you.vy);
    // swing round behind him while he runs; hold still while he stands.
    // Harry, 9 Oct 2026: "the camera is super sensitive". It used to turn a
    // share of the gap EVERY FRAME (0.025 × speed), so at a sprint it swung
    // up to ~10° a frame (~600°/s at 60 fps) and faster on faster phones.
    // Now it eases by time, never faster than CAM_TURN_MAX, and waits until
    // he has kept a new direction for a moment (small wiggles don't turn it).
    if (sp > 1) {
      let d = you.facing - heading;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const want = Math.abs(d) < CAM_DEADZONE ? 0 : d - Math.sign(d) * CAM_DEADZONE;
      const step = want * Math.min(1, camDt * CAM_TURN_EASE * Math.min(1, sp / 5));
      heading += Math.max(-CAM_TURN_MAX * camDt, Math.min(CAM_TURN_MAX * camDt, step));
    }
    const fx = Math.cos(heading), fy = Math.sin(heading);
    // sharp (look H): the broadcast "behind the player" shot, close and low, so he fills the picture
    const back = opts.sharp ? CHASE_SHARP.back : 7.5, up = opts.sharp ? CHASE_SHARP.up : 3.6;
    const pos = new THREE.Vector3(you.x - CX - fx * back, up, you.y - fy * back);
    const look2 = opts.sharp ? new THREE.Vector3(you.x - CX + fx * CHASE_SHARP.ahead, CHASE_SHARP.lookUp, you.y + fy * CHASE_SHARP.ahead) : new THREE.Vector3(you.x - CX + fx * 6, 0.9, you.y + fy * 6);
    // sharp: lean the view a little towards the man a tap would pass to, so he is in the picture
    const aim = opts.sharp ? world.get(world.aimMate) : undefined;
    if (aim && Math.hypot(aim.x - you.x, aim.y - you.y) < 28) look2.lerp(new THREE.Vector3(aim.x - CX, CHASE_SHARP.lookUp, aim.y), CHASE_SHARP.lean);
    return { pos, look: look2 };
  };

  // ── The view: first person | over the shoulder | wide (../three3d/drillView.ts). The camera only moves. ──
  let dview: DrillView = opts.rig ? "shoulder" : opts.view ?? "shoulder";
  /** Seconds left of the ease after a change of view. */
  let viewEase = 0;
  /** In your eyes your own body is not drawn (it would fill the picture); everyone else is. */
  const applyView = () => { const me = world.you() ?? world.players[0]; const yb = bodies.find((b) => b.who === me); if (yb) showBody(yb.p.root, dview !== "first"); };
  applyView();

  const resize = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (!opts.rig) camera.fov = (opts.camera === "practice" ? (w / h < 0.8 ? 62 : 50) : opts.sharp ? (w / h < 0.8 ? CHASE_SHARP.fovTall : CHASE_SHARP.fovWide) : w / h < 0.8 ? 58 : 48) + DRILL_VIEW_FOV[dview];
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
  ro?.observe(container);

  let active = true;
  let last = performance.now();
  /** One frame of the picture: `dt` seconds of world, animation and camera; `draw` false skips only the (slow) render. */
  const tick = (dt: number, draw: boolean) => {
    const prevBall = { x: world.ball.x, y: world.ball.y, z: world.ball.z };
    world.advance(dt);
    showTricks(dt);
    for (const b of bodies) animate(b, dt, prevBall);
    placeBall();
    syncMarkers();
    syncAim(dt);
    camDt = dt;
    const t = camTarget();
    if (dview !== "shoulder" && !opts.rig) {
      // the chosen view, from the drill's own camera (first person: your eyes; wide: further back and higher)
      const me = world.you() ?? world.players[0];
      const v = drillViewPose(dview, { pos: [t.pos.x, t.pos.y, t.pos.z], look: [t.look.x, t.look.y, t.look.z] }, { x: me.x - CX, z: me.y }, heading);
      t.pos.set(v.pos[0], v.pos[1], v.pos[2]); t.look.set(v.look[0], v.look[1], v.look[2]);
      if (dview === "first") t.own = true; // your eyes move with you: no lag
    }
    viewEase = Math.max(0, viewEase - dt);
    // the practice camera does its own smoothing (a change of view eases in over half a second)
    if (snap || (t.own && viewEase <= 0)) { camPos.copy(t.pos); camLook.copy(t.look); snap = false; }
    camPos.lerp(t.pos, Math.min(1, dt * (viewEase > 0 ? 9 : 4)));
    camLook.lerp(t.look, Math.min(1, dt * (viewEase > 0 ? 9 : 5)));
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    if (draw) { if (opts.draw) opts.draw(renderer, scene, camera); else if (area) area.render(scene, camera); else renderer.render(scene, camera); }
    opts.onFrame?.(dt);
  };
  const frame = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    governed?.frame(now);
    tick(dt, true);
  };
  opts.onBuilt?.({ THREE, scene, root, renderer, camera, bodies: bodies.map((b) => ({ p: b.p, who: b.who })), ball });
  // The governor (three3d/governor.ts): slow for 2.5 s → one rung down. Look H
  // (opts.draw) reads the rung itself for its shadows and post pass.
  const castLights: any[] = [];
  scene.traverse((x: any) => { if (x.isDirectionalLight && x.castShadow) castLights.push(x); });
  const governed = governScene(THREE, {
    name: "play3d", start: tier, renderer, scene, camera, lights: castLights,
    basePR: renderer.getPixelRatio(), shadowSize: prof.shadowScale >= 1 ? 2048 : 1024,
    ownShadows: !!opts.draw, keepCasting: (m: any) => m === ball || m.parent === ball,
    onRung: (r) => area?.setPass(r.post),
  });
  renderer.setAnimationLoop(frame);
  // dev/test hook: the World, the camera, the people, and a one-off draw (stills from a frozen frame)
  (window as any).__play3d = { world, camera, bodies, render: () => (area ? area.render(scene, camera) : renderer.render(scene, camera)) };
  // FRAME STEPPING (dev, lib/star/frameStep.ts): a filming tool freezes the real-time loop and asks for exact times.
  // Published only if the page has not published its own stepper; the page's own can call `__play3d.step`.
  const stepperApi = {
    /** Stop the real-time loop (once; later calls do nothing). */
    freeze() { renderer.setAnimationLoop(null); },
    step: (dt: number, draw: boolean) => { renderer.setAnimationLoop(null); tick(dt, draw); },
  };
  (window as any).__play3d.stepper = stepperApi;
  if (!(window as any).__frameStep) {
    const seek = makeWorldSeek(world, stepperApi.step, () => (window as any).__frameStep?.timeline);
    (window as any).__frameStep = { duration: 0, seek, timeline: undefined, byScene: true };
  }

  const PV = new THREE.Vector3();
  /** Where a man's chest is on screen (px), clamped inside the edge when he is out of the picture. */
  const screenOf = (p: P3) => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    PV.set(p.x - CX, 1.2, p.y).project(camera);
    let x = (PV.x + 1) / 2 * w, y = (1 - PV.y) / 2 * h;
    const behind = PV.z > 1;
    if (behind) { x = w - x; y = h; }
    const off = behind || x < 0 || x > w || y < 0 || y > h;
    const m = EDGE_PX;
    if (off) {
      // along the line from the middle of the picture towards him, to the edge
      const cx = w / 2, cy = h / 2, dx = x - cx, dy = y - cy;
      const k = Math.min((w / 2 - m) / Math.max(1e-6, Math.abs(dx)), (h / 2 - m) / Math.max(1e-6, Math.abs(dy)));
      x = cx + dx * k; y = cy + dy * k;
    }
    return { x, y, off };
  };
  return {
    heading: () => heading,
    peek: (a) => setPeek(pcam, a),
    setView(v) { if (opts.rig || v === dview) return; dview = v; viewEase = 0.5; applyView(); resize(); },
    ground(sx, sy) {
      const w = container.clientWidth || 1, h = container.clientHeight || 1;
      const nx = (sx / w) * 2 - 1, ny = 1 - (sy / h) * 2;
      const near = new THREE.Vector3(nx, ny, -1).unproject(camera);
      const far = new THREE.Vector3(nx, ny, 1).unproject(camera);
      const dy = far.y - near.y;
      if (dy >= -1e-6) return null;
      const k = -near.y / dy;
      return { x: near.x + (far.x - near.x) * k + CX, y: near.z + (far.z - near.z) * k };
    },
    step: stepperApi.step,
    screen(id) { const p = world.get(id); return p && p.active ? screenOf(p) : null; },
    ballScreen() {
      const w = container.clientWidth || 1, h = container.clientHeight || 1, b = world.ball;
      PV.set(b.x - CX, b.z, b.y).project(camera);
      return PV.z > 1 ? null : { x: (PV.x + 1) / 2 * w, y: (1 - PV.y) / 2 * h };
    },
    pick(sx, sy) {
      // the man whose body (feet to head) is nearest the tap, within a thumb's width;
      // a team-mate out of the picture is picked by his marker on the edge
      const w = container.clientWidth || 1, h = container.clientHeight || 1;
      const you = world.you();
      let best: string | null = null, bd = PICK_PX;
      for (const b of bodies) {
        const p = b.who;
        if (!p.active) continue;
        let d = Infinity;
        for (const z of [0.2, 0.9, 1.6]) {
          PV.set(p.x - CX, z, p.y).project(camera);
          if (PV.z > 1) continue;
          d = Math.min(d, Math.hypot((PV.x + 1) / 2 * w - sx, (1 - PV.y) / 2 * h - sy));
        }
        if (you && p !== you && !p.keeper && p.team === you.team) {
          const s = screenOf(p);
          if (s.off) d = Math.min(d, Math.hypot(s.x - sx, s.y - sy));
        }
        if (d < bd) { bd = d; best = p.id; }
      }
      return best;
    },
    setActive(on) {
      if (on === active) return;
      active = on;
      last = performance.now();
      if (isOwner()) renderer.setAnimationLoop(on ? frame : null); // another 3D place on screen keeps its own loop
    },
    dispose() {
      ro?.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      if (isOwner()) renderer.setAnimationLoop(null);
      governed.dispose();
      area?.dispose();
      release(area ? scene : root);
      if ((window as any).__play3d?.world === world) delete (window as any).__play3d;
      if ((window as any).__frameStep?.byScene) delete (window as any).__frameStep;
    },
  };
}
