/**
 * THE COMMENTATOR REMEMBERS LAST WEEK (card M14, Dec 2026).
 *
 * About 7 of a match's 25 lines used to be lines from the match before. The
 * lines of your last few matches are kept on this phone (short codes, not the
 * words, about 1 KB; never in the save), and a line that was read out lately is
 * only used again when nothing fresher is left (commentaryExtra.ts pickFresh).
 */
import { lineCode } from "./commentaryExtra";

const KEY = "star-commentary-recent";
export const MATCHES_REMEMBERED = 3;

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };
const store = (): Store | null => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };

function read(): string[][] {
  try {
    const v = JSON.parse(store()?.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((m): m is string[] => Array.isArray(m)) : [];
  } catch { return []; }
}

/** The codes of the lines used in your last matches, oldest first. */
export const recentMatchLines = (): string[] => read().flat();

/** A match is over: remember its lines, forget the oldest match. */
export function rememberMatchLines(used: string[] | undefined): void {
  if (!used?.length) return;
  try { store()?.setItem(KEY, JSON.stringify([...read(), Array.from(new Set(used.map(lineCode)))].slice(-MATCHES_REMEMBERED))); }
  catch { /* storage full or private: next match just may repeat a line */ }
}
