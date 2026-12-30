/**
 * WHO IS TALKING ON A STORY CARD (I3, Harry, 25 Dec 2026): the person stands
 * behind the card in his kit or his suit, made by the headshot maker
 * (lib/star/headshot3d) from the same 3D people as everywhere else.
 *
 *   a team-mate   his own face (squad id: the same man as on every card) in your kit
 *   the gaffer    the man from the office (signing3dScene.ts "signing-manager", managerFace.ts managerLook3d)
 *   the physio    a plain dark kit
 *   the chairman, your agent   a suit
 *
 * Pure: the picture itself is made in components/star/StoryPerson.tsx.
 */
import type { CareerState } from "./types";
import { storyMate, type BeatPerson } from "./story";
import { headshotLookFor, type HeadshotLook } from "./headshot3d/look";
import { toonBodyFor } from "./style3d/toon/bodies";
import { toonSkinHex } from "./people/paint";
import { faceForId } from "./people/faces";
import { managerLook, managerLook3d } from "./managerFace";
import { kitsOf } from "./kits";

const PHYSIO_KIT = { shirt: "#1f2a44", trim: "#dfe5ee", shorts: "#1f2a44" };

const inSuit = (coat: string, shirt: string, tie: string) => ({ coat, trousers: coat, shirt, tie });
/** The manager of this name, in his suit and your club's tie: the man from the office (managerFace.ts managerLook3d). */
export function gafferLook(name: string, kit: { shirt: string; trim: string }): HeadshotLook {
  const m = managerLook(name), l = managerLook3d({ ...m, bald: m.hair === "bald", beard: m.beard !== "none" }, name);
  return { shirt: kit.shirt, trim: kit.trim, shorts: kit.trim, body: toonBodyFor("signing-manager"), head: l.head, skin: m.skin, hair: l.hair, cut: Object.values(l.hairCut).join(","), browDark: 0.2, face: l.face, suit: inSuit("#1f2a44", "#f4f4f2", kit.shirt) };
}

export function storyPersonLook(c: CareerState, who: BeatPerson): { id: string; look: HeadshotLook } {
  const kit = kitsOf(c.player.club, c.clubKits?.[c.player.club]).home;
  // (three men in suits, three different heads: the gaffer his own (managerFace.ts), the chairman receding, the agent slicked back)
  const base = { shirt: kit.shirt, trim: kit.trim, shorts: kit.trim };
  if (who === "gaffer") return { id: "story-gaffer", look: gafferLook(c.manager?.name ?? "The manager", kit) };
  if (who === "chairman" || who === "agent") {
    const id = `story-${who}`, old = who === "chairman";
    return { id, look: { ...base, body: toonBodyFor(id), head: old ? "h21" : "h17", skin: toonSkinHex(old ? 1 : 2), hair: old ? "#8d8f92" : "#2b1b12", browDark: old ? 0.35 : 0, face: faceForId(id, "white", old ? 64 : 41),
      suit: old ? inSuit("#2b2d33", "#eef0f2", kit.shirt) : inSuit("#2c5fb8", "#f3f0ec", "#1d2430") } };
  }
  if (who === "physio") return { id: "story-physio", look: headshotLookFor({ id: "story-physio", kit: PHYSIO_KIT }) };
  const m = storyMate(c);
  const id = m?.id ?? "story-mate";
  return { id, look: headshotLookFor({ id, position: m?.position, kit: { shirt: kit.shirt, trim: kit.trim } }) };
}
