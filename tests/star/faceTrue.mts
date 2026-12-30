/**
 * A FACE NOBODY COULD CALL A HORROR FILM (RUL-3D-017, 26 Dec 2026). Every face in the game is one of the original painted
 * heads. This holds each one to its original: every story person and a crowd of players and women are built the way the game
 * builds them, and the eye line, eye size, eye spacing, nose, mouth and chin are measured on the finished head beside the
 * file's own, at rest and in each expression. Also who may wear which head: a clean young face never on a man of 30, a child's
 * never on a woman, and the hard strap painted on four of the heads always under stubble or a beard.
 *   npx tsx tests/star/faceTrue.mts
 */
import * as THREE from "three";
import { personOf } from "../../scripts/people3d/kneeLine.mts";
import { applyToonFaceId, coveredBeard, paintedShape, PAINTED_ROOM, STRAP_HEADS } from "../../lib/star/style3d/toon/faceIdApply";
import { applyToonFaceShapeRaw } from "../../lib/star/style3d/toon/faceShapeApply";
import { addToonFace, toonFaceFor, TOON_EXPRESSIONS } from "../../lib/star/style3d/toon/face";
import { TOON_FACE_LANDMARKS, type ToonFaceLandmarks } from "../../lib/star/style3d/toon/faceLandmarks";
import { TOON_FACE_FILE_LANDMARKS } from "../../lib/star/style3d/toon/faceFileLandmarks";
import { TOON_ALL_HEADS, TOON_SHAPE_HEADS, type ToonHead } from "../../lib/star/style3d/toon/bodies";
import { personLook } from "../../lib/star/people/presets";
import { womanLook } from "../../lib/star/people/women";
import { WOMAN_WHO } from "../../lib/star/people/womenWho";
import type { NewWomanBody } from "../../lib/star/people/women";
import { registerWomenFaces } from "../../lib/star/people/women3d";
import { CAST_IDS, castMember } from "../../lib/star/storyMode/cast";
import { wearMould } from "../../lib/star/style3d/toon/mould";
import { FACES } from "../../lib/star/people/faces";
import type { FaceShape } from "../../lib/star/style3d/toon/faceShape";
import type { Person3D } from "../../lib/star/people3d";

registerWomenFaces();
const bad: string[] = [];
const ok = (c: boolean, what: string) => { if (!c) bad.push(what); };
type V = [number, number, number];

