/**
 * THE PAGE BEHIND scripts/people3d/head-pictures.mjs: one head at a time, built as YOUR player (the drawn face the
 * game gives you: style3d/toon/yourFace.ts), from the same head files the game loads, shot straight on in a studio.
 *   window.__headPicture(head, size) → a webp data address, `size` square
 *   window.__headSheet([[name, address], …]) → one picture of them all with their names (png)
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { loadPeople3d, loadToonHead, makePerson3d, dressPerson3d, poseClips, relaxToonArms, turnBoneInBody } from "@/lib/star/people3d";
import { addToonFace, toonFaceFor } from "@/lib/star/style3d/toon/face";
import { withToonRim } from "@/lib/star/style3d/toon/shader";
import { setToonYou, TOON_HEAD_LABEL, TOON_PLAYER_HEADS, type ToonHead } from "@/lib/star/style3d/toon/bodies";
import { HAIR_COLOURS, SKIN_TONES, type HairColour, type SkinTone } from "@/lib/star/playerIdentity";

/** Drawn big, then halved until it is the size asked for: clean edges on a 128 px picture. */
const PX = 1024;
/**
 * The skin and hair each head is shown in: colours a player can pick, on a head they suit (people/allowedLooks.ts).
 * A head with no line here still gets a picture (tan, black): add its line when it is a new one.
 */
const SHOWN: Partial<Record<ToonHead, [SkinTone, HairColour]>> = {
  h1: ["olive", "black"], h2: ["fair", "brown"], h4: ["light", "brown"], h5: ["porcelain", "black"], h6: ["fair", "fair"],
  h11: ["deep", "black"], h12: ["brown", "black"], h13: ["olive", "black"], h14: ["light", "brown"], h15: ["fair", "brown"],
  h16: ["dark", "black"], h17: ["light", "black"], h18: ["light", "brown"], h19: ["deep", "black"], h23: ["olive", "black"], h24: ["dark", "black"], h25: ["light", "brown"],
};
/** Hair tied up at the back cannot be seen from straight in front: these two turn (degrees) until the knot shows. */
const TURNED: Partial<Record<ToonHead, number>> = { h18: 40, h19: 34 };
/**
 * The one shot, the first six pictures' own: straight on, a long lens, his eyes in the middle, his hair near the top edge.
 * Metres; `half` is half the picture's height at his face. Hair too tall for it is seen from a little further back, so there is
 * always `air` (a share of the picture) over it. His eyes and face are measured from the head bone, near enough the same on all.
 */
const SHOT = { fov: 14, half: 0.212, air: 0.06, eyesUp: 0.036, eyesAt: 0.52, faceZ: 0.1 };
const KIT = { shirt: "#c8202b", trim: "#c8202b", shorts: "#c8202b" };
const BACK = "#d9d9da";

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(PX, PX, false);
renderer.setClearColor(BACK, 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight("#e4ebf7", "#7a6a60", 1.25));
const key = new THREE.DirectionalLight("#ffeeda", 2.3);
key.position.set(-2.4, 2.8, 3.6);
scene.add(key);
const cam = new THREE.PerspectiveCamera(SHOT.fov, 1, 0.1, 20);
const kit = (async () => { const loader = await withMeshopt(new GLTFLoader()); return { loader, anims: await loadPeople3d(loader, "anims", "new") }; })();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function halved(from: HTMLCanvasElement, size: number): HTMLCanvasElement {
  let c = from;
  while (c.width > size) {
    const n = document.createElement("canvas");
    n.width = n.height = Math.max(size, c.width / 2);
    const x = n.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(c, 0, 0, n.width, n.height);
    c = n;
  }
  return c;
}

/** The first row with anything but the background in it, as a share of the picture. */
function hairTop(): number {
  const c = halved(renderer.domElement, PX / 2), d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40) return Math.floor(i / 4 / c.width) / c.height;
  return 0;
}

