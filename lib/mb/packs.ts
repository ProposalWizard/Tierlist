/**
 * lib/mb/packs.ts — the looks you can choose in Settings (Leo, 27 Dec 2026: "add a bunch of new texture packs u can choose from.
 * keep current look default tho"). "garden" is the sculpted look. All the others are drawn in square pixels by pixel.ts from ONE set
 * of drawings of our own; a pack only says what happens to the colours. A new pack is one entry here and one picture in
 * public/mb/packs (node tools/mb/packshots.mjs).
 */
export type PackId = "garden" | "arcade" | "chunky" | "pocket" | "neon" | "candy" | "ink";
export interface Pack { id: PackId; name: string; line: string; /** how the map, the story and the gate are coloured: glass.ts Crunch */ mode: number; /** the line round everything */ edge: string; /** no shading and a dark sky */ flat?: boolean; /** outlines in the thing's own bright colour */ glow?: boolean; paint: (r: number, g: number, b: number) => [number, number, number] }
type C3 = [number, number, number];
const near = (list: C3[]) => (r: number, g: number, b: number): C3 => { let best = list[0], d = 1e9; for (const c of list) { const m = (r + c[0]) / 2, k = (2 + m / 256) * (r - c[0]) ** 2 + 4 * (g - c[1]) ** 2 + (2 + (255 - m) / 256) * (b - c[2]) ** 2; if (k < d) { d = k; best = c; } } return best; };
const hex = (s: string): C3[] => s.split(" ").map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const lum = (r: number, g: number, b: number) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
const steps = (list: C3[], cuts: number[]) => (r: number, g: number, b: number): C3 => { const l = lum(r, g, b); let i = 0; while (i < cuts.length && l > cuts[i]) i++; return list[i]; };
const POCKET = hex("24303f 4f6d6a 93ad7c e3e6b4"), INK = hex("2b2438 6d6478 b9aea6 f4ecd9");
export const PACKS: Pack[] = [
  { id: "garden", name: "Garden", line: "The sculpted look the game starts with", mode: 0, edge: "", paint: (r, g, b) => [r, g, b] },
  { id: "arcade", name: "Arcade", line: "Bright, sharp little pixels", mode: 1, edge: "#2a1838", paint: (r, g, b) => [r, g, b] },
  { id: "chunky", name: "First Machine", line: "A handful of colours and a dark sky", mode: 2, edge: "#0c0a18", flat: true, paint: near(hex("0c0a18 2c2148 5a3a8c 8f5fd0 c9a4f0 1c4f5c 2f8f86 7ad6b4 1f6b34 4fb03c b6e05a 6b3020 a85a2c e0954a f6d08a a02848 e0526a f79aa8 f2c230 fdf3d2 2a4fb0 5a9af0 b4e0fa 7a7488")) },
  { id: "pocket", name: "Pocket", line: "Four shades, like an old handheld", mode: 3, edge: "#24303f", paint: steps(POCKET, [0.27, 0.5, 0.74]) },
  { id: "neon", name: "Neon Night", line: "Glowing outlines in the dark", mode: 4, edge: "", glow: true, paint: (r, g, b) => { const l = lum(r, g, b), k = 0.3 + l * 0.42; return [r * k + 8, g * k + 4, b * k + 26]; } },
  { id: "candy", name: "Candy", line: "Soft and sugary", mode: 5, edge: "#8a5a94", paint: (r, g, b) => { const q = (v: number, t: number) => v * 0.56 + t * 0.44; return [q(r, 255), q(g, 226), q(b, 246)]; } },
  { id: "ink", name: "Ink and Paper", line: "Drawn in pen, with one red crayon", mode: 6, edge: "#2b2438", paint: (r, g, b) => (r > 170 && r > g * 1.55 && r > b * 1.35 ? [214, 68, 62] : steps(INK, [0.22, 0.44, 0.68])(r, g, b)) },
];
export const packOf = (id: unknown): Pack => PACKS.find((p) => p.id === id) ?? PACKS[0];
