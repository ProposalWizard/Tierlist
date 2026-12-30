/**
 * THE PAGE BEHIND scripts/still3d/bake.mjs: one man in one pose, drawn from the real 3D (the same files, body, face, ink line
 * and light Home and the cards use) and split into the pictures lib/star/still3d/format.ts describes.
 *   window.__still(head, pose, hair, shaven, rest) → { l, c, p, n, stripes… } as picture data addresses
 *   window.__stillTrue(head, pose, look)  → the same man drawn straight from the 3D in real colours, to compare with
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { loadPeople3d, loadToonHead, makePerson3d, dressPerson3d, poseClips, relaxToonArms, turnBoneInBody, type Person3D, type PersonLook } from "@/lib/star/people3d";
import { addToonFace, toonFaceFor } from "@/lib/star/style3d/toon/face";
import { withToonRim } from "@/lib/star/style3d/toon/shader";
import { setToonYou, TOON_PLAYER_HEADS, TOON_OLDER_HEADS, type ToonHead, type ToonPick } from "@/lib/star/style3d/toon/bodies";
import { yourFaceId } from "@/lib/star/style3d/toon/yourFace";
import { applyToonFaceId } from "@/lib/star/style3d/toon/faceIdApply";
import { HAIR_COLOURS, SKIN_TONES, type HairColour, type SkinTone } from "@/lib/star/playerIdentity";
import { HOME_BALL_REST } from "@/lib/star/homeIdle";
import { makeRealBall } from "@/lib/star/three3d/realBall";
import { numberTexture } from "@/lib/star/style3d/gameplay";
import { bootLookOf, bootWorn } from "@/lib/star/wearables";
import { HEADSHOT_LIGHT } from "@/lib/star/headshot3d/look";
import { BEARDED, DARK_ONLY, LIGHT_TOP, NUM_AREA, NUM_SMALL, OWN_TOP, PARTS, partCode, SHARES, STILL_FRAME, STILL_PATTERNS, SUIT_HEADS, waistUp, type Part, type StillHair, type StillPose } from "@/lib/star/still3d/format";
import { bodyMoves, CAM, headTurn, wearThePlace, type PlaceUniforms } from "@/lib/star/menu/career/you3d";
import * as people from "@/lib/star/people3d";
import { paintStill, type StillWear } from "@/lib/star/still3d/paint";

const OVER = 2;
/** A skin and hair each head suits: his eyes, lips and shading are drawn for it (people/allowedLooks.ts). */
const SHOWN: Partial<Record<ToonHead, [SkinTone, HairColour]>> = {
  h1: ["olive", "black"], h2: ["fair", "brown"], h4: ["light", "brown"], h5: ["fair", "black"], h6: ["fair", "fair"], h10: ["tan", "black"],
  h11: ["deep", "black"], h12: ["brown", "black"], h13: ["olive", "black"], h14: ["light", "brown"], h15: ["fair", "brown"],
  h16: ["dark", "black"], h17: ["light", "black"], h18: ["light", "brown"], h19: ["deep", "black"], h21: ["fair", "brown"], h22: ["brown", "black"], h23: ["olive", "black"],
};
const skinHex = (id: SkinTone) => SKIN_TONES.find((t) => t.id === id)!.hex, hairHex = (id: HairColour) => HAIR_COLOURS.find((h) => h.id === id)!.hex;

const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const rig = (async () => { const loader = await withMeshopt(new GLTFLoader()); return { loader, anims: await loadPeople3d(loader, "anims", "new") }; })();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Set3 { scene: THREE.Scene; cam: THREE.PerspectiveCamera; p: Person3D; rim: { color: string; strength: number; from: [number, number, number] }; w: number; h: number }

