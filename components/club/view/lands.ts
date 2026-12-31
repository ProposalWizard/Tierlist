/** The kinds of land a club can stand on: colours, which trees, and what stands beyond the fence. Summer is the plain look and brings nothing. */
import * as THREE from "three";
import type { ClubState } from "@/lib/club/view-api";
import type { Shared } from "./skin";

type C3 = [number, number, number];
/** model, along the far side (-1 to 1 of what you see), how far out from the edge, turned, size. Side: which far side it stands on */
type Prop = [key: string, side: "l" | "r", along: number, out: number, ry?: number, k?: number];
interface Kind {
  /** dark and light of the mown grass, then of the rough grass (linear light, not hex) */
  lawn: [C3, C3]; wild: [C3, C3];
  /** 0 = trees keep their own green, 1 = they take the colour from `leaf` */
  dye: number; leaf: (R: () => number, c: THREE.Color) => THREE.Color;
  /** other models for the big tree, the slim tree and the bush */
  oak?: string; birch?: string; more?: number;
  snow: number;
  /** the wild land stops just past the fence on the two far sides: 1 beach and sea, 2 quay and harbour, 3 paved streets */
  edge: 0 | 1 | 2 | 3; props: Prop[]; houses: boolean;
  /** big things lying on the bench round the mat: model, far left, far right, front or near right; how far along (0 to 1), how far off the mat, turned, size */
  bench: [key: string, side: "l" | "r" | "f" | "n", along: number, out: number, ry?: number, k?: number][];
  /** little dots in the grass: colour and how many (0 to 1) */
  dots: C3; many: number; tuft: string; fog: string; /** green and blue in the sunlight */ sun: [number, number];
}
const BENCH: Kind["bench"] = [["radio.1", "l", 0.12, 9, 0.9], ["pens.1", "l", 0.72, 7, 1.2], ["watch.1", "l", 0.98, 7, 0.4], ["stereo.1", "r", 0.2, 8, 0.1], ["tea.1", "r", 0.62, 8, 0.5], ["darts.1", "r", 0.98, 9, 0], ["tape.1", "f", 0.1, 6, 0.8], ["car.1", "f", 0.5, 5.5, 0.3], ["pens.1", "f", 0.86, 7, -0.3], ["firstaid.1", "n", 0.75, 8, 1.2], ["bigball.1", "n", 0.3, 7, 0.3], ["duckling.1", "n", 0.02, 6, 0.8]];
const summer: Kind = { bench: BENCH, lawn: [[0.045, 0.2, 0.05], [0.085, 0.29, 0.07]], wild: [[0.2, 0.085, 0.034], [0.3, 0.14, 0.058]], dye: 0, leaf: (R, c) => c.setHSL(0.13 + R() * 0.1, 0.35 + R() * 0.3, 0.72 + R() * 0.16), snow: 0, edge: 0, props: [], houses: false, dots: [1, 1, 1], many: 0, tuft: "", fog: "#2a1a12", sun: [0.86, 0.68] };
const green = (R: () => number, c: THREE.Color) => c.setHSL(0.23 + R() * 0.07, 0.55, 0.42 + R() * 0.12), pale = (R: () => number, c: THREE.Color) => c.setHSL(0.2 + R() * 0.12, 0.25, 0.72 + R() * 0.24);
const desert: Kind = { ...summer, lawn: [[0.42, 0.275, 0.1], [0.62, 0.42, 0.18]], wild: [[0.5, 0.29, 0.115], [0.72, 0.46, 0.21]], dye: 0.8, leaf: (R, c) => c.setHSL(0.16 + R() * 0.05, 0.3, 0.5 + R() * 0.14), oak: "palm.1", birch: "cactus.1", more: 0.7, houses: false, props: [["mesa.1", "l", -0.25, 14, 0.4, 1.1], ["mesa.1", "r", 0.02, 17, 0.2, 1.1], ["mesa.1", "l", 0.62, 20, 0.2, 1.4], ["adobe.1", "l", 0.22, 6], ["adobe.1", "r", 0.4, 6]], tuft: "#ffd06a", fog: "#e6c793", sun: [0.76, 0.46] };
const LANDS: Record<NonNullable<ClubState["land"]>, Kind> = {
  summer, desert, dry: desert,
  spring: { ...summer, lawn: [[0.12, 0.27, 0.03], [0.21, 0.36, 0.055]], wild: [[0.1, 0.22, 0.035], [0.2, 0.31, 0.06]], dye: 0.92, leaf: (R, c) => { const p = R(); return p < 0.5 ? c.setHSL(0.94 + R() * 0.03, 0.75, 0.74 + R() * 0.1) : p < 0.62 ? c.setHSL(0.1, 0.4, 0.92) : c.setHSL(0.22 + R() * 0.05, 0.62, 0.42 + R() * 0.1); }, dots: [0.95, 0.88, 0.5], many: 0.3, fog: "#dfd0b4", sun: [0.78, 0.5] },
  autumn: { ...summer, lawn: [[0.15, 0.17, 0.028], [0.27, 0.225, 0.05]], wild: [[0.17, 0.12, 0.03], [0.36, 0.2, 0.06]], dye: 0.95, leaf: (R, c) => c.setHSL(0.015 + R() * 0.115, 0.85, 0.42 + R() * 0.14), dots: [0.4, 0.085, 0.01], many: 0.5, tuft: "#ffb066", fog: "#dbb487", sun: [0.66, 0.33] },
  winter: { ...summer, lawn: [[0.4, 0.43, 0.4], [0.7, 0.72, 0.74]], wild: [[0.62, 0.65, 0.7], [0.84, 0.86, 0.9]], dye: 0.95, leaf: (R, c) => c.setHSL(0.58, 0.16, 0.74 + R() * 0.14), oak: "pine.1", snow: 1, props: [["snowman.1", "l", 0.35, 4, 0.8, 1.5], ["snowman.1", "r", 0.4, 4, 0.8, 1.5]], tuft: "#dfe6ea", fog: "#cdd3dc", sun: [0.84, 0.66] },
  forest: { ...summer, lawn: [[0.08, 0.19, 0.03], [0.14, 0.27, 0.05]], wild: [[0.035, 0.06, 0.02], [0.09, 0.1, 0.04]], leaf: pale, oak: "pine.1", birch: "pine.1", more: 3, houses: false, props: [["cabin.1", "l", 0.12, 5, 0.2, 1.5], ["cabin.1", "r", 0.08, 5, -0.1, 1.5]], fog: "#a9b59a", sun: [0.76, 0.46] },
  coast: { ...summer, lawn: [[0.15, 0.235, 0.05], [0.29, 0.32, 0.1]], wild: [[0.31, 0.285, 0.12], [0.62, 0.49, 0.27]], dye: 0.55, leaf: green, edge: 1, houses: false, props: [["pier.1", "r", -0.22, 19, 0, 0.8], ["lighthouse.1", "l", 0.02, 10, 0, 1.15], ["huts.1", "l", 0.62, 6], ["huts.1", "r", 0.62, 6], ["huts.1", "l", -0.45, 6], ["boat.1", "l", 0.45, 18, 0.7, 1.3], ["boat.1", "l", -0.15, 24, 2.1, 1.5], ["boat.1", "r", 0.5, 19, 1.1, 1.4], ["boat.1", "r", 0.75, 26, -0.5, 1.3], ["boat.1", "r", -0.4, 20, 0.3, 1.3]], tuft: "#ffe39a", fog: "#cfd8d2", sun: [0.8, 0.54] },
  docks: { ...summer, lawn: [[0.1, 0.2, 0.035], [0.17, 0.28, 0.055]], wild: [[0.055, 0.085, 0.045], [0.12, 0.14, 0.08]], dye: 0.4, leaf: green, edge: 2, houses: false, props: [["crane.1", "r", 0.02, 9.5], ["crane.1", "r", 0.5, 9.5], ["crane.1", "l", 0.35, 9.5], ["ship.1", "r", 0.25, 19], ["ship.1", "l", 0.3, 19], ["boxes.1", "r", 0.3, 5], ["boxes.1", "l", 0.62, 5], ["boxes.1", "l", 0.05, 5], ["boxes.1", "r", 0.75, 5], ["shed.1", "l", -0.4, 6]], fog: "#c3c4bd", sun: [0.76, 0.5] },
  town: { ...summer, lawn: [[0.1, 0.21, 0.03], [0.17, 0.3, 0.05]], wild: [[0.04, 0.075, 0.03], [0.095, 0.12, 0.05]], dye: 0.4, leaf: green, edge: 3, houses: false, props: [["terrace.1", "l", -0.36, 7], ["terrace.1", "l", 0.36, 7], ["terrace.1", "r", -0.36, 7], ["terrace.1", "r", 0.36, 7], ["terrace.1", "l", 0.2, 20], ["terrace.1", "r", 0.2, 20], ["mill.1", "l", 0.62, 21], ["mill.1", "r", 0.68, 21]], fog: "#cdb9a2", sun: [0.7, 0.42] },
  city: { ...summer, lawn: [[0.1, 0.22, 0.035], [0.17, 0.31, 0.055]], wild: [[0.045, 0.08, 0.035], [0.1, 0.13, 0.06]], dye: 0.4, leaf: green, edge: 3, houses: false, props: [["tower4.1", "l", 0.55, 8], ["tower1.1", "l", 0.25, 9], ["tower2.1", "l", -0.02, 9], ["tower3.1", "l", -0.3, 9], ["tower2.1", "l", 0.75, 10], ["tower3.1", "r", 0.28, 9], ["tower4.1", "r", 0.55, 8], ["tower1.1", "r", 0.78, 10], ["tower2.1", "r", 0.02, 9], ["tower4.1", "r", -0.3, 8], ["tower1.1", "l", 0.42, 20], ["tower2.1", "r", 0.42, 20], ["tower3.1", "l", 0.12, 21], ["tower1.1", "r", 0.14, 21]], fog: "#cbbfae", sun: [0.74, 0.46] },
};
export const landOf = (s: ClubState | null): Kind => LANDS[s?.land ?? "summer"] ?? summer;
export const wearLand = (u: Shared, k: Kind) => { [k.lawn[0], k.lawn[1], k.wild[0], k.wild[1], [k.edge, k.many, 0] as C3, k.dots].forEach((c, i) => u.uLand.value[i].set(...c)); u.uDye.value = k.dye; u.uSnow.value = k.snow; };
