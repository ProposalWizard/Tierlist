/** Times and days in the profile's own time zone. Pure. Days are "2026-12-25", clocks are "18:00", moments are milliseconds. */

const fmts = new Map<string, Intl.DateTimeFormat>();
const fmt = (tz: string) => {
  let f = fmts.get(tz);
  if (!f) fmts.set(tz, (f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })));
  return f;
};
function parts(ms: number, tz: string) {
  const o: Record<string, string> = {};
  for (const p of fmt(tz).formatToParts(ms)) o[p.type] = p.value;
  return o as { year: string; month: string; day: string; hour: string; minute: string; second: string };
}
export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().startsWith(s);
export const isClock = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

export const dayOf = (ms: number, tz: string) => { const p = parts(ms, tz); return `${p.year}-${p.month}-${p.day}`; };
export const clockOf = (ms: number, tz: string) => { const p = parts(ms, tz); return `${p.hour}:${p.minute}`; };

/** The moment a day and clock time happen in a time zone. Handles summer time: an hour that does not exist moves on by one. */
export function momentOf(day: string, clock: string, tz: string): number {
  const want = Date.parse(`${day}T${clock}:00Z`);
  let ms = want, last = want;
  for (let i = 0; i < 3; i++) {
    const p = parts(ms, tz);
    const shown = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
    if (shown === want) return ms;
    last = ms; ms += want - shown;
  }
  return Math.max(ms, last);
}
export const addDays = (day: string, n: number) => new Date(Date.parse(day + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
/** 0 is Monday. */
export const weekday = (day: string) => (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7;
export const weekStart = (day: string) => addDays(day, -weekday(day));
export const monthStart = (day: string) => day.slice(0, 8) + "01";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Mon 28 Dec" (with the year only when it is not this year) */
export function niceDay(day: string, today?: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return `${DAYS[weekday(day)]} ${d} ${MONTHS[m - 1]}${today && today.slice(0, 4) !== String(y) && Math.abs(daysBetween(today, day)) > 120 ? ` ${y}` : ""}`;
}
/** "Today", "Tomorrow", "Yesterday" or "Mon 28 Dec" */
export function dayWord(day: string, today: string): string {
  const n = daysBetween(today, day);
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n === -1 ? "Yesterday" : niceDay(day, today);
}
export const niceWhen = (ms: number, tz: string, now = Date.now()) => `${dayWord(dayOf(ms, tz), dayOf(now, tz))}, ${clockOf(ms, tz)}`;
/** The same in the middle of a sentence: "today, 18:00", "Mon 28 Dec, 18:00". */
export const midWhen = (ms: number, tz: string, now = Date.now()) => niceWhen(ms, tz, now).replace(/^(To|Yes)/, (x) => x.toLowerCase());
/** Something that comes soon: "in a moment", "at 18:10", "tomorrow, 00:05". */
export const soonWhen = (ms: number, tz: string, now = Date.now()) => (ms <= now + 45_000 ? "in a moment" : dayOf(ms, tz) === dayOf(now, tz) ? `at ${clockOf(ms, tz)}` : midWhen(ms, tz, now));
export function ago(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24); if (d < 14) return `${d} day${d === 1 ? "" : "s"} ago`;
  const w = Math.round(d / 7); if (w < 9) return `${w} weeks ago`;
  const mo = Math.round(d / 30.4); return mo < 18 ? `${mo} months ago` : `${Math.round(d / 365)} years ago`;
}
/** 0:07, 12:04, 1:02:09. With tenths when asked: 0:07.4 */
export function clip(seconds: number, tenths = false): string {
  const s = Math.max(0, seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = Math.floor(s % 60);
  return (h ? `${h}:${String(m).padStart(2, "0")}` : String(m)) + `:${String(r).padStart(2, "0")}` + (tenths ? `.${Math.floor((s * 10) % 10)}` : "");
}
/** 950, 1.2K, 34K, 1.3M */
export function short(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "–";
  const a = Math.abs(n), f = (x: number, u: string) => `${x >= 100 || Number.isInteger(+x.toFixed(1)) ? Math.round(x) : x.toFixed(1)}${u}`;
  return a < 1000 ? String(Math.round(n)) : a < 999_500 ? f(n / 1000, "K") : f(n / 1_000_000, "M");
}
export const bytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : n < 1024 ** 3 ? `${(n / 1024 ** 2).toFixed(n < 10 * 1024 ** 2 ? 1 : 0)} MB` : `${(n / 1024 ** 3).toFixed(2)} GB`);