/** `shaven`: his sculpted beard taken off, as the barber does (people/allowedLooks.ts: the only choice a head has). */
const cutOf = (shaven: boolean) => ({ scalp: 0, beard: shaven ? 1 : 0, stubble: 0, pattern: 0 });
async function stage(head: ToonHead, pose: StillPose, skin: string, hair: string, shaven: boolean, wear?: PersonLook): Promise<Set3> {
  const { loader, anims } = await rig;
  const { w, h } = STILL_FRAME[pose];
  const scene = new THREE.Scene();
  const you = { head, body: "c1" as const, skin, hair, hairLook: { head, mesh: null, cut: cutOf(shaven) } as unknown as NonNullable<ToonPick["hairLook"]> };
  setToonYou({ ...you, name: "X" });
  const p = makePerson3d(THREE, SK as never, await loadToonHead(loader, head), anims, { outline: waistUp(pose) ? 0.004 : pose === "back" ? 0 : 0.006, toonHead: head, you: true });
  // (dressed once: his drawn beard goes on after it, and a second dressing takes it off)
  dressPerson3d(THREE, p, wear ?? { skin, hair, hairCut: cutOf(shaven), kit: { shirt: "#808080", trim: "#808080", shorts: "#808080", socks: "#808080" }, number: numberTexture(THREE, 8), name: "X", accessories: [{ slot: "boots", color: "#222222", color2: "#222222", stripes: ["#222222", "#222222", "11"] }], ...(pose === "suit" ? { suit: { coat: "#808080", trousers: "#808080", shirt: "#808080", tie: "#808080" } } : {}) });
  scene.add(p.root);
  if (!waistUp(pose)) applyToonFaceId(THREE, p, yourFaceId(you as never, head), { detail: 1, exact: true });
  const face = addToonFace(THREE, p);
  if (pose === "back") return menuStage(scene, p, w, h);
  p.root.updateMatrixWorld(true);
  const bone = p.bones.Head!, bind = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
  poseClips(p, [["idle", 0.6, 1]]);
  turnBoneInBody(THREE, p, "LeftUpLeg", [0, 0, 1], 3.2);
  turnBoneInBody(THREE, p, "RightUpLeg", [0, 0, 1], -3.2);
  relaxToonArms(THREE, p, 5, 9);
  const yaw = pose === "home" ? 0.32 : 16 / 57.2958;
  p.root.rotation.y = yaw;
  p.root.updateMatrixWorld(true);
  // where his face points, off the lens (degrees): measured, the standing clip has its own turn of the head
  const want = pose === "home" ? 9 : 4;
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Vector3(0, 0, 1).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).multiply(bind));
    let d = want - Math.atan2(f.x, f.z) * 57.2958; d = ((d + 540) % 360) - 180;
    turnBoneInBody(THREE, p, "neck", [0, 1, 0], d * 0.4);
    turnBoneInBody(THREE, p, "Head", [0, 1, 0], d * 0.6);
    p.root.updateMatrixWorld(true);
  }
  face?.set({ face: toonFaceFor(waistUp(pose) ? { smile: 0.3 } : { smile: 0.42, proud: 0.2 }), blink: 0, gaze: [0, 0.02], talk: 0 });
  // (standing: Home's own camera, with a strip more under his boots so his ball is whole)
  const homeH = Math.round(h / 1.07), cam = new THREE.PerspectiveCamera(waistUp(pose) ? 20 : 18, w / (waistUp(pose) ? h : homeH), 0.1, 40);
  if (!waistUp(pose)) cam.setViewOffset(w, homeH, 0, 0, w, h);
  const at = bone.getWorldPosition(new THREE.Vector3());
  let rim: Set3["rim"];
  if (waistUp(pose)) {
    // head to waist, as the cards take it (headshot3d/maker.ts), with room for the tallest hair
    const hips = p.bones.Hips!.getWorldPosition(new THREE.Vector3()), top = at.y + 0.33, bottom = hips.y - 0.02, mid = (top + bottom) / 2, mx = (at.x + hips.x) / 2, mz = (at.z + hips.z) / 2;
    cam.position.set(mx, mid + 0.08, mz + (top - bottom) / 2 / Math.tan((20 * Math.PI) / 360));
    cam.lookAt(mx, mid, mz);
    const L = HEADSHOT_LIGHT;
    scene.add(new THREE.HemisphereLight(L.sky, L.ground, L.hemi));
    const key = new THREE.DirectionalLight(L.key, L.keyIntensity); key.position.set(...L.keyFrom); scene.add(key);
    rim = { color: L.rim, strength: L.rimStrength, from: L.rimFrom };
  } else {
    const tall = 1.83 * (p.root.children[0]?.scale.y ?? 1), fit = (tall * 1.08) / 2 / Math.tan((18 * Math.PI) / 360);
    cam.position.set(0, tall * 0.47, fit);
    cam.lookAt(0, tall * 0.535, 0);
    scene.add(new THREE.HemisphereLight("#b9cdf0", "#4a5a2a", 1.1));
    const sun = new THREE.DirectionalLight("#ffe0b0", 2.5); sun.position.set(3.4, 4, 2.2); scene.add(sun);
    rim = { color: "#fff1dd", strength: 0.75, from: [-0.35, 0.55, -1] };
  }
  cam.updateMatrixWorld(true);
  return { scene, cam, p, rim, w, h };
}

