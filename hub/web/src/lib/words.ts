/** Small word helpers for screens. */
export const cutText = (s: string, n: number) => { if (s.length <= n) return s; const c = s.slice(0, n), at = c.lastIndexOf(" "); return `${c.slice(0, at > n * 0.5 ? at : n).trimEnd()}…`; };
/** Made once: asking for it for every number is slow on a page with hundreds of them. */
const THOUSANDS = new Intl.NumberFormat("en-GB");
/** "1 note", "3 notes" */
export const many = (n: number, one: string, more = `${one}s`) => `${THOUSANDS.format(n)} ${n === 1 ? one : more}`;
/** 950, 1.2K, 14K, 3.4M: short numbers for tight places. */
export const short = (n: number | null | undefined) => (n == null ? "–" : n < 1000 ? String(Math.round(n)) : n < 1e4 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace(".0", "")}K` : n < 1e6 ? `${Math.floor(n / 1000)}K` : `${(Math.floor(n / 1e5) / 10).toFixed(1).replace(".0", "")}M`);
export const full = (n: number | null | undefined) => (n == null ? "–" : THOUSANDS.format(Math.round(n)));
export const bytes = (n: number | null | undefined) => (n == null ? "" : n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
