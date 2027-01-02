/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE REAL GAME IN 3D — same brain, new camera.
 *
 * Harry, 9 Oct 2026: "we are making the normal game here … you need to update
 * the actual 3D of the real base 2D engine." This draws the REAL match (the
 * one engine, CanvasMatch, mounted through EnginePlay) in three.js, in a Style
 * Testing look. It decides nothing: every frame CanvasMatch hands over what it
 * has just drawn (lib/star/engineFrame.ts) and this puts the same men, keeper
 * and ball in a 3D stadium.
 *
 * THE CAMERA IS THE 2D CANVAS'S OWN. The new match view tips its finished
 * canvas back with a CSS perspective (lib/star/cameraTilt.ts). Tipping a flat
 * picture back is exactly what a pinhole camera sees of a flat pitch, so the
 * camera here is built from those same numbers: every spot on the grass lands
 * on the same screen pixel in 3D as in 2D. That is why input needs nothing:
 * the 2D canvas stays underneath (invisible) and takes every touch, through
 * its own exact inverse, so a drag kicks exactly as it does in the 2D game.
 *
 * Height is real here (2D draws it as a lift up the screen), so a ball in the
 * air sits where a camera would see it; on the grass the two agree exactly.
 *
 * Pitch metres → three: X = x − CX, Y = z (up), Z = y (out from the goal line).
 */
import { bootWorn } from "../wearables";
import { humanBodyLook } from "../human3d/look";
import { CX } from "../pitch";
import { mssDraws, mssFlags, mssEye, mssKickBall, mssTestPage } from "./mss/flags";
import { CelebCam } from "./mss/celebCam";
import { FlightShape } from "./mss/flightShape";
import { setMssHud } from "./mss/hud";
import { kickThump, shakeAmount } from "./mss/impact";
import { createMssFx, type MssFx } from "./mss/fx";
/** Your celebration on the spot turns back towards the middle of your half (y metres out from the goal line). */
const HALF_W_CELEB = 30;
import type { EngineFrame, EngineFrameFigure } from "../engineFrame";
import { TIER_PROFILES, quality3dTier, type Quality3d } from "../three3d/quality";
import { allowedCut } from "../people/allowedLooks";
import { acquireRenderer, disposeObject3D, flushReleased, holdsRenderer, warmUp } from "../three3d/perf";
import { Governor, governedPixelRatio } from "../three3d/governor";
import { installShadowCache } from "../three3d/shadowCache";
import { cullWhole } from "../three3d/cullPeople";
import { eyeBall, eyeCam, eyeClear, eyeFade, eyeSees, EDGE } from "./eyeView";
import { fadeMan } from "./fadeMan";
import { kickCam, lookRound, KICK_CAM, LOOK } from "./kickView";
import { smallBodies, MATCH_FIT } from "../world3d/farBodies";
import { withMeshopt } from "../three3d/meshopt";
import { makeRealBall } from "../three3d/realBall";
import { loadPeople3d, makePerson3d, dressPerson3d, relaxHands, poseFingers, fingersDeg, mixFingers, setToonBuild, setPeople3dOutlineRes, type Person3D, type PersonLook } from "../people3d";
import { people3dLook } from "../look3d";
import { matchPlayerStyle, matchPlayersStyleLook } from "./toon/matchLook";
import { HOME_MATCH_BUILD, MATCH_LIGHT } from "./toon/shader";
import { careerBody, REAL_MEN, realHeight, standTall, touchShift, type Touch } from "./matchBody";
import { playerLookFor } from "../playerLook";
import { activeFoot } from "../kickFoot";
import { joyCam } from "../storyMode/match/joy";
import { knownPerson } from "../people/known";
import { storyDraw, storyHeads, storyKit, storyMan, storyNumber, storyOn } from "../storyMode/match/people"; // story mode only: null in the real game
import { TOON_PLAYER_HEADS, TOON_ALL_HEADS, toonBodyFor, toonHeadFor, toonHairFor, toonSkinFor, toonYou, type ToonHead } from "./toon/bodies";
import { strideKey } from "../three3d/stride";
import { addClips, clipInfo, ClipPlayer, loadAnims3d } from "../three3d/footballAnims";
import { createSkillPlay, SKILL_PLAY } from "./skillPlay";
import { APART, BEATEN, both, clearLens, easeOff, roomFor, seenFrom, stepAside, type Stands } from "./keepApart";
import { MIRROR, mirrorClip } from "./skillClips";
import { faceFromUrl } from "../three3d/faceFromUrl";
import { motionLook } from "../motionLook";
import { newNumberCanvas, drawShirtNumber } from "../signing3dTextures";
import { canvasToScreen } from "../cameraTilt";
import { createStyleKit, type StyleKit } from "./kit";
import { buildStadium, type Stadium } from "./stadium";
import type { StyleDef } from "./styles";
import type { RealLook } from "./real/look";
import type { TimeOfDay } from "./real/assets";
import { playerLightLook } from "./realGameLook";
import { followStep } from "./figureFollow";
import { KICK_PLAY, landTime, outStep, SETTLED, settledAt, settledSwing, swingFrom, swingTime, waitFor, type OutStep } from "./kickPlay";
import { carryTest } from "../carry";
import { runLook } from "./runLook";
import { aimFromBig, BigPicture, bigGround, dribblePitch, fromBig, onRunComing, runPitch, toBig } from "../dribblePitch";
import { storyGround } from "../storyMode/match/ground";
import { CARRY_KICK, facesAim, placeLeft, pullBack as pullIn, through } from "./carryKick";
import { RELAXED_FINGERS_DEG } from "../three3d/runPosture";
import { addRunClips, isOwnRun, runFacts, runInfoOf } from "./strideRun";
import { AIR_HIT, AIR_LEG, AIR_MOVES, airAnkle, airClipAt, airClipFor, airHitAt, airLift, airMeet, airStand, type AirClip } from "./airStrike";
import { createReach, glance, READY, readyPose, smooth as ease, SPREAD, spreadAt, spreadPose } from "./reachPose";
import { lostStep, ON_BALL, touchLead, tripAt } from "./onTheBall";
import { createLean } from "./boneLean";
import { SETTLED_FINGERS, settledPose, WAITING, waitingAt } from "./kickStance";
import { BLEND, blendFor, facesNow, feelStep, JOCKEY, leadFor, leapAt, leapTo, LEAP, meets, newFeel, RUSH, TOUCH_THEN, WAY_IN, wayIn, type Feel, type Leap } from "./moveFeel";
import { kickStyleFor, type KickStyle } from "./kickStyle";
import { TODS, PERSON_ROUGH, PERSON_ENV } from "./real/tod";
import { bcPose } from "./broadcastCam";
import { MAN_HEIGHT_M, SIZE3D } from "./size3d";
import { worldPack, onTexturePack } from "./texturePack";
import { CAREER_MEN, SMALL_MEN } from "./smallMen";
import { coversUs, type OnScreen, CamJoint, CarryCam, carryStart, keepIn } from "./playCam";
import { camZoom, setCamZoom, camHeightTest, zoomCamera, lerpCamera, freshCamera, ZOOM_HOME, ZOOM_PLAY, ZOOM_GOAL, ZOOM_EASE_S } from "./camZoom";
import type { MatchPlace } from "./real/bigMatch";
import { type CamSpec, pullBack, toGlass, GameDirector, STADIUM_GROUND, closingMen, groundSpot, camFromSpec, pickMan, edgeMark, grassToward, passMen, type CamGround, type PickMan } from "./gameCam";
import { stickRest } from "../carryThumb";
import { solveMatch2D, groundUnder, leanFor, MATCH2D, matchScale, SET_PIECE_CAM, keepDragRoom, wideFromSide, ORBIT, clampOrbit, limitOrbit, orbitMaxFor, orbitCamera, centreShare, frameTurned, solveTurnFit, easeFit, type TurnFit, showsGoal, grabsBall, BALL_GRAB, overheadClipAlong, overStand, TILT, clampTilt, tiltCamera, type Match2DCamera } from "./match2dCam";
import { ballIsYours, joinsKick, shotTarget, stanceFor, clearStance, approachSFor, runClipTime, runBlend } from "./setPiece3d";
import { hasRunup } from "../penaltyRunup";

/** The small arrows for team-mates off the screen: at most this many, and only for men within this many metres. */
/** The keeper's gold (kits.ts), as the 3D match wears it: under a low sun that gold came out the colour of skin and he looked shirtless (25 Dec 2026). A bright lime yellow stays a shirt in every light. The 2D match keeps its gold. */
const keeperShirt3d = (shirt: string): string => (shirt.toUpperCase() === "#FBBF24" ? "#E2F514" : shirt);
const EDGE_MAX = 3, EDGE_FAR = 34;
/** The ball in flight changes speed by more than this (m/s) from one frame to the next: a glove, a post, a body or the net. */
const KNOCK_MS = 8;
/** From the match camera down to the ball as the kick screen comes up (s). */
const KICK_IN_S = 0.3;

export interface EngineView {
  /** Every frame the 2D picture draws (EngineFrameObserver.onFrame). */
  frame(f: EngineFrame): void;
  setStyle(def: StyleDef): void;
  setTod(t: TimeOfDay): void;
  /** The TV camera's angle, degrees from straight down. */
  setTilt(deg: number): void;
  setVisible(on: boolean): void;
  /** The top strip of the picture (px) that the score lies over (Match3DLayer `wide`): the camera is set for the glass below it, and the picture runs on behind it. */
  setTopBar(px: number): void;
  /**
   * The kick screen, ahead: takes these frames in without drawing them, and builds the men and shaders they need, a little at a
   * time: the picture after is then a plain one. `still`: may it go on (no chance has started)? The answer is the ms of its longest go, or -1: not done.
   */
  prepare(still: () => boolean, ...fs: EngineFrame[]): Promise<number>;
  /** Everything it draws with is built (its look and shaders): before this, a first picture builds them all at once, on the page. */
  settled(): boolean;
  /** Still holds the one shared renderer, its canvas in this view (false: another 3D place took it; rebuild). */
  holdsRenderer(): boolean;
  /** Where a spot on the pitch (metres, z up) is on the glass now, client px. Null: behind the camera. */
  project(x: number, y: number, z: number): { x: number; y: number } | null;
  dispose(): void;
}

/** How long a new 3D match waits for look H before it opens on the kit look instead (lag pass 4). */
const H_WAIT_MS = 4000;
/** The keeper's dive: the spring's few cm behind the 2D spot close at this rate (1/s), never in one frame. */
const KEEPER_DIVE_CLOSE = 14;
/** A defender holding you up stands side on: this far round from facing the ball (rad). */
const JOCKEY_OPEN = 0.6;
/** Waiting to run he glances at the space in front of him, never further off the ball than this (rad): he always somewhat faces it (RUL-3D-032). */
const GLANCE_MOST = 0.85;
/**
 * Motion: Mocap's numbers (Harry, 9 Oct 2026: the on-pitch motion "isn't 100%").
 * Motion: Old never reads them.
 */
const MO = {
  /** The fastest a man turns, rad/s. */
  maxTurn: 6,
  /** ... and one who is slowing down or standing, on your dribble run. */
  stepTurn: 3.14,
  /** A bigger turn than this (rad, ~100°) while nearly still is a step round (turn_l / turn_r) … */
  turnClipMin: 1.75,
  /** … below this speed (m/s on the pitch), played this much quicker. */
  turnClipBelow: 1,
  turnSpeed: 1.35,
  /**
   * SMOOTH PLAYBACK (3D camera: New; Harry, 9 Oct 2026: "the animations are a
   * bit wild and rough"): every clip change crossfades at least this long (s) …
   */
  smoothFade: 0.24,
  /** … a loop is kept at least this long before the next change (no flicker between walk and jog) … */
  smoothDwell: 0.35,
  /** … a turn is never faster than this (rad/s, ~540°/s), eased in by the share-per-second rate … */
  smoothTurn: 9.4,
  /** … and his speed is read through this much smoothing (per second; Old: 8). */
  smoothVel: 5,
  /** Standing still below this (m/s on the pitch). */
  idleBelow: 0.35,
  /** A man's own pace (m/s at his drawn size) → which loop: walk, jog, run, sprint. */
  gaits: [["walk", 1.7], ["jog", 3.7], ["run", 5.2], ["sprint", Infinity]] as [string, number][],
  /** Stay in a gait this far past its edge before changing (no flicker). */
  gaitBand: 0.2,
  /** The kick: the backswing starts this long before contact … */
  windup: 0.55,
  /** … and is held this long before contact while the strike screen is up. */
  windupHold: 0.12,
  /** A kick seen only at the strike: from this long before contact, played this fast until the foot gets there. */
  lateStart: 0.2,
  lateSpeed: 2,
  /** Seconds of dive clip per second, at most, while it follows the 2D lunge (no one-frame pop). */
  diveCatchUp: 3,
  diveFade: 0.16,
  /**
   * The keeper (Harry, 9 Oct 2026: "needs to move more fluidly and not feel so NPC").
   * His drawn spot follows the 2D keeper through a spring this stiff (rad/s): the
   * 2D walks him at a fixed pace and stops dead; this starts and stops him like a man.
   */
  keeperSpring: 11,
  /** He turns his chest to the ball, never more than this far off square (rad, ~50°). */
  keeperFaceMax: 0.87,
  /** Ball this near his goal (m): set (feet apart, weight forward) … */
  keeperSetR: 32,
  /** … and on his toes (quicker shuffle) when it is struck, crossed or in the air near the box. */
  keeperToes: 1.3,
  /** A strike near him (ball speed jumps by this, m/s): a split step, this high (m of the clip's size) for this long (s). */
  splitJump: 6, splitH: 0.045, splitS: 0.22,
};
const SKINS = ["#c68642", "#8d5524", "#e0ac69", "#5c3a1e", "#f1c27d", "#a0673f"];
const BALL_R = 0.11;

const hashOf = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const numberFor = (sid: string): number => {
  const story = storyNumber(sid);
  if (story) return story;
  if (sid === "you") return toonYou().number ?? 9;   // the number your club gave you, as in every other place
  if (sid === "keeper") return 1;
  if (sid === "follower") return 10;
  const n = Number(sid.replace(/\D+/g, "")) || 0;
  if (sid.startsWith("def") || sid.startsWith("chase")) return [4, 5, 6, 3, 2, 8, 14, 15][n % 8];
  if (sid.startsWith("run")) return [11, 7, 17, 19][n % 4];
  return [8, 7, 14, 16, 18][n % 5];
};

type Body = {
    /** How much of him is drawn (fadeMan.ts). */ solid?: number;
  /** The real player he is (EngineFrameFigure.who); absent: a slot with nobody named in it. */
  who?: string;
  p: Person3D; play: ClipPlayer; look: PersonLook;
  /** His own head, while it is on its way (`fetchHead`). */
  headDue?: ToonHead;
  sid: string; as?: string; kitKey: string; faceUrl?: string; faceAsked?: boolean;
  x: number; y: number; vx: number; vy: number; yaw: number;
  state: string; onceLeft: number; lastAct: number; kicking: boolean;
  seen: number; init: boolean;
  /** Out of another man's way: off his 2D spot by this much, and this frame's step (m, keepApart.ts). */
  off2?: { x: number; y: number }; /** ...and how far he is drawn off it, all told. */ dodge?: { x: number; y: number }; aside?: { x: number; y: number };
  /** Where the 2D put him this frame (pitch m): measuring only (__ev3dDiag.trace). */
  tx?: number; ty?: number;
  /** Keeper: the side of the dive being played, and whether it has reached full stretch. */
  dive?: { clip: string; full: boolean };
  // ── Motion: Mocap only (the Old motion never reads these) ──
  /** This body's size over the clips' (hips height): a clip's metres × k. */
  k: number;
  /** His own idle: where in the clip he starts (0..1) and how fast he breathes. */
  idleOff: number; rate: number;
  /** A turn on the spot being played: from which way, how far, and how far the clip itself turns his hips. */
  turn?: { clip: string; start: number; d: number; theta: number; h: number };
  /** That turn is over and its clip is still fading out, his hips turned `h` by it: his root gives that back as it goes. */
  unturn?: { a: import("three").AnimationAction; h: number };
  turnReady: number;
  /** Hips held on his spot (no clip walking him off it) until this time (s): one-shots and a short tail after. */
  pinUntil?: number;
  /** You only: where each strike clip's kicking foot is at contact, his own frame (x, z at scale 1, hips held). */
  footAt?: Record<string, [number, number]>;
  /** Where his glove, foot or head has to be when it meets the ball (matchBody.ts). */
  touch?: Touch;
  /** The kick's backswing, held while the strike screen is up. */
  windup?: string;
  /** A one-shot (celebration, head in hands) already played this result. */
  shotDone?: string;
  /** Kicking off the left foot: the clip's ball sits further on than shot_r's, so he stands back by this (his frame, metres). */
  kickOff?: [number, number];
  /** The kick being played (lib/star/style3d/kickStyle.ts): its clip, swing and hop, and seconds since the strike. */
  kickStyle?: KickStyle; kickT?: number;
  /** The power of the last aim (0..1): how far back the strike screen's backswing goes. */
  aimP?: number;
  /** You: the run-up-and-strike clip (kick_r / kick_l) is driving him (setPiece3d.ts). */
  setRun?: boolean;
  /** You, corner / open play: seconds since the strike screen opened (the last steps in), and the stance he steps in from. */
  apT?: number; stance?: { x: number; y: number };
  /** Keeper: walking sideways along his line. */
  side?: boolean;
  /** Keeper, Motion: Mocap: the ball's speed last frame (a jump is a strike) and seconds since his split step. */
  lastBallSp?: number; splitT?: number;
  /** Keeper, Motion: Mocap: how ready he is (0 relaxed, 1 set, 2 on his toes). */
  alert?: number;
  /** The tight shadow under his feet ("3D player light: New"). */
  foot?: any;
  /** Smooth playback (3D camera: New): when his loop last changed (f.t). */
  sw?: number;
  /** Was he in the last picture? (The kick screen can hide you.) */
  shown?: boolean;
  // ── the kick (kickPlay.ts, kickStance.ts) ──
  /** Where the strike is made from: the clip, his spot as the boot meets the ball, his facing, and how he came in to it. */
  strike?: { clip: string; x: number; y: number; yaw: number; in?: { t: number; x: number; y: number; p?: number } };
  /** The swing: the clip time it goes from, and how long it has. */
  swing?: { held: number; total: number; settled?: boolean };
  /** Settled over the ball (0..1), the standing clip's clock under it, seconds he has waited, how closed his hands are. */
  settle?: number; settleT?: number; waitT?: number; grip?: number;
  kickKind?: string;
  /** Out of the kick: walking on; and his eyes on it until it is over. */
  outWalk?: boolean; watch?: boolean;
  /** You, a kick on the run (carryKick.ts): seconds since the pull began, the rate of time a picture ago, and how far off his place he was as it began. */
  cut?: { age: number; x: number; y: number; run: number; back: number; power: number }; lastRate?: number;
  /** ...and how much of the bend in his balancing arm is on (0..1), and which arm it is. */
  tall?: number; bend?: number; bendArm?: "Left" | "Right";
  // ── moving (moveFeel.ts) ──
  feel?: Feel;
  /** Started as the ball arrived: hurried to this moment of the clip. Seen coming: the clip he is already in. */
  leadTo?: number; early?: string;
  /** Up for a header: how high and how far over (moveFeel.ts). */
  leap?: Leap;
  /** Holding up a man on the ball: which side he opens (+1 left, -1 right, 0 not); going backwards. */
  jockey?: number; backing?: boolean;
  /** A team-mate about to go for your ball: how far into that pose, and for how long (reachPose.ts). */
  ready?: number; readyT?: number; leg?: number;
  /** You, up for a cross (airStrike.ts): the move, where you were as it began, the ball you hit, and how long the match holds it on you. */
  done?: string;
  air?: { clip: AirClip; name: string; left: boolean; x: number; y: number; from: number; ball: { x: number; y: number; z: number }; yaw: number; hit?: { total: number; t: number; from: number }; gone?: boolean }; airWas?: { kind: string; ball: { x: number; y: number; z: number } };
  /** The keeper spreading himself: seconds into it, where the ball meets him (m from his middle, in front, up), when it has, how much he holds it. */
  spread?: { t: number; x: number; y: number; z: number; met?: number; holds: number }; struckAt?: { x: number; y: number }; spreadDone?: boolean;
  /** Just out of a sharp turn (skillPlay.ts). Going in on a run with the ball: how much of the low, bent arms is on (0..1). */
  roundT?: number; low?: number;
  /** Seconds since he lost the ball at a run (onTheBall.ts). */
  trip?: number;
};

/** The keeper's height against his team-mates (Harry, 13 Oct 2026: "a little bit taller"): 1.07 = about 13 cm on 1.8 m. */
const KEEPER_TALL = 1.07;