/** From behind: the main menu's own man (menu/career/you3d.ts), its camera, cloth and stance, in a plain light the menu then tints for its place. */
const PLAIN = { sky: "#c8cad2", ground: "#4a4a40", fill: 0.85, sun: "#ffffff", power: 0.95, from: [2.4, 3.8, 2.2] as [number, number, number], rim: "#ffffff", edge: 2.6, behind: [0.4, 0.65, -1] as [number, number, number], air: "#808080", haze: 0, dark: 0.6 };
function menuStage(scene: THREE.Scene, p: Person3D, w: number, h: number): Set3 {
  const L = PLAIN, air: PlaceUniforms = { uYT: { value: 0 }, uYWind: { value: 1 }, uYAir: { value: new THREE.Color() }, uYEdge: { value: new THREE.Color() }, uYBack: { value: new THREE.Vector3() }, uYMix: { value: new THREE.Vector4() } };
  wearThePlace(THREE, p, L, air);
  air.uYMix.value.z = 0; // (no grain: two drawings are taken from each other)
  const sun = new THREE.DirectionalLight(L.sun, L.power); sun.position.set(...L.from);
  scene.add(new THREE.HemisphereLight(L.sky, L.ground, L.fill), sun);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.5, 20), n = cam.near / CAM.back, wide = (CAM.tall * 9) / 16;
  cam.projectionMatrix.makePerspective(-CAM.middle * wide * n, (1 - CAM.middle) * wide * n, (CAM.foot + CAM.tall * 0.9 - CAM.eye) * n, (CAM.foot - CAM.eye) * n, cam.near, cam.far);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.position.set(0, CAM.eye, CAM.back); cam.updateMatrixWorld(true);
  poseClips(p, [["idle", 0, 1]]);
  p.root.rotation.set(0, Math.PI, 0);
  const move = bodyMoves(THREE, p, people);
  move.stand(0); move.look(headTurn(0), 0);
  p.root.updateMatrixWorld(true);
  return { scene, cam, p, rim: { color: L.rim, strength: L.edge * 0.1, from: L.behind }, w, h };
}

type U = Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
let target: THREE.WebGLRenderTarget | null = null;
/** One drawing in plain light (no tone curve), brought down to size: rgb already times cover, and the cover. */
function shot(s: Set3): Float32Array {
  const W = s.w * OVER, H = s.h * OVER;
  if (!target || target.width !== W || target.height !== H) { target?.dispose(); target = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, samples: 0 }); }
  renderer.setRenderTarget(target);
  renderer.clear();
  withToonRim(THREE, s.rim, () => renderer.render(s.scene, s.cam));
  const buf = new Float32Array(W * H * 4), out = new Float32Array(s.w * s.h * 4);
  renderer.readRenderTargetPixels(target, 0, 0, W, H, buf);
  renderer.setRenderTarget(null);
  const k = 1 / (OVER * OVER);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = ((H - 1 - y) * W + x) * 4, o = (((y / OVER) | 0) * s.w + ((x / OVER) | 0)) * 4;
    if (buf[i + 3] <= 0.02) continue; // (a man's dots carry marks in their alpha: any is solid)
    for (let c = 0; c < 3; c++) out[o + c] += Math.min(LIGHT_TOP, Math.max(0, buf[i + c])) * k;
    out[o + 3] += k;
  }
  return out;
}

/**
 * `hair`: drawn for dark hair (black and brown) or fair (fair and blond): the shader lights the two differently, so each has its
 * own pictures, right at both its colours. `rest`: the shirt patterns and the number's place too (the same for both).
 */
