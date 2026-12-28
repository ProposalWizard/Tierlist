/**
 * Things from the hub placed inside a page or a script: an example, a video, a whiteboard, another page, a picture.
 * In the text they are ordinary Markdown links with a hub: address, on a line of their own:
 *   [Ronaldo or Messi, 10 questions](hub:swipe/w123)      shown as a card that plays; a Claude reading the page gets "what Claude saw"
 *   ![Team photo](hub:file/f123)                          a picture uploaded into the page
 * So a person, a Claude and the search box all read the same text. Pure.
 */
export const PLACED = ["swipe", "video", "board", "page", "file"] as const;
export type Placed = (typeof PLACED)[number];
export interface Ref { what: Placed; id: string; name: string; picture: boolean }
export const refAddress = (what: Placed, id: string) => `hub:${what}/${id}`;
/** A name as it can stand inside a link: brackets, backticks and backslashes would break the line it is on. */
export const placedName = (name: string) => name.replace(/[[\]\\`\s\u0000-\u001f]+/g, " ").trim() || "Untitled";
export const refLine = (r: { what: Placed; id: string; name: string; picture?: boolean }) => `${r.picture ? "!" : ""}[${placedName(r.name)}](${refAddress(r.what, r.id)})`;
export function readAddress(href: string | null | undefined): { what: Placed; id: string } | null { const m = /^hub:(swipe|video|board|page|file)\/([A-Za-z0-9_-]{4,40})$/.exec(href ?? ""); return m ? { what: m[1] as Placed, id: m[2]! } : null; }
/** A text as it is kept. Empty lines and spaces at its end are nothing anybody wrote: they only make two texts look different that say the same. */
export const tidyEnd = (body: string) => body.trimEnd();
// Here and in saidWords a bracket that never closes is taken to the end of its line in one go, and then left alone. Looked for again from every bracket, a page of 20,000 of them kept a whole profile waiting for 17 seconds.
export function refsIn(body: string): Ref[] { return [...body.matchAll(/(!?)\[([^\]\n]*)(?:\](?:\(hub:(swipe|video|board|page|file)\/([A-Za-z0-9_-]{4,40})\))?)?/g)].flatMap((m) => (m[3] ? [{ picture: m[1] === "!", name: m[2]!, what: m[3] as Placed, id: m[4]! }] : [])); }

/** Parts of a page that nobody says. Their heading says so: where the facts come from, titles to choose from, notes for whoever makes the video. */
const UNSAID = /^(?:facts?|titles?|sources?|thumbnails?|captions?|hashtags?|descriptions?|new sources?|notes)(?:\s*(?:$|[(+&,:/–—-])| and\b| flagged\b)|\b(?:where the facts come from|(?:title|thumbnail|cover) (?:options?|ideas?)|visual rules|what changed|cut from|recording notes|notes for|shot ?list|left out|not (?:spoken|said)|do(?: not|n[’']t) say)\b/i;
/** A page with research and plans in it has the script itself under a heading like "The script". Then only that part is said. */
const SCRIPT = /^(?:(?:the|full|final|spoken) )*(?:script|voice ?over|narration)\b/i;
/** The column of a table that holds what is said. */
const SPOKEN = /^\W*(?:spoken|say|said|voice ?over|voice|vo|narration)\b/i;
/** The time a line starts with: "**0:03-0:09** Kit 1", "[0:12] He turns", "| L02 | 0:04 | Then one touch", "### Cold open (0:00 to 0:35)". */
const TIME = /(?<![\d:.])(\d{1,2}):([0-5]\d)(?![\d:])(?:\.\d+)?(?:\s*(?:-|–|—|to)\s*(\d{1,2}):([0-5]\d)(?![\d:])(?:\.\d+)?)?/;
interface Mark { i: number; from: number; to: number | null; at: number; end: number }

/** The lines that belong to the script itself. */
function scriptLines(body: string): string[] {
  let code = false, off = 0, first = -1; const lines: { text: string; level: number; name: string }[] = [];
  for (const text of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(text)) { code = !code; continue; } if (code) continue;
    const h = /^\s*(#{1,6})(?:\s+(.*))?$/.exec(text), name = (h?.[2] ?? "").replace(/^[^\p{L}]+/u, ""); if (h && first < 0 && SCRIPT.test(name)) first = lines.length;
    lines.push({ text, level: h ? h[1]!.length : 0, name });
  }
  return lines.slice(Math.max(first, 0)).flatMap((l) => { if (l.level && (!off || l.level <= off)) off = UNSAID.test(l.name) ? l.level : 0; return off ? [] : [l.text]; });
}
/** The times of a script whose lines carry them from the start to the end; none when it has no such times. "17:45 at the Bernabéu" is not one. */
function timesOf(lines: readonly string[]): Mark[] {
  const all = lines.flatMap((l, i): Mark[] => {
    const head = /^\s*#{1,6}\s/.test(l), m = TIME.exec(l.slice(0, head ? 200 : 40)); if (!m || (!head && m.index > 16)) return [];
    const from = Number(m[1]) * 60 + Number(m[2]), to = m[3] ? Number(m[3]) * 60 + Number(m[4]) : null; return [{ i, from, to: to != null && to >= from ? to : null, at: m.index, end: m.index + m[0].length }];
  });
  return all.length >= 3 && all[0]!.from < 60 && all.every((m, i) => !i || m.from >= all[i - 1]!.from) && all.at(-1)!.from > all[0]!.from ? all : [];
}
/** One line without its formatting, and without the notes in it. */
const plainLine = (line: string) => line.replace(/^\s*(?:[-*+]|\d{1,9}[.)])(?:\s+\[[ xX]\])?(?=\s|$)/, "").replace(/!?\[([^\]]*)(?:\](?:\((hub:)?[^)]*(\))?)?)?/g, (all, name: string, hub?: string, end?: string) => (!end ? all : hub ? " " : name)).replace(/(?<!\\)\[[^\]]*(\]:?)?/g, (all, end?: string) => (end ? " " : all)).replace(/^\s*\([^)]*\)/, " ")
  .replace(/(?<![\\\p{L}\p{N}])[*_~`]+(?=\S)|(?<=[^\s\\])[*_~`]+(?![\p{L}\p{N}])/gu, "").replace(/\\([!-/:-@[-`{-~]|$)/g, "$1").replace(/\s+/g, " ").trim();
