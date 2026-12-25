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
export function refsIn(body: string): Ref[] { return [...body.matchAll(/(!?)\[([^\]\n]*)\]\(hub:(swipe|video|board|page|file)\/([A-Za-z0-9_-]{4,40})\)/g)].map((m) => ({ picture: m[1] === "!", name: m[2]!, what: m[3] as Placed, id: m[4]! })); }

/** How long words take to say out loud, at the pace of a football short (about 165 words a minute). Headings and notes in [brackets] or (brackets) at the start of a line are not said. */
export function saySeconds(body: string): number {
  const said = body.split("\n").filter((l) => !/^\s*(#|>|\[|\(|---|\||```|!)/.test(l)).join(" ").replace(/\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[[^\]]*\]/g, " ").replace(/[*_~`]/g, "");
  return Math.round(((said.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,-]*/gu) ?? []).length / 165) * 60);
}
