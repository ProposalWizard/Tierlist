/**
 * THE READY-MADE PICTURES OF THE 3D PLAYER: how they are stored (Harry, 30 Dec 2026, card E8: "the game can't look trash as
 * soon as 3d is off"). Pure: the baker (scripts/still3d) and the painter (paint.ts) both read this.
 *
 * One man in one pose is drawn once from the real 3D and split into pictures that know no colours:
 *   <head>-<pose>-l.webp   the light on him if everything he wore were white (square root of the light over LIGHT_TOP)
 *   <head>-<pose>-c.webp   what has a colour of its own (eyes, ink line, shine, his ball), and his outline as see-through
 *   <head>-<pose>-p.webp   which part each dot belongs to (lossless): red first part, green second, blue how much is second
 *   <head>-<pose>-fair-l|c|p.webp   the same three for fair hair (and `shaven-` for a bearded head without its beard)
 *   <head>-<pose>-n.webp   where the shirt number and name land (lossless, a quarter size): red across, green up, blue which
 *   <head>-<pose>-<kind>.webp where the second colour of a striped shirt goes, one per pattern
 * The painter puts skin, hair, kit and boots back in, and the same tone curve the 3D uses.
 */
import type { ToonHead } from "../style3d/toon/bodies";

/** Bump when the pictures are drawn again: every phone then fetches the new ones. */
export const STILL_VERSION = 2;
export type StillPose = "home" | "back" | "bust" | "suit";
export const STILL_POSES: readonly StillPose[] = ["home", "back", "bust", "suit"];
/** The heads the men in suits have (the boss, the chairman, your agent: storyPeople.ts). In a suit's picture the shirt is his coat, the trim his shirt, the shorts his trousers and the socks his tie. */
export const SUIT_HEADS: readonly ToonHead[] = ["h6", "h22", "h21", "h17"];
/** Head to waist: the cards' framing. */
export const waistUp = (p: StillPose) => p === "bust" || p === "suit";
/** Each pose's picture, in dots. Home: head to boots, by Home's own camera. Back: hair to shins, the main menu's man in its own frame
 *  (menu/career/box.ts: the bottom nine tenths of the tall picture). Bust: head to waist. Suit: the same, dressed for the office. */
export const STILL_FRAME: Record<StillPose, { w: number; h: number }> = { home: { w: 520, h: 900 }, back: { w: 720, h: 1152 }, bust: { w: 480, h: 480 }, suit: { w: 480, h: 480 } };
/** The parts he is made of. The number in the picture is index × 20 + 10, so a browser that blurs a dot by one still reads it. */
export const PARTS = ["none", "skin", "hair", "shirt", "trim", "shorts", "socks", "boot", "sole", "flash", "studs"] as const;
export type Part = (typeof PARTS)[number];
export const partCode = (i: number) => i * 20 + 10;
export const partOf = (v: number) => Math.min(PARTS.length - 1, Math.max(0, Math.round((v - 10) / 20)));
/** How finely a dot shared by two parts is split. */
export const SHARES = 42;
/** The brightest light the l and c pictures can hold (linear). */
export const LIGHT_TOP = 7, OWN_TOP = 3;
/** The shirt patterns with a mask of their own (kitPattern.ts KIT_PATTERN_CODE). */
export const STILL_PATTERNS = ["stripes", "hoops", "halves", "sleeves"] as const;
/** What the number picture's blue says. */
export const NUM_AREA = { none: 0, number: 90, name: 170, front: 250 } as const;
/** The number picture is this many times smaller. */
export const NUM_SMALL = 4;

/** The 3D lights dark hair (black, brown) and fair hair (fair, blond) differently, so each has its own l, c and p. */
export type StillHair = "dark" | "fair";
/** Heads drawn in dark hair only: braids, locs and afros on brown skin. Fair hair on one is painted from those. */
export const DARK_ONLY: readonly ToonHead[] = ["h11", "h12", "h16", "h19", "h22"];
/** Heads sculpted with a beard a man may be without (people/allowedLooks.ts): drawn both ways, but from behind it is the same picture. */
export const BEARDED: readonly ToonHead[] = ["h6", "h15", "h18", "h22", "h23"];
export const stillFile = (head: ToonHead, pose: StillPose, layer: "l" | "c" | "p", hair: StillHair, shaven = false) =>
  `/star/still3d/${head}-${pose}-${hair === "fair" && !DARK_ONLY.includes(head) ? "fair-" : ""}${shaven && pose !== "back" && BEARDED.includes(head) ? "shaven-" : ""}${layer}.webp`;
export const numFile = (head: ToonHead, pose: StillPose) => `/star/still3d/${head}-${pose}-n.webp`;
export const patternFile = (head: ToonHead, pose: StillPose, kind: (typeof STILL_PATTERNS)[number]) => `/star/still3d/${head}-${pose}-${kind}.webp`;
