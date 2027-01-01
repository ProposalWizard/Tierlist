/** The town's street plan: avenues run towards the sea, streets across. */
import S from "../../../../lib/toss/sets/rooftops.json";
export const STREET_Y = S.street, SEA_Z = -176, AV = 21, ST = 17.5, OFF = -2.25;
/** A lit shop: where its light falls on the pavement, which way (along z), and its colour. */
export interface Shop { x: number; z: number; dir: number; tone: number[] }
export const seeded = (r: number) => (a = 0, b = 1) => a + ((r = (r * 16807) % 2147483647) / 2147483647) * (b - a);
/** One shop is about this wide. The wall's shader uses the same sums. */
export const FRONT = 3.6, open = (unit: number, seed: number) => (unit * 0.618034 + seed * 7) % 1, TONES = [[1, 0.62, 0.3], [1, 0.8, 0.55], [0.5, 0.95, 0.8], [1, 0.4, 0.42]];
