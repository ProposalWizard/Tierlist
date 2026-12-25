/**
 * Making words fit: how wide each letter is in the game's heavy font, in
 * hundredths of its size (measured in the browser, 25 Dec 2026).
 */
const W: Record<string, number> = {};
const WIDTHS: [number, string][] = [[13, " "], [19, "'"], [20, "ijl"], [22, "IJ"], [25, "."], [29, "f"], [30, "r"], [32, "t"], [34, "-"], [36, "szL"], [38, "1ac"], [39, "bdegopquvyEF"], [40, "2hnTZ"], [41, "37kxS"], [42, "5P+"], [44, "0689B"], [45, "4RXY"], [46, "AKV"], [47, "CDGOQU"], [48, "HN"], [56, "w"], [58, "M"], [59, "m"], [64, "W"]];
for (const [w, letters] of WIDTHS) for (const c of letters) W[c] = w;
export const wide = (s: string) => Array.from(s.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).reduce((n, c) => n + (W[c] ?? 44), 0);

/** The size (1 = full) for some words in `room` hundredths: on one line if that stays big, else on the two evenest lines. */
export function fit(words: string, room: number): { k: number; two: boolean } {
  const one = Math.min(1, room / wide(words));
  let best = Infinity;
  for (const m of Array.from(words.matchAll(/ |(?<=-)/g))) { const i = m.index!; if (i > 0 && i < words.length) best = Math.min(best, Math.max(wide(words.slice(0, i)), wide(words.slice(i).trimStart()))); }
  const two = Math.min(0.84, room / best);
  return one >= 0.84 || one >= two ? { k: one, two: false } : { k: two, two: true };
}
