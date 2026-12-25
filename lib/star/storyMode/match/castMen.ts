/**
 * THE SAME MEN AS IN THE SCENES. The match's 3D asks people.ts who a man is; this is where the answer comes from: the
 * story's cast table (heads, hair, faces) and its clubs' colours. Loaded with a story match only.
 */
import { CLUB, castMember } from "../cast";
import type { PersonLookResult } from "../../people/presets";
import { applyToonFaceId } from "../../style3d/toon/faceIdApply";
import { wearHairOn } from "../../style3d/toon/yourHair";
import type { GroundId } from "./ground";
import { CAST, setStoryDraw, setStoryMen, type CastId, type StoryMan } from "./people";
import { ASHCOMBE, FEATHERS, KINGSMOOR, numberOf, RED_LION, STANMERE, TARNWICK } from "./teams";

/** Boots at the Rec are one old pair under a lot of mud; at a club they are clean and black. */
const MUDDY = "#3a322b", CLEAN = "#141416";

/** The old navy: the same on the screen as in the scenes, about rgb(34, 48, 82). Measured, not guessed. */
const PAINT: Record<string, { shirt: string; shorts: string } | undefined> = { feathers: { shirt: "#4c5d80", shorts: "#38435c" } };

const SIDES = { city: KINGSMOOR, stanmere: STANMERE, dunmere: TARNWICK, ashcombe: ASHCOMBE, feathers: FEATHERS, redlion: RED_LION };

type Three = Parameters<typeof applyToonFaceId>[0];

/** Modelled hair takes the ground's own light, which is far stronger than the light on a match man: brought down to his. */
const HAIR_K = 0.5;
function matchLit(h: { mesh: { material: unknown }; outline: { visible: boolean } | null }): void {
  const m = h.mesh.material as { onBeforeCompile: (s: { fragmentShader: string }, r: unknown) => void; customProgramCacheKey: () => string; needsUpdate: boolean };
  const was = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m)();
  m.onBeforeCompile = (s, r) => { was(s, r); s.fragmentShader = s.fragmentShader.replace("vec3 flat_ = uHairK", `vec3 flat_ = ${HAIR_K} * uHairK`); };
  m.customProgramCacheKey = () => `${key}|story`;
  m.needsUpdate = true;
  if (h.outline) h.outline.visible = false; // its edge is drawn for a close-up
}

export function putStoryMen(T: Three, matchId: string, yours: number, ground: GroundId): void {
  const own = ground === "cage" || ground === "garages", park = own || ground === "rec";
  const men: Partial<Record<CastId, StoryMan>> = {};
  for (const id of Object.keys(CAST) as CastId[]) {
    const L: PersonLookResult | undefined = castMember(id === "jamie" ? "you" : id, { id: "match", chapter: 1, place: "pitch" }).look?.people;
    if (!L) continue;
    men[id] = {
      key: id, number: id === "garrity" ? 8 : numberOf(id === "jamie" ? "you" : id, matchId, yours),
      head: L.head, body: L.build, skin: L.dress.skin, hair: L.dress.hair, boots: park ? MUDDY : id === "ellis" ? "#f2f3f5" : CLEAN, height: 1,
      ...(own ? { plain: id === "jamie" ? "#7b8188" : "#5b3e2b" } : {}),
      hairCut: L.dress.hairCut, browDark: L.dress.browDark, 
      face: (q) => {
        const p = q as Parameters<typeof applyToonFaceId>[1];
        applyToonFaceId(T, p, L.faceId, { detail: 1 });
        if (L.dress.hairMesh) void wearHairOn(T, p, L.dress.hairMesh).then((h) => { if (h) matchLit(h); }).catch(() => null);
      },
    };
  }
  setStoryMen(men, (Object.keys(SIDES) as (keyof typeof SIDES)[]).map((id) => ({ ...CLUB[id], shirt: SIDES[id].shirt, socks: SIDES[id].shirt, shorts: SIDES[id].shorts, paint: PAINT[id] })));
  setStoryDraw({ grey: ground === "rec" || ground === "training", tilt: ground === "rec" || ground === "training" ? 8 : 0 });
}
