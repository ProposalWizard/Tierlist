/**
 * YOUR FACE WHERE NOBODY DRIVES IT (25 Dec 2026).
 *
 * The cut scenes, the talks and Home put a moving face on you themselves (face.ts addToonFace) and drive it from
 * their own clock. The garden, the shop, the house, the street, the casino, the gym and training only build you
 * and pose you: your face there was the still picture in the head's file. makePerson3d calls this for every body
 * of yours, so those places get your drawn face (yourFace.ts) and it is alive: he blinks and his eyes look about.
 *
 * How: just before three.js draws your body, the eyes' four numbers for this moment are set. No per-frame call to
 * remember in each place, no copy of the mesh, no extra draw; off screen it does nothing. The moment a scene
 * drives his face itself (addToonFace), this stands aside.
 */
import type { Person3D } from "../../people3d";
import { quality3dTier } from "../../three3d/quality";
import { blinkAt, toonFaceOf, wanderGaze } from "./face";
import { FACE_DETAIL, hasToonFaceId } from "./faceIdApply";
import { wearYourFace } from "./yourFace";

export function yourFaceAlive(T: typeof import("three"), p: Person3D): void {
  if (!p.you || !p.toonHead) return;
  wearYourFace(T, p, FACE_DETAIL[quality3dTier()]);
  if (!hasToonFaceId(p)) return;
  const u = p.u as Record<string, { value: { set(...x: number[]): void; w: number } }>;
  const before = p.body.onBeforeRender;
  p.body.onBeforeRender = function (...a) {
    before?.apply(this, a);
    if (toonFaceOf(p)) return;
    const t = performance.now() / 1000;
    const [gx, gy] = wanderGaze(t, 11);
    u.uFiExA.value.set(1, 0, gx * 0.7, gy * 0.6);
    u.uFiExD.value.w = blinkAt(t, 5);
  };
}
