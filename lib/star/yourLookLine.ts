/**
 * YOUR LOOK IN ONE LINE, for Settings → Your look (card F7): "Skin fade, slim build, brown hair, stubble".
 * The cut is the barber's when you have been to him, else the haircut your head came with.
 */
import { BEARD_HEADS, BEARD_LABEL, STYLES, hairNow } from "./barber";
import { HAIR_COLOURS } from "./playerIdentity";
import { TOON_BODY_LABEL, TOON_HEAD_LABEL, yourToonBody, yourToonHead } from "./style3d/toon/bodies";
import type { CareerState } from "./types";

export function yourLookLine(c: Pick<CareerState, "hair" | "player" | "season" | "week">): string {
  const head = yourToonHead(c.player), h = hairNow(c, head);
  // ("Buzz & beard" is a face's name: the beard is said on its own, and only once your age can grow it)
  const cut = h.style === "own" ? TOON_HEAD_LABEL[head].replace(/ & beard$/, BEARD_HEADS.includes(head) ? "" : "$&") : STYLES[h.style].label;
  const colour = HAIR_COLOURS.find((x) => x.id === (c.player.hairColour ?? "brown"))?.label.toLowerCase();
  return [cut === "Buzz" ? "Buzz cut" : cut, `${TOON_BODY_LABEL[yourToonBody(c.player)].toLowerCase()} build`, colour && h.style !== "bald" ? `${colour} hair` : "", h.beard > 0 ? BEARD_LABEL[h.beard].toLowerCase() : ""].filter(Boolean).join(", ");
}
