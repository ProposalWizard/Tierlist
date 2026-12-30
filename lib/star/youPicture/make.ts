/**
 * MAKES YOUR 3D PLAYER'S PICTURE (Harry, 29 Dec 2026, card D1). One hidden 3D renderer for the whole page. It draws one
 * career at a time (never two men at once), keeps the picture (store.ts), and is thrown away IDLE_MS after the last one, so
 * no 3D sits open behind a menu. The man is built with the same parts as Home's (people3d.ts, your drawn face, your
 * barber's hair), but from the look he is GIVEN, never from the player of the career on screen (bodies.ts toonYou): three
 * careers can be drawn one after the other and nothing else in the game notices.
 *
 * The picture is him alone on clear, cut at the shins, always in the same frame, so any screen can put him in front of
 * anything. A failure (no 3D, the phone took it, a file that will not load) answers null and the painted player stays.
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Stage } from "../menu/career/look";
import { endMenuPlayerTry, mayMakeMenuPlayer, startMenuPlayerTry } from "../menu/menuPlayerTry";
import { safeCompileAsync } from "../three3d/safeCompile";
import { quality3dTier } from "../three3d/quality";
import { gentleContext, spareContext } from "../three3d/gentleContext";
import { softwareDrawing, webglAvailable } from "../three3d/webglProbe";
import type { YouLook } from "./look";
import { getYouPicture, putYouPicture, youPictureFromMemory } from "./store";

type Three = typeof import("three");
type People = typeof import("../people3d");

const IDLE_MS = 8000;
/** The frame, in metres: this much air over the top of his head, this wide and this tall (down to his shins). */
export const YOU_FRAME = { air: 0.1, wide: 1.06, tall: 1.42, high: 960, low: 640 } as const;
/** All of him (YouLook.whole): the floor under his boots is `under` metres up from the bottom of the picture. */
export const YOU_WHOLE = { under: 0.06, wide: 1.06, tall: 2.12, high: 1080, low: 720 } as const;

/** Drawn this many times too big and brought down: the stripes, the number and the ink line are smooth. (Instead of the
 *  renderer's own smoothing, which only does the outside edge, and for the same memory.) */
const OVER = 2;

interface Light { sky: string; ground: string; fill: number; sun: string; power: number; from: [number, number, number]; rim: string; edge: number }
/** The light of each ground, on him. */
export const YOU_LIGHT: Record<Stage, Light> = {
  new: { sky: "#ffdcc9", ground: "#66683c", fill: 1.15, sun: "#ffd6ae", power: 2.1, from: [2.8, 3, 3], rim: "#ffb27a", edge: 2.2 },
  non: { sky: "#a9bfdc", ground: "#2e3524", fill: 0.92, sun: "#e6eeff", power: 1.6, from: [-2.6, 4, 2.6], rim: "#cfe0ff", edge: 1.8 },
  lea: { sky: "#b3c5ee", ground: "#38451f", fill: 1.05, sun: "#f6f8ff", power: 2.4, from: [2.6, 4, 2.6], rim: "#e2ecff", edge: 2.2 },
  top: { sky: "#ffe6c2", ground: "#5c4c22", fill: 1.05, sun: "#ffd596", power: 2.6, from: [3, 3.4, 2.4], rim: "#ffc06a", edge: 2.4 },
  leg: { sky: "#e8cf9c", ground: "#40300f", fill: 1.0, sun: "#ffe9c0", power: 2.6, from: [2.6, 4, 2.4], rim: "#ffd468", edge: 2.6 },
};

/** How long it took here (the test page shows it; window.__youPictures). */
export const youPictureStats = { setupMs: [] as number[], manMs: [] as number[], drawMs: [] as number[], kept: 0, failed: 0 };
if (typeof window !== "undefined") (window as unknown as { __youPictures?: unknown }).__youPictures = youPictureStats;

interface Rig {
  T: Three; people: People; renderer: THREE.WebGLRenderer; canvas: HTMLCanvasElement; scene: THREE.Scene; cam: THREE.PerspectiveCamera;
  hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; loader: { loadAsync(url: string): Promise<unknown> };
  SK: { clone(o: THREE.Object3D): THREE.Object3D }; anims: GLTF; lost: boolean;
}
let rig: Promise<Rig> | null = null, built: Rig | null = null, failedAt: number[] = [], idle: ReturnType<typeof setTimeout> | null = null, busy = false;
const queue: { look: YouLook; done: (url: string | null) => void }[] = [];
const making = new Map<string, Promise<string | null>>();

/** Two failures and it rests a minute, then may try again (it was for the rest of the visit). */
const REST_MS = 60_000;
const resting = () => (failedAt = failedAt.filter((t) => Date.now() - t < REST_MS)).length >= 2;
// given back the moment another 3D place is refused one (three3d/gentleContext.ts)
spareContext(() => { if (busy || !built) return false; const r = built.renderer; drop(); r.forceContextLoss(); return true; });

/** Can this device make one at all? */
export const canMakeYou = (): boolean => typeof document !== "undefined" && !resting() && webglAvailable() && !softwareDrawing();

