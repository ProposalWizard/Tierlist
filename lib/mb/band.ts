/**
 * lib/mb/band.ts — the second half of every tune, and who plays it (Mikey, 29 Dec 2026: "longer tunes with a proper middle part and
 * fuller instruments"; "every surface, creature and prize its own noise"). All of it is worked out from our own tunes in sound.ts.
 */
import type { Theme } from "./levels";
/** The middle part: the same rhythm as the first part, walked over new chords, answering it upside down. */
export const MIDDLE = [3, 5, 1, 4];
export function middle(a: string): string[][] {
  const bars = a.split("|").map((b) => b.trim().split(/\s+/)); let last = 4;
  return bars.map((b, i) => { const ch = MIDDLE[i], tones = [ch - 7, ch - 5, ch - 3, ch, ch + 2, ch + 4, ch + 7].filter((n) => n >= 0 && n <= 9); return b.map((n, k) => { if (n === "." || n === "-") return n; const want = 8 - +n * 0.75, on = k % 4 === 0; let best = last, d = 99; for (const c of on ? tones : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) { const q = Math.abs(c - want) * 0.6 + Math.abs(c - last) * 0.8 + (c === last ? 0.9 : 0); if (q < d) { d = q; best = c; } } last = best; return String(best); }); });
}
/** What each place's band has besides the usual: steel pans, sleigh bells, a fairground organ, an anvil, a music box, big drums. */
export type Kit = "pans" | "sleigh" | "organ" | "anvil" | "box" | "drums" | "claps" | "wood";
export const KIT: Partial<Record<string, Kit>> = { meadow: "claps", pond: "wood", tree: "claps", plot: "wood", frost: "sleigh", sands: "pans", reef: "pans", map3: "pans", snow: "sleigh", ice: "sleigh", map4: "sleigh", fair: "organ", tent: "organ", map5: "organ", brass: "anvil", pipes: "anvil", map6: "anvil", cake: "box", truffle: "box", map7: "box", dragon: "drums", keep: "drums", map8: "drums", shed: "drums", hearth: "drums", flue: "drums", boss: "drums", cave: "wood", roots: "wood", dusk: "wood", night: "wood", hut: "claps", title: "claps", map: "wood" };
/** What your feet are on. */
export type Floor = "grass" | "stone" | "sand" | "snow" | "ice" | "wood" | "metal" | "soft";
export const FLOOR: Record<Theme, Floor> = { meadow: "grass", cave: "stone", tree: "wood", dusk: "grass", frost: "ice", night: "grass", pond: "grass", plot: "grass", roots: "stone", shed: "stone", hearth: "stone", flue: "stone", sands: "sand", reef: "sand", snow: "snow", ice: "ice", fair: "wood", tent: "wood", brass: "metal", pipes: "metal", cake: "soft", truffle: "soft", dragon: "stone", keep: "stone" };
/** How each creature takes being jumped on: how high its voice is, where it slides to, and what it is made of. */
export type Voice = [from: number, to: number, wave: OscillatorType, body: "shell" | "wet" | "fluff" | "hard" | "hot"];
export const VOICE: Record<string, Voice> = { dozer: [420, 90, "square", "fluff"], burr: [760, 260, "sawtooth", "hard"], moth: [900, 420, "triangle", "fluff"], drip: [300, 900, "sine", "wet"], toad: [150, 70, "sawtooth", "wet"], pill: [520, 200, "square", "shell"], fin: [380, 820, "sine", "wet"], jelly: [240, 700, "sine", "wet"], mole: [230, 110, "square", "fluff"], wasp: [1100, 300, "sawtooth", "hard"], chick: [980, 1500, "triangle", "fluff"], cinder: [340, 80, "sawtooth", "hot"], spud: [170, 60, "square", "hard"], spark: [1300, 400, "square", "hot"], spider: [640, 180, "square", "hard"], snail: [360, 130, "square", "shell"] };
/** What each prize plays: its own little run. */
export const PRIZE: Record<string, number[]> = { chilli: [60, 63, 67, 70, 75, 79], wing: [67, 71, 74, 78, 83, 86], kite: [64, 67, 71, 74, 79], hopper: [60, 72, 64, 76, 67, 79], sling: [62, 65, 69, 74], pebble: [48, 55, 60, 55, 60, 67] };
