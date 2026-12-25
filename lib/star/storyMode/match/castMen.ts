/**
 * THE SAME MEN AS IN THE SCENES. The match's 3D asks people.ts who a man is; this is where the answer comes from: the
 * story's cast table (heads, hair, faces) and its clubs' colours. Loaded with a story match only.
 */
import { CLUB, castMember } from "../cast";
import type { PersonLookResult } from "../../people/presets";
import { applyToonFaceId } from "../../style3d/toon/faceIdApply";
import { readyHair } from "../../style3d/toon/yourHair";
import type { GroundId } from "./ground";
import { CAST, setStoryDraw, setStoryMen, type CastId, type StoryMan } from "./people";
import { ASHCOMBE, FEATHERS, KINGSMOOR, numberOf, RED_LION, STANMERE, TARNWICK } from "./teams";

/** Boots at the Rec are one old pair under a lot of mud; at a club they are clean and black. */
const MUDDY = "#3a322b", CLEAN = "#141416";

/** Marv's hair as the scenes show it: the match's light takes a good deal out of it. */
const GINGER = "#d06a34";

/** The old navy: the same on the screen as in the scenes, about rgb(58, 68, 92). Measured, not guessed. */
const PAINT: Record<string, { shirt: string; shorts: string } | undefined> = { feathers: { shirt: "#5e6881", shorts: "#485063" } };

const SIDES = { city: KINGSMOOR, stanmere: STANMERE, dunmere: TARNWICK, ashcombe: ASHCOMBE, feathers: FEATHERS, redlion: RED_LION };

type Three = Parameters<typeof applyToonFaceId>[0];

export function putStoryMen(T: Three, matchId: string, yours: number, ground: GroundId): Promise<unknown> {
  const own = ground === "cage" || ground === "garages", park = own || ground === "rec";
  const men: Partial<Record<CastId, StoryMan>> = {};
  for (const id of Object.keys(CAST) as CastId[]) {
    const L: PersonLookResult | null | undefined = castMember(id === "jamie" ? "you" : id, { id: "match", chapter: 1, place: "pitch" }).look?.people;
    if (!L) continue;
    men[id] = {
      key: id, number: id === "garrity" ? 8 : numberOf(id === "jamie" ? "you" : id, matchId, yours),
      head: L.head, body: L.build, skin: L.dress.skin, hair: id === "marv" ? GINGER : L.dress.hair, boots: park ? MUDDY : id === "ellis" ? "#f2f3f5" : CLEAN, height: 1,
      ...(own ? { plain: id === "jamie" ? "#7b8188" : "#5b3e2b" } : {}),
      hairCut: L.dress.hairCut, browDark: L.dress.browDark,
      hairMesh: L.dress.hairMesh,
      face: (p) => { applyToonFaceId(T, p as Parameters<typeof applyToonFaceId>[1], L.faceId, { detail: 1 }); },
    };
  }
  setStoryMen(men, (Object.keys(SIDES) as (keyof typeof SIDES)[]).map((id) => ({ ...CLUB[id], shirt: SIDES[id].shirt, socks: SIDES[id].shirt, shorts: SIDES[id].shorts, paint: PAINT[id] })));
  setStoryDraw({ grey: ground === "rec" || ground === "training", tilt: ground === "rec" || ground === "training" ? 8 : 0 });
  return Promise.all(Object.values(men).map((m) => readyHair(m?.hairMesh, m!.head).catch(() => null)));
}