/** His picture: the kept one, or made now, behind any others being made. Null: leave the painted player there. */
export function youPicture(look: YouLook): Promise<string | null> {
  const had = youPictureFromMemory(look.key);
  if (had) return Promise.resolve(had);
  const going = making.get(look.key);
  if (going) return going;
  const p = (async () => {
    const kept = await getYouPicture(look.key);
    if (kept) { youPictureStats.kept++; return kept; }
    if (!canMakeYou() || !mayMakeMenuPlayer(look.key)) return null;
    return new Promise<string | null>((done) => { queue.push({ look, done }); void pump(); });
  })().catch(() => null).finally(() => making.delete(look.key));
  making.set(look.key, p);
  return p;
}

const turn = () => new Promise<void>((done) => setTimeout(done, 16));

async function pump() {
  if (busy) return;
  busy = true;
  if (idle) { clearTimeout(idle); idle = null; }
  while (queue.length) {
    const { look, done } = queue.shift()!;
    let url: string | null = null;
    // written down first: a phone whose page dies half way through does not try the same man for ever (menuPlayerTry.ts)
    startMenuPlayerTry(look.key);
    try {
      rig ??= build();
      const r = await rig;
      const blob = await draw(r, look);
      if (r.lost) throw new Error("the phone took the 3D away");
      if (blob) url = await putYouPicture(look.key, blob);
    } catch (e) {
      console.warn("your player's picture", e);
      failedAt.push(Date.now());
      drop();
    }
    endMenuPlayerTry();
    if (!url) youPictureStats.failed++;
    done(url);
    await turn();
  }
  busy = false;
  idle = setTimeout(drop, IDLE_MS);
}

function drop() {
  const was = rig;
  rig = built = null;
  void was?.then((r) => { r.renderer.dispose(); r.renderer.forceContextLoss(); }).catch(() => {});
}

