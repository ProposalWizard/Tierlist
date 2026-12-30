/**
 * WHO THE NEW WOMEN ARE (28 Dec 2026, RUL-3D-034): for each head, the stages of life, families and hair it suits, how much grey it takes, and how
 * often the style is done again (its hair grows week by week until then: womenHair.ts). Pure. The heads: tools/heads3d/women_looks.py.
 * One person, one look: women.ts `womanLook` picks from here by her id alone (RUL-3D-030). Tests: tests/star/women.mts.
 */
import type { HairTexture } from "../style3d/toon/hairStyles";
import type { Heritage } from "./presets";
import type { NewWomanBody } from "./women";

export interface WomanWho {
  label: string;
  /** The stages of life it is for: 0 a girl of 13 to 19, 1 grown, 2 from 58 on. */
  stages: readonly number[];
  heritages: readonly Heritage[];
  textures: readonly HairTexture[];
  /** The most grey it takes (0 … 1), and the least it always has (an older face with hair cut for grey). */
  grey: number;
  /** Weeks between one day in the chair and the next (braids taken out and done again, a trim). */
  redo: number;
  /** How big the drawn eye is on this face. */
  eye: number;
}
const C: readonly HairTexture[] = ["coily"], CC: readonly HairTexture[] = ["curly", "coily"], S: readonly HairTexture[] = ["straight", "wavy"], W: readonly HairTexture[] = ["wavy", "curly"];
export const WOMAN_WHO: Record<NewWomanBody, WomanWho> = {
  w4: { label: "Box braids", stages: [0, 1], heritages: ["black"], textures: C, grey: 0.1, redo: 10, eye: 1 },
  w5: { label: "Long and straight", stages: [0, 1], heritages: ["eastAsian"], textures: S, grey: 0.1, redo: 22, eye: 1 },
  w6: { label: "Afro puff", stages: [0, 1], heritages: ["black", "mixed"], textures: C, grey: 0.1, redo: 14, eye: 1 },
  w7: { label: "High ponytail", stages: [0, 1], heritages: ["white", "latin"], textures: S, grey: 0.15, redo: 20, eye: 1 },
  w8: { label: "Curls to the shoulder", stages: [0, 1], heritages: ["mixed", "latin", "mena", "black"], textures: CC, grey: 0.2, redo: 18, eye: 1 },
  w9: { label: "Two plaits", stages: [0], heritages: ["latin", "white", "mena", "southAsian"], textures: S, grey: 0, redo: 16, eye: 1 },
  w10: { label: "Cornrows into a bun", stages: [1, 2], heritages: ["black", "mixed"], textures: C, grey: 0.35, redo: 6, eye: 1 },
  w11: { label: "Wavy bob", stages: [1], heritages: ["latin", "mena", "white"], textures: W, grey: 0.4, redo: 12, eye: 1 },
  w12: { label: "Short and grey", stages: [2], heritages: ["white", "latin", "mena"], textures: ["straight", "wavy", "curly"], grey: 1, redo: 7, eye: 1 },
  w13: { label: "Bob, going grey", stages: [2], heritages: ["white", "eastAsian", "southAsian", "mena", "latin"], textures: S, grey: 1, redo: 10, eye: 1 },
  w14: { label: "Low bun", stages: [1, 2], heritages: ["southAsian", "mena", "latin"], textures: S, grey: 0.7, redo: 22, eye: 1 },
  w15: { label: "Pixie cut", stages: [1, 2], heritages: ["mena", "white", "eastAsian", "southAsian"], textures: ["straight", "wavy", "curly"], grey: 0.7, redo: 7, eye: 1 },
  w16: { label: "Shoulder locs", stages: [1, 2], heritages: ["black", "mixed"], textures: C, grey: 0.4, redo: 20, eye: 1 },
  w17: { label: "Short natural hair", stages: [1, 2], heritages: ["black", "mixed"], textures: C, grey: 1, redo: 9, eye: 1 },
};
