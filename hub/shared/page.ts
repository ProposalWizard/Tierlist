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

/**
 * The words of a script that are said out loud, without any formatting. Headings, quotes, tables and placed things are not said,
 * and neither are notes in [brackets], or in (brackets) at the start of a line.
 */
export function saidWords(body: string): string {
  let code = false; const out: string[] = [];
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) { code = !code; continue; }
    if (code || /^\s*(#{1,6}(\s|$)|>|\||([-*_]\s*){3,}$)/.test(line)) continue;
    const said = line.replace(/^\s*(?:[-*+]|\d{1,9}[.)])(?:\s+\[[ xX]\])?(?=\s|$)/, "").replace(/!?\[([^\]]*)(?:\](?:\((hub:)?[^)]*(\))?)?)?/g, (all, name: string, hub?: string, end?: string) => (!end ? all : hub ? " " : name)).replace(/(?<!\\)\[[^\]]*(\]:?)?/g, (all, end?: string) => (end ? " " : all)).replace(/^\s*\([^)]*\)/, " ")
      .replace(/(?<![\\\p{L}\p{N}])[*_~`]+(?=\S)|(?<=[^\s\\])[*_~`]+(?![\p{L}\p{N}])/gu, "").replace(/\\([!-/:-@[-`{-~]|$)/g, "$1").replace(/\s+/g, " ").trim();
    if (said || !line.trim()) out.push(said);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
/** How long words take to say out loud, at the pace of a football short (about 165 words a minute). */
export const saySeconds = (body: string) => Math.round(((saidWords(body).match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) ?? []).length / 165) * 60);
