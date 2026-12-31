/**
 * YOU, FROM BEHIND, ON THE MAIN MENU (card E1; Harry, 30 Dec 2026: "You, but the animation has to match the opening screen
 * or use your current players model (also has to match where you are in your career)"). Your own 3D player as he is in this
 * save (youPicture/look.ts: head, hair, skin, build, kit, name, number), stood in the photograph of the place your career
 * has reached (look.ts), breathing, shifting his weight, looking about, the wind in his shirt and hair; with a Golden Ball
 * won he lifts it. One man, one small see-through drawing, nothing else: no shadow map, no pass, 30 pictures a second.
 *
 * ONE PICTURE, NOT A CUT-OUT. The camera is the photograph's own (its horizon, its distance; CAM), so he keeps his size and
 * his place whatever the window. The light on him is the place's (LIGHT): the sun or the lamps are behind him, so his back
 * is in soft shade and his edges are lit; folds are drawn in his shirt; and last, over him alone, the colour of the air, the
 * dark towards the menu and the photograph's grain (all in wearThePlace, his own shader: no extra pass).
 *
 * His first picture (draw(0)) is kept on the device (youStill.ts): the menu shows it at once and the moving man takes over
 * from that very pose (components/star/menu/career/YouStanding.tsx). Test: tests/star/careerMenu.mts. Page: /star-menu-dev.
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { safeCompileAsync } from "../../three3d/safeCompile";
import type { Person3D } from "../../people3d";
import type { YouLook } from "../../youPicture/look";
import type { Stage } from "./look";
import { YOU_BOX } from "./box";
import { goldenBall3d } from "./goldenBall3d";

type Three = typeof import("three");

/** The photograph's camera, in the tall picture: how many metres tall it is where he stands, the height of its bottom edge
 *  and of its horizon over the grass, and how far back it was. */
export const CAM = { tall: 1.76, foot: 0.45, eye: 1.42, back: 5.2, middle: 0.497 } as const;

interface Light {
  /** The sky and the grass on him; the sun or lamps from in front of us (weak: he is against the light). */
  sky: string; ground: string; fill: number; sun: string; power: number; from: [number, number, number];
  /** The light behind him round his edges, and where it is (right, up, behind). */
  rim: string; edge: number; behind: [number, number, number];
  /** The air between us and him, and how much; how dark he goes towards the menu. */
  air: string; haze: number; dark: number;
}
export const YOU_LIGHT: Record<Stage, Light> = {
  new: { sky: "#f0b48c", ground: "#6b5a30", fill: 0.92, sun: "#ffc48c", power: 0.9, from: [2.6, 3.2, 2.2], rim: "#ffb066", edge: 3.0, behind: [0.55, 0.35, -1], air: "#ffb27a", haze: 0.08, dark: 0.55 },
  non: { sky: "#8ea6c8", ground: "#27301f", fill: 0.8, sun: "#cddcff", power: 0.8, from: [-2.4, 4, 2.4], rim: "#d8e6ff", edge: 2.4, behind: [-0.5, 0.6, -1], air: "#5d7a9c", haze: 0.05, dark: 0.6 },
  lea: { sky: "#93a9d8", ground: "#2f3c1c", fill: 0.85, sun: "#e6edff", power: 1.0, from: [2.4, 4, 2.2], rim: "#eaf1ff", edge: 3.0, behind: [0.3, 0.75, -1], air: "#6d84b8", haze: 0.04, dark: 0.6 },
  top: { sky: "#d9b78c", ground: "#4f4119", fill: 0.85, sun: "#ffcf8e", power: 0.9, from: [2.6, 3.4, 2.0], rim: "#ffbe62", edge: 3.2, behind: [0.45, 0.6, -1], air: "#ffb45a", haze: 0.07, dark: 0.6 },
  leg: { sky: "#c9a566", ground: "#3a2b0d", fill: 0.85, sun: "#ffe0a8", power: 1.0, from: [2.4, 4, 2.2], rim: "#ffcf5e", edge: 3.2, behind: [0.4, 0.8, -1], air: "#d99a3a", haze: 0.05, dark: 0.6 },
};

