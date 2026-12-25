/** Numbers a person types or pastes: "1.2k", "12,345", "3.4M". And a whole table copied from a sheet or a web page. Pure. */
import { idFromLink } from "./link";
import { likeness } from "./match";

/** "1.2k" is 1200. Nothing typed is null. undefined: not a number. */
export function readCount(s: string): number | null | undefined {
  const t = s.replace(/[\s\u00a0\u202f']/g, "").toLowerCase(); if (!t || t === "-" || t === "–") return null;
  const m = /^(\d{1,3}(?:[,.]\d{3})+|\d+(?:[.,]\d+)?)(k|m|b|thousand|million)?$/.exec(t); if (!m) return undefined;
  // "12,345" and "12.345" are both twelve thousand. With a letter behind it, "1.234k" is not.
  const grouped = !m[2] && /^\d{1,3}(?:[,.]\d{3})+$/.test(m[1]!), n = grouped ? Number(m[1]!.replace(/[,.]/g, "")) : Number(m[1]!.replace(",", ".")), by = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9 }[m[2] ?? ""] ?? 1;
  if (!m[2] && !grouped && /[.,]/.test(m[1]!)) return undefined; const v = Math.round(n * by); return v <= 1e12 ? v : undefined;
}

export const COUNTS = ["views", "likes", "comments", "shares", "saves"] as const;
export type Count = (typeof COUNTS)[number];
export type Counts = Partial<Record<Count, number>>;
export interface Pasted { /** The post it is. null: we can't tell. */ id: string | null; text: string; numbers: Counts }
const HEADS: [Count, RegExp][] = [["views", /^(views?|plays?|video views|reach)$/], ["likes", /^(likes?|reactions?|hearts?)$/], ["comments", /^comments?$/], ["shares", /^(shares?|sends?)$/], ["saves", /^(saves?|saved|favou?rites?|bookmarks?)$/]];
/** Reads a pasted table: one post on each line, with its title or link and its numbers. Without a head line the numbers are views, likes, comments, shares, saves, in that order. */
export function readTable(text: string, posts: { id: string; title: string; link: string | null }[]): Pasted[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 300), split = (l: string) => (l.includes("\t") ? l.split("\t") : l.includes("|") ? l.replace(/^\||\|$/g, "").split("|") : /[;]/.test(l) ? l.split(";") : l.split(/\s{2,}|,\s+(?=\S*\d)/)).map((x) => x.trim().replace(/^"|"$/g, ""));
  const headOf = (cells: string[]) => cells.map((x) => HEADS.find(([, re]) => re.test(x.toLowerCase()))?.[0] ?? null); let heads: (Count | null)[] | null = null; const out: Pasted[] = [], used = new Set<string>();
  for (const l of lines) {
    let cells = split(l); if (!heads && headOf(cells).filter(Boolean).length >= 1 && !cells.some((x) => typeof readCount(x) === "number")) { heads = headOf(cells); continue; } if (cells.every((x) => /^[-:]*$/.test(x))) continue;
    // "The slip 12,400 310 22": the numbers at the end of a plain line.
    if (cells.length === 1) { const m = /^(.*?)((?:\s+[\d.,]+[kmb]?)+)$/i.exec(l); if (m && m[1]) cells = [m[1].trim(), ...m[2]!.trim().split(/\s+/)]; }
    const numbers: Counts = {}, words: string[] = []; let next = 0;
    cells.forEach((x, i) => { const n = /^https?:/i.test(x) ? undefined : readCount(x), named = heads?.[i]; if (n === undefined) { words.push(x); return; } if (n === null) { if (!heads && words.length) next++; return; } if (heads) { if (named) numbers[named] = n; else if (!words.length) words.push(x); return; } if (!words.length && cells.slice(i + 1).some((y) => readCount(y) === undefined)) { words.push(x); return; } const k = COUNTS[next++]; if (k) numbers[k] = n; });
    if (!Object.keys(numbers).length) continue;
    const link = words.find((w) => /^https?:/i.test(w)), ext = link ? idFromLink(link) : null, said = words.filter((w) => w !== link).join(" "), free = posts.filter((p) => !used.has(p.id));
    const byLink = link ? free.find((p) => p.link && (p.link === link || (!!ext && idFromLink(p.link) === ext))) : null, near = said ? free.map((p) => ({ p, s: p.title.toLowerCase().trim() === said.toLowerCase().trim() ? 2 : likeness(said, p.title) })).filter((x) => x.s >= 0.6).sort((a, b) => b.s - a.s) : [];
    const id = byLink?.id ?? (near[0] && (!near[1] || near[0].s - near[1].s > 0.1) ? near[0].p.id : null); if (id) used.add(id); out.push({ id, text: said || link || l, numbers });
  }
  return out;
}
