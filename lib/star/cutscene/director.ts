/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE DIRECTOR — plays a CutsceneScript in three.js, from t alone.
 *
 *   const d = await createDirector(el, script, { career, style: "golden" });
 *   d.seek(3.2); d.play(); d.skip(); d.setStyle("ink"); d.dispose();
 *
 * Every frame: each actor is posed from the timeline (clips → root → holds →
 * reaches and traces → hands → look → face), props follow hands or rest,
 * effects are placed from t, the camera is the shot at t (its subject's
 * place measured once when the script loads, at the shot's start), then the
 * style kit draws it in the chosen look and the letterbox / fades go on top.
 *
 * `window.__frameStep = { duration, seek(t) }` lets the frame-by-frame
 * filming tool (scripts/film/frames3d.mjs) step through any cut scene.
 */
import type { MoodId, ShotSpec, CameraTrack, CareerContext, CutsceneActor, CutsceneScript, FxTrack, LightTrack, PoseTrack, PropTrack, ReachTrack, Target, TraceTrack, Vec3, HandTrack, LookTrack, FaceTrack, SpeakTrack } from "./types";
import { TIER_PROFILES, quality3dTier, type Quality3d } from "../three3d/quality";
import { governScene } from "../three3d/governThree";
import { acquireRenderer, flushReleased } from "../three3d/perf";
import { withMeshopt } from "../three3d/meshopt";
import { people3dLook } from "../look3d";
import { createStyleKit, type StyleKit } from "../style3d/kit";
import { resolveStyle, type StyleDef, type StyleId } from "../style3d/styles";
import { applyMood, MOODS } from "./presets/moods";
import { lightOver } from "./presets/cornerLight";
import { compileScript, rootAt, clipsAt, trackWeight, cameraAt, overlayAt, soundsBetween, ownMotion, type Compiled, type Overlay } from "./timeline";
import { shotPose, mixPose, keepInside, railPose, PHONE_FRAMING_ON, type Anchor, type ShotPose } from "./presets/camera";
import { resolvePoint } from "./presets/locations";
import { createCutscenePeople } from "./peopleAdapter";
import { castAll, DEFAULT_CLUB } from "./casting";
import { TalkLight, type LitFace } from "./presets/talkLight";
import { moveSkin } from "./presets/talkSkin";
import { buildSet, type BuiltSet } from "./locations3d";
import { buildProp, type PropObj, type PropText } from "./props3d";
import { createFx, type FxActive } from "./fx3d";
import { applyPose, actorDir, liveArms, type PoseCtx } from "./perform3d";
import { FLUID_ON, OVERLAP, actorSeed, liveDrift } from "./fluid";
import { makeSignature, signatureAt } from "./signature";
import { VOICE_LINES } from "./voiceLines";
import { clamp, lerpAngle, noise1, smooth } from "./math";
import { filmPass } from "./cinema";
import { blinkAt, toonFaceOf, wanderGaze } from "../style3d/toon/face";
import { cutsceneCameraLook, type CutsceneCameraLook } from "./look";
import { gripTo, heldPropOf, twoHandPlace, type HeldProp } from "./hold";
import { PROP_GRIPS } from "../people/grip";

export interface DirectorOptions {
  career?: CareerContext;
  style?: StyleId;
  tier?: Quality3d;
  /** Captions, letterbox state, the shot's name — for the page to show. */
  onOverlay?: (o: Overlay & { t: number }) => void;
  onSound?: (cue: string, volume: number) => void;
  onEnd?: () => void;
  /** Start paused at this time. */
  holdAt?: number;
  /** A ready-made style (the Style Testing page passes its own); else `style`. */
  def?: StyleDef;
  /** Settings → Look → "Cut-scene camera": New runs the film pass (cinema.ts) over the script; Old plays it as written. Default: the phone's setting. */
  camera?: CutsceneCameraLook;
  /** The light. Not given: the cut scenes' own (lifted shadows and held highlights with the New camera, CUT_LIGHT; the mood
   *  as written with the Old one). "hard": the mood as written. "soft": A CONVERSATION's (presets/talkLight.ts): near-white
   *  rooms, a light meter on the faces, one soft key on whoever the shot is about. */
  light?: "soft" | "hard";
  /**
   * Its own WebGL renderer, not the one every place shares (three3d/perf.ts acquireRenderer): the transition
   * clips play OVER a place that is loading, and that place takes the shared one. Dropped on dispose.
   */
  ownRenderer?: boolean;
  /**
   * Play by the wall clock: a frame the page held up (a place building under the clip) moves the clip on by the
   * time that passed (up to 0.25 s), so the clip keeps its length. Off: a slow frame slows the clip (≤ 0.05 s a frame).
   */
  wallClock?: boolean;
  /** You, dressed by the places' own wearer (home3d/wear.ts WearInput, less outline/shadow): the transition clips. */
  youWear?: unknown;
  /**
   * A CUT-OUT (the main menu's player, lib/star/menu/menuPlayerRender.ts; 28 Nov 2026): draw only these cast
   * members and props on a clear background, on its own see-through renderer, with the low tier's direct draw
   * (no post pass). The set, the sky and everyone else are still built (the light is theirs) but not drawn.
   */
  cutout?: { keep: string[] };
}

export interface Director {
  readonly duration: number;
  readonly script: CutsceneScript;
  time(): number;
  playing(): boolean;
  seek(t: number): void;
  play(): void;
  pause(): void;
  replay(): void;
  skip(): void;
  setStyle(id: StyleId): void;
  /** A ready-made style (the mood is still laid over it). */
  setStyleDef(def: StyleDef): void;
  /** Frame stepping: stop the real-time loop and draw exactly t. `now` (performance.now(), a live talk's own clock): the quality governor watches these frames too. */
  frameSeek(t: number, now?: number): void;
  /** The 3D scene editor's live edits (preview only, never saved). null = play the script as written. */
  setEdit(e: DirectorEdit | null): void;
  /** The camera tracks as played (after conditions), in the order `DirectorEdit.shots` keys them. */
  cameras(): CameraTrack[];
  /** Where the camera stands and looks at the last drawn frame (the editor's free camera reads it). */
  cameraPose(): { pos: Vec3; look: Vec3; fov: number };
  /** Where a part of somebody is at the last drawn frame, world metres (the talk's bubble and camera follow his head); null: nobody by that id. */
  partAt(id: string, part: import("./types").BodyPart): Vec3 | null;
  /** Does anything solid of the set stand between two points, or is the first one inside it? (The live talk's camera asks before it stands there.) */
  blocked(from: Vec3, to: Vec3): boolean;
  /** How many metres of air there are from a point in a direction, before the first thing of the set (60: nothing there). */
  openTo(from: Vec3, dir: Vec3): number;
  /** An overhead read of the set for the editor's mini-map: people at the last frame, the key light's direction. */
  layout(): { people: { id: string; x: number; z: number }[]; sunDir: Vec3; bounds?: { min: Vec3; max: Vec3 } };
  /**
   * SET ASIDE, NOT THROWN AWAY (25 Dec 2026: a story place was built from nothing again after every match). rest()
   * leaves the screen and lets the graphics memory go, but keeps the place, its people and their shaders; wake() puts
   * it back and is ready to draw (frameSeek) when it resolves. False: it cannot come back (the graphics were lost
   * meanwhile, or it has its own canvas): dispose it and build it again.
   */
  /** (on the Low setting it closes the place fully: every megabyte goes back.) */
  rest(): void;
  wake(): Promise<boolean>;
  dispose(): void;
}

/** Live edits from the 3D scene editor (/star-scene-editor-dev). Optional: with none, the
 *  director plays exactly as before. `shots` is keyed by the camera track's index in the script. */
export interface DirectorEdit {
  shots?: Record<number, Partial<Pick<ShotSpec, "preset" | "lens" | "yaw" | "rise" | "move" | "moveAmount" | "shake">>>;
  mood?: MoodId;
  /** Multiplies the whole scene's exposure (1 = as written). */
  exposure?: number;
  /** Multiplies the sun / key light (1 = as written). */
  keyLight?: number;
  /** A spotlight on one person (cast id), on top of the script's own. */
  spot?: { actor: string; intensity: number } | null;
  /** Free camera per shot (keyed like `shots`): stand here and look there, lens kept. Absent = the shot as written. */
  free?: Record<number, { pos: Vec3; look: Vec3 }>;
  /** Turns the key light (sun) round the set, degrees about the vertical (0 = as written). */
  keyAngle?: number;
  /** The key light's colour (absent = as written). */
  keyColor?: string;
}

interface Cast { id: string; role: string; body: string; actor: CutsceneActor; clipSet: Set<string> }

// (sit_idle, sit_down and stand_up are the motion-capture sits the "sit" stand-ins ask for first: missing here,
// a seated man was pulled down to put his hanging feet on the floor, into the seat, knees up: "scrunched")
/** The small flickers of a face at rest (director step 4): mostly mild, now and then nothing at all. */
const MICRO_FACES: (import("./types").Expression | null)[] = ["smile", "focused", null, "determined", "smirk", "smile", null, "proud", "tense"];
/** The face a scene's feeling gives anyone with no expression of his own set. */
const MOOD_FACE: Partial<Record<string, import("./types").Expression>> = {
  joy: "smile", pride: "proud", relief: "smile", defiance: "determined", anger: "angry", sadness: "sad", shock: "shocked",
  tension: "tense", gratitude: "smile", hunger: "focused", inspired: "focused",
};
const SITS = new Set(["sitidle", "boss-sit", "sitdown", "slot_sit", "sit_idle", "sit_down", "stand_up", "seated_idle", "seated_talk", "sit_down_ual", "stand_up_ual"]);
/** How near the camera may come to a person (metres from his head point, body line, arm line). */
export const PERSONAL_SPACE = { head: 0.34, body: 0.32, arm: 0.24 } as const;
/**
 * THE CAMERA-CLEAR RULE (20 Nov 2026). `near`: a still camera is never inside a solid thing of the
 * set or a prop, or this close to one (m). `sight`: its line to the subject must be free of them up to
 * this far short of him (m). People have their own distances (PERSONAL_SPACE).
 */
export const CAMERA_CLEAR = { near: 0.3, sight: 0.35 } as const;
/** Holds with his knees on the floor (ground contact puts the knees on it). */
const KNEELS = new Set(["kneel", "kneel-pray", "knee-slide"]);
/** A knee's front from its joint, a toe's underside from its joint (m). */
export const GROUND = { knee: 0.055, toe: 0.018 } as const;
/** The cut scenes' softer light (multipliers on the style; contrast pulled towards flat; shadows lifted). */
export const CUT_LIGHT = { key: 0.82, fill: 1.3, rim: 0.6, flatten: 0.04, exposure: 0.93, poster: 0.75, lift: 0.025 } as const;
const IN_PLACE = new Set(["sitdown", "sitidle", "boss-sit", "slump_walk", "jog", "sprint", "dribble_run", "celebrate_safe"]);

let directorSeq = 0;
/** A renderer of its own (DirectorOptions.ownRenderer): the same settings as the shared one, dropped with the scene. */
function ownRenderer(T: any, container: HTMLElement, prof: { antialias: boolean; maxPixelRatio: number }, alpha = false) {
  const r = new T.WebGLRenderer({ antialias: prof.antialias, powerPreference: alpha ? "low-power" : "high-performance", alpha });
  r.outputColorSpace = T.SRGBColorSpace;
  r.setPixelRatio(Math.min(prof.maxPixelRatio, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1));
  const c = r.domElement;
  c.style.display = "block"; c.style.width = "100%"; c.style.height = "100%"; c.style.touchAction = "none";
  container.appendChild(c);
  return {
    renderer: r,
    release: () => { r.setAnimationLoop(null); r.dispose(); r.forceContextLoss?.(); c.remove(); },
  };
}

export async function createDirector(container: HTMLElement, written: CutsceneScript, o: DirectorOptions = {}): Promise<Director> {
  // (when each part of the building was done, for scripts/perf3d/opening.mjs; costs nothing)
  const lap = (part: string) => { try { performance.mark(`place:${part}`); } catch { /* old browser */ } };
  lap("asked");
  const newCam = (o.camera ?? cutsceneCameraLook()) === "new";
  // a script cut to its own performance (cuts "own": the goal celebrations) keeps its shots as written
  const script: CutsceneScript = newCam && written.cuts !== "own" ? filmPass(written) : written;
  const softLight = o.light ? o.light === "soft" : newCam;
  const tier = o.tier ?? quality3dTier();
  const prof = TIER_PROFILES[tier];
  const [T, { GLTFLoader }, SkU]: any[] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/utils/SkeletonUtils.js")]);
  const loader = await withMeshopt(new GLTFLoader());
  lap("code");
  const career = o.career;
  const C: Compiled = compileScript(script, career, script.source?.event);
  const club = career?.club ?? DEFAULT_CLUB;

  const shares = !(o.ownRenderer || o.cutout);
  let hold: { renderer: any; release: (root?: any, keep?: Set<unknown>) => void } = shares ? acquireRenderer(T, container, prof) : ownRenderer(T, container, prof, !!o.cutout);
  const renderer = hold.renderer;
  const scene = new T.Scene();
  const root = new T.Group();
  scene.add(root);
  const camera = new T.PerspectiveCamera(40, 1, 0.03, 600);
  let styleId: StyleId = o.style ?? script.set.look ?? "golden";
  let given: StyleDef | null = o.def ?? null;
  // a conversation's own light (talks and the story mode ask for it by name)
  const talk = o.light === "soft" ? new TalkLight(T, script.set.mood) : null;
  const resolveDef = () => {
    const d = structuredClone(applyMood(given ?? resolveStyle(styleId, "cut"), edit?.mood ?? script.set.mood));
    // a set with its own light for this mood (the corner: night, golden hour, day)
    const own = C.loc.light?.(edit?.mood ?? script.set.mood, script.set.options);
    if (own) lightOver(d, own);
    // Cut-scene camera New: a much softer bloom (it drew a red-orange halo round every body edge)
    if (softLight) { d.post.bloom *= 0.35; d.post.bloomThresh = Math.max(d.post.bloomThresh, 0.95); }
    // indoors the sky's fill is mostly walled off: the set's own lamps and the window do the lighting
    if (C.loc.indoor) d.hemi = { ...d.hemi, intensity: d.hemi.intensity * 0.6 };
    // SOFTER LIGHT (20 Nov 2026, Harry: "the lighting and contrast is a bit much at times"): every cut scene
    // the same way, the key down, the shadow side lifted, the grade flatter, highlights held under white
    if (softLight) {
      d.sun = { ...d.sun, intensity: d.sun.intensity * CUT_LIGHT.key };
      d.hemi = { ...d.hemi, intensity: d.hemi.intensity * CUT_LIGHT.fill };
      if (d.rim) d.rim = { ...d.rim, intensity: d.rim.intensity * CUT_LIGHT.rim };
      d.post.contrast = 1 + (d.post.contrast - 1) * 0.5 - CUT_LIGHT.flatten;
      d.post.exposure *= CUT_LIGHT.exposure;
      d.post.posterMix *= CUT_LIGHT.poster;
      d.post.lift = [d.post.lift[0] + CUT_LIGHT.lift, d.post.lift[1] + CUT_LIGHT.lift, d.post.lift[2] + CUT_LIGHT.lift];
      d.post.vignette *= 0.7;
    }
    return talk ? TalkLight.look(d) : d;
  };
  let edit: DirectorEdit | null = null;
  let def: StyleDef = resolveDef();
  const kit: StyleKit = createStyleKit(T, renderer, scene, tier, def);
  if (C.loc.shadowHalf) kit.shadowBox?.(C.loc.shadowHalf);
  let mood = MOODS[script.set.mood];

  // ── the cast, asked for first: their files come down while the set is built (25 Dec 2026) ──
  const people = createCutscenePeople({ T, SkeletonUtils: SkU.default ?? SkU, loader, body: people3dLook(), clipFiles: script.clipFiles });
  const cast = new Map<string, Cast>();
  // everyone but you is cast from the people presets (casting.ts castAll): same id, same look
  const looks = castAll(C.cast, career);
  // you as the place draws you (the transition clips): the places' own wearer, given by the screen
  if (o.youWear && looks.has("you")) looks.get("you")!.wear = o.youWear;
  const casting = Promise.all(C.cast.map(async (m) => {
    const look = looks.get(m.id)!;
    const actor = await people.create({ id: m.id, role: m.role, look, outline: prof.outlines ? 0.006 : 0, castShadow: prof.shadows });
    root.add(actor.root);
    cast.set(m.id, { id: m.id, role: m.role, body: look.body, actor, clipSet: new Set(actor.clips()) });
  }));
  casting.catch(() => {}); // (told below, where it is waited for)

  // ── the set ──
  let set: BuiltSet = buildSet(T, kit, tier, script.set.location, { shirt: club.shirt, trim: club.trim, club: club.name, lamps: talk ? TalkLight.setLamps(mood.lamps) : mood.lamps, seed: script.seed ?? 1, night: script.set.mood.includes("night"), options: script.set.options, renderer, mood: script.set.mood });
  root.add(set.group);
  /**
   * THE CAMERA-CLEAR RULE'S VIEW OF THE SET (20 Nov 2026: the signing's handshake insert sat inside the
   * pot plant, the next shot looked through a chair back). Every solid thing in the set that is not
   * the floor, a wall-sized plane, glass or the far stadium: the camera may not sit inside one or
   * within CAMERA_CLEAR.near of it, and must see its subject past them (clearShot, clearOfPeople).
   */
  const setSolids: { mesh: any; box: any; small: boolean }[] = [];
  const measureSolids = () => {
    setSolids.length = 0;
    set.group.updateMatrixWorld(true);
    const walk = (o: any) => {
      if (o === set.stadium?.group || o.userData?.cameraPass) return;
      if (o.isMesh && !o.isInstancedMesh && o.visible) {
        const mt = Array.isArray(o.material) ? o.material[0] : o.material;
        const box = new T.Box3().setFromObject(o);
        const sz = box.getSize(new T.Vector3());
        const big = Math.max(sz.x, sz.y, sz.z);
        // not the floor or a rug (flat and low), not glass or a painted backdrop, not a light strip
        const flat = sz.y < 0.06 && box.max.y < 0.3;
        if (!box.isEmpty() && !flat && big < 40 && !(mt?.transparent && (mt.opacity ?? 1) < 0.9) && mt?.side !== T.BackSide) setSolids.push({ mesh: o, box, small: big < 3 && Math.min(sz.x, sz.y, sz.z) > 0.015 });
      }
      for (const c of o.children) walk(c);
    };
    walk(set.group);
  };
  measureSolids();
  const sightRay = new T.Raycaster();

  lap("set");
  // ── the cast ──
  await casting;
  lap("people");
  const persons = () => Array.from(cast.values()).map((c) => c.actor.person).filter(Boolean) as any[];
  /**
   * CONTACT SHADOWS (20 Nov 2026: the knee slide read as floating, its sun shadow a metre off to the side at
   * golden hour): a soft dark patch on the floor under everyone's body, from t alone, so a man on the ground
   * is ON it whatever the sun does.
   */
  const blobCanvas = document.createElement("canvas"); blobCanvas.width = blobCanvas.height = 64;
  { const g = blobCanvas.getContext("2d")!; const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, "rgba(0,0,0,0.5)"); gr.addColorStop(0.6, "rgba(0,0,0,0.22)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const blobTex = new T.CanvasTexture(blobCanvas);
  const blobGeo = new T.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
  const blobMat = new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false });
  const blobs = new Map<string, any>();
  for (const id of Array.from(cast.keys())) { const b = new T.Mesh(blobGeo, blobMat); b.renderOrder = 1; b.userData.cameraPass = true; root.add(b); blobs.set(id, b); }
  const placeBlobs = (t: number) => {
    for (const [id, b] of Array.from(blobs)) {
      const c = cast.get(id)!;
      const hips = c.actor.point("hips"), floor = rootAt(C, id, t).pos[1];
      // wider and darker the nearer his hips are to the floor (on his knees, sitting on the grass)
      const low = clamp(1 - (hips.y - floor - 0.35) / 0.6);
      b.position.set(hips.x, floor + 0.006, hips.z);
      b.scale.setScalar(0.72 + 0.3 * low);
      b.visible = c.actor.root.visible !== false;
    }
  };

  // ── props ──
  const txt: PropText = {
    club: club.name, player: career?.player?.name ?? "The New Signing", surname: career?.player?.surname ?? career?.player?.name?.split(" ").slice(-1)[0] ?? "Signing",
    manager: career?.manager?.name ?? "The Manager", number: career?.player?.number ?? 9, shirt: club.shirt, trim: club.trim,
    rows: [["Seasons", String(script.text?.seasons ?? "3")], ["Weekly wage", script.text?.wage ?? "£2,500"], ["Shirt number", String(career?.player?.number ?? 9)]],
  };
  const sig = makeSignature(txt.player);
  const props = new Map<string, PropObj>();
  const heldOf = new Map<string, HeldProp>();
  const heldProp = (id?: string) => {
    if (!id || !props.has(id)) return undefined;
    let h = heldOf.get(id);
    if (!h) { h = heldPropOf(T, props.get(id)!); heldOf.set(id, h); }
    return h;
  };
  // a prop built from a file (your car) shares its load under this scene's key (carProp.ts)
  const propKey = `d${++directorSeq}`;
  const propEnv = { loader, key: propKey, low: tier === "low" };
  const buildProps = () => {
    for (const p of Array.from(props.values())) { root.remove(p.group); p.dispose(); }
    props.clear(); heldOf.clear();
    for (const s of script.props ?? []) { const p = buildProp(T, kit, s, txt, sig, propEnv); props.set(s.id, p); root.add(p.group); }
  };
  buildProps();
  await Promise.all([...Array.from(props.values()).map((p) => p.ready?.catch((e) => console.error("cut-scene prop failed", e))), set.ready?.catch(() => {})]);
  lap("props");

  const fx = createFx(T, root, tier, script.seed ?? 1);
  const spot = new T.SpotLight("#fff1dc", 0, 18, 0.3, 0.6, 1.2); root.add(spot, spot.target);
  // close-up lighting (a cinematographer's three points): the sun is the key; a cool fill from the
  // other side of the lens so the shadow side of a face keeps its shape; a warm rim from behind
  const faceFill = new T.DirectionalLight("#a9c2ff", 0), faceRim = new T.DirectionalLight("#ffd09a", 0);
  if (talk) root.add(talk.key); else root.add(faceFill, faceFill.target, faceRim, faceRim.target);
  /** Does the sun reach him there? (Only what casts a shadow stops it, as in the picture.) */
  const sunSeen = new Map<string, boolean>();
  const sunlit = (f: LitFace) => {
    if (!prof.shadows) return true;
    const k = `${f.id} ${Math.round(f.at[0] * 4)} ${Math.round(f.at[2] * 4)}`;
    if (!sunSeen.has(k)) {
      sightRay.set(v(f.at), v(def.sunDir).normalize()); sightRay.near = 0.3; sightRay.far = 40;
      sunSeen.set(k, !sightRay.intersectObjects(setSolids.filter((x) => x.mesh.castShadow).map((x) => x.mesh), false).length);
    }
    return sunSeen.get(k)!;
  };
  /** The talk's light for this shot: whose it is, and who stands by. */
  /** The way his face points now (the head turns further than the body). */
  const headYaw = (a: CutsceneActor) => {
    const b = a.bone("Head");
    if (!b) return a.root.rotation.y;
    const h = b.getWorldPosition(new T.Vector3()), e = a.point("eyes").sub(h), k = Math.hypot(e.x, e.z);
    return k > 0.02 ? Math.atan2(e.x, e.z) : a.root.rotation.y;
  };
  const lightTalk = (shot: ShotSpec | null, look: Vec3) => {
    talk!.people(persons());
    const faces: LitFace[] = [];
    for (const c of Array.from(cast.values())) { if (c.id.startsWith("by:")) continue; const h = c.actor.point("head"); if (Math.hypot(h.x - look[0], h.z - look[2]) < 4) faces.push({ id: c.id, at: [h.x, h.y - 0.1, h.z], yaw: headYaw(c.actor) }); }
    return talk!.frame({ faces, on: shot && "actor" in shot.subject ? shot.subject.actor : null, camera: camera.position.toArray() as Vec3, sunDir: def.sunDir, sunlit });
  };

  // overlay: letterbox bars and fades, drawn after the style pass
  const ovScene = new T.Scene();
  const ovCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const barMat = new T.MeshBasicMaterial({ color: "#000000", depthTest: false });
  const fadeMat = new T.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0, depthTest: false });
  const barTop = new T.Mesh(new T.PlaneGeometry(2, 1), barMat), barBot = new T.Mesh(new T.PlaneGeometry(2, 1), barMat);
  const fadeQ = new T.Mesh(new T.PlaneGeometry(2, 2), fadeMat);
  ovScene.add(barTop, barBot, fadeQ);

  // ── posing one moment ──
  const v = (p: Vec3) => new T.Vector3(p[0], p[1], p[2]);
  const actorLocal = (id: string, t: number, l: Vec3) => {
    const r = rootAt(C, id, t);
    const c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    return new T.Vector3(r.pos[0] + l[0] * c + l[2] * s, r.pos[1] + l[1], r.pos[2] - l[0] * s + l[2] * c);
  };
  const localDir = (id: string, t: number, d: Vec3) => {
    const r = rootAt(C, id, t);
    const c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    return new T.Vector3(d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c).normalize();
  };
  const propWorld = (id: string, handle?: string) => {
    const p = props.get(id);
    if (!p) return null;
    p.group.updateMatrixWorld(true);
    const h = (handle ? p.handles[handle] : undefined) ?? p.handles.grip ?? [0, 0, 0];
    return v(h).applyMatrix4(p.group.matrixWorld);
  };
  /** A target's world point now (after the actors are posed). */
  const targetPoint = (tg: Target, t: number): any => {
    if ("actor" in tg) {
      const a = cast.get(tg.actor);
      if (!a) return new T.Vector3();
      if (tg.local) return actorLocal(tg.actor, t, tg.local);
      return a.actor.point(tg.part ?? "head");
    }
    if ("prop" in tg) return propWorld(tg.prop, tg.handle) ?? new T.Vector3();
    if ("mark" in tg) { const p = resolvePoint(C.loc, tg.mark); return new T.Vector3(p[0], p[1] + (tg.y ?? 0), p[2]); }
    if ("point" in tg) return v(tg.point);
    return camera.position.clone();
  };

  const tracksOf = <K extends string>(id: string, type: K) => (C.byActor.get(id) ?? []).filter((x) => x.type === type) as any[];
  /**
   * HIS HABIT WHILE HE WALKS (Harry: "no variations… no life in their faces, everyone static"; people/life.ts
   * Habit): on a walk of 2.5 s or more, once, at his own moment, for up to 2.2 s: a glance at the man beside him, a
   * look up at the stands, a clap, a pull at his sleeve, a wave. Never "you", never over anything the script asks of
   * him (a pose, a reach, a look of his own), so a story's beats are untouched. From t and his id alone.
   */
  const habitAt = (id: string, t: number): { habit: string; w: number; local: number } | null => {
    if (id === script.cast.find((m) => m.role === "you")?.id || id === "you") return null;
    const own = ownMotion(id);
    if (own.habit === "none") return null;
    const mv = (tracksOf(id, "move") as { at: number; dur: number; gait?: string }[]).find((m) => t >= m.at && t <= m.at + m.dur && m.dur >= 2.5 && m.gait !== "none");
    if (!mv) return null;
    const at = mv.at + own.habitAt * mv.dur, len = Math.min(2.2, mv.dur * 0.4);
    const w = trackWeight({ at, dur: len, blendIn: 0.35, blendOut: 0.4 }, t);
    if (w <= 0) return null;
    const busy = (k: string) => (tracksOf(id, k) as { at: number; dur?: number; blendIn?: number; blendOut?: number }[]).some((x) => trackWeight(x, t, 0.3, 0.35) > 0.05);
    if (busy("pose") || busy("reach") || busy("look")) return null;
    return { habit: own.habit, w, local: t - at };
  };

  /** Hold the tool's grip point (not the wrist) on `want` (hold.ts). */
  const toolTo = (a: CutsceneActor, hand: "L" | "R", grip: any, want: any, along: any, palm: any, pole: any, w: number) => gripTo(T, a, hand, grip, want, along, palm, pole, w);

  // prop states from the prop tracks
  const propTracks = C.tracks.filter((x): x is PropTrack => x.type === "prop");
  const propRest = new Map<string, { pos: Vec3; yaw: number; visible: boolean }>();
  for (const s of script.props ?? []) propRest.set(s.id, { pos: s.at !== undefined ? resolvePoint(C.loc, s.at) : [0, -50, 0], yaw: ((s.yaw ?? 0) * Math.PI) / 180, visible: s.at !== undefined });

  const traceProgress = new Map<string, number>();
  /** Whole performances (ClipTrack.raw): nothing of the director's own is laid over a body playing one. */
  const rawClips = new Set(C.tracks.flatMap((x) => (x.type === "clip" && x.raw ? [`${x.actor}|${x.clip}`] : [])));
  const performing = new Set<string>();

  const poseActors = (t: number) => {
    traceProgress.clear();
    // 1. bodies: clips, root, holds
    for (const c of Array.from(cast.values())) {
      const a = c.actor;
      a.beginFrame();
      const cs = clipsAt(C, c.id, t, (n) => c.clipSet.has(n), (n) => a.clipDuration(n), c.role, c.body, (n) => a.groundSpeed?.(n));
      a.poseClips(cs.entries);
      const r = rootAt(C, c.id, t);
      a.setRoot(r.pos, r.yaw);
      performing.delete(c.id);
      if (rawClips.size && cs.entries.reduce((s, e) => s + (rawClips.has(`${c.id}|${e[0]}`) ? e[2] : 0), 0) > 0.5) {
        performing.add(c.id); a.headFromClip = true;
        continue;
      }
      const inPlace = cs.entries.reduce((s, e) => s + (IN_PLACE.has(e[0]) ? e[2] : 0), 0);
      if (inPlace > 0 && (a as any).hipsInPlace) (a as any).hipsInPlace(Math.min(1, inPlace));
      const sitW = cs.entries.reduce((s, e) => s + (SITS.has(e[0]) ? e[2] : 0), 0);
      if (sitW < 0.5) a.plantFeet(1 - sitW * 2);
      if (cs.upright > 0) a.lean(-0.2 * cs.upright);
      // getting up, the clip folds him far forward (two men at one desk would meet head to head): keep the back nearer upright
      const riseW = cs.entries.reduce((s, e) => s + (e[0] === "sitdown" ? e[2] : 0), 0);
      if (riseW > 0.05) {
        const nk = a.bone("neck"), hp = a.bone("Hips");
        const f = new T.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw));
        for (let i = 0; i < 4 && nk && hp; i++) {
          const d = new T.Vector3().setFromMatrixPosition(nk.matrixWorld).sub(new T.Vector3().setFromMatrixPosition(hp.matrixWorld));
          const bend = Math.atan2(d.dot(f), d.y);
          if (bend <= 0.2) break;
          a.lean(-(bend - 0.2) * Math.min(1, riseW * 1.5));
          a.root.updateMatrixWorld(true);
        }
      }
      const seed = actorSeed(c.id);
      const ctx: PoseCtx = { T, t, local: 0, yaw: r.yaw, root: [a.root.position.x, a.root.position.y, a.root.position.z], seed, floorY: r.pos[1] };
      // a few degrees of sway with overlap on every arm, so nobody stands with dead arms (fluid.ts)
      // his own carriage and arm swing (timeline.ts ownMotion), and his breathing: a line of men is not one man copied
      const own = ownMotion(c.id);
      if (sitW < 0.5) a.lean(own.lean + 0.012 * Math.sin(t * 1.5 * own.rate + seed * 3), own.side);
      // THE ODD LEAN (round 2, Harry on the walk-out's low shot): the brisker walk (walk_confident) is captured
      // leaning back 6 to 9 degrees, and his own carriage could add to it: a man walking out leaning back reads
      // as odd. Standing or walking, the back is kept between 3 degrees back and 8 forward.
      if (sitW < 0.5 && !(tracksOf(c.id, "pose") as PoseTrack[]).some((pt) => KNEELS.has(pt.pose) && trackWeight(pt, t, 0.3, 0.35) > 0)) {
        const nk = a.bone("neck"), hp = a.bone("Hips");
        if (nk && hp) {
          a.root.updateMatrixWorld(true);
          const f = new T.Vector3(Math.sin(r.yaw), 0, Math.cos(r.yaw));
          const d = new T.Vector3().setFromMatrixPosition(nk.matrixWorld).sub(new T.Vector3().setFromMatrixPosition(hp.matrixWorld));
          const bend = Math.atan2(d.dot(f), d.y);
          if (bend < -0.052) a.lean(-0.052 - bend);
          else if (bend > 0.14) a.lean(0.14 - bend);
        }
      }
      liveArms(a, ctx, own.arms);
      // his habit, the hands' part (a clap, a wave, a pull at the sleeve)
      const hab = habitAt(c.id, t);
      if (hab?.habit === "clap") applyPose(a, "applaud", hab.w * 0.85, { ...ctx, local: hab.local });
      else if (hab?.habit === "wave") applyPose(a, "salute-crowd", hab.w * 0.9, { ...ctx, local: hab.local });
      else if (hab?.habit === "sleeve") {
        a.root.updateMatrixWorld(true);
        const hl = a.point("hand.L"), sl = a.point("shoulder.L");
        a.reach("R", hl.clone().add(sl.clone().sub(hl).normalize().multiplyScalar(0.07)), null, null, hab.w * 0.85);
        a.hand("R", "pinch", hab.w);
      }
      for (const pt of tracksOf(c.id, "pose") as PoseTrack[]) {
        const amt = pt.amount ?? 1;
        const w = trackWeight(pt, t, 0.3, 0.35) * amt;
        // overlap (fluid.ts): the forearm and the hand blend on and off a beat after the upper arm
        const lag = FLUID_ON.on ? { lower: trackWeight(pt, t - OVERLAP.lower, 0.3, 0.35) * amt, hand: trackWeight(pt, t - OVERLAP.hand, 0.3, 0.35) * amt } : undefined;
        if (w > 0 || (lag && lag.lower > 0)) applyPose(a, pt.pose, w, { ...ctx, local: t - pt.at, lag, prop: heldProp(pt.prop) });
      }
      if (cs.upright > 0) a.lookAt(actorLocal(c.id, t, [0, 1.62, 6]), 0.8 * cs.upright);
      // GROUND CONTACT (20 Nov 2026: the knee slide floated off the grass, and sank through it as it blended in)
      let kneelW = 0;
      for (const pt of tracksOf(c.id, "pose") as PoseTrack[]) if (KNEELS.has(pt.pose)) kneelW = Math.max(kneelW, trackWeight(pt, t, 0.3, 0.35) * (pt.amount ?? 1));
      if (sitW < 0.5) groundContact(a, r.pos[1], Math.min(1, kneelW * 1.5));
      else seatedFeet(a, r.yaw, r.pos[1] < 0.15 ? 0 : r.pos[1], smooth((sitW - 0.5) / 0.4));
    }
    // 2. props at rest / placed (so reaches for them see where they are)
    placeProps(t, "rest");
    // 3. reaches, traces, hands
    for (const c of Array.from(cast.values())) {
      const a = c.actor;
      for (const rt of tracksOf(c.id, "reach") as ReachTrack[]) {
        const w = trackWeight(rt, t, 0.35, 0.35);
        const lag = FLUID_ON.on && !rt.toolGrip ? { lower: trackWeight(rt, t - OVERLAP.lower, 0.35, 0.35), hand: trackWeight(rt, t - OVERLAP.hand, 0.35, 0.35) } : undefined;
        if (w <= 0 && !(lag && lag.lower > 0)) continue;
        let p = targetPoint(rt.target, t);
        if (rt.offset) p = p.clone().add(v(rt.offset));
        // a hand held to a spot on his own body (on the desk, on a knee) breathes and sways with him (fluid.ts)
        if (FLUID_ON.on && "actor" in rt.target && rt.target.actor === c.id && rt.target.local) {
          const d = liveDrift(t, actorSeed(c.id) + (rt.hand === "L" ? 0.3 : 0.47));
          p = p.clone().add(localDir(c.id, t, [d[0], 0, d[2]]).multiplyScalar(Math.hypot(d[0], d[2]))).add(new T.Vector3(0, d[1], 0));
        }
        if (rt.pump) p = p.clone().add(new T.Vector3(0, Math.sin((t - rt.at) * Math.PI * 2 * rt.pump[1]) * rt.pump[0] * smooth((t - rt.at) / 0.4), 0));
        const along = rt.along ? localDir(c.id, t, rt.along) : null;
        const palm = rt.palm ? localDir(c.id, t, rt.palm) : null;
        const pole = rt.pole ? localDir(c.id, t, rt.pole) : undefined;
        if (rt.grip) a.hand(rt.hand, rt.grip, w);
        if (rt.toolGrip && rt.grip) toolTo(a, rt.hand, rt.grip, p, along, palm, pole, w);
        else a.reach(rt.hand, p, along, palm, w, pole, lag);
      }
      for (const tr of tracksOf(c.id, "trace") as TraceTrack[]) traceOne(c, tr, t);
      for (const ht of tracksOf(c.id, "hand") as HandTrack[]) {
        const w = trackWeight({ ...ht, blendOut: 0.2 }, t, ht.blendIn ?? 0.2, 0.2);
        if (w <= 0) continue;
        if (ht.hand === "both" || ht.hand === "L") a.hand("L", ht.pose, w);
        if (ht.hand === "both" || ht.hand === "R") a.hand("R", ht.pose, w);
      }
    }
    // 3b. no arm inside his own body (B5c, Harry: "any body part can't overlap inside another"),
    // except a hand holding a prop: it stays on its handle (B5b's grips)
    if (FLUID_ON.on) for (const c of Array.from(cast.values())) if (!performing.has(c.id)) c.actor.clearArms?.(1, holdingHands(c.id, t));
    // props in hands, so a look at one sees where it is now (placed again at 5., after the fingers)
    placeProps(t, "held");
    // 4. look, face, talk; blinks
    // who has the line now (everyone else's attention goes to him), and the scene's own feeling for a face with none set
    let speakerId: string | null = null;
    for (const c of Array.from(cast.values())) if ((tracksOf(c.id, "speak") as SpeakTrack[]).some((sp) => t >= sp.at && t <= sp.at + sp.dur)) speakerId = c.id;
    const speakerHead = speakerId ? cast.get(speakerId)!.actor.point("eyes").clone() : null;
    const moodFace = MOOD_FACE[script.source?.event?.emotion ?? "calm"] ?? null;
    for (const c of Array.from(cast.values())) {
      const a = c.actor;
      const own = ownMotion(c.id);
      // LIFE (Harry, 20 Nov 2026: "no life in their faces, everyone static"): with no look of his own set, a listener
      // turns to whoever is speaking (his own delay and amount); otherwise the head follows his wandering eyes a
      // little, at his own restless pace. From t and his id alone.
      if (!performing.has(c.id) && !(tracksOf(c.id, "look") as LookTrack[]).some((lt) => trackWeight(lt, t, 0.35, 0.35) > 0.05)) {
        if (speakerHead && speakerId !== c.id) a.lookAt(speakerHead, 0.3 + 0.3 * (own.restless - 0.6) / 0.9);
        else {
          const [hx, hy] = wanderGaze(t * 0.6 * own.restless + own.phase * 40, actorSeed(c.id) * 13 + 5);
          const hd = a.point("head");
          const yw = rootAt(C, c.id, t).yaw + hx * 0.35 + own.head;
          a.lookAt(new T.Vector3(hd.x + Math.sin(yw) * 3, hd.y + hy * 0.5, hd.z + Math.cos(yw) * 3), 0.4);
        }
      }
      if (moodFace && !(tracksOf(c.id, "face") as FaceTrack[]).some((ft) => t >= ft.at && t <= ft.at + (ft.dur ?? 999))) a.setExpression(moodFace, 0.55);
      // his habit, the eyes' part: a look up at the stands, a glance at the nearest man
      const hab = habitAt(c.id, t);
      if (hab?.habit === "look-up") { const hd = a.point("head"), yw = rootAt(C, c.id, t).yaw + own.head * 3; a.lookAt(new T.Vector3(hd.x + Math.sin(yw) * 4, hd.y + 3.2, hd.z + Math.cos(yw) * 4), hab.w * 0.8); }
      else if (hab?.habit === "glance") {
        const me = a.point("head");
        let best: CutsceneActor | null = null, bd = 9;
        for (const o of Array.from(cast.values())) { if (o.id === c.id) continue; const d = o.actor.point("head").distanceTo(me); if (d < bd) { bd = d; best = o.actor; } }
        if (best) a.lookAt(best.point("eyes"), hab.w * 0.75);
      }
      // SMALL CHANGES IN HIS FACE (Harry: "no life in their faces"): with no face of his own set, every few seconds
      // (his own rhythm) a flicker of something, a third strength, then back: a half smile, a focus, a set jaw
      if (!(tracksOf(c.id, "face") as FaceTrack[]).some((ft) => t >= ft.at && t <= ft.at + (ft.dur ?? 999))) {
        const per = 4.2 + 2.6 * own.rate, u = t / per + own.phase * 3.1, slot = Math.floor(u), f = u - slot;
        const pickF = MICRO_FACES[(slot * 7 + Math.floor(own.phase * 97)) % MICRO_FACES.length];
        const bump = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (f - 0.35) / 0.4))));
        if (pickF && bump > 0) a.setExpression(pickF, 0.35 * bump);
      }
      for (const lt of tracksOf(c.id, "look") as LookTrack[]) {
        const w = trackWeight(lt, t, 0.35, 0.35) * (lt.amount ?? 1);
        if (w > 0) a.lookAt(targetPoint(lt.target, t), w);
      }
      for (const ft of tracksOf(c.id, "face") as FaceTrack[]) {
        const w = trackWeight({ at: ft.at, dur: ft.dur ?? 999, blendIn: ft.blendIn ?? 0.25, blendOut: 0.25 }, t);
        if (w > 0) a.setExpression(ft.expression, (ft.amount ?? 1) * w);
      }
      const sp = (tracksOf(c.id, "speak") as SpeakTrack[]).find((s) => t >= s.at && t <= s.at + s.dur);
      const vl = sp?.cue ? VOICE_LINES[sp.cue] : null;
      // a recorded line: the mouth follows its loudness; otherwise a talking rhythm
      a.setMouth(!sp ? 0 : vl ? vl.env[Math.min(vl.env.length - 1, Math.max(0, Math.floor((t - sp.at) * 30)))] ?? 0 : 0.5 + 0.5 * noise1(t * 9, c.id.length));
      // blinks at uneven times, and the eyes wander a little between looks (less while he talks or looks at someone)
      // (his own blink times: an id's length and first letter gave every "mate…" the same blinks)
      const seed = (script.seed ?? 1) * 31 + actorSeed(c.id) * 97;
      a.setBlink(blinkAt(t * own.restless, seed));
      const looking = (tracksOf(c.id, "look") as LookTrack[]).some((lt) => trackWeight(lt, t, 0.35, 0.35) > 0.3);
      const [gx, gy] = wanderGaze(t, seed);
      a.setGaze?.(gx, gy, sp || looking ? 0.3 : 0.75);
      a.endFrame();
      // a live talk's own face: every brow, lid and lip by number, over the named ones
      const own2 = (tracksOf(c.id, "face") as FaceTrack[]).find((ft) => ft.numbers && t >= ft.at);
      if (own2 && a.person) { toonFaceOf(a.person as never)?.set({ face: own2.numbers }); if (talk) moveSkin(a.person, own2.numbers!); }
    }
    // 5. props in hands
    placeProps(t, "held");
    placeBlobs(t);
  };

  /**
   * GROUND CONTACT: nobody's knees or toes go through the floor (a hold blending in lowered him before his
   * legs had bent), and on his knees (a kneel, a knee slide) his knees and shins rest ON it, not above it.
   * Measured on the joints: a knee's front is KNEE_R in front of its joint, a toe's underside TOE_R.
   */
  const groundContact = (a: CutsceneActor, floorY: number, kneelW: number) => {
    a.root.updateMatrixWorld(true);
    const jy = (n: string, r: number) => { const b = a.bone(n); return b ? new T.Vector3().setFromMatrixPosition(b.matrixWorld).y - r : Infinity; };
    const knee = Math.min(jy("LeftLeg", GROUND.knee), jy("RightLeg", GROUND.knee));
    const low = Math.min(knee, jy("LeftToeBase", GROUND.toe), jy("RightToeBase", GROUND.toe));
    if (!isFinite(low)) return;
    let dy = 0;
    if (low < floorY - 0.004) dy = floorY - low;
    else if (kneelW > 0 && isFinite(knee) && knee > floorY + 0.004) dy = -(knee - floorY) * kneelW;
    if (dy) { a.root.position.y += dy; a.root.updateMatrixWorld(true); }
  };

  /**
   * SEATED LEGS (Harry, 20 Nov 2026: "in the press conference, his legs are scrunched up when he sits down").
   * Whatever the chair's height, each foot goes flat on the floor and the leg is laid out as a seated man's:
   * a chair at least his shin's height, the shin straight down and the thigh sloping down to the knee; a lower
   * one, the thigh level and the foot forward. The clip's hip stays where it sat; only the legs move.
   */
  const seatedFeet = (a: CutsceneActor, yaw: number, floorY: number, w: number) => {
    if (w <= 0) return;
    a.root.updateMatrixWorld(true);
    const P = (n: string) => { const b = a.bone(n); return b ? new T.Vector3().setFromMatrixPosition(b.matrixWorld) : null; };
    const fwd = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    for (const [S, sg] of [["Left", 1], ["Right", -1]] as const) {
      const hip = P(`${S}UpLeg`), knee = P(`${S}Leg`), ank = P(`${S}Foot`), toe = P(`${S}ToeBase`);
      if (!hip || !knee || !ank || !toe) continue;
      const thigh = hip.distanceTo(knee), shin = knee.distanceTo(ank);
      // the ankle's height over the floor when the foot is flat (its toe joint just off the floor)
      const ankleH = Math.max(0.06, ank.y - toe.y) + GROUND.toe;
      const D = hip.y - (floorY + ankleH);
      let ahead: number;
      if (D >= shin) ahead = Math.sqrt(Math.max(0, thigh * thigh - (D - shin) * (D - shin)));
      else ahead = thigh + Math.sqrt(Math.max(0, shin * shin - D * D)) * 0.6;
      const side = new T.Vector3(fwd.z, 0, -fwd.x).multiplyScalar(sg);
      // across: as the clip had it, a little outside the hip (knees apart as a seated man's are)
      const across = Math.max(0.02, ank.clone().sub(hip).dot(side)) * 0.5 + 0.03;
      const want = hip.clone().add(fwd.clone().multiplyScalar(ahead)).add(side.clone().multiplyScalar(across));
      want.y = floorY + ankleH;
      a.reachFoot(S === "Left" ? "L" : "R", want, w, fwd.clone().add(new T.Vector3(0, 0.6, 0)).normalize());
      // the foot flat: turned about his left-right line until the toe joint is down on the floor
      a.root.updateMatrixWorld(true);
      const fb = a.bone(`${S}Foot`), A2 = P(`${S}Foot`), T2 = P(`${S}ToeBase`);
      if (fb && A2 && T2) {
        const len = A2.distanceTo(T2);
        const drop = Math.asin(clamp((T2.y - (floorY + GROUND.toe)) / Math.max(len, 0.05), -1, 1));
        const axis = new T.Vector3(fwd.z, 0, -fwd.x);
        const wq = new T.Quaternion(); fb.getWorldQuaternion(wq);
        const pq = new T.Quaternion(); fb.parent!.getWorldQuaternion(pq);
        // + about (fwd.z, 0, -fwd.x) tips the toe down
        const r = new T.Quaternion().setFromAxisAngle(axis, drop * w);
        fb.quaternion.copy(pq.invert().multiply(r.multiply(wq)));
        fb.updateMatrixWorld(true);
      }
    }
  };

  const traceOne = (c: Cast, tr: TraceTrack, t: number) => {
    const a = c.actor;
    const tool = props.get(tr.tool), surf = props.get(tr.along.prop);
    if (!tool || !surf?.surface) return;
    const lead = tr.leadIn ?? 0.45, out = tr.leadOut ?? 0.5;
    const t0 = tr.at, t3 = tr.at + tr.dur, t1 = t0 + lead, t2 = t3 - out;
    if (t < t0 || t > t3 + 0.35) return;
    const s = surf.paths?.[tr.along.path];
    surf.group.updateMatrixWorld(true);
    const onPaper = (px: number, py: number, lift: number) => v(surf.surface!(330 + (px / 300) * 260, 692 + (py / 60) * 70, lift)).applyMatrix4(surf.group.matrixWorld);
    const restP = propRest.get(tr.tool)!;
    const restTip = v(restP.pos).add(new T.Vector3(0, 0.012, 0));
    let want: any;
    let u = 0;
    if (t < t1) {
      const k = smooth((t - t0) / lead);
      const first = s ? onPaper(s.strokes[0][0][0], s.strokes[0][0][1], 0.006) : restTip;
      want = restTip.clone().lerp(first, k).add(new T.Vector3(0, Math.sin(k * Math.PI) * 0.05, 0));
    } else if (t <= t2) {
      u = clamp((t - t1) / Math.max(0.05, t2 - t1));
      if (s) { const p = signatureAt(s, u); want = onPaper(p.x, p.y, p.down ? 0.0005 : 0.004 + (tr.lift ?? 0.012) * p.lift); }
      else want = restTip;
      traceProgress.set(tr.along.prop, u);
    } else {
      u = 1;
      const k = smooth((t - t2) / out);
      const last = s ? s.strokes[s.strokes.length - 1].slice(-1)[0] : [0, 0];
      want = onPaper(last[0], last[1], 0.004).lerp(restTip, k).add(new T.Vector3(0, Math.sin(k * Math.PI) * 0.05, 0));
      traceProgress.set(tr.along.prop, 1);
    }
    const w = t > t3 ? 1 - smooth((t - t3) / 0.35) : smooth((t - t0) / 0.2);
    const along = localDir(c.id, t, tr.handAlong ?? [0.2, -0.7, 0.68]);
    const palm = localDir(c.id, t, tr.handPalm ?? [0.85, -0.5, -0.1]);
    const pole = localDir(c.id, t, tr.hand === "R" ? [-0.7, -0.6, -0.2] : [0.7, -0.6, -0.2]);
    if (a.holdTool) {
      // B5b: the pen held as a pen is (it lay almost flat along the paper, 9° up): the barrel ~50° up
      // from the paper, back towards his writing shoulder, the back of the hand up and out
      const sx = tr.hand === "R" ? -1 : 1;
      const dir = localDir(c.id, t, tr.toolDir ?? [0.3 * sx, 0.78, -0.55]);
      const up = localDir(c.id, t, tr.toolUp ?? [0.5 * sx, 0.85, -0.1]);
      a.holdTool(tr.hand, "pen", want, dir, up, w, pole);
    } else toolTo(a, tr.hand, "pen", want, along, palm, pole, w);
  };

  /** Which of an actor's hands hold a prop at t (attached to that hand, or a pose with both hands on it): B5c's arm clearance leaves those alone. */
  const holdingHands = (id: string, t: number): { L: boolean; R: boolean } => {
    const out = { L: false, R: false };
    for (const pid of Array.from(props.keys())) {
      let hand: "L" | "R" | null = null;
      for (const pt of propTracks) {
        if (pt.prop !== pid || pt.at > t) continue;
        if (pt.action === "attach") hand = pt.actor === id && !pt.part ? (pt.hand ?? "R") : null;
        else if (pt.action === "detach" || pt.action === "place") hand = null;
      }
      if (hand) out[hand] = true;
    }
    for (const pt of tracksOf(id, "pose") as PoseTrack[]) if (pt.prop && trackWeight(pt, t) > 0) { out.L = true; out.R = true; }
    return out;
  };
  /** Is this prop in someone's hands at t (attached, or a two-hand hold)? */
  const propHeldAt = (pid: string, t: number): boolean => {
    let held = false;
    for (const pt of propTracks) {
      if (pt.prop !== pid || pt.at > t) continue;
      if (pt.action === "attach") held = true;
      else if (pt.action === "detach" || pt.action === "place") held = false;
    }
    if (held) return true;
    for (const c of Array.from(cast.values())) for (const pt of tracksOf(c.id, "pose") as PoseTrack[]) if (pt.prop === pid && trackWeight(pt, t) > 0) return true;
    return false;
  };
  // ── THE BALL AT HIS FEET (Harry, 20 Nov 2026: "the ball doesn't really actually go where his feet are") ──
  // A dribble track's touches are measured once, before the first frame, from the dribbler's own pose: each
  // time the touching foot swings furthest forward the ball is against its toe, and at the end (the strike's
  // contact) against the striking foot. Between touches it rolls ahead, slowing. A real-size ball (RUL-3D-006).
  const BALL_R = 0.11;
  const dribblePaths = new Map<PropTrack, { t: number[]; p: Vec3[] } | null>();
  const toeOf = (actor: string, foot: "L" | "R") => {
    const a = cast.get(actor)?.actor;
    const S = foot === "R" ? "Right" : "Left";
    return a?.bone(`${S}ToeBase`) ?? a?.bone(`${S}Foot`) ?? null;
  };
  const measureDribbles = () => {
    for (const pt of propTracks) {
      if (pt.action !== "dribble" || !pt.actor || !cast.has(pt.actor)) continue;
      const foot = pt.foot ?? "R", dur = pt.dur ?? 1, id = pt.actor, end = pt.at + dur;
      // each foot's reach forward of him, every frame of the run
      const ts: number[] = [], fw: Record<"L" | "R", number[]> = { L: [], R: [] };
      const fwOf = (f: "L" | "R", tt: number) => {
        const toe = toeOf(id, f), r = rootAt(C, id, tt);
        if (!toe) return 0;
        const q = new T.Vector3().setFromMatrixPosition(toe.matrixWorld);
        return (q.x - r.pos[0]) * Math.sin(r.yaw) + (q.z - r.pos[2]) * Math.cos(r.yaw);
      };
      for (let k = 0; k <= Math.ceil(dur * 30); k++) {
        const tt = Math.min(end, pt.at + k / 30);
        poseActors(tt);
        ts.push(tt); fw.L.push(fwOf("L", tt)); fw.R.push(fwOf("R", tt));
      }
      // a touch: a foot furthest forward in its swing, every step, either foot (close control; not in the
      // last 0.3 s: the strike is next)
      const touches: [number, "L" | "R"][] = [];
      for (const f of ["L", "R"] as const) {
        const w = fw[f];
        for (let k = 1; k < w.length - 1; k++) if (w[k] >= w[k - 1] && w[k] > w[k + 1] && ts[k] < end - 0.3) touches.push([ts[k], f]);
      }
      touches.sort((a, b) => a[0] - b[0]);
      const out = { t: [] as number[], p: [] as Vec3[] };
      // the strike: the ball against the striking foot at `end` itself (the beat's contact is the shot clip's
      // own measured contact, beats.ts STRIKE_CONTACT)
      for (const [tt, f] of [...touches, [end, foot] as [number, "L" | "R"]]) {
        poseActors(tt);
        const toe = toeOf(id, f);
        if (!toe) continue;
        const r = rootAt(C, id, tt);
        const q = new T.Vector3().setFromMatrixPosition(toe.matrixWorld);
        // in front of his toe for a touch; for the strike, the ball's middle just ahead of the toe joint (the laces meet it)
        // (round 2, Harry: "the ball doesn't really actually go where his feet are": it ran ~0.5 m ahead between
        // touches) the ball against the toe at each touch, never a ball's width out in front
        const ahead = tt === end ? 0.07 : BALL_R + 0.005;
        out.t.push(tt); out.p.push([q.x + Math.sin(r.yaw) * ahead, r.pos[1] + BALL_R, q.z + Math.cos(r.yaw) * ahead]);
      }
      dribblePaths.set(pt, out.t.length ? out : null);
    }
  };
  /** Where a dribbled ball is at t (null: no path), and its roll (axis + angle). */
  const dribbleAt = (pt: PropTrack, t: number, from: Vec3): { pos: Vec3; roll: [number, number, number, number] } | null => {
    const path = dribblePaths.get(pt);
    if (!path) return null;
    const T0 = [pt.at, ...path.t], P0: Vec3[] = [[from[0], (path.p[0]?.[1] ?? BALL_R), from[2]], ...path.p];
    let i = 0;
    while (i < T0.length - 2 && t >= T0[i + 1]) i++;
    const a = P0[i], b = P0[i + 1] ?? P0[i];
    const k = clamp((t - T0[i]) / Math.max(0.01, (T0[i + 1] ?? T0[i]) - T0[i]));
    // knocked on: a little faster off the foot, slowing as he catches it up (never far ahead of him)
    // (at his own pace between touches, not front-loaded: a front-loaded roll put it half a metre ahead of his feet mid-stride)
    const e = i === 0 ? smooth(k) : k;
    const pos: Vec3 = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
    let dist = 0;
    for (let j = 0; j < i; j++) dist += Math.hypot(P0[j + 1][0] - P0[j][0], P0[j + 1][2] - P0[j][2]);
    dist += Math.hypot(b[0] - a[0], b[2] - a[2]) * e;
    const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1;
    return { pos, roll: [dz / L, 0, -dx / L, dist / BALL_R] };
  };

  const placeProps = (t: number, phase: "rest" | "held") => {
    for (const [id, p] of Array.from(props)) {
      let st: { pos: Vec3; yaw: number; visible: boolean; roll?: [number, number, number, number] } = { ...propRest.get(id)! };
      let held: { actor: string; hand?: "L" | "R"; part?: string; at: number; dur: number; from?: any } | null = null;
      for (const pt of propTracks) {
        if (pt.prop !== id || pt.at > t) continue;
        if (pt.action === "attach") held = { actor: pt.actor!, hand: pt.hand, part: pt.part, at: pt.at, dur: pt.dur ?? 0.12 };
        else if (pt.action === "detach" || pt.action === "place") {
          held = null;
          if (pt.to !== undefined) {
            const to = resolvePoint(C.loc, pt.to);
            const yaw = pt.yaw !== undefined ? (pt.yaw * Math.PI) / 180 : typeof pt.to === "string" ? (C.loc.marks[pt.to]?.yaw ?? st.yaw) : st.yaw;
            const k = pt.dur ? smooth((t - pt.at) / pt.dur) : 1;
            const kk = pt.arc ? clamp((t - pt.at) / Math.max(0.01, pt.dur ?? 0.01)) : k;
            st = { pos: [st.pos[0] + (to[0] - st.pos[0]) * kk, st.pos[1] + (to[1] - st.pos[1]) * kk + (pt.arc ? Math.sin(kk * Math.PI) * pt.arc : 0), st.pos[2] + (to[2] - st.pos[2]) * kk], yaw: lerpAngle(st.yaw, yaw, k), visible: true };
          }
        } else if (pt.action === "dribble") {
          held = null;
          const d = dribbleAt(pt, t, st.pos);
          if (d) st = { pos: d.pos, yaw: st.yaw, visible: true, roll: d.roll };
        } else if (pt.action === "show") st.visible = true;
        else if (pt.action === "hide") st.visible = false;
      }
      // a pose holding it with both hands
      let both: string | null = null;
      for (const c of Array.from(cast.values())) for (const pt of tracksOf(c.id, "pose") as PoseTrack[]) if (pt.prop === id && trackWeight(pt, t) > 0.5) both = c.id;
      if (phase === "rest") {
        if (!held && !both) {
          p.group.visible = st.visible;
          p.group.position.set(...st.pos); p.group.quaternion.setFromAxisAngle(new T.Vector3(0, 1, 0), st.yaw);
          // a ball rolled along the ground turns as it goes (dribble)
          if (st.roll) p.group.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(st.roll[0], st.roll[1], st.roll[2]).normalize(), st.roll[3]));
        }
      } else if (held || both) {
        p.group.visible = true;
        const restQ = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), st.yaw);
        const restPos = v(st.pos);
        let pos: any, q: any;
        if (both) {
          const pl = twoHandPlace(T, cast.get(both)!.actor, p.handles, p.group.scale, rootAt(C, both, t).yaw);
          pos = pl.pos; q = pl.q;
        } else {
          const a = cast.get(held!.actor)!.actor;
          if (held!.part) { pos = a.point(held!.part as any); q = new T.Quaternion(); a.bone("Spine02")?.getWorldQuaternion(q); }
          else {
            // the hand closes on the thing's own size (people/grip.ts), as it settles in
            const thing = p.hold ?? PROP_GRIPS[p.spec.kind];
            if (thing && p.grip !== "pen") a.holding?.(held!.hand ?? "R", thing, smooth((t - held!.at) / Math.max(0.01, held!.dur)));
            const g = a.gripFrame(held!.hand ?? "R", p.grip === "pen" ? "pen" : "grip");
            const Y = g.axis.clone().normalize();
            const Zr = g.up.clone().sub(Y.clone().multiplyScalar(g.up.dot(Y))).normalize();
            const X = new T.Vector3().crossVectors(Y, Zr).normalize();
            q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Zr));
            const h = v(p.handles.grip ?? [0, 0, 0]).multiply(p.group.scale).applyQuaternion(q);
            pos = g.pos.clone().sub(h);
          }
        }
        // ease from where it lay into the hand
        if (held) {
          const k = smooth((t - held.at) / Math.max(0.01, held.dur));
          if (k < 1) { pos = restPos.lerp(pos, k); q = restQ.slerp(q, k); }
        }
        p.group.position.copy(pos); p.group.quaternion.copy(q);
      }
      p.group.updateMatrixWorld(true);
      p.update?.(t);
      if (p.setInk) {
        const u = traceProgress.get(id);
        if (u !== undefined) p.setInk(u, false);
        else {
          // after the trace: fully inked; before: none
          const tr = C.tracks.find((x): x is TraceTrack => x.type === "trace" && x.along.prop === id);
          if (tr) p.setInk(t > tr.at + tr.dur ? 1 : 0, script.text?.stamp === "yes" && t > tr.at + tr.dur + 0.3);
        }
      }
    }
  };

  // ── anchors for each shot: posed once, at the shot's start ──
  const anchorOf = (tg: Target, t: number): Anchor => {
    if ("actor" in tg && cast.has(tg.actor) && !tg.local) {
      const a = cast.get(tg.actor)!.actor;
      const r = rootAt(C, tg.actor, t);
      const head = a.point("head"), chest = a.point("chest"), hips = a.point("hips");
      const toV = (p: any): Vec3 => [p.x, p.y, p.z];
      if (tg.part && tg.part !== "head" && tg.part !== "chest") {
        const p = toV(a.point(tg.part));
        return { pos: [p[0], r.pos[1], p[2]], yaw: r.yaw, head: p, chest: p, hips: p, height: 0.4, thing: true };
      }
      return { pos: [a.root.position.x, a.root.position.y, a.root.position.z], yaw: r.yaw, head: toV(head), chest: toV(chest), hips: toV(hips), height: head.y - a.root.position.y + 0.1 };
    }
    const p = targetPoint(tg, t);
    let q: Vec3 = [p.x, p.y, p.z];
    const yaw = "actor" in tg ? rootAt(C, tg.actor, t).yaw : 0;
    // a prop: its own size, so an insert shows all of it (B5: the trophy insert was a 0.25 m slice)
    let height = 0.4, width: number | undefined;
    if (PHONE_FRAMING_ON.on && "prop" in tg && props.get(tg.prop)?.group) {
      const box = new T.Box3().setFromObject(props.get(tg.prop)!.group);
      if (!box.isEmpty()) {
        const sz = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
        if (Math.max(sz.x, sz.y, sz.z) < 2.5) {
          height = Math.max(0.12, sz.y); width = Math.max(0.12, sz.x, sz.z);
          if (!tg.handle) q = [c.x, c.y, c.z];
        }
      }
    }
    return { pos: [q[0], 0, q[2]], yaw, head: q, chest: q, hips: q, height, width, thing: true };
  };
  /** Where everyone (but the subject) stands at t: things the camera must not sit inside or behind
   *  (heads: at his head height instead, a man passing the lens is a face across the whole phone screen). */
  const bodiesAt = (t: number, except: Set<string>, heads = false): Vec3[] => C.cast.filter((m) => !except.has(m.id)).map((m) => {
    const r = rootAt(C, m.id, t);
    return [r.pos[0], r.pos[1] + (heads ? 1.62 : 1.15), r.pos[2]] as Vec3;
  });
  /** A shot whose camera is inside someone, or has someone right in front of the lens, swings round until it is clear. */
  const clearShot = (spec: CameraTrack["shot"], a: Anchor, b: Anchor | null, t: number, span?: { at: number; dur: number }): CameraTrack["shot"] => {
    if (spec.fixed || spec.rail) return spec;
    // a still camera on a tall phone (B5): checked at the phone's own (wider) framing through its whole
    // shot (heads near the lens), and the second subject counts too unless the shot is of both of
    // them (in "Watches him go" the mentor, the second subject, stood in front of the wider phone camera
    // and walked across it 0.4 s in, his face filling the screen). Elsewhere exactly as before.
    const phone = !!span && PHONE_FRAMING_ON.on && camera.aspect < 1;
    const except = new Set<string>(), exceptNear = new Set<string>();
    for (const tg of [spec.subject, spec.subject2]) if (tg && "actor" in tg) {
      except.add(tg.actor);
      if (tg === spec.subject || spec.preset === "two-shot") exceptNear.add(tg.actor);
    }
    const subj = "actor" in spec.subject && !spec.subject.local ? spec.subject.actor : null;
    const p0 = subj ? rootAt(C, subj, t).pos : null;
    // as before: at t, anyone (but the subjects) standing in the line of sight up to 1.8 m out
    const samples = [{ ts: t, k: 0.5, bodies: bodiesAt(t, except), shift: [0, 0, 0] as Vec3, reach: 1.8, side: 0.45 }];
    // the phone: anyone's head near the lens (1.3 m) and on its line (0.35 m) at any moment of the shot (a
    // face across the screen); a man further out is only a figure in the picture, and a man passing beside
    // the lens is only a shoulder at the edge
    if (phone) {
      for (const f of [0.5, 0.1, 0.3, 0.7, 0.9]) {
        const ts = span!.at + span!.dur * f;
        // its eye follows the subject a little (camPose)
        const p1 = subj && p0 ? rootAt(C, subj, ts).pos : null;
        const shift: Vec3 = p1 && p0 ? [(p1[0] - p0[0]) * 0.7, 0, (p1[2] - p0[2]) * 0.7] : [0, 0, 0];
        samples.push({ ts, k: f, bodies: bodiesAt(ts, exceptNear, true), shift, reach: 1.3, side: 0.35 });
      }
    }
    // the screen shape the check frames for: the phone's own; else 1, as it always was here (anchors were
    // measured before the first resize)
    const asp = phone ? camera.aspect : 1;
    const blocked = (sp: CameraTrack["shot"]) => samples.some((S) => {
      const p = shotPose(sp, a, b, { aspect: asp, k: S.k, t: S.ts, seed: 0 });
      const cam = v(p.pos), look = v(p.look).add(v(S.shift));
      const seg = look.clone().sub(cam); const L = seg.length(); seg.normalize();
      return S.bodies.some((q) => {
        const w = v(q).sub(cam); const along = w.dot(seg);
        if (along < -0.3 || along > Math.min(L * 0.7, S.reach)) return false;
        return w.clone().sub(seg.clone().multiplyScalar(along)).length() < S.side;
      });
    });
    // the set and the props (CAMERA_CLEAR): not inside or right against a solid thing, and the subject in
    // sight past the furniture. A still camera only (a following camera is steered by its subject); an
    // over-the-shoulder shot keeps its shoulder but still may not look through a chair or a plant.
    const subjProp = "prop" in spec.subject ? spec.subject.prop : null;
    const things = (): { mesh: any; box: any; small: boolean }[] => {
      const out = setSolids.slice();
      for (const [pid, pr] of Array.from(props)) {
        if (pid === subjProp || !pr.group?.visible || propHeldAt(pid, t)) continue;
        const box = new T.Box3().setFromObject(pr.group);
        const sz = box.getSize(new T.Vector3());
        // a thing in someone's hands at this moment belongs to the action (the pen, the cup, the shirt)
        if (box.isEmpty() || Math.max(sz.x, sz.y, sz.z) > 3 || Math.max(sz.x, sz.y, sz.z) < 0.3) continue;
        out.push({ mesh: pr.group, box, small: true });
      }
      return out;
    };
    const setBlocked = (sp: CameraTrack["shot"]): number => {
      if (!span || sp.preset === "pov") return 0;
      const TH = things();
      let worst = 0;
      for (const k of [0, 0.5, 1]) {
        const p = shotPose(sp, a, b, { aspect: asp, k, t, seed: 0, bounds: C.loc.bounds });
        const cam = v(p.pos);
        // inside a solid thing
        for (const s of TH) if (s.small && s.box.clone().expandByScalar(0.05).containsPoint(cam)) worst = Math.max(worst, 2);
        // sight lines: to where it looks, and to the subject's head. A thing within `near` of the lens on
        // either line is a blur across the picture; one further out hides the subject.
        const ends = [v(p.look)];
        if (!a.thing) ends.push(v(a.head), v(a.chest));
        const meshes = TH.map((x) => x.mesh);
        for (const e of ends) {
          const d = e.clone().sub(cam); const L = d.length();
          if (L < 0.2) continue;
          sightRay.set(cam, d.normalize()); sightRay.near = 0; sightRay.far = L - CAMERA_CLEAR.sight;
          const hit = sightRay.far > 0.05 ? sightRay.intersectObjects(meshes, true)[0] : null;
          if (hit) worst = Math.max(worst, hit.distance < CAMERA_CLEAR.near ? 2 : 1);
        }
      }
      return worst;
    };
    // LINE OF SIGHT (20 Nov 2026: in the walk-out's stadium shot a rival stood between the lens and you): from
    // a still camera to its subject's chest, nobody else's body within 0.28 m of the line anywhere between
    // (a man near the lens is the check above; here the whole way)
    const hidden = (sp: CameraTrack["shot"]): boolean => {
      if (a.thing || !span) return false;
      return [0.15, 0.5, 0.85].some((f) => {
        const ts = span.at + span.dur * f;
        const p = shotPose(sp, a, b, { aspect: asp, k: f, t: ts, seed: 0 });
        const cam = v(p.pos);
        const now = subj ? rootAt(C, subj, ts).pos : null;
        const tgt = v(a.chest).add(now && p0 ? v([now[0] - p0[0], 0, now[2] - p0[2]]) : new T.Vector3());
        const seg = tgt.clone().sub(cam); const L = seg.length(); seg.normalize();
        return [...bodiesAt(ts, except), ...bodiesAt(ts, except, true)].some((q) => {
          const w = v(q).sub(cam); const along = w.dot(seg);
          if (along < 0.4 || along > L - 0.6) return false;
          return w.clone().sub(seg.clone().multiplyScalar(along)).length() < 0.28;
        });
      });
    };
    // (an insert of a point between people, a handshake, must see it past them too)
    const people = !(spec.preset === "ots" || spec.preset === "pov" || (spec.preset === "insert" && !("point" in spec.subject)));
    const bad = (sp: CameraTrack["shot"]) => (people && blocked(sp) ? 4 : 0) + (people && hidden(sp) ? 3 : 0) + setBlocked(sp);
    let best = spec, bestBad = bad(spec);
    if (!bestBad) return spec;
    // swing round (the near angles first), then a little higher, and take the first clear view; if none is
    // clear, the least blocked (people in the lens count most)
    const turns = spec.preset === "ots" ? [12, -12, 22, -22] : [14, -14, 28, -28, 42, -42, 55, -55, 85, -85, 120, -120];
    for (const rise of [0, 0.3, 0.6]) for (const dy of rise ? [0, ...turns] : turns) {
      const s2 = { ...spec, yaw: (spec.yaw ?? 0) + dy, rise: (spec.rise ?? 0) + rise };
      const bd = bad(s2);
      if (!bd) return s2;
      if (bd < bestBad) { best = s2; bestBad = bd; }
    }
    // people still in the lens from every side: over their heads (as before)
    return bestBad >= 4 ? { ...spec, rise: (spec.rise ?? 0) + 0.8 } : best;
  };
  const anchors = new Map<CameraTrack, { a: Anchor; b: Anchor | null; shot: CameraTrack["shot"] }>();
  const measureAnchors = () => {
    anchors.clear();
    for (const cam of C.cameras) {
      // a subject who travels during the shot: frame where he ends up (he moves into the shot)
      let at = cam.at + 0.02;
      if (cam.shot.move !== "follow" && cam.shot.move !== "track") {
        for (const tg of [cam.shot.subject, cam.shot.subject2]) {
          if (!tg || !("actor" in tg)) continue;
          const p0 = rootAt(C, tg.actor, cam.at).pos, p1 = rootAt(C, tg.actor, cam.at + cam.dur * 0.85).pos;
          if (Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) > 1) at = cam.at + cam.dur * 0.85;
        }
      }
      poseActors(at);
      const a = anchorOf(cam.shot.subject, at), b = cam.shot.subject2 ? anchorOf(cam.shot.subject2, at) : null;
      const still = cam.shot.move !== "follow" && cam.shot.move !== "track";
      anchors.set(cam, { a, b, shot: clearShot(cam.shot, a, b, at, still ? { at: cam.at, dur: cam.dur } : undefined) });
    }
  };
  // the screen's shape before the shots are measured (a tall phone frames wider: clearShot must check that
  // camera); a later resize to a different tall shape measures them again
  camera.aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
  let measuredAspect = camera.aspect;
  measureDribbles();
  measureAnchors();

  /** Where a man is as an operator's eye follows him: the average of his last `lag` seconds. */
  const eased = (id: string, t: number, lag: number): Vec3 => {
    const o3: Vec3 = [0, 0, 0], N = lag > 0 ? 7 : 1;
    for (let i = 0; i < N; i++) { const p = rootAt(C, id, Math.max(0, t - (lag * i) / Math.max(1, N - 1))).pos; o3[0] += p[0] / N; o3[1] += p[1] / N; o3[2] += p[2] / N; }
    return o3;
  };
  const camPose = (cam: CameraTrack, k: number, t: number): ShotPose => {
    const rail = cam.shot.rail;
    if (rail) {
      const w = rail.with, at = w ? eased(w.actor, t, w.lag ?? 0.12) : ([0, 0, 0] as Vec3);
      const q = railPose(rail, t - cam.at, { pos: w?.pos ? at : [0, 0, 0], look: w?.look ? at : [0, 0, 0] }, { aspect: camera.aspect });
      const p = shotPose({ ...cam.shot, rail: undefined, move: "static", fixed: { pos: q.pos, look: q.look } }, anchors.get(cam)!.a, null, { aspect: camera.aspect, k, t, seed: script.seed ?? 1 });
      return { ...p, fov: q.fov, roll: q.roll };
    }
    const live = cam.shot.move === "follow" || cam.shot.move === "track";
    const st = anchors.get(cam)!;
    if (live) {
      const a = anchorOf(cam.shot.subject, t), b = cam.shot.subject2 ? anchorOf(cam.shot.subject2, t) : null;
      return shotPose(clearShot(cam.shot, a, b, t), a, b, { aspect: camera.aspect, k, t, seed: script.seed ?? 1, bounds: C.loc.bounds });
    }
    const ed = edit?.shots?.[C.cameras.indexOf(cam)];
    const p = shotPose(ed ? { ...st.shot, ...ed } : st.shot, st.a, st.b, { aspect: camera.aspect, k, t, seed: script.seed ?? 1, bounds: C.loc.bounds });
    // the camera stands still; its eye keeps on the subject as he moves a little
    if ("actor" in cam.shot.subject && !cam.shot.fixed && !cam.shot.subject.local) {
      const now = anchorOf(cam.shot.subject, t);
      const d: Vec3 = [now.chest[0] - st.a.chest[0], now.chest[1] - st.a.chest[1], now.chest[2] - st.a.chest[2]];
      p.look = [p.look[0] + d[0] * 0.7, p.look[1] + d[1] * 0.7, p.look[2] + d[2] * 0.7];
    }
    return p;
  };

  /**
   * The camera is never inside a person or a held prop (B5: the trophy lift's camera sat inside his
   * arms). Measured on the bodies as posed this frame: a camera nearer than PERSONAL_SPACE to anyone's
   * head, body or arms, or inside a prop's box, backs away along its own line from what it looks at
   * (the framing gets a little wider, never cut off).
   */
  const clearOfPeople = (p: ShotPose): ShotPose => {
    const look = v(p.look);
    const out = v(p.pos).sub(look);
    const d0 = out.length();
    if (d0 < 1e-4) return p;
    out.normalize();
    const segD = (x: any, a: any, b: any) => { const ab = b.clone().sub(a); const k = clamp(x.clone().sub(a).dot(ab) / Math.max(1e-9, ab.lengthSq()), 0, 1); return x.distanceTo(a.clone().addScaledVector(ab, k)); };
    const parts = Array.from(cast.values()).map((c) => {
      const A = c.actor;
      return { head: A.point("head"), chest: A.point("chest"), hips: A.point("hips"), sl: A.point("shoulder.L"), hl: A.point("hand.L"), sr: A.point("shoulder.R"), hr: A.point("hand.R") };
    });
    const boxes: any[] = [];
    for (const pr of Array.from(props.values())) {
      if (!pr.group?.visible) continue;
      const b = new T.Box3().setFromObject(pr.group);
      if (!b.isEmpty() && Math.max(...b.getSize(new T.Vector3()).toArray()) < 2.5) boxes.push(b.expandByScalar(0.06));
    }
    // the set's furniture (CAMERA_CLEAR): never inside a desk, a plant, a board
    for (const s of setSolids) if (s.small) boxes.push(s.box.clone().expandByScalar(0.1));
    const S = PERSONAL_SPACE;
    const clear = (c: any) => parts.every((q) => c.distanceTo(q.head) > S.head && segD(c, q.chest, q.hips) > S.body && segD(c, q.sl, q.hl) > S.arm && segD(c, q.sr, q.hr) > S.arm)
      && boxes.every((b) => !b.containsPoint(c));
    const at = (k: number) => look.clone().addScaledVector(out, d0 * k);
    if (clear(at(1))) return p;
    for (let k = 1.06; k <= 4.01; k *= 1.06) {
      if (clear(at(k))) {
        let q: ShotPose = { ...p, pos: at(k).toArray() as Vec3 };
        if (C.loc.bounds) q = keepInside(q, C.loc.bounds);
        return q;
      }
    }
    return p;
  };

  // ── one frame at t ──
  let lastT = -1;
  const evaluate = (t: number) => {
    poseActors(t);
    // effects
    const act: FxActive[] = [];
    for (const f of C.tracks) {
      if (f.type !== "fx") continue;
      const x = f as FxTrack;
      // turf lies where it fell: kicked up for `dur`, then it stays to the end of the scene
      if (x.fx === "turf") {
        const tg = x.around;
        if (t < x.at || !tg || !("actor" in tg) || !cast.has(tg.actor)) continue;
        const at = (s: number) => { const q = actorLocal(tg.actor, x.at + s, tg.local ?? [0, 0, 0]); return { p: [q.x, q.y, q.z] as [number, number, number], yaw: rootAt(C, tg.actor, x.at + s).yaw }; };
        act.push({ fx: "turf", t, local: t - x.at, w: 1, around: at(0).p, amount: x.amount ?? 1, dur: x.dur, at, width: x.width });
        continue;
      }
      const w = trackWeight({ at: x.at, dur: x.dur, blendIn: 0.3, blendOut: 0.6 }, t);
      if (w <= 0) continue;
      const ar = x.around ? targetPoint(x.around, t) : new T.Vector3(...(C.loc.marks.centre?.pos ?? [0, 0, 0]));
      act.push({ fx: x.fx, t, local: t - x.at, w, around: [ar.x, ar.y, ar.z], amount: x.amount ?? 1, colors: x.colors ?? (x.fx === "confetti" || x.fx === "ticker-tape" ? [club.shirt, club.trim, "#f4c542", club.shirt] : undefined) });
    }
    const speed = act.find((a) => a.fx === "speed-lines");
    kit.setBurst(speed ? speed.w : 0);
    // camera
    const cs = cameraAt(C, t);
    if (cs) {
      let p = camPose(cs.cur, cs.k, t);
      if (cs.prev) p = mixPose(camPose(cs.prev.track, cs.prev.k, t), p, cs.prev.mix);
      if (PHONE_FRAMING_ON.on) p = clearOfPeople(p);
      camera.position.set(...p.pos);
      camera.up.set(Math.sin((p.roll * Math.PI) / 180), Math.cos((p.roll * Math.PI) / 180), 0);
      const fr = edit?.free?.[C.cameras.indexOf(cs.cur)];
      if (fr) { p = { ...p, pos: fr.pos, look: fr.look, roll: 0 }; camera.position.set(...p.pos); camera.up.set(0, 1, 0); }
      camera.lookAt(...p.look);
      lastPose = { pos: p.pos, look: p.look, fov: p.fov };
      if (Math.abs(camera.fov - p.fov) > 1e-3) { camera.fov = p.fov; camera.updateProjectionMatrix(); }
    }
    const { flash } = fx.update(act, camera, def.sunDir);
    // close shots: the face lights on, the cel bands softened (a face in hard bands reads as orange paint)
    let closeK = 0;
    const talkGain = talk ? lightTalk(cs?.cur.shot ?? null, lastPose.look) : 1;
    if (cs) {
      const pr = cs.cur.shot.preset;
      closeK = ["close", "extreme-close", "medium-close"].includes(pr) ? 1 : ["medium", "ots", "profile"].includes(pr) ? 0.6 : 0;
      const sub = cs.cur.shot.subject;
      if (closeK > 0 && "actor" in sub && cast.has(sub.actor)) {
        const head = cast.get(sub.actor)!.actor.point("head");
        const camP = camera.position.clone();
        const toCam = camP.clone().sub(head).setY(0).normalize();
        const right = new T.Vector3(toCam.z, 0, -toCam.x);
        const sunSide = Math.sign(new T.Vector3(def.sunDir[0], 0, def.sunDir[2]).dot(right)) || 1;
        faceFill.position.copy(head).add(right.multiplyScalar(-2.2 * sunSide)).add(toCam.clone().multiplyScalar(1.6)).add(new T.Vector3(0, 0.4, 0));
        faceFill.target.position.copy(head);
        faceRim.position.copy(head).add(toCam.clone().multiplyScalar(-3)).add(new T.Vector3(0, 1.8, 0));
        faceRim.target.position.copy(head);
      }
    }
    if (!talk) { faceFill.intensity = (softLight ? 1.1 : 0.9) * closeK; faceRim.intensity = (softLight ? 0.3 : 1.8) * closeK; }
    def.post.posterMix = basePoster * (1 - 0.65 * closeK);
    // lights
    let expo = 1, sunK = 1;
    spot.intensity = 0;
    for (const l of C.tracks) {
      if (l.type !== "light") continue;
      const x = l as LightTrack;
      const w = trackWeight({ at: x.at, dur: x.dur, blendIn: 0.4, blendOut: 0.4 }, t);
      if (w <= 0) continue;
      if (x.exposure) expo *= 1 + (x.exposure - 1) * w;
      if (x.sun) sunK *= 1 + (x.sun - 1) * w;
      if (x.spot) { const p = targetPoint(x.spot.target, t); spot.intensity = x.spot.intensity * w * 40; spot.color.set(x.spot.color ?? "#fff1dc"); spot.position.set(p.x + 1.5, p.y + 5, p.z + 3); spot.target.position.copy(p); }
    }
    if (edit?.spot && cast.has(edit.spot.actor)) {
      const p = cast.get(edit.spot.actor)!.actor.point("head");
      spot.intensity = edit.spot.intensity * 40; spot.color.set("#fff1dc"); spot.position.set(p.x + 1.5, p.y + 5, p.z + 3); spot.target.position.copy(p);
    }
    def.post.exposure = baseExposure * talkGain * expo * (1 + flash) * (edit?.exposure ?? 1);
    void sunK;
    // the editor's key light: the sun(s) scaled from their styled strength (untouched with no edit)
    if (edit?.keyLight !== undefined || keyEdited) {
      keyEdited = edit?.keyLight !== undefined;
      for (const l of castLights) { if (!keyBase.has(l)) keyBase.set(l, l.intensity); l.intensity = keyBase.get(l)! * (edit?.keyLight ?? 1); }
    }
    // the editor's key light angle and colour (untouched with no edit)
    if (!baseSun) baseSun = [...def.sunDir] as Vec3;
    const ang = ((edit?.keyAngle ?? 0) * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang);
    def.sunDir = edit?.keyAngle ? [baseSun[0] * ca - baseSun[2] * sa, baseSun[1], baseSun[0] * sa + baseSun[2] * ca] : baseSun;
    if (edit?.keyColor || keyColEdited) {
      keyColEdited = !!edit?.keyColor;
      for (const l of castLights) { if (!keyCol.has(l)) keyCol.set(l, l.color.getHex()); if (edit?.keyColor) l.color.set(edit.keyColor); else l.color.setHex(keyCol.get(l)!); }
    }
    // overlay
    const ov = overlayAt(C, t);
    const lb = ov.letterbox;
    barTop.scale.set(1, lb * 0.5 * 2, 1); barTop.position.y = 1 - lb * 0.5;
    barBot.scale.set(1, lb * 0.5 * 2, 1); barBot.position.y = -1 + lb * 0.5;
    barTop.visible = barBot.visible = lb > 0.001;
    fadeMat.opacity = ov.fade; fadeMat.color.set(ov.fadeColor); fadeQ.visible = ov.fade > 0.001;
    o.onOverlay?.({ ...ov, t });
    // the cues since the last frame; at the start (or a replay) the ones at t = 0 too (the tunnel's crowd was never heard)
    const from = lastT >= 0 && t > lastT && t - lastT < 0.5 ? lastT : t < 0.5 && (lastT < 0 || t < lastT) ? -1 : null;
    if (o.onSound && from !== null) for (const s of soundsBetween(C, from, t)) o.onSound(s.cue, s.volume ?? 1);
    lastT = t;
    focus.x = camera.position.x; focus.z = camera.position.z;
  };
  const focus = { x: 0, y: 0, z: 0 };
  let keyEdited = false, keyColEdited = false;
  let baseSun: Vec3 | null = null;
  const keyCol = new Map<any, number>();
  let lastPose: { pos: Vec3; look: Vec3; fov: number } = { pos: [0, 1.6, 5], look: [0, 1.4, 0], fov: 40 };
  const keyBase = new Map<any, number>();
  let baseExposure = def.post.exposure;
  let basePoster = def.post.posterMix;

  const restyle = () => {
    def = resolveDef();
    baseExposure = def.post.exposure; basePoster = def.post.posterMix;
    mood = MOODS[edit?.mood ?? script.set.mood];
    kit.apply(def);
    keyBase.clear(); keyCol.clear(); baseSun = null;
    root.remove(set.group); set.dispose();
    set = buildSet(T, kit, tier, script.set.location, { shirt: club.shirt, trim: club.trim, club: club.name, lamps: talk ? TalkLight.setLamps(mood.lamps) : mood.lamps, seed: script.seed ?? 1, night: (edit?.mood ?? script.set.mood).includes("night"), options: script.set.options, renderer, mood: edit?.mood ?? script.set.mood });
    measureSolids();
    root.add(set.group);
    buildProps();
    kit.stylePeople(persons());
    kit.setBurst(0); kit.setImpact(0);
    sunSeen.clear(); talk?.bind(scene);
  };
  kit.stylePeople(persons());
  talk?.bind(scene); talk?.people(persons());

  const resize = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (PHONE_FRAMING_ON.on && Math.abs(camera.aspect - measuredAspect) > 0.01 && Math.min(camera.aspect, measuredAspect) < 1) {
      measuredAspect = camera.aspect;
      measureAnchors();
    }
  };
  resize();
  let resting = false, over = false; // (set aside: rest() below. Somebody else has the picture then: its size is theirs.)
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { if (!resting) resize(); }) : null;
  ro?.observe(container);

  const duration = script.duration;
  let t = o.holdAt ?? 0, held: number | null = o.holdAt ?? null, ended = false;
  let last = performance.now();
  const draw = (tt: number) => {
    evaluate(tt);
    // shadows round the camera's subject, the sky round the camera
    const cs = cameraAt(C, tt);
    if (cs) { const an = anchors.get(cs.cur); if (an) { focus.x = an.a.pos[0]; focus.z = an.a.pos[2]; } }
    // an operator with a performance: the (small) shadow box goes with him
    if (cs?.cur.shot.rail && "actor" in cs.cur.shot.subject) { const p = rootAt(C, cs.cur.shot.subject.actor, tt).pos; focus.x = p[0]; focus.z = p[2]; }
    // … and so does his lens: in focus on him, the far picture soft (CameraRail.soft)
    const soft = cs?.cur.shot.rail?.soft, man = soft && "actor" in cs!.cur.shot.subject ? cast.get(cs!.cur.shot.subject.actor) : null;
    if (soft && man) { camera.updateMatrixWorld(); const d = -man.actor.point("chest").applyMatrix4(camera.matrixWorldInverse).z; kit.setSoft?.({ near: d + soft.from, far: d + soft.to, size: soft.size }); }
    else kit.setSoft?.(null);
    kit.update(1 / 30, camera, focus);
    set.update(tt, 1 / 30, camera);
    if (o.cutout) { drawCutout(o.cutout.keep); return; }
    kit.render(scene, camera);
    if (barTop.visible || fadeQ.visible) {
      const ac = renderer.autoClear; renderer.autoClear = false;
      renderer.render(ovScene, ovCam);
      renderer.autoClear = ac;
    }
  };
  /** DirectorOptions.cutout: only the kept people and props, on a clear background (the low tier's direct draw). */
  const drawCutout = (keep: string[]) => {
    const kept = new Set<any>();
    for (const id of keep) (cast.get(id)?.actor.root ?? props.get(id)?.group)?.traverse((x: any) => kept.add(x));
    const hidden: any[] = [];
    scene.traverse((x: any) => { if ((x.isMesh || x.isPoints || x.isLine || x.isSprite) && x.visible && !kept.has(x)) { x.visible = false; hidden.push(x); } });
    const fog = scene.fog, bg = scene.background;
    scene.fog = null; scene.background = null;
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = def.post.exposure;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    scene.fog = fog; scene.background = bg;
    for (const x of hidden) x.visible = true;
  };
  const frame = () => {
    const now = performance.now();
    const dt = Math.min(o.wallClock ? 0.25 : 0.05, (now - last) / 1000);
    last = now;
    if (held === null) {
      t = Math.min(duration, t + dt);
      if (t >= duration && !ended) { ended = true; o.onEnd?.(); }
    }
    governed.frame(now);
    if ((nFrame++ % 30) === 0) governed.refreshPeople();
    draw(held ?? t);
  };
  // Its shaders and pictures now, a few milliseconds at a time (25 Dec 2026): they were all built inside the first
  // picture, one long freeze at every change of place. (A cut-out draws its own way; a scene left meanwhile is let go by its caller.)
  lap("rest");
  if (!o.cutout) await kit.compile(scene, camera).catch(() => {});
  lap("shaders");
  // the governor (three3d/governor.ts): slow for 2.5 s → one rung down; the people keep their shadows in a cut scene
  const castLights: any[] = [];
  scene.traverse((x: any) => { if (x.isDirectionalLight && x.castShadow) castLights.push(x); });
  const govern = () => governScene(T, { name: "cut scene", start: tier, renderer, scene, camera, lights: castLights, basePR: renderer.getPixelRatio(), litePeopleCast: true });
  let governed = govern();
  const RENDER_AS = { on: renderer.shadowMap.enabled, type: renderer.shadowMap.type };
  let nFrame = 0;
  renderer.setAnimationLoop(frame);
  // a scene that frameSeek stopped (one made ready before it is needed draws nothing while it waits) runs again
  let stepped = false;
  const go = () => { last = performance.now(); if (stepped) { stepped = false; renderer.setAnimationLoop(frame); } };

  const api: Director = {
    duration, script,
    time: () => held ?? t,
    playing: () => held === null && t < duration,
    seek(s) { held = clamp(s, 0, duration); },
    play() { if (held !== null) { t = held; held = null; } if (t >= duration) t = 0; ended = false; go(); },
    pause() { held = t; },
    replay() { t = 0; held = null; ended = false; go(); },
    skip() { t = duration; held = null; if (!ended) { ended = true; o.onEnd?.(); } },
    setStyle(id) { styleId = id; given = null; restyle(); },
    setStyleDef(d) { given = d; restyle(); },
    cameras: () => C.cameras,
    cameraPose: () => ({ pos: [...lastPose.pos] as Vec3, look: [...lastPose.look] as Vec3, fov: lastPose.fov }),
    partAt: (id, part) => { const a = cast.get(id)?.actor; if (!a) return null; const p = a.point(part as never); return [p.x, p.y, p.z]; },
    openTo: (from, dir) => {
      sightRay.set(v(from), v(dir).normalize()); sightRay.near = 0.05; sightRay.far = 60;
      return sightRay.intersectObjects(setSolids.map((x) => x.mesh), true)[0]?.distance ?? 60;
    },
    blocked: (from, to) => {
      const cam = v(from);
      if (setSolids.some((x) => x.small && x.box.clone().expandByScalar(0.05).containsPoint(cam))) return true;
      const d = v(to).sub(cam), L = d.length();
      if (L < 0.3) return false;
      sightRay.set(cam, d.normalize()); sightRay.near = 0; sightRay.far = L - 0.1;
      return sightRay.intersectObjects(setSolids.map((x) => x.mesh), true).length > 0;
    },
    layout: () => ({
      people: Array.from(cast.values()).map((c) => { const p = c.actor.point("head"); return { id: c.id, x: p.x, z: p.z }; }),
      sunDir: [...def.sunDir] as Vec3,
      bounds: C.loc.bounds,
    }),
    setEdit(e) {
      const moodChanged = (e?.mood ?? script.set.mood) !== (edit?.mood ?? script.set.mood);
      edit = e;
      if (moodChanged) restyle();
    },
    frameSeek(s, now) {
      if (resting || over) return;
      renderer.setAnimationLoop(null); stepped = true; held = clamp(s, 0, duration);
      if (now !== undefined) { governed.frame(now); if ((nFrame++ % 30) === 0) governed.refreshPeople(); }
      draw(held);
    },
    rest() {
      if (resting || over || !shares) return;
      if (tier === "low") { api.dispose(); return; } // (a phone with little memory: closed for good, and wake() says build it again)
      resting = true;
      governed.dispose();
      kit.setActive(false);
      // (the shaders stay: small, and slow to build)
      const keep = new Set<unknown>();
      scene.traverse((x: any) => { for (const m of Array.isArray(x.material) ? x.material : x.material ? [x.material] : []) keep.add(m); });
      hold.release(scene, keep);
    },
    async wake() {
      if (!resting) return !over;
      if (over || !shares) return false;
      flushReleased(); // (gone already, or now: never a few seconds into the scene)
      const again = acquireRenderer(T, container, prof);
      if (again.renderer !== renderer) { again.release(); return false; }
      hold = again;
      renderer.shadowMap.enabled = RENDER_AS.on; renderer.shadowMap.type = RENDER_AS.type;
      kit.setActive(true);
      resize();
      await kit.compile(scene, camera).catch(() => {});
      if (over) return false;
      governed = govern();
      resting = false; last = performance.now();
      return true;
    },
    dispose() {
      if (over) return;
      over = true;
      ro?.disconnect();
      if (!resting) { renderer.setAnimationLoop(null); governed.dispose(); }
      fx.dispose(); people.dispose();
      blobGeo.dispose(); blobMat.dispose(); blobTex.dispose();
      for (const p of Array.from(props.values())) p.dispose();
      set.dispose(); kit.dispose(); talk?.dispose();
      if (propKey) void import("./carProp").then((m) => m.dropCarParts(propKey));
      hold.release(root);
      const w = window as any;
      if (w.__frameStep?.owner === api) delete w.__frameStep;
    },
  };
  // the frame-by-frame filming hook: seek(t) draws exactly that moment
  (window as any).__frameStep = { owner: api, duration, seek: (s: number) => api.frameSeek(s) };
  (window as any).__cutscene = api;
  let dbgGrid: any = null;
  (window as any).__cutsceneDebug = {
    camera, cast, props, T, renderer, rootAt: (id: string, t: number) => rootAt(C, id, t), pose: (s: number) => poseActors(clamp(s, 0, duration)),
    // a still from any camera at second s (the bench's close-ups: front / side / back of one actor); the script's own camera is not changed
    shoot(s: number, pos: Vec3, look: Vec3, fov = 30, hide: string[] = []) {
      renderer.setAnimationLoop(null); held = clamp(s, 0, duration);
      evaluate(held);
      const hidden = hide.map((id) => cast.get(id)?.actor.root).filter(Boolean) as any[];
      for (const r of hidden) r.visible = false;
      // a floor grid under the looked-at spot: 10 cm squares, a bold line every 50 cm (step width can be read off a still)
      if (hide.includes("#grid")) {
        if (!dbgGrid) { dbgGrid = new T.Group(); const a = new T.GridHelper(4, 40, 0xffffff, 0xffffff), b = new T.GridHelper(4, 8, 0xffe14a, 0xffe14a); for (const g of [a, b]) { (g.material as any).depthTest = false; (g.material as any).transparent = true; (g.material as any).opacity = g === a ? 0.45 : 0.9; g.renderOrder = 999; dbgGrid.add(g); } scene.add(dbgGrid); }
        dbgGrid.visible = true; dbgGrid.position.set(Math.round(look[0] * 2) / 2, (cast.values().next().value?.actor.root.position.y ?? 0) + 0.012, Math.round(look[2] * 2) / 2);
      } else if (dbgGrid) dbgGrid.visible = false;
      camera.position.set(pos[0], pos[1], pos[2]); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look[0], look[1], look[2]);
      focus.x = look[0]; focus.z = look[2];
      kit.update(1 / 30, camera, focus); set.update(held, 1 / 30, camera); kit.render(scene, camera);
      for (const r of hidden) r.visible = true;
    },
    part: (id: string, part: string) => { const a = cast.get(id)?.actor; if (!a) return null; const p = a.point(part as never); return [p.x, p.y, p.z]; },
    yaw: (id: string) => { const a = cast.get(id)?.actor; return a ? a.root.rotation.y : 0; },
    dribbles: () => Array.from(dribblePaths.values()),
  };
  return api;
}
