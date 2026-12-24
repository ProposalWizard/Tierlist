/**
 * lib/publish/code.ts — PURE. The Knowitball video code (Harry, 10 Dec 2026): one name per video that every app's
 * numbers can be joined and filtered by. Built like Untamed's ad names in Zocialgen (tagged parts), with Zocialgen's
 * lessons: the number goes first, nobody types it, a forgiving reader and a strict check.
 *
 *   KIB-001 | 261210 | f:SH | a:CAS | t:TW | h:NUM | s:SALAH | v:AI | x:B
 *   └number┘ └made─┘  format audience type  hook   subject  voice  test version
 *
 * In a file name the same code is  KIB-001_261210_f-SH_a-CAS_t-TW_h-NUM_s-SALAH_v-AI_x-B  (no spaces or bars).
 * Anything after " // " is a free note and is never read (people will add "final v2": it must not break the code).
 * The allowed values are lib/publish/codeLists.ts. Tested in tests/star/videoCode.mts.
 */
import { CODE_LISTS, LIST_NAMES, type ListTag } from "./codeLists";
import type { Space } from "./types";

/** Each group of accounts has its own numbers. A new group (phase C of the plan) adds a line. */
export const GROUP_OF_SPACE: Record<Space, string> = { kib: "KIB", football: "MKF", content: "MKC" };

export interface VideoCode {
  group: string;
  /** The video's number in its group: 1, 2, 3 … shown as 001. */
  n: number;
  /** The day it was made, YYMMDD. */
  date: string;
  f: string; a: string; t: string; h: string;
  /** Who or what it is about: a player or club, capitals and digits only (SALAH, ARSENAL). */
  s?: string;
  v?: string;
  /** A test version: A, B, C … */
  x?: string;
}

const REQUIRED: ListTag[] = ["f", "a", "t", "h"];
const pad = (n: number) => String(n).padStart(3, "0");
/** Capitals and digits only, at most 16: "Mo Salah" → "MOSALAH". */
export const cleanSubject = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);

/** The made-on part for a date, in UK time (YYMMDD). */
export function dateStamp(d: Date): string {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "2-digit", month: "2-digit", day: "2-digit" }).formatToParts(d);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}`;
}

function parts(c: VideoCode): [string, string][] {
  const out: [string, string][] = [["f", c.f], ["a", c.a], ["t", c.t], ["h", c.h]];
  if (c.s) out.push(["s", cleanSubject(c.s)]);
  if (c.v) out.push(["v", c.v]);
  if (c.x) out.push(["x", c.x.toUpperCase()]);
  return out;
}

/** The code as people see it: KIB-001 | 261210 | f:SH | … */
export function formatCode(c: VideoCode): string {
  return [`${c.group}-${pad(c.n)}`, c.date, ...parts(c).map(([k, v]) => `${k}:${v.toUpperCase()}`)].join(" | ");
}

/** The code as a file name part: KIB-001_261210_f-SH_… */
export function fileCode(c: VideoCode): string {
  return [`${c.group}-${pad(c.n)}`, c.date, ...parts(c).map(([k, v]) => `${k}-${v.toUpperCase()}`)].join("_");
}

/** Just the number part: KIB-001. Every app's post of this video is joined on this plus the format. */
export const codeKey = (c: Pick<VideoCode, "group" | "n">): string => `${c.group}-${pad(c.n)}`;

/**
 * Read a code out of any text: the code itself, a file name, or a caption that holds one. Forgiving: any case, the
 * tagged parts in any order, bars, spaces or underscores between them, ":" or "-" after the tag. Returns null when
 * there is no number to hold on to. Unknown or missing parts are left out here and reported by checkCode.
 */
export function parseCode(text: string): Partial<VideoCode> & { group: string; n: number } | null {
  const body = text.split(/\s\/\/\s/)[0];
  const key = body.match(/(?<![A-Za-z0-9])([A-Za-z]{2,5})-(\d{3,})(?!\d)/);
  if (!key) return null;
  const out: Partial<VideoCode> & { group: string; n: number } = { group: key[1].toUpperCase(), n: Number(key[2]) };
  const rest = body.slice((key.index ?? 0) + key[0].length);
  const date = rest.match(/(?:^|[\s|_])(\d{6})(?=$|[\s|_.])/);
  if (date) out.date = date[1];
  for (const m of Array.from(rest.matchAll(/(?:^|[\s|_])([fathsvx])[:-]([A-Za-z0-9]+)/gi))) {
    const tag = m[1].toLowerCase() as keyof VideoCode;
    if (out[tag] === undefined) (out as Record<string, unknown>)[tag] = m[2].toUpperCase();
  }
  return out;
}

/** Everything wrong with a code, in plain words. Empty = a good code. */
export function checkCode(c: Partial<VideoCode> | null): string[] {
  if (!c) return ["No code: it needs a number like KIB-001."];
  const bad: string[] = [];
  if (!c.group || !/^[A-Z]{2,5}$/.test(c.group)) bad.push("The group (KIB) is missing or wrong.");
  if (!c.n || !Number.isInteger(c.n) || c.n < 1) bad.push("The number is missing (it starts at 001).");
  if (!c.date || !/^\d{6}$/.test(c.date) || Number(c.date.slice(2, 4)) < 1 || Number(c.date.slice(2, 4)) > 12 || Number(c.date.slice(4, 6)) < 1 || Number(c.date.slice(4, 6)) > 31) bad.push("The date (YYMMDD) is missing or wrong.");
  for (const tag of REQUIRED) {
    const v = c[tag];
    if (!v) bad.push(`${LIST_NAMES[tag]} (${tag}:) is missing.`);
    else if (!CODE_LISTS[tag].some((x) => x.short === v)) bad.push(`${LIST_NAMES[tag]} "${v}" is not on the list.`);
  }
  if (c.v && !CODE_LISTS.v.some((x) => x.short === c.v)) bad.push(`Voice "${c.v}" is not on the list.`);
  if (c.s !== undefined && c.s !== cleanSubject(c.s)) bad.push("Subject must be capitals and digits only (SALAH).");
  if (c.x !== undefined && !/^[A-Z]$/.test(c.x)) bad.push("A test version is one letter (x:B).");
  return bad;
}

/** The next free number in a group, from the codes already used (any text that holds a code counts). */
export function nextNumber(used: string[], group: string): number {
  let max = 0;
  for (const t of used) { const c = parseCode(t); if (c && c.group === group && c.n > max) max = c.n; }
  return max + 1;
}

/** Read it out in plain words: "KIB-001: a Short for casual fans, Statistical twin, opens on a number, about SALAH". */
export function describeCode(c: Partial<VideoCode> & { group: string; n: number }): string {
  const name = (tag: ListTag, v?: string) => CODE_LISTS[tag].find((x) => x.short === v)?.name;
  const bits = [
    name("f", c.f) && `${name("f", c.f)}`,
    name("a", c.a) && `for ${name("a", c.a)!.toLowerCase()}`,
    name("t", c.t),
    name("h", c.h) && `opens on ${name("h", c.h)!.toLowerCase()}`,
    c.s && `about ${c.s}`,
    name("v", c.v)?.toLowerCase(),
    c.x && `version ${c.x}`,
  ].filter(Boolean);
  return `${codeKey(c)}: ${bits.join(", ")}`;
}