async function still(head: ToonHead, pose: StillPose, hair: StillHair, shaven: boolean, rest: boolean): Promise<Record<string, string>> {
  const [st] = pose === "suit" ? (["tan", "black"] as const) : SHOWN[head] ?? ["tan", "black"], skin = skinHex(st), hairs = (hair === "dark" ? ["brown", "black"] : ["blond", "blond"]) as [HairColour, HairColour];
  const fairOf = (h: HairColour) => (pose === "suit" && hair === "fair" ? "#a8a49e" : hairHex(h)); // (a fair man in a suit is most often a grey one)
  const s = await stage(head, pose, skin, fairOf(hairs[0]), shaven);
  const u = s.p.u as unknown as U, N = s.w * s.h;
  const blankTex = (a: (x: number, y: number) => number) => {
    const n = 256, d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a(x, y); }
    const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  };
  const none = blankTex(() => 0), full = blankTex(() => 255), across = blankTex((x) => x), up = blankTex((_, y) => y);
  const nums = (n: THREE.Texture, m: THREE.Texture) => { u.uNum.value = n; u.uName.value = m; };
  nums(none, none);
  u.uNumOn.value = 1; u.uNameOn.value = 1; u.uBootK.value.set(1, 1, u.uBootK.value.z, 1);
  const K = u.uSkinK.value.clone(), tone = u.uSkinTone.value.clone(), hairA = u.uHairK.value.clone(), hb = new THREE.Color(fairOf(hairs[1]));
  // (the second fair one is the first with less light: a lighter one is cut off at white here and there, and the difference lies)
  const hairB = hair === "dark" ? new THREE.Vector3(hb.r, hb.g, hb.b) : hairA.clone().multiplyScalar(0.6), brow = u.uFiBrowC?.value.clone();
  const kitCols: [Part, string][] = pose === "suit" ? [["shirt", "uSuitCoat"], ["trim", "uSuitShirt"], ["shorts", "uSuitTrousers"], ["socks", "uSuitTie"]] : [["shirt", "uShirt"], ["trim", "uTrim"], ["shorts", "uShorts"], ["socks", "uSocks"], ["boot", "uBoots"], ["sole", "uBoot2"], ["flash", "uBoot3"], ["studs", "uBoot4"]];
  /** His skin and one of the two hairs, everything he wears black. */
  const plain = (h = hairA, k = 1) => { u.uSkinK.value.copy(K).multiplyScalar(k); u.uSkinTone.value.copy(tone).multiplyScalar(k); u.uHairK.value.copy(h); if (brow) u.uFiBrowC.value.copy(brow).multiplyScalar((h.x + h.y + h.z) / (hairA.x + hairA.y + hairA.z)); for (const [, c] of kitCols) u[c].value.set(0, 0, 0); u.uPat2.value.set(0, 0, 0); u.uPattern.value.x = 0; };
  const HALF = 0.5;
  plain();
  shot(s); await wait(1200); // his pictures (skin paint, eyes) arrive after the first draw asks for them
  const base = shot(s), C = base.slice();
  const one = (set: () => void, by: [number, number, number]) => { plain(); set(); const a = shot(s), o = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = Math.max(0, a[i * 4 + c] - base[i * 4 + c]) / by[c]; return o; };
  const light: Float32Array[] = [];
  {
    // skin and hair: what changes between two skins, and between the two hairs; what is left over is his own (eyes, ink, shine)
    plain(hairA, 0.6); const dim = shot(s);
    plain(hairB); const other = shot(s);
    const S = (light[1] = new Float32Array(N * 3)), H = (light[2] = new Float32Array(N * 3)), t = tone.toArray(), ha = hairA.toArray(), hb2 = hairB.toArray();
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) {
      S[i * 3 + c] = Math.max(0, base[i * 4 + c] - dim[i * 4 + c]) / (0.4 * t[c]);
      H[i * 3 + c] = Math.max(0, (base[i * 4 + c] - other[i * 4 + c]) / (ha[c] - hb2[c]));
      const rest = base[i * 4 + c] - S[i * 3 + c] * t[c], left = rest - H[i * 3 + c] * ha[c];
      if (left < 0) H[i * 3 + c] = Math.max(0, rest / ha[c]); // (as bright as it goes already: right at the first hair, near enough at the other)
      C[i * 4 + c] = Math.max(0, left);
    }
  }
  // what he wears: all of it white for the light, then three at a time (red, green, blue) for whose it is
  const all = one(() => { for (const [, c] of kitCols) u[c].value.setScalar(HALF); }, [HALF, HALF, HALF]);
  for (let n = 0; n < kitCols.length; n += 3) {
    const three = kitCols.slice(n, n + 3), a = one(() => three.forEach(([, c], k) => ((u[c].value as THREE.Color)["rgb"[k] as "r" | "g" | "b"] = HALF)), [HALF, HALF, HALF]);
    three.forEach(([part], k) => {
      const o = (light[PARTS.indexOf(part)] = new Float32Array(N * 3));
      for (let i = 0; i < N; i++) { const t = all[i * 3 + k], f = t > 1e-3 ? Math.min(1, a[i * 3 + k] / t) : 0; for (let c = 0; c < 3; c++) o[i * 3 + c] = all[i * 3 + c] * f; }
    });
  }
  for (let k = 1; k < PARTS.length; k++) light[k] ??= new Float32Array(N * 3); // (a man in a suit has no boots in the picture)
  // everything: how much of the light on each dot belongs to which part
  const T = new Float32Array(N * 3), P = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) {
    let a = 0, b = 0, va = 0, vb = 0;
    for (let k = 1; k < PARTS.length; k++) {
      const v = light[k][i * 3] + light[k][i * 3 + 1] + light[k][i * 3 + 2];
      for (let c = 0; c < 3; c++) T[i * 3 + c] += light[k][i * 3 + c];
      if (v > va) { b = a; vb = va; a = k; va = v; } else if (v > vb) { b = k; vb = v; }
    }
    const f = va + vb > 1e-4 ? vb / (va + vb) : 0, q = Math.round(f * SHARES);
    P[i * 4] = partCode(va > 1e-4 ? a : 0); P[i * 4 + 1] = partCode(q ? b : 0); P[i * 4 + 2] = q * (252 / SHARES); P[i * 4 + 3] = 255;
  }
  // (dots with no part keep the one beside them, so the lossless picture packs small and the edges have no holes)
  for (let y = 0; y < s.h; y++) for (let x = 1; x < s.w; x++) { const i = (y * s.w + x) * 4; if (P[i] === 10 && base[i + 3] > 0) { P[i] = P[i - 4]; } }
  const cover = (i: number) => base[i * 4 + 3];
  const out: Record<string, string> = {
    l: await picture(s, (i, c) => (cover(i) > 0 ? Math.sqrt(T[i * 3 + c] / cover(i) / LIGHT_TOP) * 255 : -1), null, 0.8),
    c: await picture(s, (i, c) => (cover(i) > 0 ? Math.sqrt(C[i * 4 + c] / cover(i) / OWN_TOP) * 255 : -1), (i) => cover(i) * 255, 0.8),
    p: await lossless(s.w, s.h, P),
  };
  if (!rest) { s.scene.clear(); return out; }
  // the second colour of a patterned shirt: its share of the shirt's light
  for (const [k, kind] of Array.from(STILL_PATTERNS.entries())) {
    const a = one(() => { u.uPattern.value.set(k + 1, kind === "hoops" ? 0.11 : 0.1, 0, 0); u.uPat2.value.setScalar(HALF); }, [HALF, HALF, HALF]);
    const m = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) { const t = light[3][i * 3 + 1], v = t > 1e-3 ? Math.round(Math.min(1, a[i * 3 + 1] / t) * 5) * 51 : 0; m[i * 4] = m[i * 4 + 1] = m[i * 4 + 2] = v; m[i * 4 + 3] = 255; }
    out[kind] = await lossless(s.w, s.h, m);
  }
  // where the number and the name land: a ramp put in their place says how far across and up each dot is
  if (!waistUp(pose)) {
    const share = (n: THREE.Texture, m: THREE.Texture, front: boolean) => {
      const fw = u.uFrontNum.value.w; u.uFrontNum.value.w = front ? 1 : 0;
      nums(n, m); const a = one(() => u.uTrim.value.setScalar(HALF), [HALF, HALF, HALF]); nums(none, none);
      u.uFrontNum.value.w = fw;
      const o = new Float32Array(N); for (let i = 0; i < N; i++) { const t = T[i * 3 + 1]; o[i] = t > 1e-3 ? (a[i * 3 + 1] - light[4][i * 3 + 1]) / t : 0; } return o;
    };
    const nw = Math.ceil(s.w / NUM_SMALL), nh = Math.ceil(s.h / NUM_SMALL), d = new Uint8ClampedArray(nw * nh * 4);
    for (let i = 0; i < nw * nh; i++) d[i * 4 + 3] = 255;
    for (const [area, front, isName] of [[NUM_AREA.number, false, false], [NUM_AREA.name, false, true], [NUM_AREA.front, true, false]] as const) {
      if ((pose === "home") !== front) continue;
      const pick = (t: THREE.Texture) => (isName ? share(none, t, front) : share(t, none, front));
      const f = pick(full), a = pick(across), b = pick(up);
      // (a smooth curve through what was measured: his cloth is a gentle curve, and one rough dot made the figures wobble)
      const seen: [number, number, number, number, number][] = [];
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
        const i = Math.min(s.h - 1, y * NUM_SMALL + 1) * s.w + Math.min(s.w - 1, x * NUM_SMALL + 1);
        if (f[i] > 0.9) seen.push([x, y, a[i], b[i], (y * nw + x) * 4]);
      }
      if (seen.length < 12) continue;
      const mx = seen.reduce((t, q) => t + q[0], 0) / seen.length, my = seen.reduce((t, q) => t + q[1], 0) / seen.length, terms = (x: number, y: number) => { const X = (x - mx) / 20, Y = (y - my) / 20; return seen.length > 60 ? [1, X, Y, X * X, X * Y, Y * Y, X ** 3, X * X * Y, X * Y * Y, Y ** 3] : [1, X, Y, X * X, X * Y, Y * Y]; };
      for (const ch of [2, 3] as const) {
        let k = solve(seen.map((q) => terms(q[0], q[1])), seen.map((q) => q[ch]));
        const val = (q: typeof seen[number]) => terms(q[0], q[1]).reduce((t, v, i) => t + v * k[i], 0);
        const good = seen.filter((q) => Math.abs(val(q) - q[ch]) < 0.05); // (again without the odd ones out)
        if (good.length > 12) k = solve(good.map((q) => terms(q[0], q[1])), good.map((q) => q[ch]));
        for (const q of seen) d[q[4] + ch - 2] = val(q) * 255;
      }
      for (const q of seen) d[q[4] + 2] = area;
    }
    out.n = await lossless(nw, nh, d);
  }
  s.scene.clear();
  return out;
}

