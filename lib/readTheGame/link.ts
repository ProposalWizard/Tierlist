/** READ THE GAME: the link you send a mate. It carries your five marks, so it needs no server: he takes the same test. 2 = the mixed tests; a link from the first version asked other questions, so it just opens the game. */
import { cleanName } from "../unsaveable/link";
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", two = (n: number) => B64[(n >> 6) & 63] + B64[n & 63], back = (s: string) => B64.indexOf(s[0]) * 64 + B64.indexOf(s[1]);
export { cleanName };
export interface Dare { daily: boolean; n: number; pts: number[]; from: string }
export const packDare = (d: Dare) => `2${d.daily ? "d" : "p"}${two(d.n)}${d.pts.map(two).join("")}~${encodeURIComponent(cleanName(d.from).trim())}`;
export function openDare(s: string | null): Dare | null {
  const m = s?.match(/^2([dp])([\w-]{2})([\w-]{10})~(.*)$/); if (!m) return null;
  const pts = [0, 1, 2, 3, 4].map((i) => back(m[3].slice(i * 2, i * 2 + 2))); if (pts.some((p) => p > 100)) return null;
  try { return { daily: m[1] === "d", n: Math.max(1, back(m[2])), pts, from: cleanName(decodeURIComponent(m[4])).trim() || "Your mate" }; } catch { return null; }
}