/**
 * HIS SHIRT AND THE PLACE'S AIR, painted in his own body's shader (people3d's toon body, wrapped; nobody else's changes):
 *  - the shirt and shorts are cloth: folds hang from the shoulder blades and gather over the hem and the elbows, and the
 *    wind runs through the loose parts (hem, cuffs, shorts), most at the edge, none at the shoulders. It lifts the cloth
 *    off him, never into him;
 *  - one soft slope from light to shade instead of two flat tones, and the dark where things meet: under the hair, the
 *    cuffs, the hem and the shorts, the arm's side of the ribs, between the legs;
 *  - the light behind him round his edges, then the air of the place and the photograph's grain over the lot.
 */
export function wearThePlace(T: Three, p: Person3D, L: Light, u: PlaceUniforms): void {
  const mat = p.body.material as THREE.MeshStandardMaterial, K = p.meta.kit as { hemY: number; collarY?: number; shortsLoY?: number }, J = p.meta.joints as Record<string, [number, number, number]>;
  const own = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat), n = (x: number) => x.toFixed(4);
  const hem = n(K.hemY), collar = n(K.collarY ?? J.neck[1] - 0.03), low = n(K.shortsLoY ?? 0.65), arm = J.LeftArm, elbow = J.LeftForeArm;
  const cloth = /* glsl */ `
uniform float uYT; uniform float uYWind;
float yHash(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
float yNoise(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(yHash(i), yHash(i + vec2(1.0, 0.0)), f.x), mix(yHash(i + vec2(0.0, 1.0)), yHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// how loose the cloth is here: 1 at the shirt's hem, the cuffs and the bottom of the shorts, 0 where it lies on him
float yLoose(vec3 r){
  float ar = clamp(dot(r.xy * vec2(sign(r.x), 1.0) - vec2(${n(arm[0])}, ${n(arm[1])}), vec2(${n(elbow[0] - arm[0])}, ${n(elbow[1] - arm[1])})) / ${n((elbow[0] - arm[0]) ** 2 + (elbow[1] - arm[1]) ** 2)}, 0.0, 1.0);
  float onArm = smoothstep(${n(arm[0] - 0.035)}, ${n(arm[0] + 0.03)}, abs(r.x));
  float body = smoothstep(${hem} + 0.34, ${hem}, r.y) * step(${hem} - 0.012, r.y) * (1.0 - onArm);
  float shorts = smoothstep(${low} + 0.24, ${low}, r.y) * step(r.y, ${hem} - 0.012) * step(abs(r.x), 0.3) * smoothstep(0.035, 0.08, abs(r.x));
  return max(max(body, shorts), onArm * smoothstep(0.25, 0.8, ar) * step(r.y, ${n(arm[1] + 0.12)}));
}
// the wind: slow gusts, a quick ripple running across them (metres, always outwards)
float yWind(vec3 r){
  float a = atan(r.x, -r.z), g = 0.55 + 0.45 * sin(uYT * 0.83 + r.x * 1.7) * sin(uYT * 0.37 + 1.3);
  float w = sin(uYT * 5.1 + a * 3.2 - r.y * 9.0) + 0.6 * sin(uYT * 7.9 - a * 5.0 + r.y * 15.0);
  return uYWind * g * (0.0052 + 0.0036 * w);
}`;
  mat.onBeforeCompile = function (sh, r) {
    own.call(mat, sh, r);
    Object.assign(sh.uniforms, u);
    // loose hair (locs, braids, a long back: hairMove.ts aSwing, 1 at the tips) stirs too, outwards only
    const hair = /attribute vec2 aSwing/.test(sh.vertexShader) ? `transformed += normalize(vec3(position.x, 0.0, position.z - 0.02) + 1e-4) * aSwing.x * uYWind * (0.006 + 0.005 * sin(uYT * 2.9 + position.x * 26.0) + 0.002 * sin(uYT * 6.7 + position.y * 40.0));\n` : "";
    sh.vertexShader = sh.vertexShader.replace("void main() {", `${cloth}\nvoid main() {`)
      .replace("#include <morphtarget_vertex>", "transformed += normalize(vec3(normal.x, 0.0, normal.z) + 1e-4) * yLoose(position) * yWind(position);\n" + hair + "#include <morphtarget_vertex>");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", `${cloth}
uniform vec3 uYAir, uYEdge, uYBack; uniform vec4 uYMix;
float yCloth = 0.0;
// the folds, as a height (rest position, so they stay on the shirt): long soft ones from the shoulder blades down and in, a bunch over the hem
float yFold(vec3 r){
  float s = r.x * (1.0 + 0.9 * smoothstep(${hem}, ${collar}, r.y)), y = r.y;
  float a = yNoise(vec2(s * 10.0 + 3.0 * yNoise(vec2(s * 4.0, y * 6.0)), y * 4.6 + s * 2.0 + 4.0));
  float b = yNoise(vec2((r.x + r.z) * 9.0 - y * 7.0 * clamp(r.x * 14.0, -1.0, 1.0), y * 13.0 + r.x * 6.0));
  float c = yNoise(vec2((r.x - r.z) * 38.0, y * 7.0));
  float low = smoothstep(${hem} + 0.26, ${hem}, y);
  return (0.0095 * a + 0.0075 * b * mix(0.45, 1.0, low) + 0.0012 * c * low) + yLoose(r) * yWind(r) * 0.9;
}
void main() {`)
      // (his hair's shine is a painted band with a hard lower edge: from behind it read as a cap)
      .replace("smoothstep(0.25, 0.4, vRestN.y) * (1.0 - smoothstep(0.62, 0.78, vRestN.y))", "0.3 * smoothstep(0.0, 0.9, vRestN.y)")
      // (a second colour's sleeve starts on one line from the shoulder to the armpit: with the arm up its old edge left a patch of shirt there)
      .replace("float pArm = step(0.17, abs(r.x)) * max(onArm, step(p3SegD(r, tS, tE, -0.3, 1.0), 0.12));", "float pArm = max(step(0.17, abs(r.x)) * step(tS.y - 0.2, r.y) * step(0.17 + 0.12 * max(0.0, tS.y - 0.02 - r.y), abs(r.x)), onArm * step(0.2, tTu));")
      .replaceAll("toonStep(dotNL)", "mix(vec3(0.30, 0.29, 0.34), vec3(1.05, 0.99, 0.92), smoothstep(-0.12, 0.95, dotNL + 0.18 * tnFace))")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  yCloth = (1.0 - clamp(tnSkin, 0.0, 1.0)) * (1.0 - clamp(tnHair, 0.0, 1.0)) * step(vRest.y, ${collar} + 0.02) * step(${low} - 0.03, vRest.y);
  if (yCloth > 0.01) {
    float yh = yFold(vRest) * yCloth;
    vec3 yx = dFdx(-vViewPosition), yy = dFdy(-vViewPosition), y1 = cross(yy, normal), y2 = cross(normal, yx);
    float yd = dot(yx, y1);
    vec3 yg = sign(yd) * (dFdx(yh) * y1 + dFdy(yh) * y2);
    normal = normalize(abs(yd) * normal - 1.15 * yg);
  }`)
      .replace("#include <opaque_fragment>", `{
  vec3 r = vRest; float ax = abs(r.x);
  // the dark where things meet
  float dk = 1.0;
  float side = (r.x > 0.0 ? vRestN.x : -vRestN.x);
  float torso = (1.0 - smoothstep(${n(arm[0] - 0.02)}, ${n(arm[0] + 0.05)}, ax)) * step(${hem}, r.y);
  dk *= 1.0 - 0.5 * torso * smoothstep(0.35, 0.95, side) * smoothstep(${n(arm[1])}, ${n(arm[1] - 0.12)}, r.y);
  dk *= 1.0 - 0.5 * smoothstep(${n(arm[0] - 0.02)}, ${n(arm[0] + 0.05)}, ax) * smoothstep(0.1, 0.9, -side) * step(${low} - 0.1, r.y);
  dk *= 1.0 - 0.42 * tnSkin * smoothstep(${collar} + 0.085, ${collar}, r.y) * step(${collar} - 0.05, r.y) * step(ax, 0.14);
  dk *= 1.0 - 0.45 * step(r.y, ${hem} - 0.001) * smoothstep(${hem} - 0.06, ${hem} - 0.004, r.y) * step(ax, 0.26);
  dk *= 1.0 - 0.55 * step(r.y, ${low} + 0.012) * smoothstep(${low} - 0.09, ${low}, r.y) * step(ax, 0.3);
  dk *= 1.0 - 0.45 * smoothstep(0.2, 0.95, -side) * step(r.y, ${hem} - 0.05) * step(ax, 0.2);
  outgoingLight *= mix(vec3(dk), vec3(1.0), vec3(0.0, 0.02, 0.06) * (1.0 - dk));
  // the light behind him
  float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float wrap = smoothstep(-0.55, 0.75, dot(normal, normalize(uYBack)));
  wrap *= smoothstep(0.45, 0.95, dk) * mix(1.0, smoothstep(0.03, 0.09, ax), step(r.y, ${hem}));
  float bare = mix(0.2, 0.06, clamp(tnHair, 0.0, 1.0));
  float line = pow(1.0 - nv, 3.0) * wrap, glow = pow(1.0 - nv, 1.5) * wrap;
  outgoingLight += uYEdge * (line * 2.3 * (bare + diffuseColor.rgb) + glow * 0.2 * diffuseColor.rgb) * mix(1.0, 0.75, tnSkin);
  // the air between us and him, thicker low down
  outgoingLight = mix(outgoingLight, uYAir * 0.32, uYMix.x);
  outgoingLight *= mix(1.0, uYMix.y, smoothstep(${hem} + 0.12, ${low} - 0.1, r.y));
}
#include <opaque_fragment>`)
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>
  gl_FragColor.rgb += (yHash(gl_FragCoord.xy + floor(uYT * 12.0) * 7.0) - 0.5) * uYMix.z;`);
  };
  mat.customProgramCacheKey = () => `${key ? key() : ""}-menu1-${hem}`;
  mat.needsUpdate = true;
  u.uYAir.value.set(L.air); u.uYEdge.value.set(L.rim).multiplyScalar(L.edge); u.uYBack.value.set(...L.behind); u.uYMix.value.set(L.haze, L.dark, 0.022, 0);
}
export interface PlaceUniforms { uYT: { value: number }; uYWind: { value: number }; uYAir: { value: THREE.Color }; uYEdge: { value: THREE.Color }; uYBack: { value: THREE.Vector3 }; uYMix: { value: THREE.Vector4 } }

export interface YouBack {
  canvas: HTMLCanvasElement;
  /** His picture's size in real pixels (the box above, that many across). */
  size(w: number, h: number): void;
  /** Him `t` seconds after the menu came up. The same second, the same picture. */
  draw(t: number): void;
  /** Built and ready to draw without a hitch. */
  ready(): Promise<void>;
  lost: boolean;
  free(): void;
}

/** Slow, never quite the same twice, always the same at the same second. */
const drift = (t: number, a: number, b: number, p = 0) => (Math.sin((t * 2 * Math.PI) / a + p) + 0.6 * Math.sin((t * 2 * Math.PI) / b + p * 1.7)) / 1.6;
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** A look to one side: 0, out over 1.1 s, held, back over 1.3 s. */
const glance = (t: number, at: number, hold: number) => smooth((t - at) / 1.1) * (1 - smooth((t - at - 1.1 - hold) / 1.3));
/** His looks about: a 26 second round, the first not before he has settled. + is over his right shoulder. */
export const YOU_ROUND = 26;
export function headTurn(t: number): number {
  const s = t % YOU_ROUND;
  return 34 * glance(s, 5.5, 1.5) - 27 * glance(s, 14.5, 1.2) + 16 * glance(s, 21, 0.7);
}

/** How high he has the ball, 0 (in front of his chin) to 1 (over his head). It starts up; now and then down and up again. */
export function liftAt(t: number): number {
  const s = t % 13;
  return 1 - smooth((s - 4.2) / 1.7) + smooth((s - 6.3) / 1.05);
}

type People = typeof import("../../people3d");
/** What he does on top of the everyday standing clip. Every angle is small and slow; his feet never leave their spot. */
export function bodyMoves(T: Three, p: Person3D, people: People) {
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z), at = (b: THREE.Object3D) => b.getWorldPosition(v(0, 0, 0));
  const set = (b: THREE.Object3D, world: THREE.Quaternion) => { b.quaternion.copy(b.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(world)); b.updateMatrixWorld(true); };
  /** Turn a bone so what hangs off it points this way (the shortest turn from where the clip has it). */
  const aim = (name: string, child: string, dir: THREE.Vector3) => {
    const b = p.bones[name], c = p.bones[child]; if (!b || !c) return;
    const q = new T.Quaternion().setFromUnitVectors(at(c).sub(at(b)).normalize(), dir.clone().normalize());
    set(b, q.multiply(b.getWorldQuaternion(new T.Quaternion())));
  };
  const turn = (n: string, axis: [number, number, number], deg: number) => people.turnBoneInBody(T, p, n, axis, deg);
  const grip = Object.fromEntries((["index", "middle", "ring", "little"] as const).map((f) => [f, [0.75, 0.95, 0.6]])) as Record<string, [number, number, number]>;
  return {
    /** Breathing, and his weight going from one leg to the other over nine seconds. */
    stand(t: number) {
      const w = drift(t, 9.2, 14.9), br = Math.sin((t * 2 * Math.PI) / 3.9);
      p.root.rotation.z = 0.0105 * w; // from the ankles: about 1.5 cm at the hips
      people.relaxToonArms(T, p, -ARMS_IN, 5);
      turn("Spine02", [0, 0, 1], 1.5 * w); turn("Spine", [0, 0, 1], -0.7 * w); turn("Spine", [1, 0, 0], -0.75 * br);
      for (const [s, k] of [["Left", 1], ["Right", -1]] as const) { turn(`${s}Shoulder`, [0, 0, 1], k * (1.1 * br + 0.8)); turn(`${s}Arm`, [0, 0, 1], -k * (0.8 * br) + 1.1 * w); turn(`${s}ForeArm`, [1, 0, 0], -1.6 * drift(t, 6.1, 10.7, k)); }
    },
    /** His head to one side (+: his right), and up. The neck takes a third of it, his chest follows a little. */
    look(deg: number, up: number) {
      turn("Spine", [0, 1, 0], -deg * 0.12); turn("neck", [0, 1, 0], -deg * 0.32); turn("Head", [0, 1, 0], -deg * 0.56);
      turn("neck", [1, 0, 0], -up * 0.4); turn("Head", [1, 0, 0], -up * 0.6);
    },
    /** The Golden Ball in his right hand, palm to us, its foot over his wrist: up over his head, and down to his face. */
    lift(t: number, ball: THREE.Group) {
      const k = liftAt(t), sway = drift(t, 5.3, 8.9);
      turn("Spine", [0, 0, 1], -2.5 * k); turn("RightShoulder", [0, 0, 1], -16 * k);
      p.root.updateMatrixWorld(true);
      aim("RightArm", "RightForeArm", v(0.74 + 0.04 * k, -0.35 + 0.83 * k, -0.42 + 0.24 * k));
      aim("RightForeArm", "RightHand", v(-0.2 + 0.02 * sway - 0.12 * (1 - k), 1, 0.06 - 0.1 * (1 - k)));
      const hand = p.bones.RightHand, mid = p.bones.RightHandMiddle1, idx = p.bones.RightHandIndex1, lit = p.bones.RightHandLittle1;
      aim("RightHand", "RightHandMiddle1", v(-0.62, 0.78, 0.05));
      // roll the hand about its own length until the palm faces us
      const along = at(mid).sub(at(hand)).normalize(), across = at(idx).sub(at(lit)), palm = v(0, 0, 0).crossVectors(across, along).normalize();
      const want = v(0, 0, 1).addScaledVector(along, -along.z).normalize(), ang = Math.atan2(v(0, 0, 0).crossVectors(palm, want).dot(along), palm.dot(want));
      set(hand, new T.Quaternion().setFromAxisAngle(along, ang).multiply(hand.getWorldQuaternion(new T.Quaternion())));
      people.poseFingers(T, p, "R", { ...grip, thumb: [0.35, 0.5, 0.5] });
      const lean = v(0.16 + 0.03 * sway, 1, 0.03).normalize();
      ball.position.copy(at(hand)).lerp(at(mid), 0.72).add(v(0, 0, 0.036));
      ball.quaternion.setFromUnitVectors(v(0, 1, 0), lean).multiply(new T.Quaternion().setFromAxisAngle(v(0, 1, 0), 0.5 + 0.12 * sway));
      this.look(13 + 5 * drift(t, 7.7, 12.1), 9 * k - 2);
    },
  };
}
/** Degrees his arms come in to his sides from the standing clip's. */
const ARMS_IN = 7;

export async function makeYouBack(look: YouLook, opts: { low?: boolean } = {}): Promise<YouBack> {
  const [T, { GLTFLoader }, SkU, { withMeshopt }, people, { addToonFace, toonFaceFor, blinkAt }, { yourFaceId }, { applyToonFaceId }, { wearHairOn }, { withToonRim }, { numberTexture }, { bootWorn }] = await Promise.all([
    import("three"), import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/utils/SkeletonUtils.js"), import("../../three3d/meshopt"), import("../../people3d"),
    import("../../style3d/toon/face"), import("../../style3d/toon/yourFace"), import("../../style3d/toon/faceIdApply"), import("../../style3d/toon/yourHair"),
    import("../../style3d/toon/shader"), import("../../style3d/gameplay"), import("../../wearables"),
  ]);
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.autoClear = false;
  let person: Person3D | null = null;
  try {
    const loader = await withMeshopt(new GLTFLoader());
    const { you, ground } = look, L = YOU_LIGHT[ground];
    const [file, anims] = await Promise.all([people.loadToonHead(loader, you.head), people.loadPeople3d(loader, "anims", "new") as Promise<GLTF>]);
    const SK = ((SkU as unknown as { default?: unknown }).default ?? SkU) as Parameters<typeof people.makePerson3d>[1];
    const p = person = people.makePerson3d(T, SK, file, anims, { outline: 0, toonHead: you.head, toonBody: you.body, who: "you-menu" });
    const number = look.number === null ? null : numberTexture(T, look.number);
    people.dressPerson3d(T, p, { skin: you.skin, hair: you.hair, kit: look.kit, number, name: you.name ?? null, hairCut: you.hairLook?.cut, accessories: [bootWorn(look.boots)] });
    applyToonFaceId(T, p, yourFaceId(you, look.own), { detail: opts.low ? 0.5 : 1, exact: true });
    const face = addToonFace(T, p);
    await wearHairOn(T, p, you.hairLook?.mesh ?? null).catch(() => null);

    const air: PlaceUniforms = { uYT: { value: 0 }, uYWind: { value: 1 }, uYAir: { value: new T.Color() }, uYEdge: { value: new T.Color() }, uYBack: { value: new T.Vector3() }, uYMix: { value: new T.Vector4() } };
    wearThePlace(T, p, L, air);
    const scene = new T.Scene(), hemi = new T.HemisphereLight(L.sky, L.ground, L.fill), sun = new T.DirectionalLight(L.sun, L.power);
    sun.position.set(...L.from);
    scene.add(hemi, sun, p.root);
    const cam = new T.PerspectiveCamera(30, 1, 0.5, 20);
    const box = YOU_BOX[ground], wide = (CAM.tall * 9) / 16;
    const frame = () => {
      // the photograph's own lens: level, its horizon where the photograph's is, cut to his box
      const n = cam.near / CAM.back, x0 = (box[0] - CAM.middle) * wide, x1 = (box[2] - CAM.middle) * wide;
      const y1 = CAM.foot + CAM.tall * (1 - box[1]) - CAM.eye, y0 = CAM.foot + CAM.tall * (1 - box[3]) - CAM.eye;
      cam.projectionMatrix.makePerspective(x0 * n, x1 * n, y1 * n, y0 * n, cam.near, cam.far);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      cam.position.set(0, CAM.eye, CAM.back);
      cam.updateMatrixWorld(true);
    };
    frame();

    const prize = ground === "leg" ? goldenBall3d(T) : null;
    if (prize) scene.add(prize.group);
    const clip = p.actions.idle?.getClip().duration || 4, move = bodyMoves(T, p, people);
    // (the wind has blown a while before the first picture, so the still and the first moving one are the same)
    const pose = (t: number) => {
      people.poseClips(p, [["idle", (t * 0.8) % clip, 1]]);
      p.root.rotation.set(0, Math.PI, 0);
      move.stand(t);
      if (prize) move.lift(t, prize.group); else move.look(headTurn(t), 0);
      p.root.updateMatrixWorld(true);
    };
    const back: YouBack = {
      canvas, lost: false,
      size: (w, h) => { renderer.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), false); },
      draw: (t) => {
        pose(t); air.uYT.value = t;
        face?.set({ face: toonFaceFor({ proud: 0.5 }), blink: blinkAt(t, 5), gaze: [0, 0], talk: 0 });
        renderer.clear();
        withToonRim(T, { color: L.rim, strength: L.edge * 0.1, from: L.behind }, () => renderer.render(scene, cam));
      },
      ready: async () => { try { await safeCompileAsync(renderer, scene, cam, 5000); } catch { /* built in the first draw */ } },
      free: () => { face?.dispose(); prize?.free(); number?.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
    };
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); back.lost = true; });
    return back;
  } catch (e) {
    void person; renderer.dispose(); renderer.forceContextLoss();
    throw e;
  }
}