/** Least squares: the numbers that best turn each row of `A` into its `y`. */
function solve(A: number[][], y: number[]): number[] {
  const n = A[0].length, m = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => A.reduce((t, r) => t + r[i] * r[j], 0) + (i === j ? 1e-9 : 0)), A.reduce((t, r, k) => t + r[i] * y[k], 0)]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]];
    for (let r = 0; r < n; r++) if (r !== i) { const f = m[r][i] / m[i][i]; for (let c = i; c <= n; c++) m[r][c] -= f * m[i][c]; }
  }
  return m.map((r, i) => r[n] / r[i]);
}

/** A soft-packed picture: colours spread out past the edge, so packing never bleeds dark into him. */
async function picture(s: Set3, at: (i: number, c: number) => number, alpha: ((i: number) => number) | null, q: number): Promise<string> {
  const { w, h } = s, N = w * h, v = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) v[i * 3 + c] = at(i, c);
  for (let pass = 0; pass < 24; pass++) {
    const was = v.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (was[i * 3] >= 0) continue;
      let n = 0; const t = [0, 0, 0];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || was[j * 3] < 0) continue; n++; for (let c = 0; c < 3; c++) t[c] += was[j * 3 + c]; }
      if (n) for (let c = 0; c < 3; c++) v[i * 3 + c] = t[c] / n;
    }
  }
  const d = new Uint8ClampedArray(N * 4);
  for (let i = 0; i < N; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = v[i * 3] < 0 ? 128 : v[i * 3 + c]; d[i * 4 + 3] = alpha ? alpha(i) : 255; }
  return toWebp(w, h, d, q);
}
const lossless = (w: number, h: number, d: Uint8ClampedArray) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d")!.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0); return Promise.resolve(c.toDataURL("image/png")); };
function toWebp(w: number, h: number, d: Uint8ClampedArray, _q: number) { return lossless(w, h, d); } // (packed by bake.mjs: it keeps the colours under see-through dots)

