/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * ON FOOT AND BY BIKE, DRAWN (3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "On foot and by bike").
 *
 * Harry, 3 Dec: "why not just make this whole map walkable/bikeable — maybe a good way to have random
 * missions pop up".
 *
 * Lives inside the free drive's own scene (./scene.ts): the same streets, the same renderer, the same loop.
 *   YOU      the shared person (people3d.ts makePerson3d `you`), in your kit, 1.8 m, never resized. Walk and
 *            jog are the capture's own loops on one stride clock (three3d/footballAnims.ts ClipPlayer.loco),
 *            driven by the ground he really covers (./onFoot.ts), so the feet do not slide.
 *   THE BIKE ./bike3d.ts: made in code; the rider's joints are set each frame.
 *   MOMENTS  ./streetMoments.ts (data) played here: the people, the "!" over them, the talk, the small play
 *            (photo, signing, keep-ups, one shot, fetch, a race, carrying a parcel), the goodbye.
 *   PEOPLE   a few pedestrians on your street's pavements (world3d/npc.ts), coarse when far (farBodies.ts).
 *
 * The football here (keep-ups, one shot at two coats) is a 3D toy with its own few lines of ball flight:
 * the "fully 3D games own their physics" exception (RUL-3D-001, RUL-3D-008). Ball size and gravity come
 * from lib/star/play3d/constants.ts; nothing is taken from the match engine.
 *
 * Everything is loaded AFTER the drive is up (the drive never waits for it). In the car with no moment about,
 * only the pedestrians draw (none on Low): measured +6 draws, +7,600 triangles on Medium.
 */
import type { Quality3d } from "../three3d/quality";
import type { Person3D } from "../people3d";
import type { RoadNet } from "./freeRoads";
import type { MapPlace } from "./mapPlaces";
import type { DriveEffect } from "./events";
import { BODY_R, BIKE_R, boxSolid, type Solid, type WalkGround } from "./walkGround";
import { startWalker, stepWalker, startBike, stepBike, type Walker, type Bike } from "./onFoot";
import { TapWalker, makeTapMarker, type XZ } from "../tapWalk";
import { bikeParts, makeBike, captureBase, restoreBase, poseRider, ik2, type BasePose, type BikeRig } from "./bike3d";
import { STREET_MOMENTS, momentById, newMomentClock, dueMoment, endMoment, siteMoment, roadRun, effectWords, CALL_M, IGNORE_M, GIVE_UP_S, type MomentId, type MomentPlay, type MomentSite, type MomentTone, type StreetMoment } from "./streetMoments";
import { BALL_R, G } from "../play3d/constants";
import { blobCanvas } from "../shop3d/textures";

export type FootMode = "car" | "foot" | "bike";
export type WalkCam = "shoulder" | "first" | "wide";

export interface MomentUi {
  id: MomentId; title: string; who: string;
  stage: "waiting" | "called" | "talk" | "answer" | "play" | "result" | "bye";
  lines: string[];
  replies: { label: string; tone: MomentTone }[];
  picked: number;
  answer: string;
  play: MomentPlay;
  hint: string;
  /** Keep-ups done and wanted; the race's countdown (3, 2, 1, 0 = go). */
  count: number; need: number; countdown: number;
  /** The play wants a tap now (keep-ups, the shot). */
  tap: boolean;
  flash: boolean;
  result: string; effect: string;
  /** Metres to them, and whether you can say hello now. */
  distM: number; canTalk: boolean;
}

export interface FootUi {
  ready: boolean;
  mode: FootMode;
  cam: WalkCam;
  /** In the car, stopped, with room to get out. */
  canGetOut: boolean;
  nearCar: boolean;
  nearBike: boolean;
  /** On the bike, slow enough to step off. */
  canStepOff: boolean;
  /** You may not use the stick now (a talk, a photo). */
  frozen: boolean;
  /** A tap to move is on its way. */
  walkingTo: boolean;
  toast: string;
  moment: MomentUi | null;
}

export interface FootMark { k: "car" | "bike" | "moment" | "goal"; x: number; z: number }

export interface FootOpts {
  THREE: any; scene: any; camera: any; loader: any; merge: (gs: any[]) => any;
  tier: Quality3d; outlines: boolean; shadows: boolean;
  net: RoadNet; ground: WalkGround; places: MapPlace[];
  /** Your car, now (it is a thing in the way when you are out of it). */
  car: () => { x: number; z: number; yaw: number; v: number };
  carSize: { w: number; l: number };
  kit: { shirt: string; trim: string }; club: string; seed: number;
  /** Where the bike stands at the start (outside your house). */
  bikeHome: { x: number; z: number; yaw: number };
  /** How high the ground is here: a raised pavement, or 0. */
  floor?: (x: number, z: number) => number;
  /** Your street's pavements (x, z points each): the pedestrians walk them. */
  pavements: XZ[][];
  /** The drive's own list of what changes in the career: a moment's effect is pushed onto it. */
  effects: DriveEffect[];
  /** No moment may start now (a story with a deadline is waiting, the map is open, a call is ringing). */
  held: () => boolean;
  fog: number;
  isDead?: () => boolean;
}

export interface Foot {
  mode: () => FootMode;
  /** Your right hand (what you carry hangs there). */
  hand: () => any | null;
  ready: () => boolean;
  /** One fixed step of you (walking or riding). `go`, `turn`: the bike's thumb. */
  step: (dt: number, input: { go: number; turn: number }) => void;
  /** Once per drawn frame: bodies, the bike, the people, the moment. */
  frame: (dt: number) => void;
  /** The camera while you are out of the car (null: the car's own). */
  cam: (dt: number) => { pos: number[]; look: number[]; fov: number; k: number } | null;
  pos: () => { x: number; z: number; yaw: number; v: number };
  ui: () => FootUi;
  marks: () => FootMark[];
  getOut: () => boolean;
  getIn: () => boolean;
  /** On foot: get on the bike beside you, or bring it to you. On the bike: step off. */
  bike: () => void;
  /** The walking thumb: −1..1 across and down the screen (0, 0 = let go). */
  stick: (sx: number, sy: number) => void;
  /** A tap on the picture (−1..1 across and up, as the camera sees it): walk there. */
  tap: (nx: number, ny: number) => boolean;
  cycleCam: () => void;
  talk: () => void;
  reply: (i: number) => void;
  /** The play's tap (keep-ups, the shot). */
  act: () => void;
  next: () => void;
  /** For the filming checks: start a moment now `ahead` metres in front of you; tap by itself. */
  debug: { spawn: (id: MomentId, ahead?: number) => boolean; auto: (on: boolean) => void; state: () => any; clips: () => string[]; holdCrank: (a: number | null) => void; stats: () => any; walkTo: (x: number, z: number) => boolean; view: (v: { yaw: number; back: number; up: number; lookY?: number; fov?: number } | null) => void; feet: () => number[] | null };
  dispose: () => void;
}

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const yawTo = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, bz - az);

/** How many people the tier may have: the moment's cast (grown-ups, and kids on their own young bodies:
 *  lib/star/people/kids.ts), and pedestrians. */
export const FOOT_PEOPLE: Record<Quality3d, { cast: number; kids: number; peds: number; far: number; cloth: boolean }> = {
  low: { cast: 2, kids: 2, peds: 0, far: 9, cloth: false },
  medium: { cast: 3, kids: 3, peds: 4, far: 11, cloth: true },
  high: { cast: 3, kids: 3, peds: 6, far: 22, cloth: true },
};

