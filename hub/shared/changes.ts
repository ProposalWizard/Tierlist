/** What changed about a video, in plain words: for its history on the site, and for a message in Slack. */
import { KIND_NAMES, type Kind } from "./lists";
import { niceDay } from "./time";

export interface Facts { title?: string; who?: string | null; planDate?: string | null; planTime?: string | null; kind?: Kind; code?: string; hook?: string | null; series?: string | null; audience?: string | null; /** Put away. */ away?: boolean }
/** Only what is different, before and after. A date always comes with its time. */
export interface Changed { was: Facts; now: Facts }

const and = (l: readonly string[]) => (l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);
export function sayChange({ was, now }: Changed, person: (id: string) => string): { says: string; more: string | null } {
  const all: [string, string][] = [], has = (k: keyof Facts) => k in now;
  if (has("away")) all.push(["where it is", now.away ? "Put it away" : "Brought it back"]);
  if (has("title")) all.push(["the title", `Gave it a new title. It was "${was.title}"`]);
  if (has("who")) all.push(["who does it", now.who ? `Gave it to ${person(now.who)}` : "Took the name off it"]);
  if (has("planDate")) all.push(["the date", now.planDate ? `Planned it for ${niceDay(now.planDate)}${now.planTime ? `, ${now.planTime}` : ""}` : "Took the date off"]);
  if (has("kind")) all.push(["the format", `Made it a ${KIND_NAMES[now.kind!].toLowerCase()}${has("code") ? `. Its number is ${now.code} now, it was ${was.code}` : ""}`]);
  for (const k of ["hook", "series", "audience"] as const) if (has(k)) all.push([`the ${k}`, now[k] ? `Set the ${k} to "${now[k]}"` : `Took the ${k} off`]);
  if (all.length > 1) return { says: `Changed ${and(all.map((x) => x[0]))}`, more: all.map((x) => x[1]).join("\n") };
  // One change says itself. What it was before stands under it.
  const [says, ...more] = (all[0]?.[1] ?? "Changed something").split(". "); return { says: says!, more: more.join(". ") || null };
}
