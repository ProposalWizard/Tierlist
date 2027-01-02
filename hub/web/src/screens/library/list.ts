/** Which files the library shows. The same rules as "library.list" on the server, so a short list can be filtered here at once. */
import { upOf } from "../../../../shared/stand";
import type { ResultOf } from "../../lib/hub";

export type LibraryFile = ResultOf<"library.list">[number];
/** Everything is text, "" is "any". `state`: "" the newest version of each video, "wait" of those the ones nobody approved, "yes" approved ones, "all" every version. `gone`: "up" booked or out, "not" neither. */
export const START = { q: "", kind: "", who: "", state: "", gone: "", from: "", to: "" };
export type Wanted = typeof START;

export const fitsFile = (r: LibraryFile, w: Wanted, dayOf: (ms: number) => string): boolean => {
  if (w.kind && r.video.kind !== w.kind) return false; if (w.who && r.by !== w.who) return false;
  if (w.state === "yes" ? !r.approved : w.state === "wait" ? r.approved || !r.video.isLatest : w.state !== "all" && !r.video.isLatest) return false;
  if (w.gone && (w.gone === "up") !== !!upOf(r.video)) return false;
  if (w.from || w.to) { const d = dayOf(r.at); if ((w.from && d < w.from) || (w.to && d > w.to)) return false; }
  const q = w.q.trim().toLowerCase(); return !q || [r.video.title, r.video.code, r.note ?? ""].some((x) => x.toLowerCase().includes(q));
};
/** The same wish, for the server. */
export const asked = (w: Wanted) => ({ ...(w.q.trim() ? { q: w.q.trim() } : {}), ...(w.kind ? { kind: w.kind as "short" } : {}), ...(w.who ? { by: w.who } : {}), ...(w.state === "yes" ? { approved: true } : w.state === "wait" ? { waiting: true } : w.state === "all" ? {} : { newest: true }), ...(w.gone ? { up: w.gone === "up" } : {}), ...(w.from ? { from: w.from } : {}), ...(w.to ? { to: w.to } : {}) });

/* ------------------------------------------------ where the cards go */
export interface Place { row: number; x: number; w: number }
export interface Laid { places: Place[]; /** The top of every row, the height of its pictures, and of the words below them. */ tops: number[]; pics: number[]; unders: number[]; /** All of it. */ high: number }
/**
 * Only the cards near the screen are drawn, so every place has to be known beforehand. Pictures in a row are equally high. A wide one takes
 * two places, and a hole at the end of a row gets the next narrow one. `under`: the words below a picture, the same for all or for each card (which one, how wide it is); a row takes its highest. `gap`: beside and between the rows.
 */
export function layOut(wide: readonly boolean[], width: number, o: { least: number; under: number | ((i: number, w: number) => number); gap: [number, number] }): Laid {
  const [side, between] = o.gap, n = Math.max(2, Math.floor((width + side) / (o.least + side))), one = (width - side * (n - 1)) / n, out: Laid = { places: new Array<Place>(wide.length), tops: [], pics: [], unders: [], high: 0 }, had = new Uint8Array(wide.length);
  for (let i = 0; i < wide.length; i++) {
    if (had[i]) continue; const row = out.tops.length; let at = 0, broad = false, under = 0;
    for (let k = i; k < wide.length && at < n && k < i + 30; k++) { const w = wide[k] ? 2 : 1; if (had[k] || at + w > n) continue; had[k] = 1; broad ||= w === 2; const long = one * w + side * (w - 1); out.places[k] = { row, x: at * (one + side), w: long }; under = Math.max(under, typeof o.under === "number" ? o.under : o.under(k, long)); at += w; }
    // Two next to each other on a phone: a wide one has the whole width, in its own shape.
    const pic = n === 2 && broad ? (width * 9) / 16 : one * 1.25; out.tops.push(out.high); out.pics.push(pic); out.unders.push(under); out.high += pic + under + between;
  }
  if (out.tops.length) out.high -= between; return out;
}
/** How many lines a text takes, at most `most`. Rather one too many: a word that has no room is worse than a little air. `each`: how wide a letter is, 9 for a title and 7.2 for the small words. */
export const linesOf = (text: string, w: number, each = 9, most = 2): number => Math.max(1, Math.min(most, Math.ceil((text.length * each) / Math.max(1, w))));
/** The rows that touch the part between `a` and `b`: the first one and the last one. */
export function rowsIn(l: Laid, a: number, b: number): [number, number] {
  const under = (y: number) => { let lo = 0, hi = l.tops.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l.tops[m]! <= y) lo = m + 1; else hi = m; } return Math.max(0, lo - 1); }; return [under(a), under(b)];
}
