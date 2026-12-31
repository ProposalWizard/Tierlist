/**
 * THE TROPHY PICTURES, as an address: for a canvas or an <img>. Every one is Knowitball's own design (Harry, 28 Nov
 * 2026: "Remember to use our trophies and not real life ones"; all screens moved over on 30 Dec 2026, O49), drawn in
 * lib/star/ourTrophy.ts. Every trophy and award has one, so no screen falls back to an emoji.
 *
 * The photo set this used to point at (public/star/trophies/*.webp, real-world trophies) is used by nothing now; it
 * stays in the files until Harry says delete.
 */
import { ourTrophyUrl } from "./ourTrophy";

/** The picture for a trophy or award, by the exact name the game gives it. */
export function trophyArt(name: string): string {
  return ourTrophyUrl(name === "Ballon d'Or" ? "Golden Ball" : name); // the award's old name (the frozen Old UI)
}