async function headPicture(head: ToonHead, size: number): Promise<string> {
  const { loader, anims } = await kit;
  const [skin, hair] = SHOWN[head] ?? ["tan", "black"];
  const look = { skin: SKIN_TONES.find((t) => t.id === skin)!.hex, hair: HAIR_COLOURS.find((h) => h.id === hair)!.hex };
  setToonYou({ head, body: "c1", ...look, hairLook: undefined });
  const p = makePerson3d(THREE, SK as never, await loadToonHead(loader, head), anims, { outline: 0, toonHead: head, you: true });
  dressPerson3d(THREE, p, { ...look, kit: KIT, number: null, badge: null, name: null });
  p.root.updateMatrixWorld(true);
  const bone = p.bones.Head!, bind = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
  if (p.actions.idle) poseClips(p, [["idle", 0.6, 1]]);
  relaxToonArms(THREE, p, 5, 9);
  const turn = TURNED[head] ?? 0;
  p.root.rotation.y = turn / 57.2958;
  p.root.updateMatrixWorld(true);
  // his face to the lens (or `turn` degrees off it): where it points is the head bone's turn since the bind pose (he faces +z there)
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).multiply(bind));
    turnBoneInBody(THREE, p, "Head", [0, 1, 0], turn - Math.atan2(f.x, f.z) * 57.2958);
    turnBoneInBody(THREE, p, "Head", [1, 0, 0], Math.asin(f.y) * 57.2958); // (about his own body's axes: it turned with him)
    const s = new THREE.Vector3(1, 0, 0).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).multiply(bind));
    turnBoneInBody(THREE, p, "Head", [0, 0, 1], -Math.asin(s.y) * 57.2958);
  }
  addToonFace(THREE, p)?.set({ face: toonFaceFor({ smile: 0.3 }), blink: 0, gaze: [turn ? -0.6 : 0, 0], talk: 0 });
  scene.add(p.root);
  p.root.updateMatrixWorld(true);
  const at = bone.getWorldPosition(new THREE.Vector3());
  const aim = (half: number) => {
    const y = at.y + SHOT.eyesUp + (SHOT.eyesAt * 2 - 1) * half;
    cam.position.set(at.x, y, at.z + SHOT.faceZ + half / Math.tan((SHOT.fov * Math.PI) / 360));
    cam.lookAt(at.x, y, at.z);
  };
  const draw = () => withToonRim(THREE, { color: "#ffffff", strength: 0.12, from: [0.4, 0.6, -1] }, () => renderer.render(scene, cam));
  // how tall his hair is, measured off the picture itself
  aim(SHOT.half * 1.5);
  draw();
  const over = (SHOT.eyesAt - hairTop()) * 1.5 / (SHOT.eyesAt - SHOT.air);
  aim(SHOT.half * Math.max(1, over));
  draw();
  await wait(1500); // his pictures (skin paint, eyes) arrive after the first draw asks for them
  draw();
  const url = halved(renderer.domElement, size).toDataURL("image/webp", 0.9);
  scene.remove(p.root);
  return url;
}

async function headSheet(list: [string, string][]): Promise<string> {
  const W = 220, H = 250, cols = 5, c = document.createElement("canvas");
  c.width = W * cols; c.height = H * Math.ceil(list.length / cols);
  const x = c.getContext("2d")!;
  x.fillStyle = "#16302a"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#fff"; x.font = "700 17px DejaVu Sans, sans-serif"; x.textAlign = "center"; x.imageSmoothingQuality = "high";
  for (let i = 0; i < list.length; i++) {
    const [name, src] = list[i];
    const left = (i % cols) * W, top = Math.floor(i / cols) * H, img = new Image();
    img.src = src;
    await img.decode().then(() => x.drawImage(img, left + 10, top + 10, 200, 200)).catch(() => {});
    x.fillText(name, left + W / 2, top + 234);
  }
  return c.toDataURL("image/png");
}

Object.assign(window, { __headPicture: headPicture, __headSheet: headSheet, __heads: TOON_PLAYER_HEADS.map((h) => [h, TOON_HEAD_LABEL[h]]) });
