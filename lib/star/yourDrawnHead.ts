import { drawStyledHead } from "./figure3d";
import { HERO_CHIN_Y, HERO_FACE_H } from "./heroFigure";
import { hairColourHex, resolveHairStyle, skinToneHex } from "./playerIdentity";
import type { StarPlayer } from "./types";

/** YOUR head on the big drawn figure (heroFigure.ts) while photo faces are off: the game's drawn head
 *  with the skin and hair you picked in the player maker. Pass it as the figure's `drawHead`. */
export function yourDrawnHead(ctx: CanvasRenderingContext2D, p: StarPlayer): void {
  const skin = skinToneHex(p.skinTone), hair = resolveHairStyle(p.hairStyle);
  // Shaved: the drawn head has no bald one, so a buzz cut in his own skin colour, a shade down.
  const picked = hair === "none" ? { style: "buzz" as const, colour: skin } : { style: hair, colour: hairColourHex(p.hairColour) };
  drawStyledHead(ctx, 101, HERO_CHIN_Y, HERO_FACE_H, skin, "you", false, picked);
}
