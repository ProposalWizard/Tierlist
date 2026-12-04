/**
 * THE GUARD OF HONOUR, IN 3D — the walk-out before the farewell match.
 *
 * Leo, 6 Oct 2026 (the plans page): "both teams in two lines clapping. Built
 * in 3D with the one-body people". The same people as the 3D signing and the
 * shop (people3d.ts): Your XI in your club's kit on one side, the Rivals XI in
 * black and gold on the other, every man clapping (his arms set by the same
 * reach-for-a-point solver the signing uses, signing3dRig.ts), his head
 * turning to follow you. You walk out between them towards the camera, stop
 * past the last pair and wave.
 *
 * Where everyone stands and when things happen: lib/star/guardOfHonour.ts.
 * The screen around it (and the drawn fallback for a phone that can't run
 * 3D): components/star/GuardOfHonour.tsx.
 *
 * Kept light (Harry, 5 Oct: "the less lag is BIG"): the line length and the
 * number of men who move follow the phone's 3D quality; the far ones stand
 * still with no outline; one instanced crowd; 30 frames a second on Low.
 * Pure three.js: the shirt number is painted by signing3dTextures.ts.
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  loadPeople3d, makePerson3d, dressPerson3d, playerModelFor, toonHeadsFor, type Person3D, type PeopleBody, type PlayerModel,
} from "./people3d";
import { people3dLook } from "./look3d";
import { solveArm, handWorldQuat, setBoneWorldQuat, rotateBoneWorld, type HandAxes } from "./signing3dRig";
import { rememberGpu, mergeStaticByMaterial } from "./three3d/perf";
import { buildCrowd, crowdKitOn, type Crowd, type CrowdSpot } from "./crowd3d";
import { startArea3d } from "./houseLook/startArea3d";
import { withMeshopt } from "./three3d/meshopt";
import { TIER_PROFILES, quality3dTier, type Quality3d } from "./three3d/quality";
import { makeWalkClip } from "./walkClip";
import { SKIN_TONES, HAIR_COLOURS } from "./playerIdentity";
import { GUARD, OUTLINED, lineLength, clappers, lineZ, startZ, youZAt, youSpeedAt, clapGap, waveWeight, guardRand } from "./guardOfHonour";
import type { SigningYou } from "./signing3dScene";

type Three = typeof import("three");

export interface GuardKit { shirt: string; trim: string }

export interface GuardSceneOptions {
  /** You: skin, face, hair, kit, accessories (the 3D signing's shape). */
  you: SigningYou;
  /** Your XI's kit (your last club's) and the Rivals XI's. */
  ours: GuardKit;
  rivals: GuardKit;
  /** Keeps every man's look and clap the same each time. */
  seed: number;
  /** Fired once, when the walk and the wave are over. */
  onDone?: () => void;
  /** Force a quality (the test page); else the phone's own. */
  tier?: Quality3d;
}

export interface GuardSceneHandle {
  dispose(): void;
  /** Hold the scene still at t seconds (stills for checking). */
  debugSeek(t: number): void;
  /** What is drawn, for a check by numbers. */
  debugInfo(): { tier: Quality3d; men: number; moving: number; t: number; you: number[]; calls: number; triangles: number };
}

interface Man {
  p: Person3D;
  side: 1 | -1;
  /** He claps (the rest stand still). */
  live: boolean;
  phase: number;
}