/** The real 3D man in real colours, on clear: what the painted one must look like. */
async function stillTrue(head: ToonHead, pose: StillPose, look: StillWear): Promise<string> {
  const s = await stage(head, pose, look.skin, look.hair, !!look.shaven, { skin: look.skin, hair: look.hair, hairCut: cutOf(!!look.shaven), kit: { shirt: look.shirt, trim: look.trim, shorts: look.shorts, socks: look.socks }, number: waistUp(pose) || look.number == null ? null : numberTexture(THREE, look.number), name: waistUp(pose) ? null : look.name ?? null, accessories: [bootWorn(look.boots ?? bootLookOf(null))], ...(pose === "suit" ? { suit: { coat: look.shirt, shirt: look.trim, trousers: look.shorts, tie: look.socks } } : {}) } as PersonLook);
  const W = s.w * OVER, H = s.h * OVER;
  renderer.setSize(W, H, false);
  const draw = () => withToonRim(THREE, s.rim, () => renderer.render(s.scene, s.cam));
  draw(); await wait(1200); draw();
  const c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
  const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(renderer.domElement, 0, 0, s.w, s.h);
  s.scene.clear();
  return c.toDataURL("image/png");
}
/** His ball by his right foot, on its own (the same for every man), in the standing pose's frame. */
async function stillBall(): Promise<string> {
  const s = await stage("h11", "home", skinHex("deep"), hairHex("black"), false);
  s.scene.remove(s.p.root);
  const yaw = 0.32, ball = makeRealBall(THREE, 0.11), [x, y, z] = HOME_BALL_REST, c = Math.cos(yaw), k = Math.sin(yaw);
  ball.position.set(x * c + z * k, y, -x * k + z * c);
  s.scene.add(ball);
  renderer.setSize(s.w * OVER, s.h * OVER, false);
  renderer.render(s.scene, s.cam); await wait(800); renderer.render(s.scene, s.cam);
  const out = document.createElement("canvas"); out.width = s.w; out.height = s.h;
  const g = out.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(renderer.domElement, 0, 0, s.w, s.h);
  return out.toDataURL("image/png");
}
/** Where his head and hips are (metres): the cards' frames are cut out by these. */
async function stillBones(head: ToonHead) {
  const s = await stage(head, "bust", skinHex("tan"), hairHex("black"), false), at = s.p.bones.Head!.getWorldPosition(new THREE.Vector3()), hips = s.p.bones.Hips!.getWorldPosition(new THREE.Vector3());
  s.scene.clear();
  return [at, hips].map((v) => v.toArray().map((n) => +n.toFixed(3)));
}
async function stillPainted(head: ToonHead, pose: StillPose, look: StillWear): Promise<string | null> { const c = await paintStill(head, pose, look); return c ? c.toDataURL("image/png") : null; }

