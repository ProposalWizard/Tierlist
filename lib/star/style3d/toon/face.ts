/**
 * A STYLE A FACE THAT MOVES (B5, 20 Oct 2026; Harry on the Home player: "eyes
 * maybe blinking and looking around and talking, maybe slightly moving their
 * lips"; the 3D plan step 4: "blinks, eyes that look at the other person, a
 * real smile at a trophy, a frown at bad news").
 *
 * On one made person (makePerson3d, a Style A head) it adds:
 *   - the six face shapes of the cut-scene face (cutscene/face.ts: smile,
 *     frown, jaw open, brows up, brows in, lips pressed), built from THIS
 *     head's own measured spots (faceLandmarks.ts), so the painted mouth and
 *     brows move with the skin;
 *   - the eye and mouth paint in the body shader (toon/shader.ts TOON_FACE):
 *     the painted iris slides where he looks, the lids blink and narrow, the
 *     mouth opens over its own lips.
 * No photo faces (Harry, 12 Oct 2026: off for everyone): only the drawn head.
 * The geometry becomes this person's own copy (the shapes live on it), so
 * only add a face where one is seen up close: cut scenes and Home.
 */
import { NEW_WOMEN } from "../../people/newWomenFaces";
import { NEW_HEADS } from "./newHeads";   // (a head sculpted from another one has that one's painted eyes)
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import { buildFaceShapes, blendExpressions, NEUTRAL_FACE, type FaceLandmarks, type FaceParams, type ExpressionName } from "../../cutscene/face";
import { TOON_FACE_LANDMARKS, type ToonFaceLandmarks } from "./faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "./faceFileLandmarks";
import { wearYourFace } from "./yourFace";
import type { FaceEmotion } from "./faceId";

type Three = typeof import("three");

/** Everything the face does this frame. */
export interface ToonFaceState {
  /** The expression (cutscene/face.ts FaceParams; NEUTRAL_FACE = calm). A drawn face (a FaceId) also reads
   *  an emotion's two extra numbers (faceId.ts FaceEmotion: smirk, browAsym). */
  face: FaceParams & Partial<Pick<FaceEmotion, "smirk" | "browAsym">>;
  /** 0 open … 1 shut. */
  blink: number;
  /** Where the eyes look: −1..1 across (his left +), −1..1 up. */
  gaze: [number, number];
  /** The voice: the mouth open 0..1 on top of the expression's own. */
  talk: number;
}

export interface ToonFaceRig {
  landmarks: ToonFaceLandmarks;
  set(s: Partial<ToonFaceState>): void;
  dispose(): void;
}

/** Faces move (the bench's before/after: `?face=old` on a test page keeps the painted faces still). */
export const TOON_FACE_ON = { on: typeof window === "undefined" || new URLSearchParams(window.location.search).get("face") !== "old" };

/** The cut-scene face's landmarks from a Style A head's measured ones. */
export function toonFaceLandmarks(lm: ToonFaceLandmarks): FaceLandmarks {
  return {
    eyes: [[lm.iris[0][0], lm.iris[0][1]], [lm.iris[1][0], lm.iris[1][1]]],
    eyeZ: lm.eyeZ, browY: lm.browY, mouthY: lm.mouth[1], mouthZ: lm.mouth[3], mouthW: lm.mouth[2],
    nose: lm.nose, chinY: lm.chinY,
  };
}

/** The game's named looks (types.ts Expression) as the cut-scene face's expressions. */
export const TOON_EXPRESSIONS: Record<string, Partial<Record<ExpressionName, number>>> = {
  neutral: {}, smile: { smile: 1 }, grin: { joy: 0.55, smile: 0.45 }, elated: { joy: 1 }, proud: { proud: 1 },
  determined: { determined: 1 }, focused: { determined: 0.6 }, tense: { determined: 0.5, surprised: 0.15 },
  sad: { disappointed: 0.8, emotional: 0.3 }, crying: { emotional: 1 }, angry: { determined: 1, roar: 0.3 },
  shocked: { surprised: 1 }, disappointed: { disappointed: 1 }, smirk: { smile: 0.55 }, talking: { talk: 1 },
  shout: { roar: 1 }, whoop: { whoop: 1 }, bellow: { bellow: 1 }, "eyes-closed": {}, joy: { joy: 1 }, roar: { roar: 1 }, surprised: { surprised: 1 },
  emotional: { emotional: 1 }, effort: { effort: 1 }, talk: { talk: 1 },
};

