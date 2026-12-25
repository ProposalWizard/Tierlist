/**
 * THE MEN OF THE MATCH ARE THE SAME MEN (Harry's lead, 25 Dec 2026: Marv had one head of hair in the story's scenes and
 * another in the match). A man the caller knows (lib/star/playerLook.ts knowMatchMan) and you yourself wear the whole of
 * their own face here: its shape, eyes, beard, growth and tattoos. Everyone else gets the LIGHT face: the same drawing
 * (his own eyes, brows and mouth, a hairline that thins out into the neck instead of a cap's hard edge), all of it in
 * the paint, on the head file's own mesh: no extra triangle, picture or draw call.
 */
import type { Person3D } from "../../people3d";
import type { PlayerLook } from "../../playerLook";
import { applyToonFaceId } from "./faceIdApply";
import { faceIdFor } from "./faceId";
import { skinIndex, yourOwnToonFace } from "./yourFace";

/** Put the face on a match man just dressed. `detail`: 0 none … 1 full (his fine lines). */
export function faceOnMatchMan(T: typeof import("three"), p: Person3D, sid: string, look: PlayerLook | null, detail = 0.5): boolean {
  if (!p.toonHead) return false;
  if (sid === "you") return applyToonFaceId(T, p, yourOwnToonFace(), { detail, exact: true });
  if (!look) return false;
  if (look.faceId) return applyToonFaceId(T, p, look.faceId, { detail });
  const i = skinIndex(look.skin), heritage = i <= 2 ? "white" : i === 3 ? "latin" : i === 4 ? "mixed" : "black";
  const f = faceIdFor(sid, heritage, { skin: look.skin, hair: look.hair, age: 26, role: "player", beard: look.beard === "beard" ? "short" : look.beard === "stubble" ? "stubble" : "none" });
  return applyToonFaceId(T, p, f, { detail, light: true });
}