/** The points of a face that must stay where the painter put them, and the head's own points nearest to each. */
const spots = (lm: ToonFaceLandmarks): Record<string, V> => {
  const [a, b] = lm.eyes, z = lm.eyeZ;
  return {
    eyeRout: [a[0] - a[2], a[1], z], eyeRin: [a[0] + a[2], a[1], z], eyeRtop: [a[0], a[1] + a[3], z], eyeRlow: [a[0], a[1] - a[3], z],
    eyeLin: [b[0] - b[2], b[1], z], eyeLout: [b[0] + b[2], b[1], z], eyeLtop: [b[0], b[1] + b[3], z], eyeLlow: [b[0], b[1] - b[3], z],
    nose: lm.nose as V, mouthR: [lm.mouth[0] - lm.mouth[2], lm.mouth[1], lm.mouth[3] - 0.012], mouthL: [lm.mouth[0] + lm.mouth[2], lm.mouth[1], lm.mouth[3] - 0.012], chin: [0, lm.chinY + 0.006, lm.mouth[3] - 0.008],
  };
};
/** `file`: how many points the head file has (a sewn beard adds its own after them). */
function measure(p: Person3D, lm: ToonFaceLandmarks, file = p.body.geometry.getAttribute("position").count) {
  const g = p.body.geometry, a = g.getAttribute("position"), r = g.getAttribute("aRest") ?? a, S = spots(lm), inf = p.body.morphTargetInfluences ?? [], M = g.morphAttributes.position ?? [];
  const at: Record<string, V> = {};
  for (const [k, s] of Object.entries(S)) {
    // the four nearest points of the head as its file has it, and where they are now: the spot moves as they do
    const near: [number, number][] = [];
    for (let i = 0; i < file; i++) {
      const dx = r.getX(i) - s[0], dy = r.getY(i) - s[1], dz = r.getZ(i) - s[2], d = dx * dx + dy * dy + dz * dz * 0.25;
      if (d < 0.0012) near.push([d, i]);
    }
    near.sort((x, y) => x[0] - y[0]);
    const o: V = [...s]; let w = 0; const m: V = [0, 0, 0];
    for (const [d, i] of near.slice(0, 4)) {
      const q = 1 / (d + 1e-6); w += q;
      const v = [a.getX(i) - r.getX(i), a.getY(i) - r.getY(i), a.getZ(i) - r.getZ(i)];
      M.forEach((t, j) => { if (inf[j]) { v[0] += t.getX(i) * inf[j]; v[1] += t.getY(i) * inf[j]; v[2] += t.getZ(i) * inf[j]; } });
      for (let c = 0; c < 3; c++) m[c] += v[c] * q;
    }
    ok(near.length > 0, `${k}: no point of the head there`);
    if (w) for (let c = 0; c < 3; c++) o[c] += m[c] / w;
    at[k] = o;
  }
  const mid = (x: V, y: V) => (x[1] + y[1]) / 2, eyes = (mid(at.eyeRout, at.eyeRin) + mid(at.eyeLin, at.eyeLout)) / 2;
  return {
    spacing: (at.eyeLin[0] + at.eyeLout[0] - at.eyeRin[0] - at.eyeRout[0]) / 2, eyeW: (at.eyeRin[0] - at.eyeRout[0] + at.eyeLout[0] - at.eyeLin[0]) / 2,
    eyeH: (at.eyeRtop[1] - at.eyeRlow[1] + at.eyeLtop[1] - at.eyeLlow[1]) / 2, level: mid(at.eyeRout, at.eyeRin) - mid(at.eyeLin, at.eyeLout),
    toNose: eyes - at.nose[1], toMouth: eyes - (at.mouthR[1] + at.mouthL[1]) / 2, mouthW: at.mouthL[0] - at.mouthR[0], toChin: eyes - at.chin[1],
  };
}
type Face = ReturnType<typeof measure>;
/** How far each may be from the original, as a part of the face's own size (eyes to chin): at rest, and in an expression. */
const REST: Face = { spacing: 0.02, eyeW: 0.012, eyeH: 0.012, level: 0.008, toNose: 0.025, toMouth: 0.025, mouthW: 0.03, toChin: 0.035 };
const MOVE: Face = { spacing: 0.025, eyeW: 0.02, eyeH: 0.05, level: 0.012, toNose: 0.045, toMouth: 0.09, mouthW: 0.14, toChin: 0.16 };
/**
 * His own face's shape (people/faces.ts, RUL-3D-034: "different FACES, not one face with new hair") may be this far from the head
 * file's: more than a build's small changes, never so far that an eye or a mouth stops being a man's. Everything else (his build's
 * shape, an expression) is measured from his own face, with the limits above.
 * FROZEN (28 Dec 2026): never raise these to let a face through; change the face. Passing is not a pass by eye.
 */
const OWN: Face = { spacing: 0.07, eyeW: 0.05, eyeH: 0.06, level: 0.008, toNose: 0.06, toMouth: 0.09, mouthW: 0.09, toChin: 0.14 };
let mostOwn: Partial<Face> = {};
const faceOf = async (head: ToonHead, mould: string | undefined, lm: ToonFaceLandmarks, N: number): Promise<Face> => { const p = await personOf(head); wearMould(THREE, p, mould); return measure(p, lm, N); };
let most: Partial<Face> = {}, mostMove: Partial<Face> = {}, faces = 0;
const against = (who: string, now: Face, was: Face, room: Face, keep: Partial<Face>, size = was.toChin) => {
  for (const k of Object.keys(room) as (keyof Face)[]) { const d = Math.abs(now[k] - was[k]) / size; keep[k] = Math.max(keep[k] ?? 0, d); ok(d <= room[k], `${who}: ${k} is ${(d * 100).toFixed(1)}% of his face off the original (${(room[k] * 100).toFixed(1)}% at most)`); }
};

// 1. nothing that moves a feature is on the list of what may change
for (const k of ["eyeGap", "noseLen", "noseUp", "mouthW", "faceL", "chinLen", "taper", "neckW", "eyeDepth"]) ok(!(k in PAINTED_ROOM), `${k} may change a painted face`);
const wild = Object.fromEntries(["noseW", "noseBridge", "noseTip", "lips", "browRidge", "cheek", "full", "jawW", "chinW", "chinZ", "chinLen", "noseLen", "taper", "neckW", "faceW", "skullW", "skullH", "ear"].map((k) => [k, 9])) as FaceShape;
for (const [k, v] of Object.entries(paintedShape(wild))) ok(Math.abs(v as number) <= PAINTED_ROOM[k as keyof FaceShape]! + 1e-12, `${k} goes past its limit`);

