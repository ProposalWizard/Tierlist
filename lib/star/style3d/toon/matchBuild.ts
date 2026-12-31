/**
 * THE MATCH MAN'S BUILD, CLOSE UP (Harry, 31 Dec 2026, on Home: "the guy on the home screen is looking odd again, skinny
 * and not like our models"). A match man is broader, with a bigger head and a thicker neck (toon/shader.ts HOME_MATCH_BUILD),
 * and 2.1 cm fuller below the neck where his black line used to be (smallMen.ts CAREER_MEN). Home drew the plain body.
 *
 * In a match the filling out is done in the shader, for a man 40 to 200 px tall. Close up the same two centimetres made
 * mittens of his hands and clogs of his boots, so here it is worked into his own copy of the body once, hands and feet
 * left nearly as they are. What he wears (toon/accessories.ts) is then fitted to the body you see. No extra triangle or draw.
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import { CAREER_MEN } from "../smallMen";
import { TOON_FACE_LANDMARKS } from "./faceLandmarks";
import { HOME_MATCH_BUILD } from "./shader";

type Three = typeof THREE;
/** For makePerson3d: the match man's head, and no line round him. His neck a little slimmer than there: seen this close, 1.4 ran straight into his chin. */
export const MATCH_BUILD_OPTS = { outline: 0, toonLook: { ...HOME_MATCH_BUILD.look, neck: 1.27 } } as const;
/** How much of the filling out his hands and his feet get. */
const HAND = 0.15, FOREARM = 0.8, FOOT = 0.35;

/** Straight after makePerson3d, before he is dressed. */
export function wearMatchBuild(T: Three, p: Person3D): void {
  p.root.children[0]?.scale.multiply(new T.Vector3(...HOME_MATCH_BUILD.across));
  const shade = (p.u as unknown as Record<string, { value: THREE.Vector4 }>).uShade?.value; if (shade) shade.x = 1.4; // (light that goes round him, not two flat tones)
  const jaw = (p.u as unknown as Record<string, { value: THREE.Vector2 }>).uJaw?.value, chin = p.toonHead ? TOON_FACE_LANDMARKS[p.toonHead]?.chinY : undefined; if (jaw && chin) jaw.set(chin, 1);
  const g0 = p.body.geometry, P = g0.getAttribute("position"), N = g0.getAttribute("normal"), SI = g0.getAttribute("skinIndex"), SW = g0.getAttribute("skinWeight"), n = P.count;
  const less = p.body.skeleton.bones.map((b) => (/hand|finger|thumb|index|middle|ring|pinky/i.test(b.name) ? HAND : /forearm/i.test(b.name) ? FOREARM : /foot|toe/i.test(b.name) ? FOOT : 1));
  // corners that share a place move together (a sharp fold has two normals there: it would come apart)
  const at = new Map<string, number>(), who = new Int32Array(n), sum: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; let j = at.get(k);
    if (j === undefined) { j = sum.length / 3; at.set(k, j); sum.push(0, 0, 0); }
    who[i] = j; sum[j * 3] += N.getX(i); sum[j * 3 + 1] += N.getY(i); sum[j * 3 + 2] += N.getZ(i);
  }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const j = who[i] * 3, L = Math.hypot(sum[j], sum[j + 1], sum[j + 2]) || 1, y = P.getY(i), t = Math.min(1, Math.max(0, (y - 1.44) / 0.1));
    let k = 0, all = 0; for (let q = 0; q < 4; q++) { const w = SW.getComponent(i, q); k += w * less[SI.getComponent(i, q)]; all += w; }
    const by = CAREER_MEN.fillM * (1 - t * t * (3 - 2 * t)) * (all > 0 ? k / all : 1);
    out[i * 3] = P.getX(i) + (sum[j] / L) * by; out[i * 3 + 1] = y + (Math.max(sum[j + 1], 0) / L) * by; out[i * 3 + 2] = P.getZ(i) + (sum[j + 2] / L) * by;
  }
  const g = g0.clone(); g.setAttribute("position", new T.BufferAttribute(out, 3));
  if (!g0.getAttribute("aRest")) g.setAttribute("aRest", P); // (his kit, number and face are painted from the file's own shape)
  p.body.geometry = g; p.outline.geometry = g;
  const mat = p.body.material as THREE.MeshStandardMaterial;
  if (mat.defines?.TOON_AREST === undefined) { mat.defines = { ...(mat.defines ?? {}), TOON_AREST: "" }; mat.needsUpdate = true; }
}
