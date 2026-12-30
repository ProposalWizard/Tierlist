/**
 * ONE BODY FOR EVERY MATCH (Harry, 25 Dec 2026: "I still feel like the new people aren't applied in 3d?"). A career
 * match drew its men with a head 32% bigger and a body 14% wider than anywhere else (toon/shader.ts HOME_MATCH_BUILD).
 * With this body a match man is the man of the story, the garden and the cut scenes: his own head, shoulders, skull and
 * tattoos. Story matches wear it already; a career match waits for Harry's yes (CAREER_BODY; ?matchbody=new to see it).
 *
 * What may not move (RUL-3D-006):
 *   - HOW TALL HE STANDS: the big head was 4 to 6 cm of him. He is that much taller all over instead (standTall).
 *   - WHERE THE BALL MEETS HIM: his gloves in a dive, his foot in a strike and his head in a header were 14% further out.
 *     While he plays such a clip he is stood that much nearer (touchShift), so hand, foot or head is at the very same spot.
 * Nothing the engine knows changes: it has never seen the 3D body. No extra triangle or draw call.
 */
import { NEW_HEADS } from "./toon/newHeads";
import type * as THREE from "three";
import type { Person3D } from "../people3d";
import type { FaceId } from "./toon/faceId";
import { skullScale } from "./toon/faceShape";
import { HOME_MATCH_BUILD } from "./toon/shader";

/** Not before Harry has seen the pictures. */
const CAREER_BODY = false;
export function careerBody(): boolean {
  if (typeof window === "undefined") return CAREER_BODY;
  const q = new URLSearchParams(window.location.search).get("matchbody");
  return q === "new" ? true : q === "old" ? false : CAREER_BODY;
}

/** Per head file, metres, standing: how tall with the big head; the head joint's height; from there to the crown (measured on the real files). */
const STAND: Record<string, readonly [number, number, number]> = {
  h1: [1.9329, 1.6424, 0.2385], h2: [1.9094, 1.6338, 0.221], h3: [1.9266, 1.6729, 0.2078],
  h4: [1.9024, 1.6391, 0.2192], h5: [1.9199, 1.6531, 0.2171], h6: [1.901, 1.6467, 0.2062],
  ...Object.fromEntries(Object.entries(NEW_HEADS).map(([h, d]) => [h, d.stand])),   // (his body is his base head's to the millimetre: only the hair on top is lower or higher)
};
type Built = Person3D & { stand?: number; real?: number; wide?: boolean };

/**
 * A real footballer's height (Harry, 28 Dec 2026, picked from pictures). The match's men had always stood
 * about 1.95 m and the keeper 2.23 m: a career's men are this much of that, about 1.81 m, the keeper about 1.85 to 1.93 m.
 */
export const REAL_MEN = 0.93;

/**
 * After his face is on: his skull's own proportions (on the bone: no new mesh), then up to the height he has always stood,
 * times `real`. `wasTall`: how much taller than the rest he used to be (the keeper): his gloves still reach what they reached.
 */
export function standTall(p: Person3D, face: FaceId | null, real = 1, wasTall = 1): void {
  const head = p.bones.Head as THREE.Bone | undefined, inner = p.root.children[0], s = STAND[p.toonHead ?? ""];
  if (head && face) {
    const was = (head.userData.skull as [number, number, number] | undefined) ?? [1, 1, 1], q = skullScale(face.shape);
    head.scale.set((head.scale.x / was[0]) * q[0], (head.scale.y / was[1]) * q[1], (head.scale.z / was[2]) * q[2]);
    head.userData.skull = q;
  }
  (p as Built).real = real;
  if (inner && real !== 1) inner.scale.multiplyScalar(real);
  if (!s || !inner) { (p as Built).stand = real / wasTall; return; }
  const skull = (head?.userData.skull as [number, number, number] | undefined)?.[1] ?? 1;
  const k = s[0] / (s[1] + s[2] * skull);
  inner.scale.y *= k; // (setToonBuild has just set the build afresh)
  (p as Built).stand = (k * real) / wasTall;
}

/** The match's own build (the bodies and heads Harry likes: "the actual models are cool", 28 Dec 2026) brought to a real height, nothing else about him changed. */
export function realHeight(p: Person3D, real: number, wasTall = 1): void {
  p.root.children[0]?.scale.multiplyScalar(real);
  Object.assign(p as Built, { real, stand: real / wasTall, wide: true });
}

const [ACROSS, , DEEP] = HOME_MATCH_BUILD.across;
const HANDS = ["LeftHand", "RightHand"], RIGHT = ["RightFoot"], LEFT = ["LeftFoot"], HEAD = ["Head"];
/** What meets the ball in each clip; `air`: he is off the ground, so the height is put back too. */
const MEETS: Record<string, { at: string[]; air?: boolean }> = {
  ...Object.fromEntries(["left", "right"].flatMap((s) => ["", "_low", "_high"].map((k) => [`dive_${s}${k}`, { at: HANDS, air: true }]))),
  high_claim: { at: HANDS, air: true }, catch_chest: { at: HANDS, air: true }, throw_out: { at: HANDS },
  header_stand: { at: HEAD, air: true }, header_diving: { at: HEAD, air: true },
  ...Object.fromEntries(["kick_r", "shot_r", "shot_low", "chip", "volley", "pass", "pass_inside", "pass_lofted", "first_touch", "thigh_control", "sliding_tackle", "poke_tackle"].map((c) => [c, { at: RIGHT }])),
  kick_l: { at: LEFT }, bicycle_kick: { at: RIGHT, air: true },
};
export interface Touch { w: number; clip: string }

/**
 * How far to move him this frame, in his own frame (x across, y up, z forward), after his pose is set and before he is
 * placed. `t` is kept on him: it comes in and goes out over about an eighth of a second, so nothing jumps.
 */
export function touchShift(p: Person3D, t: Touch, clip: string | null, dt: number, out: THREE.Vector3): THREE.Vector3 {
  const now = clip ? MEETS[clip] : undefined;
  if (now) t.clip = clip!;
  t.w = now ? Math.min(1, t.w + dt * 8) : Math.max(0, t.w - dt * 5);
  const m = MEETS[t.clip];
  if (t.w <= 0 || !m) return out.set(0, 0, 0);
  const pos = p.root.position, y0 = [pos.x, pos.y, pos.z] as const, turn = p.root.rotation.y;
  pos.set(0, 0, 0); p.root.rotation.y = 0; p.root.updateMatrixWorld(true);
  let x = 0, y = 0, z = 0;
  for (const n of m.at) { const e = p.bones[n].matrixWorld.elements; x += e[12]; y += e[13]; z += e[14]; }
  pos.set(...y0); p.root.rotation.y = turn;
  const n = m.at.length, stand = (p as Built).stand ?? 1, real = (p as Built).real ?? 1, wide = (p as Built).wide; // (a match build is as broad as it was already)
  // a ball he hugs to his chest goes to his gloves (engineView.ts): lifting him to it would float him off the grass
  const up = m.air ? (y / n) * (1 / stand - 1) : 0;
  return out.set((x / n) * ((wide ? 1 : ACROSS) / real - 1), t.clip === "catch_chest" ? Math.min(0, up) : up, (z / n) * ((wide ? 1 : DEEP) / real - 1)).multiplyScalar(t.w);
}