const bare = (cell: string) => cell.replace(/^["“](.*)["”]$/, "$1").trim();
/**
 * What is said, line by line. Where a script marks its spoken lines, those are all of it: a "Spoken" column in a table,
 * lines like "> {H1} He never misses", or Say: "Number one." Everything around them is about the pictures.
 */
function saidLines(lines: readonly string[], times: readonly Mark[]): { i: number; words: string }[] {
  const out: { i: number; words: string; marked: boolean }[] = []; let table = false, col = -1;
  lines.forEach((full, i) => {
    if (/^\s*\|/.test(full)) {
      const cells = full.trim().split(/(?<!\\)\|/).slice(1).map((c) => c.trim()); if (!table) { table = true; col = cells.findIndex((c) => SPOKEN.test(c)); return; }
      const words = col < 0 || /^[\s|:-]+$/.test(full) ? "" : bare(plainLine(cells[col] ?? "")); if (words) out.push({ i, words, marked: true }); return;
    }
    table = false; const key = /^\s*>\s*\{[^{}\s]{1,12}\}(.*)$/.exec(full); if (key) { out.push({ i, words: plainLine(key[1]!), marked: true }); return; }
    if (/^\s*(#{1,6}(\s|$)|>|([-*_]\s*){3,}$)/.test(full)) return;
    const t = times.find((m) => m.i === i), line = t ? full.slice(0, t.at) + full.slice(t.end) : full, say = [...line.matchAll(/(?:^|[.!?;)\]*]\s*)(?:Say|SAY|Voice|VO)\b[^:"“\n]{0,20}:\**\s*["“]([^"”\n]+)["”]/g)].map((m) => m[1]!.trim()).join(" ");
    const words = say ? plainLine(say) : plainLine(line).replace(t ? /^[\s:,–—-]+/ : /^$/, ""); if (words || !full.trim()) out.push({ i, words, marked: !!say });
  });
  return out.filter((x) => x.marked).length >= 3 ? out.filter((x) => x.marked) : out;
}
const inOne = (said: readonly { words: string }[]) => said.map((x) => x.words).join("\n").replace(/\n{3,}/g, "\n\n").trim();
const secondsOf = (words: string) => ((words.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) ?? []).length / 165) * 60;

/**
 * The words of a script that are said out loud, without any formatting. Headings, quotes, tables and placed things are not said,
 * and neither are notes in [brackets], in (brackets) at the start of a line, the times lines start with, or parts like "Sources".
 */
export function saidWords(body: string): string { const lines = scriptLines(body); return inOne(saidLines(lines, timesOf(lines))); }
/**
 * How long a script is. When its lines carry times from the start to the end, those are the answer: whoever wrote them counted the pictures too.
 * Otherwise how long the words take to say, at the pace of a football short (about 165 words a minute).
 */
export function saySeconds(body: string): number {
  const lines = scriptLines(body), times = timesOf(lines), last = times.at(-1), said = saidLines(lines, times);
  return last ? last.to ?? Math.round(last.from + secondsOf(inOne(said.filter((x) => x.i >= last.i)))) : Math.round(secondsOf(inOne(said)));
}
/** That time in words, for after "about": "29 seconds", "1 min 40 s", "7 minutes". It is an estimate, so it gets rounder as it gets longer. */
export function sayTime(s: number): string { if (s < 60) return `${s} second${s === 1 ? "" : "s"}`; const r = s >= 300 ? Math.round(s / 60) * 60 : Math.round(s / 5) * 5, m = Math.floor(r / 60); return r % 60 ? `${m} min ${r % 60} s` : `${m} minute${m === 1 ? "" : "s"}`; }