Object.assign(window, { __still: still, __stillTrue: stillTrue, __stillPainted: stillPainted, __stillBall: stillBall, __stillBones: stillBones, __darkOnly: DARK_ONLY, __bearded: BEARDED, __suits: SUIT_HEADS, __heads: [...TOON_PLAYER_HEADS, ...TOON_OLDER_HEADS] });

/** One Star Pass prize as components/star/Podium3D.tsx shows it, on clear: mounted on the page for bake.mjs to photograph. */
(window as unknown as { __prize: (i: number) => Promise<string | null> }).__prize = async (i) => {
  const [dom, react, { default: Podium3D, prizeStill }, { BUILT_IN_CATALOGUE }] = await Promise.all([import("react-dom/client"), import("react"), import("@/components/star/Podium3D"), import("@/lib/star/rewardCatalogue")]);
  const { createRoot } = ((dom as unknown as { default?: typeof dom }).default ?? dom), { createElement } = ((react as unknown as { default?: typeof react }).default ?? react);
  const cfg = BUILT_IN_CATALOGUE.filter((c) => c.art.live)[i]?.art.live;
  if (!cfg) return null;
  document.body.innerHTML = '<div id="prize" style="position:absolute;left:0;top:0"></div>';
  document.body.style.margin = "0";
  createRoot(document.getElementById("prize")!).render(createElement(Podium3D, { cfg }));
  await wait(9000);
  return prizeStill(cfg).split("/").pop()!;
};