export async function createEngineView(container: HTMLElement, o: { def: StyleDef; tier?: Quality3d; tod?: TimeOfDay; faces?: boolean; tilt?: number; canvas2d?: HTMLCanvasElement; /** The game camera without a 2D canvas to play on (stills, measuring). */ gameCam?: boolean; /** What is round the pitch, for the camera (gameCam.ts CamGround): the stadium unless a park or a fenced court hands in its own. */ ground?: CamGround; /** How big the ground is and how wet the day (lib/star/matchGround.ts). */ place?: MatchPlace; /** Who is likely to be seen (squad ids, your team first): their bodies are made ready before the first chance. */ people?: readonly string[]; onContextLost?: () => void; onContextRestored?: () => void }): Promise<EngineView> {
  const faces = !!o.faces;
  /** A bigger pitch while you dribble (dribblePitch.ts): the match's frames are put on it as they come in, and a touch is taken back off it. */
  /** The pitch this picture is on: the match's own, or the bigger one of a run with the ball (dribblePitch.ts). A place with its own ground keeps it, and so does a
   *  match seen in 2D (its canvas shows: this view only draws the kick screen then). */
  const ownGround = !o.canvas2d || !!o.ground || !!storyGround();
  const pitchNow = () => (ownGround || o.canvas2d!.style.opacity !== "0" ? 1 : dribblePitch());
  let pitchK = pitchNow(), onBigPitch = new BigPicture(), runSoon = false;
  const tier = o.tier ?? quality3dTier();
  const prof = TIER_PROFILES[tier];
  // Start-up (Harry, 9 Oct 2026: "the long load is when the game first starts"):
  // the code, the people's files and look H's pictures all load side by side,
  // not one after another. The 2D match plays meanwhile.
  const [THREE, { GLTFLoader }, SkU, lookMod]: any[] = await Promise.all([
    import("three"), import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/utils/SkeletonUtils.js"),
    o.def.real ? import("./real/look").catch(() => null) : Promise.resolve(null),
  ]);
  const SK = SkU.default ?? SkU;
  if (lookMod && o.def.real) lookMod.preloadRealLook(THREE, o.tod ?? o.def.real, { play: true });
  /** The light ring round the ball, asked for every frame (a view being taken down hands the ring back to the drills after this one began). */
  let ringSet: ((on: boolean) => void) | null = null;
  if (o.def.real) void import("./real/ball").catch(() => null);
  // the goal frame: real size (SIZE3D.goal) with every camera, set before the stadium is built
  if (o.def.real && SIZE3D.goal !== 1) await import("./real/arena").then((m) => m.setArenaGoalScale(SIZE3D.goal)).catch(() => {});
  const loader = await withMeshopt(new GLTFLoader());
  const body = people3dLook();
  // Settings → Look → "Players in a 3D match" (toon/matchLook.ts): realistic players by default; Style A stays in cut scenes
  const mStyle = matchPlayerStyle();
  // ONLY THE HEADS ITS MEN WEAR (28 Dec 2026): yours and those of the men named in `people` (both squads). It was every head there is,
  // 2.7 MB at sixteen of them. A man nobody named (a mode that does not say who plays keeps them all) has his fetched when he appears.
  const named = mStyle === "new" && matchPlayersStyleLook() === "styleA" && !storyOn() && o.people?.length ? o.people : null;
  const headsIn: ToonHead[] = named ? Array.from(new Set([toonYou().head, ...named.map((id) => playerLookFor({ id }).head)])) : [...TOON_PLAYER_HEADS, ...(storyOn() ? storyHeads() : [])];
  const [model, animG, fb] = await Promise.all([
    loadPeople3d(loader, "player", body, headsIn, mStyle), loadPeople3d(loader, "anims", body),
    loadAnims3d(loader, "football").catch(() => null),
  ]);
  // the men's own faces and hairlines (toon/matchFace.ts); on Low they keep the head file's
  const manFaces = tier === "low" ? null : await import("./toon/matchFace").catch(() => null);

  // ── renderer: at the phone's own pixel density (2 on High), so nothing is "pixelly" ──
  const { renderer, release, isOwner } = acquireRenderer(THREE, container, prof);
  // the stadium's shadows drawn once and kept; the men from a lighter shadow body (three3d/shadowCache.ts)
  installShadowCache(THREE, renderer);
  const dprCap = tier === "high" || tier === "medium" ? SMALL_MEN.mediumDpr : 1.25; // Medium and High: 2.5 (Harry approved, 12 Oct 2026); // never under 1.25 on a phone: smooth edges (9 Oct 2026)
  renderer.setPixelRatio(Math.min(dprCap, window.devicePixelRatio || 1));
  // The governor (three3d/governor.ts): slow frames for 2.5 s → one rung down
  // (pixel ratio, then shadows and the post pass; look H reads the rung itself).
  const gov = new Governor({
    start: tier, name: "real game",
    onChange: (r) => {
      // the rung's ratio scaled to this tier's cap (Medium draws at SMALL_MEN.mediumDpr at its top rung)
      renderer.setPixelRatio(governedPixelRatio(dprCap, { ...r, pixelRatio: r.pixelRatio * Math.max(1, dprCap / prof.maxPixelRatio) }, window.devicePixelRatio || 1));
      if (!h) renderer.shadowMap.enabled = prof.shadows && r.shadows !== "off";
    },
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = prof.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas3d = renderer.domElement as HTMLCanvasElement;
  canvas3d.style.pointerEvents = "none";
  // iPhone Safari takes the 3D away when memory runs short (Harry, 9 Oct 2026:
  // "3D just stopped working mid game"). Say so, so the screen can show the 2D
  // match again; preventDefault lets the browser offer the context back.
  const onLostEv = (e: Event) => { e.preventDefault(); o.onContextLost?.(); };
  const onRestoredEv = () => { o.onContextRestored?.(); };
  canvas3d.addEventListener("webglcontextlost", onLostEv);
  canvas3d.addEventListener("webglcontextrestored", onRestoredEv);

  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  // A soft rim light from beyond the play, low over the grass, so the men's
  // edges catch it and they lift off the pitch (it barely touches flat grass).
  const rimLight = new THREE.DirectionalLight("#fff1dc", 0.9);
  root.add(rimLight, rimLight.target);

  /**
   * Plain heads until the new human body lands (the people builder is
   * replacing it): from this high camera the body's head texture read as a
   * pale mask. Here the head is painted flat — hair on top and at the back,
   * skin on the face — on these men only (their own material copy).
   */
  const plainHead = (p: Person3D, skin: string, hair: string) => {
    const m = p.body?.material as any;
    // The human body (Settings → Look "3D body: Human") has its own face and a
    // different material (no userData/uFaceF): it needs no plain head. Without
    // this guard the career match's 3D view crashed on Preview (9 Oct 2026).
    if (!m || Array.isArray(m) || !m.userData || m.userData.toon || humanBodyLook() === "human") return;
    const u = { uHeadSkin: { value: new THREE.Color(skin) }, uHeadHair: { value: new THREE.Color(hair) } };
    if (!m.userData.plainHead) {
      const inner = m.onBeforeCompile;
      const innerKey = m.customProgramCacheKey?.bind(m);
      m.onBeforeCompile = (sh: any, r: any) => {
        inner?.(sh, r);
        Object.assign(sh.uniforms, m.userData.plainHead);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform vec3 uHeadSkin, uHeadHair;")
          .replace("#include <color_fragment>", `#include <color_fragment>
{
  vec3 hr = vRest;
  float hd = smoothstep(uFaceF.x - 0.01, uFaceF.x + 0.01, hr.y);
  float onTop = max(step(uFaceF.z - 0.01, hr.y), step(hr.z, uFaceF.w - 0.06));
  vec3 headCol = mix(uHeadSkin, uHeadHair * 0.8, onTop);
  diffuseColor.rgb = mix(diffuseColor.rgb, headCol, hd);
}`);
      };
      m.customProgramCacheKey = () => `${innerKey ? innerKey() : ""}-plainhead`;
      m.userData.plainHead = u;
      m.needsUpdate = true;
    } else {
      m.userData.plainHead.uHeadSkin.value.set(skin);
      m.userData.plainHead.uHeadHair.value.set(hair);
    }
  };
  /**
   * SOLID PLAYERS (Settings → Look → "3D player light: New", lib/star/style3d/realGameLook.ts).
   * Harry, 9 Oct 2026: "the players on the pitch still look slightly flat". On the
   * players only (their own material copy), never the grass or crowd:
   *   - a soft key light from the camera's upper left, so a body has a lit and a shaded side;
   *   - a rim on the edges facing the sun (the light from behind on a TV picture);
   *   - less flat fill (sky/bounce light), and darker under the arms, the chin and the feet.
   * The key is white and only adds brightness, so the kits keep their true colours.
   * Off ("Old"): the shader is exactly as before (nothing is added to it).
   */
  const SOLID = { key: 0.9, rim: 0.85, fill: 0.6 };
  const solidU = {
    uSolidKeyDir: { value: new THREE.Vector3(-0.55, 0.55, 0.63).normalize() },
    uSolidRimDir: { value: new THREE.Vector3(0, 0.5, -1).normalize() },
    uSolidKeyCol: { value: new THREE.Color("#ffffff") },
    uSolidRimCol: { value: new THREE.Color("#fff4e2") },
    uSolidKey: { value: SOLID.key }, uSolidRim: { value: SOLID.rim }, uSolidFill: { value: SOLID.fill },
  };
  const solidBody = (m: any, on: boolean): void => {
    // the human body has a list of materials
    if (Array.isArray(m)) { for (const x of m) solidBody(x, on); return; }
    if (!m?.userData || m.userData.toon) return; // Style A lights itself (cel bands + rim)
    if (!m.userData.solidWrapped) {
      const inner = m.onBeforeCompile;
      const innerKey = m.customProgramCacheKey?.bind(m);
      const own = { uSolidBase: { value: 0 }, uSolidScale: { value: 1 } };
      m.userData.solidOwn = own;
      m.onBeforeCompile = (sh: any, r: any) => {
        inner?.call(m, sh, r);
        if (!m.userData.solid) return;
        Object.assign(sh.uniforms, solidU, own);
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uSolidBase, uSolidScale;\nvarying float vSolidH, vSolidNy;")
          .replace("#include <project_vertex>", `#include <project_vertex>
vSolidH = ((modelMatrix * vec4(transformed, 1.0)).y - uSolidBase) / max(uSolidScale, 0.01);
vSolidNy = normalize(mat3(modelMatrix) * objectNormal).y;`);
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform vec3 uSolidKeyDir, uSolidRimDir, uSolidKeyCol, uSolidRimCol;\nuniform float uSolidKey, uSolidRim, uSolidFill;\nvarying float vSolidH, vSolidNy;")
          .replace("#include <aomap_fragment>", `#include <aomap_fragment>
{
  float sH = clamp(vSolidH / 1.8, 0.0, 1.0);
  float sUnder = clamp(vSolidNy * 0.5 + 0.5, 0.0, 1.0);
  float sOcc = mix(0.45, 1.0, smoothstep(0.0, 0.5, sH)) * mix(0.5, 1.0, sUnder);
  reflectedLight.indirectDiffuse *= sOcc * uSolidFill;
  reflectedLight.indirectSpecular *= sOcc * uSolidFill;
  reflectedLight.directDiffuse *= mix(0.72, 1.0, smoothstep(0.0, 0.3, sH));
  float sKey = max(dot(normal, uSolidKeyDir), 0.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * uSolidKeyCol * sKey * uSolidKey * mix(0.55, 1.0, sH);
  float sFres = pow(1.0 - saturate(dot(normal, geometryViewDir)), 2.5);
  float sSide = smoothstep(-0.25, 0.65, dot(normal, uSolidRimDir));
  reflectedLight.directSpecular += uSolidRimCol * sFres * sSide * uSolidRim * smoothstep(0.05, 0.3, sH);
}`);
      };
      m.customProgramCacheKey = () => `${innerKey ? innerKey() : ""}-solid${m.userData.solid ? 1 : 0}`;
      m.userData.solidWrapped = true;
    }
    if (!!m.userData.solid !== on) { m.userData.solid = on; m.needsUpdate = true; }
  };
  // a tight dark patch right under each man's feet (with "3D player light: New")
  const footTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(0,0,0,0.85)"); gr.addColorStop(0.5, "rgba(0,0,0,0.45)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const footMat = new THREE.MeshBasicMaterial({ map: footTex, transparent: true, depthWrite: false, opacity: 0.6 });
  const footGeo = new THREE.PlaneGeometry(1, 1);
  const FEET_MAX = 44;
  const feet = new THREE.InstancedMesh(footGeo, footMat, FEET_MAX);
  feet.count = 0; feet.renderOrder = 2; feet.frustumCulled = false;
  root.add(feet);
  const footMx = new THREE.Matrix4(), footQ = new THREE.Quaternion(), footE = new THREE.Euler(), footP = new THREE.Vector3(), footS = new THREE.Vector3();
  const camera = new THREE.PerspectiveCamera(39, 0.5, 0.1, 700);

  let def = o.def;
  let kit: StyleKit | null = createStyleKit(THREE, renderer, scene, tier, def);
  let stadium: Stadium | null = null;
  let h: RealLook | null = null;
  let hTod: TimeOfDay | null = o.tod ?? null;
  let hToken = 0;
  /** Look H made and its shaders built (restyle). */
  let hReady: Promise<unknown> | null = null, hDone = false;
  let visible = true;
  /**
   * Test pages only: ?animfix=0 draws the match as it was before the 12 Oct 2026 fixes (men resized
   * with the camera, 2D jumps drawn as teleports, one-shot clips walking him off his spot, you a
   * fixed step off the ball). For before/after stills; never set in a career.
   */
  const animFix = !(typeof window !== "undefined" && new URLSearchParams(window.location.search).get("animfix") === "0");
  /** Smooth playback: always on (one camera). */
  const smooth = () => true;
  /** The current frame's clock (f.t), for the smooth playback's dwell. */
  let nowT = 0;

  // ── the ball (play3d's, dressed in look H when H is on) ──
  const ball = new THREE.Group();
  const handA = new THREE.Vector3(), handB = new THREE.Vector3();
  {
    // the real ball: 12 black pentagons, 20 white hexagons (three3d/realBall.ts)
    const s = makeRealBall(THREE, BALL_R);
    s.castShadow = prof.shadows; ball.add(s);
  }
  root.add(ball);
  const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.32, depthWrite: false }));
  ballShadow.rotation.x = -Math.PI / 2; root.add(ballShadow);
  let hball: { update(dt: number, v: { x: number; y: number; z: number }): void; setNight(on: boolean): void; dispose(): void } | null = null;
  const lastBall = new THREE.Vector3(NaN, 0, 0);
  const ballV = new THREE.Vector3(), ballAx = new THREE.Vector3();

  // ── markers on the grass: the ring under the man on the ball, and where a lofted ball lands ──
  const ringMat = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 48), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 4; root.add(ring);
  const crossMat = new THREE.MeshBasicMaterial({ color: "#fad64a", transparent: true, opacity: 0.95, depthWrite: false });
  // where a ball in the air comes down: a slim ring with a dot in it (a flat X was drawn for a camera looking straight down; from behind it read as a scribble)
  const cross = new THREE.Group();
  for (const g of [new THREE.RingGeometry(0.4, 0.49, 40), new THREE.CircleGeometry(0.1, 20)]) { const m = new THREE.Mesh(g, crossMat); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; cross.add(m); }
  cross.position.y = 0.02; cross.renderOrder = 4; root.add(cross);

  // ── the Golden Run-up's gold trail (EngineFrame.goldTrail, lib/star/goldenTrail.ts):
  // a pool of glowing sparks, placed from the 2D's own trail every frame. Looks only.
  const GOLD_POOL = 64;
  const goldTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,250,220,1)"); rg.addColorStop(0.25, "rgba(253,224,120,0.9)");
    rg.addColorStop(0.6, "rgba(245,158,11,0.35)"); rg.addColorStop(1, "rgba(245,158,11,0)");
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const goldSparks: any[] = [];
  // Mini Soccer Star effects (./mss): built only when a test page turns a switch on; never in the live game
  let mss: MssFx | null = null;
  const mssCeleb = new CelebCam();
  const mssFlight = new FlightShape();
  const mssHead = new THREE.Vector3();
  let mssAim: { from: { x: number; y: number }; to: { x: number; y: number } } | null = null;
  let mssGoalPic = false;
  let mssPrevPhase = "";
  let mssShakeT = 9, mssShakeP = 0.6;
  let mssVel: { x: number; y: number; z: number } | null = null; // the ball's speed last frame of its flight: a sudden change is a knock
  /** This phone asks for less movement: no shake. */
  const calm = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let mssKick = false; // the kick screen shows the pitch from the ball this frame
  let kickIn = 0; // 0..1: how far down to the ball the camera has come for it
  /** THE KICK CAMERA (kickView.ts): one take, down to the ball where it lies and out after it. `w`: how far in (0..1). `big`: the ball under a held finger, times its size. */
  const kick = { live: false, low: false, t: 0, tapAt: 0, w: 0, yaw: 0, pitch: 0, at: new THREE.Vector3(), /** Where the ball is on the glass in that view (-1 … 1). */ on: new THREE.Vector2(), pos: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 48 };
  let mssGone = false; // the ball has really left your foot this kick
  const mssCamObj = new THREE.PerspectiveCamera();
  const mssV = new THREE.Vector3(), kickFrom = new THREE.Vector2(), kickTo = new THREE.Vector2();
  for (let i = 0; i < GOLD_POOL; i++) {
    const m = new THREE.SpriteMaterial({ map: goldTex, color: "#ffd75e", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(m); s.visible = false; s.renderOrder = 5; root.add(s); goldSparks.push(s);
  }
  const placeGoldTrail = (f: EngineFrame) => {
    const pts = f.goldTrail ?? [];
    for (let i = 0; i < GOLD_POOL; i++) {
      const s = goldSparks[i], p = pts[i];
      s.visible = !!p;
      if (!p) continue;
      s.position.set(p.x - CX, p.h, p.y);
      s.scale.setScalar(0.42 * p.size * (0.45 + 0.55 * p.life));
      s.material.opacity = Math.max(0, Math.min(1, p.life));
    }
  };

  // ── the captain's orders on the grass (EngineFrame.orders), in the Free
  // Roam style: flat gold marks on the pitch, as the 3D drills' rings. A run
  // is an arrow from the man to where he was sent (the one being dragged
  // now solid, the ones already given softer); the lay-off is a double ring
  // round the man it goes to. Gold is the armband's colour (the 2D game's too).
  const ORDER_GOLD = "#fbbf24";
  const orderMat = (o: number) => new THREE.MeshBasicMaterial({ color: ORDER_GOLD, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
  const shaftGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const headGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.lineTo(-0.5, -1); sh.lineTo(0.5, -1); sh.closePath();
    return new THREE.ShapeGeometry(sh).rotateX(Math.PI / 2);
  })();
  type OrderArrow = { g: any; shaft: any; head: any };
  const arrows: OrderArrow[] = [];
  const arrowMats = { given: orderMat(0.72), live: orderMat(0.95) };
  const arrowAt = (i: number): OrderArrow => {
    while (arrows.length <= i) {
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, arrowMats.given), head = new THREE.Mesh(headGeo, arrowMats.given);
      shaft.renderOrder = 5; head.renderOrder = 5;
      g.add(shaft, head); g.position.y = 0.03; g.visible = false;
      root.add(g);
      arrows.push({ g, shaft, head });
    }
    return arrows[i];
  };
  const relayRings = new THREE.Group();
  for (const [r0, r1, o] of [[0.95, 1.12, 0.95], [1.3, 1.4, 0.4]] as const) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), orderMat(o));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 5; relayRings.add(m);
  }
  relayRings.position.y = 0.03; relayRings.visible = false; root.add(relayRings);
  const placeOrders = (f: EngineFrame) => {
    const o = f.orders;
    const k = figNow();
    const list2 = o ? [...o.runs.map((r) => ({ ...r, live: false })), ...(o.drag ? [{ ...o.drag, live: true }] : [])] : [];
    list2.forEach((r, i) => {
      const a = arrowAt(i);
      const dx = r.to.x - r.from.x, dz = r.to.y - r.from.y, len = Math.hypot(dx, dz);
      const head = Math.min(len * 0.5, 0.9 * k);
      a.g.visible = len > 0.3;
      a.g.position.set(r.from.x - CX, 0.03, r.from.y);
      a.g.rotation.set(0, Math.atan2(dx, dz), 0);
      const mat = r.live ? arrowMats.live : arrowMats.given;
      a.shaft.material = mat; a.head.material = mat;
      // the shaft starts clear of his feet and stops at the head
      const start = Math.min(len * 0.25, 0.55 * k);
      a.shaft.position.z = start;
      a.shaft.scale.set(0.24 * k, 1, Math.max(0.01, len - head - start));
      a.head.position.z = len;
      a.head.scale.set(0.75 * k, 1, head);
    });
    for (let i = list2.length; i < arrows.length; i++) arrows[i].g.visible = false;
    relayRings.visible = !!o?.relay;
    if (o?.relay) { relayRings.position.set(o.relay.x - CX, 0.03, o.relay.y); relayRings.scale.setScalar(k); }
  };

  // ── the aim arrow: the 2D game's own arrow, drawn on the glass over the 3D picture ──
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg") as SVGSVGElement;
  svg.setAttribute("width", "100%"); svg.setAttribute("height", "100%");
  Object.assign(svg.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "visible" });
  svg.innerHTML = `<defs><linearGradient id="ev3dShaft" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#ea580c"/></linearGradient></defs>
    <line data-shaft stroke="url(#ev3dShaft)" stroke-linecap="round"/><polygon data-head fill="#f97316" stroke="rgba(124,45,18,0.6)" stroke-linejoin="round"/>`;
  container.appendChild(svg);
  const shaftEl = svg.querySelector("[data-shaft]") as SVGLineElement;
  const headEl = svg.querySelector("[data-head]") as SVGPolygonElement;
  const gradEl = svg.querySelector("#ev3dShaft") as SVGLinearGradientElement;

  // ── people ──
  const bodies = new Map<string, Body>();
  /** Every turn laid over a clip goes through here, and comes off again before his clips move on (boneLean.ts). */
  const leans = createLean(THREE), lean1 = leans.lean;
  /** The same men, as a list (iterating a Map needs a newer compile target). */
  const list: Body[] = [];
  /** The match's men run our own jog, run and sprint (strideRun.ts). */
  const ownRun = mStyle === "new" && motionLook() === "mocap";
  const info = (n: string): ReturnType<typeof clipInfo> => (ownRun ? runFacts(n) : null) ?? clipInfo(fb as any, n.endsWith(MIRROR) ? n.slice(0, -MIRROR.length) : n);
  const giveRun = (p: Person3D) => { if (ownRun && fb) addRunClips(THREE, p, strideKey(p.meta, p.toonHead, p.prop)); };
  /** Your dribble run: the move your thumb made and the run's marks (skillPlay.ts; asked below in frame, moveMocap and the ball). */
  const skills = createSkillPlay(THREE, root, loader, (n) => info(n));
  const loopSpeed: Record<string, number> = { jog: 3.2, sprint: 7.4, run: 5.2, walk: 1.4 };
  for (const n of Object.keys(loopSpeed)) { const s = info(n)?.speed; if (typeof s === "number") loopSpeed[n] = s; }
  /** Motion: Mocap (Settings → Look). Off (Old): every body moves exactly as it did before 9 Oct 2026. */
  const mo = motionLook() === "mocap" && !!fb;
  const fbHipsY = ((fb as any)?.scene?.userData?.hipsY as number | undefined) ?? 0;

  /**
   * Shirt numbers: ONE picture per number, shared by every man wearing it
   * (lag pass 3, 9 Oct 2026). Each man used to paint and upload his own
   * 256×256 number when he first appeared (often several at a chance start):
   * the same white digits, a new texture each time, never freed.
   */
  const numberCache = new Map<number, any>();
  const numberTex = (n: number) => {
    let t = numberCache.get(n);
    if (!t) {
      const c = newNumberCanvas(); drawShirtNumber(c, n);
      t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      numberCache.set(n, t);
      renderer.initTexture(t); // uploaded now, not mid-chance on his first draw
    }
    return t;
  };
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19]) numberTex(n);
  /**
   * Style A's skin-and-hair picture at match size (lag pass 3). Each head file
   * carries a 1024×1024 colour map (5.6 MB on the GPU with its mipmaps; six
   * heads in a match = 34 MB). From the match camera a man is at most ~120
   * pixels tall, so the GPU only ever reads the 128-pixel level and below:
   * a 512 copy draws the same picture for a quarter of the memory. The
   * loaded file is left as it is (the garden, shop and close-ups share it).
   */
  const MATCH_MAP = 512;
  const smallMaps = new Map<any, any>();
  const matchSizedMap = (p: Person3D) => {
    const m = p.body?.material as any;
    // a packed (KTX2) map stays as it is: already about the size this copy would be (lag pass 4)
    if (!m || Array.isArray(m) || !m.userData?.toon || !m.map || m.map.isCompressedTexture) return;
    const src = m.map;
    let small = smallMaps.get(src);
    if (small === undefined) {
      small = null;
      const im = src.image as { width?: number; height?: number } | undefined;
      if (im && (im.width ?? 0) > MATCH_MAP && typeof document !== "undefined") {
        try {
          const c = document.createElement("canvas");
          c.width = MATCH_MAP; c.height = Math.max(1, Math.round((MATCH_MAP * (im.height ?? im.width!)) / im.width!));
          const g = c.getContext("2d");
          if (g) {
            g.imageSmoothingQuality = "high";
            g.drawImage(im as CanvasImageSource, 0, 0, c.width, c.height);
            small = src.clone();
            small.image = c;
            small.needsUpdate = true;
            small.userData = { ...src.userData, matchSized: true };
            renderer.initTexture(small);
          }
        } catch { small = null; }
      }
      smallMaps.set(src, small);
      if (small) smallMaps.set(small, small);
    }
    if (small && m.map !== small) m.map = small;
  };
  /**
   * SPARE BODIES (9 Oct 2026, Harry's phone: a 500 ms stall mid-match). A man
   * was built (skeleton copy, mixer, clips) the first frame he appeared, often
   * several at once when a chance opened. Now bodies are built ahead: a few
   * while loading, then one a frame until there are enough for a full match,
   * and a new man just takes one and is dressed (cheap: colours and a number).
   */
  const SPARE_TARGET = 24;
  // Style A (Player style: New): a man's head is seeded by who he is, so spares are kept per head
  // (his build is a scale, set again when a spare is used).
  const toonOn = mStyle === "new";
  // "Players in a 3D match: Style A" (toon/matchLook.ts): every man lit like the Home player, with an ink edge (toon/shader.ts HOME_LIGHT)
  const homeMen = toonOn && matchPlayersStyleLook() === "styleA";
  // ...and built like him: a bigger head and broader at this small size (a man is ~6% of the screen; HOME_MATCH_BUILD)
  if (o.def.real) void import("./real/ball").then(({ setHBallLightRing }) => { ringSet = setHBallLightRing; setHBallLightRing(!homeMen); }).catch(() => {});
  // The stadium's own light on every match man (toon/shader.ts MATCH_LIGHT; Harry, 25 Dec 2026: "why are the players
  // so BRIGHT"): one set of numbers shared by all the men, changed with the time of day and turned with the camera.
  const sDraw = storyDraw(); // story mode only: null in the real game
  // (built like the talking scenes' man: his own head and shoulders. The bones, and so his feet and reach, are the same)
  // (a career match: the same body once Harry has said yes; matchBody.ts keeps his height and every touch of the ball)
  const oneBody = homeMen && careerBody(); // the slim body: a test address only (RUL-3D-024: one set of models, career and story)
  const homeLook = homeMen && !oneBody ? HOME_MATCH_BUILD.look : undefined;
  const edgeOff = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("edge") === "0"; // speed tests only
  // a career's men have no line round them (Harry, 28 Dec 2026: "don't like the outline"); the story's keep their thin soft one
  const manDraw = sDraw ?? (homeMen ? CAREER_MEN : null), noInk = homeMen && manDraw?.outlinePx === 0;
  const menOutlinePx = homeMen ? manDraw?.outlinePx ?? SMALL_MEN.outlinePx : 0;
  const matchU = {
    uHomeSky: { value: new THREE.Vector3() }, uHomeGnd: { value: new THREE.Vector3() }, uHomeSunC: { value: new THREE.Vector3() },
    uHomeSun: { value: new THREE.Vector3(-0.5, 0.75, 0.45).normalize() }, uHomeK: { value: new THREE.Vector4(1, 0.4, 0.35, 0) },
  };
  let litTod: TimeOfDay | null = null;
  const matchSunW = new THREE.Vector3();
  const lightMatchMen = (tod: TimeOfDay) => {
    if (tod !== litTod) {
      litTod = tod;
      const l = sDraw?.light ?? MATCH_LIGHT[tod];
      matchU.uHomeSky.value.set(l.sky[0], l.sky[1], l.sky[2]); matchU.uHomeGnd.value.set(l.ground[0], l.ground[1], l.ground[2]);
      matchU.uHomeSunC.value.set(l.sun[0], l.sun[1], l.sun[2]); matchU.uHomeK.value.set(1, l.sunInShade, l.side, 0);
    }
    // from the sun's own side of the picture, but never from behind the men: the side you see is the lit one
    const sd = TODS[tod].sunDir;
    matchSunW.set(sd[0], sd[1], sd[2]).normalize().transformDirection(camera.matrixWorldInverse);
    const side = Math.abs(matchSunW.x) < 0.35 ? (matchSunW.x < 0 ? -0.35 : 0.35) : matchSunW.x;
    matchU.uHomeSun.value.set(side, Math.max(0.6, matchSunW.y), Math.max(0.42, matchSunW.z)).normalize();
  };
  const homeLight = (p: Person3D) => {
    const pu = p.u as any, hu = pu.uHome?.value;
    if (hu) hu.x = homeMen ? 1 : 0;
    if (hu && homeMen) Object.assign(pu, matchU);
    // a small man reads cleanly (smallMen.ts): flat cel, a softer skin/hair picture, no kit weave at 35 px
    if (pu.uSmall?.value) pu.uSmall.value.set(homeMen && SMALL_MEN.flatCel && !manDraw ? 1 : 0, homeMen ? manDraw?.mapBias ?? SMALL_MEN.mapBias : 0, pu.uSmall.value.z, pu.uSmall.value.w);
    if (manDraw && pu.uKit2?.value) pu.uKit2.value.w = 1;
    if (manDraw) (p.outline.material as any).color?.set(manDraw.ink);
    if (noInk) { p.outline.userData.off = true; p.outline.visible = false; pu.uFill = { value: CAREER_MEN.fillM }; } // (no line: he is as full as the line made him)
    if (pu.uCloth?.value && homeMen && !SMALL_MEN.kitNoise) { pu.uCloth.value.x = 0; pu.uCloth.value.y = 0; }
  };
  /** A man who is small in the picture draws fewer triangles (world3d/farBodies.ts smallBodies; ?farbodies=0: never). */
  const lightSmall = (p: Person3D) => { if (homeMen) smallBodies(THREE, p.root, { under: SMALL_MEN.coarseUnderPx, fit: MATCH_FIT }); };
  const spareBins = new Map<string, Person3D[]>();
  const bin = (h?: ToonHead) => { const k = h ?? "-"; let l = spareBins.get(k); if (!l) { l = []; spareBins.set(k, l); } return l; };
  const spares = { push: (p: Person3D) => bin(p.toonHead).push(p), pop: () => Array.from(spareBins.values()).find((l) => l.length)?.pop() };
  let built = 0;
  const buildShell = (th?: ToonHead) => {
    const p = makePerson3d(THREE, SK, model, animG, { outline: prof.outlines && !noInk ? 0.005 : 0, outlinePx: menOutlinePx > 0 ? menOutlinePx : undefined, castShadow: prof.shadows, toonHead: toonOn ? (th ?? headsIn[built % headsIn.length]) : undefined, toonBody: toonOn ? "c1" : undefined, toonLook: homeLook });
    giveRun(p); if (fb) addClips(THREE, p, fb as any);
    homeLight(p);
    cullWhole(THREE, p.root); // off-screen men are not drawn (three3d/cullPeople.ts)
    matchSizedMap(p);
    lightSmall(p);
    p.root.visible = false;
    built++;
    return p;
  };
  /**
   * WHO WILL PLAY (lag pass 3, 9 Oct 2026). CanvasMatch names its men the
   * same way every chance ("mate0", "run1", "def3" …), and Style A seeds a
   * man's head from that name. So the spares are built for the heads the
   * match will really ask for, in the order the men usually appear. Before,
   * spares were dealt round the six heads in turn: a chance whose new men
   * shared a head emptied that head's pile and built the rest on the spot
   * (the chance-start stall), while other piles sat unused all match.
   */
  const LIKELY_SIDS = ["you", "keeper", "follower",
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((i) => [`def${i}`, `mate${i}`]),
    "run0", "run1", "run2", "run3"];
  // Style A match men (homeMen): each his own head, build, height, skin, hair and boots (lib/star/playerLook.ts)
  // …and he is the same man in every chance and on every other screen: his looks come from his squad id (`who`), not from the
  // slot he fills in this chance (RUL-3D-030). A mode with no squads has only the slot.
  const manLook = (sid: string, who = sid) => playerLookFor({ id: who, position: sid === "keeper" ? "GK" : undefined });
  const headOf = (sid: string): ToonHead | undefined => (toonOn ? storyMan(sid)?.head ?? (sid === "you" ? toonYou().head : homeMen ? manLook(sid).head : toonHeadFor(sid)) : undefined);
  const spareQueue = toonOn && homeMen && !storyOn() && o.people?.length
    ? [toonYou().head, ...o.people.slice(0, 14).map((id) => manLook("mate0", id).head)]
    : LIKELY_SIDS.slice(0, Math.max(6, SPARE_TARGET)).map(headOf);
  for (let i = 0; i < 6 && spareQueue.length; i++) { spares.push(buildShell(spareQueue.shift())); await new Promise((r) => setTimeout(r, 0)); } // (one at a time: the page gets a turn between)
  const topUpSpares = () => { if (spareQueue.length && built < SPARE_TARGET + 6) spares.push(buildShell(spareQueue.shift())); };
  /** Hold the hips over his spot: a clip's own travel (a step into a pass, a run-up) never walks him off where the 2D put him. */
  const pinHips = (p: Person3D) => {
    const r0 = p.rest.get(p.bones.Hips)?.[0];
    if (r0) { p.bones.Hips.position.x = r0.x; p.bones.Hips.position.z = r0.z; }
  };
  /** His legs against the size the clips were measured at (a career's men are real-sized): his steps keep up with the grass. */
  const legs = homeMen ? REAL_MEN : 1;
  const touchV = new THREE.Vector3();
  /** matchBody.ts: moved so that his glove, foot or head is where it has always been when it meets the ball (scene metres). `placed`: his foot is on the ball already. */
  const touchFor = (b: Body, dt: number, placed = false): import("three").Vector3 => {
    const clip = placed ? null : /^(once|dive|wind|shot1):/.test(b.state) ? b.state.slice(b.state.indexOf(":") + 1) : null;
    const v = touchShift(b.p, (b.touch ??= { w: 0, clip: "" }), clip, dt, touchV), c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return v.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
  };
  /** The strike clips you can play, and which foot meets the ball in each. */
  const STRIKES: Record<string, "R" | "L"> = { shot_r: "R", kick_l: "L", shot_low: "R", chip: "R", volley: "R", pass_inside: "R", pass_lofted: "R", kick_r: "R" };
  /**
   * You only, once, as your body is made: pose each strike clip at its contact moment (hips held,
   * as the match plays it) and note where the kicking foot is, in his own frame. You are then
   * stood so that foot meets the ball (Harry: "kicking … with the ball").
   */
  const calibrateFeet = (p: Person3D): Record<string, [number, number]> => {
    const out: Record<string, [number, number]> = {};
    const pos = p.root.position.clone(), rot = p.root.rotation.y, sc = p.root.scale.x;
    p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.root.scale.setScalar(1);
    const v = new THREE.Vector3();
    for (const [clip, side] of Object.entries(STRIKES)) {
      const a = p.actions[clip], foot = p.bones[side === "R" ? "RightFoot" : "LeftFoot"];
      const c = info(clip)?.contact;
      if (!a || !foot || c === undefined) continue;
      a.reset(); a.play(); a.setEffectiveWeight(1); a.paused = true; a.time = c;
      p.mixer.update(0);
      pinHips(p);
      p.root.updateMatrixWorld(true);
      foot.getWorldPosition(v);
      out[clip] = [v.x, v.z];
      a.setEffectiveWeight(0); a.stop(); a.paused = false;
    }
    p.mixer.update(0);
    p.root.position.copy(pos); p.root.rotation.set(0, rot, 0); p.root.scale.setScalar(sc);
    return out;
  };
  /** The ball's middle ahead of his ankle bone at contact (his metres), so that the boot's own skin just touches it: measured off the skin, a 1.05 ball. */
  const BALL_AHEAD: Record<string, number> = { kick_r: 0.211, kick_l: 0.22, shot_r: 0.22, shot_low: 0.22, pass_inside: 0.172, pass_lofted: 0.248, chip: 0.25 };
  /** ...and how much further ahead today's ball sits than that one (28 Dec 2026: it is bigger, so his boot stops sooner). */
  const BALL_MORE = BALL_R * (SIZE3D.ball - 1.05);
  /** Pitch metres from his root to the ball at contact in `clip`, turned by `yaw`, at size `fs` (null: not calibrated). */
  const footToBall = (b: Body, clip: string, fs: number, yaw = b.yaw): { x: number; y: number } | null => {
    const f = b.footAt?.[clip];
    if (!f) return null;
    // the ball sits just ahead of the foot bone (the clip's own ball spot minus its foot point, clip metres × his size)
    const ci = info(clip);
    const ax = ci?.ball && ci.contactPoint ? (ci.ball[0] - ci.contactPoint[0]) * b.k : 0;
    const az = BALL_AHEAD[clip] !== undefined ? BALL_AHEAD[clip] * b.k : ci?.ball && ci.contactPoint ? (ci.ball[1] - ci.contactPoint[2]) * b.k : 0;
    const lx = (f[0] + ax) * fs, lz = (f[1] + az) * fs + BALL_MORE;
    // three: X = x - CX, Z = y; a turn of yaw about up
    return { x: lx * Math.cos(yaw) + lz * Math.sin(yaw), y: -lx * Math.sin(yaw) + lz * Math.cos(yaw) };
  };
  /** A kick on the run: his own foot, unless the other one saves him more than CARRY_KICK.swap metres of going round the ball. */
  const nearFoot = (b: Body, own: string, ball: { x: number; y: number }): string => {
    const other = own === "kick_l" ? "kick_r" : "kick_l", run = Math.hypot(b.vx, b.vy) > 1 ? yawOf(Math.atan2(b.vy, b.vx)) : b.yaw;
    // sideways only: ahead or behind, his own stride brings him there
    const side = (c: string): number => { const o = b.play.has(c) ? footToBall(b, c, figNow(), run) : null; return o ? Math.abs((ball.x - o.x - b.x) * Math.cos(run) - (ball.y - o.y - b.y) * Math.sin(run)) : Infinity; };
    return side(own) - side(other) > CARRY_KICK.swap ? other : own;
  };
  /** The run-up-and-strike clip for his kicking foot, if the body has it. */
  const runClip = (b: Body, fig: EngineFrameFigure): string | null =>
    fig.kickFoot < 0 ? (b.play.has("kick_l") ? "kick_l" : null) : (b.play.has("kick_r") ? "kick_r" : null);
  /** Where the run-up clip is held while the strike screen waits: settled over the ball (kickPlay.ts). */
  const runHold = (clip: string) => Math.max(0.05, settledAt(clip, info(clip)?.contact ?? 1.37));
  /** Numbers for real players: one that suits his place in the team, his for the match, and never two the same in one shirt. */
  const shirtNumbers = new Map<string, number>();
  const numberOf = (sid: string, who?: string): number => {
    if (!who || storyNumber(sid)) return numberFor(sid);
    const side = /^(def|chase|td\d)/.test(sid) ? "them" : "us", key = `${side}:${who}`, had = shirtNumbers.get(key);
    if (had) return had;
    const pos = knownPerson(who)?.position ?? "", used = new Set([...Array.from(shirtNumbers).filter(([k]) => k.startsWith(side)).map(([, n]) => n), ...(side === "us" ? [1, numberFor("you")] : [1])]);
    const like = /CB$/.test(pos) ? [4, 5, 6, 15] : /^[LR]B$|WB$/.test(pos) ? (pos.startsWith("L") ? [3, 12, 23] : [2, 22, 24]) : /DM$/.test(pos) ? [6, 16, 4] : /^[LR][WM]$/.test(pos) ? [11, 7, 17, 21] : /ST$|CF$/.test(pos) ? [9, 19, 18, 20] : [8, 10, 14, 25];
    let n = like.find((k) => !used.has(k)) ?? 2;
    while (used.has(n)) n++;
    shirtNumbers.set(key, n);
    return n;
  };
  const makeBody = (sid: string, shirt: string, shorts: string, who?: string): Body => {
    const st = storyMan(sid), me = who ?? sid;
    const ml = st ?? (homeMen && sid !== "you" ? manLook(sid, me) : null);
    const tb = toonOn ? (sid === "you" && !st ? toonYou().body : ml ? ml.body : toonBodyFor(sid)) : undefined;
    const th = toonOn ? (sid === "you" && !st ? toonYou().head : ml ? ml.head : toonHeadFor(sid)) : undefined;
    const spare = bin(th).pop();
    const p = spare ?? makePerson3d(THREE, SK, model, animG, { outline: prof.outlines && !noInk ? 0.005 : 0, outlinePx: menOutlinePx > 0 ? menOutlinePx : undefined, castShadow: prof.shadows, toonBody: tb, toonHead: th, toonLook: homeLook });
    if (!spare) { built++; cullWhole(THREE, p.root); matchSizedMap(p); lightSmall(p); homeLight(p); }
    (p as import("../people3d").Person3D & { fixedHeight?: boolean }).fixedHeight = true; // his age never changes his height in a match (people/ageBody.ts)
    if (tb) setToonBuild(p, tb);
    if (tb && homeMen) p.root.children[0]?.scale.multiply(oneBody ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(...HOME_MATCH_BUILD.across)).multiply(new THREE.Vector3(1, ml?.height ?? 1, 1));
    // the keeper a little taller than his team (Harry, 13 Oct 2026). His own build, under the root, so his
    // root stays SIZE3D.keeper (size3d.ts): one fixed size, the same in every chance and every frame.
    if (sid === "keeper" && (tb || !spare)) p.root.children[0]?.scale.multiply(new THREE.Vector3(1.03, homeMen ? 1 : KEEPER_TALL, 1.03));
    const look: PersonLook = {
      skin: toonOn ? (sid === "you" && !st ? toonYou().skin : ml ? ml.skin : toonSkinFor(sid)) : SKINS[hashOf(sid) % SKINS.length],
      hair: toonOn ? (sid === "you" && !st ? toonYou().hair : ml ? ml.hair : toonHairFor(sid)) : "#1b120c",
      kit: storyKit(shirt, shorts) ?? { shirt, trim: shorts }, number: st && !st.number ? null : numberTex(numberOf(sid, who)),
      ...(st?.plain ? { suit: { coat: shirt, trousers: shorts, shirt: st.plain, tie: st.plain, shoes: st.boots } } : {}), // his own clothes (the cage, the garages)
      // his haircut and beard (bald, waves, cornrows, stubble, beard off: playerLook.ts → people/likeness.ts)
      ...(ml ? { hairCut: ml.hairCut, browDark: ml.browDark } : {}),
      // (you: the barber's cut and style, as everywhere else)
      ...(st?.hairMesh ? { hairMesh: st.hairMesh } : {}),
      ...(sid === "you" && !st && toonOn && toonYou().hairLook?.head === th ? { hairCut: toonYou().hairLook!.cut, hairMesh: toonYou().hairLook!.mesh ?? null } : {}),
      accessories: [...(sid === "keeper" ? [{ slot: "hands" as const, color: "#f5f5f5", color2: "#16a34a" }] : []), ...(ml ? [{ slot: "boots" as const, color: sDraw && !st ? "#1d1c1b" : ml.boots }] : []), ...(sid === "you" && !st && toonOn && toonYou().boots ? [bootWorn(toonYou().boots!)] : [])],
    };
    dressPerson3d(THREE, p, look);
    plainHead(p, look.skin, look.hair ?? "#1b120c");
    // (a man of the story brings his own face; you and the squads have yours: toon/matchFace.ts)
    if (st) st.face?.(p);
    else if (homeMen) { try { manFaces?.faceOnMatchMan(THREE, p, sid === "you" ? sid : me, ml as import("../playerLook").PlayerLook | null, tier === "high" ? 1 : 0.5); } catch (e) { console.warn("[match face]", e); } }
    if (homeMen && !oneBody) realHeight(p, REAL_MEN, sid === "keeper" ? KEEPER_TALL : 1);
    if (oneBody) { const own = !st && sid !== "you" && ml && manFaces ? manFaces.matchFaceId(me, ml as import("../playerLook").PlayerLook) : null; standTall(p, own, REAL_MEN, sid === "keeper" ? KEEPER_TALL : 1); if (own && !sDraw) manFaces?.inkMatchMan(THREE, p, own); }
    relaxHands(THREE, p);
    if (!spare) giveRun(p);
    if (fb && !spare) addClips(THREE, p, fb as any);
    p.root.visible = true;
    const play = new ClipPlayer(THREE, p.actions);
    const first = sid === "keeper" && play.has("ready_shuffle") ? "ready_shuffle" : "idle";
    // Mocap: every man starts his idle at his own moment and breathes at his own pace (no one in step)
    const idleOff = ((hashOf(sid) * 0.6180339887) % 1 + 1) % 1;
    const rate = 0.9 + (hashOf(`${sid}~rate`) % 21) / 100;
    const footAt = sid === "you" && animFix ? calibrateFeet(p) : undefined;
    play.play(first, { fade: 0, ...(mo ? { from: idleOff * p.actions[first].getClip().duration, speed: rate } : {}) });
    root.add(p.root);
    kit?.stylePeople([p]);
    h?.dressPeople([p]);
    // (his modelled hair comes in a moment later: it takes the same light)
    if (look.hairMesh) void import("./toon/yourHair").then((m) => m.wearHairOn(THREE, p, look.hairMesh ?? null)).then(() => { kit?.stylePeople([p]); h?.dressPeople([p]); }).catch(() => {});
    const hipsRest = p.rest.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y;
    const k = fbHipsY > 0 ? hipsRest / fbHipsY : 1;
    return { p, play, look, sid, kitKey: `${shirt}|${shorts}`, x: 0, y: 0, vx: 0, vy: 0, yaw: 0, state: mo ? first : "idle", onceLeft: 0, lastAct: -1, kicking: false, seen: 0, init: false, k, idleOff, rate, turnReady: 0, footAt };
  };
  /** A man whose head was not fetched: he plays in one that was, for the moment it takes, and is then made again in his own. */
  const lateHeads = new Set<ToonHead>();
  const fetchHead = (b: Body, h: ToonHead) => {
    b.headDue = h;
    if (lateHeads.has(h)) return;
    lateHeads.add(h);
    const at = TOON_ALL_HEADS.indexOf(h), set = (model as unknown as { toonBodies: unknown[] }).toonBodies;
    loadPeople3d(loader, "player", body, [h], mStyle).then((g) => {
      set[at] = (g as unknown as { toonBodies: unknown[] }).toonBodies[at];
      for (const m of list.filter((x) => x.headDue === h)) {
        m.p.root.visible = false; root.remove(m.p.root); list.splice(list.indexOf(m), 1);
        if (bodies.get(m.sid) === m) bodies.delete(m.sid);
      }
    }).catch((e) => { lateHeads.delete(h); console.warn("[match] a head did not load", h, e); });
  };
  let bodyFrame = 0;
  const bodyFor = (sid: string, shirt: string, shorts: string, face?: string, who?: string): Body => {
    let b = bodies.get(sid);
    // A real player keeps one body all match: when this chance puts somebody else in the slot, the man who was in it steps out
    // (kept, unseen) and the one named comes in, wherever he was last. Only bodies nobody shows this frame are taken.
    if (who && sid !== "you" && homeMen && !storyMan(sid) && b?.who !== who) {
      const his = list.find((m) => m.who === who && m.seen !== bodyFrame);
      if (b) { bodies.delete(sid); b.init = false; b.p.root.visible = false; }
      if (his) { if (bodies.get(his.sid) === his) bodies.delete(his.sid); his.sid = sid; his.init = false; his.p.root.visible = true; bodies.set(sid, his); }
      b = his;
    }
    // story mode: "you" can be Marv for one kick and Jamie for the next. Each keeps his own body
    const as = sid === "you" ? storyMan(sid)?.key : undefined;
    if (as && b && b.as !== as) { bodies.delete(sid); bodies.set(`you:${b.as}`, b); b = bodies.get(`you:${as}`); if (b) { bodies.delete(`you:${as}`); bodies.set(sid, b); } }
    if (!b) { b = makeBody(sid, shirt, shorts, who); b.as = as; b.who = who; bodies.set(sid, b); list.push(b);
      if (named && sid !== "you") { const h = manLook(sid, who).head; if (b.p.toonHead && b.p.toonHead !== h) fetchHead(b, h); } }
    const key = `${shirt}|${shorts}`;
    if (b.kitKey !== key) { b.kitKey = key; b.look.kit = storyKit(shirt, shorts) ?? { shirt, trim: shorts }; dressPerson3d(THREE, b.p, b.look); }
    if (face && face !== b.faceUrl) {
      b.faceUrl = face;
      const bb = b;
      void faceFromUrl(face).then((r) => {
        if (!r || bb.faceUrl !== face || !bodies.has(bb.sid)) return;
        bb.look.face = r.face; bb.look.faceSkin = r.skin; bb.look.skin = r.skin;
        dressPerson3d(THREE, bb.p, bb.look);
      });
    }
    return b;
  };

  /** Pitch angle (0 = +x) → the root's turn (0 faces +y, out of the goal). */
  const yawOf = (facing: number) => Math.PI / 2 - facing;
  const turnTo = (b: Body, want: number, dt: number, rate = 9) => {
    let d = want - b.yaw;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const step = d * Math.min(1, dt * rate);
    // Mocap: never faster than a man can turn (a fixed share per frame spun him on planted feet)
    // (on your dribble run a man who is slowing down or standing steps round; only at a run does he swing about)
    const cap = mo ? onRun && b.sid !== "you" && b.sid !== "keeper" ? MO.stepTurn + (MO.maxTurn - MO.stepTurn) * Math.max(0, Math.min(1, (Math.hypot(b.vx, b.vy) - 3) / 2.5)) : MO.maxTurn : smooth() ? MO.smoothTurn : Infinity;
    b.yaw += Math.sign(step) * Math.min(Math.abs(step), cap * dt);
  };
  const startLoop = (b: Body, name: string) => {
    const n = b.play.has(name) ? name : name === "ready_shuffle" ? "idle" : name === "sprint" ? "jog" : "idle";
    if (b.state === n) return;
    if (smooth() && b.sw !== undefined && LOCO.has(b.state) && LOCO.has(n) && nowT - b.sw < MO.smoothDwell) return;
    b.play.play(n, { fade: smooth() ? Math.max(0.22, MO.smoothFade) : 0.22 });
    b.state = n; b.sw = nowT;
  };
  const startOnce = (b: Body, clip: string, ago: number, speed = 1, fade?: number) => {
    if (!b.play.has(clip)) return false;
    const ci = info(clip);
    const contact = ci?.contact ?? 0.3;
    const dur = ci?.duration ?? b.p.actions[clip].getClip().duration;
    // the match says so as it happens: he comes in from a little before it, quickly, so the swing or the lunge is seen, not only its end
    const lead = mo && ago < 0.05 ? leadFor(clip) : 0;
    const from = lead ? Math.max(0, contact - lead) : Math.min(dur, contact + ago * speed);
    if (from >= dur - 0.05) return false;
    b.leadTo = lead ? contact : undefined;
    b.play.play(clip, { fade: fade ?? (mo ? BLEND.strike : 0.06), from, speed, once: true });
    b.state = `once:${clip}`;
    b.onceLeft = (dur - from) / speed;
    return true;
  };
  const clipForAct = (b: Body, kind: string, mode?: string): string | null => {
    const has = (n: string) => b.play.has(n);
    switch (kind) {
      case "shot":
        if (mode === "header") return "header_stand";
        if (mode === "volley") return "volley";
        if (mode === "chip" && has("chip")) return "chip";
        return "shot_r";
      case "pass": return mode === "header" ? "header_stand" : has("pass_inside") ? "pass_inside" : "pass";
      case "clearance": return mode === "header" ? "header_stand" : "pass_lofted";
      case "block": return "poke_tackle";
      case "touch": return mode === "header" ? "header_stand" : "first_touch";
      default: return null;
    }
  };

  // ── MOTION: MOCAP — how the men move (Settings → Look → "Motion: Mocap | Old") ──
  // The on-pitch motion pass (Harry, 9 Oct 2026: "isn't 100%"). Only these
  // functions read MO; with Motion: Old the code above plays exactly as before.
  const wrapPi = (d: number) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  /** The hips' turn about the up axis (the clips turn him through the hips). */
  const hipsYaw = (b: Body) => { const q = b.p.bones.Hips.quaternion; return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)); };
  const clipDur = (b: Body, n: string) => b.p.actions[n]?.getClip().duration ?? info(n)?.duration ?? 1;
  const LOCO = new Set(["walk", "jog", "run", "sprint"]);
  /** A loop, mocap way: a stride continues at the same foot (walk → jog), an idle starts at the man's own moment. */
  const startLoopM = (b: Body, name: string, fade = 0.25) => {
    const n = b.play.has(name) ? name : name === "run" ? "jog" : name === "walk" ? "jog" : name === "ready_shuffle" ? "idle" : name === "sprint" ? "jog" : "idle";
    if (b.state === n) return;
    if (smooth()) {
      // a gait change waits out the last one (no walk/jog/walk flicker); every other change still crossfades
      if (b.sw !== undefined && (LOCO.has(b.state) || b.state === "idle") && (LOCO.has(n) || n === "idle") && nowT - b.sw < MO.smoothDwell) return;
      if (fade > 0) fade = Math.max(LOCO.has(b.state) === LOCO.has(n) ? fade : 0, blendFor(b.state, n, (c) => LOCO.has(c)));
      b.sw = nowT;
    }
    const dur = clipDur(b, n);
    let from = b.idleOff * dur;
    const pa = b.p.actions[b.state];
    if (LOCO.has(b.state) && LOCO.has(n) && pa) {
      const plant = (c: string) => (info(c)?.plants?.L?.[0]?.[0] as number | undefined) ?? 0;
      const pd = clipDur(b, b.state);
      const ph = ((((pa.time - plant(b.state)) / pd) % 1) + 1) % 1;
      from = (plant(n) + ph * dur) % dur;
    } else if (LOCO.has(n)) from = (info(n)?.plants?.L?.[0]?.[0] as number | undefined) ?? 0; // off the mark: he pushes off a boot that is on the grass
    b.play.play(n, { fade, from, speed: n === "idle" || n === "ready_shuffle" ? b.rate : 1 });
    b.state = n;
  };
  /** Which loop his pace wants: idle, walk, jog, run, sprint (a band at each edge so he doesn't flicker). */
  const gaitFor = (b: Body, sp: number, u: number) => {
    if (sp < (b.state === "idle" ? MO.idleBelow : MO.idleBelow * 0.7)) return "idle";
    if (ownRun && sp > 1.4) {
      // our own loops: the one whose stride is nearest his pace, so his feet go round at a runner's beat. (Until 31 Dec 2026 he sprinted
      // from 5 m/s, a stride made for 9 at half its pace: legs far apart, in slow motion, "like scissors".)
      const own = (n: string) => { const q = runInfoOf(b.p, n); return q ? q.speed * b.p.root.scale.z * b.p.root.children[0].scale.z : 0; }, J = own("jog"), R = own("run"), S = own("sprint");
      if (J > 0 && R > J && S > R) {
        const edge = (at: number, up: boolean) => at * (up ? 0.95 : 1.05), run = b.state === "run", spr = b.state === "sprint", walks = !(b.sid === "you" && onRun) && b.state !== "run" && !spr; // (with the ball at his feet he never walks)
        if (sp > edge(Math.sqrt(R * S), spr)) return "sprint";
        if (sp > edge(Math.sqrt(J * R), run || spr)) return "run";
        if (!walks || sp > edge(J * 0.52, b.state === "jog")) return "jog";
        return "walk";
      }
    }
    const g = MO.gaits;
    let i = g.findIndex(([, lim]) => u < lim);
    const cur = g.findIndex(([n]) => n === b.state);
    if (cur >= 0 && Math.abs(i - cur) === 1 && Math.abs(u - g[Math.min(i, cur)][1]) < MO.gaitBand) i = cur;
    return g[i][0];
  };
  /** A one-shot (celebration, head in hands): played once, then he stands. */
  const oneShotThenIdle = (b: Body, name: string) => {
    if (b.shotDone === name || !b.play.has(name)) { startLoopM(b, "idle"); return; }
    if (b.state !== `shot1:${name}`) { b.play.play(name, { fade: 0.22, once: true }); b.state = `shot1:${name}`; return; }
    const a = b.p.actions[name];
    if (a.time >= clipDur(b, name) - 0.05) { b.shotDone = name; startLoopM(b, "idle", 0.35); }
  };
  /** A big turn standing still: a step round, not a spin. Returns false when it can't. */
  const startTurn = (b: Body, d: number, t: number) => {
    const clip = d > 0 ? "turn_l" : "turn_r";
    if (!b.play.has(clip)) return false;
    b.play.play(clip, { fade: 0.12, from: 0.15, speed: MO.turnSpeed, once: true });
    b.state = `turn:${clip}`;
    // how far the clip itself turns his hips (turn_l ≈ +92°, turn_r ≈ −88°)
    b.turn = { clip, start: b.yaw, d, theta: d > 0 ? 1.6 : -1.5, h: 0 };
    b.unturn = undefined;
    b.turnReady = t + 1.6;
    return true;
  };
  /**
   * Out of a step round. No clip is ever cut dead (animBlend.ts), so the turn's own hips stay round for a few pictures: until 28 Dec
   * 2026 the root took the whole turn at once and his body swung 90 degrees too far and back at the end of every one.
   */
  const leaveTurn = (b: Body, yaw?: number) => {
    const tr = b.turn;
    if (!tr) return;
    b.yaw = yaw ?? tr.start + (tr.h * tr.d) / tr.theta;
    b.unturn = { a: b.p.actions[tr.clip], h: tr.h }; b.turn = undefined;
  };
  /** The way his root is drawn. */
  const rootYaw = (b: Body): number => {
    const u = b.unturn;
    if (!u) return b.yaw;
    const w = u.a.enabled ? u.a.getEffectiveWeight() : 0;
    if (w < 0.01) { b.unturn = undefined; return b.yaw; }
    return b.yaw - u.h * w;
  };
  /** After the mixer: drive his root so hips + root turn exactly `d`, keep him on his spot, and end the turn. */
  const settleTurn = (b: Body, sp: number) => {
    const tr = b.turn;
    if (!tr) return;
    const a = b.p.actions[tr.clip];
    const h = tr.h = wrapPi(hipsYaw(b));
    const over = b.state !== `turn:${tr.clip}` || a.time >= clipDur(b, tr.clip) - 0.06;
    if (over || sp > 1.2) {
      // end: the root takes the whole turn; cut (no fade) so the hips don't swing back
      leaveTurn(b, over ? tr.start + tr.d : undefined);
      if (b.state === `turn:${tr.clip}`) { b.state = ""; startLoopM(b, sp < MO.idleBelow ? "idle" : "walk", 0); b.play.update(0); b.p.mixer.update(0); }
      return;
    }
    b.yaw = tr.start + h * (tr.d / tr.theta - 1);
    // the capture walks him round; here he turns on his spot
    const r0 = b.p.rest.get(b.p.bones.Hips)?.[0];
    if (r0) { b.p.bones.Hips.position.x = r0.x; b.p.bones.Hips.position.z = r0.z; }
  };

  /** Story mode: you over the ball. The idle clip stands with its feet together; here they are apart, knees soft, a little forward. */
  const readyStance = (b: Body) => {
    const left = activeFoot() === "left";
    for (const [side, s] of [["Left", 1], ["Right", -1]] as const) {
      const back = (side === "Left") === left, out = back ? 5 : 9; // his weight is on the back one, the one he kicks with
      lean1(b.p, `${side}UpLeg`, [0, 0, 1], s * out);
      lean1(b.p, `${side}UpLeg`, [1, 0, 0], back ? 2 : -16);
      lean1(b.p, `${side}Leg`, [1, 0, 0], back ? 8 : 20);
      lean1(b.p, `${side}Foot`, [1, 0, 0], back ? -10 : -4);
      lean1(b.p, `${side}Foot`, [0, 0, 1], -s * out);
      lean1(b.p, `${side}Arm`, [0, 0, 1], s * 12);
      lean1(b.p, `${side}Arm`, [1, 0, 0], 26);
      lean1(b.p, `${side}ForeArm`, [1, 0, 0], -62);
    }
    lean1(b.p, "Spine", [1, 0, 0], 6);
    lean1(b.p, "Head", [1, 0, 0], 10); // his eyes on the ball
  };
  /** An outfield man's moves, Motion: Mocap. Runs the mixer itself. */
  /**
   * A man defending near the ball: facing it, knees bent. He goes across with side steps, gives ground
   * without turning his back, and waits on his toes (it was: a stroll in whatever direction, then a stock-still stand).
   */
  const jockey = (b: Body, fig: EngineFrameFigure, u: number) => {
    const lat = b.vx * Math.cos(b.yaw) - b.vy * Math.sin(b.yaw), fwd = b.vx * Math.sin(b.yaw) + b.vy * Math.cos(b.yaw), own = u / Math.max(0.01, Math.hypot(b.vx, b.vy));
    b.side = Math.abs(lat) > (b.side ? 0.18 : 0.3) && Math.abs(lat) > Math.abs(fwd) * (b.side ? 0.7 : 1);
    if (b.side) {
      const ux = Math.abs(lat) * own, n = `${ux > 2 ? "shuffle" : "side_step"}_${lat > 0 ? "l" : "r"}`;
      startLoopM(b, b.play.has(n) ? n : "ready_shuffle", 0.2);
      const cs = info(n)?.speed;
      if (b.state === n && typeof cs === "number") b.p.actions[n].timeScale = Math.max(0.6, Math.min(1.8, ux / cs));
    } else if (Math.abs(fwd) > 0.35) { b.backing = fwd < 0; startLoopM(b, fwd < 0 ? "walk" : gaitFor(b, Math.abs(fwd), u)); }
    else startLoopM(b, "ready_shuffle", 0.2);
  };
  /** The way in, early: from what the match already knows is coming to him. Never moves the moment the ball is met. */
  const seesIt = (b: Body, fig: EngineFrameFigure, f: EngineFrame) => {
    // met: the rest of it at its own pace (the way in may have been slowed to arrive on time; until 28 Dec 2026 the rest stayed slow, and a header hung in the air). A leap comes down as fast as a man falls.
    const e = b.early, ea = e && b.state === `once:${e}` ? b.p.actions[e] : null;
    if (ea && ea.time >= (info(e!)?.contact ?? 0.3)) { ea.timeScale = b.leap ? FALL : 1; b.early = undefined; b.done = e; }
    const bl = f.ball;
    let clip: string | null = null, soon = 0, air = false;
    // he has just brought it down: the touch is seen first, then he goes into the shot
    if (fig.strikesIn !== undefined && fig.strikesIn > TOUCH_THEN && b.state === "once:first_touch") return;
    if (fig.strikesIn !== undefined) { clip = "shot_r"; soon = fig.strikesIn; }
    else if (reach.has(fig.sid) && (reach.get(fig.sid)!.up || (bl?.live && f.phase === "flight"))) {
      const r = reach.get(fig.sid)!;
      soon = r.soon; air = r.air;
      clip = air ? "header_stand" : fig.team === "them" ? "poke_tackle" : "first_touch";
    }
    if (!clip || !b.play.has(clip)) { if (b.early && b.state === `once:${b.early}` && b.p.actions[b.early].time < (info(b.early)?.contact ?? 0.3)) b.p.actions[b.early].timeScale = 1; else b.early = undefined; return; }
    const cc = info(clip)?.contact ?? 0.3, a = b.p.actions[clip];
    if (b.done && b.state !== `once:${b.done}`) b.done = undefined;
    if (b.done === clip) return; // (he is still in the one he has just made)
    if (b.state === `once:${clip}` && b.early === clip) { if (a.time < cc) a.timeScale = Math.max(0.4, Math.min(4, (cc - a.time) / Math.max(0.02, soon))); return; }
    const w = wayIn(clip, soon);
    if (soon > (WAY_IN[clip] ?? 0) * 1.05 || soon < 0.04) return;
    if (b.turn) leaveTurn(b);
    b.play.play(clip, { fade: 0.12, from: Math.max(0, cc - w.from), speed: w.rate, once: true });
    b.state = `once:${clip}`; b.early = clip; b.leadTo = undefined;
    b.leap = air && reach.get(fig.sid)?.up ? leapTo({ x: 0, y: 0, z: 2.1 }, b.k * figNow()) : air && bl ? leapTo({ x: bl.x + bl.vx * soon - b.x, y: bl.y + bl.vy * soon - b.y, z: bl.z + bl.vz * soon - 4.905 * soon * soon }, b.k * figNow()) : undefined;
  };
  /** The men this ball is about to get to (moveFeel.ts meets), worked out once a frame: everyone who can go up for a high one, the nearest of each side for a low one. */
  const reach = new Map<string, { soon: number; z: number; air: boolean; /** Straight up, where he stands. */ up?: boolean }>();
  const whoNext = (f: EngineFrame) => {
    reach.clear();
    const bl = f.ball, wait = f.phase === "aim" && f.air?.eyes && f.air.feel?.jumpers ? f.air : null;
    if (mo && wait && wait.D - wait.t > 0 && wait.D - wait.t < 1.2) { // a corner to your head: the men round you go up with you, each where he stands
      const near = f.figures.map((g) => ({ sid: g.sid, b: bodies.get(g.sid) })).filter((q) => q.sid !== "you" && q.b?.init && !q.b.dive && q.sid !== "keeper").map((q) => ({ sid: q.sid, d: Math.hypot(q.b!.x - wait.spot.x, q.b!.y - wait.spot.y) }));
      near.sort((a, b) => (eyeSeen.has(b.sid) ? 1 : 0) - (eyeSeen.has(a.sid) ? 1 : 0) || a.d - b.d).slice(0, wait.feel!.jumpers).forEach((q, i) => { if (q.d < (eyeSeen.has(q.sid) ? EDGE.jump : 6)) reach.set(q.sid, { soon: wait.D - wait.t + [0, 0.07, -0.05][i % 3], z: 2.1, air: true, up: true }); });
    }
    if (!mo || !bl?.live || bl.inNet || f.phase !== "flight" || f.goalSide) return;
    // a ball struck at the goal: your own men step out of its way
    const at0 = bl.vy < -13 ? bl.x + bl.vx * (bl.y / -bl.vy) : 99, shot = Math.abs(at0 - CX) < 6;
    const low: { sid: string; us: boolean; soon: number; z: number }[] = [];
    for (const g of f.figures) {
      const b = bodies.get(g.sid);
      if (g.sid === "you" || !b?.init || (shot && g.team === "us")) continue;
      const up = meets(bl, b, LEAP.reach, 0.75, LEAP.near);
      if (up && up.z > 1.4 && up.z < LEAP.top) { reach.set(g.sid, { ...up, air: true }); continue; }
      const m = meets(bl, b, g.team === "us" ? 0.9 : 0.75, 0.75);
      if (m && m.z <= 1.4) low.push({ sid: g.sid, us: g.team === "us", ...m });
    }
    low.sort((a, b) => a.soon - b.soon);
    let us = 0, them = 0;
    for (const m of low) if (m.us ? us++ < 2 : them++ < 1) reach.set(m.sid, { soon: m.soon, z: m.z, air: false });
  };
  /** A cross you have just hit: the match's ball has flown its first step (half a metre) before the picture freezes on the contact. It is drawn on his boot or his head until it goes, and is on its own path again this soon after (s). */
  let airBall: { x: number; y: number; z: number; w: number } | null = null; const AIR_JOIN_S = 0.1, CROSS_LIFT_S = 0.12;
  /** The same move off his left foot: the clip reflected on his own body, the first time he needs it. */
  const leftOf = (b: Body, clip: AirClip): string => {
    const n = clip + MIRROR, c = (fb as any)?.animations.find((q: import("three").AnimationClip) => q.name === clip);
    if (!b.play.has(n) && c) addClips(THREE, b.p, { ...(fb as any), animations: [mirrorClip(THREE, (fb as any).scene, c, n)] });
    return b.play.has(n) ? n : clip;
  };
  /** You, with a cross on its way to you: the volley or the header itself, on the match's clock (airStrike.ts). True while it has him. */
  const upForIt = (b: Body, f: EngineFrame, fig: EngineFrameFigure, dt: number): boolean => {
    const air = f.phase === "aim" ? f.air : null;
    if (air && (f.kind === "volley" || f.kind === "header")) b.airWas = { kind: f.kind, ball: { x: air.spot.x, y: air.spot.y, z: (air.z ?? 1) + BALL_R * SIZE3D.ball } };
    else if (f.phase !== "flight" || chanceCut) { b.airWas = undefined; if (!b.air?.gone) b.air = undefined; }
    if (air && b.air?.gone && air.D - air.t > AIR_HIT.lead) b.air = undefined; // the next cross: he can go up again
    const was = b.airWas, struck = !!was && !air && f.phase === "flight";
    if (was && !b.air && (struck || (air && air.D - air.t <= AIR_HIT.lead && (was.kind === "volley" || air.move)))) {
      const clip = airClipFor(was.kind, air?.move, was.ball.z);
      if (clip && b.play.has(clip)) {
        if (b.turn) leaveTurn(b);
        const cc = info(clip)?.contact ?? 0.5, from = airClipAt(cc, air ? air.D - air.t : 0);
        const name = fig.kickFoot < 0 && clip !== "header_stand" && clip !== "header_diving" ? leftOf(b, clip) : clip;
        b.air = { clip, name, left: name !== clip, x: b.x, y: b.y, from, ball: was.ball, yaw: wrapPi(yawOf(Math.atan2(-was.ball.y, CX - was.ball.x)) + (AIR_MOVES[clip].back ? Math.PI : 0)) };
        b.play.play(name, { fade: struck ? 0.06 : 0.14, from, speed: 0, once: true });
        b.state = `once:${name}`;
      }
    }
    const m = b.air;
    if (!m || m.gone) {
      if (m && was) b.kicking = fig.kick; // he is down again and the ball has gone past his head: no kick to draw, he watches it
      return false;
    }
    const a = b.p.actions[m.name], cc = info(m.clip)?.contact ?? 0.5;
    if (!a || b.state !== `once:${m.name}`) { b.air = undefined; return false; }
    if (struck && !m.hit) { m.hit = { total: fig.kickIn ?? 0, t: 0, from: m.clip === "header_stand" ? a.time : Math.min(a.time, cc) }; if (f.ball) airBall = { x: m.ball.x - f.ball.x, y: m.ball.y - f.ball.y, z: m.ball.z - f.ball.z - BALL_R * SIZE3D.ball, w: 1 }; }
    if (m.hit) {
      const held = fig.kickIn ?? 0;
      // the ball has gone: the rest of the move at its own pace
      if (held <= 0) { a.time = Math.max(a.time, cc); a.timeScale = 1; m.hit.t += dt; if (a.time > cc + AIR_MOVES[m.clip].off + 0.1) m.gone = true; }
      else { a.time = airHitAt(cc, held, m.hit.total, m.hit.from); a.timeScale = 0; }
    } else if (air) { const t = airClipAt(cc, air.D - air.t, !!AIR_MOVES[m.clip].ankle); a.time = air.t > air.D ? t : Math.max(a.time, t); a.timeScale = 0; if (t > cc + AIR_MOVES[m.clip].off + 0.1) m.gone = true; }
    b.yaw += wrapPi(m.yaw - b.yaw) * Math.min(1, dt * 12);
    b.kicking = fig.kick; b.settle = 0;
    b.play.update(dt);
    b.p.mixer.update(dt);
    return true;
  };
  const FALL = 0.75;
  /** Out of a kick into the next step: the leg he struck with comes down first. */
  const outOfKick = (b: Body, left: boolean) => {
    const n = "walk", lands = info(n)?.plants?.[left ? "L" : "R"]?.find(([p0, p1]) => p1 - p0 > 0.05)?.[0] ?? 0, d = clipDur(b, n);
    b.play.play(n, { fade: KICK_PLAY.outFade, from: (lands - KICK_PLAY.outEarly + d) % d });
    b.state = n; b.sw = nowT;
  };
  /** Your finger is pulling the ball back on the run: time is slow, or on its way there. */
  const pullsOnRun = (b: Body | undefined, f: EngineFrame): boolean => !!f.run?.carry && f.phase === "tdDribble" && (f.run.rate < 0.34 || f.run.rate < (b?.lastRate ?? 1) - 1e-6);
  const moveMocap = (b: Body, fig: EngineFrameFigure, f: EngineFrame, dt: number, sp: number, want: number | null) => {
    const pulling = fig.sid === "you" && pullsOnRun(b, f);
    if (skills.step(b, fig, dt, pulling)) return; // a skill move on a dribble run (skillPlay.ts)
    if (fig.sid === "you" && upForIt(b, f, fig, dt)) return;
    const u = sp / (b.k * figNow() * legs);
    const onceActive = () => {
      if (!b.state.startsWith("once:")) return false;
      const n = b.state.slice(5), a = b.p.actions[n], ki = b.kickStyle?.clip === n ? info(n) : null;
      return !!a && a.time < (ki ? landTime(ki.contact ?? 0.4, clipDur(b, n), ki.plants?.[n === "kick_l" ? "L" : "R"]) : clipDur(b, n) - 0.05);
    };
    // turning: from the backswing until the kicking foot is down he faces where he aimed, not the ball going away
    if (b.cut && b.strike) b.yaw = b.strike.yaw;
    else if (b.strike && !b.turn && (b.windup || b.kickStyle)) b.yaw += wrapPi(b.strike.yaw - b.yaw) * (b.shown ? Math.min(1, dt * 14) : 1);
    else if (!b.turn && want !== null) {
      const d = wrapPi(want - b.yaw);
      const aiming = fig.sid === "you" && (!!f.aim || f.phase === "aim" || f.phase === "runup" || f.phase === "contact");
      if (!aiming && !fig.shields && !fig.tell && !onceActive() && !b.windup && sp < MO.turnClipBelow && Math.abs(d) > MO.turnClipMin && f.t >= b.turnReady) startTurn(b, d, f.t);
      else turnTo(b, want, dt, onRun && fig.sid === "you" ? (b.roundT && (b.roundT = Math.max(0, b.roundT - dt)) > 0 ? 3.5 : 9) : fig.shields ? 11 : sp > 0.7 ? 7 : 4);
    }
    // After your goal (lib/star/celebration.ts): the move you equipped, at exactly the 2D's moment
    // in it. The 2D moves him along the grass (a knee slide, a jog with his arms up); his hips stay put.
    if (fig.celeb && b.play.has(fig.celeb.clip)) {
      const c = fig.celeb.clip, st = `celeb:${c}`;
      if (b.state !== st) { b.play.play(c, { fade: 0.18, once: !fig.celeb.loop, from: fig.celeb.t }); b.state = st; }
      const a = b.p.actions[c], d = clipDur(b, c);
      if (a) { a.time = fig.celeb.loop ? fig.celeb.t % d : Math.min(fig.celeb.t, d - 0.02); a.timeScale = 0; }
      b.play.update(dt);
      b.p.mixer.update(dt);
      return;
    }
    // the kick: your own swing, off the right foot or the left, and as hard as the real kick
    // (Harry, 9 Oct 2026: "every kick animation is the same no matter the power")
    let started = false;
    const foot = fig.kickFoot < 0 && b.play.has("kick_l") ? "kick_l" : "shot_r";
    const ki = info(foot), contact = ki?.contact ?? 0.42;
    if (fig.sid === "you" && f.aim && f.phase !== "contact") b.aimP = f.aim.power;
    // the run-up and strike (setPiece3d.ts): the real capture, kick_r / kick_l, timed off the 2D's
    // own run-up clock (a penalty, a free kick) or the last steps in once the strike screen opens
    // (a corner, open play); held at the backswing while the strike screen waits
    let runT: number | null = null;
    const K = fig.sid === "you" && animFix ? runClip(b, fig) : null;
    if (f.phase === "contact" && fig.sid === "you") b.apT = (b.apT ?? 0) + dt; else if (!fig.kick) b.apT = undefined;
    if (K && !fig.kick && !b.kicking && !b.kickStyle) {
      const hold = runHold(K);
      if (f.phase === "runup" && f.runup && hasRunup(f.kind)) runT = runClipTime(f.runup.runS, f.runup.t, hold);
      else if (f.phase === "contact") runT = hold;
    }
    // a kick on the run (carryKick.ts): from the first touch of the pull he is on his way into it
    // (the foot is the one the ball is at, once he has started: a trick can leave it the other side of him, and to go round it for his better foot he would have to slide)
    const cutClip = b.cut && b.windup ? b.windup : pulling && f.ball && !fig.kick ? nearFoot(b, K ?? (fig.kickFoot < 0 ? "kick_l" : "kick_r"), f.ball) : K ?? (fig.kickFoot < 0 ? "kick_l" : "kick_r"), cutAt = info(cutClip)?.contact ?? 1.37;
    if (pulling && f.ball && b.play.has(cutClip) && !fig.kick) {
      if (!b.cut) {
        if (b.turn) leaveTurn(b);
        b.kickStyle = undefined; b.swing = undefined;
        const run = Math.hypot(b.vx, b.vy) > 1 ? yawOf(Math.atan2(b.vy, b.vx)) : b.yaw;
        b.cut = { age: 0, x: NaN, y: 0, run, back: CARRY_KICK.enter, power: 0 };
        b.strike = { clip: cutClip, x: b.x, y: b.y, yaw: b.yaw };
        b.play.play(cutClip, { fade: CARRY_KICK.fade, from: cutAt - CARRY_KICK.enter, once: true });
        b.state = `wind:${cutClip}`; b.windup = cutClip; b.setRun = true;
      }
      const c = b.cut, sk = b.strike!;
      c.age += dt;
      if (f.aim) c.power += (f.aim.power - c.power) * Math.min(1, dt * 10);
      c.back = Math.min(c.back, pullIn(c.age, c.power));
      const to = facesAim(c.run, f.aim ? yawOf(Math.atan2(f.aim.to.y - f.aim.from.y, f.aim.to.x - f.aim.from.x)) : null);
      sk.yaw += wrapPi(to - sk.yaw) * Math.min(1, dt * CARRY_KICK.round);
      const foot = footToBall(b, cutClip, figNow(), sk.yaw);
      if (foot) { sk.x = f.ball.x - foot.x; sk.y = f.ball.y - foot.y; }
      const a = b.p.actions[cutClip];
      a.time = cutAt - c.back; a.timeScale = 0;
    } else if (runT !== null && K) {
      if (b.state !== `wind:${K}`) {
        if (b.turn) leaveTurn(b);
        b.play.play(K, { fade: 0.18, from: runT, once: true });
        b.state = `wind:${K}`; b.windup = K; b.setRun = true;
      }
      const a = b.p.actions[K];
      // he has picked his spot (./mss/flags.ts mssKickBall.tap): the leg goes so that the boot is there when the ball leaves
      const tap = f.phase === "contact" ? (mssKickBall as { tap?: { at: number; leaveS: number } | null }).tap : null;
      if (tap) {
        const wait = waitFor(b.aimP ?? 0.6);
        b.swing ??= { held: runT, total: tap.leaveS + wait, settled: true };
        runT = settledSwing(K, info(K)?.contact ?? contact, Math.max(0, tap.leaveS - (performance.now() - tap.at) / 1000) + wait, b.swing.total);
      }
      a.time = runT; a.timeScale = 0;
    }
    if (fig.sid === "you" && !fig.kick && f.phase === "contact" && b.play.has(foot) && !b.setRun) {
      // the strike screen is up: the kick is coming. Plant and backswing (further back for a harder aim), then hold it there.
      const ap = b.aimP ?? 0.6;
      if (b.windup !== foot) {
        if (b.turn) leaveTurn(b);
        b.play.play(foot, { fade: 0.2, from: Math.max(0, contact - (0.25 + 0.4 * ap)), speed: 0.8, once: true });
        b.state = `wind:${foot}`; b.windup = foot;
      }
      const a = b.p.actions[foot];
      const hold = contact - (0.06 + 0.16 * ap);
      if (a.time >= hold) { a.time = hold; a.timeScale = 0; }
    }
    if (fig.kick && !b.kicking) {
      if (b.turn) leaveTurn(b);
      const st = kickStyleFor(f.ball && f.ball.live ? f.ball : null, foot === "kick_l", (n) => b.play.has(n));
      const c = b.setRun && b.windup ? b.windup : b.play.has(st.clip) ? st.clip : foot;
      if (b.play.has(c)) {
        const cc = info(c)?.contact ?? contact, wait = fig.kickIn ?? 0;
        // the ball is still held on its spot: into it from where the leg is (or, unseen until now, from a backswing that fits the wait)
        const from = b.shown && c === b.windup && b.state === `wind:${c}` ? Math.min(cc, b.p.actions[c].time) : swingFrom(cc, wait);
        if (c !== b.windup || b.state !== `wind:${c}`) b.play.play(c, { fade: b.shown ? 0.08 : 0, from, speed: 0, once: true });
        else if (!b.shown) b.p.actions[c].time = from; // the strike screen covered him: the way in is seen from here
        // out of the settled pose: the drawing back goes on (or, with no tap to go by, all of it in this wait)
        const settled = !b.cut && !!b.shown && c === b.windup && !!SETTLED[c] && b.setRun === true;
        b.swing = settled ? { held: from, total: Math.max(wait, b.swing?.settled ? b.swing.total : 0), settled } : { held: from, total: wait };
        b.strike ??= { clip: c, x: b.x, y: b.y, yaw: b.yaw };
        b.strike.clip = c;
        b.state = `once:${c}`;
        b.kickStyle = { ...st, clip: c }; b.kickKind = st.kind; b.kickT = 0;
        const sr = info("shot_r");
        const kl = info(c); b.kickOff = c === "kick_l" && kl?.ball && sr?.ball ? [kl.ball[0] - sr.ball[0], kl.ball[1] - sr.ball[1]] : undefined;
        started = true;
      }
    }
    if (b.cut && !pulling && !fig.kick) { b.cut = undefined; if (b.windup) { b.windup = undefined; b.setRun = undefined; b.strike = undefined; b.state = ""; } } // no pull after all: he runs on
    if (!fig.kick && b.windup && runT === null && !pulling && !(fig.sid === "you" && f.phase === "contact")) { b.windup = undefined; b.setRun = undefined; b.swing = undefined; b.strike = undefined; if (b.state.startsWith("wind:")) b.state = ""; }
    if (fig.kick && b.windup) { b.windup = undefined; b.setRun = undefined; }
    b.kicking = fig.kick;
    if (b.leadTo !== undefined) {
      const a = b.state.startsWith("once:") ? b.p.actions[b.state.slice(5)] : undefined;
      if (a && a.time < b.leadTo) a.timeScale = Math.max(1, leadFor(b.state.slice(5)) / RUSH.time); else { if (a) a.timeScale = b.leap && b.state === "once:header_stand" ? FALL : 1; b.leadTo = undefined; }
    }
    // after contact: the follow-through at the kick's own pace
    if (b.kickStyle && b.state === `once:${b.kickStyle.clip}`) {
      const ks = b.kickStyle, a = b.p.actions[ks.clip], cc = info(ks.clip)?.contact ?? contact;
      // (on it in the last picture before it goes)
      if (fig.kickIn !== undefined && a.time <= cc) { a.time = b.cut ? cc - through(cc - (b.swing?.held ?? a.time), fig.kickIn - dt, (b.swing?.total ?? fig.kickIn)) : b.swing?.settled ? settledSwing(ks.clip, cc, fig.kickIn - dt, b.swing.total) : Math.max(a.time, swingTime(cc, b.swing?.held ?? cc - 0.1, fig.kickIn - dt, (b.swing?.total ?? fig.kickIn) - dt)); a.timeScale = 0; b.kickT = 0; }
      else {
        // the ball has gone: the boot was on it, now the follow-through at the kick's own pace
        if (a.time < cc) a.time = cc;
        a.timeScale = ks.follow;
        b.kickT = (b.kickT ?? 0) + dt;
      }
    } else if (b.kickStyle && !b.state.startsWith("once:")) { b.kickStyle = undefined; b.kickT = undefined; b.swing = undefined; }
    if (!started && fig.act && fig.act.start !== b.lastAct) {
      b.lastAct = fig.act.start;
      const c = clipForAct(b, fig.act.kind, fig.act.mode);
      if (c) {
        if (b.turn) leaveTurn(b);
        const a = b.p.actions[c], cc = info(c)?.contact ?? 0.3;
        // he saw it coming and is already on his way into it: the rest of the way now, not again from the start
        if ((b.early ?? b.done) === c && b.state === `once:${c}` && a && a.time > cc - 0.3 && a.time < cc + 0.2) { if (a.time < cc) b.leadTo = cc; else a.timeScale = b.leap ? FALL : 1; started = true; }
        else {
          started = startOnce(b, c, Math.max(0, f.t - fig.act.start), 1, f.run?.carry && c === "poke_tackle" ? 0.18 : undefined);
          b.leap = started && c === "header_stand" && f.ball ? leapTo({ x: f.ball.x - b.x, y: f.ball.y - b.y, z: f.ball.z }, b.k * figNow()) : undefined;
        }
        b.early = undefined;
      }
    }
    if (!started && fig.sid !== "you" && !f.goalSide) seesIt(b, fig, f);
    if (!f.goalSide) b.shotDone = undefined;
    if (!started && !onceActive() && !b.turn && !b.state.startsWith("wind:")) {
      if (f.goalSide && ((f.goalSide === "us") === (fig.team === "us"))) oneShotThenIdle(b, b.play.has("celebrate_jump") ? "celebrate_jump" : "celebrate_fist");
      else if (f.goalSide && b.play.has("dejected") && sp < 0.5) oneShotThenIdle(b, "dejected");
      else if (b.kickStyle && b.state === `once:${b.kickStyle.clip}`) {
        // out of the kick: the leg he struck with comes down into the next step, his weight goes over it
        outOfKick(b, b.kickStyle.clip === "kick_l");
        b.outWalk = true; b.watch = true;
      } else {
        if (b.outWalk && (u > 2.4 || sp < MO.idleBelow)) b.outWalk = undefined;
        if (b.jockey) jockey(b, fig, u); else {
          const g0 = b.outWalk ? "walk" : gaitFor(b, sp, u), g = fig.tell && (g0 === "run" || g0 === "sprint") ? "jog" : g0; // (nobody runs flat out backwards)
          if (f.phase !== "flight") b.watch = undefined;
          startLoopM(b, g === "idle" && b.watch ? "ready_shuffle" : g, g === "idle" && b.watch ? 0.35 : undefined); // his kick is still on its way: up on his toes, watching it
        }
      }
    }
    // a stride as long as his drawn legs: the feet stay where they land
    const mine = ownRun && isOwnRun(b.state) ? runInfoOf(b.p, b.state) : undefined; // his own legs' pace
    const cs = info(b.state)?.speed, pace = mine ? sp / (mine.speed * b.p.root.scale.z * b.p.root.children[0].scale.z) : typeof cs === "number" && cs > 0 ? u / cs : 0;
    if (LOCO.has(b.state) && pace > 0) b.p.actions[b.state].timeScale = Math.max(0.5, Math.min(1.6, pace)) * ((b.jockey && b.backing) || (fig.tell && b.vx * Math.sin(b.yaw) + b.vy * Math.cos(b.yaw) < -0.3) ? -1 : 1);
    b.play.update(dt);
    b.p.mixer.update(dt);
    if (sDraw && b.state === "idle" && fig.sid === "you") readyStance(b);
    settleTurn(b, sp);
  };

  /** The keeper, Motion: Mocap. Runs the mixer itself; returns how far a high dive lifts him. */
  const keeperMocap = (b: Body, k: NonNullable<EngineFrame["keeper"]>, f: EngineFrame, dt: number, cut: boolean): number => {
    let lift = 0;
    const bl = f.ball;
    // the strike: any kick near him gets a split step (he lands on both feet, ready)
    const bsp = bl && bl.live ? Math.hypot(bl.vx, bl.vy, bl.vz) : 0;
    const near = !!bl && Math.hypot(bl.x - CX, bl.y) < 40;
    if (!cut && b.lastBallSp !== undefined && bsp - b.lastBallSp > MO.splitJump && near && !b.dive) b.splitT = 0;
    if (bl && b.lastBallSp !== undefined && bsp - b.lastBallSp > MO.splitJump) b.struckAt = { x: bl.x, y: bl.y };
    b.lastBallSp = bsp;
    // struck close in, and it will pass within his reach: he spreads himself (reachPose.ts) instead of going down
    if (k.saveLunge === 0) b.spreadDone = undefined;
    if (!cut && !b.spread && !b.spreadDone && !b.dive && bl?.live && b.struckAt && k.saveLunge <= 0.04 && f.phase === "flight" && f.kind !== "penalty") {
      const m = spreadAt(bl, b, b.struckAt, legOf(b));
      if (m) { b.spread = { t: 0, x: m.x, y: SPREAD.front, z: m.z, holds: 0 }; b.struckAt = undefined; b.splitT = undefined; }
    }
    if (b.spread && dt > 0) {
      const q = b.spread; q.t += dt;
      if (q.met === undefined && bl) {
        // it is where it is going to be: his boot or hand goes to the very spot
        const s = spreadAt(bl, b, { x: b.x, y: b.y }, legOf(b));
        if (s) { q.x += (s.x - q.x) * Math.min(1, dt * 20); q.z += (s.z - q.z) * Math.min(1, dt * 20); }
        if (bl.y < b.y + 0.3 || bl.vy > 0 || !bl.live || k.saveLunge > 0 || q.t > 0.9) { q.met = q.t; if (Math.hypot(bl.x - b.x, bl.y - b.y) < 1.2) { q.x = bl.x - b.x; q.y = Math.max(0.1, bl.y - b.y); q.z = bl.z; } }
      }
      if (f.keeperHolds) q.holds = Math.min(1, q.holds + dt / 0.18);
      if (q.met !== undefined && q.t - q.met > (f.keeperHolds ? 0.7 : SPREAD.hold) + SPREAD.up) { b.spread = undefined; b.spreadDone = true; }
    }
    if (b.splitT !== undefined) { b.splitT += dt; if (b.splitT > MO.splitS) b.splitT = undefined; }
    // how ready: relaxed with play far away, set as it comes near, on his toes when it is struck or in the air near the box
    const dBall = bl ? Math.hypot(bl.x - CX, bl.y) : 99;
    const flying = !!bl && bl.live && (f.phase === "flight") && (bl.vy < -2 || bl.z > 0.8 || !!f.landing);
    // a penalty: on his line, set and on his toes from the moment the taker stands over it
    const want = f.phase === "contact" || f.phase === "runup" || (f.kind === "penalty" && f.phase === "aim") || (flying && dBall < MO.keeperSetR + 8) ? 2 : dBall < MO.keeperSetR ? 1 : 0;
    b.alert = want;
    // square to the ball (a cross: to where it drops), within reason; square to the pitch in a dive
    const look = f.landing && f.landing.y < 18 ? f.landing : bl;
    const faceYaw = look && !b.dive && Math.hypot(look.x - b.x, look.y - b.y) > 0.6
      ? Math.max(-MO.keeperFaceMax, Math.min(MO.keeperFaceMax, wrapPi(yawOf(Math.atan2(look.y - b.y, look.x - b.x)))))
      : 0;
    turnTo(b, faceYaw, dt, b.dive ? 14 : 5);
    if (cut && b.state.startsWith("dive:")) { b.state = ""; startLoopM(b, "ready_shuffle", 0); }
    const diving = k.saveLunge > 0.04 && k.saveDir !== 0 && !b.spread && !b.spreadDone;
    if (b.spread) {
      startLoopM(b, "ready_shuffle", 0.15);
      if (b.state === "ready_shuffle") b.p.actions.ready_shuffle.timeScale = 0.3;
    } else if (diving || b.dive) {
      // facing out (+y), his left is +x. Low, high or middle, as the 2D save is.
      const side = k.saveDir > 0 ? "left" : "right";
      const kindClip = k.saveKind === "low" ? `dive_${side}_low` : k.saveKind === "high" || k.saveKind === "fingertip" ? `dive_${side}_high` : `dive_${side}`;
      const clip = b.dive?.clip ?? (b.play.has(kindClip) ? kindClip : `dive_${side}`);
      const ci = info(clip);
      if (ci && b.play.has(clip)) {
        const launch = (ci.launch as number) ?? 0.12, reach = ci.contact ?? 0.42, land = (ci.land as number) ?? 0.7;
        const getUp = (ci.getUp as number | undefined) ?? land + 0.4;
        const dur = clipDur(b, clip);
        // from his set position (the crouch and push are in the clip), never a jump straight to the launch
        if (!b.dive) { b.play.play(clip, { fade: MO.diveFade, from: 0.02, once: true }); b.state = `dive:${clip}`; b.dive = { clip, full: false }; }
        const a = b.p.actions[clip];
        if (!b.dive.full) {
          // follow the 2D lunge, but never faster than a real dive
          const target = k.saveLunge >= 0.985 ? reach : launch + Math.min(1, k.saveLunge) * (reach - launch);
          a.timeScale = 0;
          if (target > a.time) a.time = Math.min(target, a.time + dt * MO.diveCatchUp * (mssFlags().keeperFx ? 1.9 : 1)); // Mini Soccer Star: a snappier lunge
          if (k.saveLunge >= 0.985 && a.time >= reach - 1e-3) b.dive.full = true;
        }
        if (b.dive.full) a.timeScale = 1;
        if (k.saveKind === "high" || k.saveKind === "fingertip") {
          const s = Math.max(0, Math.min(1, (a.time - launch) / (land - launch)));
          lift = (clip.endsWith("_high") ? 0.3 : 0.55) * Math.sin(s * Math.PI) * (mssFlags().keeperFx ? 1.5 : 1);
        } else if (mssFlags().keeperFx) {
          // Mini Soccer Star: every dive throws him off the ground, flat out, not only the high ones
          // (a low one barely: his hands must stay down by the ball)
          const s = Math.max(0, Math.min(1, (a.time - launch) / (land - launch)));
          lift = (k.saveKind === "low" ? 0.07 : 0.28) * Math.sin(s * Math.PI);
        }
        // a new chance: he gets up now (the clip's own get-up), not a slide from lying to standing
        if (!diving && k.saveLunge === 0 && k.saveKind === null) {
          b.dive.full = true;
          if (a.time < getUp) a.time = getUp;
          a.timeScale = 1.5;
        }
        // up again: back to his set position
        if (a.time >= dur - 0.05) { b.dive = undefined; b.state = ""; startLoopM(b, "ready_shuffle", 0.3); }
      } else b.dive = undefined;
    } else {
      const fs = keeperFig();
      if (k.act && k.act.start !== b.lastAct) {
        b.lastAct = k.act.start;
        if (k.act.save === "catch" && f.ball && f.ball.z > 1.5) startOnce(b, "high_claim", Math.max(0, f.t - k.act.start));
      }
      if (b.onceLeft > 0) b.onceLeft -= dt;
      if (!(b.state.startsWith("once:") && b.onceLeft > 0)) {
        // across his body: real side steps (his left is his own +x, turned with him), a shuffle when it's quick
        const lat = b.vx * Math.cos(b.yaw) - b.vy * Math.sin(b.yaw);
        const fwd = b.vx * Math.sin(b.yaw) + b.vy * Math.cos(b.yaw);
        const ux = Math.abs(lat) / (b.k * fs * legs);
        b.side = Math.abs(lat) > (b.side ? 0.18 : 0.3) && Math.abs(lat) > Math.abs(fwd) * 0.8;
        if (Math.hypot(b.vx, b.vy) > 2.6 && !b.side) startLoopM(b, "jog");
        else if (b.side) {
          const quick = ux > 2;
          const n = `${quick ? "shuffle" : "side_step"}_${lat > 0 ? "l" : "r"}`;
          startLoopM(b, b.play.has(n) ? n : "ready_shuffle", 0.2);
          const cs = info(n)?.speed;
          if (b.state === n && typeof cs === "number") b.p.actions[n].timeScale = Math.max(0.6, Math.min(1.8, ux / cs));
        } else if (Math.abs(fwd) > 0.35) {
          // stepping off his line or back: small steps, set (the ready shuffle moving)
          startLoopM(b, "ready_shuffle", 0.25);
          if (b.state === "ready_shuffle") b.p.actions.ready_shuffle.timeScale = b.rate * MO.keeperToes;
        } else {
          // standing: relaxed with play far away, set as it comes, on his toes when it is struck or crossed
          const n = b.alert === 0 && b.play.has("idle") ? "idle" : "ready_shuffle";
          startLoopM(b, n, 0.35);
          if (b.state === "ready_shuffle") b.p.actions.ready_shuffle.timeScale = b.rate * (b.alert === 2 ? MO.keeperToes : 1);
        }
      }
    }
    b.play.update(dt);
    b.p.mixer.update(dt);
    if (b.splitT !== undefined && !b.dive) lift += MO.splitH * b.k * keeperFig() * Math.sin((b.splitT / MO.splitS) * Math.PI);
    return lift;
  };

  const reachFor = createReach(THREE, leans);
  /** His hip to his ankle as he is drawn (m), at the size he is now. */
  const legOf = (b: Body): number => {
    const r = b.p.root, i = r.children[0];
    b.leg ??= (() => { const at = (n: string) => b.p.bones[n].getWorldPosition(new THREE.Vector3()); r.updateMatrixWorld(true); return (at("LeftUpLeg").distanceTo(at("LeftLeg")) + at("LeftLeg").distanceTo(at("LeftFoot"))) / (r.scale.y * i.scale.y); })();
    return b.leg * r.scale.y * i.scale.y;
  };
  /**
   * A team-mate waiting for your ball into the space: knees bent, on his toes, a look at you and one at where he will run.
   * His feet stay where the match has him; he goes when it says so.
   */
  const waitsToGo = (b: Body, fig: EngineFrameFigure, f: EngineFrame, dt: number, sp: number) => {
    const on = f.kind === "through_ball" && /^(run\d|follower)/.test(fig.sid) && (f.phase === "aim" || f.phase === "contact") && sp < 0.4 && b.state === "idle" && !b.turn && !fig.strikesIn;
    b.ready = Math.max(0, Math.min(1, (b.ready ?? 0) + (on ? dt / READY.into : -dt / READY.away)));
    b.readyT = b.ready > 0 ? (b.readyT ?? (fig.sid.charCodeAt(fig.sid.length - 1) % 3) * 0.7) + dt : undefined;
    if (b.ready <= 0 || !f.ball) return;
    const you = wrapPi(yawOf(Math.atan2(f.ball.y - b.y, f.ball.x - b.x)) - b.yaw), space = wrapPi(yawOf(Math.atan2(-b.y, (CX - b.x) * 0.35)) - b.yaw), g = glance(b.readyT ?? 0);
    readyPose(reachFor, b.p, ease(b.ready), b.readyT ?? 0, you + Math.max(-GLANCE_MOST, Math.min(GLANCE_MOST, wrapPi(space - you))) * g);
  };
  /** His weight on top of the clip (moveFeel.ts): lean, bank, and his eyes on the ball. Only turns bones the clip has just posed. */
  const lowQ = new THREE.Quaternion();
  /** Your move on the run, sold with the shoulders (skillPlay.ts SHOW): through the back, the head staying more upright than they do. */
  const sellA = new THREE.Vector3(), sellB = new THREE.Vector3();
  const sell = (b: Body) => {
    const s = skills.show(b); if (!s) return;
    for (const n of ["Spine", "Spine01", "Spine02"]) { lean1(b.p, n, [0, 1, 0], s[1] / 3); lean1(b.p, n, [1, 0, 0], s[0] / 3); lean1(b.p, n, [0, 0, 1], -s[2] / 3); }
    lean1(b.p, "neck", [0, 0, 1], s[2] * 0.45); lean1(b.p, "neck", [1, 0, 0], -s[0] * 0.4);
  };
  /** Never further over than a man can be and stay up (SKILL_PLAY.leanMost), whatever his clip, his weight and the move add up to: what is too much comes off his back. Last of all, once he is stood. */
  const upright = (b: Body) => {
    for (let i = 0; i < 4; i++) {
      b.p.root.updateMatrixWorld(true);
      const up = b.p.bones.neck!.getWorldPosition(sellA).sub(b.p.bones.Hips!.getWorldPosition(sellB)).normalize(), over = (Math.acos(Math.min(1, up.y)) * 180) / Math.PI - SKILL_PLAY.leanMost;
      if (over < 0.5) return;
      const ry = b.p.root.rotation.y, c = Math.cos(ry), n = Math.sin(ry), x = up.x * c - up.z * n, z = up.x * n + up.z * c, l = Math.hypot(x, z) || 1; // (the way he leans: his own left, and forward)
      lean1(b.p, "Spine", [z / l, 0, -x / l], -over * 0.7); lean1(b.p, "Spine01", [z / l, 0, -x / l], -over * 0.5); if (!i) lean1(b.p, "neck", [z / l, 0, -x / l], over * 0.4);
    }
  };
  const weigh = (b: Body, f: EngineFrame, dt: number) => {
    if (b.sid === "you") sell(b);
    // (in a step round on the spot his eyes and chest go first)
    const free = LOCO.has(b.state) || b.state === "idle" || b.state === "ready_shuffle" || JOCKEY.has(b.state) || !!b.turn;
    const bl = f.ball, far = bl ? Math.hypot(bl.x - b.x, bl.y - b.y) : 0;
    const m = b.feel = feelStep(b.feel ?? newFeel(), b.vx, b.vy, b.yaw + (b.turn?.h ?? 0), bl && far > 0.8 && far < 45 ? yawOf(Math.atan2(bl.y - b.y, bl.x - b.x)) : null, free ? 1 : 0, dt);
    const deg = 180 / Math.PI, low = deg * (b.sid === "you" && f.run?.carry ? 0.45 : 1); // (running with the ball his head is up over it: seen from behind and above, a full lean folds him flat)
    if (Math.abs(m.lean) > 0.004) { lean1(b.p, "Hips", [1, 0, 0], m.lean * 0.45 * low); lean1(b.p, "Spine02", [1, 0, 0], m.lean * 0.55 * low); }
    if (Math.abs(m.bank) > 0.004) { lean1(b.p, "Hips", [0, 0, 1], -m.bank * 0.6 * deg); lean1(b.p, "Spine02", [0, 0, 1], -m.bank * 0.4 * deg); }
    // going in for it on your run: the tackle clip throws both arms straight out; his own ready stance has them low and bent
    const goes = !!f.run?.carry && b.state === "once:poke_tackle";
    if (goes || b.low) {
      b.low = Math.max(0, Math.min(1, (b.low ?? 0) + (goes ? dt : -dt) / 0.15));
      const w = b.low * b.low * (3 - 2 * b.low) * 0.85, set = b.p.actions.ready_shuffle?.getClip();
      if (set) for (const n of ["LeftArm", "LeftForeArm", "RightArm", "RightForeArm"]) { const v = set.tracks.find((t) => t.name === `${n}.quaternion`)?.values, q = b.p.bones[n]; if (v && q) q.quaternion.slerp(lowQ.set(v[0], v[1], v[2], v[3]), w); }
    }
    if (b.trip !== undefined && dt > 0) {
      const tp = tripAt(b.trip += dt);
      if (tp) {
        const l = tp.lean * deg;
        lean1(b.p, "Hips", [1, 0, 0], l * 0.3); lean1(b.p, "Spine02", [1, 0, 0], l * 0.7); lean1(b.p, "neck", [1, 0, 0], -l * 0.6);
        lean1(b.p, "LeftArm", [0, 0, 1], tp.arms * 42); lean1(b.p, "RightArm", [0, 0, 1], -tp.arms * 42);
      } else b.trip = undefined;
    }
    if (Math.abs(m.chest) > 0.01) for (const n of ["Spine", "Spine01", "Spine02"]) lean1(b.p, n, [0, 1, 0], (m.chest / 3) * deg);
    if (Math.abs(m.look) > 0.01) { lean1(b.p, "neck", [0, 1, 0], m.look * 0.45 * deg); lean1(b.p, "Head", [0, 1, 0], m.look * 0.55 * deg); }
  };
  /**
   * The man you are taking on tells you what he is about to do (takeOn.ts), in his whole body, to be read from behind you:
   * his weight thrown over one knee, a dive in low with an arm out, or back on his heels with his hands up. `k` 0..1.
   */
  const tellPose = (b: Body, tell: NonNullable<EngineFrameFigure["tell"]>) => {
    const k = tell.k, left = tell.dir * Math.cos(b.yaw) >= 0 ? 1 : -1; // +1: to his own left
    if (k <= 0) return;
    if (tell.kind === "lean") {
      const over: [number, number, number] = [-Math.sin(b.yaw), 0, Math.cos(b.yaw)]; // across the picture, however he stands
      lean1(b.p, "Spine", over, -tell.dir * 20 * k); lean1(b.p, "Spine02", over, -tell.dir * 14 * k); lean1(b.p, "Head", over, tell.dir * 14 * k);
      for (const [side, s] of [["Left", 1], ["Right", -1]] as const) {
        const on = s === left; // the leg his weight has gone over bends; the other is left out straight
        lean1(b.p, `${side}UpLeg`, [0, 0, 1], s * (on ? 14 : 24) * k); lean1(b.p, `${side}UpLeg`, [1, 0, 0], (on ? -34 : 0) * k);
        lean1(b.p, `${side}Leg`, [1, 0, 0], (on ? 48 : 0) * k); lean1(b.p, `${side}Foot`, [1, 0, 0], (on ? -14 : 0) * k);
        lean1(b.p, `${side}Arm`, [0, 0, 1], s * (on ? 30 : 55) * k);
      }
    } else if (tell.kind === "dive") {
      lean1(b.p, "Spine", [1, 0, 0], 26 * k); lean1(b.p, "Spine02", [1, 0, 0], 20 * k); lean1(b.p, "neck", [1, 0, 0], -28 * k);
      const f = left > 0 ? "Left" : "Right", o = left > 0 ? "Right" : "Left";
      lean1(b.p, `${f}UpLeg`, [1, 0, 0], -52 * k); lean1(b.p, `${f}Leg`, [1, 0, 0], 38 * k);
      lean1(b.p, `${o}UpLeg`, [1, 0, 0], 22 * k); lean1(b.p, `${o}Leg`, [1, 0, 0], 26 * k);
      lean1(b.p, "LeftArm", [0, 0, 1], 48 * k); lean1(b.p, "RightArm", [0, 0, 1], -48 * k);
    } else {
      lean1(b.p, "Spine", [1, 0, 0], -16 * k); lean1(b.p, "Spine02", [1, 0, 0], -10 * k); lean1(b.p, "neck", [1, 0, 0], 16 * k);
      for (const [side, s] of [["Left", 1], ["Right", -1]] as const) {
        lean1(b.p, `${side}UpLeg`, [0, 0, 1], s * 12 * k); lean1(b.p, `${side}UpLeg`, [1, 0, 0], -26 * k); lean1(b.p, `${side}Leg`, [1, 0, 0], 26 * k);
        lean1(b.p, `${side}Arm`, [0, 0, 1], s * 40 * k); lean1(b.p, `${side}Arm`, [1, 0, 0], -30 * k);
      }
    }
  };
  /** Is he holding up a man on the ball? He faces it side on, showing him away from the middle of the goal: +1 opened to his left, -1 to his right. */
  const holdsUp = (b: Body, fig: EngineFrameFigure, f: EngineFrame, sp: number): number => {
    const bl = f.ball;
    if (fig.team !== "them" || fig.skill || fig.tell || !bl || f.goalSide || f.phase === "result" || (f.phase === "flight" && Math.hypot(bl.vx, bl.vy) > 9)) return 0;
    const d = Math.hypot(bl.x - b.x, bl.y - b.y), on = b.jockey ? 1 : 0;
    if (d < 0.7 || d > (on ? 10 : 8.5) || sp > (on ? 3.4 : 2.7) || b.y > bl.y + 1.5) return 0;
    return b.jockey || (bl.x - CX >= 0 ? 1 : -1);
  };
  /** A clip's turns, bone by bone. */
  const turns = new WeakMap<object, Map<string, import("three").Interpolant>>();
  const turnsOf = (b: Body, clip: string) => {
    const c = b.p.actions[clip]?.getClip();
    if (!c) return null;
    let m = turns.get(c);
    if (!m) { m = new Map(); for (const t of c.tracks) if (t.name.endsWith(".quaternion")) m.set(t.name.slice(0, -11), (t as any).createInterpolant()); turns.set(c, m); }
    return m;
  };
  const SET_BONES = ["Spine02", "Spine01", "Spine", "neck", "Head", ...["Left", "Right"].flatMap((s) => ["Shoulder", "Arm", "ForeArm", "Hand"].map((n) => s + n))];
  const sq = new THREE.Quaternion();
  const LOOSE = fingersDeg(RELAXED_FINGERS_DEG), CURLED = fingersDeg(SETTLED_FINGERS);
  /**
   * Settled over the ball while the strike screen waits (kickStance.ts): the kick clip's own hips and standing leg, a
   * standing man's back, head and arms on top, breathing, his eyes on the ball and up at the goal. `left`: seconds to the
   * ball. It is all gone by then: the kick is the clip's own.
   */
  const settle = (b: Body, clip: string, dt: number, waiting: boolean, left: number) => {
    b.settle = Math.max(0, Math.min(1, (b.settle ?? 0) + (waiting ? dt / 0.22 : -dt / 0.13), waiting ? 1 : left / 0.08));
    const e = b.settle, w = e * e * (3 - 2 * e), a = b.p.actions[clip], kick = turnsOf(b, clip), stood = turnsOf(b, "idle");
    if (w > 0 || b.grip) { b.grip = w; const g = mixFingers(LOOSE, CURLED, w); poseFingers(THREE, b.p, "L", g); poseFingers(THREE, b.p, "R", g); }
    if (w <= 0 || !a || !kick || !stood) { b.waitT = undefined; return; }
    b.settleT = ((b.settleT ?? 0) + dt) % Math.max(0.1, clipDur(b, "idle") - 0.05);
    b.waitT = (b.waitT ?? 0) + dt;
    // (a held clip is not written again by the mixer: back to the clip's own turns first, or every picture would add to the last)
    if (a.getEffectiveWeight() > 0.99) kick.forEach((it, n) => { b.p.bones[n]?.quaternion.fromArray(it.evaluate(a.time) as unknown as number[]); });
    for (const n of SET_BONES) { const it = stood.get(n), o = b.p.bones[n]; if (o) leans.keep(b.p, o); if (it && o) o.quaternion.slerp(sq.fromArray(it.evaluate(b.settleT) as unknown as number[]), w); }
    const now = waitingAt(b.waitT), eyes = (WAITING.down - WAITING.up * now.up) * w;
    lean1(b.p, "Spine", [1, 0, 0], -WAITING.chest * now.breath * w);
    lean1(b.p, "neck", [1, 0, 0], eyes * 0.4); lean1(b.p, "Head", [1, 0, 0], eyes * 0.6);
    settledPose(THREE, b.p.bones, b.p.root, clip, w);
    lean1(b.p, "LeftArm", [0, 0, 1], WAITING.arms * now.breath * w); lean1(b.p, "RightArm", [0, 0, 1], -WAITING.arms * now.breath * w);
  };
  const strides = new WeakMap<object, { it: import("three").Interpolant; x: number; z: number }>();
  /** How far the kick's own stride has carried him at `t`, from where the boot meets the ball (pitch metres). The hips are held on his spot, so with this his standing boot stays put. */
  const strode = (b: Body, clip: string, t: number, yaw: number, fs: number): { x: number; y: number } => {
    const c = b.p.actions[clip].getClip();
    let k = strides.get(c);
    if (!k) {
      const tr = c.tracks.find((q) => q.name === "Hips.position");
      if (!tr) return { x: 0, y: 0 };
      const it = (tr as any).createInterpolant(), p = it.evaluate(info(clip)?.contact ?? 0);
      strides.set(c, k = { it, x: p[0], z: p[2] });
    }
    const p = k.it.evaluate(t) as unknown as number[], s = (b.p.mixer.getRoot() as any).scale, u = b.p.unit * fs, x = (p[0] - k.x) * s.x * u, z = (p[2] - k.z) * s.z * u;
    return { x: x * Math.cos(yaw) + z * Math.sin(yaw), y: -x * Math.sin(yaw) + z * Math.cos(yaw) };
  };

  /**
   * THE MAN WHO SENDS IT. The match says when a cross to you is struck and from where (f.air); he takes his last steps into it, the
   * boot is on the ball as it goes, he swings through and walks back into his place. Until 28 Dec 2026 he stood there with the ball
   * in his hips and it flew off by itself. The ball, its moment and its path are the match's.
   */
  let crosser: { sid: string; clip: string; yaw: number; x: number; y: number; snap: boolean; t: number; off?: { x: number; y: number } } | null = null;
  const CROSS = { reach: 1.4, through: 0.5, back: 1.3, ease: 0.3 };
  const whoCrosses = (f: EngineFrame) => {
    const air = f.phase === "aim" ? f.air : null;
    if (f.phase === "result" || chanceCut) { crosser = null; return; }
    if (!air || crosser || air.t > -0.15 || (f.kind !== "volley" && f.kind !== "header")) return;
    let near = CROSS.reach, g: EngineFrameFigure | null = null;
    for (const q of f.figures) if (q.team === "us" && q.sid !== "you") { const d = Math.hypot(q.x - air.from.x, q.y - air.from.y); if (d < near) { near = d; g = q; } }
    const b = g ? bodies.get(g.sid) : undefined, clip = "kick_r";
    if (g && b?.init && b.play.has(clip) && info(clip)?.contact !== undefined) crosser = { sid: g.sid, clip, x: air.from.x, y: air.from.y, yaw: yawOf(Math.atan2(air.spot.y - air.from.y, air.spot.x - air.from.x)), snap: Math.hypot(b.vx, b.vy) < 0.6, t: 0 };
  };
  /** Where he is for it this frame (pitch m), or null: not his, or over. */
  const crossAt = (b: Body, f: EngineFrame, dt: number, at: { x: number; y: number }): { x: number; y: number; on: boolean } | null => {
    const c = crosser;
    if (!c || c.sid !== b.sid) return null;
    const air = f.phase === "aim" ? f.air : null, cc = info(c.clip)?.contact ?? 1.37;
    if (c.off || !air || air.t > CROSS.through) {
      if (!c.off) { c.off = { x: b.x - at.x, y: b.y - at.y }; if (b.state === `once:${c.clip}`) outOfKick(b, false); }
      const d = Math.hypot(c.off.x, c.off.y), k = d > 0.02 ? Math.max(0, 1 - (CROSS.back * dt) / d) : 0;
      c.off.x *= k; c.off.y *= k;
      return k ? { x: at.x + c.off.x, y: at.y + c.off.y, on: false } : null;
    }
    const n = c.clip, t = cc + air.t, z = figNow();
    c.t += dt;
    if (b.state !== `once:${n}`) { b.turn = undefined; b.play.play(n, { fade: c.snap ? 0 : 0.15, from: Math.max(0, t), speed: 0, once: true }); b.state = `once:${n}`; }
    const a = b.p.actions[n]; a.time = Math.max(0, t); a.timeScale = 0;
    // stood so that the boot meets the ball at the kick, brought there by the kick's own strides
    const co = Math.cos(c.yaw), q = Math.sin(c.yaw), lx = CROSS_BALL[0] * b.k * z, lz = CROSS_BALL[1] * b.k * z + BALL_MORE, go = strode(b, n, Math.max(0, t), c.yaw, z);
    const to = { x: c.x - (lx * co + lz * q) + go.x, y: c.y - (-lx * q + lz * co) + go.y }, e = c.snap ? 1 : ease(c.t / CROSS.ease);
    b.yaw += wrapPi(c.yaw - b.yaw) * (c.snap ? 1 : Math.min(1, dt * 12));
    return { x: at.x + (to.x - at.x) * e, y: at.y + (to.y - at.y) * e, on: true };
  };
  /** kick_r at the ball: the ball's middle from his root (to his left, in front), a ball of the old size. */
  const CROSS_BALL: [number, number] = [-0.41, 0.23];
  /** On your dribble run: whoever is free to steps out of the others' way, from where they were all drawn a frame ago (keepApart.ts). */
  const standClear = (f: EngineFrame, dt: number) => {
    if (!f.run || !homeMen) { for (const b of list) { b.off2 = undefined; b.aside = undefined; } return; }
    const men: Body[] = [], st: Stands[] = [], size = figNow();
    for (const g of [...f.figures, ...(f.keeper ? [{ sid: "keeper" } as EngineFrameFigure] : [])]) {
      const b = bodies.get(g.sid);
      if (!b?.init || !b.p.root.visible) continue;
      const busy = b.sid === "you" || b.sid === "keeper" || !!g.tell || !!g.kick || !!g.celeb || /^(once|wind|skill|shot1|celeb):/.test(b.state);
      men.push(b); st.push({ x: b.x, y: b.y, size, holds: busy, you: b.sid === "you" });
    }
    const lens = { x: camera.position.x + CX, y: camera.position.z }, me = bodies.get("you");
    stepAside(st, dt).forEach((o, i) => {
      const b = men[i], was = b.off2;
      let k = Math.exp(-APART.back * dt);
      if (me && !st[i].holds) {
        // never in the strip between the lens and you: the side he is on, and he stays out while his own spot is in it
        const c = clearLens(lens, me, b, i % 2 ? 1 : -1, dt, size), s = seenFrom(lens, me, { x: b.x - (was?.x ?? 0), y: b.y - (was?.y ?? 0) });
        o = both(o, c, dt);
        if (s.behind > -0.3 && s.behind < s.far && Math.abs(s.out) < BEATEN.clear * size + 0.3) k = 1;
      }
      b.aside = o;
      if (was || o.x || o.y) b.off2 = { x: (was?.x ?? 0) * k + o.x, y: (was?.y ?? 0) * k + o.y };
    });
  };
  /** One outfield man for this frame. */
  const placeFigure = (fig: EngineFrameFigure, f: EngineFrame, dt: number, frameNo: number, at: { x: number; y: number }) => {
    // Faces: off. Photos fitted for a head seen face-on read as a pale mask from
    // this high camera (seen in the stills); at 60 px a plain head reads better.
    bodyFrame = frameNo;
    const b = bodyFor(fig.sid, fig.shirt, fig.shorts, faces ? fig.face : undefined, fig.who);
    b.seen = frameNo;
    if (dt > 0) leans.putBack(b.p);
    b.tx = at.x; b.ty = at.y;
    // he follows the 2D spot at a man's pace (style3d/figureFollow.ts): a jump in the 2D spot is
    // caught up over a few frames, not drawn as a teleport; a cut (> FOLLOW.snapM) is taken at once
    const cr = crosser && b.init && !chanceCut ? crossAt(b, f, dt, at) : null;
    if (cr) at = cr;
    // a chance opens with every man on his spot (you too: yours is known a picture later) and facing the ball, never turning round to it
    const fw = !b.init || chanceCut || (animFix && opened < OPENS_S && f.phase === "aim" && !f.leadIn && !f.air) ? { x: at.x, y: at.y, snapped: true }
      : cr?.on ? { x: at.x, y: at.y, snapped: false }
      : animFix ? followStep(b, at, dt)
      : { x: at.x, y: at.y, snapped: Math.hypot(at.x - b.x, at.y - b.y) > 4 };
    const fresh = fw.snapped;
    if (fresh) { b.x = at.x; b.y = at.y; b.vx = 0; b.vy = 0; b.init = true; }
    else if (dt > 0) {
      const k = Math.min(1, dt * (b.sid === "you" && onRun ? 16 : smooth() ? MO.smoothVel : 8)); // (with the ball he is off in a step: legs that heard of it 0.2 s later slid over the grass)
      // his pace from how far he is DRAWN to move (a 2D jump no longer reads as a one-frame sprint)
      b.vx += ((fw.x - b.x) / dt - b.vx) * k; b.vy += ((fw.y - b.y) / dt - b.vy) * k;
      b.x = fw.x; b.y = fw.y;
    }
    const sp = Math.hypot(b.vx, b.vy);
    // smooth playback: a man who has just (re)appeared starts in his pose for this pace, not a fade from a stale one
    if (fresh && smooth() && mo) { b.state = ""; b.sw = undefined; startLoopM(b, sp < MO.idleBelow ? "idle" : "jog", 0); b.sw = undefined; }
    // facing: where he runs, else the ball, else up the pitch
    const bl = f.ball;
    let want: number | null = null;
    if (mo) b.jockey = holdsUp(b, fig, f, sp);
    if (fig.celeb) {
      // your celebration: a slide or a jog on faces where he goes; a move on the spot turns back to the pitch
      want = sp > 0.9 ? yawOf(Math.atan2(b.vy, b.vx)) : yawOf(Math.atan2(HALF_W_CELEB - b.y, CX - b.x));
    } else if (fig.sid === "you" && lost && b.trip === undefined) want = yawOf(Math.atan2(lost.man.y - b.y, lost.man.x - b.x)); // his balance back: after the man who took it
    else if (fig.shields) want = yawOf(Math.atan2(fig.shields.y - b.y, fig.shields.x - b.x)); // your body between him and the ball: side on, away from him
    else if (fig.tell && bl) want = yawOf(Math.atan2(bl.y - b.y, bl.x - b.x)); // the man you are taking on: square to the ball, going back on his heels
    else if (b.jockey && bl) want = yawOf(Math.atan2(bl.y - b.y, bl.x - b.x)) + b.jockey * JOCKEY_OPEN;
    else want = facesNow({ you: fig.sid === "you", x: b.x, y: b.y, vx: b.vx, vy: b.vy, runs: sp > (smooth() ? (LOCO.has(b.state) ? 0.5 : 0.9) : 0.7), ball: bl, aim: f.aim, phase: f.phase, goalX: CX, stance: animFix });
    if (fresh && mo && want !== null) { b.yaw = want; b.turn = undefined; b.unturn = undefined; }
    if (cr?.on) { b.vx *= 0.8; b.vy *= 0.8; b.play.update(dt); b.p.mixer.update(dt); }
    else if (mo) moveMocap(b, fig, f, dt, sp, want);
    else {
    if (want !== null) turnTo(b, want, dt, sp > 0.7 ? 7 : 4);
    // what he is doing
    if (b.onceLeft > 0) b.onceLeft -= dt;
    const once = b.state.startsWith("once:") && b.onceLeft > 0;
    let started = false;
    if (fig.kick && !b.kicking) started = startOnce(b, "shot_r", 0.02);
    b.kicking = fig.kick;
    if (!started && fig.act && fig.act.start !== b.lastAct) {
      b.lastAct = fig.act.start;
      const c = clipForAct(b, fig.act.kind, fig.act.mode);
      if (c) started = startOnce(b, c, Math.max(0, f.t - fig.act.start));
    }
    if (!started && !once) {
      if (fig.celeb && b.play.has(fig.celeb.clip)) startLoop(b, fig.celeb.clip);
      else if (f.goalSide && ((f.goalSide === "us") === (fig.team === "us"))) startLoop(b, b.play.has("celebrate_jump") ? "celebrate_jump" : "celebrate_fist");
      else if (f.goalSide && b.play.has("dejected") && sp < 0.5) startLoop(b, "dejected");
      else if (sp < 0.35) startLoop(b, "idle");
      else startLoop(b, sp > 5.4 ? "sprint" : "jog");
    }
    const ls = loopSpeed[b.state];
    if (ls) { const a = b.p.actions[b.state]; if (a) a.timeScale = Math.max(0.55, Math.min(b.state === "sprint" ? 1.35 : 1.9, sp / ls)); }
    b.play.update(dt);
    b.p.mixer.update(dt);
    }
    // a one-shot (pass, shot, tackle, header, celebration) plays on his spot: its own travel never
    // walks him off where the 2D put him and back again (the "half teleport"); a short tail covers the fade out
    if (animFix && b.sid !== "keeper") {
      if (b.state.startsWith("once:") || b.state.startsWith("wind:") || b.state.startsWith("shot1:") || b.state.startsWith("celeb:")) b.pinUntil = nowT + 0.4;
      if (b.pinUntil !== undefined && nowT < b.pinUntil) pinHips(b.p);
      else if (b.unturn) pinHips(b.p); // a step round fading out: he stays on his spot (its own travel carried him off it, up to 1.75 m, and back)
    }
    if (mo && dt > 0) weigh(b, f, dt);
    if (mo && dt > 0 && fig.tell) tellPose(b, fig.tell);
    if (dt > 0 && b.sid === "you" && (onRun || b.tall)) {
      // with the ball at his feet his chest is up: the sprint's own lean (30 degrees) is for a man with no ball; up more still as he draws his leg back
      const want = !onRun || b.state.startsWith("skill:") ? 0 : b.cut ? CARRY_KICK.tallEnd + (CARRY_KICK.tallKick - CARRY_KICK.tallEnd) * placeLeft(b.cut.age) : CARRY_KICK.tallRun;
      b.tall = (b.tall ?? 0) + (want - (b.tall ?? 0)) * (1 - Math.exp(-dt / 0.1)); if (!onRun && b.tall < 0.2) b.tall = 0;
      if (b.tall) lean1(b.p, "Spine", [1, 0, 0], -b.tall);
    }
    if (dt > 0 && (b.cut || b.bend)) {
      // the kick on the run: the arm that balances him bent and a little lower than the capture's (it was level and dead straight, seen from behind like a wing)
      if (b.cut && b.strike) b.bendArm = b.strike.clip === "kick_l" ? "Right" : "Left";
      const on = /^(wind|once):kick_[lr]$/.test(b.state), w0 = b.bend = Math.max(0, Math.min(1, (b.bend ?? 0) + (on ? dt : -dt) / 0.18)), w = w0 * w0 * (3 - 2 * w0), q = b.bendArm === "Right" ? 1 : -1;
      lean1(b.p, `${b.bendArm}Arm`, [0, 0, 1], q * CARRY_KICK.armDown * w); lean1(b.p, `${b.bendArm}ForeArm`, [0, 1, 0], q * CARRY_KICK.elbow * w);
    }
    if (mo && dt > 0) waitsToGo(b, fig, f, dt, sp);
    if (mo && dt > 0 && b.strike && !b.cut) settle(b, b.strike.clip, dt, f.phase === "contact" && !b.swing, f.phase === "contact" ? 1 : fig.kickIn === undefined ? 0 : fig.kickIn - dt); else if (!b.strike) b.settle = 0;
    // Mocap, a left-foot kick: kick_l's ball sits further on than shot_r's, so he stands back by the difference
    // (not when you are stood off the calibrated foot: that already accounts for it)
    const off = mo && b.kickOff && b.state === "once:kick_l" && !b.footAt?.kick_l ? b.kickOff : null;
    const fs = figNow();
    const ox = off ? (off[1] * Math.sin(b.yaw) + off[0] * Math.cos(b.yaw)) * b.k * fs : 0;
    const oz = off ? (off[1] * Math.cos(b.yaw) - off[0] * Math.sin(b.yaw)) * b.k * fs : 0;
    // the kick: on its own spot, going with the capture's own stride, so no boot slides under him
    const winding = b.strike && b.state === `wind:${b.strike.clip}`;
    if (b.strike && (winding || (b.kickStyle && b.state === `once:${b.strike.clip}`))) {
      const sk = b.strike, t = b.p.actions[sk.clip].time, w = strode(b, sk.clip, t, sk.yaw, fs);
      let nx = sk.x + w.x, ny = sk.y + w.y;
      if (winding && !b.cut) {
        sk.in ??= { t, x: b.x - nx, y: b.y - ny };
        sk.in.p = Math.max(sk.in.p ?? 0, b.apT !== undefined ? b.apT / 0.28 : (t - sk.in.t) / Math.max(0.05, runHold(sk.clip) - sk.in.t));
        const e = 1 - Math.max(0, Math.min(1, sk.in.p)), k = e * e * (3 - 2 * e);
        nx += sk.in.x * k; ny += sk.in.y * k;
      }
      if (b.cut) {
        // on the run: from where he ran to his place behind the ball, all of it by the time the boot is there
        const c = b.cut;
        if (Number.isNaN(c.x)) { c.x = b.x - nx; c.y = b.y - ny; }
        const q = winding ? 1 : Math.max(0, Math.min(1, (fig.kickIn ?? 0) / Math.max(0.01, b.swing?.total ?? 0.1))), k = placeLeft(c.age) * q;
        nx += c.x * k; ny += c.y * k;
      }
      if (dt > 0 && b.shown) { b.vx = (nx - b.x) / dt; b.vy = (ny - b.y) / dt; } else { b.vx = 0; b.vy = 0; }
      b.x = nx; b.y = ny;
    } else if (b.strike && !b.windup) { b.strike = undefined; b.cut = undefined; }
    // a cross to you: to the spot where his boot or his forehead is on the ball
    let airUp = 0;
    if (b.air && !b.air.gone) {
      const m = b.air, cc = info(m.clip)?.contact ?? 0.5, t = b.p.actions[m.name].time, to = airStand(m.clip, m.ball, m.yaw, legOf(b) / AIR_LEG, m.left, BALL_R * (SIZE3D.ball - 1)), e = ease((t - m.from) / Math.max(0.05, cc - AIR_HIT.lag - m.from));
      const nx = m.x + (to.x - m.x) * e, ny = m.y + (to.y - m.y) * e;
      b.vx = 0; b.vy = 0; b.x = nx; b.y = ny;
      airUp = to.up * airLift(m.clip, t - cc);
    }
    // a full-power strike: a little hop off the standing foot as the leg follows through
    const hopT = mo && b.kickStyle?.hop && b.kickT !== undefined ? b.kickT : -1;
    const hop = hopT >= 0 && hopT < 0.32 ? b.kickStyle!.hop * Math.sin((hopT / 0.32) * Math.PI) * b.k * fs : 0;
    const sh = homeMen ? touchFor(b, dt, fig.sid === "you" && (!!b.air || !!b.footAt?.[b.state.slice(5)])) : null;
    // up for a header: off the ground so his head gets to the ball, over to it a little, and down again (moveFeel.ts)
    const lp3 = b.leap ? leapAt(b.leap, b.state === "once:header_stand" ? b.p.actions.header_stand.time - (info("header_stand")?.contact ?? 0.5) : 9) : null;
    if (b.leap && !lp3) b.leap = undefined;
    const ry = rootYaw(b);
    b.p.root.position.set(b.x - CX - ox + (sh?.x ?? 0) + (lp3?.x ?? 0), hop + airUp + (sh?.y ?? 0) + (lp3?.up ?? 0), b.y - oz + (sh?.z ?? 0) + (lp3?.y ?? 0));
    b.p.root.rotation.set(0, ry, 0);
    b.p.root.scale.setScalar(fs);
    if (dt > 0 && fig.sid === "you" && f.run?.carry && skills.show(b)) upright(b);
    if (dt > 0 && b.air && !b.air.gone && AIR_MOVES[b.air.clip].ankle) {
      // the last of the way: his own boot onto the ball
      const m = b.air, k = airAnkle(m.clip, legOf(b) / AIR_LEG, m.left, BALL_R * (SIZE3D.ball - 1)), c = Math.cos(b.yaw), q = Math.sin(b.yaw), r = b.p.root.position, dx = m.ball.x - CX - r.x, dz = m.ball.y - r.z;
      const w = airMeet(b.p.actions[m.name].time - (info(m.clip)?.contact ?? 0.5));
      if (w > 0) { b.p.root.updateMatrixWorld(true); const S = m.left ? "Left" : "Right"; reachFor.limb(b.p, `${S}UpLeg`, `${S}Leg`, `${S}Foot`, [dx * c - dz * q + k[0], m.ball.z - r.y + k[1], dx * q + dz * c + k[2]], [m.left ? 0.35 : -0.35, 0.2, 1], w); }
    }
    b.p.root.visible = true;
  };

  /**
   * The keeper in a really bright kit (Harry, 13 Oct 2026: "make the goalie rlly bright in 3d"): his own
   * colour's hue, full saturation and lit up, so he never sinks into the stand shadow on the goal line. (The shirt only:
   * his dark shorts lit up the same way came out orange, close to skin, and he looked to have none on, 30 Dec 2026.)
   */
  const neonKit = (hex: string) => {
    const c = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    // a grey/black/white kit has no hue of its own, and a green one sinks into the grass: neon yellow
    const deg = hsl.h * 360;
    if (hsl.s < 0.15 || (deg > 70 && deg < 175)) return "#ffe81a";
    return `#${c.setHSL(hsl.h, 1, 0.56).getHexString()}`;
  };
  const placeKeeper = (k: NonNullable<EngineFrame["keeper"]>, f: EngineFrame, dt: number, frameNo: number) => {
    const b = bodyFor("keeper", storyOn() ? k.shirt : neonKit(keeperShirt3d(k.shirt)), k.shorts, faces ? k.face : undefined, k.who);
    // never capped below full white by the Home light (its 0.95 cap keeps shorts from blooming; he can glow)
    const hu = (b.p.u as any).uHome?.value;
    if (hu && !sDraw) hu.z = 1.6;
    b.seen = frameNo;
    if (dt > 0) leans.putBack(b.p);
    b.tx = k.x; b.ty = k.y;
    const jump = Math.hypot(k.x - b.x, k.y - b.y);
    const cut = !b.init || jump > 4 || chanceCut;
    if (cut) { b.spread = undefined; b.spreadDone = undefined; b.struckAt = undefined; }
    if (cut) { b.x = k.x; b.y = k.y; b.vx = 0; b.vy = 0; b.init = true; b.dive = undefined; b.lastBallSp = undefined; b.splitT = undefined; }
    else if (b.spread) { b.vx = 0; b.vy = 0; } // planted: he goes after the ball when he is up again
    else if (mo && dt > 0 && !((k.saveLunge > 0.04 && !b.spreadDone) || b.dive)) {
      // Motion: Mocap — a spring onto the 2D spot: he gets going and pulls up like a man,
      // never a fixed-pace slide that stops dead (and never more than a few cm behind).
      // stiffer as he goes faster, so he is never more than ~0.3 m behind (a scramble after a spill)
      const w = Math.max(MO.keeperSpring, (2 * Math.hypot(b.vx, b.vy)) / 0.3);
      for (let s = 0, n = Math.max(1, Math.ceil(dt / 0.01)); s < n; s++) {
        const h = dt / n;
        b.vx += (w * w * (k.x - b.x) - 2 * w * b.vx) * h; b.vy += (w * w * (k.y - b.y) - 2 * w * b.vy) * h;
        b.x += b.vx * h; b.y += b.vy * h;
      }
    } else if (dt > 0) {
      const kk = Math.min(1, dt * 8);
      // in a dive he goes where the 2D dive puts him; otherwise at a man's pace (figureFollow.ts).
      // The spring above runs a few cm behind him: in the dive that gap closes over ~0.1 s, not in one
      // frame (it was a 20 m/s pop as every dive began).
      const diveGo = k.saveLunge > 0.04 || b.dive;
      const gap = diveGo && animFix && mo ? Math.exp(-dt * KEEPER_DIVE_CLOSE) : 0;
      const fw = diveGo || !animFix ? { x: k.x + (b.x - k.x) * gap, y: k.y + (b.y - k.y) * gap } : followStep(b, k, dt);
      b.vx += ((fw.x - b.x) / dt - b.vx) * kk; b.vy += ((fw.y - b.y) / dt - b.vy) * kk;
      b.x = fw.x; b.y = fw.y;
    }
    let lift = 0;
    if (mo) lift = keeperMocap(b, k, f, dt, cut);
    else {
    // square to the pitch, out of his goal
    turnTo(b, 0, dt, 6);
    const diving = k.saveLunge > 0.04 && k.saveDir !== 0;
    if (diving || b.dive) {
      // facing out (+y), his left is +x
      const clip = b.dive?.clip ?? (k.saveDir > 0 ? "dive_left" : "dive_right");
      const ci = info(clip);
      if (ci && b.play.has(clip)) {
        const launch = (ci.launch as number) ?? 0.12, reach = ci.contact ?? 0.42, land = (ci.land as number) ?? 0.7;
        if (!b.dive) { b.play.play(clip, { fade: 0.06, from: launch, once: true }); b.state = `dive:${clip}`; b.dive = { clip, full: false }; }
        const a = b.p.actions[clip];
        if (!b.dive.full && k.saveLunge < 0.985) { a.time = launch + Math.min(1, k.saveLunge) * (reach - launch); a.timeScale = 0; }
        else { b.dive.full = true; a.timeScale = 1; }
        if (k.saveKind === "high" || k.saveKind === "fingertip") {
          const s = Math.max(0, Math.min(1, (a.time - launch) / (land - launch)));
          lift = 0.55 * Math.sin(s * Math.PI);
        }
      } else b.dive = undefined;
      // a new chance stands him back up
      if (!diving && k.saveLunge === 0 && k.saveKind === null) { b.dive = undefined; startLoop(b, "ready_shuffle"); }
    } else {
      const sp = Math.hypot(b.vx, b.vy);
      if (k.act && k.act.start !== b.lastAct) {
        b.lastAct = k.act.start;
        if (k.act.save === "catch" && f.ball && f.ball.z > 1.5) startOnce(b, "high_claim", Math.max(0, f.t - k.act.start));
      }
      if (!(b.state.startsWith("once:") && b.onceLeft > 0)) startLoop(b, sp > 2.2 ? "jog" : "ready_shuffle");
      if (b.state === "ready_shuffle") { const a = b.p.actions.ready_shuffle; if (a) a.timeScale = 0.7; }
      if (b.onceLeft > 0) b.onceLeft -= dt;
    }
    b.play.update(dt);
    b.p.mixer.update(dt);
    }
    const sh = homeMen ? touchFor(b, dt) : null;
    b.p.root.position.set(b.x - CX + (sh?.x ?? 0), lift + (sh?.y ?? 0), b.y + (sh?.z ?? 0));
    b.p.root.rotation.set(0, b.yaw, 0);
    b.p.root.scale.setScalar(keeperFig());
    if (b.spread) {
      const q = b.spread, leg = legOf(b), w = ease(q.t / SPREAD.out) * (q.met === undefined ? 1 : 1 - ease((q.t - q.met - (q.holds > 0 ? 0.7 : SPREAD.hold)) / SPREAD.up)), c = Math.cos(b.yaw), n = Math.sin(b.yaw), step = (q.y - SPREAD.back * leg) * w; // a step out to it, or back from it
      b.p.root.position.x += step * n; b.p.root.position.z += step * c;
      const dx = q.x - step * n, dz = q.y - step * c; // the ball from where he is drawn, turned into his own frame
      if (dt > 0) spreadPose(reachFor, b.p, w, [dx * c - dz * n, q.z + BALL_R * SIZE3D.ball, Math.max(dx * n + dz * c, 0.2 * leg)], ease(q.holds));
    }
    b.p.root.visible = true;
  };

  type Ev3dDiag = { trace?: { t: number; phase: string; kind: string; m: [string, number, number, number, number, string][] }[]; frames?: number; maxStep?: number; maxStepWho?: string; steps?: number[]; scales?: Record<string, number[]>; footBall?: number[]; last?: Record<string, [number, number]>; kick?: { clip: string; t: number };
    /** Asked for by a measuring tool (set `bones` to bone names): every man this picture (his spot, facing, clip and its time, those bones on the pitch in three's metres) and the ball. */
    bones?: string[];
    /** Looked at from here (x, y, z beside you, then what it looks at, metres from your spot, along your facing), with you in the picture even on the strike screen. */
    eye?: number[]; now?: { t: number; phase: string; ball: number[] | null; men: Record<string, { x: number; y: number; tx: number; ty: number; yaw: number; st: string; ct: number; seen: boolean; laid?: { turn: number; size: number }; j: Record<string, number[]> }> } };
  const footV = new THREE.Vector3();
  const measureFrame = (dg: Ev3dDiag, f: EngineFrame) => {
    dg.frames = (dg.frames ?? 0) + 1;
    dg.last ??= {}; dg.scales ??= {}; dg.steps ??= []; dg.footBall ??= [];
    let worst = 0;
    for (const b of list) {
      if (!b.p.root.visible) { delete dg.last[b.sid]; continue; }
      const x = b.p.root.position.x, z = b.p.root.position.z, l = dg.last[b.sid];
      if (l) { const d = Math.hypot(x - l[0], z - l[1]); if (d > worst) { worst = d; if (d > (dg.maxStep ?? 0)) { dg.maxStep = d; dg.maxStepWho = `${b.sid} ${f.phase} ${f.kind}`; } } }
      dg.last[b.sid] = [x, z];
      (dg.scales[b.sid] ??= []).push(+b.p.root.scale.x.toFixed(4));
      if (dg.scales[b.sid].length > 4000) dg.scales[b.sid].shift();
    }
    dg.steps.push(+worst.toFixed(4));
    // the whole path (test tools set __ev3dDiag.trace = []): every man drawn (x, y) and where the 2D put him (tx, ty), pitch metres
    if (dg.trace) {
      dg.trace.push({ t: f.t, phase: f.phase, kind: f.kind, m: list.filter((b) => b.p.root.visible).map((b) => [b.sid, +b.x.toFixed(3), +b.y.toFixed(3), +(b.tx ?? b.x).toFixed(3), +(b.ty ?? b.y).toFixed(3), b.state] as [string, number, number, number, number, string]) });
      if (dg.trace.length > 20000) dg.trace.shift();
    }
    if (dg.bones) {
      const r3 = (v: import("three").Vector3) => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
      dg.now = { t: f.t, phase: f.phase, ball: f.ball ? r3(ball.position) : null, men: {} };
      for (const b of list) {
        if (b.seen !== frameNo) continue;
        b.p.root.updateMatrixWorld(true);
        dg.now.men[b.sid] = { laid: leans.laid(b.p), x: +b.x.toFixed(3), y: +b.y.toFixed(3), tx: +(b.tx ?? b.x).toFixed(3), ty: +(b.ty ?? b.y).toFixed(3), yaw: +b.yaw.toFixed(3), st: b.state, ct: +(b.p.actions[b.state.slice(b.state.indexOf(":") + 1)]?.time ?? -1).toFixed(3), seen: b.p.root.visible, j: Object.fromEntries(dg.bones.filter((n) => b.p.bones[n]).map((n) => [n, r3(b.p.bones[n].getWorldPosition(footV))])) };
      }
    }
    // your foot at the contact moment of the strike clip
    const you = bodies.get("you");
    if (you && f.ball && you.state.startsWith("once:")) {
      const clip = you.state.slice(5), side = STRIKES[clip], c = info(clip)?.contact, a = you.p.actions[clip];
      if (side && c !== undefined && a) {
        const prev = dg.kick && dg.kick.clip === clip ? dg.kick.t : -1;
        if (prev < c && a.time >= c) {
          you.p.root.updateMatrixWorld(true);
          you.p.bones[side === "R" ? "RightFoot" : "LeftFoot"].getWorldPosition(footV);
          dg.footBall.push(+Math.hypot(footV.x - ball.position.x, footV.z - ball.position.z).toFixed(3));
        }
        dg.kick = { clip, t: a.time };
      }
    } else dg.kick = undefined;
  };

  // ── the look: H (style3d/real) or one of the kit styles with its stadium ──
  const restyle = () => {
    if (!kit) return;
    kit.apply(def);
    if (stadium) { root.remove(stadium.group); stadium = null; }
    const tk = ++hToken;
    hDone = !def.real || !!h;
    const all = list.map((b) => b.p);
    if (def.real) {
      kit.setActive(false);
      const tod = hTod ?? def.real;
      if (h) { h.setTod(tod); return; }
      hReady = import("./real/look").then(({ createRealLook }) => createRealLook(THREE, renderer, scene, tier, { tod, ball, colours: { home: "#d62828", home2: "#f4f4f4", away: "#1d4ed8" }, crisp: true, sharp: homeMen && !edgeOff, pack: worldPack(), play: true, place: o.place }))
        .then(async (made) => {
          if (tk !== hToken || !def.real) { made.dispose(); return; }
          h = made;
          // (made during a run: both stadiums now, behind the loading picture)
          if (!ownGround && dribblePitch() !== 1) h.grow(runPitch());
          h.grow(pitchK);
          clipArenaNearSide();
          kit?.setActive(false); // the kit drew the wait; its post pictures are freed now H draws
          ballShadow.visible = false;
          h.dressPeople(list.map((b) => b.p));
          for (const b of list) { const raw = b.p.body.material as any; for (const m of Array.isArray(raw) ? raw : [raw]) if (m) { m.roughness = PERSON_ROUGH; m.metalness = 0; m.envMapIntensity = PERSON_ENV; } }
          // the men's shirts are on: the page gets a turn before the first shader is built (lag, 25 Dec 2026)
          await new Promise((r) => setTimeout(r, 0));
          if (tk !== hToken || !h) return; // closed or changed meanwhile
          const warm = warmPeople();
          if (runSoon) runAhead();
          (window as unknown as { __engineView3dReady?: boolean }).__engineView3dReady = true;
          return warm;
        })
        .catch((e) => console.error("look H failed to load", e))
        .finally(() => { if (tk === hToken) hDone = true; });
      return;
    }
    if (h) { h.dispose(); h = null; ballShadow.visible = true; }
    kit.setActive(true);
    kit.stylePeople(all);
    stadium = buildStadium(THREE, kit, tier);
    root.add(stadium.group);
    (window as unknown as { __engineView3dReady?: boolean }).__engineView3dReady = true;
  };
  /**
   * Build every shader a man needs before the first chance (9 Oct 2026: the
   * first man of a match compiled his shaders mid-play). One spare is dressed
   * as a player, shown for a one-pixel draw while the scene compiles, then
   * put back.
   */
  function warmPeople(): Promise<void> {
    const p = spares.pop();
    if (!p) return h ? h.compile(scene, camera) : Promise.resolve();
    dressPerson3d(THREE, p, { skin: SKINS[0], hair: "#1b120c", kit: { shirt: "#d62828", trim: "#f4f4f4" }, number: numberTex(9), accessories: [] });
    kit?.stylePeople([p]);
    h?.dressPeople([p]);
    const raw = p.body.material as any;
    for (const m of Array.isArray(raw) ? raw : [raw]) if (m) { m.roughness = PERSON_ROUGH; m.metalness = 0; m.envMapIntensity = PERSON_ENV; solidBody(m, playerLightLook() === "new"); }
    root.add(p.root);
    p.root.visible = true;
    p.root.position.set(0, 0, 30);
    camera.updateMatrixWorld();
    // look H draws into its own picture (no tone mapping): build THAT variant, in the background
    // (lag pass 4: warmUp built the screen's variant, so the first H frame built every shader again)
    const job = h ? h.compile(scene, camera).then(() => flushReleased()) : warmUp(THREE, renderer, scene, camera, { timeoutMs: 6000 });
    return job.catch(() => {}).finally(() => { p.root.visible = false; root.remove(p.root); spares.push(p); });
  }
  restyle();
  gov.apply();
  if (def.real) {
    // the ball's look H dressing, kept across style changes
    const { dressHBall } = await import("./real/ball");
    hball = dressHBall(THREE, ball, root, { air: false });
  }
  /**
   * Settings → Texture pack changed (texturePack.ts): the world (pitch, stadium, sky, light, ball)
   * is built again in the new pack, live, mid-match too. The men, the camera and every size stay.
   */
  let packNow = worldPack();
  const offPack = onTexturePack(() => {
    const pk = worldPack();
    if (pk === packNow) return;
    packNow = pk;
    if (!def.real) return;
    hToken++;
    h?.dispose(); h = null; // its own ball dressing goes with it
    hball?.dispose(); hball = null;
    void import("./real/ball").then(({ dressHBall }) => {
      if (!def.real) return;
      if (!hball) hball = dressHBall(THREE, ball, root, { air: false });
      restyle();
    }).catch(() => {});
  });

  // ── the camera: the 2D canvas's tilt, as a pinhole (see the top of the file) ──
  const tmpV = new THREE.Vector3();
  const outlineRes = new THREE.Vector2();
  let lean = 0;
  const down3 = new THREE.Vector3(0, 0, 1);
  /** `init`: the camera has been placed once (touch waits for it). */
  const tv = { x: 0, z: 0, D: 60, th: 0.7, key: "", init: false };
  /**
   * SIZES ARE ABSOLUTE; THE CAMERA ONLY MOVES (Harry, 12 Oct 2026: "why aren't they just a set
   * size?"). Every man, the keeper and the ball are real size (size3d.ts SIZE3D) with every camera,
   * on every screen: nothing here reads the camera, the screen, pixels per metre or the chance.
   */
  const figNow = (): number => SIZE3D.man;
  const keeperFig = (): number => SIZE3D.keeper;
  /**
   * THE GAME CAMERA (gameCam.ts, Harry, 25 Dec 2026): behind and above the ball, looking the way you attack. One
   * director carries it from the build-up through the aim and the flight to the net. The 2D's own patch of grass
   * (match2dCam.ts) is the far end of the zoom, and the camera of a view nobody plays on (Sim90View3D: no 2D canvas).
   */
  const gameCam = !!o.canvas2d || o.gameCam === true;
  const director = new GameDirector();
  /** What is round the pitch, for the camera only (gameCam.ts CamGround): the stadium unless the place hands in its own. */
  const roundIt = (k: number): CamGround => o.ground ?? (k === 1 ? STADIUM_GROUND : { ...STADIUM_GROUND, x0: CX - bigGround(k).halfW - 6, x1: CX + bigGround(k).halfW + 6, y1: bigGround(k).len + 4.9 });
  let ground = roundIt(pitchK), spotOf = groundSpot(ground);
  /** The other pitch, all of it at once: the grass, the lines, the stadium, what the camera keeps clear of and where a finger lands. At a cut. */
  const toPitch = (k: number) => {
    pitchK = k; onBigPitch = new BigPicture();
    ground = roundIt(k); spotOf = groundSpot(ground);
    h?.grow(k);
  };
  /** This frame starts a new chance after a break (the result, the feed): the picture cuts to it. */
  let camCut = false;
  /** The camera this frame was drawn with. */
  let camNow: Match2DCamera | null = null;
  /** How much of the chosen distance the camera is at now (1 aiming, ZOOM_PLAY playing), on a soft spring. */
  const zoomIn = { k: 1, v: 0, t: -1 };
  const m2 = { key: "", pick: null as { elevDeg: number; fov: number } | null, aimBall: null as { x: number; y: number } | null };
  /** The camera swipe (match2dCam.ts ORBIT): degrees turned round the ball now, where it is heading, a finger on it. */
  /** The turned camera's framing, eased frame to frame (match2dCam.ts solveTurnFit / easeFit). */
  const turn = { fit: null as TurnFit | null, want: null as TurnFit | null, key: "", at: 0 };
  const TURN_SOLVE_S = 0.05;
  const orbit = { deg: 0, target: 0, drag: false, ballKey: "", kind: "", t: -1, d0: 0, tilt: 0, tiltTarget: 0, tiltDrag: false, t0: 0, centre: 0 };
  (window as unknown as { __cam3dOrbit?: (deg: number) => void }).__cam3dOrbit = (deg: number) => { orbit.target = clampOrbit(deg); orbit.deg = orbit.target; }; // dev/test: stills of a turned view
  // THE CAMERA LOCK (Harry, 13 Oct 2026: "a little floating camera icon that can lock/unlock the camera
  // and maybe a double tap to get back to our default camera angle"). Locked: the angle you left it at is
  // kept for every chance and a swipe on the grass does nothing to the camera. Unlocked: swipes turn and
  // tilt it, and it eases back each chance. A double tap on open grass puts it back to the default.
  // Kept per device (a player preference, not a game setting).
  const LOCK_KEY = "star-cam3d-lock";
  freshCamera();
  const camLock = (() => { try { const v = JSON.parse(localStorage.getItem(LOCK_KEY) || "null"); return v && v.on ? { on: true, deg: clampOrbit(+v.deg || 0), tilt: clampTilt(+v.tilt || 0) } : { on: false, deg: 0, tilt: 0 }; } catch { return { on: false, deg: 0, tilt: 0 }; } })();
  const saveLock = () => { try { localStorage.setItem(LOCK_KEY, JSON.stringify(camLock)); } catch { /* private mode */ } };
  if (camLock.on) { orbit.target = orbit.deg = camLock.deg; orbit.tiltTarget = orbit.tilt = camLock.tilt; }
  (window as unknown as { __cam3dTilt?: (deg: number) => void }).__cam3dTilt = (deg: number) => { orbit.tiltTarget = clampTilt(deg); orbit.tilt = orbit.tiltTarget; }; // dev/test: stills of a tilted view
  /** The stand on your side of a corner is cut this far outside the touchline, m (its front wall stands at 6). */
  const CORNER_CUT_M = 5.9;
  /** The one absolute size (size3d.ts), which the set-piece camera frames around: never per chance. */
  const mScale = matchScale();
  /**
   * The stand on the camera's side: everything of the stadium nearer the camera than
   * the bottom edge of the 2D's view (or the touchline / goal line on that side) is not drawn (a roof there sits over the grass the
   * 2D shows: Harry's corner still). Shadows are untouched (clipShadows stays off).
   * Only the stadium group, only with 3D camera New; far away (no effect) otherwise.
   */
  const arenaClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6);
  /** The same cut for the seats, steps and walls; a turned camera over a stand keeps them (overStand). */
  const seatClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6);
  function clipArenaNearSide() {
    const g = scene.getObjectByName("h-arena");
    if (!g) return;
    renderer.localClippingEnabled = true;
    g.traverse((o: { material?: unknown }) => {
      const raw = o.material as { clippingPlanes: unknown[]; clipping?: boolean; needsUpdate: boolean } | { clippingPlanes: unknown[]; clipping?: boolean; needsUpdate: boolean }[] | undefined;
      for (const m of Array.isArray(raw) ? raw : raw ? [raw] : []) { m.clippingPlanes = [(m as { userData?: { overhead?: boolean } }).userData?.overhead ? arenaClip : seatClip]; m.clipping = true; m.needsUpdate = true; }
    });
  }
  /** The strip under the score at the top of the picture, px (EngineView.setTopBar). */
  let topBar = 0;
  let crowdSeen: import("three").Object3D | null = null;
  /** Running with the ball, and the joints between one part of a chance and the next (playCam.ts). */
  const carryCam = new CarryCam(), joint = new CamJoint();
  let camAt = -1;
  let quietCrowd: import("three").Object3D | null = null, quiet = 0;
  const placeCamera = (f: EngineFrame) => {
    const { viewport: vp, facing, tilt, W: W2, H: H2 } = f.cam;
    if (!(W2 > 0 && H2 > 0)) return;
    // the 3D picture's own box: on a wide screen it is wider than the 2D canvas under it, and what lies under the score does not count
    const W = size.w > 1 ? size.w : W2, H = size.h > 1 ? Math.max(1, size.h - topBar) : H2;
    const fr2 = { viewport: vp, facing, tilt, W: W2, H: H2 };
    const key = `${f.kind}|${facing}|${tilt ? tilt.deg : 0}|${Math.round(W2)}|${Math.round(H2)}`;
    // a full-power drag is a length on the glass that follows from the 2D canvas's own width, whatever the picture's
    const dragPx = SET_PIECE_CAM.dragRoomW * W2, S = W === W2 ? SET_PIECE_CAM : { ...SET_PIECE_CAM, dragRoomW: dragPx / W };
    // your dribble run has its own view (gameCam.ts RUN_CAM): no zoom, no turning
    let zoom = f.run ? 0 : camZoom();
    if (gameCam && zoom > 0) {
      // further back to look and aim, in a little as the ball is played, and still while a finger is on the picture (camZoom.ts)
      const to = f.phase === "aim" || f.leadIn ? 1 : f.goalSide === "us" ? ZOOM_GOAL : ZOOM_PLAY, zdt = Math.max(0, Math.min(0.1, f.t - zoomIn.t));
      if (zoomIn.t < 0 || camCut || f.run) { zoomIn.k = to; zoomIn.v = 0; }
      else if (touch.id === -1 && !pinch.on) { const om = 2 / ZOOM_EASE_S, x = om * zdt, e = Math.exp(-x), d = zoomIn.k - to, n = (zoomIn.v + om * d) * zdt; zoomIn.v = (zoomIn.v - om * n) * e; zoomIn.k = to + (d + n) * e; }
      zoomIn.t = f.t;
      zoom *= zoomIn.k;
    }
    let def: Match2DCamera | null = null;
    if (gameCam) {
      // while the build-up plays, the chance's own camera is worked out from where the CHANCE has everybody
      const lead = f.leadIn ?? null;
      const spots = (at: Record<string, { x: number; y: number }> | null) => f.figures.map((g) => ({ sid: g.sid, team: g.team, x: at?.[g.sid]?.x ?? g.x, y: at?.[g.sid]?.y ?? g.y }));
      const you = f.figures.find((g) => g.sid === "you") ?? f.ball;
      let spec: CamSpec | null;
      if (f.run?.carry && you && f.ball) {
        const dt = camAt < 0 ? 0 : Math.max(0, Math.min(0.1, f.t - camAt));
        director.tick(f.t);
        if (camCut) carryCam.stop();
        spec = carryCam.update({ t: f.t, W, H, you, ball: f.ball, rate: f.run.rate ?? 1, running: f.phase === "tdDribble", zoom: f.run.zoom ?? 0, men: f.figures.filter((g) => g.team === "them") }, camCut || f.t - camAt > 0.6 ? null : director.now, director.pace);
        director.hold(spec, dt);
      } else { carryCam.stop(); spec = director.update({
        t: f.t, phase: f.phase, kind: f.kind, W, H, dragPx,
        ground, ball: f.ball, grabAt: f.grabAt, men: spots(null), keeper: f.keeper ? { x: f.keeper.x, y: f.keeper.y } : null,
        foot: f.figures.find((g) => g.sid === "you")?.kickFoot ?? 1,
        lead: lead ? { lock: lead.lock, ball: lead.ball, men: spots(lead.at), keeper: lead.keeper, t: lead.t, track: lead.track, runEnd: lead.runs ? () => { const b = lead.ball, y = lead.track.youAt(lead.track.durS) ?? b; return carryStart(y, b, W, H); } : undefined } : null,
        air: f.air ?? null,
        finger: touch.id !== -1 || pinch.on, goal: f.goalSide, cut: camCut,
        run: f.run ? { line: f.run.line.y, rate: f.run.rate, move: f.figures.find((g) => g.sid === "you")?.skill?.n ?? 0 } : null,
      }); }
      if (spec) def = camFromSpec(spec, W, H);
    }
    // the whole scenario the 2D draws (match2dCam.ts): the far end of the zoom, seen from the camera's own side; the only camera of a replay
    if (!def) {
      def = solveMatch2D(fr2, MATCH2D, key === m2.key && m2.pick ? m2.pick : undefined);
      if (key !== m2.key) m2.pick = { elevDeg: def.elevDeg, fov: def.fov };
    }
    if (key !== m2.key) { if (tv.init) gov.hush(performance.now()); m2.key = key; }
    // room to drag back (match2dCam.ts keepDragRoom): the ball's spot while you aim, held through the kick
    if (f.ball && (f.phase === "aim" || f.phase === "runup" || f.phase === "contact" || (f.run?.carry && f.phase === "tdDribble"))) m2.aimBall = f.leadIn ? { ...f.leadIn.ball } : f.air ? { ...f.air.spot } : f.grabAt ? { ...f.grabAt } : { x: f.ball.x, y: f.ball.y };
    // ZOOM (camZoom.ts; pinch, the Settings slider, the mouse wheel): 0 = the game camera, 1 = the whole
    // scenario, -1 = closest. It only moves the camera; it keeps between chances.
    const far = gameCam && zoom > 0 ? wideFromSide(fr2, { ax: def.ax, az: def.az, elevDeg: MATCH2D.prefElev, fov: 32 }, MATCH2D, { W, H }) : def;
    const cz = gameCam && zoom > 0 && director.now ? pullBack(f.phase === "flight" || f.phase === "result" ? director.play ?? director.now : director.now, far, zoom, W, H, ground, f.phase === "flight" || f.phase === "result", f.phase === "flight" ? f.ball : null) : zoom > 0 ? lerpCamera(def, far, zoom) : zoomCamera(def, far, zoom);
    const elevDeg = cz.elevDeg + camHeightTest() - (gameCam ? sDraw?.tilt ?? 0 : 0); // the camera-height test slider (0 in the game)
    const c0 = { ...cz, elevDeg, elev: (elevDeg * Math.PI) / 180 };
    const cRoom = m2.aimBall && zoom !== 0 && !f.leadIn ? keepDragRoom(c0, m2.aimBall, W, H, S) : c0;
    // one camera from the build-up to the net: nothing above is ever seen as a jump, and the ball and the man on it stay in the picture
    let cKept = cRoom;
    if (gameCam) {
      cKept = joint.step(cRoom, f.t, camCut, pinch.on);
      const held = f.leadIn ? f.leadIn.track.holderAt(f.leadIn.t) : f.run?.carry ? f.figures.find((g) => g.sid === "you") ?? null : null;
      if (f.ball && (f.leadIn || f.run?.carry)) cKept = keepIn(cKept, W, H, [{ x: f.ball.x, y: f.ball.y, z: Math.max(0.1, f.ball.z) }, ...(held ? [{ x: held.x, y: held.y, z: 0 }, { x: held.x, y: held.y, z: MAN_HEIGHT_M }] : [])]);
      camAt = f.t;
    }
    let turnDt = 0;
    // THE CAMERA SWIPE (match2dCam.ts ORBIT): turned round the ball while the chance lasts; a new chance,
    // or the end of this one, eases it back to 0
    {
      const live = f.phase === "aim" || f.phase === "runup" || f.phase === "contact" || (f.phase === "flight" && !gameCam);
      const bk = f.ball && f.phase === "aim" ? `${key}|${f.ball.x.toFixed(1)},${f.ball.y.toFixed(1)}` : orbit.ballKey;
      orbit.kind = f.kind; // the swipe's limit (match2dCam.ts limitOrbit: a corner stops softly at ±60°)
      if (!live || bk !== orbit.ballKey) { orbit.target = camLock.on ? limitOrbit(camLock.deg, f.kind) : 0; orbit.tiltTarget = camLock.on ? camLock.tilt : 0; if (!touch.orbit) orbit.drag = false; if (!touch.tilt) orbit.tiltDrag = false; }
      orbit.ballKey = bk;
      // a turn from elsewhere (the lock, a test still) past this kind's limit comes in to the limit, eased like any other
      if (Math.abs(orbit.target) > orbitMaxFor(f.kind)) orbit.target = limitOrbit(orbit.target, f.kind);
      const dt = orbit.t < 0 ? 0 : Math.max(0, Math.min(0.1, f.t - orbit.t));
      turnDt = dt;
      orbit.t = f.t;
      orbit.deg = orbit.drag ? orbit.target : orbit.deg + (orbit.target - orbit.deg) * Math.min(1, dt / ORBIT.easeS * 3);
      if (Math.abs(orbit.deg - orbit.target) < 0.05) orbit.deg = orbit.target;
      orbit.tilt = orbit.tiltDrag ? orbit.tiltTarget : orbit.tilt + (orbit.tiltTarget - orbit.tilt) * Math.min(1, dt / ORBIT.easeS * 3);
      if (Math.abs(orbit.tilt - orbit.tiltTarget) < 0.05) orbit.tilt = orbit.tiltTarget;
      // ROUND OUR PLAYER, CENTRED (match2dCam.ts centreOnPivot): eased over ORBIT.centreS by how far it is turned
      const want = centreShare(orbit.deg, orbit.tilt, orbit.drag || orbit.tiltDrag);
      orbit.centre += (want - orbit.centre) * Math.min(1, dt / ORBIT.centreS * 3);
      if (Math.abs(orbit.centre - want) < 0.002) orbit.centre = want;
    }
    const pivot = f.run ? null : m2.aimBall ?? (f.ball ? { x: f.ball.x, y: f.ball.y } : null);
    const cTurned = pivot && orbit.deg ? orbitCamera(cKept, pivot, orbit.deg) : cKept;
    const cTilted = pivot && orbit.tilt ? tiltCamera(cTurned, pivot, orbit.tilt, W, H) : cTurned;
    // turned or tilted: framed round our player (match2dCam.ts frameTurned): the ball near the middle with its
    // drag room, the whole goal mouth when the chance's own camera shows it, mostly pitch on the screen, inside
    // the stadium. Only ever further back or higher (never in, never a size change), smoothly with the turn.
    // The framing glides to each frame's answer (match2dCam.ts easeFit), so it never pops even where the
    // answer moves fast with the turn; the turn itself follows the finger exactly.
    let c = cTilted;
    if (pivot && orbit.centre > 0) {
      // worked out at most every TURN_SOLVE_S (a few ms each on a phone); the glide covers the frames between
      const same = !!turn.fit && turn.key === orbit.ballKey;
      if (!same || !turn.want || f.t - turn.at >= TURN_SOLVE_S || f.t < turn.at) {
        turn.want = solveTurnFit(cTilted, pivot, W, H, showsGoal(cKept, W, H), undefined, S, spotOf);
        turn.at = f.t;
      }
      const want = turn.want;
      turn.fit = same && turn.fit ? easeFit(turn.fit, want, turnDt) : want;
      turn.key = orbit.ballKey;
      c = frameTurned(cTilted, pivot, orbit.centre, W, H, true, turn.fit, spotOf);
    } else { turn.fit = null; turn.want = null; }
    const pose = bcPose(c);
    camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(pose.look[0], 0, pose.look[2]);
    camera.fov = c.fov;
    camera.aspect = W / H;
    camera.near = Math.max(0.4, Math.min(8, c.minDepth * 0.3));
    camera.far = c.D + 500;
    // the same picture below the score, running on behind it (kept by every later change of lens this frame)
    if (topBar > 0) camera.setViewOffset(W, H, 0, -topBar, W, H + topBar);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    down3.set(c.ax, 0, c.az);
    camNow = c;
    lean = mScale.lean ? leanFor(c.elevDeg) : 0;
    tv.init = true;
    // the stadium nearer the camera than the screen's bottom edge (1.5 m spare) is not drawn
    {
      let near = -Infinity;
      for (const nx of [-1, 0, 1]) { const g = groundUnder(c, W, H, nx, -1); if (g) near = Math.max(near, (g.x - CX) * c.ax + g.y * c.az); }
      arenaClip.normal.set(-c.ax, 0, -c.az);
      arenaClip.constant = near > -Infinity ? near + 1.5 : 1e6;
      // a turned camera standing over a stand (keepInBowl): its seats stay, like a reverse-angle
      // broadcast shot; only the roof, truss and lamps nearer than the screen's bottom are not drawn
      seatClip.copy(arenaClip);
      // ...and turned, no stand roof, truss or lamp (Harry, 14 Oct 2026: "I only mean the top white roof, not
      // the advertising boards and fans"; from a high camera a roof lay over 40% of the picture, 13 Oct stills)
      if ((orbit.deg || orbit.tilt) && pivot) {
        const cap = Math.min(arenaClip.constant, overheadClipAlong(c, pivot, orbit.centre));
        arenaClip.constant += (cap - arenaClip.constant) * Math.min(1, orbit.centre);
      }
      const over = overStand(c, spotOf);
      // a corner is taken with the camera over the stand behind you: that stand is not drawn (Harry, 28 Dec 2026: "too much crowd"), everything
      // on the pitch's side of its front is. A turned camera keeps its seats, as before.
      const cornerSide = gameCam && over && f.kind === "corner" && !orbit.deg && !orbit.tilt && m2.aimBall ? Math.sign(m2.aimBall.x - CX) : 0;
      if (cornerSide) { seatClip.normal.set(-cornerSide, 0, 0); seatClip.constant = CX + CORNER_CUT_M; arenaClip.copy(seatClip); }
      else if (over) seatClip.constant = 1e6;
      // ...and its crowd, which faces the pitch, is seen from behind: drawn both sides while it is
      // (kept while it is in this scene: looking for it by name walked every part of every man, every frame)
      let up = crowdSeen; while (up && up !== scene) up = up.parent;
      if (!up) crowdSeen = scene.getObjectByName("h-crowd") ?? null;
      const crowd = crowdSeen as { material?: { side: number } } | null;
      if (crowd?.material) crowd.material.side = over ? THREE.DoubleSide : THREE.FrontSide;
    }
    (window as unknown as { __tvSolve?: unknown }).__tvSolve = { D: c.D, elevDeg: c.elevDeg, fov: c.fov, extra: c.extra, near: camera.near, facing, fig: SIZE3D.man, man: c.man, cam: { tx: c.tx, tz: c.tz, ax: c.ax, az: c.az, elev: c.elev, D: c.D, fov: c.fov }, W, H };
  };

  // ── touch: the 3D picture's grass → the 2D canvas's pixel for the same spot ──
  // The 2D canvas (invisible, underneath) is the game: every touch is handed to
  // it at the spot of grass under the finger. A shot's drag keeps the finger's
  // own travel on the glass (so it kicks exactly as hard as the same drag in
  // the 2D game) and its direction on the grass (so it aims where it points).
  let lastFrame: EngineFrame | null = null;
  /** The match's own ball, where the picture is on a bigger pitch (dribblePitch.ts). */
  let ownBall: { x: number; y: number } | null = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const groundAt = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const r = container.getBoundingClientRect();
    if (!(r.width > 0)) return null;
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -(((clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    return { x: hit.x + CX, y: hit.z };
  };
  /** The 2D match's own box (client px): this picture may be wider than it (Match3DLayer `wide`), and the 2D measures every touch inside it. */
  const box2d = (): { left: number; top: number } => {
    const b = o.canvas2d?.parentElement;
    if (!b) return container.getBoundingClientRect();
    const r = b.getBoundingClientRect();
    return { left: r.left + b.clientLeft, top: r.top + b.clientTop };
  };
  const to2dClient = (at: { x: number; y: number }): { x: number; y: number } | null => {
    const f = lastFrame;
    if (!f) return null;
    const p = fromBig(at, pitchK);
    const v = f.cam.viewport, fc = f.cam.facing, r = box2d();
    const fx = (p.x - v.x1) / (v.x2 - v.x1), fy = (p.y - v.y1) / (v.y2 - v.y1);
    const sx = fc === "right" ? 1 - fy : fc === "left" ? fy : fx;
    const sy = fc === "right" ? fx : fc === "left" ? 1 - fx : fy;
    const g = canvasToScreen(f.cam.tilt, sx, sy, f.cam.W, f.cam.H);
    return { x: r.left + g.X, y: r.top + g.Y };
  };
  const touch = { ev0: null as PointerEvent | null, id: -1, start3: { x: 0, y: 0 }, start2: { x: 0, y: 0 }, g0: { x: 0, y: 0 }, shot: false, mate: false, last: 0, pend: false, orbit: false, tilt: false, dbl: false, tapAt: 0, tapX: 0, tapY: 0 };
  const send = (type: string, e: PointerEvent, at: { x: number; y: number }) => {
    const c = o.canvas2d;
    if (!c) return;
    c.dispatchEvent(new PointerEvent(type, {
      clientX: at.x, clientY: at.y, pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary,
      button: e.button, buttons: e.buttons, bubbles: true, cancelable: true, composed: true,
    }));
  };
  /** Where the ball is on the glass right now (client px), or null. */
  const ballOnGlass = (): { x: number; y: number } | null => {
    if (!lastFrame?.ball || !ball.visible) return null;
    const r = container.getBoundingClientRect();
    const v = ball.position.clone().project(camera);
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  };
  /**
   * A team-mate the captain can order, under a press on the glass (client px),
   * or null. A man here is drawn standing up and big, so a finger on his body
   * is on grass well behind his feet: the 2D game would never find him there.
   * So a press near his body AS SEEN (feet to head) picks him, and the 2D game
   * is pressed at his feet (Harry, 9 Oct 2026: captain orders in 3D).
   */
  const PICK_PX = 30;
  const mateOnGlass = (cx: number, cy: number): { x: number; y: number } | null => {
    const f = lastFrame;
    if (!f?.orders?.pickable.length) return null;
    const r = container.getBoundingClientRect();
    const men: PickMan[] = [];
    for (const sid of f.orders.pickable) {
      const b = bodies.get(sid);
      if (!b || !b.p.root.visible || !f.figures.some((g) => g.sid === sid)) continue;
      const pos = b.p.root.position, h = 1.75 * (b.p.root.scale.y || 1);
      const px = (z: number) => { tmpV.set(pos.x, z, pos.z).project(camera); return { X: (tmpV.x + 1) / 2 * r.width, Y: (1 - tmpV.y) / 2 * r.height }; };
      const depth = tmpV.set(pos.x, 0.9, pos.z).applyMatrix4(camera.matrixWorldInverse).z * -1;
      men.push({ sid, feet: px(0), head: px(h), depth });
    }
    const sid = pickMan(men, cx - r.left, cy - r.top, PICK_PX);
    const fig = sid ? f.figures.find((g) => g.sid === sid) : null;
    return fig ? { x: fig.x, y: fig.y } : null;
  };
  /** dev: where each orderable team-mate's chest is on the glass (client px), so a test bot can tap him as a player would. */
  const matesOnGlass = (f: EngineFrame): Record<string, { x: number; y: number }> => {
    const out: Record<string, { x: number; y: number }> = {};
    const r = container.getBoundingClientRect();
    for (const sid of f.orders?.pickable ?? []) {
      const b = bodies.get(sid);
      if (!b || !b.p.root.visible) continue;
      const p = b.p.root.position;
      tmpV.set(p.x, 1.1 * (b.p.root.scale.y || 1), p.z).project(camera);
      out[sid] = { x: r.left + (tmpV.x + 1) / 2 * r.width, y: r.top + (1 - tmpV.y) / 2 * r.height };
    }
    return out;
  };
  // RUNNING WITH THE BALL: two thumbs at once, each its own (one runs him, the other beats a man or pulls the ball back).
  // Each goes to the 2D game where it really is on the glass; one that lands on the ball as seen is put on the 2D's ball.
  const runT = new Map<number, { start3: { x: number; y: number }; start2: { x: number; y: number }; shot: boolean }>();
  const onRunNow = () => !!lastFrame?.run?.carry && lastFrame.phase === "tdDribble";
  const runDown = (e: PointerEvent) => {
    e.preventDefault(); pinch.on = false; pinch.pts.clear();
    if (touch.id !== -1) endTouch();
    const b3 = ballOnGlass(), b2 = lastFrame?.ball ? to2dClient(lastFrame.ball) : null, r = container.getBoundingClientRect(), at = { x: e.clientX, y: e.clientY };
    const rest = stickRest(r.width, r.height), onStick = e.pointerType === "touch" && !Array.from(runT.values()).some((q) => !q.shot) && Math.hypot(at.x - r.left - rest.x, at.y - r.top - rest.y) <= rest.r; // (a thumb put on the stick is the stick's, however near the ball has come)
    const shot = !onStick && !!b3 && !!b2 && Math.hypot(at.x - b3.x, at.y - b3.y) <= CARRY_GRAB && !Array.from(runT.values()).some((q) => q.shot);
    const start2 = shot ? b2! : b2 && Math.hypot(at.x - b2.x, at.y - b2.y) <= 6 ? { x: at.x + 9, y: at.y } : at;
    runT.set(e.pointerId, { start3: at, start2, shot });
    send("pointerdown", e, start2);
    try { container.setPointerCapture(e.pointerId); } catch { /* fine */ }
  };
  /** One of them moved or lifted. False: not one of ours. */
  const runMove = (e: PointerEvent, type: string): boolean => {
    let q = runT.get(e.pointerId);
    if (!q && type === "pointermove" && onRunNow() && e.buttons) { runDown(e); return true; } // (already down in the build-up: he is yours now)
    if (!q) return false;
    const to = q.shot ? carryPull(e, q) : { x: q.start2.x + e.clientX - q.start3.x, y: q.start2.y + e.clientY - q.start3.y };
    if (type !== "pointermove") runT.delete(e.pointerId);
    if (to || type !== "pointermove") send(type, e, to ?? q.start2);
    return true;
  };
  const onDown = (e: PointerEvent) => {
    if (!visible || (pinch.on && !onRunNow())) return;
    // PC: the left button only (a mouse drag on open grass turns/tilts the camera, as a finger does)
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // One finger at a time — but a touch that never ended here (its "up" went
    // elsewhere) must never lock the pitch: the same pointer pressing again, or
    // a touch silent for a second, starts afresh. (The bug behind "stuck on
    // round 2", 9 Oct 2026: the 2D canvas took the first touch's capture, its
    // "up" never came back here, and every later press was ignored.)
    if (onRunNow()) { runDown(e); return; }
    if (touch.id !== -1 && touch.id !== e.pointerId && performance.now() - touch.last < 1000) return;
    const g = groundAt(e.clientX, e.clientY);
    const at = g && to2dClient(g);
    if (!g || !at) return;
    e.preventDefault();
    try { container.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const f = lastFrame;
    touch.id = e.pointerId; touch.ev0 = e; touch.start3 = { x: e.clientX, y: e.clientY }; touch.start2 = at; touch.g0 = g;
    // a team-mate first (as the 2D game does: he takes priority over the ball)
    // Live chances: a press right on the spot you meet the pass is the aim, never a team-mate.
    const onLiveSpot = !!f?.grabAt && f.phase === "aim" && (() => {
      const r = container.getBoundingClientRect(), v = tmpV.set(f.grabAt.x - CX, 0, f.grabAt.y).project(camera);
      return Math.hypot(e.clientX - (r.left + (v.x + 1) / 2 * r.width), e.clientY - (r.top + (1 - v.y) / 2 * r.height)) <= BALL_GRAB.px;
    })();
    const mate = (f?.phase === "aim" || (f?.phase === "tdDribble" && !f.run?.carry)) && !onLiveSpot ? mateOnGlass(e.clientX, e.clientY) : null;
    const m2 = mate && to2dClient(mate);
    touch.mate = !!m2;
    if (m2 && mate) {
      touch.shot = false; touch.start2 = m2; touch.g0 = mate;
      touch.last = performance.now();
      send("pointerdown", e, m2);
      try { container.setPointerCapture(e.pointerId); } catch { /* fine */ }
      return;
    }
    // A press on or near the ball AS SEEN (its 3D picture, lifted off the grass
    // and drawn big) grabs the ball: the 2D game is pressed exactly on its own
    // ball, so the aim starts as surely as a press on the 2D ball does.
    // The grab zone is bounded on the GLASS round the ball as seen (match2dCam.ts grabsBall): a fingertip
    // always grabs; a little further only if the press is also in the 2D game's own zone (CanvasMatch.tsx
    // BALL_GRAB_FRACTION) or within 3.2 m on the grass. Those used to grab on their own, as circles on the
    // GRASS, which a turned camera centred on the ball blew up to most of the screen (measured: ~170 px
    // radius on a 362 px view): "it's just dragging back from anywhere on the screen".
    const b3 = ballOnGlass();
    const b2d = f?.ball ? to2dClient(f.ball) : null;
    const in2dGrab = !!b2d && !!f && Math.hypot(at.x - b2d.x, at.y - b2d.y) <= 0.2 * f.cam.H;
    const glass = b3 ? Math.hypot(e.clientX - b3.x, e.clientY - b3.y) : Infinity;
    touch.shot = !!f?.ball && f.phase === "aim" && grabsBall(glass, in2dGrab || false, Math.hypot(g.x - f.ball.x, g.y - f.ball.y));
    if (touch.shot && f?.ball) {
      const b2 = to2dClient(f.ball);
      if (b2) { touch.start2 = b2; touch.g0 = { x: f.ball.x, y: f.ball.y }; }
    }
    // Live chances: the aim is grabbed at the spot you meet the pass (f.grabAt), not
    // where the rolling ball is drawn. Off (no grabAt): nothing changes.
    if (f?.grabAt && f.phase === "aim") {
      const ga = f.grabAt, a2 = to2dClient(ga);
      const r = container.getBoundingClientRect();
      const v = tmpV.set(ga.x - CX, 0, ga.y).project(camera);
      const onGlass = { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
      const in2d = !!a2 && Math.hypot(at.x - a2.x, at.y - a2.y) <= 0.2 * f.cam.H;
      touch.shot = !!a2 && grabsBall(Math.hypot(e.clientX - onGlass.x, e.clientY - onGlass.y), in2d, Math.hypot(g.x - ga.x, g.y - ga.y));
      if (touch.shot && a2) { touch.start2 = a2; touch.g0 = { x: ga.x, y: ga.y }; }
    }
    touch.last = performance.now();
    // THE CAMERA SWIPE: a press on open grass while aiming is held back from the 2D game until it shows
    // what it is. Sideways first → it turns the camera and NEVER reaches the 2D game (no kick, no order);
    // anything else (a tap, a drag up or down) is handed over from its start exactly as before.
    touch.orbit = false; touch.tilt = false;
    touch.pend = !touch.shot && f?.phase === "aim";
    // a second quick tap on open grass: back to the default camera (nothing reaches the 2D game)
    touch.dbl = touch.pend && performance.now() - touch.tapAt < 320 && Math.hypot(e.clientX - touch.tapX, e.clientY - touch.tapY) < 40;
    if (touch.pend) return;
    send("pointerdown", e, touch.start2);
    // The 2D canvas captures the pointer on its own pointerdown, which would
    // send the rest of this touch to it at the raw finger spot (not the
    // matching grass) and never back here. Take the capture back.
    try { container.setPointerCapture(e.pointerId); } catch { /* fine */ }
  };
  /** Running with it, a press this near the ball (CSS px) is a kick; anywhere else steers. */
  const CARRY_GRAB = 40;
  const moveTarget = (e: PointerEvent) => {
    // above the horizon there is no grass under the finger: the aim keeps the way it points (gameCam.ts)
    const g = grassToward((X, Y) => groundAt(X, Y), { X: touch.start3.x, Y: touch.start3.y }, e.clientX, e.clientY);
    // a team-mate picked: a tap stays on him (a lay-off); a drag sends him to the grass under the finger (a run)
    if (touch.mate && Math.hypot(e.clientX - touch.start3.x, e.clientY - touch.start3.y) < 14) return touch.start2;
    if (!touch.shot) return g ? to2dClient(g) : null;
    const len = Math.hypot(e.clientX - touch.start3.x, e.clientY - touch.start3.y);
    const a = to2dClient(touch.g0), b = g ? to2dClient(g) : null;
    if (!a || !b) return null;
    const dx = b.x - a.x, dy = b.y - a.y, dl = Math.hypot(dx, dy);
    if (dl < 1e-6) return touch.start2;
    return { x: touch.start2.x + (dx / dl) * len, y: touch.start2.y + (dy / dl) * len };
  };
  /** Pulling the ball back while you run with it: the grass the finger's travel covers from where the ball is NOW, laid off as the 2D reads it. */
  const carryPull = (e: PointerEvent, touch: { start3: { x: number; y: number }; start2: { x: number; y: number } }) => {
    const b = lastFrame?.ball; if (!b) return null;
    const r = container.getBoundingClientRect(), v = tmpV.set(b.x - CX, 0, b.y).project(camera);
    const X = r.left + (v.x + 1) / 2 * r.width, Y = r.top + (1 - v.y) / 2 * r.height, dx = e.clientX - touch.start3.x, dy = e.clientY - touch.start3.y;
    const g0 = grassToward((x, y) => groundAt(x, y), { X, Y }, X + dx, Y + dy);
    // (a bigger pitch: the pull the match needs for the ball to go to the spot of the goal it points at in the picture)
    const w = pitchK !== 1 && g0 && ownBall ? aimFromBig(ownBall, { x: b.x - g0.x, y: b.y - g0.y }, pitchK) : null, from = w ? toBig(ownBall!, pitchK) : b, g = w ? toBig({ x: ownBall!.x - w.x, y: ownBall!.y - w.y }, pitchK) : g0, p = to2dClient(from), q = g && to2dClient(g);
    if (!p || !q) return null;
    const l = Math.hypot(q.x - p.x, q.y - p.y), k = Math.hypot(dx, dy);
    return l < 1e-6 ? touch.start2 : { x: touch.start2.x + ((q.x - p.x) / l) * k, y: touch.start2.y + ((q.y - p.y) / l) * k };
  };
  /** A dribble run takes the thumb's own travel, as the 2D glass does: a flick is the same flick from any camera. */
  const thumbTarget = (e: PointerEvent) => (lastFrame?.phase === "tdDribble"
    ? { x: touch.start2.x + e.clientX - touch.start3.x, y: touch.start2.y + e.clientY - touch.start3.y } : moveTarget(e));
  /**
   * A held-back press on the grass handed to the 2D game late (it was neither a turn nor a tilt).
   * The 2D canvas takes the pointer's capture on its own pointerdown when the press lands in its
   * grab zone (the ball's, or a team-mate's), so the rest of this touch went to it at the raw finger
   * spot and its "up" never came back here: this view kept that finger as still down, and every
   * later one-finger touch became a "pinch" (Harry, 14 Oct 2026: "cant drag the ball back anymore
   * and zoom/swipes mixed up"). Take the capture back, as onDown does.
   */
  const handOver = (e: PointerEvent) => {
    if (touch.ev0) send("pointerdown", touch.ev0, touch.start2);
    try { container.setPointerCapture(e.pointerId); } catch { /* fine */ }
  };
  const onMove = (e: PointerEvent) => {
    if (runMove(e, "pointermove")) return; // (a thumb already down in the build-up runs him from here, once the ball is his)
    if (e.pointerId !== touch.id) return;
    touch.last = performance.now();
    const dx = e.clientX - touch.start3.x, dy = e.clientY - touch.start3.y;
    if (touch.pend) {
      if (Math.hypot(dx, dy) < ORBIT.startPx) return;
      touch.pend = false; touch.dbl = false;
      if (camLock.on) handOver(e); else
      if (Math.abs(dx) > Math.abs(dy) * ORBIT.sideways) { touch.orbit = true; orbit.drag = true; orbit.d0 = orbit.target; }
      else if (Math.abs(dy) > Math.abs(dx) * TILT.upright) { touch.tilt = true; orbit.tiltDrag = true; orbit.t0 = orbit.tiltTarget; }
      else handOver(e);
    }
    if (touch.orbit) {
      const w = container.getBoundingClientRect().width || 1;
      orbit.target = limitOrbit(orbit.d0 - (dx / w) * ORBIT.degPerWidth, orbit.kind); // a corner: an eased stop at ±60°
      return;
    }
    if (touch.tilt) {
      const h = container.getBoundingClientRect().height || 1;
      orbit.tiltTarget = clampTilt(orbit.t0 + (dy / h) * TILT.degPerHeight); // finger down → higher, up → lower
      return;
    }
    const at = thumbTarget(e);
    if (at) send("pointermove", e, at);
  };
  const onUp = (e: PointerEvent) => {
    if (runMove(e, e.type === "pointercancel" ? "pointercancel" : "pointerup")) return;
    if (e.pointerId !== touch.id) return;
    // a camera swipe ends here: nothing was ever sent to the 2D game
    if (touch.orbit || touch.tilt) { touch.orbit = false; touch.tilt = false; orbit.drag = false; orbit.tiltDrag = false; touch.id = -1; return; }
    // a double tap: the default camera again (and unlocked angle 0 if locked: the lock keeps the default)
    if (touch.pend && touch.dbl) {
      touch.pend = false; touch.dbl = false; touch.id = -1; touch.tapAt = 0;
      orbit.target = orbit.tiltTarget = 0;
      if (camLock.on) { camLock.deg = camLock.tilt = 0; saveLock(); }
      return;
    }
    if (touch.pend) { touch.tapAt = performance.now(); touch.tapX = e.clientX; touch.tapY = e.clientY; }
    // a held-back tap on the grass: handed over now, down and up at its start (as before)
    if (touch.pend && touch.ev0) { touch.pend = false; send("pointerdown", touch.ev0, touch.start2); }
    const at = thumbTarget(e) ?? touch.start2;
    touch.id = -1;
    send(e.type === "pointercancel" ? "pointercancel" : "pointerup", e, at);
  };
  // PINCH ZOOM (Harry, 12 Oct 2026). Two fingers down = zoom only. The second finger landing ends any
  // one-finger touch first by taking it back to where it started and lifting it there: a zero-length
  // drag, which the 2D game ignores (no kick; a team-mate pressed first gets his tap, an order).
  const pinch = { pts: new Map<number, { x: number; y: number }>(), d0: 0, z0: 0, on: false };
  /** dev/test: the smallest gap (m) between your body and the nearest of theirs as drawn, each limb taken as a round bar on its own bones; under 0 they are in each other. Only worked out when asked for. */
  const LIMBS: [string, string, number][] = [["Hips", "neck", 0.17], ["neck", "Head", 0.12], ...(["Left", "Right"] as const).flatMap((s): [string, string, number][] => [[`${s}Arm`, `${s}ForeArm`, 0.055], [`${s}ForeArm`, `${s}Hand`, 0.05], [`${s}UpLeg`, `${s}Leg`, 0.085], [`${s}Leg`, `${s}Foot`, 0.06], [`${s}Foot`, `${s}ToeBase`, 0.05]])];
  const limbGap = (): { gap: number; you: string; him: string } | null => {
    const y = bodies.get("you"); if (!y || !lastFrame) return null;
    const bars = (b: { p: Person3D }) => { b.p.root.updateMatrixWorld(true); const k = b.p.root.scale.y || 1; return LIMBS.flatMap(([m, n, r]) => { const a = b.p.bones[m], c = b.p.bones[n]; return a && c ? [{ n: m, a: a.getWorldPosition(new THREE.Vector3()), b: c.getWorldPosition(new THREE.Vector3()), r: r * k }] : []; }); };
    const mine = bars(y), pt = new THREE.Vector3(), q = new THREE.Vector3(), line = new THREE.Line3(); let best = { gap: 9, you: "", him: "" };
    for (const f of lastFrame.figures) {
      const b = f.team === "them" ? bodies.get(f.sid) : undefined; if (!b || Math.hypot(b.x - y.x, b.y - y.y) > 2.5) continue;
      for (const h of bars(b)) for (const m of mine) for (let i = 0; i <= 8; i++) { pt.lerpVectors(m.a, m.b, i / 8); line.set(h.a, h.b).closestPointToPoint(pt, true, q); const g = pt.distanceTo(q) - m.r - h.r; if (g < best.gap) best = { gap: g, you: m.n, him: h.n }; }
    }
    return best;
  };
  /** Dev/test: how a man is drawn just now (his bones' own turns, where his ankles, hands and hips are) and where the ball is, in metres. */
  const poseNow = (sid = "you") => {
    const b = bodies.get(sid); if (!b) return null;
    const turns: Record<string, number[]> = {}, at: Record<string, number[]> = {};
    b.p.root.updateMatrixWorld(true);
    for (const [n, o] of Object.entries(b.p.bones)) if (o) turns[n] = o.quaternion.toArray() as number[];
    for (const n of ["Hips", "Head", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase", "LeftHand", "RightHand", "LeftArm", "RightArm"]) if (b.p.bones[n]) at[n] = b.p.bones[n].getWorldPosition(new THREE.Vector3()).toArray();
    const r = b.p.root;
    return { state: b.state, turns, at, hips: b.p.bones.Hips.position.toArray(), root: [r.position.x, r.position.y, r.position.z, 2 * Math.atan2(r.quaternion.y, r.quaternion.w), r.scale.x], ball: ball.position.toArray(), toon: b.p.toonHead, clip: b.windup ?? b.kickStyle?.clip ?? null, t: b.p.actions[b.state.replace(/^\w+:/, "")]?.time ?? null, contact: info(b.windup ?? b.kickStyle?.clip ?? "")?.contact ?? null, kickIn: lastFrame?.figures.find((g) => g.sid === sid)?.kickIn ?? null };
  };
  /** Dev/test: every man just now: his loop, how fast it runs, his pace, and how far apart his feet are along the grass (m, at his drawn size), how far over he leans (degrees), and for you and the men by you every joint (m). */
  const gaitsNow = () => Array.from(bodies, ([sid, b]) => {
    const l = b.p.bones.LeftFoot, r = b.p.bones.RightFoot; if (!b.p.root.visible || !l || !r) return null;
    b.p.root.updateMatrixWorld(true); const p = l.getWorldPosition(new THREE.Vector3()), q = r.getWorldPosition(new THREE.Vector3());
    const you = bodies.get("you"), at = (n: string) => b.p.bones[n]!.getWorldPosition(new THREE.Vector3()), up = at("neck").sub(at("Hips")).normalize(), lean = (Math.acos(Math.min(1, up.y)) * 180) / Math.PI;
    const joints = (o: Body) => Object.fromEntries(["Hips", "neck", "Head", "LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand", "LeftUpLeg", "LeftLeg", "LeftFoot", "RightUpLeg", "RightLeg", "RightFoot"].filter((n) => o.p.bones[n]).map((n) => [n, o.p.bones[n]!.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3))]));
    return { sid, state: b.state, ts: +(b.p.actions[b.state.replace("once:", "")]?.timeScale ?? 0).toFixed(2), sp: +Math.hypot(b.vx, b.vy).toFixed(1), apart: +Math.hypot(p.x - q.x, p.z - q.z).toFixed(2), x: +b.x.toFixed(1), y: +b.y.toFixed(1), lean: +lean.toFixed(0), j: you && Math.hypot(b.x - you.x, b.y - you.y) < 2.2 ? joints(b) : undefined };
  }).filter(Boolean);
  // dev/test: what the touch handling holds right now (scripts/star-sandbox/switch3d.mjs)
  (window as unknown as { __cam3dInput?: () => unknown }).__cam3dInput = () => ({ limbs: limbGap, pose: poseNow, gaits: gaitsNow, visible, orbit: orbit.target, tilt: orbit.tiltTarget, zoom: camZoom(), pinchOn: pinch.on, pinchPts: pinch.pts.size, touchId: touch.id, pend: touch.pend, shot: touch.shot, mate: touch.mate, phase: lastFrame?.phase ?? null, grabAt: lastFrame?.grabAt ?? null, ball: ballOnGlass() });
  const pinchDist = () => { const a = Array.from(pinch.pts.values()); return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
  const onPinchDown = (e: PointerEvent) => {
    if (!visible || e.pointerType !== "touch" || lastFrame?.run?.carry) return;
    pinch.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.pts.size < 2) return;
    if (!pinch.on && touch.id !== -1 && (touch.pend || touch.orbit || touch.tilt)) { touch.pend = false; touch.orbit = false; touch.tilt = false; orbit.drag = false; orbit.tiltDrag = false; touch.id = -1; }
    if (!pinch.on && touch.id !== -1 && touch.ev0) {
      send("pointermove", touch.ev0, touch.start2);
      send("pointerup", touch.ev0, touch.start2);
      touch.id = -1;
    }
    pinch.on = true; pinch.d0 = Math.max(1, pinchDist()); pinch.z0 = camZoom();
    try { container.setPointerCapture(e.pointerId); } catch { /* fine */ }
    e.stopImmediatePropagation(); e.preventDefault();
  };
  const onPinchMove = (e: PointerEvent) => {
    if (!pinch.pts.has(e.pointerId) || onRunNow()) return;
    pinch.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!pinch.on) return;
    // fingers apart = in (closer), together = out; a doubling of the gap is a full step of 1
    if (pinch.pts.size >= 2 && !camLock.on) setCamZoom(pinch.z0 - Math.log2(Math.max(1, pinchDist()) / pinch.d0)); // a locked camera: no zoom either
    e.stopImmediatePropagation();
  };
  const onPinchUp = (e: PointerEvent) => {
    if (!pinch.pts.delete(e.pointerId)) return;
    if (!pinch.on) return;
    if (pinch.pts.size === 0) pinch.on = false;
    e.stopImmediatePropagation();
  };
  /** Forget the one-finger touch (a camera swipe, a held press, a hand-over) without sending anything. */
  const endTouch = () => { touch.id = -1; touch.pend = false; touch.orbit = false; touch.tilt = false; touch.dbl = false; touch.shot = false; touch.mate = false; orbit.drag = false; orbit.tiltDrag = false; };
  /**
   * A finger lifted ANYWHERE (on this view, on the 2D canvas under it, on the stats bar, or while
   * the 3D is hidden) is no longer down. Checked once the lift has been handled where it landed, so
   * this view's own handlers always run first; a finger they never heard lift is dropped here. So a
   * lost "up" can never leave a stuck finger behind (a one-finger "pinch", or a pitch that ignores
   * every press). Real events only: the 2D game is sent copies of this view's own.
   */
  const onAnyUp = (e: PointerEvent) => {
    if (!e.isTrusted) return;
    const id = e.pointerId;
    setTimeout(() => {
      pinch.pts.delete(id); runT.delete(id);
      if (pinch.pts.size === 0) pinch.on = false;
      if (touch.id === id) endTouch();
    }, 0);
  };
  // THE WHEEL (Harry, 13 Oct 2026 playtest: every wheel is zoom). A mouse wheel, a precision wheel, a
  // two-finger trackpad scroll and a trackpad pinch (ctrlKey) all ZOOM, and nothing else: the camera is
  // turned and tilted on PC by click-and-drag on open grass (onDown/onMove, as a finger on a phone).
  // A locked camera ignores it.
  const onWheel = (e: WheelEvent) => {
    if (!visible) return;
    e.preventDefault();
    if (camLock.on) return;
    const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY; // lines / pages → pixels
    if (!px) return;
    setCamZoom(camZoom() + Math.sign(px) * Math.min(0.25, Math.abs(px) / 400));
  };
  // the floating camera button (THE CAMERA LOCK above): top-left of the pitch, clear of the ball, the commentary and the speed readout
  let camBtn: HTMLButtonElement | null = null;
  if (o.canvas2d) {
    camBtn = document.createElement("button");
    camBtn.type = "button";
    camBtn.setAttribute("data-cam-lock", "");
    Object.assign(camBtn.style, { position: "absolute", left: "10px", top: "10px", width: "40px", height: "40px", borderRadius: "999px", border: "1px solid rgba(255,255,255,0.35)", display: "flex", alignItems: "center", justifyContent: "center", padding: "0", zIndex: "5", pointerEvents: "auto", cursor: "pointer", backdropFilter: "blur(4px)", touchAction: "manipulation" });
    const paint = () => {
      if (!camBtn) return;
      camBtn.style.background = camLock.on ? "rgba(250,204,21,0.92)" : "rgba(15,23,42,0.55)";
      const ink = camLock.on ? "#422006" : "#ffffff";
      camBtn.setAttribute("aria-label", camLock.on ? "Camera locked: tap to unlock" : "Camera free: tap to lock this angle");
      camBtn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="13" height="10" rx="2"/><path d="M15 10.5l5-3v9l-5-3z"/>${camLock.on
        ? `<rect x="5" y="10.5" width="6" height="4.5" rx="0.8" fill="${ink}" stroke="none"/><path d="M6.3 10.5V9.4a1.7 1.7 0 0 1 3.4 0v1.1" stroke-width="1.5"/>`
        : `<circle cx="8.5" cy="12" r="1.6" fill="#ef4444" stroke="none"/>`}</svg>`;
    };
    paint();
    const stop = (e: Event) => e.stopPropagation();
    camBtn.addEventListener("pointerdown", stop);
    camBtn.addEventListener("pointerup", stop);
    camBtn.addEventListener("pointermove", stop);
    camBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      camLock.on = !camLock.on;
      camLock.deg = camLock.on ? orbit.target : 0; camLock.tilt = camLock.on ? orbit.tiltTarget : 0;
      saveLock(); paint();
    });
    container.appendChild(camBtn);
  }
  if (o.canvas2d) {
    container.style.pointerEvents = "auto";
    container.style.touchAction = "none";
    // the pinch first, so a second finger never reaches the aim
    container.addEventListener("pointerdown", onPinchDown);
    container.addEventListener("pointermove", onPinchMove);
    container.addEventListener("pointerup", onPinchUp);
    container.addEventListener("pointercancel", onPinchUp);
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("pointerdown", onDown);
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerup", onUp);
    container.addEventListener("pointercancel", onUp);
    window.addEventListener("pointerup", onAnyUp, true);
    window.addEventListener("pointercancel", onAnyUp, true);
  }

  const leanQ = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3();
  /** Lean every man back from the camera (feet planted), for the picture only: shadows are drawn from them standing. */
  const leanAll = () => {
    axis.crossVectors(down3, Y).normalize();
    for (const b of list) {
      if (!b.p.root.visible) continue;
      yawQ.setFromAxisAngle(Y, b.yaw);
      leanQ.setFromAxisAngle(axis, lean);
      b.p.root.quaternion.copy(leanQ.multiply(yawQ));
    }
  };
  const standAll = () => { for (const b of list) b.p.root.rotation.set(0, b.yaw, 0); };

  // ── the arrow on the glass ──
  const toScreen = (x: number, y: number, W: number, H: number) => {
    tmpV.set(x - CX, 0, y).project(camera);
    return { X: (tmpV.x + 1) / 2 * W, Y: (1 - tmpV.y) / 2 * H };
  };
  // Mini Soccer Star aim extras: the power as a number at the arrow's tip, and a dotted fan round the aim
  let mssHudG: SVGGElement | null = null;
  const mssAimHud = (f: EngineFrame, W: number, H: number, U: number) => {
    const a = f.aim; if (!a) return;
    if (!mssHudG) {
      mssHudG = document.createElementNS(NS, "g") as SVGGElement;
      mssHudG.innerHTML = '<line data-l1 stroke="#fde047" stroke-width="2.2" stroke-dasharray="3 6" stroke-linecap="round"/><line data-l2 stroke="#fde047" stroke-width="2.2" stroke-dasharray="3 6" stroke-linecap="round"/><text data-pct text-anchor="middle" font-weight="900" fill="#fef9c3" stroke="#78350f" stroke-width="3" paint-order="stroke" font-family="Impact, Arial Black, system-ui, sans-serif"></text>';
      svg.appendChild(mssHudG);
    }
    mssHudG.style.display = "";
    const tip = inFront(a.from, a.to), p0 = toScreen(a.from.x, a.from.y, W, H), p1 = toScreen(tip.x, tip.y, W, H);
    const ang = Math.atan2(p1.Y - p0.Y, p1.X - p0.X), len = Math.hypot(p1.X - p0.X, p1.Y - p0.Y) || 1;
    const reach = len * 1.6, spread = 0.26 + 0.18 * (1 - Math.min(1, a.power));
    const l1 = mssHudG.querySelector("[data-l1]") as SVGLineElement, l2 = mssHudG.querySelector("[data-l2]") as SVGLineElement, t = mssHudG.querySelector("[data-pct]") as SVGTextElement;
    for (const [el, sg] of [[l1, -1], [l2, 1]] as const) {
      el.setAttribute("x1", `${p0.X}`); el.setAttribute("y1", `${p0.Y}`);
      el.setAttribute("x2", `${p0.X + Math.cos(ang + sg * spread) * reach}`); el.setAttribute("y2", `${p0.Y + Math.sin(ang + sg * spread) * reach}`);
    }
    t.setAttribute("x", `${p1.X + Math.cos(ang) * U * 0.07}`); t.setAttribute("y", `${p1.Y + Math.sin(ang) * U * 0.07}`);
    t.setAttribute("font-size", `${Math.max(16, U * 0.058)}`);
    t.textContent = `${Math.round(a.power * 100)}%`;
  };
  /** `to`, brought back along the line from `from` until it is clear in front of the lens (an aim towards a near camera). */
  const inFront = (from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number } => {
    const depth = (p: { x: number; y: number }) => -tmpV.set(p.x - CX, 0, p.y).applyMatrix4(camera.matrixWorldInverse).z;
    const m = 1.5, d0 = depth(from), d1 = depth(to);
    if (d1 >= m || d0 <= m) return to;
    const u = (d0 - m) / (d0 - d1);
    return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u };
  };
  const drawArrow = (f: EngineFrame) => {
    const a = f.aim;
    if (!a || f.phase === "contact") { svg.style.display = "none"; return; }
    svg.style.display = "";
    // its thickness follows the 2D canvas's width, its place the 3D picture's own box (wider on a big screen)
    const U = f.cam.W, W = size.w || U, H = size.h || f.cam.H;
    if (mssFlags().aimHud) mssAimHud(f, W, H, U);
    else if (mssHudG) mssHudG.style.display = "none";
    const tip = inFront(a.from, a.to);
    const p0 = toScreen(a.from.x, a.from.y, W, H), p1 = toScreen(tip.x, tip.y, W, H);
    // on the run the ball is drawn off his boot, a little off the match's spot for it as the pull starts: the arrow comes out of the ball you see
    if (f.run?.carry && ball.visible) { tmpV.copy(ball.position).project(camera); p0.X = (tmpV.x + 1) / 2 * W; p0.Y = (1 - tmpV.y) / 2 * H; }
    const ang = Math.atan2(p1.Y - p0.Y, p1.X - p0.X);
    const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const len = Math.hypot(p1.X - p0.X, p1.Y - p0.Y) || 1;
    // the 2D arrow's own proportions (CanvasMatch drawAimArrow), in CSS px
    const headLen = Math.max(U * 0.02, Math.min(len * 0.45, U * 0.045));
    const headHalf = U * 0.022, shaftW = U * 0.014;
    const bx = p1.X - ux * headLen, by = p1.Y - uy * headLen;
    gradEl.setAttribute("x1", `${p0.X}`); gradEl.setAttribute("y1", `${p0.Y}`); gradEl.setAttribute("x2", `${p1.X}`); gradEl.setAttribute("y2", `${p1.Y}`);
    shaftEl.setAttribute("x1", `${p0.X}`); shaftEl.setAttribute("y1", `${p0.Y}`); shaftEl.setAttribute("x2", `${bx}`); shaftEl.setAttribute("y2", `${by}`);
    shaftEl.setAttribute("stroke-width", `${shaftW}`);
    headEl.setAttribute("points", `${p1.X},${p1.Y} ${bx + nx * headHalf},${by + ny * headHalf} ${bx - nx * headHalf},${by - ny * headHalf}`);
    headEl.setAttribute("stroke-width", `${Math.max(1, U * 0.004)}`);
  };

  // ── a team-mate off the screen: a small arrow on its edge, pointing at him (gameCam.ts edgeMark) ──
  // Quiet on purpose: only while you are choosing, the likeliest three, in your shirt's colour.
  const edgeSvg = document.createElementNS(NS, "svg") as SVGSVGElement;
  edgeSvg.setAttribute("width", "100%"); edgeSvg.setAttribute("height", "100%"); edgeSvg.setAttribute("data-edge-arrows", "");
  Object.assign(edgeSvg.style, { position: "absolute", inset: "0", pointerEvents: "none", opacity: "0", transition: "opacity 0.25s" });
  const edgeEls: SVGPathElement[] = [];
  for (let i = 0; i < EDGE_MAX; i++) {
    const p = document.createElementNS(NS, "path") as SVGPathElement;
    p.setAttribute("d", "M8 0 L-5 -7.5 L-2 0 L-5 7.5 Z");
    p.setAttribute("stroke", "rgba(8,15,28,0.75)"); p.setAttribute("stroke-width", "1.6"); p.setAttribute("stroke-linejoin", "round");
    p.style.display = "none";
    edgeSvg.appendChild(p); edgeEls.push(p);
  }
  if (gameCam) container.appendChild(edgeSvg);
  /** A run is coming (dribblePitch.ts runIsComing): its stadium, and what the run itself draws, a little at a time. */
  const runAhead = () => {
    runSoon = true;
    if (!h || gone) return;
    const look = h, first = !running;
    readyRun();
    void (ownGround ? Promise.resolve() : look.growAhead(runPitch())).then(() => { if (first && h === look && !gone) return look.compile(scene, camera); }).catch((e) => console.error("the bigger pitch could not be built ahead", e));
  };
  /** The feel of the run (runLook.ts): made when a run is coming, or as the first one starts. */
  let running: ReturnType<typeof runLook> | null = null;
  const readyRun = () => { if (gameCam && !gone) running ??= runLook(THREE, root, container, calm); };
  /** Is a ball in the air off the picture? (Its spot on the grass can be on it while the ball itself is not, and the other way round.) */
  const airOff = (b: { x: number; y: number; z: number }) => { const q = toGlass(camNow!, size.w, size.h - topBar, b); return !(q.depth > 1 && q.X > 0 && q.X < size.w && q.Y > 0 && q.Y < size.h - topBar); };
  const drawEdges = (f: EngineFrame) => {
    const air = f.phase === "aim" && f.air && f.air.t >= 0 ? f.air : null; // a cross to you: one arrow, for the ball while it is off the picture
    const eyes = mssEye.on && f.air?.eyes && f.air.at ? f.air : null; // from your own eyes the ball is drawn on its own clock; before it is struck no arrows
    const seen = eyes && air ? eyeBall({ t: eyes.t, D: eyes.D, spot: eyes.spot, from: eyes.from, at: eyes.at!, feel: eyes.feel }) : f.ball;
    const aim = f.phase === "aim" && (air || !f.leadIn) && !(eyes && !air) && f.kind !== "penalty", run = !!f.run && f.phase === "tdDribble";
    const at = !gameCam || !camNow ? null : air ? air.spot : aim ? f.grabAt ?? f.ball : run ? f.figures.find((q) => q.sid === "you") ?? null : null;
    edgeSvg.style.opacity = at ? "0.85" : "0";
    if (!at || !camNow) return;
    let n = 0;
    for (const m of air ? (seen && airOff(seen) ? [{ sid: "ball", x: seen.x, y: seen.y }] : []) : run && !f.run!.carry ? closingMen(at, f.figures) : passMen({ kind: f.kind, ball: { x: at.x, y: at.y }, men: f.figures })) {
      if (n >= EDGE_MAX) break;
      if (!air && Math.hypot(m.x - at.x, m.y - at.y) > EDGE_FAR) continue;
      const g = edgeMark(camNow, size.w, size.h - topBar, m);
      if (!g) continue;
      const el = edgeEls[n++];
      el.style.display = "";
      el.setAttribute("transform", `translate(${g.X.toFixed(1)} ${(g.Y + topBar).toFixed(1)}) rotate(${((g.ang * 180) / Math.PI).toFixed(1)})`);
      const shirt = f.figures.find((q) => q.sid === m.sid)?.shirt ?? "#ffffff";
      if (el.getAttribute("fill") !== shirt) {
        el.setAttribute("fill", shirt);
        // a dark shirt's arrow is lost on dark grass: a white edge
        const v = parseInt(shirt.slice(1, 7), 16), lum = 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255);
        el.setAttribute("stroke", lum < 120 ? "rgba(255,255,255,0.9)" : "rgba(8,15,28,0.75)");
      }
    }
    for (; n < edgeEls.length; n++) edgeEls[n].style.display = "none";
  };

  let lastT: number | null = null;
  let frameNo = 0;
  /**
   * A NEW CHANCE IS A CUT (Harry, 17 Dec 2026: "players shouldn't teleport or 'fast glitch/travel' from one
   * spot to the next just to meet where the generator says they should be"). The 2D re-places every man
   * when it serves the next chance (the same "def1", "run0", "you" a few metres or a whole pitch away).
   * Followed, a move under FOLLOW.snapM was drawn as a 12 m/s glide over the chance's first frames, and a
   * keeper still in last chance's dive was put there in one frame. Now the first frame after a result
   * (or the full-time screen) starts every man on his new mark, standing, as the camera cuts to it.
   */
  let prevPhase: string | null = null;
  /** From your own eyes: men drawn a little to the side (m), see eyeClear; and the men you see as you hit it (a corner: those are the ones who go up with you). */
  const eyeSeen = new Set<string>();
  const eyeSide = new Map<string, { x: number; y: number }>();
  let chanceCut = false;
  /** Seconds since this chance's first picture. */
  let opened = 0; const OPENS_S = 0.1;
  /** You before the kick: the ball you stand to (the strike screen's frames carry no ball). */
  let takerBall: { x: number; y: number } | null = null;
  /** You after the strike: where you are drawn against the 2D's spot for you, and the steps out of the kick. */
  let youOff: { x: number; y: number; yaw: number; out: OutStep } | null = null;
  let you2d: { x: number; y: number } | null = null;
  /** You lost the ball at a run: who took it, where you are, the pace you stumble on with, and what it settles to. */
  let lost: { sid: string; man: { x: number; y: number }; t: number; x: number; y: number; vx: number; vy: number; px: number; py: number } | null = null;
  let wasPhase = "";
  /** Your dribble: how far into a stride since the touch, and how much of the ball is drawn there. */
  const carry = { u: 0, w: 0, x: 0, z: 0 };
  /** On the run: how far you are drawn off the match's spot for you, and how much of it a man this far from you (m) goes with. */
  let onRun = false;
  const glide = { on: false, x: 0, y: 0, vx: 0, vy: 0, ox: 0, oy: 0, ovx: 0, ovy: 0 }, GLIDE = 7;
  /** You, from the pass into the run: the match stops you dead on the spot of the chance and starts you again from another. Drawn, you glide from the one to the other and never stop or jump. */
  const glideTo = (at: { x: number; y: number }, dt: number): { x: number; y: number } => {
    const g = glide;
    if (!g.on || !(dt > 0)) { Object.assign(g, { on: true, x: at.x, y: at.y, vx: 0, vy: 0, ox: 0, oy: 0, ovx: 0, ovy: 0 }); return at; }
    let vx = (at.x - g.x) / dt, vy = (at.y - g.y) / dt;
    const jx = at.x - g.x - g.vx * dt, jy = at.y - g.y - g.vy * dt, j = Math.hypot(jx, jy);
    if (j > 3) { g.ox = g.oy = g.ovx = g.ovy = 0; vx = vy = 0; }
    else if (j > 0.25) { g.ox -= jx; g.oy -= jy; vx = g.vx; vy = g.vy; } // his spot jumped
    else if (Math.hypot(vx - g.vx, vy - g.vy) > 1.5) { g.ovx += g.vx - vx; g.ovy += g.vy - vy; } // stopped or started in one picture
    const ax = -2 * GLIDE * g.ovx - GLIDE * GLIDE * g.ox, ay = -2 * GLIDE * g.ovy - GLIDE * GLIDE * g.oy;
    g.ovx += ax * dt; g.ovy += ay * dt; g.ox += g.ovx * dt; g.oy += g.ovy * dt;
    g.x = at.x; g.y = at.y; g.vx = vx; g.vy = vy;
    return { x: at.x + g.ox, y: at.y + g.oy };
  };
  const besides: { x: number; y: number; you: { x: number; y: number } | null; room: number; after: boolean } = { x: 0, y: 0, you: null, room: 0, after: false };
  const withYou = (d: number) => { const u = Math.max(0, Math.min(1, 1 - (d - 1.8) / 2.6)); return u * u * (3 - 2 * u); };
  let cheered = false;
  let size = { w: 0, h: 0 };
  // Look H usually arrives with the people (its pictures load side by side): open straight in it,
  // its shaders already built for its own picture. Without this the kit drew the first frames and
  // built 43 screen shaders on the spot, then H built its own again (lag pass 4, 9 Oct 2026: the
  // revisit's 7.7 s). A slow first download still opens on the kit after H_WAIT_MS, as before.
  // Meanwhile the spares for the first picture's ~22 men are built a few at a time, between the 2D
  // match's frames, instead of 16 of them inside the first 3D frame (lag pass 4: ~1.3 s of it here).
  const fillSpares = async () => {
    while (spareQueue.length && built < SPARE_TARGET) {
      const t = performance.now();
      while (spareQueue.length && built < SPARE_TARGET && performance.now() - t < 12) spares.push(buildShell(spareQueue.shift()));
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  await Promise.all([fillSpares(), def.real && hReady ? Promise.race([hReady, new Promise((r) => setTimeout(r, H_WAIT_MS))]) : null]);
  // the drawing buffer sized now, while loading, not on the first frame (a ~1 s resize on this machine)
  { const cw = container.clientWidth, ch = container.clientHeight; if (cw > 0 && ch > 0) { size = { w: cw, h: ch }; renderer.setSize(cw, ch, false); } }
  /**
   * You, before the kick (setPiece3d.ts). A penalty / free kick: the 2D's own spot (its stance and
   * walk-in), drawn over the last stretch onto the spot where the clip's foot meets the ball.
   * A corner / open play: a stance behind the ball in the shot's direction, then the last steps
   * in once the strike screen opens. Null: the old placing (mid-kick and after, or no clip).
   */
  const stanceSide = { key: "", side: 0 };
  const takerSpot = (g: EngineFrameFigure, f: EngineFrame, bl: { x: number; y: number } | null = f.ball): { x: number; y: number } | null => {
    const b0 = bodies.get("you");
    if (!b0 || !bl) return null;
    if (g.kick || b0.kicking || b0.kickStyle || b0.state.startsWith("once:")) return null;
    const K = runClip(b0, g);
    if (!K) return null;
    const target = shotTarget(f.kind, f.aim, bl);
    const shotYaw = yawOf(Math.atan2(target.y - bl.y, target.x - bl.x));
    const off = footToBall(b0, K, figNow(), shotYaw);
    const plant = off ? { x: bl.x - off.x, y: bl.y - off.y } : null;
    const lerp = (a: { x: number; y: number }, c: { x: number; y: number }, w: number) => ({ x: a.x + (c.x - a.x) * w, y: a.y + (c.y - a.y) * w });
    if (plant && (f.phase === "contact" || f.phase === "runup")) b0.strike = { clip: K, x: plant.x, y: plant.y, yaw: shotYaw, in: b0.strike?.in };
    if (hasRunup(f.kind)) {
      if (!plant) return null;
      const hold = runHold(K);
      if (f.phase === "runup" && f.runup) return lerp(g, plant, runBlend(f.runup.runS, f.runup.t, hold));
      if (f.phase === "contact") return plant;
      return null;
    }
    if (f.phase === "aim" && !g.kick) {
      const st0 = stanceFor(f.kind, bl, target, g.kickFoot);
      if (!gameCam) { b0.stance = st0; return st0; }
      // beside the ball as this camera sees it, never in front of it (setPiece3d.ts clearStance)
      const sKey = `${bl.x.toFixed(1)},${bl.y.toFixed(1)}`;
      const st = clearStance(bl, st0, { x: down3.x, y: down3.z }, g.kickFoot, stanceSide.key === sKey ? stanceSide.side : 0);
      stanceSide.key = sKey; stanceSide.side = st.side;
      b0.stance = st;
      return st;
    }
    if (f.phase === "contact" && plant) {
      const st = b0.stance ?? stanceFor(f.kind, bl, target, g.kickFoot);
      return lerp(st, plant, Math.min(1, (b0.apT ?? 0) / approachSFor(f.kind)));
    }
    return null;
  };
  /** The stands wear the two clubs' colours (until 25 Dec 2026 every crowd was red and white, whoever played). */
  let worn: { look: RealLook; clubs: NonNullable<EngineFrame["clubs"]> } | null = null;
  const dressStands = (clubs: NonNullable<EngineFrame["clubs"]>) => {
    if (!h || (worn?.look === h && worn.clubs === clubs)) return;
    worn = { look: h, clubs };
    h.setColours({ home: clubs.home.shirt, home2: clubs.home.trim, away: clubs.away.shirt, away2: clubs.away.trim });
  };
  // the test tools' handles on window reach into this view: let go as it closes, or the whole view stays in memory until the next one
  const handles = ["__cam3dOrbit", "__cam3dTilt", "__cam3dInput", "__ev3dProject"] as const, onWin = window as unknown as Record<string, unknown>;
  const ours = handles.map((k) => onWin[k]);
  let gone = false;
  const offRun = gameCam ? onRunComing(runAhead) : () => {};
  const view: EngineView = {
    frame(f) {
      const k = pitchNow(), other = k !== pitchK;
      if (other) toPitch(k);
      ownBall = f.ball && { x: f.ball.x, y: f.ball.y };
      f = onBigPitch.frame(f, pitchK);
      frameNo++;
      nowT = f.t;
      const dt = lastT === null ? 0 : Math.max(0, Math.min(0.1, f.t - lastT));
      lastT = f.t;
      // your own eyes: nobody cut in half by the edge as you hit it (eyeView.ts eyeClear); back to his place once you have
      if (f.phase === "aim" && f.air?.eyes && f.air.at) {
        const e = f.air, br = BALL_R * SIZE3D.ball;
        const by = eyeClear(f.figures, { t: e.t, D: e.D, spot: e.spot, from: e.from, at: e.at!, feel: e.feel }, br, camera.aspect, calm);
        eyeSide.clear(); f.figures.forEach((g, i) => { const b = by[i]; if (b && g.sid !== "you") eyeSide.set(g.sid, b); });
        eyeSeen.clear(); if (e.feel?.jumpers) eyeSees(f.figures.map((g, i) => ({ x: g.x + (by[i]?.x ?? 0), y: g.y + (by[i]?.y ?? 0) })), { t: e.t, D: e.D, spot: e.spot, from: e.from, at: e.at!, feel: e.feel }, br, camera.aspect, calm).forEach((q, i) => { if (q) eyeSeen.add(f.figures[i].sid); });
      } else if (eyeSide.size) eyeSide.forEach((b, id) => { const d = Math.hypot(b.x, b.y), q = f.phase === "aim" || d < 0.01 ? 0 : Math.max(0, 1 - (EDGE.back * dt) / d); b.x *= q; b.y *= q; if (!q) eyeSide.delete(id); }); // (at a jog, never a slide)
      if (eyeSide.size) f = { ...f, figures: f.figures.map((g) => { const b = eyeSide.get(g.sid); return b ? { ...g, x: g.x + b.x, y: g.y + b.y } : g; }) };
      chanceCut = animFix && prevPhase !== null && (((prevPhase === "result" || prevPhase === "postmatch") && f.phase !== prevPhase) || other);
      opened = prevPhase === null || chanceCut ? 0 : opened + dt;
      camCut = (f.phase === "aim" || (f.phase === "tdDribble" && !!f.run?.carry && prevPhase !== "tdDribble")) && prevPhase !== "aim" && prevPhase !== "flight" && prevPhase !== "contact" && prevPhase !== "runup";
      prevPhase = f.phase;
      if (f.ball && (f.phase === "aim" || f.phase === "runup")) takerBall = f.air ? { ...f.air.spot } : { x: f.ball.x, y: f.ball.y };
      else if (f.phase !== "contact") takerBall = null;
      if (f.aim && f.phase === "aim") mssAim = { from: { ...f.aim.from }, to: { ...f.aim.to } }; // (also while hidden: the 2D match shows the kick screen only)
      if (!visible) return;
      if (f.clubs) dressStands(f.clubs);
      gov.frame(performance.now());
      topUpSpares();
      const cw = container.clientWidth, ch = container.clientHeight;
      if (cw !== size.w || ch !== size.h) { size = { w: cw, h: ch }; renderer.setSize(Math.max(1, cw), Math.max(1, ch), false); }
      { const db = renderer.getDrawingBufferSize(outlineRes); setPeople3dOutlineRes(THREE, db.x, db.y); } // the ink line keeps its screen pixels (smallMen.ts)
      lastFrame = f;
      placeCamera(f);
      // the kick screen: while you choose where to hit the ball, the 3D pitch shows from the ball,
      // looking down your aim (the screen over it is see-through: ContactBall `see3d`)
      mssKick = false;
      const kickBall = f.ball ?? (mssAim ? { x: mssAim.from.x, y: mssAim.from.y } : null); // the 2D hands no ball while the kick screen is up: it is where the aim began
      const still = f.kind !== "header" && f.kind !== "volley"; // a ball in the air keeps its own view below
      const low = kick.low = mssFlags().kickScreen && f.phase === "contact" && still && !!kickBall && mssKickBall.ball3d;
      if (camBtn) { const d = mssKickBall.cut ? "none" : "flex"; if (camBtn.style.display !== d) camBtn.style.display = d; } // (the 2D match has no 3D camera to lock)
      /** Struck, but the match still holds the ball on its spot for a beat: the boot meets it when this ends (s). */
      const heldFor = (f.figures.find((g) => g.sid === "you") as { kickIn?: number } | undefined)?.kickIn ?? 0;
      if (low) {
        // just the ball, the goal (or where it is going) behind it; its box follows it, below
        const kb = kickBall!, kx = mssAim ? mssAim.to.x - mssAim.from.x : CX - kb.x, kz = mssAim ? mssAim.to.y - mssAim.from.y : -kb.y;
        if (!kick.live) { kick.live = true; kick.t = 0; kick.tapAt = 0; kick.yaw = kick.pitch = 0; }
        kick.t += dt; kick.tapAt = mssKickBall.tap?.at ?? 0;
        const br = BALL_R * SIZE3D.ball;
        // your head, where the finger asks it to be; it stands still while you pick the spot, and from the tap
        const lk = mssKickBall.look, le = lk.hold || kick.tapAt ? 0 : 1 - Math.exp(-dt / LOOK.s);
        kick.yaw += (lk.yaw - kick.yaw) * le; kick.pitch += (lk.pitch - kick.pitch) * le;
        const v = lookRound(kickCam(kb, { x: kx, y: kz }, br, camera.aspect), kb, kick.yaw, kick.pitch, camera.aspect);
        kick.at.set(kb.x - CX, br, kb.y);
        kick.pos.set(v.pos[0] - CX, v.pos[1], v.pos[2]); kick.fov = v.fov;
        mssCamObj.position.copy(kick.pos); mssCamObj.up.set(0, 1, 0); mssCamObj.lookAt(v.look[0] - CX, v.look[1], v.look[2]);
        kick.q.copy(mssCamObj.quaternion);
        mssCamObj.fov = v.fov; mssCamObj.aspect = camera.aspect; mssCamObj.updateProjectionMatrix(); mssCamObj.updateMatrixWorld();
        mssV.copy(kick.at).project(mssCamObj); kick.on.set(mssV.x, mssV.y);
        kick.w = calm || mssKickBall.cut ? 1 : Math.min(1, kick.t / KICK_CAM.inS);
      }
      // out again from the tap, so the kick itself is seen from the play distance
      // a ball that comes to you, from your own eyes (eyeView.ts): straight there, on the man who has it
      const ea = mssFlags().kickScreen && gameCam && f.phase === "aim" && f.air?.eyes && f.air.at ? f.air : null;
      const eye = ea ? { t: ea.t, D: ea.D, spot: ea.spot, from: ea.from, at: ea.at!, feel: ea.feel, go: mssKickBall.look.go } : null, eb = eye ? eyeBall(eye) : null;
      if (eye && eb) {
        if (!mssEye.on) kick.yaw = kick.pitch = 0;
        const br = BALL_R * SIZE3D.ball;
        const lk = mssKickBall.look, le = lk.hold ? 0 : 1 - Math.exp(-dt / LOOK.s);
        kick.yaw += (lk.yaw - kick.yaw) * le; kick.pitch += (lk.pitch - kick.pitch) * le;
        const v = eyeCam(eye, br, calm, { yaw: kick.yaw, pitch: kick.pitch }, camera.aspect);
        kick.live = true; kick.t = 0; kick.tapAt = 0; kick.w = 1; kick.fov = v.fov;
        kick.at.set(eb.x - CX, eb.z + br, eb.y); kick.pos.set(v.pos[0] - CX, v.pos[1], v.pos[2]);
        mssCamObj.position.copy(kick.pos); mssCamObj.up.set(0, 1, 0); mssCamObj.lookAt(v.look[0] - CX, v.look[1], v.look[2]); if (v.roll) mssCamObj.rotateZ((-v.roll * Math.PI) / 180);
        kick.q.copy(mssCamObj.quaternion);
        mssCamObj.fov = v.fov; mssCamObj.aspect = camera.aspect; mssCamObj.updateProjectionMatrix(); mssCamObj.updateMatrixWorld();
        mssV.copy(kick.at).project(mssCamObj); kick.on.set(mssV.x, mssV.y);
      }
      mssEye.on = !!eye;
      { // the crowd goes quiet behind a ball on its way to you (real/playCrowd.ts), and is itself again as you hit it
        // ...and a touch quieter as you go flat out with it (runLook.ts)
        const me = f.run?.carry && f.phase === "tdDribble" ? bodies.get("you") : undefined, soft = (me && readyRun(), running)?.frame(dt, me?.init ? { x: me.x - CX, z: me.y, pace: carryCam.pace, turn: f.figures.find((g) => g.sid === "you")?.skill?.n ?? 0 } : null) ?? 0;
        const to = eye ? 1 : soft;
        if (to || quiet) {
          quiet += (to - quiet) * (1 - Math.exp(-dt / 0.15)); if (!to && quiet < 0.01) quiet = 0;
          let up = quietCrowd; while (up && up !== scene) up = up.parent;
          if (!up) quietCrowd = scene.getObjectByName("h-crowd") ?? null;
          const calmed = (quietCrowd as { material?: { userData?: { calm?: { value: number } } } } | null)?.material?.userData?.calm; if (calmed) calmed.value = quiet;
        }
      }
      if (kick.live && !low && !eye && !kick.tapAt) kick.tapAt = performance.now(); // (your time ran out: nothing was tapped)
      if (kick.live && !eye && (kick.tapAt || !low)) kick.w = calm || camCut || !kick.tapAt ? 0 : Math.max(0, 1 - Math.max(0, performance.now() - kick.tapAt) / 1000 / KICK_CAM.outS);
      if (!low && !eye && kick.w <= 0) kick.live = false;
      if (kick.live) {
        const kw = kick.w * kick.w * (3 - 2 * kick.w);
        // the ball it goes down to never leaves the picture on the way: its place on the glass goes straight from the one view to the other
        const seen = (o: typeof kickFrom) => { camera.updateMatrixWorld(); mssV.copy(kick.at).applyMatrix4(camera.matrixWorldInverse); const t = Math.tan((camera.fov * Math.PI) / 360) * Math.max(0.05, -mssV.z); return o.set(mssV.x / (t * camera.aspect), mssV.y / t); };
        seen(kickFrom);
        camera.position.lerp(kick.pos, kw); camera.quaternion.slerp(kick.q, kw);
        camera.fov += (kick.fov - camera.fov) * kw; camera.near = 0.05; camera.far = 700;
        if (kw < 1) {
          kickFrom.lerp(kickTo.copy(kick.on), kw);
          const t = Math.tan((camera.fov * Math.PI) / 360);
          for (let n = 0; n < 2; n++) { seen(kickTo); camera.rotateX(Math.atan(kickTo.y * t) - Math.atan(kickFrom.y * t)); camera.rotateY(Math.atan(kickFrom.x * t * camera.aspect) - Math.atan(kickTo.x * t * camera.aspect)); }
        }
        camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        arenaClip.constant = 1e6; seatClip.constant = 1e6;
        lean *= 1 - kw;
      }
      if (mssFlags().kickScreen && f.phase === "contact" && kickBall && !still) {
        const kb = kickBall;
        let kx = CX - kb.x, kz = -kb.y;
        if (mssAim) { kx = mssAim.to.x - mssAim.from.x; kz = mssAim.to.y - mssAim.from.y; }
        const kl = Math.hypot(kx, kz) || 1; kx /= kl; kz /= kl;
        mssCamObj.position.set(kb.x - CX - kx * 1.0, 0.85, kb.y - kz * 1.0);
        mssCamObj.up.set(0, 1, 0);
        mssCamObj.lookAt(kb.x - CX + kx * 30, 1.35, kb.y + kz * 30);
        // down to it in one quick move, not a cut (you are not drawn meanwhile, so nothing stands in the way)
        kickIn = calm ? 1 : Math.min(1, kickIn + dt / KICK_IN_S);
        const kw = kickIn * kickIn * (3 - 2 * kickIn);
        camera.position.lerp(mssCamObj.position, kw);
        camera.quaternion.slerp(mssCamObj.quaternion, kw);
        camera.fov += (58 - camera.fov) * kw; camera.near = 0.1; camera.far = 700;
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        arenaClip.constant = 1e6; seatClip.constant = 1e6;
        lean = 0;
        mssKick = true;
      } else kickIn = 0;
      // your celebration (./mss/celebCam.ts): the ball in the net first, then the camera comes in on you, level
      if (mssFlags().celebCam) {
        const yb = f.celebrating ? bodies.get("you") : undefined;
        const hb = yb?.p.bones.Head;
        let head: [number, number, number] | null = null;
        if (yb && yb.p.root.visible) {
          if (hb) { yb.p.root.updateMatrixWorld(true); hb.getWorldPosition(mssHead); head = [mssHead.x, mssHead.y, mssHead.z]; }
          else head = [yb.p.root.position.x, 1.7, yb.p.root.position.z];
        }
        const cp = sDraw ? joyCam(camera.aspect) : mssCeleb.update({ t: f.t, celebrating: !!f.celebrating, left: f.celebLeft, crowd: mssFlags().celebFinish, cam: [camera.position.x, camera.position.y, camera.position.z], head });
        if (cp && cp.w > 0) {
          mssCamObj.position.set(cp.pos[0], cp.pos[1], cp.pos[2]);
          mssCamObj.up.set(0, 1, 0);
          mssCamObj.lookAt(cp.look[0], cp.look[1], cp.look[2]);
          camera.position.lerp(mssV.set(cp.pos[0], cp.pos[1], cp.pos[2]), cp.w);
          camera.quaternion.slerp(mssCamObj.quaternion, cp.w);
          camera.fov += (cp.fov - camera.fov) * cp.w;
          camera.near = 0.1; camera.far = 700;
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld();
          arenaClip.constant = 1e6; seatClip.constant = 1e6;
          lean *= 1 - cp.w;
          (window as unknown as { __mssCeleb?: unknown[] }).__mssCeleb = [...(((window as unknown as { __mssCeleb?: unknown[] }).__mssCeleb ?? []).slice(-30)), { t: +f.t.toFixed(2), w: +cp.w.toFixed(2) }]; // dev: what the celebration close-up showed
        }
      } else if (mssCeleb.active && !mssFlags().celebCam) mssCeleb.reset();
      if ((window as unknown as { __ev3dDiag?: unknown }).__ev3dDiag) (window as unknown as { __ev3dProject?: unknown }).__ev3dProject = (x: number, y: number, z: number) => { tmpV.set(x - CX, z, y).project(camera); return { X: (tmpV.x * 0.5 + 0.5) * size.w, Y: (0.5 - tmpV.y * 0.5) * size.h }; };
      {
        // the rim light sits beyond the play, opposite the camera, low
        const lx = camera.position.x, lz = camera.position.z;
        const tx = (f.cam.viewport.x1 + f.cam.viewport.x2) / 2 - CX, tz = (f.cam.viewport.y1 + f.cam.viewport.y2) / 2;
        const dx = tx - lx, dz = tz - lz, dl = Math.hypot(dx, dz) || 1;
        rimLight.position.set(tx + (dx / dl) * 60, 9, tz + (dz / dl) * 60);
        rimLight.target.position.set(tx, 1, tz);
        rimLight.intensity = def.real ? 0.9 : 0.5;
      }
      // a small shake as the boot meets the ball, and again when a glove, a post or the net stops it (./mss/impact.ts)
      if (mssFlags().impactFx && !calm) {
        const b = f.ball, struck = !mssGone && f.phase === "flight" && heldFor <= 0;
        if (struck) mssGone = true; else if (f.phase !== "flight") mssGone = false;
        const knock = b && mssVel && f.phase === "flight" && !struck ? Math.hypot(b.vx - mssVel.x, b.vy - mssVel.y, b.vz - mssVel.z) : 0;
        if (b && struck) { mssShakeT = 0; mssShakeP = Math.min(1, Math.hypot(b.vx, b.vy, b.vz) / 28); if (mssFlags().thump) kickThump(mssShakeP); }
        else if (knock > KNOCK_MS) { mssShakeT = 0; mssShakeP = Math.min(1, knock / 40); }
        mssVel = b && (struck || f.phase === "flight") ? { x: b.vx, y: b.vy, z: b.vz } : null;
        mssShakeT += dt;
        const sh = shakeAmount(mssShakeT, mssShakeP) * (kick.live ? 0.35 : 1); // (close in, a small shake is a big one)
        if (sh > 0) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; camera.position.z += (Math.random() - 0.5) * sh; camera.updateMatrixWorld(); }
      }
      mssPrevPhase = f.phase;
      // people
      skills.frame(f, { x: camera.position.x + CX, y: camera.position.z });
      const you = f.figures.find((g) => g.sid === "you");
      whoNext(f); whoCrosses(f);
      standClear(f, dt);
      {
        // your own feet carry you through a trick or into a kick, a little off the match's spot for you: the men right by you go with it, so nobody is nearer than the match has him
        const me = bodies.get("you"), on = !!f.run?.carry && f.phase === "tdDribble" && !!me?.init && !!besides.you, e = Math.exp(-dt * (on ? 14 : 3));
        const tx = on ? me!.x - besides.you!.x : 0, ty = on ? me!.y - besides.you!.y : 0;
        besides.x = tx + (besides.x - tx) * e; besides.y = ty + (besides.y - ty) * e;
        // (and after your kick or the tackle too, until the next chance: a man who blocks it stands right by you)
        if (f.run?.carry) besides.after = true; else if (f.leadIn || f.phase === "aim" || chanceCut) besides.after = false;
        const by = besides.after ? 1 : 0;
        besides.room = by + (besides.room - by) * e;
        besides.you = you && f.run?.carry ? { x: you.x, y: you.y } : null;
      }
      for (const g of f.figures) {
        let at = { x: g.x, y: g.y };
        if (g !== you && you) {
          // out of another man's way and the lens's (keepApart.ts), and with an arm out in a trick you and the man you go past still do not touch (RUL-3D-005): all of it no faster than a step
          const w = withYou(Math.hypot(g.x - you.x, g.y - you.y)), hb = bodies.get(g.sid), as = hb?.off2, was = hb?.dodge ?? { x: 0, y: 0 }, me = bodies.get("you"); let want = { x: as?.x ?? 0, y: as?.y ?? 0 };
          at = { x: at.x + besides.x * w, y: at.y + besides.y * w };
          if (me && hb && besides.room > 0.01) { const r = roomFor(at.x + want.x - me.x, at.y + want.y - me.y, hb.vx - me.vx, hb.vy - me.vy, was); want = { x: want.x + r.x * besides.room, y: want.y + r.y * besides.room }; }
          if (hb && (hb.dodge || want.x || want.y)) { const o = hb.dodge = !hb.init || chanceCut ? want : easeOff(was, want, dt); at = { x: at.x + o.x, y: at.y + o.y }; }
        }
        // the strike screen's frames carry no ball: you keep stepping in to where it was (takerBall), never
        // put back on the 2D's own spot for those frames (a 1-2 m slide in the backswing pose, 17 Dec 2026)
        // a cross to you: you wait at the spot you meet it, you do not run about under the flying ball
        const ball = f.air ? f.air.spot : f.ball;
        const yb = g === you ? ball ?? (f.phase === "contact" && animFix ? takerBall : null) : null;
        // (in a build-up you are where the match has you, on your own run: the ball is not yours yet. Until 31 Dec 2026 you were drawn beside it all the way, from man to man)
        const waits = !ballIsYours(f), join = !waits ? 1 : g === you && f.leadIn ? joinsKick(f.leadIn) : 0;
        const taker = g === you && yb && animFix && mo && join > 0 ? takerSpot(g, f, waits ? f.leadIn!.ball : yb) : null;
        if (taker) at = { x: at.x + (taker.x - at.x) * join, y: at.y + (taker.y - at.y) * join };
        // open play: the 2D picture lets the ball be you; here you stand over it, just off its left
        else if (g === you && !g.drawn && ball && !waits) {
          const b0 = bodies.get("you");
          const onBall = f.phase === "aim" || f.phase === "contact" || f.phase === "runup";
          if (!animFix) at = onBall || !b0 ? { x: ball.x - 0.55, y: ball.y + 0.42 } : { x: b0.x, y: b0.y };
          else if (!b0 || (onBall && !b0.kicking && !b0.state.startsWith("once:"))) {
            // stood so the kicking foot meets the ball at contact (calibrated off the clip itself),
            // for the foot and clip he will strike with; else the old fixed step off it
            const clip = mo ? (g.kickFoot < 0 && b0?.play.has("kick_l") ? "kick_l" : "shot_r") : "shot_r";
            const off = b0 ? footToBall(b0, clip, figNow()) : null;
            at = off ? { x: ball.x - off.x, y: ball.y - off.y } : { x: ball.x - 0.55, y: ball.y + 0.42 };
          } else at = { x: b0.x, y: b0.y }; // mid-kick and after: he stays where he struck it (never dragged after the ball)
        }
        if (g === you) { onRun = !!f.run?.carry && f.phase === "tdDribble"; if (onRun || (f.leadIn && carryTest() && f.phase === "aim")) at = glideTo(at, onRun ? dt * f.run!.rate : dt); else glide.on = false; }
        // AFTER THE STRIKE: you struck from the 3D's plant spot, up to 2 m off the 2D's own spot for you. The kick's own
        // stride carries you on (placeFigure), then a step or two of a walk that slows (kickPlay.ts outStep). You are not
        // walked back to the 2D's spot while it stands still; when it moves off, you go with it and the gap closes.
        if (g === you && animFix && mo) {
          const b0 = bodies.get("you");
          const kickOn = !!b0 && (b0.state.startsWith("once:") || (!b0.outWalk && (g.kick || b0.kicking || !!b0.kickStyle)));
          const goes = you2d && dt > 0 ? Math.hypot(at.x - you2d.x, at.y - you2d.y) / dt : 0;
          you2d = { ...at };
          if (f.phase !== "result" || chanceCut || !b0?.init) lost = null;
          if (b0?.init && wasPhase === "tdDribble" && f.phase === "result" && !f.run?.through && Math.hypot(b0.vx, b0.vy) > 2) {
            let man: { x: number; y: number } | null = null, near = 6, sid = "";
            for (const q of f.figures) if (q.team === "them") { const d = Math.hypot(q.x - b0.x, q.y - b0.y); if (d < near) { near = d; man = { x: q.x, y: q.y }; sid = q.sid; } }
            if (man && f.run?.carry) b0.trip = 0; // (running with it in the chance: he pulls up and goes after the man there himself)
            else if (man) { lost = { sid, man, t: 0, x: b0.x, y: b0.y, ...lostStep(b0.vx, b0.vy, b0, man) }; b0.trip = 0; }
          }
          wasPhase = f.phase;
          if (lost && b0) {
            const q0 = f.figures.find((q) => q.sid === lost!.sid);
            if (q0) { lost.man.x = q0.x; lost.man.y = q0.y; } // he goes away with it: your eyes go after him
            lost.t += dt;
            const w = Math.min(1, lost.t / ON_BALL.ease), e = w * w * (3 - 2 * w), q = b0.trip === undefined ? Math.exp(-dt * ON_BALL.stop) : 1;
            lost.px *= q; lost.py *= q;
            lost.x += (lost.vx + (lost.px - lost.vx) * e) * dt; lost.y += (lost.vy + (lost.py - lost.vy) * e) * dt;
            youOff = { x: lost.x - at.x, y: lost.y - at.y, yaw: b0.yaw, out: { v: 0, into: false } };
          } else if (chanceCut || !b0 || !b0.init || taker) youOff = null;
          else if (kickOn) youOff = { x: b0.x - at.x, y: b0.y - at.y, yaw: b0.yaw, out: { v: Math.min(2.4, Math.hypot(b0.vx, b0.vy)), into: true } };
          else if (youOff) {
            if (goes > KICK_PLAY.joinAbove && goes < 14) { const k = Math.exp(-dt * KICK_PLAY.joinRate); youOff.x *= k; youOff.y *= k; youOff.out = { v: youOff.out.v * Math.exp(-dt * 5), into: false }; }
            else youOff.out = outStep(youOff.out, dt);
            youOff.x += Math.sin(youOff.yaw) * youOff.out.v * dt; youOff.y += Math.cos(youOff.yaw) * youOff.out.v * dt;
            if (youOff.out.v === 0 && Math.hypot(youOff.x, youOff.y) < 0.02) youOff = null;
          }
          if (youOff) at = { x: at.x + youOff.x, y: at.y + youOff.y };
        }
        placeFigure(g, f, f.run?.carry && !(g.sid === "you" && pullsOnRun(bodies.get("you"), f)) ? dt * f.run.rate : dt, frameNo, at); // (time slowed while you aim: they run on in slow motion, never a walk or a stand)
        if (g.sid === "you" && f.run) { const me = bodies.get("you"); if (me) me.lastRate = f.run.rate; }
      }
      if (f.keeper) placeKeeper(f.keeper, f, dt, frameNo);
      for (const b of list) if (b.seen !== frameNo) { b.p.root.visible = false; b.init = false; b.dive = undefined; }
      {
        // "3D player light": the players' own key, rim and shade (see solidBody)
        const solidOn = playerLightLook() === "new";
        const sd = TODS[h?.tod ?? hTod ?? (def.real || "day")]?.sunDir ?? TODS.day.sunDir;
        camera.updateMatrixWorld();
        solidU.uSolidRimDir.value.set(sd[0], sd[1], sd[2]).normalize().transformDirection(camera.matrixWorldInverse);
        if (homeMen) lightMatchMen(h?.tod ?? hTod ?? (def.real || "day"));
        let nFeet = 0;
        for (const b of list) {
          const m = b.p.body.material as any;
          solidBody(m, solidOn);
          const own = Array.isArray(m) ? undefined : m?.userData?.solidOwn;
          if (own) { own.uSolidBase.value = b.p.root.position.y; own.uSolidScale.value = b.p.root.scale.x || 1; }
          // the foot shades: one instanced draw for every man (9 Oct 2026: was a draw each)
          if (solidOn && b.p.root.visible && nFeet < FEET_MAX && !(b.sid === "you" && kick.live && kick.w > 0.4)) { // (you are not in the kick screen: nor are your boots' shades)
            const sc = b.p.root.scale.x || 1;
            footE.set(-Math.PI / 2, 0, -b.yaw);
            footP.set(b.p.root.position.x, 0.02, b.p.root.position.z); footS.set(0.52 * sc, 0.4 * sc, 1);
            feet.setMatrixAt(nFeet++, footMx.compose(footP, footQ.setFromEuler(footE), footS));
          }
        }
        // the kick camera is a metre and a half off: a soft shade under each of your boots and the ball, where they really are
        const seenByYou = kick.low || !!eb; // (your own eyes: you are not in the picture, so neither are your boots' shades)
        const yk = kick.live && kick.w > 0.3 ? bodies.get("you") : undefined;
        if (yk && yk.p.root.visible) {
          const shade = (x: number, z: number, yaw: number, w: number, l: number) => { if (nFeet >= FEET_MAX) return; footE.set(-Math.PI / 2, 0, -yaw); footP.set(x, 0.022, z); footS.set(w, l, 1); feet.setMatrixAt(nFeet++, footMx.compose(footP, footQ.setFromEuler(footE), footS)); };
          yk.p.root.updateMatrixWorld(true);
          if (!seenByYou) for (const [ankle, toe] of [["LeftFoot", "LeftToeBase"], ["RightFoot", "RightToeBase"]]) {
            const a = yk.p.bones[ankle], t = yk.p.bones[toe];
            if (!a || !t) continue;
            a.getWorldPosition(handA); t.getWorldPosition(handB);
            const up = Math.max(0, Math.min(1, 1 - (Math.min(handA.y, handB.y) - 0.06) / 0.25)); // higher off the grass: smaller, then none
            if (up > 0.05) shade(handA.x * 0.35 + handB.x * 0.65, handA.z * 0.35 + handB.z * 0.65, Math.atan2(handB.x - handA.x, handB.z - handA.z), 0.24 * up, 0.44 * up);
          }
          const kb = f.ball ?? takerBall, kz = f.ball?.z ?? 0;
          if (kb && kz < 0.3) shade(kb.x - CX, kb.y, 0, 0.3, 0.3);
        }
        feet.count = nFeet;
        feet.instanceMatrix.needsUpdate = true;
      }
      // the ball
      const fb0 = f.ball;
      ball.visible = !!fb0;
      ringSet?.(!homeMen && !kick.live);
      if (fb0) {
        // New camera: the ball at the men's own scale (0.22 m × the men's size: true proportions)
        const bs = SIZE3D.ball; // one size with every camera
        ball.scale.setScalar(bs);
        const mshape = mssFlags().flightShape ? mssFlight.shape(fb0, f.phase) : null; // Mini Soccer Star arc and bend: drawn only
        const v = ballV.set((mshape ? mshape.x : fb0.x) - CX, Math.max(0, mshape ? mshape.z : fb0.z) + BALL_R * bs, mshape ? mshape.y : fb0.y);
        if (eb) v.set(eb.x - CX, eb.z + BALL_R * bs, eb.y); // (drawn as it comes to you: eyeView.ts)
        // Caught (Leo's keeper catches): the ball between his hands, wherever his dive or get-up has them.
        const kb = f.keeperHolds ? bodies.get("keeper") : undefined;
        const lh = kb?.p.bones.LeftHand, rh = kb?.p.bones.RightHand;
        if (kb && lh && rh) {
          kb.p.root.updateMatrixWorld(true);
          lh.getWorldPosition(handA); rh.getWorldPosition(handB);
          v.copy(handA).add(handB).multiplyScalar(0.5);
          if (ball.parent) { ball.parent.updateMatrixWorld(true); ball.parent.worldToLocal(v); }
        }
        const rb = f.phase === "tdDribble" && ownRun ? bodies.get("you") : undefined, ra = rb && LOCO.has(rb.state) ? rb.p.actions[rb.state] : undefined;
        if (rb && ra && fb0.z < 0.1 && Math.hypot(rb.x - fb0.x, rb.y - fb0.y) < 3) { // (not a ball in the air over them: a rainbow flick)
          // your run: a touch every stride (onTheBall.ts), off the right boot
          const T = clipDur(rb, rb.state), pace = Math.hypot(rb.vx, rb.vy), k = legOf(rb) / 0.756, c = Math.cos(rb.yaw), q = Math.sin(rb.yaw);
          if (pace > 0.8) carry.u = ((((ra.time - (info(rb.state)?.plants?.R?.[0]?.[0] ?? 0)) / T + ON_BALL.early) % 1) + 1) % 1;
          carry.w = Math.min(1, carry.w + dt / ON_BALL.blend);
          // (running with it in the chance: while you aim it stays where the match has it, clear of his legs)
          const e = carry.w * carry.w * (3 - 2 * carry.w) * (f.run?.carry ? Math.max(0, Math.min(1, (f.run.rate - 0.35) / 0.6)) * 0.6 : 1), lead = touchLead(carry.u, pace / k, T / Math.max(0.5, ra.timeScale)) * k + BALL_MORE, x = -ON_BALL.across * k;
          v.x += (rb.x - CX + lead * q + x * c - v.x) * e; v.z += (rb.y + lead * c - x * q - v.z) * e;
          carry.x = v.x - (fb0.x - CX); carry.z = v.z - fb0.y;
        } else {
          carry.w = 0;
          // (he is into his kick: the ball eases from his last touch to where the match has it)
          const e = Math.exp(-dt / (you?.kickIn !== undefined ? 0.03 : 0.12));
          if (rb?.cut || you?.kickIn !== undefined) { v.x += carry.x *= e; v.z += carry.z *= e; } else { carry.x = 0; carry.z = 0; }
        }
        if (you?.kickIn !== undefined && fb0.z < 0.15) v.y = BALL_R * bs; // struck, but not gone yet: still on the grass under his boot
        if (crosser && f.air && f.phase === "aim" && f.air.t < CROSS_LIFT_S) { const e = ease(Math.max(0, f.air.t) / CROSS_LIFT_S); v.y = BALL_R * bs + (v.y - BALL_R * bs) * e; }
        if (airBall) {
          if (f.phase !== "flight" || chanceCut) airBall = null;
          else { if (you?.kickIn === undefined) airBall.w = Math.max(0, airBall.w - dt / AIR_JOIN_S); v.x += airBall.x * airBall.w; v.y += airBall.z * airBall.w; v.z += airBall.y * airBall.w; if (!airBall.w) airBall = null; }
        }
        skills.ball(v, bodies.get("you"), dt, bs); // a skill move has it: where his boots send it (skillPlay.ts)
        const dd = Number.isFinite(lastBall.x) ? v.distanceTo(lastBall) : 0;
        if (dd > 1e-4 && dd < 3) {
          const ax = ballAx.subVectors(v, lastBall).cross(Y).normalize().negate();
          if (ax.lengthSq() > 0) ball.rotateOnWorldAxis(ax, dd / (BALL_R * bs));
        }
        // Mini Soccer Star: a struck ball visibly spins about its direction of travel (a curl reads from the seams)
        if (mssFlags().impactFx && f.phase === "flight" && you?.kickIn === undefined && Math.hypot(fb0.vx, fb0.vy) > 8) ball.rotateOnAxis(Y, 16 * dt);
        lastBall.copy(v);
        ball.position.copy(v);
        ballShadow.position.set(v.x, 0.01, v.z);
        const kk = Math.max(0.35, 1 - fb0.z / 4);
        ballShadow.scale.setScalar(kk * bs); ballShadow.material.opacity = 0.32 * kk;
        hball?.update(dt, { x: fb0.vx, y: fb0.vz, z: fb0.vy });
      }
      ballShadow.visible = !!fb0 && !h;
      if (kick.live) {
        // you, while the lens is right by you (just the ball): there again as soon as it is a step or two away, so your kick is seen
        const yb = bodies.get("you"); if (yb && Math.hypot(yb.p.root.position.x - camera.position.x, 1 - camera.position.y, yb.p.root.position.z - camera.position.z) < (eb || kick.low ? 99 : 2.6)) yb.p.root.visible = false;
        // a man standing between the lens and the ball, or beside the lens, would fill the picture: he is not drawn for this view
        const kb = f.ball ?? takerBall, reach = kb ? 0.7 * Math.hypot(kick.pos.x - (kb.x - CX), kick.pos.z - kb.y) : 0;
        if (!eb) for (const b of list) if (b.sid !== "you" && kick.w > 0.3 && Math.hypot(b.p.root.position.x - camera.position.x, b.p.root.position.z - camera.position.z) < reach) b.p.root.visible = false;
      }
      if (eb) {
        const away = Math.max(0, -mssV.copy(ball.position).applyMatrix4(camera.matrixWorldInverse).z), H = Math.max(1, size.h - topBar), q = container.getBoundingClientRect();
        const ballR3 = BALL_R * SIZE3D.ball;
        mssEye.r = away > 0.1 ? (ballR3 / (away * Math.tan((camera.fov * Math.PI) / 360))) * H * 0.5 : 0;
        mssV.copy(ball.position).project(camera);
        mssEye.x = q.left + ((mssV.x + 1) / 2) * size.w; mssEye.y = q.top + ((1 - mssV.y) / 2) * size.h;
      }
      if (kick.low) {
        // where it lies, and as big as it is, always: the spot is picked on the ball at the bottom of the screen (ContactBall)
        const kb = kickBall!;
        ball.visible = true; ball.scale.setScalar(SIZE3D.ball);
        ballV.set(kb.x - CX, BALL_R * SIZE3D.ball, kb.y);
        ball.position.copy(ballV); lastBall.copy(ballV);
        ballShadow.visible = !h; ballShadow.position.set(ballV.x, 0.01, ballV.z);
        camera.updateMatrixWorld(); mssV.copy(ballV).applyMatrix4(camera.matrixWorldInverse);
        const H = Math.max(1, size.h - topBar), away = Math.max(0.1, -mssV.z), q = container.getBoundingClientRect();
        const across = (ballV.y / (away * Math.tan((camera.fov * Math.PI) / 360))) * H;
        mssV.copy(ballV).project(camera);
        mssKickBall.put?.(q.left + ((mssV.x + 1) / 2) * size.w, q.top + ((1 - mssV.y) / 2) * size.h, across);
        hball?.update(dt, { x: 0, y: 0, z: 0 });
      }
      if (mssKick) { // a ball in the air: the kick screen draws the ball itself, and neither it nor you stand in the lens
        ball.visible = false; ballShadow.visible = false;
        const yb0 = bodies.get("you"); if (yb0) yb0.p.root.visible = false;
      }
      ball.traverse((m: any) => { if (m.isMesh && m.material?.side === THREE.BackSide) m.visible = !(kick.live && kick.w > 0.4); }); // (no ink line round a ball this near)
      // from your own eyes nobody comes and goes: a man in your face is drawn part see-through (eyeView.ts)
      // and so is a man who covers you, the ball or the man you are taking on as you run with it (playCam.ts coversUs); everyone else is solid
      const runner = f.run?.carry ? bodies.get("you") : undefined, who: OnScreen[] = [];
      const onScreen = (o: import("three").Object3D, tall: number, wide: number): OnScreen => { mssV.copy(o.position).applyMatrix4(camera.matrixWorldInverse); const away = Math.max(0.1, -mssV.z), k = 2 * away * Math.tan((camera.fov * Math.PI) / 360), y = mssV.y; return { x: mssV.x / k, half: wide / k, top: -(y + tall) / k, bottom: -y / k, depth: away }; };
      if (runner) {
        camera.updateMatrixWorld(); const r = runner.p.root.position; let foe: Body | undefined, near = 7;
        for (const b of list) if (b.p.root.visible && b !== runner && f.figures.some((g) => g.sid === b.sid && g.team === "them")) { const l = Math.hypot(b.p.root.position.x - r.x, b.p.root.position.z - r.z), at = onScreen(b.p.root, 0, 0).depth; if (l < near && at > onScreen(runner.p.root, 0, 0).depth - 1) { near = l; foe = b; } }
        who.push(onScreen(runner.p.root, MAN_HEIGHT_M * SIZE3D.man, 0.4 * SIZE3D.man), onScreen(ball, 0.12, 0.12)); if (foe) who.push(onScreen(foe.p.root, MAN_HEIGHT_M * SIZE3D.man, 0.4 * SIZE3D.man));
      }
      for (const b of list) {
        const to = eb && b.sid !== "you" ? eyeFade(Math.hypot(b.p.root.position.x - camera.position.x, b.p.root.position.z - camera.position.z)) : runner && b.sid !== "you" ? coversUs(onScreen(b.p.root, MAN_HEIGHT_M * SIZE3D.man, 0.4 * SIZE3D.man), who) : 1;
        b.solid = eb || camCut || b.solid === undefined ? to : b.solid + (to - b.solid) * (1 - Math.exp(-dt / 0.12)); fadeMan(b.p.root, b.solid);
      }
      for (const b of list) b.shown = b.p.root.visible;
      // Measuring (test tools set window.__ev3dDiag = {} first; nothing runs otherwise):
      // every man's drawn step this frame, every size, and your kicking foot to the ball at contact.
      {
        const dg = (window as unknown as { __ev3dDiag?: Ev3dDiag }).__ev3dDiag;
        if (dg) measureFrame(dg, f);
        const yb = dg?.eye ? bodies.get("you") : undefined;
        if (dg?.eye && yb) {
          const [x, y, z, lx, ly, lz] = dg.eye, c = Math.cos(yb.yaw), q = Math.sin(yb.yaw), o = yb.p.root.position;
          camera.position.set(o.x + x * c + z * q, y, o.z - x * q + z * c); camera.up.set(0, 1, 0);
          camera.lookAt(o.x + lx * c + lz * q, ly, o.z - lx * q + lz * c); camera.fov = 34; camera.near = 0.1; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        }
      }
      ring.visible = !!f.ring && !(kick.live && kick.w > 0.2); // (from a metre and a half off it is a sheet of light)
      if (f.ring) {
        // the ring that marks YOU goes under your feet as drawn here (you stand beside the ball, not on the 2D's spot); one that marks the ball stays on the ball
        const yb0 = bodies.get("you"), spot = f.grabAt ?? f.ball;
        const mine = gameCam && !!yb0 && yb0.p.root.visible && !(spot && Math.hypot(f.ring.x - spot.x, f.ring.y - spot.y) < 0.25);
        ring.position.set(mine ? yb0!.p.root.position.x : f.ring.x - CX, 0.02, mine ? yb0!.p.root.position.z : f.ring.y);
        ring.scale.setScalar(figNow() * 0.8);
      }
      placeOrders(f);
      placeGoldTrail(f);
      if (mssDraws() && !mss) mss = createMssFx(THREE, root, camera);
      mss?.update(f, dt);
      cross.visible = !!f.landing && !f.landing.quiet;
      cross.children[1].visible = true;
      const rb = f.phase === "aim" && fb0 && fb0.z < 0.3 ? fb0 : null; // (not on the strike screen: the only thing to tap there is the ball at the bottom)
      if (!f.landing && gameCam && rb && !f.leadIn && !mssEye.on) {
        // from this far back the ball is small and stays its real size: a ring round it finds it for you, the same size on the glass at any distance
        const px = tmpV.set(rb.x - CX, 0, rb.y).applyMatrix4(camera.matrixWorldInverse).z * -Math.tan((camera.fov * Math.PI) / 360) / Math.max(1, size.h / 2);
        cross.visible = true; cross.children[1].visible = false;
        cross.position.set(rb.x - CX, 0.02, rb.y); cross.scale.setScalar(Math.max(0.6, (13 * px) / 0.45));
      }
      if (f.landing) { cross.position.set(f.landing.x - CX, 0.02, f.landing.y); cross.scale.setScalar(figNow() * 0.6); }
      // the crowd goes up for a goal
      if (f.goalSide === "us" && !cheered) { cheered = true; h?.cheer(1); } else if (!f.goalSide) cheered = false;
      const focus = { x: (f.cam.viewport.x1 + f.cam.viewport.x2) / 2 - CX, z: (f.cam.viewport.y1 + f.cam.viewport.y2) / 2 };
      standAll();
      const gone = you?.kickIn !== undefined ? 0 : 1; // your kick is on its way: a ball that has not gone has no pace
      if (h) h.update(dt, camera, focus, fb0 ? { x: fb0.x - CX, y: fb0.y, z: fb0.z, vx: fb0.vx * gone, vy: fb0.vy * gone, vz: fb0.vz * gone } : undefined);
      else kit?.update(dt, camera, { x: focus.x, y: 0, z: focus.z });
      stadium?.update(dt, f.t);
      drawArrow(f);
      drawEdges(f);
      // dev: where the 3D ball is on the glass (the filming tool drags from it)
      (window as unknown as { __engineView3dBall?: { x: number; y: number } | null }).__engineView3dBall = visible ? ballOnGlass() : null;
      // dev: how much of the screen below the lowest man (or ball) on it is empty grass (a share of the height)
      {
        let low = 0, on = 0, off = 0;
        const feet = (x: number, y: number, z: number) => {
          tmpV.set(x, z, y).project(camera);
          const sx = (tmpV.x + 1) / 2, sy = (1 - tmpV.y) / 2;
          if (sx < 0 || sx > 1 || sy < 0 || sy > 1) { off++; return; }
          on++; low = Math.max(low, sy);
        };
        for (const b of list) if (b.p.root.visible) feet(b.p.root.position.x, b.p.root.position.z, 0);
        if (fb0) feet(fb0.x - CX, fb0.y, 0);
        (window as unknown as { __engineView3dFrame?: unknown }).__engineView3dFrame = { you: (() => { const y = bodies.get("you"); if (!y?.p.root.visible) return null; const o = y.p.root.position, a = tmpV.set(o.x, 0, o.z).project(camera).y, b = tmpV.set(o.x, 1.8, o.z).project(camera).y; return +((b - a) / 2).toFixed(3); })(), emptyBelow: on ? 1 - low : 1, onScreen: on, offScreen: off, kind: f.kind, phase: f.phase, ballTo2d: fb0 ? to2dClient(fb0) : null, orders: f.orders ?? null, mates: matesOnGlass(f), aim: f.aim };
      }
      // frame-stepped filming (lib/star/virtualClock.ts) draws only the frames it films
      if ((window as unknown as { __view3dSkipDraw?: boolean }).__view3dSkipDraw) { leanAll(); return; }
      if ((f.phase === "contact" && !mssKick && !kick.low) || f.phase === "fpDribble") return; // the strike screen (or the dribble run, its own picture) covers the pitch (not the Mini Soccer Star kick screen, which is see-through)
      if (h) h.render(scene, camera, { beforeShadows: () => {}, afterShadows: leanAll });
      else { leanAll(); kit?.render(scene, camera); }
      // Mini Soccer Star: tell the test page's overlay where we are; take a picture of the goal moment
      if (mssTestPage()) {
        setMssHud({ phase: f.phase, kind: f.kind, power: f.aim && f.phase === "aim" ? f.aim.power : 0 });
        if (mss && mssFlags().goalWord && mss.goalAge() > 0.9 && !mssGoalPic) {
          mssGoalPic = true;
          try { setMssHud({ goalPic: canvas3d.toDataURL("image/jpeg", 0.85) }); } catch { /* a phone that will not hand the picture over */ }
        } else if (!f.goalSide && mssGoalPic) { mssGoalPic = false; setMssHud({ goalPic: null }); }
      }
    },
    setStyle(d) {
      const wasReal = !!def.real;
      def = d;
      restyle();
      if (!!d.real !== wasReal) {
        if (d.real && !hball) void import("./real/ball").then(({ dressHBall }) => { if (def.real && !hball) hball = dressHBall(THREE, ball, root, { air: false }); });
        if (!d.real && hball) { hball.dispose(); hball = null; }
      }
    },
    setTod(t) { hTod = t; h?.setTod(t); },
    setTilt() { /* one camera: it takes its tilt from the 2D frame (f.cam.tilt) */ },
    holdsRenderer: () => holdsRenderer(renderer, container, isOwner),
    project: (x, y, z) => {
      const r = container.getBoundingClientRect(), v = tmpV.set(x - CX, z, y).project(camera);
      return v.z > 1 ? null : { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    async prepare(still, ...fs) {
      // the slow part of a man's first time, his head's clean picture, a little at a time before he is made
      const { cleanBeardAhead } = await import("./toon/faceClean");
      const turn = () => new Promise((r) => setTimeout(r, 0));
      const ahead = async (sid: string, who?: string) => {
        if (!homeMen) return;
        const l = sid === "you" ? toonYou() : manLook(sid, who ?? sid), head = l.head;
        if (!head) return;
        if (!bin(head).length && built < SPARE_TARGET + 6) { spares.push(buildShell(head)); await turn(); if (gone) return; }
        const shell = bin(head)[0];
        if (shell) await cleanBeardAhead(THREE, shell, allowedCut(head, "hairCut" in l ? l.hairCut : toonYou().hairLook?.cut).beard);
        await turn();
      };
      if (fs[0].keeper && !bodies.has("keeper")) await ahead("keeper", fs[0].keeper.who);
      for (const g of fs[0].figures) await ahead(g.sid, g.who);
      if (gone || visible || !still()) return -1;
      const t0 = performance.now(), cut3d = mssKickBall.ball3d;
      const w = window as unknown as { __view3dSkipDraw?: boolean }, was = w.__view3dSkipDraw, wasOn = visible;
      visible = true; w.__view3dSkipDraw = true; mssKickBall.ball3d = true;
      try { fs.forEach((f) => view.frame(f)); } finally { w.__view3dSkipDraw = was; visible = wasOn; mssKickBall.ball3d = cut3d; }
      const ms = performance.now() - t0;
      await h?.compile(scene, camera);
      return ms;
    },
    settled: () => hDone,
    setVisible(on) {
      // the 2D | 3D switch mid-gesture: a pinch or a camera swipe ends here (a drag already handed to
      // the 2D game is left to finish, so a pull-back in progress still kicks)
      if (on !== visible) { pinch.pts.clear(); pinch.on = false; if (touch.pend || touch.orbit || touch.tilt) endTouch(); }
      visible = on; gov.setPaused("hidden", !on); if (!on) (window as unknown as { __engineView3dBall?: unknown }).__engineView3dBall = null; container.style.pointerEvents = on && o.canvas2d ? "auto" : "none"; canvas3d.style.visibility = on ? "" : "hidden"; svg.style.visibility = edgeSvg.style.visibility = on ? "" : "hidden"; },
    setTopBar(px) { topBar = Math.max(0, Math.min(px, 0.4 * (size.h || px * 3))); },
    dispose() {
      gone = true;
      hToken++;
      handles.forEach((k, i) => { if (k === "__ev3dProject" || onWin[k] === ours[i]) delete onWin[k]; });
      onWin.__engineView3dBall = null; onWin.__engineView3dFrame = undefined;
      offPack(); offRun();
      gov.dispose();
      hball?.dispose(); hball = null; running?.dispose();
      if (homeMen) void import("./real/ball").then(({ setHBallLightRing }) => setHBallLightRing(true)).catch(() => {}); // drills keep their ring
      void import("./real/arena").then((m) => m.setArenaGoalScale(1)).catch(() => {});
      h?.dispose(); h = null;
      kit?.dispose(); kit = null;
      // the spares never reached the scene, so release(root) never saw them: their own materials and bones go here
      spareBins.forEach((l) => { for (const p of l) disposeObject3D(p.root); }); spareBins.clear();
      if (homeMen) { const yours = toonYou().head; void import("./toon/faceClean").then((m) => m.dropCleaned(yours)).catch(() => {}); }
      numberCache.forEach((t) => t.dispose()); numberCache.clear();
      new Set(smallMaps.values()).forEach((t) => t?.dispose()); smallMaps.clear();
      goldSparks.forEach((s) => s.material.dispose()); goldTex.dispose();
      mss?.dispose(); mss = null;
      svg.remove(); edgeSvg.remove();
      camBtn?.remove();
      canvas3d.removeEventListener("webglcontextlost", onLostEv);
      canvas3d.removeEventListener("webglcontextrestored", onRestoredEv);
      container.removeEventListener("pointerdown", onPinchDown);
      container.removeEventListener("pointermove", onPinchMove);
      container.removeEventListener("pointerup", onPinchUp);
      container.removeEventListener("pointercancel", onPinchUp);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerup", onUp);
      container.removeEventListener("pointercancel", onUp);
      window.removeEventListener("pointerup", onAnyUp, true);
      window.removeEventListener("pointercancel", onAnyUp, true);
      skills.dispose();
      release(root);
    },
  };
  return view;
}