export async function createGuardScene(container: HTMLElement, opts: GuardSceneOptions): Promise<GuardSceneHandle> {
  const T: Three = await import("three");
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const SkeletonUtils = await import("three/examples/jsm/utils/SkeletonUtils.js");

  const BODY: PeopleBody = people3dLook();

  // ── 3D quality (Settings → Look → "3D quality"): one tier, chosen before
  // the renderer, the same as every other 3D scene.
  const tier: Quality3d = opts.tier ?? quality3dTier();
  const prof = TIER_PROFILES[tier];

  // ── Renderer ──
  const renderer = new T.WebGLRenderer({ antialias: prof.antialias, powerPreference: "high-performance" });
  rememberGpu(renderer);
  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.appendChild(canvas);

  // ── The HOUSE LOOK under floodlights (lib/star/houseLook: the stadium at night's sky light, haze and
  // finishing pass). Its own renderer (a place under it keeps the shared one): "bring your own surface". ──
  const area = await startArea3d(T, container, { area: "farewell", lighting: "floodlit", quality: tier, renderer });
  const scene = area.scene;
  const camera = new T.PerspectiveCamera(55, 1, 0.05, 400);

  // ── Light: the house's one floodlight key, placed where the old key was (front left, high) ──
  const key = area.sun;
  key.position.set(-9, 16, 8);
  key.target.position.set(0, 0, -3);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -14, near: 2, far: 40 });

  // ── The ground: the house materials (the scanned lawn, a pitch mown in stripes across the path) ──
  const { loadHouseMaterials, groundGeometry, stripedGround, boxGeometryM } = await import("./houseLook/materials");
  const mats = await loadHouseMaterials(T, { area: "farewell", tier, anisotropy: prof.anisotropy, photos: ["lawn"] });
  const std = (color: number, rough = 0.9) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
  const owned: THREE.Object3D[] = [];
  const add = <O extends THREE.Object3D>(o: O): O => { scene.add(o); owned.push(o); return o; };
  const grass = add(new T.Mesh(groundGeometry(T, 140, 160, { tones: 0.06, cell: 6 }), mats.lawn({ tones: true })));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = prof.shadows;
  // Mown stripes, 5 m, across the path (stripedGround runs them along its second side: turned a quarter).
  const pitch = add(new T.Mesh(stripedGround(T, 70, 120, { stripe: 5, stripeK: 0.3, cell: 4 }), mats.pitch()));
  pitch.rotation.x = -Math.PI / 2;
  pitch.rotation.z = Math.PI / 2;
  pitch.position.set(0, 0.004, -20);
  pitch.receiveShadow = prof.shadows;
  // The touchline you walk over, and the halfway line beyond.
  const chalk = new T.MeshBasicMaterial({ color: 0xf2f5f0 });
  for (const z of [2.6]) {
    const l = add(new T.Mesh(new T.PlaneGeometry(60, 0.12), chalk));
    l.rotation.x = -Math.PI / 2;
    l.position.set(0, 0.012, z);
  }
  const touch = add(new T.Mesh(new T.PlaneGeometry(0.12, 60), chalk));
  touch.rotation.x = -Math.PI / 2;
  touch.position.set(-7.5, 0.012, -20);

  // ── The stands and the crowd ──
  // the terraces: the house concrete, dark (a stand at night)
  const stand = mats.concrete({ colour: "#4a5060" });
  const tiers = (axis: "x" | "z", sign: 1 | -1, near: number) => {
    for (let k = 0; k < 5; k++) {
      const w = 70, d = 2.4, h = 1.1 + k * 1.1;
      const b = add(new T.Mesh(boxGeometryM(T, axis === "x" ? d : w, h, axis === "x" ? w : d), stand));
      const off = near + k * d;
      if (axis === "x") b.position.set(sign * off, h / 2, -12);
      else b.position.set(0, h / 2, sign * off);
    }
  };
  tiers("x", -1, 12);
  tiers("x", 1, 12);
  tiers("z", -1, 24);
  // the upper tiers, back walls and roofs with their light strips (houseLook/stadiumNight.ts, 3D audit fix 6):
  // the roof line closes the top of the picture, where a black sky was
  {
    const { stadiumNight } = await import("./houseLook/stadiumNight");
    const top = 1.1 + 4 * 1.1, depth = 4 * 2.4 + 1.2;
    await stadiumNight(T, scene, { mats, seat: opts.ours.shirt, sides: [
      { axis: "x", at: -12, sign: -1, from: -47, to: 23, top, depth },
      { axis: "x", at: 12, sign: 1, from: -47, to: 23, top, depth },
      { axis: "z", at: -24, sign: -1, from: -35, to: 35, top, depth },
    ] });
  }
  // THE CROWD (lib/star/crowd3d, Dec 2026): fans in the stands in both clubs' colours, the nearest rows real
  // people, the rest cards baked from the same people (built below, once the players' heads are known).
  // ?crowd=0: the old crowd of boxes (a before still).
  const kitCrowd = crowdKitOn();
  /** Where the fans stand: two staggered rows on each terrace, most of them on the stand behind the tunnel. */
  const crowdSpots: CrowdSpot[] = [];
  if (kitCrowd) {
    let at = 0;
    for (let k = 0; k < 5; k++) {
      const y = 1.1 + k * 1.1;
      for (const [row, dz] of [[0, 0.75], [1, 1.75]] as const) {
        // the back stand: 0.62 m a fan, rows staggered
        for (let x = -25 + row * 0.31; x <= 25; x += 0.62) {
          const j = guardRand(opts.seed, at++, 111);
          if (j < 0.06) continue; // a gap now and then
          crowdSpots.push({ x: x + (j - 0.5) * 0.12, y, z: -(24 + k * 2.4 + dz), yaw: 0, group: Math.abs(x) > 19 ? 1 : 0 });
        }
        // the side stands (one row a terrace: the camera hardly sees them)
        if (row === 0) for (const sx of [-1, 1]) for (let z = -30; z <= 4; z += 0.7) {
          crowdSpots.push({ x: sx * (12 + k * 2.4 + dz), y, z: z + (guardRand(opts.seed, crowdSpots.length, 112) - 0.5) * 0.15, yaw: sx > 0 ? -Math.PI / 2 : Math.PI / 2, group: sx > 0 && z < -18 ? 1 : 0 });
        }
      }
    }
  }
  if (!kitCrowd) {
  // One instanced crowd: a head-and-shoulders block in a shirt colour.
  const CROWD = tier === "low" ? 1100 : tier === "medium" ? 1800 : 2600;
  const fanGeo = new T.BoxGeometry(0.5, 0.62, 0.4);
  const fanMat = new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const crowd = add(new T.InstancedMesh(fanGeo, fanMat, CROWD));
  const palette = [opts.ours.shirt, opts.ours.trim, opts.rivals.shirt, opts.rivals.trim, "#e5e7eb", "#1f2937", "#9ca3af", opts.ours.shirt];
  const m4 = new T.Matrix4();
  const col = new T.Color();
  for (let i = 0; i < CROWD; i++) {
    const r1 = guardRand(opts.seed, i, 101), r2 = guardRand(opts.seed, i, 102), r3 = guardRand(opts.seed, i, 103);
    const k = Math.floor(r1 * 5);
    // Most of them in the stand behind the tunnel, which the camera faces.
    const where = r3 < 0.2 ? 0 : r3 < 0.4 ? 1 : 2;
    const along = where === 2 ? (r2 - 0.5) * 50 : -30 + r2 * 34;
    const off = (where < 2 ? 12 : 24) + k * 2.4 + 0.6;
    const y = 1.1 + k * 1.1 + 0.28;
    if (where === 0) m4.makeTranslation(-off, y, along);
    else if (where === 1) m4.makeTranslation(off, y, along);
    else m4.makeTranslation(along, y, -off);
    crowd.setMatrixAt(i, m4);
    crowd.setColorAt(i, col.set(palette[Math.floor(guardRand(opts.seed, i, 104) * palette.length)]));
  }
  crowd.instanceMatrix.needsUpdate = true;
  if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
  }
  // Lit advertising boards round the pitch, in both sides' colours (merged with the floodlight towers below:
  // 26 draws become 4, room for the crowd's real people).
  const props = add(new T.Group());
  const boardA = new T.MeshBasicMaterial({ color: new T.Color(opts.ours.shirt), toneMapped: false });
  const boardB = new T.MeshBasicMaterial({ color: new T.Color(opts.rivals.trim), toneMapped: false });
  for (let k = 0; k < 10; k++) {
    const b = props.add(new T.Mesh(new T.BoxGeometry(5.6, 0.8, 0.12), k % 2 ? boardB : boardA)).children.at(-1)!;
    b.position.set(-25 + k * 5.7, 0.4, -20.5);
  }
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const b = props.add(new T.Mesh(new T.BoxGeometry(0.12, 0.8, 5.6), (k + (sx > 0 ? 1 : 0)) % 2 ? boardB : boardA)).children.at(-1)!;
      b.position.set(sx * 9.5, 0.4, -18 + k * 5.7);
    }
  }
  // Floodlight towers: a mast and a lit panel at each corner.
  const lamp = new T.MeshBasicMaterial({ color: 0xfffbea, toneMapped: false });
  const mast = std(0x2a3346, 0.6);
  for (const [x, z] of [[-17, 6], [17, 6], [-17, -34], [17, -34]] as const) {
    const m = props.add(new T.Mesh(new T.BoxGeometry(0.5, 22, 0.5), mast)).children.at(-1)!;
    m.position.set(x, 11, z);
    const p = props.add(new T.Mesh(new T.BoxGeometry(3.4, 1.8, 0.3), lamp)).children.at(-1)!;
    p.position.set(x, 22.5, z);
    p.lookAt(0, 0, -6);
  }
  {
    const { mergeGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
    mergeStaticByMaterial(T, mergeGeometries, props);
  }

  // ── The tunnel you come out of ──
  const n = lineLength(tier);
  const z0 = startZ(n);
  const tunnelZ = z0 - 1.6;
  const brick = mats.concrete({ colour: "#5a5f6c" });
  for (const s of [-1, 1]) {
    const pillar = add(new T.Mesh(boxGeometryM(T, 0.5, 2.9, 0.6), brick));
    pillar.position.set(s * 1.25, 1.45, tunnelZ);
  }
  const lintel = add(new T.Mesh(boxGeometryM(T, 3.0, 0.5, 0.6), brick));
  lintel.position.set(0, 3.1, tunnelZ);
  const mouth = add(new T.Mesh(new T.PlaneGeometry(2.0, 2.9), new T.MeshBasicMaterial({ color: 0x06080d })));
  mouth.position.set(0, 1.45, tunnelZ - 0.25);

  // ── The HOUSE SKY over the stands (the floodlit night: stars, no moon) and the HOUSE GROUND: the walk
  // out of the tunnel worn to earth, the touchline scuffed where the subs stand, grime at the boards' foot ──
  {
    const { houseScenery } = await import("./houseLook/scenery");
    const scn = houseScenery(T, scene, { area: "farewell", tier, look: area.look, sun: key, mats, shadowMap: false, seed: 3 });
    scn.sky();
    const { houseGround } = await import("./houseLook/ground");
    const gd = houseGround(T, scene, { area: "farewell", tier, mats });
    gd.path([[0, tunnelZ + 0.4], [0.1, (tunnelZ + 2.2) / 2], [0, 2.2]], { kind: "worn", width: 1.5, opacity: 0.5 });
    gd.mark("scuff", 0, tunnelZ + 1.2, 2.6, { stretch: 0.7, opacity: 0.7 });
    gd.mark("scuff", -4, 2.9, 3.2, { stretch: 0.35, opacity: 0.45, turn: Math.PI / 2 });
    gd.mark("scuff", 4.5, 2.4, 2.4, { stretch: 0.35, opacity: 0.4, turn: Math.PI / 2 });
    gd.grime([[-27.8, -20.44], [29.1, -20.44]], { side: -1, groundOnly: true, ground: 0.5, opacity: 0.5 });
    for (const sx of [-1, 1]) gd.grime([[sx * 9.44, -20.8], [sx * 9.44, 2.8]], { side: sx > 0 ? -1 : 1, groundOnly: true, ground: 0.45, opacity: 0.45 });
    gd.done();
  }

  // ── People ──
  const loader = await withMeshopt(new GLTFLoader()); // the files are meshopt-packed (scripts/perf3d/shrink-models.mjs)
  const youModel: PlayerModel = playerModelFor(opts.you.hairStyle);
  const models: PlayerModel[] = ["player", "player-buzz", "player-long"];
  // only the heads of the men in the two lines (one id a man, in order) and yours: no suits
  const heads = toonHeadsFor([{ you: true }, ...Array.from({ length: 2 * n }, (_, k) => ({ who: `farewell-${opts.seed}-${k}` }))]);
  const [anims, ...bodies] = await Promise.all([
    loadPeople3d(loader, "anims"),
    ...models.map((m) => loadPeople3d(loader, m, BODY, heads)),
  ]);
  const bodyOf = (m: PlayerModel): GLTF => bodies[models.indexOf(m)];

  const v3 = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const wpos = (o: THREE.Object3D) => { const v = new T.Vector3(); o.getWorldPosition(v); return v; };
  const UP = v3(0, 1, 0);

  const men: Man[] = [];
  const LIVE = clappers(tier);
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < n; i++) {
      const k = men.length;
      const model = models[Math.floor(guardRand(opts.seed, k, 1) * models.length)];
      const live = i < LIVE;
      const p = makePerson3d(T, SkeletonUtils, bodyOf(model), anims, {
        who: `farewell-${opts.seed}-${k}`,
        outline: prof.outlines && i < OUTLINED ? 0.0035 : 0, castShadow: prof.shadows && i < OUTLINED, outlineNear: BODY === "new" ? 1.6 : undefined,
      });
      // Your XI on your left as you walk out (the camera's right), the Rivals XI opposite.
      const ours = side === 1;
      const kit = ours ? opts.ours : opts.rivals;
      dressPerson3d(T, p, {
        skin: SKIN_TONES[Math.floor(guardRand(opts.seed, k, 2) * SKIN_TONES.length)].hex,
        hair: HAIR_COLOURS[Math.floor(guardRand(opts.seed, k, 3) * HAIR_COLOURS.length)].hex,
        kit,
      });
      p.root.position.set(side * GUARD.gapX, 0, lineZ(i) + (guardRand(opts.seed, k, 4) - 0.5) * 0.12);
      // Facing the middle of the path: rest facing is +z; the man on +x faces -x.
      p.root.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(p.root);
      p.root.updateMatrixWorld(true);
      const idle = p.actions.idle;
      if (idle) {
        idle.setEffectiveWeight(1);
        idle.time = guardRand(opts.seed, k, 5) * idle.getClip().duration;
      }
      p.mixer.update(0);
      p.root.updateMatrixWorld(true);
      men.push({ p, side, live, phase: guardRand(opts.seed, k, 6) * Math.PI * 2 });
    }
  }
  // Bones the idle clip does not move are put back each frame before the
  // clap and the head turn go on top, so nothing adds up frame on frame.
  const clipBones = new Set((anims.animations.find((c) => c.name === "idle")?.tracks ?? []).map((tr) => tr.name.split(".")[0]));
  const OWN = ["neck", "Head", "LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand"].filter((b) => !clipBones.has(b));
  const settle = (p: Person3D) => {
    for (const name of OWN) {
      const b = p.bones[name];
      const r = b && p.rest.get(b);
      if (r) b.quaternion.copy(r[1]);
    }
  };

  // The crowd (see the stands above): the fans nearest the camera's view of the back stand are real people.
  let crowd: Crowd | null = null;
  if (kitCrowd) {
    try {
      crowd = await buildCrowd(T, renderer, {
        seed: opts.seed, tier, spots: crowdSpots, groups: [opts.ours, opts.rivals], dress: "fan",
        focus: [0, 1.6, -22], near: { low: 4, medium: 6, high: 8 }[tier], nearMenOnly: true, heads, light: 0.62, tint: "#e8ecff",
        // the camera faces the back stand: real people only on its middle, where they are seen
        skipNear: (s) => Math.abs(s.x) > 6 || s.z > -20, mood: "clap",
      });
      scene.add(crowd.root);
    } catch (e) { console.warn("farewell: the crowd did not load", e); }
  }

  // You.
  const you = makePerson3d(T, SkeletonUtils, bodyOf(youModel), anims, { outline: prof.outlines ? 0.0035 : 0, castShadow: prof.shadows, outlineNear: BODY === "new" ? 1.6 : undefined, you: true });
  dressPerson3d(T, you, {
    skin: opts.you.skin, hair: opts.you.hair, kit: opts.you.kit, number: null,
    face: opts.you.face ?? null, faceSkin: opts.you.face?.skin, accessories: opts.you.accessories,
  });
  you.root.position.set(0, 0, z0);
  scene.add(you.root);
  const walkA = you.actions.jog && you.actions.idle
    ? you.mixer.clipAction(makeWalkClip(T, you.actions.jog.getClip(), you.actions.idle.getClip()))
    : null;
  walkA?.play();
  const waveA = you.actions.wave ?? you.actions.celebrate ?? null;
  const youIdle = you.actions.idle ?? null;

  // ── Posing ──
  type Side = "L" | "R";
  const bn = (s: Side, part: "Arm" | "ForeArm" | "Hand") => (s === "R" ? "Right" : "Left") + part;
  const axesOf = (p: Person3D, s: Side): HandAxes => {
    const h = p.hand[s];
    return { along: h.along, palm: h.palm, side: new T.Vector3().crossVectors(h.along, h.palm).normalize() };
  };
  const tmpQ = new T.Quaternion();
  /** A clap: both wrists in front of the chest, palms facing, `gap` apart. */
  const clap = (m: Man, t: number) => {
    const p = m.p;
    const q = p.root.quaternion;
    const fwd = v3(0, 0, 1).applyQuaternion(q);
    const left = v3(1, 0, 0).applyQuaternion(q);
    const chest = wpos(p.bones.Spine02 ?? p.bones.Spine ?? p.bones.Hips);
    const centre = chest.clone().addScaledVector(fwd, 0.3).addScaledVector(UP, 0.02);
    const gap = clapGap(t, m.phase);
    const along = fwd.clone().multiplyScalar(0.75).addScaledVector(UP, 0.65).normalize();
    for (const s of ["L", "R"] as Side[]) {
      const out = s === "L" ? 1 : -1;
      // The wrist sits a hand's width back from where the palms meet.
      const len = p.hand[s].len || 0.18;
      const wrist = centre.clone()
        .addScaledVector(left, out * (gap / 2 + 0.03))
        .addScaledVector(along, -len * 0.55);
      const pole = left.clone().multiplyScalar(out * 0.7).addScaledVector(UP, -0.65).addScaledVector(fwd, -0.15);
      const up = p.bones[bn(s, "Arm")], lo = p.bones[bn(s, "ForeArm")], ha = p.bones[bn(s, "Hand")];
      if (!up || !lo || !ha) continue;
      solveArm(T, up, lo, ha, wrist, pole, 1);
      // Palm towards the other hand.
      const palm = left.clone().multiplyScalar(-out);
      setBoneWorldQuat(T, ha, handWorldQuat(T, axesOf(p, s), along, palm));
    }
  };
  /** Turn his head (and a little of his neck) towards a point, sideways only. */
  const follow = (m: Man, target: THREE.Vector3, w: number) => {
    const p = m.p;
    const head = p.bones.Head;
    if (!head) return;
    const fwd = v3(0, 0, 1).applyQuaternion(p.root.quaternion);
    const to = target.clone().sub(wpos(head));
    to.y = 0;
    if (to.lengthSq() < 1e-6) return;
    to.normalize();
    const ang = Math.max(-1.05, Math.min(1.05, Math.atan2(fwd.z * to.x - fwd.x * to.z, fwd.x * to.x + fwd.z * to.z))) * w;
    if (p.bones.neck) rotateBoneWorld(T, p.bones.neck, tmpQ.setFromAxisAngle(UP, ang * 0.4));
    rotateBoneWorld(T, head, tmpQ.setFromAxisAngle(UP, ang * 0.6));
  };

  // ── The camera: down the path, backing off as you come; then on you ──
  const camAt = (t: number) => {
    const yz = youZAt(t, n);
    const k = Math.max(0, Math.min(1, (t - GUARD.walkFrom) / (GUARD.walkTo - GUARD.walkFrom)));
    const e = k * k * (3 - 2 * k);
    const pos = v3(0, 1.5 - 0.05 * e, 5.4 - 1.5 * e);
    const look = v3(0, 1.3 + 0.05 * e, Math.max(yz - 2.6 + 1.6 * e, z0 - 2));
    return { pos, look };
  };

  // ── One frame ──
  let t = 0;
  let last = performance.now();
  let raf = 0;
  let frozen = false;
  let disposed = false;
  let doneFired = false;
  const minFrame = prof.fpsCap === 30 ? 1000 / 31 : 0;
  const pose = (time: number, dt: number) => {
    const youPos = v3(0, 1.55, youZAt(time, n));
    // The men: their idle, then the clap and the head turn on top.
    for (const m of men) {
      // A still man holds the one clap he was given at the start.
      if (!m.live && time > 0) continue;
      m.p.mixer.update(dt);
      settle(m.p);
      m.p.root.updateMatrixWorld(true);
      follow(m, youPos, 0.85);
      clap(m, m.live ? time : 0.12);
    }
    // You: walking, then the wave.
    const speed = youSpeedAt(time, n);
    const ww = waveWeight(time);
    const walking = Math.min(1, speed / 0.45) * (1 - ww);
    if (walkA) { walkA.setEffectiveWeight(walking); walkA.timeScale = Math.max(0.5, speed / 1.7); }
    if (youIdle) youIdle.setEffectiveWeight(Math.max(0, 1 - walking - ww));
    if (waveA) waveA.setEffectiveWeight(ww);
    you.mixer.update(dt);
    you.root.position.z = youZAt(time, n);
    you.root.updateMatrixWorld(true);
    const c = camAt(time);
    camera.position.copy(c.pos);
    camera.lookAt(c.look);
    crowd?.update(dt, time, camera);
  };
  const draw = () => area.render(scene, camera);
  const tick = (now: number) => {
    if (disposed) return;
    raf = requestAnimationFrame(tick);
    if (frozen) return;
    if (now - last < minFrame) return;
    // Real time, up to 4 frames a second: a playtest at 5-10 frames a second
    // saw the 10-second walk-out take 40 to 80 seconds with a 0.05 s cap.
    // The cap still stops a jump after the phone wakes from a locked screen.
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    t += dt;
    pose(t, dt);
    area.frame(now, prof.fpsCap);
    draw();
    if (!doneFired && t >= GUARD.end) { doneFired = true; opts.onDone?.(); }
  };

  const fit = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // A tall phone sees less across: widen the view so both lines stay in.
    camera.fov = w / h < 0.62 ? 52 : 46;
    camera.updateProjectionMatrix();
  };
  fit();
  const ro = new ResizeObserver(() => { fit(); if (frozen) draw(); });
  ro.observe(container);
  pose(0, 0);
  await area.compile(scene, camera);
  draw();
  raf = requestAnimationFrame(tick);

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      crowd?.dispose();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        // The bodies' geometry is shared with the page's cache: only their materials go.
        if ((mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) { (mesh.material as THREE.Material).dispose(); return; }
        if (mesh.geometry) mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const mt of mats) mt.dispose();
      });
      area.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
    debugSeek(at: number) {
      frozen = true;
      // Step there so the clips and the claps are where they would be.
      const steps = Math.max(1, Math.round(at * 20));
      t = 0;
      for (let i = 0; i < steps; i++) { t += at / steps; pose(t, at / steps); }
      draw();
    },
    debugInfo() {
      const r = (v: THREE.Vector3) => [v.x, v.y, v.z].map((x) => +x.toFixed(2));
      return {
        tier, men: men.length, moving: men.filter((m) => m.live).length, t: +t.toFixed(2),
        you: r(you.root.position), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      };
    },
  };
}