/** The moving face added to this person (addToonFace), if any: anyone who animates him can give it life. */
const RIGS = new WeakMap<object, ToonFaceRig>();
export const toonFaceOf = (p: Person3D): ToonFaceRig | null => RIGS.get(p) ?? null;

/** The eye sheet's rows (tools/faces3d/bake.py FILES): head by head. One small picture for everyone, fetched with the first moving face. */
/** A new woman blinks with the eyes of the head her face was made from. */
const herEyes = (file: string) => { const f = NEW_WOMEN[file.slice(5)]?.face0; return !f ? file : f[0] === "w" ? `toon-${f}` : f; };
const EYE_ROWS = ["h1", "h2", "h3", "h4", "h5", "h6", "h7", "h8", "h9", "m1", "m2", "m3", "toon-w1", "toon-w2", "toon-w3"];
let sheet: THREE.Texture | null = null;
function eyeSheet(T: Three): THREE.Texture {
  if (sheet) return sheet;
  sheet = new T.TextureLoader().load("/star/people3d/eyes.webp");
  sheet.flipY = false; sheet.generateMipmaps = false; sheet.minFilter = T.LinearFilter; sheet.magFilter = T.LinearFilter; sheet.colorSpace = T.SRGBColorSpace;
  return sheet;
}

/** A face for this person, or null (not a Style A head, or no measured face for it). */
export function addToonFace(T: Three, p: Person3D): ToonFaceRig | null {
  // a body file being judged (bodies.ts TOON_BODY_SETS) has its own face; else the head's
  const lm = TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? (p.toonHead ? TOON_FACE_LANDMARKS[p.toonHead] : undefined);
  if (!lm || !p.u.uTfOn || !TOON_FACE_ON.on) return null;
  // YOU: your own hair, beard and age first (yourFace.ts)
  if (p.you) wearYourFace(T, p);
  const body = p.body;
  const shared = body.geometry;
  const geo = shared.clone();
  buildFaceShapes(T, geo, toonFaceLandmarks(lm));
  body.geometry = geo;
  p.outline.geometry = geo;
  body.updateMorphTargets();
  p.outline.updateMorphTargets();
  p.outline.morphTargetInfluences = body.morphTargetInfluences;

  const u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  u.uTfOn.value.set(1, 0, 0, 0);
  u.uTfEyeR.value.set(...lm.eyes[0]);
  u.uTfEyeL.value.set(...lm.eyes[1]);
  u.uTfMouth.value.set(lm.mouth[0], lm.mouth[1], lm.mouth[2], 0);
  // the head's own paint, made linear like the picture the shader reads
  u.uTfWhite.value = new T.Color(lm.colors.white);
  // (a woman's eyes are made up: a bare lid in the middle of the shadow round them was a pale disc when she blinked)
  u.uTfLidC.value = new T.Color(lm.colors.lid).multiplyScalar(/^toon-w/.test(String(p.meta.file ?? "")) ? 0.5 : 1);
  u.uTfLash.value = new T.Color(lm.colors.lash);

  const file = String(p.meta.file ?? ""), row = EYE_ROWS.indexOf(/^toon-[wk]\d/.test(file) ? herEyes(file) : TOON_FACE_FILE_LANDMARKS[file] ? "" : NEW_HEADS[p.toonHead ?? ""]?.base ?? p.toonHead ?? "");
  if (row >= 0 && u.uTfEyes && typeof document !== "undefined") {   // (no page, no picture: the head as painted)
    const t = eyeSheet(T), on = () => { u.uTfSheet.value = t; u.uTfEyes.value.set(row, 1 / EYE_ROWS.length); };
    if (t.image) on(); else { const wait = () => (t.image ? on() : ++tries < 100 ? void setTimeout(wait, 50) : undefined); let tries = 0; wait(); }
  }
  const restLid = NEW_WOMEN[String(p.meta.file ?? "").slice(5)]?.lid ?? 1;   // (a new woman's upper lid meets her iris)
  const state: ToonFaceState = { face: { ...NEUTRAL_FACE }, blink: 0, gaze: [0, 0], talk: 0 };
  const push = () => {
    const f = state.face;
    const inf = body.morphTargetInfluences!;
    const pos = (x: number) => Math.max(0, x);
    const open = Math.min(1, f.open + state.talk * 0.75);
    // (past 1 on purpose: the shapes are sized for a face with drawn features; a painted one has to move more to read the same)
    inf[0] = Math.min(2.1, pos(f.smile) * 1.9 + f.cheek * 0.4) * (1 - 0.6 * Math.min(1, f.gape));
    inf[1] = pos(-f.smile) * 2;
    // the chin drops a little with the opening (TOON_FACE draws it over the lips, with the lower lip again under it);
    // a roar (gape) drops it all the way
    inf[2] = Math.max(f.gape * 1.5, open * 0.55);
    inf[3] = f.browUp * 1.7 + f.browSad * 0.7;
    // (brows drawn in and down by the nose; the other way, up in the middle, when he is sad)
    inf[4] = f.browAngry > 0 ? Math.min(4.6, f.browAngry * 4.2) : -3.2 * f.browSad;
    inf[5] = f.press * (1 - Math.min(1, state.talk));
    u.uTfOn.value.set(1, Math.min(1, Math.max(0, state.blink)), open, f.wide);
    u.uTfSmile.value = Math.max(-1, Math.min(1, f.smile * 1.2));
    u.uTfMouth.value.w = Math.min(1, Math.max(0, f.gape));
    // the upper lid heavier with a frown or a sad face (lid < 1); a smile lifts the lower lid
    u.uTfGaze.value.set(state.gaze[0], state.gaze[1], Math.min(1, Math.max(0, (1 + (f.lid - 1) * 0.6) * ((p as Person3D & { lidRest?: number }).lidRest ?? 1) * restLid)), Math.min(0.6, f.lidLow * 0.5 + f.cheek * 0.2));
  };
  push();
  const rig: ToonFaceRig = {
    landmarks: lm,
    set(s) {
      if (s.face) state.face = s.face;
      if (s.blink !== undefined) state.blink = s.blink;
      if (s.gaze) state.gaze = [Math.max(-1, Math.min(1, s.gaze[0])), Math.max(-1, Math.min(1, s.gaze[1]))];
      if (s.talk !== undefined) state.talk = Math.max(0, Math.min(1, s.talk));
      push();
    },
    dispose() {
      body.geometry = shared;
      p.outline.geometry = shared;
      geo.dispose();
      u.uTfOn.value.set(0, 0, 0, 0);
      RIGS.delete(p);
    },
  };
  RIGS.set(p, rig);
  return rig;
}

