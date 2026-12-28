/**
 * WHAT A REAL PLAYER LOOKS LIKE (28 Dec 2026: Donnarumma, Raya and Gvardiol were drawn with dark skin, Guéhi with
 * light, Dias blond). Photo faces are off (FACT-UI-015), so every head is drawn, and until now a man's skin and hair
 * were picked at random from his id. Now, in this order:
 *   1. his row in data/playerLooks.json: judged by eye from photos, or read off his own portrait
 *      (scripts/likeness/build_player_looks.py says how; nobody's looks come from his name);
 *   2. a real player with no row: one neutral look (the middle skin tone, short dark hair), never a random one;
 *   3. an invented player: null, so the caller picks from his id as before.
 *
 * The table is its own small download, asked for on the first look (about 42 KB packed): not part of the career's first
 * download. Until it is in, a real man is neutral; anything drawn only once listens with `onRealLooks` and draws again.
 * Ids: "sf_230621", "230621", either with "intl_" or "opp_" (national sides), "fw_sf_230621" or "rv_sf_230621" (the
 * farewell match), or "<club>|<name>" and "intl_<nation>_<name>" (found by full name).
 * Pure apart from that one load (no three.js).
 */
import type { Likeness } from "./people/likeness";

type File = { colour: string[]; style: string[]; beard: string[]; men: string };
const SKIN: Record<string, string> = { p: "porcelain", f: "fair", l: "light", t: "tan", o: "olive", b: "brown", d: "deep", k: "dark" };
export const NEUTRAL_LOOK: Likeness = { skinTone: "tan", hairColour: "dark-brown", hairStyle: "short", facialHair: "none" };

let byId: Map<string, Likeness> | null = null;
let byName: Map<string, Likeness> | null = null;
let loading: Promise<void> | null = null;
let version = 0;
const waiting = new Set<() => void>();

/** Load the table (once). Tests and anything that can wait: `await realLooksReady()`. */
export function realLooksReady(): Promise<void> {
  loading ??= import("./data/playerLooks.json").then((m) => {
    const f = ((m as { default?: unknown }).default ?? m) as File;
    byId = new Map(); byName = new Map();
    for (const row of f.men.split(";")) {
      const [id, c, name] = row.split(",");
      const look: Likeness = { skinTone: SKIN[c[0]], hairColour: f.colour[parseInt(c[1], 16)], hairStyle: f.style[parseInt(c[2], 16)], facialHair: f.beard[parseInt(c[3], 16)] };
      byId.set(id, look);
      if (name) byName.set(name, look);
    }
    version++;
    waiting.forEach((f2) => f2());
  }).catch((e) => { loading = null; console.warn("player looks", e); });
  return loading;
}
/** Goes up when the table arrives: part of the key of any picture kept of a drawn head. */
export const realLooksVersion = (): number => version;
/** Told once the table is in (never, if it already is). Returns the un-listen. */
export function onRealLooks(cb: () => void): () => void {
  if (byId) return () => {};
  void realLooksReady();
  waiting.add(cb);
  return () => { waiting.delete(cb); };
}

/** A name as the table has it: no accents, no dots, small letters. */
export function lookName(s: string): string {
  const plain = s.replace(/[øØ]/g, "o").replace(/[đĐð]/g, "d").replace(/[łŁ]/g, "l").replace(/ı/g, "i").replace(/æ/gi, "ae").replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "");
  return plain.toLowerCase().replace(/[-.'’]/g, " ").replace(/[^a-z ]/g, "").split(/\s+/).filter(Boolean).join(" ");
}

/** His look, the neutral one for a real man not in the table, or null for an invented one (or not a player at all). */
export function realLookOf(key: string): Likeness | null {
  const id = /^(?:(?:opp_|intl_)*|(?:fw_|rv_)(?=sf_))(?:sf_)?(\d{2,})$/.exec(key)?.[1];
  const name = id ? null : /^[^|]+\|(.+)$/.exec(key)?.[1] ?? /^(?:opp_)?intl_(?!gen_)[^_]+_(.+)$/.exec(key)?.[1];
  if (!id && !name) return null;
  if (!byId) { void realLooksReady(); return id ? NEUTRAL_LOOK : null; }
  if (id) return byId.get(id) ?? NEUTRAL_LOOK;
  return byName!.get(lookName(name!)) ?? null;
}

const HAIR: Record<string, string> = { black: "#17110d", "dark-brown": "#2b1b12", brown: "#5a3a22", "light-brown": "#7a5434", blonde: "#d7b26a", "dyed-blonde": "#e2cf94", ginger: "#9c4a22", "dyed-red": "#a3322a" };
/** The same look in the 2D drawn head's own words (figure3d.ts): a hair colour, and one of its five cuts. */
export function drawnHairOf(l: Likeness): { style: "short" | "curly" | "long" | "buzz" | "quiff"; colour: string } {
  const s = l.hairStyle ?? "short", dark = l.skinTone === "deep" || l.skinTone === "dark";
  const style = /afro|curly|twists/.test(s) ? "curly" : /long|bun/.test(s) ? "long" : /quiff|mohawk/.test(s) ? "quiff" : /bald|buzz|braids/.test(s) || dark ? "buzz" : "short";
  return { style, colour: HAIR[l.hairColour ?? ""] ?? HAIR["dark-brown"] };
}
