/**
 * WHO IS TALKING ON A STORY CARD (I3, Harry, 25 Dec 2026): the person stands
 * behind the card in his kit or his suit, made by the headshot maker
 * (lib/star/headshot3d) from the same 3D people as everywhere else.
 *
 *   a team-mate   his own face (squad id: the same man as on every card) in your kit
 *   the gaffer    the man from the office (signing3dScene.ts "signing-manager", managerFace.ts)
 *   the physio    a plain dark kit
 *   the chairman, your agent   a suit
 *
 * Pure: the picture itself is made in components/star/StoryPerson.tsx.
 */
import type { CareerState } from "./types";
import { storyMate, type BeatPerson } from "./story";
import { headshotLookFor, type HeadshotLook } from "./headshot3d/look";
import { toonBodyFor, toonGreyHairFor, toonHeadFor, toonSkinFor } from "./style3d/toon/bodies";
import { allowedHair, DARK_MAX_GREY } from "./people/allowedLooks";
import { managerLook } from "./managerFace";
import { kitsOf } from "./kits";

const PHYSIO_KIT = { shirt: "#1f2a44", trim: "#dfe5ee", shorts: "#1f2a44" };

export function storyPersonLook(c: CareerState, who: BeatPerson): { id: string; look: HeadshotLook } {
  const kit = kitsOf(c.player.club, c.clubKits?.[c.player.club]).home;
  const his = toonHeadFor("signing-manager", true), boss: "m2" | "m3" = his === "m2" ? "m2" : "m3";   // (this picture has no clothes but the ones a suit head is modelled in)
  const suit = { body: toonBodyFor(`story-${who}`), shirt: kit.shirt, trim: kit.trim, shorts: kit.trim };
  if (who === "gaffer") {
    const m = managerLook(c.manager?.name ?? "The manager");
    return { id: "story-gaffer", look: { ...suit, body: toonBodyFor("signing-manager"), head: boss, skin: m.skin, hair: allowedHair(boss, m.hairColour, 0).hair ?? m.hairColour, grey: Math.min(m.grey, DARK_MAX_GREY) } };
  }
  if (who === "chairman" || who === "agent") {
    // two suited heads: the chairman and your agent have the one the gaffer hasn't (dark hair on both: people/allowedLooks.ts)
    const id = `story-${who}`;
    return { id, look: { ...suit, head: boss === "m2" ? "m3" : "m2", skin: toonSkinFor(id), hair: toonGreyHairFor(id), grey: who === "agent" ? 0 : DARK_MAX_GREY } };
  }
  if (who === "physio") return { id: "story-physio", look: headshotLookFor({ id: "story-physio", kit: PHYSIO_KIT }) };
  const m = storyMate(c);
  const id = m?.id ?? "story-mate";
  return { id, look: headshotLookFor({ id, position: m?.position, kit: { shirt: kit.shirt, trim: kit.trim } }) };
}
