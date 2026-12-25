/** Which files the library shows. The same rules as "library.list" on the server, so a short list can be filtered here at once. */
import type { ResultOf } from "../../lib/hub";

export type LibraryFile = ResultOf<"library.list">[number];
/** Everything is text, "" is "any". `state`: "" the newest version of each video, "wait" of those the ones nobody approved, "yes" approved ones, "all" every version. */
export const START = { q: "", kind: "", who: "", state: "", from: "", to: "" };
export type Wanted = typeof START;

export const fitsFile = (r: LibraryFile, w: Wanted, dayOf: (ms: number) => string): boolean => {
  if (w.kind && r.video.kind !== w.kind) return false; if (w.who && r.by !== w.who) return false;
  if (w.state === "yes" ? !r.approved : w.state === "wait" ? r.approved || !r.video.isLatest : w.state !== "all" && !r.video.isLatest) return false;
  if (w.from || w.to) { const d = dayOf(r.at); if ((w.from && d < w.from) || (w.to && d > w.to)) return false; }
  const q = w.q.trim().toLowerCase(); return !q || [r.video.title, r.video.code, r.note ?? ""].some((x) => x.toLowerCase().includes(q));
};
/** The same wish, for the server. */
export const asked = (w: Wanted) => ({ ...(w.q.trim() ? { q: w.q.trim() } : {}), ...(w.kind ? { kind: w.kind as "short" } : {}), ...(w.who ? { by: w.who } : {}), ...(w.state === "yes" ? { approved: true } : w.state === "wait" ? { waiting: true } : w.state === "all" ? {} : { newest: true }), ...(w.from ? { from: w.from } : {}), ...(w.to ? { to: w.to } : {}) });
