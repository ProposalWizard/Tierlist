/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY PLACES, running (job N, 28 Nov 2026): one walk-around 3D place a story talks in (./plan.ts,
 * ./build.ts). Built on the world kit, imported and never edited (the 3D world chat's reply, 28 Nov):
 * the same people (people3d, the presets, the toon faces), the same walk (Npc, the tap-walk grid), the same
 * camera D behind you (three3d/followCam.ts), the same card (./../interact.ts), the same one renderer
 * (three3d/perf.ts acquireRenderer) and the same light rule. It does what ./../testScene.ts does for the
 * compound's rooms, cut down to what a story needs:
 *
 *  - the people a story casts, each at his SPOT (sat if the spot says so);
 *  - tap the floor to walk, tap a person to walk up to him (interact.ts talkSpot) and see his card, tap a
 *    thing (the chalk door, the ball bag, the plaque) for its card;
 *  - `talk(lines)`: a story's talk held here, each line on its own camera (../storyStage.ts talkShot);
 *  - `play(moment)`: a story moment (a small cut scene: walks, turns, lines, shots) played in the place.
 *
 * ?film: window.__frameStep (frameStep.ts) steps it at fixed times for stills.
 */
import { installAssetVersions } from "../../three3d/assetUrl";
import { shadowSizeFor, type Quality3d } from "../../three3d/quality";
import { startArea3d } from "../../houseLook/startArea3d";
import type { Lighting, OwnLook } from "../../houseLook/baseline";
import { withMeshopt } from "../../three3d/meshopt";
import { loadPeople3d, makePerson3d, dressPerson3d, relaxHands, toonHeadsFor } from "../../people3d";
import { people3dLook } from "../../look3d";
import { addClips, clipInfo, loadAnims3d } from "../../three3d/footballAnims";
import { FollowBoom, FollowZoom, attachFollowZoom, boxRoom, capOnLine, riseForMin, zoomedFollowCam } from "../../three3d/followCam";
import { OrbitCam } from "../../three3d/orbitCam";
import { buildGrid, freeAt, makeTapMarker, reachableToward, tapFloorPoint, TAP_HOLD_MS, type WalkGrid, type XZ } from "../../tapWalk";
import { makeStickWalk } from "../stickWalk";
import { angDiff } from "../../three3d/animBlend";
import { numberCanvas, blobCanvas } from "../../shop3d/textures";
import { toonSkinFor, toonHairFor } from "../../style3d/toon/bodies";
import { publishFrameStep } from "../../frameStep";
import { SmartSet, SlotBook, yawTo, type SmartObject } from "../smartObject";
import { Npc, measureSit, BODY_R, type Body, type NpcWorld } from "../npc";
import { personCard, talkSpot, type InteractCard } from "../interact";
import { talkShot, shotForLine, type Shot, type ShotKind, type StoryMoment } from "../storyStage";
import { STORY_PLACES, type StoryPlaceId, type PlaceTime } from "./plan";
import type { PlaceOut } from "./build";
import type { PeopleTest } from "./peopleTest";

export interface PlacePerson {
  id: string;
  name: string;
  /** Under his name on the card ("Kit man"). */
  title: string;
  /** "staff" wear the presets' own clothes (tracksuit, suit); "player" the club kit. */
  role?: "player" | "staff" | "fan";
  number?: number;
  /** His spot in the place (./plan.ts spots). */
  spot: string;
  /** What he says when you walk up to him (no story talk on). */
  lines?: string[];
  /** Staff clothes: the club's tracksuit (the kit man, the physio; the default for staff), a steward's
   *  hi-vis, or the preset's own (a suit). */
  wear?: "tracksuit" | "hivis" | "casual" | "own";
  /** A people preset by id (lib/star/people/presets.ts), e.g. "trk-kit-man": his own look and clothes. */
  preset?: string;
  /** A woman (job U: lib/star/life/women.ts herLook): built on her own body (lib/star/people/women3d.ts). */
  woman?: import("../../people/women").WomanLookResult;
  /** A kid (3 Dec 2026): a boy's, a teen lad's or a girl's look (lib/star/people/kids.ts kidLook), built on their
   *  own young body the same way as a woman. */
  kid?: import("../../people/kids").AnyKidLook;
}

export interface StoryPlaceOptions {
  place: StoryPlaceId;
  quality?: Quality3d;
  kit: { shirt: string; trim: string };
  club: string;
  away?: { club: string; shirt: string; trim: string };
  you: { name: string; number: number };
  people: PlacePerson[];
  /** The career's unlocks (life/unlocks.ts ids). */
  has?: ReadonlySet<string>;
  time?: PlaceTime;
  town?: string;
  /** Start at your own spot (the talk's stance) instead of the door. */
  atSpot?: boolean;
  /** A moment to play at once (filmed stills: ?moment=). */
  moment?: StoryMoment | null;
  /** Filming: nothing moves until window.__frameStep seeks (stills of a moment at an exact second). */
  film?: boolean;
  /** Inside a story screen: move the picture up by this share of its height, so the people sit above the
   *  story's words (job H did the same for the house's talks). */
  lift?: number;
  /** TEST PAGE ONLY (./peopleTest.ts, docs/plans/PEOPLE_OPTIONS.md): draw the people another way. The game never sets it. */
  peopleTest?: PeopleTest;
}

export interface PlaceCallbacks {
  onCard: (c: InteractCard | null) => void;
  /** The talk's or the moment's line being said now (null: nobody speaking). */
  onLine?: (l: { who: string; name: string; text: string } | null) => void;
  /** A thing's own action (the ball bag's "Do his hundred"): the page decides what it opens. */
  onUse?: (objectId: string) => void;
  onContextLost?: () => void;
}

export interface StoryPlaceController {
  tapId: (id: string) => void;
  /** The on-screen stick (x right, y up, -1..1): the same walk as a tap (../stickWalk.ts). The keys work too. */
  setStick: (x: number, y: number) => void;
  act: (id: string) => void;
  /** Hold a story's talk here: you and `withId` face each other, each line on its own shot. */
  talk: (withId: string, lines: { who: "him" | "you" | "none"; text: string }[]) => void;
  /** Next line of the talk (false: it has ended). */
  next: () => boolean;
  endTalk: () => void;
  play: (m: StoryMoment) => void;
  /** Filming: be at exactly second t of the place (fixed steps, forward only). */
  seek: (t: number) => void;
  stats: () => { calls: number; triangles: number; tier: Quality3d; people: number };
  debug: () => any;
  dispose: () => void;
}

export async function startStoryPlace(container: HTMLElement, cb: PlaceCallbacks, opts: StoryPlaceOptions): Promise<StoryPlaceController> {
  const own: { release?: (root?: any) => void; root?: any } = {};
  try {
    // the people test (./peopleTest.ts): the place's people are these presets, exactly as written, all on the first spot
    const tp = opts.peopleTest?.presets;
    if (tp?.length) {
      const PR = await import("../../people/presets");
      const spot = opts.people[0]?.spot ?? Object.keys(STORY_PLACES[opts.place].spots)[0];
      opts = { ...opts, people: tp.filter((id) => PR.presetById(id)).map((id): PlacePerson => ({ id: `pt-${id}`, name: id, title: "", role: PR.presetById(id)!.roles[0] === "player" ? "player" : "staff", spot, preset: id, wear: "own" })) };
    }
    // the women options test (docs/plans/WOMEN_REBUILD.md): the first woman with another hairstyle or heritage
    const PW = opts.peopleTest;
    if (PW?.womanHair || PW?.womanHeritage) {
      const W = await import("../../people/women");
      opts = { ...opts, people: opts.people.map((m, i) => {
        if (i !== 0 || !m.woman) return m;
        const w = m.woman;
        const l = W.womanLook(w.id, w.womanRole, { age: w.age, club: opts.club, heritage: (PW.womanHeritage as typeof w.heritage) ?? w.heritage, outfit: w.outfitW });
        return { ...m, woman: { ...l, ...(PW.womanHair ? { womanHair: PW.womanHair as typeof w.womanHair } : {}) } };
      }) };
    }
    return await build(container, cb, opts, own);
  } catch (e) {
    if (own.release) { try { own.release(own.root); } catch { /* gone */ } }
    throw e;
  }
}

/**
 * Which house lighting a story place wears (lib/star/houseLook/baseline.ts). Rooms: the warm room. Outdoors:
 * day, evening or night by the place's time. The one look of its own: a room at night is lit by its lamps.
 */
function storyLighting(indoor: boolean, time: PlaceTime): { lighting: Lighting; own?: OwnLook } {
  if (!indoor) return { lighting: time === "evening" ? "evening" : time === "night" ? "night" : "day" };
  if (time === "night") return { lighting: "indoorWarm", own: { hemi: { sky: "#8ea2d6", intensity: 0.45 }, sun: { color: "#ffd9a0", intensity: 1.2 }, reason: "a story room at night (the team hotel): lamp light only, so less sky light and a weaker, warmer key than the day room" } };
  return { lighting: "indoorWarm" };
}

async function build(container: HTMLElement, cb: PlaceCallbacks, opts: StoryPlaceOptions, own: { release?: (root?: any) => void; root?: any }): Promise<StoryPlaceController> {
  const pl = STORY_PLACES[opts.place];
  const THREE: any = await import("three");
  await installAssetVersions();
  const { GLTFLoader }: any = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const SkeletonUtils: any = await import("three/examples/jsm/utils/SkeletonUtils.js");
  const SK = SkeletonUtils.default ?? SkeletonUtils;
  const { mergeGeometries }: any = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
  const { RoundedBoxGeometry }: any = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");

  // the house look (lib/star/houseLook): the renderer, the tone curve, the sky light and the sun, the
  // reflections and the finishing pass all come from there, as the garden and the shop have them
  const area = await startArea3d(THREE, container, { area: "story", quality: opts.quality, ...storyLighting(pl.indoor, opts.time ?? pl.time) });
  const { renderer, release, isOwner, prof, tier, scene } = area;
  own.release = release;
  own.root = scene;
  renderer.shadowMap.autoUpdate = false;
  let disposed = false;
  const onLost = (e: Event) => { e.preventDefault(); if (!disposed) cb.onContextLost?.(); };
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  const camera = new THREE.PerspectiveCamera(56, 1, 0.05, 260);
  const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = prof.anisotropy; return t; };

  // ── the place ──
  const { buildStoryPlace, storyPhotos } = await import("./build");
  // the floors, walls and ground are the house materials (their photo files are fetched here, before the place is built)
  const { loadHouseMaterials } = await import("../../houseLook/materials");
  const mats = await loadHouseMaterials(THREE, { area: "story", tier, anisotropy: prof.anisotropy, photos: storyPhotos(opts.place) });
  const has = opts.has ?? new Set<string>();
  const built: PlaceOut = buildStoryPlace(opts.place, { THREE, scene, prof, tier, kit: opts.kit, club: opts.club, away: opts.away, mergeGeometries, RoundedBox: RoundedBoxGeometry, you: opts.you, has, time: opts.time, town: opts.town, light: { hemi: area.hemi, sun: area.sun, look: area.look }, mats });
  const sun = built.sun;
  { const n = shadowSizeFor(prof, 1024) || 1024; sun.shadow.mapSize.set(n, n); }
  const objects = new SmartSet(built.objects);
  const book = new SlotBook();
  const [bx0, bx1, bz0, bz1] = built.bounds;
  const cell = pl.indoor ? 0.15 : 0.3;
  const grid: WalkGrid = buildGrid(bx0, bx1, bz0, bz1, cell, (x, z) => {
    if (x < bx0 + BODY_R || x > bx1 - BODY_R || z < bz0 + BODY_R || z > bz1 - BODY_R) return false;
    for (const [a, b, c, d] of built.solids) if (x > a - BODY_R && x < b + BODY_R && z > c - BODY_R && z < d + BODY_R) return false;
    return true;
  });

  // ── the people: the presets' looks (own head, build, hair, drawn face), you as yourself ──
  const loader = new GLTFLoader();
  await withMeshopt(loader);
  const PR = await import("../../people/presets");
  const roleOfP = (m: PlacePerson) => (m.role === "staff" ? "staff" : m.role === "fan" ? "fan" : "player") as "staff" | "fan" | "player";
  // a named preset wins (the kit man is the "Kit Man" preset in his tracksuit, not a random staff suit)
  const looks = PR.castScene(opts.people.map((m) => ({ id: `story-${m.id}`, role: roleOfP(m), club: opts.club }))).map((l, i) => {
    const m = opts.people[i], pre = m.preset ? PR.presetById(m.preset) : undefined;
    return pre ? PR.presetLook(pre, `story-${m.id}`, roleOfP(m), { club: opts.club, exact: true }) : l;
  });
  const heads = Array.from(new Set([...toonHeadsFor([{ you: true }]), ...looks.filter((_, i) => !opts.people[i].woman && !opts.people[i].kid).map((l) => l.head)]));
  const PT = opts.peopleTest;
  const plainBody = !!PT && PT.body !== "toon";
  if (PT) (await import("../../human3d/look")).testHumanBodyLook(PT.body === "human" ? "human" : null);
  const [charG, animG, footG] = await Promise.all([
    plainBody ? loadPeople3d(loader, "player", "new", heads, "old") : loadPeople3d(loader, "player", people3dLook(), heads),
    loadPeople3d(loader, "anims", people3dLook()),
    loadAnims3d(loader, "football"),
  ]);
  if (disposed) throw new Error("disposed");
  const walkInfo = clipInfo(footG, "walk"), jogInfo = clipInfo(footG, "jog");
  const outline = PT?.outline !== undefined ? PT.outline : prof.outlines ? 0.006 : 0;
  const FI = await import("../../style3d/toon/faceIdApply");
  const FACE = await import("../../style3d/toon/face");
  const HAIR = await import("../../style3d/toon/hair");
  const faces = new Map<Npc, { rig: any; seed: number }>();
  const hairs: any[] = [];
  const blobT = tex(blobCanvas());
  const blob = (size: number, opacity = 0.75) => {
    const me = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, opacity }));
    me.rotation.x = -Math.PI / 2; me.renderOrder = 1; scene.add(me); return me;
  };
  // staff wear the club's tracksuit (a kit man in a suit read wrong, 28 Nov still) or a steward's hi-vis:
  // the preset's smart-clothes mode with tracksuit colours (people3d.ts PersonLook.suit: "a tracksuit … on a kit body")
  const dark = (h: string) => { const n = parseInt(h.replace("#", ""), 16); const f = (v: number) => Math.round(v * 0.55).toString(16).padStart(2, "0"); return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`; };
  const STAFF_WEAR = {
    hivis: { coat: "#d9ef2a", trousers: "#22262d", shirt: "#d9ef2a", tie: "#d9ef2a", shoes: "#1b1c1f" },
    casual: { coat: "#3b4a5e", trousers: "#2b2f36", shirt: "#3b4a5e", tie: "#3b4a5e", shoes: "#d8d4cb" },
  };
  // TEST PAGE ONLY (the women options, docs/plans/WOMEN_REBUILD.md option B): her as the MakeHuman human with its "female"
  // shape (tools/human3d/female_shape.py), in the human's own clothes and hair. ?wfile= a human file with that shape.
  const testHumanWoman = async (look: import("../../people/women").WomanLookResult) => {
    const H = await import("../../human3d/human");
    const file = new URLSearchParams(window.location.search).get("wfile") ?? H.HUMAN3D_FILE;
    const hg: any = await loader.loadAsync(file);
    const HAIR: Record<string, import("../../human3d/human").HairStyle> = { ponytail: "long", highPony: "long", shoulder: "long", locsLong: "curly", afro: "curly", curlyTop: "curly", bob: "side", setCurls: "curly", longTied: "long", locsLongW: "curly", bobW: "side" };
    const her = look.heritage === "black" ? { african: 1 } : look.heritage === "eastAsian" ? { asian: 1 } : look.heritage === "mixed" ? { african: 0.5, caucasian: 0.5 } : { caucasian: 1 };
    const p = H.makeHuman(THREE, SK, { ...hg, humanWhich: "player" }, animG, {
      female: 1, height: look.woman === "w3" ? 1.51 : look.woman === "w2" ? 1.63 : 1.67, age: look.age, hair: HAIR[look.womanHair] ?? "long", heritage: her,
      outfit: look.cloth === "polo" ? "tracksuit" : look.cloth === "suit" ? "coat" : "casual",
      colours: { main: look.clothColours.top ?? "#2b4170", second: look.clothColours.trim ?? "#eef0f2", trousers: look.clothColours.trousers ?? "#161a24", shoes: look.clothColours.shoes ?? "#f2f2ef" },
    }, { outline, castShadow: tier === "high" });
    dressPerson3d(THREE, p, { skin: look.skin, hair: look.hairColour } as any);
    return { person: p, face: null as any, update() {}, dispose() {} };
  };
  // a woman (job U): her own body, hair, face and clothes, the same clips, walk and sit as everyone here
  const makeHer = async (id: string, look: import("../../people/women3d").OwnLook) => {
    const W3 = await import("../../people/women3d");
    const w = PT?.women === "B" && "woman" in look ? await testHumanWoman(look) : await W3.makeWoman3d(THREE, SK, loader, animG, look, { outline, castShadow: tier === "high", detail: FI.FACE_DETAIL[tier] });
    const p = w.person;
    relaxHands(THREE, p);
    addClips(THREE, p, footG);
    const hipsRest = p.rest.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y;
    const hy = (footG.scene?.userData as any)?.hipsY as number | undefined;
    const size = hy ? hipsRest / hy : 1;
    const loco = [
      ...(walkInfo?.speed ? [{ name: "walk", speed: walkInfo.speed * size }] : []),
      ...(jogInfo?.speed ? [{ name: "jog", speed: jogInfo.speed * size }] : []),
    ];
    scene.add(p.root);
    // she stands in the plain standing clip: the "relaxed" one (people/life.ts, 60% of people by id) is a
    // forward crouch on her body: hips back, head out in front, arms hung forward (Harry on the physio, 3 Dec 2026)
    const n = new Npc(THREE, p, { id, loco, sit: measureSit(THREE, p), idle: PT?.idle ?? "idle" });
    if (w.face) { w.face.set({ face: FACE.toonFaceFor({}), blink: 0 }); faces.set(n, { rig: w.face, seed: id.split("").reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7) }); }
    hairs.push(w);
    return n;
  };
  const makeOne = async (id: string, o: { you?: boolean; staff?: boolean; wear?: PlacePerson["wear"]; preset?: string; number: number; look?: (typeof looks)[number] }) => {
    const Lk = o.look;
    // staff: the tracksuit unless told; a team-mate or pal: the place's clothes (match kit at the club); you: your kit
    const wear = o.you ? null : o.wear ?? (o.staff ? (o.preset ? "own" : "tracksuit") : pl.wear === "kit" ? null : pl.wear);
    const suitMode = wear === "hivis" || wear === "casual";
    const p = plainBody ? makePerson3d(THREE, SK, charG, animG, { outline, castShadow: true }) : makePerson3d(THREE, SK, charG, animG, { outline, castShadow: true, ...(suitMode ? { suit: true } : wear === "tracksuit" ? { suit: false } : {}), ...(o.you ? { you: true } : Lk ? { who: Lk.id, toonHead: Lk.head, toonBody: Lk.build } : { who: id }) });
    if (plainBody) dressPerson3d(THREE, p, { skin: o.you ? "#c68642" : (Lk?.dress as any)?.skin ?? toonSkinFor(id), hair: o.you ? "#2b1b12" : (Lk?.dress as any)?.hair ?? toonHairFor(id), kit: opts.kit, number: tex(numberCanvas(o.number, "#ffffff")) });
    else if (Lk) dressPerson3d(THREE, p, { ...Lk.dress, ...(suitMode ? { suit: STAFF_WEAR[wear as "hivis" | "casual"] } : wear === "tracksuit" ? { suit: undefined, kit: { shirt: dark(opts.kit.shirt), trim: opts.kit.shirt, shorts: "#1d2330", socks: "#1d2330" } } : o.staff ? {} : { kit: { ...(Lk.kit ?? {}), ...opts.kit } }), number: o.staff || wear ? null : tex(numberCanvas(o.number, "#ffffff")) } as any);
    else dressPerson3d(THREE, p, { skin: o.you ? "#c68642" : toonSkinFor(id), hair: o.you ? "#2b1b12" : toonHairFor(id), kit: opts.kit, number: tex(numberCanvas(o.number, "#ffffff")) });
    if (PT?.clothForm && (p.u as any).uCloth) (p.u as any).uCloth.value.w = PT.clothForm;
    let rig: any = null;
    if (Lk && !plainBody) {
      FI.applyToonFaceId(THREE, p, Lk.faceId, { detail: FI.FACE_DETAIL[tier] });
      rig = FACE.addToonFace(THREE, p);
      rig?.set({ face: FACE.toonFaceFor({}), blink: 0 });
      if (Lk.hairMesh) { const h = await HAIR.wearToonHair(THREE, loader, p, Lk.hairMesh, { outline: outline ? 0.0045 : 0 }); if (h) hairs.push(h); }
    }
    relaxHands(THREE, p);
    addClips(THREE, p, footG);
    const hipsRest = p.rest.get(p.bones.Hips)?.[0].y ?? p.bones.Hips.position.y;
    const hy = (footG.scene?.userData as any)?.hipsY as number | undefined;
    const size = hy ? hipsRest / hy : 1;
    const loco = [
      ...(walkInfo?.speed ? [{ name: "walk", speed: walkInfo.speed * size }] : []),
      ...(jogInfo?.speed ? [{ name: "jog", speed: jogInfo.speed * size }] : []),
    ];
    scene.add(p.root);
    const n = new Npc(THREE, p, { id, loco, sit: measureSit(THREE, p), ...(PT?.idle && !o.you ? { idle: PT.idle } : {}) });
    if (rig) faces.set(n, { rig, seed: id.split("").reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 9973, 7) });
    if (!o.you && tier !== "high") p.body.castShadow = false;
    return n;
  };
  const you = await makeOne("you", { you: true, number: opts.you.number });
  you.name = "You";
  const npcs: Npc[] = [];
  const info = new Map<Npc, PlacePerson>();
  for (let i = 0; i < opts.people.length; i++) {
    const m = opts.people[i];
    const own = m.woman ?? m.kid;
    const n = own ? await makeHer(m.id, own) : await makeOne(m.id, { staff: m.role === "staff", wear: m.wear, preset: m.preset, number: m.number ?? [8, 14, 21, 4][i % 4], look: looks[i] });
    n.name = m.name;
    npcs.push(n); info.set(n, m);
  }
  const people = [you, ...npcs];
  const blobs = new Map<Npc, any>(people.map((n) => [n, blob(0.9, n === you ? 0.8 : 0.7)]));
  const world: NpcWorld = {
    grid, book,
    bodies: (): Body[] => people.filter((p) => p.root.visible && p.state !== "hidden").map((p) => { const [x, z] = p.bodyXZ(); return { id: p.id, x, z, r: BODY_R }; }),
  };
  /** Put a person on a spot: stood there facing its way, or sat on its seat. */
  const toSpot = (n: Npc, spotName: string) => {
    const s = pl.spots[spotName];
    if (!s) return;
    const seat = s.sit ? objects.get(s.sit) : undefined;
    if (seat) { n.place(seat.slots[0].stand[0], seat.slots[0].stand[1], seat.slots[0].facing); n.sitNow(world, seat, { slot: "s0" }); }
    else n.place(s.at[0], s.at[1], s.yaw);
  };
  for (const n of npcs) toSpot(n, info.get(n)!.spot);
  if (opts.atSpot && pl.spots.you) toSpot(you, "you");
  else {
    // in at the door, turned to the place's main person (else the way in): he is the first thing you see
    const lead = npcs[0];
    you.place(built.you.x, built.you.z, lead ? yawTo([built.you.x, built.you.z], lead.bodyXZ()) : built.you.yaw);
  }

  // ── the card, the tap ──
  let card: InteractCard | null = null;
  const show = (c: InteractCard | null) => { card = c; cb.onCard(c); };
  const marker = makeTapMarker(THREE, scene);
  let talkWith: Npc | null = null;
  const tapPerson = (n: Npc) => {
    endTalk(); show(null);
    const go = () => {
      const him = n.bodyXZ();
      const spot = talkSpot(him, n.yaw, [you.x, you.z]);
      const arrive = () => {
        n.lookAt = [you.x, you.z];
        if (!n.seated && n.state === "stand") n.face(yawTo([n.x, n.z], [you.x, you.z]));
        const p = info.get(n)!;
        show(personCard({ id: n.id, name: n.name, role: p.title, lines: p.lines ?? ["Alright?"] }));
      };
      if (Math.hypot(spot[0] - you.x, spot[1] - you.z) < 0.35) { you.face(yawTo([you.x, you.z], him), arrive); return; }
      marker.show(spot[0], spot[1]);
      if (!you.walkTo(world, spot, { face: yawTo(spot, him), onArrive: () => { marker.fade(); arrive(); } })) arrive();
    };
    if (you.seated) you.leave(go); else go();
  };
  let pending: SmartObject | null = null;
  const tapObject = (o: SmartObject) => {
    endTalk(); show(null);
    const go = () => {
      const slot = book.free(o)[0] ?? o.slots[0];
      pending = o;
      const cardOf = () => show({ key: `obj:${o.id}`, title: o.label, lines: o.prompt.lines ?? [], actions: [{ id: "use", label: o.prompt.verb, primary: true }, { id: "close", label: "Not now" }] });
      if (!slot) { cardOf(); return; }
      // a seat: walk to the floor beside it, then sit (the coach's and the café's seats are tight: no room to stand in front)
      const at: XZ = slot.stand;
      marker.show(at[0], at[1]);
      if (!you.walkTo(world, at, { face: slot.facing, onArrive: () => { marker.fade(); cardOf(); } })) cardOf();
    };
    if (you.seated) you.leave(go); else go();
  };
  const tapFloor = (p: XZ) => {
    endTalk(); pending = null; show(null);
    // 3 Dec 2026: a tap with no way to it (a wall, past the edge) walks you as far towards it as the floor goes; it used to do nothing
    const go = () => {
      if (you.walkTo(world, p, { onArrive: () => marker.fade() })) { marker.show(p[0], p[1]); return; }
      const q = reachableToward(grid, [you.x, you.z], p);
      if (q && you.walkTo(world, q, { onArrive: () => marker.fade() })) marker.show(q[0], q[1]);
    };
    if (you.seated) you.leave(go); else go();
  };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const tap = (clientX: number, clientY: number) => {
    if (moment) return;
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    let best: { t: number; n: Npc } | null = null;
    for (const n of npcs) {
      if (!n.root.visible) continue;
      const [px, pz] = n.bodyXZ();
      const t = rayCyl(o, d, px, pz, 0.38, n.seated ? 1.35 : 1.9);
      if (t !== null && (!best || t < best.t)) best = { t, n };
    }
    let bestO: { t: number; o: SmartObject } | null = null;
    for (const ob of objects.list) {
      const t = rayCyl(o, d, ob.pick.at[0], ob.pick.at[1], ob.pick.r, ob.pick.h);
      if (t !== null && (!bestO || t < bestO.t)) bestO = { t, o: ob };
    }
    if (best && (!bestO || best.t <= bestO.t + 0.3)) return tapPerson(best.n);
    if (bestO) {
      // 3 Dec 2026: standing AT a thing (under the pull-up bar, at a counter), its tap shape fills the picture and
      // every tap re-opened its card: you could not walk away. So when you are already at it, a tap whose floor
      // point lies clear of the thing is a walk; a tap on the thing itself still opens it.
      const at = bestO.o.pick.at, pr = bestO.o.pick.r;
      const atIt = Math.hypot(you.x - at[0], you.z - at[1]) < pr + 0.9 || bestO.o.slots.some((sl) => Math.hypot(sl.stand[0] - you.x, sl.stand[1] - you.z) < 1.2);
      const fp = atIt ? tapFloorPoint(o, d, [you.x, you.z], 40, 8) : null;
      // (a floor point inside a wall is a tap on the thing: a door still opens)
      if (fp && Math.hypot(fp[0] - at[0], fp[1] - at[1]) > pr + 0.25 && freeAt(grid, fp[0], fp[1])) return tapFloor(fp);
      return tapObject(bestO.o);
    }
    const p = tapFloorPoint(o, d, [you.x, you.z], 40, 8);
    if (p) tapFloor(p);
  };
  const act = (a: string) => {
    if (a === "close") { pending = null; show(null); return; }
    if (a === "use" && pending) {
      const o = pending; pending = null; show(null);
      if (o.kind === "seat") { you.sitNow(world, o, { slot: book.free(o)[0]?.id ?? "s0" }); return; }
      cb.onUse?.(o.id);
    }
  };
  const tapId = (id: string) => { const n = npcs.find((x) => x.id === id); if (n) return tapPerson(n); const o = objects.get(id); if (o) tapObject(o); };
  const orb = new OrbitCam();
  let orbitHold = 0;
  const detachPointer = (() => {
    let down: { x: number; y: number; t: number } | null = null, lastP: { x: number; y: number } | null = null;
    const pd = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; lastP = { x: e.clientX, y: e.clientY }; };
    const pm = (e: PointerEvent) => {
      if (!lastP || !down || container.dataset.pinching || talk || moment) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) return;
      const dx = e.clientX - lastP.x, dy = e.clientY - lastP.y; lastP = { x: e.clientX, y: e.clientY };
      orb.drag(dx, dy); orbitHold = 1.5;
    };
    const pu = (e: PointerEvent) => {
      lastP = null;
      if (!down || container.dataset.pinching) { down = null; return; }
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12 && performance.now() - down.t < TAP_HOLD_MS) {
        if (talk) next(); else tap(e.clientX, e.clientY);
      }
      down = null;
    };
    renderer.domElement.addEventListener("pointerdown", pd); renderer.domElement.addEventListener("pointerup", pu); renderer.domElement.addEventListener("pointermove", pm);
    return () => { renderer.domElement.removeEventListener("pointerdown", pd); renderer.domElement.removeEventListener("pointerup", pu); renderer.domElement.removeEventListener("pointermove", pm); };
  })();

  // ── the talk and the moment: their shots ──
  const portrait = () => (container.clientWidth || 1) / (container.clientHeight || 1) < 0.8;
  const shotOf = (kind: ShotKind, a: Npc, b: Npc): Shot => talkShot(kind, a.bodyXZ(), b.bodyXZ(), { box: built.camBox, ceil: built.ceil, himSat: a.seated, youSat: b.seated, side: 1, portrait: portrait() });
  let held: Shot | { cam: number[]; look: number[]; fov: number } | null = null;
  let talk: { with: Npc; lines: { who: "him" | "you" | "none"; text: string }[]; i: number; last: ShotKind | null } | null = null;
  const sayLine = () => {
    if (!talk) return;
    const l = talk.lines[talk.i];
    const kind = shotForLine(talk.i, l.who, talk.last);
    talk.last = kind;
    held = pl.talkCam ? { cam: pl.talkCam.cam, look: pl.talkCam.look, fov: pl.talkCam.fov } : shotOf(kind, talk.with, you);
    // never a camera inside someone (the coach's seats, a tight corner): the wide, else the place's own
    const inside = (c: number[]) => people.some((p) => { const [x, z] = p.bodyXZ(); return Math.hypot(c[0] - x, c[2] - z) < 0.42 && c[1] < (p.seated ? 1.45 : 1.95); });
    if (inside(held.cam)) { const w = shotOf("wide", talk.with, you); held = inside(w.cam) ? shotOf("two", talk.with, you) : w; }
    cb.onLine?.({ who: l.who === "you" ? "you" : talk.with.id, name: l.who === "you" ? "You" : l.who === "none" ? "" : talk.with.name, text: l.text });
  };
  const startTalk = (withId: string, lines: { who: "him" | "you" | "none"; text: string }[]) => {
    const n = npcs.find((x) => x.id === withId) ?? npcs[0];
    if (!n || !lines.length) return;
    show(null);
    talk = { with: n, lines, i: 0, last: null };
    n.lookAt = you.bodyXZ(); you.lookAt = n.bodyXZ();
    if (!n.seated) n.face(yawTo([n.x, n.z], you.bodyXZ()));
    if (!you.seated) you.face(yawTo([you.x, you.z], n.bodyXZ()));
    sayLine();
  };
  const next = (): boolean => {
    if (!talk) return false;
    talk.i++;
    if (talk.i >= talk.lines.length) { endTalk(); return false; }
    sayLine();
    return true;
  };
  function endTalk() {
    if (!talk) return;
    talk.with.lookAt = null; you.lookAt = null;
    talk = null; held = null; first = true;
    cb.onLine?.(null);
  }
  let moment: { m: StoryMoment; t: number; k: number } | null = null;
  // a moment names people by role word ("legend"); the career's person is "club:legend" or "staff:legend@abc" (job S)
  const byId = (id: string) => (id === "you" ? you : npcs.find((n) => n.id === id) ?? npcs.find((n) => n.id.split("@")[0].endsWith(`:${id}`)) ?? null);
  const stepMoment = (dt: number) => {
    if (!moment) return;
    moment.t += dt;
    const { m } = moment;
    while (moment.k < m.steps.length && m.steps[moment.k].at <= moment.t) {
      const s = m.steps[moment.k++];
      if (s.do === "walk") {
        const n = byId(s.who); if (!n) continue;
        const to: XZ = typeof s.to === "string" ? pl.spots[s.to]?.at ?? [n.x, n.z] : s.to;
        const face = typeof s.to === "string" ? pl.spots[s.to]?.yaw : s.face;
        const go = () => n.walkTo(world, to, { face: face ?? null });
        if (n.seated) n.leave(go); else go();
      } else if (s.do === "face") {
        const n = byId(s.who), t = byId(s.to); if (n && t && !n.seated) n.face(yawTo([n.x, n.z], t.bodyXZ()));
      } else if (s.do === "line") {
        const n = byId(s.who);
        cb.onLine?.({ who: s.who, name: s.who === "you" ? "You" : n?.name ?? "", text: s.text });
      } else if (s.do === "shot") {
        if (s.shot === "fixed" && s.cam && s.look) held = { cam: s.cam, look: s.look, fov: s.fov ?? 52 };
        else if (s.shot !== "fixed") { const a = byId(s.a ?? "") ?? npcs[0], b = byId(s.b ?? "you") ?? you; if (a && b) held = shotOf(s.shot, a, b); }
      } else if (s.do === "act") {
        const n = byId(s.who); if (n && !n.seated) n.act({ clip: s.clip, or: ["idle"] }, s.secs);
      } else if (s.do === "show") {
        built.show(s.what);
        cb.onUse?.(`moment:${s.what}`);
      }
    }
    if (moment.t >= m.duration) { moment = null; held = null; first = true; cb.onLine?.(null); }
  };
  const play = (m: StoryMoment) => { endTalk(); show(null); moment = { m, t: 0, k: 0 }; };

  // ── camera D behind you; a held talk / moment shot when one is on ──
  const zoom = new FollowZoom(pl.indoor ? 0.45 : 0.6);
  const detachZoom = attachFollowZoom(container, zoom);
  const boom = new FollowBoom();
  let CS = zoomedFollowCam(zoom.now);
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), want = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let camYaw = you.yaw + Math.PI, first = true;
  const [cx0, cx1, cz0, cz1] = built.camBox;
  const resize = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    if (opts.lift) camera.setViewOffset(w, h, 0, Math.round(h * opts.lift), w, h);
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(container);
  let heldWas = false;
  const stepCam = (dt: number) => {
    if (held) {
      want.set(held.cam[0], held.cam[1], held.cam[2]); wantLook.set(held.look[0], held.look[1], held.look[2]);
      if (!heldWas) { camPos.copy(want); camLook.copy(wantLook); heldWas = true; }
      else { camPos.lerp(want, Math.min(1, dt * 2.2)); camLook.lerp(wantLook, Math.min(1, dt * 2.6)); }
      if (Math.abs(camera.fov - held.fov) > 0.05) { camera.fov += (held.fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
      camera.position.copy(camPos); camera.lookAt(camLook);
      return;
    }
    if (heldWas) { heldWas = false; first = true; camYaw = you.yaw + Math.PI; }
    zoom.step(dt);
    CS = zoomedFollowCam(zoom.now);
    const fov = portrait() ? CS.fov : 50;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const k = you.speed > 0.3 ? CS.yawK : you.seated ? 0.8 : 0.5;
    camYaw += orb.step(dt);
    if (orbitHold > 0) orbitHold -= dt; else camYaw += angDiff(camYaw, you.yaw + Math.PI) * Math.min(1, dt * k);
    const cfx = -Math.sin(camYaw), cfz = -Math.cos(camYaw);
    const free = (dx: number, dz: number) => boxRoom(you.x, you.z, dx, dz, cx0, cx1, cz0, cz1);
    if (first) boom.reset();
    const len = boom.step(CS.back, free(-cfx, -cfz), dt);
    const up = riseForMin(len, Math.min(built.ceil, CS.height + (CS.back - len) * CS.riseIfShort), built.ceil);
    want.set(you.x - cfx * len, up, you.z - cfz * len);
    wantLook.set(you.x + cfx * CS.lookAhead, you.seated ? CS.lookY - 0.25 : CS.lookY, you.z + cfz * CS.lookAhead);
    if (first) { camPos.copy(want); camLook.copy(wantLook); first = false; }
    else { camPos.lerp(want, Math.min(1, dt * CS.posK)); camLook.lerp(wantLook, Math.min(1, dt * CS.lookK)); }
    const flat = capOnLine(camPos, you.x, you.z, free);
    camPos.y = riseForMin(flat, camPos.y, built.ceil);
    camera.position.copy(camPos); camera.lookAt(camLook);
  };

  // the stick and the keys: never during a talk or a scripted moment
  const stickWalk = makeStickWalk({ THREE, camera, you, world, grid, can: () => !talk && !moment && !filming && you.state !== "hidden", onStart: () => { pending = null; show(null); } });

  // ── one frame ──
  let simT = 0, frameN = 0, shadowT = 0;
  const step = (dt: number) => {
    simT += dt;
    stepMoment(dt);
    stickWalk.step(dt);
    you.update(dt, world, true);
    for (const n of npcs) n.update(dt, world, true);
    blobs.forEach((b, n) => { const [x, z] = n.bodyXZ(); b.visible = n.root.visible; b.position.set(x, 0.012, z); });
    faces.forEach((f, n) => { if (n.root.visible) f.rig.set({ blink: FACE.blinkAt(simT, f.seed) }); });
    for (const h of hairs) h.update?.(dt);
    marker.update(dt);
    built.update(dt);
    stepCam(dt);
    if (sun?.castShadow) {
      shadowT -= dt;
      const moving = people.some((p) => p.root.visible && p.moving && p.person.body.castShadow) || frameN < 3;
      if (moving && shadowT <= 0) { renderer.shadowMap.needsUpdate = true; shadowT = 0.1; }
    }
    frameN++;
  };
  await area.compile(scene, camera);
  if (disposed) throw new Error("disposed");
  if (opts.moment) play(opts.moment);
  // a story talk with nobody drawn (no one cast at a spot): the place with you in it, framed from the
  // place's main spot's side, not camera D on a wall
  else if (opts.atSpot && !npcs.length) {
    const other = Object.entries(pl.spots).find(([n]) => n !== "you")?.[1].at;
    if (other) held = talkShot("ots-you", other, you.bodyXZ(), { box: built.camBox, ceil: built.ceil, youSat: you.seated, portrait: portrait() });
  }
  if (PT && npcs[0]) {
    // the people test's close shots of the first person: front, three-quarter, side (waist up), head (face close)
    // (aimed from his own head joint and the way his body faces, so a shorter person is framed the same)
    const peopleShot = (kind: string | null, i = 0) => {
      const n = npcs[i] ?? npcs[0];
      for (const o of people) { const on = !kind ? true : o === n; o.root.visible = on; const b = blobs.get(o); if (b) b.visible = on; }
      n.root.updateMatrixWorld(true);
      const hp = new THREE.Vector3(); (n.person.bones.Head ?? n.root).getWorldPosition(hp);
      const fw = new THREE.Vector3(); n.root.getWorldDirection(fw);
      const a = Math.atan2(fw.x, fw.z) + (kind === "three" || kind === "walk" ? 0.7 : kind === "side" ? Math.PI / 2 : 0), head = kind === "head";
      // full: the whole body, feet to crown (the women options sheet); walk: the same, three-quarter, while she walks
      const full = kind === "full" || kind === "walk";
      const d = head ? 0.72 : full ? 3.1 : 1.55, fx = Math.sin(a), fz = Math.cos(a), hy = hp.y + 0.07;
      held = kind ? (full ? { cam: [hp.x + fx * d, hp.y * 0.55, hp.z + fz * d], look: [hp.x, hp.y * 0.5, hp.z], fov: 40 } : { cam: [hp.x + fx * d, head ? hy : hy - 0.28, hp.z + fz * d], look: [hp.x, head ? hy - 0.02 : hy - 0.36, hp.z], fov: 40 }) : null;
      heldWas = false;
      stepCam(0); area.render(scene, camera);
    };
    (window as any).__peopleShot = peopleShot;
    // the women options test: the first person walks a straight line across the room (then __peopleShot("walk"))
    // … and stands on the open floor at the door first (the bed is in front of her own spot)
    (window as any).__peoplePlace = (i = 0) => { const n = npcs[i] ?? npcs[0]; you.root.visible = false; n.place(built.you.x, built.you.z, built.you.yaw); return true; };
    (window as any).__peopleWalk = (i = 0) => {
      const n = npcs[i] ?? npcs[0];
      if (n.seated) return false;
      const [x, z] = n.bodyXZ();
      const fw = new THREE.Vector3(); n.root.getWorldDirection(fw);
      return n.walkLine([[x + fw.x * 2.2, z + fw.z * 2.2]], undefined, { free: true });
    };
    (window as any).__peopleTest = { npcs, THREE, darkSkin: (await import("../../style3d/toon/shader")).setToonDarkSkin, darkSkinDefault: ((D) => [D.sheen, D.edge, D.lift])((await import("../../style3d/toon/shader")).TOON_DARK_SKIN) };
    if (PT.shot) peopleShot(PT.shot);
  }
  let last = performance.now(), filming = false;
  const loop = () => {
    if (filming || disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    step(dt);
    area.frame(now);
    area.render(scene, camera);
  };
  if (opts.film) { stepCam(0); area.render(scene, camera); }
  else if (isOwner()) renderer.setAnimationLoop(loop);
  const FIX = 1 / 30;
  const seekTo = (t: number) => {
    if (!filming) { filming = true; renderer.setAnimationLoop(null); }
    while (simT + FIX / 2 < t) step(FIX);
    area.render(scene, camera);
  };
  const unpublish = publishFrameStep({ duration: opts.moment?.duration ?? 10, seek: seekTo });


  const ctrl: StoryPlaceController = {
    tapId, setStick: (x, y) => stickWalk.set(x, y), act, talk: startTalk, next, endTalk, play, seek: seekTo,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, tier, people: people.filter((p) => p.root.visible).length }),
    debug: () => ({
      place: opts.place, tier, simT: +simT.toFixed(2), card: card?.title ?? null, talk: talk ? talk.i : null, moment: moment ? +moment.t.toFixed(2) : null,
      you: you.info(), people: npcs.map((n) => n.info()),
      women: opts.people.map((m) => (m.woman ? { id: m.id, body: m.woman.woman, hair: m.woman.womanHair, skin: m.woman.skin, skinId: m.woman.skinId, heritage: m.woman.heritage, head: m.woman.head, age: m.woman.age, outfit: m.woman.outfitW, hairColour: m.woman.hairColour } : null)),
      idles: npcs.map((n) => (n.play as any).locoIdle),
      looks: looks.map((l) => ({ id: l.id, preset: l.preset, name: l.presetName, head: l.head, build: l.build, skin: l.skin, skinId: l.skinId, hair: l.hairColour, hairMesh: l.hairMesh ?? null, cut: l.cut, beard: l.beard })),
      minGap: (() => { let m = Infinity; const b = world.bodies(); for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) m = Math.min(m, Math.hypot(b[i].x - b[j].x, b[i].z - b[j].z)); return +m.toFixed(2); })(),
      meshes: built.meshes, stats: ctrl.stats(),
    }),
    dispose: () => {
      disposed = true;
      unpublish();
      if ((window as any).__storyPlace === ctrl) delete (window as any).__storyPlace;
      if (isOwner()) renderer.setAnimationLoop(null);
      ro.disconnect(); detachZoom(); detachPointer(); stickWalk.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      marker.dispose();
      area.dispose();
      release(scene);
    },
  };
  // the window hook (stills, the test page) is set by the screen that keeps this place (StoryPlace3D), not
  // here: in development React builds a place twice and the first copy must not take the hook with it
  return ctrl;
}

/** Where a ray first meets a standing cylinder (centre x,z, radius r, from the floor to h), or null. */
function rayCyl(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, cx: number, cz: number, r: number, h: number): number | null {
  const ox = o.x - cx, oz = o.z - cz;
  const a = d.x * d.x + d.z * d.z;
  if (a < 1e-9) return null;
  const b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - r * r;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
    if (t < 0) continue;
    const y = o.y + d.y * t;
    if (y >= 0 && y <= h) return t;
  }
  return null;
}
