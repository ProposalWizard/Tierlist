/**
 * TATTOOS (Harry, 25 Dec 2026: "some players may have tattoos (could be a story point too)").
 *
 * A tattoo is a setting on a person: WHERE and WHICH. A story adds one with
 *   setTattoos(T, person, [{ place: "forearm", design: "mumName", text: "SHARN" }])       (style3d/toon/tattooInk.ts)
 * or on a look, before he is built: `look.faceId.ink = [...]`. A squad man's own are worked out from who he is
 * (tattoosFor), so they never change. Every design is ours, drawn in lines by the game when it is first needed: no
 * download, no real person's tattoo, no brand, no real face.
 */
export type TattooPlace = "forearm" | "sleeve" | "neck" | "hand" | "calf";
export type TattooDesign =
  | "rose" | "swallow" | "bands" | "waves" | "compass" | "feather" | "crown" | "stars" | "number" | "mountains"
  /** The story's: her name (`text`, as it was spelt), and her face as he got it (it looks as if she has a beard). */
  | "mumName" | "mumFace";
export interface Tattoo {
  place: TattooPlace;
  /** (a sleeve is one drawing over the whole arm: its design is the big one in the middle of it) */
  design: TattooDesign;
  side?: "left" | "right";
  text?: string;
}

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return h >>> 0;
}
const u = (id: string, what: string) => hash(`${id}#ink-${what}`) / 4294967296;
const pick = <X,>(a: readonly X[], x: number): X => a[Math.min(a.length - 1, Math.floor(x * a.length))];

/** How many have any: about one squad man in four, one member of staff in twelve, nobody under 18. */
export const TATTOO_SHARE = { player: 0.26, other: 0.08 } as const;
const ARM: readonly TattooDesign[] = ["rose", "swallow", "bands", "compass", "feather", "number", "waves", "mountains"];
const SMALL: readonly TattooDesign[] = ["crown", "stars", "swallow", "number", "rose"];

/** A person's own tattoos: the same id, the same ink. Most have one; a few have a sleeve, and more besides. */
export function tattoosFor(id: string, age: number, player: boolean): Tattoo[] {
  if (age < 18 || u(id, "any") >= (player ? TATTOO_SHARE.player : TATTOO_SHARE.other) * (age < 21 ? 0.55 : 1)) return [];
  const side = u(id, "side") < 0.5 ? "left" as const : "right" as const;
  const text = String(1 + Math.floor(u(id, "num") * 98));
  const out: Tattoo[] = [], k = u(id, "kind");
  if (k < 0.3) out.push({ place: "sleeve", design: pick(["rose", "compass", "mountains", "waves"] as const, u(id, "sl")), side, text });
  else if (k < 0.78) out.push({ place: "forearm", design: pick(ARM, u(id, "fa")), side, text });
  else if (k < 0.92) out.push({ place: "calf", design: pick(ARM, u(id, "ca")), side, text });
  else out.push({ place: "neck", design: pick(SMALL, u(id, "ne")), side, text });
  // (a hand or a neck piece mostly goes with an arm already done)
  if (k < 0.3 && u(id, "h") < 0.45) out.push({ place: "hand", design: pick(SMALL, u(id, "ha")), side, text });
  if (k < 0.3 && u(id, "n") < 0.3) out.push({ place: "neck", design: pick(SMALL, u(id, "ne")), side, text });
  return out;
}