/** A blend of the game's named looks (types.ts Expression) → the face's numbers. */
export function toonFaceFor(weights: Partial<Record<string, number>>): FaceParams {
  const w: Partial<Record<ExpressionName, number>> = {};
  let eyesShut = 0;
  for (const [name, k] of Object.entries(weights)) {
    if (!k) continue;
    if (name === "eyes-closed") { eyesShut = Math.max(eyesShut, k); continue; }
    for (const [e, x] of Object.entries(TOON_EXPRESSIONS[name] ?? {}) as [ExpressionName, number][]) w[e] = (w[e] ?? 0) + x * k;
  }
  const f = blendExpressions(w);
  if (eyesShut) f.lid = f.lid * (1 - eyesShut);
  return f;
}

/**
 * Small eye movements while he stands (Home, a cut scene's quiet moments):
 * the eyes rest, then jump to a new spot every second or two, the way eyes
 * really move (saccades), from t alone (the same t gives the same look).
 */
export function wanderGaze(t: number, seed: number): [number, number] {
  const hash = (n: number) => { const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  // jumps at uneven times: each hold 0.7–2.2 s
  let at = 0, k = 0;
  while (true) { const d = 0.7 + 1.5 * hash(k); if (at + d > t % 60) break; at += d; k++; if (k > 200) break; }
  const look = hash(k + 1000) < 0.45; // a little under half the time: straight ahead
  if (look) return [0, 0];
  return [(hash(k + 2000) * 2 - 1) * 0.85, (hash(k + 3000) * 2 - 1) * 0.45];
}

/** A natural blink pattern from t: one every 2.5–5 s, 0.14 s long. */
export function blinkAt(t: number, seed: number): number {
  const hash = (n: number) => { const x = Math.sin(n * 91.7 + seed * 47.3) * 43758.5453; return x - Math.floor(x); };
  let at = 0.6 + hash(0) * 2, k = 1;
  const tt = t % 120;
  while (at + 0.14 < tt && k < 400) { at += 2.5 + 2.5 * hash(k); k++; }
  const x = (tt - at) / 0.14;
  return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0;
}
