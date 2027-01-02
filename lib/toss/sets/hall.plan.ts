/**
 * Above the clouds: where the doors to the worlds stand. Four pieces of rock in the evening sun, each with a stone
 * doorway on it. The picture and the rules are both built from these numbers, so there is no model file.
 */
export interface Door { id: string; /** the middle of its step */ at: [number, number, number]; yaw: number; w: number; /** how high the straight part is: the arch goes on top */ h: number; /** a world you can go to; the others are still being made */ open?: true }
/** World 1 is right in front of you; the others stand further up and further off. */
export const DOORS: Door[] = [
  { id: "w1", at: [0, 0.3, -6.4], yaw: 0, w: 3.3, h: 3.2, open: true },
  { id: "w2", at: [-6.2, 5.6, -19], yaw: 14, w: 4, h: 3.6 },
  { id: "w3", at: [6.8, 10.6, -25], yaw: -13, w: 4.2, h: 3.8 },
  { id: "w4", at: [-3.2, 17.0, -31], yaw: 5, w: 4.4, h: 4 },
];
export const STONE = { side: 0.62, deep: 0.95, step: 0.3 } as const;
/** The rocks: middle of the flat top, how far it goes, how deep it hangs. The first is the one you stand on. */
export interface Isle { at: [number, number, number]; r: number; deep: number; seed: number; grass: number }
export const ISLES: Isle[] = [
  { at: [0, 0, -0.6], r: 9.2, deep: 13, seed: 3, grass: 1 },
  ...DOORS.slice(1).map((d, i) => ({ at: [d.at[0], d.at[1] - STONE.step, d.at[2] + 0.3] as [number, number, number], r: [4.8, 5.1, 5.4][i], deep: [7.5, 8.5, 9][i], seed: 11 + i * 7, grass: 0.5 })),
];
const wave = (a: number, s: number) => 0.055 * Math.sin(a * 3 + s) + 0.045 * Math.sin(a * 5 - s * 1.7) + 0.028 * Math.sin(a * 9 + s * 2.3) + 0.016 * Math.sin(a * 17 - s);
/** How far the top of a rock goes this way round. */
export const rim = (i: Isle, a: number) => i.r * (1 + wave(a, i.seed));
export const onTop = (i: Isle, x: number, z: number) => { const dx = x - i.at[0], dz = z - i.at[2]; return Math.hypot(dx, dz) < rim(i, Math.atan2(dz, dx)); };
