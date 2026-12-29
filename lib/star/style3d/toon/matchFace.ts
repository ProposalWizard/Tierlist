/**
 * THE MEN OF THE MATCH ARE THE SAME MEN (Harry's lead, 25 Dec 2026: Marv had one head of hair in the story's scenes and
 * another in the match). The story brings its own men (storyMode/match/people.ts storyMan); you yourself wear the whole of
 * your own face here: its shape, eyes, beard, growth and tattoos. Everyone else gets the LIGHT face: the same drawing
 * (his own eyes, brows and mouth, a hairline that thins out into the neck instead of a cap's hard edge), all of it in
 * the paint, on the head file's own mesh: no extra triangle, picture or draw call.
 */
import type { Person3D } from "../../people3d";
import type { PlayerLook } from "../../playerLook";
import { applyToonFaceId } from "./faceIdApply";
import { faceIdFor, type FaceId } from "./faceId";
import { setTattoos } from "./tattooInk";
import { hashId } from "./bodies";
import { skinIndex, yourOwnToonFace } from "./yourFace";

/** The face of a squad man: his skin and hair as he is dressed, the rest from who he is. */
export function matchFaceId(sid: string, look: PlayerLook): FaceId {
  const i = skinIndex(look.skin), heritage = i <= 2 ? "white" : i === 3 ? "latin" : i === 4 ? "mixed" : "black";
  return faceIdFor(sid, heritage, { skin: look.skin, hair: look.hair, age: 18 + (hashId(`${sid}#match-age`) % 16), role: "player", mould: look.face, beard: look.beard === "beard" ? "short" : look.beard === "stubble" ? "stubble" : "none" });
}
/** His tattoos, where the match wears the one body (matchBody.ts): the same ink on a picture a quarter of the size. */
export function inkMatchMan(T: typeof import("three"), p: Person3D, f: FaceId): void {
  if (f.ink?.length) setTattoos(T, p, f.ink, 0.5);
}

/** Put the face on a match man just dressed. `detail`: 0 none … 1 full (his fine lines). */
export function faceOnMatchMan(T: typeof import("three"), p: Person3D, sid: string, look: PlayerLook | null, detail = 0.5): boolean {
  if (!p.toonHead) return false;
  if (sid === "you") return applyToonFaceId(T, p, yourOwnToonFace(), { detail, exact: true });
  if (!look) return false;
  const f = matchFaceId(sid, look);
  return applyToonFaceId(T, p, f, { detail, light: true });
}
