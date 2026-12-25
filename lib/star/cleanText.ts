/**
 * HALF AN EMOJI STOPS A WHOLE SAVE (25 Dec 2026).
 *
 * An emoji is two halves in a JavaScript text. Cutting by position
 * (`"a🔥".slice(0, 2)`) can keep one half, and the database then refuses the
 * WHOLE save ("Empty or invalid json"). It refuses a zero character too.
 *
 * Two tools: `cutText` cuts by whole characters, and `cleanSave` removes what
 * the database would refuse from every text and key, changing nothing else.
 * Every upload goes through cleanSave (lib/star/saveBodyServer.ts).
 */

/** The first `n` whole characters of a text: never half an emoji. */
export function cutText(s: string, n: number): string {
  return Array.from(s).slice(0, n).join("");
}

// A whole emoji (both halves) is matched first and kept; a lone half or a zero goes.
const PAIR_OR_BAD = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF\u0000]/g;

export function cleanText(s: string): string {
  return s.replace(PAIR_OR_BAD, (m) => (m.length === 2 ? m : ""));
}

/** The same value with every text and key cleaned. Untouched parts are returned as they are. */
export function cleanSave<T>(value: T): T {
  if (typeof value === "string") return cleanText(value) as T;
  if (Array.isArray(value)) {
    let out: unknown[] | null = null;
    value.forEach((item, i) => {
      const clean = cleanSave(item);
      if (clean !== item) (out ??= value.slice())[i] = clean;
    });
    return (out ?? value) as T;
  }
  if (value && typeof value === "object") {
    let changed = false;
    const entries = Object.entries(value).map(([key, item]) => {
      const k = cleanText(key), v = cleanSave(item);
      if (k !== key || v !== item) changed = true;
      return [k, v] as const;
    });
    return (changed ? Object.fromEntries(entries) : value) as T;
  }
  return value;
}
