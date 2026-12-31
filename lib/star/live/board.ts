/**
 * PRO CAREER: you against your mates. The sums for the table (used by the
 * server and the screen) and the one call that sends your bests and gets the
 * table back. Scores come from the player's own browser, so this is for people
 * who know each other; a public table needs matches checked on the server first.
 */
import { TEAMS } from "./season";

export interface Row { name: string; cups: number; level: number; club: string | null; day: number; me: boolean }
export interface Sent { cups: number; level: number; club: string | null; day: string; dayBest: number }
export type Answer = { rows: Row[] } | { off: "signedOut" | "notReady" | "noAccess" | "offline" };

/** Only sensible numbers get in. */
export function clean(b: unknown, today: string): Sent | null {
  if (!b || typeof b !== "object") return null; const q = b as Record<string, unknown>, int = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;
  if (!int(q.cups, 0, 20000) || !int(q.level, 1, 30) || !int(q.dayBest, 0, 10000) || q.club !== null && !(typeof q.club === "string" && Object.prototype.hasOwnProperty.call(TEAMS, q.club))) return null;
  return { cups: q.cups as number, level: q.level as number, club: q.club as string | null, day: today, dayBest: q.day === today ? q.dayBest as number : 0 };
}
export const byCups = (r: Row[]) => r.filter((x) => x.cups > 0 || x.me).sort((a, b) => b.cups - a.cups || b.level - a.level || a.name.localeCompare(b.name));
export const byDay = (r: Row[]) => r.filter((x) => x.day > 0).sort((a, b) => b.day - a.day || a.name.localeCompare(b.name));
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
/** "2nd of 4. 35 behind Leo." */
export function place(rows: Row[], day = false): string {
  const l = day ? byDay(rows) : byCups(rows), i = l.findIndex((x) => x.me), v = (x: Row) => (day ? x.day : x.cups); if (i < 0 || l.length < 2 || !v(l[i])) return "";
  const o = i ? l[i - 1] : l[1], d = Math.abs(v(o) - v(l[i])); return `${nth(i + 1)} of ${l.length}. ${d ? `${d} ${i ? "behind" : "ahead of"} ${o.name}` : `Level with ${o.name}`}.`;
}
export async function swap(s: Sent): Promise<Answer> {
  try { const r = await fetch("/api/pro-career/board", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(s) }), j = await r.json() as Partial<{ rows: Row[]; off: "signedOut" | "notReady" | "noAccess" }>; return j.rows ? { rows: j.rows } : { off: j.off ?? "offline" }; } catch { return { off: "offline" }; }
}
