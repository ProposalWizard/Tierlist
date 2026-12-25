/** Which files the library shows. The same rules as "library.list" on the server, so a short list can be filtered here at once. */
import type { ResultOf } from "../../lib/hub";

export type LibraryFile = ResultOf<"library.list">[number];
/** Everything is text, "" is "any". `each`: "1" shows every version, not only the newest. */
export const START = { q: "", kind: "", who: "", state: "", from: "", to: "", each: "" };
export type Wanted = typeof START;

export const fitsFile = (r: LibraryFile, w: Wanted, dayOf: (ms: number) => string): boolean => {
  if (w.kind && r.video.kind !== w.kind) return false; if (w.who && r.by !== w.who) return false;
  if (w.state === "yes" && !r.approved) return false; if (w.state === "wait" && (r.approved || !r.video.isLatest)) return false; if (!w.each && !r.video.isLatest && w.state !== "yes") return false;
  if (w.from || w.to) { const d = dayOf(r.at); if ((w.from && d < w.from) || (w.to && d > w.to)) return false; }
  const q = w.q.trim().toLowerCase(); return !q || [r.video.title, r.video.code, r.note ?? ""].some((x) => x.toLowerCase().includes(q));
};
/** The same wish, for the server. */
export const asked = (w: Wanted) => ({ ...(w.q.trim() ? { q: w.q.trim() } : {}), ...(w.kind ? { kind: w.kind as "short" } : {}), ...(w.who ? { by: w.who } : {}), ...(w.state === "yes" ? { approved: true } : w.state === "wait" ? { waiting: true } : {}), ...(!w.each && !w.state ? { newest: true } : {}), ...(w.from ? { from: w.from } : {}), ...(w.to ? { to: w.to } : {}) });
/** Approved, waiting for somebody, or an older one that no longer matters. */
export const stateOf = (r: LibraryFile): "yes" | "wait" | "old" => (r.approved ? "yes" : r.video.isLatest ? "wait" : "old");