// 2. every head: the most any shape may do, then real people on it, at rest and in every expression
const heads = [...TOON_ALL_HEADS] as ToonHead[];
const lmOf = (p: Person3D) => TOON_FACE_FILE_LANDMARKS[p.meta.file ?? ""] ?? TOON_FACE_LANDMARKS[p.toonHead!]!;
const looks = [...Array.from({ length: 160 }, (_, i) => personLook(`player-${i}`, "player", { club: "Arsenal" })), ...Array.from({ length: 60 }, (_, i) => personLook(`boss-${i}`, "manager"))];
for (const head of heads) {
  const was = await personOf(head), lm = lmOf(was), N = was.body.geometry.getAttribute("position").count, own = measure(was, lm);
  for (const sign of [1, -1]) {
    const p = await personOf(head), s = paintedShape(Object.fromEntries(Object.keys(PAINTED_ROOM).map((k) => [k, sign * 9])) as FaceShape);
    applyToonFaceShapeRaw(THREE, p, s, TOON_SHAPE_HEADS.includes(head) ? 1 / 0.6 : 1);
    against(`${head}, every shape at its ${sign > 0 ? "most" : "least"}`, measure(p, lm, N), own, REST, most); faces++;
  }
  if (/^h([124-6]|1\d|2\d)$/.test(head)) for (const f of FACES) { against(`${head} with the ${f.id} face`, await faceOf(head, f.id, lm, N), own, OWN, mostOwn); faces++; }
  for (const l of looks.filter((x) => x.head === head).slice(0, 3)) {
    const p = await personOf(head), his = await faceOf(head, l.faceId.mould, lm, N); applyToonFaceId(THREE, p, l.faceId);
    against(`${l.id} (${head})`, measure(p, lm, N), his, REST, most); faces++;
    const rig = addToonFace(THREE, p)!;
    for (const e of Object.keys(TOON_EXPRESSIONS)) for (const talk of [0, 0.8]) { rig.set({ face: toonFaceFor({ [e]: 1 }), talk }); against(`${l.id} (${head}), ${e}`, measure(p, lm, N), his, MOVE, mostMove, own.toChin); }
  }
}
for (const body of ["w1", "w3", "k1", "k2"]) {
  const was = await personOf(body), lm = lmOf(was), N = was.body.geometry.getAttribute("position").count, own = measure(was, lm), p = await personOf(body), rig = addToonFace(THREE, p)!;
  for (const e of Object.keys(TOON_EXPRESSIONS)) { rig.set({ face: toonFaceFor({ [e]: 1 }), talk: 0 }); against(`${body}, ${e}`, measure(p, lm, N), own, MOVE, mostMove); }
}

// 3. the story's own people
for (const id of CAST_IDS) {
  const m = castMember(id, { id: "x", chapter: 1, place: "rec" }) as unknown as { look?: { people?: { head?: ToonHead; woman?: string; age?: number; faceId?: Parameters<typeof applyToonFaceId>[2] } } };
  const l = m.look?.people;
  if (!l?.faceId || !l.head || l.woman) continue;
  const was = await personOf(l.head), lm = lmOf(was), N = was.body.geometry.getAttribute("position").count, p = await personOf(l.head);
  applyToonFaceId(THREE, p, l.faceId);
  against(id, measure(p, lm, N), await faceOf(l.head, l.faceId.mould, lm, N), REST, most); faces++;
}

// 4. who wears which head
for (const l of looks) {
  if (STRAP_HEADS.includes(l.head)) { const b = coveredBeard(l.head, l.faceId, l.faceId.young); ok(b.beardCheek >= 0.7 && b.beardChin >= 0.7 && (b.beardLen > 0.1 || b.beardDensity >= 0.4), `${l.id} (${l.head}): nothing over the strap painted on his jaw`); }
  if (["h1", "h2", "h5"].includes(l.head) && l.kit) ok(l.age <= 31, `${l.id}: a boy's face (${l.head}) at ${l.age}`);
}
for (let i = 0; i < 200; i++) { const l = womanLook(`w-${i}`, "partner", {}); const who = WOMAN_WHO[l.woman as NewWomanBody]; ok(who ? who.stages.includes(l.age < 20 ? 0 : l.age < 58 ? 1 : 2) : l.woman === "w1", `woman ${i}: ${l.woman} at ${l.age}`); }

const say = (m: Partial<Face>) => Object.entries(m).map(([k, v]) => `${k} ${((v as number) * 100).toFixed(1)}%`).join(", ");
console.log(`  at rest, the most any of ${faces} faces is off his own face: ${say(most)}\n  the most his own face is off the head file's: ${say(mostOwn)}\n  in ${Object.keys(TOON_EXPRESSIONS).length} expressions: ${say(mostMove)}`);
if (bad.length) { console.error(`faceTrue: ${bad.length} problem(s)`); for (const b of bad.slice(0, 40)) console.error("  ✗ " + b); process.exit(1); }
console.log(`faceTrue: ok (${heads.length} men's heads, 4 women's and kids', ${CAST_IDS.length} story people)`);
process.exit(0);