const NOBODY = { skin: "#b9805a", face: null, accessories: [], aviators: false, kit: { shirt: "#333333", trim: "#ffffff" }, number: null, hairStyle: "short", hair: "#222222" } as never;
/** Builds one of the game's own 3D rooms on this page and says what is in it, so a part can be left out of the picture. */
async function room(build: (el: HTMLElement) => Promise<unknown>): Promise<THREE.Object3D[]> {
  const scenes = new Set<THREE.Object3D>(), add = THREE.Object3D.prototype.add;
  THREE.Scene.prototype.add = function (this: THREE.Scene, ...a: THREE.Object3D[]) { scenes.add(this); return add.apply(this, a) as THREE.Scene; };
  document.body.style.margin = "0";
  document.body.innerHTML = '<div id="office" style="position:absolute;left:0;top:0;width:480px;height:1000px"></div>';
  await build(document.getElementById("office")!);
  const all: THREE.Object3D[] = [];
  for (const s of Array.from(scenes)) s.traverse((o) => { all.push(o); });
  for (const o of all) if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.layers.disableAll();
  return all;
}
const leaveOut = (o: THREE.Object3D) => o.traverse((m) => m.layers.disableAll());
const sizeOf = (o: THREE.Object3D) => ((o as THREE.Mesh).geometry as unknown as { parameters?: Record<string, number> } | undefined)?.parameters ?? {};
/** The Golden Ball's stage and the awards room with nobody in them, at one moment of the night (`t`). */
(window as unknown as { __gala: (which: string, t: number) => Promise<number> }).__gala = async (which, t) => {
  let seek: ((t: number) => void) | null = null;
  const man = (rank: number) => ({ rank, isPlayer: false, name: `A${rank}`, club: "Arsenal", goals: 1, assists: 1, rating: 7, ratingIsReal: false, trophies: [], score: 1 });
  const all = await room(async (el) => {
    if (which === "ball") {
      const [{ createNightScene }, { nightPlan }] = await Promise.all([import("@/lib/star/ballonDor3d"), import("@/lib/star/ballonDorNight")]), kit = { shirt: "#333333", trim: "#ffffff" }, plan = nightPlan([1, 2, 3].map(man) as never, 0, 1);
      const h = await createNightScene(el, { plan, you: NOBODY, kits: { 1: kit, 2: kit, 3: kit }, seed: 7, clock: () => t, tier: "high" });
      seek = (x) => h.debugSeek(x < 0 ? plan.pauseAt : x);
    } else {
      const [{ createAwardsScene }, { awardsPlan }] = await Promise.all([import("@/lib/star/awardsNight3d"), import("@/lib/star/awardsNight")]);
      const w = { name: "A", club: "Arsenal", isYou: false, value: 1 }, plan = awardsPlan({ season: 1, leagueName: "Premier League", goldenBoot: w, assistKing: w, goldenGlove: w, youngPlayerOfSeason: w, playerOfSeason: w } as never, 1);
      const h = await createAwardsScene(el, { plan, you: NOBODY, kits: {}, seed: 7, seasonLabel: " ", clock: () => t, tier: "high" });
      seek = (x) => h.debugSeek(x < 0 ? plan.awards[0].walkTo + 0.8 : x);
    }
  });
  for (const o of all) {
    const s = sizeOf(o);
    if (s.radiusTop === 0.62 || (s.radiusTop === 0.18 && s.radiusBottom === 0.95) || (s.radius === 0.63 && s.tube === 0.025)) leaveOut(o); // the podiums and their beams: they move
  }
  for (let i = 0; i < 3; i++) { seek!(t); await wait(1200); }
  return all.length;
};
/** The 3D signing office (signing3dScene.ts) with nobody in it, seen from across the desk: what SigningScene.tsx puts the two men in. */
(window as unknown as { __office: () => Promise<string> }).__office = async () => {
  let h!: import("@/lib/star/signing3dScene").SigningSceneHandle;
  const all = await room(async (el) => {
  const { createSigningScene } = await import("@/lib/star/signing3dScene");
  h = await createSigningScene(el, {
    you: NOBODY,
    manager: { skin: "#b9805a", hairColour: "#222222", grey: 0, beard: false, bald: false, buzz: false },
    contract: { club: "", playerName: "", managerName: "", shirt: "#6b4a2a", trim: "#d8b46a", rows: [] }, signaturePath: "M0 0", quality: "high",
  } as never);
  });
  for (const o of all) {
    const near = o.position;
    if (o.type === "Group" && Math.abs(Math.abs(near.z) - 0.42) < 0.01) leaveOut(o); // both chairs: they stand up to sign
    if (sizeOf(o).width === 0.26 || (Math.abs(near.x - 0.2) < 0.01 && Math.abs(near.z - 0.2) < 0.06)) leaveOut(o); // the contract and the pen: the screen lays its own
  }
  h.debugCamera([0, 1.75, 0.95], [0, 0.95, -0.6], 68);
  await wait(4000);
  const c = document.querySelector("#office canvas") as HTMLCanvasElement;
  c.style.width = "480px"; c.style.height = "1000px";
  return `${c.width}x${c.height}`;
};
