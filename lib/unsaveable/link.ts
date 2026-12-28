/**
 * UNSAVEABLE: the link you send a mate. It carries your nine answers, so it
 * needs no server: they play the same grid, then the two are laid side by side.
 */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const two = (n: number) => B64[(n >> 6) & 63] + B64[n & 63];
const back = (s: string) => B64.indexOf(s[0]) * 64 + B64.indexOf(s[1]);
export interface Dare { daily: boolean; n: number; keys: (string | null)[]; pts: number; from: string }

/** Letters, numbers and spaces only, 12 at most: it is shown to someone else. */
const ODD = new RegExp("[^\\p{L}\\p{N} '.-]", "gu");
export const cleanName = (s: string) => s.normalize("NFC").replace(ODD, "").replace(/\s+/g, " ").trimStart().slice(0, 12);

export function packDare(d: Dare): string {
  return `1${d.daily ? "d" : "p"}${two(d.n)}${two(d.pts)}${d.keys.map((k) => k ?? ".....").join("")}~${encodeURIComponent(cleanName(d.from).trim())}`;
}
export function openDare(s: string | null): Dare | null {
  const m = s?.match(/^1([dp])([\w-]{2})([\w-]{2})([\w.-]{45})~(.*)$/);
  if (!m) return null;
  let from = "";
  try { from = cleanName(decodeURIComponent(m[5])).trim(); } catch { return null; }
  const keys = Array.from({ length: 9 }, (_, i) => { const k = m[4].slice(i * 5, i * 5 + 5); return k.includes(".") ? null : k; });
  return { daily: m[1] === "d", n: Math.max(1, back(m[2])), pts: back(m[3]), keys, from: from || "Your mate" };
}
