/**
 * THE SAME MEN AS IN THE SCENES. The match's 3D asks people.ts who a man is; this is where the answer comes from: the
 * story's cast table (heads, hair, faces) and its clubs' colours. Loaded with a story match only.
 */
import { CLUB, castMember } from "../cast";
import { applyToonFaceId } from "../../style3d/toon/faceIdApply";
import type { GroundId } from "./ground";
import { CAST, setStoryMen, type CastId, type StoryMan } from "./people";
import { numberOf } from "./teams";

/** Boots at the Rec are one old pair under a lot of mud; at a club they are clean and black. */
const MUDDY = "#3a322b", CLEAN = "#141416";

type Three = Parameters<typeof applyToonFaceId>[0];

export function putStoryMen(T: Three, matchId: string, yours: number, ground: GroundId): void {
  const own = ground === "cage" || ground === "garages", park = own || ground === "rec";
  const men: Partial<Record<CastId, StoryMan>> = {};
  for (const id of Object.keys(CAST) as CastId[]) {
    const L = castMember(id === "jamie" ? "you" : id, { id: "match", chapter: 1, place: "pitch" }).look?.people;
    if (!L) continue;
    men[id] = {
      key: id, number: id === "garrity" ? 8 : numberOf(id === "jamie" ? "you" : id, matchId, yours),
      head: L.head, body: L.build, skin: L.dress.skin, hair: L.dress.hair, boots: park ? MUDDY : id === "ellis" ? "#f2f3f5" : CLEAN, height: 1,
      ...(own ? { plain: id === "jamie" ? "#7b8188" : "#5b3e2b" } : {}),
      hairCut: L.dress.hairCut, browDark: L.dress.browDark, hairMesh: L.dress.hairMesh,
      face: (p) => { applyToonFaceId(T, p as Parameters<typeof applyToonFaceId>[1], L.faceId, { detail: 1 }); },
    };
  }
  setStoryMen(men, Object.values(CLUB).map((k) => ({ ...k })));
}