async function build(): Promise<Rig> {
  const t0 = performance.now();
  const [T, { GLTFLoader }, SkU, { withMeshopt }, people] = await Promise.all([
    import("three"), import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/utils/SkeletonUtils.js"), import("../three3d/meshopt"), import("../people3d"),
  ]);
  const canvas = document.createElement("canvas");
  const context = gentleContext(canvas, { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
  if (!context) throw new Error("no 3D here");
  const renderer = new T.WebGLRenderer({ canvas, context: context as unknown as WebGLRenderingContext, antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
  scene.add(hemi, sun);
  const loader = await withMeshopt(new GLTFLoader());
  const anims = await people.loadPeople3d(loader, "anims", "new");
  const r: Rig = { T, people, renderer, canvas, scene, cam: new T.PerspectiveCamera(15, YOU_FRAME.wide / YOU_FRAME.tall, 0.1, 40), hemi, sun, loader, SK: ((SkU as unknown as { default?: unknown }).default ?? SkU) as Rig["SK"], anims, lost: false };
  canvas.addEventListener("webglcontextlost", () => { r.lost = true; });
  built = r;
  youPictureStats.setupMs.push(Math.round(performance.now() - t0));
  return r;
}

/** What it takes to build him: three, the people parts, a loader with the clips. */
export interface YouParts { T: Three; people: People; SK: Rig["SK"]; loader: Rig["loader"]; anims: GLTF }
/**
 * HIM, IN 3D: his head and build, his own drawn face at the age he is in that save, his barber's hair, his kit, number and
 * boots, stood easy. Used for his picture here and for the man on the plinth in the Hall of Fame (lib/star/hall/museum3d.ts).
 */
export async function buildYou({ T, people, SK, loader, anims }: YouParts, look: YouLook, who = "you-picture") {
  const { you } = look;
  const [{ addToonFace, toonFaceFor }, { yourFaceId }, { applyToonFaceId }, { wearHairOn }, { numberTexture }, { bootWorn }] = await Promise.all([
    import("../style3d/toon/face"), import("../style3d/toon/yourFace"), import("../style3d/toon/faceIdApply"), import("../style3d/toon/yourHair"), import("../style3d/gameplay"), import("../wearables"),
  ]);
  const file = await people.loadToonHead(loader, you.head);
  const p = people.makePerson3d(T, SK, file, anims, { outline: 0.0055, toonHead: you.head, toonBody: you.body, who });
  const number = look.number === null ? null : numberTexture(T, look.number);
  // (his own materials only: the head's file and its pictures are shared with the rest of the game)
  let face: ReturnType<typeof addToonFace> = null;
  const free = () => { face?.dispose(); p.root.removeFromParent(); p.mixer.stopAllAction(); (p.body.material as THREE.Material).dispose(); (p.outline.material as THREE.Material).dispose(); number?.dispose(); };
  try {
    people.dressPerson3d(T, p, { skin: you.skin, hair: you.hair, kit: look.kit, number, name: you.name ?? null, hairCut: you.hairLook?.cut, accessories: [bootWorn(look.boots)] });
    // his own drawn face at the age he is in that save, then his hair, each waited for: a still has one chance
    applyToonFaceId(T, p, yourFaceId(you, look.own), { detail: 1, exact: true });
    face = addToonFace(T, p);
    await wearHairOn(T, p, you.hairLook?.mesh ?? null).catch(() => null);
    pose({ T, people }, p);
    // (on a striped shirt the small number would sit half on a stripe of its own colour: it goes on the middle one)
    const u = p.u as Record<string, { value: { x: number } } | undefined>;
    if (u.uPattern?.value.x === 1 && u.uFrontNum) u.uFrontNum.value.x = 0;
    face?.set({ face: toonFaceFor({ smile: 0.42, proud: 0.2 }), blink: 0, gaze: [0, 0.02], talk: 0 });
    p.root.updateMatrixWorld(true);
  } catch (e) { free(); throw e; }
  return { p, face, free };
}

async function draw(r: Rig, look: YouLook): Promise<Blob | null> {
  const { T, renderer, scene, cam } = r, t0 = performance.now();
  const { withToonRim } = await import("../style3d/toon/shader");
  const F = look.whole ? YOU_WHOLE : YOU_FRAME, high = quality3dTier() === "low" ? F.low : F.high;
  renderer.setSize(Math.round((high * F.wide) / F.tall) * OVER, high * OVER, false);
  cam.aspect = F.wide / F.tall; cam.updateProjectionMatrix();
  const { p, free } = await buildYou(r, look);
  try {
    scene.add(p.root);
    p.root.updateMatrixWorld(true);
    if (look.whole) frameWhole(r, p); else frame(r, p);
    const L = YOU_LIGHT[look.ground];
    r.hemi.color.set(L.sky); r.hemi.groundColor.set(L.ground); r.hemi.intensity = L.fill;
    r.sun.color.set(L.sun); r.sun.intensity = L.power; r.sun.position.set(...L.from);
    youPictureStats.manMs.push(Math.round(performance.now() - t0));
    const t1 = performance.now();
    try { await safeCompileAsync(renderer, scene, cam, 5000); } catch { /* built in the draw */ }
    if (r.lost) return null;
    withToonRim(T, { color: L.rim, strength: L.edge, from: [-0.4, 0.55, -1] }, () => renderer.render(scene, cam));
    const small = document.createElement("canvas");
    small.width = r.canvas.width / OVER; small.height = r.canvas.height / OVER;
    const g = small.getContext("2d");
    if (!g) return null;
    g.imageSmoothingQuality = "high";
    g.drawImage(r.canvas, 0, 0, small.width, small.height);
    const blob = await new Promise<Blob | null>((done) => small.toBlob(done, "image/webp", 0.88));
    small.width = small.height = 0;
    youPictureStats.drawMs.push(Math.round(performance.now() - t1));
    return blob && blob.size > 500 ? blob : null;
  } finally { free(); }
}

/** Stood easy, a little turned, his face to us. */
function pose({ T, people }: Pick<Rig, "T" | "people">, p: import("../people3d").Person3D) {
  p.root.updateMatrixWorld(true);
  const head = p.bones.Head, facing = head ? head.getWorldQuaternion(new T.Quaternion()).invert() : null;
  people.poseClips(p, [["idle", 0.6, 1]]);
  people.turnBoneInBody(T, p, "LeftUpLeg", [0, 0, 1], 3.2);
  people.turnBoneInBody(T, p, "RightUpLeg", [0, 0, 1], -3.2);
  people.relaxToonArms(T, p, 1, 5);
  p.root.rotation.y = 0.36;
  p.root.updateMatrixWorld(true);
  if (!head || !facing) return;
  // (measured: the standing clip has its own turn of the head)
  for (let i = 0; i < 3; i++) {
    const f = new T.Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()).multiply(facing)), across = 5 - (Math.atan2(f.x, f.z) * 180) / Math.PI;
    people.turnBoneInBody(T, p, "neck", [0, 1, 0], across * 0.4);
    people.turnBoneInBody(T, p, "Head", [0, 1, 0], across * 0.6);
    p.root.updateMatrixWorld(true);
  }
}

/** The same frame for every man, hung from the top of his own head: a boy of 17 is not blown up to a man's size. */
function frame({ T, cam }: Rig, p: import("../people3d").Person3D) {
  const at = (p.bones.Head ?? p.root).getWorldPosition(new T.Vector3()), top = at.y + 0.25 + YOU_FRAME.air, mid = top - YOU_FRAME.tall / 2;
  const back = YOU_FRAME.tall / 2 / Math.tan((cam.fov * Math.PI) / 360);
  cam.position.set(at.x * 0.6, mid + 0.02, back + at.z);
  cam.lookAt(at.x * 0.6, mid, 0);
  cam.updateMatrixWorld(true);
}

/** All of him, stood on the floor of the picture. */
function frameWhole({ T, cam }: Rig, p: import("../people3d").Person3D) {
  const at = (p.bones.Hips ?? p.root).getWorldPosition(new T.Vector3()), mid = YOU_WHOLE.tall / 2 - YOU_WHOLE.under;
  cam.position.set(at.x, mid + 0.1, YOU_WHOLE.tall / 2 / Math.tan((cam.fov * Math.PI) / 360) + at.z);
  cam.lookAt(at.x, mid, 0);
  cam.updateMatrixWorld(true);
}