export function buildFoot(o: FootOpts): Foot {
  const T = o.THREE, scene = o.scene, ground = o.ground, net = o.net;
  const budget = FOOT_PEOPLE[o.tier];
  const group = new T.Group(); group.name = "foot"; scene.add(group);
  let disposed = false;
  let mode: FootMode = "car";
  let cam: WalkCam = "shoulder";
  let T0 = 0;                       // the clock (s)
  let ready = false;
  let toast = "", toastUntil = 0;
  const say = (s: string, secs = 4) => { toast = s; toastUntil = T0 + secs; };

  // ── you ──
  const W: Walker = startWalker(0, 0, 0); let youY = 0;
  let you: { p: Person3D; play: any; base: BasePose } | null = null;
  let exiting = 0;                  // seconds left of the step out of the car
  let sx = 0, sy = 0;               // the walking thumb
  let camYaw = 0, camSince = 9;     // the walk camera's heading; seconds since the mode changed (for the ease)
  let faceYaw: number | null = null; // while frozen: turn to this
  const walker = new TapWalker();
  const marker = makeTapMarker(T, group);
  // the tapped path: a dashed line on the ground
  const pathGeo = new T.BufferGeometry();
  pathGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(120 * 18), 3)); pathGeo.setDrawRange(0, 0);
  const pathLine = new T.Mesh(pathGeo, new T.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide }));
  pathLine.frustumCulled = false; pathLine.renderOrder = 2; pathLine.visible = false; group.add(pathLine);
  const writePath = (from: XZ, pts: XZ[]) => {
    const A = pathGeo.getAttribute("position"); let n = 0, at = from, carry = 0;
    for (const q of pts) {
      const L = Math.hypot(q[0] - at[0], q[1] - at[1]); if (L < 1e-3) continue;
      const ux = (q[0] - at[0]) / L, uz = (q[1] - at[1]) / L, px = uz * 0.06, pz = -ux * 0.06;
      for (let t = carry; t < L && n < 120; t += 0.7) {
        const x0 = at[0] + ux * t, z0 = at[1] + uz * t, e = Math.min(L, t + 0.35), x1 = at[0] + ux * e, z1 = at[1] + uz * e, y = 0.05;
        A.array.set([x0 + px, y, z0 + pz, x0 - px, y, z0 - pz, x1 + px, y, z1 + pz, x0 - px, y, z0 - pz, x1 - px, y, z1 - pz, x1 + px, y, z1 + pz], n * 18); n++;
      }
      carry = (Math.ceil((L - carry) / 0.7) * 0.7 + carry) - L;
      at = q;
    }
    pathGeo.setDrawRange(0, n * 6); A.needsUpdate = true; pathLine.visible = n > 0;
  };

  // ── the bike ──
  const parts = bikeParts(T, o.merge, o.kit.shirt);
  const bike = makeBike(T, parts, o.shadows);
  group.add(bike.root);
  const BK: Bike = startBike(o.bikeHome.x, o.bikeHome.z, o.bikeHome.yaw);
  let bikeAt: { x: number; z: number; yaw: number } | null = { ...o.bikeHome }; // parked here (null: you are on it)
  bike.park(o.bikeHome.x, o.bikeHome.z, o.bikeHome.yaw);
  let bikePop = 1;                  // it grows in when called to you
  let holdCrank: number | null = null;
  let view: { yaw: number; back: number; up: number; lookY?: number; fov?: number } | null = null; // a fixed look for the stills

  // ── blobs under people (no shadow map below High): one draw for everyone ──
  const blobT = new T.CanvasTexture(blobCanvas()); blobT.colorSpace = T.SRGBColorSpace;
  const blobG = new T.PlaneGeometry(1, 1); blobG.rotateX(-Math.PI / 2);
  const blobs = new T.InstancedMesh(blobG, new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity: 0.6 }), 14);
  blobs.frustumCulled = false; blobs.renderOrder = 2; blobs.count = 0; group.add(blobs);
  const M4 = new T.Matrix4();

  // ── the moment's marks: the "!" over them, the ring and beam at a target ──
  const bang = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#facc15"; g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill();
    g.lineWidth = 8; g.strokeStyle = "#111827"; g.stroke();
    g.fillStyle = "#111827"; g.font = "900 88px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", 64, 70);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
    const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthWrite: false, fog: false, toneMapped: false }));
    s.scale.setScalar(0.62); s.visible = false; s.renderOrder = 3; group.add(s);
    return s;
  })();
  const ring = new T.Mesh(new T.RingGeometry(0.75, 0.95, 28), new T.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 2; group.add(ring);
  const beam = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 9, 8, 1, true), new T.MeshBasicMaterial({ color: "#fde047", transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide, fog: false }));
  beam.visible = false; group.add(beam);
  const target = (x: number | null, z = 0, tall = true) => { ring.visible = x !== null; beam.visible = x !== null && tall; if (x !== null) { ring.position.set(x, 0.05, z); beam.position.set(x, 4.5, z); } };

  // ── props (each made the first time it is wanted) ──
  const props: Record<string, any> = {};
  const prop = (k: "ball" | "coats" | "parcel" | "shirt" | "flag") => {
    if (props[k]) return props[k];
    let m: any;
    if (k === "ball") {
      const g = new T.IcosahedronGeometry(BALL_R, 1).toNonIndexed();
      const n = g.getAttribute("position").count, col = new Float32Array(n * 3);
      for (let f = 0; f < n / 3; f++) { const dark = f % 5 === 0; for (let v = 0; v < 3; v++) col.set(dark ? [0.09, 0.09, 0.11] : [0.95, 0.95, 0.93], (f * 3 + v) * 3); }
      g.setAttribute("color", new T.BufferAttribute(col, 3));
      m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, flatShading: true }));
    } else if (k === "coats") {
      const gs: any[] = [];
      for (const [sxx, c] of [[-1.3, "#2f5d9b"], [1.3, "#b23a3a"]] as const) { const b = new T.BoxGeometry(0.42, 0.14, 0.34).toNonIndexed(); b.translate(sxx, 0.07, 0); const cc = new T.Color(c), n = b.getAttribute("position").count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); b.setAttribute("color", new T.BufferAttribute(a, 3)); b.deleteAttribute("uv"); gs.push(b); }
      m = new T.Mesh(o.merge(gs), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    } else if (k === "parcel") {
      m = new T.Mesh(new T.BoxGeometry(0.4, 0.28, 0.3), new T.MeshStandardMaterial({ color: "#b98c5a", roughness: 0.9 }));
    } else if (k === "shirt") {
      // a T-shirt held up: the body, two short sleeves, a collar in the trim, a black pen line across it
      const gs: any[] = [];
      const add = (w: number, h: number, d: number, x: number, y: number, z: number, rz: number, c: string) => {
        const b = new T.BoxGeometry(w, h, d).toNonIndexed(); b.rotateZ(rz); b.translate(x, y, z);
        const cc = new T.Color(c), n = b.getAttribute("position").count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3);
        b.setAttribute("color", new T.BufferAttribute(a, 3)); b.deleteAttribute("uv"); gs.push(b);
      };
      add(0.42, 0.5, 0.02, 0, 0, 0, 0, o.kit.shirt);
      add(0.2, 0.13, 0.02, -0.25, 0.17, 0, 0.55, o.kit.shirt); add(0.2, 0.13, 0.02, 0.25, 0.17, 0, -0.55, o.kit.shirt);
      add(0.14, 0.035, 0.024, 0, 0.235, 0, 0, o.kit.trim);
      add(0.22, 0.018, 0.026, -0.02, 0.02, 0, 0.18, "#111111"); add(0.1, 0.018, 0.026, 0.09, 0.05, 0, -0.5, "#111111");
      m = new T.Mesh(o.merge(gs), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    } else {
      const gs: any[] = [];
      const pole = new T.CylinderGeometry(0.03, 0.03, 2.4, 6).toNonIndexed(); pole.translate(0, 1.2, 0);
      const fl = new T.BoxGeometry(0.7, 0.45, 0.02).toNonIndexed(); fl.translate(0.38, 2.1, 0);
      for (const [g, c] of [[pole, "#e5e7eb"], [fl, "#facc15"]] as const) { const cc = new T.Color(c), n = g.getAttribute("position").count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute("color", new T.BufferAttribute(a, 3)); g.deleteAttribute("uv"); gs.push(g); }
      m = new T.Mesh(o.merge(gs), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }));
    }
    m.visible = false; group.add(m); props[k] = m;
    return m;
  };
  const hideProps = () => { for (const m of Object.values(props)) m.visible = false; target(null); bang.visible = false; if (kidBike) kidBike.root.visible = false; };

  // ── the people (loaded after the drive is up) ──
  type NpcT = import("../world3d/npc").Npc;
  // cast: every moment person, grown-ups then kids; kidCast: the kids among them (a moment's `kids` come first)
  let cast: NpcT[] = [], kidCast: NpcT[] = [], kidRigs: { n: NpcT; update(dt: number): void }[] = [], peds: { n: NpcT; line: XZ[]; wait: number; fwd: boolean }[] = [];
  let npcWorld: any = null, farB: any = null;
  let kidBike: BikeRig | null = null;
  const bases = new Map<NpcT, BasePose>();
  let juggleInfo: any = null, shotInfo: any = null;
  let frameN = 0;
  const bodies = () => {
    const out: { id: string; x: number; z: number; r: number }[] = [];
    const keeperGoing = live?.stage === "play" && live.play === "shot" && live.d?.keeper && Math.hypot(live.d.keeper.x - live.d.gx, live.d.keeper.z - live.d.gz) > 0.5;
    if (mode !== "car" && !keeperGoing) { const p = pos(); out.push({ id: "you", x: p.x, z: p.z, r: mode === "bike" ? BIKE_R : BODY_R }); }
    for (const n of cast) if (n.root.visible) out.push({ id: n.id, x: n.x, z: n.z, r: 0.3 });
    for (const p of peds) if (p.n.root.visible) out.push({ id: p.n.id, x: p.n.x, z: p.n.z, r: 0.3 });
    return out;
  };

  const load = async () => {
    const SkeletonUtils: any = await import("three/examples/jsm/utils/SkeletonUtils.js");
    const SK = SkeletonUtils.default ?? SkeletonUtils;
    const P3 = await import("../people3d");
    const { people3dLook } = await import("../look3d");
    const FA = await import("../three3d/footballAnims");
    const PR = await import("../people/presets");
    const { Npc } = await import("../world3d/npc");
    const { SlotBook } = await import("../world3d/smartObject");
    const { buildGrid } = await import("../tapWalk");
    const ids = [...Array.from({ length: budget.cast }, (_, i) => `street-cast-${i}`), ...Array.from({ length: budget.peds }, (_, i) => `street-ped-${i}`)];
    const looks: any[] = PR.castScene(ids.map((id) => ({ id, role: "fan" as const, club: o.club || "Arsenal" })));
    // the walkers: men with a head of hair and women, in colours the sun picks up, as the garden's people are
    const WALK = [
      { id: "street-walk-6", kind: "hoodie", top: "#2f5fa8", trousers: "#33383f", shoes: "#d9d6cc" }, { id: "street-walk-8", kind: "tee", top: "#c98a2c", trousers: "#34507a", shoes: "#f2f2ef" },
      { id: "street-walk-4", kind: "hoodie", top: "#b8392f", trousers: "#2e3138", shoes: "#cfccc2" }, { id: "street-walk-7", kind: "shirt", top: "#c9d7ea", trousers: "#c9a878", shoes: "#3b2416" },
    ] as const;
    const HER = [{ id: "street-her-a", woman: "w8", colours: { top: "#d8487a", trousers: "#34507a", shoes: "#f2f2ef" } }, { id: "street-her-b", woman: "w10", colours: { top: "#f0c23c", trousers: "#2a3550", shoes: "#e8e4dc" } }] as const;
    const women = Math.floor(budget.peds / 2), men = budget.peds - women;
    ids.length = budget.cast; for (let i = 0; i < men; i++) ids.push(`street-ped-${i}`);
    looks.length = budget.cast; for (let i = 0; i < men; i++) looks.push(PR.personLook(WALK[i % WALK.length].id, "fan", { club: o.club || "Arsenal" }));
    const heads = Array.from(new Set([...P3.toonHeadsFor([{ you: true }]), ...looks.map((l) => l.head)]));
    const [charG, animG, footG]: any[] = await Promise.all([P3.loadPeople3d(o.loader, "player", people3dLook(), heads as any), P3.loadPeople3d(o.loader, "anims", people3dLook()), FA.loadAnims3d(o.loader, "football")]);
    if (disposed || o.isDead?.()) return;
    juggleInfo = FA.clipInfo(footG, "juggle"); shotInfo = FA.clipInfo(footG, "shot_r");
    const walkInfo = FA.clipInfo(footG, "walk"), jogInfo = FA.clipInfo(footG, "jog");
    const locoFor = (p: Person3D) => {
      const hipsRest = p.rest.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y;
      const hy = (footG.scene?.userData as any)?.hipsY as number | undefined;
      const size = hy ? hipsRest / hy : 1;
      return [...(walkInfo?.speed ? [{ name: "walk", speed: walkInfo.speed * size }] : [{ name: "walk", speed: 1.25 }]), ...(jogInfo?.speed ? [{ name: "jog", speed: jogInfo.speed * size }] : [])];
    };
    // you
    {
      // the match man's build, no line round him (toon/matchBuild.ts): the same man as on Home and on the pitch
      const { MATCH_BUILD_OPTS, wearMatchBuild } = await import("../style3d/toon/matchBuild");
      const p: Person3D = P3.makePerson3d(T, SK, charG, animG, { ...MATCH_BUILD_OPTS, castShadow: o.shadows, you: true } as any);
      wearMatchBuild(T, p);
      // trainers out here: his boots are for the pitch
      P3.dressPerson3d(T, p, { skin: "#c68642", hair: "#2b1b12", kit: o.kit, number: null, accessories: [{ slot: "boots", color: "#ecebe4" }] } as any);
      P3.relaxHands(T, p);
      FA.addClips(T, p, footG);
      const play = new FA.ClipPlayer(T, p.actions);
      play.setLoco(locoFor(p), "idle");
      play.loco(0, { fade: 0 }); play.update(0); p.mixer.update(0);
      p.root.visible = false; group.add(p.root);
      you = { p, play, base: captureBase(T, p) };
      const { cullSkinned } = await import("../three3d/cullPeople");
      cullSkinned(T, p.root);
    }
    // the others: fan presets in their own clothes (painted on Low: real cloth is 6 to 13 thousand triangles a man)
    const CL = budget.cloth ? await import("../style3d/toon/clothes") : null;
    const CAS = budget.cloth ? await import("../style3d/toon/clothes/casual") : null;
    const MUTED = ["#4b5d73", "#6b5a4a", "#3f5a48", "#7a3f3f", "#55506b", "#8a7a4a"];
    const all: NpcT[] = [];
    for (let i = 0; i < ids.length; i++) {
      const L = looks[i];
      const p: Person3D = P3.makePerson3d(T, SK, charG, animG, { outline: 0, castShadow: false, who: L.id, toonHead: L.head, toonBody: L.build } as any);
      P3.dressPerson3d(T, p, { ...L.dress, kit: { ...(L.kit ?? {}), shirt: MUTED[i % MUTED.length], trim: "#e8e4dc", shorts: "#262a31", socks: "#262a31" }, number: null } as any);
      if (CL && CAS) { const w = i >= budget.cast ? WALK[(i - budget.cast) % WALK.length] : null, wear: any = w ? { kind: w.kind, colours: { top: w.top, trousers: w.trousers, shoes: w.shoes } } : CAS.offPitchWear(L.id, "family", o.kit); try { CL.dressCloth(T, p, wear.kind as any, L.id, { colours: wear.colours, whiteBalance: CL.HOME_WB } as any); } catch { /* painted */ } }
      if (o.tier !== "low") {
        try {
          const FI = await import("../style3d/toon/faceIdApply"); const FACE = await import("../style3d/toon/face");
          FI.applyToonFaceId(T, p, L.faceId, { detail: FI.FACE_DETAIL[o.tier] });
          FACE.addToonFace(T, p)?.set({ face: FACE.toonFaceFor({}), blink: 0 });
        } catch { /* the plain head */ }
      }
      if (L.hairMesh) { try { const HAIR = await import("../style3d/toon/hair"); await HAIR.wearToonHair(T, o.loader, p, L.hairMesh, { outline: 0 }); } catch { /* none */ } }
      if (disposed) return;
      P3.relaxHands(T, p);
      FA.addClips(T, p, footG);
      const n = new Npc(T, p, { id: ids[i], loco: locoFor(p) });
      n.update(0, { grid: buildGrid(0, 1, 0, 1, 1, () => true), book: new SlotBook(), bodies: () => [] } as any);
      bases.set(n, captureBase(T, p));
      p.root.visible = false; n.state = "hidden" as any;
      group.add(p.root);
      all.push(n);
    }
    for (let i = 0; i < women; i++) {
      try {
        const W3 = await import("../people/women3d"), { womanLook } = await import("../people/women"), FI = await import("../style3d/toon/faceIdApply");
        const h = HER[i % HER.length], look: any = womanLook(i < HER.length ? h.id : `${h.id}${i}`, "neighbour", { age: 28 + i * 9, only: [h.woman], outfit: "casual" });
        look.clothColours = { ...look.clothColours, ...h.colours };
        const w = await W3.makeOwnBody3d(T, SK, o.loader, animG, look, { outline: 0, castShadow: false, detail: FI.FACE_DETAIL[o.tier] });
        if (disposed) return;
        const p = w.person; P3.relaxHands(T, p); FA.addClips(T, p, footG);
        const n = new Npc(T, p, { id: `street-ped-w${i}`, loco: locoFor(p) });
        n.update(0, { grid: buildGrid(0, 1, 0, 1, 1, () => true), book: new SlotBook(), bodies: () => [] } as any);
        bases.set(n, captureBase(T, p)); p.root.visible = false; n.state = "hidden" as any; group.add(p.root);
        all.splice(budget.cast + i * 2, 0, n); kidRigs.push({ n, update: (dt) => w.update(dt) });
      } catch (e) { console.warn("drive: a walker could not load", e); }
    }
    const { cullSkinned } = await import("../three3d/cullPeople");
    for (const n of all) cullSkinned(T, n.root);
    try { const { farBodies, FAR_FIT } = await import("../world3d/farBodies"); await (await import("../three3d/thinBody")).thinReady; farB = farBodies(T, all.map((n) => ({ root: n.root, where: () => [n.x, n.z] as [number, number] })), { far: budget.far, fit: FAR_FIT }); } catch { farB = null; }
    npcWorld = { grid: buildGrid(0, 1, 0, 1, 1, () => true), book: new SlotBook(), bodies };
    // the kids: a seeded mix of a boy, a teen lad and a girl (people/kids.ts castKids), each on their own body
    // with their own hair and drawn face (people/women3d.ts, the women's own-body path), the same clips
    try {
      const K = await import("../people/kids");
      const W3 = await import("../people/women3d");
      const FI = await import("../style3d/toon/faceIdApply");
      const kl = K.castKids(Array.from({ length: budget.kids }, (_, i) => `street-kid-${o.seed}-${i}`), { club: o.club || "Arsenal" });
      for (let i = 0; i < kl.length; i++) {
        const w = await W3.makeOwnBody3d(T, SK, o.loader, animG, kl[i], { outline: 0, castShadow: false, detail: FI.FACE_DETAIL[o.tier] });
        if (disposed) return;
        const p = w.person;
        P3.relaxHands(T, p);
        FA.addClips(T, p, footG);
        const n = new Npc(T, p, { id: `street-kid-${i}`, loco: locoFor(p) });
        n.update(0, { grid: buildGrid(0, 1, 0, 1, 1, () => true), book: new SlotBook(), bodies: () => [] } as any);
        bases.set(n, captureBase(T, p));
        p.root.visible = false; n.state = "hidden" as any;
        group.add(p.root);
        cullSkinned(T, n.root);
        kidCast.push(n); kidRigs.push({ n, update: (dt) => w.update(dt) });
      }
    } catch (e) { console.warn("drive: the street's kids could not load; grown-ups stand in", e); kidCast = []; kidRigs = kidRigs.filter((k) => !k.n.id.includes("kid")); }
    cast = [...all.slice(0, budget.cast), ...kidCast];
    // pedestrians: up and down your street's pavements
    const lines = o.pavements.filter((l) => l.length >= 4);
    all.slice(budget.cast).forEach((n, i) => {
      if (!lines.length) return;
      const line = lines[i % lines.length];
      const at = Math.floor(((i * 0.37 + 0.2) % 1) * (line.length - 1));
      const fwd = i % 2 === 0;
      n.show(true); n.place(line[at][0], line[at][1], 0);
      const ped = { n, line, wait: 0, fwd };
      peds.push(ped);
      n.walkLine(fwd ? line.slice(at + 1) : line.slice(0, at).reverse(), () => { ped.wait = 2 + (i * 1.7) % 4; }, { free: true });
    });
    ready = true;
  };
  void load().catch((e) => { if (!disposed) console.warn("drive: on foot could not load its people", e); });

  // ── where you are ──
  const pos = () => (mode === "bike" ? { x: BK.x, z: BK.z, yaw: BK.yaw, v: BK.v } : mode === "foot" ? { x: W.x, z: W.z, yaw: W.yaw, v: W.v } : o.car());
  const carBox = (): Solid => { const c = o.car(); return boxSolid(c.x, c.z, o.carSize.w / 2 + 0.05, o.carSize.l / 2 + 0.05, c.yaw); };
  const extras = (): Solid[] => {
    const out: Solid[] = [carBox()];
    if (bikeAt && mode !== "bike") out.push({ k: "circle", x: bikeAt.x, z: bikeAt.z, r: 0.42 });
    for (const n of cast) if (n.root.visible && !riding.has(n)) out.push({ k: "circle", x: n.x, z: n.z, r: 0.3 });
    for (const p of peds) out.push({ k: "circle", x: p.n.x, z: p.n.z, r: 0.3 });
    for (const m of live?.things ?? []) out.push(m);
    return out;
  };
  const riding = new Set<NpcT>();

  // ───────────────────────── the moment ─────────────────────────
  interface Live {
    def: StreetMoment; site: MomentSite; stage: MomentUi["stage"]; t: number; total: number;
    people: NpcT[]; main: NpcT; picked: number; play: MomentPlay; ok: boolean | null;
    count: number; countdown: number; tap: boolean; flash: number; hold: number;
    d: any; result: string; effect: DriveEffect; things: Solid[]; waved: number;
  }
  let live: Live | null = null;
  let auto = false, tapped = false;
  const clock = newMomentClock(o.seed);
  const frozen = () => !!live && (live.stage === "talk" || live.stage === "answer" || (live.stage === "play" && (live.play === "photo" || live.play === "sign" || live.play === "keepups" || live.play === "shot")) || (live.stage === "result" && live.t < 0.8));

  const spawn = (id: MomentId, site: MomentSite | null): boolean => {
    const def = momentById(id);
    if (!def || !site || !cast.length) return false;
    const grown = cast.filter((p) => !kidCast.includes(p));
    const k = Math.min(def.kids ?? 0, kidCast.length);
    const n = Math.min(def.cast, k + grown.length);
    const ax = Math.sin(site.rh), az = Math.cos(site.rh);
    const people = [...kidCast.slice(0, k), ...grown.slice(0, n - k)];
    people.forEach((p, i) => {
      const off = i === 0 ? 0 : i === 1 ? 1.15 : -1.2;
      let x = site.x + ax * off, z = site.z + az * off;
      const c = ground.nearestClear(x, z, 0.35, 2); if (c) { x = c[0]; z = c[1]; }
      riding.delete(p); restoreBase(p.person, bases.get(p)!);
      p.show(true); p.stop(); p.place(x, z, site.yaw + (i ? (i === 1 ? -0.5 : 0.5) : 0)); p.lookAt = null;
    });
    for (const p of cast) if (!people.includes(p)) p.show(false);
    live = { def, site, stage: "waiting", t: 0, total: 0, people, main: people[0], picked: -1, play: "none", ok: null, count: 0, countdown: -1, tap: false, flash: 0, hold: 0, d: {}, result: "", effect: {}, things: [], waved: 0 };
    hideProps();
    if (def.bike) {
      if (!kidBike) { kidBike = makeBike(T, bikeParts(T, o.merge, "#2f6fd0"), o.shadows); group.add(kidBike.root); }
      kidBike.root.visible = true;
      kidBike.park(site.x - Math.cos(site.rh) * 0.75, site.z + Math.sin(site.rh) * 0.75, site.rh);
      live.things.push({ k: "circle", x: kidBike.root.position.x, z: kidBike.root.position.z, r: 0.4 });
    }
    if (id === "parcel") { const b = prop("parcel"); b.visible = true; b.position.set(site.x + Math.sin(site.yaw) * 0.55, 0.14, site.z + Math.cos(site.yaw) * 0.55); b.rotation.set(0, site.rh, 0); }
    if (id === "kickabout") { const b = prop("ball"); b.visible = true; b.position.set(site.x + Math.sin(site.yaw) * 0.6, BALL_R, site.z + Math.cos(site.yaw) * 0.6); }
    return true;
  };

  const finish = (line: string, effect: DriveEffect) => {
    if (!live) return;
    live.result = line; live.effect = effect; live.stage = "result"; live.t = 0; live.tap = false;
    if (Object.keys(effect).length) o.effects.push(effect);
    if (you && mode === "foot") you.play.loco(0, { fade: 0.3 });
    faceYaw = null;
  };
  const leave = () => {
    if (!live) return;
    live.stage = "bye"; live.t = 0;
    target(null); bang.visible = false;
  };

  const startTalk = () => {
    if (!live || mode !== "foot" || (live.stage !== "called" && live.stage !== "waiting")) return;
    live.stage = "talk"; live.t = 0;
    walker.cancel(); marker.hide(); pathLine.visible = false;
    faceYaw = yawTo(W.x, W.z, live.main.x, live.main.z);
    live.main.face(yawTo(live.main.x, live.main.z, W.x, W.z));
    for (const p of live.people) p.lookAt = [W.x, W.z];
  };

  const beginPlay = () => {
    const L = live!; const r = L.def.replies[L.picked];
    L.play = r.play; L.stage = "play"; L.t = 0; L.d = {};
    const s = L.site, ax = Math.sin(s.rh), az = Math.cos(s.rh);
    if (r.play === "none") { finish(r.good.line, r.good.effect); return; }
    if (r.play === "photo") {
      // he comes to your side; you both turn to the road
      const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw);
      L.main.walkLine([[W.x + rx * 0.62, W.z + rz * 0.62]], () => L.main.face(s.yaw), { free: true });
      faceYaw = s.yaw;
    } else if (r.play === "sign") {
      const sh = prop("shirt"); sh.visible = true;
      const mx = (W.x + L.main.x) / 2, mz = (W.z + L.main.z) / 2;
      sh.position.set(mx, 1.14 + (o.floor?.(mx, mz) ?? 0), mz); sh.rotation.set(-0.5, yawTo(L.main.x, L.main.z, W.x, W.z), 0);
    } else if (r.play === "keepups") {
      const b = prop("ball"); b.visible = true;
      you?.play.play("juggle", { fade: 0.3 });
      L.d = { n: 0, t: 0, fail: -1, vy: 0, done: -1 };
    } else if (r.play === "shot") {
      // the two coats go down along the pavement, whichever way is clear
      let dir = 0;
      for (const d of [1, -1]) { const gx = W.x + ax * 8 * d, gz = W.z + az * 8 * d; if (!ground.blocked(gx, gz, 0.6) && !ground.blocked(W.x + ax * 4 * d, W.z + az * 4 * d, 0.3)) { dir = d; break; } }
      if (!dir) { L.play = "keepups"; prop("ball").visible = true; you?.play.play("juggle", { fade: 0.3 }); L.d = { n: 0, t: 0, fail: -1, vy: 0, done: -1 }; return; }
      const yaw = Math.atan2(ax * dir, az * dir);
      const gx = W.x + ax * 8 * dir, gz = W.z + az * 8 * dir;
      const coats = prop("coats"); coats.visible = true; coats.position.set(gx, 0, gz); coats.rotation.y = yaw;
      const keeper = L.people[1] ?? L.main;
      keeper.lookAt = null;
      // round you, not into your back (a person in his way stops him dead): a step to the side first, the clear side
      // (measured: walking straight at the goal he met your back and stood there for good). His first step goes
      // back from you and out to the side, so you are never ahead of him; then down the pavement beside you.
      // While he goes, you are left out of the people he steps round (./footScene.ts bodies), so he cannot stall.
      const sx = Math.cos(yaw), sz = -Math.sin(yaw);
      const dK = Math.max(0.01, Math.hypot(keeper.x - W.x, keeper.z - W.z)), ux = (keeper.x - W.x) / dK, uz = (keeper.z - W.z) / dK;
      const sideK = (sx * ux + sz * uz) >= 0 ? 1 : -1;
      const opts: XZ[] = [sideK, -sideK].map((k) => [keeper.x + ux * 1.0 + sx * 1.3 * k, keeper.z + uz * 1.0 + sz * 1.3 * k] as XZ).filter((q) => !ground.blocked(q[0], q[1], 0.3));
      const v1: XZ = opts[0] ?? [keeper.x + ux, keeper.z + uz];
      const v2: XZ = [v1[0] + ax * dir * 3, v1[1] + az * dir * 3];
      keeper.walkLine(ground.blocked(v2[0], v2[1], 0.3) ? [v1, [gx, gz]] : [v1, v2, [gx, gz]], () => keeper.face(yaw + Math.PI, () => { if (keeper.person.actions.ready_shuffle) keeper.act("ready_shuffle", 60); }), { free: true });
      const b = prop("ball"); b.visible = true; b.position.set(W.x + ax * dir * 0.55, BALL_R, W.z + az * dir * 0.55);
      faceYaw = yaw;
      L.d = { yaw, gx, gz, aim: 0, shot: -1, bx: b.position.x, bz: b.position.z, by: BALL_R, vx: 0, vy: 0, vz: 0, out: "", keeper };
    } else if (r.play === "fetch") {
      // the ball: beside the nearest tree you can walk to, or a clear spot down the pavement
      let best: XZ | null = null, bd = 1e9;
      for (const so of ground.solids) {
        if (so.k !== "circle" || so.r < 0.3) continue;
        const d = Math.hypot(so.x - s.x, so.z - s.z);
        if (d < 12 || d > 38 || d >= bd) continue;
        const c = ground.nearestClear(so.x + 0.7, so.z + 0.5, 0.3, 1.5);
        if (c && ground.path(s.x, s.z, c[0], c[1])) { best = c; bd = d; }
      }
      if (!best) for (const d of [16, -16, 22, -22, 12, -12]) { const c = ground.nearestClear(s.x + ax * d, s.z + az * d, 0.3, 2); if (c) { best = c; break; } }
      if (!best) { finish(r.good.line, r.good.effect); return; }
      const b = prop("ball"); b.visible = true; b.position.set(best[0], BALL_R, best[1]);
      target(best[0], best[1]);
      L.d = { bx: best[0], bz: best[1], have: false };
    } else if (r.play === "race") {
      const run = roadRun(net, s, 76);
      if (run.length < 10) { finish(r.good.line, r.good.effect); return; }
      const fx = run[run.length - 2], fz = run[run.length - 1];
      const fl = prop("flag"); fl.visible = true; fl.position.set(fx, 0, fz); fl.rotation.y = s.rh;
      target(fx, fz);
      // he gets on: his bike at the road's edge, facing down it
      riding.add(L.main);
      L.d = { run, fx, fz, s: 0, v: 0, t: 0, kid: startBike(run[0], run[1], Math.atan2(run[2] - run[0], run[3] - run[1])), over: false };
      L.countdown = 3;
      L.things = [];
    } else if (r.play === "carry") {
      let door: XZ | null = null;
      for (const d of [24, -24, 28, -28, 20, -20, 32, -32, 16, -16]) { const x = s.x + ax * d, z = s.z + az * d; if (!ground.blocked(x, z, 0.5) && net.clamp(x, z, -0.6).hit) { door = [x, z]; break; } }
      if (!door) { finish(r.good.line, r.good.effect); return; }
      target(door[0], door[1]);
      L.d = { door, have: true };
    }
  };

  /** Each hand of a person to a point (the parcel's sides, a shirt), over what his clip gave. */
  const reachHands = (p: Person3D, l: any | null, r: any | null) => {
    const fwd = new T.Vector3(Math.sin(p.root.rotation.y), 0, Math.cos(p.root.rotation.y));
    const left = new T.Vector3(fwd.z, 0, -fwd.x);
    if (l) ik2(T, p.bones.LeftArm, p.bones.LeftForeArm, p.bones.LeftHand, l, new T.Vector3(0, -1, 0).add(left.clone().multiplyScalar(0.6)).add(fwd.clone().multiplyScalar(-0.4)));
    if (r) ik2(T, p.bones.RightArm, p.bones.RightForeArm, p.bones.RightHand, r, new T.Vector3(0, -1, 0).add(left.clone().multiplyScalar(-0.6)).add(fwd.clone().multiplyScalar(-0.4)));
  };

  const stepMoment = (dt: number) => {
    if (!ready) return;
    if (!live) {
      const id = dueMoment(clock, T0, o.held() || exiting > 0);
      if (id) { const p = pos(); if (!spawn(id, siteMoment(net, ground, p.x, p.z, o.seed * 131 + clock.count * 17 + 5, o.places))) { clock.active = null; clock.nextAt = T0 + 20; } }
      return;
    }
    const L = live; L.t += dt; L.total += dt;
    const P = pos(), d = Math.hypot(P.x - L.main.x, P.z - L.main.z);
    if (L.flash > 0) L.flash -= dt;
    if (L.stage === "waiting") {
      if (d < CALL_M) { L.stage = "called"; L.t = 0; say(`“${L.def.call}”`, 5); L.main.lookAt = [P.x, P.z]; if (L.main.person.actions.wave) L.main.act("wave", 2.2); }
      else if (L.total > GIVE_UP_S) leave();
    } else if (L.stage === "called") {
      for (const p of L.people) p.lookAt = [P.x, P.z];
      if (d > IGNORE_M) { say(L.def.ignored.line, 5); if (Object.keys(L.def.ignored.effect).length) o.effects.push(L.def.ignored.effect); leave(); }
      else if (L.total > GIVE_UP_S * 1.5) leave();
      else if (mode === "foot" && d < 2.3 && W.v < 0.5) { L.hold += dt; if (L.hold > 0.6) startTalk(); } else L.hold = 0;
      if (L.t - L.waved > 6 && d < 22 && d > 4 && L.main.person.actions.wave && !L.main.busy) { L.waved = L.t; L.main.act("wave", 2.0); }
    } else if (L.stage === "answer") {
      if (L.t > 1.9) beginPlay();
    } else if (L.stage === "play") {
      const r = L.def.replies[L.picked], D = L.d;
      if (L.play === "photo") {
        if (L.t > 2.0 && !D.flashed) { D.flashed = true; L.flash = 0.22; }
        if (L.t > 2.9) finish(r.good.line, r.good.effect);
      } else if (L.play === "sign") {
        if (L.t > 2.6) { prop("shirt").visible = false; finish(r.good.line, r.good.effect); }
      } else if (L.play === "keepups") {
        // the juggle loop's own touches (clipInfo: time, foot, where the ball is met): the ball flies between them
        const dur = juggleInfo?.duration ?? 1.2;
        const touches: [number, string, number[]][] = juggleInfo?.touches?.length ? juggleInfo.touches : [[0.3, "R", [-0.1, 0.25, 0.32]], [0.9, "L", [0.1, 0.25, 0.32]]];
        const ball = prop("ball");
        const yaw = W.yaw, toW = (q: number[]) => [W.x + Math.sin(yaw) * q[2] + Math.cos(yaw) * q[0], q[1], W.z + Math.cos(yaw) * q[2] - Math.sin(yaw) * q[0]];
        if (D.fail < 0) {
          const before = D.t; D.t += dt;
          // which touch is next, and how long until it
          const lt = ((D.t % dur) + dur) % dur;
          let k = touches.findIndex((q) => q[0] > lt); let wait: number;
          if (k < 0) { k = 0; wait = touches[0][0] + dur - lt; } else wait = touches[k][0] - lt;
          const prev = touches[(k + touches.length - 1) % touches.length];
          const span = ((touches[k][0] - prev[0] + dur) % dur) || dur;
          const u = 1 - wait / span;
          const a = toW(prev[2]), b = toW(touches[k][2]);
          const apex = 0.5 * G * (span / 2) * (span / 2) * 4; // the rise a flight of this length needs
          ball.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + apex * u * (1 - u), a[2] + (b[2] - a[2]) * u);
          L.tap = wait < 0.2 || span - wait < 0.14;
          if ((tapped || auto) && L.tap && D.armed !== k + Math.floor(D.t / dur) * 10) { D.armed = k + Math.floor(D.t / dur) * 10; D.hit = true; }
          // a touch has just gone by: was it met?
          const crossed = touches.some((q) => { const tb = ((before % dur) + dur) % dur; return tb <= q[0] ? lt > q[0] || lt < tb : lt > q[0] && lt < tb; });
          if (crossed && D.t > 0.25) {
            if (D.hit || D.grace) { L.count++; D.hit = false; D.grace = false; if (L.count >= 5 && D.done < 0) D.done = D.t; }
            else if (D.t > 1.0) { D.fail = 0; D.vy = 1.2; D.py = ball.position.y; }
          }
          if (D.t < 0.9) D.grace = true; // the first touch is free: you are still reading it
          if (D.done >= 0 && D.t - D.done > 0.5) { you?.play.loco(0, { fade: 0.3 }); ball.position.set(W.x + Math.sin(yaw) * 0.45, BALL_R, W.z + Math.cos(yaw) * 0.45); finish(r.good.line, r.good.effect); }
        } else {
          D.fail += dt; D.vy -= G * dt; D.py = Math.max(BALL_R, D.py + D.vy * dt); if (D.py <= BALL_R && D.vy < 0) D.vy = -D.vy * 0.45;
          ball.position.y = D.py; ball.position.x += Math.sin(yaw + 0.7) * dt * 1.1; ball.position.z += Math.cos(yaw + 0.7) * dt * 1.1;
          if (D.fail > 1.1) { you?.play.loco(0, { fade: 0.3 }); ball.position.y = BALL_R; finish((r.bad ?? r.good).line, (r.bad ?? r.good).effect); }
        }
      } else if (L.play === "shot") {
        const ball = prop("ball");
        const px = Math.cos(D.yaw), pz = -Math.sin(D.yaw); // the goal line's own direction (your left)
        if (D.shot < 0) {
          // the mark slides along the goal line; tap to hit it there
          D.aim = Math.sin(L.t * 2.3) * 2.0;
          target(D.gx + px * D.aim, D.gz + pz * D.aim, false);
          // (only once the keeper is in his goal: he walks there first)
          const kp = D.keeper as NpcT; L.tap = L.t > 1.6 && (Math.hypot(kp.x - D.gx, kp.z - D.gz) < 0.9 || L.t > 10);
          if (L.tap && (tapped || (auto && Math.abs(D.aim - 0.95) < 0.12))) { D.shot = 0; D.at = D.aim; L.tap = false; you?.play.play("shot_r", { once: true, fade: 0.12, onEnd: () => you?.play.loco(0, { fade: 0.3 }) }); }
        } else {
          const before = D.shot; D.shot += dt;
          const contact = shotInfo?.contact ?? 0.31, FLY = 0.62;
          if (before < contact && D.shot >= contact) {
            const tx = D.gx + px * D.at, tz = D.gz + pz * D.at, h = 0.55;
            D.vx = (tx - D.bx) / FLY; D.vz = (tz - D.bz) / FLY; D.vy = (h - BALL_R + 0.5 * G * FLY * FLY) / FLY;
            D.fly = 0;
          }
          if (D.fly !== undefined && D.out !== "saved") {
            D.fly += dt; D.vy -= G * dt;
            D.bx += D.vx * dt; D.bz += D.vz * dt; D.by = Math.max(BALL_R, D.by + D.vy * dt);
            if (D.by <= BALL_R && D.vy < 0) { D.vy = -D.vy * 0.4; D.vx *= 0.8; D.vz *= 0.8; }
            if (!D.out && D.fly >= FLY) {
              D.out = Math.abs(D.at) < 0.5 ? "saved" : Math.abs(D.at) <= 1.25 ? "goal" : "wide";
              if (D.out === "saved") { D.by = 1.0; const k = D.keeper as NpcT; D.bx = k.x - Math.sin(D.yaw) * 0.3; D.bz = k.z - Math.cos(D.yaw) * 0.3; if (k.person.actions.celebrate_fist) k.act("celebrate_fist", 1.8); }
              else if (D.out === "goal" && you?.p.actions.celebrate_fist) window.setTimeout(() => { if (live === L) you?.play.play("celebrate_fist", { once: true, fade: 0.2, onEnd: () => you?.play.loco(0, { fade: 0.3 }) }); }, 0);
            }
            ball.position.set(D.bx, D.by, D.bz);
          }
          if (D.out && D.fly > FLY + 1.5) { target(null); const res = D.out === "goal" ? r.good : (r.bad ?? r.good); finish(res.line, res.effect); }
        }
      } else if (L.play === "fetch") {
        const ball = prop("ball");
        if (!D.have) { if (mode === "foot" && Math.hypot(W.x - D.bx, W.z - D.bz) < 1.1) { D.have = true; target(L.main.x, L.main.z, false); say("Got it. Take it back to them."); } }
        else if (mode === "foot" && d < 2.4) { ball.position.set(L.main.x + Math.sin(L.main.yaw) * 0.5, BALL_R, L.main.z + Math.cos(L.main.yaw) * 0.5); D.have = false; D.back = true; target(null); finish(r.good.line, r.good.effect); }
        if (L.t > 240) leave();
      } else if (L.play === "race") {
        D.t += dt;
        L.countdown = D.t < 3 ? Math.ceil(3 - D.t) : 0;
        if (D.t >= 3 && !D.over) {
          // he rides the road's edge to the flag at up to 5.2 m/s
          D.v = Math.min(5.2, D.v + 2.2 * dt); D.s += D.v * dt;
          let left = D.s, i = 0; const run: number[] = D.run;
          while (i + 3 < run.length && left > Math.hypot(run[i + 2] - run[i], run[i + 3] - run[i + 1])) { left -= Math.hypot(run[i + 2] - run[i], run[i + 3] - run[i + 1]); i += 2; }
          const k: Bike = D.kid;
          if (i + 3 < run.length) {
            const sl = Math.hypot(run[i + 2] - run[i], run[i + 3] - run[i + 1]) || 1;
            k.x = run[i] + (run[i + 2] - run[i]) * left / sl; k.z = run[i + 1] + (run[i + 3] - run[i + 1]) * left / sl;
            const want = Math.atan2(run[i + 2] - run[i], run[i + 3] - run[i + 1]);
            k.yaw = wrap(k.yaw + Math.max(-2 * dt, Math.min(2 * dt, wrap(want - k.yaw))));
          }
          k.v = D.v; k.rolled += D.v * dt; k.crank += (D.v * dt / 4.6) * Math.PI * 2;
          const mine = Math.hypot(P.x - D.fx, P.z - D.fz), his = Math.hypot(k.x - D.fx, k.z - D.fz);
          if (mine < 4.5) { D.over = true; finish(r.good.line, r.good.effect); }
          else if (his < 2 || i + 3 >= run.length || D.t > 70) { D.over = true; const res = r.bad ?? r.good; finish(res.line, res.effect); }
        }
        L.main.x = D.kid.x; L.main.z = D.kid.z; L.main.yaw = D.kid.yaw;
      } else if (L.play === "carry") {
        if (mode === "foot" && Math.hypot(W.x - D.door[0], W.z - D.door[1]) < 1.5) { D.have = false; const b = prop("parcel"); b.position.set(D.door[0], 0.14, D.door[1]); target(null); finish(r.good.line, r.good.effect); }
        if (L.t > 240) leave();
      }
    } else if (L.stage === "result") {
      if (L.t > 4.5) leave();
    } else if (L.stage === "bye") {
      if (!L.d.byeStarted) {
        L.d.byeStarted = true;
        const ax = Math.sin(L.site.rh), az = Math.cos(L.site.rh);
        // away from you, along the pavement
        const sgn = (P.x - L.site.x) * ax + (P.z - L.site.z) * az > 0 ? -1 : 1;
        L.people.forEach((p, i) => {
          if (riding.has(p)) return;
          p.lookAt = null;
          const go = () => p.walkLine([[p.x + ax * sgn * (16 + i * 1.5), p.z + az * sgn * (16 + i * 1.5)]], () => p.show(false), { free: true });
          if (p.person.actions.wave && !p.seated) { p.lookAt = [P.x, P.z]; p.act("wave", 1.7 + i * 0.2, () => { p.lookAt = null; go(); }); } else go();
        });
      }
      // the kid on the bike rides on a little way
      if (riding.has(L.main) && L.d.kid) { const k: Bike = L.d.kid; k.v = Math.max(0, (k.v || 3) - dt * 0.2); k.x += Math.sin(k.yaw) * 3 * dt; k.z += Math.cos(k.yaw) * 3 * dt; k.rolled += 3 * dt; k.crank += (3 * dt / 4.6) * Math.PI * 2; L.main.x = k.x; L.main.z = k.z; }
      if (L.t > 11 || L.people.every((p) => !p.root.visible)) {
        for (const p of L.people) { p.show(false); riding.delete(p); }
        hideProps(); live = null; endMoment(clock, T0);
      }
    }
  };

  // ───────────────────────── stepping ─────────────────────────
  const step: Foot["step"] = (dt, input) => {
    T0 += dt; camSince += dt;
    if (toast && T0 > toastUntil) toast = "";
    if (mode === "foot") {
      let want = { yaw: W.yaw, push: 0 };
      if (exiting > 0) { exiting -= dt; want = { yaw: W.yaw, push: 0.5 }; }
      else if (frozen()) { walker.cancel(); if (faceYaw !== null) { const da = wrap(faceYaw - W.yaw); W.yaw = wrap(W.yaw + Math.max(-5 * dt, Math.min(5 * dt, da))); } }
      else if (Math.hypot(sx, sy) > 0.08) {
        if (walker.active) { walker.cancel(); marker.fade(); pathLine.visible = false; }
        want = { yaw: camYaw + Math.atan2(-sx, -sy), push: Math.min(1, Math.hypot(sx, sy)) };
      } else {
        const s = walker.step(W.x, W.z, dt);
        if (s) want = { yaw: s.yaw, push: Math.min(1, s.push) };
        else if (pathLine.visible) { pathLine.visible = false; marker.fade(); }
      }
      stepWalker(W, want, ground, dt, extras());
    } else if (mode === "bike") {
      stepBike(BK, frozen() ? { go: -1, turn: 0 } : input, ground, dt, extras());
    }
    stepMoment(dt);
    tapped = false;
  };

  // ───────────────────────── each drawn frame ─────────────────────────
  const tmpV = new (o.THREE.Vector3)();
  const frame: Foot["frame"] = (dt) => {
    frameN++;
    marker.update(dt);
    // the bike
    if (mode === "bike") bike.set({ x: BK.x, z: BK.z, yaw: BK.yaw, steer: BK.steer, lean: BK.lean, rolled: BK.rolled, crank: holdCrank ?? BK.crank });
    if (bikePop < 1) { bikePop = Math.min(1, bikePop + dt * 4); bike.root.scale.setScalar(0.4 + 0.6 * bikePop); }
    // you
    if (you) {
      const p = you.p;
      if (mode === "foot") {
        p.root.visible = !(cam === "first" && camSince > 0.35 && !frozen());
        { const f = o.floor?.(W.x, W.z) ?? 0; youY += (f - youY) * Math.min(1, dt * 14); } p.root.position.set(W.x, youY, W.z); p.root.rotation.set(0, W.yaw, 0);
        if (you.play.current === "loco" || !you.play.current) you.play.loco(W.v);
        you.play.update(dt); p.mixer.update(dt);
        // carrying: the parcel at his chest, both hands on it; the ball under one arm
        if (live?.stage === "play" && live.play === "carry" && live.d.have) {
          const b = prop("parcel"); b.visible = true;
          p.root.updateMatrixWorld(true);
          const f = [Math.sin(W.yaw), Math.cos(W.yaw)];
          b.position.set(W.x + f[0] * 0.36, 1.12 + youY, W.z + f[1] * 0.36); b.rotation.set(0, W.yaw, 0);
          const l = new T.Vector3(b.position.x + f[1] * 0.21, 1.1, b.position.z - f[0] * 0.21), r = new T.Vector3(b.position.x - f[1] * 0.21, 1.1, b.position.z + f[0] * 0.21);
          reachHands(p, l, r);
        } else if (live?.stage === "play" && live.play === "fetch" && live.d.have) {
          const b = prop("ball"); const f = [Math.sin(W.yaw), Math.cos(W.yaw)];
          p.root.updateMatrixWorld(true);
          b.position.set(W.x - f[1] * 0.3 + f[0] * 0.12, 1.02 + youY, W.z + f[0] * 0.3 + f[1] * 0.12);
          reachHands(p, null, new T.Vector3(b.position.x + f[1] * 0.02 + f[0] * 0.05, 1.0, b.position.z - f[0] * 0.02 + f[1] * 0.05));
        } else if (live?.stage === "play" && live.play === "sign") {
          const sh = prop("shirt"); p.root.updateMatrixWorld(true);
          const w = Math.sin(live.t * 14) * 0.05, w2 = Math.cos(live.t * 9) * 0.03;
          reachHands(p, null, new T.Vector3(sh.position.x + Math.cos(W.yaw) * w, sh.position.y + 0.04 + w2, sh.position.z - Math.sin(W.yaw) * w));
        }
      } else if (mode === "bike") {
        p.root.visible = !(cam === "first" && camSince > 0.35);
        poseRider(T, p, you.base, bike, holdCrank ?? BK.crank, BK.steer * 0.8);
      } else p.root.visible = false;
    }
    // the kid's bike in the race
    if (live && kidBike && riding.has(live.main) && live.d.kid) {
      const k: Bike = live.d.kid;
      kidBike.set({ x: k.x, z: k.z, yaw: k.yaw, steer: 0, lean: 0, rolled: k.rolled, crank: k.crank });
      live.main.root.visible = true;
      poseRider(T, live.main.person, bases.get(live.main)!, kidBike, k.crank, 0);
    }
    // the people: near ones every frame, further ones every other; beyond the fog not at all
    const cp = o.camera.position;
    const run = (n: NpcT) => {
      if (n.state === ("hidden" as any) || riding.has(n)) return;
      const dd = Math.hypot(n.x - cp.x, n.z - cp.z);
      const seen = dd < o.fog + 8;
      n.root.visible = seen;
      const every = dd < 18 ? 1 : dd < 40 ? 2 : 4;
      n.update(dt, npcWorld, seen && frameN % every === 0, dt * every);
    };
    for (const n of cast) run(n);
    for (const k of kidRigs) if (k.n.root.visible) k.update(dt);
    for (const p of peds) {
      run(p.n);
      if (p.wait > 0 && !p.n.busy) { p.wait -= dt; if (p.wait <= 0) { p.fwd = !p.fwd; p.n.walkLine(p.fwd ? p.line.slice() : p.line.slice().reverse(), () => { p.wait = 2.5 + (p.n.x * 7 % 3 + 3) % 3; }, { free: true }); } }
    }
    farB?.update(cp);
    // the "!" over them, until you are talking
    if (live && (live.stage === "waiting" || live.stage === "called")) { bang.visible = true; bang.position.set(live.main.x, 2.28 + Math.sin(T0 * 3) * 0.06, live.main.z); }
    else bang.visible = false;
    if (ring.visible) ring.scale.setScalar(1 + Math.sin(T0 * 4) * 0.08);
    // on a raised pavement everybody stands on it, not in it
    if (o.floor) for (const n of [...cast, ...peds.map((p) => p.n)]) if (n.root.visible && !riding.has(n)) n.root.position.y = n.y + o.floor(n.x, n.z);
    // blobs under everyone on foot
    let nb = 0;
    const blob = (x: number, z: number, s = 0.85) => { if (nb >= 14) return; M4.makeScale(s, 1, s); M4.setPosition(x, 0.03 + (o.floor?.(x, z) ?? 0), z); blobs.setMatrixAt(nb++, M4); };
    if (!o.shadows) {
      if (mode === "foot" && you?.p.root.visible) blob(W.x, W.z);
      if (mode === "bike") blob(BK.x, BK.z, 1.3); else if (bikeAt) blob(bikeAt.x, bikeAt.z, 1.2);
      for (const n of cast) if (n.root.visible && n.state !== ("hidden" as any)) blob(n.x, n.z, riding.has(n) ? 1.3 : 0.85);
      for (const p of peds) if (p.n.root.visible) blob(p.n.x, p.n.z);
      for (const k of ["ball"] as const) if (props[k]?.visible && props[k].position.y < 0.5) blob(props[k].position.x, props[k].position.z, 0.3);
    }
    blobs.count = nb; blobs.instanceMatrix.needsUpdate = true;
    void tmpV;
  };

  // ───────────────────────── the camera ─────────────────────────
  const camOut = (px: number, pz: number, yaw: number, back: number, up: number): number[] => {
    // not inside a house or a hedge: first swing round him a little at the same distance, then come closer
    for (const dy of [0, 0.35, -0.35, 0.7, -0.7]) { const x = px - Math.sin(yaw + dy) * back, z = pz - Math.cos(yaw + dy) * back; if (ground.depth(x, z, 0.35).d <= 0) return [x, up, z]; }
    for (let k = 0; k < 6; k++) { const x = px - Math.sin(yaw) * back, z = pz - Math.cos(yaw) * back; if (ground.depth(x, z, 0.35).d <= 0 || back < 1.2) return [x, up, z]; back *= 0.78; up = Math.max(1.5, up * 0.93); }
    return [px - Math.sin(yaw) * back, up, pz - Math.cos(yaw) * back];
  };
  const camFn: Foot["cam"] = (dt) => {
    if (mode === "car") return null;
    const P = pos();
    if (view) { const y = P.yaw + view.yaw; return { pos: [P.x - Math.sin(y) * view.back, view.up, P.z - Math.cos(y) * view.back], look: [P.x, view.lookY ?? 1, P.z], fov: view.fov ?? 40, k: 60 }; }
    const k = camSince < 1.2 ? 2.2 : 7;
    // the moment's own shots
    if (live && frozen() && mode === "foot") {
      const L = live, m = L.main;
      if (L.stage === "play" && L.play === "shot") {
        const D = L.d; const p0 = camOut(W.x, W.z, D.yaw, 3.6, 2.1);
        return { pos: [p0[0] + Math.cos(D.yaw) * 0.9, p0[1], p0[2] - Math.sin(D.yaw) * 0.9], look: [D.gx, 0.7, D.gz], fov: 52, k: 3 };
      }
      if (L.stage === "play" && (L.play === "keepups" || L.play === "photo")) {
        const y = L.play === "photo" ? L.site.yaw : W.yaw + 0.5;
        const cx = L.play === "photo" ? (W.x + m.x) / 2 : W.x, cz = L.play === "photo" ? (W.z + m.z) / 2 : W.z;
        return { pos: [cx + Math.sin(y) * 3.3, 1.45, cz + Math.cos(y) * 3.3], look: [cx, 1.05, cz], fov: 46, k: 3 };
      }
      // the talk: a three-quarter two-shot, 50 degrees off the line between you, 4.5 m back. (A phone is narrow:
      // side-on, both of you fell off the edges; over the shoulder, you hid them or fell out of the frame.)
      const mx = (W.x + m.x) / 2, mz = (W.z + m.z) / 2, a = yawTo(W.x, W.z, m.x, m.z), OFF = 0.87;
      let side = L.d.camSide as number | undefined;
      if (side === undefined) {
        const clear = (sd: number) => { const y = a - sd * OFF; return ground.depth(mx - Math.sin(y) * 4.5, mz - Math.cos(y) * 4.5, 0.35).d <= 0; };
        side = clear(1) ? 1 : clear(-1) ? -1 : 1; L.d.camSide = side;
      }
      const p0 = camOut(mx, mz, a - side * OFF, 4.5, 1.65);
      return { pos: p0, look: [mx, 1.25, mz], fov: 48, k: 3 };
    }
    if (mode === "bike") {
      camYaw = wrap(camYaw + wrap(BK.yaw - camYaw) * Math.min(1, dt * 3.5));
      const f = [Math.sin(BK.yaw), Math.cos(BK.yaw)];
      if (cam === "first") return { pos: [BK.x + f[0] * 0.12, 1.52, BK.z + f[1] * 0.12], look: [BK.x + f[0] * 8, 1.2, BK.z + f[1] * 8], fov: 64, k: camSince < 0.5 ? 6 : 30 };
      if (cam === "wide") { const p0 = camOut(BK.x, BK.z, camYaw, 10, 5.6); return { pos: p0, look: [BK.x + f[0] * 3, 0.8, BK.z + f[1] * 3], fov: 56, k }; }
      const p0 = camOut(BK.x, BK.z, camYaw, 4.6 + BK.v * 0.12, 2.25);
      return { pos: p0, look: [BK.x + f[0] * 3, 1.1, BK.z + f[1] * 3], fov: 54 + BK.v * 0.8, k };
    }
    // on foot: the camera's heading follows the way he walks (most when he walks across the view; not at all
    // when he walks straight at the camera, so pulling back never spins it)
    const da = wrap(W.yaw - camYaw);
    if (W.v > 0.2 && exiting <= 0) camYaw = wrap(camYaw + Math.sin(da) * Math.min(1, dt * (cam === "first" ? 5 : 1.7)));
    if (cam === "first") {
      const f = [Math.sin(W.yaw), Math.cos(W.yaw)];
      return { pos: [W.x + f[0] * 0.1, 1.66, W.z + f[1] * 0.1], look: [W.x + f[0] * 6, 1.45, W.z + f[1] * 6], fov: 66, k: camSince < 0.5 ? 6 : 30 };
    }
    const f = [Math.sin(camYaw), Math.cos(camYaw)];
    if (cam === "wide") { const p0 = camOut(W.x, W.z, camYaw, 9, 5.4); return { pos: p0, look: [W.x + f[0] * 2, 0.9, W.z + f[1] * 2], fov: 54, k }; }
    // over the shoulder: behind, a little to the right, looking past him
    const p0 = camOut(W.x - f[1] * 0.5, W.z + f[0] * 0.5, camYaw, 3.3, 2.0);
    // pushed in close by a wall: look down at him more, so he stays in the picture
    const near = Math.max(0, Math.min(1, (2.6 - Math.hypot(p0[0] - W.x, p0[2] - W.z)) / 1.5)) * 0.7;
    const lf = [W.x + f[0] * 2.4 - f[1] * 0.25, 1.3, W.z + f[1] * 2.4 + f[0] * 0.25];
    return { pos: p0, look: [lf[0] + (W.x - lf[0]) * near, lf[1] + (1.0 - lf[1]) * near, lf[2] + (W.z - lf[2]) * near], fov: 56, k };
  };

  // ───────────────────────── commands ─────────────────────────
  const near = (x: number, z: number, r: number) => Math.hypot(W.x - x, W.z - z) < r;
  const getOut: Foot["getOut"] = () => {
    if (mode !== "car" || !you || !ready) return false;
    const c = o.car(); if (Math.abs(c.v) > 0.6) return false;
    // the driver's door is on the right (a UK car); if there is no room there, the other side
    const box = [carBox()];
    for (const side of [-1, 1]) {
      const lx = Math.cos(c.yaw) * side, lz = -Math.sin(c.yaw) * side;
      const off = o.carSize.w / 2 + BODY_R + 0.08;
      const x = c.x + lx * off, z = c.z + lz * off;
      const clear = (m: number) => { const h = ground.depth(c.x + lx * (off + m), c.z + lz * (off + m), BODY_R); return h.d <= 0; };
      if (!clear(0) || !clear(0.8)) continue;
      void box;
      W.x = x; W.z = z; W.yaw = Math.atan2(lx, lz); W.v = 0; W.w = 0;
      mode = "foot"; exiting = 1.0; camSince = 0; camYaw = c.yaw; cam = cam || "shoulder";
      walker.cancel(); sx = sy = 0;
      you.p.root.visible = true; you.play.loco(0, { fade: 0 });
      return true;
    }
    say("No room to open the door here.");
    return false;
  };
  const getIn: Foot["getIn"] = () => {
    const c = o.car();
    if (mode !== "foot" || !near(c.x, c.z, o.carSize.l / 2 + 1.4) || frozen()) return false;
    mode = "car"; camSince = 0; walker.cancel(); marker.hide(); pathLine.visible = false; sx = sy = 0;
    if (you) you.p.root.visible = false;
    return true;
  };
  const bikeCmd: Foot["bike"] = () => {
    if (!you || frozen()) return;
    if (mode === "bike") {
      if (Math.abs(BK.v) > 1.6) return;
      // step off to the left (or the right if there is no room)
      for (const side of [1, -1]) {
        const x = BK.x + Math.cos(BK.yaw) * 0.75 * side, z = BK.z - Math.sin(BK.yaw) * 0.75 * side;
        if (ground.depth(x, z, BODY_R).d > 0) continue;
        restoreBase(you.p, you.base);
        W.x = x; W.z = z; W.yaw = BK.yaw; W.v = 0;
        bikeAt = { x: BK.x, z: BK.z, yaw: BK.yaw }; bike.park(BK.x, BK.z, BK.yaw);
        mode = "foot"; camSince = 0.6; camYaw = BK.yaw;
        you.play.loco(0, { fade: 0 }); you.play.update(0); you.p.mixer.update(0);
        return;
      }
      say("No room to step off here.");
      return;
    }
    if (mode !== "foot") return;
    if (bikeAt && near(bikeAt.x, bikeAt.z, 1.9)) {
      // get on
      BK.x = bikeAt.x; BK.z = bikeAt.z; BK.yaw = bikeAt.yaw; BK.v = 0; BK.steer = 0; BK.lean = 0;
      bikeAt = null; mode = "bike"; camSince = 0.6; camYaw = BK.yaw; walker.cancel(); marker.hide(); pathLine.visible = false;
      return;
    }
    // bring it to you: beside you, on your left if there is room
    for (const side of [1, -1, 0]) {
      const x = side ? W.x + Math.cos(W.yaw) * 1.05 * side : W.x + Math.sin(W.yaw) * 1.3, z = side ? W.z - Math.sin(W.yaw) * 1.05 * side : W.z + Math.cos(W.yaw) * 1.3;
      if (ground.depth(x, z, BIKE_R).d > 0) continue;
      const c = o.car(); if (Math.hypot(c.x - x, c.z - z) < o.carSize.l / 2 + 0.6) continue;
      bikeAt = { x, z, yaw: W.yaw }; bike.park(x, z, W.yaw); bikePop = 0;
      return;
    }
    say("No room for the bike here.");
  };

  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hitV = new T.Vector3();
  const tapFn: Foot["tap"] = (nx, ny) => {
    if (mode !== "foot" || frozen() || exiting > 0) return false;
    ray.setFromCamera(new T.Vector2(nx, ny), o.camera);
    if (!ray.ray.intersectPlane(plane, hitV)) return false;
    return walkTo(hitV.x, hitV.z);
  };
  const walkTo = (tx: number, tz: number): boolean => {
    if (mode !== "foot" || frozen() || exiting > 0) return false;
    // a tap far off (the horizon): as far as 60 m that way
    const d = Math.hypot(tx - W.x, tz - W.z);
    if (d > 60) { tx = W.x + (tx - W.x) * 60 / d; tz = W.z + (tz - W.z) * 60 / d; }
    const ex = extras();
    const p = ground.path(W.x, W.z, tx, tz, BODY_R, ex);
    if (!p) { say("No way there on foot."); return false; }
    const end = p[p.length - 1];
    marker.show(end[0], end[1], 0.06);
    writePath([W.x, W.z], p);
    walker.go(p, { onArrive: () => { marker.fade(); pathLine.visible = false; } });
    return true;
  };

  const ui: Foot["ui"] = () => {
    const c = o.car();
    let m: MomentUi | null = null;
    if (live && live.stage !== "bye") {
      const L = live, P = pos(), d = Math.hypot(P.x - L.main.x, P.z - L.main.z), r = L.picked >= 0 ? L.def.replies[L.picked] : null;
      m = {
        id: L.def.id, title: L.def.title, who: L.def.who, stage: L.stage, lines: L.def.lines,
        replies: L.def.replies.map((q) => ({ label: q.label, tone: q.tone })), picked: L.picked, answer: r?.answer ?? "",
        play: L.play, hint: L.stage === "play" ? (L.def.hint?.[L.play] ?? "") + (L.play === "fetch" && L.d.have ? " (you have it)" : "") : "",
        count: L.count, need: 5, countdown: L.countdown, tap: L.tap, flash: L.flash > 0, result: L.result, effect: effectWords(L.effect),
        distM: Math.round(d), canTalk: (L.stage === "called" || L.stage === "waiting") && mode === "foot" && d < 3.4,
      };
    }
    return {
      ready, mode, cam,
      canGetOut: ready && mode === "car" && Math.abs(c.v) < 0.5,
      nearCar: mode === "foot" && near(c.x, c.z, o.carSize.l / 2 + 1.4),
      nearBike: mode === "foot" && !!bikeAt && near(bikeAt.x, bikeAt.z, 1.9),
      canStepOff: mode === "bike" && Math.abs(BK.v) < 1.6,
      frozen: frozen(), walkingTo: walker.active, toast, moment: m,
    };
  };

  const marks: Foot["marks"] = () => {
    const out: FootMark[] = [];
    if (mode !== "car") { const c = o.car(); out.push({ k: "car", x: c.x, z: c.z }); }
    if (bikeAt) out.push({ k: "bike", x: bikeAt.x, z: bikeAt.z });
    if (live && live.stage !== "bye" && live.stage !== "result") { out.push({ k: "moment", x: live.main.x, z: live.main.z }); if (ring.visible) out.push({ k: "goal", x: ring.position.x, z: ring.position.z }); }
    return out;
  };

  return {
    mode: () => mode, hand: () => you?.p.bones.RightHand ?? null, ready: () => ready, step, frame, cam: camFn, pos, ui, marks, getOut, getIn, bike: bikeCmd,
    stick: (x, y) => { sx = x; sy = y; },
    tap: tapFn,
    cycleCam: () => { cam = cam === "shoulder" ? "first" : cam === "first" ? "wide" : "shoulder"; camSince = 0.3; },
    talk: startTalk,
    reply: (i) => { if (live?.stage === "talk" && (i === 0 || i === 1)) { live.picked = i; live.stage = "answer"; live.t = 0; } },
    act: () => { tapped = true; },
    next: () => { if (live?.stage === "result") leave(); },
    debug: {
      spawn: (id, ahead = 9) => {
        if (!ready) return false;
        if (live) { for (const p of live.people) { p.show(false); riding.delete(p); } hideProps(); live = null; }
        const P = pos();
        // on the pavement or verge beside the nearest road, `ahead` metres on from you
        const k = net.clamp(P.x, P.z, 0);
        let best: MomentSite | null = null, bd = 1e9;
        for (const L of net.lines) for (let i = 0; i + 3 < L.pts.length; i += 2) {
          const mx = (L.pts[i] + L.pts[i + 2]) / 2, mz = (L.pts[i + 1] + L.pts[i + 3]) / 2, h = Math.atan2(L.pts[i + 2] - L.pts[i], L.pts[i + 3] - L.pts[i + 1]);
          for (const side of [1, -1]) {
            const off = L.w / 2 + 1.5, x = mx + Math.cos(h) * off * side, z = mz - Math.sin(h) * off * side;
            const dd = Math.abs(Math.hypot(x - P.x, z - P.z) - ahead) + (wrap(yawTo(P.x, P.z, x, z) - P.yaw) ** 2) * 2;
            if (dd < bd && net.clamp(x, z, -1).hit && !ground.blocked(x, z, 1.2)) { bd = dd; best = { x, z, yaw: Math.atan2(mx - x, mz - z), rx: mx, rz: mz, rh: h, half: L.w / 2 }; }
          }
        }
        void k;
        clock.active = id;
        return spawn(id, best);
      },
      auto: (on) => { auto = on; },
      state: () => ({ camYaw, inside: ground.blocked(pos().x, pos().z, 0.05), walking: walker.active, toast, mode, ready, T: T0, W: { ...W }, BK: { ...BK }, bikeAt, cam, live: live ? { id: live.def.id, stage: live.stage, t: live.t, play: live.play, count: live.count, x: live.main.x, z: live.main.z, ppl: live.people.map((q) => [q.x, q.z, q.state, q.root.visible]), d: { ...live.d, kid: undefined, run: undefined, keeper: undefined } } : null, peds: peds.map((p) => [p.n.x, p.n.z, p.n.state]), nextAt: clock.nextAt, youClip: you?.play.current }),
      clips: () => (you ? Object.keys(you.p.actions) : []),
      holdCrank: (a) => { holdCrank = a; },
      walkTo: (x, z) => walkTo(x, z),
      view: (v) => { view = v; },
      feet: () => { if (!you) return null; const a = new T.Vector3(), b = new T.Vector3(); you.p.root.updateMatrixWorld(true); you.p.bones.LeftFoot.getWorldPosition(a); you.p.bones.RightFoot.getWorldPosition(b); return [a.x, a.y, a.z, b.x, b.y, b.z]; },
      stats: () => { let tris = 0, meshes = 0; group.traverse((m: any) => { if (m.isMesh && m.visible) { meshes++; const g = m.geometry; tris += (g.index ? g.index.count : g.getAttribute("position").count) / 3; } }); return { meshes, tris: Math.round(tris), bike: parts.triangles, far: farB?.stats?.() ?? null }; },
    },
    dispose: () => { disposed = true; marker.dispose(); scene.remove(group); group.traverse((m: any) => { if (m.isMesh || m.isSprite) { m.geometry?.dispose?.(); const mt = m.material; if (mt) { mt.map?.dispose?.(); mt.dispose?.(); } } }); },
  };
}

export { STREET_MOMENTS };
